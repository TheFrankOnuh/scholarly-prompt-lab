/* SPL Research Companion: reading a whole conversation the researcher copied and pasted.
   Everything happens in the side panel, on what the researcher pasted. No page is read, and nothing is sent anywhere.

   Two sources, in order of preference:
   1. The formatted (HTML) copy that the browser puts on the clipboard with the plain text. It keeps links, headings,
      lists, code blocks and, where the page carried it, the TeX source of mathematics. Speaker roles are taken from
      role markers that the copied material itself contains.
   2. The plain text, with speaker labels found anywhere (for example "You said:" and "ChatGPT said:", or "User:" and
      "Assistant:").
   Nothing is summarised, rewritten or invented: no timestamps, models or branches are added. Text that cannot be
   attributed to a speaker is kept and flagged, never dropped silently. The original paste is kept with the session.
   A conversation saved by the researcher as a file (HTML, MHTML, TXT, Markdown) is read the same way (fromFile). */
(function (root) {
  "use strict";
  var esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); };
  // Labels in three tiers. The strongest tier present in the paste is the only one used, so that a heading such as
  // "Answer:" or "Question:" inside a response is not taken for a change of speaker when real labels exist.
  var TIERS = [
    ["you said", "i said", "chatgpt said", "assistant said", "claude said", "gemini said", "copilot said", "grok said", "deepseek said", "perplexity said"],
    ["user", "human", "assistant", "you", "chatgpt", "claude", "gemini", "copilot", "grok", "deepseek", "perplexity", "le chat", "mistral"],
    ["me", "researcher", "prompt", "question", "ai", "model", "response", "answer", "bot"]
  ];
  function labelRe(names, inline) {
    var n = names.slice().sort(function (a, b) { return b.length - a.length; }).map(esc).join("|");
    return inline ? new RegExp("^[ \\t]*(?:\\*\\*|__)?(" + n + ")(?:\\*\\*|__)?[ \\t]*:(?:\\*\\*|__)?[ \\t]+", "i")
      : new RegExp("^[ \\t]*(?:#{1,6}[ \\t]*)?(?:\\*\\*|__)?[ \\t]*(" + n + ")[ \\t]*:?[ \\t]*(?:\\*\\*|__)?[ \\t]*:?[ \\t]*$", "i");
  }
  var PLATFORMS = [[/chatgpt/i, "ChatGPT"], [/claude/i, "Claude"], [/gemini/i, "Gemini"], [/copilot/i, "Microsoft Copilot"], [/perplexity/i, "Perplexity"], [/deepseek/i, "DeepSeek"], [/grok/i, "Grok"], [/le chat|mistral/i, "Le Chat"]];
  var R_LABELS = ["you said", "i said", "you", "user", "human", "me", "researcher", "prompt", "question"];
  function roleOf(label) { var l = label.toLowerCase().trim(); return R_LABELS.indexOf(l) !== -1 ? "researcher" : "ai"; }
  function platformOf(label) { for (var i = 0; i < PLATFORMS.length; i++) if (PLATFORMS[i][0].test(label)) return PLATFORMS[i][1]; return ""; }
  function unify(s) { return String(s || "").replace(/\r\n?/g, "\n").replace(/ /g, " ").replace(/[ \t]+\n/g, "\n"); }
  function tidy(s) { return unify(s).replace(/^\n+|\n+$/g, "").replace(/\n{3,}/g, "\n\n"); }

  // Plain text: labels may appear anywhere; text before the first label is kept and flagged.
  function fromText(raw) {
    var text = unify(raw), lines = text.split("\n"), platforms = {};
    // the strongest tier of labels that appears (the "said" tier needs one label; the others two)
    var names = [], tierUsed = -1;
    for (var t = 0; t < TIERS.length && tierUsed < 0; t++) {
      var all = TIERS.slice(0, t + 1).reduce(function (a, b) { return a.concat(b); }, []);
      var re = labelRe(all, false), reIn = labelRe(TIERS[1], true), n = 0;
      lines.forEach(function (l) { if (re.test(l) || (t >= 1 && reIn.test(l))) n++; });
      if (n >= (t === 0 ? 1 : 2)) { tierUsed = t; names = all; }
    }
    var LINE = tierUsed >= 0 ? labelRe(names, false) : null, INL = tierUsed >= 1 ? labelRe(TIERS[1], true) : null;
    var segs = [], cur = null, labelled = 0;
    lines.forEach(function (line) {
      var m = LINE && LINE.exec(line), inline = !m && INL && INL.exec(line);
      if (m || inline) {
        var label = (m || inline)[1];
        labelled++;
        if (platformOf(label)) platforms[platformOf(label)] = (platforms[platformOf(label)] || 0) + 1;
        if (cur) segs.push(cur);
        cur = { role: roleOf(label), lines: inline ? [line.slice(inline[0].length)] : [] };
      } else {
        if (!cur) cur = { role: "unknown", lines: [], reason: "Text before the first speaker label" };
        cur.lines.push(line);
      }
    });
    if (cur) segs.push(cur);
    var turns = segs.map(function (s) { return { role: s.role, text: tidy(s.lines.join("\n")), reason: s.reason || "" }; }).filter(function (t) { return t.text.trim(); });
    if (!labelled && turns.length) { turns = [{ role: "unknown", text: turns.map(function (t) { return t.text; }).join("\n\n"), reason: "No speaker labels were found" }]; }
    return finish(turns, "text labels", best(platforms));
  }

  /* ---------- the formatted copy ---------- */
  // Markers of speakers that copied web content can carry. They are read from what the researcher pasted, never from a page.
  // ChatGPT's page (December 2026, seen in a genuine saved page) marks each message with data-transcript-key
  // ("user-message-…", "assistant-message-…") and a heading with data-conversation-role; earlier versions used
  // data-message-author-role.
  var USER_SEL = '[data-transcript-key^="user-message"], [data-message-author-role="user"], [data-testid="user-message"], [data-role="user"], user-query, .user-query, [class*="user-message"]';
  var AI_SEL = '[data-transcript-key^="assistant-message"], [data-message-author-role="assistant"], [data-is-streaming], .font-claude-response, [data-role="assistant"], model-response, .model-response, [class*="assistant-message"]';
  function toMarkdown(node) {
    var out = [], kept = [];
    // code is set aside, so that tidying the text around it cannot change its spacing or indentation
    var keep = function (s) { kept.push(s); return "\uE000" + (kept.length - 1) + "\uE001"; };
    var walk = function (n, ctx) {
      if (n.nodeType === 3) { out.push(ctx.pre ? n.nodeValue : n.nodeValue.replace(/\s+/g, " ")); return; }
      if (n.nodeType !== 1) return;
      var tag = n.tagName.toLowerCase();
      if (["script", "style", "button", "svg", "noscript", "template", "img", "input", "select", "textarea", "iframe", "frame", "object", "embed", "link", "meta", "video", "audio", "canvas", "picture", "source", "head", "title"].indexOf(tag) !== -1) return;
      if (n.getAttribute("aria-hidden") === "true" && !n.querySelector("annotation")) return;
      // the visually hidden speaker heading ("You said:") and parts the page itself excludes from copies
      if (n.hasAttribute("data-conversation-role") || n.getAttribute("data-markdown-copy") === "exclude" || n.hasAttribute("inert")) return;
      // mathematics: KaTeX and MathJax keep the TeX source in an annotation
      var tex = n.querySelector && (tag === "math" ? n.querySelector('annotation[encoding="application/x-tex"]') : null);
      if ((n.classList && (n.classList.contains("katex") || n.classList.contains("katex-display"))) || tag === "math") {
        var a = n.querySelector('annotation[encoding="application/x-tex"]') || tex;
        if (a) { var block = n.classList && n.classList.contains("katex-display") || n.getAttribute("display") === "block"; out.push(block ? "\n$$" + a.textContent.trim() + "$$\n" : "$" + a.textContent.trim() + "$"); return; }
      }
      if (/^h[1-6]$/.test(tag)) { out.push("\n\n" + "#".repeat(Number(tag[1])) + " "); kids(n, ctx); out.push("\n\n"); return; }
      if (tag === "pre") { var lang = ""; var code = n.querySelector("code"); if (code) { var c = (code.className || "").match(/language-([\w+-]+)/); if (c) lang = c[1]; } out.push("\n\n" + keep("```" + lang + "\n" + (code || n).textContent.replace(/\n$/, "") + "\n```") + "\n\n"); return; }
      if (tag === "code") { out.push(keep("`" + n.textContent + "`")); return; }
      if (tag === "br") { out.push("\n"); return; }
      if (tag === "a") {
        var href = n.getAttribute("href") || "", t0 = out.length; kids(n, ctx);
        var label = out.slice(t0).join("").trim();
        if (/^https?:\/\//i.test(href) && label && label !== href) { out.length = t0; out.push("[" + label + "](" + href + ")"); }
        else if (/^https?:\/\//i.test(href) && !label) out.push(href);
        return;
      }
      if (tag === "li") { var ol = n.parentNode && n.parentNode.tagName && n.parentNode.tagName.toLowerCase() === "ol"; out.push("\n" + (ol ? (Array.prototype.indexOf.call(n.parentNode.children, n) + 1) + ". " : "- ")); kids(n, ctx); return; }
      // a table becomes a Markdown table: one line a row, and a separator under the first
      if (tag === "table") {
        var rows = Array.prototype.slice.call(n.querySelectorAll("tr")).filter(function (r) { return r.closest("table") === n; });
        var lines = rows.map(function (r) {
          return "| " + Array.prototype.map.call(r.children, function (c) { var c0 = out.length; kids(c, ctx); var v = out.slice(c0).join("").replace(/\s+/g, " ").trim().replace(/\|/g, "\\|"); out.length = c0; return v; }).join(" | ") + " |";
        });
        if (lines.length) { var w = rows[0].children.length; lines.splice(1, 0, "|" + new Array(w + 1).join(" --- |")); }
        out.push("\n\n" + keep(lines.join("\n")) + "\n\n");
        return;
      }
      if (tag === "blockquote") { var b0 = out.length; kids(n, ctx); var q = out.slice(b0).join(""); out.length = b0; out.push("\n\n" + q.trim().split("\n").map(function (l) { return "> " + l; }).join("\n") + "\n\n"); return; }
      var blockTag = /^(p|div|section|article|ul|ol|table|thead|tbody|header|footer|figure|figcaption|hr)$/.test(tag);
      if (blockTag) out.push("\n\n");
      if (tag === "strong" || tag === "b") { out.push("**"); kids(n, ctx); out.push("**"); return; }
      if (tag === "em" || tag === "i") { out.push("*"); kids(n, ctx); out.push("*"); return; }
      kids(n, ctx);
      if (blockTag) out.push("\n\n");
    };
    var kids = function (n, ctx) { Array.prototype.forEach.call(n.childNodes, function (c) { walk(c, ctx); }); };
    walk(node, { pre: false });
    return tidy(out.join("").replace(/\*\*\s*\*\*/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n[ \t]+/g, "\n"))
      .replace(/\uE000(\d+)\uE001/g, function (m, i) { return kept[Number(i)]; });
  }
  // The smallest element that contains every marked turn: the conversation, without menus or a list of other chats.
  function common(nodes) {
    var a = nodes[0];
    while (a && !nodes.every(function (n) { return a.contains(n); })) a = a.parentNode;
    return a && a.nodeType === 1 ? a : null;
  }
  // opts.file: a saved page. Its menus, headers and side panels are not part of the conversation.
  function fromHtml(html, DP, opts) {
    var doc;
    try { doc = new (DP || DOMParser)().parseFromString(String(html || ""), "text/html"); } catch (e) { return null; }
    var body = doc.body;
    if (!body) return null;
    var all = Array.prototype.slice.call(body.querySelectorAll(USER_SEL + ", " + AI_SEL));
    // the outermost marked elements, in document order
    var marked = all.filter(function (el) { return !all.some(function (o) { return o !== el && o.contains(el); }); });
    var roles = marked.map(function (el) { return el.matches(USER_SEL) ? "researcher" : "ai"; });
    var platform = /data-message-author-role|data-transcript-key="(user|assistant)-message/.test(html) ? "ChatGPT" : /font-claude-response|data-testid="user-message"/.test(html) ? "Claude" : /model-response|user-query/.test(html) ? "Gemini" : "";
    var how = opts && opts.file ? "saved page" : "formatted copy";
    if (marked.length >= 2 && roles.indexOf("researcher") !== -1 && roles.indexOf("ai") !== -1) {
      var turns = [], area = common(marked) || body, covered = area.cloneNode(true);
      marked.forEach(function (el, i) { var t = toMarkdown(el); if (t.trim()) turns.push({ role: roles[i], text: t, reason: "" }); });
      // anything else inside the conversation is kept and flagged
      Array.prototype.slice.call(covered.querySelectorAll(USER_SEL + ", " + AI_SEL)).forEach(function (el) { el.remove(); });
      var rest = toMarkdown(covered).replace(/^(you said:?|chatgpt said:?|\s)+$/gim, "").trim();
      if (rest && rest.length > 40) turns.unshift({ role: "unknown", text: rest, reason: "Text outside the marked prompts and responses" });
      var r1 = finish(turns, how + " (speaker markers)", platform);
      r1.original = toMarkdown(area);
      partial(body, r1);
      return r1;
    }
    // no markers: the structure of the copy, read with the speaker labels in its text
    var main = body;
    if (opts && opts.file) {
      main = body.cloneNode(true);
      Array.prototype.slice.call(main.querySelectorAll("nav, header, footer, aside, form, [role=navigation], [role=banner], [role=contentinfo], [aria-hidden=true]")).forEach(function (el) { el.remove(); });
    }
    var text = toMarkdown(main);
    var r = fromText(text);
    r.method = how + " (text labels)";
    if (!r.platform && platform) r.platform = platform;
    r.original = text;
    partial(body, r);
    return r;
  }
  // A page that shows only part of a long conversation keeps the rest out of the page: what was not on screen when it
  // was saved or copied is not in the file. That is a limit of the source, reported as such.
  function partial(body, r) {
    if (body.querySelector('[data-virtualized-turns-below="true"], [data-virtualized-turns-above="true"]')) {
      r.incomplete = true;
      r.notes.push("Incomplete source: the service had loaded only part of this conversation into the page when it was saved, so the other turns are not in the file. This is a limit of the saved page, not of the reader. Use the service's official data export for the whole conversation, or print it after scrolling through all of it (see the guide).");
    }
  }

  /* ---------- a conversation file saved by the researcher ---------- */
  // Read on this device only. A saved page is parsed as inert data: its scripts never run, and nothing it refers to
  // (images, styles, fonts, links) is loaded. A link to the conversation is only recorded, never opened.
  var HOSTS = [[/(^|\.)(chatgpt\.com|chat\.openai\.com)$/, "ChatGPT"], [/(^|\.)claude\.ai$/, "Claude"], [/^gemini\.google\.com$|^g\.co$/, "Gemini"], [/^copilot\.microsoft\.com$/, "Microsoft Copilot"],
    [/(^|\.)perplexity\.ai$/, "Perplexity"], [/^chat\.deepseek\.com$/, "DeepSeek"], [/(^|\.)grok\.com$/, "Grok"], [/^chat\.mistral\.ai$/, "Le Chat"]];
  // What a link says about itself: the service, and whether it is a public shared link or the address of a private page.
  function describeLink(u) {
    var m = /^https?:\/\/([^/?#:]+)(\/[^?#]*)?/i.exec(String(u || "").trim());
    if (!m) return null;
    var host = m[1].toLowerCase(), path = m[2] || "/", platform = "";
    HOSTS.forEach(function (h) { if (!platform && h[0].test(host) && (host !== "g.co" || /^\/gemini\//.test(path))) platform = h[1]; });
    var shared = /^\/(share|s)\//.test(path) || /^\/gemini\/share\//.test(path) || (/perplexity\.ai$/.test(host) && /^\/search\//.test(path));
    return { url: String(u).trim(), host: host, platform: platform, kind: shared ? "shared link" : "conversation page" };
  }
  function savedUrl(html) {
    var m = /<!--\s*saved from url=\(\d+\)(https?:\/\/[^\s>]+?)\s*-->/i.exec(html) ||
      /<link[^>]+rel=["']canonical["'][^>]+href=["'](https?:\/\/[^"']+)["']/i.exec(html) || /<link[^>]+href=["'](https?:\/\/[^"']+)["'][^>]+rel=["']canonical["']/i.exec(html) ||
      /<meta[^>]+property=["']og:url["'][^>]+content=["'](https?:\/\/[^"']+)["']/i.exec(html);
    return m ? m[1].replace(/&amp;/g, "&") : "";
  }
  function decodeBytes(bytes, label) {
    try { return new TextDecoder(label || "utf-8").decode(bytes); } catch (e) { return new TextDecoder("utf-8").decode(bytes); }
  }
  function latin1(bytes) { var s = ""; for (var i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192)); return s; }
  // MHTML ("Webpage, Single File"): the HTML part, decoded from quoted-printable or base64.
  function fromMhtml(bytes) {
    var raw = latin1(bytes), headEnd = raw.search(/\r?\n\r?\n/);
    var head = raw.slice(0, headEnd), b = /boundary="?([^";\r\n]+)"?/i.exec(head);
    var url = (/^Snapshot-Content-Location:\s*(\S+)/im.exec(head) || [])[1] || "";
    if (!b) return null;
    var parts = raw.split("--" + b[1]);
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i], e = p.search(/\r?\n\r?\n/);
      if (e < 0) continue;
      var ph = p.slice(0, e), body = p.slice(e).replace(/^\r?\n\r?\n/, "").replace(/\r?\n$/, "");   // the line break before a boundary belongs to it
      if (!/^Content-Type:\s*text\/html/im.test(ph)) continue;
      var cs = (/charset="?([\w-]+)/i.exec(ph) || [])[1] || "utf-8", enc = ((/^Content-Transfer-Encoding:\s*(\S+)/im.exec(ph) || [])[1] || "").toLowerCase(), bin;
      if (enc === "quoted-printable") bin = body.replace(/=\r?\n/g, "").replace(/=([0-9A-F]{2})/gi, function (m, h) { return String.fromCharCode(parseInt(h, 16)); });
      else if (enc === "base64") { try { bin = atob(body.replace(/\s+/g, "")); } catch (x) { return null; } }
      else bin = body;
      var arr = new Uint8Array(bin.length); for (var k = 0; k < bin.length; k++) arr[k] = bin.charCodeAt(k) & 255;
      if (!url) url = (/^Content-Location:\s*(https?:\S+)/im.exec(ph) || [])[1] || "";
      return { html: decodeBytes(arr, cs), url: url };
    }
    return null;
  }
  // name: the file's name; bytes: its contents (Uint8Array). Returns the reading, with what the file says about itself.
  function fromFile(name, bytes, DP) {
    var ext = (/\.([a-z0-9]+)$/i.exec(String(name || "")) || [])[1] || "";
    ext = ext.toLowerCase();
    var r, type, url = "", title = "";
    if (ext === "mhtml" || ext === "mht") {
      var m = fromMhtml(bytes);
      if (!m) return { error: "This MHTML file could not be read: no web page was found in it." };
      type = "MHTML"; url = m.url;
      r = fromHtml(m.html, DP, { file: true });
      title = (/<title[^>]*>([^<]*)<\/title>/i.exec(m.html) || [])[1] || "";
    } else if (ext === "html" || ext === "htm") {
      var html = decodeBytes(bytes, (/<meta[^>]+charset=["']?([\w-]+)/i.exec(latin1(bytes.subarray(0, 2048))) || [])[1]);
      type = "HTML"; url = savedUrl(html);
      r = fromHtml(html, DP, { file: true });
      title = (/<title[^>]*>([^<]*)<\/title>/i.exec(html) || [])[1] || "";
    } else if (ext === "txt" || ext === "md" || ext === "markdown" || ext === "text") {
      var text = decodeBytes(bytes).replace(/^\uFEFF/, "");
      type = ext === "txt" || ext === "text" ? "plain text" : "Markdown";
      r = fromText(text);
      r.method = (type === "Markdown" ? "Markdown file" : "text file") + " (text labels)";
      r.original = text;
      var u = /https?:\/\/[^\s)>\]]+\/(?:share|s)\/[^\s)>\]]+/i.exec(text);   // a shared link written in the file
      if (u) url = u[0];
    } else return { error: "Choose an HTML, MHTML, TXT or Markdown file." };
    if (!r) return { error: "The file could not be read." };
    var link = url ? describeLink(url) : null;
    if (link && link.platform && !r.platform) { r.platform = link.platform; r.platformFromLink = true; }
    r.file = { name: String(name || ""), type: type, link: link, title: title.replace(/&amp;/g, "&").replace(/\s+/g, " ").trim() };
    if ((type === "HTML" || type === "MHTML") && !r.counts.prompts && !r.counts.responses)
      r.notes.push("If this page was saved as \"HTML only\", the conversation may not be in it: save it again as \"Webpage, Complete\" or \"Webpage, Single File\".");
    return r;
  }

  function best(counts) { var k = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }); return k[0] || ""; }
  function finish(turns, method, platform) {
    var flags = [];
    turns.forEach(function (t, i) {
      if (t.role === "unknown") { t.uncertain = true; flags.push(i); return; }
      if (i > 0 && turns[i - 1].role === t.role) { t.uncertain = true; t.reason = "Same speaker as the turn before"; flags.push(i); }
    });
    var notes = [];
    if (turns.some(function (t) { return /^\s*\d+\s*\/\s*\d+\s*$/m.test(t.text); })) notes.push("Version indicators such as “2/2” appear: only the version shown when you copied is included. Other versions of an edited prompt or a regenerated response are not in a copy; the official export keeps them.");
    return { turns: turns, method: method, platform: platform || "", flagged: flags, notes: notes,
      counts: { prompts: turns.filter(function (t) { return t.role === "researcher"; }).length, responses: turns.filter(function (t) { return t.role === "ai"; }).length, unknown: turns.filter(function (t) { return t.role === "unknown"; }).length } };
  }
  // the researcher's corrections: { index: "researcher" | "ai" | "exclude" | "merge" } for flagged turns
  function applyCorrections(turns, fixes) {
    var out = [];
    turns.forEach(function (t, i) {
      var f = fixes && fixes[i];
      if (f === "exclude") return;
      if (f === "merge" && out.length) { var pv = out[out.length - 1]; out[out.length - 1] = Object.assign({}, pv, { text: pv.text + (pv.text && t.text ? "\n\n" : "") + t.text, pages: pv.pages && t.pages ? [pv.pages[0], t.pages[1]] : pv.pages }); return; }
      // page numbers, status (recovered, missing, attachment) and notes travel with the turn
      out.push(Object.assign({}, t, { role: f === "researcher" || f === "ai" ? f : t.role, text: t.text }));
    });
    return out;
  }
  // a short, stable fingerprint of a pasted conversation, to recognise the same paste imported twice
  function fingerprint(s) {
    s = unify(s).replace(/\s+/g, " ").trim();
    var h1 = 0x811c9dc5, h2 = 0x01000193;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = Math.imul(h2 + c, 2246822519) >>> 0; }
    return s.length.toString(36) + "-" + h1.toString(36) + h2.toString(36);
  }

  root.SPLC = root.SPLC || {};
  root.SPLC.paste = { fromText: fromText, fromHtml: fromHtml, fromFile: fromFile, fromMhtml: fromMhtml, describeLink: describeLink, toMarkdown: toMarkdown, applyCorrections: applyCorrections, fingerprint: fingerprint };
})(typeof self !== "undefined" ? self : globalThis);
