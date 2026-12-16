// The SPL Research Companion, loaded unpacked in Chromium, with Scholarly Prompt Lab served on this computer.
// Every conversation is synthetic. Exits non-zero if a check fails. Needs: python3 -m http.server 8765 (repository root).
const { chromium } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');
const EXT = path.join(__dirname, '..', '..', 'extension');
const SPL = process.env.SPL_URL || 'http://localhost:8765/index.html';
global.self = global; global.window = global;
require(path.join(__dirname, '..', '..', 'protocol.js'));
const P = global.LAB_PROTOCOL;
let AXE = null; try { AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'); } catch (e) { /* axe-core not installed: accessibility checks skipped */ }
let failures = 0;
function check(name, ok, detail) { console.log((ok ? 'ok   ' : 'FAIL ') + name + (detail !== undefined ? ' — ' + JSON.stringify(detail).slice(0, 300) : '')); if (!ok) failures++; }
const launch = (dir) => chromium.launchPersistentContext(dir, { channel: 'chromium', headless: true, acceptDownloads: true, args: ['--disable-extensions-except=' + EXT, '--load-extension=' + EXT] });

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'splc-'));
  let ctx = await launch(dir);
  let [sw] = ctx.serviceWorkers(); if (!sw) sw = await ctx.waitForEvent('serviceworker');
  const id = sw.url().split('/')[2];
  const manifest = JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8'));
  await new Promise((r) => setTimeout(r, 800));
  check('the explanation opens when the Companion is installed', ctx.pages().some((p) => p.url().endsWith('/welcome.html')));
  const panel = await ctx.newPage();
  const errs = []; panel.on('pageerror', (e) => errs.push(e.message));
  panel.on('dialog', (d) => d.accept());
  const PANEL = 'chrome-extension://' + id + '/sidepanel.html';
  await panel.goto(PANEL);
  const badge = () => sw.evaluate(() => chrome.action.getBadgeText({}));

  /* consent before anything */
  check('nothing can start before the researcher accepts how it works', await panel.isVisible('text=Before you begin') && !(await panel.isVisible('text=Open a session')));
  if (AXE) { await panel.evaluate(AXE); const v = await panel.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.map((x) => x.id)); check('consent screen: no axe violations', !v.length, v); }
  await panel.click('text=Continue');
  await panel.waitForTimeout(200);
  check('Continue needs the box ticked', /Tick the box first/.test(await panel.textContent('#status')));
  await panel.check('#consentBox'); await panel.click('text=Continue');
  await panel.waitForSelector('#pasteBox');
  check('the three ways in, in order', (await panel.locator('h2#way1, summary.way-title').allTextContents()).join('|') === 'Import Entire Conversation|Import Official Data Export|Add Individual Turns');

  /* start: recording indicator */
  await panel.click('summary:has-text("Add Individual Turns")');
  await panel.fill('#stTitle', 'Synthetic session (illustrative)');
  await panel.click('button:has-text("Open a session")');
  await panel.waitForSelector('#indicator.open');
  check('the open-session indicator is shown in the panel, without suggesting automatic recording', /Session open: Synthetic session/.test(await panel.textContent('#indicator')) && !/record/i.test(await panel.textContent('#indicator')));
  check('and on the toolbar', (await badge()) === 'OPEN');
  check('the scope says the Companion does not read pages', /does not read pages/.test(await panel.textContent('#scope')));

  /* deliberate capture by pasting */
  const paste = async (text, role, rel) => {
    if (!(await panel.isVisible('#addText'))) await panel.click('summary:has-text("Add a turn by pasting")');
    await panel.fill('#addText', text);
    if (rel) await panel.selectOption('#addRel', rel); else await panel.selectOption('#addRel', '');
    await panel.click(role === 'ai' ? 'text=Add as the AI\'s response' : 'text=Add as my prompt');
    await panel.waitForTimeout(250);
  };
  await paste('Synthetic prompt: compare DOC-01 and DOC-02 on the equality clause.', 'researcher');
  await paste('Synthetic response (illustrative): DOC-02 extends the clause of DOC-01. Write to someone@example.org.', 'ai');
  await paste('Synthetic follow-up: quote DOC-01 P1 exactly.', 'researcher');
  await paste('Synthetic response (illustrative): DOC-01 P1 reads “all men are created equal”.', 'ai');
  await paste('Synthetic response (illustrative): DOC-01 P1 reads “all men are created equal”.', 'ai');
  check('the same response is not recorded twice', /Already recorded as T004/.test(await panel.textContent('#status')));
  await paste('Synthetic regenerated response (illustrative).', 'ai', 'T004');
  check('a regenerated response is kept beside the original', /regenerated from T004/.test(await panel.textContent('main')));
  check('counts', /2 prompts · 3 responses · 1 edited or regenerated/.test(await panel.textContent('main')));

  /* pause and stop: nothing added */
  await panel.click('button:has-text("Pause")'); await panel.waitForSelector('#indicator.paused');
  check('paused: indicator and toolbar say so', (await badge()) === 'II');
  check('while paused there is no way to add', !(await panel.isVisible('text=Add a turn by pasting')));
  await panel.click('button:has-text("Resume")'); await panel.waitForSelector('#indicator.open');

  /* text selected on a page waits until the researcher adds it (the context menu stores it the same way) */
  await sw.evaluate(() => chrome.storage.local.set({ pending: { role: 'researcher', text: 'Synthetic selected prompt.', url: 'https://example.org/chat', pageTitle: 'Synthetic page', via: 'selection', at: new Date().toISOString() } }));
  await panel.reload(); await panel.waitForSelector('text=Selected text waiting');
  await panel.click('text=Add it to this session'); await panel.waitForTimeout(250);
  check('a selection is added only when the researcher adds it', /T006 · Your prompt/.test(await panel.textContent('main')) && /selected/.test(await panel.textContent('main')));

  /* a claim marked from a selected passage, and its development */
  await panel.locator('ol.turns > li').nth(1).locator('summary:has-text("Mark a claim")').click();
  await panel.evaluate(() => { const el = document.querySelectorAll('.turn-text')[1]; const t = el.firstChild; const i = t.textContent.indexOf('DOC-02 extends'); const r = document.createRange(); r.setStart(t, i); r.setEnd(t, i + 'DOC-02 extends the clause of DOC-01'.length); const s = getSelection(); s.removeAllRanges(); s.addRange(r); });
  await panel.locator('ol.turns > li').nth(1).locator('button:has-text("Mark")').click(); await panel.waitForTimeout(250);
  check('the selected passage is marked as CL-001 in T002', /CL-001\s*in T002/.test(await panel.textContent('main')));
  await panel.click('summary:has-text("Record how it developed")');
  const dev = panel.locator('details:has(summary:has-text("Record how it developed"))');
  await dev.last().locator('select').first().selectOption('challenged'); await dev.last().locator('select').nth(1).selectOption('T003');
  await dev.last().locator('button:has-text("Record")').click(); await panel.waitForTimeout(250);
  if (!/T003: challenged/.test(await panel.textContent('main'))) console.log('status:', await panel.textContent('#status'));
  check('its development is recorded by the researcher', /T003: challenged/.test(await panel.textContent('main')));

  /* redaction */
  await panel.click('summary:has-text("Review and redact")');
  await panel.click('text=Suggest terms to check'); await panel.waitForTimeout(250);
  await panel.locator('li:has-text("someone@example.org") button:has-text("Redact")').click(); await panel.waitForTimeout(250);
  check('a suggested term is redacted only when accepted', /someone@example\.org” → \[redacted: email address\]/.test(await panel.textContent('main')));

  /* export needs approval */
  await panel.click('text=Download the research record'); await panel.waitForTimeout(200);
  check('export is refused until the session is approved', /Approve the session first/.test(await panel.textContent('#status')));
  await panel.check('#rvOk'); await panel.waitForTimeout(250);
  const [dl] = await Promise.all([panel.waitForEvent('download'), panel.click('text=Download the research record')]);
  const file = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
  check('the exported file is a versioned Companion transfer', file.format === 'spl-companion-transfer' && file.format_version === '1.0' && file.companion_version === manifest.version);
  check('Scholarly Prompt Lab’s validator accepts its record', P.validateRecord(file.record).length === 0, P.validateRecord(file.record));
  check('the redacted term is not in the file', !JSON.stringify(file).includes('someone@example.org'));
  check('the claim and its development are in the record', file.record.claims.length === 1 && file.record.claims[0].events.map((e) => e.type).join() === 'introduced,challenged', file.record.claims);
  check('the model is not inferred', file.record.metadata.model_name.assertions[0].status === 'unknown');
  const exported = path.join(os.tmpdir(), 'splc-export.json'); fs.writeFileSync(exported, JSON.stringify(file));

  /* transfer into Scholarly Prompt Lab on this computer */
  await panel.click('summary:has-text("Other ways to export")');
  await panel.fill('#labAddress', SPL); await panel.dispatchEvent('#labAddress', 'change'); await panel.waitForTimeout(200);
  const [spl] = await Promise.all([ctx.waitForEvent('page'), panel.click('text=Transfer to Scholarly Prompt Lab')]);
  spl.on('dialog', (d) => d.accept());
  await spl.waitForSelector('#convImport[open] h2', { timeout: 20000 });
  check('the Lab removes the one-time code from the address at once', !/companion/.test(spl.url()), spl.url());
  await spl.waitForSelector('text=A record from the SPL Research Companion', { timeout: 15000 });
  check('the Lab shows the transferred record for review first', /does not establish who wrote a prompt/.test(await spl.textContent('#ciBody')));
  await spl.click('#ciBody button:has-text("Add as a new conversation")');
  await spl.waitForTimeout(800);
  const titles = await spl.evaluate(() => window.LAB_CONV.all().map((c) => c.title + '|' + c.turns.length));
  check('the conversation is added to the open project', titles.some((t) => /^Synthetic session \(illustrative\)\|6$/.test(t)), titles);
  await panel.waitForTimeout(500);
  const s1 = await sw.evaluate(async () => { const { activeId } = await chrome.storage.local.get('activeId'); return self.SPLC.db.get(activeId); });
  check('the Companion records the completed transfer', s1.transfers.length === 1 && /added/.test(s1.transfers[0].result), s1.transfers);
  // the same code cannot be used again, and only the Lab's page can ask
  const replay = await spl.evaluate((ext) => new Promise((res) => chrome.runtime.sendMessage(ext, { type: 'spl-companion-pull', nonce: '0'.repeat(32) }, (r) => res(r))), id);
  check('a transfer cannot be collected twice or with a made-up code', replay && replay.ok === false, replay);
  const other = await ctx.newPage(); await other.goto('chrome-extension://' + id + '/welcome.html');
  await other.goto('about:blank');
  check('pages that are not the Lab cannot reach the Companion', !(await other.evaluate(() => !!(window.chrome && chrome.runtime && chrome.runtime.sendMessage))));
  // importing the same file again adds nothing
  await spl.evaluate(() => document.querySelector('#convImport').open && document.querySelector('#convImport').close());
  await spl.click('button:has-text("Import a record, transcript or export")');
  await spl.waitForSelector('#convImport[open]');
  await spl.locator('#convImport input[type=file]').setInputFiles(exported); await spl.waitForTimeout(400);
  await spl.click('#convImport button:has-text("Read it")'); await spl.waitForTimeout(400);
  check('the same record imported again is recognised and not added twice', /already in this project/.test(await spl.textContent('#ciBody')));

  /* the session survives a browser restart, paused, with the interruption recorded */
  await panel.goto(PANEL);
  await panel.click('summary:has-text("Add a turn by pasting")').catch(() => {});
  await ctx.close();
  ctx = await launch(dir);
  [sw] = ctx.serviceWorkers(); if (!sw) sw = await ctx.waitForEvent('serviceworker');
  await new Promise((r) => setTimeout(r, 1200));
  const s2 = await sw.evaluate(async () => { const { activeId } = await chrome.storage.local.get('activeId'); return self.SPLC.db.get(activeId); });
  check('after a restart the session is kept, with every turn', s2 && s2.turns.length === 6, s2 && s2.turns.length);
  check('and recording does not resume by itself', s2 && s2.status === 'paused' && s2.events.some((e) => e.type === 'recording_interrupted'), s2 && s2.status);
  const p2 = await ctx.newPage(); await p2.goto(PANEL); await p2.waitForSelector('#indicator.paused');
  if (AXE) { await p2.evaluate(AXE); const v = await p2.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.map((x) => x.id + ':' + x.nodes.length)); check('session panel: no axe violations', !v.length, v); }

  /* compliant alternatives: a session from the service's own data export, and a whole conversation copied by the researcher */
  p2.on('dialog', (d) => d.accept());
  await p2.click('button:has-text("Close session")'); await p2.waitForTimeout(300);
  const exp = [{ id: 'synthetic-export-1', title: 'Synthetic exported conversation', create_time: 1765800000, update_time: 1765800300, current_node: 'a2', mapping: {
    root: { id: 'root', parent: null, children: ['u1'], message: null },
    u1: { id: 'u1', parent: 'root', children: ['a1', 'a2'], message: { author: { role: 'user' }, create_time: 1765800010, content: { content_type: 'text', parts: ['Synthetic question?'] }, metadata: {} } },
    a1: { id: 'a1', parent: 'u1', children: [], message: { author: { role: 'assistant' }, create_time: 1765800020, content: { content_type: 'text', parts: ['First synthetic answer.'] }, metadata: { model_slug: 'synthetic-model-a' } } },
    a2: { id: 'a2', parent: 'u1', children: [], message: { author: { role: 'assistant' }, create_time: 1765800030, content: { content_type: 'text', parts: ['Regenerated synthetic answer.'] }, metadata: { model_slug: 'synthetic-model-a' } } } } }];
  const expFile = path.join(os.tmpdir(), 'conversations.json'); fs.writeFileSync(expFile, JSON.stringify(exp));
  exp.push({ id: 'synthetic-export-2', title: 'Unrelated synthetic conversation', create_time: 1765700000, update_time: 1765700100, current_node: 'b1', mapping: {
    r: { id: 'r', parent: null, children: ['q'], message: null },
    q: { id: 'q', parent: 'r', children: ['b1'], message: { author: { role: 'user' }, create_time: 1765700010, content: { content_type: 'text', parts: ['A recipe question.'] }, metadata: {} } },
    b1: { id: 'b1', parent: 'q', children: [], message: { author: { role: 'assistant' }, create_time: 1765700020, content: { content_type: 'text', parts: ['A recipe answer.'] }, metadata: {} } } } });
  fs.writeFileSync(expFile, JSON.stringify(exp));
  await p2.click('summary:has-text("Import Official Data Export")');
  await p2.setInputFiles('#exFile', expFile); await p2.waitForSelector('#exList');
  check('the export lists every conversation, and imports nothing yet', (await p2.locator('#exList li').count()) === 2 && /Nothing has been imported yet/.test(await p2.textContent('#exOut')));
  await p2.fill('#exSearch', 'regenerated'); await p2.waitForTimeout(150);
  check('it is searched locally, in titles and messages', (await p2.locator('#exList li').count()) === 1 && /1 of 2 match/.test(await p2.textContent('#exOut')));
  await p2.check('#ex-0');
  await p2.click('text=Import selected conversations'); await p2.waitForTimeout(400);
  check('only the selected conversation is imported', /1 conversation imported/.test(await p2.textContent('#status')) && !/Unrelated synthetic/.test(await p2.textContent('main')));
  check('a session is created from the data export, with its branch', /Synthetic exported conversation/.test(await p2.textContent('main')) && /regenerated from T002/.test(await p2.textContent('main')));
  const ex = await sw.evaluate(async () => { const { activeId } = await chrome.storage.local.get('activeId'); return self.SPLC.record.build(await self.SPLC.db.get(activeId)); });
  check('its record keeps the service’s timestamps and model, and the Lab accepts it', ex.record_type === 'provider_export' && ex.metadata.model_name.assertions[0].value === 'synthetic-model-a' && P.validateRecord(ex).length === 0);
  await p2.fill('#pasteBox', 'You said:\nSynthetic prompt one.\nChatGPT said:\nSynthetic answer one.\nYou said:\nSynthetic prompt two.\nChatGPT said:\nSynthetic answer two.');
  await p2.waitForSelector('#pvTitle');
  check('a pasted conversation is previewed before anything is added', /2 prompts and 2 responses/.test(await p2.textContent('#pastePreview')));
  await p2.fill('#pvTitle', 'Synthetic pasted conversation');
  await p2.click('#pastePreview button:has-text("Import Entire Conversation")'); await p2.waitForTimeout(400);
  check('and imported with one confirmation', /Imported: 4 turns/.test(await p2.textContent('#status')) && /2 prompts · 2 responses/.test(await p2.textContent('.counts')));

  /* several selected sessions: exported as one file, and transferred together */
  await p2.check('#rvOk'); await p2.waitForTimeout(250);
  const ids = await sw.evaluate(async () => (await self.SPLC.db.all()).filter((x) => /Synthetic (exported|pasted)/.test(x.conversation.title)).map((x) => x.id));
  await sw.evaluate(async (ids) => { for (const id of ids) { const s = await self.SPLC.db.get(id); s.reviewed = true; s.approvedAt = new Date().toISOString(); await self.SPLC.db.put(s); } }, ids);
  await p2.reload(); await p2.waitForSelector('text=Your sessions');
  for (const id of ids) await p2.check('#pick-' + id);
  const [dm] = await Promise.all([p2.waitForEvent('download'), p2.click('text=Export the selected sessions')]);
  const multi = JSON.parse(fs.readFileSync(await dm.path(), 'utf8'));
  check('selected sessions export as one file of records, each accepted by the Lab', multi.format_version === '1.1' && multi.records.length === 2 && multi.records.every((r) => P.validateRecord(r).length === 0) && P.unwrapCompanion(multi).records.length === 2);
  if (!(await p2.isVisible('#labAddress'))) await p2.click('summary:has-text("Other ways to export")');
  await p2.fill('#labAddress', SPL); await p2.dispatchEvent('#labAddress', 'change'); await p2.waitForTimeout(200);
  for (const id of ids) if (!(await p2.isChecked('#pick-' + id))) await p2.check('#pick-' + id);
  const [spl2] = await Promise.all([ctx.waitForEvent('page'), p2.click('text=Transfer the selected sessions')]);
  spl2.on('dialog', (d) => d.accept());
  await spl2.waitForSelector('text=Conversations from the SPL Research Companion', { timeout: 20000 });
  await spl2.click('#ciBody button:has-text("Add 2 conversations")'); await spl2.waitForTimeout(900);
  const t2 = await spl2.evaluate(() => window.LAB_CONV.all().map((c) => c.title));
  check('the Lab adds both after review', t2.includes('Synthetic exported conversation') && t2.includes('Synthetic pasted conversation'), t2);
  await spl2.close();

  /* backup, delete everything, restore */
  const [bk] = await Promise.all([p2.waitForEvent('download'), p2.click('text=Back up all sessions')]);
  const backup = await bk.path();
  await p2.click('text=Delete all sessions'); await p2.waitForTimeout(400);
  check('delete all removes every session', /None yet/.test(await p2.textContent('main')));
  await p2.setInputFiles('#rsFile', backup); await p2.waitForTimeout(500);
  check('a backup restores the sessions', /Restored 3 sessions/.test(await p2.textContent('#status')), await p2.textContent('#status'));
  check('no errors in the panel', !errs.length, errs);
  await ctx.close();
  console.log(failures ? failures + ' check(s) failed' : 'all checks passed');
  process.exitCode = failures ? 1 : 0;
})().catch((e) => { console.error('FAILED', e); process.exit(1); });
