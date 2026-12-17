/* Scholarly Prompt Lab — Research Companion: a recording session and how observations join it.
   Pure functions, used by the service worker, the side panel and the tests. Nothing here touches the browser.

   A session documents one conversation on one AI website, from the moment the researcher starts recording.
   The content script sends a snapshot of what the page shows: the conversation's identifier and title as the page
   gives them, and the submitted prompts and completed responses on the visible path. Merging a snapshot:
   - never duplicates a turn already recorded (a reload or a redrawn page sends the same turns again);
   - never overwrites a recorded turn: an edited prompt or a regenerated response is a new turn beside the
     original (a branch), and a complete turn whose text later differs is kept, with the new text as a revision;
   - records only what the researcher adds, pastes or imports. Times are when the Companion observed a turn, not the platform's own times,
     and a model is recorded only when the page itself names it. */
(function (root) {
  "use strict";
  var SCHEMA = 1;                                    // the session's own format, inside the extension
  var ID_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // as SPL's session identifiers

  function str(v) { return typeof v === "string" ? v : v == null ? "" : String(v); }
  function pad(n, w) { n = String(n); while (n.length < w) n = "0" + n; return n; }
  function newSessionId(date, rnd) {
    var d = date || new Date(), r = rnd || Math.random, tail = "";
    for (var i = 0; i < 4; i++) tail += ID_CHARS.charAt(Math.floor(r() * ID_CHARS.length));
    return "SPL-S-" + d.getFullYear() + pad(d.getMonth() + 1, 2) + pad(d.getDate(), 2) + "-" + tail;
  }
  // a short, stable fingerprint of a text, for matching turns; not a security measure
  function fp(s) {
    s = str(s);
    var h1 = 0x811c9dc5, h2 = 0x01000193;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619) >>> 0; h2 = Math.imul(h2 + c, 2246822519) >>> 0; }
    return s.length.toString(36) + "-" + h1.toString(36) + h2.toString(36);
  }
  // whitespace that a page adds or removes when it redraws is not a change of text
  function normal(s) { return str(s).replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim(); }

  function create(o, at, rnd) {
    var now = at || new Date().toISOString();
    return {
      schema: SCHEMA,
      id: "RC-" + Date.parse(now).toString(36).toUpperCase() + Math.floor((rnd || Math.random)() * 1e6).toString(36).toUpperCase(),
      sessionId: newSessionId(new Date(now), rnd),
      createdAt: now, updatedAt: now,
      platform: str(o.platform), adapterVersion: str(o.adapterVersion), companionVersion: str(o.companionVersion),
      conversation: { id: str(o.conversationId), title: str(o.title), url: str(o.url) },
      purpose: o.purpose === "teaching" ? "teaching" : "research",
      project: { label: str(o.projectLabel), splProjectId: str(o.splProjectId) },
      teaching: { activityId: str(o.activityId), studentIdentifier: str(o.studentIdentifier) },
      includeExisting: !!o.includeExisting,
      status: "recording",
      turns: [], gaps: [], events: [{ type: "recording_started", at: now, detail: "Session opened. The researcher adds each turn, or imports from an official export." }],
      excluded: [],          // keys of turns on the page that the researcher chose not to record (before the start, or during a pause)
      marks: [], annotations: [],
      declared: { model: "", product: "", notes: "" },
      observedModel: null,   // { value, basis, at } only when the page itself names the model
      redaction: { terms: [] },
      reviewed: false, approvedAt: "", transfers: []
    };
  }

  // identifiers are never reused, even after a turn is removed or one is inserted into a gap
  function nextTurnId(s) {
    var max = s.turnCounter || 0;
    s.turns.forEach(function (t) { var n = parseInt(str(t.turnId).slice(1), 10); if (n > max) max = n; });
    s.turnCounter = Math.max(max, s.turns.length) + 1;
    return "T" + pad(s.turnCounter, 3);
  }
  function findTurn(s, key) { for (var i = 0; i < s.turns.length; i++) if (s.turns[i].key === key) return s.turns[i]; return null; }
  function counts(s) {
    var c = { prompts: 0, responses: 0, interrupted: 0, branches: 0, marks: s.marks.length, annotations: s.annotations.length };
    s.turns.forEach(function (t) {
      if (t.role === "researcher") c.prompts++; else if (t.role === "ai") c.responses++;
      if (t.status === "interrupted") c.interrupted++;
      if (t.editedFrom || t.regeneratedFrom) c.branches++;
    });
    return c;
  }

  function addTurn(s, t, text, key, parentKey, now, interrupted) {
    var nt = { turnId: nextTurnId(s), key: key, parentKey: parentKey, role: t.role, text: text, fp: fp(text),
      platformId: str(t.platformId), versionIndex: t.versionIndex || null, versionCount: t.versionCount || null,
      status: interrupted ? "interrupted" : "complete", observedAt: now, completedAt: interrupted ? "" : now,
      citations: [], model: null };
    mergeExtras(nt, t);
    s.turns.push(nt);
    return nt;
  }
  function mergeExtras(nt, t) {
    (Array.isArray(t.citations) ? t.citations : []).forEach(function (c) {
      var url = str(c && c.url);
      if (!/^https?:\/\//i.test(url)) return;
      if (!nt.citations.some(function (x) { return x.url === url; })) nt.citations.push({ url: url, title: str(c.title).slice(0, 300) });
    });
    if (t.model && t.model.value && !nt.model) nt.model = { value: str(t.model.value), basis: str(t.model.basis) };
  }

  // A turn the researcher adds deliberately: text they selected on the page and added from the context menu, or pasted
  // into the side panel. o: { role, text, url, pageTitle, via: "selection" | "paste", editedFrom, regeneratedFrom }.
  // An identical turn already in the session is not added twice.
  function addManual(s, o, at) {
    var now = at || new Date().toISOString();
    var text = normal(o && o.text);
    if (!text) return { ok: false, reason: "empty" };
    if (s.status !== "recording") return { ok: false, reason: s.status };
    var role = o.role === "ai" ? "ai" : "researcher";
    var dup = s.turns.filter(function (t) { return t.role === role && t.fp === fp(text); })[0];
    if (dup) return { ok: false, reason: "duplicate", turnId: dup.turnId };
    var base = s.turns.filter(function (t) { return t.turnId === (o.editedFrom || o.regeneratedFrom); })[0];
    var last = s.turns.length ? s.turns[s.turns.length - 1] : null;
    var parentKey = base ? base.parentKey : (last ? last.key : null);
    var nt = addTurn(s, { role: role, citations: o.citations }, text, "manual:" + (s.turns.length + 1) + ":" + fp(text), parentKey, now);
    nt.via = o.via === "selection" ? "selection" : o.via === "paste-conversation" ? "paste-conversation" : "paste";
    nt.pageUrl = str(o.url); nt.pageTitle = str(o.pageTitle).slice(0, 300);
    if (base && role === "researcher") nt.editedFrom = base.turnId;
    if (base && role === "ai") nt.regeneratedFrom = base.turnId;
    if (o.url && !s.conversation.url) s.conversation.url = str(o.url);
    if (o.pageTitle && !s.conversation.title) s.conversation.title = str(o.pageTitle).slice(0, 300);
    s.updatedAt = now;
    return { ok: true, turn: nt };
  }

  // A whole conversation the researcher copied themselves (select it all, or use the service's own copy feature) and
  // pasted: turns are the result of SPL's transcript reader, which the researcher has seen in a preview.
  function addConversation(s, turns, o, at) {
    var added = [], duplicates = [], skipped = 0;
    (turns || []).forEach(function (t) {
      var r = addManual(s, { role: t.role, text: t.text, via: "paste-conversation", url: o && o.url, pageTitle: o && o.pageTitle }, at);
      if (r.ok) added.push(r.turn.turnId); else if (r.reason === "duplicate") duplicates.push(r.turnId); else skipped++;
    });
    if (added.length) s.events.push({ type: "conversation_pasted", at: at || new Date().toISOString(), detail: added.length + " turns added from a pasted copy of the conversation" + (duplicates.length ? "; " + duplicates.length + " already recorded" : "") + "." });
    return { added: added, duplicates: duplicates, skipped: skipped };
  }

  // An entire conversation the researcher copied and pasted, read by paste-reader.js and confirmed once: every prompt
  // and response becomes a turn, in order, with nothing rewritten. Repeated text is kept (a researcher may ask the same
  // question twice). No timestamps, models or branches are invented. The original paste is kept with the session.
  // meta: { platform, platformBasis ("labels" | "markers" | "link" | "declared" | ""), method, original, fingerprint, flagged, corrected, notes,
  //         input ("paste" | "file"), fileName, fileType, link: { url, host, kind ("shared link" | "conversation page") } }
  // The link is provenance supplied by the researcher or found in the saved file. The Companion never opens it.
  function fromPaste(s, turns, meta, at) {
    var now = at || new Date().toISOString(), parentKey = null, lastId = null;
    (turns || []).forEach(function (t, i) {
      if (t.role !== "researcher" && t.role !== "ai") return;
      var text = normal(t.text);
      if (!text) {
        // a speaker marker whose message the source does not contain: its place is kept as a gap, and nothing is added
        // (0.4.1: one gap for each missing message, with its position in the source, its page and its speaker)
        if (t.status === "missing" || t.status === "attachment-unprinted") {
          var missing = t.role === "ai" ? "ai_response" : "researcher_prompt";
          var why = (t.reason || "No text in the source") + (t.pages ? " (page " + t.pages[0] + ")" : "") + ".";
          s.gaps.push({ id: "G" + pad(s.gaps.length + 1, 3), after_turn: lastId, missing: missing, reason: why, reported_by: "lab_alignment", resolved: false, at: now, fromSource: true,
            count: 1, responses: missing === "ai_response" ? 1 : 0, prompts: missing === "ai_response" ? 0 : 1, seq: i + 1, page: t.pages ? t.pages[0] : null,
            kind: t.status === "attachment-unprinted" ? "attachment_not_printed" : "missing_text", filledBy: [] });
        }
        return;
      }
      var nt = addTurn(s, { role: t.role }, text, "paste:" + (i + 1), parentKey, now);
      nt.via = "paste-conversation";
      nt.seq = i + 1;   // the message's position in the source, kept even when messages around it are missing
      if (t.pages) nt.sourcePages = [t.pages[0], t.pages[1]];
      if (t.status === "attachment") nt.attachmentOnly = true;
      if (t.note) nt.sourceNote = String(t.note);
      parentKey = nt.key; lastId = nt.turnId;
    });
    s.source = { kind: "pasted_conversation", platform: str(meta && meta.platform), platformBasis: str(meta && meta.platformBasis), method: str(meta && meta.method),
      original: str(meta && meta.original), fingerprint: str(meta && meta.fingerprint), flagged: (meta && meta.flagged) || 0, corrected: (meta && meta.corrected) || 0, notes: (meta && meta.notes) || [],
      pdf: meta && meta.pdf ? { pages: meta.pdf.pages || 0, chars: meta.pdf.chars || 0, markers: meta.pdf.markers || 0, printedAt: str(meta.pdf.printedAt), parser: str(meta.pdf.parser), completeness: str(meta.pdf.completeness), extractedAt: str(meta.pdf.extractedAt) || now } : null,
      input: meta && meta.input === "file" ? "file" : "paste", incomplete: !!(meta && meta.incomplete), fileName: str(meta && meta.fileName).slice(0, 260), fileType: str(meta && meta.fileType),
      link: meta && meta.link && /^https?:\/\//i.test(str(meta.link.url)) ? { url: str(meta.link.url).slice(0, 2000), host: str(meta.link.host), kind: str(meta.link.kind), basis: str(meta.link.basis) } : null };
    s.status = "stopped";
    s.events.push({ type: "conversation_imported", at: now, detail: "Conversation imported from " + (s.source.input === "file" ? "a file " + (s.source.fileType === "PDF" ? "printed to PDF" : "saved") + " by the researcher (" + s.source.fileType + ")" : "a copy pasted by the researcher") + ": " + s.turns.length + " messages" + (s.gaps.length ? ", " + s.gaps.reduce(function (a, g) { return a + (g.count || 1); }, 0) + " with no text in the source, kept as gaps" : "") + " (" + str(meta && meta.method) + (s.source.pdf ? "; " + s.source.pdf.parser : "") + ")" +
      ((meta && meta.flagged) ? "; " + meta.flagged + " flagged section(s), " + ((meta && meta.corrected) || 0) + " corrected by the researcher" : "") + "." });
    s.updatedAt = now;
    return { added: s.turns.length };
  }

  // A conversation from the AI service's own data export (read by SPL's readProviderExport). Every turn, branches
  // included, keeps the service's own timestamp and, where the export names it, the model. The session is closed:
  // it documents a past conversation, not a recording.
  function fromExport(s, pc, at) {
    var now = at || new Date().toISOString();
    var byKey = {}; (pc.nodes || []).forEach(function (n) { byKey[n.key] = n; });
    var active = {}; var k = pc.activeKey, guard = 0; while (k && byKey[k] && guard++ < 100000) { active[k] = true; k = byKey[k].parent; }
    var keyOf = function (key) { return "export:" + key; };
    (pc.nodes || []).forEach(function (n) {
      var text = normal(n.text);
      if (!text) return;
      var parentKey = n.parent && byKey[n.parent] ? keyOf(n.parent) : null;
      var nt = addTurn(s, { role: n.role }, text, keyOf(n.key), parentKey, now);
      nt.via = "export"; nt.providerTime = str(n.timestamp); nt.onActivePath = !!active[n.key];
      if (n.model) nt.model = { value: str(n.model), basis: "the service's data export" };
      if (n.nonText) nt.nonText = n.nonText;
      var sib = s.turns.filter(function (o) { return o !== nt && o.parentKey === parentKey && o.role === nt.role; })[0];
      if (sib) { if (nt.role === "researcher") nt.editedFrom = sib.turnId; else nt.regeneratedFrom = sib.turnId; }
    });
    s.conversation.title = s.conversation.title || str(pc.title);
    s.conversation.id = str(pc.id);
    s.source = { kind: "provider_export", provider: str(pc.provider), created: str(pc.created), updated: str(pc.updated) };
    s.status = "stopped";
    s.events.push({ type: "imported_from_export", at: now, detail: str(pc.provider) + ": " + s.turns.length + " turns, branches included." });
    s.updatedAt = now;
    return { added: s.turns.length };
  }

  // Recording controls. An interruption (a reload, a closed tab, the browser closing) is recorded as such.
  function pause(s, at) { if (s.status !== "recording") return false; s.status = "paused"; s.events.push({ type: "recording_paused", at: at || new Date().toISOString() }); return true; }
  function resume(s, at) {
    if (s.status !== "paused") return false;
    s.status = "recording"; s.events.push({ type: "recording_resumed", at: at || new Date().toISOString(), detail: "Turns that appeared during the pause are not recorded." });
    return true;
  }
  function stop(s, at) { if (s.status === "stopped") return false; s.status = "stopped"; s.events.push({ type: "recording_stopped", at: at || new Date().toISOString() }); return true; }
  function interruption(s, reason, at) { s.events.push({ type: "recording_interrupted", at: at || new Date().toISOString(), detail: str(reason) }); }
  // a pause during which the page showed new turns leaves a gap after the last recorded turn
  function noteExcludedDuringPause(s, n, at) {
    if (!n) return;
    var last = s.turns.length ? s.turns[s.turns.length - 1].turnId : null;
    s.gaps.push({ after_turn: last, missing: "unknown", reason: n + " turn" + (n === 1 ? "" : "s") + " appeared while recording was paused and " + (n === 1 ? "was" : "were") + " not recorded.", reported_by: "researcher", resolved: false, at: at || new Date().toISOString() });
  }

  // A passage marked for Claim History. It keeps its turn; it is a claim to examine, never a verdict.
  function markClaim(s, turnId, text, o, at) {
    var t = null; s.turns.forEach(function (x) { if (x.turnId === turnId) t = x; });
    text = normal(text);
    if (!t || !text) return { ok: false, reason: !t ? "turn" : "text" };
    var n = s.marks.length + 1, id = "CL-" + pad(n, 3);
    while (s.marks.some(function (m) { return m.id === id; })) { n++; id = "CL-" + pad(n, 3); }
    var m = { id: id, turnId: turnId, text: text, exact: t.text.indexOf(text) !== -1, key: str(o && o.key), note: str(o && o.note), at: at || new Date().toISOString(), developments: [] };
    s.marks.push(m);
    return { ok: true, mark: m };
  }
  // the researcher's note about how a marked claim developed at a later turn (introduction, challenge, revision, evidence)
  var DEVELOPMENTS = ["challenged", "evidence_requested", "evidence_added", "counter_evidence", "reworded", "narrowed", "widened", "qualified", "retracted", "reaffirmed", "researcher_decision", "unresolved"];
  function addDevelopment(s, claimId, turnId, type, note) {
    var m = s.marks.filter(function (x) { return x.id === claimId; })[0];
    if (!m || DEVELOPMENTS.indexOf(type) === -1 || !s.turns.some(function (t) { return t.turnId === turnId; })) return false;
    m.developments.push({ type: type, turnId: turnId, note: str(note) });
    return true;
  }
  function annotate(s, turnId, text, at) {
    text = str(text).trim();
    if (!text) return null;
    var a = { id: "AN-" + pad(s.annotations.length + 1, 3), turnId: turnId || null, text: text, at: at || new Date().toISOString() };
    s.annotations.push(a);
    return a;
  }
  function removeTurn(s, turnId, at) {
    // the researcher may remove a turn they did not mean to record; the removal is recorded, not the text
    var i = -1; s.turns.forEach(function (t, k) { if (t.turnId === turnId) i = k; });
    if (i === -1) return false;
    var removed = s.turns.splice(i, 1)[0];
    // turns that followed it now follow its own parent (branches stay branches); a gap that followed it keeps its place
    var parent = removed.parentKey ? findTurn(s, removed.parentKey) : null, before = parent || (i > 0 ? s.turns[i - 1] : null);
    s.turns.forEach(function (t) { if (t.parentKey === removed.key) t.parentKey = removed.parentKey || null; });
    (s.gaps || []).forEach(function (g) {
      if (g.after_turn === turnId) g.after_turn = before ? before.turnId : null;
      // removing a restored message reopens its gap
      if (Array.isArray(g.filledBy) && g.filledBy.indexOf(turnId) !== -1) { g.filledBy = g.filledBy.filter(function (x) { return x !== turnId; }); g.resolved = false; delete g.resolved_by; delete g.resolvedAt; }
    });
    s.marks = s.marks.filter(function (m) { return m.turnId !== turnId; });
    s.events.push({ type: "turn_removed_by_researcher", at: at || new Date().toISOString(), detail: turnId });
    return true;
  }

  root.SPLC = root.SPLC || {};
  root.SPLC.session = { _internal: { addTurn: addTurn, findTurn: findTurn, mergeExtras: mergeExtras, fp: fp, normal: normal, str: str }, SCHEMA: SCHEMA, create: create, counts: counts, pause: pause, resume: resume, stop: stop, interruption: interruption,
    noteExcludedDuringPause: noteExcludedDuringPause, markClaim: markClaim, addDevelopment: addDevelopment, DEVELOPMENTS: DEVELOPMENTS, annotate: annotate,
    removeTurn: removeTurn, addManual: addManual, addConversation: addConversation, fromExport: fromExport, fromPaste: fromPaste, newSessionId: newSessionId, fp: fp, normal: normal };
})(typeof self !== "undefined" ? self : globalThis);
