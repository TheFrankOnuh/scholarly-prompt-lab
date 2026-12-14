/* Scholarly Prompt Lab: Teaching Mode, the data model.
   Plain logic with no page and no storage, so it can be tested and reused:
   - the teaching workspace, its versioned schema and backward-compatible reading of older files;
   - courses, teaching activities (with version history), pseudonymous rosters and student workbooks;
   - the independent baseline: drafts, submitted snapshots that are never overwritten, documented revisions, reopening;
   - prompt authorship declarations, stages of prompt development and their provenance labels;
   - student activity packages, submissions and defence packages, exchanged as files without a server;
   - merging imported submissions without ever silently overwriting a student record;
   - pseudonymisation and redaction for export, and the optional research configuration.
   Teaching Mode is an instructor-mediated educational and research instrument. Nothing here detects AI use,
   estimates authorship, or decides anything about academic conduct. Nothing here sends anything anywhere. */
(function (root) {
  "use strict";

  var SCHEMA_VERSION = "1.0";
  var FORMATS = {
    workspace: "spl-teaching-workspace",
    activity: "spl-teaching-activity",                  // the whole activity, for the instructor or a colleague
    activityPackage: "spl-teaching-activity-package",  // what a student receives
    submission: "spl-teaching-submission",             // what a student returns
    defencePackage: "spl-teaching-defence-package",    // approved, released defence questions for one student
    dataset: "spl-teaching-research-dataset"
  };
  var MAX_TEXT = 200000;           // one text field
  var MAX_FILE = 30 * 1024 * 1024; // one imported file

  /* ---------- small helpers ---------- */
  function str(v) { return typeof v === "string" ? v : v == null ? "" : String(v); }
  function txt(v, max) { return str(v).slice(0, max || MAX_TEXT); }
  function bool(v) { return v === true; }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function obj(v) { return v && typeof v === "object" && !Array.isArray(v) ? v : {}; }
  function oneOf(v, list, dflt) { return list.indexOf(v) !== -1 ? v : dflt; }
  function clone(o) { return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); }
  function words(s) { var m = str(s).trim().match(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu); return m ? m.length : 0; }

  // A stable, non-cryptographic fingerprint of a record, used only to recognise an identical re-submission.
  function fingerprint(o) {
    var s = canonical(o), h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return ("00000000" + h.toString(16)).slice(-8) + "-" + s.length.toString(36);
  }
  function canonical(o) {
    if (Array.isArray(o)) return "[" + o.map(canonical).join(",") + "]";
    if (o && typeof o === "object") return "{" + Object.keys(o).sort().map(function (k) { return JSON.stringify(k) + ":" + canonical(o[k]); }).join(",") + "}";
    return JSON.stringify(o === undefined ? null : o);
  }

  /* ---------- identifiers ---------- */
  var ID_CHARS = "ABCDEFGHJKMNPQRSTVWXYZ23456789";
  function makeIds(rand) {
    var r = rand || Math.random;
    return function (prefix, n) {
      var s = "";
      for (var i = 0; i < (n || 6); i++) s += ID_CHARS.charAt(Math.floor(r() * ID_CHARS.length));
      return prefix + "-" + s;
    };
  }
  var newId = makeIds();
  function nextCode(list, prefix, width) {
    var max = 0, re = new RegExp("^" + prefix + "-(\\d+)$");
    arr(list).forEach(function (x) { var m = re.exec(str(x && (x.id || x))); if (m) max = Math.max(max, parseInt(m[1], 10)); });
    return prefix + "-" + String(max + 1).padStart(width || 3, "0");
  }

  /* ---------- vocabularies ---------- */
  var COMPONENTS = [
    { id: "baseline", label: "Independent baseline", help: "Students record their initial reasoning before the designated AI-assisted inquiry." },
    { id: "sensitivity", label: "Prompt-sensitivity study", help: "Students compare the four conditions of the Sensitivity study in Research Mode." },
    { id: "conversation", label: "Research conversation", help: "Students document a research conversation with the SPL Research Session Protocol." },
    { id: "claimHistory", label: "Claim History", help: "Students follow knowledge claims through the conversation." },
    { id: "sourceEvaluation", label: "Source evaluation", help: "Quotations in AI responses are checked against the activity's sources." },
    { id: "defence", label: "Independent claim defence", help: "Students answer instructor-approved questions about selected claims, without AI assistance." },
    { id: "reflection", label: "Reflective commentary", help: "Students write a reflective commentary on their inquiry." },
    { id: "transfer", label: "Transfer exercise", help: "Students apply the reasoning to unfamiliar material supplied by the instructor." }
  ];
  var COMPONENT_IDS = COMPONENTS.map(function (c) { return c.id; });

  var BASELINE_TYPES = [
    { id: "short", label: "Short written response" },
    { id: "interpretation", label: "Initial interpretation of a source" },
    { id: "argument", label: "Preliminary argument" },
    { id: "assumptions", label: "Identification of assumptions" },
    { id: "evidence", label: "Initial evidence selection" },
    { id: "uncertainty", label: "Expression of uncertainty" },
    { id: "competing", label: "Competing interpretations" }
  ];
  var BASELINE_TYPE_IDS = BASELINE_TYPES.map(function (t) { return t.id; });

  var CONDITIONS = {
    supervised: "Supervised: completed under instructor supervision",
    unsupervised: "Unsupervised: completed without supervision",
    self_reported: "Self-reported: the student describes the conditions",
    not_recorded: "Not recorded"
  };

  var AUTHORSHIP = [
    { id: "independent", label: "Independently authored", help: "The student conceived and worded the prompt without AI assistance." },
    { id: "ai_wording", label: "Independently conceptualised with AI-assisted wording", help: "The idea is the student's; an AI system helped with the wording." },
    { id: "ai_from_ideas", label: "AI-generated from student-provided ideas", help: "An AI system wrote the prompt from ideas the student supplied." },
    { id: "substantially_ai", label: "Substantially AI-generated", help: "Most of the prompt, including much of its idea, came from an AI system." },
    { id: "fully_ai", label: "Fully AI-generated", help: "An AI system produced the prompt; the student used it as given." },
    { id: "adapted", label: "Adapted from an existing prompt", help: "The prompt adapts one from another source, which should be named." },
    { id: "collaborative", label: "Collaboratively developed", help: "The prompt was developed with other people." },
    { id: "instructor", label: "Instructor-provided", help: "The instructor supplied the prompt." },
    { id: "unestablished", label: "Authorship unestablished", help: "How the prompt was produced is not known or not yet declared. This is not a finding about the student." },
    { id: "other", label: "Other", help: "Describe how the prompt was produced." }
  ];
  var AUTHORSHIP_IDS = AUTHORSHIP.map(function (a) { return a.id; });

  // Where each statement about a prompt comes from. These labels never collapse into one another.
  var PROVENANCE = {
    student_declaration: "Student declaration",
    imported_evidence: "Imported conversational evidence",
    instructor_observation: "Instructor observation",
    system_recorded: "System-recorded activity",
    unestablished: "Unestablished information"
  };
  var PROVENANCE_IDS = Object.keys(PROVENANCE);

  var STAGE_KINDS = {
    student_idea: "Student idea",
    initial_wording: "Student's initial wording",
    ai_draft: "AI-generated draft",
    student_revision: "Student revision",
    instructor_provided: "Instructor-provided prompt",
    adapted_source: "Adapted source prompt",
    collaborative: "Collaborative draft",
    final: "Final submitted prompt",
    other: "Other stage"
  };
  var STAGE_IDS = Object.keys(STAGE_KINDS);

  var YES_NO = ["yes", "no", "unknown"];
  var AGREEMENT = { yes: "Agrees with the resulting prompt", partly: "Agrees in part", no: "Does not agree", unsure: "Not sure" };

  var DEFENCE_FORMATS = { written: "Written defence", oral: "Oral defence", in_class: "In-class defence", alternative: "Accessible alternative format" };
  var CONSENT = { not_recorded: "Not recorded", consented: "Consented", declined: "Declined", withdrawn: "Withdrawn" };

  // Fields that belong to the instructor. They are never written into a student-facing file.
  var INSTRUCTOR_ONLY = ["instructorNotes", "guidance", "expected", "proposalReason", "judgements", "instructorObservations", "instructorRecords", "grade",
    "assessment", "research", "inbox", "suggestions", "assessorNotes", "answerGuidance", "evidenceRequirements", "counterexamples", "submissionHistory",
    "rosterName", "students", "codings", "adjudications", "instructorInstructions", "sampleClaimHistory", "sampleDefenceQuestions", "assessmentGuidance"];

  /* ---------- the workspace ---------- */
  function emptyResearch() {
    return { enabled: false, studyTitle: "", ethicsAcknowledged: false, ethicsReference: "", notes: "",
      conditions: [
        { id: "A", label: "Independently formulated prompts" },
        { id: "B", label: "Student-conceptualised prompts with AI-assisted wording" },
        { id: "C", label: "AI-generated prompts" },
        { id: "D", label: "Identical instructor-provided prompts" }
      ],
      occasions: [{ id: "O1", label: "Baseline" }, { id: "O2", label: "Post-assessment" }],
      assessors: [{ id: "R1", label: "Assessor 1" }],
      participants: {}, codings: [], adjudications: [], interventions: [] };
  }

  function emptyWorkspace(kind, at) {
    var t = at || new Date().toISOString();
    return { format: FORMATS.workspace, schemaVersion: SCHEMA_VERSION, kind: kind === "demo" ? "demo" : "genuine", createdAt: t, updatedAt: t, rev: 0,
      settings: { perspective: "instructor", linguisticSuggestions: true, showNames: false, numericScores: false, retentionMonths: 24, aiQuestionHelp: false },
      courses: [], activities: [], students: [], workbooks: [], inbox: [], copies: [], log: [], drafts: {}, research: emptyResearch() };
  }

  // Reads a workspace from storage or a backup file. Older or partial files are completed; unknown fields are dropped;
  // a file from a newer schema is refused rather than misread.
  function normaliseWorkspace(o) {
    if (!o || typeof o !== "object") return { ok: false, reason: "format" };
    if (o.format && o.format !== FORMATS.workspace) return { ok: false, reason: "format" };
    var major = parseInt(str(o.schemaVersion || "1.0").split(".")[0], 10);
    if (!(major >= 1)) return { ok: false, reason: "format" };
    if (major > 1) return { ok: false, reason: "newer" };
    var w = emptyWorkspace(o.kind, str(o.createdAt) || undefined);
    w.updatedAt = str(o.updatedAt) || w.createdAt;
    w.rev = Number.isInteger(o.rev) && o.rev >= 0 ? o.rev : 0;
    var s = obj(o.settings);
    w.settings = { perspective: oneOf(s.perspective, ["instructor", "student"], "instructor"), linguisticSuggestions: s.linguisticSuggestions !== false,
      showNames: bool(s.showNames), numericScores: bool(s.numericScores), retentionMonths: Number.isInteger(s.retentionMonths) && s.retentionMonths > 0 && s.retentionMonths <= 240 ? s.retentionMonths : 24,
      aiQuestionHelp: bool(s.aiQuestionHelp) };
    w.courses = arr(o.courses).filter(function (c) { return c && typeof c === "object"; }).map(normaliseCourse);
    w.activities = arr(o.activities).filter(function (a) { return a && typeof a === "object"; }).map(normaliseActivity);
    w.students = arr(o.students).filter(function (x) { return x && typeof x === "object"; }).map(normaliseStudent);
    w.workbooks = arr(o.workbooks).filter(function (x) { return x && typeof x === "object"; }).map(normaliseWorkbook);
    w.inbox = arr(o.inbox).filter(function (x) { return x && typeof x === "object"; }).map(function (x) {
      return { id: str(x.id) || newId("IN"), receivedAt: str(x.receivedAt), reason: str(x.reason), detail: txt(x.detail, 2000), fileName: txt(x.fileName, 300), payload: x.payload && typeof x.payload === "object" ? x.payload : null };
    });
    w.copies = arr(o.copies).filter(function (x) { return x && typeof x === "object"; }).map(function (x) {
      return { id: str(x.id), originalProjectId: str(x.originalProjectId), copyProjectId: str(x.copyProjectId), name: txt(x.name, 200), activityId: str(x.activityId), at: str(x.at) };
    });
    w.log = arr(o.log).filter(function (x) { return x && typeof x === "object"; }).slice(-500).map(function (x) { return { at: str(x.at), type: txt(x.type, 60), detail: txt(x.detail, 300) }; });
    w.research = normaliseResearch(o.research);
    // unsaved edits to an activity, kept so that a reload or a change of mode loses nothing
    Object.keys(obj(o.drafts)).forEach(function (k) { if (findActivity(w, k) && o.drafts[k] && typeof o.drafts[k] === "object") w.drafts[k] = normaliseActivity(o.drafts[k]); });
    return { ok: true, workspace: w };
  }

  function normaliseCourse(c) {
    return { id: str(c.id) || newId("CO"), code: txt(c.code, 40), title: txt(c.title, 200), term: txt(c.term, 60), archived: bool(c.archived), createdAt: str(c.createdAt) };
  }
  function normaliseStudent(x) {
    return { id: str(x.id) || newId("ST"), pseudonym: txt(x.pseudonym, 40) || "S-000", name: txt(x.name, 120), courseId: str(x.courseId), group: txt(x.group, 60),
      addedAt: str(x.addedAt), illustrative: bool(x.illustrative), withdrawn: bool(x.withdrawn) };
  }

  /* ---------- activities ---------- */
  var ACTIVITY_TEXT = ["title", "courseCode", "courseTitle", "instructor", "discipline", "level", "objectives", "description", "question", "aiPermitted", "aiProhibited",
    "accessibility", "criteria", "duration", "weighting", "submission", "independentRequirements", "reflectionRequirements", "instructorNotes", "keyConcepts", "suggestedPrompts", "limitations", "studentInstructions", "instructorInstructions",
    "workedExample", "sampleClaimHistory", "sampleDefenceQuestions", "assessmentGuidance", "caseRecord"];

  function blankActivity(at) {
    var a = { id: newId("TA"), version: 1, status: "draft", createdAt: at || new Date().toISOString(), updatedAt: "", courseId: "", library: "", illustrative: false, fromPackage: false,
      sources: { description: "", text: "" },
      components: {}, baseline: { instructions: "", timeLimitMinutes: 0, wordLimit: 0, questions: [] },
      rubric: null, transfer: { title: "", caseDescription: "", material: "", operation: "", criteria: [], instructorNotes: "" },
      defence: { formats: ["written"], instructions: "" }, history: [] };
    ACTIVITY_TEXT.forEach(function (k) { a[k] = ""; });
    COMPONENT_IDS.forEach(function (k) { a.components[k] = false; });
    return a;
  }

  function normaliseActivity(o) {
    var a = blankActivity(str(o.createdAt) || undefined);
    if (/^TA-[A-Z0-9-]+$/.test(str(o.id))) a.id = o.id;
    a.version = Number.isInteger(o.version) && o.version > 0 ? o.version : 1;
    a.status = oneOf(o.status, ["draft", "published", "archived"], "draft");
    a.updatedAt = str(o.updatedAt); a.courseId = str(o.courseId); a.library = txt(o.library, 40); a.illustrative = bool(o.illustrative); a.fromPackage = bool(o.fromPackage);
    ACTIVITY_TEXT.forEach(function (k) { a[k] = txt(o[k]); });
    var s = obj(o.sources); a.sources = { description: txt(s.description, 4000), text: txt(s.text) };
    var c = obj(o.components); COMPONENT_IDS.forEach(function (k) { a.components[k] = bool(c[k]); });
    var b = obj(o.baseline);
    a.baseline = { instructions: txt(b.instructions, 4000), timeLimitMinutes: posInt(b.timeLimitMinutes, 600), wordLimit: posInt(b.wordLimit, 20000),
      questions: arr(b.questions).filter(function (q) { return q && typeof q.text === "string"; }).map(function (q, i) {
        return { id: /^BQ-\d+$/.test(str(q.id)) ? q.id : "BQ-" + String(i + 1).padStart(2, "0"), type: oneOf(q.type, BASELINE_TYPE_IDS, "short"), text: txt(q.text, 4000), wordLimit: posInt(q.wordLimit, 20000) };
      }) };
    a.rubric = o.rubric && typeof o.rubric === "object" ? normaliseRubric(o.rubric) : null;
    var t = obj(o.transfer);
    a.transfer = { title: txt(t.title, 300), caseDescription: txt(t.caseDescription), material: txt(t.material), operation: txt(t.operation, 2000), instructorNotes: txt(t.instructorNotes),
      criteria: arr(t.criteria).filter(function (x) { return x && typeof x.text === "string"; }).map(function (x, i) { return { id: str(x.id) || "TC-" + (i + 1), text: txt(x.text, 2000) }; }) };
    var d = obj(o.defence);
    a.defence = { formats: arr(d.formats).filter(function (f) { return DEFENCE_FORMATS[f]; }), instructions: txt(d.instructions, 4000) };
    if (!a.defence.formats.length) a.defence.formats = ["written"];
    a.history = arr(o.history).filter(function (h) { return h && typeof h === "object"; }).slice(-50).map(function (h) {
      return { version: Number.isInteger(h.version) ? h.version : 0, at: str(h.at), note: txt(h.note, 500), snapshot: h.snapshot && typeof h.snapshot === "object" ? h.snapshot : null };
    });
    return a;
  }
  function posInt(v, max) { var n = parseInt(v, 10); return Number.isFinite(n) && n > 0 ? Math.min(n, max) : 0; }

  // The rubric is stored as data so that an instructor can change it; the defaults are in teaching-analysis.js.
  function normaliseRubric(r) {
    var dims = arr(r.dimensions).filter(function (d) { return d && typeof d.name === "string" && d.name.trim(); }).slice(0, 12).map(function (d, i) {
      var desc = obj(d.descriptors), out = {};
      ["1", "2", "3", "4"].forEach(function (k) { out[k] = txt(desc[k], 2000); });
      return { id: /^[a-z][a-z0-9_]{1,40}$/.test(str(d.id)) ? d.id : "dim_" + (i + 1), name: txt(d.name, 120), definition: txt(d.definition, 2000),
        questions: arr(d.questions).map(function (x) { return txt(x, 600); }).filter(Boolean).slice(0, 12),
        indicators: arr(d.indicators).map(function (x) { return txt(x, 600); }).filter(Boolean).slice(0, 12),
        examples: arr(d.examples).map(function (x) { return txt(x, 1000); }).filter(Boolean).slice(0, 8),
        counterexamples: arr(d.counterexamples).map(function (x) { return txt(x, 1000); }).filter(Boolean).slice(0, 8),
        evidenceRequirements: txt(d.evidenceRequirements, 2000), instructorNotes: txt(d.instructorNotes, 2000), descriptors: out,
        weight: typeof d.weight === "number" && d.weight >= 0 && d.weight <= 100 ? d.weight : 1, enabled: d.enabled !== false };
    });
    return { version: txt(r.version, 20) || "1.0", name: txt(r.name, 200) || "Five-dimensional educational framework", useScores: bool(r.useScores), dimensions: dims };
  }

  function addActivity(ws, fields, at) {
    var a = normaliseActivity(Object.assign({}, fields || {}, { id: undefined, createdAt: at }));
    if (fields && /^TA-[A-Z0-9-]+$/.test(str(fields.id)) && !findActivity(ws, fields.id)) a.id = fields.id;
    ws.activities.push(a);
    note(ws, "activity_created", a.id, at);
    return a;
  }
  function findActivity(ws, id) { return ws.activities.filter(function (a) { return a.id === id; })[0] || null; }

  // Every saved change to an activity's content makes a new version; the earlier content is kept in the history.
  function updateActivity(ws, id, changes, noteText, at) {
    var a = findActivity(ws, id);
    if (!a) return { ok: false, reason: "missing" };
    var before = snapshotActivity(a), next = normaliseActivity(Object.assign(clone(a), changes || {}, { id: a.id, history: a.history }));
    if (canonical(snapshotActivity(next)) === canonical(before)) return { ok: true, changed: false, activity: a };
    next.history = a.history.concat([{ version: a.version, at: at || new Date().toISOString(), note: txt(noteText, 500) || "Edited", snapshot: before }]).slice(-50);
    next.version = a.version + 1;
    next.updatedAt = at || new Date().toISOString();
    ws.activities[ws.activities.indexOf(a)] = next;
    return { ok: true, changed: true, activity: next };
  }
  function snapshotActivity(a) { var s = clone(a); delete s.history; delete s.version; delete s.updatedAt; return s; }

  function duplicateActivity(ws, id, at) {
    var a = findActivity(ws, id);
    if (!a) return null;
    var c = clone(a);
    c.id = undefined; c.title = (a.title || "Untitled activity") + " (copy)"; c.status = "draft"; c.version = 1; c.history = []; c.library = a.library; c.fromPackage = false;
    return addActivity(ws, c, at);
  }
  function setArchived(ws, id, archived) {
    var a = findActivity(ws, id);
    if (!a) return false;
    a.status = archived ? "archived" : "draft";
    return true;
  }
  function removeActivity(ws, id) {
    var a = findActivity(ws, id);
    if (!a) return { ok: false, reason: "missing" };
    var wbs = ws.workbooks.filter(function (w) { return w.activityId === id; });
    ws.activities = ws.activities.filter(function (x) { return x !== a; });
    ws.workbooks = ws.workbooks.filter(function (w) { return w.activityId !== id; });
    return { ok: true, removedWorkbooks: wbs.length };
  }

  /* ---------- students and courses ---------- */
  function addCourse(ws, f, at) { var c = normaliseCourse(Object.assign({}, f, { id: undefined, createdAt: at || new Date().toISOString() })); ws.courses.push(c); return c; }
  function nextPseudonym(ws) {
    var max = 0;
    ws.students.forEach(function (s) { var m = /^S-(\d+)$/.exec(s.pseudonym); if (m) max = Math.max(max, parseInt(m[1], 10)); });
    return "S-" + String(max + 1).padStart(3, "0");
  }
  function addStudent(ws, f, at) {
    var s = normaliseStudent(Object.assign({}, f, { id: undefined, addedAt: at || new Date().toISOString() }));
    if (!f || !str(f.pseudonym).trim()) s.pseudonym = nextPseudonym(ws);
    var clash = ws.students.filter(function (x) { return x.pseudonym.toLowerCase() === s.pseudonym.toLowerCase() && x.courseId === s.courseId; })[0];
    if (clash) return { ok: false, reason: "duplicate", existing: clash };
    ws.students.push(s);
    return { ok: true, student: s };
  }

  // A CSV roster: a header row, then one student per row. Recognised columns: identifier (or pseudonym, id), name, group.
  // Only these columns are read: an e-mail address or any other column in the file is ignored and never stored.
  function parseCsv(text) {
    var rows = [], row = [], cell = "", q = false, s = str(text).replace(/^﻿/, "");
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (q) { if (ch === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
      else if (ch === '"') q = true;
      else if (ch === ",") { row.push(cell); cell = ""; }
      else if (ch === "\n" || ch === "\r") { if (ch === "\r" && s[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
      else cell += ch;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return c.trim(); }); });
  }
  function importRoster(ws, csvText, courseId, at) {
    var rows = parseCsv(csvText), out = { added: [], duplicates: [], ignoredColumns: [], errors: [] };
    if (!rows.length) { out.errors.push("The file has no rows."); return out; }
    var head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    var idCol = head.findIndex(function (h) { return /^(identifier|pseudonym|id|student id|student_id|code)$/.test(h); });
    var nameCol = head.findIndex(function (h) { return /^(name|student name|full name|display name)$/.test(h); });
    var groupCol = head.findIndex(function (h) { return /^(group|section|seminar)$/.test(h); });
    if (idCol === -1 && nameCol === -1) { out.errors.push("The first row must name an identifier column (identifier, pseudonym or id) or a name column."); return out; }
    head.forEach(function (h, i) { if (i !== idCol && i !== nameCol && i !== groupCol && h) out.ignoredColumns.push(rows[0][i].trim()); });
    rows.slice(1).forEach(function (r, n) {
      var id = idCol === -1 ? "" : str(r[idCol]).trim(), name = nameCol === -1 ? "" : str(r[nameCol]).trim();
      if (!id && !name) return;
      if (id && !/^[\p{L}\p{N}][\p{L}\p{N}_.\- ]{0,38}$/u.test(id)) { out.errors.push("Row " + (n + 2) + ": the identifier “" + id.slice(0, 40) + "” was not accepted."); return; }
      var res = addStudent(ws, { pseudonym: id, name: name.slice(0, 120), group: groupCol === -1 ? "" : str(r[groupCol]).trim().slice(0, 60), courseId: courseId }, at);
      if (res.ok) out.added.push(res.student); else out.duplicates.push(id || name);
    });
    return out;
  }

  /* ---------- workbooks ---------- */
  function blankWorkbook(activityId, studentId, at) {
    var t = at || new Date().toISOString();
    return { id: newId("WB"), activityId: str(activityId), activityVersion: 1, studentId: str(studentId), createdAt: t, updatedAt: t, illustrative: false,
      baseline: { startedAt: "", draft: { answers: {}, savedAt: "" }, submissions: [], reopened: [], open: true,
        conditions: { mode: "not_recorded", declaredBy: "", note: "", at: "" }, accommodation: { extraTimeMinutes: 0, format: "", note: "" } },
      prompts: [], conversation: null, claims: {}, extraClaims: [], selectedClaims: [], defenceClaims: [],
      annotations: { suggested: false, items: [] }, reflection: { text: "", at: "" },
      defence: { questions: [], released: false, releasedAt: "", format: "written", alternativeNote: "", responses: {}, instructorRecords: [], history: [] },
      transfer: { response: "", oralRecord: "", submittedAt: "", assessment: { criteria: {}, comparison: "", feedback: "" } },
      judgements: { baseline: {}, expressed: {}, defence: {}, transfer: {} },
      feedback: { text: "", released: false, at: "" }, instructorNotes: "", grade: "", submissionHistory: [], imported: [] };
  }

  function normaliseWorkbook(o) {
    var w = blankWorkbook(o.activityId, o.studentId, str(o.createdAt) || undefined);
    if (/^WB-[A-Z0-9-]+$/.test(str(o.id))) w.id = o.id;
    w.activityVersion = Number.isInteger(o.activityVersion) ? o.activityVersion : 1;
    w.updatedAt = str(o.updatedAt) || w.createdAt; w.illustrative = bool(o.illustrative);
    var b = obj(o.baseline), d = obj(b.draft), cnd = obj(b.conditions), acc = obj(b.accommodation);
    w.baseline = { startedAt: str(b.startedAt), open: b.open !== false,
      draft: { answers: textMap(d.answers), savedAt: str(d.savedAt) },
      submissions: arr(b.submissions).filter(function (s) { return s && typeof s === "object"; }).map(function (s, i) {
        return { n: Number.isInteger(s.n) ? s.n : i + 1, at: str(s.at), kind: oneOf(s.kind, ["original", "revision"], i === 0 ? "original" : "revision"), answers: textMap(s.answers),
          words: Number.isInteger(s.words) ? s.words : 0, reason: txt(s.reason, 2000), by: oneOf(s.by, ["student", "instructor"], "student"), fingerprint: str(s.fingerprint) };
      }),
      reopened: arr(b.reopened).filter(function (r) { return r && typeof r === "object"; }).map(function (r) { return { at: str(r.at), reason: txt(r.reason, 1000), by: "instructor" }; }),
      conditions: { mode: oneOf(cnd.mode, Object.keys(CONDITIONS), "not_recorded"), declaredBy: oneOf(cnd.declaredBy, ["instructor", "student", ""], ""), note: txt(cnd.note, 2000), at: str(cnd.at) },
      accommodation: { extraTimeMinutes: posInt(acc.extraTimeMinutes, 600), format: txt(acc.format, 200), note: txt(acc.note, 2000) } };
    w.prompts = arr(o.prompts).filter(function (p) { return p && typeof p === "object"; }).map(normalisePrompt);
    var cv = obj(o.conversation);
    w.conversation = cv.snapshot && typeof cv.snapshot === "object" ? { snapshot: cv.snapshot, source: normaliseSource(cv.source) } : null;
    w.claims = {};
    Object.keys(obj(o.claims)).forEach(function (k) { if (/^(CL|EC)-\d{3,}$/.test(k)) w.claims[k] = normaliseOverlay(o.claims[k], k); });
    w.extraClaims = arr(o.extraClaims).filter(function (c) { return c && typeof c.text === "string" && /^EC-\d{3,}$/.test(str(c.id)); }).map(function (c) {
      return { id: c.id, text: txt(c.text, 4000), turn_id: str(c.turn_id) || null, sources: txt(c.sources, 1000), at: str(c.at), recordedBy: oneOf(c.recordedBy, ["student", "instructor"], "student") };
    });
    w.defenceClaims = arr(o.defenceClaims).filter(function (c) { return c && typeof c === "object"; }).map(function (c) { return { id: str(c.id), text: txt(c.text, 4000) }; });
    w.selectedClaims = arr(o.selectedClaims).map(str).filter(function (k) { return /^(CL|EC)-\d{3,}$/.test(k); });
    var an = obj(o.annotations);
    w.annotations = { suggested: bool(an.suggested), items: arr(an.items).filter(function (x) { return x && typeof x === "object" && Number.isInteger(x.start) && Number.isInteger(x.end) && x.end > x.start; }).map(function (x) {
      return { id: str(x.id), turn_id: str(x.turn_id), promptId: str(x.promptId), start: x.start, end: x.end, text: txt(x.text, 2000), category: str(x.category), origin: oneOf(x.origin, ["rule", "manual"], "manual"),
        rule: txt(x.rule, 120), status: oneOf(x.status, ["candidate", "accepted", "rejected", "edited", "manual"], "candidate"), confirmed: bool(x.confirmed), note: txt(x.note, 1000) };
    }) };
    var rf = obj(o.reflection); w.reflection = { text: txt(rf.text), at: str(rf.at) };
    var df = obj(o.defence);
    w.defence = { questions: arr(df.questions).filter(function (q) { return q && typeof q.text === "string"; }).map(normaliseQuestion),
      released: bool(df.released), releasedAt: str(df.releasedAt), format: oneOf(df.format, Object.keys(DEFENCE_FORMATS), "written"), alternativeNote: txt(df.alternativeNote, 2000),
      responses: {}, instructorRecords: arr(df.instructorRecords).filter(function (x) { return x && typeof x.text === "string"; }).map(function (x) { return { at: str(x.at), text: txt(x.text, 4000), questionId: str(x.questionId) }; }),
      history: arr(df.history).filter(function (x) { return x && typeof x === "object"; }).slice(-200).map(function (x) { return { at: str(x.at), event: txt(x.event, 200), detail: txt(x.detail, 2000) }; }) };
    Object.keys(obj(df.responses)).forEach(function (k) {
      var r = obj(df.responses[k]);
      w.defence.responses[k] = { text: txt(r.text), at: str(r.at), mode: oneOf(r.mode, Object.keys(DEFENCE_FORMATS), "written"), recordedBy: oneOf(r.recordedBy, ["student", "instructor"], "student"),
        followUps: arr(r.followUps).filter(function (f) { return f && typeof f === "object"; }).map(function (f) { return { q: txt(f.q, 2000), a: txt(f.a), at: str(f.at) }; }) };
    });
    var tr = obj(o.transfer), ta = obj(tr.assessment);
    w.transfer = { response: txt(tr.response), oralRecord: txt(tr.oralRecord), submittedAt: str(tr.submittedAt),
      assessment: { criteria: {}, comparison: txt(ta.comparison), feedback: txt(ta.feedback) } };
    Object.keys(obj(ta.criteria)).forEach(function (k) { var c = obj(ta.criteria[k]); w.transfer.assessment.criteria[k] = { level: levelOf(c.level), note: txt(c.note, 2000) }; });
    var j = obj(o.judgements);
    ["baseline", "expressed", "defence", "transfer"].forEach(function (src) {
      w.judgements[src] = {};
      Object.keys(obj(j[src])).forEach(function (dim) { var x = normaliseJudgement(j[src][dim]); if (x) w.judgements[src][dim] = x; });
    });
    var fb = obj(o.feedback); w.feedback = { text: txt(fb.text), released: bool(fb.released), at: str(fb.at) };
    w.instructorNotes = txt(o.instructorNotes); w.grade = txt(o.grade, 60);
    w.submissionHistory = arr(o.submissionHistory).filter(function (x) { return x && typeof x === "object"; }).slice(-50);
    w.imported = arr(o.imported).filter(function (x) { return x && typeof x === "object"; }).slice(-100).map(function (x) { return { at: str(x.at), part: str(x.part), fingerprint: str(x.fingerprint), fileName: txt(x.fileName, 300) }; });
    return w;
  }
  function textMap(m) { var out = {}; Object.keys(obj(m)).forEach(function (k) { if (/^[A-Za-z0-9_-]{1,40}$/.test(k)) out[k] = txt(m[k]); }); return out; }
  function normaliseSource(s) {
    s = obj(s);
    return { kind: oneOf(s.kind, ["project", "record_file", "transcript", "demo", "library"], "record_file"), projectId: str(s.projectId), conversationId: str(s.conversationId), sessionId: str(s.sessionId),
      copiedAt: str(s.copiedAt), fileName: txt(s.fileName, 300), turns: Number.isInteger(s.turns) ? s.turns : 0, note: txt(s.note, 1000) };
  }

  /* ---------- levels and judgements ---------- */
  // 0 to 4, or "na" (not assessed). 0 means insufficient evidence, never an absence of competence.
  function levelOf(v) {
    if (v === "na" || v === null || v === undefined || v === "") return v === "na" ? "na" : "";
    var n = typeof v === "number" ? v : parseInt(v, 10);
    return Number.isInteger(n) && n >= 0 && n <= 4 ? n : "";
  }
  function normaliseJudgement(x) {
    x = obj(x);
    var level = levelOf(x.level);
    if (level === "") return null;
    return { level: level, rationale: txt(x.rationale, 4000), evidence: txt(x.evidence, 4000), at: str(x.at), by: "instructor", assessor: txt(x.assessor, 80),
      history: arr(x.history).filter(function (h) { return h && typeof h === "object"; }).slice(-50).map(function (h) { return { level: levelOf(h.level), rationale: txt(h.rationale, 4000), at: str(h.at) }; }) };
  }
  // Only an instructor's explicit action records a judgement. An earlier judgement is kept in its history.
  function setJudgement(wb, source, dim, level, rationale, evidence, at, assessor) {
    if (!wb.judgements[source]) return { ok: false, reason: "source" };
    var lv = levelOf(level);
    if (lv === "") { delete wb.judgements[source][dim]; return { ok: true, cleared: true }; }
    var prev = wb.judgements[source][dim], t = at || new Date().toISOString();
    var history = prev ? prev.history.concat([{ level: prev.level, rationale: prev.rationale, at: prev.at }]) : [];
    wb.judgements[source][dim] = { level: lv, rationale: txt(rationale, 4000), evidence: txt(evidence, 4000), at: t, by: "instructor", assessor: txt(assessor, 80), history: history.slice(-50) };
    return { ok: true };
  }

  /* ---------- the independent baseline ---------- */
  function saveBaselineDraft(wb, answers, at) {
    if (!wb.baseline.open) return { ok: false, reason: "closed" };
    var t = at || new Date().toISOString();
    if (!wb.baseline.startedAt) wb.baseline.startedAt = t;
    wb.baseline.draft = { answers: textMap(answers), savedAt: t };
    return { ok: true };
  }
  function totalWords(answers) { return Object.keys(answers).reduce(function (n, k) { return n + words(answers[k]); }, 0); }
  // The first submission is the original snapshot. It is never changed. Later submissions are documented revisions.
  function submitBaseline(wb, answers, opts, at) {
    opts = opts || {};
    if (!wb.baseline.open) return { ok: false, reason: "closed" };
    var a = textMap(answers || wb.baseline.draft.answers);
    if (!Object.keys(a).some(function (k) { return a[k].trim(); })) return { ok: false, reason: "empty" };
    var isRevision = wb.baseline.submissions.length > 0;
    if (isRevision && !str(opts.reason).trim()) return { ok: false, reason: "reason" };
    var t = at || new Date().toISOString();
    var s = { n: wb.baseline.submissions.length + 1, at: t, kind: isRevision ? "revision" : "original", answers: a, words: totalWords(a), reason: txt(opts.reason, 2000),
      by: opts.by === "instructor" ? "instructor" : "student", fingerprint: fingerprint(a) };
    wb.baseline.submissions.push(s);
    wb.baseline.open = false;
    wb.baseline.draft = { answers: clone(a), savedAt: t };
    return { ok: true, submission: s };
  }
  function reopenBaseline(wb, reason, at) {
    if (wb.baseline.open) return { ok: false, reason: "open" };
    if (!str(reason).trim()) return { ok: false, reason: "reason" };
    wb.baseline.reopened.push({ at: at || new Date().toISOString(), reason: txt(reason, 1000), by: "instructor" });
    wb.baseline.open = true;
    return { ok: true };
  }
  function baselineOriginal(wb) { return wb.baseline.submissions.filter(function (s) { return s.kind === "original"; })[0] || null; }
  function baselineCurrent(wb) { var s = wb.baseline.submissions; return s.length ? s[s.length - 1] : null; }
  // Time allowed, with any accommodation. The Lab only reports the time; it does not stop a student writing.
  function timeAllowed(activity, wb) {
    var base = activity && activity.baseline ? activity.baseline.timeLimitMinutes : 0;
    if (!base) return 0;
    return base + (wb && wb.baseline.accommodation ? wb.baseline.accommodation.extraTimeMinutes : 0);
  }

  /* ---------- prompt authorship ---------- */
  function normalisePrompt(p) {
    var a = obj(p.authorship);
    return { id: /^PR-\d{2,}$/.test(str(p.id)) ? p.id : "PR-01", turnRef: str(p.turnRef), label: txt(p.label, 200), finalText: txt(p.finalText),
      authorship: { category: oneOf(a.category, AUTHORSHIP_IDS, "unestablished"), otherText: txt(a.otherText, 1000), declaredAt: str(a.declaredAt), declaredBy: oneOf(a.declaredBy, ["student", "instructor", ""], "") },
      intention: txt(p.intention, 4000), initialWording: txt(p.initialWording), aiWording: txt(p.aiWording), modifications: txt(p.modifications, 4000), reason: txt(p.reason, 4000),
      adaptedFrom: txt(p.adaptedFrom, 1000), aiSystem: txt(p.aiSystem, 300), copied: oneOf(p.copied, YES_NO, "unknown"), agrees: oneOf(p.agrees, Object.keys(AGREEMENT), "unsure"),
      retained: txt(p.retained, 4000), rejected: txt(p.rejected, 4000),
      stages: arr(p.stages).filter(function (s) { return s && typeof s.text === "string"; }).slice(0, 30).map(function (s, i) {
        return { id: str(s.id) || "ST-" + (i + 1), kind: oneOf(s.kind, STAGE_IDS, "other"), text: txt(s.text), at: str(s.at), provenance: oneOf(s.provenance, PROVENANCE_IDS, "student_declaration"),
          aiSystem: txt(s.aiSystem, 300), note: txt(s.note, 2000) };
      }),
      instructorObservation: txt(p.instructorObservation, 4000) };
  }
  function addPrompt(wb, fields) {
    var p = normalisePrompt(Object.assign({}, fields || {}, { id: nextCode(wb.prompts, "PR", 2) }));
    if (!fields || !fields.authorship) p.authorship.category = "unestablished";
    wb.prompts.push(p);
    return p;
  }
  // Separates what each statement rests on, so that a declaration is never shown as documented evidence.
  function provenanceOf(prompt, wb) {
    var out = [];
    if (prompt.authorship.category !== "unestablished" && prompt.authorship.declaredBy !== "instructor") out.push({ label: PROVENANCE.student_declaration, what: "Authorship category: " + authorshipLabel(prompt.authorship.category) });
    if (prompt.authorship.category !== "unestablished" && prompt.authorship.declaredBy === "instructor") out.push({ label: PROVENANCE.instructor_observation, what: "Authorship category recorded by the instructor: " + authorshipLabel(prompt.authorship.category) });
    if (prompt.authorship.category === "unestablished") out.push({ label: PROVENANCE.unestablished, what: "How this prompt was produced has not been established. This is not a finding about the student." });
    prompt.stages.forEach(function (s) { out.push({ label: PROVENANCE[s.provenance], what: STAGE_KINDS[s.kind] + (s.at ? " (" + s.at.slice(0, 16).replace("T", " ") + ")" : "") }); });
    if (prompt.turnRef && wb && wb.conversation) out.push({ label: PROVENANCE.imported_evidence, what: "The final wording appears as turn " + prompt.turnRef + " of the imported conversation." });
    if (prompt.instructorObservation) out.push({ label: PROVENANCE.instructor_observation, what: prompt.instructorObservation });
    return out;
  }
  function authorshipLabel(id) { var a = AUTHORSHIP.filter(function (x) { return x.id === id; })[0]; return a ? a.label : id; }

  /* ---------- claim overlays ---------- */
  var OVERLAY_FIELDS = ["originalWording", "originalTurn", "originatingSource", "supporting", "contradictory", "challenges", "assumptions", "wordingChanges", "scopeChanges",
    "qualifications", "retractions", "unresolved", "studentDecisions", "finalPosition"];
  var JUSTIFY = { accepted: "Why the claim was accepted", rejected: "Why the claim was rejected", qualified: "Why the claim was qualified",
    insufficient: "Why the available evidence remains insufficient", wouldChange: "What additional evidence would change the conclusion" };
  function normaliseOverlay(o, id) {
    o = obj(o);
    var out = { claimId: id, decision: oneOf(o.decision, ["", "accepted", "rejected", "qualified", "insufficient"], ""), justification: {}, instructorObservations: txt(o.instructorObservations), updatedAt: str(o.updatedAt) };
    OVERLAY_FIELDS.forEach(function (k) { out[k] = txt(o[k], 8000); });
    var j = obj(o.justification); Object.keys(JUSTIFY).forEach(function (k) { out.justification[k] = txt(j[k], 8000); });
    return out;
  }
  function overlayFor(wb, claimId) { if (!wb.claims[claimId]) wb.claims[claimId] = normaliseOverlay({}, claimId); return wb.claims[claimId]; }

  /* ---------- defence questions ---------- */
  function normaliseQuestion(q, i) {
    return { id: /^DQ-\d{2,}$/.test(str(q.id)) ? q.id : "DQ-" + String((i || 0) + 1).padStart(2, "0"), category: oneOf(q.category, ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"], "A"),
      text: txt(q.text, 4000), proposedText: txt(q.proposedText, 4000), claimId: str(q.claimId), turns: arr(q.turns).map(str).slice(0, 20), operation: txt(q.operation, 300), dimension: str(q.dimension),
      proposalReason: txt(q.proposalReason || q.reason, 2000), expected: txt(q.expected, 4000), guidance: txt(q.guidance, 4000), status: oneOf(q.status, ["proposed", "approved", "rejected"], "proposed"),
      origin: oneOf(q.origin, ["template", "instructor", "ai_assisted"], "template"), template: txt(q.template, 60), order: Number.isInteger(q.order) ? q.order : (i || 0), edited: bool(q.edited) };
  }

  /* ---------- student-facing files ---------- */
  // Built by listing what a student may see, never by removing what they may not. assertStudentSafe() checks the result.
  function studentActivity(a) {
    var r = a.rubric ? { version: a.rubric.version, name: a.rubric.name, dimensions: a.rubric.dimensions.filter(function (d) { return d.enabled; }).map(function (d) {
      return { id: d.id, name: d.name, definition: d.definition, questions: d.questions.slice(), indicators: d.indicators.slice(), descriptors: clone(d.descriptors) };
    }) } : null;
    var out = { id: a.id, version: a.version, title: a.title, courseCode: a.courseCode, courseTitle: a.courseTitle, instructor: a.instructor, discipline: a.discipline, level: a.level,
      objectives: a.objectives, description: a.description, question: a.question, sources: clone(a.sources), aiPermitted: a.aiPermitted, aiProhibited: a.aiProhibited,
      accessibility: a.accessibility, criteria: a.criteria, duration: a.duration, weighting: a.weighting, submission: a.submission, independentRequirements: a.independentRequirements,
      reflectionRequirements: a.reflectionRequirements, keyConcepts: a.keyConcepts, studentInstructions: a.studentInstructions, suggestedPrompts: a.suggestedPrompts, workedExample: a.workedExample, limitations: a.limitations,
      components: clone(a.components), baseline: { instructions: a.baseline.instructions, timeLimitMinutes: a.baseline.timeLimitMinutes, wordLimit: a.baseline.wordLimit,
        questions: a.baseline.questions.map(function (q) { return { id: q.id, type: q.type, text: q.text, wordLimit: q.wordLimit }; }) },
      defence: { formats: a.defence.formats.slice(), instructions: a.defence.instructions }, rubric: r, illustrative: a.illustrative, library: a.library };
    return out;
  }
  function activityPackage(a, labVersion, at) {
    var p = { format: FORMATS.activityPackage, schemaVersion: SCHEMA_VERSION, labVersion: str(labVersion), exportedAt: at || new Date().toISOString(), audience: "student",
      notice: "Student activity package. It contains no instructor notes, assessment guidance or answers.", activity: studentActivity(a) };
    assertStudentSafe(p);
    return p;
  }
  // The whole activity, for the instructor's own records or a colleague. Marked as instructor material.
  function activityFile(a, labVersion, at) {
    return { format: FORMATS.activity, schemaVersion: SCHEMA_VERSION, labVersion: str(labVersion), exportedAt: at || new Date().toISOString(), audience: "instructor",
      notice: "Instructor file: contains instructor notes and assessment guidance. Do not give it to students; export a student activity package instead.", activity: clone(a) };
  }

  // Throws if a student-facing object carries instructor-only material. Used on every student-facing export.
  function findInstructorOnly(o, path) {
    var hits = [];
    (function walk(v, p) {
      if (Array.isArray(v)) { v.forEach(function (x, i) { walk(x, p + "[" + i + "]"); }); return; }
      if (!v || typeof v !== "object") return;
      Object.keys(v).forEach(function (k) {
        if (INSTRUCTOR_ONLY.indexOf(k) !== -1) hits.push(p + "." + k);
        walk(v[k], p + "." + k);
      });
    })(o, path || "file");
    return hits;
  }
  function assertStudentSafe(o) {
    var hits = findInstructorOnly(o);
    if (hits.length) throw new Error("A student-facing file would contain instructor-only material: " + hits.slice(0, 5).join(", "));
    return true;
  }

  // The student's own work, as returned to the instructor. Nothing the instructor wrote is included.
  function studentWork(wb, part) {
    var o = { baseline: { startedAt: wb.baseline.startedAt, draft: clone(wb.baseline.draft), submissions: clone(wb.baseline.submissions),
        conditions: wb.baseline.conditions.declaredBy === "student" ? clone(wb.baseline.conditions) : null },
      prompts: wb.prompts.map(function (p) { var c = clone(p); delete c.instructorObservation; return c; }),
      conversation: wb.conversation ? clone(wb.conversation) : null,
      claims: {}, extraClaims: clone(wb.extraClaims.filter(function (c) { return c.recordedBy === "student"; })),
      annotations: { suggested: wb.annotations.suggested, items: clone(wb.annotations.items.filter(function (x) { return x.origin === "manual" || x.status !== "candidate"; })).map(function (x) { delete x.confirmed; return x; }) },
      reflection: clone(wb.reflection),
      defence: { responses: clone(wb.defence.responses) },
      transfer: { response: wb.transfer.response, submittedAt: wb.transfer.submittedAt } };
    Object.keys(wb.claims).forEach(function (k) { var c = clone(wb.claims[k]); delete c.instructorObservations; o.claims[k] = c; });
    Object.keys(o.defence.responses).forEach(function (k) { if (o.defence.responses[k].recordedBy === "instructor") delete o.defence.responses[k]; });
    if (part === "defence") return { defence: o.defence, transfer: o.transfer };
    return o;
  }
  function submissionFile(wb, activity, student, part, labVersion, at) {
    var work = studentWork(wb, part);
    var f = { format: FORMATS.submission, schemaVersion: SCHEMA_VERSION, labVersion: str(labVersion), exportedAt: at || new Date().toISOString(), part: part === "defence" ? "defence" : "workbook",
      activityId: activity.id, activityVersion: activity.version, activityTitle: activity.title,
      student: { identifier: str(student && student.pseudonym), name: str(student && student.name) },
      notice: "Student submission. The completion conditions recorded here are the student's own account; the Lab cannot establish whether external AI assistance was used.",
      work: work, fingerprint: fingerprint(work) };
    assertStudentSafe(f);
    return f;
  }

  // Questions the instructor has approved and released, for one student. No guidance, expected answers or reasons.
  function defencePackage(ws, wb, labVersion, at) {
    var a = findActivity(ws, wb.activityId), s = ws.students.filter(function (x) { return x.id === wb.studentId; })[0];
    if (!wb.defence.released) return { ok: false, reason: "not_released" };
    var qs = wb.defence.questions.filter(function (q) { return q.status === "approved"; }).sort(function (x, y) { return x.order - y.order; });
    if (!qs.length) return { ok: false, reason: "none_approved" };
    var claimText = function (id) {
      var c = wb.conversation && arr(wb.conversation.snapshot.claims).filter(function (x) { return x.id === id; })[0];
      var e = wb.extraClaims.filter(function (x) { return x.id === id; })[0];
      var ov = wb.claims[id];
      return (ov && ov.finalPosition) || (c && (c.aiLater || c.text)) || (e && e.text) || "";
    };
    var claimIds = qs.map(function (q) { return q.claimId; }).filter(function (v, i, l) { return v && l.indexOf(v) === i; });
    var f = { format: FORMATS.defencePackage, schemaVersion: SCHEMA_VERSION, labVersion: str(labVersion), exportedAt: at || new Date().toISOString(), audience: "student",
      activityId: a ? a.id : wb.activityId, activityTitle: a ? a.title : "", student: { identifier: s ? s.pseudonym : "" },
      defenceFormat: wb.defence.format, alternativeNote: wb.defence.alternativeNote, instructions: a ? a.defence.instructions : "",
      claims: claimIds.map(function (id) { return { id: id, text: claimText(id) }; }),
      questions: qs.map(function (q, i) { return { id: q.id, number: i + 1, category: q.category, text: q.text, claimId: q.claimId }; }),
      transfer: a && a.components.transfer && a.transfer.material ? { title: a.transfer.title, caseDescription: a.transfer.caseDescription, material: a.transfer.material,
        criteria: a.transfer.criteria.map(function (c) { return { id: c.id, text: c.text }; }) } : null };
    assertStudentSafe(f);
    return { ok: true, file: f };
  }

  /* ---------- reading files from outside ---------- */
  function parseJsonFile(text) {
    if (typeof text !== "string") return { ok: false, reason: "unreadable" };
    if (text.length > MAX_FILE) return { ok: false, reason: "too_large" };
    try { return { ok: true, value: JSON.parse(text.replace(/^﻿/, "")) }; } catch (e) { return { ok: false, reason: "not_json" }; }
  }
  function kindOf(o) {
    if (!o || typeof o !== "object") return "";
    var keys = Object.keys(FORMATS);
    for (var i = 0; i < keys.length; i++) if (o.format === FORMATS[keys[i]]) return keys[i];
    if (o.format === "spl-research-session-record") return "researchRecord";
    if (o.format === "scholarly-prompt-lab-project") return "researchProject";
    return "";
  }
  function checkVersion(o) {
    var major = parseInt(str(o.schemaVersion || "1.0").split(".")[0], 10);
    if (!(major >= 1)) return "format";
    if (major > 1) return "newer";
    return "";
  }
  // An activity package or instructor activity file becomes an activity in this workspace. An existing activity with the
  // same identifier is never replaced: a newer version is kept beside it as a separate copy.
  function importActivity(ws, o, at) {
    var k = kindOf(o);
    if (k !== "activityPackage" && k !== "activity") return { ok: false, reason: "format" };
    var v = checkVersion(o); if (v) return { ok: false, reason: v };
    if (!o.activity || typeof o.activity !== "object" || typeof o.activity.title !== "string") return { ok: false, reason: "format" };
    var existing = findActivity(ws, o.activity.id);
    var a = normaliseActivity(o.activity);
    a.fromPackage = k === "activityPackage";
    if (existing && canonical(snapshotActivity(existing)) === canonical(snapshotActivity(Object.assign(clone(a), { fromPackage: existing.fromPackage })))) return { ok: true, duplicate: true, activity: existing };
    if (existing) { a.id = newId("TA"); a.title = a.title + " (imported " + (at || new Date().toISOString()).slice(0, 10) + ")"; }
    ws.activities.push(a);
    note(ws, "activity_imported", a.id, at);
    return { ok: true, activity: a, keptBeside: existing ? existing.id : "" };
  }

  // A student's submission joins the instructor's records. Rules:
  // - the activity must be known; the student must match one roster entry, otherwise the file waits in the inbox;
  // - an identical file is recognised and not added twice;
  // - a different file is a revision: the earlier state is kept in submissionHistory, and baseline snapshots are only ever added;
  // - fields the instructor owns (questions, judgements, notes, feedback) are never touched by an import.
  function importSubmission(ws, o, fileName, at) {
    var t = at || new Date().toISOString();
    if (kindOf(o) !== "submission") return { ok: false, reason: "format" };
    var v = checkVersion(o); if (v) return { ok: false, reason: v };
    if (!o.work || typeof o.work !== "object" || typeof o.activityId !== "string") return { ok: false, reason: "format" };
    var a = findActivity(ws, o.activityId);
    var ident = str(o.student && o.student.identifier).trim();
    if (!a) return toInbox(ws, o, "unknown_activity", "No activity with the identifier " + o.activityId + " is in this workspace.", fileName, t);
    var matches = ws.students.filter(function (s) { return s.pseudonym.toLowerCase() === ident.toLowerCase() && (!a.courseId || !s.courseId || s.courseId === a.courseId); });
    if (!ident || matches.length !== 1) return toInbox(ws, o, matches.length > 1 ? "conflicting_identifier" : "unmatched_student",
      matches.length > 1 ? "More than one student has the identifier “" + ident + "”." : "No student on the roster has the identifier “" + (ident || "(none)") + "”.", fileName, t);
    var st = matches[0];
    var nm = str(o.student.name).trim();
    if (nm && st.name && nm.toLowerCase() !== st.name.toLowerCase()) return toInbox(ws, o, "conflicting_identifier", "The name in the file does not match the roster entry for " + st.pseudonym + ".", fileName, t);
    return applySubmission(ws, a, st, o, fileName, t);
  }
  function applySubmission(ws, a, st, o, fileName, t) {
    var wb = ws.workbooks.filter(function (w) { return w.activityId === a.id && w.studentId === st.id; })[0];
    var fp = fingerprint(o.work);
    if (wb && wb.imported.some(function (x) { return x.fingerprint === fp && x.part === o.part; })) return { ok: true, status: "duplicate", workbook: wb };
    var created = false;
    if (!wb) { wb = blankWorkbook(a.id, st.id, t); ws.workbooks.push(wb); created = true; }
    var incoming = normaliseWorkbook(Object.assign({}, o.work, { activityId: a.id, studentId: st.id }));
    var revised = !created && wb.imported.length > 0;
    if (revised) wb.submissionHistory.push({ at: t, replaced: clone(studentWork(wb, o.part)), fileName: txt(fileName, 300) });
    if (o.part === "defence") {
      Object.keys(incoming.defence.responses).forEach(function (k) { wb.defence.responses[k] = incoming.defence.responses[k]; });
      if (incoming.transfer.response) { wb.transfer.response = incoming.transfer.response; wb.transfer.submittedAt = incoming.transfer.submittedAt; }
    } else {
      // baseline snapshots: add those not already held, in time order; never remove or change one
      incoming.baseline.submissions.forEach(function (s) {
        if (!wb.baseline.submissions.some(function (x) { return x.fingerprint === s.fingerprint && x.at === s.at; })) wb.baseline.submissions.push(s);
      });
      wb.baseline.submissions.sort(function (x, y) { return x.at.localeCompare(y.at); });
      wb.baseline.submissions.forEach(function (s, i) { s.n = i + 1; s.kind = i === 0 ? "original" : "revision"; });
      if (wb.baseline.submissions.length) wb.baseline.open = false;
      wb.baseline.startedAt = wb.baseline.startedAt || incoming.baseline.startedAt;
      if (incoming.baseline.conditions.declaredBy === "student" && wb.baseline.conditions.declaredBy !== "instructor") wb.baseline.conditions = incoming.baseline.conditions;
      var keepObs = {}; wb.prompts.forEach(function (p) { keepObs[p.id] = p.instructorObservation; });
      wb.prompts = incoming.prompts.map(function (p) { p.instructorObservation = keepObs[p.id] || ""; return p; });
      if (incoming.conversation) wb.conversation = incoming.conversation;
      Object.keys(incoming.claims).forEach(function (k) {
        var obs = wb.claims[k] ? wb.claims[k].instructorObservations : "";
        wb.claims[k] = incoming.claims[k]; wb.claims[k].instructorObservations = obs;
      });
      var instructorClaims = wb.extraClaims.filter(function (c) { return c.recordedBy === "instructor"; });
      wb.extraClaims = incoming.extraClaims.concat(instructorClaims.filter(function (c) { return !incoming.extraClaims.some(function (x) { return x.id === c.id; }); }));
      var mine = wb.annotations.items.filter(function (x) { return x.confirmed; });
      wb.annotations = { suggested: incoming.annotations.suggested, items: incoming.annotations.items.map(function (x) { var m = mine.filter(function (y) { return y.id === x.id; })[0]; if (m) x.confirmed = true; return x; }) };
      wb.reflection = incoming.reflection;
      Object.keys(incoming.defence.responses).forEach(function (k) { wb.defence.responses[k] = incoming.defence.responses[k]; });
      if (incoming.transfer.response) { wb.transfer.response = incoming.transfer.response; wb.transfer.submittedAt = incoming.transfer.submittedAt; }
    }
    wb.activityVersion = Number.isInteger(o.activityVersion) ? o.activityVersion : wb.activityVersion;
    wb.imported.push({ at: t, part: o.part === "defence" ? "defence" : "workbook", fingerprint: fp, fileName: txt(fileName, 300) });
    wb.updatedAt = t;
    note(ws, "submission_imported", st.pseudonym + " · " + a.id + (revised ? " (revision)" : ""), t);
    return { ok: true, status: created ? "new" : revised ? "revision" : "added", workbook: wb };
  }
  function toInbox(ws, o, reason, detail, fileName, t) {
    // the same file, with the same identifiers, is not queued twice; the same work under another identifier is a different case
    var key = function (f) { return fingerprint({ work: f.work || null, student: f.student || null, activityId: f.activityId || "", part: f.part || "" }); };
    var fp = key(o);
    if (ws.inbox.some(function (x) { return x.payload && key(x.payload) === fp; })) return { ok: true, status: "duplicate_inbox" };
    var item = { id: newId("IN"), receivedAt: t, reason: reason, detail: detail, fileName: txt(fileName, 300), payload: o };
    ws.inbox.push(item);
    return { ok: true, status: "inbox", reason: reason, item: item };
  }
  // The instructor resolves an inbox item by naming the roster student and activity it belongs to.
  function resolveInbox(ws, itemId, studentId, activityId, at) {
    var item = ws.inbox.filter(function (x) { return x.id === itemId; })[0];
    var st = ws.students.filter(function (x) { return x.id === studentId; })[0];
    var a = findActivity(ws, activityId || (item && item.payload && item.payload.activityId));
    if (!item || !st || !a) return { ok: false, reason: "missing" };
    var r = applySubmission(ws, a, st, item.payload, item.fileName, at || new Date().toISOString());
    if (r.ok) ws.inbox = ws.inbox.filter(function (x) { return x !== item; });
    return r;
  }

  // A student opens an activity package in their own browser: the activity and an empty workbook of their own.
  function openPackageAsStudent(ws, o, at) {
    var r = importActivity(ws, o, at);
    if (!r.ok) return r;
    var a = r.activity;
    var wb = ws.workbooks.filter(function (w) { return w.activityId === a.id && w.studentId === "self"; })[0];
    if (!wb) { wb = blankWorkbook(a.id, "self", at); wb.activityVersion = a.version; ws.workbooks.push(wb); }
    return { ok: true, activity: a, workbook: wb, duplicate: !!r.duplicate };
  }
  // A student opens a defence package: the released questions are added to their workbook for the claims named.
  function openDefencePackage(ws, o, at) {
    if (kindOf(o) !== "defencePackage") return { ok: false, reason: "format" };
    var v = checkVersion(o); if (v) return { ok: false, reason: v };
    var a = findActivity(ws, o.activityId);
    if (!a) return { ok: false, reason: "unknown_activity" };
    var wb = ws.workbooks.filter(function (w) { return w.activityId === a.id && w.studentId === "self"; })[0];
    if (!wb) { wb = blankWorkbook(a.id, "self", at); ws.workbooks.push(wb); }
    wb.defence.questions = arr(o.questions).filter(function (q) { return q && typeof q.text === "string"; }).map(function (q, i) {
      return normaliseQuestion({ id: q.id, category: q.category, text: q.text, claimId: q.claimId, status: "approved", origin: "template", order: i });
    });
    wb.defence.released = true; wb.defence.releasedAt = str(o.exportedAt); wb.defence.format = oneOf(o.defenceFormat, Object.keys(DEFENCE_FORMATS), "written");
    wb.defence.alternativeNote = txt(o.alternativeNote, 2000);
    wb.defenceClaims = arr(o.claims).map(function (c) { return { id: str(c.id), text: txt(c.text, 4000) }; });
    if (o.transfer && typeof o.transfer === "object") {
      a.transfer = Object.assign({}, a.transfer, { title: txt(o.transfer.title, 300), caseDescription: txt(o.transfer.caseDescription), material: txt(o.transfer.material),
        criteria: arr(o.transfer.criteria).filter(function (c) { return c && typeof c.text === "string"; }).map(function (c, i) { return { id: str(c.id) || "TC-" + (i + 1), text: txt(c.text, 2000) }; }) });
      a.components.transfer = true;
    }
    return { ok: true, workbook: wb, activity: a };
  }

  /* ---------- restoring a backup ---------- */
  function restoreWorkspace(o) {
    if (kindOf(o) !== "workspace") return { ok: false, reason: "format" };
    return normaliseWorkspace(o);
  }
  function backupFile(ws, labVersion, at) {
    var o = clone(ws);
    o.exportedAt = at || new Date().toISOString();
    o.labVersion = str(labVersion);
    o.notice = "Teaching Mode backup. It contains instructor records and may contain student information. Store it securely.";
    return o;
  }

  /* ---------- pseudonymisation and redaction ---------- */
  function displayName(ws, st) {
    if (!st) return "Unknown student";
    if (st.id === "self") return "My work";
    return ws.settings.showNames && st.name ? st.name + " (" + st.pseudonym + ")" : st.pseudonym;
  }
  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  // Replaces each listed term, and every roster name, with a neutral marker. Used on report text before export.
  function redact(text, opts) {
    var s = str(text);
    opts = opts || {};
    var terms = arr(opts.terms).map(str).filter(function (t) { return t.trim().length > 1; });
    arr(opts.names).forEach(function (n) {
      n = str(n.name || n).trim();
      if (n.length > 1) { terms.push(n); n.split(/\s+/).filter(function (p) { return p.length > 2; }).forEach(function (p) { terms.push(p); }); }
    });
    terms.sort(function (a, b) { return b.length - a.length; }).forEach(function (t) {
      s = s.replace(new RegExp("(^|[^\\p{L}\\p{N}])" + escRe(t) + "(?![\\p{L}\\p{N}])", "giu"), function (m, pre) { return pre + "[redacted]"; });
    });
    return s;
  }

  /* ---------- the optional research configuration ---------- */
  function normaliseResearch(r) {
    r = obj(r);
    var d = emptyResearch();
    if (!Object.keys(r).length) return d;
    var out = { enabled: bool(r.enabled), studyTitle: txt(r.studyTitle, 300), ethicsAcknowledged: bool(r.ethicsAcknowledged), ethicsReference: txt(r.ethicsReference, 200), notes: txt(r.notes),
      conditions: arr(r.conditions).filter(function (c) { return c && str(c.id).trim(); }).slice(0, 12).map(function (c) { return { id: txt(c.id, 12), label: txt(c.label, 200) }; }),
      occasions: arr(r.occasions).filter(function (c) { return c && str(c.id).trim(); }).slice(0, 12).map(function (c) { return { id: txt(c.id, 12), label: txt(c.label, 200) }; }),
      assessors: arr(r.assessors).filter(function (c) { return c && str(c.id).trim(); }).slice(0, 12).map(function (c) { return { id: txt(c.id, 12), label: txt(c.label, 200) }; }),
      participants: {}, codings: [], adjudications: [], interventions: [] };
    if (!out.conditions.length) out.conditions = d.conditions;
    if (!out.occasions.length) out.occasions = d.occasions;
    if (!out.assessors.length) out.assessors = d.assessors;
    Object.keys(obj(r.participants)).forEach(function (sid) {
      var p = obj(r.participants[sid]);
      out.participants[sid] = { code: txt(p.code, 20), condition: txt(p.condition, 12), consent: oneOf(p.consent, Object.keys(CONSENT), "not_recorded"), excluded: bool(p.excluded), exclusionReason: txt(p.exclusionReason, 500) };
    });
    out.codings = arr(r.codings).filter(function (c) { return c && typeof c === "object"; }).map(function (c) {
      return { id: str(c.id), studentId: str(c.studentId), activityId: str(c.activityId), occasion: txt(c.occasion, 12), source: oneOf(c.source, ["baseline", "expressed", "defence", "transfer"], "defence"),
        dimension: str(c.dimension), assessor: txt(c.assessor, 12), level: levelOf(c.level), rubricVersion: txt(c.rubricVersion, 20), at: str(c.at), note: txt(c.note, 2000) };
    }).filter(function (c) { return c.level !== ""; });
    out.adjudications = arr(r.adjudications).filter(function (c) { return c && typeof c === "object"; }).map(function (c) {
      return { key: str(c.key), level: levelOf(c.level), rationale: txt(c.rationale, 2000), at: str(c.at) };
    }).filter(function (c) { return c.level !== ""; });
    out.interventions = arr(r.interventions).filter(function (c) { return c && typeof c === "object"; }).map(function (c) { return { id: str(c.id), occasion: txt(c.occasion, 12), condition: txt(c.condition, 12), text: txt(c.text, 4000), at: str(c.at) }; });
    return out;
  }
  function participant(ws, studentId) {
    var r = ws.research;
    if (!r.participants[studentId]) {
      var n = Object.keys(r.participants).length + 1;
      var code = "P-" + String(n).padStart(3, "0");
      while (Object.keys(r.participants).some(function (k) { return r.participants[k].code === code; })) { n += 1; code = "P-" + String(n).padStart(3, "0"); }
      r.participants[studentId] = { code: code, condition: "", consent: "not_recorded", excluded: false, exclusionReason: "" };
    }
    return r.participants[studentId];
  }
  function codingKey(c) { return [c.studentId, c.activityId, c.occasion, c.source, c.dimension].join("|"); }
  function addCoding(ws, c, at) {
    var x = normaliseResearch({ codings: [Object.assign({}, c, { id: newId("CD"), at: at || new Date().toISOString() })] }).codings[0];
    if (!x) return null;
    ws.research.codings.push(x);
    return x;
  }
  // Codings that differ between assessors on the same student, occasion, evidence source and dimension.
  function disagreements(ws) {
    var groups = {};
    ws.research.codings.forEach(function (c) { var k = codingKey(c); (groups[k] = groups[k] || []).push(c); });
    return Object.keys(groups).map(function (k) {
      var g = groups[k], byAssessor = {};
      g.forEach(function (c) { byAssessor[c.assessor] = c; });   // the latest coding by each assessor
      var list = Object.keys(byAssessor).map(function (a) { return byAssessor[a]; });
      var levels = list.map(function (c) { return String(c.level); }).filter(function (v, i, l) { return l.indexOf(v) === i; });
      var adj = ws.research.adjudications.filter(function (a) { return a.key === k; }).slice(-1)[0] || null;
      return { key: k, codings: list, agree: levels.length <= 1, adjudication: adj };
    }).filter(function (g) { return g.codings.length > 1; });
  }
  function adjudicate(ws, key, level, rationale, at) {
    var lv = levelOf(level);
    if (lv === "" || !str(rationale).trim()) return { ok: false, reason: "incomplete" };
    ws.research.adjudications.push({ key: key, level: lv, rationale: txt(rationale, 2000), at: at || new Date().toISOString() });
    return { ok: true };
  }

  function note(ws, type, detail, at) {
    ws.log.push({ at: at || new Date().toISOString(), type: type, detail: txt(detail, 300) });
    if (ws.log.length > 500) ws.log = ws.log.slice(-500);
  }

  // Records whose last change is older than the retention period. The Lab lists them; only the instructor deletes them.
  function pastRetention(ws, now) {
    var limit = new Date(now || Date.now());
    limit.setMonth(limit.getMonth() - ws.settings.retentionMonths);
    var iso = limit.toISOString();
    return ws.workbooks.filter(function (w) { return !w.illustrative && w.updatedAt && w.updatedAt < iso; });
  }

  root.LAB_TEACHING = {
    SCHEMA_VERSION: SCHEMA_VERSION, FORMATS: FORMATS, COMPONENTS: COMPONENTS, COMPONENT_IDS: COMPONENT_IDS, BASELINE_TYPES: BASELINE_TYPES, CONDITIONS: CONDITIONS,
    AUTHORSHIP: AUTHORSHIP, AUTHORSHIP_IDS: AUTHORSHIP_IDS, PROVENANCE: PROVENANCE, STAGE_KINDS: STAGE_KINDS, AGREEMENT: AGREEMENT, DEFENCE_FORMATS: DEFENCE_FORMATS, CONSENT: CONSENT,
    INSTRUCTOR_ONLY: INSTRUCTOR_ONLY, OVERLAY_FIELDS: OVERLAY_FIELDS, JUSTIFY: JUSTIFY, MAX_FILE: MAX_FILE,
    str: str, clone: clone, words: words, fingerprint: fingerprint, canonical: canonical, makeIds: makeIds, setIdSource: function (rand) { newId = makeIds(rand); }, newId: function (p, n) { return newId(p, n); }, nextCode: nextCode,
    emptyWorkspace: emptyWorkspace, normaliseWorkspace: normaliseWorkspace, restoreWorkspace: restoreWorkspace, backupFile: backupFile,
    blankActivity: blankActivity, normaliseActivity: normaliseActivity, normaliseRubric: normaliseRubric, addActivity: addActivity, findActivity: findActivity, updateActivity: updateActivity,
    duplicateActivity: duplicateActivity, setArchived: setArchived, removeActivity: removeActivity,
    addCourse: addCourse, addStudent: addStudent, nextPseudonym: nextPseudonym, parseCsv: parseCsv, importRoster: importRoster,
    blankWorkbook: blankWorkbook, normaliseWorkbook: normaliseWorkbook, levelOf: levelOf, setJudgement: setJudgement,
    saveBaselineDraft: saveBaselineDraft, submitBaseline: submitBaseline, reopenBaseline: reopenBaseline, baselineOriginal: baselineOriginal, baselineCurrent: baselineCurrent, timeAllowed: timeAllowed,
    normalisePrompt: normalisePrompt, addPrompt: addPrompt, provenanceOf: provenanceOf, authorshipLabel: authorshipLabel,
    normaliseOverlay: normaliseOverlay, overlayFor: overlayFor, normaliseQuestion: normaliseQuestion,
    studentActivity: studentActivity, activityPackage: activityPackage, activityFile: activityFile, findInstructorOnly: findInstructorOnly, assertStudentSafe: assertStudentSafe,
    studentWork: studentWork, submissionFile: submissionFile, defencePackage: defencePackage,
    parseJsonFile: parseJsonFile, kindOf: kindOf, importActivity: importActivity, importSubmission: importSubmission, resolveInbox: resolveInbox,
    openPackageAsStudent: openPackageAsStudent, openDefencePackage: openDefencePackage,
    displayName: displayName, redact: redact,
    normaliseResearch: normaliseResearch, participant: participant, addCoding: addCoding, codingKey: codingKey, disagreements: disagreements, adjudicate: adjudicate,
    note: note, pastRetention: pastRetention
  };
})(typeof self !== "undefined" ? self : globalThis);
