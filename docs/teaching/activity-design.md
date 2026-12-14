# Activity design

Activities → Activity designer.

## Fields

| Group | Fields |
|---|---|
| Basics | Title; course (from Class overview); course code and title; instructor name; discipline; academic level; duration; assessment weighting |
| Learning design | Learning objectives (one per line); assignment description; research question; key concepts (semicolon-separated, used to propose conceptual defence questions); student instructions; suggested prompts; worked example; submission instructions |
| Source materials | Description; source text, with documents labelled `[DOC-01: title]` and passages `P1:`, `P2:` …; or copied from the open research project (which is not changed) |
| AI assistance and accessibility | Permitted AI assistance; prohibited AI assistance; permitted accessibility support |
| Elements | Independent baseline; prompt-sensitivity study; research conversation; Claim History; source evaluation; Independent Claim Defence; reflective commentary; transfer exercise |
| Independent baseline | Instructions; time limit; word limit; questions of seven types (short written response, initial interpretation of a source, preliminary argument, identification of assumptions, initial evidence selection, expression of uncertainty, competing interpretations) |
| Assessment | Assessment criteria; independent assessment requirements; reflection requirements; the educational rubric |
| Independent Claim Defence | Formats offered (written, oral, in class, alternative); instructions to students |
| Transfer exercise | Title; case description; unfamiliar material; intellectual operation examined; evaluation criteria; instructor notes |
| Instructor material | Instructor instructions; instructor notes; sample Claim History; sample defence questions; assessment guidance; limitations |

Source text keeps Unicode, diacritics and right-to-left scripts exactly as entered.

## The rubric

Each activity carries its own copy of the educational rubric: the five default dimensions, editable. You can rename dimensions, edit definitions and level descriptors, record weights for your own reference, add or remove dimensions, or restore the defaults. Numerical levels are off by default. No composite score is ever calculated, with or without weights. See [Assessment framework](assessment-framework.md).

## Versions

Edits are kept as a draft as you type, and survive closing the browser. **Save as a new version** increments the version number and keeps a snapshot of the previous version with an optional note. Saving with no changes does not create a version. **Discard unsaved edits** returns to the saved version. Each workbook records the activity version the student started from.

## Duplicate, archive, delete

**Duplicate** copies an activity as a new activity (version 1, "copy" added to the title). **Archive** hides an activity without deleting it. **Delete** removes the activity and its workbooks after confirmation; download a backup first if you may need them.

## Export and import

- **Student package** (`*.spl-activity.json`, format `spl-teaching-activity-package`): only the fields a student needs. It is checked for instructor-only fields before it is written.
- **Instructor file** (`*.spl-activity-instructor.json`, format `spl-teaching-activity`): the whole activity including instructor material, for moving an activity between your own devices or sharing with colleagues.
- **Import an activity file** accepts either. An activity whose identifier already exists is kept unchanged, and the import is added beside it as a separate activity.

## Teaching resources

Six complete activities are provided (Overview → Teaching resources), each with objectives, instructions, source materials, suggested prompts, an illustrative worked example, a sample Claim History, defence questions, a transfer exercise, assessment guidance and limitations. Their sources are excerpts already verified in the Lab's teaching cases; no historical evidence, quotation or reference was added. Constructed examples are labelled illustrative.

| Code | Activity |
|---|---|
| SPL-TA-01 | The Prompt as Method |
| SPL-TA-02 | When AI Asks the Questions Too |
| SPL-TA-03 | Tracing a Knowledge Claim |
| SPL-TA-04 | Independent Claim Defence |
| SPL-TA-05 | Evidence, Authority and Historical Interpretation |
| SPL-TA-06 | Decolonial Prompting and Epistemic Authority |
