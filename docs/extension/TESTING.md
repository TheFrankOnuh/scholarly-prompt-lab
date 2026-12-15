# Testing: SPL Research Companion 0.1.0

Run on 15 December 2026, on the branch `feature/research-companion`, in Chromium (headless, Linux). All test conversations are synthetic and labelled as such. No genuine research conversation appears in any fixture, log or screenshot.

## Automated, in CI (`node --test`)

`tests/companion.test.js`, 14 tests, all passing:
- a whole pasted conversation read with SPL's transcript reader; pasting it again adds nothing; valid record;
- a session from a synthetic data export: the service's timestamps and model (`provider_recorded`), a regenerated branch, the active path, `record_type: provider_export`; valid record;
- the extension's `protocol.js` is byte-identical to the Lab's;
- session identifiers in the Lab's format; turns numbered and linked; duplicates refused;
- pause and stop block additions; the events and the pause gap are recorded;
- edited prompts and regenerated responses kept as branches beside the originals;
- page snapshots (for adapters, if approved): no duplicates on reload, streaming not recorded, interrupted responses recovered with the partial text kept, revisions kept, no following into another conversation, turns before the start left out;
- claims kept with their turn; developments only from a fixed list (no "verified"); recorded as researcher-reported;
- redaction applied only when accepted; the export redacted, the session unchanged;
- **every record passes the Lab's own `validateRecord`**, including branches, pauses, claims and annotations, and an empty session; the model is never inferred; a declared model needs confirmation;
- the transfer file is versioned and read back; newer major versions and foreign formats are refused;
- the package: MV3, exactly four permissions, no host permissions or content scripts, private windows not allowed, `externally_connectable` limited to the Lab, no `eval`, no remote scripts, no network requests;
- the Lab reads Companion files in Research Mode and Teaching Mode, and refuses a newer format.

Whole suite: **255 tests, 255 passing** (the 240 of the consolidation branch, these 11, and 1 test of the opt-in feature counts).

## Browser integration (`tests/e2e/companion.e2e.js`; needs Playwright and a local server)

**39 checks, all passing** (including a session from a synthetic data export file, and a pasted whole conversation previewed and then added):
- the explanation opens on install; nothing can start before consent;
- the recording indicator in the panel (red bar) and on the toolbar (REC; "II" while paused);
- capture by pasting; duplicates refused; a regenerated response kept as a branch; counts;
- pause blocks additions; resume;
- a selection waits until the researcher adds it (the context menu's path; the native menu itself cannot be clicked by the test tool);
- a claim marked from a selected passage, and a development recorded;
- redaction suggested and accepted; export refused before approval;
- the exported file is versioned, valid for the Lab's validator, without the redacted term, with the claim and its development, and without an inferred model;
- **transfer into the Lab**: the one-time code is removed from the address, the record is shown for review, added to the project, and the transfer acknowledged and recorded in the Companion; a replayed or invented code gets nothing; other pages cannot reach the Companion; the same record imported again is recognised and not added twice;
- **browser restart while recording**: every turn kept, recording paused, interruption recorded;
- backup, delete all, restore;
- **axe-core (WCAG 2.0, 2.1, 2.2, A and AA): no violations** on the consent screen and on the session panel; no page errors.

The Lab's own browser checks on the same branch: `research-navigation` (24 checks), `research-storage` (30), `research-accessibility` (no violations), and the Teaching Mode checks of the consolidation.

## Not independently tested

- **Live AI services.** Capture is deliberate (selection or paste), so it does not depend on any service's page. It was not exercised on the live services, because that needs accounts.
- **The native context menu** (the test tool cannot click it). The code path after the click was tested through the stored selection.
- **Chrome on Windows and macOS**, a screen reader (NVDA, VoiceOver), and keyboard-only use of the panel by a person.
- **Very large sessions** (thousands of turns): the storage is IndexedDB, and the panel lists every turn, which may become slow.
- **The store package** loaded unpacked: the store build differs from the tested build only by removing the localhost addresses (`tools/package-extension.mjs --store`).

## How to run

```bash
node --test tests/companion.test.js
```

```bash
python3 -m http.server 8765
```

```bash
node tests/e2e/companion.e2e.js
```
