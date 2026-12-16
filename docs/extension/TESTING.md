# Testing: SPL Research Companion 0.3.0

Run on 16 December 2026, on the branch `feature/research-companion`, in Chromium (headless, Linux). All test conversations and export files are synthetic and labelled as such. No genuine research conversation appears in any fixture, log or screenshot.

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

Whole suite: **270 tests, 270 passing**.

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
