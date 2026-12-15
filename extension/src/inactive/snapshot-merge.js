/* INACTIVE: not loaded by the extension and not included in its package (tools/package-extension.mjs excludes
   src/inactive/). Kept for future development only if a provider gives written permission for user-authorised
   browser-based capture of its conversations (docs/extension/COMPATIBILITY.md).

   How a snapshot of a displayed conversation would join a session: no duplicates on reload, responses recorded only
   once complete, interrupted responses recovered with the partial text kept, a recorded turn never overwritten,
   branches for edits and regenerations, no following into another conversation, and turns present before the start
   left unrecorded ("baseline"). Nothing here reads a page; it only merges what it is given. */
(function (root) {
  "use strict";
  var I = root.SPLC.session._internal, addTurn = I.addTurn, findTurn = I.findTurn, mergeExtras = I.mergeExtras, fp = I.fp, normal = I.normal, str = I.str;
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
  root.SPLC.snapshotMerge = { merge: merge, keyOf: keyOf };
})(typeof self !== "undefined" ? self : globalThis);
