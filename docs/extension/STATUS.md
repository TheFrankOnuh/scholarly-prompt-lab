# Research Companion: implementation status

**Branch:** `feature/research-companion` (built on `consolidation/audit`). Not merged, not published, not submitted. **Version:** 0.4.2 (release candidate).
**Updated:** 16 December 2026.

## Approved direction (author, 15 December 2026)

Compliant capture only: deliberate capture (selection, pasting a turn or a whole conversation) and import from official exports.

**0.4.2 (author's request, 17 December 2026):** release preparation. Supplementing from another copy discontinued (kept on the branch `archive/supplementary-import-0.4.1`); 0.4.1 sessions readable, with a safe removal of supplementary messages; incomplete imports reported with the choice of a partial record or a separate source; a simpler import screen. No new features.

**0.4.1 (author's request, 17 December 2026):** conversation repair, supplementary copies with deterministic alignment, accurate per-message provenance, navigation, and researcher-declared content origins (REPAIR.md). PDF import, paste and official exports retained; no shared-link retrieval.

**0.4.0 (author's request, 16 December 2026):** PDF conversation import in the Companion and the Lab, the saved-page correction from a genuine ChatGPT page, partial records with gaps, one drop-in importer (PDF-IMPORT.md). **Not production-ready:** verified with one genuine ChatGPT PDF and page only.

**0.3.0 (author's request, 16 December 2026):** Import from Shared Link investigated: not permitted by any provider, not implemented (SHARED-LINKS.md). Import Saved Conversation File (HTML, MHTML, TXT, Markdown) and an optional link kept as provenance, implemented instead.

**0.2.0 (author's request, 16 December 2026):** Import Entire Conversation as the main way in, bulk import from official exports, project choice in the Lab. See CHANGELOG.md. No automatic extraction from AI websites. The inactive automatic-capture logic is kept for the future, outside the package, in case a provider gives written permission.

## Completed

| Requirement | Status | Where |
|---|---|---|
| **Import Entire Conversation**: paste once, automatic role separation, preview (title, service, totals, uncertainties, destination), one confirmation, 10 to 1,000 interactions | Done; synthetic copies only | `paste-reader.js`, `sidepanel.js`, `background.js` (`importPasted`), `session.fromPaste` |
| Wording, order, paragraphs, headings, links, code, tables and TeX kept; nothing summarised; no invented timestamps, models or branches | Done | `paste-reader.toMarkdown`, `record.js` |
| Ambiguous sections flagged, never discarded; corrections for flagged sections only; original paste kept locally for comparison; the same paste refused twice | Done | `sidepanel.js` (*Sections to check*, *Compare with the original paste*) |
| Bulk export import: Select all, Deselect all, Import selected, Import all with one confirmation and a warning; search; batches with progress and Cancel; no duplicates; resume | Done | `sidepanel.js` (`showExport`), `background.js` (`importConversations`) |
| Project chosen during the import in the Lab (existing or new); duplicates checked in the chosen project; nothing overwritten | Done | `conversations.js` (`projectPicker`, `saveInto`) |
| Side panel order: Import Entire Conversation, Import Official Data Export, Add Individual Turns | Done | `sidepanel.js` |
| Import Saved Conversation File: HTML, MHTML, TXT, Markdown, read as inert data; link as provenance only | Done; synthetic files only | `paste-reader.fromFile`, `sidepanel.js`, `record.js` (`metadata.shared_link`) |
| Conversation repair, provenance line, navigation, content origins (0.4.1); supplementary copies discontinued (0.4.2) | Done; synthetic tests and the genuine PDF | `repair.js`, `sidepanel.js`, `record.js`; Lab `conversations.js`, `protocol.js`, `teaching-analysis.js` |
| PDF conversation import (Companion and Lab), page provenance, gaps for missing messages, optional original PDF | Done; one genuine ChatGPT PDF and synthetic 10–500 pages | `pdf-conversation.js`, `vendor/pdfjs/`, `sidepanel.js`, `conversations.js` (`reviewPdf`) |
| Saved-page markers of ChatGPT (December 2026) and incomplete pages | Corrected with the genuine page | `paste-reader.js` |
| Import from Shared Link | **Not implemented**: no provider permits programmatic retrieval | SHARED-LINKS.md |
| Real copies and saved pages from ChatGPT, Claude, Gemini | **Not tested here** (no accounts or authorised samples); for the author's acceptance test, part 3 | COMPATIBILITY.md, ACCEPTANCE-TEST.md |
| Import of official ChatGPT and Claude exports; local search; selection of one or several conversations; association with a project | Done; only the selected conversations are kept | `sidepanel.js` (import), `background.js` (`importConversations`) |
| Timestamps, branches, edited prompts, regenerated responses, model metadata from exports | Kept as the export gives them (ChatGPT: models and branches; Claude: branches where linked, otherwise the order as listed, which is flagged) | `session.fromExport`, Lab's `readProviderExport` |
| Gemini export | Investigated, not implemented (no authentic sample; Google documents no conversation export) | COMPATIBILITY.md |
| Pasting a whole conversation; manual selection | Kept | GUIDES.md |
| Terminology | "Open a session", "Session open: you add each turn", OPEN badge, "Close session"; exported events `session_opened` and so on; the two ways in are visibly separate | `sidepanel.js`, `welcome.html`, `record.js` |
| Several sessions exported or transferred together | Done (format 1.1) | `record.transferFiles`, Lab `reviewBundle` |
| Package verification | `tools/verify-extension-package.mjs`: no host permissions of any kind, no content scripts, no inactive or third-party code, no remote or dynamic code | TESTING.md |
| Store listing, screenshots, privacy policy, documentation | Updated to the implemented capabilities | PUBLICATION-CHECKLIST.md, `store/`, PRIVACY.md |
| Windows installation and an end-to-end workflow with ChatGPT and Claude | Written | GUIDES.md |
| Submission guide; hosting | Written; GitHub Pages is sufficient | SUBMISSION-GUIDE.md, HOSTING.md |
| Provider requests (OpenAI, Anthropic) | Drafted, **not sent** | provider-requests/ |
| Regression | 278 unit tests; browser checks 45 (Companion), 58 (imports and saved files), 11 (PDF in the Lab), 30, 24 and accessibility (Lab), teaching workflow, offline and accessibility | TESTING.md |

## Packages (in `dist/`, not committed)

| File | Use |
|---|---|
| `spl-research-companion-0.4.2-store.zip` | The package to submit (transfers only to the published Lab). SHA-256 `7fc2a316a36132ea1910dc2ee1e9615d5b699b69c4bfd13ea35fca778d1bb88b` |
| `spl-research-companion-0.4.2-unpacked.zip` | One folder to extract and load unpacked for testing on Windows (also allows a Lab served on localhost). SHA-256 `536d3fb2ce014af8107732a7d07929de3b7f142d64e52c8a88598c6c9b1c091c`. **Also committed on this branch** at `downloads/`, for direct download (GUIDES.md); remove it before any merge. |
| `spl-research-companion-0.4.2.zip` | The same test build without the folder level. SHA-256 `4c9fd702c129772d45ef8297f461b77f8a788833a06c63b0440abdf9fdb09b1a` |

## Limits

- Exports are read with the Lab's readers, tested on synthetic files in the documented formats; try a real export before publication.
- Pasted whole conversations need speaker markers or labels in the copy. Whether each service's copy has them is not established with real copies (COMPATIBILITY.md); unlabelled sections are flagged for the researcher.
- A copy holds only the version of each turn on screen, and no timestamps or model.
- Times of deliberately added turns are when they were added; times of imported turns are the service's.
- Not tested: Chrome on Windows and macOS, the native context menu, screen readers.

## Decisions for the author

1. **Test 0.4.2** with real PDFs, saved pages and copies (ACCEPTANCE-TEST.md, parts 3, 3b and 3c), including Claude and Gemini, then **approve the final package**: `dist/spl-research-companion-0.4.2-store.zip`, SHA-256 `7fc2a316a36132ea1910dc2ee1e9615d5b699b69c4bfd13ea35fca778d1bb88b` (the build is reproducible: the same sources give the same hash).
2. **Merge** `feature/research-companion` into `main` (after removing `downloads/`): this deploys the Lab's import of Companion files and direct transfer, and publishes the privacy policy at its URL.
3. **Submit** to the Chrome Web Store (SUBMISSION-GUIDE.md), after registering (one-time fee).
4. **Send or not** the provider requests (provider-requests/), after filling in your details.
5. **Release:** a GitHub release and Zenodo archive (docs/consolidation/RELEASE-RECONCILIATION.md).
