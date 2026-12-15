# Privacy threat model: SPL Research Companion 0.1.0

**Assets:** research conversations (possibly containing personal data, unpublished findings or third parties' words), annotations and claims, teaching identifiers.
**Principle:** local-first. Data leaves the browser only by an explicit export or an approved, researcher-initiated transfer.

| # | Threat | Mitigation in 0.1.0 | Residual risk |
|---|---|---|---|
| 1 | Recording more than intended (other tabs, other conversations, unsent text, keystrokes) | No content scripts and no host permissions. Only text the researcher selects and adds, or pastes, is recorded. A clearly marked open-session state; pause and close. | The researcher may add text by mistake: Remove turn (the removal is recorded). |
| 2 | Covert recording, for example by an instructor of a student | No remote control, no server, no instructor channel. Consent screen. The open-session state is shown on the toolbar (OPEN) and in the panel. Each addition needs the user's own action. | Someone with physical access to a profile could install the extension: an operating-system matter. |
| 3 | Another website collecting sessions | `externally_connectable` allows only the Lab's address (the store build). The service worker checks the sender's origin, requires a one-time code created by the researcher's own Transfer action, accepts it once and only within ten minutes, and sends only that approved session. | A compromised copy of the Lab's own page could request a pending transfer within the window: hosting security (GitHub Pages) applies. |
| 4 | Replay of a transfer link | The code is removed from the Lab's address at once and deleted in the Companion after acknowledgement. An unknown or expired code gets nothing. | — |
| 5 | Theft of data at rest (shared computer, malware) | No encryption. Documented in the privacy policy, the panel and the welcome page. Delete and Delete all; Backup lets the researcher keep records elsewhere. | **Accepted and disclosed.** Browser storage is readable by anyone with profile access. Encryption with a passphrase could be added (the key would then have to be managed by the researcher). |
| 6 | Sensitive data in exported files | Redaction suggestions (email addresses, telephone numbers, long numbers, links with tokens), applied only when accepted, to every export and transfer. Review and approval before export. | Names and context need human review. The panel says so. |
| 7 | Private browsing | `incognito: "not_allowed"`. | — |
| 8 | Remote code or supply chain | No remote code. CSP `script-src 'self'`. No third-party libraries in the extension. Reproducible package with a published SHA-256. | Chrome Web Store account compromise: use two-factor authentication on the publisher account. |
| 9 | Misleading records (a record taken as proof of authorship or of a model) | Every record states how it was made. Times are when a turn was added. A model is recorded only when declared, as researcher-reported and needing confirmation. Coverage is never "complete" on the Companion's word. Notes say the record does not establish authorship. | Interpretation by readers: Teaching Mode guidance. |
| 10 | Breach of AI services' terms | No automatic extraction (COMPATIBILITY.md). | Researchers remain responsible for their own use. |
| 11 | Loss of data (uninstall, profile reset, browser crash) | IndexedDB. A restart pauses the open session and records the interruption. Backup and restore that never overwrites. | Uninstalling deletes the data: the welcome page and guide recommend backups. |
