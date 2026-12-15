# Testing: SPL Research Companion 0.1.0

Run on 15 December 2026, on the branch `feature/research-companion`, in Chromium (headless, Linux). All test conversations and export files are synthetic and labelled as such. No genuine research conversation appears in any fixture, log or screenshot.

## Automated, in CI (`node --test`)

`tests/companion.test.js`, **16 tests, all passing**:
- sessions: identifiers in the Lab's format; turns numbered and linked; duplicates refused; pause and close block additions; edited prompts and regenerated responses kept as branches;
- a whole pasted conversation read with the Lab's transcript reader; pasting it again adds nothing;
- an official export (synthetic, ChatGPT format): the service's timestamps and model (`provider_recorded`), a regenerated branch, the active path, `record_type: provider_export`;
- claims kept with their turn; developments from a fixed list (no "verified"); researcher-reported;
- redaction applied only when accepted; the session unchanged;
- **every record passes the Lab's own `validateRecord`**;
- transfer files: 1.0 for one session, 1.1 with `records[]` for several; read by the extension and by the Lab; newer major versions refused; exported events never speak of "recording";
- the extension's `protocol.js` is byte-identical to the Lab's;
- the INACTIVE snapshot-merge logic (kept for a provider's written permission) still works, is loaded by no extension page, and is excluded from the package;
- the manifest: MV3, exactly four permissions, no host permissions or content scripts, private windows not allowed, transfers limited to the Lab, no `eval`, remote scripts or network requests;
- the Lab reads Companion files in Research Mode and Teaching Mode.

Whole suite: **257 tests, 257 passing**.

## Package verification (`tools/verify-extension-package.mjs`)

On `dist/spl-research-companion-0.1.0-store.zip`: all checks pass (see PUBLICATION-CHECKLIST.md). 65 files: the extension's own pages, scripts, styles, icons and the Lab's fonts (SIL OFL). No third-party code.

## Browser integration (`tests/e2e/companion.e2e.js`)

**44 checks, all passing:**
- consent before use; the explanation opens on install;
- the open-session indicator in the panel and on the toolbar (OPEN; "II" while paused), worded so as not to suggest automatic recording;
- adding by pasting, refusing duplicates, a regenerated response as a branch, counts; pause blocks additions;
- a selection waits until the researcher adds it (the context menu's path; the native menu itself cannot be clicked by the test tool);
- a claim marked from a selected passage, with a development; redaction accepted; export refused before approval;
- the exported file: versioned, valid for the Lab, without the redacted term, with the claim, with no inferred model;
- transfer into the Lab, with review first; the one-time code removed and not reusable; other pages cannot reach the Companion; the same record is not added twice;
- after a browser restart: turns kept, the session paused, the interruption recorded;
- **import from an official export**: every conversation listed and nothing imported before selection; local search in titles and messages; only the selected conversation imported, with the service's model and a branch, accepted by the Lab;
- a pasted whole conversation, previewed and added only on confirmation;
- **several selected sessions** exported as one file (format 1.1), each record accepted by the Lab, and transferred together and added after review;
- backup, delete all, restore;
- axe-core (WCAG 2.0, 2.1, 2.2, A and AA): no violations on the consent screen and the session panel; no page errors.

The Lab's own browser checks on the branch: research-storage (30), research-navigation (24), research-accessibility (no violations).

## Not independently tested

- **Real ChatGPT and Claude exports.** The readers are the Lab's, tested with synthetic files in the documented formats; a real export should be tried before publication (GUIDES.md, workflow B).
- **Live AI services**: deliberate capture does not depend on any service's page, but was not exercised on the live sites.
- **The native context menu**, Chrome on Windows and macOS, screen readers (NVDA, VoiceOver) and a person using the panel by keyboard alone.
- **Very large exports** (thousands of conversations): the list shows the first 200 matches; reading a very large export takes memory in the panel.
