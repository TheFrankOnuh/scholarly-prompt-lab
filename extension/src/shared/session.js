/* Scholarly Prompt Lab — Research Companion: a recording session and how observations join it.
   Pure functions, used by the service worker, the side panel and the tests. Nothing here touches the browser.

   A session documents one conversation on one AI website, from the moment the researcher starts recording.
   The content script sends a snapshot of what the page shows: the conversation's identifier and title as the page
   gives them, and the submitted prompts and completed responses on the visible path. Merging a snapshot:
   - never duplicates a turn already recorded (a reload or a redrawn page sends the same turns again);
   - never overwrites a recorded turn: an edited prompt or a regenerated response is a new turn beside the
     original (a branch), and a complete turn whose text later differs is kept, with the new text as a revision;
   - records only what the page shows. Times are when the Companion observed a turn, not the platform's own times,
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
      turns: [], gaps: [], events: [{ type: "recording_started", at: now, detail: o.includeExisting ? "Turns already on the page were included." : "Only turns after the start were recorded." }],
      excluded: [],          // keys of turns on the page that the researcher chose not to record (before the start, or during a pause)
      marks: [], annotations: [],
      declared: { model: "", product: "", notes: "" },
      observedModel: null,   // { value, basis, at } only when the page itself names the model
      redaction: { terms: [] },
      reviewed: false, approvedAt: "", transfers: []
    };
  }

  function nextTurnId(s) { return "T" + pad(s.turns.length + 1, 3); }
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

  // The key that identifies a turn across redraws: the platform's own message identifier when the page has one;
  // otherwise its place in the conversation (the turn before it, its role and which version it is).
  function keyOf(platform, t, parentKey, index) {
    if (t.platformId) return platform + ":" + t.platformId;
    return platform + ":" + (parentKey || "root") + ">" + t.role + "#" + (t.versionIndex || 1) + (t.versionIndex ? "" : "@" + index);
  }

  // A snapshot from the page: { conversationId, title, url, model, turns: [{ platformId, role, text, complete, versionIndex, versionCount, citations, model }] }
  // mode "baseline" records the keys of what is on the page without recording it (start without existing turns, or resume).
  function merge(s, snap, at, mode) {
    var now = at || new Date().toISOString(), added = [], updated = [];
    if (!snap || !Array.isArray(snap.turns)) return { added: added, updated: updated };
    if (snap.conversationId && !s.conversation.id) s.conversation.id = str(snap.conversationId);
    if (snap.conversationId && s.conversation.id && snap.conversationId !== s.conversation.id) {
      // the tab moved to another conversation: this session does not follow it
      return { added: added, updated: updated, otherConversation: true };
    }
    if (snap.title && snap.title !== s.conversation.title) { if (s.conversation.title) s.events.push({ type: "title_changed", at: now, detail: s.conversation.title + " → " + snap.title }); s.conversation.title = str(snap.title); }
    if (snap.url) s.conversation.url = str(snap.url);
    var parentKey = null;
    snap.turns.forEach(function (t, i) {
      if (!t || (t.role !== "researcher" && t.role !== "ai")) return;
      var text = normal(t.text);
      var key = keyOf(s.platform, t, parentKey, i);
      var thisParent = parentKey;
      parentKey = key;
      if (mode === "baseline") { if (!findTurn(s, key) && s.excluded.indexOf(key) === -1) s.excluded.push(key); return; }
      if (s.excluded.indexOf(key) !== -1) return;
      if (!text) return;
      // a response still being written is not recorded until it is complete
      if (t.role === "ai" && !t.complete && mode !== "interrupt") return;
      var ex = findTurn(s, key);
      if (ex) {
        if (ex.fp === fp(text)) {
          if (ex.status === "interrupted" && t.complete) { ex.status = "complete"; ex.completedAt = now; updated.push(ex.turnId); }
          mergeExtras(ex, t);
          return;
        }
        if (ex.status === "interrupted") {
          // the response finished after an interrupted capture: the complete text replaces the partial one, which is kept
          ex.partialTexts = (ex.partialTexts || []).concat([{ text: ex.text, at: ex.observedAt }]);
          ex.text = text; ex.fp = fp(text); ex.status = t.complete ? "complete" : "interrupted"; ex.completedAt = t.complete ? now : ""; mergeExtras(ex, t);
          updated.push(ex.turnId); return;
        }
        // a recorded, complete turn now reads differently: keep the original and record the new text as a revision
        var rev = addTurn(s, t, text, key + "~r" + ((ex.revisions || 0) + 1), ex.parentKey, now);
        ex.revisions = (ex.revisions || 0) + 1;
        rev.revisionOf = ex.turnId;
        s.events.push({ type: "turn_text_changed", at: now, detail: ex.turnId + " read differently on the page; the new text is " + rev.turnId + ", the original is kept." });
        added.push(rev.turnId);
        parentKey = key;     // the conversation continues from the same place
        return;
      }
      var nt = addTurn(s, t, text, key, thisParent, now, mode === "interrupt" && !t.complete);
      // another turn of the same role after the same turn: an edited prompt or a regenerated response (a branch)
      var sib = null;
      for (var j = 0; j < s.turns.length - 1; j++) { var o = s.turns[j]; if (o.parentKey === thisParent && o.role === nt.role && o.key !== nt.key && !o.revisionOf) { sib = o; break; } }
      if (sib) { if (nt.role === "researcher") nt.editedFrom = sib.turnId; else nt.regeneratedFrom = sib.turnId; }
      added.push(nt.turnId);
    });
    if (snap.model && snap.model.value) {
      var m = str(snap.model.value);
      if (!s.observedModel || s.observedModel.value !== m) {
        if (s.observedModel) s.events.push({ type: "model_changed", at: now, detail: s.observedModel.value + " → " + m });
        s.observedModel = { value: m, basis: str(snap.model.basis), at: now };
      }
    }
    if (added.length || updated.length) s.updatedAt = now;
    return { added: added, updated: updated };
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
    s.turns.splice(i, 1);
    s.marks = s.marks.filter(function (m) { return m.turnId !== turnId; });
    s.events.push({ type: "turn_removed_by_researcher", at: at || new Date().toISOString(), detail: turnId });
    return true;
  }

  root.SPLC = root.SPLC || {};
  root.SPLC.session = { SCHEMA: SCHEMA, create: create, merge: merge, counts: counts, pause: pause, resume: resume, stop: stop, interruption: interruption,
    noteExcludedDuringPause: noteExcludedDuringPause, markClaim: markClaim, addDevelopment: addDevelopment, DEVELOPMENTS: DEVELOPMENTS, annotate: annotate,
    removeTurn: removeTurn, addManual: addManual, addConversation: addConversation, fromExport: fromExport, newSessionId: newSessionId, fp: fp, normal: normal, keyOf: keyOf };
})(typeof self !== "undefined" ? self : globalThis);
