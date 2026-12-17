/* SPL Research Companion: repairing and supplementing an imported conversation, and declaring where material in a message
   came from. Pure functions on a session; the service worker is the only caller that saves.

   - Every missing message keeps its place in the conversation (a gap, with its position in the source and its page).
   - The researcher may restore a missing message by pasting its text into the gap. The restored message is marked as
     supplied by the researcher, with the method and the date it was supplied; it gets no interaction timestamp.
   - A conversation may be supplemented from another copy (a paste or a file). Messages are aligned deterministically:
     identical messages (same speaker, same words once formatting is set aside) are matches and are never added twice;
     between two matches, missing messages are paired with the other copy's messages when speakers and numbers agree.
     Everything is proposed first; nothing is changed until the researcher confirms. Uncertain proposals start
     unticked. A message whose wording differs is never overwritten: the other version can be recorded as a difference.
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
  // o: { role (needed only where the gap does not say), text, via: "repair" | "supplement", supplement, at, allowDuplicate }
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
    nt.via = o.via === "supplement" ? "supplement" : "repair";
    nt.fillsGap = g.id;
    if (g.seq) nt.seq = g.seq;
    nt.supplied = { at: now, method: nt.via === "repair" ? "pasted into the gap by the researcher" : "from a supplementary copy confirmed by the researcher",
      supplement: o.supplement ? o.supplement.id : "", source: o.supplement ? o.supplement.label : "", gapPage: g.page || null, gapKind: g.kind || "" };
    g.filledBy.push(nt.turnId);
    if (!openRoles(s, g).length) { g.resolved = true; g.resolved_by = g.filledBy.join(", "); g.resolvedAt = now; }
    reorder(s);
    s.events.push({ type: nt.via === "repair" ? "gap_restored_by_researcher" : "gap_restored_from_supplement", at: now,
      detail: g.id + " (" + (role === "ai" ? "AI response" : "prompt") + (g.page ? ", page " + g.page + " of the source" : "") + "): " + nt.turnId + ", " + nt.supplied.method + (nt.supplied.source ? " (" + nt.supplied.source + ")" : "") + "." });
    return { turn: nt, gap: g };
  }
  // a turn that the source did not have at all (no gap), added from a supplementary copy after a given turn
  function insertAfter(s, afterTurnId, role, text, sup, at) {
    text = normal(text);
    if (!text || (role !== "ai" && role !== "researcher")) return null;
    var now = at || new Date().toISOString();
    var nt = I.addTurn(s, { role: role }, text, "supplement:" + sup.id + ":" + s.turns.length, null, now);
    nt.via = "supplement";
    nt.supplied = { at: now, method: "from a supplementary copy confirmed by the researcher; the original source had no marker here", supplement: sup.id, source: sup.label, gapPage: null, gapKind: "" };
    // placed after the given turn and anything already restored right after it
    s.turns.pop();
    var seq = sequence(s), idx = -1;
    if (afterTurnId) seq.forEach(function (x, k) { if (x.kind === "turn" && x.turn.turnId === afterTurnId) idx = k; });
    var k2 = idx + 1;
    while (k2 < seq.length && seq[k2].kind === "turn" && seq[k2].turn.via === "supplement" && !seq[k2].turn.fillsGap) k2++;
    var nextTurn = null; for (var q = k2; q < seq.length; q++) if (seq[q].kind === "turn") { nextTurn = seq[q].turn; break; }
    // gaps between the anchor and the next turn keep their place before the inserted turn
    var pos = nextTurn ? s.turns.indexOf(nextTurn) : s.turns.length;
    s.turns.splice(pos, 0, nt);
    reorder(s);
    return nt;
  }

  /* ---------- aligning another copy of the conversation ---------- */
  function norm(t) {
    return str(t).replace(/```[a-z0-9+-]*\n?/gi, " ").replace(/\*\*|__|`/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/^\s*[-*•]\s+/gm, "")
      .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  }
  function similarity(a, b) {
    var x = a.split(" ").filter(Boolean), y = b.split(" ").filter(Boolean);
    if (!x.length || !y.length) return 0;
    var c = {}, both = 0;
    x.forEach(function (w) { c[w] = (c[w] || 0) + 1; });
    y.forEach(function (w) { if (c[w] > 0) { c[w]--; both++; } });
    return 2 * both / (x.length + y.length);
  }
  // incoming: [{ role, text, pages? }] (a parsed paste, saved file or PDF). Returns what would change; changes nothing.
  function align(s, incoming) {
    var E = sequence(s).map(function (x) { return x.kind === "turn" ? { kind: "turn", role: x.turn.role, n: norm(x.turn.text), turn: x.turn } : { kind: "gap", role: x.role, gap: x.gap }; });
    var N = (incoming || []).filter(function (t) { return (t.role === "ai" || t.role === "researcher") && normal(t.text); }).map(function (t, i) { return { role: t.role, text: normal(t.text), n: norm(t.text), i: i, pages: t.pages || null }; });
    var n = E.length, m = N.length, pairs = [];
    var eq = function (e, x) { return e.kind === "turn" && e.role === x.role && e.n === x.n && e.n !== ""; };
    if (n * m <= 25e6) {
      // longest common subsequence of identical messages
      var W = m + 1, L = new Uint32Array((n + 1) * W);
      for (var i = n - 1; i >= 0; i--) for (var j = m - 1; j >= 0; j--) L[i * W + j] = eq(E[i], N[j]) ? L[(i + 1) * W + j + 1] + 1 : Math.max(L[(i + 1) * W + j], L[i * W + j + 1]);
      var a = 0, b = 0;
      while (a < n && b < m) { if (eq(E[a], N[b])) { pairs.push([a, b]); a++; b++; } else if (L[(a + 1) * W + b] >= L[a * W + b + 1]) a++; else b++; }
    } else {
      // very long conversations: messages that occur once on each side, kept in order
      var cnt = {}, key = function (r, t) { return r + "|" + t; };
      E.forEach(function (e) { if (e.kind === "turn") { var k = key(e.role, e.n); cnt[k] = (cnt[k] || 0) + 1; } });
      var cnN = {}; N.forEach(function (x) { var k = key(x.role, x.n); cnN[k] = (cnN[k] || 0) + 1; });
      var posN = {}; N.forEach(function (x, j) { var k = key(x.role, x.n); if (cnt[k] === 1 && cnN[k] === 1) posN[k] = j; });
      var lastJ = -1;
      E.forEach(function (e, i) { if (e.kind !== "turn") return; var k = key(e.role, e.n); if (posN[k] != null && posN[k] > lastJ) { pairs.push([i, posN[k]]); lastJ = posN[k]; } });
    }
    var proposals = [], pid = 0, matched = pairs.map(function (p) { return { turnId: E[p[0]].turn.turnId, incoming: p[1] }; });
    var bounds = [[-1, -1]].concat(pairs, [[n, m]]);
    for (var k = 0; k + 1 < bounds.length; k++) {
      var e0 = bounds[k][0] + 1, e1 = bounds[k + 1][0], x0 = bounds[k][1] + 1, x1 = bounds[k + 1][1];
      var es = E.slice(e0, e1), xs = N.slice(x0, x1), used = {};
      var anchor = bounds[k][0] >= 0 ? E[bounds[k][0]].turn.turnId : null, closed = k > 0 && k + 1 < bounds.length - 1;
      // the same message with different wording: never overwritten, only recorded if the researcher chooses
      var lastX = -1, pairedAt = [];
      es.forEach(function (e) {
        if (e.kind !== "turn") return;
        for (var q = lastX + 1; q < xs.length; q++) {
          if (xs[q].role === e.role && similarity(e.n, xs[q].n) >= 0.5) {
            used[q] = 1; lastX = q; pairedAt.push({ q: q, turnId: e.turn.turnId });
            proposals.push({ id: "P" + (++pid), type: "differs", certain: false, turnId: e.turn.turnId, role: e.role, existing: e.turn.text, text: xs[q].text, similarity: Math.round(similarity(e.n, xs[q].n) * 100) / 100, incoming: xs[q].i });
            return;
          }
        }
      });
      var gaps = es.filter(function (e) { return e.kind === "gap"; }), rest = xs.filter(function (x, q) { return !used[q]; });
      // missing messages, paired in order with the other copy's messages between the same two matches
      var sameShape = gaps.length === rest.length && gaps.every(function (g, q) { return !g.role || g.role === rest[q].role; });
      var gi = 0, after = anchor;
      rest.forEach(function (x) {
        var g = null, q0 = xs.indexOf(x);
        // a message the source lacked goes after the last message before it in the other copy
        pairedAt.forEach(function (pa) { if (pa.q < q0) after = pa.turnId; });
        if (sameShape) g = gaps[gi++];
        else { for (var q = gi; q < gaps.length; q++) if (!gaps[q].role || gaps[q].role === x.role) { g = gaps[q]; gi = q + 1; break; } }
        if (g) proposals.push({ id: "P" + (++pid), type: "fill", certain: sameShape && closed && !!g.role, gapId: g.gap.id, gapPage: g.gap.page || null, role: x.role, text: x.text, incoming: x.i,
          why: sameShape ? (closed ? "Between two messages that match, the numbers and speakers of missing and supplied messages agree." : "At the " + (anchor ? "end" : "start") + " of the conversation: check the position.") : "The numbers or speakers around this gap do not agree: check before accepting." });
        else proposals.push({ id: "P" + (++pid), type: "insert", certain: false, afterTurnId: after, role: x.role, text: x.text, incoming: x.i,
          why: "The original source has no marker here. Add it only if the conversation really contained this message at this place." });
      });
    }
    var c = { incoming: N.length, matched: matched.length, fills: 0, certain: 0, uncertain: 0, differs: 0, inserts: 0 };
    proposals.forEach(function (p) { if (p.type === "fill") { c.fills++; if (p.certain) c.certain++; else c.uncertain++; } else if (p.type === "differs") c.differs++; else c.inserts++; });
    c.gapsLeft = status(s).missing - c.fills;
    return { matched: matched, proposals: proposals, counts: c };
  }
  // accepted: { proposalId: true } (a "differs" proposal accepted records the other version as a difference)
  function applySupplement(s, plan, accepted, meta, at) {
    var now = at || new Date().toISOString();
    s.supplements = s.supplements || [];
    var sup = { id: "SUP-" + pad(s.supplements.length + 1, 2), label: str(meta && meta.label) || "supplementary copy", kind: str(meta && meta.kind), fileName: str(meta && meta.fileName).slice(0, 260), fileType: str(meta && meta.fileType),
      method: str(meta && meta.method), at: now, incoming: plan.counts.incoming, matched: plan.counts.matched, applied: { fills: 0, inserts: 0, differences: 0 }, fingerprint: str(meta && meta.fingerprint) };
    var res = { filled: [], inserted: [], differences: 0, skipped: 0 };
    // gaps first, then the turns the source lacked, then differences: positions stay right whatever the order
    plan.proposals.filter(function (p) { return accepted[p.id] && p.type === "fill"; }).forEach(function (p) {
      var r = fillGap(s, p.gapId, { role: p.role, text: p.text, via: "supplement", supplement: sup, allowDuplicate: true, at: now });
      if (r.turn) { res.filled.push(r.turn.turnId); sup.applied.fills++; } else res.skipped++;
    });
    plan.proposals.filter(function (p) { return accepted[p.id] && p.type === "insert"; }).forEach(function (p) {
      var dup = s.turns.filter(function (t) { return t.role === p.role && t.fp === I.fp(normal(p.text)); })[0];
      if (dup) { res.skipped++; return; }
      var t = insertAfter(s, p.afterTurnId, p.role, p.text, sup, now);
      if (t) { res.inserted.push(t.turnId); sup.applied.inserts++; }
    });
    s.discrepancies = s.discrepancies || [];
    plan.proposals.filter(function (p) { return accepted[p.id] && p.type === "differs"; }).forEach(function (p) {
      if (s.discrepancies.some(function (d) { return d.turnId === p.turnId && d.text === p.text; })) { res.skipped++; return; }
      s.discrepancies.push({ turnId: p.turnId, status: "conflict", text: p.text, supplement: sup.id, at: now, resolved: false });
      res.differences++; sup.applied.differences++;
    });
    s.supplements.push(sup);
    s.events.push({ type: "conversation_supplemented", at: now, detail: sup.id + " (" + sup.label + "): " + plan.counts.incoming + " messages compared, " + plan.counts.matched + " already present, " + sup.applied.fills + " missing restored, " +
      sup.applied.inserts + " added where the source had no marker, " + sup.applied.differences + " differences recorded; nothing overwritten." });
    return { supplement: sup, result: res };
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

  // identifies a plan, so that what the researcher reviewed is exactly what is applied
  function signature(plan) { return plan.proposals.map(function (p) { return [p.id, p.type, p.gapId || p.turnId || p.afterTurnId || "", p.role, I.fp(p.text)].join(":"); }).join("|"); }

  root.SPLC = root.SPLC || {};
  root.SPLC.repair = { signature: signature, sequence: sequence, status: status, openRoles: openRoles, ensureGaps: ensureGaps, fillGap: fillGap, insertAfter: insertAfter, align: align, applySupplement: applySupplement,
    reorder: reorder, norm: norm, similarity: similarity, ORIGIN_TYPES: ORIGIN_TYPES, declareOrigin: declareOrigin, removeOrigin: removeOrigin };
})(typeof self !== "undefined" ? self : globalThis);
