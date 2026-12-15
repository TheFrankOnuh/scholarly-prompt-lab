# Research Companion: version history

## 0.1.0 (prepared for review, not published)

- First version. Manifest V3, Chrome 116 or later; side panel; four permissions; no host permissions; nothing captured automatically.
- **Document as you go:** open a session and add each turn yourself: selected text from the right-click menu, a pasted turn, or a whole pasted conversation (read with the Lab's transcript reader, confirmed in a preview).
- **Import from an official export:** ChatGPT and Claude export files (ZIP or JSON), searched locally; only the conversations selected are kept, with the service's timestamps, models and branches.
- Sessions with open, pause, resume and close; OPEN indicator; a restart pauses an open session and records it; backup and restore.
- Claim marking with researcher-recorded developments; annotations; declared model; redaction.
- Review and approval; export as `spl-companion-transfer` (1.0 for one session, 1.1 for several), or as a Research Session Record alone; direct transfer of one or several sessions to Scholarly Prompt Lab.
- Research and teaching purposes. Private windows not allowed.
- The Lab's `protocol.js` is shared (`tools/sync-extension-shared.mjs`). The inactive page-snapshot merge is kept outside the package (`src/inactive/`).
