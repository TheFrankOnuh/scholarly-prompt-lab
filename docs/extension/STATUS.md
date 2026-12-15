# Research Companion: implementation status

**Branch:** `feature/research-companion` (built on `consolidation/audit`). Not merged, not published, not submitted. **Version:** 0.1.0.
**Updated:** 15 December 2026.

## Completed

| Requirement (section of the brief) | Status | Where |
|---|---|---|
| 5. Repository architecture, MV3, versioning | Done | `extension/`; ARCHITECTURE.md; transfer format 1.0; record schema 0.2 |
| 6. Platforms | **Changed, on the author's instruction to distinguish user-authorised recording from automated extraction**: three compliant ways to record (selection or paste; a whole conversation copied by the researcher; the service's own data export) work for every service. Automatic adapters are not built: each provider whose terms could be verified prohibits software extraction of its content; Microsoft and xAI could not be verified | COMPATIBILITY.md |
| 7. Recording | Done for deliberate capture: prompts, responses, edits and regenerations as branches, page address and title, times of addition, annotations, interruptions; no duplicates; nothing inferred; nothing unsent | `session.js`, tests |
| 7. Streaming, reload and branch handling from pages | Logic done and tested (`session.merge`); not connected to any page | COMPATIBILITY.md |
| 8. Side panel | Done: start, pause, resume, stop, project, review, counts, claims, annotation, redaction, export, transfer, open the Lab; indicator; scope | `sidepanel.*` |
| 9. Sessions, persistence, recovery | Done: several sessions; IndexedDB; restart pauses and records it; backup and restore that never overwrite | `background.js`, `db.js` |
| 10. Integration with Research Mode | Done: transfer with review and acknowledgement; file import; duplicate detection; Claim History, Methods Report and the other analyses through the existing record | INTEGRATION.md |
| 11. Integration with Teaching Mode | Done: teaching purpose, activity and student identifiers; students submit the file themselves; no instructor access | INTEGRATION.md, GUIDES.md |
| 12. Claim marking | Done: from a selected passage; researcher-recorded developments; no verdicts; no paid services | `session.js` |
| 13. Privacy and consent | Done: off by default; consent first; no host permissions; private windows not allowed; delete and redact; privacy policy | PRIVACY.md, THREAT-MODEL.md |
| 14. Analytics | Done: GoatCounter audited; opt-in feature counts with no content; the store's statistics after publication | ANALYTICS.md |
| 15. Tests | Done, with the gaps listed | TESTING.md |
| 16. Store preparation | Done, not submitted: package, icons, screenshots, promotional images, listing text, privacy answers, permission justifications, guides, version history, support links, packaging | PUBLICATION-CHECKLIST.md, `docs/extension/store/` |
| 18. Research validation documentation | Done | VALIDATION.md |

## Outstanding

- Live testing in Chrome on Windows and macOS, with a screen reader, and a manual pass of the native context menu.
- French and Spanish versions of the panel (the Lab's other strings are translated; the Companion is in English).
- Encryption at rest, if wanted (THREAT-MODEL.md, item 5).
- Merging, so that the privacy policy URL and the Lab's transfer support are live (decision 2).

## Technical limits

- Selected text is taken as the browser gives it: formatting, mathematics, images, attachments and tool calls are not captured.
- Times are when a turn was added, not the service's own.
- The panel lists every turn, so very long sessions may be slow to display.

## Decisions requiring the author's approval

1. **Automatic adapters** (COMPATIBILITY.md): none can be built within the verified terms. To go further, ask a provider for written permission; Microsoft's and xAI's terms need checking by a person, because their sites refuse automated requests.
2. **Merging** `consolidation/audit`, then `feature/research-companion`, into `main`. This deploys Lab 1.12.0 with transfer support.
3. **Chrome Web Store:** register the developer account (a one-time fee; the amount is shown in the dashboard), then submit `dist/spl-research-companion-0.1.0-store.zip` with the prepared listing.
4. **GoatCounter dashboard:** confirm it is private. Decide whether to keep the opt-in feature counts.
5. **Name:** "Scholarly Prompt Lab — Research Companion" is used everywhere. The Chrome Web Store may ask for shorter names; the manifest's short name is "SPL Companion".
