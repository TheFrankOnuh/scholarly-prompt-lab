# Testing: SPL Research Companion 0.4.2

Run on 17 December 2026 (0.4.2 and 0.4.1 sections) and 16 December 2026, on the branch `feature/research-companion`, in Chromium (headless, Linux). All test conversations and export files are synthetic and labelled as such. No genuine research conversation appears in any fixture, log or screenshot.

## 0.4.2: supplementary import removed; release candidate

**What was checked:** that "Supplement from another copy" is gone from the panel and from the service worker (no handler adds messages from another source; a request for the old handler is refused); that a restoration can only be the researcher's own paste; that a session supplemented with 0.4.1 opens with its messages in place and their source named, and that *Remove the messages from SUP-01* removes exactly those messages and that copy's recorded difference, reopens the gaps, leaves every message from the original PDF and every message the researcher restored unchanged, records the withdrawal and keeps the record valid; that the import preview states what was found and what is missing, offers *Import as a partial record* or *Choose a different source* (which imports nothing); that in the Lab a PDF imported from inside an existing conversation becomes a separate conversation and leaves the existing one unchanged.

| Suite | Result |
|---|---|
| Unit tests (CI command) | **291 tests, 291 passing** (`tests/repair.test.js` now: 0.4.2 removal, a 0.4.1 supplemented session readable, safe withdrawal) |
| `companion.e2e.js` | 45 checks, all passing |
| `companion-import.e2e.js` | 58 checks, all passing |
| `companion-repair.e2e.js` | 29 checks, all passing (supplement checks replaced by removal, legacy and withdrawal checks; simplified preview) |
| `research-pdf-import.e2e.js` (Lab without the extension) | 13 checks, all passing (a PDF from inside a conversation becomes a separate one) |
| `research-storage.e2e.js`, `research-navigation.e2e.js` | 30 and 24 checks, all passing |
| `research-accessibility`, `teaching-accessibility` | no axe violations (not proof of full compliance) |
| `teaching-offline`, `teaching-workflow` | no errors |
| Package verifier | all three builds verified; PDF.js pinned and unmodified |
| Identity check, protocol documentation check | pass |

**PDF parsing unaffected** (benchmark rerun, same cloud container): 10 pages 0.23 s to the preview, 100 pages 0.64 s, 500 pages 2.65 s (2.09–2.24 s in earlier runs; within run-to-run variation on a shared machine, far under the 60 s target); every turn sequence, paragraph, code block, table and link still exact; the genuine 28-page PDF 0.53 s.

## 0.4.1: repair, supplementary copies, provenance, navigation, content origins

**Unit tests** (`tests/repair.test.js`, 13 tests, synthetic): one gap per missing message with its position, page and speaker; restoring by pasting (in place, marked as supplied, dated, no timestamp, gap resolved with its message, completeness updated, a valid record); duplicates beside a gap refused and elsewhere confirmed; the speaker checked; removing a restored message reopens its gap and identifiers are never reused; 0.4.0's shared gaps repaired one message at a time; deterministic alignment (matches despite formatting, certain fills, a differing wording, an addition; the same proposals every time); applying only what is accepted (nothing overwritten, a difference recorded once, the same copy proposing nothing twice, per-source provenance, coverage `unknown` rather than `complete`); uncertain alignment when the copy and the gaps disagree; provenance through backup and restore, the transfer file, the Lab's validator and the Lab's own record; content origins declared and withdrawn, never changing speaker or wording; Independent Claim Defence proposing J2 only where material is declared as from elsewhere; 3,000 turns listed, counted and aligned in under 5 s (in practice well under 1 s); a synthetic printed PDF repaired from its ground truth to every message in its source position.

**Browser test** (`tests/e2e/companion-repair.e2e.js`, 29 checks, all passing, synthetic PDF fixture): missing messages shown in their places; the completeness line; the PDF provenance line ("From the printed PDF, page 1 · no time in a PDF"); collapsed cards with snippets; expand and collapse all; search; filters (missing, AI responses); a gap restored through the panel, with its provenance line and the completeness line updated; a supplementary formatted copy aligned, with certain fills ticked and the addition unticked, nothing changed before confirmation, only the ticked changes applied, the same copy again proposing nothing; a conflicting copy proposing a difference, which keeps the original wording; material from elsewhere declared; the speaker described as who submitted; a valid record telling each source apart; a backup restoring every source, gap, difference and declaration exactly; a transfer to the Lab keeping all of them, and the Lab showing the declaration; 3,000 turns shown in 0.26 s and searched in 1.0 s; no page errors.

**Genuine (the author's files, not committed):** the 28-page printed PDF supplemented with the saved page: the first prompt matched across formats; the first response proposed for the first gap (needs check) and placed correctly; the record valid; coverage updated (REPAIR.md, section 6).

**Regression:** whole unit suite **291 tests, 291 passing**; browser suites `companion` 45, `companion-import` 58, `companion-repair` 29, `research-pdf-import` 11, `research-storage` 30, `research-navigation` 24 — all passing; `research-accessibility`, `teaching-accessibility` (no axe violations), `teaching-offline` and `teaching-workflow` without errors. Automated accessibility checks are not proof of full compliance.

**PDF parsing preserved** (benchmark rerun, same environment as below): 10 pages 0.23 s to the preview, 100 pages 0.64 s, 500 pages 2.24 s, every turn sequence, code block and table still exact; the genuine 28 pages 0.49 s. The import step itself takes 10–137 ms (96 ms in 0.4.0 for 500 pages: the new conversation view is drawn after import).

## 0.4.0: PDF import and the saved-page correction

### Genuine acceptance results (the author's own files, used with authorisation, not committed)

| Source | 0.3.0 | 0.4.0 |
|---|---|---|
| Saved ChatGPT page (HTML, 1.1 MB) | 1 prompt, 1 response, 1 unattributed section ("Skip to content"); interface text inside the response; no warning; 36 ms | 1 prompt, 1 response, 0 unattributed; no interface text; **source reported incomplete** (the page held only the first exchange); 24 ms |
| Printed ChatGPT conversation (PDF, 28 pages) | Not supported | 56 of 56 speaker markers; 25 prompts recovered (2 of them attachment cards); **0 of 28 responses: none is in the PDF**; 31 missing bodies kept as gaps in place (28 responses, 3 image-only prompts); 0 unattributed; record valid and marked partial; preview in 0.41–0.48 s (Companion), 0.51 s (Lab) |

Every speaker boundary was checked against the rendered pages. The recoverable text was compared character by character (letters and digits) with the PDF's own text objects: identical, apart from the two table headers the browser printed again on a new page (kept once). Details and the diagnosis: PDF-IMPORT.md.

**Not production-ready on this evidence alone:** one genuine PDF and one genuine saved page, both from ChatGPT. No genuine printed conversation from Claude, Gemini or any other service was available; their speaker rules are unverified.

### Synthetic tests (`tests/pdf-conversation.test.js`, 8 tests; `tests/fixtures/pdf/synthetic-chatgpt-10.pdf`)

The fixture is printed by Chromium from synthetic HTML laid out like a printed ChatGPT conversation (label column, message column, the browser's header and footer), with a ground-truth file. Checked: every marker and its order across page breaks; missing bodies, attachment cards, unprinted images and a prompt with text and an image, each told apart and kept in place; every paragraph, heading and list item; headers, footers and page numbers removed; code with indentation, tables, links; a speaker label quoted alone on a line inside a message kept as text; separate counts of markers and recovered messages; cancellation; a non-PDF refused; the pinned PDF.js and identical copies in the extension.

### Browser tests

- `tests/e2e/companion.e2e.js`: 45 checks, all passing (updated for "Import Conversation").
- `tests/e2e/companion-import.e2e.js`: 58 checks, all passing.
- `tests/e2e/research-pdf-import.e2e.js` (new, **the Lab without the extension**): 11 checks, all passing — PDF offered, read locally, preview with separate counts, speakers correctable, one-confirmation import, page provenance, gaps in place, valid partial record, the original PDF kept and returned byte for byte, no network request, no page error.

### PDF import benchmark (`tools/benchmark-pdf-import.mjs`)

Measured on 16 December 2026 in the Companion (unpacked), **headless Chromium 158.0.8127.88 on Linux, a cloud container with 4 vCPUs (Intel Xeon, 2.3 GHz) and 16 GB of memory — not a laptop**, one run each. Synthetic PDFs, each checked turn by turn against its ground truth. "Preview" is from choosing the file to the preview (PDF.js extraction in its worker plus reconstruction); "import" is from the click to the imported session. Memory is the resident memory of all browser processes (the browser alone uses about 940 MB in this environment; the increase is what the import added). The main-thread pause is the longest delay of a 50 ms timer in the panel.

| Pages | Target | Preview | Import | Peak memory (increase) | Longest pause | Stored session | Turn sequence | Paragraphs | Code blocks | Tables | Links |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 10 | < 1 s | 0.21 s | 9 ms | 993 MB (+52) | 2 ms | 0.03 MB | exact (28) | 52/52 | 2/2 | 2/2 | 2/2 |
| 28 (genuine) | < 3 s | 0.48 s | 16 ms | 1,015 MB (+80) | 3 ms | 0.08 MB | verified by hand | see above | — | 2/2 | 15 |
| 50 | < 5 s | 0.40 s | 19 ms | 1,019 MB (+81) | 22 ms | 0.17 MB | exact (148) | 262/262 | 12/12 | 12/12 | 12/12 |
| 100 | < 10 s | 0.61 s | 25 ms | 1,045 MB (+105) | 33 ms | 0.34 MB | exact (302) | 531/531 | 25/25 | 25/25 | 25/25 |
| 250 | < 25 s | 1.24 s | 56 ms | 1,066 MB (+122) | 119 ms | 0.86 MB | exact (756) | 1,325/1,325 | 63/63 | 63/63 | 63/63 |
| 500 | < 60 s | 2.09 s | 96 ms | 1,081 MB (+144) | 167 ms | 1.71 MB | exact (1,510) | 2,651/2,651 | 126/126 | 126/126 | 126/126 |

Every target was met in this environment; a laptop, another browser or a PDF with images may differ. In the Lab (without the extension): 28 genuine pages 0.51 s to the preview and 61 ms to import; 500 synthetic pages 2.17 s and 1.54 s, longest pause 2 ms while reading. Stored size excludes the original PDF, which is kept only on request (its own size again).

Earlier runs of the benchmark found four defects, all fixed and now covered: an image box printed at the top of the next page was missed; repeated lines were mistaken for running headers; a page break added a blank line inside code; a table cell continued across a page break was attached to the repeated header row.

**Not tested:** a real laptop; Chrome on Windows; PDFs printed by other browsers; scanned PDFs; PDFs with many images; genuine PDFs from services other than ChatGPT; printing a shared page instead of the private page (PDF-IMPORT.md, section 2).

## Automated, in CI (`node --test`)

`tests/companion.test.js`, **29 tests, all passing**:
- sessions: identifiers in the Lab's format; turns numbered and linked; duplicates refused; pause and close block additions; edited prompts and regenerated responses kept as branches;
- a whole pasted conversation read with the Lab's transcript reader; pasting it again adds nothing;
- **Import Entire Conversation (0.2.0):** a 10-interaction copy with "You said:" / "ChatGPT said:" labels; a repeated question kept as asked; the strongest tier of speaker labels used, and a heading such as "## Answer:" kept inside a response; text before the first speaker and same-speaker turns flagged, not discarded; corrections (mark, merge, leave out) change only the flagged section; version indicators ("2/2") noted; **1,000 interactions, over 4 million characters, read in under 3 seconds**, every turn kept, and the record valid;
- **saved conversation files (0.3.0):** Markdown with heading and bold labels, with a shared link written in it kept and identified; a plain-text file of more than 3 million characters in one response (no length limit); a file without labels flagged, not discarded; unsupported types refused; MHTML decoded from quoted-printable and base64, with its saved address; links described (shared link or private page, service), never opened, and anything but http(s) refused; the record states the access method, keeps the link as provenance (`metadata.shared_link`, not opened) and validates; a link can be redacted, and shared links are suggested for redaction;
- an official export (synthetic, ChatGPT format): the service's timestamps and model (`provider_recorded`), a regenerated branch, the active path, `record_type: provider_export`;
- claims kept with their turn; developments from a fixed list (no "verified"); researcher-reported;
- redaction applied only when accepted; the session unchanged;
- **every record passes the Lab's own `validateRecord`**;
- transfer files: 1.0 for one session, 1.1 with `records[]` for several; read by the extension and by the Lab; newer major versions refused; exported events never speak of "recording";
- the extension's `protocol.js` is byte-identical to the Lab's;
- the INACTIVE snapshot-merge logic (kept for a provider's written permission) still works, is loaded by no extension page, and is excluded from the package;
- the manifest: MV3, exactly four permissions, no host permissions or content scripts, private windows not allowed, transfers limited to the Lab, no `eval`, remote scripts or network requests;
- the Lab reads Companion files in Research Mode and Teaching Mode.

Whole suite: **291 tests, 291 passing** (0.4.2).

## Package verification (`tools/verify-extension-package.mjs`)

On `dist/spl-research-companion-0.2.0-store.zip`, `-unpacked.zip` and the plain test build: all checks pass (see PUBLICATION-CHECKLIST.md). 66 files: the extension's own pages, scripts, styles, icons and the Lab's fonts (SIL OFL). No third-party code.

## Browser integration (`tests/e2e/companion.e2e.js`)

**45 checks, all passing:**
- consent before use; the explanation opens on install;
- the open-session indicator in the panel and on the toolbar (OPEN; "II" while paused), worded so as not to suggest automatic recording;
- adding by pasting, refusing duplicates, a regenerated response as a branch, counts; pause blocks additions;
- a selection waits until the researcher adds it (the context menu's path; the native menu itself cannot be clicked by the test tool);
- a claim marked from a selected passage, with a development; redaction accepted; export refused before approval;
- the exported file: versioned, valid for the Lab, without the redacted term, with the claim, with no inferred model;
- transfer into the Lab, with review first; the one-time code removed and not reusable; other pages cannot reach the Companion; the same record is not added twice;
- after a browser restart: turns kept, the session paused, the interruption recorded;
- **import from an official export**: every conversation listed and nothing imported before selection; local search in titles and messages; only the selected conversation imported, with the service's model and a branch, accepted by the Lab;
- the three ways in, in order (Import Entire Conversation, Import Official Data Export, Add Individual Turns); a pasted whole conversation, previewed and imported with one confirmation;
- **several selected sessions** exported as one file (format 1.1), each record accepted by the Lab, and transferred together and added after review;
- backup, delete all, restore;
- axe-core (WCAG 2.0, 2.1, 2.2, A and AA): no violations on the consent screen and the session panel; no page errors.

## Browser integration: imports (`tests/e2e/companion-import.e2e.js`, 0.2.0)

**58 checks, all passing.** Synthetic formatted copies (HTML on the clipboard, with speaker markers, headings, a link, a list, a Python code block, a KaTeX formula and a table in every response) are pasted with a real paste event:
- **10, 100, 500 and 1,000 interactions:** previewed with every prompt and response, the service identified from the markers, nothing flagged, the destination project shown; **imported with one click and no other confirmation**, every turn in order; wording, links, headings, lists, code with indentation, TeX and tables kept; the record valid, with no timestamps or model invented, and the original paste kept;
- the same conversation pasted again: refused, nothing added;
- plain text with "User:" / "Assistant:" labels; a repeated question kept; a declared service recorded as `researcher_reported`, to be confirmed;
- text before the first speaker flagged, not discarded; a correction changes only that section; a section left out stays in the original paste, which can be compared in the panel; a copy with no labels imports nothing by itself, says why and points to the official export, and can still be marked by hand;
- a teaching activity: one paste, one session, then redaction by the student before export;
- the Lab: a pasted conversation added to **a new project created during the import**; the second time, that project is preselected and the conversation recognised as already there;
- the official export, 35 conversations: Select all, Deselect all; **Import all** asks once, with the warning; **Cancel** stops between batches of 10, and what was imported is complete; importing again **resumes**, with every conversation once and none twice; each keeps the service's timestamps, in the chosen project;
- **saved files (0.3.0):** a saved page ("Webpage, Complete", synthetic) with a script, a stylesheet, an image and a frame from another site, and a menu of other chats: read from its markers, the saved address offered as a shared link, the page title used; every turn imported with formatting and the menu left out; the record keeps the link as provenance and validates; **the script did not run and none of the external resources was requested**; a page with text labels read without its header and side panel; a page saved without its conversation explained; MHTML read with its address; an invalid link refused; the link left out; a Markdown file with the service identified from its labels; the same file refused twice;
- axe-core: no violations on the preview with sections to check; no page errors.

Measured in headless Chromium on a Linux container (one run; import times include the test's own polling of the database, so they are upper bounds):

| Interactions | Characters pasted | Preview | Import |
|---|---|---|---|
| 10 | 0.01 million | 38 ms | under 0.1 s |
| 100 | 0.07 million | 47 ms | about 2 s |
| 500 | 0.34 million | 188 ms | about 1.6 s |
| 1,000 | 0.67 million | 462 ms | about 2.4 s |

Storage: the 1,000-interaction session, its original paste and the other test sessions were stored in the extension's IndexedDB without error. Browser storage limits depend on the device's free disk space; they were not exhausted here.

The Lab's own browser checks on the branch: research-storage (30), research-navigation (24), research-accessibility (no violations).

## Not independently tested
- **Genuine saved pages and shared links.** No real saved page, MHTML file or shared conversation from any service was available; the saved-file tests use synthetic files that imitate the structures listed in SHARED-LINKS.md. Whether saved pages keep speaker roles better than copies, per service, is **not established** until tested with the author's own conversations (ACCEPTANCE-TEST.md, part 3b).
- **Real copies from ChatGPT, Claude, Gemini or any other service.** No account and no authorised real conversation was available in this environment, and the services' pages are not read automatically. Every paste test uses synthetic copies that imitate the structures the reader looks for (COMPATIBILITY.md). Whether a service's copy is separated correctly today is **not established** until a researcher tests it with their own conversation (ACCEPTANCE-TEST.md, part 3).

- **Real ChatGPT and Claude exports.** The readers are the Lab's, tested with synthetic files in the documented formats; a real export should be tried before publication (GUIDES.md, workflow B).
- **Live AI services**: deliberate capture does not depend on any service's page, but was not exercised on the live sites.
- **The native context menu**, Chrome on Windows and macOS, screen readers (NVDA, VoiceOver) and a person using the panel by keyboard alone.
- **Very large exports** (thousands of conversations): the list shows the first 200 matches; reading a very large export takes memory in the panel.
