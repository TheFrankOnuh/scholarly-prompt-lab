# Testing and validation of Teaching Mode

This page records what was tested and how. Only tests that were actually run are reported.

## Regression baseline

Before any change, on the starting commit `3653336018ad893331c498456a98295db045eab9`, the Lab's continuous-integration steps were run exactly as in `.github/workflows/test.yml`:

| Step | Result |
|---|---|
| Syntax check of 25 files | Passed |
| `node tools/protocol-docs.mjs --check` | Passed |
| `node --test` over 9 test files | 176 tests, 176 passed, 0 failed |

## Final run

The same steps after Teaching Mode was added (the CI workflow now also checks the teaching files and runs the teaching tests):

| Step | Result |
|---|---|
| Syntax check of 31 files | Passed |
| `node tools/protocol-docs.mjs --check` | Passed |
| `node --test` over 12 test files | 225 tests, 225 passed, 0 failed (176 original, 49 new) |

All 176 original tests pass unchanged; no existing test was modified.

## New automated tests

- `tests/teaching-core.test.js`: workspace, activity, roster, baseline, provenance, submission, inbox, backup and research-configuration logic, including conflict handling, refusal of newer files and student-safe packages.
- `tests/teaching-analysis.test.js`: the framework, annotation rules, differences and lineage, claim timelines and AI-initiated revisions, the evidence map, defence question generation grounded only in the record, the comparison, cohorts of 30 and 300 students, the research dataset, all reports, redaction and escaping, CSV safety, the six activities and their verbatim sources, the Teaching Demonstration and the renaming of a demonstration saved by version 1.11.0, and fingerprints proving that the research criteria and the teaching cases are unchanged.
- `tests/teaching-integration.test.js`: how Teaching Mode is wired into `index.html`, the offline copy and CI; the absence of network calls, console output, remote resources and code evaluation; the single, escaped use of HTML; separate storage; documentation coverage.

## Browser checks (Playwright, Chromium)

Scripts in `tests/e2e/` (see its README). Run on 14 December 2026:

- **Whole workflow** (`teaching-workflow.e2e.js`): an instructor at desktop size and a student at phone size, in separate browser storage. Course and a 30-student roster; activity design and a new version; the student package (checked to contain no instructor notes); the student opens it, submits a baseline, attaches teaching specimen SPL-UC-003 (18 turns, 1 claim), declares authorship and decides on the claim; the submission is exported and imported (a second import is recognised as identical); 11 defence questions are proposed, 3 approved and released; the defence package contains no guidance; the student answers and returns them; the responses appear for the instructor; a judgement is recorded; all seven teaching reports download; Research Mode shows the research question typed before Teaching Mode was opened, also after a reload. **Passed, with no page errors.**
- **Accessibility** (`teaching-accessibility.e2e.js`): see [Accessibility](accessibility.md). **No violations.**
- **Offline** (`teaching-offline.e2e.js`): the service worker controls the page; offline, Teaching Mode opens, the demonstration's comparison shows five dimensions, and teaching specimen SPL-UC-003 loads from the offline copy; Research Mode keyboard navigation still works. **Passed.**

## Not tested

- Browsers other than Chromium (Firefox, Safari) were not run.
- Screen readers and testing with disabled users.
- Real classroom use, real student submissions and real provider exports.
- Storage-quota exhaustion was not induced; the warning and failure paths were reviewed in code only.
