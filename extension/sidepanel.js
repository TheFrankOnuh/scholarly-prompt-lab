/* SPL Research Companion: the side panel. Everything shown here is set as text, never as markup. */
(function () {
  "use strict";
  const S = self.SPLC.session, R = self.SPLC.record, P = self.LAB_PROTOCOL, Z = self.SPLC.zip;
  const $ = (id) => document.getElementById(id);
  const main = $("main");
  let state = null, cur = null, msg = { text: "", err: false };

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
  function field(label, input, hint) { const i = input.id || (input.id = id("f")); return [h("label", { for: i, text: label }), input, hint ? h("p", { class: "hint", text: hint }) : null]; }
  function say(text, err) { msg = { text, err: !!err }; const s = $("status"); if (s) { s.textContent = text; s.className = "status" + (err ? " err" : ""); } $("announce").textContent = text; }
  const act = (fn, done) => async () => { try { const v = await fn(); if (done) say(typeof done === "function" ? done(v) : done); await load(); } catch (e) { say(e.message, true); } };
  function download(name, obj) {
    const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" })), download: name });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  const slug = (t) => (t || "session").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "session";
  // the page the researcher is on, when the browser lets the Companion know it; only web pages count
  async function currentTab() {
    try { const [t] = await chrome.tabs.query({ active: true, currentWindow: true }); return t && /^https?:/i.test(t.url || "") ? t : {}; } catch (e) { return {}; }
  }

  async function load() {
    state = await call("state");
    cur = state.activeId ? await call("get", { id: state.activeId }) : null;
    render();
  }
  chrome.runtime.onMessage.addListener((m) => { if (m && m.type === "changed") load(); });

  function indicator() {
    const ind = $("indicator"), sc = $("scope");
    ind.textContent = ""; sc.textContent = "";
    const live = cur && cur.status !== "stopped";
    ind.hidden = !live; sc.hidden = !live;
    if (!live) return;
    ind.className = "indicator " + (cur.status === "recording" ? "rec" : "paused");
    ind.append(h("span", { class: "dot", "aria-hidden": "true" }), cur.status === "recording" ? "Recording: " + (cur.conversation.title || "untitled session") : "Paused: nothing is being added");
    const svc = R.serviceOf(cur.conversation.url);
    sc.append((svc && svc.product ? svc.product + " · " : svc && svc.host && /^https?:/i.test(cur.conversation.url) ? svc.host + " · " : "") + "Scope: only the text you select and add, or paste here. The Companion does not read pages.");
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
    return [h("h2", { text: "Before you record" }),
      h("ul", { class: "plain" },
        h("li", { text: "The Companion documents conversations with AI systems that you choose to record, for research or teaching in Scholarly Prompt Lab." }),
        h("li", { text: "It adds only what you deliberately add: text you select and add from the right-click menu, text or a whole conversation you copy and paste here, or a conversation from a data export file you choose. It does not read web pages, keystrokes, unsent text, passwords or your browsing." }),
        h("li", { text: "Your sessions stay in this browser profile. Nothing is sent anywhere unless you export a file or transfer a session you have approved to Scholarly Prompt Lab." }),
        h("li", { text: "Browser storage is not encrypted. Anyone with access to this browser profile can read it. Do not record what you are not permitted to record." }),
        h("li", { text: "Check that recording is allowed: by the AI service's terms, by your institution, and by anyone else whose words appear in the conversation." })),
      h("label", { class: "check" }, box, "I understand how the Companion works and want to use it."),
      h("div", { class: "actions" }, btn("Continue", act(async () => { if (!box.checked) throw new Error("Tick the box first."); await call("consent", { value: true }); }, "Ready. Start a session when you want to record."))),
      h("p", { class: "hint" }, "Read the ", h("a", { href: "welcome.html", target: "_blank", text: "full explanation and privacy policy" }), ".")];
  }

  function pendingView() {
    const p = state.pending;
    const can = cur && cur.status === "recording";
    return h("div", { class: "notice warn" },
      h("p", {}, h("strong", { text: "Selected text waiting. " }), "From " + (p.pageTitle || p.url || "a page") + ", as " + (p.role === "ai" ? "the AI's response" : "your prompt") + ":"),
      h("p", { class: "turn-text", text: p.text.slice(0, 400) + (p.text.length > 400 ? "…" : "") }),
      h("div", { class: "actions" },
        can ? btn("Add it to this session", act(() => call("addPending", { id: cur.id, accept: true }), "Added.")) : h("span", { class: "hint", text: "Start a session below, then add it." }),
        btn("Discard it", act(() => call("addPending", { id: cur ? cur.id : "", accept: false }), "Discarded."), "ghost")));
  }

  function startView() {
    const purpose = h("select", { id: "stPurpose" }, h("option", { value: "research", text: "Research" }), h("option", { value: "teaching", text: "A teaching activity" }));
    const title = h("input", { type: "text", id: "stTitle", placeholder: "e.g. Equality clauses, conversation 1" });
    const proj = h("input", { type: "text", id: "stProj", placeholder: "e.g. Declarations study" });
    const act1 = h("input", { type: "text", id: "stAct", placeholder: "From your activity package, e.g. TA-…" });
    const stud = h("input", { type: "text", id: "stStud", placeholder: "The pseudonym your instructor gave you" });
    const teach = h("div", { hidden: true }, ...field("Teaching activity identifier", act1), ...field("Your student identifier", stud, "Students: your instructor sees nothing until you export or transfer an approved record and submit it yourself."));
    purpose.addEventListener("change", () => { teach.hidden = purpose.value !== "teaching"; });
    currentTab().then((t) => { if (t.title && !title.value) title.value = t.title.slice(0, 120); });
    const exportBox = exportView(() => ({ purpose: purpose.value, projectLabel: proj.value.trim(), activityId: act1.value.trim(), studentIdentifier: stud.value.trim() }));
    return [h("h2", { text: cur ? "Start another session" : "Start a session" }),
      h("p", { class: "hint", text: "A session documents one conversation. While it is recording, add each prompt and response as it happens." }),
      ...field("Purpose", purpose), ...field("Name of the session", title), ...field("Project (optional)", proj, "A label to find it by, for example the name of your Scholarly Prompt Lab project."), teach,
      h("div", { class: "actions" }, btn("Start recording", act(async () => {
        const t = await currentTab();
        await call("start", { title: title.value.trim(), projectLabel: proj.value.trim(), purpose: purpose.value, activityId: act1.value.trim(), studentIdentifier: stud.value.trim(), url: t.url || "" });
      }, "Recording. Select text on the page, right-click and choose SPL Research Companion, or paste below."))), exportBox];
  }
  // A conversation from the AI service's own data export: the service's timestamps and models, every branch kept.
  function exportView(opts) {
    const file = h("input", { type: "file", id: "exFile", accept: ".zip,.json,application/zip,application/json" });
    const out = h("div", {});
    file.addEventListener("change", async () => {
      out.textContent = "";
      const f = file.files[0]; if (!f) return;
      try {
        const json = JSON.parse(await Z.conversationsJson(f));
        const r = P.readProviderExport(json);
        if (r.error) throw new Error(r.error);
        const sel = h("select", { id: "exPick" }, r.conversations.map((c, i) => h("option", { value: String(i), text: (c.title || "Untitled") + (c.created ? " · " + c.created.slice(0, 10) : "") + " · " + c.nodes.length + " messages" })));
        out.append(h("p", { class: "hint", text: r.conversations.length + " conversation" + (r.conversations.length === 1 ? "" : "s") + " found in the " + r.provider + ". Read on this computer; nothing was uploaded." }),
          ...field("Conversation", sel),
          h("div", { class: "actions" }, btn("Create a session from this conversation", act(() => call("startFromExport", Object.assign({ conversation: r.conversations[Number(sel.value)] }, opts())), "Session created from the data export. Review it below."))));
      } catch (e) { out.append(h("p", { class: "status err", text: e.message })); }
      file.value = "";
    });
    return h("details", {}, h("summary", { text: "Or start from the AI service's data export" }),
      h("p", { class: "hint", text: "ChatGPT and Claude let you download all your conversations from their settings, as a ZIP file. Choose that file (or its conversations.json) and one conversation. The session keeps the service's own timestamps and models, and every edited or regenerated branch." }),
      ...field("Data export file", file), out);
  }

  function sessionView(s) {
    const c = S.counts(s);
    const out = [h("h2", { text: s.conversation.title || "Untitled session" }),
      h("p", { class: "counts", text: c.prompts + " prompt" + (c.prompts === 1 ? "" : "s") + " · " + c.responses + " response" + (c.responses === 1 ? "" : "s") + (c.branches ? " · " + c.branches + " edited or regenerated" : "") + " · " + c.marks + " claim" + (c.marks === 1 ? "" : "s") + " marked · " + s.sessionId }),
      h("div", { class: "actions" },
        s.status === "recording" ? btn("Pause", act(() => call("control", { id: s.id, action: "pause" }), "Paused."), "ghost") : null,
        s.status === "paused" ? btn("Resume", act(() => call("control", { id: s.id, action: "resume" }), "Recording again."), "") : null,
        s.status !== "stopped" ? btn("Stop", act(() => call("control", { id: s.id, action: "stop" }), "Stopped. Review the session, then export or transfer it."), "ghost") : null)];
    if (s.status === "recording") out.push(...addView(s));
    out.push(h("h3", { text: "Recorded turns" }));
    if (!s.turns.length) out.push(h("p", { class: "hint", text: "Nothing recorded yet." }));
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
      h("summary", { text: "Add by pasting" }),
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
      out.append(h("p", { text: r.turns.length + " turns: " + np + " prompt" + (np === 1 ? "" : "s") + " and " + (r.turns.length - np) + " response" + (r.turns.length - np === 1 ? "" : "s") + ". Check them before adding." }),
        r.warnings.length ? h("ul", { class: "plain hint" }, r.warnings.slice(0, 5).map((w) => h("li", { text: w }))) : null,
        h("ol", { class: "plain" }, r.turns.slice(0, 60).map((t) => h("li", { text: (t.role === "ai" ? "AI: " : "You: ") + t.text.replace(/\s+/g, " ").slice(0, 90) + (t.text.length > 90 ? "…" : "") }))),
        r.turns.length > 60 ? h("p", { class: "hint", text: "…and " + (r.turns.length - 60) + " more." }) : null,
        h("div", { class: "actions" }, btn("Add these " + r.turns.length + " turns", act(async () => {
          const t = await currentTab();
          const res = await call("addConversation", { id: s.id, turns: r.turns, url: t.url || "", pageTitle: t.title || "" });
          return res;
        }, (res) => res.added.length + " turns added" + (res.duplicates.length ? "; " + res.duplicates.length + " were already recorded and were not added again" : "") + "."))));
    };
    return h("details", {}, h("summary", { text: "Add a whole conversation (copied and pasted)" }),
      h("p", { class: "hint", text: "In the AI service, select the conversation and copy it, or use the service's own copy feature, then paste it here. You copy it; the Companion does not read the page. Speakers are found from labels such as “You said:” and “ChatGPT said:”." }),
      ...field("Copied conversation", ta), h("div", { class: "actions" }, btn("Preview the turns", preview, "small-btn")), out);
  }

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
    return h("li", {},
      h("div", { class: "turn-head" }, h("span", {}, h("strong", { text: t.turnId + " · " + (t.role === "ai" ? "AI response" : "Your prompt") }),
        t.editedFrom ? h("span", { class: "tag", text: "edited from " + t.editedFrom }) : null, t.regeneratedFrom ? h("span", { class: "tag", text: "regenerated from " + t.regeneratedFrom }) : null),
        h("span", { text: (t.via === "selection" ? "selected" : "pasted") + " · " + new Date(t.observedAt).toLocaleTimeString() })),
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
      ...field("AI model, as you know it", model, "Recorded as declared by you, for confirmation in Scholarly Prompt Lab. The Companion never guesses a model."),
      ...field("Project", proj), ...field("Notes", notes),
      h("div", { class: "actions" }, btn("Save", act(() => call("update", { id: s.id, fields: { model: model.value, notes: notes.value, projectLabel: proj.value } }), "Saved."), "small-btn")));
  }
  function redactionView(s) {
    const list = h("div", {});
    const term = h("input", { type: "text", placeholder: "Text to redact" });
    const reason = h("input", { type: "text", placeholder: "e.g. name of a participant" });
    const box = h("details", {}, h("summary", { text: "Review and redact (" + s.redaction.terms.length + ")" }),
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
    return box;
  }
  function reviewView(s) {
    const ok = h("input", { type: "checkbox", id: "rvOk" }); ok.checked = !!s.reviewed;
    ok.addEventListener("change", act(() => call("update", { id: s.id, fields: { reviewed: ok.checked } }), ok.checked ? "Approved for export and transfer." : "Approval withdrawn."));
    const local = h("input", { type: "text", placeholder: "http://localhost:8765/index.html (for testing only)" });
    return h("section", {}, h("h2", { text: "Review, export and transfer" }),
      h("p", { class: "hint", text: "Read every turn above and redact what should not leave this browser. A transfer carries only this session, after you approve it, and only when you ask." }),
      h("label", { class: "check" }, ok, "I have reviewed this session, and approve it for export and transfer."),
      h("div", { class: "actions" },
        btn("Download the research record", act(async () => { if (!s.reviewed) throw new Error("Approve the session first."); download(slug(s.conversation.title) + ".spl-companion.json", await call("exportFile", { id: s.id })); }, "Saved as a file. Import it in Scholarly Prompt Lab, under Research Interaction or, for a teaching activity, in Teaching Mode."), s.reviewed ? "" : "ghost"),
        btn("Transfer to Scholarly Prompt Lab", act(async () => { if (!s.reviewed) throw new Error("Approve the session first."); return call("prepareTransfer", { id: s.id, splUrl: local.value.trim() }); }, "Scholarly Prompt Lab is opening. Review the session there before it is added to your project."), "ghost")),
      h("details", {}, h("summary", { text: "Transfer to a copy of the Lab on this computer" }), ...field("Address", local)),
      s.transfers.length ? h("p", { class: "hint", text: "Transferred " + s.transfers.length + " time" + (s.transfers.length === 1 ? "" : "s") + ", last on " + new Date(s.transfers[s.transfers.length - 1].at).toLocaleString() + "." }) : null);
  }

  function sessionsView() {
    const file = h("input", { type: "file", id: "rsFile", accept: ".json,application/json", hidden: true });
    file.addEventListener("change", () => { const f = file.files[0]; if (!f) return; f.text().then((t) => call("restore", { file: JSON.parse(t) })).then((r) => { say("Restored " + r.added + " session" + (r.added === 1 ? "" : "s") + (r.kept ? "; " + r.kept + " already here were kept as they are." : ".")); load(); }, (e) => say(e.message, true)); file.value = ""; });
    const rows = state.sessions.map((x) => h("tr", {}, h("td", { text: x.title || "Untitled" }), h("td", { text: x.status }), h("td", { text: x.counts.prompts + " / " + x.counts.responses }),
      h("td", {}, x.id === state.activeId ? h("span", { class: "hint", text: "open" }) : btn("Open", act(() => call("control", { id: x.id, action: "resume" }).catch(() => null).then(() => chrome.storage.local.set({ activeId: x.id })), "Opened."), "ghost small-btn"),
        btn("Delete", act(() => { if (!confirm("Delete this session from the Companion? This cannot be undone.")) throw new Error("Nothing deleted."); return call("remove", { id: x.id }); }, "Deleted."), "danger small-btn"))));
    return [h("h2", { text: "Your sessions" }),
      rows.length ? h("table", {}, h("thead", {}, h("tr", {}, ["Session", "Status", "Prompts / responses", ""].map((t) => h("th", { scope: "col", text: t })))), h("tbody", {}, rows)) : h("p", { class: "hint", text: "None yet." }),
      h("div", { class: "actions" },
        btn("Back up all sessions", act(async () => download("spl-companion-backup-" + new Date().toISOString().slice(0, 10) + ".json", await call("backup")), "Backup saved."), "ghost small-btn"),
        btn("Restore from a backup", () => file.click(), "ghost small-btn"), file,
        state.sessions.length ? btn("Delete all sessions", act(() => { if (!confirm("Delete every session from the Companion? Back them up first if you may need them.")) throw new Error("Nothing deleted."); return call("removeAll"); }, "All sessions deleted."), "danger small-btn") : null)];
  }
  function footer() {
    return h("footer", {}, h("p", { text: "SPL Research Companion " + state.version + ". Free and open-source. Not affiliated with or endorsed by any AI provider." }),
      h("div", { class: "actions" }, btn("Open Scholarly Prompt Lab", () => chrome.tabs.create({ url: "https://thefrankonuh.github.io/scholarly-prompt-lab/" }), "ghost small-btn"),
        h("a", { href: "welcome.html", target: "_blank", text: "How it works and privacy" })));
  }

  load().catch((e) => { main.textContent = ""; main.append(h("p", { class: "status err", text: "The Companion could not start: " + e.message })); });
})();
