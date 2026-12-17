/* SPL Research Companion: the side panel. Everything shown here is set as text, never as markup.
   Three ways in, in this order: importing an entire conversation the researcher copied and pasted (the main one);
   importing conversations from an AI service's official data export; and adding individual turns. The Companion never
   reads a page by itself, and every step happens on this device. */
(function () {
  "use strict";
  const S = self.SPLC.session, R = self.SPLC.record, P = self.LAB_PROTOCOL, Z = self.SPLC.zip, X = self.SPLC.paste;
  const $ = (id) => document.getElementById(id);
  const main = $("main");
  let state = null, cur = null, msg = { text: "", err: false };
  const chosen = new Set();          // sessions ticked in "Your sessions"

  function call(type, o) {
    return new Promise((resolve, reject) => chrome.runtime.sendMessage(Object.assign({ type }, o || {}), (r) => {
      if (chrome.runtime.lastError) return reject(new Error(chrome.runtime.lastError.message));
      if (!r || !r.ok) return reject(new Error((r && r.error) || "That did not work."));
      resolve(r.value);
    }));
  }
  function h(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (v === null || v === undefined || v === false) return;
      if (k === "text") n.textContent = v; else if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v);
    });
    kids.flat().forEach((c) => { if (c !== null && c !== undefined && c !== false) n.append(c); });
    return n;
  }
  const btn = (text, fn, cls, attrs) => h("button", Object.assign({ type: "button", class: cls || "", text, onclick: fn }, attrs || {}));
  let uid = 0; const id = (p) => p + "-" + (++uid);
  function field(label, input, hint) { const i = input.id || (input.id = id("f")); return [h("label", { for: i, text: label }), input].concat(hint ? [h("p", { class: "hint", text: hint })] : []); }
  function say(text, err) { msg = { text, err: !!err }; const s = $("status"); if (s) { s.textContent = text; s.className = "status" + (err ? " err" : ""); } $("announce").textContent = text; }
  const act = (fn, done) => async () => { try { const v = await fn(); if (done) say(typeof done === "function" ? done(v) : done); await load(); } catch (e) { say(e.message, true); } };
  function download(name, obj) {
    const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" })), download: name });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  const slug = (t) => (t || "session").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "session";
  const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");
  // the page the researcher is on, when the browser lets the Companion know it; only web pages count
  async function currentTab() {
    try { const [t] = await chrome.tabs.query({ active: true, currentWindow: true }); return t && /^https?:/i.test(t.url || "") ? t : {}; } catch (e) { return {}; }
  }
  const fromExportS = (s) => !!(s && s.source && s.source.kind === "provider_export");
  const imported = (s) => !!(s && s.source && (s.source.kind === "provider_export" || s.source.kind === "pasted_conversation"));
  const statusText = (x) => x.source === "export" || imported(x) ? "imported" : x.status === "recording" ? "open" : x.status === "paused" ? "paused" : "closed";

  async function load() {
    state = await call("state");
    cur = state.activeId ? await call("get", { id: state.activeId }) : null;
    [...chosen].forEach((x) => { if (!state.sessions.some((s) => s.id === x)) chosen.delete(x); });
    render();
  }
  let busy = false;                  // a bulk import is running: the panel is redrawn once, when it ends
  chrome.runtime.onMessage.addListener((m) => { if (m && m.type === "changed" && !busy) load(); });

  // The indicator says whether the open session accepts what you add. It is never a sign of automatic recording.
  function indicator() {
    const ind = $("indicator"), sc = $("scope");
    ind.textContent = ""; sc.textContent = "";
    const live = cur && cur.status !== "stopped";
    ind.hidden = !live; sc.hidden = !live;
    if (!live) return;
    ind.className = "indicator " + (cur.status === "recording" ? "open" : "paused");
    ind.append(h("span", { class: "dot", "aria-hidden": "true" }), cur.status === "recording" ? "Session open: " + (cur.conversation.title || "untitled session") : "Session paused: nothing can be added");
    const svc = R.serviceOf(cur.conversation.url);
    sc.append((svc && svc.product ? svc.product + " · " : "") + "You add each turn: select it and right-click, or paste it here. The Companion does not read pages.");
  }

  function render() {
    indicator();
    main.textContent = "";
    main.append(h("p", { id: "status", class: "status" + (msg.err ? " err" : ""), role: "status", text: msg.text }));
    if (!state.consent) { main.append(...consentView()); return; }
    if (state.pending) main.append(pendingView());
    main.append(...startView());
    if (cur) main.append(...sessionView(cur).filter(Boolean));
    main.append(...sessionsView().filter(Boolean), footer());
  }

  function consentView() {
    const box = h("input", { type: "checkbox", id: "consentBox" });
    return [h("h2", { text: "Before you begin" }),
      h("ul", { class: "plain" },
        h("li", { text: "The Companion documents conversations with AI systems for research or teaching in Scholarly Prompt Lab, and keeps their provenance." }),
        h("li", { text: "Nothing is captured automatically. You drop a conversation you printed to PDF or saved, paste one you copied, import conversations from an AI service's official data export, or add each prompt and response yourself." }),
        h("li", { text: "It does not read web pages, keystrokes, unsent text, passwords or your browsing." }),
        h("li", { text: "Your sessions stay in this browser profile. Nothing is sent anywhere unless you export a file or transfer sessions you have approved to Scholarly Prompt Lab." }),
        h("li", { text: "Browser storage is not encrypted. Anyone with access to this browser profile can read it." }),
        h("li", { text: "Document only conversations you are entitled to use: check the AI service's terms, your institution's policies, and the consent of anyone whose words appear." })),
      h("label", { class: "check" }, box, "I understand how the Companion works and want to use it."),
      h("div", { class: "actions" }, btn("Continue", act(async () => { if (!box.checked) throw new Error("Tick the box first."); await call("consent", { value: true }); }, "Ready."))),
      h("p", { class: "hint" }, "Read the ", h("a", { href: "welcome.html", target: "_blank", text: "full explanation and privacy policy" }), ".")];
  }

  function pendingView() {
    const p = state.pending;
    const can = cur && cur.status === "recording";
    return h("div", { class: "notice warn" },
      h("p", {}, h("strong", { text: "Selected text waiting. " }), "From " + (p.pageTitle || p.url || "a page") + ", as " + (p.role === "ai" ? "the AI's response" : "your prompt") + ":"),
      h("p", { class: "turn-text", text: p.text.slice(0, 400) + (p.text.length > 400 ? "…" : "") }),
      h("div", { class: "actions" },
        can ? btn("Add it to this session", act(() => call("addPending", { id: cur.id, accept: true }), "Added.")) : h("span", { class: "hint", text: "Open a session below, then add it." }),
        btn("Discard it", act(() => call("addPending", { id: cur ? cur.id : "", accept: false }), "Discarded."), "ghost")));
  }

  // The researcher's choices that apply to every import: purpose, project and, for teaching, the activity.
  // They are kept in this browser profile, so they are chosen once.
  const prefs = { purpose: "research", projectLabel: "", activityId: "", studentIdentifier: "" };
  const keepPrefs = () => chrome.storage.local.set({ prefs }).catch(() => { /* kept for this panel only */ });
  function prefsView() {
    const purpose = h("select", { id: "stPurpose" }, h("option", { value: "research", text: "Research" }), h("option", { value: "teaching", text: "A teaching activity" }));
    purpose.value = prefs.purpose;
    const proj = h("input", { type: "text", id: "stProj", placeholder: "e.g. Declarations study", value: prefs.projectLabel });
    const act1 = h("input", { type: "text", id: "stAct", placeholder: "From your activity package, e.g. TA-…", value: prefs.activityId });
    const stud = h("input", { type: "text", id: "stStud", placeholder: "The pseudonym your instructor gave you", value: prefs.studentIdentifier });
    const teach = h("div", { hidden: prefs.purpose !== "teaching" }, ...field("Teaching activity identifier", act1), ...field("Your student identifier", stud, "Your instructor sees nothing until you export an approved record and submit it yourself."));
    purpose.addEventListener("change", () => { prefs.purpose = purpose.value; teach.hidden = purpose.value !== "teaching"; keepPrefs(); });
    proj.addEventListener("input", () => { prefs.projectLabel = proj.value.trim(); keepPrefs(); });
    act1.addEventListener("input", () => { prefs.activityId = act1.value.trim(); keepPrefs(); });
    stud.addEventListener("input", () => { prefs.studentIdentifier = stud.value.trim(); keepPrefs(); });
    return h("div", { class: "prefs" }, h("div", { class: "row2" }, h("div", {}, ...field("Purpose", purpose)), h("div", {}, ...field("Scholarly Prompt Lab project", proj))), teach);
  }

  function startView() {
    return [prefsView(), pasteImportView(), exportImportView(), individualTurnsView()];
  }

  /* ---------- 1. Import Conversation (the main way in): paste, or drop or choose a file ---------- */
  let pasted = null;                 // { html, text, result, fixes, title, platform, file, bytes, keepPdf }
  let pdfLib = null, pdfJob = null;
  // PDF.js, bundled with the Companion, runs in its own worker; it is loaded only when a PDF is chosen
  async function loadPdf() {
    if (!pdfLib) {
      pdfLib = await import(chrome.runtime.getURL("vendor/pdfjs/pdf.min.mjs"));
      pdfLib.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL("vendor/pdfjs/pdf.worker.min.mjs");
    }
    return pdfLib;
  }
  const FILE_TYPES = ".pdf,.html,.htm,.mhtml,.mht,.txt,.md,.markdown,application/pdf,text/html,text/plain,text/markdown,multipart/related";
  function pasteImportView() {
    const ta = h("textarea", { id: "pasteBox", rows: "4", placeholder: "Paste the conversation here (Ctrl+V)" });
    const out = h("div", { id: "pastePreview" });
    const read = (html, text, r0, bytes) => {
      const r = r0 || (html && X.fromHtml(html)) || X.fromText(text);
      const f = r.file || null;
      pasted = { html: html || "", text: f ? r.original || "" : text, result: r, fixes: {}, title: "", platform: r.platform, file: f, bytes: bytes || null, keepPdf: false,
        link: f && f.link ? f.link.url : "", linkFromFile: !!(f && f.link) };
      const firstPrompt = r.turns.find((t) => t.role === "researcher" && t.text);
      pasted.title = (f && f.title && !/^(chatgpt|claude|gemini|google gemini|copilot|perplexity|deepseek|grok)$/i.test(f.title) ? f.title : "") || (firstPrompt ? firstPrompt.text.replace(/\s+/g, " ").slice(0, 80) : "");
      drawPreview(out);
    };
    // a file the researcher saved or printed: read here, on this computer, as inert data
    const openFile = async (fl) => {
      if (!fl) return;
      out.textContent = ""; pasted = null;
      if (pdfJob) pdfJob.cancelled = true;
      try {
        const bytes = new Uint8Array(await fl.arrayBuffer());
        if (/\.pdf$/i.test(fl.name) || fl.type === "application/pdf" || (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46)) {
          const job = pdfJob = { cancelled: false };
          const prog = h("p", { class: "status", role: "status", id: "pdfProgress", text: "Opening " + fl.name + " on this computer…" });
          out.append(prog, h("div", { class: "actions" }, btn("Cancel", () => { job.cancelled = true; }, "ghost small-btn", { id: "pdfCancel" })));
          const lib = await loadPdf();
          const res = await self.SPL_PDF.read(lib, bytes.slice(), { isCancelled: () => job.cancelled, onProgress: (n, N) => { prog.textContent = "Reading page " + n + " of " + N + "…"; } });
          if (job !== pdfJob) return;
          pdfJob = null; out.textContent = "";
          if (res.pagesRead < res.pages) { out.append(h("p", { class: "status", text: "Cancelled after page " + res.pagesRead + " of " + res.pages + ". Nothing was imported. Choose the file again to read all of it." })); return; }
          ta.value = ""; read("", "", self.SPL_PDF.toImport(res, fl.name), bytes);
          return;
        }
        const r = X.fromFile(fl.name, bytes);
        if (r.error) throw new Error(r.error);
        ta.value = ""; read("", "", r);
      } catch (e) { pdfJob = null; pasted = null; out.textContent = ""; out.append(h("p", { class: "status err", text: e.message })); }
    };
    const file = h("input", { type: "file", id: "convFile", accept: FILE_TYPES });
    file.addEventListener("change", () => { openFile(file.files[0]); file.value = ""; });
    ta.addEventListener("paste", (e) => {
      const html = e.clipboardData && e.clipboardData.getData("text/html");
      const text = e.clipboardData && e.clipboardData.getData("text/plain");
      if (html || text) { e.preventDefault(); ta.value = text || ""; read(html, text || ""); }
    });
    let tm; ta.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(() => { if (ta.value.trim()) read("", ta.value); else { pasted = null; out.textContent = ""; } }, 300); });
    if (pasted) { if (!pasted.file) ta.value = pasted.text; setTimeout(() => drawPreview(out), 0); }
    const drop = h("label", { class: "dropzone", for: "convFile" }, h("strong", { text: "Drop a conversation file here" }), " or ", h("span", { class: "linkish", text: "choose a file" }),
      h("span", { class: "hint", text: "PDF (Ctrl+P → Save as PDF), HTML or MHTML (Ctrl+S), TXT or Markdown. Read on this computer; nothing in the file runs." }));
    const sec = h("section", { class: "way primary", "aria-labelledby": "way1" }, h("h2", { id: "way1", text: "Import Conversation" }),
      file, drop, ...field("Or paste the conversation", ta, "Select the whole conversation in your AI service, copy it (Ctrl+C) and paste it here. Nothing is read from the page; you copy or save it."), out);
    // drag and drop anywhere on this section
    ["dragenter", "dragover"].forEach((ev) => sec.addEventListener(ev, (e) => { if (e.dataTransfer && [...e.dataTransfer.types].includes("Files")) { e.preventDefault(); drop.classList.add("over"); } }));
    ["dragleave", "drop"].forEach((ev) => sec.addEventListener(ev, () => drop.classList.remove("over")));
    sec.addEventListener("drop", (e) => { if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) { e.preventDefault(); openFile(e.dataTransfer.files[0]); } });
    return sec;
  }
  const n0 = (n) => Number(n || 0).toLocaleString("en");
  function drawPreview(out) {
    out.textContent = "";
    if (!pasted) return;
    const r = pasted.result, fixes = pasted.fixes, pdf = r.pdf || null;
    const turns = X.applyCorrections(r.turns, fixes);
    const has = (t) => t.text && t.status !== "missing" && t.status !== "attachment-unprinted";
    const np = turns.filter((t) => t.role === "researcher" && has(t)).length, na = turns.filter((t) => t.role === "ai" && has(t)).length;
    const lost = turns.filter((t) => (t.role === "researcher" || t.role === "ai") && !has(t));
    const title = h("input", { type: "text", id: "pvTitle", value: pasted.title });
    title.addEventListener("input", () => { pasted.title = title.value; });
    const plat = h("select", { id: "pvPlatform" }, ["", "ChatGPT", "Claude", "Gemini", "Microsoft Copilot", "Perplexity", "DeepSeek", "Grok", "Le Chat", "Other"].map((v) => h("option", { value: v, text: v || "Not identified" })));
    plat.value = pasted.platform || "";
    plat.addEventListener("change", () => { pasted.platform = plat.value; });
    const link = h("input", { type: "url", id: "pvLink", value: pasted.link || "", placeholder: "https://…/share/…" });
    link.addEventListener("input", () => { pasted.link = link.value.trim(); pasted.linkFromFile = false; });
    const lk = pasted.link ? X.describeLink(pasted.link) : null;
    const open = r.flagged.filter((i) => !fixes[i]);
    const chars = pdf ? pdf.chars : (pasted.text || "").length;
    const completeness = pdf ? (pdf.completeness === "incomplete" ? "Incomplete: " + plural(lost.length, "speaker marker") + " with no recoverable text" : pdf.completeness === "unknown" ? "Unknown" : "No missing message bodies detected; completeness cannot be established from a printed copy")
      : r.incomplete ? "Incomplete: the saved page holds only part of the conversation" : "Cannot be established from a " + (pasted.file ? "saved file" : "copy");
    const rows = [
      ["Source", pasted.file ? pasted.file.type + " “" + pasted.file.name + "”" + (pdf ? ", " + plural(pdf.pages, "page") : "") : "Pasted copy", "pvSource"],
      ["Extracted", n0(chars) + " characters (" + r.method + ")", "pvChars"],
      pdf ? ["Speaker markers", n0(pdf.markers.researcher + pdf.markers.ai) + " (" + plural(pdf.markers.researcher, "prompt") + ", " + plural(pdf.markers.ai, "response") + ")", "pvMarkers"] : null,
      ["Recovered messages", plural(np, "prompt") + " and " + plural(na, "response"), "pvRecovered"],
      lost.length || pdf ? ["Missing message bodies", lost.length ? lost.length + " (" + plural(lost.filter((t) => t.role === "ai").length, "response") + ", " + plural(lost.filter((t) => t.role === "researcher").length, "prompt") + ")" + (lost.some((t) => t.status === "attachment-unprinted") ? "; " + lost.filter((t) => t.status === "attachment-unprinted").length + " of them only an image or attachment that was not printed" : "") : "None detected", "pvMissing"] : null,
      pdf && pdf.attachments ? ["Attachment-only turns", plural(pdf.attachments, "attachment card") + " (the attached file's content is not in the PDF)", "pvAttach"] : null,
      ["Unattributed sections", String(r.flagged.length), "pvUnattributed"],
      ["Completeness", completeness, "pvComplete"]
    ].filter(Boolean);
    const keep = pdf ? h("input", { type: "checkbox", id: "pvKeepPdf" }) : null;
    if (keep) { keep.checked = pasted.keepPdf; keep.addEventListener("change", () => { pasted.keepPdf = keep.checked; }); }
    out.append(h("div", { class: "preview" },
      h("dl", { class: "facts" }, rows.map(([k, v, id]) => [h("dt", { text: k }), h("dd", { id, text: v })]).flat()),
      ...field("Title", title), ...field("AI service" + (r.platform ? (r.platformFromLink ? " (identified from the address in the file)" : " (identified from the " + (pasted.file ? "file" : "copy") + ")") : ""), plat),
      ...field("Link to the conversation (optional)", link, (lk ? (lk.kind === "shared link" ? "A public shared link" : "The address of a conversation page") + (pasted.linkFromFile ? ", found in the file" : "") + ". " : "") + "Kept in the record as provenance only. The Companion never opens it, and it is not sent anywhere."),
      h("p", { class: "hint", text: "Destination: " + (prefs.projectLabel ? "project “" + prefs.projectLabel + "”" : "no project named yet (you choose the project when you add it in Scholarly Prompt Lab)") + "." }),
      r.notes.length ? h("ul", { class: "plain hint warnings", id: "pvWarnings" }, r.notes.map((w) => h("li", { text: w }))) : null,
      pdf ? h("p", { class: "hint", text: "A printed PDF is not an official export: it has no timestamps, models or other versions of a turn, and what the service did not show when you printed it is not in it." + (pdf.serviceVerified ? "" : " Speaker markers for this service have not yet been verified against a genuine printed conversation.") }) : null,
      r.flagged.length ? uncertainView(r, open) : null,
      keep ? h("label", { class: "check" }, keep, "Keep the original PDF with this session (in this browser only)") : null,
      np + na ? h("div", { class: "actions" }, btn("Import Conversation", act(async () => {
        const final = X.applyCorrections(r.turns, fixes).filter((t) => t.role === "researcher" || t.role === "ai");
        if (pasted.platform === "Other") pasted.platform = "";   // a service not named is recorded as not established
        const lnk = pasted.link ? X.describeLink(pasted.link) : null;
        if (pasted.link && !lnk) throw new Error("The link must start with https:// or http://. Correct it or leave it empty.");
        const res = await call("importPasted", Object.assign({}, prefs, { turns: final.map((t) => ({ role: t.role, text: t.text || "", status: t.status || "", pages: t.pages || null, reason: t.reason || "", note: t.note || "", marker: t.marker || "" })), title: pasted.title.trim(),
          meta: { platform: pasted.platform, platformBasis: pasted.platform ? (pasted.platform === r.platform ? (r.platformFromLink ? "link" : /markers/.test(r.method) ? "markers" : "labels") : "declared") : "", method: r.method,
            input: pasted.file ? "file" : "paste", fileName: pasted.file ? pasted.file.name : "", fileType: pasted.file ? pasted.file.type : "",
            link: lnk ? Object.assign(lnk, { basis: pasted.linkFromFile ? "file" : "researcher" }) : null,
            pdf: pdf ? { pages: pdf.pages, chars: pdf.chars, markers: pdf.markers.researcher + pdf.markers.ai, printedAt: pdf.printedAt, parser: pdf.parser, completeness: pdf.completeness, extractedAt: new Date().toISOString() } : null,
            incomplete: !!r.incomplete && !pdf, original: pasted.text, fingerprint: X.fingerprint(pasted.text), flagged: r.flagged.length, corrected: r.flagged.filter((i) => fixes[i] && fixes[i] !== "exclude").length, notes: r.notes } }));
        if (pdf && pasted.keepPdf && pasted.bytes) await self.SPLC.files.put(res.id, { name: pasted.file.name, type: "application/pdf", bytes: pasted.bytes, at: new Date().toISOString() });
        pasted = null;
        return res;
      }, (v) => "Imported: " + plural(v.turns, "message") + (v.gaps ? "; " + plural(v.gaps, "missing message") + " recorded in place" : "") + ". Review the session below, then export or transfer it."), "big", { id: "importConv" }),
        h("span", { class: "hint", text: "Imports " + plural(np + na, "message") + (lost.length ? " and records " + plural(lost.length, "missing message body", ) + " in its place" : "") + "." })) :
        h("p", { class: "status err", text: "No prompts or responses could be recovered. If the source has no speaker labels, use the service's official data export (below), or mark the speakers under “Sections to check”." }),
      expandTurns(turns)));
  }
  // Flagged sections only: everything identified with confidence needs no review.
  function uncertainView(r, open) {
    const box = h("details", { class: "uncertain", open: true }, h("summary", { text: "Sections to check (" + r.flagged.length + ")" }),
      h("p", { class: "hint", text: "These could not be attributed to a speaker with confidence. Their text is kept. Choose what each is, or leave it out of the turns (it stays in the original paste)." }));
    r.flagged.forEach((i) => {
      const t = r.turns[i];
      const sel = h("select", { id: "fx-" + i, "aria-label": "Section " + (i + 1) + ": what it is" },
        [["", t.role === "unknown" ? "Leave out of the turns" : "Keep as identified"], ["researcher", "My prompt"], ["ai", "The AI's response"], ["merge", "Part of the turn before"], ["exclude", "Leave out of the turns"]].map(([v, l]) => h("option", { value: v, text: l })));
      sel.value = pasted.fixes[i] || "";
      sel.addEventListener("change", () => { if (sel.value) pasted.fixes[i] = sel.value; else delete pasted.fixes[i]; drawPreview($("pastePreview")); const n = $("fx-" + i); if (n) n.focus(); });
      box.append(h("div", { class: "notice" }, h("p", { class: "hint", text: t.reason + ":" }), h("p", { class: "turn-text", text: t.text.slice(0, 600) + (t.text.length > 600 ? "…" : "") }), sel));
    });
    return box;
  }
  // A long conversation is previewed a few turns at a time, so the panel stays responsive.
  function expandTurns(turns) {
    const list = h("ol", { class: "plain mini" });
    let shown = 0;
    const more = h("div", { class: "actions" });
    const step = () => {
      turns.slice(shown, shown + 20).forEach((t) => {
        const who = t.role === "ai" ? "AI" : t.role === "researcher" ? "You" : "Unattributed", where = t.pages ? " (p. " + (t.pages[0] === t.pages[1] ? t.pages[0] : t.pages.join("–")) + ")" : "";
        const missing = !t.text || t.status === "missing" || t.status === "attachment-unprinted";
        list.append(h("li", { class: missing ? "missing" : "" }, h("strong", { text: who + where + ": " }), missing ? h("em", { text: "no text recovered: " + (t.reason || "the source has none") }) : (t.text.replace(/\s+/g, " ").slice(0, 160) + (t.text.length > 160 ? "…" : "")),
          t.status === "attachment" ? h("em", { text: " (attachment only)" }) : null, t.note ? h("em", { text: " (" + t.note + ")" }) : null));
      });
      shown = Math.min(turns.length, shown + 20);
      more.textContent = "";
      if (shown < turns.length) more.append(btn("Show " + Math.min(20, turns.length - shown) + " more of " + turns.length, step, "ghost small-btn"));
    };
    step();
    return h("details", { id: "pvTurns" }, h("summary", { text: "Preview the transcript (" + turns.length + " turns)" }), list, more);
  }

  /* ---------- 2. Import Official Data Export ---------- */
  let exp = null;                    // the export file being imported from: { r, picked, query }, kept while the panel is redrawn
  function exportImportView() {
    const file = h("input", { type: "file", id: "exFile", accept: ".zip,.json,application/zip,application/json" });
    const out = h("div", { id: "exOut" });
    file.addEventListener("change", async () => {
      out.textContent = "";
      const f = file.files[0]; if (!f) return;
      out.append(h("p", { class: "hint", role: "status", text: "Reading " + f.name + " on this computer…" }));
      try {
        const json = JSON.parse(await Z.conversationsJson(f));
        const r = P.readProviderExport(json);
        if (r.error) throw new Error(r.error);
        out.textContent = "";
        exp = { r, picked: new Set(), query: "" };
        showExport(out);
      } catch (e) { out.textContent = ""; out.append(h("p", { class: "status err", text: e.message })); }
      file.value = "";
    });
    if (exp) setTimeout(() => showExport(out), 0);
    return h("details", { class: "way", open: !!exp }, h("summary", { class: "way-title", text: "Import Official Data Export" }),
      h("p", { class: "hint", text: "ChatGPT (Settings → Data controls → Export data) and Claude (Settings → Privacy → Export data) send you a ZIP file. Choose it here, then import one, several or all of its conversations. Each keeps the service's timestamps, models where given, and every branch. The file is read on this computer." }),
      ...field("Data export file", file), out);
  }
  function showExport(out) {
    const r = exp.r, picked = exp.picked;
    let cancelled = false;
    const q = h("input", { type: "search", id: "exSearch", placeholder: "Words in a title or a message", value: exp.query });
    const list = h("ul", { class: "plain pick", id: "exList" });
    const count = h("p", { class: "hint", role: "status", id: "exCount" });
    const progress = h("p", { class: "status", role: "status", id: "exProgress" });
    const text = r.conversations.map((c) => (c.title + " " + c.nodes.map((n) => n.text).join(" ")).toLowerCase());
    let shown = [];
    const tell = () => { count.textContent = (q.value.trim() ? shown.length + " of " + r.conversations.length + " match. " : "") + picked.size + " of " + r.conversations.length + " selected."; };
    const draw = () => {
      list.textContent = "";
      const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
      shown = r.conversations.map((c, i) => i).filter((i) => words.every((w) => text[i].includes(w)));
      shown.slice(0, 200).forEach((i) => {
        const c = r.conversations[i];
        const branches = c.nodes.length - P.providerPath(c).length;
        const box = h("input", { type: "checkbox", id: "ex-" + i }); box.checked = picked.has(i);
        box.addEventListener("change", () => { if (box.checked) picked.add(i); else picked.delete(i); tell(); });
        list.append(h("li", {}, h("label", { class: "check", for: "ex-" + i }, box, h("span", {}, h("strong", { text: c.title || "Untitled conversation" }),
          h("span", { class: "hint", text: " · " + (c.created ? c.created.slice(0, 10) + " · " : "") + plural(c.nodes.length, "message") + (branches > 0 ? " · " + plural(branches, "message") + " on other branches" : "") + (c.linearAssumed ? " · order as listed" : "") })))));
      });
      if (shown.length > 200) list.append(h("li", { class: "hint", text: "The first 200 are listed; Select all includes every match." }));
      tell();
    };
    q.addEventListener("input", () => { exp.query = q.value; draw(); });
    // imports in small batches: progress is shown, it can be cancelled, and every conversation already imported is complete
    const run = async (indices) => {
      cancelled = false;
      const cancel = btn("Cancel", () => { cancelled = true; }, "ghost small-btn", { id: "exCancel" });
      out.querySelector(".actions").append(cancel);
      let imported = 0, skipped = 0;
      busy = true;
      try {
        for (let k = 0; k < indices.length && !cancelled; k += 10) {
          const batch = indices.slice(k, k + 10).map((i) => r.conversations[i]);
          const v = await call("importConversations", Object.assign({ conversations: batch }, prefs));
          imported += v.imported; skipped += v.skipped;
          progress.textContent = "Imported " + Math.min(k + 10, indices.length) + " of " + indices.length + "…";
        }
        progress.textContent = (cancelled ? "Cancelled. " : "") + plural(imported, "conversation") + " imported as sessions" + (skipped ? "; " + skipped + " already imported were not added again" : "") + "." + (cancelled ? " Those imported before you cancelled are complete; choose Import again to continue (they will not be added twice)." : " Review them under Your sessions, then export or transfer them.");
        say(progress.textContent);
      } catch (e) { say(e.message + " Conversations imported before the error are complete and kept.", true); }
      cancel.remove();
      busy = false;
      exp.done = (exp.done || 0) + imported;
      const done = progress.textContent;
      await load();
      const pr = $("exProgress"); if (pr) pr.textContent = done;
    };
    out.append(h("p", { class: "hint", text: plural(r.conversations.length, "conversation") + " in the " + r.provider + ". " + (exp.done ? plural(exp.done, "conversation") + " imported from it so far." : "Nothing has been imported yet.") }),
      ...field("Search", q), count, list,
      h("div", { class: "actions" },
        btn("Select all", () => { shown.forEach((i) => picked.add(i)); draw(); }, "ghost small-btn"),
        btn("Deselect all", () => { picked.clear(); draw(); }, "ghost small-btn"),
        btn("Close this file", () => { exp = null; out.textContent = ""; }, "ghost small-btn")),
      h("div", { class: "actions" },
        btn("Import selected conversations", async () => { if (!picked.size) { say("Select at least one conversation.", true); return; } await run([...picked]); }, ""),
        btn("Import all conversations", async () => {
          if (!confirm("Import all " + r.conversations.length + " conversations in this file? An export usually contains every conversation in your account, including unrelated or sensitive ones. Each will be kept in this browser until you delete it.")) return;
          await run(r.conversations.map((c, i) => i));
        }, "ghost")),
      progress);
    draw();
  }

  /* ---------- 3. Add Individual Turns ---------- */
  function individualTurnsView() {
    if (cur && cur.status !== "stopped") return null;
    const title = h("input", { type: "text", id: "stTitle", placeholder: "e.g. Equality clauses, conversation 1" });
    currentTab().then((t) => { if (t.title && !title.value) title.value = t.title.slice(0, 120); });
    return h("details", { class: "way" }, h("summary", { class: "way-title", text: "Add Individual Turns" }),
      h("p", { class: "hint", text: "For selective documentation: open a session, then add the prompts and responses you choose, by selecting them on the page and right-clicking, or by pasting them." }),
      ...field("Name of the session", title),
      h("div", { class: "actions" }, btn("Open a session", act(async () => {
        const t = await currentTab();
        await call("start", Object.assign({}, prefs, { title: title.value.trim(), url: t.url || "" }));
      }, "Session open. Select a prompt or response on the page and right-click, or paste below."))));
  }

  function sessionView(s) {
    const c = S.counts(s);
    const out = [h("h2", { text: s.conversation.title || "Untitled session" }),
      fromExportS(s) ? h("p", { class: "hint", text: "Imported from the " + s.source.provider + (s.source.created ? ", conversation of " + s.source.created.slice(0, 10) : "") + ". Times and models are the service's own." }) : null,
      s.source && s.source.kind === "pasted_conversation" ? h("p", { class: "hint", text: (s.source.input === "file" ? "Imported from a conversation you " + (s.source.fileType === "PDF" ? "printed to PDF" : "saved") + " (" + s.source.fileType + ", “" + s.source.fileName + "”)" : "Imported from a conversation you copied and pasted") + (s.source.platform ? " (" + s.source.platform + ")" : "") + ". The wording is as in the source; no timestamps, models or branches are taken from it." + (s.source.link ? " Link kept as provenance: " + s.source.link.url : "") }) : null,
      h("p", { class: "counts", text: plural(c.prompts, "prompt") + " · " + plural(c.responses, "response") + (c.branches ? " · " + c.branches + " edited or regenerated" : "") + " · " + plural(c.marks, "claim") + " marked · " + s.sessionId }),
      h("div", { class: "actions" },
        s.status === "recording" ? btn("Pause", act(() => call("control", { id: s.id, action: "pause" }), "Paused."), "ghost") : null,
        s.status === "paused" ? btn("Resume", act(() => call("control", { id: s.id, action: "resume" }), "Session open again."), "") : null,
        s.status !== "stopped" ? btn("Close session", act(() => call("control", { id: s.id, action: "stop" }), "Closed. Review the session, then export or transfer it."), "ghost") : null)];
    if (s.status === "recording") out.push(...addView(s));
    out.push(conversationView(s));
    if (s.source && s.source.kind === "pasted_conversation") out.push(supplementView(s));
    if (s.source && s.source.kind === "pasted_conversation" && s.source.original) {
      const pre = h("pre", { class: "turn-text original" });
      const d = h("details", {}, h("summary", { text: s.source.input === "file" ? "Compare with the text of the " + (s.source.fileType === "PDF" ? "PDF" : "saved file") : "Compare with the original paste" }), pre);
      d.addEventListener("toggle", () => { if (d.open && !pre.textContent) pre.textContent = s.source.original; });
      out.push(d);
      if (s.source.fileType === "PDF") {
        const holder = h("div", { class: "actions" });
        self.SPLC.files.has(s.id).then((yes) => { if (yes) holder.append(btn("Download the original PDF", async () => { const f = await self.SPLC.files.get(s.id); const a = h("a", { href: URL.createObjectURL(new Blob([f.bytes], { type: "application/pdf" })), download: f.name || "conversation.pdf" }); document.body.append(a); a.click(); a.remove(); }, "ghost small-btn", { id: "origPdf" })); }).catch(() => {});
        out.push(holder);
      }
    }
    out.push(claimsView(s), annotationsView(s), declaredView(s), redactionView(s), reviewView(s));
    return out;
  }

  function addView(s) {
    const ta = h("textarea", { id: "addText", rows: "4", placeholder: "Paste a prompt you submitted, or the AI's complete response" });
    const rel = h("select", { id: "addRel" }, h("option", { value: "", text: "A new turn" }), s.turns.map((t) => h("option", { value: t.turnId, text: (t.role === "ai" ? "A regenerated version of " : "An edited version of ") + t.turnId })));
    const add = (role) => act(async () => {
      const base = s.turns.find((t) => t.turnId === rel.value);
      if (base && base.role !== role) throw new Error("A " + (role === "ai" ? "response" : "prompt") + " can only be another version of a " + (role === "ai" ? "response." : "prompt."));
      const t = await currentTab();
      await call("add", { id: s.id, item: { role, text: ta.value, via: "paste", url: t.url || "", pageTitle: t.title || "", editedFrom: role === "researcher" ? rel.value : "", regeneratedFrom: role === "ai" ? rel.value : "" } });
    }, "Added.");
    return [h("details", { open: !s.turns.length },
      h("summary", { text: "Add a turn by pasting" }),
      ...field("Text", ta, "Add only prompts you have submitted and responses that are complete."), ...field("It is", rel),
      h("div", { class: "actions" }, btn("Add as my prompt", add("researcher")), btn("Add as the AI's response", add("ai"), "ghost")))];
  }
  // Turns are shown 25 at a time, so a conversation of a thousand turns stays responsive.
  /* ---------- the conversation: cards, search, filters, missing messages in place (0.4.1) ---------- */
  const RP = self.SPLC.repair;
  const nav = {};                    // per session: { q, filter, open: Set, all, shown }
  const day = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "");
  const pagesOf = (p) => (p ? "page " + (p[0] === p[1] ? p[0] : p[0] + "–" + p[1]) : "");
  // how a message reached this session, and whether a time is known for it
  function provenanceLine(s, t) {
    const sp = t.supplied || {};
    if (t.via === "repair") return "Restored by you on " + day(sp.at) + ", pasted into the gap" + (sp.gapPage ? " (page " + sp.gapPage + " of the source)" : "") + " · no interaction time";
    if (t.via === "supplement") return "From " + (sp.source || "a supplementary copy") + " (" + (sp.supplement || "") + "), confirmed by you on " + day(sp.at) + (t.fillsGap ? " · fills a missing message" + (sp.gapPage ? " (page " + sp.gapPage + ")" : "") : " · not in the original source") + " · no interaction time";
    if (t.via === "export") return "From the AI service's data export · " + (t.providerTime ? new Date(t.providerTime).toLocaleString() : "time not in the export");
    if (t.via === "paste-conversation") {
      const src = s.source || {};
      if (src.fileType === "PDF") return "From the printed PDF" + (t.sourcePages ? ", " + pagesOf(t.sourcePages) : "") + (t.attachmentOnly ? " · attachment card only" : "") + " · no time in a PDF";
      if (src.input === "file") return "From the saved " + (src.fileType || "file") + " · no time in the file";
      return "From the pasted copy · no time in a copy";
    }
    return (VIA[t.via] || "added") + " by you · added at " + new Date(t.observedAt).toLocaleTimeString();
  }
  const VIA = { selection: "Selected", paste: "Pasted" };
  const roleName = (r) => (r === "ai" ? "AI response" : "Prompt");
  function conversationView(s) {
    const n = nav[s.id] || (nav[s.id] = { q: "", filter: "all", open: new Set(), all: false, shown: 50 });
    const seq = RP.sequence(s), st = RP.status(s);
    const marked = new Set(s.marks.map((m) => m.turnId));
    const wrap = h("section", { class: "conv", "aria-labelledby": "convHead" }, h("h3", { id: "convHead", text: "The conversation" }));
    if (s.gaps && s.gaps.length) {
      wrap.append(h("p", { class: st.missing ? "notice warn" : "notice", id: "completeness", text: st.missing
        ? "Partial record: " + plural(st.missing, "message") + " missing (" + plural(st.open.prompts, "prompt") + ", " + plural(st.open.responses, "response") + (st.open.unknown ? ", " + st.open.unknown + " either" : "") + ")." + (st.restored.repair + st.restored.supplement ? " Restored so far: " + (st.restored.repair + st.restored.supplement) + " (" + st.restored.repair + " pasted by you, " + st.restored.supplement + " from supplementary copies)." : "") + " Missing messages are shown in their places; paste one to restore it."
        : "No message is still missing: " + (st.restored.repair + st.restored.supplement) + " restored (" + st.restored.repair + " pasted by you, " + st.restored.supplement + " from supplementary copies). Completeness still cannot be established from the sources." }));
    }
    if (!seq.length) { wrap.append(h("p", { class: "hint", text: "None yet." })); return wrap; }
    const q = h("input", { type: "search", id: "cvSearch", placeholder: "Search this conversation", value: n.q, "aria-label": "Search this conversation" });
    const filters = [["all", "All"], ["researcher", "Prompts"], ["ai", "AI responses"], ["missing", "Missing (" + st.missing + ")"], ["claims", "With claims"], ["supplied", "Supplied by you"]];
    const fsel = h("select", { id: "cvFilter", "aria-label": "Show" }, filters.map(([v, l]) => h("option", { value: v, text: l })));
    fsel.value = n.filter;
    const count = h("p", { class: "hint", role: "status", id: "cvCount" });
    const list = h("ol", { class: "turns cards", id: "cvList" });
    const more = h("div", { class: "actions" });
    const draw = () => {
      const needle = n.q.trim().toLowerCase();
      const keep = seq.filter((x) => {
        if (x.kind === "gap") return !needle && (n.filter === "all" || n.filter === "missing" || n.filter === x.role);
        const t = x.turn;
        if (needle && t.text.toLowerCase().indexOf(needle) === -1) return false;
        return n.filter === "all" || n.filter === t.role || (n.filter === "claims" && marked.has(t.turnId)) || (n.filter === "supplied" && (t.via === "repair" || t.via === "supplement"));
      });
      list.textContent = ""; more.textContent = "";
      keep.slice(0, n.shown).forEach((x) => list.append(x.kind === "gap" ? gapCard(s, x) : turnCard(s, x.turn, n, marked, !!needle)));
      count.textContent = (needle || n.filter !== "all" ? keep.length + " of " + seq.length + " shown" : seq.length + " messages and gaps") + (keep.length > n.shown ? ", the first " + n.shown + " listed" : "") + ".";
      if (keep.length > n.shown) more.append(btn("Show " + Math.min(50, keep.length - n.shown) + " more", () => { n.shown += 50; draw(); }, "ghost small-btn", { id: "cvMore" }));
    };
    let tm; q.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(() => { n.q = q.value; n.shown = 50; draw(); }, 150); });
    fsel.addEventListener("change", () => { n.filter = fsel.value; n.shown = 50; draw(); });
    wrap.append(h("div", { class: "cv-tools" }, q, fsel,
      btn("Expand all", () => { n.all = true; n.open.clear(); draw(); }, "ghost small-btn", { id: "cvExpand" }),
      btn("Collapse all", () => { n.all = false; n.open.clear(); draw(); }, "ghost small-btn", { id: "cvCollapse" })), count, list, more);
    draw();
    return wrap;
  }
  // a missing message, in its place: what is known about it, and a way to restore it by pasting
  function gapCard(s, x) {
    const g = x.gap, who = x.role ? roleName(x.role) : "Message (prompt or AI response)";
    const ta = h("textarea", { rows: "4", id: "rp-" + g.id, placeholder: "Paste the " + (x.role === "ai" ? "AI's response" : x.role === "researcher" ? "prompt" : "message") + " exactly as it was in the conversation" });
    const role = x.role ? null : h("select", { "aria-label": "Speaker of the restored message" }, h("option", { value: "researcher", text: "Prompt" }), h("option", { value: "ai", text: "AI response" }));
    const go = async (allowDuplicate) => {
      try {
        const r = await call("repairGap", { id: s.id, gapId: g.id, role: role ? role.value : x.role, text: ta.value, allowDuplicate });
        if (r && r.warning) { if (confirm(r.warning)) return go(true); say("Nothing restored.", true); return; }
        say("Restored as " + r.turnId + ". It is marked as supplied by you, with today's date and no interaction time.");
        await load();
      } catch (e) { say(e.message, true); }
    };
    return h("li", { class: "gap", id: "gap-" + g.id },
      h("p", {}, h("strong", { text: "Missing: " + who }), h("span", { class: "hint", text: " · " + (g.page ? "page " + g.page + " of the source · " : "") + (g.kind === "attachment_not_printed" ? "an image or attached file that was not printed" : "no text in the source") + " · " + g.id })),
      h("details", {}, h("summary", { text: "Restore this message" }),
        h("p", { class: "hint", text: "Paste the message from the original conversation. It is kept as supplied by you, with the date and method, separately from what the source contained." }),
        ...(role ? field("It is", role) : []), ...field("Text of the missing message", ta),
        h("div", { class: "actions" }, btn("Restore", () => go(false), "small-btn", { id: "rpGo-" + g.id }))));
  }
  // a one-line preview: formatting marks left out (the message itself is never changed)
  const snippet = (x) => { const v = x.replace(/```[a-z0-9+-]*/gi, " ").replace(/\*\*|__|`/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/^\s*(#+|-|\|)\s*/gm, "").replace(/\s+/g, " ").trim(); return v.slice(0, 120) + (v.length > 120 ? "…" : ""); };
  function turnCard(s, t, n, marked, searching) {
    const open = n.all || n.open.has(t.turnId) || searching;
    const supplied = t.via === "repair" || t.via === "supplement";
    const d = h("details", { class: "card" + (supplied ? " supplied" : ""), open });
    const sum = h("summary", {},
      h("span", { class: "card-head" }, h("strong", { text: t.turnId + " · " + roleName(t.role) }),
        supplied ? h("span", { class: "tag", text: t.via === "repair" ? "restored by you" : "from a supplementary copy" }) : null,
        marked.has(t.turnId) ? h("span", { class: "tag", text: "claim" }) : null,
        t.contentOrigins && t.contentOrigins.length ? h("span", { class: "tag", text: "material from elsewhere" }) : null,
        t.editedFrom ? h("span", { class: "tag", text: "edited from " + t.editedFrom }) : null, t.regeneratedFrom ? h("span", { class: "tag", text: "regenerated from " + t.regeneratedFrom }) : null,
        t.via === "export" && t.onActivePath === false ? h("span", { class: "tag", text: "other branch" }) : null),
      h("span", { class: "card-prov hint", text: provenanceLine(s, t) }),
      open ? null : h("span", { class: "card-snippet", text: snippet(t.text) }));
    d.append(sum);
    const fill = () => { if (!d.querySelector(".turn-text")) d.append(...turnBody(s, t)); };
    if (open) fill();
    d.addEventListener("toggle", () => { if (d.open) { n.open.add(t.turnId); fill(); const sn = sum.querySelector(".card-snippet"); if (sn) sn.remove(); } else n.open.delete(t.turnId); });
    return h("li", { id: "card-" + t.turnId }, d);
  }
  function turnBody(s, t) {
    const text = h("div", { class: "turn-text", tabindex: "0", text: t.text, "aria-label": t.turnId + " text" });
    const markNote = h("input", { type: "text", placeholder: "Why to examine it (optional)" });
    const markKey = h("input", { type: "text", placeholder: "Comparable label (optional)" });
    const mark = h("details", {}, h("summary", { text: "Mark a claim in " + t.turnId }),
      h("p", { class: "hint", text: "Select the passage in the text above, then choose Mark. Without a selection, the whole turn is marked. Marking a claim does not say who originated it." }),
      ...field("Note", markNote), ...field("Label", markKey),
      h("div", { class: "actions" }, btn("Mark", act(() => {
        const sel = String(window.getSelection() || "").trim();
        return call("mark", { id: s.id, turnId: t.turnId, text: sel && t.text.includes(sel) ? sel : t.text, note: markNote.value, key: markKey.value });
      }, "Marked for Claim History."), "small-btn")));
    const ann = h("input", { type: "text", placeholder: "Your annotation" });
    const annBox = h("details", {}, h("summary", { text: "Annotate " + t.turnId }), ...field("Annotation", ann),
      h("div", { class: "actions" }, btn("Add annotation", act(() => call("annotate", { id: s.id, turnId: t.turnId, text: ann.value }), "Annotation added."), "small-btn")));
    return [h("p", { class: "hint", text: t.role === "ai" ? "Speaker: the AI system (as the source records it)." : "Speaker: submitted by the researcher. Who wrote material inside it is a separate question: declare it below if it matters." }),
      text, originsView(s, t), mark, annBox,
      h("div", { class: "actions" }, btn("Remove " + t.turnId, act(() => { if (!confirm("Remove " + t.turnId + " from this session? Its removal is recorded" + (t.fillsGap ? ", and the gap it filled is reopened." : ".")) ) throw new Error("Nothing removed."); return call("removeTurn", { id: s.id, turnId: t.turnId }); }, "Removed."), "danger small-btn"))];
  }
  // where material in the message came from, declared by the researcher; never inferred
  function originsView(s, t) {
    const list = (t.contentOrigins || []).map((c) => h("li", {}, h("span", { text: RP.ORIGIN_TYPES[c.type] + (c.from ? " — " + c.from : "") + (c.excerpt ? ": “" + c.excerpt.slice(0, 160) + (c.excerpt.length > 160 ? "…" : "") + "”" : " (the whole message)") + (c.note ? " · " + c.note : "") + " · declared by you, " + day(c.at) }),
      " ", btn("Withdraw", act(() => call("removeOrigin", { id: s.id, turnId: t.turnId, originId: c.id }), "Withdrawn."), "ghost small-btn")));
    const type = h("select", { "aria-label": "Kind of material" }, Object.keys(RP.ORIGIN_TYPES).map((k) => h("option", { value: k, text: RP.ORIGIN_TYPES[k] })));
    const from = h("input", { type: "text", placeholder: "e.g. another AI system, an author, DOC-02" });
    const excerpt = h("textarea", { rows: "2", placeholder: "Leave empty for the whole message, or copy the passage exactly" });
    const note = h("input", { type: "text", placeholder: "Optional note" });
    return h("details", { class: "origins", open: !!(t.contentOrigins && t.contentOrigins.length) },
      h("summary", { text: "Material from elsewhere (" + (t.contentOrigins || []).length + ")" }),
      list.length ? h("ul", { class: "plain" }, list) : null,
      h("p", { class: "hint", text: "Optional. Records, as you declare it, that this message contains material not written for it. The speaker and the wording stay as they are; nothing is inferred, and no intellectual contribution is attributed to anyone." }),
      ...field("Kind", type), ...field("From (optional)", from), ...field("Passage (optional)", excerpt),
      h("div", { class: "actions" }, btn("Use the selected passage", () => { const sel = String(window.getSelection() || "").trim(); if (sel) excerpt.value = sel; }, "ghost small-btn"), btn("Declare", act(() => call("declareOrigin", { id: s.id, turnId: t.turnId, origin: { type: type.value, from: from.value, excerpt: excerpt.value, note: note.value } }), "Declared."), "small-btn")),
      ...field("Note", note));
  }
  /* ---------- supplementing from another copy ---------- */
  let sup = null;                    // { sid, turns, meta, plan, accepted }
  function supplementView(s) {
    const box = h("details", { class: "supplement", id: "supBox", open: !!(sup && sup.sid === s.id) },
      h("summary", { text: "Supplement from another copy" }),
      h("p", { class: "hint", text: "Paste another copy of this conversation, or choose a file (PDF, HTML, MHTML, TXT, Markdown). Messages are compared on this computer; identical ones are never added twice, and nothing changes until you confirm. Messages worded differently are never overwritten." }));
    const ta = h("textarea", { id: "supPaste", rows: "4", placeholder: "Paste the other copy here" });
    const file = h("input", { type: "file", id: "supFile", accept: FILE_TYPES });
    const out = h("div", { id: "supOut" });
    const plan = async (turns, meta) => {
      out.textContent = "";
      const p = await call("supplementPlan", { id: s.id, turns });
      sup = { sid: s.id, turns, meta, plan: p, accepted: {} };
      p.proposals.forEach((x) => { if (x.type === "fill" && x.certain) sup.accepted[x.id] = true; });
      drawPlan(s, out);
    };
    const fromText = (html, text) => { const r = (html && X.fromHtml(html)) || X.fromText(text); return r.turns.filter((t) => t.role === "researcher" || t.role === "ai"); };
    ta.addEventListener("paste", (e) => {
      const html = e.clipboardData && e.clipboardData.getData("text/html"), text = e.clipboardData && e.clipboardData.getData("text/plain");
      if (!html && !text) return;
      e.preventDefault(); ta.value = text || "";
      plan(fromText(html, text || ""), { label: "a pasted copy", kind: "paste" }).catch((er) => say(er.message, true));
    });
    file.addEventListener("change", async () => {
      const fl = file.files[0]; if (!fl) return; file.value = "";
      try {
        const bytes = new Uint8Array(await fl.arrayBuffer());
        let turns, type;
        if (/\.pdf$/i.test(fl.name) || fl.type === "application/pdf") { out.textContent = "Reading " + fl.name + "…"; const r = self.SPL_PDF.toImport(await self.SPL_PDF.read(await loadPdf(), bytes), fl.name); turns = r.turns; type = "PDF"; }
        else { const r = X.fromFile(fl.name, bytes); if (r.error) throw new Error(r.error); turns = r.turns; type = r.file.type; }
        await plan(turns.filter((t) => (t.role === "researcher" || t.role === "ai") && t.text), { label: "“" + fl.name + "” (" + type + ")", kind: "file", fileName: fl.name, fileType: type });
      } catch (er) { out.textContent = ""; out.append(h("p", { class: "status err", text: er.message })); }
    });
    box.append(...field("Paste another copy", ta), ...field("Or choose a file", file), out);
    if (sup && sup.sid === s.id) setTimeout(() => drawPlan(s, out), 0);
    return box;
  }
  function drawPlan(s, out) {
    out.textContent = "";
    const p = sup.plan, c = p.counts;
    out.append(h("dl", { class: "facts", id: "supFacts" }, [["Messages in the copy", c.incoming], ["Already in the conversation", c.matched + " (not added again)"], ["Missing messages it can restore", c.fills + (c.uncertain ? " (" + c.uncertain + " need your check)" : "")],
      ["Worded differently", c.differs + " (never overwritten)"], ["Not in the original source", c.inserts], ["Still missing afterwards", Math.max(0, c.gapsLeft)]].map(([k, v]) => [h("dt", { text: k }), h("dd", { text: String(v) })]).flat()));
    if (!p.proposals.length) { out.append(h("p", { class: "hint", text: "Nothing to add: every message in the copy is already in the conversation, or the copy holds no messages." })); return; }
    const label = { fill: "Restore a missing message", insert: "Add a message the original source did not have", differs: "Record a different wording (the existing wording is kept)" };
    const ol = h("ol", { class: "plain proposals", id: "supList" });
    p.proposals.forEach((x) => {
      const box = h("input", { type: "checkbox", id: "sp-" + x.id }); box.checked = !!sup.accepted[x.id];
      box.addEventListener("change", () => { if (box.checked) sup.accepted[x.id] = true; else delete sup.accepted[x.id]; });
      const where = x.type === "fill" ? "gap " + x.gapId + (x.gapPage ? ", page " + x.gapPage : "") : x.type === "insert" ? "after " + (x.afterTurnId || "the start") : "in " + x.turnId + " (" + Math.round(x.similarity * 100) + "% alike)";
      ol.append(h("li", { class: x.certain ? "" : "uncertain" },
        h("label", { class: "check", for: "sp-" + x.id }, box, h("span", {}, h("strong", { text: label[x.type] }), " · " + roleName(x.role) + " · " + where + (x.certain ? "" : " · check before accepting"))),
        x.why ? h("p", { class: "hint", text: x.why }) : null,
        x.type === "differs" ? h("p", { class: "turn-text", text: "Existing: " + x.existing.slice(0, 300) + (x.existing.length > 300 ? "…" : "") }) : null,
        h("p", { class: "turn-text", text: (x.type === "differs" ? "Copy: " : "") + x.text.slice(0, 400) + (x.text.length > 400 ? "…" : "") })));
    });
    out.append(ol, h("div", { class: "actions" },
      btn("Apply the ticked changes", act(async () => {
        const n = Object.keys(sup.accepted).length;
        if (!n) throw new Error("Tick at least one change, or close this.");
        const r = await call("supplementApply", { id: s.id, turns: sup.turns, accepted: sup.accepted, meta: Object.assign({ signature: RP.signature(p) }, sup.meta) });
        sup = null;
        return r;
      }, (r) => "Applied: " + r.result.filled.length + " restored, " + r.result.inserted.length + " added, " + r.result.differences + " differences recorded" + (r.result.skipped ? ", " + r.result.skipped + " skipped as duplicates" : "") + ". Nothing was overwritten."), "", { id: "supApply" }),
      btn("Cancel", () => { sup = null; out.textContent = ""; }, "ghost")));
  }

  function claimsView(s) {
    const box = h("details", { open: !!s.marks.length }, h("summary", { text: "Claims marked for Claim History (" + s.marks.length + ")" }),
      h("p", { class: "hint", text: "A marked claim is something to examine in Scholarly Prompt Lab. The Companion never records it as accepted, rejected or verified." }));
    s.marks.forEach((m) => {
      const type = h("select", {}, S.DEVELOPMENTS.map((d) => h("option", { value: d, text: d.replace(/_/g, " ") })));
      const turn = h("select", {}, s.turns.map((t) => h("option", { value: t.turnId, text: t.turnId })));
      const note = h("input", { type: "text", placeholder: "What happened to the claim there" });
      box.append(h("div", { class: "notice" },
        h("p", {}, h("strong", { text: m.id + " " }), "in " + m.turnId + (m.key ? " · " + m.key : "") + (m.exact ? "" : " · wording not found exactly")),
        h("p", { class: "turn-text", text: m.text }),
        (() => { const t = s.turns.find((x) => x.turnId === m.turnId); return t && t.contentOrigins && t.contentOrigins.length ? h("p", { class: "hint", text: "In " + m.turnId + ", you declared material from elsewhere: " + t.contentOrigins.map((c) => RP.ORIGIN_TYPES[c.type].toLowerCase() + (c.from ? " (" + c.from + ")" : "")).join("; ") + ". This is not a finding about who originated the claim." }) : null; })(),
        m.developments.length ? h("ul", { class: "plain" }, m.developments.map((d) => h("li", { text: d.turnId + ": " + d.type.replace(/_/g, " ") + (d.note ? " (" + d.note + ")" : "") }))) : null,
        h("details", {}, h("summary", { text: "Record how it developed" }), ...field("Development", type), ...field("At turn", turn), ...field("Note", note),
          h("div", { class: "actions" }, btn("Record", act(() => call("develop", { id: s.id, claimId: m.id, turnId: turn.value, development: type.value, note: note.value }), "Recorded."), "small-btn")))));
    });
    return box;
  }
  function annotationsView(s) {
    if (!s.annotations.length) return null;
    return h("details", {}, h("summary", { text: "Annotations (" + s.annotations.length + ")" }), h("ul", { class: "plain" }, s.annotations.map((a) => h("li", { text: (a.turnId ? a.turnId + ": " : "") + a.text }))));
  }
  function declaredView(s) {
    const model = h("input", { type: "text", value: s.declared.model, placeholder: "Only if you know it, e.g. from the service's model menu" });
    const notes = h("textarea", { rows: "2" }); notes.value = s.declared.notes;
    const proj = h("input", { type: "text", value: s.project.label });
    return h("details", {}, h("summary", { text: "What you declare about this session" }),
      fromExportS(s) ? null : h("div", {}, ...field("AI model, as you know it", model, "Recorded as declared by you, for confirmation in Scholarly Prompt Lab. The Companion never guesses a model.")),
      ...field("Scholarly Prompt Lab project", proj), ...field("Notes", notes),
      h("div", { class: "actions" }, btn("Save", act(() => call("update", { id: s.id, fields: Object.assign({ notes: notes.value, projectLabel: proj.value }, fromExportS(s) ? {} : { model: model.value }) }), "Saved."), "small-btn")));
  }
  function redactionView(s) {
    const list = h("div", {});
    const term = h("input", { type: "text", placeholder: "Text to redact" });
    const reason = h("input", { type: "text", placeholder: "e.g. name of a participant" });
    return h("details", {}, h("summary", { text: "Review and redact (" + s.redaction.terms.length + ")" }),
      h("p", { class: "hint", text: "Redacted terms are replaced in every export and transfer. Your session keeps the original text in this browser." }),
      s.redaction.terms.length ? h("ul", { class: "plain" }, s.redaction.terms.map((t) => h("li", {}, "“" + t.text + "” → [redacted: " + t.reason + "] ", btn("Remove", act(() => call("redact", { id: s.id, term: t.text, remove: true }), "Removed."), "ghost small-btn")))) : null,
      ...field("Term", term), ...field("Reason", reason),
      h("div", { class: "actions" }, btn("Redact this term", act(() => call("redact", { id: s.id, term: term.value.trim(), reason: reason.value.trim() || "redacted" }), "Redacted in exports."), "small-btn"),
        btn("Suggest terms to check", async () => {
          try {
            const sg = await call("suggest", { id: s.id });
            list.textContent = "";
            if (!sg.length) { list.append(h("p", { class: "hint", text: "No email addresses, telephone numbers, long numbers or links with keys were found. Names and other identifying details still need your own review." })); return; }
            list.append(h("p", { class: "hint", text: "Suggestions only. Redact the ones that identify someone." }), h("ul", { class: "plain" }, sg.map((x) => h("li", {}, x.label + ": “" + x.text + "” ", btn("Redact", act(() => call("redact", { id: s.id, term: x.text, reason: x.label.toLowerCase() }), "Redacted in exports."), "ghost small-btn")))));
          } catch (e) { say(e.message, true); }
        }, "ghost small-btn")), list);
  }
  function reviewView(s) {
    const ok = h("input", { type: "checkbox", id: "rvOk" }); ok.checked = !!s.reviewed;
    ok.addEventListener("change", act(() => call("update", { id: s.id, fields: { reviewed: ok.checked } }), ok.checked ? "Approved for export and transfer." : "Approval withdrawn."));
    const local = h("input", { type: "text", id: "labAddress", placeholder: "http://localhost:8765/index.html (for testing only)" });
    chrome.storage.local.get("labAddress").then((o) => { if (o.labAddress) local.value = o.labAddress; });
    local.addEventListener("change", () => chrome.storage.local.set({ labAddress: local.value.trim() }));
    return h("section", {}, h("h2", { text: "Review, export and transfer" }),
      h("p", { class: "hint", text: "Read every turn above and redact what should not leave this browser. A transfer carries only what you approve, and only when you ask." }),
      h("label", { class: "check" }, ok, "I have reviewed this session, and approve it for export and transfer."),
      h("div", { class: "actions" },
        btn("Download the research record", act(async () => { if (!s.reviewed) throw new Error("Approve the session first."); download(slug(s.conversation.title) + ".spl-companion.json", await call("exportFile", { id: s.id })); }, "Saved as a file. Import it in Scholarly Prompt Lab, under Research Interaction or, for a teaching activity, in Teaching Mode."), s.reviewed ? "" : "ghost"),
        btn("Transfer to Scholarly Prompt Lab", act(async () => { if (!s.reviewed) throw new Error("Approve the session first."); return call("prepareTransfer", { id: s.id, splUrl: local.value.trim() }); }, "Scholarly Prompt Lab is opening. Review the session there before it is added to your project."), "ghost")),
      h("details", {}, h("summary", { text: "Other ways to export" }),
        h("p", { class: "hint", text: "The Research Session Record alone (without the Companion's wrapper) opens in every version of Scholarly Prompt Lab from 1.8.0." }),
        h("div", { class: "actions" }, btn("Download as a Research Session Record", act(async () => download(slug(s.conversation.title) + ".spl-record.json", await call("exportRecord", { id: s.id })), "Saved. Import it in Scholarly Prompt Lab under Research Interaction → Research conversation → Import."), "ghost small-btn")),
        ...field("Transfer to a copy of the Lab on this computer (testing)", local, "Leave empty to use the published Lab. Remembered for every transfer.")),
      s.transfers.length ? h("p", { class: "hint", text: "Transferred " + plural(s.transfers.length, "time") + ", last on " + new Date(s.transfers[s.transfers.length - 1].at).toLocaleString() + "." }) : null);
  }

  function sessionsView() {
    const file = h("input", { type: "file", id: "rsFile", accept: ".json,application/json", hidden: true });
    file.addEventListener("change", () => { const f = file.files[0]; if (!f) return; f.text().then((t) => call("restore", { file: JSON.parse(t) })).then((r) => { say("Restored " + plural(r.added, "session") + (r.kept ? "; " + r.kept + " already here were kept as they are." : ".")); load(); }, (e) => say(e.message, true)); file.value = ""; });
    const rows = state.sessions.map((x) => {
      const box = h("input", { type: "checkbox", id: "pick-" + x.id, "aria-label": "Select " + (x.title || "untitled session") }); box.checked = chosen.has(x.id);
      box.addEventListener("change", () => { if (box.checked) chosen.add(x.id); else chosen.delete(x.id); });
      return h("tr", {}, h("td", {}, box), h("td", { text: x.title || "Untitled" }), h("td", { text: statusText(x) }), h("td", { text: x.counts.prompts + " / " + x.counts.responses }),
        h("td", {}, x.id === state.activeId ? h("span", { class: "hint", text: "shown" }) : btn("Show", act(() => chrome.storage.local.set({ activeId: x.id }), ""), "ghost small-btn", { "aria-label": "Show " + (x.title || "untitled session") }),
          btn("Delete", act(() => { if (!confirm("Delete this session from the Companion? This cannot be undone.")) throw new Error("Nothing deleted."); return call("remove", { id: x.id }); }, "Deleted."), "danger small-btn", { "aria-label": "Delete " + (x.title || "untitled session") })));
    });
    const sel = () => { if (!chosen.size) throw new Error("Tick the sessions first."); return [...chosen]; };
    return [h("h2", { text: "Your sessions" }),
      rows.length ? h("table", {}, h("thead", {}, h("tr", {}, ["", "Session", "Status", "Prompts / responses", ""].map((t) => h("th", { scope: "col", text: t })))), h("tbody", {}, rows)) : h("p", { class: "hint", text: "None yet." }),
      rows.length ? h("div", { class: "actions" },
        btn("Export the selected sessions", act(async () => { const ids = sel(); download("spl-companion-" + ids.length + "-sessions-" + new Date().toISOString().slice(0, 10) + ".spl-companion.json", await call("exportFile", { ids })); }, "Saved as one file. Import it in Scholarly Prompt Lab under Research Interaction."), "ghost small-btn"),
        btn("Transfer the selected sessions", act(() => call("prepareTransfer", { ids: sel() }), "Scholarly Prompt Lab is opening. Review the sessions there before they are added to your project."), "ghost small-btn")) : null,
      h("div", { class: "actions" },
        btn("Back up all sessions", act(async () => download("spl-companion-backup-" + new Date().toISOString().slice(0, 10) + ".json", await call("backup")), "Backup saved."), "ghost small-btn"),
        btn("Restore from a backup", () => file.click(), "ghost small-btn"), file,
        state.sessions.length ? btn("Delete all sessions", act(() => { if (!confirm("Delete every session from the Companion? Back them up first if you may need them.")) throw new Error("Nothing deleted."); return call("removeAll"); }, "All sessions deleted."), "danger small-btn") : null)];
  }
  function footer() {
    return h("footer", {}, h("p", { text: "SPL Research Companion " + state.version + ". Free and open-source scholarly software. Not affiliated with or endorsed by any AI provider." }),
      h("div", { class: "actions" }, btn("Open Scholarly Prompt Lab", () => chrome.tabs.create({ url: "https://thefrankonuh.github.io/scholarly-prompt-lab/" }), "ghost small-btn"),
        h("a", { href: "welcome.html", target: "_blank", text: "How it works and privacy" })));
  }

  chrome.storage.local.get("prefs").then((o) => { if (o && o.prefs) Object.keys(prefs).forEach((k) => { if (typeof o.prefs[k] === "string") prefs[k] = o.prefs[k]; }); }).catch(() => {})
    .then(load).catch((e) => { main.textContent = ""; main.append(h("p", { class: "status err", text: "The Companion could not start: " + e.message })); });
})();
