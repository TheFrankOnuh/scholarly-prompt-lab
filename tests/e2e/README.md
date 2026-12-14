# Teaching Mode browser checks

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
```

- `teaching-workflow.e2e.js`: an instructor (desktop) and a student (phone-sized window, separate browser storage) complete a whole activity: course, 30-student roster, activity design and versioning, student package, baseline, provenance, research conversation, submission, duplicate detection, defence question generation, approval and release, defence responses, a judgement, all seven teaching reports, and a return to Research Mode with unsaved research work intact.
- `teaching-accessibility.e2e.js`: runs axe-core (WCAG 2.0, 2.1 and 2.2, levels A and AA) on all sixteen Teaching Mode areas of the Spark 2027 demonstration at desktop, tablet and phone sizes, in light and dark themes, checks for sideways scrolling, and writes the screenshots in `docs/teaching/screenshots/`.
- `teaching-offline.e2e.js`: installs the service worker, goes offline, opens Teaching Mode and the demonstration and loads teaching specimen SPL-UC-003, then returns to Research Mode.

Set `SPL_URL` to test another address. Automated checks do not replace testing with a screen reader and with real users.
