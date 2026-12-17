// SPL Research Companion 0.4.1: conversation repair, supplementary copies, provenance and content origins.
// Every conversation here is synthetic.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ROOT = path.join(__dirname, "..");
global.window = global.window || {};
global.self = global.window;
for (const f of ["session", "redact", "record", "repair", "paste-reader"]) require(path.join(ROOT, "extension/src/shared", f + ".js"));
for (const f of ["theories.js", "disciplines.js", "community.js", "procedures.js", "data.js", "protocol.js", "teaching-uc003.js", "teaching-core.js", "teaching-analysis.js"]) require(path.join(ROOT, f));
require(path.join(ROOT, "pdf-conversation.js"));
const W = global.window, S = W.SPLC.session, RP = W.SPLC.repair, R = W.SPLC.record, P = W.LAB_PROTOCOL, A = W.LAB_TEACHING_ANALYSIS;
const at = (n) => "2026-12-17T10:" + String(n).padStart(2, "0") + ":00.000Z";

// a printed conversation: Q1 A1? Q2 A2? [image] A3? Q4 A4 — "?" marks a message the PDF did not contain
const SOURCE = [
  { role: "researcher", text: "Synthetic question one?", status: "recovered", pages: [1, 1] },
  { role: "ai", text: "", status: "missing", pages: [1, 1], reason: "The marker “ChatGPT said:” on page 1 is followed by no text in the PDF" },
  { role: "researcher", text: "Synthetic question two?", status: "recovered", pages: [1, 1] },
  { role: "ai", text: "", status: "missing", pages: [2, 2], reason: "no text" },
  { role: "researcher", text: "", status: "attachment-unprinted", pages: [2, 2], reason: "a box" },
  { role: "ai", text: "", status: "missing", pages: [2, 2], reason: "no text" },
  { role: "researcher", text: "Synthetic question four?", status: "recovered", pages: [3, 3] },
  { role: "ai", text: "Synthetic answer four, as printed, about the equality clause of DOC-01.", status: "recovered", pages: [3, 4] }
];
function pdfSession() {
  const s = S.create({ companionVersion: "0.4.1", title: "Synthetic printed conversation", purpose: "research" }, at(0), () => 0.5);
  S.fromPaste(s, SOURCE, { input: "file", fileType: "PDF", fileName: "synthetic.pdf", method: "PDF (speaker markers and layout)", pdf: { pages: 4, parser: "SPL PDF conversation reader 1.0.0", extractedAt: at(0) } }, at(0));
  return s;
}
const order = (s) => RP.sequence(s).map((x) => x.kind === "turn" ? (x.turn.role === "ai" ? "A" : "Q") + ":" + x.turn.text.split(/[,?.]/)[0] : "?" + (x.role === "ai" ? "A" : x.role === "researcher" ? "Q" : "-"));

test("missing messages keep their places: one gap each, with the source position, page and speaker", () => {
  const s = pdfSession();
  assert.deepEqual(order(s), ["Q:Synthetic question one", "?A", "Q:Synthetic question two", "?A", "?Q", "?A", "Q:Synthetic question four", "A:Synthetic answer four"]);
  assert.deepEqual(s.gaps.map((g) => [g.id, g.missing, g.seq, g.page, g.kind]), [["G001", "ai_response", 2, 1, "missing_text"], ["G002", "ai_response", 4, 2, "missing_text"], ["G003", "researcher_prompt", 5, 2, "attachment_not_printed"], ["G004", "ai_response", 6, 2, "missing_text"]]);
  assert.deepEqual(s.turns.map((t) => t.seq), [1, 3, 7, 8]);
  const st = RP.status(s);
  assert.deepEqual([st.missing, st.open.prompts, st.open.responses, st.partial], [4, 1, 3, true]);
});

test("a missing message restored by pasting: kept apart from what the PDF contained, dated, with no interaction time", () => {
  const s = pdfSession();
  const r = RP.fillGap(s, "G002", { text: "Synthetic answer two, supplied by the researcher.", at: at(5) });
  assert.equal(r.turn.via, "repair"); assert.equal(r.turn.fillsGap, "G002"); assert.equal(r.turn.supplied.gapPage, 2);
  assert.deepEqual(order(s).slice(2, 5), ["Q:Synthetic question two", "A:Synthetic answer two", "?Q"]);
  const g = s.gaps.find((x) => x.id === "G002");
  assert.equal(g.resolved, true); assert.equal(g.resolved_by, r.turn.turnId);
  assert.equal(RP.status(s).missing, 3); assert.equal(RP.status(s).restored.repair, 1);
  const rec = R.build(s);
  const t = rec.turns.find((x) => x.turn_id === r.turn.turnId);
  assert.equal(t.timestamp, null);
  assert.equal(t.provenance.origin, "researcher_reported");
  assert.match(t.provenance.source_ref, /supplied by the researcher on 2026-12-17, pasted into the place of a message missing from the source; the missing message was on page 2/);
  const pdfTurn = rec.turns.find((x) => x.text === "Synthetic question two?");
  assert.equal(pdfTurn.provenance.origin, "system_recorded"); assert.match(pdfTurn.provenance.source_ref, /printed to PDF, page 1/);
  assert.equal(t.position, pdfTurn.position + 1, "the restored message is in its original place");
  assert.equal(rec.gaps.find((x) => x.resolved).resolved_by, r.turn.turnId);
  assert.equal(rec.coverage.status, "partial"); assert.equal(rec.coverage.responses_missing, 2); assert.equal(rec.coverage.prompts_missing, 1);
  assert.match(rec.notes, /restored 1 of them \(1 pasted into the gap by the researcher, 0 from supplementary copies they confirmed\)/);
  assert.deepEqual(P.validateRecord(rec), []);
  assert.ok(s.events.some((e) => e.type === "gap_restored_by_researcher"));
});

test("restoring refuses duplicates next to the gap, warns about a repeat elsewhere, and needs the right speaker", () => {
  // two "ChatGPT said:" markers in a row, the second without text: pasting the first answer again is a duplicate
  const d = S.create({ companionVersion: "0.4.1", title: "d" }, at(0), () => 0.5);
  S.fromPaste(d, [{ role: "researcher", text: "Q?", status: "recovered" }, { role: "ai", text: "The first answer.", status: "recovered" }, { role: "ai", text: "", status: "missing", reason: "no text" }], { input: "file", fileType: "PDF" }, at(0));
  assert.match(RP.fillGap(d, "G001", { text: "The first answer." }).error || "", /already the message next to the gap \(T002\)/);
  const s = pdfSession();
  const w = RP.fillGap(s, "G001", { text: "Synthetic answer four, as printed, about the equality clause of DOC-01." });
  assert.match(w.warning, /already T004/);
  assert.ok(RP.fillGap(s, "G001", { text: "Synthetic answer four, as printed, about the equality clause of DOC-01.", allowDuplicate: true }).turn);
  assert.match(RP.fillGap(s, "G001", { text: "Again" }).error, /already been restored/);
  assert.match(RP.fillGap(s, "G004", { text: "x", role: "researcher" }).error, /This gap is for an AI response/);
  assert.match(RP.fillGap(s, "G004", { text: "  " }).error, /Paste the message/);
});

test("removing a restored message reopens its gap; removing a recovered one keeps the gaps around it in place", () => {
  const s = pdfSession();
  const r = RP.fillGap(s, "G001", { text: "Synthetic answer one." });
  S.removeTurn(s, r.turn.turnId);
  assert.equal(s.gaps[0].resolved, false); assert.equal(RP.status(s).missing, 4);
  S.removeTurn(s, "T002");
  assert.deepEqual(order(s), ["Q:Synthetic question one", "?A", "?A", "?Q", "?A", "Q:Synthetic question four", "A:Synthetic answer four"]);
  // identifiers are never reused
  const n = RP.fillGap(s, "G004", { text: "Synthetic answer three." });
  assert.equal(n.turn.turnId, "T006");
});

test("a 0.4.0 session, whose consecutive missing messages share one gap, can still be repaired one message at a time", () => {
  const s = pdfSession();
  s.gaps = [s.gaps[0], { after_turn: "T002", missing: "both", reason: "three", reported_by: "lab_alignment", resolved: false, fromSource: true, count: 3, responses: 2, prompts: 1 }];
  RP.ensureGaps(s);
  assert.equal(RP.status(s).missing, 4);
  assert.match(RP.fillGap(s, s.gaps[1].id, { text: "Which one?" }).error, /Choose whether/);
  RP.fillGap(s, s.gaps[1].id, { text: "Synthetic answer two.", role: "ai" });
  RP.fillGap(s, s.gaps[1].id, { text: "Synthetic image prompt.", role: "researcher" });
  assert.deepEqual(RP.openRoles(s, s.gaps[1]), ["ai"]);
  RP.fillGap(s, s.gaps[1].id, { text: "Synthetic answer three." });
  assert.equal(s.gaps[1].resolved, true); assert.equal(RP.status(s).missing, 1);
});

// what Companion 0.4.1 stored for a session supplemented from another copy (that feature is discontinued in 0.4.2)
function legacySupplemented() {
  const s = pdfSession();
  RP.fillGap(s, "G001", { text: "Synthetic answer one, pasted by the researcher.", at: at(5) });
  const now = at(9), sup = { id: "SUP-01", label: "a pasted copy", kind: "paste", fileName: "", fileType: "", method: "", at: now, incoming: 9, matched: 3, applied: { fills: 2, inserts: 1, differences: 1 }, fingerprint: "" };
  const add = (gapId, role, text) => {
    const g = s.gaps.find((x) => x.id === gapId);
    const t = W.SPLC.session._internal.addTurn(s, { role }, text, "fill:" + gapId, null, now);
    Object.assign(t, { via: "supplement", fillsGap: gapId, seq: g.seq, supplied: { at: now, method: "from a supplementary copy confirmed by the researcher", supplement: "SUP-01", source: "a pasted copy", gapPage: g.page, gapKind: g.kind } });
    g.filledBy.push(t.turnId); g.resolved = true; g.resolved_by = t.turnId; g.resolvedAt = now;
  };
  add("G002", "ai", "Synthetic answer two, from the other copy.");
  add("G004", "ai", "Synthetic answer three, from the other copy.");
  const extra = W.SPLC.session._internal.addTurn(s, { role: "researcher" }, "Synthetic question five, from the other copy.", "supplement:SUP-01:x", null, now);
  Object.assign(extra, { via: "supplement", supplied: { at: now, method: "from a supplementary copy confirmed by the researcher; the original source had no marker here", supplement: "SUP-01", source: "a pasted copy", gapPage: null, gapKind: "" } });
  RP.reorder(s);
  s.supplements = [sup];
  s.discrepancies = [{ turnId: "T004", status: "conflict", text: "Synthetic answer four, as copied, worded differently.", supplement: "SUP-01", at: now, resolved: false }];
  return JSON.parse(JSON.stringify(s));   // as read back from storage or a backup
}

test("0.4.2: supplementing from another copy is no longer possible; nothing associates messages from different sources", () => {
  for (const k of ["align", "applySupplement", "insertAfter", "signature"]) assert.equal(RP[k], undefined, k + " removed");
  const bg = fs.readFileSync(path.join(ROOT, "extension/src/background.js"), "utf8"), panel = fs.readFileSync(path.join(ROOT, "extension/sidepanel.js"), "utf8");
  assert.doesNotMatch(bg, /supplementPlan|supplementApply|applySupplement/);
  assert.doesNotMatch(panel, /supplementPlan|supplementApply|Supplement from another copy|supPaste|supFile/);
  // a restored message can only be the researcher's own paste
  const s = pdfSession();
  assert.equal(RP.fillGap(s, "G001", { text: "Mine.", via: "supplement" }).turn.via, "repair");
});

test("a session supplemented with 0.4.1 stays readable: order, provenance, gaps, differences and a valid record", () => {
  const s = legacySupplemented();
  assert.deepEqual(order(s), ["Q:Synthetic question one", "A:Synthetic answer one", "Q:Synthetic question two", "A:Synthetic answer two", "?Q", "A:Synthetic answer three", "Q:Synthetic question four", "A:Synthetic answer four", "Q:Synthetic question five"]);
  assert.deepEqual(RP.activeSupplements(s), [{ id: "SUP-01", label: "a pasted copy", at: at(9), messages: 3, differences: 1 }]);
  const rec = R.build(s);
  assert.deepEqual(P.validateRecord(rec), []);
  assert.ok(rec.turns.some((t) => /taken on 2026-12-17 from a pasted copy \(SUP-01\)/.test(t.provenance.source_ref)));
  assert.equal(rec.discrepancies.length, 1);
});

test("the messages a supplementary copy added are withdrawn together, safely: the original record is untouched", () => {
  const s = legacySupplemented();
  const original = s.turns.filter((t) => t.via === "paste-conversation").map((t) => [t.turnId, t.text]);
  const mine = s.turns.filter((t) => t.via === "repair").map((t) => [t.turnId, t.text]);
  const r = RP.withdrawSupplement(s, "SUP-01", at(20));
  assert.equal(r.removed.length, 3); assert.equal(r.differences, 1);
  assert.deepEqual(s.turns.filter((t) => t.via === "paste-conversation").map((t) => [t.turnId, t.text]), original, "every message from the source is unchanged");
  assert.deepEqual(s.turns.filter((t) => t.via === "repair").map((t) => [t.turnId, t.text]), mine, "the researcher's own restoration stays");
  assert.ok(!s.turns.some((t) => t.via === "supplement"));
  assert.equal(s.discrepancies.length, 0);
  assert.deepEqual(order(s), ["Q:Synthetic question one", "A:Synthetic answer one", "Q:Synthetic question two", "?A", "?Q", "?A", "Q:Synthetic question four", "A:Synthetic answer four"]);
  assert.equal(RP.status(s).missing, 3, "the gaps those messages filled are open again");
  assert.equal(s.supplements[0].withdrawnAt, at(20));
  assert.ok(s.events.some((e) => e.type === "supplement_withdrawn" && /original source's messages are unchanged/.test(e.detail)));
  assert.deepEqual(RP.activeSupplements(s), []);
  assert.match(RP.withdrawSupplement(s, "SUP-01").error, /already removed/);
  assert.deepEqual(P.validateRecord(R.build(s)), []);
  // new identifiers never reuse the withdrawn ones
  assert.ok(parseInt(RP.fillGap(s, "G002", { text: "Again, by the researcher." }).turn.turnId.slice(1), 10) > 8);
});

test("provenance survives a backup and restore, an export and the Lab's validator", () => {
  const s = pdfSession();
  RP.fillGap(s, "G001", { text: "Synthetic answer one." });
  RP.declareOrigin(s, "T001", { type: "external_ai", from: "another AI system", note: "pasted in by the researcher" });
  const restored = JSON.parse(JSON.stringify(s));   // what Back up / Restore writes and reads
  assert.deepEqual(R.build(restored), R.build(s));
  const file = R.transferFile(s, { companionVersion: "0.4.1" });
  const un = P.unwrapCompanion(file);
  const rec = un.record || un.records[0];
  assert.deepEqual(P.validateRecord(rec), []);
  assert.ok(rec.turns.some((t) => /supplied by the researcher/.test(t.provenance.source_ref)));
  assert.equal(rec.turns[0].content_origins[0].type, "external_ai");
  // the Lab keeps the declarations when it builds its own record from the conversation
  const conv = { turns: rec.turns.map((t) => Object.assign({}, t, { contentOrigins: P.cleanOrigins(t.content_origins) })), gaps: [], claims: [] };
  const back = P.buildRecord(conv, {});
  assert.equal(back.turns.find((t) => t.turn_id === "T001").content_origins[0].source, "another AI system");
});

test("content origins are declared, never inferred; speaker and wording are unchanged", () => {
  const s = pdfSession();
  const before = JSON.stringify(s.turns.map((t) => [t.turnId, t.role, t.text]));
  assert.match(RP.declareOrigin(s, "T003", { type: "quotation", excerpt: "not in the message" }).error, /copied exactly/);
  assert.match(RP.declareOrigin(s, "T003", { type: "invented" }).error, /Choose what kind/);
  const o = RP.declareOrigin(s, "T004", { type: "quotation", from: "DOC-01", excerpt: "the equality clause of DOC-01" }).origin;
  assert.equal(o.declaredBy, "researcher");
  assert.equal(JSON.stringify(s.turns.map((t) => [t.turnId, t.role, t.text])), before);
  const rec = R.build(s);
  assert.deepEqual(rec.turns.find((t) => t.turn_id === "T004").content_origins.map((c) => [c.type, c.source, c.excerpt, c.declared_by]), [["quotation", "DOC-01", "the equality clause of DOC-01", "researcher"]]);
  assert.ok(!rec.turns.find((t) => t.turn_id === "T003").content_origins, "nothing is attached where nothing was declared");
  assert.ok(RP.removeOrigin(s, "T004", o.id));
  assert.ok(!R.build(s).turns.find((t) => t.turn_id === "T004").content_origins);
  assert.ok(s.events.some((e) => e.type === "content_origin_withdrawn"));
});

test("Independent Claim Defence: material declared as from elsewhere adds a question about the student's own reasoning, attributing nothing", () => {
  const claim = { id: "CL-001", text: "DOC-02 extends the equality clause", turn_id: "T002", events: [{ type: "introduced", turn_id: "T002" }] };
  const conv = (origins) => ({ turns: [{ turn_id: "T001", role: "researcher", text: "Q" }, { turn_id: "T002", role: "researcher", text: "DOC-02 extends the equality clause, as the other system said.", content_origins: origins }], claims: [claim], decisions: [] });
  const without = A.proposeQuestions({ claim, overlay: {}, conversation: conv(undefined), activity: {}, decisions: [] });
  assert.ok(!without.some((q) => q.template === "J2"));
  const withOrigin = A.proposeQuestions({ claim, overlay: {}, conversation: conv([{ type: "external_ai", source: "another AI system" }]), activity: {}, decisions: [] });
  const q = withOrigin.find((x) => x.template === "J2");
  assert.ok(q, "question proposed");
  assert.match(q.text, /output of another AI system brought into the conversation/);
  assert.match(q.proposalReason, /says where the material came from, not who reasoned about it/);
  assert.equal(q.status, "proposed");
});

test("thousands of turns: listing, status and restoring stay fast", () => {
  const big = [];
  for (let i = 1; i <= 1500; i++) big.push({ role: "researcher", text: "Synthetic question " + i, status: "recovered", pages: [i, i] }, { role: "ai", text: i % 3 ? "Synthetic answer " + i : "", status: i % 3 ? "recovered" : "missing", pages: [i, i] });
  const s = S.create({ companionVersion: "0.4.2", title: "big" }, at(0), () => 0.5);
  S.fromPaste(s, big, { input: "file", fileType: "PDF" }, at(0));
  const t0 = Date.now();
  assert.equal(RP.sequence(s).length, 3000);
  assert.equal(RP.status(s).missing, 500);
  for (let k = 0; k < 20; k++) RP.fillGap(s, s.gaps[k].id, { text: "Restored answer " + k });
  assert.equal(RP.status(s).missing, 480);
  assert.ok(Date.now() - t0 < 5000);
});

test("a synthetic printed PDF, repaired from its own ground truth, ends with every message in its place", async () => {
  const lib = await import(path.join(ROOT, "vendor/pdfjs/pdf.min.mjs"));
  lib.GlobalWorkerOptions.workerSrc = path.join(ROOT, "vendor/pdfjs/pdf.worker.min.mjs");
  const FIX = path.join(ROOT, "tests/fixtures/pdf/synthetic-chatgpt-10.pdf");
  const truth = JSON.parse(fs.readFileSync(FIX.replace(/\.pdf$/, ".truth.json"), "utf8"));
  const im = W.SPL_PDF.toImport(await W.SPL_PDF.read(lib, new Uint8Array(fs.readFileSync(FIX))), "synthetic.pdf");
  const s = S.create({ companionVersion: "0.4.1", title: "fixture" }, at(0), () => 0.5);
  S.fromPaste(s, im.turns, { input: "file", fileType: "PDF", fileName: "synthetic.pdf" }, at(0));
  const missing = truth.turns.filter((t) => t.kind === "missing" || t.kind === "image").length;
  assert.equal(RP.status(s).missing, missing);
  // every missing message restored by the researcher, gap by gap
  RP.sequence(s).filter((x) => x.kind === "gap").forEach((x, k) => RP.fillGap(s, x.gap.id, { text: "Synthetic restored message " + (k + 1) }));
  assert.deepEqual(RP.sequence(s).map((x) => x.turn.role), truth.turns.map((t) => t.role));
  assert.deepEqual(RP.sequence(s).map((x) => x.turn.seq), truth.turns.map((t, k) => k + 1), "every message at its position in the source");
});
