# Teaching Mode: implementation progress

This document records the implementation of Teaching Mode on the branch `feature/teaching-mode`. It is kept up to date as the work proceeds, so that the work can be resumed from it in a later session.

## Starting point

| Item | Value |
|---|---|
| Starting commit | `3653336018ad893331c498456a98295db045eab9` (Version 1.10.1) |
| Feature branch | `feature/teaching-mode` |
| Uncommitted work at start | None. The branch was made from a fresh clone, so there was no user work in progress to preserve. |
| Node.js used for tests | 22.23.5 (CI uses Node 22) |

## Regression baseline (before any change)

Run exactly as `.github/workflows/test.yml` runs it:

| Check | Result |
|---|---|
| Syntax check of the 25 files listed in the workflow | All pass |
| `node tools/protocol-docs.mjs --check` | Pass |
| `node --test` over the nine test files | 176 tests, 176 pass, 0 fail |

No failures existed before implementation.

## Audit summary (Phase 1)

- **Entry point.** `index.html` loads plain scripts in order; there is no build step and no framework. Each module is an IIFE that attaches one object to `window` (`LAB`, `LAB_APP`, `LAB_PROTOCOL`, `LAB_CONV`, `LAB_PROJECTS`, `LAB_CHECKS`, `LAB_REPORT`). Logic modules (`protocol.js`, `checks.js`, `projects.js`) are written so that Node can load them for tests.
- **Navigation.** Five research sections are ARIA tabs in `nav.tabs` (`app.js`, `showTab`). From 960 px they form the navigation rail; below it, a five-item bottom bar (`styles.css`, section "1.10.0 Research workspace layout"). `app.js` collects the tabs once, at start-up.
- **Persistence.** The open research project lives in five `localStorage` keys (`spl.draft.v1`, `spl.log.v1`, `spl.sources.v1`, `spl.logform.v1`, `spl.report.v1`); other projects are parked under `spl.project.<id>` (`projects.js`). Research conversations are kept in the IndexedDB database `spl-conversations` (`conversations.js`).
- **Research conversations, Claim History, decisions.** A conversation holds turns (`T001` …, with parent links for branches), claims (`CL-001` …) with events from `LAB_PROTOCOL.CLAIM_EVENTS`, researcher decisions (`DC-…`), observations and follow-up classifications from the taxonomy (version 0.1). The canonical exchange format is the Research Session Record (`schemas/spl-research-session-record.schema.json`), validated by `LAB_PROTOCOL.validateRecord`.
- **Evaluation criteria.** The six research criteria are `LAB.criteria` in `data.js` (accuracy, fidelity, trace, misrep, plural, calib). They evaluate research outputs.
- **Teaching cases.** SPL-UC-001 and SPL-UC-002 in `data.js`; SPL-UC-003 in `teaching-uc003.js`, which is generated, never loaded with the page, and fetched only when the case is opened. The two Declarations, the African Charter and UNDRIP excerpts in these cases are the verified source materials reused by Teaching Mode.
- **Exports.** Word files are HTML with Office namespaces (`application/msword`); PDF is made by printing; Markdown, CSV and JSON are downloaded directly (`A.download`).
- **Offline.** `sw.js` saves every file in `CORE` for one release, all or nothing. `tests/data.test.js` requires every script in `index.html` to be in `CORE`.
- **Translation.** `i18n.js` translates known English strings as they appear; text inside `.conv-keep` is never translated.
- **Versioning.** `release.js` holds the version; `tools/set-version.mjs` updates every `?v=` tag, `CITATION.cff` and the README citation.

## Integration decisions

1. **Lazy loading.** Only `teaching-mode.js` (the mode switch) and `teaching.css` load with the page. The Teaching Mode modules are fetched the first time Teaching Mode is opened, following the precedent of `teaching-uc003.js`. They are in the offline copy.
2. **Separate storage.** Teaching records are kept in their own IndexedDB database, `spl-teaching`, with a `localStorage` fallback under keys beginning `spl.teaching.`. Research storage is read, never written, except when the user explicitly creates a teaching copy of a project through the existing project functions.
3. **Two workspaces.** Genuine teaching records and the Spark 2027 demonstration are separate stored workspaces. Resetting the demonstration replaces only the demonstration workspace.
4. **No hidden research tabs.** The research navigation and panels are hidden with CSS while Teaching Mode is open; they are not removed or re-rendered, so unsaved research work stays in place.
5. **Reuse.** Conversations, Claim History, branching, follow-up classifications, record validation, transcript parsing and quotation checks come from `LAB_PROTOCOL`, `LAB_CHECKS` and `LAB_CONV`. Teaching Mode stores read-only snapshots of research records, with their identifiers.

## Phases

| Phase | Status | Commit |
|---|---|---|
| 1. Repository audit and regression baseline | Done | `115a71a` |
| 2. Additive architecture and teaching data schemas | Done | `1cd41bc` |
| 3. Teaching navigation and activity designer | Done | `2d3bc8e` |
| 4. Independent baseline and prompt provenance | Done | `1cd41bc` (logic), `2d3bc8e` (interface) |
| 5. Integration with existing SPL research functionality | Done | `2d3bc8e` |
| 6. Educational Claim History overlay | Done | `aa43895`, `2d3bc8e` |
| 7. Educational rubric and linguistic annotation | Done | `aa43895`, `2d3bc8e` |
| 8. Independent Claim Defence and transfer assessment | Done | `aa43895`, `2d3bc8e` |
| 9. Comparative assessment dashboard | Done | `aa43895`, `2d3bc8e` |
| 10. Classroom management and reports | Done | `aa43895`, `2d3bc8e` |
| 11. Research configuration and dataset export | Done | `aa43895`, `2d3bc8e` |
| 12. Teaching activities and Spark demonstration | Done | `aa43895` |
| 13. Accessibility, responsive design and offline verification | Done | `2d3bc8e` |
| 14. Complete regression testing and documentation | Done | the documentation commit that follows `2d3bc8e` |

## New files

| File | Purpose |
|---|---|
| `teaching-mode.js` | The mode switch; loads the teaching modules on first use |
| `teaching-core.js` | Data model, schemas, normalisation, imports and exports (`LAB_TEACHING`) |
| `teaching-analysis.js` | Framework, annotation rules, differences, claim timelines, evidence map, defence questions, comparison (`LAB_TEACHING_ANALYSIS`) |
| `teaching-reports.js` | Teaching reports, CSV, gradebook, research dataset (`LAB_TEACHING_REPORTS`) |
| `teaching-library.js` | Six teaching activities and the Spark 2027 demonstration (`LAB_TEACHING_LIBRARY`) |
| `teaching.js` | The Teaching Mode interface and its storage (`LAB_TEACHING_UI`) |
| `teaching.css` | Teaching Mode styles, all scoped |
| `tests/teaching-core.test.js`, `tests/teaching-analysis.test.js`, `tests/teaching-integration.test.js` | Automated tests (run in CI) |
| `tests/e2e/*` | Playwright browser checks (run by hand; see its README) |
| `docs/teaching/*` | Documentation and screenshots |

## Changes to existing files

Kept to the minimum needed to make Teaching Mode reachable, offline and tested.

| File | Change | Why |
|---|---|---|
| `index.html` | Added the `teaching.css` link; a mode-switch group with two buttons; an empty `<section id="teachingRoot" hidden>` at the end of `main`; the `teaching-mode.js` script after `conversations.js` | The only way to reach Teaching Mode; nothing existing was moved, renamed or removed |
| `sw.js` | Added the seven teaching files to `CORE` | Teaching Mode must work offline, and `tests/data.test.js` requires page scripts to be in the offline copy |
| `.github/workflows/test.yml` | Added the teaching files to the syntax check and the teaching tests to the test run | So CI covers the new code |
| `README.md` | A "Teaching Mode" section | Required documentation; the citation line and version are unchanged |
| `CHANGELOG.md` | A 1.11.0 entry | Records the change |
| `release.js`, `index.html`, `codemeta.json`, `CITATION.cff`, `README.md` | Version 1.11.0, set with `tools/set-version.mjs` | So that browsers holding the 1.10.1 offline copy fetch the new files |

No existing JavaScript module, stylesheet rule, test, schema, research record or teaching case was modified. Fingerprint tests confirm that `LAB.criteria`, the teaching cases in `data.js` and `teaching-uc003.js` are unchanged.

## Problems found and fixed during the work

- Student-facing safety checks first flagged legitimate student fields named "reason" and "observations"; instructor fields were renamed (`proposalReason`, `instructorRecords`).
- A defence package's "format" field collided with the file-format marker; renamed `defenceFormat`.
- The evidence map credited counter-evidence wherever a document was mentioned; it now credits it where the document first appears.
- The inbox de-duplicated by work alone, hiding a second file with another identifier.
- Redrawing an area collapsed open sections; their open state is now kept.
- axe-core found four issues (a contrast, the dark-mode report preview, button names, a keyboard-unreachable scroll area); all fixed.
- The student learning report showed judgements and unreleased feedback; they now appear only once feedback is released.

## Final results

| Check | Result |
|---|---|
| Syntax check of the 31 files listed in the workflow | All pass |
| `node tools/protocol-docs.mjs --check` | Pass |
| `node --test` over the twelve test files | 225 tests, 225 pass, 0 fail (176 original, unchanged; 49 new) |
| Playwright workflow, accessibility and offline checks | Pass (see [testing](testing.md)) |

## Delivery

- Version set to 1.11.0 and merged into `main` at the author's request on 15 December 2026, so that GitHub Pages publishes it.
- No GitHub release was created and the Zenodo record was not changed.
