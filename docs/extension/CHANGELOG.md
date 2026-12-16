# Research Companion: version history

## 0.3.0 (prepared for review, not published)

- **Import Saved Conversation File**, under Import Entire Conversation: HTML ("Webpage, Complete"), MHTML ("Webpage, Single File"), plain text and Markdown files saved by the researcher. Read on the device as inert data: scripts never run, nothing the file refers to is loaded. Menus and side panels of a saved page are left out; the rest is read as a paste is (speaker markers, then labels), with the same preview, flags, corrections, duplicate refusal and local copy for comparison. No length limit beyond 20,000 turns per import.
- **Link to the conversation (optional)**: kept in the record as provenance (`metadata.shared_link`), described as a public shared link or a private conversation page, taken from the saved file where it records one. Never opened, never sent anywhere.
- **Import from Shared Link investigated and not implemented**: no provider permits or offers programmatic retrieval of shared conversations (SHARED-LINKS.md).
- Records of pasted or saved conversations state the access method accordingly.


## 0.2.0 (prepared for review, not published)

- **Import Entire Conversation**, now the main way in and the first in the panel: copy a whole conversation, paste it once, check the preview (title, service, prompt and response totals, sections to check, destination project), and import every turn with one confirmation. Tested with synthetic copies of 10, 100, 500 and 1,000 interactions.
- New paste reader (`src/shared/paste-reader.js`), on the device only: speaker markers in a formatted copy, then speaker labels in the text. Keeps wording, order, paragraphs, headings, lists, links, code (with indentation), tables, and TeX where the copy holds it. Never summarises, never invents timestamps, models or branches.
- Uncertain sections are kept and flagged, never discarded; the researcher marks, merges or leaves out only those. The original paste is kept locally for comparison. The same paste is refused a second time.
- **Official data export:** Select all, Deselect all, Import selected conversations, Import all conversations (one confirmation, with a warning about unrelated or sensitive conversations); batches with progress and Cancel; conversations already imported are never added twice, so importing again resumes.
- Purpose, project and teaching activity are chosen once, above the three ways in, and kept.
- **Add Individual Turns** is the third way in. The earlier "Paste a whole conversation" inside an open session is replaced by Import Entire Conversation.
- Long sessions show their turns 25 at a time.
- Scholarly Prompt Lab: Companion records and transfers can be added to an existing project or a new one, chosen during the import; duplicates are checked in the chosen project.
- Package verifier reads the unpacked test build. No new permissions, no host permissions, no dependencies.


## 0.1.0 (prepared for review, not published)

- First version. Manifest V3, Chrome 116 or later; side panel; four permissions; no host permissions; nothing captured automatically.
- **Document as you go:** open a session and add each turn yourself: selected text from the right-click menu, a pasted turn, or a whole pasted conversation (read with the Lab's transcript reader, confirmed in a preview).
- **Import from an official export:** ChatGPT and Claude export files (ZIP or JSON), searched locally; only the conversations selected are kept, with the service's timestamps, models and branches.
- Sessions with open, pause, resume and close; OPEN indicator; a restart pauses an open session and records it; backup and restore.
- Claim marking with researcher-recorded developments; annotations; declared model; redaction.
- Review and approval; export as `spl-companion-transfer` (1.0 for one session, 1.1 for several), or as a Research Session Record alone; direct transfer of one or several sessions to Scholarly Prompt Lab.
- Research and teaching purposes. Private windows not allowed.
- The Lab's `protocol.js` is shared (`tools/sync-extension-shared.mjs`). The inactive page-snapshot merge is kept outside the package (`src/inactive/`).
