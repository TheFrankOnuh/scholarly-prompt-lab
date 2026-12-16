/* Scholarly Prompt Lab: reading a conversation printed to PDF (Ctrl+P → Save as PDF).
   Shared by the Lab and the SPL Research Companion (copied to extension/src/shared/ by tools/sync-extension-shared.mjs;
   a test checks that the copies are identical).

   Everything happens on the researcher's device. The PDF is parsed by the locally bundled PDF.js, in its own worker,
   with code generation, scripting, external resources and image decoding off: no script in the PDF runs, no link in it
   is opened, nothing is fetched. Speaker turns are rebuilt deterministically, without any AI model:

   1. Text is read with its position, size and font, page by page, and put in reading order (top to bottom, left to
      right). A page break never starts a turn.
   2. Print headers and footers (the date, the title, the address and "n/N" that the browser adds to every page) are
      recognised because they repeat in the page margins, and removed. What they say is kept as provenance.
   3. Structural speaker markers are lines that consist only of a speaker label ("You said:", "ChatGPT said:", …) AND sit
      in the column, size and weight where the document's markers sit. The same words quoted inside a message are in
      the message column, and stay text.
   4. Everything after a marker belongs to that speaker until the next structural marker. A marker with no recoverable
      text is kept in its place and reported as missing; a turn that is only an attachment card is reported as such.
   5. Nothing is summarised, rewritten or invented. Paragraphs, lists, links, code (with its indentation) and simple
      tables are kept where the PDF's layout allows. Mathematics is kept as the characters printed; its TeX source is
      not in a printed PDF. */
(function (root) {
  "use strict";
  var VERSION = "1.0.0";

  /* ---------- speaker labels, by service ---------- */
  // verified: tested against a genuine printed conversation from that service (docs/extension/PDF-IMPORT.md).
  var SERVICES = [
    { name: "ChatGPT", verified: true, hosts: /(^|\.)(chatgpt\.com|chat\.openai\.com)$/, user: ["you said"], ai: ["chatgpt said"] },
    { name: "Claude", verified: false, hosts: /(^|\.)claude\.ai$/, user: ["you said"], ai: ["claude said"] },
    { name: "Gemini", verified: false, hosts: /^gemini\.google\.com$/, user: ["you said"], ai: ["gemini said"] },
    { name: "Microsoft Copilot", verified: false, hosts: /^copilot\.microsoft\.com$/, user: ["you said"], ai: ["copilot said"] },
    { name: "Perplexity", verified: false, hosts: /(^|\.)perplexity\.ai$/, user: ["you said"], ai: ["perplexity said"] },
    { name: "DeepSeek", verified: false, hosts: /^chat\.deepseek\.com$/, user: ["you said"], ai: ["deepseek said"] },
    { name: "Grok", verified: false, hosts: /(^|\.)grok\.com$/, user: ["you said"], ai: ["grok said"] },
    { name: "Le Chat", verified: false, hosts: /^chat\.mistral\.ai$/, user: ["you said"], ai: ["le chat said", "mistral said"] }
  ];
  // generic labels, used when a document has none of the above (for example a transcript printed from another tool)
  var GENERIC = { user: ["you", "user", "human", "me", "researcher", "prompt", "question"], ai: ["assistant", "ai", "model", "response", "answer", "bot", "chatgpt", "claude", "gemini", "copilot", "perplexity", "deepseek", "grok", "le chat", "mistral"] };
  // interface lines that some services print beside a turn, not part of any message
  var INTERFACE = [/^(worked|thought|reasoned|searched|analy[sz]ed|explored|read|browsed)\b.*\b(for|\d+\s*(s|sec|seconds?|m|min|minutes?|sites?|sources?|files?))\b/i, /^(thinking|stopped thinking|show thinking|copy code|copy|edit|regenerate|retry)$/i];
  var ATTACHMENT_TYPES = /^(document|pdf|image|file|spreadsheet|presentation|text|code|zip|archive|video|audio|csv|word document|excel|powerpoint)$/i;
  var FILE_NAME = /\.[a-z0-9]{1,5}\)?$/i;

  function norm(s) { return String(s || "").replace(/[\u00a0\u2000-\u200b\u3000]/g, " ").replace(/\s+/g, " ").trim(); }
  function labelKey(s) { return norm(s).toLowerCase().replace(/\s*[:：]\s*$/, "").replace(/\s+/g, " "); }

  /* ---------- 1. extraction with PDF.js ---------- */
  // lib: the PDF.js module; data: Uint8Array. opts: { onProgress(done, total), isCancelled() }
  async function extract(lib, data, opts) {
    opts = opts || {};
    var task = lib.getDocument({
      data: data, isEvalSupported: false, enableXfa: false, disableFontFace: true, fontExtraProperties: true, useSystemFonts: false,
      useWasm: false, useWorkerFetch: false, isImageDecoderSupported: false, isOffscreenCanvasSupported: false, disableAutoFetch: true, disableStream: true,
      stopAtErrors: false, verbosity: 0
    });
    var doc;
    try { doc = await task.promise; }
    catch (e) { throw new Error(e && e.name === "PasswordException" ? "This PDF is password-protected. Remove the password and try again." : "This file could not be opened as a PDF."); }
    var out = { numPages: doc.numPages, info: {}, pages: [], cancelled: false, warnings: [] };
    try {
      try { var md = await doc.getMetadata(); out.info = { title: norm(md.info && md.info.Title), creator: norm(md.info && md.info.Creator), producer: norm(md.info && md.info.Producer), created: norm(md.info && md.info.CreationDate) }; } catch (e) { /* no metadata */ }
      var OPS = lib.OPS;
      for (var n = 1; n <= doc.numPages; n++) {
        if (opts.isCancelled && opts.isCancelled()) { out.cancelled = true; break; }
        var page = await doc.getPage(n);
        var vp = page.view;
        var tc = await page.getTextContent();
        var ol = null;
        try { ol = await page.getOperatorList(); } catch (e) { out.warnings.push("Page " + n + ": its drawing could not be read; fonts and boxes are not used there."); }
        var fonts = {};
        tc.items.forEach(function (it) {
          if (!it.fontName || fonts[it.fontName]) return;
          var f = null;
          try { if (page.commonObjs.has(it.fontName)) f = page.commonObjs.get(it.fontName); } catch (e) { f = null; }
          var name = f && f.name ? String(f.name).replace(/^[A-Z]{6}\+/, "") : "";
          fonts[it.fontName] = { name: name, bold: !!(f && (f.bold || f.black)) || /bold|black|heavy|semibold|demi/i.test(name), mono: !!(f && f.isMonospace) || /mono|consol|courier|menlo|code/i.test(name) };
        });
        var items = [];
        tc.items.forEach(function (it) {
          if (typeof it.str !== "string" || !it.str.length) return;
          var t = it.transform, size = Math.hypot(t[2], t[3]) || Math.abs(t[3]) || 10;
          var f = fonts[it.fontName] || { name: "", bold: false, mono: false };
          items.push({ x: t[4], y: t[5], w: it.width || 0, size: size, str: it.str, font: f.name, bold: f.bold, mono: f.mono });
        });
        var links = [];
        try {
          (await page.getAnnotations()).forEach(function (a) {
            if (a.subtype === "Link" && a.url && /^(https?:|mailto:)/i.test(a.url) && a.rect) links.push({ x1: a.rect[0], y1: a.rect[1], x2: a.rect[2], y2: a.rect[3], url: a.url });
          });
        } catch (e) { /* no annotations */ }
        out.pages.push({ n: n, w: vp[2] - vp[0], h: vp[3] - vp[1], x0: vp[0], y0: vp[1], items: items, links: links, boxes: ol ? boxesOf(ol, OPS) : [] });
        try { page.cleanup(); } catch (e) { /* ignore */ }
        if (opts.onProgress) opts.onProgress(n, doc.numPages);
        if (n % 5 === 0) await new Promise(function (r) { setTimeout(r, 0); });   // keep the page responsive
      }
    } finally { try { await doc.destroy(); } catch (e) { /* ignore */ } }
    return out;
  }
  // Outlined or filled shapes the size of a thumbnail or card: where a printed page shows an attachment or image whose
  // contents were not printed. Path boxes are taken through the current transformation matrix.
  function boxesOf(ol, OPS) {
    var ctm = [1, 0, 0, 1, 0, 0], stack = [], out = [];
    var mul = function (m, n) { return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]; };
    var pt = function (m, x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; };
    for (var i = 0; i < ol.fnArray.length; i++) {
      var fn = ol.fnArray[i], a = ol.argsArray[i];
      if (fn === OPS.save) stack.push(ctm.slice());
      else if (fn === OPS.restore) ctm = stack.pop() || [1, 0, 0, 1, 0, 0];
      else if (fn === OPS.transform && a) ctm = mul(ctm, a);
      else if (fn === OPS.paintFormXObjectBegin && a && a[0]) { stack.push(ctm.slice()); ctm = mul(ctm, a[0]); }
      else if (fn === OPS.paintFormXObjectEnd) ctm = stack.pop() || ctm;
      else if (fn === OPS.constructPath && a) {
        var mm = a[a.length - 1];
        if (!mm || mm.length < 4) continue;
        var p1 = pt(ctm, mm[0], mm[1]), p2 = pt(ctm, mm[2], mm[3]);
        var b = { x1: Math.min(p1[0], p2[0]), y1: Math.min(p1[1], p2[1]), x2: Math.max(p1[0], p2[0]), y2: Math.max(p1[1], p2[1]) };
        var w = b.x2 - b.x1, h = b.y2 - b.y1;
        if (w >= 20 && h >= 20 && w <= 600 && h <= 400) out.push(b);
        else if (w >= 1.5 && h >= 1.5 && w <= 9 && h <= 9) { b.dot = true; out.push(b); }   // a list bullet drawn as a shape
      }
    }
    return out;
  }

  /* ---------- 2. reading order and lines ---------- */
  function linesOf(page) {
    var items = page.items.filter(function (i) { return i.str.trim() || i.w > 0; }).slice().sort(function (a, b) { return b.y - a.y || a.x - b.x; });
    var lines = [];
    items.forEach(function (it) {
      if (!it.str.trim()) return;
      var L = null;
      for (var k = lines.length - 1; k >= 0 && k >= lines.length - 3; k--) { if (Math.abs(lines[k].y - it.y) <= Math.max(1.5, 0.35 * Math.min(lines[k].size, it.size))) { L = lines[k]; break; } }
      if (!L) { L = { page: page.n, y: it.y, size: it.size, segs: [] }; lines.push(L); }
      L.segs.push(it); L.size = Math.max(L.size, it.size);
    });
    lines.forEach(function (L) {
      L.segs.sort(function (a, b) { return a.x - b.x; });
      var text = "", cells = [[]], last = null;
      L.segs.forEach(function (s) {
        if (last) {
          var gap = s.x - (last.x + last.w);
          if (gap > 2.5 * Math.max(s.size, last.size)) cells.push([]);
          if (gap > 0.15 * s.size && !/\s$/.test(text) && !/^\s/.test(s.str)) text += " ";
        }
        text += s.str; cells[cells.length - 1].push(s); last = s;
      });
      L.text = text.replace(/\s+$/, "");
      L.x = L.segs[0].x; L.xEnd = last.x + last.w;
      var bodySeg = L.segs.reduce(function (a, s) { return s.str.trim().length > a.str.trim().length ? s : a; }, L.segs[0]);
      L.font = bodySeg.font; L.bold = L.segs.every(function (s) { return s.bold || !s.str.trim(); }); L.mono = L.segs.every(function (s) { return s.mono || !s.str.trim(); });
      L.cells = cells.map(function (c) { return { x: c[0].x, text: c.map(function (s) { return s.str; }).join("").trim() }; });
      L.links = page.links.filter(function (k) { return L.y + 0.3 * L.size >= k.y1 && L.y <= k.y2 + 1 && L.xEnd >= k.x1 && L.x <= k.x2; });
    });
    return lines;
  }

  /* ---------- 3. headers, footers and page numbers ---------- */
  function stripMargins(pages, lines) {
    // a running header or footer repeats at the same height on most pages (its numbers may change: page n of N, a date)
    var key = function (L) { return norm(L.text).toLowerCase().replace(/\d+/g, "#") + "@" + Math.round(L.y / 3); };
    var inMargin = function (L) { var p = pages[L.page - 1]; var top = p.y0 + p.h; return L.y > top - 0.07 * p.h || L.y < p.y0 + 0.07 * p.h; };
    var seen = {};
    lines.forEach(function (L) { if (inMargin(L)) { var k = key(L); seen[k] = seen[k] || {}; seen[k][L.page] = 1; } });
    var many = pages.length >= 2 ? Math.max(2, Math.ceil(0.5 * pages.length)) : 1;
    var meta = { printedAt: "", printedTitle: "", sourceUrl: "", removed: 0 };
    var keep = lines.filter(function (L) {
      if (!inMargin(L)) return true;
      var k = key(L), t = norm(L.text);
      var repeated = Object.keys(seen[k] || {}).length >= many;
      var pageNo = /^(page\s*)?\d+\s*(\/|of)\s*\d+$/i.test(t) || /^-?\s*\d+\s*-?$/.test(t);
      var url = /^https?:\/\/\S+$/.test(t);
      var date = /^\d{1,4}[\/.-]\d{1,2}[\/.-]\d{1,4},?\s+\d{1,2}:\d{2}(\s*[ap]\.?m\.?)?$/i.test(t);
      if (!(repeated || pageNo || ((url || date) && pages.length === 1))) return true;
      meta.removed++;
      if (L.page === 1) L.cells.forEach(function (c) {
        var ct = norm(c.text);
        if (/^https?:\/\/\S+$/.test(ct)) meta.sourceUrl = meta.sourceUrl || ct;
        else if (/^\d{1,4}[\/.-]\d{1,2}[\/.-]\d{1,4},?\s+\d{1,2}:\d{2}/.test(ct)) meta.printedAt = meta.printedAt || ct;
        else if (!/^(page\s*)?\d+\s*(\/|of)\s*\d+$/i.test(ct) && L.y > pages[0].y0 + 0.5 * pages[0].h) meta.printedTitle = meta.printedTitle || ct;
      });
      return false;
    });
    return { lines: keep, meta: meta };
  }

  /* ---------- 4. speaker markers ---------- */
  function serviceOf(url, labels) {
    var host = (/^https?:\/\/([^/?#:]+)/i.exec(url || "") || [])[1] || "";
    var byHost = SERVICES.filter(function (s) { return host && s.hosts.test(host.toLowerCase()); })[0];
    if (byHost) return byHost;
    var counts = SERVICES.map(function (s) { return { s: s, n: labels.filter(function (k) { return s.ai.indexOf(k) !== -1; }).length }; }).sort(function (a, b) { return b.n - a.n; });
    return counts[0] && counts[0].n ? counts[0].s : null;
  }
  function mode(values) { var c = {}, best = null; values.forEach(function (v) { c[v] = (c[v] || 0) + 1; if (best === null || c[v] > c[best]) best = v; }); return best === null ? null : Number(best); }

  function findMarkers(lines, service) {
    var sets = [];
    if (service) sets.push({ user: service.user, ai: service.ai, kind: "service" });
    SERVICES.forEach(function (s) { if (s !== service) sets.push({ user: s.user, ai: s.ai, kind: "service" }); });
    sets.push({ user: GENERIC.user, ai: GENERIC.ai, kind: "generic" });
    for (var i = 0; i < sets.length; i++) {
      var set = sets[i];
      var role = function (L) { var k = labelKey(L.text); return set.user.indexOf(k) !== -1 ? "researcher" : set.ai.indexOf(k) !== -1 ? "ai" : ""; };
      var cand = lines.filter(function (L) { return role(L) && L.text.length < 40; });
      if (!cand.some(function (L) { return role(L) === "researcher"; }) || !cand.some(function (L) { return role(L) === "ai"; })) continue;
      if (set.kind === "generic" && cand.length < 2) continue;
      // the column, size and weight where structural markers sit: the most common among the candidates
      var col = mode(cand.map(function (L) { return Math.round(L.x / 3) * 3; })), size = mode(cand.map(function (L) { return Math.round(L.size * 2) / 2; }));
      var boldShare = cand.filter(function (L) { return L.bold; }).length / cand.length;
      var structural = function (L) { return Math.abs(L.x - col) <= 6 && Math.abs(L.size - size) <= 0.75 && (boldShare < 0.8 || L.bold); };
      return { set: set, role: role, structural: structural, col: col, size: size, quoted: cand.filter(function (L) { return !structural(L); }).length };
    }
    return null;
  }

  /* ---------- 5. text of a turn ---------- */
  // A line as Markdown: links from the PDF's link annotations, inline code (monospace) and bold, as printed.
  // A text item that a link covers only in part is split at the link's edges (character positions are estimated from
  // the item's width, then moved to the nearest word boundary).
  function splitForLinks(L) {
    if (!L.links.length) return L.segs;
    var out = [];
    L.segs.forEach(function (sg) {
      var k = L.links.filter(function (q) { return q.x1 > sg.x + 1 && q.x1 < sg.x + sg.w - 1 || q.x2 > sg.x + 1 && q.x2 < sg.x + sg.w - 1; })[0];
      if (!k || sg.str.length < 2) { out.push(sg); return; }
      var cw = sg.w / sg.str.length, snap = function (i) { i = Math.max(0, Math.min(sg.str.length, i)); var best = i; for (var d = 0; d <= 4; d++) { if (/\s/.test(sg.str.charAt(i - d - 1)) || i - d === 0) { best = i - d; break; } if (/\s/.test(sg.str.charAt(i + d - 1)) || i + d === sg.str.length) { best = i + d; break; } } return best; };
      var a = snap(Math.round((Math.max(k.x1, sg.x) - sg.x) / cw)), b = snap(Math.round((Math.min(k.x2, sg.x + sg.w) - sg.x) / cw));
      [[0, a], [a, b], [b, sg.str.length]].forEach(function (r) { if (r[1] > r[0]) out.push(Object.assign({}, sg, { str: sg.str.slice(r[0], r[1]), x: sg.x + r[0] * cw, w: (r[1] - r[0]) * cw })); });
    });
    return out;
  }
  function renderLine(L) {
    var runs = [];
    var segs = splitForLinks(L);
    segs.forEach(function (sg, i) {
      var mid = sg.x + sg.w / 2, link = L.links.filter(function (q) { return mid >= q.x1 - 1 && mid <= q.x2 + 1; })[0] || null;
      var prev = segs[i - 1];
      var sep = prev && sg.x - (prev.x + prev.w) > 0.15 * sg.size && !/^\s/.test(sg.str) && !/\s$/.test(prev.str) && !(prev.mono && /^[.,;:!?)\]]/.test(sg.str)) ? " " : "";
      var r = runs[runs.length - 1];
      if (r && r.link === link && r.mono === sg.mono && r.bold === sg.bold) { r.text += sep + sg.str; return; }
      runs.push({ link: link, mono: sg.mono, bold: sg.bold, text: sg.str, lead: sep });
    });
    return runs.map(function (r) {
      var t = r.text, core = t.trim();
      if (!core) return r.lead + t;
      var pre = /^\s*/.exec(t)[0], post = /\s*$/.exec(t)[0];
      if (r.mono) core = "`" + core + "`";
      if (r.bold) core = "**" + core + "**";
      if (r.link && core.replace(/[`*]/g, "") !== r.link.url) core = "[" + core + "](" + r.link.url + ")";
      return r.lead + pre + core + post;
    }).join("").replace(/\*\*\*\*/g, "").replace(/\s+$/, "");
  }
  // Tables: consecutive lines whose text items all start at the same few column positions and stay inside their
  // column. Wrapped cell lines start at their column; a row starts after a larger gap, or on a new page.
  function tableAt(lines, i) {
    var L = lines[i];
    if (L.segs.length < 2 || L.mono) return 0;
    var C = [];
    L.segs.forEach(function (sg) { if (!C.some(function (c) { return Math.abs(c - sg.x) <= 3; })) C.push(sg.x); });
    C.sort(function (a, b) { return a - b; });
    if (C.length < 2) return 0;
    var colOf = function (x) { for (var k = C.length - 1; k >= 0; k--) if (x >= C[k] - 3) return k; return -1; };
    var fits = function (M) {
      if (M.mono || M.x < C[0] - 3) return false;
      return M.segs.every(function (sg, k) {
        var c = colOf(sg.x); if (c < 0) return false;
        var prev = M.segs[k - 1], cont = prev && colOf(prev.x) === c && sg.x - (prev.x + prev.w) < 0.6 * sg.size;
        if (Math.abs(sg.x - C[c]) > 3 && !cont) return false;
        return c === C.length - 1 || sg.x + sg.w <= C[c + 1] + 3;
      });
    };
    if (!fits(L)) return 0;
    var j = i + 1, multi = 1;
    while (j < lines.length && fits(lines[j])) { if (lines[j].segs.length >= 2) multi++; j++; }
    if (!(multi >= 2 && j - i >= 2)) return 0;
    // a numbered or lettered list, whose markers line up in a column of their own, is not a table
    var firsts = lines.slice(i, j).map(function (M) { return M.segs.filter(function (sg) { return colOf(sg.x) === 0; }).map(function (sg) { return sg.str; }).join("").trim(); }).filter(Boolean);
    if (firsts.length && firsts.every(function (f) { return /^\(?([0-9]{1,3}|[a-z]|[ivx]{1,4})[.)]$/i.test(f) || /^[•◦▪‣·●○■□–-]$/.test(f); })) return 0;
    return { end: j, cols: C, colOf: colOf };
  }
  function tableMarkdown(lines, t) {
    // the table's own line pitch: wrapped lines inside a cell are the closest; a new row adds the cell padding
    var gaps = [];
    for (var g = 1; g < lines.length; g++) if (lines[g].page === lines[g - 1].page) { var d = lines[g - 1].y - lines[g].y; if (d > 0.8 * lines[g].size) gaps.push(d); }
    var pitch = gaps.length ? Math.min.apply(null, gaps) : 0, even = !gaps.length || Math.max.apply(null, gaps) < 1.15 * pitch;
    var rows = [], row = null, prev = null;
    // the header row's lines; the browser prints them again at the top of each new page, and they are skipped there
    var sig = function (L) { return L.segs.map(function (sg) { return norm(sg.str); }).join("\u0001"); };
    var head = [lines[0]];
    for (var h = 1; h < lines.length && lines[h].page === lines[0].page && !lines[h].segs.some(function (sg) { return Math.abs(sg.x - t.cols[0]) <= 3; }); h++) head.push(lines[h]);
    var headSig = head.map(sig), skip = 0;
    lines.forEach(function (L, idx) {
      if (idx >= head.length && prev && L.page !== prev.page && sig(L) === headSig[0]) skip = headSig.length;
      if (skip) { if (sig(L) === headSig[headSig.length - skip]) { skip--; prev = L; return; } skip = 0; }
      var startsFirst = L.segs.some(function (sg) { return Math.abs(sg.x - t.cols[0]) <= 3; });
      var gap = prev && prev.page === L.page ? prev.y - L.y : Infinity;
      if (!row || (startsFirst && (even || gap > 1.15 * pitch))) { row = t.cols.map(function () { return []; }); rows.push(row); }
      var cell = {};
      L.segs.forEach(function (sg) { var c = t.colOf(sg.x); (cell[c] = cell[c] || []).push(sg); });
      Object.keys(cell).forEach(function (c) { row[c].push(renderLine({ segs: cell[c], links: L.links }).replace(/\*\*/g, "")); });
      prev = L;
    });
    var text = rows.map(function (r) { return r.map(function (c) { return c.reduce(function (a, b) { return a ? (/[-/]$/.test(a) ? a + b : a + " " + b) : b; }, "").replace(/\|/g, "\\|"); }); });
    // a header row the browser repeats at the top of a new page is kept once
    text = text.filter(function (r, k) { return k === 0 || r.join("\u0001") !== text[0].join("\u0001"); });
    var w = t.cols.length;
    return ["| " + text[0].join(" | ") + " |", "|" + new Array(w + 1).join(" --- |")].concat(text.slice(1).map(function (r) { return "| " + r.join(" | ") + " |"; })).join("\n");
  }
  // ctx: { lineGap: the document's usual distance between wrapped lines, dots: bullets drawn as shapes, by page }
  function bodyText(lines, ctx) {
    ctx = ctx || {};
    if (!lines.length) return "";
    var minX = Math.min.apply(null, lines.map(function (L) { return L.x; }));
    var maxEnd = Math.max.apply(null, lines.map(function (L) { return L.xEnd; }));
    var out = [], prev = null, code = null, afterTable = false;
    var endCode = function () { if (code) { out.push("```\n" + code.join("\n") + "\n```"); code = null; } };
    for (var i = 0; i < lines.length; i++) {
      var L = lines[i];
      var tb = tableAt(lines, i);
      if (tb) { endCode(); out.push(tableMarkdown(lines.slice(i, tb.end), tb)); prev = lines[tb.end - 1]; afterTable = true; i = tb.end - 1; continue; }
      var gap = prev && L.page === prev.page ? prev.y - L.y : 0;
      // a paragraph ends at a larger gap; across a page break, where the last line before the break is short
      // a line printed entirely in bold (a heading) is a paragraph of its own
      var newPara = prev && (afterTable || prev.bold !== L.bold || (L.page === prev.page ? gap > (ctx.lineGap ? 1.4 * ctx.lineGap : 1.6 * Math.max(L.size, prev.size)) : prev.xEnd < maxEnd - 3 * prev.size));
      afterTable = false;
      if (L.mono) {
        // code: its indentation is rebuilt from the position of each line and the width of a character
        var cw = (L.segs.reduce(function (a, sg) { return a + (sg.str.length ? sg.w / sg.str.length : 0); }, 0) / L.segs.length) || 0.6 * L.size;
        if (!code) { code = []; code.x = L.x; code.cw = cw; }
        if (newPara && code.length && L.page === prev.page) code.push("");   // a page break is not a blank line in code
        code.push(new Array(Math.max(0, Math.round((L.x - code.x) / code.cw)) + 1).join(" ") + L.text);
        prev = L; continue;
      }
      endCode();
      var t = renderLine(L), bullet = /^[•◦▪‣·●○■□–]\s+/.exec(t);
      var dot = !bullet && (ctx.dots && ctx.dots[L.page] || []).some(function (d) { var cy = (d.y1 + d.y2) / 2; return d.x2 <= L.x + 1 && d.x1 >= L.x - 28 && cy >= L.y - 0.1 * L.size && cy <= L.y + 0.8 * L.size; });
      var depth = Math.max(0, Math.round((L.x - minX) / 22));
      if (bullet || dot) { t = new Array(Math.max(0, depth - 1) + 1).join("  ") + "- " + (bullet ? t.slice(bullet[0].length) : t); bullet = true; }
      if (!prev || newPara || bullet || /^(\*\*)?\(?(\d{1,3}|[a-z])[.)](\*\*)?\s/.test(t)) out.push(t);
      else {
        // a wrapped line continues the paragraph (or the list item) above it; a link broken over two lines stays one link
        var last = out.pop() || "";
        var lk = /\[([^\]]*)\]\(([^)\s]+)\)$/.exec(last), nk = /^\s*\[([^\]]*)\]\(([^)\s]+)\)/.exec(t);
        if (lk && nk && lk[2] === nk[2]) {
          var a = lk[1].replace(/\*\*$/, ""), b = nk[1].replace(/^\*\*/, "");
          out.push(last.slice(0, lk.index) + "[" + a + (/[-/]$/.test(a) ? "" : " ") + b + "](" + lk[2] + ")" + t.slice(nk[0].length));
        } else out.push(last + (/-$/.test(last) && /^[a-z]/.test(t) ? "" : " ") + t.replace(/^\s+/, ""));
      }
      prev = L;
    }
    endCode();
    return out.join("\n\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  /* ---------- 6. the conversation ---------- */
  // ext: the result of extract(). Returns turns in order, with what could not be recovered, and counts.
  function reconstruct(ext, opts) {
    opts = opts || {};
    var pages = ext.pages, all = [];
    pages.forEach(function (p) { linesOf(p).forEach(function (L) { all.push(L); }); });
    var chars = all.reduce(function (a, L) { return a + L.text.length; }, 0);
    var sm = stripMargins(pages, all), lines = sm.lines, meta = sm.meta;
    var labelsSeen = lines.map(function (L) { return labelKey(L.text); });
    // the text of the PDF in reading order, without print headers and footers, for comparison with the turns
    var original = [], lastPage = 0;
    lines.forEach(function (L) { if (L.page !== lastPage) { original.push((lastPage ? "\n" : "") + "[page " + L.page + "]"); lastPage = L.page; } original.push(L.text); });
    var service = serviceOf(meta.sourceUrl || opts.url, labelsSeen);
    var m = findMarkers(lines, service);
    var result = {
      parser: "SPL PDF conversation reader " + VERSION, pages: ext.numPages, pagesRead: pages.length, chars: chars, info: ext.info || {}, printedAt: meta.printedAt, printedTitle: meta.printedTitle, sourceUrl: meta.sourceUrl,
      removedMargins: meta.removed, removedInterface: [], title: (ext.info && ext.info.title) || meta.printedTitle, service: service ? service.name : "", serviceVerified: !!(service && service.verified),
      markers: { researcher: 0, ai: 0, quoted: 0, column: null }, turns: [], warnings: (ext.warnings || []).slice(), method: "", original: original.join("\n")
    };
    if (ext.cancelled) result.warnings.push("Reading was cancelled after page " + pages.length + " of " + ext.numPages + ". Nothing after that page is included.");
    if (!m) {
      result.method = "PDF text (no speaker markers)";
      var text = lines.map(function (L) { return L.text; }).join("\n");
      result.turns = text.trim() ? [{ role: "unknown", text: bodyText(lines), pages: pageSpan(lines), status: "unattributed", reason: "No speaker markers were found in the PDF" }] : [];
      result.warnings.push(text.trim() ? "No speaker markers were found. The text is kept as one unattributed section." : "The PDF contains no text that can be read: it may be a scanned image. Text recognition (OCR) is not available.");
      return finish(result);
    }
    result.method = "PDF (speaker markers and layout)";
    result.markers.column = m.col; result.markers.quoted = m.quoted;
    var bodyCol = mode(lines.filter(function (L) { return !m.role(L) && L.size > m.size; }).map(function (L) { return Math.round(L.x / 3) * 3; }));
    ctx = { lineGap: lineGapOf(lines.filter(function (L) { return !m.role(L); })), dots: {} };
    pages.forEach(function (p) { ctx.dots[p.n] = p.boxes.filter(function (b) { return b.dot; }); });
    var separateColumn = bodyCol !== null && bodyCol > m.col + 30;
    var cur = null, pre = [], ctx;
    lines.forEach(function (L) {
      if (m.role(L) && m.structural(L)) {
        result.markers[m.role(L)]++;
        cur = { role: m.role(L), marker: { page: L.page, text: norm(L.text) }, markerLine: L, lines: [] };
        result.turns.push(cur); return;
      }
      // interface text the service prints in the marker column ("Worked for 19s"): not part of any message
      if ((separateColumn && Math.abs(L.x - m.col) <= 6 && L.size >= m.size) || (INTERFACE.some(function (r) { return r.test(norm(L.text)); }) && L.x < (bodyCol === null ? Infinity : bodyCol - 10))) {
        result.removedInterface.push({ page: L.page, text: norm(L.text) }); return;
      }
      if (cur) cur.lines.push(L); else pre.push(L);
    });
    if (pre.length) {
      var pt = bodyText(pre, ctx);
      if (pt && !(norm(pt) === meta.printedTitle || norm(pt) === result.info.title)) result.turns.unshift({ role: "unknown", text: pt, pages: pageSpan(pre), status: "unattributed", reason: "Text before the first speaker marker" });
    }
    result.turns = result.turns.map(function (t) {
      if (!t.lines) return t;
      var text = bodyText(t.lines, ctx), span = pageSpan(t.lines.length ? t.lines : [{ page: t.marker.page }]);
      var nonEmpty = t.lines.map(function (L) { return norm(L.text); }).filter(Boolean);
      var out = { role: t.role, text: text, pages: span, marker: t.marker, status: "recovered", reason: "" };
      if (!text) {
        // nothing but a box: an attachment or image whose content was not printed
        var box = regionHasBox(t, result.turns, lines, pages, bodyCol);
        out.status = box ? "attachment-unprinted" : "missing";
        out.reason = box ? "The page shows a box here (an image or attached file) but no text: its content was not printed" : "The marker “" + t.marker.text + "” on page " + t.marker.page + " is followed by no text in the PDF";
      } else if (!(nonEmpty.length <= 3 && nonEmpty.some(function (x) { return FILE_NAME.test(x); })) && regionHasBox(t, result.turns, lines, pages, bodyCol)) {
        out.note = "The page also shows a box (an image or attached file) whose content was not printed";
      }
      if (out.status === "recovered" && nonEmpty.length <= 3 && nonEmpty.some(function (s) { return FILE_NAME.test(s) && !/\s{2,}/.test(s) && s.length < 160; }) && nonEmpty.every(function (s) { return FILE_NAME.test(s) || ATTACHMENT_TYPES.test(s); })) {
        out.status = "attachment"; out.reason = "Only an attachment card is printed (" + nonEmpty.join(", ") + "); the attached file's content is not in the PDF";
      }
      return out;
    });
    return finish(result);
  }
  // The space between a marker and the next one, which may continue on the following pages: [{ page, top, bottom }]
  function regionsOf(t, turns, pages) {
    var i = turns.indexOf(t), next = turns[i + 1], L = t.markerLine;
    if (!L) return [];
    var N = next && next.markerLine ? next.markerLine : null, out = [];
    for (var pg = L.page; pg <= (N ? N.page : L.page); pg++) {
      var P = pages[pg - 1]; if (!P) break;
      out.push({ page: pg, top: pg === L.page ? L.y : P.y0 + P.h, bottom: N && pg === N.page ? N.y : P.y0 });
    }
    return out;
  }
  function regionHasBox(t, turns, lines, pages, bodyCol) {
    return regionsOf(t, turns, pages).some(function (rg) {
      return pages[rg.page - 1].boxes.some(function (b) { return !b.dot && b.y2 <= rg.top + 2 && b.y1 >= rg.bottom - 2 && (bodyCol === null || b.x1 >= bodyCol - 10); });
    });
  }
  // the usual distance between two wrapped lines of the same paragraph
  function lineGapOf(lines) {
    var gaps = [];
    for (var i = 1; i < lines.length; i++) { var a = lines[i - 1], b = lines[i]; if (a.page === b.page && Math.abs(a.size - b.size) < 0.6) { var g = a.y - b.y; if (g > 0.8 * b.size && g < 3 * b.size) gaps.push(Math.round(g * 2) / 2); } }
    return gaps.length ? mode(gaps) : 0;
  }
  function pageSpan(lines) { var ps = lines.map(function (L) { return L.page; }); return [Math.min.apply(null, ps), Math.max.apply(null, ps)]; }
  function finish(r) {
    var c = { researcher: 0, ai: 0, unknown: 0 }, rec = { researcher: 0, ai: 0 }, missing = { researcher: 0, ai: 0 }, att = 0, attU = 0;
    r.turns.forEach(function (t) {
      c[t.role] = (c[t.role] || 0) + 1;
      if (t.status === "recovered" || t.status === "attachment") rec[t.role] = (rec[t.role] || 0) + 1;
      if (t.status === "missing") missing[t.role]++;
      if (t.status === "attachment") att++;
      if (t.status === "attachment-unprinted") attU++;
    });
    r.recovered = rec; r.missing = missing; r.attachments = att; r.attachmentsUnprinted = attU; r.unattributed = c.unknown || 0;
    var markers = r.markers.researcher + r.markers.ai, lost = missing.researcher + missing.ai + attU;
    r.completeness = !markers ? "unknown" : lost ? "incomplete" : "no missing message bodies detected";
    if (lost) r.warnings.push(lost + " of " + markers + " speaker markers have no recoverable message text in this PDF (" + missing.ai + " AI responses, " + missing.researcher + " prompts" + (attU ? ", " + attU + " attachments or images not printed" : "") + "). They are kept in place and reported as missing; nothing was added in their place.");
    if (r.removedInterface.length) r.warnings.push(r.removedInterface.length + " interface line(s) removed (for example “" + r.removedInterface[0].text + "”).");
    if (r.markers.quoted) r.warnings.push(r.markers.quoted + " line(s) that look like speaker labels sit inside messages (not in the marker column) and were kept as text.");
    return r;
  }

  /* ---------- 7. one call: read and rebuild, with progress and cancellation ---------- */
  async function read(lib, data, opts) {
    var t0 = Date.now(), ext = await extract(lib, data, opts), t1 = Date.now();
    var r = reconstruct(ext, opts);
    r.timing = { extractMs: t1 - t0, rebuildMs: Date.now() - t1 };
    return r;
  }

  /* ---------- 8. for the import preview (the same shape as a pasted or saved conversation) ---------- */
  function toImport(r, name) {
    var turns = r.turns.map(function (t) {
      return { role: t.role, text: t.text, reason: t.reason || t.note || "", status: t.status, pages: t.pages, marker: t.marker ? t.marker.text : "", note: t.note || "" };
    });
    var flagged = [];
    turns.forEach(function (t, i) { if (t.role === "unknown") flagged.push(i); });
    var host = (/^https?:\/\/([^/?#:]+)/i.exec(r.sourceUrl || "") || [])[1] || "";
    return {
      turns: turns, flagged: flagged, notes: r.warnings.slice(), method: r.method, platform: r.service, platformFromLink: !!host && !!r.service,
      counts: { prompts: r.recovered.researcher, responses: r.recovered.ai, unknown: r.unattributed },
      original: r.original, incomplete: r.completeness === "incomplete",
      file: { name: String(name || ""), type: "PDF", title: r.title || r.info.title || r.printedTitle || "", link: r.sourceUrl ? { url: r.sourceUrl, host: host.toLowerCase(), kind: /\/(share|s)\//.test(r.sourceUrl) ? "shared link" : "conversation page" } : null },
      pdf: { pages: r.pages, pagesRead: r.pagesRead, chars: r.chars, markers: r.markers, recovered: r.recovered, missing: r.missing, attachments: r.attachments, attachmentsUnprinted: r.attachmentsUnprinted,
        unattributed: r.unattributed, removedMargins: r.removedMargins, removedInterface: r.removedInterface.length, completeness: r.completeness, printedAt: r.printedAt, parser: r.parser, serviceVerified: r.serviceVerified, timing: r.timing }
    };
  }

  root.SPL_PDF = { VERSION: VERSION, SERVICES: SERVICES, extract: extract, reconstruct: reconstruct, read: read, toImport: toImport, _internal: { linesOf: linesOf, stripMargins: stripMargins, bodyText: bodyText, boxesOf: boxesOf } };
})(typeof self !== "undefined" ? self : globalThis);
