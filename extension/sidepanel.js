/* SPL Research Companion: the side panel. Everything shown here is set as text, never as markup.
   Two ways in, kept distinct: documenting a conversation as you go (you add each turn yourself), and importing
   conversations from an AI service's official data export. The Companion never reads a page by itself. */
(function () {
  "use strict";
  const S = self.SPLC.session, R = self.SPLC.record, P = self.LAB_PROTOCOL, Z = self.SPLC.zip;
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
  const imported = (s) => !!(s && s.source && s.source.kind === "provider_export");
  const statusText = (x) => x.source === "export" || imported(x) ? "imported" : x.status === "recording" ? "open" : x.status === "paused" ? "paused" : "closed";

  async function load() {
    state = await call("state");
    cur = state.activeId ? await call("get", { id: state.activeId }) : null;
    [...chosen].forEach((x) => { if (!state.sessions.some((s) => s.id === x)) chosen.delete(x); });
    render();
  }
  chrome.runtime.onMessage.addListener((m) => { if (m && m.type === "changed") load(); });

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
    if (!cur || cur.status === "stopped") main.append(...startView());
    if (cur) main.append(...sessionView(cur).filter(Boolean));
    main.append(...sessionsView().filter(Boolean), footer());
  }

  function consentView() {
    const box = h("input", { type: "checkbox", id: "consentBox" });
    return [h("h2", { text: "Before you begin" }),
      h("ul", { class: "plain" },
        h("li", { text: "The Companion documents conversations with AI systems for research or teaching in Scholarly Prompt Lab, and keeps their provenance." }),
        h("li", { text: "Nothing is captured automatically. You add each prompt and response yourself (select it and right-click, or paste it, or paste a whole conversation you copied), or you import conversations you choose from an AI service's official data export." }),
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

  function startView() {
    const purpose = h("select", { id: "stPurpose" }, h("option", { value: "research", text: "Research" }), h("option", { value: "teaching", text: "A teaching activity" }));
    const proj = h("input", { type: "text", id: "stProj", placeholder: "e.g. Declarations study" });
    const act1 = h("input", { type: "text", id: "stAct", placeholder: "From your activity package, e.g. TA-…" });
    const stud = h("input", { type: "text", id: "stStud", placeholder: "The pseudonym your instructor gave you" });
    const teach = h("div", { hidden: true }, ...field("Teaching activity identifier", act1), ...field("Your student identifier", stud, "Your instructor sees nothing until you export an approved record and submit it yourself."));
    purpose.addEventListener("change", () => { teach.hidden = purpose.value !== "teaching"; });
    const opts = () => ({ purpose: purpose.value, projectLabel: proj.value.trim(), activityId: act1.value.trim(), studentIdentifier: stud.value.trim() });
    const title = h("input", { type: "text", id: "stTitle", placeholder: "e.g. Equality clauses, conversation 1" });
    currentTab().then((t) => { if (t.title && !title.value) title.value = t.title.slice(0, 120); });
    return [h("h2", { text: "Document AI-assisted inquiry" }),
      ...field("Purpose", purpose), ...field("Scholarly Prompt Lab project (optional)", proj, "A label to keep sessions together, for example the name of your project in the Lab."), teach,
      h("section", { class: "way", "aria-labelledby": "way1" }, h("h3", { id: "way1", text: "1. Document a conversation as you go" }),
        h("p", { class: "hint", text: "You add each prompt and response yourself: select it on the page and right-click, or paste it. You can also paste a whole conversation you have copied." }),
        ...field("Name of the session", title),
        h("div", { class: "actions" }, btn("Open a session", act(async () => {
          const t = await currentTab();
          await call("start", Object.assign(opts(), { title: title.value.trim(), url: t.url || "" }));
        }, "Session open. Select a prompt or response on the page and right-click, or paste below.")))),
      h("section", { class: "way", "aria-labelledby": "way2" }, h("h3", { id: "way2", text: "2. Import from an official data export" }),
        importView(opts))];
  }

  // Conversations from an AI service's own data export: searched on this computer; only those selected are kept.
  function importView(opts) {
    const file = h("input", { type: "file", id: "exFile", accept: ".zip,.json,application/zip,application/json" });
    const out = h("div", { id: "exOut" });
    file.addEventListener("change", async () => {
      out.textContent = "";
      const f = file.files[0]; if (!f) return;
      try {
        const json = JSON.parse(await Z.conversationsJson(f));
        const r = P.readProviderExport(json);
        if (r.error) throw new Error(r.error);
        showExport(r, out, opts);
      } catch (e) { out.append(h("p", { class: "status err", text: e.message })); }
      file.value = "";
    });
    return [h("p", { class: "hint", text: "ChatGPT and Claude let you download your conversations from their settings, as a ZIP file. Choose it (or its conversations.json), find the conversations you need, and select them. Only those are kept, with the service's own timestamps, models where the export gives them, and every edited or regenerated branch. The file is read on this computer." }),
      ...field("Data export file", file), out];
  }
  function showExport(r, out, opts) {
    const picked = new Set();
    const q = h("input", { type: "search", id: "exSearch", placeholder: "Words in a title or a message" });
    const list = h("ul", { class: "plain pick", id: "exList" });
    const count = h("p", { class: "hint", role: "status" });
    const text = r.conversations.map((c) => (c.title + " " + c.nodes.map((n) => n.text).join(" ")).toLowerCase());
    const draw = () => {
      list.textContent = "";
      const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
      const shown = r.conversations.map((c, i) => i).filter((i) => words.every((w) => text[i].includes(w)));
      shown.slice(0, 200).forEach((i) => {
        const c = r.conversations[i];
        const branches = c.nodes.length - P.providerPath(c).length;
        const box = h("input", { type: "checkbox", id: "ex-" + i }); box.checked = picked.has(i);
        box.addEventListener("change", () => { if (box.checked) picked.add(i); else picked.delete(i); count.textContent = picked.size + " selected."; });
        list.append(h("li", {}, h("label", { class: "check", for: "ex-" + i }, box, h("span", {}, h("strong", { text: c.title || "Untitled conversation" }),
          h("span", { class: "hint", text: " · " + (c.created ? c.created.slice(0, 10) + " · " : "") + plural(c.nodes.length, "message") + (branches > 0 ? " · " + plural(branches, "message") + " on other branches" : "") + (c.linearAssumed ? " · order as listed" : "") })))));
      });
      count.textContent = (words.length ? shown.length + " of " + r.conversations.length + " match. " : "") + (shown.length > 200 ? "The first 200 are shown; refine the search. " : "") + picked.size + " selected.";
    };
    q.addEventListener("input", draw);
    out.append(h("p", { class: "hint", text: plural(r.conversations.length, "conversation") + " in the " + r.provider + ". Nothing has been imported yet." }),
      ...field("Search", q), count, list,
      h("div", { class: "actions" }, btn("Import the selected conversations", act(async () => {
        if (!picked.size) throw new Error("Select at least one conversation.");
        return call("importConversations", Object.assign({ conversations: [...picked].map((i) => r.conversations[i]) }, opts()));
      }, (v) => plural(v.imported, "conversation") + " imported as sessions" + (v.skipped ? "; " + v.skipped + " already imported were not added again" : "") + ". Review each one, then export or transfer it."))));
    draw();
  }

  function sessionView(s) {
    const c = S.counts(s);
    const out = [h("h2", { text: s.conversation.title || "Untitled session" }),
      imported(s) ? h("p", { class: "hint", text: "Imported from the " + s.source.provider + (s.source.created ? ", conversation of " + s.source.created.slice(0, 10) : "") + ". Times and models are the service's own." }) : null,
      h("p", { class: "counts", text: plural(c.prompts, "prompt") + " · " + plural(c.responses, "response") + (c.branches ? " · " + c.branches + " edited or regenerated" : "") + " · " + plural(c.marks, "claim") + " marked · " + s.sessionId }),
      h("div", { class: "actions" },
        s.status === "recording" ? btn("Pause", act(() => call("control", { id: s.id, action: "pause" }), "Paused."), "ghost") : null,
        s.status === "paused" ? btn("Resume", act(() => call("control", { id: s.id, action: "resume" }), "Session open again."), "") : null,
        s.status !== "stopped" ? btn("Close session", act(() => call("control", { id: s.id, action: "stop" }), "Closed. Review the session, then export or transfer it."), "ghost") : null)];
    if (s.status === "recording") out.push(...addView(s));
    out.push(h("h3", { text: "Turns in this session" }));
    if (!s.turns.length) out.push(h("p", { class: "hint", text: "None yet." }));
    else out.push(h("ol", { class: "turns" }, s.turns.map((t) => turnView(s, t))));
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
      h("div", { class: "actions" }, btn("Add as my prompt", add("researcher")), btn("Add as the AI's response", add("ai"), "ghost"))),
      pasteConversationView(s)];
  }
  // A whole conversation the researcher has copied: read with Scholarly Prompt Lab's own transcript reader, shown in a
  // preview, and added only when the researcher confirms.
  function pasteConversationView(s) {
    const ta = h("textarea", { id: "convText", rows: "6", placeholder: "You said:\n…\nChatGPT said:\n…" });
    const out = h("div", { id: "convPreview" });
    const preview = () => {
      out.textContent = "";
      const r = P.parseTranscript(ta.value);
      if (!r.turns.length) { out.append(h("p", { class: "status err", text: "No turns were found. The copy needs speaker labels such as “You said:” and “ChatGPT said:”, or “User:” and “Assistant:”, each at the start of a line." })); return; }
      const np = r.turns.filter((t) => t.role === "researcher").length;
      out.append(h("p", { text: r.turns.length + " turns: " + plural(np, "prompt") + " and " + plural(r.turns.length - np, "response") + ". Check them before adding." }),
        r.warnings.length ? h("ul", { class: "plain hint" }, r.warnings.slice(0, 5).map((w) => h("li", { text: w }))) : null,
        h("ol", { class: "plain" }, r.turns.slice(0, 60).map((t) => h("li", { text: (t.role === "ai" ? "AI: " : "You: ") + t.text.replace(/\s+/g, " ").slice(0, 90) + (t.text.length > 90 ? "…" : "") }))),
        r.turns.length > 60 ? h("p", { class: "hint", text: "…and " + (r.turns.length - 60) + " more." }) : null,
        h("div", { class: "actions" }, btn("Add these " + r.turns.length + " turns", act(async () => {
          const t = await currentTab();
          return call("addConversation", { id: s.id, turns: r.turns, url: t.url || "", pageTitle: t.title || "" });
        }, (res) => res.added.length + " turns added" + (res.duplicates.length ? "; " + res.duplicates.length + " were already in the session and were not added again" : "") + "."))));
    };
    return h("details", {}, h("summary", { text: "Paste a whole conversation you copied" }),
      h("p", { class: "hint", text: "In the AI service, select the conversation and copy it, or use the service's own copy feature, then paste it here. You copy it; the Companion does not read the page. Speakers are found from labels such as “You said:” and “ChatGPT said:”." }),
      ...field("Copied conversation", ta), h("div", { class: "actions" }, btn("Preview the turns", preview, "small-btn")), out);
  }

  const VIA = { selection: "selected", paste: "pasted", "paste-conversation": "pasted conversation", export: "data export" };
  function turnView(s, t) {
    const text = h("div", { class: "turn-text", tabindex: "0", text: t.text, "aria-label": t.turnId + " text" });
    const markNote = h("input", { type: "text", placeholder: "Why to examine it (optional)" });
    const markKey = h("input", { type: "text", placeholder: "Comparable label (optional)" });
    const mark = h("details", {}, h("summary", { text: "Mark a claim in " + t.turnId }),
      h("p", { class: "hint", text: "Select the passage in the text above, then choose Mark. Without a selection, the whole turn is marked." }),
      ...field("Note", markNote), ...field("Label", markKey),
      h("div", { class: "actions" }, btn("Mark", act(() => {
        const sel = String(window.getSelection() || "").trim();
        return call("mark", { id: s.id, turnId: t.turnId, text: sel && t.text.includes(sel) ? sel : t.text, note: markNote.value, key: markKey.value });
      }, "Marked for Claim History."), "small-btn")));
    const ann = h("input", { type: "text", placeholder: "Your annotation" });
    const annBox = h("details", {}, h("summary", { text: "Annotate " + t.turnId }), ...field("Annotation", ann),
      h("div", { class: "actions" }, btn("Add annotation", act(() => call("annotate", { id: s.id, turnId: t.turnId, text: ann.value }), "Annotation added."), "small-btn")));
    const when = t.via === "export" ? (t.providerTime ? new Date(t.providerTime).toLocaleString() : "time not in the export") : new Date(t.observedAt).toLocaleTimeString();
    return h("li", {},
      h("div", { class: "turn-head" }, h("span", {}, h("strong", { text: t.turnId + " · " + (t.role === "ai" ? "AI response" : "Your prompt") }),
        t.editedFrom ? h("span", { class: "tag", text: "edited from " + t.editedFrom }) : null, t.regeneratedFrom ? h("span", { class: "tag", text: "regenerated from " + t.regeneratedFrom }) : null,
        t.via === "export" && t.onActivePath === false ? h("span", { class: "tag", text: "other branch" }) : null),
        h("span", { text: (VIA[t.via] || "added") + " · " + when })),
      text, mark, annBox,
      h("div", { class: "actions" }, btn("Remove " + t.turnId, act(() => { if (!confirm("Remove " + t.turnId + " from this session? Its removal is recorded.")) throw new Error("Nothing removed."); return call("removeTurn", { id: s.id, turnId: t.turnId }); }, "Removed."), "danger small-btn")));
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
      imported(s) ? null : h("div", {}, ...field("AI model, as you know it", model, "Recorded as declared by you, for confirmation in Scholarly Prompt Lab. The Companion never guesses a model.")),
      ...field("Scholarly Prompt Lab project", proj), ...field("Notes", notes),
      h("div", { class: "actions" }, btn("Save", act(() => call("update", { id: s.id, fields: Object.assign({ notes: notes.value, projectLabel: proj.value }, imported(s) ? {} : { model: model.value }) }), "Saved."), "small-btn")));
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

  load().catch((e) => { main.textContent = ""; main.append(h("p", { class: "status err", text: "The Companion could not start: " + e.message })); });
})();
