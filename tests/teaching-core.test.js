// Teaching Mode, the data model: schemas, activities, baselines, provenance, packages, submissions and research records.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const root = path.join(__dirname, "..");
global.self = global.self || {};
require(path.join(root, "protocol.js"));
require(path.join(root, "teaching-core.js"));
require(path.join(root, "teaching-analysis.js"));
const T = global.self.LAB_TEACHING;
const A = global.self.LAB_TEACHING_ANALYSIS;
const AT = "2027-01-10T10:00:00.000Z";

function seeded() { let s = 42; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
T.setIdSource(seeded());

function workspaceWithActivity() {
  const ws = T.emptyWorkspace("genuine", AT);
  const course = T.addCourse(ws, { code: "WRIT 1000", title: "Introduction to Academic Writing", term: "Spring 2027" }, AT);
  const a = T.addActivity(ws, { title: "Tracing a knowledge claim", courseId: course.id, courseCode: "WRIT 1000", instructor: "Instructor", question: "How does DOC-02 rework DOC-01?",
    instructorNotes: "SECRET-NOTE: look for the scope correction.", keyConcepts: "“men”",
    components: { baseline: true, conversation: true, claimHistory: true, defence: true, transfer: true },
    baseline: { questions: [{ text: "What is your initial interpretation of the two passages?", type: "interpretation" }, { text: "Which assumptions does your reading rely on?", type: "assumptions" }], timeLimitMinutes: 20 },
    transfer: { title: "UNDRIP Article 14(1)", material: "Indigenous peoples have the right to establish and control their educational systems", criteria: [{ text: "Separates what the text asserts from claims about implementation" }], instructorNotes: "SECRET-TRANSFER-NOTE" },
    rubric: A.defaultRubric() }, AT);
  return { ws, course, a };
}

test("a new workspace has the versioned schema, Research-safe defaults and the research configuration switched off", () => {
  const ws = T.emptyWorkspace("genuine", AT);
  assert.equal(ws.format, "spl-teaching-workspace");
  assert.equal(ws.schemaVersion, "1.0");
  assert.equal(ws.settings.perspective, "instructor");
  assert.equal(ws.research.enabled, false, "research configuration is disabled by default");
  assert.deepEqual(ws.research.conditions.map((c) => c.id), ["A", "B", "C", "D"]);
});

test("older or partial workspace files are completed; files from a newer schema and other formats are refused", () => {
  const r = T.normaliseWorkspace({ format: "spl-teaching-workspace", schemaVersion: "1.0", activities: [{ title: "Old activity" }], unknownField: 1 });
  assert.ok(r.ok);
  assert.equal(r.workspace.activities[0].title, "Old activity");
  assert.ok(r.workspace.activities[0].components && r.workspace.activities[0].baseline, "missing parts are added");
  assert.equal(r.workspace.unknownField, undefined, "unknown fields are dropped");
  assert.equal(T.normaliseWorkspace({ format: "spl-teaching-workspace", schemaVersion: "2.0" }).reason, "newer");
  assert.equal(T.normaliseWorkspace({ format: "scholarly-prompt-lab-project" }).ok, false);
  assert.equal(T.normaliseWorkspace(null).ok, false);
  assert.equal(T.normaliseWorkspace("text").ok, false);
});

test("activities can be created, edited with version history, duplicated, archived and removed", () => {
  const { ws, a } = workspaceWithActivity();
  assert.match(a.id, /^TA-[A-Z0-9]{6}$/);
  const r = T.updateActivity(ws, a.id, { title: "Tracing a knowledge claim (revised)" }, "Retitled", "2027-01-11T09:00:00.000Z");
  assert.ok(r.ok && r.changed);
  assert.equal(r.activity.version, 2);
  assert.equal(r.activity.history.length, 1);
  assert.equal(r.activity.history[0].snapshot.title, "Tracing a knowledge claim", "the earlier version is kept");
  assert.equal(T.updateActivity(ws, a.id, { title: "Tracing a knowledge claim (revised)" }).changed, false, "an unchanged save makes no new version");
  const d = T.duplicateActivity(ws, a.id, AT);
  assert.notEqual(d.id, a.id);
  assert.match(d.title, /\(copy\)$/);
  assert.equal(d.version, 1);
  assert.ok(T.setArchived(ws, d.id, true));
  assert.equal(T.findActivity(ws, d.id).status, "archived");
  assert.ok(T.removeActivity(ws, d.id).ok);
  assert.equal(T.findActivity(ws, d.id), null);
});

test("the baseline: the original snapshot survives revisions, a revision needs a reason, and only the instructor reopens", () => {
  const { ws, a } = workspaceWithActivity();
  const wb = T.blankWorkbook(a.id, "self", AT);
  ws.workbooks.push(wb);
  assert.ok(T.saveBaselineDraft(wb, { "BQ-01": "My first reading: the second text adds women." }, AT).ok);
  assert.equal(wb.baseline.startedAt, AT);
  assert.equal(T.submitBaseline(wb, { "BQ-01": "" }, {}, AT).reason, "empty");
  const s1 = T.submitBaseline(wb, { "BQ-01": "My first reading: the second text adds women.", "BQ-02": "I assume the word men was meant generically." }, {}, "2027-01-10T10:20:00.000Z");
  assert.ok(s1.ok);
  assert.equal(s1.submission.kind, "original");
  assert.equal(T.saveBaselineDraft(wb, { "BQ-01": "changed" }).reason, "closed", "a submitted baseline cannot be edited");
  assert.equal(T.submitBaseline(wb, { "BQ-01": "x" }).reason, "closed");
  assert.equal(T.reopenBaseline(wb, "").reason, "reason");
  assert.ok(T.reopenBaseline(wb, "Student was unwell during the exercise", "2027-01-12T10:00:00.000Z").ok);
  assert.equal(T.submitBaseline(wb, { "BQ-01": "Revised reading." }, {}, AT).reason, "reason", "a revision must give a reason");
  const s2 = T.submitBaseline(wb, { "BQ-01": "Revised reading.", "BQ-02": "I assume the word men was meant generically." }, { reason: "Completed after reopening" }, "2027-01-12T10:30:00.000Z");
  assert.equal(s2.submission.kind, "revision");
  const orig = T.baselineOriginal(wb);
  assert.equal(orig.answers["BQ-01"], "My first reading: the second text adds women.", "the original is intact");
  assert.equal(T.baselineCurrent(wb).answers["BQ-01"], "Revised reading.");
  assert.equal(wb.baseline.submissions.length, 2);
  // and it survives a round trip through storage
  const back = T.normaliseWorkspace(JSON.parse(JSON.stringify(ws))).workspace.workbooks[0];
  assert.equal(T.baselineOriginal(back).answers["BQ-01"], "My first reading: the second text adds women.");
});

test("time allowed includes an accommodation, and the baseline conditions distinguish supervised, unsupervised and self-reported", () => {
  const { a } = workspaceWithActivity();
  const wb = T.blankWorkbook(a.id, "x", AT);
  assert.equal(T.timeAllowed(a, wb), 20);
  wb.baseline.accommodation.extraTimeMinutes = 10;
  assert.equal(T.timeAllowed(a, wb), 30);
  assert.deepEqual(Object.keys(T.CONDITIONS), ["supervised", "unsupervised", "self_reported", "not_recorded"]);
});

test("prompt authorship: ten categories, separate provenance labels, unestablished is never a finding, lineage shows differences", () => {
  assert.equal(T.AUTHORSHIP.length, 10);
  assert.deepEqual(Object.keys(T.PROVENANCE), ["student_declaration", "imported_evidence", "instructor_observation", "system_recorded", "unestablished"]);
  const wb = T.blankWorkbook("TA-X", "self", AT);
  const p = T.addPrompt(wb, { finalText: "Compare DOC-01 P1 and DOC-02 P1 and separate wording from interpretation." });
  assert.equal(p.authorship.category, "unestablished", "a prompt without a declaration is unestablished");
  assert.match(T.provenanceOf(p, wb).map((x) => x.what).join(" "), /not a finding about the student/);
  p.authorship = { category: "ai_wording", declaredBy: "student" };
  p.stages = [
    { kind: "student_idea", text: "I want to compare the two clauses", provenance: "student_declaration" },
    { kind: "ai_draft", text: "Compare DOC-01 P1 and DOC-02 P1.", provenance: "student_declaration" },
    { kind: "student_revision", text: "Compare DOC-01 P1 and DOC-02 P1 and separate wording from interpretation.", provenance: "student_declaration" }
  ];
  const labels = T.provenanceOf(T.normalisePrompt(p), wb).map((x) => x.label);
  assert.ok(labels.includes("Student declaration"));
  const lin = A.lineage(T.normalisePrompt(p));
  assert.equal(lin.length, 3, "the final text equals the last stage, so it is not repeated");
  assert.ok(lin[2].diff.some((d) => d.op === "ins" && /separate/.test(d.text)));
  assert.ok(!Object.keys(T).some((k) => /probab|detect|likelihood/i.test(k)), "no authorship probability or detection function exists");
});

test("the student activity package contains no instructor notes, guidance or transfer material, and is checked", () => {
  const { a } = workspaceWithActivity();
  a.rubric.dimensions[0].instructorNotes = "SECRET-RUBRIC-NOTE";
  const pkg = T.activityPackage(a, "1.11.0", AT);
  const s = JSON.stringify(pkg);
  assert.equal(pkg.format, "spl-teaching-activity-package");
  for (const secret of ["SECRET-NOTE", "SECRET-TRANSFER-NOTE", "SECRET-RUBRIC-NOTE", "instructorNotes", "counterexamples", "evidenceRequirements"]) assert.ok(!s.includes(secret), "package contains " + secret);
  assert.ok(!s.includes("establish and control their educational systems"), "the unfamiliar transfer material is not given out in advance");
  assert.deepEqual(T.findInstructorOnly(pkg), []);
  assert.throws(() => T.assertStudentSafe({ activity: { instructorNotes: "x" } }), /instructor-only/);
  const full = T.activityFile(a, "1.11.0", AT);
  assert.match(full.notice, /Do not give it to students/);
  assert.ok(JSON.stringify(full).includes("SECRET-NOTE"));
});

test("a student opens the package, works, and returns a submission that carries prompt authorship through re-import", () => {
  const { ws, course, a } = workspaceWithActivity();
  const pkg = JSON.parse(JSON.stringify(T.activityPackage(a, "1.11.0", AT)));
  // the student's own browser
  const sw = T.emptyWorkspace("genuine", AT);
  sw.settings.perspective = "student";
  const opened = T.openPackageAsStudent(sw, pkg, AT);
  assert.ok(opened.ok);
  assert.equal(opened.activity.id, a.id);
  assert.equal(opened.activity.instructorNotes, "", "the student's copy has no instructor notes");
  const wb = opened.workbook;
  T.submitBaseline(wb, { "BQ-01": "Ọ bụ ezigbo ihe: “and women” is added. Ichọpụta eziokwu." }, {}, AT);
  const pr = T.addPrompt(wb, { finalText: "Quote DOC-01 P1 and DOC-02 P1 exactly.", authorship: { category: "fully_ai", declaredBy: "student" }, aiSystem: "Example Assistant", reason: "I asked an AI system to write a precise prompt." });
  pr.stages.push({ kind: "ai_draft", text: "Quote DOC-01 P1 and DOC-02 P1 exactly.", provenance: "student_declaration" });
  const file = JSON.parse(JSON.stringify(T.submissionFile(wb, opened.activity, { pseudonym: "S-001", name: "" }, "workbook", "1.11.0", AT)));
  assert.equal(file.format, "spl-teaching-submission");
  // back with the instructor
  T.addStudent(ws, { pseudonym: "S-001", courseId: course.id }, AT);
  const r = T.importSubmission(ws, file, "s-001.json", AT);
  assert.equal(r.status, "new");
  const got = r.workbook;
  assert.equal(got.prompts[0].authorship.category, "fully_ai");
  assert.equal(got.prompts[0].aiSystem, "Example Assistant");
  assert.equal(got.prompts[0].stages[0].kind, "ai_draft");
  assert.equal(T.baselineOriginal(got).answers["BQ-01"], "Ọ bụ ezigbo ihe: “and women” is added. Ichọpụta eziokwu.", "Unicode and diacritics survive");
  // the identical file again is recognised
  assert.equal(T.importSubmission(ws, file, "s-001.json", AT).status, "duplicate");
});

test("revised submissions keep the earlier state and never touch the instructor's judgements, questions or notes", () => {
  const { ws, course, a } = workspaceWithActivity();
  T.addStudent(ws, { pseudonym: "S-007", courseId: course.id }, AT);
  const wbS = T.blankWorkbook(a.id, "self", AT);
  T.submitBaseline(wbS, { "BQ-01": "First." }, {}, "2027-01-10T10:00:00.000Z");
  const f1 = T.submissionFile(wbS, a, { pseudonym: "S-007" }, "workbook", "", AT);
  const r1 = T.importSubmission(ws, f1, "a.json", AT);
  const wb = r1.workbook;
  T.setJudgement(wb, "defence", "reflexivity", 3, "Explains both revisions.", "DQ-02", AT);
  wb.instructorNotes = "Keep me.";
  wb.defence.questions.push(T.normaliseQuestion({ text: "Why?", status: "approved" }, 0));
  T.reopenBaseline(wbS, "allowed", AT);
  T.submitBaseline(wbS, { "BQ-01": "Second." }, { reason: "Reopened" }, "2027-01-11T10:00:00.000Z");
  const r2 = T.importSubmission(ws, T.submissionFile(wbS, a, { pseudonym: "S-007" }, "workbook", "", AT), "b.json", "2027-01-11T11:00:00.000Z");
  assert.equal(r2.status, "revision");
  assert.equal(wb.submissionHistory.length, 1, "the earlier state is kept");
  assert.equal(wb.baseline.submissions.length, 2);
  assert.equal(T.baselineOriginal(wb).answers["BQ-01"], "First.");
  assert.equal(wb.judgements.defence.reflexivity.level, 3);
  assert.equal(wb.instructorNotes, "Keep me.");
  assert.equal(wb.defence.questions.length, 1);
});

test("unmatched or conflicting identifiers wait in the inbox until the instructor resolves them; nothing is overwritten", () => {
  const { ws, course, a } = workspaceWithActivity();
  T.addStudent(ws, { pseudonym: "S-010", name: "Ada Example", courseId: course.id }, AT);
  const wbS = T.blankWorkbook(a.id, "self", AT);
  T.submitBaseline(wbS, { "BQ-01": "Text." }, {}, AT);
  const unknown = T.importSubmission(ws, T.submissionFile(wbS, a, { pseudonym: "S-999" }, "workbook", "", AT), "x.json", AT);
  assert.equal(unknown.status, "inbox");
  assert.equal(unknown.reason, "unmatched_student");
  const clash = T.importSubmission(ws, T.submissionFile(wbS, a, { pseudonym: "S-010", name: "Somebody Else" }, "workbook", "", AT), "y.json", AT);
  assert.equal(clash.reason, "conflicting_identifier");
  assert.equal(ws.workbooks.length, 0, "no workbook was created or changed");
  const st = ws.students[0];
  const res = T.resolveInbox(ws, unknown.item.id, st.id, a.id, AT);
  assert.ok(res.ok);
  assert.equal(ws.workbooks.length, 1);
  const noActivity = T.importSubmission(ws, Object.assign({}, T.submissionFile(wbS, a, { pseudonym: "S-010" }, "workbook", "", AT), { activityId: "TA-NOPE00" }), "z.json", AT);
  assert.equal(noActivity.reason, "unknown_activity");
});

test("malformed imports fail safely", () => {
  const { ws } = workspaceWithActivity();
  const before = JSON.stringify(ws);
  assert.equal(T.parseJsonFile("{not json").ok, false);
  assert.equal(T.parseJsonFile("x".repeat(T.MAX_FILE + 1)).reason, "too_large");
  assert.equal(T.importSubmission(ws, { format: "spl-teaching-submission" }).ok, false);
  assert.equal(T.importSubmission(ws, { format: "spl-teaching-submission", schemaVersion: "9.0", work: {}, activityId: "x" }).reason, "newer");
  assert.equal(T.importActivity(ws, { format: "spl-teaching-activity-package", activity: "nope" }).ok, false);
  assert.equal(T.importActivity(ws, [1, 2, 3]).ok, false);
  assert.equal(T.restoreWorkspace({ format: "spl-teaching-activity" }).ok, false);
  assert.equal(JSON.stringify(ws), before, "a failed import changes nothing");
  // scripts in imported text stay as text
  const r = T.importActivity(ws, { format: "spl-teaching-activity-package", schemaVersion: "1.0", activity: { title: "<img src=x onerror=alert(1)>" } });
  assert.equal(r.activity.title, "<img src=x onerror=alert(1)>", "kept verbatim; the page only ever shows it as text");
});

test("rosters: CSV with quotes, pseudonyms by default, extra columns ignored and never stored, duplicates refused", () => {
  const ws = T.emptyWorkspace("genuine", AT);
  const csv = "identifier,name,email,group\nS-001,\"Okafor, Ngozi\",n@example.org,A\nS-002,,b@example.org,B\nS-001,Duplicate,,A\n,,,\n";
  const r = T.importRoster(ws, csv, "CO-1", AT);
  assert.equal(r.added.length, 2);
  assert.deepEqual(r.duplicates, ["S-001"]);
  assert.deepEqual(r.ignoredColumns, ["email"]);
  assert.equal(ws.students[0].name, "Okafor, Ngozi");
  assert.ok(!JSON.stringify(ws).includes("example.org"), "e-mail addresses are never stored");
  const auto = T.addStudent(ws, { courseId: "CO-1" }, AT);
  assert.equal(auto.student.pseudonym, "S-003");
  assert.equal(T.importRoster(ws, "foo,bar\n1,2", "CO-1").errors.length, 1);
});

test("judgements are recorded only by an explicit instructor action, keep their history, and accept not assessed", () => {
  const wb = T.blankWorkbook("TA-X", "ST-1", AT);
  assert.deepEqual(wb.judgements.defence, {}, "no judgement exists until one is recorded");
  T.setJudgement(wb, "defence", "critical_engagement", 2, "first", "", AT);
  T.setJudgement(wb, "defence", "critical_engagement", 3, "second", "", AT);
  assert.equal(wb.judgements.defence.critical_engagement.level, 3);
  assert.equal(wb.judgements.defence.critical_engagement.history[0].level, 2);
  T.setJudgement(wb, "defence", "reflexivity", "na", "", "", AT);
  assert.equal(wb.judgements.defence.reflexivity.level, "na");
  assert.equal(T.levelOf(5), "");
  assert.equal(T.levelOf("x"), "");
  assert.equal(T.setJudgement(wb, "nonsense", "x", 1).ok, false);
});

test("defence packages: nothing is released before approval and release, and no guidance travels with them", () => {
  const { ws, course, a } = workspaceWithActivity();
  const st = T.addStudent(ws, { pseudonym: "S-001", courseId: course.id }, AT).student;
  const wb = T.blankWorkbook(a.id, st.id, AT);
  ws.workbooks.push(wb);
  wb.defence.questions = [T.normaliseQuestion({ text: "Which assumption informs the claim?", category: "B", guidance: "SECRET-GUIDANCE", expected: "SECRET-EXPECTED", proposalReason: "SECRET-REASON", status: "proposed" }, 0)];
  assert.equal(T.defencePackage(ws, wb).reason, "not_released");
  wb.defence.released = true;
  assert.equal(T.defencePackage(ws, wb).reason, "none_approved", "proposed questions are never released");
  wb.defence.questions[0].status = "approved";
  const r = T.defencePackage(ws, wb, "", AT);
  assert.ok(r.ok);
  const s = JSON.stringify(r.file);
  for (const secret of ["SECRET-GUIDANCE", "SECRET-EXPECTED", "SECRET-REASON", "SECRET-TRANSFER-NOTE", "SECRET-NOTE"]) assert.ok(!s.includes(secret), secret);
  assert.ok(s.includes("establish and control their educational systems"), "the transfer material is released with the defence");
  // the student opens it
  const sw = T.emptyWorkspace("genuine", AT);
  T.openPackageAsStudent(sw, T.activityPackage(a, "", AT), AT);
  const o = T.openDefencePackage(sw, JSON.parse(s), AT);
  assert.ok(o.ok);
  assert.equal(o.workbook.defence.questions[0].guidance, "");
});

test("redaction replaces listed terms and roster names as whole words, and preserves other text and diacritics", () => {
  const out = T.redact("Ngozi Okafor wrote: Ọ bụ ezigbo ihe. Ngozi agreed. Ngozika is someone else.", { names: [{ name: "Ngozi Okafor" }], terms: ["ezigbo"] });
  assert.equal(out, "[redacted] wrote: Ọ bụ [redacted] ihe. [redacted] agreed. Ngozika is someone else.");
});

test("research records: participation never touches grades, disagreements are found, adjudication needs a reason", () => {
  const { ws, course, a } = workspaceWithActivity();
  const st = T.addStudent(ws, { pseudonym: "S-001", courseId: course.id }, AT).student;
  const p = T.participant(ws, st.id);
  assert.match(p.code, /^P-\d{3}$/);
  T.addCoding(ws, { studentId: st.id, activityId: a.id, occasion: "O2", source: "defence", dimension: "reflexivity", assessor: "R1", level: 2 }, AT);
  T.addCoding(ws, { studentId: st.id, activityId: a.id, occasion: "O2", source: "defence", dimension: "reflexivity", assessor: "R2", level: 3 }, AT);
  const d = T.disagreements(ws);
  assert.equal(d.length, 1);
  assert.equal(d[0].agree, false);
  assert.equal(T.adjudicate(ws, d[0].key, 3, "").ok, false);
  assert.ok(T.adjudicate(ws, d[0].key, 3, "Agreed after discussion", AT).ok);
  assert.equal(T.disagreements(ws)[0].adjudication.level, 3);
});

test("retention lists old genuine records for the instructor and never deletes anything itself", () => {
  const ws = T.emptyWorkspace("genuine", AT);
  const old = T.blankWorkbook("TA-1", "ST-1", "2020-01-01T00:00:00.000Z");
  ws.workbooks.push(old, T.blankWorkbook("TA-1", "ST-2", AT));
  const past = T.pastRetention(ws, "2027-01-10T00:00:00.000Z");
  assert.deepEqual(past.map((w) => w.id), [old.id]);
  assert.equal(ws.workbooks.length, 2);
});
