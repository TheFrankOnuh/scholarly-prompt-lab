# Scholarly Prompt Lab 1.11.0: academic and architectural consolidation audit

**Status:** audit only, for review. No application code, data format, documentation page, deployment, release or external record has been changed. Every recommendation below waits for the author's approval.
**Branch:** `consolidation/audit`, created from `main` at `841aef0` ("Version 1.11.0: Teaching Mode"), the deployed version.
**Date of audit:** 15 December 2026.

---

## 0. Scope and what could not be done

| Requested | Done | Note |
|---|---|---|
| Record repository state and regression baseline | Yes | §1 |
| Isolated development branch | Yes | `consolidation/audit`. Nothing committed to it except this audit. |
| Feature inventory, removals, navigation, risks, designs, compatibility | Yes | §2–§12 |
| Conference-reference inventory | Yes | §3. Removal itself waits for approval. |
| Storage quota warning | Investigated and **reproduced** in Chromium | §8.1 |
| IndexedDB migration | Feasibility assessed and a migration designed | §8.2. Not implemented. |
| Design exploration with Google Stitch MCP | **Not possible in this session** | No Stitch MCP server is connected to this session. §11 gives text wireframes instead. After approval, interactive static previews can be built on the branch and screenshotted at desktop, tablet and mobile widths beside production. Stitch can be used if you connect it. |
| Zenodo record comparison | **Not possible from this network** | zenodo.org was added to the environment's allowed hosts, but Zenodo answered HTTP 403 ("restricted due to unusual traffic from your network"). §10.5 compares the repository's own DOIs with the GitHub releases instead. Please check the Zenodo records yourself, or allow a retry later. |
| Deployed-site check | Indirect only | thefrankonuh.github.io is blocked by this session's proxy. The GitHub Actions API shows "pages build and deployment" succeeded for `841aef0`. |
| Chrome extension status | Yes | §9 |

---

## 1. Repository state and regression baseline

- `main` = `origin/main` = `841aef0`. `feature/teaching-mode` points at the same commit. No uncommitted user work was present on this clone.
- Version 1.11.0 (`release.js`); concept DOI 10.5281/zenodo.24521711; `versionDoi` empty for 1.11.0.
- Baseline run on `consolidation/audit`:
  - syntax check of 31 JavaScript files: passed;
  - protocol documentation check: passed;
  - `node --test` across 12 test files: **225 tests, 225 passed, 0 failed**.
  - The Playwright offline test passed on 1.11.0 earlier in this session: the service worker controls the page, the demonstration comparison has 5 rows, and SPL-UC-003 loads offline.
- **This is the regression baseline.** Any consolidation work must keep these 225 tests green, except tests that are deliberately renamed together with the feature they cover. Each such rename will be listed.

---

## 2. Feature inventory

### 2.1 Research Mode (index.html, app.js, conversations.js, projects.js, report.js, checks.js, theories.js and others)

The current top-level tabs are **Build · Sensitivity study · Log & evaluate · Methods report · CONTEXT framework**.

| Area | Contents (static count, excluding dynamically rendered parts) | Main capabilities |
|---|---|---|
| Header | Project selector, New project, Manage projects; language switch; Research/Teaching mode switch | Separate projects, file backup and restore, locales |
| **Build** | 21 buttons, 13 hints, 3 disclosures, ~828 words. Start, then seven steps: C Conceptual grounding · O Method · O Research design · N Sources · T Output format · E Analytical standards · X/T Testing and record-keeping. Then "Your scholarly prompt" and "What happens next". | Discipline search and submission; theory library of 176 theories in 12 fields (333 key works and 94 debate references); new-theory submission form; worked examples with teaching cases in a separate group; CONTEXT coverage meter; decolonial and under-represented-language options; research-conversation option (Research Session Protocol 0.2) |
| **Sensitivity study** | 1 button, ~69 words, plus generated content | Four-condition prompt-sensitivity design; comparison of conversations |
| **Log & evaluate** | 16 buttons, 9 hints, 3 disclosures, ~578 words. Record the run · Quotation verification · Evaluate the output · Review and save; Evaluation scale; Summary by condition; Entries; **Research conversations** (dynamic: import, turns, branches, follow-up taxonomy, observations, decisions, **Claim History**, timeline, redaction, exports) | Logging, quotation checking against the researcher's sources, six-criterion evaluation, conversation records with provenance |
| **Methods report** | 6 buttons, ~221 words, preview | AI-methods report (conversations in section 2.8 and Appendix H) |
| **CONTEXT framework** | ~171 words | The framework, and "Four roles of AI in humanities research" |

Storage: localStorage for the current project (`spl.draft.v1`, `spl.log.v1`, `spl.sources.v1`, `spl.logform.v1`, `spl.report.v1`), for every parked project (`spl.project.<id>`, index `spl.projects.v1`) and for the tour backup (`spl.tourBackup`). Conversations are in IndexedDB (`spl-conversations`).

### 2.2 Teaching Mode (teaching*.js, teaching.css)

There are five groups with 16 areas. "Instructor" and "Student" are interface perspectives on one local workspace.

| Group (instructor label / student label) | Areas |
|---|---|
| Overview | Teaching overview · Teaching resources · **Spark 2027 workshop** |
| Activities / My activities | Activity designer |
| Student work / My work | Independent baseline · Prompt authorship · Research interaction · Claim analysis · Linguistic annotation |
| Assessment / Defence and feedback | Independent claim defence · Transfer assessment · Assessment and feedback |
| Class and reports / Data and backup | Class overview · Teaching reports · Research configuration · Data and backup |

Storage: IndexedDB `spl-teaching`, store `workspaces`, with records `genuine` and `demo` and revision-based conflict detection. If IndexedDB fails, the workspace falls back to localStorage `spl.teaching.ws.<kind>`, with a recovery copy in `spl.teaching.recovery.<kind>`.

### 2.3 Protected capabilities

Each is mapped to where it lives now and where it would live after consolidation, so that none is lost.

| Capability | Now | Proposed |
|---|---|---|
| Claim History | Log & evaluate › Research conversation › Claims (one conversation at a time) | **Claim History** primary tab (all conversations in the project), and still reachable from each response |
| Independent Claim Defence | Teaching › Assessment | Teaching › Independent Claim Defence (own primary item) |
| Sensitivity studies | Sensitivity study tab | Unchanged as a primary tab |
| CONTEXT framework | Own tab; meter in Build | "Methodology" page plus guidance inside each Build step; the meter stays |
| Research conversation records | Log & evaluate | **Research Interaction** tab |
| Evidence mapping and quotation verification | Log & evaluate | Research Interaction |
| Prompt authorship and provenance | Teaching › Student work | Unchanged in content; regrouped (§6) |
| Independent baseline, transfer exercises | Teaching › Student work / Assessment | Regrouped (§6) |
| Research and teaching reports | Methods report; Teaching reports | Methods Report unchanged; one Teaching **Reports** centre that keeps every individual export |
| Decolonial prompting | Build options and guidance | Unchanged |
| Export and reproducibility | Projects, conversation exports, teaching data | Unchanged; one "Data and backup" entry per mode |
| Theory library | Build › Conceptual grounding | Collapsed by default inside the step; management in a **Library** area |
| Existing activities (six) and demonstration | Teaching resources; Spark tab | Teaching › **Resources** |

Nothing in this audit proposes removing a methodological capability. Every proposed change moves, groups or collapses something.

---

## 3. Conference-specific references (institutional identity)

`git grep -i -E "Spark|SPARK|Symposium|Lethbridge|workshop"` over source, documentation, tests and metadata finds **69 matching lines in 17 files**, plus one image filename and text drawn inside several screenshots.

| File | What is there | Proposed neutral replacement |
|---|---|---|
| `teaching-library.js` | `SPARK_TITLE` (the session title "The Prompt as Method: Assessing Student Thinking When AI Can Ask the Questions Too"); session ids `SPL-S-20270405-SPKA…`; conversation ids `CV-SPARK*` titled "Spark 2027 demonstration: Student X"; course `CO-SPARK` "SPARK 2027", "Spark Teaching Symposium workshop (demonstration)", term "April 2027"; activity `TA-SPARK27` (courseCode, "Workshop demonstration", "Workshop facilitator", "45-minute workshop", `library: "SPARK-2027"`); `ST-SPARK*`, `WB-SPARK*`; `SPARK_FEEDBACK`; `buildSpark`; `WORKSHOP_GUIDE` text naming "University of Lethbridge Spark Teaching Symposium, April 2027"; note "demo_built Spark 2027 demonstration dataset"; 2027 dates | "Teaching Demonstration". Ids `TD-*` (for example `TA-DEMO`, `CO-DEMO`, `CV-DEMO-A`, `ST-DEMO-A`, `WB-DEMO-A`, session ids `SPL-S-DEMO-…`); course "Teaching demonstration (fictional course)"; no term or date tied to an event; `buildDemonstration`; `DEMONSTRATION_GUIDE`; `library: "DEMONSTRATION"`. The fictional students, prompts, claims and feedback stay word for word. |
| `teaching.js` | Area "spark" ("Spark 2027 workshop"); option "Spark 2027 demonstration"; banner "…constructed for the workshop"; action card "Open the Spark 2027 demonstration"; heading text naming the Symposium; "Download the workshop guide"; reset confirmation; presentation kicker "Spark Teaching Symposium · April 2027"; `x.library === "SPARK-2027"`; data-panel text | Area `demonstration` under Resources, "Teaching Demonstration"; "Download the facilitator guide"; kicker "Scholarly Prompt Lab · Teaching Demonstration". The old route `#…/spark` redirects to the new one. |
| `teaching.css` | Comment "presentation view (Spark 2027)" | "presentation view (Teaching Demonstration)" |
| `docs/teaching/spark-2027-workshop-guide.md` | The whole guide | Rename to `docs/teaching/demonstration-guide.md`. Keep the content and remove the event framing. |
| `docs/teaching/` README, IMPLEMENTATION-PROGRESS, accessibility, data-dictionary, instructor-guide, limitations, privacy, testing | Mentions of Spark 2027 and workshop | Neutral wording |
| `README.md` line 93 | "…a fictional demonstration for the Spark 2027 Teaching Symposium…" | "…and a fictional Teaching Demonstration…" |
| `CHANGELOG.md` 1.11.0 entry | Names the Spark demonstration | **Your decision.** The changelog is a historical record of what 1.11.0 shipped. The recommendation is to leave the 1.11.0 entry and record the rename in the next entry. |
| Tests | `tests/teaching-analysis.test.js` (test name "Spark 2027 demonstration", `TA-SPARK27`, the guide equality check); `tests/e2e/teaching-accessibility.e2e.js`; `tests/e2e/README.md` (sub `spark`, screenshot name) | Renamed to match. Add a new test that the whole repository contains no conference reference. |
| Screenshots | `docs/teaching/screenshots/desktop-light-spark-presentation.png`, plus other images that show "Spark 2027" in the picture | Regenerate after the rename |
| Stored user data | Browsers that opened the demonstration hold a `demo` workspace with SPARK ids and titles | Rebuild the demo workspace on load when its build version is older (§12). The genuine workspace is never touched. |

**Not conference references, but flagged:** `counter.js` and `tests/counter.test.js` use `?ref=harvard` as the example of a campaign label. It names an institution, so the proposal is to change it to `?ref=newsletter`. "Harvard" as a citation style in `app.js` is a style name and stays. Git history and archived releases are not rewritten.

---

## 4. Identity that will not change

- **Typography, exactly as configured** (`styles.css` lines 10–12):
  - `--serif: "Source Serif 4", Georgia, "Times New Roman", serif;`
  - `--sans: "IBM Plex Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;`
  - `--mono: "IBM Plex Mono", ui-monospace, "Cascadia Code", Consolas, monospace;`
  - The self-hosted font files, sizes (`--fs-*`) and letter-spacing are also unchanged. The consolidation touches layout and grouping, never these variables.
- Also unchanged: the logo, the strapline "The prompt as method.", the CONTEXT terminology and other established terms (Research Session Record, Claim History, Independent Claim Defence, expressed complexity and demonstrated competence), the humanities and social sciences orientation, open source and local-first, and the Research Mode / Teaching Mode distinction.

---

## 5. Research Mode consolidation

### 5.1 Proposed navigation

```
Research Design · Research Interaction · Sensitivity Study · Claim History · Methods Report
                                       (secondary links:) Methodology · Library · Projects and backup
```

| Proposed tab | Contains | Comes from |
|---|---|---|
| **Research Design** | Start; the seven CONTEXT steps, unchanged in order and content; the scholarly prompt; "What happens next" | Build |
| **Research Interaction** | Record a single run; quotation verification; evaluation; entries; research conversations (import, turns, branches, follow-up purposes, observations, decisions, timeline, redaction, exports) | Log & evaluate |
| **Sensitivity Study** | Unchanged | Sensitivity study |
| **Claim History** | Every claim in the project, with a filter by conversation, status (maintained / qualified / reworded / withdrawn) and evidence; opens the turn where each claim appears | Claims sub-area of a conversation, raised to project level. **No data change:** claims stay stored in their conversations, and the tab is a view across them. |
| **Methods Report** | Unchanged | Methods report |
| Methodology (secondary) | The CONTEXT framework, Four roles of AI, the theoretical status of each SPL framework (§10.1), and links to the protocol and taxonomy | CONTEXT framework tab |
| Library (secondary) | Theory library management: search, field filter, selected theories, submit a theory, submit a discipline, the user's own theories and disciplines | Submission forms currently inside Build |

### 5.2 Subtraction audit (Research Mode)

| Element | Current purpose | Duplicated elsewhere? | Consequence of moving or removing | Stays accessible at |
|---|---|---|---|---|
| CONTEXT framework tab | Explains the method | Partly: the Build legends name each dimension and the meter lists what is missing | Less visible to new users | Methodology link in the header; a "Why this step?" disclosure in each step; the coverage meter |
| Full theory list, open by default | Browse 176 theories | No | Build becomes shorter; browsing needs one click | Collapsed list in the step, with search and a field filter; chosen theories always shown; Library page |
| New-theory and new-discipline submission forms inside Build | Contribute to the library | No | Build becomes shorter; contributors take one extra step | Library › Submit. A link from the theory step stays. |
| Separate "Entries" list and "Conversations in this project" list | Two record types | They overlap visually: both list the project's records | A single list is clearer | One "Records" list in Research Interaction, filterable by single run or conversation. Both record types and every export stay. |
| Two "storage" messages (header warning; conversation storage line) | Warn of storage pressure | Yes | One consistent message | One storage status in Projects and backup, plus the warning when a save fails (§8.1) |
| Worked example menu (research examples and teaching cases already in separate groups) | Load examples | No | — | Kept. Teaching specimens are labelled "Teaching specimen (opens as a new project)" and listed after the research examples, under a separate heading. |
| Repeated hints (13 in Build, 9 in Log) | Guidance | Several repeat the CONTEXT doc | Shorter screens | Hints kept where they guide a decision; explanations moved into the "Why this step?" disclosures. Each removed hint will be listed in the implementation diff. |

---

## 6. Teaching Mode consolidation

### 6.1 Instructor navigation

```
Overview · Activities · Student Work · Claim Analysis · Independent Claim Defence · Assessment and Feedback
                                                  (secondary:) Reports · Resources · Data and backup · Research configuration
```

| Proposed | Contains | Comes from |
|---|---|---|
| Overview | Class overview (submissions, released feedback, what needs attention) and a short orientation | Teaching overview + Class overview |
| Activities | Activity designer, activity packages | Activity designer |
| Student Work | Independent baseline · Prompt authorship · Research interaction · Linguistic annotation, for each student | Student work (without Claims) |
| Claim Analysis | Claims across a student's work, Claim History, **expressed complexity versus demonstrated competence** | Claim analysis raised to primary |
| Independent Claim Defence | Question generation from the student's own record, instructor review before release, responses | Assessment › Independent claim defence |
| Assessment and Feedback | Transfer assessment; the five-dimension judgements; feedback and release | Assessment › Transfer + Feedback |
| Reports (secondary) | **One reporting centre**: choose the report (student learning, class, activity, research export), preview, then export. Each existing export stays available individually. | Teaching reports + exports scattered across areas |
| Resources (secondary) | Six activities; **Teaching Demonstration** (formerly Spark); teaching specimens; guides | Teaching resources + Spark 2027 workshop |
| Data and backup; Research configuration (secondary) | Unchanged | Class and reports group |

### 6.2 Student navigation (matches student tasks)

```
My activities · My baseline · My research interaction · My claims · Claim defence · Feedback · Data and backup
```

Students see only what concerns their own work. Unreleased feedback and judgements stay hidden. This is already enforced in the student learning report and is now extended to every student view.

### 6.3 Subtraction audit (Teaching Mode)

| Element | Current purpose | Duplicated? | Consequence | Stays at |
|---|---|---|---|---|
| "Spark 2027 workshop" area | Conference demonstration | No | Event-specific framing removed | Resources › Teaching Demonstration, with the same content and presentation view |
| "Teaching overview" home with long explanation | Orientation | Repeated in resources and guides | Shorter home | One-paragraph orientation and a link to the instructor guide |
| "Class and reports" group | Mixed administration | — | Split into Overview (class) and Reports, Data and Research configuration | Secondary links |
| Explanations repeated per area | Guidance | Yes (each area restates the framework limitations) | Less repetition | One "About this framework and its limits" disclosure, linked from each area. The non-judgement statement (no misconduct judgement, no authorship probability, no intelligence measure) stays visible on Claim Analysis, Independent Claim Defence and Assessment. |

---

## 7. Methodological justification

1. **The navigation follows the research process.** Research Mode's order is design → interaction → comparison → claims → report. It follows how a study is carried out and how SPL argues that prompting becomes method: design is documented, interaction is recorded, variation is tested, claims are traced and methods are reported.
2. **Claim History is the analytical centre.** SPL's distinctive contribution is following how a knowledge claim develops through human–AI interaction. A claim often spans more than one conversation, so a project-level view matches the unit of analysis better than a sub-area inside one conversation.
3. **CONTEXT is method, not decoration.** It moves from a tab people may never open into the steps where decisions are made, while the full text stays in Methodology. That gives it more presence in the workflow, not less.
4. **Teaching navigation separates evidence from judgement.** Student Work and Claim Analysis gather evidence; Independent Claim Defence tests it; Assessment and Feedback is where an instructor judges. This keeps the distinction between expressed complexity and demonstrated competence central, and keeps every judgement visibly the instructor's.
5. **Subtraction removes repetition, not concepts.** Every element listed in §5.2 and §6.3 keeps a named place.

---

## 8. Technical reliability

### 8.1 The storage quota warning: cause found and reproduced

**Reproduction (Chromium, local copy of 1.11.0):** localStorage was filled to its per-origin limit (5,242,880 characters), then the research question was edited.
- Result: **the "This browser's storage is full" warning appeared, and the draft was not saved.** The stored draft still held the previous question.
- At the same time IndexedDB had a quota of about 10.7 GB and used 8.3 MB, so overall browser storage was not the problem. The ~5 MB localStorage allowance was.

Likely causes on the live site, in order:

1. **All Research Mode projects share one ~5 MB localStorage allowance.** The current project and every parked project (`spl.project.<id>`) are stored there in full, including source texts, which are often long. A few projects with substantial sources fill it.
2. **The origin is shared.** `thefrankonuh.github.io` is a single origin for every GitHub Pages site under that account, so any other Pages site there uses the same localStorage allowance. Check this in the browser's developer tools: Application › Local Storage › `https://thefrankonuh.github.io`.
3. **The warning never clears.** `storageFull()` in `app.js` (line 32) unhides `#storageWarn` and nothing hides it again, even after space is freed and a later save succeeds. Once it appears it stays for the rest of the visit.
4. The tour backup (`spl.tourBackup`) holds a second full copy of the draft while the tour runs.
5. Safari private browsing and some managed browsers give localStorage a very small or zero quota.

**Severity: high.** Edits are silently not saved after the warning appears. The warning says so, but a user may keep working.

### 8.2 IndexedDB migration proposal for Research Mode

**Feasible.** Conversations and Teaching Mode already use IndexedDB with revision-based conflict detection, so the pattern exists in the codebase.

Design:
- New database `spl-research`, store `projects`, one record per project (draft, log, sources, logform, report), plus `meta` (schema version, migration state).
- **Copy, verify, then switch:**
  1. Read every `spl.*` project key.
  2. Write the records to IndexedDB in one transaction.
  3. Read them back and compare a checksum of each project.
  4. Only then set `meta.migrated = <version>` and `localStorage["spl.storage"] = "idb"`.
  5. The localStorage originals are **kept, untouched,** as a fallback for at least one further release and removed only by an explicit user action ("Free browser space" after a backup has been downloaded).
- **Interrupted migration:** the marker is written last, so a closed tab or crash leaves localStorage authoritative and the migration simply runs again.
- **Fallback:** if IndexedDB is unavailable (some private modes), the Lab keeps using localStorage exactly as now.
- **Backup first:** before the first migration the Lab offers (does not force) a download of all projects as the existing project file format.
- Ask for persistent storage (`navigator.storage.persist()`), as conversations already do.
- Project files, Research Session Records and the conversation store are unchanged.
- **Warning fix (independent of the migration and small):** hide `#storageWarn` after the next successful save; show which project uses how much space; link to backup.

Tests to add: migration of 0, 1 and many projects; a forced crash between write and marker; IndexedDB unavailable; quota exhaustion in both stores (simulated); restore from a backup file after migration; downgrade (the previous version still reads its localStorage copy); multiple tabs during migration.

### 8.3 Instructor/student separation

- The perspective switch (`teaching.js` line ~277) only changes `settings.perspective` in the same local workspace. It is **not access control**. The source code says so (line 6), and so do the privacy and limitations documents.
- Anyone using a browser can switch to Instructor and see everything in that browser's workspace. The real separation is that instructor and student workspaces live on **different computers** and are exchanged as files.
- **Proposed safeguards:**
  - Label the switch "View as: Instructor / Student (preview, not a login)" and repeat that in the student view.
  - Student activity packages never contain other students' work, judgements or unreleased feedback; add a test for this.
  - Submissions carry a content hash so an instructor can see whether a file was changed after export (integrity, not identity).
  - The institutional guidance in `docs/teaching/privacy.md` should say: use institutional storage, not shared lab computers, for genuine records; consider an institutional LMS for identity and grading of record.
  - Do not add passwords: client-side passwords give a false sense of security.

### 8.4 Accessibility (WCAG 2.2 AA)

- Teaching Mode passed axe-core in 1.11.0 after fixes to contrast, label-in-name and a non-focusable plot. Keyboard workflow tests pass.
- Not yet done: a manual screen-reader pass (NVDA, VoiceOver) and a WCAG 2.2-specific check:
  - 2.4.11 Focus Not Obscured, given the sticky header;
  - 2.5.8 Target Size, given the small buttons in the conversation UI;
  - 3.3.7 Redundant Entry.
- The new navigation must keep `role="tablist"` semantics, arrow-key movement and the live-region announcements, and must work at 320 CSS px and 400% zoom.

### 8.5 Offline, responsive, export integrity

- Offline: passed in 1.11.0. Any new or renamed file must be added to the `sw.js` CORE list, and the cache version must change.
- Responsive: the new tab rows need an overflow pattern on mobile (§11).
- Exports: round-trip tests (export, then import, then compare) currently exist only for Teaching Mode files (`tests/teaching-core.test.js`). Round-trip tests are to be **added** for research project files and Research Session Records, and for every format the consolidation touches.

---

## 9. Chrome extension for recording human–AI interactions

**Status: not implemented and not documented anywhere available to this session.**
- `git grep` finds no `manifest.json`, `manifest_version`, extension code or design note in this repository.
- None of the repositories visible to this account is an extension.

Nothing was implemented. Requirements to document for future work:
- **Selective capture.** The researcher starts and stops capture for one conversation and chooses turns; there is no background recording.
- **Informed consent.** A consent screen states what is captured and where it goes. There is consent text for third parties in a conversation where relevant.
- **Review before import.** Captured turns open in SPL's existing import review, with the original wording preserved and the provenance recorded as "browser capture".
- **Redaction** before anything is saved, using SPL's existing redaction rules.
- Local only: no network transmission. Minimal permissions (activeTab on named AI chat domains only).
- The provider's terms of use are checked per site.

---

## 10. Academic credibility

### 10.1 Established concepts versus frameworks SPL proposes

| Item | Status | Current wording | Recommendation |
|---|---|---|---|
| Prompt sensitivity, situated knowledge, decolonial critique, follow-up questioning and similar | Established in the literature | Cited through the theory library | Keep |
| **CONTEXT framework** | **Proposed by SPL** | Its documentation calls it "a methodological basis" and "a checklist" | State plainly: "a framework proposed in SPL; not empirically validated" |
| **SPL Research Session Protocol** | Proposed by SPL, version 0.2 draft | Already says "reliability under study" | Keep. Fix the version mismatch in `.zenodo.json` (§10.5). |
| **Follow-up taxonomy** | Proposed by SPL, version 0.1 | Already says "a proposed analytical resource, not a validated instrument" | Keep |
| **Five-dimensional teaching framework** | Proposed by SPL | Already says "not empirically validated" | Keep |
| **Four roles of AI in humanities research** | Appears to be SPL's own synthesis; no source is cited on the page | — | Either cite a source or label it as SPL's framing |
| Expressed complexity versus demonstrated competence | SPL's teaching distinction | — | Label as proposed; connect it to established assessment literature (for example, transfer and authentic assessment) in the methodology document |

### 10.2 Illustrative examples presented as findings

- `docs/CONTEXT-framework.md` says that asking a model about the "Aba Women's Riot" "you will likely get a story of disorder…" and that a reframed prompt makes "a different history come back". This is a plausible illustration, but it reads as an observed result.
  - Recommendation: mark it "Illustration (not a recorded result)", or replace it with a logged run from SPL itself, with model, date and prompt recorded.
- The README already says that teaching-case responses and scores were constructed for teaching. The same statement should appear wherever demonstration data is shown. Teaching Mode already has a banner for this; Research Mode worked examples need a check.

### 10.3 Theory library references

- `docs/theory-library.md` records a catalogue check made on 25 November 2026 (Crossref, Open Library, Internet Archive, Wikidata, OpenAlex):
  - 383 citations confirmed;
  - 42 "edition awaiting confirmation";
  - 2 not found;
  - 43 entries carry notes for details to confirm.
- The totals reconcile with the data: 333 key works plus 94 debate references makes 427, which matches 383 + 42 + 2.
- A sample of the flagged notes shows they are specific and honest, for example:
  - Hjarvard 2008 page range;
  - the Oramedia chapter's publisher place;
  - Skopos translation imprint;
  - the Spivak 1988 co-publishers;
  - omissions (Des Wilson, Lewin 1947) where details could not be confirmed.
- Recommendation: keep the marks. Before a citable release, resolve the 2 "not found" and as many of the 42 edition marks as possible against physical copies. Catalogue coverage of African imprints is uneven; the document says so already.

### 10.4 Version-specific citation

- `tools/set-version.mjs` keeps `release.js`, `codemeta.json`, `CITATION.cff` and the README citation in step. `versionDoi` is empty for 1.11.0.
- Recommendation: an in-app "Cite this version" box that shows the version DOI when one exists and otherwise the concept DOI with the version number and date. Reports and exports already carry the version; they should carry the DOI too.

### 10.5 Discrepancies to resolve (none changed)

| Item | Repository | GitHub | Zenodo |
|---|---|---|---|
| Deployed version | 1.11.0 (main, Pages built at 841aef0) | Latest release **v1.9.0** | Could not be checked (HTTP 403). CHANGELOG lists 1.9.0 = 10.5281/zenodo.24592473 |
| 1.10.0, 1.10.1, 1.11.0 | In CHANGELOG | **No release or tag** | Presumably no version DOI. Please confirm. |
| Tags | — | v1.9.0, v1.5.0, v1.2.0, v1.0.1, v1.0.0, v0.12.0, v0.5.0, v0.3.1, v0.3.0 | Releases between those tags may exist on Zenodo without matching tags; please confirm |
| Protocol version | `docs/research-session-protocol.md`: **0.2** | — | `.zenodo.json` description says **"version 0.1"** |
| `.zenodo.json` description | Describes Research Mode only; Teaching Mode is absent | — | — |

Nothing external was changed. Correcting `.zenodo.json` in the repository takes effect only at the next GitHub release, and only when you approve that release.

---

## 11. Proposed interface designs (text wireframes)

Restraint is kept throughout: no cards, badges or illustrations are added; the existing type, colours and rules are used; tabs stay text. These are the basis for interactive previews after approval.

**Desktop (≥1100 px), Research Mode**
```
Scholarly Prompt Lab — The prompt as method.        Project ▾  Projects and backup   EN ▾   [Research | Teaching]
Research Design   Research Interaction   Sensitivity Study   Claim History   Methods Report        Methodology · Library
───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
 Steps (sticky)    │  C  Conceptual grounding                                        │ CONTEXT coverage 5/7
  C Conceptual     │  Theories in your design: [Postcolonial theory ×] [Framing ×]   │ C O O N T E X
  O Method         │  ▸ Browse the theory library (176)   [search……] [field ▾]       │ Still to add: …
  O Design …       │  ▸ Why this step?                                               │
```

**Tablet (768–1099 px):** the step list collapses into a "Step 3 of 7 ▾" selector above the content; the coverage meter moves below the prompt; the secondary links move into a "More" menu.

**Mobile (<768 px):** the primary tabs become a horizontally scrolling tab list with the current tab in view (it keeps tab semantics; a select is the fallback); one column; the steps are stacked disclosures; buttons meet 2.5.8 (24 px minimum target).

**Teaching Mode, instructor (desktop)**
```
[Research | Teaching]   View as: Instructor | Student (preview, not a login)
Overview   Activities   Student Work   Claim Analysis   Independent Claim Defence   Assessment and Feedback   Reports · Resources · Data
Student: S-001 ▾   Activity: TA-… ▾
```

---

## 12. Backward compatibility

| Data | Effect of the proposal | Safeguard |
|---|---|---|
| Research project files (`.json`) | Format unchanged | New round-trip tests (§8.5) |
| localStorage projects | Copied to IndexedDB, originals kept (§8.2) | Checksums; marker written last; fallback |
| Research Session Records | Unchanged schema | Schema tests |
| Conversations (IndexedDB `spl-conversations`) | Unchanged | — |
| Claim History | Unchanged storage; new view only | — |
| Teaching genuine workspace | Unchanged | Never rewritten by the rename |
| Teaching demo workspace (SPARK ids) | Rebuilt as "Teaching Demonstration" when its build version is older | The demo is fictional and rebuilt from code; instructor edits to the demo are offered as a file download before the rebuild |
| Activity packages and submissions already exchanged with `TA-SPARK27` | Still import | The importer maps the old ids to the new ones in demonstration records only, and records the mapping |
| URLs and routes (`#build`, `#log`, teaching `spark`) | Renamed | The old hashes redirect: `#build` → Research Design, `#log` → Research Interaction, `spark` → Resources › Teaching Demonstration |
| Locales (i18n) | New labels | Missing translations fall back to English, as now |
| Methods report section numbers (2.8, Appendix H) | Unchanged | — |

---

## 13. After approval: implementation and verification plan

1. **Rename and identity:** the conference references (§3) and the demo rebuild. Tests are renamed; a repository-wide check that no conference reference remains is added to CI.
2. **Storage:** the warning fix, then the IndexedDB migration (§8.2) with its tests.
3. **Research Mode navigation:** §5, with redirects.
4. **Teaching Mode navigation and reporting centre:** §6.
5. **Credibility edits:** §10.1, §10.2, `.zenodo.json` wording, "Cite this version".
6. **Previews:** interactive previews on the branch; screenshots at 1440, 1024 and 390 px beside production; axe and keyboard checks; offline check.
7. Full regression suite plus the new tests, reported with exact counts. Nothing is merged, deployed or released without your approval.

---

## 14. Decisions requested

1. Approve the Research Mode navigation in §5.1, or amend it.
2. Approve the Teaching Mode instructor and student navigation in §6.1–§6.2.
3. Approve the neutral name "Teaching Demonstration" and the id scheme in §3.
4. Should the CHANGELOG 1.11.0 entry stay as a historical record (recommended), or be reworded?
5. Approve the storage work: the warning fix first, then the IndexedDB migration.
6. Approve the credibility wording changes in §10.1–§10.2.
7. Should design previews be self-built on the branch, or will you connect Google Stitch to the session?
8. Confirm the Zenodo records for 1.10.0, 1.10.1 and 1.11.0, or allow a retry from another network.
