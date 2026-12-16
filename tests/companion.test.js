// The SPL Research Companion's shared logic: sessions, deliberate capture, claim marks, redaction, and records that
// Scholarly Prompt Lab reads with its own import. All conversations here are synthetic and labelled as such.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

global.self = global.self || global;
global.window = global.window || global;
const root = path.join(__dirname, "..");
for (const f of ["extension/src/shared/paste-reader.js", "extension/src/shared/session.js", "extension/src/inactive/snapshot-merge.js", "extension/src/shared/redact.js", "extension/src/shared/record.js", "protocol.js"]) require(path.join(root, f));
const S = global.self.SPLC.session, R = global.self.SPLC.record, X = global.self.SPLC.redact, P = global.self.LAB_PROTOCOL;
const AT = "2026-12-15T10:00:00.000Z";
const at = (m) => new Date(Date.parse(AT) + m * 60000).toISOString();
const fresh = (o) => S.create(Object.assign({ platform: "", companionVersion: "0.1.0", url: "https://chatgpt.com/c/synthetic-1", title: "Synthetic conversation (illustrative)" }, o || {}), AT, () => 0.5);

function synthetic() {
  const s = fresh();
  S.addManual(s, { role: "researcher", text: "Synthetic prompt: compare DOC-01 and DOC-02 on equality.", via: "selection", url: "https://chatgpt.com/c/synthetic-1" }, at(1));
  S.addManual(s, { role: "ai", text: "Synthetic response. DOC-02 extends the clause of DOC-01 (illustrative). Contact: someone@example.org", via: "selection" }, at(2));
  S.addManual(s, { role: "researcher", text: "Synthetic follow-up: what does DOC-01 actually say?", via: "paste" }, at(3));
  S.addManual(s, { role: "ai", text: "Synthetic response: DOC-01 P1 says only “all men”.", via: "paste" }, at(4));
  return s;
}

test("a session starts with a session identifier in SPL's own format, recording, and nothing captured", () => {
  const s = fresh();
  assert.ok(P.isSessionId(s.sessionId), s.sessionId);
  assert.equal(s.status, "recording");
  assert.equal(s.turns.length, 0);
  assert.equal(s.events[0].type, "recording_started");
});

test("deliberately added turns are numbered in order, linked to the turn before, and never added twice", () => {
  const s = synthetic();
  assert.deepEqual(s.turns.map((t) => t.turnId), ["T001", "T002", "T003", "T004"]);
  assert.equal(s.turns[1].parentKey, s.turns[0].key);
  const again = S.addManual(s, { role: "ai", text: "Synthetic response: DOC-01 P1 says only “all men”.  " }, at(5));
  assert.equal(again.ok, false); assert.equal(again.reason, "duplicate"); assert.equal(again.turnId, "T004");
  assert.deepEqual(S.counts(s), { prompts: 2, responses: 2, interrupted: 0, branches: 0, marks: 0, annotations: 0 });
});

test("nothing is added while paused or after stopping; pause, resume and stop are recorded", () => {
  const s = synthetic();
  assert.ok(S.pause(s, at(6)));
  assert.equal(S.addManual(s, { role: "researcher", text: "Synthetic text during a pause" }).reason, "paused");
  assert.ok(S.resume(s, at(7)));
  S.noteExcludedDuringPause(s, 2, at(7));
  assert.ok(S.stop(s, at(8)));
  assert.equal(S.addManual(s, { role: "researcher", text: "Synthetic text after stopping" }).reason, "stopped");
  assert.deepEqual(s.events.map((e) => e.type), ["recording_started", "recording_paused", "recording_resumed", "recording_stopped"]);
  assert.equal(s.gaps.length, 1);
});

test("an edited prompt and a regenerated response are kept beside the originals, as branches", () => {
  const s = synthetic();
  const e = S.addManual(s, { role: "researcher", text: "Synthetic edited follow-up: quote DOC-01 P1 exactly.", editedFrom: "T003" }, at(5)).turn;
  const r = S.addManual(s, { role: "ai", text: "Synthetic regenerated response (illustrative).", regeneratedFrom: "T004" }, at(6)).turn;
  assert.equal(e.editedFrom, "T003"); assert.equal(e.parentKey, s.turns[2].parentKey);
  assert.equal(r.regeneratedFrom, "T004");
  assert.equal(s.turns.filter((t) => t.turnId === "T003").length, 1, "the original prompt is kept");
  assert.equal(S.counts(s).branches, 2);
});

test("INACTIVE snapshot merge (kept for a provider's written permission; not in the package): no duplicates on reload, streaming not recorded, interrupted responses recovered, revisions kept", () => {
  const s = fresh({ platform: "synthetic" });
  const snap = (turns) => ({ conversationId: "synthetic-1", title: "Synthetic", turns });
  const t1 = { platformId: "m1", role: "researcher", text: "Synthetic prompt", complete: true };
  assert.equal(global.self.SPLC.snapshotMerge.merge(s, snap([t1, { platformId: "m2", role: "ai", text: "Partial", complete: false }]), at(1)).added.length, 1, "a response still streaming is not recorded");
  global.self.SPLC.snapshotMerge.merge(s, snap([t1, { platformId: "m2", role: "ai", text: "Partial answer", complete: false }]), at(2), "interrupt");
  assert.equal(s.turns[1].status, "interrupted");
  global.self.SPLC.snapshotMerge.merge(s, snap([t1, { platformId: "m2", role: "ai", text: "Partial answer, now complete.", complete: true }]), at(3));
  assert.equal(s.turns[1].status, "complete"); assert.equal(s.turns[1].partialTexts.length, 1, "the partial capture is kept");
  assert.equal(global.self.SPLC.snapshotMerge.merge(s, snap([t1, { platformId: "m2", role: "ai", text: "Partial answer, now complete.", complete: true }]), at(4)).added.length, 0, "a reload adds nothing");
  global.self.SPLC.snapshotMerge.merge(s, snap([t1, { platformId: "m2", role: "ai", text: "The page now shows different text.", complete: true }]), at(5));
  assert.equal(s.turns[1].text, "Partial answer, now complete.", "the original is never overwritten");
  assert.equal(s.turns[2].revisionOf, "T002");
  global.self.SPLC.snapshotMerge.merge(s, snap([t1, { platformId: "m3", role: "ai", text: "A regenerated answer.", complete: true, versionIndex: 2 }]), at(6));
  assert.equal(s.turns[3].regeneratedFrom, "T002");
  assert.equal(global.self.SPLC.snapshotMerge.merge(s, { conversationId: "another", turns: [t1] }, at(7)).otherConversation, true, "a session never follows the tab into another conversation");
  const b = fresh({ platform: "synthetic" });
  global.self.SPLC.snapshotMerge.merge(b, snap([t1]), at(1), "baseline");
  assert.equal(global.self.SPLC.snapshotMerge.merge(b, snap([t1, { platformId: "m9", role: "ai", text: "New", complete: true }]), at(2)).added.length, 1, "turns before the start stay unrecorded");
  assert.equal(b.turns[0].text, "New");
});

test("a marked claim keeps its turn; developments are the researcher's; no verdict is recorded", () => {
  const s = synthetic();
  const m = S.markClaim(s, "T002", "DOC-02 extends the clause of DOC-01", { key: "equality-extended", note: "To examine against DOC-01" }, at(5)).mark;
  assert.equal(m.id, "CL-001"); assert.equal(m.exact, true);
  assert.equal(S.addDevelopment(s, "CL-001", "T003", "challenged", "Asked what DOC-01 says"), true);
  assert.equal(S.addDevelopment(s, "CL-001", "T003", "verified", ""), false, "there is no 'verified' development");
  assert.equal(S.markClaim(s, "T999", "x").ok, false);
  const r = R.build(s, { companionVersion: "0.1.0" });
  assert.equal(r.claims[0].status, "confirmed");
  assert.deepEqual(r.claims[0].events.map((e) => e.type), ["introduced", "challenged"]);
  assert.ok(r.claims[0].events.every((e) => e.origin === "researcher_reported"));
});

test("redaction: suggestions only until accepted; the export is redacted, the session keeps the original", () => {
  const s = synthetic();
  const sug = X.suggest(s.turns.map((t) => t.text));
  assert.ok(sug.some((x) => x.kind === "email" && x.text === "someone@example.org"));
  assert.equal(R.build(s).turns[1].text.includes("someone@example.org"), true, "nothing is redacted until a term is accepted");
  s.redaction.terms.push({ text: "someone@example.org", reason: "email address" });
  const r = R.build(s);
  assert.ok(!JSON.stringify(r).includes("someone@example.org"));
  assert.ok(r.turns[1].text.includes("[redacted: email address]"));
  assert.ok(s.turns[1].text.includes("someone@example.org"), "the original stays in the session");
  assert.match(r.notes, /Redacted before export: 1 term/);
});

test("every record the Companion builds is read by Scholarly Prompt Lab's own validator", () => {
  const s = synthetic();
  S.addManual(s, { role: "ai", text: "Synthetic regenerated response.", regeneratedFrom: "T004" }, at(5));
  S.markClaim(s, "T002", "DOC-02 extends the clause of DOC-01", {}, at(6));
  S.annotate(s, "T002", "Synthetic annotation: check the source.", at(6));
  S.pause(s, at(7)); S.resume(s, at(8)); S.noteExcludedDuringPause(s, 1, at(8)); S.stop(s, at(9));
  const r = R.build(s, { companionVersion: "0.1.0" });
  assert.deepEqual(P.validateRecord(r), []);
  assert.equal(r.record_type, "transcript");
  assert.equal(r.coverage.status, "partial", "a paused recording is never complete");
  assert.equal(r.turns[4].regenerated_from, "T004");
  assert.equal(r.metadata.ai_provider.assertions[0].value, "OpenAI", "named from the page address");
  assert.equal(r.metadata.model_name.assertions[0].status, "unknown", "the model is never inferred");
  s.declared.model = "Researcher-declared model name";
  const r2 = R.build(s);
  assert.equal(r2.metadata.model_name.assertions[0].provenance.origin, "researcher_reported");
  assert.equal(r2.metadata.model_name.assertions[0].status, "confirmation_required");
  assert.deepEqual(P.validateRecord(r2), []);
  // an empty session is a valid (empty) record too
  assert.deepEqual(P.validateRecord(R.build(fresh())), []);
});

test("the transfer file is versioned, is read back, and refuses files it cannot read", () => {
  const s = synthetic(); s.purpose = "teaching"; s.teaching.activityId = "TA-DEMO";
  const f = JSON.parse(JSON.stringify(R.transferFile(s, { companionVersion: "0.1.0", at: at(9) })));
  assert.equal(f.format, "spl-companion-transfer"); assert.equal(f.format_version, "1.0");
  assert.equal(f.teaching.activity_id, "TA-DEMO");
  assert.match(f.record.notes, /Teaching activity: TA-DEMO/);
  const ok = R.readTransfer(f); assert.equal(ok.ok, true); assert.equal(ok.wrapped, true);
  assert.equal(R.readTransfer(f.record).ok, true, "a bare record is read too");
  assert.equal(R.readTransfer(Object.assign({}, f, { format_version: "2.0" })).ok, false);
  assert.equal(R.readTransfer({ format: "something else" }).ok, false);
});

test("the extension package: Manifest V3, narrow permissions, no remote code, no private browsing", () => {
  const m = JSON.parse(fs.readFileSync(path.join(root, "extension", "manifest.json"), "utf8"));
  assert.equal(m.manifest_version, 3);
  assert.equal(m.name, "Scholarly Prompt Lab — Research Companion");
  assert.equal(m.incognito, "not_allowed");
  assert.ok(!m.host_permissions || !m.host_permissions.length, "no host permissions: no page is read automatically");
  assert.deepEqual([...m.permissions].sort(), ["activeTab", "contextMenus", "sidePanel", "storage"]);
  assert.ok(!m.content_scripts, "no content scripts");
  assert.ok(m.externally_connectable && m.externally_connectable.matches.every((x) => /^https:\/\/thefrankonuh\.github\.io\/scholarly-prompt-lab\/\*$|^http:\/\/localhost\/\*$|^http:\/\/127\.0\.0\.1\/\*$/.test(x)));
  // no remote scripts and no eval anywhere in the package
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  for (const f of walk(path.join(root, "extension")).filter((x) => /\.(js|html)$/.test(x))) {
    const t = fs.readFileSync(f, "utf8");
    assert.ok(!/\beval\s*\(|new Function\s*\(/.test(t), "no eval in " + f);
    assert.ok(!/<script[^>]+src=["']https?:/i.test(t), "no remote script in " + f);
    assert.ok(!/fetch\(\s*["'`]https?:/i.test(t), "no network request in " + f);
  }
});

test("Scholarly Prompt Lab reads a Companion file in Research Mode and Teaching Mode, and refuses a newer format", () => {
  const s = synthetic();
  const f = JSON.parse(JSON.stringify(R.transferFile(s, { companionVersion: "0.1.0" })));
  const cw = P.unwrapCompanion(f);
  assert.ok(cw && !cw.error);
  assert.equal(cw.record.session_id, s.sessionId);
  assert.equal(cw.meta.companionVersion, "0.1.0");
  assert.equal(P.unwrapCompanion({ format: "spl-research-session-record" }), null, "a bare record is not a Companion file");
  assert.match(P.unwrapCompanion(Object.assign({}, f, { format_version: "2.0" })).error, /newer version of the Research Companion/);
  assert.match(P.unwrapCompanion(Object.assign({}, f, { record: null })).error, /holds no Research Session Record/);
  // Teaching Mode reads the record it carries as a Research Session Record
  for (const x of ["teaching-core.js"]) require(path.join(root, x));
  assert.equal(global.window.LAB_TEACHING.kindOf(cw.record), "researchRecord");
  const conv = fs.readFileSync(path.join(root, "conversations.js"), "utf8"), teach = fs.readFileSync(path.join(root, "teaching.js"), "utf8");
  assert.ok(/P\.unwrapCompanion\(o\)/.test(conv) && /P\.unwrapCompanion\(p\.value\)/.test(teach), "both import paths unwrap Companion files");
});

test("compliant capture 1: a whole conversation the researcher copied is read with SPL's own transcript reader", () => {
  const s = fresh();
  const r = P.parseTranscript("You said:\nSynthetic prompt one.\nChatGPT said:\nSynthetic answer one (illustrative).\nYou said:\nSynthetic prompt two.\nChatGPT said:\nSynthetic answer two.");
  assert.equal(r.turns.length, 4);
  const a = S.addConversation(s, r.turns, { url: "https://chatgpt.com/c/synthetic" }, at(1));
  assert.deepEqual(a.added, ["T001", "T002", "T003", "T004"]);
  assert.equal(s.turns[0].via, "paste-conversation");
  const again = S.addConversation(s, r.turns, {}, at(2));
  assert.equal(again.added.length, 0); assert.equal(again.duplicates.length, 4, "pasting the same conversation again adds nothing");
  const rec = R.build(s);
  assert.deepEqual(P.validateRecord(rec), []);
  assert.match(rec.turns[0].provenance.source_ref, /copy of the conversation pasted by the researcher/);
});

test("compliant capture 2: a conversation from the service's own data export keeps its timestamps, models and branches", () => {
  const exp = [{ id: "synthetic-export-1", title: "Synthetic exported conversation", create_time: 1765800000, update_time: 1765800300, current_node: "a2", mapping: {
    root: { id: "root", parent: null, children: ["u1"], message: null },
    u1: { id: "u1", parent: "root", children: ["a1", "a2"], message: { author: { role: "user" }, create_time: 1765800010, content: { content_type: "text", parts: ["Synthetic question?"] }, metadata: {} } },
    a1: { id: "a1", parent: "u1", children: [], message: { author: { role: "assistant" }, create_time: 1765800020, content: { content_type: "text", parts: ["First synthetic answer."] }, metadata: { model_slug: "synthetic-model-a" } } },
    a2: { id: "a2", parent: "u1", children: [], message: { author: { role: "assistant" }, create_time: 1765800030, content: { content_type: "text", parts: ["Regenerated synthetic answer."] }, metadata: { model_slug: "synthetic-model-a" } } } } }];
  const px = P.readProviderExport(exp);
  assert.ok(!px.error, px.error);
  const s = fresh(); s.conversation.url = "";
  S.fromExport(s, px.conversations[0], at(1));
  assert.equal(s.turns.length, 3); assert.equal(s.status, "stopped");
  assert.equal(s.turns[2].regeneratedFrom, "T002", "the regenerated answer is a branch beside the first");
  assert.equal(s.turns[2].onActivePath, true); assert.equal(s.turns[1].onActivePath, false);
  const rec = R.build(s);
  assert.deepEqual(P.validateRecord(rec), []);
  assert.equal(rec.record_type, "provider_export");
  assert.equal(rec.coverage.basis, "provider_export");
  assert.equal(rec.turns[0].provenance.origin, "provider_recorded");
  assert.ok(rec.turns[1].timestamp && rec.turns[1].timestamp.startsWith("2025-12-15"), rec.turns[1].timestamp);
  assert.equal(rec.metadata.model_name.assertions[0].value, "synthetic-model-a");
  assert.equal(rec.metadata.model_name.assertions[0].provenance.origin, "provider_recorded");
});

test("the extension's copy of protocol.js is the Lab's own file", () => {
  assert.equal(fs.readFileSync(path.join(root, "extension", "src", "shared", "protocol.js"), "utf8"), fs.readFileSync(path.join(root, "protocol.js"), "utf8"),
    "run node tools/sync-extension-shared.mjs");
});

test("several selected sessions travel in one file of records (format 1.1), read by the Lab; exported events never speak of recording", () => {
  const a = synthetic(), b = synthetic(); b.id = "RC-OTHER"; b.conversation.title = "Second synthetic conversation";
  const f = JSON.parse(JSON.stringify(R.transferFiles([a, b], { companionVersion: "0.1.0" })));
  assert.equal(f.format_version, "1.1"); assert.equal(f.records.length, 2);
  f.records.forEach((r) => assert.deepEqual(P.validateRecord(r), []));
  const cw = P.unwrapCompanion(f);
  assert.equal(cw.records.length, 2); assert.equal(cw.record, cw.records[0]);
  assert.equal(R.readTransfer(f).records.length, 2);
  assert.equal(R.transferFiles([a]).format_version, "1.0", "one session keeps format 1.0");
  S.pause(a, at(9)); S.stop(a, at(10));
  const types = R.build(a).events.map((e) => e.type);
  assert.ok(types.includes("companion_session_opened") && types.includes("companion_session_closed"));
  assert.ok(!types.some((t) => /recording/.test(t)), types.join());
});

test("the package leaves out the inactive capture logic, and no extension page loads it", () => {
  const html = fs.readFileSync(path.join(root, "extension", "sidepanel.html"), "utf8"), bg = fs.readFileSync(path.join(root, "extension", "src", "background.js"), "utf8");
  assert.ok(!/inactive/.test(html) && !/inactive/.test(bg));
  assert.match(fs.readFileSync(path.join(root, "tools", "package-extension.mjs"), "utf8"), /src\/inactive\//);
  assert.equal(global.self.SPLC.session.merge, undefined, "the session module has no page-snapshot merge");
});

/* ---------- 0.2.0: Import Entire Conversation ---------- */
const PR = global.self.SPLC.paste;
// a synthetic conversation in the plain-text shape of a ChatGPT copy, with page clutter before it
function syntheticCopy(n) {
  const parts = ["Synthetic sidebar item", "Another synthetic sidebar item"];
  for (let i = 1; i <= n; i++) {
    parts.push("You said:", "Synthetic question " + i + ": compare DOC-01 and DOC-02, quoting each.");
    parts.push("ChatGPT said:", "## Answer:", "Synthetic response " + i + " (illustrative). Question: is this a label? It is not.", "", "- point one", "- point two", "", "See Smith (2020), https://doi.org/10.0000/synthetic." + i);
  }
  return parts.join("\n");
}

test("an entire pasted conversation: every prompt and response, in order, with nothing rewritten; clutter kept and flagged", () => {
  const r = PR.fromText(syntheticCopy(10));
  assert.equal(r.counts.prompts, 10); assert.equal(r.counts.responses, 10);
  assert.equal(r.turns[0].role, "unknown"); assert.deepEqual(r.flagged, [0], "the text before the first label is kept and flagged");
  assert.equal(r.platform, "ChatGPT");
  assert.match(r.turns[2].text, /^## Answer:\nSynthetic response 1 \(illustrative\)\. Question: is this a label\? It is not\.\n\n- point one\n- point two\n\nSee Smith \(2020\), https:\/\/doi\.org\/10\.0000\/synthetic\.1$/, "headings, lists, citations and links are kept word for word");
  const final = PR.applyCorrections(r.turns, {}).filter((t) => t.role !== "unknown");
  const s = fresh();
  S.fromPaste(s, final, { platform: r.platform, platformBasis: "labels", method: r.method, original: "x", fingerprint: PR.fingerprint("x"), flagged: 1, corrected: 0 }, at(1));
  assert.equal(s.turns.length, 20); assert.equal(s.status, "stopped");
  assert.equal(s.turns[1].parentKey, s.turns[0].key);
  const rec = R.build(s);
  assert.deepEqual(P.validateRecord(rec), []);
  assert.ok(rec.turns.every((t) => t.timestamp === null), "no timestamps are invented");
  assert.equal(rec.metadata.model_name.assertions[0].status, "unknown", "no model is invented");
  assert.equal(rec.metadata.ai_product.assertions[0].value, "ChatGPT");
  assert.match(rec.notes, /nothing was summarised or rewritten/);
});

test("repeated questions are kept: a conversation may ask the same thing twice", () => {
  const r = PR.fromText("User: Same question\nAssistant: First answer\nUser: Same question\nAssistant: Second answer");
  const s = fresh(); S.fromPaste(s, r.turns, {}, at(1));
  assert.equal(s.turns.length, 4);
});

test("labels: the strongest kind present is used; headings inside a response are not taken for speakers", () => {
  const r = PR.fromText("You said:\nWhat is the answer?\nChatGPT said:\nAnswer:\nIt depends.\nUser:\nnot a label in a ChatGPT copy");
  assert.equal(r.turns.length, 2);
  assert.match(r.turns[1].text, /Answer:\nIt depends\.\nUser:/);
  const inline = PR.fromText("Human: first\nAssistant: second\nHuman: third\nAssistant: fourth");
  assert.deepEqual(inline.turns.map((t) => t.role), ["researcher", "ai", "researcher", "ai"]);
});

test("uncertain speakers: flagged, never dropped silently, and correctable without reviewing the rest", () => {
  const none = PR.fromText("A copy with no speaker labels at all.\n\nSecond paragraph.");
  assert.equal(none.turns.length, 1); assert.equal(none.turns[0].role, "unknown"); assert.match(none.turns[0].reason, /No speaker labels/);
  const same = PR.fromText("User: one\nUser: two\nAssistant: three");
  assert.deepEqual(same.flagged, [1], "two turns by the same speaker are flagged");
  assert.deepEqual(PR.applyCorrections(same.turns, { 1: "merge" }).map((t) => t.text), ["one\n\ntwo", "three"]);
  assert.deepEqual(PR.applyCorrections(same.turns, { 1: "ai" }).map((t) => t.role), ["researcher", "ai", "ai"]);
  assert.equal(PR.applyCorrections(same.turns, { 1: "exclude" }).length, 2);
});

test("version indicators are noted: a copy holds only the version shown, and no branch is invented", () => {
  const r = PR.fromText("You said:\nQ\nChatGPT said:\n2/2\nA");
  assert.ok(r.notes.some((n) => /only the version shown/.test(n)));
});

test("1,000 interactions with long responses are read quickly, and stay valid", () => {
  const long = "Synthetic paragraph with a citation (Doe 2021, https://example.org/synthetic) and notation $E = mc^2$. ".repeat(40);
  const parts = [];
  for (let i = 1; i <= 1000; i++) parts.push("You said:", "Synthetic prompt " + i, "ChatGPT said:", long + i);
  const text = parts.join("\n");
  const t0 = Date.now(); const r = PR.fromText(text); const ms = Date.now() - t0;
  assert.equal(r.counts.prompts, 1000); assert.equal(r.counts.responses, 1000);
  assert.ok(ms < 3000, "read in " + ms + " ms");
  const s = fresh(); S.fromPaste(s, r.turns, { original: text, fingerprint: PR.fingerprint(text) }, at(1));
  assert.equal(s.turns.length, 2000);
  assert.deepEqual(P.validateRecord(R.build(s)), []);
  assert.ok(text.length > 4e6, "about " + Math.round(text.length / 1e6) + " million characters");
});

/* ---------- 0.3.0: Import Saved Conversation File ---------- */
const enc = (s) => new TextEncoder().encode(s);
test("a Markdown file with heading or bold speaker labels is read, and a shared link written in it is kept", () => {
  const md = "# Synthetic conversation\n\nShared at https://chatgpt.com/share/synthetic-0000\n\n## User\n\nSynthetic question one?\n\n## Assistant\n\nSynthetic answer one, with `code` and a [link](https://example.org).\n\n## User\n\nSynthetic question two?\n\n**Assistant:**\n\nSynthetic answer two.\n";
  const r = PR.fromFile("synthetic.md", enc(md));
  assert.equal(r.counts.prompts, 2); assert.equal(r.counts.responses, 2);
  assert.equal(r.method, "Markdown file (text labels)");
  assert.equal(r.file.type, "Markdown");
  assert.equal(r.file.link.url, "https://chatgpt.com/share/synthetic-0000");
  assert.equal(r.file.link.kind, "shared link"); assert.equal(r.platform, "ChatGPT"); assert.ok(r.platformFromLink);
  assert.ok(r.turns.some((t) => t.text.includes("[link](https://example.org)")));
  assert.equal(r.original, md);
  assert.deepEqual(r.flagged, [0]);   // the title and link line before the first speaker: kept and flagged
});
test("a plain text file is read with no length limit, and without labels it is flagged, not discarded", () => {
  const long = "Synthetic text. ".repeat(200000);
  const r = PR.fromFile("long.txt", enc("You said:\nSynthetic prompt.\nChatGPT said:\n" + long));
  assert.equal(r.counts.responses, 1); assert.ok(r.turns[1].text.length > 3e6);
  const u = PR.fromFile("notes.txt", enc("Synthetic notes without speakers."));
  assert.equal(u.counts.unknown, 1); assert.deepEqual(u.flagged, [0]);
  assert.ok(PR.fromFile("x.pdf", enc("%PDF")).error);
});
test("an MHTML file (Webpage, Single File) is decoded locally, with the address it was saved from", () => {
  const html = '<!DOCTYPE html><html><head><title>Synthetic chat</title><script>window.bad = 1</script></head><body><div data-message-author-role="user">Synthetic prompt — café</div><div data-message-author-role="assistant">Synthetic answer.</div></body></html>';
  const qp = Buffer.from(html, "utf8").toString("binary").replace(/[^\x20-\x3c\x3e-\x7e]/g, (c) => "=" + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")).replace(/(.{70})/g, "$1=\r\n");
  const mht = "From: <Saved by Blink>\r\nSnapshot-Content-Location: https://claude.ai/share/synthetic-1111\r\nSubject: Synthetic chat\r\nMIME-Version: 1.0\r\nContent-Type: multipart/related;\r\n\ttype=\"text/html\";\r\n\tboundary=\"----MultipartBoundary--synthetic----\"\r\n\r\n\r\n------MultipartBoundary--synthetic----\r\nContent-Type: text/html\r\nContent-ID: <frame-1@mhtml.blink>\r\nContent-Transfer-Encoding: quoted-printable\r\nContent-Location: https://claude.ai/share/synthetic-1111\r\n\r\n" + qp + "\r\n------MultipartBoundary--synthetic----\r\nContent-Type: image/png\r\nContent-Transfer-Encoding: base64\r\nContent-Location: https://example.org/x.png\r\n\r\niVBORw0KGgo=\r\n------MultipartBoundary--synthetic------\r\n";
  const m = PR.fromMhtml(enc(mht));
  assert.equal(m.html, html); assert.equal(m.url, "https://claude.ai/share/synthetic-1111");
  const b64 = mht.replace("quoted-printable", "base64").replace(qp, Buffer.from(html, "utf8").toString("base64").replace(/(.{76})/g, "$1\r\n"));
  assert.equal(PR.fromMhtml(enc(b64)).html, html);
});
test("links are described, never opened: shared links and private conversation pages are told apart", () => {
  const d = (u) => { const x = PR.describeLink(u); return x && [x.platform, x.kind]; };
  assert.deepEqual(d("https://chatgpt.com/share/abc"), ["ChatGPT", "shared link"]);
  assert.deepEqual(d("https://chatgpt.com/c/abc"), ["ChatGPT", "conversation page"]);
  assert.deepEqual(d("https://claude.ai/share/abc"), ["Claude", "shared link"]);
  assert.deepEqual(d("https://claude.ai/chat/abc"), ["Claude", "conversation page"]);
  assert.deepEqual(d("https://g.co/gemini/share/abc"), ["Gemini", "shared link"]);
  assert.deepEqual(d("https://gemini.google.com/app/abc"), ["Gemini", "conversation page"]);
  assert.deepEqual(d("https://example.org/share/abc"), ["", "shared link"]);
  assert.equal(PR.describeLink("javascript:alert(1)"), null);
  assert.equal(PR.describeLink("chatgpt.com/share/abc"), null);
});
test("a saved file's record says how it was made, keeps the link as provenance only, and validates", () => {
  const r = PR.fromFile("synthetic.md", enc("## User\nSynthetic question?\n## Assistant\nSynthetic answer.\n## User\nAgain?\n## Assistant\nYes."));
  const s = fresh();
  S.fromPaste(s, r.turns, { platform: "Claude", platformBasis: "link", method: r.method, original: r.original, fingerprint: PR.fingerprint(r.original), input: "file", fileName: "synthetic.md", fileType: "Markdown",
    link: Object.assign(PR.describeLink("https://claude.ai/share/synthetic-2222"), { basis: "researcher" }) }, at(1));
  const rec = R.build(s);
  assert.deepEqual(P.validateRecord(rec), []);
  assert.equal(rec.metadata.shared_link.assertions[0].value, "https://claude.ai/share/synthetic-2222");
  assert.equal(rec.metadata.shared_link.assertions[0].provenance.origin, "researcher_reported");
  assert.match(rec.metadata.shared_link.assertions[0].provenance.source_ref, /not opened or retrieved/);
  assert.match(rec.notes, /saved as a file \(Markdown, “synthetic\.md”\)/);
  assert.match(rec.metadata.access_method.assertions[0].value, /saved as a file/);
  assert.equal(rec.metadata.message_timestamps.assertions[0].status, "not_exposed");
  assert.equal(s.turns.length, 4);
  const bad = fresh(); S.fromPaste(bad, r.turns, { input: "file", link: { url: "javascript:alert(1)" } }, at(1));
  assert.equal(bad.source.link, null);
});
test("a link to the conversation can be redacted before export like any other term", () => {
  const s = fresh();
  S.fromPaste(s, [{ role: "researcher", text: "Q?" }, { role: "ai", text: "A." }], { input: "paste", link: Object.assign(PR.describeLink("https://claude.ai/share/synthetic-3333"), { basis: "researcher" }) }, at(1));
  s.redaction.terms.push({ text: "https://claude.ai/share/synthetic-3333", reason: "link" });
  const rec = R.build(s);
  assert.ok(!JSON.stringify(rec).includes("synthetic-3333"));
  assert.deepEqual(P.validateRecord(rec), []);
});
test("a shared conversation link is suggested for redaction", () => {
  const X2 = global.self.SPLC.redact;
  const sug = X2.suggest(["See https://chatgpt.com/share/synthetic-4444 and https://g.co/gemini/share/abc_5."]);
  assert.deepEqual(sug.filter((x) => x.kind === "shared-link").map((x) => x.text), ["https://chatgpt.com/share/synthetic-4444", "https://g.co/gemini/share/abc_5"]);
});
