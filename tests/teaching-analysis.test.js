// Teaching Mode, analysis, reports and resources: the framework, annotation, claim defence, comparison, cohort, reports,
// the research dataset, the six activities and the Teaching Demonstration. Also checks that the research side is unchanged.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
global.window = global.window || {};
global.self = global.window;
for (const f of ["theories.js", "disciplines.js", "community.js", "procedures.js", "data.js", "protocol.js", "teaching-uc003.js", "teaching-core.js", "teaching-analysis.js", "teaching-reports.js", "teaching-library.js"]) require(path.join(root, f));
const W = global.window;
const T = W.LAB_TEACHING, A = W.LAB_TEACHING_ANALYSIS, R = W.LAB_TEACHING_REPORTS, LIB = W.LAB_TEACHING_LIBRARY, P = W.LAB_PROTOCOL;
const UC3 = W.LAB_TEACHING_CASES["SPL-UC-003"].record;
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const conv = () => ({ turns: JSON.parse(JSON.stringify(UC3.turns)), claims: JSON.parse(JSON.stringify(UC3.claims)), decisions: JSON.parse(JSON.stringify(UC3.decisions)) });

/* ---------- the research side is untouched ---------- */
test("the six research evaluation criteria are unchanged and kept apart from the educational framework", () => {
  assert.equal(sha(JSON.stringify(W.LAB.criteria)), "7ecebae0faf105772fed6aa649d124cb2986a95303e70e869fc34a67ff65f781", "LAB.criteria changed");
  const crit = W.LAB.criteria.map((c) => c.id), dims = A.FRAMEWORK.dimensions.map((d) => d.id);
  assert.deepEqual(crit, ["accuracy", "fidelity", "trace", "misrep", "plural", "calib"]);
  assert.ok(!dims.some((d) => crit.includes(d)), "no shared identifiers");
  for (const f of ["teaching-core.js", "teaching-analysis.js", "teaching-reports.js", "teaching.js"]) assert.ok(!/LAB\.criteria/.test(read(f)), f + " must not use the research criteria");
});

test("the existing teaching cases are exactly as they were", () => {
  assert.equal(sha(JSON.stringify(W.LAB.examples.filter((e) => e.teachingCase))), "4c7012fd0150176ded0b6709e5e01c89e7a17244f38bc4629ea710d8e3619f62");
  assert.equal(sha(read("teaching-uc003.js")), "7bdefa34bbb6bb666e3b475bae63dd309409e4ceef75408d101fcf9907be3352");
});

/* ---------- the framework ---------- */
test("the five default dimensions are complete, the levels are 0–4 with a separate Not assessed, and 0 is not absence", () => {
  assert.deepEqual(A.FRAMEWORK.dimensions.map((d) => d.name), ["Problem formulation", "Epistemic awareness", "Critical engagement", "Intellectual agency", "Reflexivity"]);
  for (const d of A.FRAMEWORK.dimensions) {
    for (const k of ["definition", "evidenceRequirements", "instructorNotes"]) assert.ok(d[k].length > 20, d.id + " " + k);
    for (const k of ["questions", "indicators", "examples", "counterexamples"]) assert.ok(d[k].length >= 1, d.id + " " + k);
    assert.deepEqual(Object.keys(d.descriptors), ["1", "2", "3", "4"]);
  }
  assert.deepEqual(A.LEVELS.map((l) => l.label), ["Insufficient evidence", "Emerging", "Developing", "Proficient", "Advanced"]);
  assert.equal(A.NOT_ASSESSED.label, "Not assessed");
  assert.match(A.LEVELS[0].help, /not a finding that the competence is absent/);
  assert.equal(A.FRAMEWORK.useScores, false, "numbers are off by default");
  // the instructor can change dimensions, descriptors and weights
  const r = T.normaliseRubric(Object.assign(A.defaultRubric(), { dimensions: [{ id: "voice", name: "Scholarly voice", descriptors: { 1: "a" }, weight: 2 }] }));
  assert.equal(r.dimensions[0].name, "Scholarly voice");
  assert.equal(r.dimensions[0].weight, 2);
});

/* ---------- linguistic annotation ---------- */
test("annotation candidates point into the original text, which is never changed, and keep Unicode and diacritics", () => {
  const text = "Your first finding says DOC-01 “already spoke of all people”. Ọ bụ eziokwu? Why does the Ndị Igbo reading matter? I am not sure; it might mean something else.";
  const before = text;
  const c = A.candidates(text);
  assert.equal(text, before);
  assert.ok(c.length >= 4);
  for (const x of c) assert.equal(text.slice(x.start, x.end), x.text, "span matches the original");
  for (const x of c) assert.equal(x.status, "candidate", "every match starts as a candidate");
  const cats = new Set(c.map((x) => x.category));
  for (const k of ["challenge", "evidentiality", "justification_request", "uncertainty"]) assert.ok(cats.has(k), k);
  assert.ok(A.concordance(text, c[0], 10).match === c[0].text);
  assert.match(A.RULE_LIMITS, /do not understand meaning/);
  assert.match(A.RULE_LIMITS, /additional-language/);
  assert.equal(A.LING.length, 14);
});

test("only annotations a person accepted, edited or added are counted; normalised frequencies use the words of the text", () => {
  const items = [{ category: "challenge", status: "candidate" }, { category: "challenge", status: "accepted" }, { category: "uncertainty", status: "rejected" }, { category: "uncertainty", status: "manual" }, { category: "delegation", status: "edited" }];
  const f = A.frequencies(items, 500);
  const by = Object.fromEntries(f.map((x) => [x.id, x]));
  assert.equal(by.challenge.count, 1);
  assert.equal(by.uncertainty.count, 1);
  assert.equal(by.delegation.count, 1);
  assert.equal(by.challenge.per1000, 2);
  const st = A.stageComparison(UC3.turns, [{ category: "challenge", status: "accepted", turn_id: "T005" }]);
  assert.deepEqual(st.map((s) => s.id), ["early", "middle", "late"]);
  assert.equal(st.reduce((n, s) => n + s.freq.find((x) => x.id === "challenge").count, 0), 1);
});

/* ---------- claim timelines and evidence ---------- */
test("the claim timeline keeps the AI system's changes apart from the student's, and flags AI-initiated revisions", () => {
  const c = conv();
  const tl = A.claimTimeline(c, c.claims[0], P.CLAIM_EVENTS);
  assert.equal(tl[0].type, "introduced");
  assert.equal(tl.find((r) => r.turn === "T005").actor, "Student");
  assert.equal(tl.find((r) => r.turn === "T006").actor, "AI system");
  assert.equal(tl.find((r) => r.turn === "T006").aiInitiated, false, "preceded by the student's challenge at T005");
  // the same revision without the challenge is flagged
  c.claims[0].events = c.claims[0].events.filter((e) => e.turn_id !== "T005");
  const t2 = A.claimTimeline(c, c.claims[0], P.CLAIM_EVENTS);
  assert.equal(t2.find((r) => r.turn === "T006").aiInitiated, true);
  assert.match(t2.find((r) => r.turn === "T006").attribution, /not evidence that the student identified the problem/);
  assert.equal(JSON.stringify(UC3.turns.map((t) => Object.keys(t))), JSON.stringify(conv().turns.map((t) => Object.keys(t))), "turns are never written to");
});

test("the evidence map connects a claim to the activity's source passages and says when a passage is not in them", () => {
  const src = LIB.SOURCES.DECLARATIONS + "\n\n" + LIB.SOURCES.DOC03;
  const pas = A.passages(src);
  assert.equal(pas["DOC-03"].passages.P1, "He has never permitted her to exercise her inalienable right to the elective franchise.");
  const c = conv();
  const m = A.evidenceMap(c.claims[0], { supporting: "DOC-01 P1 and DOC-09 P4" }, c, src, c.decisions);
  const byRef = Object.fromEntries(m.rows.map((r) => [r.ref, r]));
  assert.equal(byRef["DOC-01 P1"].text, "that all men are created equal");
  assert.equal(byRef["DOC-09 P4"].inSources, false);
  assert.ok(m.rows.filter((r) => r.ref.startsWith("DOC-03")).some((r) => r.roles.some((x) => /counter-evidence/.test(x))), "DOC-03 was introduced as counter-evidence");
  assert.ok(!byRef["DOC-02 P1"].roles.some((x) => /counter-evidence/.test(x)), "DOC-02 P1 was already in the record, so it is not counter-evidence");
  assert.equal(m.decisions[0].id, "DC-001");
});

/* ---------- Independent Claim Defence ---------- */
test("defence questions use the claim's real wording and turns, and every named turn exists in the record", () => {
  const c = conv(), claim = c.claims[0];
  const qs = A.proposeQuestions({ claim, overlay: {}, conversation: c, activity: { keyConcepts: "", transfer: {} }, decisions: c.decisions, labels: P.CLAIM_EVENTS });
  const ids = new Set(c.turns.map((t) => t.turn_id));
  for (const q of qs) {
    for (const t of q.turns) assert.ok(ids.has(t), q.template + " names " + t);
    assert.equal(q.status, "proposed", "nothing starts approved");
    assert.ok(q.proposalReason && q.expected && q.guidance && q.operation && q.dimension, q.template + " carries its explanation for the instructor");
    assert.deepEqual(A.questionGrounding(q, claim, c), []);
  }
  const cats = new Set(qs.map((q) => q.category));
  for (const k of ["A", "B", "C", "D", "E", "F", "G", "I", "J"]) assert.ok(cats.has(k), "category " + k);
  assert.ok(!cats.has("H"), "no transfer question without transfer material");
  assert.ok(qs.some((q) => q.text.includes("DOC-02 repeats the equality clause of DOC-01 and extends it")), "uses the original wording");
  assert.ok(qs.some((q) => q.text.includes("T010")), "names the turn of the counter-evidence");
  assert.ok(qs.some((q) => q.text.includes("Use revised Finding 1 as stated after DOC-03")), "quotes the recorded decision");
  assert.deepEqual(Object.keys(A.DEFENCE_CATEGORIES), ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"]);
});

test("no question refers to an event the record does not document", () => {
  const bare = { id: "CL-001", text: "The excerpt shows a textual change", turn_id: "T002", events: [], sources: "" };
  const c = { turns: [{ turn_id: "T001", role: "researcher", text: "Compare." }, { turn_id: "T002", role: "ai", text: "The excerpt shows a textual change." }], claims: [bare], decisions: [] };
  const qs = A.proposeQuestions({ claim: bare, overlay: {}, conversation: c, activity: {}, decisions: [] });
  const t = qs.map((q) => q.template);
  assert.ok(!t.includes("G1") && !t.includes("G2"), "no revision question without a recorded revision");
  assert.ok(!t.includes("F1") && !t.includes("F2"), "no decision question without a recorded decision");
  assert.ok(!t.includes("D2"), "no counter-evidence question without recorded counter-evidence");
  assert.ok(!t.includes("E1"), "no 'original interpretation' question when the claim was never revised");
  assert.ok(t.includes("E2") && t.includes("I2") && t.includes("J1"));
  assert.ok(qs.find((q) => q.template === "C1").expected.includes("names no passage"), "says when the record names no source");
});

/* ---------- comparison and cohort ---------- */
test("the comparison is descriptive: no composite, no misleading numbers from missing evidence, and its caveats are always shown", () => {
  const wb = T.blankWorkbook("TA-1", "ST-1");
  const rows = A.comparison(wb, A.defaultRubric(), false);
  assert.equal(rows.length, 5);
  for (const r of rows) for (const s of A.SOURCES) assert.equal(r.cells[s.id].label, "No judgement recorded");
  assert.match(rows[0].notes[0], /Fewer than two sources/);
  T.setJudgement(wb, "expressed", "critical_engagement", 4, "", "");
  T.setJudgement(wb, "defence", "critical_engagement", 2, "", "");
  T.setJudgement(wb, "transfer", "critical_engagement", 0, "", "");
  const ce = A.comparison(wb, A.defaultRubric(), false).find((r) => r.dimension === "critical_engagement");
  assert.equal(ce.cells.defence.label, "Developing", "labels, not numbers, by default");
  assert.ok(ce.notes.some((n) => /2 steps above the independent defence/.test(n)));
  assert.ok(ce.notes.some((n) => /Transfer: insufficient evidence, so no comparison is drawn/.test(n)));
  assert.ok(A.ALTERNATIVES.join(" ").includes("does not establish AI dependence or misconduct"));
  assert.ok(A.ALTERNATIVES.join(" ").match(/language proficiency/) && A.ALTERNATIVES.join(" ").match(/anxiety/) && A.ALTERNATIVES.join(" ").match(/accessibility/));
  assert.ok(!Object.keys(A).some((k) => /composite|average|mean|rank|intelligence|probab/i.test(k)));
});

function cohortOf(n) {
  const ws = T.emptyWorkspace("genuine", "2027-01-10T10:00:00.000Z");
  const co = T.addCourse(ws, { code: "WRIT 100" });
  const a = T.addActivity(ws, { title: "Cohort test", courseId: co.id, components: { baseline: true, conversation: true, defence: true, transfer: true }, rubric: A.defaultRubric(), baseline: { questions: [{ text: "Q?" }] } });
  const roster = "identifier,name\n" + Array.from({ length: n }, (_, i) => "S-" + String(i + 1).padStart(3, "0") + ",Student Name " + (i + 1)).join("\n");
  T.importRoster(ws, roster, co.id);
  ws.students.forEach((s, i) => {
    if (i % 5 === 4) return;                       // some have no submission
    const wb = T.blankWorkbook(a.id, s.id);
    if (i % 3 !== 0) T.submitBaseline(wb, { "BQ-01": "Answer " + i + " – ọ́ ụ̀" }, {});
    if (i % 2 === 0) wb.defence.responses["DQ-01"] = { text: "Defence " + i, followUps: [] };
    if (i % 4 === 0) T.setJudgement(wb, "defence", "reflexivity", i % 5, "r", "");
    ws.workbooks.push(wb);
  });
  return { ws, a };
}

test("a class of 30 pseudonymous students with incomplete records: statuses, missing evidence, distributions and gradebook", () => {
  const { ws, a } = cohortOf(30);
  assert.equal(ws.students.length, 30);
  const rep = R.cohort(ws, a.id);
  const md = R.toMarkdown(rep);
  assert.match(md, /30 students/);
  assert.match(md, /No submission \| 6/);
  const dist = A.distribution(ws.workbooks, a.rubric, "defence").find((d) => d.dimension === "reflexivity");
  assert.equal(Object.values(dist.counts).reduce((x, y) => x + y, 0), ws.workbooks.length, "every workbook is counted once");
  assert.ok(dist.counts.none > 0, "students without a judgement are counted as such, not as zero");
  const gb = R.gradebook(ws, a.id);
  assert.equal(gb.trim().split("\r\n").length, 31);
  assert.ok(!gb.includes("Student Name"), "names are left out unless asked for");
  assert.ok(R.gradebook(ws, a.id, { includeNames: true }).includes("Student Name 1"));
  assert.ok(!/rank/i.test(gb));
});

test("a larger cohort (300) is summarised quickly", () => {
  const t0 = Date.now();
  const { ws, a } = cohortOf(300);
  R.toMarkdown(R.cohort(ws, a.id));
  R.gradebook(ws, a.id);
  assert.ok(Date.now() - t0 < 4000, "took " + (Date.now() - t0) + " ms");
});

/* ---------- reports ---------- */
test("student-facing reports never contain instructor notes, guidance, expected answers or observations", () => {
  const ws = LIB.buildDemonstration(T, A, P, "test");
  for (const wb of ws.workbooks) {
    wb.instructorNotes = "CONFIDENTIAL-NOTE-" + wb.id;
    wb.claims["CL-001"].instructorObservations = "PRIVATE-OBSERVATION-" + wb.id;
    const rep = R.studentLearning(ws, wb);
    const md = R.toMarkdown(rep), html = R.toHtml(rep);
    assert.deepEqual(R.checkStudentReport(ws, wb, rep), []);
    for (const s of [wb.instructorNotes, wb.claims["CL-001"].instructorObservations].concat(wb.defence.questions.map((q) => q.guidance)).concat(wb.defence.questions.map((q) => q.expected)).concat(wb.defence.instructorRecords.map((o) => o.text))) {
      if (s && s.length > 12) { assert.ok(!md.includes(s), "markdown contains " + s.slice(0, 30)); assert.ok(!html.includes(R.esc(s)), "html contains " + s.slice(0, 30)); }
    }
    const inst = R.toMarkdown(R.instructorAssessment(ws, wb));
    assert.ok(inst.includes(wb.instructorNotes), "the instructor report keeps them");
  }
});

test("reports distinguish declarations, documented evidence, automated pointers and instructor judgements", () => {
  const ws = LIB.buildDemonstration(T, A, P, "test");
  const md = R.toMarkdown(R.instructorAssessment(ws, ws.workbooks[1]));
  assert.match(md, /Student declaration/);
  assert.match(md, /Imported conversational evidence/);
  assert.match(md, /Automated evidence pointers \(not judgements\)/);
  assert.match(md, /Every level here was recorded by the instructor/);
  assert.match(md, /not evidence that the student identified the problem/);
  assert.match(md, /has not been empirically validated/);
  assert.match(md, /not an AI-detection/);
  for (const id of ["studentLearning", "instructorAssessment", "provenance", "claimDefence", "transfer"]) {
    const rep = R[id](ws, ws.workbooks[0]);
    assert.ok(rep.sections.length > 2, id);
    assert.match(R.wordDoc(rep), /^﻿<html xmlns:o=/);
    assert.match(R.printDoc(rep), /@page\{size:A4/);
  }
  assert.ok(R.activityReport(ws, "TA-DEMO").sections.length > 3);
  assert.equal(R.REPORTS.length, 8);
});

test("redacted exports remove names and listed terms; HTML escapes imported text", () => {
  const ws = LIB.buildDemonstration(T, A, P, "test");
  const wb = ws.workbooks[0];
  wb.feedback.text = "Well done, Chiamaka Example. <script>alert(1)</script>";
  wb.feedback.released = true;
  const rep = R.studentLearning(ws, wb);
  const md = R.toMarkdown(rep, { names: [{ name: "Chiamaka Example" }], terms: ["DOC-03"] });
  assert.ok(!md.includes("Chiamaka") && !md.includes("DOC-03"));
  assert.ok(R.toHtml(rep).includes("&lt;script&gt;") && !R.toHtml(rep).includes("<script>"));
});

test("CSV cells are quoted and spreadsheet formulas are neutralised", () => {
  const out = R.csv([["a,b", "=HYPERLINK(\"x\")", "line\nbreak", "ọ́"]]);
  assert.ok(out.startsWith("﻿"));
  assert.ok(out.includes("\"a,b\""));
  assert.ok(out.includes("\"'=HYPERLINK(\"\"x\"\")\""));
  assert.ok(out.includes("ọ́"));
});

/* ---------- the research dataset ---------- */
test("the research dataset exports only consented, non-excluded participants, without names, and never touches grades", () => {
  const { ws, a } = cohortOf(30);
  const gradesBefore = R.gradebook(ws, a.id);
  ws.research.enabled = true;
  ws.students.forEach((s, i) => {
    const p = T.participant(ws, s.id);
    p.condition = ["A", "B", "C", "D"][i % 4];
    p.consent = i % 6 === 0 ? "declined" : "consented";
    if (i === 7) { p.excluded = true; p.exclusionReason = "Withdrew from the course"; }
    T.addCoding(ws, { studentId: s.id, activityId: a.id, occasion: "O2", source: "defence", dimension: "reflexivity", assessor: "R1", level: i % 5 });
  });
  const d = R.dataset(ws);
  assert.equal(d.participants.length, 30 - 5 - 1);
  assert.equal(d.excludedCount, 6);
  assert.ok(!d.codingsCsv.includes("Student Name") && !d.codingsCsv.includes("S-0"), "no names or teaching identifiers");
  assert.match(d.codingsCsv, /^﻿participant,condition,consent,activity/);
  assert.match(d.descriptivesCsv, /median/);
  assert.ok(!/mean/i.test(d.descriptivesCsv));
  assert.match(d.readme, /has not been empirically validated/);
  assert.match(d.readme, /ethics review and consent/);
  assert.match(d.dictionaryCsv, /ordinal/);
  assert.equal(R.gradebook(ws, a.id), gradesBefore, "research participation never changes the gradebook");
  assert.ok(!R.dataset(ws).codingsCsv.includes("TEACHING"), "teaching judgements are left out unless asked for");
});

/* ---------- teaching resources ---------- */
test("six complete teaching activities, each with every required element, labelled as illustrative", () => {
  assert.equal(LIB.ACTIVITIES.length, 6);
  assert.deepEqual(LIB.ACTIVITIES.map((a) => a.title), ["The Prompt as Method", "When AI Asks the Questions Too", "Tracing a Knowledge Claim", "Independent Claim Defence", "Evidence, Authority and Historical Interpretation", "Decolonial Prompting and Epistemic Authority"]);
  for (const a of LIB.ACTIVITIES) {
    for (const k of ["objectives", "duration", "instructorInstructions", "studentInstructions", "workedExample", "suggestedPrompts", "sampleClaimHistory", "sampleDefenceQuestions", "assessmentGuidance", "limitations"]) assert.ok(String(a[k]).trim().length > 5, a.library + " lacks " + k);
    assert.ok(a.sources.text && a.sources.description, a.library + " sources");
    assert.equal(a.illustrative, true);
    const n = T.normaliseActivity(a);
    const pkg = T.activityPackage(n, "", "2027-01-01T00:00:00Z");
    assert.ok(!JSON.stringify(pkg).includes(a.assessmentGuidance), a.library + ": guidance must not be in the student package");
    assert.ok(!JSON.stringify(pkg).includes(a.sampleDefenceQuestions), a.library + ": defence questions must not be in the student package");
  }
  assert.ok(LIB.ACTIVITIES.filter((a) => a.components.transfer).every((a) => a.transfer.material && a.transfer.criteria.length));
});

test("every source passage in the teaching resources is verbatim from the Lab's existing verified teaching cases", () => {
  const existing = read("data.js") + read("teaching-uc003.js");
  const lines = new Set();
  for (const a of LIB.ACTIVITIES) a.sources.text.split("\n").concat(a.transfer.material.split("\n")).forEach((l) => lines.add(l));
  const ws = LIB.buildDemonstration(T, A, P, "");
  ws.activities[0].sources.text.split("\n").concat(ws.activities[0].transfer.material.split("\n")).forEach((l) => lines.add(l));
  for (const l of lines) {
    const m = /^(?:P\d+(?: \([^)]*\))?): (.+)$/.exec(l);
    if (m) assert.ok(existing.includes(m[1]), "not in the verified sources: " + m[1]);
  }
});

test("the Teaching Demonstration: four fictional students, comparable prompts, illustrative labels, and a deterministic reset", () => {
  const a = LIB.buildDemonstration(T, A, P, "x"), b = LIB.buildDemonstration(T, A, P, "x");
  assert.equal(JSON.stringify(a), JSON.stringify(b), "rebuilding gives exactly the same dataset");
  assert.equal(a.kind, "demo");
  assert.equal(a.activities[0].title, "The Prompt as Method: Assessing Student Thinking When AI Can Ask the Questions Too");
  assert.deepEqual(a.students.map((s) => s.pseudonym), ["Student A", "Student B", "Student C", "Student D"]);
  assert.ok(a.students.every((s) => s.illustrative && !s.name));
  const cats = a.workbooks.map((w) => w.prompts[0].authorship.category);
  assert.deepEqual(cats, ["independent", "fully_ai", "ai_wording", "instructor"]);
  const lengths = a.workbooks.map((w) => w.prompts[0].finalText.length);
  assert.ok(Math.max(...lengths) - Math.min(...lengths) < 80, "the four prompts are comparable in length");
  for (const w of a.workbooks) {
    assert.ok(w.illustrative && w.conversation.snapshot.illustrative);
    assert.match(w.conversation.snapshot.notes, /Illustrative teaching material/);
    for (const s of ["baseline", "expressed", "defence", "transfer"]) assert.equal(Object.keys(w.judgements[s]).length, 5);
    assert.ok(w.defence.questions.filter((q) => q.status === "approved").length >= 5);
  }
  const ce = (k) => A.comparison(a.workbooks[k], a.activities[0].rubric).find((r) => r.dimension === "critical_engagement").cells;
  assert.equal(ce(1).expressed.level, 4);
  assert.equal(ce(1).defence.level, 2, "Student B: advanced expressed complexity, developing independent defence");
  assert.ok(ce(3).defence.level > a.workbooks[3].judgements.baseline.critical_engagement.level, "Student D's defence exceeds the baseline");
  const bTl = A.claimTimeline(a.workbooks[1].conversation.snapshot, a.workbooks[1].conversation.snapshot.claims[0], P.CLAIM_EVENTS);
  assert.equal(bTl.find((r) => r.turn === "T004").aiInitiated, true, "Student B's revision is flagged as AI-initiated");
});

test("the facilitator guide in the repository is the guide the Lab downloads", () => {
  assert.equal(read("docs/teaching/demonstration-guide.md"), LIB.DEMONSTRATION_GUIDE);
  assert.match(LIB.DEMONSTRATION_GUIDE, /45/);
  assert.match(LIB.DEMONSTRATION_GUIDE, /fictional/);
});

test("the student learning report shows judgements and feedback only once feedback is released", () => {
  const ws = LIB.buildDemonstration(T, A, P, "test");
  const wb = ws.workbooks[0];
  wb.feedback.text = "Your defence of CL-001 named the passage precisely.";
  T.setJudgement(wb, "defence", "critical_engagement", 3, "Named the counter-evidence and its limits.", "");
  wb.feedback.released = false;
  let md = R.toMarkdown(R.studentLearning(ws, wb));
  assert.ok(!md.includes("Instructor judgements"), "no judgements before release");
  assert.ok(!md.includes(wb.feedback.text), "no feedback before release");
  assert.ok(md.includes("has not released feedback yet"));
  wb.feedback.released = true;
  md = R.toMarkdown(R.studentLearning(ws, wb));
  assert.ok(md.includes("Instructor judgements") && md.includes(wb.feedback.text));
  assert.deepEqual(R.checkStudentReport(ws, wb, R.studentLearning(ws, wb)), []);
});

