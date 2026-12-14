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
| 1. Repository audit and regression baseline | Done | (this document) |
| 2. Additive architecture and teaching data schemas | In progress | |
| 3. Teaching navigation and activity designer | | |
| 4. Independent baseline and prompt provenance | | |
| 5. Integration with existing SPL research functionality | | |
| 6. Educational Claim History overlay | | |
| 7. Educational rubric and linguistic annotation | | |
| 8. Independent Claim Defence and transfer assessment | | |
| 9. Comparative assessment dashboard | | |
| 10. Classroom management and reports | | |
| 11. Research configuration and dataset export | | |
| 12. Teaching activities and Spark demonstration | | |
| 13. Accessibility, responsive design and offline verification | | |
| 14. Complete regression testing and documentation | | |
