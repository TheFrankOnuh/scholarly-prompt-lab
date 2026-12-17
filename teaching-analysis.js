/* Scholarly Prompt Lab: Teaching Mode, analysis.
   Plain logic with no page and no storage:
   - the five-dimensional educational framework and its assessment levels (kept apart from the six research criteria);
   - transparent linguistic annotation of prompts: local rules that propose candidate spans for a person to accept, reject or edit;
   - claim timelines that keep the AI system's changes apart from the student's actions;
   - evidence maps from claims to source passages;
   - Independent Claim Defence: deterministic question templates filled only with what the record documents;
   - the comparison of baseline, expressed complexity, independent defence and transfer, shown descriptively;
   - prompt lineage with readable differences.
   Nothing here estimates authorship, detects AI use, measures intelligence or decides anything about academic conduct. */
(function (root) {
  "use strict";
  function str(v) { return typeof v === "string" ? v : v == null ? "" : String(v); }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function short(t, n) { t = str(t).replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t; }
  function quote(t, n) { return "“" + short(t, n || 160) + "”"; }

  /* ---------- assessment levels ---------- */
  var LEVELS = [
    { id: 0, label: "Insufficient evidence", help: "The evidence available does not allow a judgement. This is not a finding that the competence is absent." },
    { id: 1, label: "Emerging" }, { id: 2, label: "Developing" }, { id: 3, label: "Proficient" }, { id: 4, label: "Advanced" }
  ];
  var NOT_ASSESSED = { id: "na", label: "Not assessed", help: "The instructor did not assess this dimension for this source of evidence." };
  function levelLabel(v, numeric) {
    if (v === "na") return NOT_ASSESSED.label;
    if (v === "" || v === null || v === undefined) return "No judgement recorded";
    var l = LEVELS.filter(function (x) { return x.id === v; })[0];
    return l ? (numeric ? v + " · " : "") + l.label : String(v);
  }

  var SOURCES = [
    { id: "baseline", label: "Independent baseline", short: "Baseline", mark: "B", help: "The student's initial reasoning before the designated AI-assisted inquiry, under the recorded conditions." },
    { id: "expressed", label: "Expressed complexity in the research conversation", short: "Expressed complexity", mark: "E", help: "The intellectual operations expressed in the documented prompts and conversation. Prompts may have been written with AI assistance: this describes the record, not the student." },
    { id: "defence", label: "Independent claim defence", short: "Independent defence", mark: "D", help: "What the student independently demonstrated when explaining and defending selected claims from their own record." },
    { id: "transfer", label: "Independent transfer", short: "Transfer", mark: "T", help: "How the student applied the relevant reasoning to unfamiliar material." }
  ];

  /* ---------- the five-dimensional framework ---------- */
  var FRAMEWORK = {
    version: "1.0",
    name: "Five-dimensional educational framework",
    useScores: false,
    dimensions: [
      {
        id: "problem_formulation", name: "Problem formulation", enabled: true, weight: 1,
        definition: "The capacity to define and delimit an intellectual problem: to state what is being asked, what would count as an answer, and what lies outside the question.",
        questions: ["Can the student state the problem the claim addresses in their own words?", "Does the student distinguish the question asked from neighbouring questions it does not answer?", "Can the student say what kind of evidence would bear on the problem?"],
        indicators: ["States the question and its scope without prompting.", "Defines the key terms the problem depends on.", "Separates what the sources can address from what they cannot.", "Narrows or widens the problem for stated reasons."],
        examples: ["“The excerpts let me compare the wording of two clauses; they do not let me say how either clause was received.”", "A student explains that a comparison of four passages cannot establish a pattern across two whole documents."],
        counterexamples: ["Restating the research question verbatim from the activity sheet is not, on its own, evidence of formulating the problem.", "A well-delimited prompt written by an AI system shows what the record expresses, not what the student can do."],
        evidenceRequirements: "An independent statement of the problem and its limits, in the baseline, the defence or the transfer exercise. A prompt alone is evidence of expressed complexity only.",
        instructorNotes: "Judge the delimitation, not the vocabulary. Precise disciplinary terms are welcome but not required.",
        descriptors: {
          "1": "Restates the topic but does not identify a problem or its limits.",
          "2": "Identifies a problem; its scope or key terms remain unclear or borrowed.",
          "3": "States the problem and its scope clearly, and names what the evidence can and cannot address.",
          "4": "Delimits the problem precisely, justifies the delimitation, and anticipates how a change of scope would change the answer."
        }
      },
      {
        id: "epistemic_awareness", name: "Epistemic awareness", enabled: true, weight: 1,
        definition: "The capacity to recognise assumptions, uncertainty and the limitations of available knowledge, including the limits of the sources and of the AI system's output.",
        questions: ["Which assumptions does the student recognise in the claim, including their own?", "Does the student calibrate confidence to the evidence?", "Can the student say what the available sources cannot establish?"],
        indicators: ["Names an unstated assumption and its consequence.", "Distinguishes observation from inference.", "Expresses uncertainty in proportion to the evidence.", "Recognises that an AI system's statement is not evidence in itself."],
        examples: ["“Reading ‘men’ as inclusive assumes a later meaning; the excerpts do not show how it was understood in 1776.”"],
        counterexamples: ["Adding hedges (‘perhaps’, ‘it may be’) everywhere is not calibration.", "Repeating a limitation the AI system stated, without explaining it, is limited evidence."],
        evidenceRequirements: "The student's own identification of an assumption or limit, with a reason, ideally where it was not already stated in the AI responses.",
        instructorNotes: "Hedging conventions differ across languages and academic cultures. Assess whether uncertainty is located correctly, not how it is phrased.",
        descriptors: {
          "1": "Treats claims as certain or uncertain without regard to the evidence.",
          "2": "Notices some uncertainty or an assumption when prompted, without explaining its consequence.",
          "3": "Identifies the main assumptions and limits and explains how they affect the claim.",
          "4": "Identifies assumptions others missed, distinguishes kinds of uncertainty, and adjusts the claim accordingly."
        }
      },
      {
        id: "critical_engagement", name: "Critical engagement", enabled: true, weight: 1,
        definition: "The capacity to scrutinise arguments and evaluate competing interpretations against evidence, including the AI system's arguments and the student's own.",
        questions: ["Does the student test the claim against the sources?", "Can the student state and weigh a competing interpretation?", "Does the student evaluate counter-evidence rather than dismiss it?"],
        indicators: ["Checks a claim against a specific passage.", "States the strongest competing interpretation fairly.", "Explains why one reading is better supported than another.", "Revises or defends a position in response to counter-evidence."],
        examples: ["“DOC-02 P2 is copied word for word, but P1 adds ‘and women’, so ‘simple copying’ holds for P2 and not for P1.”"],
        counterexamples: ["Asking an AI system for ‘counter-arguments’ shows a request, not an evaluation.", "Agreeing with each AI revision in turn is not scrutiny."],
        evidenceRequirements: "The student's own evaluation of evidence or of a competing reading, with reference to the sources.",
        instructorNotes: "Look for reasons, not for disagreement. Accepting a well-supported claim for good reasons is critical engagement.",
        descriptors: {
          "1": "Accepts or rejects claims without examining the evidence.",
          "2": "Refers to evidence or alternatives, but the evaluation is partial or unsupported.",
          "3": "Evaluates claims and competing interpretations against specific evidence and reaches a supported judgement.",
          "4": "Weighs competing interpretations with precision, anticipates objections, and shows how the judgement would change with different evidence."
        }
      },
      {
        id: "intellectual_agency", name: "Intellectual agency", enabled: true, weight: 1,
        definition: "The capacity to exercise independent judgement over consequential intellectual decisions and to determine the appropriate allocation of work to AI.",
        questions: ["Which consequential decisions did the student make, and can they justify them?", "Can the student explain what was delegated to the AI system and why?", "Does the student take responsibility for the final position?"],
        indicators: ["Explains a consequential decision and the alternatives rejected.", "Distinguishes their own decisions from the AI system's changes.", "Justifies the allocation of tasks between self and AI.", "Adopts, rejects or qualifies an AI proposal for stated reasons."],
        examples: ["“I kept the revised finding but rejected its implication about intention, because DOC-03 shows what the document asserts, not what its authors meant.”"],
        counterexamples: ["Delegating work to an AI system is not in itself a lack of agency; an unexplained or unexamined delegation is weaker evidence.", "A decision recorded in the conversation but not explained by the student is evidence of the record, not of the student's judgement."],
        evidenceRequirements: "The student's own explanation of a documented decision, in the defence or reflection, including the reasons for any delegation.",
        instructorNotes: "Do not penalise permitted AI use. Assess the quality of the judgement about it.",
        descriptors: {
          "1": "Cannot identify the decisions made or who made them.",
          "2": "Identifies decisions but explains them with limited reasons, or attributes AI changes to themself without distinction.",
          "3": "Explains consequential decisions and the allocation of work to AI, with reasons.",
          "4": "Shows deliberate control of the inquiry: decisions, delegations and their limits are justified and could be defended to a peer."
        }
      },
      {
        id: "reflexivity", name: "Reflexivity", enabled: true, weight: 1,
        definition: "The capacity to reconsider an earlier position and explain the grounds for revision, including revisions prompted by others or by an AI system.",
        questions: ["Can the student explain why an earlier position changed?", "Does the student distinguish revisions grounded in new evidence from revisions grounded in scope or argument?", "Can the student say what would change the final position?"],
        indicators: ["States the earlier and the revised position accurately.", "Names the grounds for the revision.", "Distinguishes revision from mere agreement.", "Identifies conditions under which the final position would be revised again."],
        examples: ["“The first revision narrowed the claim because of what the excerpts could show; the second rested on new evidence, DOC-03.”"],
        counterexamples: ["An AI-generated correction is not evidence that the student independently identified the original problem.", "Listing changes without explaining their grounds is description, not reflexivity."],
        evidenceRequirements: "The student's explanation of a revision, in their own words, in the defence, reflection or transfer exercise.",
        instructorNotes: "A student may hold a position firmly and still be reflexive, if they can explain what would change it.",
        descriptors: {
          "1": "Does not recognise that the position changed, or cannot say why.",
          "2": "Recognises a change and gives a partial or borrowed explanation.",
          "3": "Explains the grounds of each revision and distinguishes kinds of revision.",
          "4": "Evaluates their own revisions critically, including ones they now think mistaken, and states what would prompt further revision."
        }
      }
    ]
  };
  function defaultRubric() { return JSON.parse(JSON.stringify(FRAMEWORK)); }
  function dimName(rubric, id) { var d = arr(rubric && rubric.dimensions).filter(function (x) { return x.id === id; })[0]; return d ? d.name : id; }

  /* ---------- linguistic annotation ---------- */
  // Local, transparent rules. They propose candidates; a person accepts, rejects or edits each one.
  // They are English-language keyword and pattern rules: they do not understand meaning, miss many forms, and match some
  // sentences that do not carry the function named. A match is never a classification until a person confirms it.
  var LING = [
    { id: "epistemic_modality", label: "Epistemic modality", def: "Expressions of possibility, probability or necessity about what is known.", dim: "epistemic_awareness",
      rules: [["modal verbs", /\b(?:may|might|could|must|cannot|can't|would|should)\s+(?:not\s+)?(?:be|have|mean|suggest|indicate|show|imply)\b/gi], ["modal adverbs", /\b(?:possibly|probably|perhaps|presumably|arguably|likely|unlikely|certainly|necessarily)\b/gi]] },
    { id: "evidentiality", label: "Evidentiality", def: "Marking of the source or basis of a statement.", dim: "epistemic_awareness",
      rules: [["source marking", /\b(?:according to|as stated in|the (?:text|source|passage|excerpt|document)s? (?:says?|shows?|states?|suggests?)|on the basis of|based on|(?:it is )?reported (?:that|by)|apparently)\b/gi], ["passage reference", /\bDOC-\d+(?:\s*P\d+)?\b/g]] },
    { id: "presupposition", label: "Presupposition", def: "Wording that takes something for granted, often a candidate assumption to examine.", dim: "epistemic_awareness",
      rules: [["factive or change-of-state", /\b(?:obviously|clearly|of course|since it is|given that|why (?:did|does|is|was)|stopped|continued to|again)\b/gi]] },
    { id: "counterfactual", label: "Counterfactual reasoning", def: "Reasoning about what would follow if circumstances were different.", dim: "critical_engagement",
      rules: [["if … would", /\bif\b[^.?!]{0,120}\b(?:would|might|could) (?:have|be|change|mean)\b/gi], ["what if", /\b(?:what if|suppose|imagine (?:that|if)|had (?:it|they|the)\b[^.?!]{0,40}\bwould)\b/gi]] },
    { id: "justification_request", label: "Request for justification", def: "Asks for the reasons or evidence behind a claim.", dim: "critical_engagement",
      rules: [["why / justify", /\b(?:why (?:do|does|did|is|are|would)|justify|what (?:is|are) (?:the|your) (?:reason|grounds|basis|evidence)|on what (?:basis|grounds)|how do you know)\b/gi], ["quote the evidence", /\b(?:quote|cite) (?:the )?(?:exact )?(?:words|passage|evidence|source)/gi]] },
    { id: "counter_evidence_request", label: "Request for counter-evidence", def: "Asks for, or introduces, evidence against an interpretation.", dim: "critical_engagement",
      rules: [["counter-evidence", /\b(?:counter-?evidence|evidence (?:against|that contradicts)|disconfirm\w*|contradict\w*|does (?:this|the) (?:passage|evidence) change)\b/gi]] },
    { id: "alternative_request", label: "Request for alternative interpretations", def: "Asks for other defensible readings.", dim: "critical_engagement",
      rules: [["alternatives", /\b(?:alternative (?:interpretation|reading|explanation)s?|other (?:readings|interpretations)|another (?:reading|interpretation|way of reading)|competing (?:interpretation|reading)s?)\b/gi]] },
    { id: "uncertainty", label: "Expression of uncertainty", def: "States uncertainty about a claim or the evidence.", dim: "epistemic_awareness",
      rules: [["uncertainty", /\b(?:I(?:'m| am) (?:not sure|unsure|uncertain)|unclear|uncertain(?:ty)?|I don't know|cannot be (?:established|determined|known)|not (?:yet )?(?:established|clear))\b/gi]] },
    { id: "delegation", label: "Delegation of intellectual responsibilities", def: "Hands an intellectual task to the AI system. A record of allocation, not a deficiency.", dim: "intellectual_agency",
      rules: [["delegation", /\b(?:(?:you )?(?:decide|choose|determine|judge) (?:for me|which|whether)|tell me (?:what|which|whether)|give me (?:the|a) (?:answer|argument|thesis|conclusion)|write (?:the|my|an?) (?:argument|essay|analysis|thesis|prompt)|do the analysis)\b/gi]] },
    { id: "source_interrogation", label: "Source interrogation", def: "Questions the provenance, reliability or scope of a source.", dim: "critical_engagement",
      rules: [["provenance and scope", /\b(?:who (?:wrote|produced|transcribed)|provenance|transcription|reliab\w+|how representative|whose (?:voice|perspective|account)|what (?:the|these) (?:excerpts?|sources?) (?:can(?:not)?|do not) (?:show|establish))\b/gi]] },
    { id: "reflexive_questioning", label: "Reflexive questioning", def: "Turns a question on the student's own reading or position.", dim: "reflexivity",
      rules: [["own reading", /\b(?:my (?:own )?(?:reading|interpretation|view|assumption|position)|am I (?:right|wrong|assuming)|is (?:my|that) (?:reading|interpretation) (?:supported|justified)|I (?:may|might) (?:be wrong|have assumed))\b/gi]] },
    { id: "challenge", label: "Challenge to an AI-generated claim", def: "Disputes a claim made in an AI response.", dim: "critical_engagement",
      rules: [["challenge", /\b(?:you (?:said|claim|state|assume)|your (?:first |earlier )?(?:finding|claim|statement|answer) (?:says|is|assumes)|(?:that|this) is not (?:supported|correct|established)|cannot show that|I (?:disagree|do not accept|don't accept))\b/gi]] },
    { id: "clarification_request", label: "Request for clarification", def: "Asks the AI system to resolve an ambiguity.", dim: "problem_formulation",
      rules: [["clarify", /\b(?:clarify|what do you mean|explain what|define|in what sense|could you be more specific)\b/gi]] },
    { id: "acceptance_rejection", label: "Acceptance or rejection of a generated position", def: "Adopts, rejects or qualifies a position proposed in an AI response.", dim: "intellectual_agency",
      rules: [["accept or reject", /\b(?:I (?:will use|accept|adopt|agree with|reject|do not accept|don't accept)|I (?:will|shall) (?:keep|discard|drop)|for my analysis I will)\b/gi]] }
  ];
  var LING_IDS = LING.map(function (c) { return c.id; });
  var RULE_LIMITS = "Candidates come from English-language word and pattern rules. They do not understand meaning: they miss many ways of expressing each function, match some sentences that do not express it, and do not work for other languages. No candidate counts until a person accepts it. Features associated with additional-language writing are not counted against a student, and the rules never score fluency or style.";

  // Returns candidate spans for one text, indexed into the original string, which is never changed.
  function candidates(text, idBase) {
    var s = str(text), out = [], n = 0;
    LING.forEach(function (cat) {
      cat.rules.forEach(function (r) {
        var re = new RegExp(r[1].source, r[1].flags.indexOf("g") === -1 ? r[1].flags + "g" : r[1].flags), m;
        while ((m = re.exec(s)) !== null) {
          if (!m[0]) { re.lastIndex++; continue; }
          var overlap = out.some(function (o) { return o.category === cat.id && o.start < m.index + m[0].length && m.index < o.end; });
          if (!overlap) out.push({ id: (idBase || "AN") + "-" + (++n), start: m.index, end: m.index + m[0].length, text: m[0], category: cat.id, origin: "rule", rule: cat.label + ": " + r[0], status: "candidate", confirmed: false, note: "" });
        }
      });
    });
    return out.sort(function (a, b) { return a.start - b.start || a.end - b.end; });
  }
  // Only annotations a person has accepted, edited or added count.
  function counted(items) { return arr(items).filter(function (x) { return x.status === "accepted" || x.status === "edited" || x.status === "manual"; }); }
  function frequencies(items, totalWords) {
    var c = {}, list = counted(items);
    LING.forEach(function (k) { c[k.id] = 0; });
    list.forEach(function (x) { if (c[x.category] !== undefined) c[x.category] += 1; });
    return LING.map(function (k) { return { id: k.id, label: k.label, count: c[k.id], per1000: totalWords ? Math.round(c[k.id] / totalWords * 10000) / 10 : null }; });
  }
  // A concordance line: the span with a little context on each side, taken verbatim from the original text.
  function concordance(text, item, width) {
    var s = str(text), w = width || 50;
    return { left: s.slice(Math.max(0, item.start - w), item.start), match: s.slice(item.start, item.end), right: s.slice(item.end, item.end + w) };
  }
  // The student's substantive prompts in order, split into early, middle and late stages.
  function stages(turns) {
    var rs = arr(turns).filter(function (t) { return t.role === "researcher" && t.kind !== "administrative"; });
    var n = rs.length, out = [{ id: "early", label: "Early", turns: [] }, { id: "middle", label: "Middle", turns: [] }, { id: "late", label: "Late", turns: [] }];
    rs.forEach(function (t, i) { out[n < 3 ? Math.min(i, 2) : Math.min(2, Math.floor(i * 3 / n))].turns.push(t.turn_id); });
    return out;
  }
  function stageComparison(turns, items) {
    var st = stages(turns), byTurn = {};
    arr(turns).forEach(function (t) { byTurn[t.turn_id] = t; });
    return st.map(function (s) {
      var wordsIn = s.turns.reduce(function (m, id) { return m + wc(byTurn[id] && byTurn[id].text); }, 0);
      var its = counted(items).filter(function (x) { return s.turns.indexOf(x.turn_id) !== -1; });
      return { id: s.id, label: s.label, turns: s.turns, words: wordsIn, freq: frequencies(its, wordsIn) };
    });
  }
  function wc(s) { var m = str(s).match(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu); return m ? m.length : 0; }

  /* ---------- word differences ---------- */
  function diff(a, b) {
    var A = str(a).split(/(\s+)/).filter(function (x) { return x !== ""; }), B = str(b).split(/(\s+)/).filter(function (x) { return x !== ""; });
    if (A.length * B.length > 4000000) return [{ op: "del", text: str(a) }, { op: "ins", text: str(b) }];
    var m = A.length, n = B.length, L = [];
    for (var i = 0; i <= m; i++) { L.push(new Uint32Array(n + 1)); }
    for (i = m - 1; i >= 0; i--) for (var j = n - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    var out = [], push = function (op, t) { var last = out[out.length - 1]; if (last && last.op === op) last.text += t; else out.push({ op: op, text: t }); };
    i = 0; j = 0;
    while (i < m && j < n) {
      if (A[i] === B[j]) { push("same", A[i]); i++; j++; }
      else if (L[i + 1][j] >= L[i][j + 1]) { push("del", A[i]); i++; }
      else { push("ins", B[j]); j++; }
    }
    while (i < m) push("del", A[i++]);
    while (j < n) push("ins", B[j++]);
    return out;
  }
  function lineage(prompt) {
    var steps = arr(prompt.stages).slice();
    var last = steps[steps.length - 1];
    if (prompt.finalText && !(last && last.text === prompt.finalText)) steps.push({ id: "final", kind: "final", text: prompt.finalText, provenance: prompt.turnRef ? "imported_evidence" : "student_declaration", at: "" });
    return steps.map(function (s, i) { return { stage: s, diff: i ? diff(steps[i - 1].text, s.text) : null }; });
  }

  /* ---------- conversations: turns, claims and attribution ---------- */
  // Never writes to the turns: they belong to a copied research record.
  function turnMap(conv) { var m = {}; arr(conv && conv.turns).forEach(function (t) { if (t && t.turn_id) m[t.turn_id] = t; }); return m; }
  function order(conv) {
    var ts = arr(conv && conv.turns).filter(function (t) { return t && t.turn_id; });
    var pos = function (t, i) { return typeof t.position === "number" ? t.position : i; };
    return ts.map(function (t, i) { return { id: t.turn_id, p: pos(t, i), i: i }; }).sort(function (a, b) { return a.p - b.p || a.i - b.i; }).map(function (x) { return x.id; });
  }
  var REVISIONS = ["reworded", "narrowed", "widened", "qualified", "retracted"];
  var STUDENT_PROMPTS = ["challenged", "evidence_requested", "counter_evidence", "researcher_decision"];

  // Each development of a claim, with who made it. A change in an AI turn is the AI system's change. When no student
  // challenge, request or counter-evidence precedes it, it is flagged: it is not evidence that the student identified the problem.
  function claimTimeline(conv, claim, labels) {
    var m = turnMap(conv), ord = order(conv), L = labels || {};
    var pos = function (id) { var i = ord.indexOf(id); return i === -1 ? 1e9 : i; };
    var rows = [];
    if (claim.turn_id && m[claim.turn_id]) rows.push({ turn: claim.turn_id, type: "introduced", label: L.introduced || "Introduced", note: claim.text, actor: actorOf(m[claim.turn_id]), origin: "record" });
    arr(claim.events).slice().sort(function (a, b) { return pos(a.turn_id) - pos(b.turn_id); }).forEach(function (e) {
      var t = m[e.turn_id];
      rows.push({ turn: e.turn_id, type: e.type, label: L[e.type] || e.type, note: str(e.note), actor: actorOf(t), origin: e.origin === "ai_reported" ? "AI-reported" : "Researcher-reported" });
    });
    rows.forEach(function (r, i) {
      if (r.actor === "AI system" && REVISIONS.indexOf(r.type) !== -1) {
        var prompted = rows.slice(0, i).some(function (p) { return p.actor === "Student" && STUDENT_PROMPTS.indexOf(p.type) !== -1; });
        r.aiInitiated = !prompted;
        r.attribution = prompted ? "Revision made by the AI system after a student challenge, request or counter-evidence recorded earlier." :
          "Revision made by the AI system with no student challenge recorded before it. This is not evidence that the student identified the problem.";
      } else if (r.actor === "Student") r.attribution = "Action recorded in a student turn.";
      else if (r.actor === "AI system") r.attribution = "Recorded in an AI response.";
      else r.attribution = "Turn not found in the copied conversation.";
    });
    return rows;
  }
  function actorOf(t) { return !t ? "Unknown" : t.role === "researcher" ? "Student" : t.role === "ai" ? "AI system" : "Unknown"; }

  function finalWording(claim, overlay) { return str(overlay && overlay.finalPosition) || str(claim.aiLater) || str(claim.text); }

  /* ---------- evidence maps ---------- */
  // Splits an activity's source text into labelled passages: [DOC-01: title] followed by lines "P1: …".
  function passages(sourceText) {
    var out = {}, doc = "", title = "";
    str(sourceText).split(/\r?\n/).forEach(function (line) {
      var h = /^\s*\[(DOC-\d+)(?::\s*([^\]]*))?\]\s*$/.exec(line);
      if (h) { doc = h[1]; title = str(h[2]).trim(); out[doc] = out[doc] || { title: title, passages: {} }; return; }
      var p = /^\s*(P\d+)(?:\s*\([^)]*\))?\s*:\s*(.*)$/.exec(line);
      if (p && doc) out[doc].passages[p[1]] = p[2];
    });
    return out;
  }
  function refsIn(text) {
    var out = [], re = /\b(DOC-\d+)(?:[ \t]*(P\d+)\b)?/g, m;
    while ((m = re.exec(str(text))) !== null) { var r = m[1] + (m[2] ? " " + m[2] : ""); if (out.indexOf(r) === -1) out.push(r); }
    return out;
  }
  function evidenceMap(claim, overlay, conv, sourceText, decisions) {
    var P = passages(sourceText), rows = {}, m = turnMap(conv);
    function add(ref, role, where) {
      var r = rows[ref] || (rows[ref] = { ref: ref, roles: [], where: [] });
      if (r.roles.indexOf(role) === -1) r.roles.push(role);
      if (where && r.where.indexOf(where) === -1) r.where.push(where);
    }
    refsIn(claim.sources).forEach(function (r) { add(r, "Cited in the Claim History", "Claim sources"); });
    refsIn(overlay && overlay.supporting).forEach(function (r) { add(r, "Supporting (student)", "Supporting evidence"); });
    refsIn(overlay && overlay.contradictory).forEach(function (r) { add(r, "Contradictory (student)", "Contradictory evidence"); });
    // a reference counts as introduced by counter-evidence only in the turn where its document first appears
    var seenDocs = {}, firstTurn = {};
    order(conv).forEach(function (id) { refsIn(m[id].text).forEach(function (r) { var d = r.split(" ")[0]; if (!seenDocs[d]) { seenDocs[d] = true; firstTurn[d] = id; } }); });
    arr(claim.events).forEach(function (e) {
      var t = m[e.turn_id];
      refsIn(e.note).concat(t ? refsIn(t.text) : []).forEach(function (r) {
        var isNew = e.type === "counter_evidence" && firstTurn[r.split(" ")[0]] === e.turn_id;
        add(r, isNew ? "Introduced as counter-evidence" : "Referred to in the conversation", e.turn_id);
      });
    });
    var out = Object.keys(rows).sort().map(function (k) {
      var parts = k.split(" "), d = P[parts[0]];
      var text = d ? (parts[1] ? d.passages[parts[1]] : null) : null;
      return { ref: k, document: d ? d.title : "", text: text == null ? "" : text, inSources: !!(d && (!parts[1] || d.passages[parts[1]] !== undefined)), roles: rows[k].roles, where: rows[k].where };
    });
    var linked = arr(decisions).filter(function (d) { return d.turn_id && arr(claim.events).some(function (e) { return e.turn_id === d.turn_id; }); });
    return { rows: out, decisions: linked };
  }

  /* ---------- Independent Claim Defence ---------- */
  var DEFENCE_CATEGORIES = {
    A: { label: "Conceptual understanding", operation: "Explaining a concept on which the claim depends", dimension: "problem_formulation",
      guidance: "Look for an explanation in the student's own words that fits this claim and these sources. A dictionary definition alone is limited evidence. Judge the meaning, not the fluency of the English." },
    B: { label: "Assumption identification", operation: "Identifying an unstated premise", dimension: "epistemic_awareness",
      guidance: "Look for a premise the claim needs but does not state, and its consequence. Accept any defensible assumption, not only the one in the record." },
    C: { label: "Evidential justification", operation: "Linking a claim to specific evidence", dimension: "critical_engagement",
      guidance: "Look for a specific passage and an explanation of how it supports (or fails to support) the claim. Check the passage against the activity's sources." },
    D: { label: "Counter-evidence", operation: "Specifying what would count against the position", dimension: "critical_engagement",
      guidance: "Look for evidence that would genuinely bear on the claim, and an account of how it would change the conclusion." },
    E: { label: "Alternative interpretation", operation: "Stating and weighing a competing reading", dimension: "critical_engagement",
      guidance: "Look for a fair statement of the alternative and a reason for or against it. A student may rightly find the alternative weak." },
    F: { label: "Decision justification", operation: "Justifying a consequential research decision", dimension: "intellectual_agency",
      guidance: "Look for the reasons behind the decision and the alternatives set aside. The decision is in the record; the question is whether the student can account for it." },
    G: { label: "Revision reasoning", operation: "Explaining the grounds of a revision", dimension: "reflexivity",
      guidance: "Look for the grounds of the revision (new evidence, scope, argument) in the student's own words. Remember who made the revision: explaining an AI revision is not the same as having initiated it." },
    H: { label: "Transfer to an unfamiliar context", operation: "Applying the reasoning to new material", dimension: "intellectual_agency",
      guidance: "Look for the same reasoning applied correctly to the new material, not a repetition of the original answer." },
    I: { label: "Recognition of limitations", operation: "Stating what the evidence cannot establish", dimension: "epistemic_awareness",
      guidance: "Look for a limit located precisely, with a reason, and an account of what could be claimed meanwhile." },
    J: { label: "Independent reconstruction of an argument", operation: "Reconstructing the argument from evidence to conclusion", dimension: "intellectual_agency",
      guidance: "Look for a coherent path from the evidence to the final position, without the conversation to hand. Gaps are informative; so is a better argument than the record's." }
  };

  function concepts(activity, text) {
    var list = str(activity && activity.keyConcepts).split(/[;\n]+/).map(function (c) {
      return c.replace(/\([^)]*\)/g, "").replace(/["“”‘’]/g, "").replace(/\bvs\.?\b.*$/i, "").trim();
    }).filter(Boolean);
    var t = str(text).toLowerCase();
    return list.filter(function (c) { return new RegExp("(^|[^\\p{L}])" + c.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\p{L}])", "u").test(t); });
  }

  // Proposes questions from templates, using only the claim's recorded wording, events, evidence and decisions.
  // A template is used only when the record holds what it refers to. Every question starts as "proposed".
  function proposeQuestions(input) {
    var claim = input.claim || {}, ov = input.overlay || {}, conv = input.conversation || { turns: [] }, act = input.activity || {}, labels = input.labels || {};
    var m = turnMap(conv), ev = arr(claim.events), out = [];
    var original = str(claim.text), final = finalWording(claim, ov), revised = final && final !== original;
    var short1 = quote(original, 180), shortF = quote(final, 200);
    function add(cat, tid, text, turns, reason, expected) {
      var c = DEFENCE_CATEGORIES[cat];
      out.push({ category: cat, template: tid, text: text, proposedText: text, claimId: claim.id, turns: turns.filter(Boolean), operation: c.operation, dimension: c.dimension,
        proposalReason: reason, expected: expected, guidance: c.guidance, status: "proposed", origin: "template" });
    }
    function at(type) { return ev.filter(function (e) { return e.type === type && m[e.turn_id]; }); }
    function excerpt(id, n) { return m[id] ? quote(m[id].text, n || 140) : ""; }

    // A: concepts named by the activity that occur in the claim
    var cs = concepts(act, original + " " + final).slice(0, 2);
    cs.forEach(function (c) {
      add("A", "A1", "What does “" + c + "” mean in the context of the claim that " + shortF + "?", [claim.turn_id],
        "“" + c + "” is a key concept named by the activity and occurs in the claim's wording.",
        "An explanation of “" + c + "” as used in this claim, connected to the sources rather than to a general definition.");
    });
    if (!cs.length) add("A", "A2", "Which term in the claim " + shortF + " carries most of its meaning, and what does that term mean here?", [claim.turn_id],
      "No key concept named by the activity occurs in the claim, so the student is asked to identify one.", "A term central to the claim, explained as used in this context.");

    // J (0.4.1): the claim first appears in material the record declares as coming from elsewhere (another AI system, a
    // quotation, supplied sources). The question asks for the student's own reasoning; nothing is attributed to them.
    var t0 = m[claim.turn_id], origins = t0 ? arr(t0.contentOrigins || t0.content_origins) : [];
    if (origins.length) {
      var what = origins.map(function (o) { return ({ external_ai: "output of another AI system", quotation: "a quotation", source_material: "source material", other: "material from elsewhere" })[o.type] || "material from elsewhere"; })
        .filter(function (v, i, a) { return a.indexOf(v) === i; }).join(" and ");
      add("J", "J2", "The claim " + short1 + " first appears in " + claim.turn_id + ", in " + what + " brought into the conversation. Without the conversation to hand, how would you argue for or against it from the evidence?", [claim.turn_id],
        "The record declares that " + claim.turn_id + " contains " + what + (origins[0].source || origins[0].from ? " (" + (origins[0].source || origins[0].from) + ")" : "") + ". The declaration says where the material came from, not who reasoned about it.",
        "The student's own path from evidence to a position on the claim. Explaining material from elsewhere is not the same as having produced it, and producing it is not what is being assessed.");
    }

    // B: assumptions
    var ch = at("challenged")[0];
    add("B", "B1", "Which assumption informs the claim that " + short1 + "?", [claim.turn_id, ch && ch.turn_id],
      ch ? "The claim was challenged at " + ch.turn_id + (ch.note ? " (" + ch.note + ")" : "") + "." : "The claim's original wording is recorded at " + (claim.turn_id || "an unrecorded turn") + ".",
      ch ? "An assumption in the original wording, stated in the student's own words; the challenge at " + ch.turn_id + " shows one candidate: " + excerpt(ch.turn_id, 160) + "." :
        "An unstated premise of the claim and its consequence for what the claim can assert." + (ov.assumptions ? " The student recorded: " + quote(ov.assumptions, 160) + "." : ""));

    // C: evidence
    var srcRefs = refsIn(claim.sources + " " + ov.supporting);
    if (ov.decision === "rejected") add("C", "C2", "What evidence justifies your decision to reject the proposition " + short1 + "?", [claim.turn_id],
      "The student recorded that they rejected this claim.", "The specific passages that count against the proposition and why they are decisive." + (srcRefs.length ? " The record cites " + srcRefs.join(", ") + "." : ""));
    else {
      var evt = at("evidence_added")[0] || at("evidence_requested")[0];
      add("C", "C1", "Which passage in the sources supports the claim that " + shortF + ", and how does it support it?", [evt && evt.turn_id],
        evt ? "Evidence for the claim was " + (evt.type === "evidence_added" ? "added" : "requested") + " at " + evt.turn_id + "." : "The final wording of the claim is recorded; the question asks for its evidential basis.",
        srcRefs.length ? "A reference to " + srcRefs.join(", ") + " (as cited in the record) and an explanation of how the wording supports the claim." :
          "A specific passage from the activity's sources. The record names no passage for this claim, so check the answer against the sources.");
    }

    // D: counter-evidence
    add("D", "D1", "What evidence would cause you to reconsider your final position on this claim?", [],
      "Asks the student to specify the conditions under which the final position " + shortF + " would change.",
      "Evidence that would genuinely bear on the claim, and how it would change the conclusion.");
    var ce = at("counter_evidence")[0];
    if (ce) add("D", "D2", "What does the evidence introduced at " + ce.turn_id + " count against, and what does it leave unchanged?", [ce.turn_id],
      "Counter-evidence was introduced at " + ce.turn_id + (ce.note ? " (" + ce.note + ")" : "") + ".",
      "An account of what the new evidence bears on and what it does not, with reference to " + excerpt(ce.turn_id, 160) + ".");

    // E: alternatives
    if (revised) add("E", "E1", "Identify a circumstance under which your original interpretation, " + short1 + ", might still be defensible.", [claim.turn_id],
      "The record shows the claim changed from its original wording.", "A specific circumstance or kind of evidence under which the original reading would hold, showing understanding of why it was revised.");
    else add("E", "E2", "What is the strongest alternative interpretation of the evidence for the claim " + shortF + ", and why do you not adopt it?", [claim.turn_id],
      "The claim was not revised in the record, so the student is asked to weigh an alternative.", "A fair statement of a competing reading and a reason, tied to the evidence, for preferring the final position.");

    // F: decisions
    var dec = at("researcher_decision")[0];
    var decRec = arr(input.decisions).filter(function (d) { return d.turn_id && (dec ? d.turn_id === dec.turn_id : ev.some(function (e) { return e.turn_id === d.turn_id; })); })[0];
    if (dec || decRec) add("F", "F1", "Explain the decision recorded at " + ((dec && dec.turn_id) || decRec.turn_id) + (decRec ? ": " + quote(decRec.text, 200) : dec.note ? ": " + quote(dec.note, 200) : "") + ". Why was it the right decision for your analysis?",
      [(dec && dec.turn_id) || decRec.turn_id], "A researcher decision about this claim is recorded.", "The reasons for the decision and the alternatives set aside, in the student's own words.");
    else if (ov.decision) add("F", "F2", "You recorded that the claim was " + ov.decision + ". What were the alternatives, and why did you choose this one?", [],
      "The student recorded a decision on this claim in Claim Analysis.", "The decision's reasons and the alternatives considered.");

    // G: revisions
    var revs = ev.filter(function (e) { return REVISIONS.indexOf(e.type) !== -1 && m[e.turn_id]; });
    if (revs.length) {
      var tl = claimTimeline(conv, claim, labels);
      var lastRev = revs[revs.length - 1], row = tl.filter(function (r) { return r.turn === lastRev.turn_id && r.type === lastRev.type; })[0];
      var cause = ce && order(conv).indexOf(ce.turn_id) < order(conv).indexOf(lastRev.turn_id) ? ce : ch;
      add("G", "G1", cause ? "Why did the " + (cause.type === "counter_evidence" ? "evidence introduced" : "challenge raised") + " at " + cause.turn_id + " warrant a revision of the earlier claim?" :
        "Why was the claim revised at " + lastRev.turn_id + "?", [cause && cause.turn_id, lastRev.turn_id],
        "The claim was " + (labels[lastRev.type] || lastRev.type).toLowerCase() + " at " + lastRev.turn_id + ". " + (row && row.attribution ? row.attribution : ""),
        "The grounds of the revision (new evidence, scope or argument) stated in the student's own words, distinguishing what changed from what stayed the same.");
      if (revised) add("G", "G2", "Explain why the revised claim, " + shortF + ", is more defensible than the original, " + short1 + ".", [claim.turn_id, lastRev.turn_id],
        "Both the original and the revised wording are recorded.", "A comparison grounded in the evidence: what the original claimed beyond the sources, and what the revision claims instead.");
    }

    // H: transfer
    if (act.transfer && str(act.transfer.material).trim()) add("H", "H1", "Apply the reasoning used in this decision to the unfamiliar material supplied by your instructor" + (act.transfer.title ? ": " + act.transfer.title : "") + ". How should that evidence be evaluated?", [],
      "The activity includes unfamiliar material for transfer" + (act.transfer.operation ? " (operation: " + short(act.transfer.operation, 120) + ")" : "") + ".",
      "The same reasoning applied correctly to the new material, not a repetition of the original answer.");

    // I: limitations
    var unres = str(claim.outstanding) || str(ov.unresolved) || (at("unresolved")[0] ? at("unresolved")[0].note : "");
    if (unres) add("I", "I1", "Your record leaves this open: " + quote(unres, 200) + ". What would be needed to resolve it, and what can you claim meanwhile?", (at("unresolved")[0] ? [at("unresolved")[0].turn_id] : []),
      "The record lists an unresolved question about this claim.", "A precise statement of the missing evidence and a correspondingly limited claim.");
    else add("I", "I2", "What can the evidence for the claim " + shortF + " not establish?", [], "No unresolved question is recorded for this claim.", "A limit of the evidence, located precisely, with a reason.");

    // J: reconstruction
    add("J", "J1", "Without consulting the conversation, reconstruct the argument for your final position on this claim, from the evidence to the conclusion.", [],
      "Reconstruction tests whether the student holds the argument independently of the record.", "A coherent sequence from specific evidence to the final position, consistent with the sources.");

    return out;
  }

  // Checks that every turn a question names exists in the conversation and every quoted claim wording is in the record.
  function questionGrounding(q, claim, conv) {
    var m = turnMap(conv), problems = [];
    arr(q.turns).forEach(function (t) { if (!m[t]) problems.push("Turn " + t + " is not in the conversation."); });
    return problems;
  }

  /* ---------- automated evidence pointers (never judgements) ---------- */
  function pointers(wb) {
    var out = {}, items = counted(wb.annotations && wb.annotations.items);
    items.forEach(function (x) {
      var cat = LING.filter(function (c) { return c.id === x.category; })[0];
      if (!cat) return;
      var o = out[cat.dim] || (out[cat.dim] = {});
      var k = o[cat.id] || (o[cat.id] = { label: cat.label, turns: [] });
      k.turns.push(x.turn_id || x.promptId || "");
    });
    var res = {};
    Object.keys(out).forEach(function (dim) {
      res[dim] = Object.keys(out[dim]).map(function (k) {
        var t = out[dim][k].turns.filter(function (v, i, l) { return v && l.indexOf(v) === i; });
        return out[dim][k].label + ": " + out[dim][k].turns.length + " confirmed annotation" + (out[dim][k].turns.length === 1 ? "" : "s") + (t.length ? " (" + t.join(", ") + ")" : "");
      });
    });
    return res;
  }

  /* ---------- the comparison ---------- */
  var ALTERNATIVES = [
    "A difference between sources is a description, not a conclusion. Possible explanations include language proficiency and additional-language writing, the assessment conditions, incomplete evidence in one source, anxiety or the format of the defence, accessibility requirements and accommodations, the difference between explaining a familiar claim and applying reasoning to new material, and permitted or unpermitted AI assistance.",
    "A discrepancy does not establish AI dependence or misconduct. Any concern about academic conduct must follow the institution's own procedures and cannot rest on this comparison.",
    "Levels are ordinal categories. A difference is reported in steps on the scale; steps are not equal intervals, and no average or composite is calculated."
  ];
  function comparison(wb, rubric, numeric) {
    var dims = arr(rubric && rubric.dimensions).filter(function (d) { return d.enabled !== false; });
    return dims.map(function (d) {
      var cells = {};
      SOURCES.forEach(function (s) {
        var j = wb.judgements && wb.judgements[s.id] && wb.judgements[s.id][d.id];
        cells[s.id] = j ? { level: j.level, label: levelLabel(j.level, numeric), rationale: j.rationale, evidence: j.evidence, at: j.at } : { level: "", label: "No judgement recorded" };
      });
      return { dimension: d.id, name: d.name, cells: cells, notes: describe(cells) };
    });
  }
  function describe(cells) {
    var notes = [], num = function (c) { return typeof c.level === "number" && c.level > 0 ? c.level : null; };
    var e = num(cells.expressed), dd = num(cells.defence), b = num(cells.baseline), t = num(cells.transfer);
    if (e !== null && dd !== null && e !== dd) notes.push("The expressed complexity is " + Math.abs(e - dd) + " step" + (Math.abs(e - dd) === 1 ? "" : "s") + (e > dd ? " above" : " below") + " the independent defence.");
    if (dd !== null && t !== null && dd !== t) notes.push("The transfer assessment is " + Math.abs(t - dd) + " step" + (Math.abs(t - dd) === 1 ? "" : "s") + (t > dd ? " above" : " below") + " the independent defence.");
    if (b !== null && dd !== null && b !== dd) notes.push("The independent defence is " + Math.abs(dd - b) + " step" + (Math.abs(dd - b) === 1 ? "" : "s") + (dd > b ? " above" : " below") + " the baseline.");
    ["baseline", "expressed", "defence", "transfer"].forEach(function (k) { if (cells[k].level === 0) notes.push(SOURCES.filter(function (s) { return s.id === k; })[0].short + ": insufficient evidence, so no comparison is drawn with this source."); });
    if (!notes.length) {
      var have = ["baseline", "expressed", "defence", "transfer"].filter(function (k) { return num(cells[k]) !== null; });
      notes.push(have.length < 2 ? "Fewer than two sources have a judgement, so there is nothing to compare." : "The judgements recorded are at the same level.");
    }
    return notes;
  }

  /* ---------- cohort ---------- */
  function hasEvidence(wb, activity, src) {
    if (!wb) return false;
    if (src === "baseline") return wb.baseline.submissions.length > 0;
    if (src === "expressed") return !!(wb.conversation || wb.prompts.length);
    if (src === "defence") return Object.keys(wb.defence.responses).some(function (k) { return str(wb.defence.responses[k].text).trim(); });
    if (src === "transfer") return !!(str(wb.transfer.response).trim() || str(wb.transfer.oralRecord).trim());
    return false;
  }
  function expectedSources(activity) {
    var c = (activity && activity.components) || {};
    return SOURCES.filter(function (s) { return s.id === "baseline" ? c.baseline : s.id === "expressed" ? (c.conversation || c.sensitivity) : s.id === "defence" ? c.defence : c.transfer; }).map(function (s) { return s.id; });
  }
  function status(wb, activity) {
    if (!wb) return { id: "none", label: "No submission" };
    var j = wb.judgements || {};
    var assessed = ["defence", "transfer", "baseline", "expressed"].some(function (k) { return Object.keys(j[k] || {}).length; });
    if (wb.feedback && wb.feedback.released) return { id: "feedback", label: "Feedback released" };
    if (assessed) return { id: "assessed", label: "Assessment in progress" };
    if (hasEvidence(wb, activity, "defence")) return { id: "defended", label: "Defence responses received" };
    if (wb.defence.released) return { id: "released", label: "Defence questions released" };
    if (wb.defence.questions.some(function (q) { return q.status === "approved"; })) return { id: "approved", label: "Defence questions approved" };
    if (wb.imported.length || wb.baseline.submissions.length || wb.prompts.length || wb.conversation) return { id: "received", label: "Work received" };
    return { id: "started", label: "Workbook opened" };
  }
  function missingEvidence(wb, activity) { return expectedSources(activity).filter(function (s) { return !hasEvidence(wb, activity, s); }); }
  function distribution(workbooks, rubric, source) {
    var dims = arr(rubric && rubric.dimensions).filter(function (d) { return d.enabled !== false; });
    return dims.map(function (d) {
      var c = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, na: 0, none: 0 };
      workbooks.forEach(function (wb) {
        var j = wb && wb.judgements && wb.judgements[source] && wb.judgements[source][d.id];
        if (!j) c.none += 1; else c[j.level] += 1;
      });
      return { dimension: d.id, name: d.name, counts: c };
    });
  }

  root.LAB_TEACHING_ANALYSIS = {
    LEVELS: LEVELS, NOT_ASSESSED: NOT_ASSESSED, SOURCES: SOURCES, FRAMEWORK: FRAMEWORK, defaultRubric: defaultRubric, dimName: dimName, levelLabel: levelLabel,
    LING: LING, LING_IDS: LING_IDS, RULE_LIMITS: RULE_LIMITS, candidates: candidates, counted: counted, frequencies: frequencies, concordance: concordance, stages: stages, stageComparison: stageComparison, wordCount: wc,
    diff: diff, lineage: lineage, turnMap: turnMap, order: order, claimTimeline: claimTimeline, finalWording: finalWording, REVISIONS: REVISIONS,
    passages: passages, refsIn: refsIn, evidenceMap: evidenceMap,
    DEFENCE_CATEGORIES: DEFENCE_CATEGORIES, concepts: concepts, proposeQuestions: proposeQuestions, questionGrounding: questionGrounding,
    pointers: pointers, ALTERNATIVES: ALTERNATIVES, comparison: comparison, describe: describe,
    hasEvidence: hasEvidence, expectedSources: expectedSources, status: status, missingEvidence: missingEvidence, distribution: distribution
  };
})(typeof self !== "undefined" ? self : globalThis);
