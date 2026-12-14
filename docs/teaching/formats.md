# Import and export formats

All Teaching Mode files are UTF-8 JSON with a `format` marker, a `schemaVersion` (currently `1.0`) and the `labVersion` that wrote them. Files over 30 MB are refused.

## Versioning and compatibility

- A file with a **newer major** schema version is refused with a message asking for the Lab to be updated. Nothing is changed.
- A file with the same major version and a newer minor version is read; fields this version does not know are dropped.
- Missing fields are filled with defaults; text fields are limited in length; identifiers are kept.
- A file of the wrong kind is refused ("This file is not a Teaching Mode file of the expected kind").
- Imported text is only ever displayed as text, never as HTML.

## Files

| Format marker | Extension | Written by | Contents |
|---|---|---|---|
| `spl-teaching-workspace` | `.spl-teaching.json` | Data and backup | The whole workspace: settings, courses, activities, students, workbooks, inbox, research configuration |
| `spl-teaching-activity` | `.spl-activity-instructor.json` | Activity designer | One complete activity including instructor material, with a notice saying so |
| `spl-teaching-activity-package` | `.spl-activity.json` | Activity designer, teaching resources | The student-facing activity only |
| `spl-teaching-submission` | `.spl-submission.json` | Student workspace | The student's identifier, activity identifier and version, part (`workbook` or `defence`) and the student's work |
| `spl-teaching-defence-package` | `.spl-defence.json` | Independent claim defence | Approved questions, the claims they concern, the format, instructions and transfer material |
| `spl-teaching-research-dataset` | `.json` | Research configuration | Codings, participants, conditions, occasions, dictionary, readme |
| `spl-teaching-report` | `.json` | Teaching reports | One report's sections, redacted as chosen |

Reports are also written as Word (`.doc`, HTML with Office namespaces, as the Methods report), PDF (through the browser's print dialogue, A4) and Markdown. Gradebook records, annotations and the research dataset are written as CSV with a byte-order mark; cells beginning `=`, `+`, `-`, `@` or a tab are prefixed with an apostrophe so that spreadsheets do not run them as formulas.

## Research Session Records

Research interaction also reads the Lab's existing **SPL Research Session Record** (see `schemas/spl-research-session-record.schema.json`), validated with the Lab's own protocol functions, and pasted transcripts in the formats Research Mode accepts. These formats are unchanged.

## Submissions in detail

When a submission is imported:

| Situation | Result |
|---|---|
| Activity unknown | Inbox |
| Identifier matches no student, or identifier and name point to different students | Inbox |
| Identical to the work already held (same fingerprint) | Reported as a duplicate; nothing changes |
| Same student and activity, different work | Added as a revision; the previous work is kept in the submission history; instructor fields are kept; baseline snapshots are only ever added, never replaced |
| New | Added as a new workbook |

The inbox never holds two copies of the same file for the same student, activity and part.

## Student-facing safety

Before an activity package or defence package is written, it is checked for every instructor-only field name (`instructorNotes`, `guidance`, `expected`, `proposalReason`, `judgements`, `assessment`, `grade`, `research` and others). A package that contains any of them is not written.

See the [data dictionary](data-dictionary.md) for every field.
