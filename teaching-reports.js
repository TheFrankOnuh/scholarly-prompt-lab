/* Scholarly Prompt Lab: Teaching Mode, reports and exports.
   Kept apart from the Methods Report (report.js), which documents research and is not changed by Teaching Mode.
   Every report is built as a list of sections and then written as Markdown, HTML (for Word and for printing to PDF),
   CSV or JSON. Student-facing reports are built from student-facing material only and are checked before export.
   Student declarations, documented evidence, automated suggestions and instructor judgements are labelled as such. */
(function (root) {
  "use strict";
  var T = root.LAB_TEACHING, A = root.LAB_TEACHING_ANALYSIS;
  function str(v) { return typeof v === "string" ? v : v == null ? "" : String(v); }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function esc(s) { return str(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function date(iso) { return str(iso).slice(0, 10) || "not recorded"; }
  function when(iso) { return iso ? str(iso).slice(0, 16).replace("T", " ") + " UTC" : "not recorded"; }

  var LIMITS_BASELINE = "A baseline recorded in the browser shows what was submitted and when. It cannot show whether external AI assistance was used; the completion conditions are as recorded or declared.";
  var NOT_DETECTION = "Teaching Mode is an instructor-mediated educational and research instrument. It is not an AI-detection, plagiarism-detection or authorship-verification system, does not measure intelligence, and makes no determination about academic conduct.";
  var FRAMEWORK_STATUS = "The five-dimensional educational framework is a proposed instrument. It has not been empirically validated.";

  /* ---------- building blocks ---------- */
  function p(t) { return { p: t }; }
  function note(t) { return { note: t }; }
  function list(items) { return { list: items.filter(function (x) { return str(x).trim(); }) }; }
  function kv(pairs) { return { kv: pairs.filter(function (x) { return x && str(x[1]).trim(); }) }; }
  function table(head, rows, caption) { return { table: { head: head, rows: rows, caption: caption || "" } }; }
  function pre(t) { return { pre: t }; }
  function diffBlock(d) { return { diff: d }; }
  function section(h, blocks) { return { heading: h, blocks: blocks.filter(Boolean) }; }

  function ctx(ws, wb) {
    var a = T.findActivity(ws, wb.activityId) || T.blankActivity();
    var st = ws.students.filter(function (s) { return s.id === wb.studentId; })[0] || (wb.studentId === "self" ? { id: "self", pseudonym: "My work", name: "" } : null);
    var rubric = a.rubric || A.defaultRubric();
    var conv = wb.conversation ? wb.conversation.snapshot : null;
    return { a: a, st: st, rubric: rubric, conv: conv, numeric: !!(rubric.useScores && ws.settings.numericScores) };
  }
  function claimList(wb, conv) {
    var out = [];
    arr(conv && conv.claims).forEach(function (c) { out.push(c); });
    wb.extraClaims.forEach(function (c) { out.push({ id: c.id, text: c.text, turn_id: c.turn_id, sources: c.sources, events: [], recordedBy: c.recordedBy }); });
    return out;
  }
  function selected(wb, conv) {
    var ids = wb.selectedClaims.length ? wb.selectedClaims : Object.keys(wb.claims);
    return claimList(wb, conv).filter(function (c) { return ids.indexOf(c.id) !== -1; });
  }

  function activitySection(a) {
    return section("Activity", [
      kv([["Activity", a.title], ["Identifier", a.id + " · version " + a.version], ["Course", [a.courseCode, a.courseTitle].filter(Boolean).join(" · ")], ["Instructor", a.instructor],
        ["Discipline", a.discipline], ["Academic level", a.level], ["Duration", a.duration], ["Weighting", a.weighting]]),
      a.objectives ? p("Learning objectives:") : null, a.objectives ? list(a.objectives.split(/\n+/)) : null,
      a.question ? kv([["Research question", a.question]]) : null,
      a.illustrative ? note("This activity contains illustrative teaching materials. Constructed student work and simulated AI interactions are not empirical findings.") : null
    ]);
  }
  function conditionsSection(wb) {
    var c = wb.baseline.conditions, acc = wb.baseline.accommodation;
    return section("Assessment conditions", [
      kv([["Baseline completion", T.CONDITIONS[c.mode] + (c.declaredBy ? " (" + (c.declaredBy === "instructor" ? "instructor declaration" : "student declaration") + ")" : "")], ["Note", c.note],
        ["Accommodation", acc.extraTimeMinutes ? acc.extraTimeMinutes + " additional minutes" : ""], ["Alternative format", acc.format], ["Accommodation note", acc.note],
        ["Defence format", T.DEFENCE_FORMATS[wb.defence.format]], ["Alternative defence arrangement", wb.defence.alternativeNote]]),
      note(LIMITS_BASELINE)
    ]);
  }
  function baselineSection(wb, a) {
    var o = T.baselineOriginal(wb), cur = T.baselineCurrent(wb);
    if (!o) return section("Independent baseline", [p("No baseline was submitted.")]);
    var qs = a.baseline.questions.length ? a.baseline.questions : Object.keys(o.answers).map(function (k) { return { id: k, text: k }; });
    var blocks = [p("Original submission, " + when(o.at) + ", " + o.words + " words. This snapshot is preserved unchanged.")];
    qs.forEach(function (q) { blocks.push(kv([[q.id + ". " + q.text, o.answers[q.id] || "(no answer)"]])); });
    if (cur && cur !== o) {
      blocks.push(p("Latest revision (" + cur.n + "), " + when(cur.at) + ". Reason given: " + (cur.reason || "not given") + "."));
      qs.forEach(function (q) { if ((cur.answers[q.id] || "") !== (o.answers[q.id] || "")) blocks.push({ heading4: q.id + ": changes from the original" }, diffBlock(A.diff(o.answers[q.id] || "", cur.answers[q.id] || ""))); });
    }
    if (wb.baseline.reopened.length) blocks.push(p("Reopened by the instructor " + wb.baseline.reopened.length + " time(s): " + wb.baseline.reopened.map(function (r) { return date(r.at) + " (" + r.reason + ")"; }).join("; ") + "."));
    return section("Independent baseline", blocks);
  }
  function promptsSection(wb, withObservations) {
    if (!wb.prompts.length) return section("Prompt authorship and provenance", [p("No prompts were documented.")]);
    var blocks = [note("Authorship categories are declarations unless labelled otherwise. The Lab never infers authorship from the sophistication of a prompt and calculates no probability of AI authorship. Incomplete provenance is not a finding about the student.")];
    wb.prompts.forEach(function (pr) {
      blocks.push({ heading3: pr.id + (pr.label ? ": " + pr.label : "") });
      blocks.push(kv([["Authorship", T.authorshipLabel(pr.authorship.category) + (pr.authorship.otherText ? " (" + pr.authorship.otherText + ")" : "")],
        ["Original intellectual intention", pr.intention], ["Reason for AI assistance", pr.reason], ["AI system used", pr.aiSystem], ["Adapted from", pr.adaptedFrom],
        ["Copied from another conversation", pr.copied === "unknown" ? "" : pr.copied], ["Agreement with the resulting prompt", T.AGREEMENT[pr.agrees]],
        ["Elements retained", pr.retained], ["Elements rejected", pr.rejected], ["Subsequent modifications", pr.modifications]]));
      blocks.push(table(["Provenance", "Statement"], T.provenanceOf(pr, wb).filter(function (x) { return withObservations || x.label !== T.PROVENANCE.instructor_observation || x.what.indexOf("Authorship category recorded") === 0; }).map(function (x) { return [x.label, x.what]; })));
      var lin = A.lineage(pr);
      lin.forEach(function (step, i) {
        blocks.push({ heading4: "Stage " + (i + 1) + ": " + T.STAGE_KINDS[step.stage.kind] + " · " + (T.PROVENANCE[step.stage.provenance] || "") });
        if (step.diff) blocks.push(diffBlock(step.diff)); else blocks.push(pre(step.stage.text));
      });
    });
    return section("Prompt authorship and provenance", blocks);
  }
  function claimsSection(wb, c, instructor) {
    var claims = selected(wb, c.conv);
    if (!claims.length) return section("Selected knowledge claims", [p("No claims were selected.")]);
    var blocks = [];
    claims.forEach(function (cl) {
      var ov = wb.claims[cl.id] || T.normaliseOverlay({}, cl.id);
      blocks.push({ heading3: cl.id });
      blocks.push(kv([["Original wording", cl.text], ["Final position", A.finalWording(cl, ov)], ["Student decision", ov.decision]]));
      if (c.conv && cl.events && cl.events.length) {
        var tl = A.claimTimeline(c.conv, cl, root.LAB_PROTOCOL ? root.LAB_PROTOCOL.CLAIM_EVENTS : {});
        blocks.push(table(["Turn", "Development", "Made by", "Note", "Attribution"], tl.map(function (r) { return [r.turn, r.label, r.actor, r.note, r.attribution]; }), "Claim History (documented in the conversation record)"));
      }
      var j = ov.justification;
      blocks.push(kv([["Why accepted (student)", j.accepted], ["Why rejected (student)", j.rejected], ["Why qualified (student)", j.qualified], ["Why the evidence is insufficient (student)", j.insufficient],
        ["What would change the conclusion (student)", j.wouldChange], ["Unresolved questions", ov.unresolved]]));
      var em = A.evidenceMap(cl, ov, c.conv, c.a.sources.text, c.conv ? c.conv.decisions : []);
      if (em.rows.length) blocks.push(table(["Passage", "Wording in the activity's sources", "Role"], em.rows.map(function (r) { return [r.ref, r.inSources ? r.text : "(not in the activity's sources)", r.roles.join("; ")]; }), "Evidence examined"));
      if (instructor && ov.instructorObservations) blocks.push(kv([["Instructor observations (confidential)", ov.instructorObservations]]));
    });
    return section("Selected knowledge claims", blocks);
  }
  function defenceSection(wb, c, instructor) {
    var qs = wb.defence.questions.filter(function (q) { return q.status === "approved"; }).sort(function (x, y) { return x.order - y.order; });
    if (!qs.length) return section("Independent claim defence", [p("No defence questions were approved.")]);
    var blocks = [kv([["Format", T.DEFENCE_FORMATS[wb.defence.format]], ["Released to the student", wb.defence.released ? when(wb.defence.releasedAt) : "not released"]])];
    qs.forEach(function (q, i) {
      var r = wb.defence.responses[q.id];
      var cat = A.DEFENCE_CATEGORIES[q.category];
      blocks.push({ heading3: "Question " + (i + 1) + " · " + q.category + ". " + cat.label });
      blocks.push(kv([["Question", q.text], ["Claim", q.claimId], ["Turns", q.turns.join(", ")], ["Intellectual operation", q.operation], ["Rubric dimension", A.dimName(c.rubric, q.dimension)]]));
      if (instructor) blocks.push(kv([["Why it was proposed", q.proposalReason], ["Expected evidence of understanding", q.expected], ["Assessment guidance", q.guidance], ["Origin", q.origin === "template" ? (q.edited ? "Template, edited by the instructor" : "Template, approved by the instructor") : q.origin === "ai_assisted" ? "AI-assisted, reviewed by the instructor" : "Written by the instructor"]]));
      blocks.push(kv([["Response" + (r && r.recordedBy === "instructor" ? " (recorded by the instructor)" : ""), r ? r.text : "(no response recorded)"], ["Mode", r ? T.DEFENCE_FORMATS[r.mode] : ""]]));
      if (r && r.followUps.length) blocks.push(table(["Follow-up question", "Answer"], r.followUps.map(function (f) { return [f.q, f.a]; })));
    });
    if (instructor && wb.defence.instructorRecords.length) blocks.push(table(["Time", "Instructor observation (confidential)"], wb.defence.instructorRecords.map(function (o) { return [when(o.at), o.text]; })));
    return section("Independent claim defence", blocks);
  }
  function transferSection(wb, c, instructor) {
    var t = c.a.transfer;
    if (!c.a.components.transfer && !wb.transfer.response) return null;
    var asm = wb.transfer.assessment;
    return section("Independent transfer", [
      kv([["Material", t.title], ["Case", t.caseDescription], ["Intellectual operation", t.operation]]),
      t.material ? pre(t.material) : null,
      kv([["Student response", wb.transfer.response || "(no response recorded)"], ["Oral assessment record", wb.transfer.oralRecord]]),
      t.criteria.length ? table(["Criterion", "Level", "Note"], t.criteria.map(function (k) { var a = asm.criteria[k.id] || {}; return [k.text, A.levelLabel(a.level, c.numeric), a.note || ""]; })) : null,
      kv([["Comparison with the original reasoning", asm.comparison], ["Feedback", asm.feedback]]),
      note("Explaining a familiar claim (the defence) and applying reasoning to unfamiliar material (transfer) are different achievements and are reported separately."),
      instructor && t.instructorNotes ? kv([["Instructor notes (confidential)", t.instructorNotes]]) : null
    ]);
  }
  function comparisonSection(wb, c) {
    var rows = A.comparison(wb, c.rubric, c.numeric);
    return section("Comparison across sources of evidence", [
      table(["Dimension"].concat(A.SOURCES.map(function (s) { return s.short; })), rows.map(function (r) { return [r.name].concat(A.SOURCES.map(function (s) { return r.cells[s.id].label; })); }),
        "Instructor judgements. Expressed complexity describes the documented record, not the student."),
      list(rows.map(function (r) { return r.name + ": " + r.notes.join(" "); })),
      note(A.ALTERNATIVES.join(" "))
    ]);
  }
  function judgementsSection(wb, c, includeEvidence) {
    var rows = [];
    A.SOURCES.forEach(function (s) {
      c.rubric.dimensions.filter(function (d) { return d.enabled !== false; }).forEach(function (d) {
        var j = wb.judgements[s.id][d.id];
        if (j) rows.push([s.short, d.name, A.levelLabel(j.level, c.numeric), j.rationale].concat(includeEvidence ? [j.evidence, when(j.at)] : []));
      });
    });
    return section("Instructor judgements", [
      rows.length ? table(["Source", "Dimension", "Level", "Reason"].concat(includeEvidence ? ["Evidence", "Recorded"] : []), rows) : p("No judgements have been recorded."),
      note("Every level here was recorded by the instructor. Automated pointers are never converted into levels. “Insufficient evidence” is not a finding that a competence is absent.")
    ]);
  }
  function rubricSection(rubric, instructor) {
    return section("Rubric descriptors", [p(rubric.name + " (version " + rubric.version + "). " + FRAMEWORK_STATUS)].concat(rubric.dimensions.filter(function (d) { return d.enabled !== false; }).map(function (d) {
      return table(["Level", "Descriptor"], [["Definition", d.definition]].concat(["1", "2", "3", "4"].map(function (k) { return [A.levelLabel(parseInt(k, 10), true), d.descriptors[k]]; }))
        .concat(instructor && d.instructorNotes ? [["Instructor notes", d.instructorNotes]] : []), d.name);
    })));
  }
  function limitsSection(extra) {
    return section("Assessment limitations", [list([NOT_DETECTION, FRAMEWORK_STATUS, LIMITS_BASELINE].concat(A.ALTERNATIVES).concat(extra || []))]);
  }

  /* ---------- the eight reports ---------- */
  function studentLearning(ws, wb) {
    var c = ctx(ws, wb);
    var claims = selected(wb, c.conv);
    return { id: "student-learning", audience: "student", title: "Student learning report", subtitle: c.a.title + " · " + T.displayName(ws, c.st), sections: [
      activitySection(c.a), conditionsSection(wb), baselineSection(wb, c.a), promptsSection(wb, false),
      section("Unresolved questions", [list(claims.map(function (cl) { var ov = wb.claims[cl.id]; return ov && ov.unresolved ? cl.id + ": " + ov.unresolved : ""; }).concat(claims.map(function (cl) { return cl.outstanding ? cl.id + ": " + cl.outstanding : ""; })))]),
      claimsSection(wb, c, false), defenceSection(wb, c, false), transferSection(wb, c, false),
      // judgements and feedback reach the student only once the instructor has released the feedback
      wb.feedback.released ? judgementsSection(wb, c, false) : null,
      wb.feedback.released ? section("Feedback", [wb.feedback.text ? p(wb.feedback.text) : p("No written feedback has been recorded."), wb.transfer.assessment.feedback ? kv([["Feedback on the transfer exercise", wb.transfer.assessment.feedback]]) : null])
        : section("Feedback", [p("Your instructor has not released feedback yet.")]),
      rubricSection(c.rubric, false), limitsSection()
    ] };
  }
  function instructorAssessment(ws, wb) {
    var c = ctx(ws, wb);
    return { id: "instructor-assessment", audience: "instructor", title: "Instructor assessment report", subtitle: c.a.title + " · " + T.displayName(ws, c.st) + " · confidential", sections: [
      activitySection(c.a), conditionsSection(wb), baselineSection(wb, c.a), promptsSection(wb, true), claimsSection(wb, c, true), defenceSection(wb, c, true), transferSection(wb, c, true),
      comparisonSection(wb, c), judgementsSection(wb, c, true),
      section("Automated evidence pointers (not judgements)", [list(Object.keys(A.pointers(wb)).map(function (d) { return A.dimName(c.rubric, d) + ": " + A.pointers(wb)[d].join("; "); })),
        note("Pointers count annotations a person confirmed. They show where to look, and are never converted into levels.")]),
      section("Feedback and notes", [kv([["Feedback to the student" + (wb.feedback.released ? " (released)" : " (not yet released)"), wb.feedback.text], ["Instructor notes (confidential)", wb.instructorNotes], ["Grade or mark recorded by the instructor", wb.grade]])]),
      rubricSection(c.rubric, true), limitsSection()
    ] };
  }
  function provenance(ws, wb) {
    var c = ctx(ws, wb);
    return { id: "provenance", audience: "instructor", title: "Prompt authorship and provenance report", subtitle: c.a.title + " · " + T.displayName(ws, c.st), sections: [
      activitySection(c.a), promptsSection(wb, true),
      section("Imported conversation", [wb.conversation ? kv([["Source", wb.conversation.source.kind], ["Session", wb.conversation.source.sessionId], ["Conversation", wb.conversation.source.conversationId],
        ["Copied", when(wb.conversation.source.copiedAt)], ["Turns", String(arr(c.conv && c.conv.turns).length)]]) : p("No conversation was imported.")]),
      limitsSection(["Labels: “Student declaration” is the student's account; “Imported conversational evidence” is what the copied conversation record shows; “Instructor observation” is the instructor's; “System-recorded activity” is recorded by the Lab; “Unestablished information” is not known."])
    ] };
  }
  function claimDefence(ws, wb) {
    var c = ctx(ws, wb);
    return { id: "claim-defence", audience: "instructor", title: "Claim defence report", subtitle: c.a.title + " · " + T.displayName(ws, c.st), sections: [
      activitySection(c.a), claimsSection(wb, c, true), defenceSection(wb, c, true),
      section("Defence judgements", [table(["Dimension", "Level", "Reason"], c.rubric.dimensions.filter(function (d) { return d.enabled !== false; }).map(function (d) { var j = wb.judgements.defence[d.id]; return [d.name, j ? A.levelLabel(j.level, c.numeric) : "No judgement recorded", j ? j.rationale : ""]; }))]),
      limitsSection(["The questions were proposed from templates filled with the documented claim, turns and decisions, and were reviewed and approved by the instructor before release."])
    ] };
  }
  function transferReport(ws, wb) {
    var c = ctx(ws, wb);
    return { id: "transfer", audience: "instructor", title: "Independent transfer report", subtitle: c.a.title + " · " + T.displayName(ws, c.st), sections: [
      activitySection(c.a), transferSection(wb, c, true) || section("Independent transfer", [p("This activity has no transfer exercise.")]),
      section("Transfer judgements", [table(["Dimension", "Level", "Reason"], c.rubric.dimensions.filter(function (d) { return d.enabled !== false; }).map(function (d) { var j = wb.judgements.transfer[d.id]; return [d.name, j ? A.levelLabel(j.level, c.numeric) : "No judgement recorded", j ? j.rationale : ""]; }))]),
      limitsSection()
    ] };
  }
  function cohort(ws, activityId) {
    var a = T.findActivity(ws, activityId);
    if (!a) return null;
    var rubric = a.rubric || A.defaultRubric();
    var studs = ws.students.filter(function (s) { return !a.courseId || s.courseId === a.courseId; });
    var wbs = studs.map(function (s) { return ws.workbooks.filter(function (w) { return w.activityId === a.id && w.studentId === s.id; })[0] || null; });
    var statusCounts = {};
    wbs.forEach(function (w) { var s = A.status(w, a).label; statusCounts[s] = (statusCounts[s] || 0) + 1; });
    var miss = {};
    A.expectedSources(a).forEach(function (s) { miss[s] = wbs.filter(function (w) { return !A.hasEvidence(w, a, s); }).length; });
    var present = wbs.filter(Boolean);
    return { id: "cohort", audience: "instructor", title: "Cohort summary report", subtitle: a.title + " · " + studs.length + " students", sections: [
      activitySection(a),
      section("Progress", [table(["Status", "Students"], Object.keys(statusCounts).map(function (k) { return [k, String(statusCounts[k])]; })),
        table(["Source of evidence", "Students without it"], Object.keys(miss).map(function (k) { return [A.SOURCES.filter(function (s) { return s.id === k; })[0].label, String(miss[k])]; }), "Missing evidence")]),
      section("Rubric distributions", A.SOURCES.map(function (src) {
        return table(["Dimension", "Insufficient evidence", "Emerging", "Developing", "Proficient", "Advanced", "Not assessed", "No judgement"], A.distribution(present, rubric, src.id).map(function (r) {
          return [r.name, r.counts[0], r.counts[1], r.counts[2], r.counts[3], r.counts[4], r.counts.na, r.counts.none + (studs.length - present.length)].map(String);
        }), src.label);
      })),
      limitsSection(["Students are not ranked. Distributions count instructor judgements only; students without a judgement are counted as such, not as zero."])
    ] };
  }
  function activityReport(ws, activityId, forStudent) {
    var a = T.findActivity(ws, activityId);
    if (!a) return null;
    var rubric = a.rubric || A.defaultRubric();
    return { id: "activity", audience: forStudent ? "student" : "instructor", title: "Teaching activity report", subtitle: a.title, sections: [
      activitySection(a),
      section("Design", [kv([["Assignment", a.description], ["Source materials", a.sources.description], ["Permitted AI assistance", a.aiPermitted], ["Prohibited AI assistance", a.aiProhibited],
        ["Permitted accessibility support", a.accessibility], ["Assessment criteria", a.criteria], ["Submission instructions", a.submission], ["Independent assessment requirements", a.independentRequirements],
        ["Reflection requirements", a.reflectionRequirements], ["Key concepts", a.keyConcepts], ["Student instructions", a.studentInstructions]]),
        !forStudent ? kv([["Instructor instructions", a.instructorInstructions], ["Instructor notes (confidential)", a.instructorNotes], ["Limitations", a.limitations]]) : null,
        a.sources.text ? pre(a.sources.text) : null,
        table(["Element", "Included"], T.COMPONENTS.map(function (k) { return [k.label, a.components[k.id] ? "Yes" : "No"]; }))]),
      a.components.baseline ? section("Independent baseline", [kv([["Instructions", a.baseline.instructions], ["Time limit", a.baseline.timeLimitMinutes ? a.baseline.timeLimitMinutes + " minutes" : "none"], ["Word limit", a.baseline.wordLimit ? String(a.baseline.wordLimit) : "none"]]),
        table(["Question", "Type", "Wording"], a.baseline.questions.map(function (q) { return [q.id, (T.BASELINE_TYPES.filter(function (t) { return t.id === q.type; })[0] || {}).label || q.type, q.text]; }))]) : null,
      a.suggestedPrompts ? section("Suggested prompts", [pre(a.suggestedPrompts)]) : null,
      !forStudent && a.components.transfer ? section("Transfer exercise", [kv([["Title", a.transfer.title], ["Case", a.transfer.caseDescription], ["Operation", a.transfer.operation], ["Instructor notes (confidential)", a.transfer.instructorNotes]]),
        a.transfer.material ? pre(a.transfer.material) : null, list(a.transfer.criteria.map(function (k) { return k.text; }))]) : null,
      rubricSection(rubric, !forStudent),
      !forStudent ? section("Version history", [a.history.length ? table(["Version", "Saved", "Note"], a.history.map(function (h) { return [String(h.version), when(h.at), h.note]; }).concat([[String(a.version) + " (current)", when(a.updatedAt || a.createdAt), ""]])) : p("Version " + a.version + "; no earlier versions.")]) : null,
      limitsSection()
    ] };
  }

  /* ---------- writing ---------- */
  function redactor(opts) {
    if (!opts || (!arr(opts.terms).length && !arr(opts.names).length)) return function (s) { return str(s); };
    return function (s) { return T.redact(s, opts); };
  }
  function toMarkdown(rep, opts) {
    var R = redactor(opts), md = "# " + R(rep.title) + "\n\n" + (rep.subtitle ? "_" + R(rep.subtitle) + "_\n\n" : "");
    md += "_Scholarly Prompt Lab, Teaching Mode. " + (rep.audience === "student" ? "Student-facing report." : rep.audience === "instructor" ? "Instructor report: contains confidential material." : "") + (opts && opts.generated ? " Generated " + opts.generated + "." : "") + "_\n\n";
    rep.sections.filter(Boolean).forEach(function (s) {
      md += "## " + R(s.heading) + "\n\n";
      s.blocks.forEach(function (b) {
        if (b.p) md += R(b.p) + "\n\n";
        else if (b.note) md += "> " + R(b.note).replace(/\n/g, "\n> ") + "\n\n";
        else if (b.heading3) md += "### " + R(b.heading3) + "\n\n";
        else if (b.heading4) md += "#### " + R(b.heading4) + "\n\n";
        else if (b.list) md += b.list.map(function (x) { return "- " + R(x).replace(/\n/g, " "); }).join("\n") + "\n\n";
        else if (b.kv) md += b.kv.map(function (x) { return "**" + R(x[0]) + ":** " + R(x[1]).replace(/\n/g, "  \n"); }).join("\n\n") + "\n\n";
        else if (b.pre !== undefined) md += "```text\n" + R(b.pre).replace(/```/g, "ˋˋˋ") + "\n```\n\n";
        else if (b.diff) md += b.diff.map(function (d) { return d.op === "same" ? R(d.text) : d.op === "del" ? "~~" + R(d.text).trim() + "~~ " : "**" + R(d.text).trim() + "** "; }).join("") + "\n\n_Struck-through words were removed; bold words were added._\n\n";
        else if (b.table) {
          if (b.table.caption) md += "_" + R(b.table.caption) + "_\n\n";
          md += "| " + b.table.head.map(function (h) { return cell(R(h)); }).join(" | ") + " |\n|" + b.table.head.map(function () { return "---"; }).join("|") + "|\n";
          md += b.table.rows.map(function (r) { return "| " + r.map(function (c) { return cell(R(c)); }).join(" | ") + " |"; }).join("\n") + "\n\n";
        }
      });
    });
    return md;
  }
  function cell(s) { return str(s).replace(/\|/g, "\\|").replace(/\r?\n/g, "<br>"); }
  function toHtml(rep, opts) {
    var R = redactor(opts), h = "<h1>" + esc(R(rep.title)) + "</h1>" + (rep.subtitle ? "<p class=\"subtitle\">" + esc(R(rep.subtitle)) + "</p>" : "");
    h += "<p class=\"meta\">Scholarly Prompt Lab, Teaching Mode. " + (rep.audience === "student" ? "Student-facing report." : rep.audience === "instructor" ? "Instructor report: contains confidential material." : "") + (opts && opts.generated ? " Generated " + esc(opts.generated) + "." : "") + "</p>";
    rep.sections.filter(Boolean).forEach(function (s) {
      h += "<section><h2>" + esc(R(s.heading)) + "</h2>";
      s.blocks.forEach(function (b) {
        if (b.p) h += "<p>" + esc(R(b.p)).replace(/\n/g, "<br>") + "</p>";
        else if (b.note) h += "<p class=\"note\">" + esc(R(b.note)) + "</p>";
        else if (b.heading3) h += "<h3>" + esc(R(b.heading3)) + "</h3>";
        else if (b.heading4) h += "<h4>" + esc(R(b.heading4)) + "</h4>";
        else if (b.list) h += "<ul>" + b.list.map(function (x) { return "<li>" + esc(R(x)) + "</li>"; }).join("") + "</ul>";
        else if (b.kv) h += "<dl>" + b.kv.map(function (x) { return "<dt>" + esc(R(x[0])) + "</dt><dd>" + esc(R(x[1])).replace(/\n/g, "<br>") + "</dd>"; }).join("") + "</dl>";
        else if (b.pre !== undefined) h += "<pre>" + esc(R(b.pre)) + "</pre>";
        else if (b.diff) h += "<p class=\"diff\">" + b.diff.map(function (d) { return d.op === "same" ? esc(R(d.text)) : d.op === "del" ? "<del>" + esc(R(d.text)) + "</del>" : "<ins>" + esc(R(d.text)) + "</ins>"; }).join("") + "</p><p class=\"meta\">Struck-through words were removed; underlined words were added.</p>";
        else if (b.table) h += "<table>" + (b.table.caption ? "<caption>" + esc(R(b.table.caption)) + "</caption>" : "") + "<thead><tr>" + b.table.head.map(function (x) { return "<th scope=\"col\">" + esc(R(x)) + "</th>"; }).join("") + "</tr></thead><tbody>" +
          b.table.rows.map(function (r) { return "<tr>" + r.map(function (c, i) { return i === 0 ? "<th scope=\"row\">" + esc(R(c)) + "</th>" : "<td>" + esc(R(c)).replace(/\n/g, "<br>") + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>";
      });
      h += "</section>";
    });
    return h;
  }
  var CSS = "body{font-family:'Source Serif 4',Georgia,'Times New Roman',serif;font-size:11pt;line-height:1.5;color:#1f2a30;max-width:46em;margin:0 auto}" +
    " h1{font-size:19pt;margin:0 0 2pt} h2{font-size:13.5pt;margin:18pt 0 6pt;border-bottom:1px solid #9aa3a7;padding-bottom:2pt;break-after:avoid;page-break-after:avoid} h3{font-size:12pt;margin:12pt 0 4pt;break-after:avoid} h4{font-size:11pt;margin:10pt 0 3pt;break-after:avoid}" +
    " .subtitle{font-size:12.5pt;font-weight:bold;margin:0} .meta{color:#555;font-size:9.5pt} .note{border-left:3pt solid #8a5300;background:#fbf0da;padding:4pt 8pt;font-size:10pt}" +
    " table{border-collapse:collapse;width:100%;margin:6pt 0 10pt;break-inside:auto} caption{text-align:left;font-style:italic;font-size:9.5pt;padding:2pt 0} tr{break-inside:avoid;page-break-inside:avoid} thead{display:table-header-group}" +
    " th,td{border:1px solid #9aa3a7;padding:3pt 5pt;font-family:Calibri,Arial,sans-serif;font-size:9.5pt;vertical-align:top;text-align:left} thead th{background:#eef2f1}" +
    " dl{margin:4pt 0 8pt} dt{font-weight:bold;font-family:Calibri,Arial,sans-serif;font-size:9.5pt;margin-top:4pt} dd{margin:0 0 2pt 0;white-space:normal}" +
    " pre{font-family:Consolas,'Courier New',monospace;font-size:9pt;white-space:pre-wrap;border:1px solid #9aa3a7;padding:6pt} del{color:#9e1f3a} ins{color:#24694f;text-decoration:underline} section{break-inside:auto}";
  function wordDoc(rep, opts) {
    return "﻿<html xmlns:o=\"urn:schemas-microsoft-com:office:office\" xmlns:w=\"urn:schemas-microsoft-com:office:word\" xmlns=\"http://www.w3.org/TR/REC-html40\"><head><meta charset=\"utf-8\"><title>" + esc(rep.title) + "</title><style>" + CSS + "</style></head><body>" + toHtml(rep, opts) + "</body></html>";
  }
  function printDoc(rep, opts) {
    return "<!doctype html><html lang=\"en-GB\"><head><meta charset=\"utf-8\"><title>" + esc(rep.title) + "</title><style>" + CSS + " @page{size:A4;margin:18mm 16mm} @media print{body{max-width:none}}</style></head><body>" + toHtml(rep, opts) + "</body></html>";
  }
  // A student-facing report is checked: it must not contain what only the instructor writes.
  function checkStudentReport(ws, wb, rep) {
    if (rep.audience !== "student") return [];
    var text = toMarkdown(rep), problems = [];
    if (/confidential/i.test(text)) problems.push("The report mentions confidential material.");
    var secrets = [wb.instructorNotes].concat(Object.keys(wb.claims).map(function (k) { return wb.claims[k].instructorObservations; }))
      .concat(wb.defence.questions.map(function (q) { return q.guidance; })).concat(wb.defence.questions.map(function (q) { return q.expected; }))
      .concat(wb.defence.instructorRecords.map(function (o) { return o.text; }));
    secrets.forEach(function (s) { s = str(s).trim(); if (s.length > 12 && text.indexOf(s) !== -1) problems.push("The report contains instructor-only text: “" + s.slice(0, 40) + "…”"); });
    return problems;
  }

  /* ---------- CSV ---------- */
  function csvCell(v) { var s = str(v); return /[",\n\r]/.test(s) || /^[=+\-@\t]/.test(s) ? "\"" + (/^[=+\-@\t]/.test(s) ? "'" : "") + s.replace(/"/g, "\"\"") + "\"" : s; }
  function csv(rows) { return "﻿" + rows.map(function (r) { return r.map(csvCell).join(","); }).join("\r\n") + "\r\n"; }

  function gradebook(ws, activityId, opts) {
    var a = T.findActivity(ws, activityId);
    if (!a) return "";
    var rubric = a.rubric || A.defaultRubric(), dims = rubric.dimensions.filter(function (d) { return d.enabled !== false; });
    var names = opts && opts.includeNames;
    var head = ["identifier"].concat(names ? ["name"] : []).concat(["activity", "status", "missing_evidence"]);
    ["defence", "transfer"].forEach(function (src) { dims.forEach(function (d) { head.push(src + "_" + d.id); }); });
    head.push("grade_recorded_by_instructor", "feedback_released");
    var rows = [head];
    ws.students.filter(function (s) { return !a.courseId || s.courseId === a.courseId; }).forEach(function (s) {
      var wb = ws.workbooks.filter(function (w) { return w.activityId === a.id && w.studentId === s.id; })[0] || null;
      var r = [s.pseudonym].concat(names ? [s.name] : []).concat([a.id, A.status(wb, a).label, A.missingEvidence(wb, a).join(" ")]);
      ["defence", "transfer"].forEach(function (src) { dims.forEach(function (d) { var j = wb && wb.judgements[src][d.id]; r.push(j ? (j.level === "na" ? "not assessed" : String(j.level)) : ""); }); });
      r.push(wb ? wb.grade : "", wb && wb.feedback.released ? "yes" : "no");
      rows.push(r);
    });
    return csv(rows);
  }
  function annotationsCsv(ws, wb) {
    var rows = [["workbook", "turn_or_prompt", "start", "end", "category", "text", "origin", "rule", "status", "confirmed_by_instructor", "note"]];
    wb.annotations.items.forEach(function (x) { rows.push([wb.id, x.turn_id || x.promptId, x.start, x.end, x.category, x.text, x.origin, x.rule, x.status, x.confirmed ? "yes" : "no", x.note]); });
    return csv(rows);
  }

  /* ---------- the research dataset ---------- */
  var DICTIONARY = [
    ["participant", "string", "Research pseudonym (P-001 …). Assigned by Teaching Mode; not the teaching identifier and never a name."],
    ["condition", "string", "Research condition label (for example A, B, C, D) as configured by the investigator."],
    ["consent", "category", "Participation status: consented. Only consented, non-excluded participants are exported."],
    ["activity", "string", "Teaching activity identifier (TA-…)."],
    ["occasion", "string", "Assessment occasion identifier (for example O1 baseline, O2 post-assessment)."],
    ["source", "category", "Source of evidence: baseline, expressed (expressed complexity in the documented conversation), defence (independent claim defence), transfer (independent transfer)."],
    ["dimension", "category", "Educational framework dimension identifier."],
    ["assessor", "string", "Assessor identifier (R1 …), or TEACHING for a judgement copied from the teaching record when that option was chosen."],
    ["level", "ordinal", "0 insufficient evidence, 1 emerging, 2 developing, 3 proficient, 4 advanced; na not assessed. Ordinal: steps are not equal intervals."],
    ["rubric_version", "string", "Version of the rubric used."],
    ["adjudicated_level", "ordinal", "Level agreed after adjudication of a disagreement, if any. Same coding as level."],
    ["coded_at", "datetime", "When the coding was recorded (UTC, ISO 8601)."]
  ];
  function dataset(ws, opts) {
    opts = opts || {};
    var r = ws.research, rows = [], partRows = [], excluded = 0;
    var adj = {}; r.adjudications.forEach(function (a) { adj[a.key] = a; });
    var include = function (sid) { var pp = r.participants[sid]; return pp && pp.consent === "consented" && !pp.excluded; };
    Object.keys(r.participants).forEach(function (sid) {
      var pp = r.participants[sid];
      if (include(sid)) partRows.push([pp.code, pp.condition]); else excluded += 1;
    });
    r.codings.forEach(function (c) {
      if (!include(c.studentId)) return;
      var pp = r.participants[c.studentId], a = adj[T.codingKey(c)];
      rows.push([pp.code, pp.condition, "consented", c.activityId, c.occasion, c.source, c.dimension, c.assessor, String(c.level), c.rubricVersion, a ? String(a.level) : "", c.at]);
    });
    if (opts.includeTeachingJudgements) {
      ws.workbooks.forEach(function (wb) {
        if (!include(wb.studentId)) return;
        var pp = r.participants[wb.studentId], act = T.findActivity(ws, wb.activityId), rv = act && act.rubric ? act.rubric.version : "1.0";
        A.SOURCES.forEach(function (s) { Object.keys(wb.judgements[s.id]).forEach(function (d) { var j = wb.judgements[s.id][d]; rows.push([pp.code, pp.condition, "consented", wb.activityId, "", s.id, d, "TEACHING", String(j.level), rv, "", j.at]); }); });
      });
    }
    var head = DICTIONARY.map(function (d) { return d[0]; }).filter(function (k) { return k !== "consent"; });
    head.splice(2, 0, "consent");
    return { head: head, rows: rows, participants: partRows, excludedCount: excluded,
      codingsCsv: csv([head].concat(rows)), participantsCsv: csv([["participant", "condition"]].concat(partRows)), dictionaryCsv: csv([["variable", "type", "description"]].concat(DICTIONARY)),
      descriptivesCsv: descriptivesCsv(rows), readme: datasetReadme(ws, rows.length, partRows.length, excluded, opts) };
  }
  // Counts per level, and the median, which suits ordinal data. No means are calculated.
  function descriptivesCsv(rows) {
    var g = {};
    rows.forEach(function (r) { if (r[8] === "na") return; var k = [r[1], r[4], r[5], r[6]].join("|"); (g[k] = g[k] || []).push(parseInt(r[10] !== "" ? r[10] : r[8], 10)); });
    var out = [["condition", "occasion", "source", "dimension", "n", "level_0", "level_1", "level_2", "level_3", "level_4", "median"]];
    Object.keys(g).sort().forEach(function (k) {
      var v = g[k].filter(function (x) { return Number.isInteger(x); }).sort(function (a, b) { return a - b; }), n = v.length, c = [0, 0, 0, 0, 0];
      v.forEach(function (x) { c[x] += 1; });
      var med = !n ? "" : n % 2 ? String(v[(n - 1) / 2]) : v[n / 2 - 1] === v[n / 2] ? String(v[n / 2]) : v[n / 2 - 1] + "–" + v[n / 2];
      out.push(k.split("|").concat([String(n)]).concat(c.map(String)).concat([med]));
    });
    return csv(out);
  }
  function datasetReadme(ws, n, parts, excluded, opts) {
    var r = ws.research;
    return "# Research dataset: " + (r.studyTitle || "untitled study") + "\n\nExported from Scholarly Prompt Lab, Teaching Mode, on " + new Date().toISOString().slice(0, 10) + ".\n\n" +
      "- Participants exported: " + parts + " (consented and not excluded). Participants not exported: " + excluded + ".\n- Coding rows: " + n + ".\n" +
      "- Ethics reference recorded by the investigator: " + (r.ethicsReference || "none recorded") + ".\n" + (opts.includeTeachingJudgements ? "- Teaching judgements were included as assessor TEACHING at the investigator's request.\n" : "- Teaching judgements were not included; only research codings are exported.\n") +
      "\nNo names or teaching identifiers are included. Participant codes are research pseudonyms.\n\n" +
      "## Files\n\n- codings.csv: one row per coding (long format).\n- participants.csv: participant code and condition.\n- descriptives.csv: counts per level and the median by condition, occasion, source and dimension. Levels are ordinal; no means are calculated.\n- data-dictionary.csv: the variables.\n\n" +
      "## Status of the instrument\n\nThe five-dimensional educational framework has not been empirically validated. Research involving student data may require institutional ethics review and consent arrangements; exporting this file does not establish that approval was obtained. Research participation has no effect on academic grades in Teaching Mode: grades and research codings are stored separately.\n";
  }

  root.LAB_TEACHING_REPORTS = {
    REPORTS: [
      { id: "student-learning", label: "Student learning report", audience: "student", per: "student" },
      { id: "instructor-assessment", label: "Instructor assessment report", audience: "instructor", per: "student" },
      { id: "provenance", label: "Prompt authorship and provenance report", audience: "instructor", per: "student" },
      { id: "claim-defence", label: "Claim defence report", audience: "instructor", per: "student" },
      { id: "transfer", label: "Independent transfer report", audience: "instructor", per: "student" },
      { id: "cohort", label: "Cohort summary report", audience: "instructor", per: "activity" },
      { id: "activity", label: "Teaching activity report", audience: "instructor", per: "activity" },
      { id: "dataset", label: "Research dataset export", audience: "research", per: "workspace" }
    ],
    studentLearning: studentLearning, instructorAssessment: instructorAssessment, provenance: provenance, claimDefence: claimDefence, transfer: transferReport,
    cohort: cohort, activityReport: activityReport, dataset: dataset, DICTIONARY: DICTIONARY,
    toMarkdown: toMarkdown, toHtml: toHtml, wordDoc: wordDoc, printDoc: printDoc, checkStudentReport: checkStudentReport, csv: csv, gradebook: gradebook, annotationsCsv: annotationsCsv,
    NOT_DETECTION: NOT_DETECTION, LIMITS_BASELINE: LIMITS_BASELINE, FRAMEWORK_STATUS: FRAMEWORK_STATUS, esc: esc
  };
})(typeof self !== "undefined" ? self : globalThis);
