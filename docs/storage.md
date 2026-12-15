# How the Lab keeps research work in the browser

From version 1.12.0, Research Mode keeps its projects in the browser's database (IndexedDB), not in localStorage. This page explains why, how existing work was moved, and what to do if something goes wrong. It is written for researchers, for institutional IT staff, and for anyone checking the Lab's reliability.

## Why the change

Up to version 1.11.0, every research project, with its source texts, lived in localStorage. Browsers limit localStorage to about 5 MB per site (5,242,880 characters in Chromium), and that allowance is shared:

- by **every project** in the Lab, including projects that are not open;
- by **every site at the same web address**. The Lab's public address is on `github.io`, and all GitHub Pages sites of one account share one address (`https://<account>.github.io`), and so one localStorage allowance. Another site at the same address can fill it.

When the allowance was full, the Lab showed "This browser's storage is full", but further changes were not saved, and the warning stayed on screen even after space was freed. This was reproduced in Chromium on version 1.11.0 (see `tests/e2e/research-storage.e2e.js`).

IndexedDB is also kept per address, but its allowance is a share of the device's free disk space (in the tests, about 10 GB), and the Lab's database has its own name (`spl-research`), so other sites cannot overwrite it.

## How existing work was moved

The first time version 1.12.0 opens in a browser, it moves the research records it finds in localStorage:

1. **Copy.** Every research record (`spl.draft.v1`, `spl.log.v1`, `spl.sources.v1`, `spl.logform.v1`, `spl.report.v1`, `spl.projects.v1`, every parked project `spl.project.<id>`, `spl.mytheories.v1`, `spl.mydisciplines.v1`, and an interrupted demo's `spl.tourBackup`) is copied into IndexedDB in one transaction.
2. **Check.** The copy is read back and compared with the original, record by record, and by a fingerprint of all of them.
3. **Switch.** Only then is a marker written that makes IndexedDB the store in use.

Interface preferences (language, theme, which panel was open) stay in localStorage. Keys that belong to other sites are never read or changed.

**The originals are kept.** The move never changes or removes anything in localStorage. The originals remain as a safeguard until you choose **Free the old storage** under Manage projects. That button first saves a backup file of the originals, then removes them.

**If the move is interrupted** (the browser closes, the device sleeps), the marker is missing, the Lab carries on from localStorage for that visit, and the move runs again next time from the untouched originals.

**If the copy does not match** its original, the move is refused and the Lab keeps using localStorage.

**If IndexedDB is unavailable** (some private windows, some managed browsers), or does not answer within 8 seconds, the Lab uses localStorage exactly as before, and Manage projects says so.

Research conversations were already in IndexedDB (`spl-conversations`) and Teaching Mode in `spl-teaching`. Neither is changed.

## When a change cannot be saved

- The warning appears **as soon as** a save fails. It says that the latest changes were not saved. It offers **Try again** and a link to Manage projects.
- What you typed stays on the page. Try again writes it, together with anything else that failed.
- The warning disappears as soon as a save succeeds.
- If you try to close or reload the page while a change is still being written, or could not be saved, the browser asks you first.

## Backup and recovery

Under **Manage projects**:

- **Back up** (per project) saves one project with its research conversations, as before (format `scholarly-prompt-lab-project`).
- **Back up all projects** saves every project, each with its research conversations, in one file (format `scholarly-prompt-lab-project-bundle`).
- **Restore from a backup file** reads any of three formats: a single project, an all-projects file, or the file of originals saved by Free the old storage. Restored projects are **added beside** the projects already in the browser. Nothing is replaced.
- A file whose fingerprint does not match its content is refused as damaged before anything is stored.

Recommended practice: back up all projects before a long session, after a significant change, and before clearing browser data. Clearing site data in the browser deletes the database.

## Security limits

The browser's database is **not encrypted** by the Lab. Anyone with access to the computer account, and browser extensions with access to the site, can read it. On shared or managed computers, keep research projects in backup files on institutional storage and delete them from the browser after use. See also `docs/teaching/privacy.md`.

## Moving to another address

Browser storage belongs to one web address. Projects kept at `https://<account>.github.io/scholarly-prompt-lab/` are not visible at a custom domain or at `localhost`, and the reverse. To move, back up all projects at the old address and restore the file at the new one. If the Lab is ever given its own domain, isolation from other GitHub Pages sites becomes complete.

## Checking which sites share the address

In Chrome: open the Lab, open Developer Tools, Application, Storage. **Local storage** and **IndexedDB** for `https://<account>.github.io` list every key and database at the address, including those of other Pages sites under the same account. The Lab's records start with `spl.`, and its databases are `spl-research`, `spl-conversations` and `spl-teaching`.

## Tests

- `tests/storage.test.js`: the move, a second start, interruption before and during copying, a copy that does not match, an empty browser, failed writes and Try again, write order, two tabs, projects on the new store, backup round trip and damage detection, restore beside existing projects, and a 20 MB project.
- `tests/e2e/research-storage.e2e.js` (Chromium): the move from a version 1.11.0 browser, reload, 12 MB beyond the old limit, a full database with the warning and recovery, all-projects backup and restore, freeing the originals, two tabs, an interrupted move completed on the next visit, and a browser without IndexedDB with a full localStorage.

## A related limit: very large source texts

Showing a very long prompt made the browser lay out megabytes of text on every change. In version 1.11.0, a project with about 1.4 MB of source text on one line froze the page for more than 30 seconds, with either kind of storage. From 1.12.0, the prompt preview leaves out the middle of a very long prompt and says so. Copy, Download and the methods report always use the whole prompt. Very long lines without line breaks remain slow to display in the source text box, because of how browsers lay out text.
