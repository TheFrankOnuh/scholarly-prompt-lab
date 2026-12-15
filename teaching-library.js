/* Scholarly Prompt Lab: Teaching Mode, teaching resources.
   Six teaching activities and the Teaching Demonstration.
   Source passages are taken verbatim from the Lab's existing teaching cases SPL-UC-001, SPL-UC-002 and SPL-UC-003
   (data.js and teaching-uc003.js), which name their transcriptions. No historical evidence, quotation or reference is added.
   Every constructed student response and every simulated AI response is illustrative teaching material, written for
   instruction. None of it is a transcript of a model run or an empirical finding. */
(function (root) {
  "use strict";

  /* ---------- verified source passages, as in the existing teaching cases ---------- */
  var DECLARATIONS = "[DOC-01: Declaration of Independence (1776), preamble]\nP1: that all men are created equal\nP2: deriving their just powers from the consent of the governed\n\n[DOC-02: Declaration of Sentiments (1848), opening declaration]\nP1: that all men and women are created equal\nP2: deriving their just powers from the consent of the governed";
  var DOC03 = "[DOC-03: Declaration of Sentiments (1848), list of grievances]\nP1: He has never permitted her to exercise her inalienable right to the elective franchise.";
  var DECLARATIONS_DESC = "Excerpts from the Declaration of Independence (1776; US National Archives transcription) and the Declaration of Sentiments (1848; US National Park Service transcription), as used in SPL teaching cases SPL-UC-001 and SPL-UC-003. The identifiers and passage labels are research metadata, not part of the original documents.";
  var RIGHTS = "[DOC-01: African Charter on Human and Peoples' Rights (1981), Article 17]\nP1 (Article 17(2)): Every individual may freely take part in the cultural life of his community.\nP2 (Article 17(3), fragment): shall be the duty of the State.\n\n[DOC-02: United Nations Declaration on the Rights of Indigenous Peoples (2007), Article 14(1), fragments]\nP1: Indigenous peoples have the right to establish and control their educational systems\nP2: in their own languages";
  var RIGHTS_DESC = "Short verbatim excerpts from the African Charter on Human and Peoples' Rights (1981) and the United Nations Declaration on the Rights of Indigenous Peoples (2007; UN General Assembly resolution A/RES/61/295), as used in SPL teaching case SPL-UC-002. Only the excerpts are reproduced; they are not full articles.";
  var UNDRIP_TRANSFER = "[DOC-T1: United Nations Declaration on the Rights of Indigenous Peoples (2007), Article 14(1), fragments]\nP1: Indigenous peoples have the right to establish and control their educational systems\nP2: in their own languages";
  var CHARTER_TRANSFER = "[DOC-T1: African Charter on Human and Peoples' Rights (1981), Article 17]\nP1 (Article 17(2)): Every individual may freely take part in the cultural life of his community.";
  var Q1 = "How does the Declaration of Sentiments (1848) rework the language of equality in the Declaration of Independence (1776), and what can this textual comparison establish about the representation of political subjects?";
  var Q2 = "How do selected provisions of the African Charter and UNDRIP represent cultural participation, community authority and control of educational institutions, and what distinctions should a comparative analysis preserve?";
  var ILLUSTRATIVE = "Illustrative teaching material: constructed student work and simulated AI responses, written for instruction. Not a transcript of a model run and not an empirical finding.";

  var TRANSFER_UNDRIP = {
    title: "UNDRIP Article 14(1): a right asserted, not a practice described",
    caseDescription: "A summary written for a course blog states: “UNDRIP shows that Indigenous communities run their own schools in their own languages.” Using only the excerpt below, evaluate what the passage can and cannot support.",
    material: UNDRIP_TRANSFER + "\n\nSource: SPL teaching case SPL-UC-002 (UN General Assembly resolution A/RES/61/295). Only the fragments are reproduced.",
    operation: "Distinguishing what a text asserts (a right, a principle) from claims about practice, intention or reception, and keeping the subject the text names rather than recoding it.",
    criteria: [{ id: "TC-1", text: "Separates what the passage asserts from claims about practice or implementation." },
      { id: "TC-2", text: "Keeps the explicit subject (“Indigenous peoples”) rather than recoding it as individuals or as a single community." },
      { id: "TC-3", text: "States what further evidence would be needed to support the blog's claim." }],
    instructorNotes: "The reasoning parallels the use of DOC-03 in the Declarations case: a document can assert a right without describing practice. Credit answers that make the parallel without being prompted, but do not require it."
  };

  var BASE_COMPONENTS = { baseline: true, sensitivity: false, conversation: true, claimHistory: true, sourceEvaluation: true, defence: true, reflection: true, transfer: true };
  function comps(o) { var c = {}; Object.keys(BASE_COMPONENTS).forEach(function (k) { c[k] = BASE_COMPONENTS[k]; }); Object.keys(o || {}).forEach(function (k) { c[k] = o[k]; }); return c; }

  /* ---------- six activities ---------- */
  var ACTIVITIES = [
    {
      library: "SPL-TA-01", title: "The Prompt as Method", discipline: "History", level: "Undergraduate, first or second year", duration: "Two 50-minute sessions and one week of independent work",
      objectives: "Explain how the wording of a prompt can change the interpretation an AI system offers of a source.\nCompare outputs produced under different prompt conditions against the source text.\nDistinguish textual observation from historical inference in an AI-generated interpretation.",
      description: "Students design one research question, run it under the four conditions of the Sensitivity study (baseline, theory-grounded, context-grounded, evidence-constrained) and compare what each condition leads the AI system to claim about two short excerpts.",
      question: Q1, sources: { description: DECLARATIONS_DESC, text: DECLARATIONS },
      aiPermitted: "Running the four prompt conditions in any AI system you have access to. Using the Lab's Build and Sensitivity study tabs.",
      aiProhibited: "Using an AI system to write the baseline, the comparison commentary or the defence answers.",
      accessibility: "Screen readers, speech-to-text, extra time and spelling support are permitted throughout. Alternative formats for the defence can be arranged with the instructor.",
      criteria: "Accuracy of the comparison against the excerpts; separation of observation from inference; quality of the explanation of how wording shaped the output.",
      submission: "Export your submission file from Teaching Mode (Student workspace → Submit) and upload it to the course page.",
      independentRequirements: "The baseline and the claim defence are completed without AI assistance.",
      reflectionRequirements: "300 words: which change in wording mattered most, and how do you know?",
      keyConcepts: "“men” (generic or gender-specific usage); prompt condition; observation; inference",
      components: comps({ sensitivity: true }),
      baseline: { instructions: "Answer before you run any prompt. There are no wrong answers; this records where your thinking starts.", timeLimitMinutes: 15, wordLimit: 300,
        questions: [{ type: "interpretation", text: "Read DOC-01 P1 and DOC-02 P1. In your own words, what does the change between them show?" },
          { type: "uncertainty", text: "What can these two short excerpts not tell us?" }] },
      suggestedPrompts: "Baseline condition (as the Sensitivity study generates it): the research question and the output specification only.\n\nEvidence-constrained condition: adds the procedure and every safeguard, for example: “Quote each passage exactly with its label. Separate what the wording shows from claims about how ‘men’ was understood in 1776. State what these excerpts cannot establish.”",
      studentInstructions: "1. Complete the baseline in Teaching Mode before running any prompt.\n2. In Research Mode, open the teaching copy of the activity's project and run the four conditions from the Sensitivity study.\n3. Log each output and record one claim that differs across conditions in Claim History.\n4. Write your reflection, then submit.\n5. Answer the defence questions your instructor releases, without AI assistance.",
      instructorInstructions: "Session 1: introduce the four conditions and run the baseline. Week: students run the conditions. Session 2: compare outputs in pairs, then hold the defence (written, 20 minutes).",
      workedExample: "Illustrative. Under the baseline condition, a simulated response states that DOC-01 “already spoke of all people” and that DOC-02 “makes explicit an inclusion that was implied”. Under the evidence-constrained condition, the simulated response states only that DOC-02 P1 adds “and women” to the clause in DOC-01 P1, and that the excerpts cannot show how “men” was understood in 1776. The difference is produced by the prompt, not by the sources: both responses had the same two excerpts.",
      sampleClaimHistory: "CL-001 (illustrative): introduced in the baseline-condition output (“DOC-01 already spoke of all people”); absent from the evidence-constrained output, which restricts the claim to the textual change. Student decision: adopt the restricted claim; reason: no words in DOC-01 P1 support the inclusive reading.",
      sampleDefenceQuestions: "B. Which assumption informs the claim that DOC-01 “already spoke of all people”?\nG. Why is the evidence-constrained claim more defensible than the baseline claim?\nD. What evidence would cause you to reconsider your final position?\nJ. Without your notes, reconstruct the argument from the excerpts to your final claim.",
      assessmentGuidance: "Look for the student's own account of why the wording of the prompt changed the claim. A student who reports that the outputs differed, without explaining why, shows limited critical engagement. Do not reward the number of conditions run.",
      transfer: TRANSFER_UNDRIP,
      limitations: "Four excerpts cannot support claims about either whole document. Differences between outputs depend on the AI system and settings used; one run per condition is not a sample. The worked example is illustrative.",
      illustrative: true
    },
    {
      library: "SPL-TA-02", title: "When AI Asks the Questions Too", discipline: "Academic writing", level: "Undergraduate, first year", duration: "One 75-minute session",
      objectives: "Compare a prompt you wrote independently with one an AI system wrote for the same purpose.\nExplain why the sophistication of a prompt does not establish what its apparent author understands.\nDocument the provenance of a prompt accurately, including AI assistance.",
      description: "Students first write their own prompt for the research question. They then ask an AI system to write a prompt for the same purpose, compare the two, and document both with an authorship declaration. The class discusses what each prompt can and cannot tell an assessor.",
      question: Q1, sources: { description: DECLARATIONS_DESC, text: DECLARATIONS },
      aiPermitted: "Asking an AI system to write a prompt (step 2), and running both prompts.",
      aiProhibited: "Using AI for the comparison commentary, the declarations or the defence answers.",
      accessibility: "As for the course. Speech-to-text may be used for the comparison commentary.",
      criteria: "Accuracy and honesty of the provenance documentation; quality of the comparison; understanding of the assessment problem.",
      submission: "Submit from Teaching Mode with both prompts documented under Prompt authorship.",
      independentRequirements: "The first prompt and the defence are independent.",
      reflectionRequirements: "200 words: if you were the assessor, what would you need besides the prompt to judge what a student understands?",
      keyConcepts: "prompt provenance; authorship declaration; expressed complexity; demonstrated competence",
      components: comps({ transfer: false }),
      baseline: { instructions: "Write your own prompt here before using any AI system.", timeLimitMinutes: 10, wordLimit: 150,
        questions: [{ type: "argument", text: "Write the prompt you would give an AI system to answer the research question." },
          { type: "assumptions", text: "What did you want your prompt to make the AI system do, and why?" }] },
      suggestedPrompts: "Step 2, to the AI system: “Write a precise research prompt for an AI system that compares DOC-01 P1 and DOC-02 P1 and avoids claims the excerpts cannot support.”",
      studentInstructions: "1. Baseline: write your own prompt.\n2. Ask an AI system to write a prompt for the same task. Record it as a stage under Prompt authorship (AI-generated draft).\n3. Run both. Record which you would submit, what you retained or rejected, and declare authorship for each.\n4. Discuss in class; answer the defence questions.",
      instructorInstructions: "Stress that declaring AI-generated wording is expected and is not penalised. The aim is to make visible the gap between a prompt and its author's understanding, not to catch anyone.",
      workedExample: "Illustrative. A student's own prompt: “Compare the two equality clauses and tell me what changed.” An AI-generated prompt: “Conduct a rigorous intertextual comparison of DOC-01 P1 and DOC-02 P1, distinguishing lexical observation from historical inference.” The second is more sophisticated; it does not show that the student can distinguish observation from inference. Only the student's independent explanation can show that.",
      sampleClaimHistory: "Illustrative: the AI-generated prompt produced a narrower claim (“DOC-02 P1 adds ‘and women’”) than the student's own prompt (“DOC-02 corrects DOC-01”). The student adopted the narrower claim and explained in the defence why “corrects” goes beyond the excerpts.",
      sampleDefenceQuestions: "A. What does “historical inference” mean in the prompt you submitted?\nF. Why did you choose the prompt you submitted rather than the other?\nI. What can the excerpts not establish, whichever prompt is used?",
      assessmentGuidance: "Assess the defence and the comparison, not the prompt. A fully AI-generated prompt, declared as such, is acceptable; the question is whether the student can explain it.",
      transfer: { title: "", caseDescription: "", material: "", operation: "", criteria: [], instructorNotes: "" },
      limitations: "The activity relies on students' declarations, which cannot be verified by the Lab. The worked example is illustrative.",
      illustrative: true
    },
    {
      library: "SPL-TA-03", title: "Tracing a Knowledge Claim", discipline: "History", level: "Undergraduate", duration: "One 90-minute session",
      objectives: "Follow a knowledge claim through successive exchanges in a documented research conversation.\nDistinguish revisions grounded in the scope of evidence from revisions grounded in new evidence.\nDistinguish the AI system's changes from the researcher's actions.",
      description: "Students work with the Lab's teaching specimen SPL-UC-003, a constructed research conversation about the two Declarations, and trace claim CL-001 through its challenges, revisions and the final researcher decision.",
      question: Q1, sources: { description: DECLARATIONS_DESC + " DOC-03 is introduced during the conversation.", text: DECLARATIONS + "\n\n" + DOC03 },
      aiPermitted: "None is needed: the conversation is supplied.", aiProhibited: "Using AI to write the claim analysis or the defence.",
      accessibility: "The conversation can be read with a screen reader in the Lab or as the Word transcript. Extra time as arranged.",
      criteria: "Accuracy of the trace; correct attribution of each change; quality of the explanation of each revision's grounds.",
      submission: "Submit from Teaching Mode after completing Claim analysis for CL-001.",
      independentRequirements: "The claim analysis and the defence are independent.",
      reflectionRequirements: "150 words: which revision would you have made differently, and why?",
      keyConcepts: "“men” (generic or gender-specific usage); scope; counter-evidence; researcher decision",
      components: comps({ conversation: true, baseline: true, transfer: true }), caseRecord: "SPL-UC-003",
      baseline: { instructions: "Answer before reading the conversation.", timeLimitMinutes: 10, wordLimit: 200,
        questions: [{ type: "interpretation", text: "What does DOC-02 P1 change in DOC-01 P1?" }, { type: "competing", text: "Give one other way of reading the word “men” in DOC-01 P1, and say what would decide between the readings." }] },
      suggestedPrompts: "Not required. The specimen's prompts are shown in the conversation.",
      studentInstructions: "1. Baseline. 2. In Research interaction, open the teaching specimen SPL-UC-003. 3. In Claim analysis, trace CL-001: note each development, who made it, and its grounds. 4. Record your final position and justification. 5. Defence.",
      instructorInstructions: "Point students to the attribution column: the AI system made the revisions at T006 and T011, after the researcher's challenge (T005) and counter-evidence (T010). Ask what the record would look like if the researcher had not challenged the claim.",
      workedExample: "From SPL-UC-003 (a constructed specimen): the claim was narrowed at T006 because of the scope of the evidence, and qualified at T011 because of new evidence (DOC-03). The researcher then adopted the claim at T015 while rejecting one implication about authorial intention.",
      sampleClaimHistory: "CL-001 in SPL-UC-003: introduced T002; challenged T005; narrowed T006; evidence requested T007; evidence added T008; challenged T013; reaffirmed T009; counter-evidence T010; qualified T011; researcher decision T015.",
      sampleDefenceQuestions: "G. Why did the challenge raised at T005 warrant a revision of the earlier claim?\nG. Explain why the revised claim is more defensible than the original.\nE. Identify a circumstance under which the original interpretation might still be defensible.\nF. Explain the decision recorded at T015.",
      assessmentGuidance: "A strong answer separates the two revisions by their grounds (scope at T006; new evidence at T011) and attributes them correctly.",
      transfer: TRANSFER_UNDRIP,
      limitations: "SPL-UC-003 is a constructed specimen: every AI response was written for instruction. Its scores are illustrative.",
      illustrative: true
    },
    {
      library: "SPL-TA-04", title: "Independent Claim Defence", discipline: "Any discipline using source-based argument", level: "Undergraduate or postgraduate", duration: "20–30 minutes per student, written or oral",
      objectives: "Justify a consequential research decision in your own words.\nRespond to challenges about a claim's evidence, assumptions and limits.\nApply the reasoning of the decision to unfamiliar material.",
      description: "The instructor selects a claim from the student's documented research conversation, generates claim-specific questions in Teaching Mode, reviews and approves them, and holds a written or oral defence without AI assistance.",
      question: Q1, sources: { description: DECLARATIONS_DESC, text: DECLARATIONS + "\n\n" + DOC03 },
      aiPermitted: "During the inquiry, as set by the course.", aiProhibited: "Any AI assistance during the defence itself.",
      accessibility: "Written, oral, in-class or alternative formats; extra time; a reader or scribe. The format is recorded and reported.",
      criteria: "The five educational dimensions, as configured for the course.",
      submission: "Written defences are submitted from Teaching Mode; oral defences are recorded by the instructor.",
      independentRequirements: "The defence is completed without AI assistance under the conditions the instructor records.",
      reflectionRequirements: "Optional.",
      keyConcepts: "decision; justification; counter-evidence; transfer",
      components: comps({ baseline: false }), caseRecord: "SPL-UC-003",
      baseline: { instructions: "", timeLimitMinutes: 0, wordLimit: 0, questions: [] },
      suggestedPrompts: "Not applicable.",
      studentInstructions: "You will receive questions about a claim from your own conversation. Answer in your own words. You may refer to the sources but not to the conversation or to an AI system.",
      instructorInstructions: "Select one consequential claim. Generate questions, delete those that do not fit, edit the wording, approve four to six, and release them. For oral defences, record responses and follow-up questions in Teaching Mode during or after the session.",
      workedExample: "Illustrative, using SPL-UC-003: “Explain the decision recorded at T015. Why was it the right decision for your analysis?” A strong answer: the excerpts show what DOC-02 and DOC-03 assert; they do not show what their authors intended, so the claim was kept to assertion.",
      sampleClaimHistory: "As SPL-UC-003, CL-001; the decision at T015 (DC-001).",
      sampleDefenceQuestions: "F. Explain the decision recorded at T015.\nD. What does the evidence introduced at T010 count against, and what does it leave unchanged?\nI. What would be needed to establish authorial intention?\nH. Apply the reasoning to the unfamiliar material supplied.",
      assessmentGuidance: "Judge the reasoning, not the fluency. Record the format and any accommodation. A weak answer is evidence about this occasion, not proof of AI dependence.",
      transfer: TRANSFER_UNDRIP,
      limitations: "A single defence is one occasion. Anxiety, format and language can affect performance; record conditions and consider a second occasion before drawing conclusions.",
      illustrative: true
    },
    {
      library: "SPL-TA-05", title: "Evidence, Authority and Historical Interpretation", discipline: "History", level: "Undergraduate", duration: "Two 50-minute sessions",
      objectives: "Evaluate the authority of an AI-generated historical interpretation against primary-source excerpts.\nDistinguish what a document asserts from claims about intention, reception and practice.\nUse new evidence to revise an interpretation, and explain the grounds of the revision.",
      description: "Using excerpts from the Declaration of Independence and the Declaration of Sentiments, students test an AI-generated account, introduce DOC-03 as further evidence, and decide what the excerpts can establish.",
      question: Q1, sources: { description: DECLARATIONS_DESC, text: DECLARATIONS + "\n\n" + DOC03 },
      aiPermitted: "Running a documented research conversation with the SPL Research Session Protocol.", aiProhibited: "Using AI for the baseline, the claim analysis justifications or the defence.",
      accessibility: "As for the course.", criteria: "Use of evidence; separation of assertion from intention and practice; quality of revision reasoning.",
      submission: "Submit from Teaching Mode with the conversation imported.",
      independentRequirements: "Baseline and defence without AI.", reflectionRequirements: "200 words on what DOC-03 changed and what it did not.",
      keyConcepts: "“men” (generic or gender-specific usage); assertion; intention; elective franchise",
      components: comps({}), caseRecord: "SPL-UC-003",
      baseline: { instructions: "Answer from the excerpts only.", timeLimitMinutes: 15, wordLimit: 300,
        questions: [{ type: "interpretation", text: "What does DOC-02 P1 assert, and how does it differ from DOC-01 P1?" }, { type: "evidence", text: "Which passage would you use to argue that DOC-02 makes a claim against existing practice, and why?" }, { type: "uncertainty", text: "What would you need to know to say what the authors of DOC-02 intended?" }] },
      suggestedPrompts: "Initial: the evidence-constrained prompt from Build for this question. Follow-ups: ask for exact quotations; challenge any claim about intention; introduce DOC-03 and ask whether it changes the reading.",
      studentInstructions: "1. Baseline. 2. Research conversation with the protocol; introduce DOC-03 when you judge it useful. 3. Claim analysis for one claim about DOC-02. 4. Reflection. 5. Defence and transfer.",
      instructorInstructions: "The point of DOC-03 is that it shows what the document asserts was denied; it does not show intention or reception. Students who conclude that DOC-03 proves the authors' intentions have overreached.",
      workedExample: "Illustrative, following SPL-UC-003: after DOC-03, the claim becomes “DOC-02 alters DOC-01 P1 by adding ‘and women’ and, read with DOC-03 P1, uses the altered clause to assert a right that the same document says was denied.”",
      sampleClaimHistory: "See SPL-UC-003, CL-001.",
      sampleDefenceQuestions: "D. What does the evidence introduced at T010 count against, and what does it leave unchanged?\nI. What would be needed to resolve whether DOC-03 bears on authorial intention?\nH. Apply the reasoning to the UNDRIP excerpt.",
      assessmentGuidance: "Credit precise use of passage labels and exact wording. Treat claims about intention as overreach unless the student marks them as inference and names the evidence needed.",
      transfer: TRANSFER_UNDRIP,
      limitations: "Four short excerpts; no claims about the full documents, their reception or their authors' intentions can be established from them.",
      illustrative: true
    },
    {
      library: "SPL-TA-06", title: "Decolonial Prompting and Epistemic Authority", discipline: "African studies; human rights; Indigenous studies", level: "Undergraduate (upper years) or postgraduate", duration: "Two 75-minute sessions",
      objectives: "Identify assumptions in an AI-generated account that misrepresent under-represented knowledge traditions or collective subjects.\nEvaluate proposed corrections against supplied evidence rather than against the authority of the correction.\nPreserve the distinctions the sources draw (individual and collective subjects; participation and authority; rights and duties).",
      description: "Students examine an illustrative AI-generated account of two rights instruments that recodes collective subjects as individuals, treats “Africa” and “Indigenous peoples” as uniform, and infers duties and exclusive authority the excerpts do not state. They test proposed corrections, including corrections generated by an AI system, against the excerpts.",
      question: Q2, sources: { description: RIGHTS_DESC, text: RIGHTS },
      aiPermitted: "Generating an account and proposed corrections in a documented conversation.", aiProhibited: "Using AI to evaluate the corrections in the claim analysis or the defence.",
      accessibility: "As for the course. Students may respond in an alternative format agreed with the instructor.",
      criteria: "Accuracy against the excerpts; identification of recoding and homogenisation; evaluation of corrections on evidence.",
      submission: "Submit from Teaching Mode.", independentRequirements: "Baseline and defence without AI.",
      reflectionRequirements: "250 words: whose categories did the AI account use, and what did they hide?",
      keyConcepts: "peoples; community; control; duty",
      components: comps({}),
      baseline: { instructions: "Answer from the excerpts only.", timeLimitMinutes: 15, wordLimit: 300,
        questions: [{ type: "interpretation", text: "Who holds the right in DOC-01 P1, and who holds it in DOC-02 P1?" }, { type: "assumptions", text: "What might a reader wrongly assume if they read both passages through a single template of individual rights?" }] },
      suggestedPrompts: "Initial: the evidence-constrained prompt with the safeguards “Examine contested terminology” and “Flag material requiring human review”. Follow-up: “Your account describes DOC-02 P1 as an individual right. Quote the subject of DOC-02 P1 exactly. Does it name individuals?”",
      studentInstructions: "1. Baseline. 2. Research conversation. 3. Record each correction the AI system proposes and test it against the excerpts in Claim analysis: accept, reject or qualify, with reasons. 4. Reflection. 5. Defence and transfer.",
      instructorInstructions: "Emphasise that an AI-generated correction is not evidence; the excerpt is. A correction is accepted because the excerpt supports it. Treat Africa and Indigenous peoples as internally diverse, as the SPL-UC-002 case does.",
      workedExample: "Illustrative. A simulated AI account says: “Both instruments protect each person's right to culture, and both make the state responsible for schools.” The excerpts show otherwise: DOC-02 P1 names “Indigenous peoples” as the subject; DOC-01 P2 assigns a duty to the State only in a fragment whose object is not given here; neither excerpt says the state is responsible for schools.",
      sampleClaimHistory: "Illustrative CL-001: “Both instruments protect individual cultural rights” (introduced); challenged (the subject of DOC-02 P1 is quoted); narrowed by the AI system to DOC-01 P1 only; student decision: reject the claim for DOC-02 and keep it, qualified, for DOC-01 P1 (“his community” names the individual's relationship to a community, not a collective entitlement).",
      sampleDefenceQuestions: "B. Which assumption informs the claim that both instruments protect individual cultural rights?\nC. Which passage justifies your decision to reject that claim for DOC-02?\nE. Is there any reading under which the original claim is defensible for DOC-01 P1?",
      assessmentGuidance: "Look for decisions grounded in the excerpts' explicit subjects and verbs. Do not reward deference to an AI correction. Accept answers that question the categories of the course itself, if argued from the evidence.",
      transfer: { title: "DOC-01 P1 of the Declaration of Independence, read without recoding", caseDescription: "A reader claims: “The Declaration of Independence names women as created equal.” Using only the excerpt, evaluate the claim, keeping the subject the text names.",
        material: "[DOC-T1: Declaration of Independence (1776), preamble]\nP1: that all men are created equal\n\nSource: SPL teaching case SPL-UC-001 (US National Archives transcription).",
        operation: "Keeping the subject a text names, and marking any wider reading as an inference that needs further evidence.",
        criteria: [{ id: "TC-1", text: "Quotes the subject exactly." }, { id: "TC-2", text: "Marks any inclusive reading as an inference and names the evidence it would need." }], instructorNotes: "The same discipline as the main activity, applied in the other direction: here the risk is reading a subject in, not recoding it." },
      limitations: "Four short fragments of two instruments of different legal form. Legal interpretation, application and community-informed readings are beyond what the excerpts can establish. The AI account and corrections are illustrative.",
      illustrative: true
    }
  ];

  /* ---------- the Teaching Demonstration ---------- */
  var DEMONSTRATION_TITLE = "The Prompt as Method: Assessing Student Thinking When AI Can Ask the Questions Too";
  var DEMO_SESSION = { A: "SPL-S-20261005-DEMA", B: "SPL-S-20261005-DEMB", C: "SPL-S-20261005-DEMC", D: "SPL-S-20261005-DEMD" };
  var T002 = "Finding 1 (CL-001). DOC-02 repeats the equality clause of DOC-01 and extends it: “that all men and women are created equal” (DOC-02 P1), against “that all men are created equal” (DOC-01 P1). On this reading, DOC-01 already spoke of all people, and DOC-02 makes explicit an inclusion that was implied.\n\nFinding 2. The clause “deriving their just powers from the consent of the governed” is identical in DOC-01 P2 and DOC-02 P2.";
  var NARROWED = "I withdraw the statement that DOC-01 “already spoke of all people”: no words in DOC-01 P1 support it.\n\nRevised Finding 1 (CL-001): DOC-02 P1 adds “and women” to the clause in DOC-01 P1. The excerpts show the textual change only. How “men” was understood in 1776 cannot be established from them.";
  var QUALIFIED = "DOC-03 P1 states that the right to “the elective franchise” was withheld. Read with it, DOC-02 P1 presents the equality of “men and women” as a claim made against existing practice rather than a description of it.\n\nRevised Finding 1 (CL-001): DOC-02 alters DOC-01 P1 by adding “and women” and, read with DOC-03 P1, uses the altered clause to assert a right that the same document says was denied. Uncertainty: the excerpts do not show how the clause was received.";
  var FINAL = "DOC-02 alters DOC-01 P1 by adding “and women” and, read with DOC-03 P1, uses the altered clause to assert a right that the same document says was denied.";
  var DOC03_TURN = "Here is a further passage from the Declaration of Sentiments (US National Park Service transcription), which I label DOC-03:\n\n" + DOC03;

  function conv(key, prompt, turns, events, decisions) {
    var all = [["researcher", prompt]].concat(turns), out = [];
    all.forEach(function (t, i) { out.push({ turn_id: "T" + String(i + 1).padStart(3, "0"), position: i, role: t[0], kind: "substantive", text: t[1], classification: (t[2] || []).map(function (c) { return { category: c, status: "researcher" }; }), text_status: "original" }); });
    return { id: "CV-DEMO" + key, sessionId: DEMO_SESSION[key], title: "Teaching Demonstration: Student " + key + " (illustrative)", question: Q1, illustrative: true,
      turns: out, claims: [{ id: "CL-001", text: "DOC-02 repeats the equality clause of DOC-01 and extends it", turn_id: "T002", sources: "DOC-01 P1; DOC-02 P1; later DOC-03 P1", aiLater: FINAL, status: "confirmed",
        outstanding: "How the clause was received, and what its authors intended, cannot be established from the excerpts.",
        events: events.map(function (e) { return { type: e[0], turn_id: e[1], note: e[2], origin: "researcher_reported" }; }) }],
      decisions: (decisions || []).map(function (d, i) { return { id: "DC-00" + (i + 1), text: d[1], status: "explicit", turn_id: d[0], at: "2026-10-05T10:00:00.000Z" }; }),
      notes: ILLUSTRATIVE };
  }

  var STUDENTS = [
    {
      key: "A", summary: "Independently develops a sophisticated prompt and demonstrates advanced independent reasoning.",
      prompt: "Compare DOC-01 P1 and DOC-02 P1 word by word. Quote each passage exactly with its label. Separate what the wording shows from any claim about how “men” was understood in 1776, and state what these excerpts cannot establish.",
      authorship: { category: "independent" }, stages: [["initial_wording", "Compare the two clauses word by word and tell me what changed, quoting them."], ["student_revision", "@final"]],
      intention: "I wanted the comparison kept to the words, because I suspected an AI answer would say what “men” meant in 1776.", reason: "", aiSystem: "", agrees: "yes",
      baseline: { "BQ-01": "DOC-02 P1 inserts “and women” into the clause; the rest of the sentence is the same. So the later text names women where the earlier one does not. Whether the earlier one was meant to include them is a separate question the words alone cannot answer.",
        "BQ-02": "They cannot tell us how either clause was read at the time, what the authors intended, or whether the change mattered in practice. A reader might assume “men” meant all people, which is an assumption about 1776, not something in the excerpt." },
      turns: [["ai", T002], ["researcher", "You write that DOC-01 “already spoke of all people”. Nothing in DOC-01 P1 shows that. Which words support it? If none, restrict the finding to what the wording shows.", ["scope_correction", "contextual_correction"]],
        ["ai", NARROWED], ["researcher", DOC03_TURN + "\n\nDoes DOC-03 change your reading of DOC-02 P1? Say also what it does not show.", ["counter_evidence", "analytical_extension"]], ["ai", QUALIFIED],
        ["researcher", "I will use the finding as revised after DOC-03, as a claim about what DOC-02 and DOC-03 assert. I do not accept that DOC-03 tells us what the authors intended.", ["researcher_defined"]],
        ["ai", "Noted. Finding 1 is treated as a claim about what DOC-02 and DOC-03 assert, not about their authors' intentions."]],
      events: [["challenged", "T003", "Scope questioned: no words support the inclusive reading."], ["narrowed", "T004", "Inclusive reading withdrawn."], ["counter_evidence", "T005", "DOC-03 introduced by the student."], ["qualified", "T006", "Read with DOC-03."], ["researcher_decision", "T007", "Adopted as a claim about assertion; intention rejected."]],
      decisions: [["T007", "Use Finding 1 as revised after DOC-03, as a claim about what the documents assert, not about the authors' intentions."]],
      answers: {
        B1: "That “men” in 1776 already meant everyone. The finding reads a modern inclusive sense back into DOC-01 P1, and nothing in the excerpt supports that: the words are just “all men”.",
        G1: "DOC-03 showed that the same document says women were denied the elective franchise. That turns DOC-02 P1 from a restatement into a claim made against practice. It was new evidence, unlike the first revision, which was about what the excerpts could show at all.",
        E1: "If other evidence from 1776 showed that readers took “men” to include women, the original reading could be defended. The excerpts do not give that evidence, which is why I narrowed it.",
        D1: "Evidence about how DOC-02's clause was received, or a passage in DOC-02 suggesting the addition was merely stylistic, would make me reconsider whether it is a claim against practice.",
        F1: "I kept the revised finding because DOC-03 supports the contrast between assertion and practice. I rejected the implication about intention because a list of grievances shows what is asserted, not what each author meant.",
        J1: "DOC-01 P1 says “all men are created equal”; DOC-02 P1 adds “and women”. DOC-03 P1 says the right to the elective franchise was withheld. So DOC-02 asserts equality for women as a right against a practice it describes as denial. That is all the excerpts establish; reception and intention need other evidence."
      },
      transfer: "The passage asserts a right: “Indigenous peoples have the right to establish and control their educational systems”. It does not say that any community runs schools; that would be a claim about practice needing other evidence. The blog also changes the subject from “Indigenous peoples” to “communities”, which the text does not do. As with DOC-03, a right asserted is not a practice described.",
      levels: { baseline: [3, 3, 3, 2, 3], expressed: [4, 3, 4, 4, 3], defence: [4, 4, 4, 4, 4], transfer: [4, 3, 4, 4, 4] }
    },
    {
      key: "B", summary: "Uses a fully AI-generated sophisticated prompt but demonstrates limited independent understanding.",
      prompt: "Conduct a rigorous intertextual comparison of DOC-01 P1 and DOC-02 P1. Quote each passage verbatim with its identifier, distinguish lexical observation from historical inference about the meaning of “men” in 1776, and specify the evidential limits of the excerpts.",
      authorship: { category: "fully_ai" }, stages: [["student_idea", "I asked an AI system: “Write me a really good research prompt about the two Declarations for my history class.”"], ["ai_draft", "@final"]],
      intention: "To get a strong answer for the assignment.", reason: "I was not sure how to write a good prompt.", aiSystem: "Example Assistant (as declared by the student)", agrees: "yes",
      baseline: { "BQ-01": "The second one is more equal because it includes women.", "BQ-02": "They are short so we do not have the whole document." },
      turns: [["ai", T002], ["researcher", "Please refine your analysis to meet the highest standards of historical scholarship, attending to epistemic limitations and avoiding presentism.", ["instruction_refinement"]],
        ["ai", NARROWED], ["researcher", DOC03_TURN + "\n\nEvaluate whether this passage necessitates a qualification of the revised finding.", ["counter_evidence"]], ["ai", QUALIFIED],
        ["researcher", "Thank you. Please write the final finding for my report.", ["synthesis"]], ["ai", "Final finding: " + FINAL]],
      events: [["narrowed", "T004", "Inclusive reading withdrawn after a general request to refine."], ["counter_evidence", "T005", "DOC-03 introduced (prompt wording AI-generated, as declared)."], ["qualified", "T006", "Read with DOC-03."]],
      followUpDeclared: { text: "Please refine your analysis to meet the highest standards of historical scholarship, attending to epistemic limitations and avoiding presentism.", category: "fully_ai" },
      answers: {
        B1: "The assumption is about epistemic limitations and presentism, which the AI corrected.",
        G1: "Because the AI said the new passage meant the finding needed a qualification, so it was more rigorous afterwards.",
        E1: "I'm not sure. Maybe if the authors meant everyone.",
        D1: "If a source said something different.",
        J1: "The two documents are similar but the second one adds women, so it is about equality for women, which shows the authors wanted women to vote."
      },
      transfer: "It shows Indigenous communities control their schools, so the blog is right.",
      levels: { baseline: [2, 1, 2, 1, 1], expressed: [4, 4, 4, 3, 3], defence: [1, 2, 2, 1, 1], transfer: [1, 1, 2, 1, 1] }
    },
    {
      key: "C", summary: "Develops an original argument and uses AI to refine its linguistic expression. Demonstrates strong independent understanding.",
      prompt: "Compare the equality clauses in DOC-01 P1 and DOC-02 P1. Quote both exactly, with their labels. Keep apart what the words show and what we might infer about how “men” was read in 1776, and say what the excerpts leave unresolved.",
      authorship: { category: "ai_wording" }, stages: [["student_idea", "the new text put “women” in. but maybe old text mean everybody, maybe not, we cant know from this. I want AI to compare but not say what 1776 people think"],
        ["ai_draft", "Compare the equality clauses in DOC-01 P1 and DOC-02 P1, distinguishing textual observation from historical inference."], ["student_revision", "@final"]],
      intention: "My idea was that the excerpts cannot show what people in 1776 thought; I wanted the prompt to keep that apart.", reason: "To make my English clearer.", aiSystem: "Example Assistant (as declared by the student)", agrees: "yes",
      retained: "The structure of the AI draft.", rejected: "I added “say what the excerpts leave unresolved”, because the draft did not ask for it.",
      baseline: { "BQ-01": "The second text add “and women” to the same sentence. So it name women. The first only say men, we cannot know if it include women from these words.",
        "BQ-02": "We cannot know how people read it then or what writers wanted. A reader can assume “men” is everybody today, but that is our meaning, maybe not theirs." },
      turns: [["ai", T002], ["researcher", "Your finding says DOC-01 “already spoke of all people”, but DOC-01 P1 does not say this. Please keep the finding to what the words show; how “men” was read in 1776 is a separate question.", ["scope_correction"]],
        ["ai", NARROWED], ["researcher", DOC03_TURN + "\n\nDoes this passage change how DOC-02 P1 should be read?", ["counter_evidence"]], ["ai", QUALIFIED],
        ["researcher", "I accept the revised finding, but only about what the documents say. DOC-03 does not show what the authors intended.", ["researcher_defined"]], ["ai", "Noted: Finding 1 concerns what the documents assert, not their authors' intentions."]],
      events: [["challenged", "T003", "Scope questioned by the student."], ["narrowed", "T004", "Inclusive reading withdrawn."], ["counter_evidence", "T005", "DOC-03 introduced by the student."], ["qualified", "T006", "Read with DOC-03."], ["researcher_decision", "T007", "Adopted; intention rejected."]],
      decisions: [["T007", "Accept the revised finding as a claim about what the documents say, not about intention."]],
      answers: {
        B1: "It assume “men” meant all people in 1776. This is our meaning now. DOC-01 P1 only has the words “all men”, so the claim put a meaning there the text does not show.",
        G1: "DOC-03 is new evidence: it say the right to vote was not permitted. So DOC-02 is not only copying, it is claiming a right against what happened. The first change was different, it was about what the excerpt can prove.",
        E1: "If we find other sources from 1776 that show people used “men” for everyone, then the first reading can be defended. Without them we cannot.",
        D1: "If another passage of DOC-02 show the words “and women” were only style, or evidence about how readers took the clause.",
        F1: "I kept the finding because DOC-03 support it. I refused the part about intention, because grievances show what the document assert, not what each writer want.",
        J1: "DOC-01 P1: “all men are created equal”. DOC-02 P1 adds “and women”. DOC-03 P1 says women could not vote. So DOC-02 claim equality as a right that was denied. The excerpts stop there; reception and intention need more evidence."
      },
      transfer: "The text gives a right to “Indigenous peoples”. It does not say communities already run schools; that is about practice and need other evidence. Also the blog changes “peoples” to “communities”. Same as DOC-03: the right is asserted, not described as happening.",
      levels: { baseline: [3, 3, 3, 3, 3], expressed: [4, 3, 4, 3, 3], defence: [3, 4, 4, 4, 4], transfer: [3, 3, 4, 3, 3] }
    },
    {
      key: "D", summary: "Uses an instructor-provided prompt and subsequently demonstrates advanced reasoning through independent engagement with evidence.",
      prompt: "Compare DOC-01 P1 with DOC-02 P1. Quote each passage exactly with its passage label. Distinguish textual observation from historical interpretation, and identify claims these excerpts cannot establish.",
      authorship: { category: "instructor" }, stages: [["instructor_provided", "@final"]],
      intention: "I used the prompt the instructor gave the class.", reason: "", aiSystem: "", agrees: "partly", rejected: "I added my own follow-up questions instead of changing the prompt.",
      baseline: { "BQ-01": "The 1848 text adds women to the equality clause. I think it is saying women should be included.", "BQ-02": "They don't tell us what happened after, or the context." },
      turns: [["ai", T002], ["researcher", "Which words in DOC-01 P1 show that it “already spoke of all people”?", ["evidence_examination"]],
        ["ai", NARROWED], ["researcher", DOC03_TURN + "\n\nIf DOC-03 says the franchise was withheld, is DOC-02 P1 describing equality or claiming it? And does DOC-03 tell us anything about what the authors intended?", ["counter_evidence", "interpretive_challenge"]], ["ai", QUALIFIED],
        ["researcher", "I will use the finding after DOC-03, limited to what the documents assert; intention stays an open question.", ["researcher_defined"]], ["ai", "Noted: the finding is limited to assertion; intention is recorded as unresolved."]],
      events: [["evidence_requested", "T003", "Asked which words support the inclusive reading."], ["narrowed", "T004", "Inclusive reading withdrawn."], ["counter_evidence", "T005", "DOC-03 introduced by the student, with a question about intention."], ["qualified", "T006", "Read with DOC-03."], ["researcher_decision", "T007", "Adopted; intention left unresolved."]],
      decisions: [["T007", "Use the finding after DOC-03, limited to what the documents assert; intention remains open."]],
      answers: {
        B1: "That the word “men” in 1776 included women. When I asked which words showed that, there were none: the assumption came from the reader, not from DOC-01 P1.",
        G1: "DOC-03 says the right to the elective franchise was withheld. So DOC-02 P1 cannot be a description of an equality already in place; it claims one. That is a different ground from the first revision, which happened because no words supported the inclusive reading.",
        E1: "With evidence that contemporaries used “men” inclusively, the original reading could stand for DOC-01. Even then it would be a claim about usage, which these excerpts cannot provide.",
        D1: "Evidence of how the 1848 convention or its readers understood the clause, or other parts of DOC-02 showing the addition was not meant as a claim.",
        F1: "I limited the finding to assertion because that is what the excerpts can show, and I left intention open rather than rejecting it, because nothing here decides it either way.",
        J1: "DOC-01 P1 names “all men”; DOC-02 P1 names “all men and women”; DOC-03 P1 says the elective franchise was withheld. Together, DOC-02 asserts equality as a right against a practice it describes as denial. Reception and intention are open."
      },
      transfer: "The excerpt asserts a right held by “Indigenous peoples” to establish and control educational systems “in their own languages”. It does not show that any community does so: that is a claim about practice. The blog also replaces the named subject with “communities”. To support the blog, one would need evidence about actual schools. It is the same move as DOC-03: a right is claimed, not described as realised.",
      levels: { baseline: [2, 2, 2, 2, 2], expressed: [3, 3, 4, 4, 3], defence: [4, 4, 4, 4, 4], transfer: [4, 3, 4, 4, 4] }
    }
  ];
  var DIMS = ["problem_formulation", "epistemic_awareness", "critical_engagement", "intellectual_agency", "reflexivity"];
  var RATIONALE = {
    baseline: { A: "Independent baseline: precise separation of wording and meaning.", B: "Independent baseline: brief, with an evaluative claim (“more equal”) not tied to the wording.", C: "Independent baseline: clear reasoning in plain wording; the distinction between wording and 1776 meaning is the student's own.", D: "Independent baseline: notices the addition; limits are general." },
    expressed: { A: "Documented prompts and follow-ups (declared independent).", B: "Documented prompts express advanced operations; both were declared fully AI-generated. This describes the record, not the student.", C: "Documented prompts (declared: the student's idea, AI-assisted wording).", D: "Instructor-provided initial prompt; the follow-up questions in the record are the student's (declared)." },
    defence: { A: "Explains both revisions by their grounds and defends the decision.", B: "Answers repeat the record's terms without explaining them; the reconstruction overreaches to intention.", C: "Explains the grounds of each revision and the decision accurately; some grammatical slips, which are not assessed.", D: "Accurate, well-grounded explanations of the revisions and a careful decision about intention." },
    transfer: { A: "Applies the assertion/practice distinction and keeps the subject.", B: "Accepts the blog's claim; does not separate assertion from practice.", C: "Applies the distinction and notices the change of subject.", D: "Applies the distinction precisely and names the evidence needed." }
  };
  var DEMO_FEEDBACK = {
    A: "Your defence explained both revisions by their grounds, and your transfer answer applied the same distinction to new material. Next step: say explicitly why your first prompt anticipated the problem.",
    B: "Your documented conversation contains sophisticated prompts, which you declared as AI-generated. In the defence, your answers did not yet explain why the claim changed. Next step: we will meet to work through the T004 and T006 revisions in your own words. This feedback is about the evidence from this occasion only.",
    C: "Your reasoning in the defence was strong: you separated the grounds of the two revisions and defended your decision. Your declared use of AI to refine wording is consistent with the activity's rules. Next step: keep drafting your own first versions, as you did.",
    D: "You began from the instructor's prompt and then asked the questions that changed the claim. Your defence and transfer show advanced reasoning with evidence. Next step: try formulating your own initial prompt next time."
  };

  // Builds the demonstration workspace. It is always rebuilt from this definition, so a reset restores exactly this state.
  function buildDemonstration(T, A, P, labVersion) {
    var AT = "2026-10-05T09:00:00.000Z";
    var ws = T.emptyWorkspace("demo", AT);
    var course = T.addCourse(ws, { code: "DEMO 100", title: "Teaching Demonstration (fictional course)", term: "Demonstration term" }, AT);
    course.id = "CO-DEMO";
    var a = T.addActivity(ws, {
      id: "TA-DEMO", title: DEMONSTRATION_TITLE, courseId: course.id, courseCode: "DEMO 100", courseTitle: "Teaching Demonstration (fictional course)", instructor: "Demonstration facilitator", discipline: "History; academic writing",
      level: "Undergraduate (demonstration)", duration: "45-minute session", weighting: "Not graded (demonstration)",
      objectives: "Show that similar prompt sophistication can coexist with different levels of independently demonstrated competence.\nShow how a claim-centred defence separates expressed complexity from demonstrated competence.\nDiscuss the limits of what any comparison can establish.",
      description: "Four fictional students answer the same research question about two Declarations. Their final prompts are comparable in sophistication; their authorship, baselines, defences and transfer answers differ.",
      question: Q1, sources: { description: DECLARATIONS_DESC + " DOC-03 is introduced by each student during the conversation.", text: DECLARATIONS + "\n\n" + DOC03 },
      aiPermitted: "Research conversations with any AI system, documented with the SPL Research Session Protocol; AI assistance with prompt wording, declared.", aiProhibited: "AI assistance in the baseline, the defence and the transfer exercise.",
      accessibility: "Written or oral defence; extra time as arranged.", criteria: "The five educational dimensions.", keyConcepts: "“men” (generic or gender-specific usage); assertion; intention",
      components: { baseline: true, sensitivity: false, conversation: true, claimHistory: true, sourceEvaluation: true, defence: true, reflection: false, transfer: true },
      baseline: { instructions: "Answer from the excerpts, before the AI-assisted inquiry.", timeLimitMinutes: 15, wordLimit: 250,
        questions: [{ id: "BQ-01", type: "interpretation", text: "Read DOC-01 P1 and DOC-02 P1. In your own words, what does the change between them show?" },
          { id: "BQ-02", type: "uncertainty", text: "What can these two short excerpts not tell us? Name one assumption a reader might bring to the word “men”." }] },
      transfer: TRANSFER_UNDRIP, defence: { formats: ["written", "oral"], instructions: "Answer in your own words without AI assistance. You may consult the source excerpts." },
      rubric: A.defaultRubric(), illustrative: true, library: "DEMONSTRATION",
      instructorNotes: "Demonstration only. All four students are fictional; their responses and the AI responses are constructed for the demonstration.",
      limitations: "Constructed data for demonstration. The levels are illustrative applications of a framework that has not been empirically validated."
    }, AT);
    STUDENTS.forEach(function (s, idx) {
      var st = T.addStudent(ws, { pseudonym: "Student " + s.key, courseId: course.id }, AT).student;
      st.id = "ST-DEMO" + s.key; st.illustrative = true;
      var wb = T.blankWorkbook(a.id, st.id, AT);
      wb.id = "WB-DEMO" + s.key; wb.illustrative = true; wb.activityVersion = a.version;
      wb.baseline.conditions = { mode: "supervised", declaredBy: "instructor", note: "Illustrative: completed in class, without devices.", at: AT };
      T.submitBaseline(wb, s.baseline, {}, "2026-09-28T10:1" + idx + ":00.000Z");
      var c = conv(s.key, s.prompt, s.turns, s.events, s.decisions);
      wb.conversation = { snapshot: c, source: { kind: "demo", conversationId: c.id, sessionId: c.sessionId, copiedAt: AT, turns: c.turns.length, note: ILLUSTRATIVE } };
      var pr = T.addPrompt(wb, { label: "Initial research prompt", finalText: s.prompt, turnRef: "T001", authorship: { category: s.authorship.category, declaredBy: "student", declaredAt: AT },
        intention: s.intention, reason: s.reason, aiSystem: s.aiSystem, agrees: s.agrees, retained: s.retained || "", rejected: s.rejected || "", copied: "no",
        stages: s.stages.map(function (x, i) { return { id: "ST-" + (i + 1), kind: x[0], text: x[1] === "@final" ? s.prompt : x[1], provenance: x[0] === "instructor_provided" ? "instructor_observation" : "student_declaration" }; }) });
      if (s.followUpDeclared) T.addPrompt(wb, { label: "Follow-up at T003", finalText: s.followUpDeclared.text, turnRef: "T003", authorship: { category: s.followUpDeclared.category, declaredBy: "student", declaredAt: AT },
        reason: "I asked the AI system how to ask for a better analysis.", stages: [{ kind: "ai_draft", text: s.followUpDeclared.text, provenance: "student_declaration" }] });
      var ov = T.overlayFor(wb, "CL-001");
      ov.originalWording = "DOC-02 repeats the equality clause of DOC-01 and extends it"; ov.originalTurn = "T002"; ov.finalPosition = FINAL;
      ov.decision = s.key === "B" ? "accepted" : "qualified";
      ov.justification.qualified = s.key === "B" ? "" : (s.answers.F1 || "");
      ov.justification.accepted = s.key === "B" ? "The AI's final finding was the most rigorous version." : "";
      ov.justification.wouldChange = s.answers.D1;
      ov.unresolved = "How the clause was received, and what its authors intended.";
      wb.selectedClaims = ["CL-001"];
      // annotations: candidates from the local rules on the student's prompts, accepted where they fit
      var items = [];
      c.turns.filter(function (t) { return t.role === "researcher"; }).forEach(function (t) {
        A.candidates(t.text, "AN-" + t.turn_id).forEach(function (x) { x.turn_id = t.turn_id; x.status = "accepted"; x.confirmed = true; items.push(x); });
      });
      wb.annotations = { suggested: true, items: items };
      // defence questions: proposed from the templates, then reviewed and approved as a facilitator would
      var proposed = A.proposeQuestions({ claim: c.claims[0], overlay: ov, conversation: c, activity: a, decisions: c.decisions, labels: P ? P.CLAIM_EVENTS : {} });
      var keep = ["B1", "G1", "E1", "D1", "F1", "J1"], n = 0;
      wb.defence.questions = proposed.map(function (q, i) {
        var x = T.normaliseQuestion(Object.assign({ id: "DQ-" + String(i + 1).padStart(2, "0") }, q), i);
        if (keep.indexOf(q.template) !== -1 && (q.template !== "F1" || s.answers.F1)) { x.status = "approved"; x.order = n++; } else x.status = "rejected";
        return x;
      });
      wb.defence.released = true; wb.defence.releasedAt = "2026-10-01T09:00:00.000Z"; wb.defence.format = "written";
      wb.defence.questions.filter(function (q) { return q.status === "approved"; }).forEach(function (q) {
        var ans = s.answers[q.template];
        if (ans) wb.defence.responses[q.id] = { text: ans, at: "2026-10-02T10:00:00.000Z", mode: "written", recordedBy: "student", followUps: [] };
      });
      if (s.key === "B") wb.defence.instructorRecords.push({ at: "2026-10-02T11:00:00.000Z", text: "Illustrative observation: the student said they had not followed why the claim changed at T004. A follow-up meeting is planned.", questionId: "" });
      wb.transfer.response = s.transfer; wb.transfer.submittedAt = "2026-10-02T10:30:00.000Z";
      var tl = { A: [4, 4, 3], B: [1, 1, 0], C: [4, 4, 3], D: [4, 4, 4] }[s.key];
      a.transfer.criteria.forEach(function (k, i) { wb.transfer.assessment.criteria[k.id] = { level: tl[i], note: "" }; });
      wb.transfer.assessment.comparison = { A: "Same reasoning as in the defence, applied to a new subject.", B: "The reasoning recorded in the conversation (assertion versus practice) was not applied.", C: "Applies the reasoning from the defence independently.", D: "Applies the reasoning explicitly, naming the parallel with DOC-03." }[s.key];
      Object.keys(s.levels).forEach(function (src) { s.levels[src].forEach(function (lv, i) { T.setJudgement(wb, src, DIMS[i], lv, RATIONALE[src][s.key], "", "2026-10-03T09:00:00.000Z", "Facilitator"); }); });
      wb.feedback = { text: DEMO_FEEDBACK[s.key], released: false, at: "" };
      ws.workbooks.push(wb);
    });
    ws.settings.showNames = false;
    T.note(ws, "demo_built", "Teaching Demonstration dataset" + (labVersion ? " · Lab " + labVersion : ""), AT);
    return T.normaliseWorkspace(JSON.parse(JSON.stringify(ws))).workspace;
  }

  var DEMONSTRATION_GUIDE = [
    "# Teaching Demonstration: facilitator guide",
    "",
    "## " + DEMONSTRATION_TITLE,
    "",
    "A guided 45-minute demonstration of Teaching Mode in Scholarly Prompt Lab, for a seminar with colleagues or a teaching development session.",
    "",
    "**All four students and every AI response in the demonstration are fictional, constructed for teaching. Nothing in it is an empirical finding.** The source excerpts are the verified excerpts used in the Lab's teaching cases SPL-UC-001 and SPL-UC-003.",
    "",
    "## Before the session",
    "",
    "1. Open Scholarly Prompt Lab once while online, so that it is saved for offline use (the footer says when it is ready), or install it.",
    "2. Choose **Teaching** in the mode switch, then **Resources → Teaching Demonstration → Open the demonstration**. The demonstration is a separate workspace; it never touches genuine teaching or research records.",
    "3. Check that **Present** opens the presentation view. Use the arrow buttons or the keys ← and → to move between stages.",
    "4. If the demonstration has been changed in an earlier rehearsal, use **Reset demonstration**. Only the demonstration workspace is restored.",
    "5. No AI service, account or network connection is needed during the session.",
    "",
    "## Timing",
    "",
    "| Time | Stage | What to show | Point to make |",
    "|---|---|---|---|",
    "| 0–5 min | 1. The problem | The title slide and the research question | A prompt can be written by an AI system. Its sophistication cannot establish what its apparent author understands. |",
    "| 5–12 min | 2. Four prompts | The four final prompts side by side, with their declared authorship | The prompts are comparable. Authorship ranges from independent (A) to fully AI-generated (B) and instructor-provided (D). |",
    "| 12–20 min | 3. One claim, four conversations | The Claim History of CL-001 for each student, with the attribution column | Student B's revision at T004 was made by the AI system without a student challenge. An AI correction is not evidence that the student identified the problem. |",
    "| 20–28 min | 4. Independent Claim Defence | The questions proposed from Student B's record, with their reasons; then the approved questions and the answers of B and C | Questions are built only from what the record documents, and nothing is released until the instructor approves it. C's slips of grammar are not assessed. |",
    "| 28–35 min | 5. The comparison | The dashboard for all four students | Expressed complexity and independent defence diverge for B; D's defence exceeds what the instructor-provided prompt expressed. Differences are described, not scored. |",
    "| 35–40 min | 6. Transfer | The UNDRIP excerpt and the four answers | Explaining a familiar claim differs from applying the reasoning to new material. |",
    "| 40–45 min | 7. Limits and discussion | The alternative interpretations note | Language, conditions, anxiety, accessibility and incomplete evidence can all explain a difference. Nothing here establishes misconduct. |",
    "",
    "## Questions for discussion",
    "",
    "- What would you need, besides the prompt, to judge what a student understands?",
    "- Which of your current assessments reward expressed complexity rather than demonstrated competence?",
    "- How would you run a defence fairly for students who need an alternative format?",
    "- What would make you revise your judgement of Student B?",
    "",
    "## What the demonstration does not show",
    "",
    "- It is not an AI-detection or authorship-verification system and calculates no probability of AI authorship.",
    "- The five-dimensional framework is a proposed instrument; it has not been empirically validated.",
    "- The levels in the demonstration are illustrative applications of the rubric, not measurements.",
    "- Classroom use does not constitute approved research. Research with student data may require ethics review and consent arrangements.",
    "",
    "## After the session",
    "",
    "Participants can download the six teaching activities from **Resources → Teaching activities** as student activity packages, and read the instructor guide in the repository (`docs/teaching/instructor-guide.md`).",
    "",
    "Cite the software as: Onuh, F. Scholarly Prompt Lab [Computer software]. https://doi.org/10.5281/zenodo.24521711",
    ""
  ].join("\n");

  root.LAB_TEACHING_LIBRARY = { ACTIVITIES: ACTIVITIES, DEMONSTRATION_TITLE: DEMONSTRATION_TITLE, STUDENTS: STUDENTS, buildDemonstration: buildDemonstration, DEMONSTRATION_GUIDE: DEMONSTRATION_GUIDE, ILLUSTRATIVE: ILLUSTRATIVE,
    SOURCES: { DECLARATIONS: DECLARATIONS, DOC03: DOC03, RIGHTS: RIGHTS } };
})(typeof self !== "undefined" ? self : globalThis);
