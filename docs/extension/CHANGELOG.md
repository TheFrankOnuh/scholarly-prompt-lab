# Research Companion: version history

## 0.1.0 (prepared for review, not published)

- First version. Manifest V3, Chrome 116 or later; side panel.
- Deliberate capture: selected text from the right-click menu, or pasted text. No host permissions; no page is read by the extension.
- A whole conversation copied by the researcher, read with SPL's own transcript reader and confirmed in a preview.
- A session from an AI service's own data export (ChatGPT and Claude formats, ZIP or JSON), with the service's timestamps, models and branches.
- SPL's `protocol.js` is shared with the extension (`tools/sync-extension-shared.mjs`; a test checks the copy).
- Sessions with start, pause, resume and stop; recording indicator; a restart pauses recording and records it; several sessions; backup and restore.
- Branches for edited prompts and regenerated responses; no duplicates.
- Claim marking with researcher-recorded developments; annotations; declared model; redaction.
- Review and approval; export as `spl-companion-transfer` 1.0 carrying an SPL Research Session Record (schema 0.2); direct transfer to Scholarly Prompt Lab 1.12.0 or later.
- Research and teaching purposes. Private windows not allowed.
