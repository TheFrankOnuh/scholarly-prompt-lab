# Architecture: SPL Research Companion 0.3.0

## Purpose and boundary

The Companion **documents** a human–AI interaction. Scholarly Prompt Lab **examines** it: Claim History, evidence, observations and decisions, sensitivity studies, the Methods Report, and Teaching Mode. The Companion does not analyse, score or judge anything.

## Components

```
extension/
  manifest.json            Manifest V3; Chrome 116 or later (side panel API, sidePanel.open)
  src/background.js        service worker: the only writer of sessions; context menu; badge; transfer
  src/shared/session.js    pure: sessions, deliberate capture, pasted conversations, official exports, branches, claims, annotations, pause/close
  src/shared/repair.js     pure: the conversation in order with its gaps; restoring a gap by pasting; withdrawing messages a 0.4.1 supplementary copy added; declared content origins
  src/shared/pdf-conversation.js  pure: a printed PDF → turns, with page numbers and missing messages (a copy of the Lab's file)
  vendor/pdfjs/            PDF.js 6.5.438 (legacy build), unmodified, Apache 2.0; loaded only when a PDF is chosen
  src/shared/paste-reader.js  pure: an entire pasted conversation → turns (speaker markers in a formatted copy, then text labels); flags what is uncertain
  src/shared/protocol.js   Scholarly Prompt Lab's own protocol.js (copied by tools/sync-extension-shared.mjs; a test checks the copy)
  src/shared/zip.js        opens an export ZIP in the browser
  src/inactive/            INACTIVE page-snapshot merge, kept for a provider's written permission; never loaded, never packaged
  src/shared/record.js     pure: session → SPL Research Session Record (schema 0.2) and the transfer file
  src/shared/redact.js     pure: redaction suggestions and their application
  src/shared/db.js         IndexedDB "spl-companion" in the extension's own storage
  sidepanel.html/.css/.js  the researcher's interface
  welcome.html             first-run explanation and privacy statement
  fonts/, icons/           the Lab's typefaces (SIL OFL) and icons
```

The pure modules are plain scripts, the same style as the Lab's own. They run in the extension and under Node, so `tests/companion.test.js` tests the same code the extension runs.

## Data flow

1. **Consent.** Until the researcher accepts the explanation, nothing can be recorded.
2. **Session.** The researcher opens a session in the side panel. While it is open, the toolbar shows OPEN and the panel a coloured bar: the session accepts what the researcher adds. The Companion never captures anything automatically. (Internally an open session has the status `recording`; exported records call it `session_opened`.) Alternatively, the researcher imports conversations from an official export (step 3b).
3. **Deliberate capture.** The researcher either selects text on a page and chooses *SPL Research Companion → Add selection to my session as my prompt / as the AI's response*, or pastes text into the panel. The context menu passes Chrome's `selectionText`, the page address and its title. Nothing else is read. Text selected while no session is recording waits in the panel until the researcher adds or discards it. **3a. Import Conversation (the main way in; saved files from 0.3.0, printed PDFs from 0.4.0):** a dropped or chosen PDF is read by `pdf-conversation.js` (shared with the Lab) with the bundled PDF.js in its worker, and rebuilt into turns from speaker markers and layout (PDF-IMPORT.md); the researcher may instead choose a conversation file they saved (HTML, MHTML, TXT, Markdown); `paste-reader.fromFile` reads it on the device as inert data (no script runs, nothing external is loaded) and passes it to the same preview. A link to the conversation is recorded, never opened (SHARED-LINKS.md). For a paste: the researcher pastes a whole conversation they copied into the panel's paste box. The panel reads the clipboard's HTML and plain text from that paste event only (no clipboard permission is used), and `paste-reader.js` separates the turns on the device: role markers in a formatted copy (parsed with `DOMParser`, never inserted into a page), otherwise speaker labels in the text. Uncertain sections are flagged, and only those are shown for correction. One confirmation imports every turn as a closed session (`importPasted` → `session.fromPaste`), which keeps the original paste and a fingerprint to refuse the same paste twice. **3b. Import:** or they can choose conversations from the AI service's data export, search them locally and select one or several; each selected conversation becomes a closed session, and nothing else from the file is kept: SPL's `readProviderExport` reads it, with every branch, the service's timestamps and models (`src/shared/zip.js` opens the ZIP in the browser).
4. **Session logic** (`session.js`) numbers turns, links each to the one before, refuses duplicates, and keeps edited prompts and regenerated responses as branches beside the originals.
5. **Annotation.** The researcher marks claims (from a selected passage) and records their developments, adds annotations, declares the model if they know it, and redacts terms.
6. **Approval.** Any change withdraws approval. Export and transfer need approval.
7. **Export.** A file `*.spl-companion.json` (format `spl-companion-transfer` 1.0) wraps an SPL Research Session Record (schema 0.2).
8. **Transfer.** The service worker creates a one-time code valid for ten minutes, and opens the Lab with its extension identifier and the code. The Lab's page asks the Companion through `chrome.runtime.sendMessage`, which `externally_connectable` allows only for the Lab's address (and, in test builds, localhost). It receives the record, shows it for review, adds it only if the researcher chooses, and acknowledges. The Companion records the transfer and forgets the code. A replayed or invented code gets nothing.

## Versioning and interoperability

| Item | Version | Rule |
|---|---|---|
| Extension | 0.3.0 (`manifest.json`) | Semantic versioning |
| Session format inside the extension | 1 (`session.SCHEMA`) | Migrations in the service worker when it changes |
| Transfer file | `spl-companion-transfer` 1.0 (one session) and 1.1 (several sessions: `records[]`) | The Lab reads major version 1 and refuses a newer major version with a clear message |
| Research Session Record | schema 0.2 | Read by the Lab's existing `validateRecord` and `fromRecord` (Lab 1.8.0 and later); 1.12.0 and later also read the transfer wrapper |
| Backup | `spl-companion-backup` 1.0 | Restore never overwrites a session that already exists |

**Minimum Lab version** for direct transfer and wrapper import: **1.12.0** (branch `feature/research-companion`). Earlier Labs can import the record inside the file if it is extracted, because it is a standard Research Session Record.

## Storage

- Sessions are kept in IndexedDB in the extension's origin (`chrome-extension://<id>`). This is separate from the Lab's own storage at `github.io`. Neither can read the other: data moves between them only by transfer or by file.
- `chrome.storage.local` holds the consent, the open session, a waiting selection and a pending transfer code. `chrome.storage.session` holds a marker used to detect a browser restart.
- Storage is not encrypted (see THREAT-MODEL.md).

## Why there are no host permissions

Reading pages would need host permissions or content scripts. It would also conflict with the terms of several AI services (COMPATIBILITY.md). The context menu with `activeTab` gives the selected text, and the page's address and title, only at the moment the researcher chooses to add it.
