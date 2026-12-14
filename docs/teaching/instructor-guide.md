# Instructor guide

This guide follows one activity from design to reports. Everything happens in your browser; nothing is sent anywhere. Back up your teaching workspace regularly (Class and reports → Data and backup).

## 1. Open Teaching Mode

Choose **Teaching Mode** in the project bar. Your research project is saved first and stays exactly as it was; choose **Research Mode** to return to it. Teaching Mode remembers the area you were in.

The workspace menu beside "Teaching Mode" switches between **My teaching workspace** (your genuine records) and the **Spark 2027 demonstration** (fictional records). The two are stored separately.

Keep the perspective on **Instructor**. The Student perspective shows what a student sees; it is a local view, not access control.

## 2. Set up a class

Class and reports → Class overview.

1. **Add a course**: code, title and term (for example WRIT 1000, Introduction to Academic Writing, Spring 2027).
2. **Add students.** Three ways:
   - *Import a roster (CSV).* A header row naming an identifier column (`identifier`, `pseudonym` or `id`), and optionally `name` and `group`. Any other column, such as an e-mail address, is ignored and never stored. Duplicate identifiers are reported and not added.
   - *Add a student* one at a time, with or without a name.
   - *Add 30 pseudonymous students* (S-001 …) for a class identified only by pseudonyms.
3. Names are hidden unless you tick **Show names where they were recorded**. Exports use pseudonyms unless you choose otherwise.

## 3. Design the activity

Activities → **New activity**, or Overview → Teaching resources → **Add to my activities** to start from one of six ready activities. See [Activity design](activity-design.md) for every field.

Choose only the elements your objectives need: independent baseline, prompt-sensitivity study, research conversation, Claim History, source evaluation, Independent Claim Defence, reflective commentary and transfer exercise.

Edits are kept as you type. **Save as a new version** records a version; earlier versions stay in the version history.

## 4. Give students the activity

**Student package** downloads a file (`*.spl-activity.json`) for students. It contains no instructor notes, assessment guidance, sample defence questions or expected answers: the Lab checks every package before it is written and refuses to write one that would contain them. Share it through your learning management system.

## 5. Students work

Students open the package in Teaching Mode (Student perspective, My activities) in their own browser. They record the baseline, document prompt authorship, carry out the research in Research Mode, attach the conversation, explain their claims, and export a submission file (`*.spl-submission.json`) identified by the pseudonym you gave them.

Work done in class can also be recorded directly: open the student in Student work and choose **Start a workbook for this student**.

## 6. Import submissions

Class overview → **Import submission files** (several at once).

- A new file for a known student and activity is added.
- An identical file is recognised and ignored.
- A changed file from the same student is kept as a **revision**: the earlier state stays in the record and nothing you wrote is overwritten.
- A file that does not match exactly one roster entry, or names an activity you do not have, waits in the **inbox**. Assign it to a student and activity, or discard it.

The table shows each student's status and missing evidence. Filter and sort it; students are never ranked.

## 7. Read the work

Student work, with the activity and student chosen at the top:

- **Independent baseline**: the original submission (preserved unchanged), any revisions with differences and reasons, the recorded conditions and accommodations. You can reopen the exercise with a reason.
- **Prompt authorship**: each prompt with its declared category, stages, lineage and provenance. You can add an instructor observation; it is labelled as yours.
- **Research interaction**: the copied conversation with its identifiers and, if the activity includes source evaluation, a quotation check for each AI response.
- **Claim analysis**: the original Claim History, with each development attributed to the student or the AI system, an evidence map, and the student's educational overlay. Tick **Select this claim for independent assessment** for claims you want to examine.
- **Linguistic annotation**: optional candidates from local rules, which count only once accepted. See [Linguistic annotation](linguistic-annotation.md).

## 8. Independent Claim Defence

Assessment → Independent claim defence. See [Independent Claim Defence](independent-claim-defence.md).

1. Select claims and choose **Propose questions for the selected claims**. Questions are produced offline from templates, using only the documented claim, turns and decisions.
2. Review each question: edit it, change its category, dimension or claim, approve, reject, reorder, or replace it with a fresh template. Each question shows the turns it relies on and why it was proposed.
3. Choose the format (written, oral, in class or an alternative arrangement).
4. **Release the approved questions.** Nothing is released before this, and proposed or rejected questions are never released.
5. Download the student's defence package, or conduct the defence orally and record the responses and follow-up questions.

## 9. Transfer

Assessment → Transfer assessment. The unfamiliar material is released with the defence questions. Record the written response or an oral record, evaluate it against the criteria, compare it with the original reasoning and write feedback.

## 10. Assess and give feedback

Assessment → Assessment and feedback. For each source of evidence (baseline, expressed complexity, defence, transfer) and each dimension, choose a level, give a reason and note the evidence examined. Automated evidence pointers appear beside expressed complexity; they never become judgements.

The comparison table and dot plot show your judgements side by side, with differences described in steps and the alternative explanations always shown. A difference does not establish AI dependence or misconduct.

Write feedback, and tick **Release this feedback to the student** when ready. A grade, if you record one, is entered by you and never calculated.

## 11. Reports

Class and reports → Teaching reports. Seven reports, each as Word, PDF (print), Markdown and JSON, with optional redaction of names and other terms:

- Student learning report (student-facing; checked before export so that it contains no instructor-only material)
- Instructor assessment report
- Prompt authorship and provenance report
- Claim defence report
- Independent transfer report
- Cohort summary report (with gradebook CSV)
- Teaching activity report

A research dataset export is available in the research configuration.

## 12. Look after the data

Class and reports → Data and backup: download a backup, restore from one, set the retention period (the Lab lists older records and never deletes them by itself), and delete records. See [Privacy and data](privacy.md).
