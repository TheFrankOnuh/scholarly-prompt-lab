# Consolidation: implementation status

**Branch:** `consolidation/audit` (version 1.12.0, not merged, not deployed, not released).
**Approved by the author:** audit sections 3, 5, 6, 8 and 10, on 15 December 2026.
**Updated:** 15 December 2026.

## Completed

| Approved item | Where | Evidence |
|---|---|---|
| §8.1 Storage warning: immediate, recoverable, clears on success | `app.js`, `index.html`, `storage.js` | `tests/e2e/research-storage.e2e.js` (warning appears on a failed save, Try again saves, warning goes, work not lost) |
| §8.2 Research Mode storage in IndexedDB; copy, check, switch; originals kept; backup before freeing; fallback | `storage.js`, `projects.js`, `docs/storage.md` | `tests/storage.test.js` (14 tests), browser checks for the move, interruption, exhaustion, recovery, two tabs, no IndexedDB |
| §8.2 Backup and recovery | Manage projects: Back up all projects, Restore (three formats, beside existing), Free the old storage | Unit and browser tests |
| §8.1 Storage isolation across GitHub Pages | `docs/storage.md` | See "Limits" below |
| §3 Conference references removed; Teaching Demonstration; migration of stored demonstrations; neutral referral example | `teaching-library.js`, `teaching.js`, `teaching-legacy.js`, docs, tests, screenshots, `counter.js` | `tests/teaching-legacy.test.js`; `tools/check-identity.mjs` (in CI) passes on all 119 tracked text files |
| §5 Research Mode navigation; project-level Claim History; Methodology; Library; theory library folded | `index.html`, `app.js`, `conversations.js`, `protocol.js`, `ui.js`, `styles.css` | `tests/e2e/research-navigation.e2e.js` (24 checks) |
| §6 Teaching Mode navigation (instructor and student); reporting centre; Resources; "View as" | `teaching.js`, `teaching.css` | `tests/e2e/teaching-workflow.e2e.js`, `teaching-accessibility.e2e.js` |
| §10 Credibility: proposed frameworks identified; Aba example marked as an illustration; `.zenodo.json` protocol version; Cite this version; release reconciliation plan | `index.html`, `docs/CONTEXT-framework.md`, `.zenodo.json`, `docs/consolidation/RELEASE-RECONCILIATION.md` | Navigation browser check of the Methodology statements |
| Identity preserved | Typefaces and their full configuration (`styles.css` lines 10–12), logo, strapline, terminology | Unchanged; checked in screenshots |

Found and fixed during the work, beyond the audit:
- In 1.11.0, a project with about 1.4 MB of source text on one line froze the page for more than 30 seconds (the prompt preview laid out the whole text on every change). The preview now leaves out the middle of a very long prompt; copy, download and the Methods Report use the whole prompt.
- In 1.11.0, saving a backup closed the Manage projects panel.

## Regression record

- Baseline before any change (commit `841aef0`): **225 tests, 225 passed**.
- Now: **240 tests, 240 passed** (`node --test` over the 14 files in `.github/workflows/test.yml`). Syntax check of every script, protocol documentation check and identity check: passed.
- Test revisions, each because the behaviour it checks was deliberately changed:
  - `tests/conversations.test.js`: the heading "Log and evaluate" is now "Research Interaction" (approved renaming).
  - `tests/teaching-analysis.test.js`: the demonstration and its guide have new names (`buildDemonstration`, `docs/teaching/demonstration-guide.md`, activity `TA-DEMO`).
  - `tests/teaching-core.test.js`, `tests/counter.test.js`: neutral course code and referral example.
- New tests: `tests/storage.test.js` (14) and `tests/teaching-legacy.test.js` (1).
- Browser checks (Chromium, not in CI because they need a browser and a local server): `research-storage` (all checks passed), `research-navigation` (all passed), `research-accessibility` (no axe violations in any Research Mode area, desktop and phone, light and dark), `teaching-accessibility` (no axe violations in any instructor or student area, at desktop, tablet and phone, light and dark), `teaching-workflow` (the full instructor and student workflow and all seven reports), and `teaching-offline` (works offline).

## How to try it locally

```bash
git fetch origin consolidation/audit
```

```bash
git switch consolidation/audit
```

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765/index.html. A browser that has used the live Lab at github.io keeps that site's data separately, so nothing you do locally affects it. To see the move of existing projects, use the live Lab's **Back up all projects** after merging, or restore a project file locally.

Side-by-side screenshots of production and this branch (desktop, tablet, phone) were shared with the author as a private page. They are not in the repository, because the production screenshots show the earlier event name.

## Limits and outstanding work

- **Storage isolation across Pages sites could not be enumerated** from this environment: the GitHub API here is limited to this repository. `docs/storage.md` explains how to see, in the browser, which sites share `thefrankonuh.github.io`. The Lab's own data no longer depends on the shared localStorage allowance. Full isolation needs its own domain; that is a decision for the author.
- **Not tested:** Firefox and Safari (only Chromium was available); a manual screen-reader pass (NVDA, VoiceOver); real devices.
- **Very long lines** (hundreds of kilobytes without a line break) in the source text box remain slow to display. This comes from how browsers lay out text, not from storage.
- **Translations:** new French and Spanish strings were added for the navigation, storage and Library text. Like the existing translations, they await review by a fluent speaker. The project-level Claim History and Teaching Mode are in English only, as Teaching Mode was before.
- **Zenodo** could not be checked from this environment (HTTP 403).

## Decisions for the author

1. **Merge and deploy 1.12.0?** Merging `consolidation/audit` into `main` deploys it to GitHub Pages. The first visit after deployment moves each browser's projects to IndexedDB (the originals are kept).
2. **CHANGELOG 1.11.0 entry.** It still names the event, as the historical record of what 1.11.0 shipped. The identity check treats the CHANGELOG as history. Keep (recommended) or reword?
3. **The demonstration's title**, "The Prompt as Method: Assessing Student Thinking When AI Can Ask the Questions Too", was kept, because it describes the content and names no event. It was also the title of the session for which the demonstration was first prepared. Keep or retitle?
4. **Release reconciliation:** options A, B and C in `RELEASE-RECONCILIATION.md`, and confirmation of the Zenodo records.
5. **A domain of the Lab's own**, for complete storage isolation (optional, see above).
