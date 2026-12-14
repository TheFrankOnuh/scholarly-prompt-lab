# Research configuration (scholarship of teaching and learning)

Class and reports → Research configuration. **Off by default.**

For educators who want to study AI-assisted learning in their own classes. Research records are kept apart from educational assessment records.

## Before enabling

Research involving student data may require institutional ethics review and consent arrangements. Classroom use of Teaching Mode does not by itself constitute approved research. The Lab asks you to confirm that you understand this, and that you are responsible for obtaining the necessary approvals, before the configuration can be enabled. The five-dimensional framework has not been empirically validated.

**Research participation never affects grades.** Research codings are separate records and are not used in the teaching judgements, comparison, feedback or gradebook.

## What it provides

- **Study details**: title, ethics reference, research notes.
- **Conditions** (for example A, B, C, D), **assessment occasions** (for example O1 baseline, O2 post-assessment) and **assessors** (R1, R2 …), each with a code and label.
- **Participants**: each student can be added as a participant with a research pseudonym (P-001 …) separate from the teaching identifier, a condition, a participation status (not recorded, consented, declined, withdrawn) and exclusion with a reason.
- **Intervention records**: what was done, on which occasion, in which condition.
- **Independent coding**: each assessor codes participant, activity, occasion, source, dimension and level. Codings record the rubric version.
- **Reviewer agreement**: codings of the same item by different assessors are compared; disagreements can be adjudicated with a level and a reason.

## The dataset

**Download the dataset files** writes five files:

| File | Contents |
|---|---|
| `…-codings.csv` | One row per coding: participant, condition, participation status, activity, occasion, source, dimension, assessor, level, rubric version, adjudicated level, time |
| `…-participants.csv` | Participant code, condition, participation status |
| `…-descriptives.csv` | Counts at each level and medians per source and dimension (no means: the levels are ordinal) |
| `…-data-dictionary.csv` | The definition of every column |
| `…-README.md` | The study, conditions, occasions, the exclusion count, and the limitations of the data |

A single JSON file with the same content is also available.

Only consented, non-excluded participants are exported. Names and teaching identifiers are never exported. Teaching judgements are included only if you tick the option, and then appear as assessor `TEACHING`.

CSV files begin with a byte-order mark for spreadsheet compatibility, and cells that a spreadsheet would read as a formula are neutralised.

## Switching it off

Switching the configuration off hides the research records without deleting them.

## Training

Student information is never used to train any model. The Lab trains nothing and sends nothing anywhere.
