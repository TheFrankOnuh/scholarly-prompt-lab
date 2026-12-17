# Browser checks

These scripts drive the Lab in Chromium with Playwright. They are not part of the CI run, because they need a browser and a local web server.

```bash
python3 -m http.server 8765
```

```bash
npm install --no-save playwright axe-core
```

```bash
node tests/e2e/teaching-workflow.e2e.js
node tests/e2e/teaching-accessibility.e2e.js
node tests/e2e/teaching-offline.e2e.js
node tests/e2e/research-storage.e2e.js
node tests/e2e/research-navigation.e2e.js
node tests/e2e/research-accessibility.e2e.js
node tests/e2e/companion.e2e.js
node tests/e2e/companion-import.e2e.js
node tests/e2e/research-pdf-import.e2e.js
node tests/e2e/companion-repair.e2e.js
```

- `companion.e2e.js`: loads the SPL Research Companion unpacked and checks consent, the recording indicator, capture, branches, claims, redaction, approval, export (validated by the Lab), transfer into the Lab, replay refusal, a browser restart, backup and restore, and accessibility. Needs Playwright's Chromium with extension support (`channel: 'chromium'`).
- `companion-import.e2e.js`: Import Entire Conversation with synthetic formatted copies of 10, 100, 500 and 1,000 interactions pasted with a real paste event (every turn, one confirmation, formatting kept, record valid, timings printed); a duplicate paste refused; labelled plain text; flagged sections and corrections; the original paste; a teaching activity with redaction; a new project chosen in the Lab and a duplicate recognised there; bulk import from an export with Select all, Import all, Cancel and resume; saved conversation files (HTML with scripts and external resources that must not run or load, MHTML, Markdown) and the link kept as provenance.
- `companion-repair.e2e.js`: Companion 0.4.1 on the synthetic printed fixture: missing messages in place, the provenance line, cards, search, filters, restoring a gap, supplementing from a formatted copy (ticked and unticked proposals, nothing changed before confirmation, no duplicates, a conflicting wording kept), material from elsewhere, backup and restore, transfer to the Lab, 3,000 turns.
- `research-pdf-import.e2e.js`: Scholarly Prompt Lab alone (no extension) imports a synthetic conversation printed to PDF (`tests/fixtures/pdf/`): local reading, separate counts of markers and recovered messages, speaker corrections, one-confirmation import, page provenance, gaps for missing messages, a valid partial record, the original PDF kept and returned unchanged, no network request.
- `research-storage.e2e.js`: the move of Research Mode projects from localStorage to IndexedDB, reload, 12 MB beyond the old limit, a full database with the warning and Try again, all-projects backup and restore, freeing the originals, two tabs, an interrupted move, and a browser without IndexedDB. Exits non-zero if a check fails.
- `research-navigation.e2e.js`: the Research Mode areas and their order, links of earlier versions, arrow keys, the Library forms opened from Research Design, project-level Claim History on SPL-UC-003 (filter, CSV, Open), and the Methodology status statements.
- `research-accessibility.e2e.js`: axe-core on every Research Mode area at desktop and phone sizes, in light and dark themes, and sideways scrolling.

- `teaching-workflow.e2e.js`: an instructor (desktop) and a student (phone-sized window, separate browser storage) complete a whole activity: course, 30-student roster, activity design and versioning, student package, baseline, provenance, research conversation, submission, duplicate detection, defence question generation, approval and release, defence responses, a judgement, all seven teaching reports, and a return to Research Mode with unsaved research work intact.
- `teaching-accessibility.e2e.js`: runs axe-core (WCAG 2.0, 2.1 and 2.2, levels A and AA) on every instructor and student area of the Teaching Demonstration at desktop, tablet and phone sizes, in light and dark themes, checks for sideways scrolling, and writes the screenshots in `docs/teaching/screenshots/`.
- `teaching-offline.e2e.js`: installs the service worker, goes offline, opens Teaching Mode and the demonstration and loads teaching specimen SPL-UC-003, then returns to Research Mode.

Set `SPL_URL` to test another address. Automated checks do not replace testing with a screen reader and with real users.
