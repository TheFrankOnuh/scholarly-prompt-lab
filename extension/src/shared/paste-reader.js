/* SPL Research Companion: reading a whole conversation the researcher copied and pasted.
   Everything happens in the side panel, on what the researcher pasted. No page is read, and nothing is sent anywhere.

   Two sources, in order of preference:
   1. The formatted (HTML) copy that the browser puts on the clipboard with the plain text. It keeps links, headings,
      lists, code blocks and, where the page carried it, the TeX source of mathematics. Speaker roles are taken from
      role markers that the copied material itself contains.
   2. The plain text, with speaker labels found anywhere (for example "You said:" and "ChatGPT said:", or "User:" and
      "Assistant:").
   Nothing is summarised, rewritten or invented: no timestamps, models or branches are added. Text that cannot be
   attributed to a speaker is kept and flagged, never dropped silently. The original paste is kept with the session. */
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
  var USER_SEL = '[data-message-author-role="user"], [data-testid="user-message"], [data-role="user"], user-query, .user-query, [class*="user-message"]';
  var AI_SEL = '[data-message-author-role="assistant"], [data-is-streaming], .font-claude-response, [data-role="assistant"], model-response, .model-response, [class*="assistant-message"]';
  function toMarkdown(node) {
    var out = [], kept = [];
    // code is set aside, so that tidying the text around it cannot change its spacing or indentation
    var keep = function (s) { kept.push(s); return "\uE000" + (kept.length - 1) + "\uE001"; };
    var walk = function (n, ctx) {
      if (n.nodeType === 3) { out.push(ctx.pre ? n.nodeValue : n.nodeValue.replace(/\s+/g, " ")); return; }
      if (n.nodeType !== 1) return;
      var tag = n.tagName.toLowerCase();
      if (["script", "style", "button", "svg", "noscript", "template", "img", "input", "select", "textarea"].indexOf(tag) !== -1) return;
      if (n.getAttribute("aria-hidden") === "true" && !n.querySelector("annotation")) return;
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
  function fromHtml(html, DP) {
    var doc;
    try { doc = new (DP || DOMParser)().parseFromString(String(html || ""), "text/html"); } catch (e) { return null; }
    var body = doc.body;
    if (!body) return null;
    var all = Array.prototype.slice.call(body.querySelectorAll(USER_SEL + ", " + AI_SEL));
    // the outermost marked elements, in document order
    var marked = all.filter(function (el) { return !all.some(function (o) { return o !== el && o.contains(el); }); });
    var roles = marked.map(function (el) { return el.matches(USER_SEL) ? "researcher" : "ai"; });
    var platform = /data-message-author-role/.test(html) ? "ChatGPT" : /font-claude-response|data-testid="user-message"/.test(html) ? "Claude" : /model-response|user-query/.test(html) ? "Gemini" : "";
    if (marked.length >= 2 && roles.indexOf("researcher") !== -1 && roles.indexOf("ai") !== -1) {
      var turns = [], covered = body.cloneNode(true);
      marked.forEach(function (el, i) { var t = toMarkdown(el); if (t.trim()) turns.push({ role: roles[i], text: t, reason: "" }); });
      // anything outside the marked turns is kept and flagged
      Array.prototype.slice.call(covered.querySelectorAll(USER_SEL + ", " + AI_SEL)).forEach(function (el) { el.remove(); });
      var rest = toMarkdown(covered).replace(/^(you said:?|chatgpt said:?|\s)+$/gim, "").trim();
      if (rest && rest.length > 40) turns.unshift({ role: "unknown", text: rest, reason: "Text outside the marked prompts and responses" });
      return finish(turns, "formatted copy (speaker markers)", platform);
    }
    // no markers: the structure of the formatted copy, read with the speaker labels in its text
    var r = fromText(toMarkdown(body));
    r.method = "formatted copy (text labels)";
    if (!r.platform && platform) r.platform = platform;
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
      if (f === "merge" && out.length) { out[out.length - 1] = Object.assign({}, out[out.length - 1], { text: out[out.length - 1].text + "\n\n" + t.text }); return; }
      out.push({ role: f === "researcher" || f === "ai" ? f : t.role, text: t.text });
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
  root.SPLC.paste = { fromText: fromText, fromHtml: fromHtml, toMarkdown: toMarkdown, applyCorrections: applyCorrections, fingerprint: fingerprint };
})(typeof self !== "undefined" ? self : globalThis);
