// Research Mode storage in a real browser: the move from localStorage to IndexedDB, interruption, exhaustion,
// recovery, backup and restore, fallback, and two tabs. Exits with a non-zero code if any check fails.
const { chromium } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');
const URL = process.env.SPL_URL || 'http://localhost:8765/index.html';
let failures = 0;
function check(name, ok, detail) { console.log((ok ? 'ok   ' : 'FAIL ') + name + (detail !== undefined ? ' — ' + JSON.stringify(detail) : '')); if (!ok) failures++; }

// what a browser that used version 1.11.0 holds: two projects, one with a large source text
const OLD = {
  'spl.projects.v1': JSON.stringify({ current: 'pOld1', list: [{ id: 'pOld1', name: 'Archive study', created: '2026-11-01T10:00:00Z' }, { id: 'pOld2', name: 'Second study', created: '2026-11-02T10:00:00Z' }] }),
  'spl.draft.v1': JSON.stringify({ discipline: 'History', question: 'Synthetic question saved by version 1.11.0', sourceText: '[DOC-01: synthetic.txt]\n' + 'Illustrative synthetic source text, a line of ordinary length.\n'.repeat(Number(process.env.REP || 20000)) }),
  'spl.log.v1': JSON.stringify([]),
  'spl.project.pOld2': JSON.stringify({ 'spl.draft.v1': JSON.stringify({ question: 'Synthetic second question' }) })
};

async function fresh(ctx) {
  const p = await ctx.newPage();
  p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
  await p.goto(URL);
  await p.waitForFunction(() => window.LAB_APP && window.LAB_STORE && window.LAB_STORE.status().mode !== 'starting');
  return p;
}
async function seedOld(p) {
  await p.evaluate(async (old) => {
    localStorage.clear();
    await new Promise((r) => { const q = indexedDB.deleteDatabase('spl-research'); q.onsuccess = q.onerror = q.onblocked = () => r(); });
    for (const [k, v] of Object.entries(old)) localStorage.setItem(k, v);
  }, OLD);
}
const ready = (p) => p.waitForFunction(() => window.LAB_APP && window.LAB_STORE && window.LAB_STORE.status().mode !== 'starting');

(async () => {
  const b = await chromium.launch();

  /* 1. the move */
  {
    const ctx = await b.newContext();
    let p = await fresh(ctx);
    await seedOld(p);
    // other tabs of the Lab would hold the database open; close this page and open a new one
    await p.close(); p = await fresh(ctx);
    const st = await p.evaluate(() => window.LAB_STORE.status());
    check('moved to IndexedDB', st.mode === 'indexeddb' && st.migration && st.migration.status === 'migrated', st.migration);
    check('the open project is shown as before', (await p.inputValue('#question')) === 'Synthetic question saved by version 1.11.0');
    check('both projects are listed', (await p.locator('#projSelect option').count()) === 2);
    const origDraft = await p.evaluate(() => localStorage.getItem('spl.draft.v1'));
    check('originals are kept in localStorage', origDraft === OLD['spl.draft.v1']);
    await p.fill('#question', 'Edited after the move');
    await p.waitForTimeout(1200);
    await p.evaluate(() => window.LAB_STORE.flush()); await p.reload(); await ready(p);
    check('a change is kept after reload', (await p.inputValue('#question')) === 'Edited after the move');
    check('the original in localStorage is still untouched', (await p.evaluate(() => localStorage.getItem('spl.draft.v1'))) === OLD['spl.draft.v1']);

    /* 2. more than the old 5 MB limit */
    await p.evaluate(() => window.LAB_STORE.setItem('spl.project.pBig', JSON.stringify({ 'spl.draft.v1': JSON.stringify({ question: 'Big', sourceText: 'x'.repeat(12 * 1024 * 1024) }) })));
    await p.evaluate(() => window.LAB_STORE.flush());
    await p.evaluate(() => window.LAB_STORE.flush()); await p.reload(); await ready(p);
    check('12 MB more than the old limit is stored and read back', (await p.evaluate(() => (window.LAB_STORE.getItem('spl.project.pBig') || '').length)) > 12e6);
    check('no warning after a large save', await p.locator('#storageWarn').isHidden());
    await p.evaluate(() => { window.LAB_STORE.removeItem('spl.project.pBig'); return window.LAB_STORE.flush(); });

    /* 3. a save fails (database full): warned at once, kept, saved by Try again */
    await p.evaluate(() => {
      const put = IDBObjectStore.prototype.put;
      window.__restorePut = () => { IDBObjectStore.prototype.put = put; };
      IDBObjectStore.prototype.put = function () { throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); };
    });
    await p.fill('#question', 'Typed while the database was full');
    await p.waitForTimeout(1200);
    check('the warning appears as soon as a save fails', await p.locator('#storageWarn').isVisible());
    check('the warning says the latest changes were not saved', /could not be saved/.test(await p.textContent('#storageWarnText')));
    await p.evaluate(() => window.__restorePut());
    await p.click('#storageRetry');
    await p.waitForTimeout(500);
    check('Try again saves the work and the warning goes', await p.locator('#storageWarn').isHidden());
    await p.evaluate(() => window.LAB_STORE.flush()); await p.reload(); await ready(p);
    check('the work typed during the failure was not lost', (await p.inputValue('#question')) === 'Typed while the database was full');

    /* 4. backup of all projects, then restore beside them */
    await p.click('#projManage summary');
    await p.waitForFunction(() => !/Checking/.test(document.getElementById('projStorage').textContent));
    check('storage status names IndexedDB', /IndexedDB/.test(await p.textContent('#projStorage')), await p.textContent('#projStorage'));
    check('freeing the old storage is offered', await p.locator('#projStorageOld').isVisible());
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#projBackupAll')]);
    const file = path.join(os.tmpdir(), 'spl-all-projects.json');
    await dl.saveAs(file);
    const bundle = JSON.parse(fs.readFileSync(file, 'utf8'));
    check('the backup holds every project', bundle.format === 'scholarly-prompt-lab-project-bundle' && bundle.projects.length === 2, bundle.projects.length);
    await p.setInputFiles('#projFile', file);
    await p.waitForTimeout(800);
    check('restoring adds the projects beside the existing ones', (await p.locator('#projSelect option').count()) === 4, await p.textContent('#projMsg'));

    /* 5. free the old storage: a backup of the originals is saved first */
    check('the project panel stays open after a backup and a restore', await p.evaluate(() => document.getElementById('projManage').open));
    p.once('dialog', (d) => d.accept());
    const [dl2] = await Promise.all([p.waitForEvent('download'), p.click('#projFreeOld')]);
    const raw = JSON.parse(fs.readFileSync(await dl2.path(), 'utf8'));
    check('the originals are saved to a file before they are freed', raw.format === 'scholarly-prompt-lab-browser-backup' && raw.data['spl.draft.v1'] === OLD['spl.draft.v1']);
    check('the originals are removed from localStorage', (await p.evaluate(() => localStorage.getItem('spl.draft.v1'))) === null);
    await p.evaluate(() => window.LAB_STORE.flush()); await p.reload(); await ready(p);
    check('projects are unaffected', (await p.locator('#projSelect option').count()) === 4 && (await p.inputValue('#question')) === 'Typed while the database was full');

    /* 6. two tabs */
    const p2 = await fresh(ctx);
    await p.evaluate(() => { window.LAB_STORE.setItem('spl.mytheories.v1', JSON.stringify([{ id: 'from-tab-1' }])); return window.LAB_STORE.flush(); });
    await p2.waitForTimeout(400);
    check('a change in one tab reaches the other', /from-tab-1/.test(await p2.evaluate(() => window.LAB_STORE.getItem('spl.mytheories.v1') || '')));
    check('no page errors', !p.errs.length && !p2.errs.length, p.errs.concat(p2.errs));
    await ctx.close();
  }

  /* 7. an interrupted move: the marker cannot be written, the Lab keeps working from localStorage, the next visit completes the move */
  {
    const ctx = await b.newContext();
    let p = await fresh(ctx);
    await seedOld(p); await p.close();
    p = await ctx.newPage();
    await p.addInitScript(() => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (v, k) { if (k === '__spl_meta__' && v && v.migrated) throw new DOMException('closed', 'AbortError'); return put.apply(this, arguments); };
    });
    await p.goto(URL); await ready(p);
    const st = await p.evaluate(() => window.LAB_STORE.status());
    check('an interrupted move falls back to localStorage', st.mode === 'localstorage', st);
    check('the work is shown from the originals', (await p.inputValue('#question')) === 'Synthetic question saved by version 1.11.0');
    await p.close();
    p = await fresh(ctx);
    const st2 = await p.evaluate(() => window.LAB_STORE.status());
    check('the next visit completes the move', st2.mode === 'indexeddb' && st2.migration.status === 'migrated', st2.migration);
    check('with the same work', (await p.inputValue('#question')) === 'Synthetic question saved by version 1.11.0');
    await ctx.close();
  }

  /* 8. no IndexedDB (some private windows): localStorage as before, and a full localStorage is reported and recoverable */
  {
    const ctx = await b.newContext();
    await ctx.addInitScript(() => { try { Object.defineProperty(window, 'indexedDB', { value: undefined }); } catch (e) { /* ignore */ } });
    const p = await fresh(ctx);
    const st = await p.evaluate(() => window.LAB_STORE.status());
    check('without IndexedDB the Lab uses localStorage', st.mode === 'localstorage' && st.fallbackReason === 'no-indexeddb', st);
    await p.evaluate(() => { let n = 0; for (const size of [100000, 10000, 1000, 100, 10, 1]) { const c = 'x'.repeat(size); try { for (;;) { localStorage.setItem('filler' + n, c); n++; } } catch (e) { /* full */ } } });
    await p.fill('#question', 'A question that does not fit. ' + 'More words. '.repeat(60));
    await p.waitForTimeout(1200);
    check('a full localStorage shows the warning', await p.locator('#storageWarn').isVisible());
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('filler')) localStorage.removeItem(k); });
    await p.click('#storageRetry'); await p.waitForTimeout(400);
    check('after space is freed, Try again clears the warning', await p.locator('#storageWarn').isHidden());
    check('and the work is saved', JSON.parse(await p.evaluate(() => localStorage.getItem('spl.draft.v1'))).question.startsWith('A question that does not fit'));
    await ctx.close();
  }

  await b.close();
  console.log(failures ? failures + ' check(s) failed' : 'all checks passed');
  process.exitCode = failures ? 1 : 0;
})();
