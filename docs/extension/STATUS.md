# Research Companion: implementation status

**Branch:** `feature/research-companion` (built on `consolidation/audit`). Not merged, not published, not submitted. **Version:** 0.1.0.
**Updated:** 15 December 2026.

## Approved direction (author, 15 December 2026)

Compliant capture only: deliberate capture (selection, pasting a turn or a whole conversation) and import from official exports. No automatic extraction from AI websites. The inactive automatic-capture logic is kept for the future, outside the package, in case a provider gives written permission.

## Completed

| Requirement | Status | Where |
|---|---|---|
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
| Regression | 257 unit tests; browser checks 44 (Companion), 30, 24 and accessibility (Lab) | TESTING.md |

## Packages (in `dist/`, not committed)

| File | Use |
|---|---|
| `spl-research-companion-0.1.0-store.zip` | The package to submit (transfers only to the published Lab) |
| `spl-research-companion-0.1.0-unpacked.zip` | One folder to extract and load unpacked for testing on Windows (also allows a Lab served on localhost) |
| `spl-research-companion-0.1.0.zip` | The same test build without the folder level |

## Limits

- Exports are read with the Lab's readers, tested on synthetic files in the documented formats; try a real export before publication.
- Pasted whole conversations need speaker labels; ChatGPT copies usually have them, Claude copies may not.
- Times of deliberately added turns are when they were added; times of imported turns are the service's.
- Not tested: Chrome on Windows and macOS, the native context menu, screen readers.

## Decisions for the author

1. **Approve the final package**: `dist/spl-research-companion-0.1.0-store.zip`, SHA-256 `e88407c894729be2af081fe59c80eaa1cc2b596da28db9f2b60473ba8ce94418` (the build is reproducible: the same sources give the same hash).
2. **Merge** `feature/research-companion` into `main`: this deploys the Lab's import of Companion files and direct transfer, and publishes the privacy policy at its URL.
3. **Submit** to the Chrome Web Store (SUBMISSION-GUIDE.md), after registering (one-time fee).
4. **Send or not** the provider requests (provider-requests/), after filling in your details.
5. **Release:** a GitHub release and Zenodo archive (docs/consolidation/RELEASE-RECONCILIATION.md).
