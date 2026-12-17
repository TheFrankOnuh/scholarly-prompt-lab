/* SPL Research Companion: repairing an imported conversation, and declaring where material in a message came from.
   Pure functions on a session; the service worker is the only caller that saves.

   - Every missing message keeps its place in the conversation (a gap, with its position in the source and its page).
   - The researcher may restore a missing message by pasting its text into the gap. The restored message is marked as
     supplied by the researcher, with the method and the date it was supplied; it gets no interaction timestamp.
   - Messages from different sources are never associated automatically: another source is imported as a separate
     session. (0.4.1's supplementary-copy alignment is discontinued; sessions that contain its messages stay readable,
     and those messages can be withdrawn safely: withdrawSupplement.)
   - Content origins: the researcher may declare that a message contains material not written for it (output of
     another AI system, a quotation, supplied source material). Nothing is inferred; the message's speaker and wording
     do not change. */
(function (root) {
  "use strict";
  var S = root.SPLC.session, I = S._internal, str = I.str, normal = I.normal;
  function pad(n, w) { n = String(n); while (n.length < w) n = "0" + n; return n; }

  /* ---------- gaps and the conversation in order ---------- */
  function ensureGaps(s) {
    s.gaps = s.gaps || [];
    var used = {};
    s.gaps.forEach(function (g) { if (g.id) used[g.id] = 1; });
    var n = 0;
    s.gaps.forEach(function (g) {
      if (!g.id) { do { n++; } while (used["G" + pad(n, 3)]); g.id = "G" + pad(n, 3); used[g.id] = 1; }
      if (!Array.isArray(g.filledBy)) g.filledBy = [];
      if (!g.count) g.count = 1;
      if (g.prompts == null) g.prompts = g.missing === "researcher_prompt" ? g.count : 0;
      if (g.responses == null) g.responses = g.missing === "ai_response" ? g.count : 0;
    });
    return s.gaps;
  }
  function turnById(s, id) { for (var i = 0; i < s.turns.length; i++) if (s.turns[i].turnId === id) return s.turns[i]; return null; }
  function gapById(s, id) { return ensureGaps(s).filter(function (g) { return g.id === id; })[0] || null; }
  // the speakers still missing in a gap, in order (a gap from 0.4.0 may hold several messages)
  function openRoles(s, g) {
    if (g.resolved) return [];
    var filled = g.filledBy.map(function (id) { return turnById(s, id); }).filter(Boolean);
    var p = g.prompts - filled.filter(function (t) { return t.role === "researcher"; }).length;
    var r = g.responses - filled.filter(function (t) { return t.role === "ai"; }).length;
    var left = Math.max(0, g.count - filled.length), out = [];
    if (g.missing === "ai_response") for (var a = 0; a < left; a++) out.push("ai");
    else if (g.missing === "researcher_prompt") for (var b = 0; b < left; b++) out.push("researcher");
    else for (var c = 0; c < left; c++) out.push(p > 0 && r > 0 ? "" : p > 0 ? "researcher" : r > 0 ? "ai" : "");
    return out;
  }
  // The conversation in its order: { kind: "turn", turn } and { kind: "gap", gap, role } (one per missing message).
  function sequence(s) {
    ensureGaps(s);
    var fills = {}, out = [];
    s.turns.forEach(function (t) { if (t.fillsGap) fills[t.turnId] = 1; });
    var group = function (anchor) {
      var gs = s.gaps.filter(function (g) { return (g.after_turn || null) === anchor; });
      gs.sort(function (a, b) { return (a.seq || 0) - (b.seq || 0); });
      gs.forEach(function (g) {
        g.filledBy.forEach(function (id) { var t = turnById(s, id); if (t) { out.push({ kind: "turn", turn: t }); emitAfter(t.turnId); } });
        openRoles(s, g).forEach(function (r) { out.push({ kind: "gap", gap: g, role: r }); });
      });
    };
    var emitAfter = function (id) { group(id); };
    group(null);
    s.turns.forEach(function (t) { if (fills[t.turnId]) return; out.push({ kind: "turn", turn: t }); emitAfter(t.turnId); });
    return out;
  }
  // Keeps the session's list of turns in conversation order, linked one after the other (pasted and printed
  // conversations are linear; a data export's branches are never reordered).
  function reorder(s) {
    if (!s.source || s.source.kind !== "pasted_conversation") return;
    var seq = sequence(s).filter(function (x) { return x.kind === "turn"; }).map(function (x) { return x.turn; });
    s.turns = seq;
    var prev = null;
    s.turns.forEach(function (t) { t.parentKey = prev ? prev.key : null; prev = t; });
  }
  function status(s) {
    ensureGaps(s);
    var open = { prompts: 0, responses: 0, unknown: 0 };
    s.gaps.forEach(function (g) { openRoles(s, g).forEach(function (r) { if (r === "ai") open.responses++; else if (r === "researcher") open.prompts++; else open.unknown++; }); });
    var restored = { repair: 0, supplement: 0 };
    s.turns.forEach(function (t) { if (t.fillsGap) restored[t.via === "supplement" ? "supplement" : "repair"]++; });
    var total = open.prompts + open.responses + open.unknown;
    return { open: open, missing: total, restored: restored, inserted: s.turns.filter(function (t) { return t.via === "supplement" && !t.fillsGap; }).length,
      differences: (s.discrepancies || []).length, partial: total > 0 || !!(s.source && s.source.incomplete) };
  }

  /* ---------- restoring one missing message ---------- */
  // o: { role (needed only where the gap does not say), text, at, allowDuplicate }
  function fillGap(s, gapId, o) {
    o = o || {};
    var g = gapById(s, gapId);
    if (!g) return { error: "That gap is not in this session." };
    var roles = openRoles(s, g);
    if (!roles.length) return { error: "That message has already been restored." };
    var role = o.role === "ai" || o.role === "researcher" ? o.role : roles[0];
    if (!role) return { error: "Choose whether the missing message is the prompt or the AI's response." };
    if (roles.indexOf(role) === -1 && roles.indexOf("") === -1) return { error: "This gap is for " + (roles[0] === "ai" ? "an AI response" : "a prompt") + "." };
    var text = normal(o.text);
    if (!text) return { error: "Paste the message's text first." };
    var f = I.fp(text);
    // the same message on either side of the gap would be a duplicate
    var seq = sequence(s), at = -1;
    seq.forEach(function (x, k) { if (at === -1 && x.kind === "gap" && x.gap === g) at = k; });
    var near = [seq[at - 1], seq[at + 1]].filter(function (x) { return x && x.kind === "turn" && x.turn.role === role && x.turn.fp === f; })[0];
    if (near) return { error: "This text is already the message next to the gap (" + near.turn.turnId + "). Nothing was added.", duplicateOf: near.turn.turnId };
    var elsewhere = s.turns.filter(function (t) { return t.role === role && t.fp === f; })[0];
    if (elsewhere && !o.allowDuplicate) return { warning: "The same text is already " + elsewhere.turnId + ". Restore it here as well only if the conversation repeated it.", duplicateOf: elsewhere.turnId };
    var now = o.at || new Date().toISOString();
    var nt = I.addTurn(s, { role: role }, text, "fill:" + g.id + ":" + (g.filledBy.length + 1), null, now);
    nt.via = "repair";   // only the researcher's own paste restores a message
    nt.fillsGap = g.id;
    if (g.seq) nt.seq = g.seq;
    nt.supplied = { at: now, method: "pasted into the gap by the researcher", supplement: "", source: "", gapPage: g.page || null, gapKind: g.kind || "" };
    g.filledBy.push(nt.turnId);
    if (!openRoles(s, g).length) { g.resolved = true; g.resolved_by = g.filledBy.join(", "); g.resolvedAt = now; }
    reorder(s);
    s.events.push({ type: "gap_restored_by_researcher", at: now,
      detail: g.id + " (" + (role === "ai" ? "AI response" : "prompt") + (g.page ? ", page " + g.page + " of the source" : "") + "): " + nt.turnId + ", " + nt.supplied.method + (nt.supplied.source ? " (" + nt.supplied.source + ")" : "") + "." });
    return { turn: nt, gap: g };
  }
  /* ---------- messages from supplementary copies (0.4.1, discontinued in 0.4.2) ----------
     The alignment that added them is no longer in the Companion (kept on the Git branch
     archive/supplementary-import-0.4.1). Sessions that contain such messages stay readable, and the researcher can
     withdraw every message that came from one supplementary copy at once: what the original source contained, and what
     the researcher restored by pasting, are untouched; the gaps those messages filled are reopened; the withdrawal is
     recorded, and the copy stays listed as withdrawn. */
  function withdrawSupplement(s, supId, at) {
    var sup = (s.supplements || []).filter(function (u) { return u.id === supId; })[0];
    if (!sup) return { error: "That supplementary copy is not in this session." };
    if (sup.withdrawnAt) return { error: "Its messages were already removed." };
    var now = at || new Date().toISOString();
    var ids = s.turns.filter(function (t) { return t.via === "supplement" && t.supplied && t.supplied.supplement === supId; }).map(function (t) { return t.turnId; });
    ids.forEach(function (id) { S.removeTurn(s, id, now); });
    var before = (s.discrepancies || []).length;
    s.discrepancies = (s.discrepancies || []).filter(function (d) { return d.supplement !== supId; });
    sup.withdrawnAt = now; sup.withdrawn = { messages: ids.length, differences: before - s.discrepancies.length };
    reorder(s);
    s.events.push({ type: "supplement_withdrawn", at: now, detail: supId + " (" + str(sup.label) + "): " + ids.length + " message(s) from this copy removed and " + sup.withdrawn.differences + " recorded difference(s) withdrawn by the researcher; the gaps they filled are open again. The original source's messages are unchanged." });
    return { removed: ids, differences: sup.withdrawn.differences };
  }
  // supplementary copies whose messages are still in the session
  function activeSupplements(s) {
    return (s.supplements || []).filter(function (u) { return !u.withdrawnAt; }).map(function (u) {
      return { id: u.id, label: u.label, at: u.at, messages: s.turns.filter(function (t) { return t.via === "supplement" && t.supplied && t.supplied.supplement === u.id; }).length,
        differences: (s.discrepancies || []).filter(function (d) { return d.supplement === u.id; }).length };
    });
  }

  /* ---------- where material in a message came from (declared by the researcher, never inferred) ---------- */
  var ORIGIN_TYPES = {
    external_ai: "Output of another AI system, brought into this message",
    quotation: "A quotation from another author",
    source_material: "Source material supplied by the researcher (a document, data or notes)",
    other: "Other material not written for this message"
  };
  function declareOrigin(s, turnId, o, at) {
    var t = turnById(s, turnId);
    if (!t) return { error: "That message is not in this session." };
    var type = ORIGIN_TYPES[o && o.type] ? o.type : "";
    if (!type) return { error: "Choose what kind of material it is." };
    var excerpt = normal(o.excerpt || "");
    if (excerpt && t.text.indexOf(excerpt) === -1) return { error: "The passage must be copied exactly from this message." };
    t.contentOrigins = t.contentOrigins || [];
    var n = 0, id; do { n++; id = "CO-" + pad(n, 2); } while (t.contentOrigins.some(function (c) { return c.id === id; }));
    var c = { id: id, type: type, from: str(o.from).slice(0, 300), excerpt: excerpt.slice(0, 5000), note: str(o.note).slice(0, 1000), at: at || new Date().toISOString(), declaredBy: "researcher" };
    t.contentOrigins.push(c);
    s.events.push({ type: "content_origin_declared", at: c.at, detail: t.turnId + ": " + ORIGIN_TYPES[type] + (c.from ? " (" + c.from + ")" : "") + (excerpt ? ", for a passage" : ", for the whole message") + "." });
    return { origin: c };
  }
  function removeOrigin(s, turnId, originId, at) {
    var t = turnById(s, turnId);
    if (!t || !t.contentOrigins) return false;
    var before = t.contentOrigins.length;
    t.contentOrigins = t.contentOrigins.filter(function (c) { return c.id !== originId; });
    if (t.contentOrigins.length === before) return false;
    s.events.push({ type: "content_origin_withdrawn", at: at || new Date().toISOString(), detail: t.turnId + ": " + originId });
    return true;
  }

  root.SPLC = root.SPLC || {};
  root.SPLC.repair = { sequence: sequence, status: status, openRoles: openRoles, ensureGaps: ensureGaps, fillGap: fillGap, withdrawSupplement: withdrawSupplement, activeSupplements: activeSupplements,
    reorder: reorder, ORIGIN_TYPES: ORIGIN_TYPES, declareOrigin: declareOrigin, removeOrigin: removeOrigin };
})(typeof self !== "undefined" ? self : globalThis);
