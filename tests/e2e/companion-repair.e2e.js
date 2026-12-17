// SPL Research Companion 0.4.1, unpacked in Chromium: repairing and supplementing an imported conversation, provenance,
// navigation and content origins. Uses the SYNTHETIC printed fixture tests/fixtures/pdf/synthetic-chatgpt-10.pdf.
// Needs: python3 -m http.server 8765 (repository root). Exits non-zero if a check fails.
const { chromium } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');
const EXT = path.join(__dirname, '..', '..', 'extension');
const SPL = process.env.SPL_URL || 'http://localhost:8765/index.html';
const FIX = path.join(__dirname, '..', 'fixtures', 'pdf', 'synthetic-chatgpt-10.pdf');
const truth = JSON.parse(fs.readFileSync(FIX.replace(/\.pdf$/, '.truth.json'), 'utf8'));
global.self = global; global.window = global;
require(path.join(__dirname, '..', '..', 'protocol.js'));
const P = global.LAB_PROTOCOL;
let failures = 0;
function check(name, ok, detail) { console.log((ok ? 'ok   ' : 'FAIL ') + name + (detail !== undefined ? ' — ' + JSON.stringify(detail).slice(0, 300) : '')); if (!ok) failures++; }

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'splc-rep-'));
  const ctx = await chromium.launchPersistentContext(dir, { channel: 'chromium', headless: true, acceptDownloads: true, args: ['--disable-extensions-except=' + EXT, '--load-extension=' + EXT] });
  let [sw] = ctx.serviceWorkers(); if (!sw) sw = await ctx.waitForEvent('serviceworker');
  const id = sw.url().split('/')[2];
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  p.on('dialog', (d) => d.accept());
  await p.goto('chrome-extension://' + id + '/sidepanel.html');
  await p.check('#consentBox'); await p.click('text=Continue'); await p.waitForSelector('#convFile', { state: 'attached' });
  const cur = () => sw.evaluate(async () => { const { activeId } = await chrome.storage.local.get('activeId'); return self.SPLC.db.get(activeId); });

  /* import the printed fixture */
  await p.setInputFiles('#convFile', FIX); await p.waitForSelector('#importConv');
  check('the preview says plainly what was found and what is missing, and offers a partial record or another source', /^Found \d+ prompts and \d+ responses in “synthetic-chatgpt-10\.pdf” \(10 pages\)\.$/.test((await p.textContent('#pvSummary')).trim()) &&
    /not in the PDF/.test(await p.textContent('#pvPartial')) && /separate session/.test(await p.textContent('#pvPartial')) && /Import as a partial record/.test(await p.textContent('#importConv')) && !(await p.isVisible('#pvPlatform')));
  await p.click('#pvOther');
  check('“Choose a different source” clears the preview without importing anything', !(await p.$('#importConv')) && (await sw.evaluate(async () => (await self.SPLC.db.all()).length)) === 0);
  await p.setInputFiles('#convFile', FIX); await p.waitForSelector('#importConv'); await p.click('#importConv'); await p.waitForSelector('#cvList');
  const missing = truth.turns.filter((t) => t.kind === 'missing' || t.kind === 'image').length;
  const items = await p.$$eval('#cvList > li', (l) => l.map((x) => x.classList.contains('gap') ? 'gap' : 'turn'));
  const expect = truth.turns.map((t) => t.kind === 'missing' || t.kind === 'image' ? 'gap' : 'turn');
  check('missing messages are shown in their original places', JSON.stringify(items) === JSON.stringify(expect), items.join(','));
  check('the completeness line counts what is missing', new RegExp('Partial record: ' + missing + ' messages missing').test(await p.textContent('#completeness')), await p.textContent('#completeness'));
  const prov = await p.textContent('#card-T001 .card-prov');
  check('the provenance line names the printed PDF and its page, and says no time is known (not "pasted conversation")', /^From the printed PDF, page 1 · no time in a PDF$/.test(prov.trim()) && !/pasted conversation/.test(await p.textContent('#cvList')), prov);

  /* navigation */
  check('cards start collapsed, with a snippet', (await p.$$eval('#cvList details.card[open]', (d) => d.length)) === 0 && /Synthetic prompt 1/.test(await p.textContent('#card-T001 .card-snippet')));
  await p.click('#cvExpand'); await p.waitForTimeout(100);
  check('Expand all opens every card', (await p.$$eval('#cvList details.card', (d) => d.every((x) => x.open))));
  await p.click('#cvCollapse'); await p.waitForTimeout(100);
  check('Collapse all closes them', (await p.$$eval('#cvList details.card[open]', (d) => d.length)) === 0);
  await p.fill('#cvSearch', 'synthetic_3'); await p.waitForTimeout(300);
  check('local search finds the message with that code, and opens it', (await p.$$eval('#cvList > li', (l) => l.length)) === 1 && /1 of \d+ shown/.test(await p.textContent('#cvCount')) && await p.isVisible('#cvList .turn-text'));
  await p.fill('#cvSearch', ''); await p.waitForTimeout(300);
  await p.selectOption('#cvFilter', 'missing'); await p.waitForTimeout(100);
  check('the Missing filter lists only the gaps', (await p.$$eval('#cvList > li', (l) => l.every((x) => x.classList.contains('gap')) && l.length)) === missing);
  await p.selectOption('#cvFilter', 'ai'); await p.waitForTimeout(100);
  check('the AI responses filter lists only responses', await p.$$eval('#cvList > li', (l) => l.every((x) => /AI response/.test(x.textContent))));
  await p.selectOption('#cvFilter', 'all'); await p.waitForTimeout(100);

  /* repair one gap by pasting */
  const g1 = await p.$eval('#cvList > li.gap', (x) => x.id.replace('gap-', ''));
  await p.click('#gap-' + g1 + ' summary');
  await p.fill('#rp-' + g1, 'Synthetic restored response, pasted by the researcher.');
  await p.click('#rpGo-' + g1); await p.waitForTimeout(500);
  let s = await cur();
  const rt = s.turns.find((t) => t.via === 'repair');
  check('the message is restored in its place, marked as supplied by the researcher', rt && rt.fillsGap === g1 && /Restored as T\d+/.test(await p.textContent('#status')));
  check('its provenance line says who supplied it, when, and that no interaction time is known', /^Restored by you on .+, pasted into the gap \(page \d+ of the source\) · no interaction time$/.test((await p.textContent('#card-' + rt.turnId + ' .card-prov')).trim()), await p.textContent('#card-' + rt.turnId + ' .card-prov'));
  check('the completeness line is updated', new RegExp('Partial record: ' + (missing - 1) + ' messages? missing').test(await p.textContent('#completeness')) && /Restored so far: 1 \(1 pasted by you/.test(await p.textContent('#completeness')));
  /* 0.4.2: supplementing from another copy is gone */
  check('there is no way to add messages from another copy', !(await p.$('#supBox')) && !/Supplement from another copy/.test(await p.textContent('main')));
  const refused = await p.evaluate(() => new Promise((res) => chrome.runtime.sendMessage({ type: 'supplementPlan', id: 'x', turns: [] }, (r) => res(r))));
  check('and the service worker no longer offers it', !refused || refused.ok === false, refused);

  /* a session supplemented with 0.4.1 stays readable, and its supplementary messages can be withdrawn safely */
  await sw.evaluate(async () => {
    const { activeId } = await chrome.storage.local.get('activeId'); const s = await self.SPLC.db.get(activeId);
    const I = self.SPLC.session._internal, RP = self.SPLC.repair, now = new Date().toISOString();
    const open = RP.sequence(s).filter((x) => x.kind === 'gap');
    open.forEach((x, k) => {
      const t = I.addTurn(s, { role: x.role || 'ai' }, 'Synthetic message ' + (k + 1) + ' from a 0.4.1 supplementary copy.', 'fill:' + x.gap.id, null, now);
      Object.assign(t, { via: 'supplement', fillsGap: x.gap.id, seq: x.gap.seq, supplied: { at: now, method: 'from a supplementary copy confirmed by the researcher', supplement: 'SUP-01', source: 'a pasted copy', gapPage: x.gap.page, gapKind: x.gap.kind } });
      x.gap.filledBy.push(t.turnId); x.gap.resolved = true; x.gap.resolved_by = t.turnId;
    });
    RP.reorder(s);
    s.supplements = [{ id: 'SUP-01', label: 'a pasted copy', kind: 'paste', at: now, incoming: 0, matched: 0, applied: { fills: open.length, inserts: 0, differences: 1 } }];
    s.discrepancies = [{ turnId: 'T002', status: 'conflict', text: 'A differently worded synthetic response.', supplement: 'SUP-01', at: now, resolved: false }];
    await self.SPLC.db.put(s);
  });
  await p.reload(); await p.waitForSelector('#legacySup');
  s = await cur();
  const before = s.turns.filter((t) => t.via !== 'supplement').map((t) => t.turnId + '|' + t.text);
  const legacyTurn = s.turns.find((t) => t.via === 'supplement');
  check('a 0.4.1 supplemented session opens, with its messages in place and their source named', /^From a pasted copy \(SUP-01\), confirmed by you on .+ · fills a missing message/.test((await p.textContent('#card-' + legacyTurn.turnId + ' .card-prov')).trim()) && /No message is still missing/.test(await p.textContent('#completeness')));
  check('it explains that adding from another copy is no longer offered, and offers to remove those messages', /no longer offered/.test(await p.textContent('#legacySup')) && await p.isVisible('#withdraw-SUP-01'));
  await p.click('#withdraw-SUP-01'); await p.waitForTimeout(500);
  s = await cur();
  check('removing them leaves every original and researcher-restored message unchanged', JSON.stringify(s.turns.map((t) => t.turnId + '|' + t.text)) === JSON.stringify(before) && !s.turns.some((t) => t.via === 'supplement'));
  check('the gaps they filled are open again, and the difference from that copy is withdrawn', new RegExp('Partial record: ' + (missing - 1) + ' messages? missing').test(await p.textContent('#completeness')) && s.discrepancies.length === 0 && s.supplements[0].withdrawnAt && !(await p.$('#legacySup')));
  check('the withdrawal is recorded', s.events.some((e) => e.type === 'supplement_withdrawn'));

  /* content origins */
  await p.click('#card-T001 summary'); await p.waitForTimeout(100);
  await p.click('#card-T001 details.origins > summary');
  await p.selectOption('#card-T001 details.origins select', 'external_ai');
  await p.fill('#card-T001 details.origins input[type=text]', 'another AI system');
  await p.click('#card-T001 details.origins button:has-text("Declare")'); await p.waitForTimeout(400);
  s = await cur();
  check('material from elsewhere is declared, and the message is unchanged', s.turns[0].contentOrigins && s.turns[0].contentOrigins[0].type === 'external_ai' && s.turns[0].role === 'researcher' && /material from elsewhere/.test(await p.textContent('#card-T001 summary')));
  check('the speaker is described as who submitted the message', /Speaker: submitted by the researcher/.test(await p.textContent('#card-T001')));

  /* the record, a backup and a restore */
  const rec = await sw.evaluate(async () => { const { activeId } = await chrome.storage.local.get('activeId'); return self.SPLC.record.build(await self.SPLC.db.get(activeId)); });
  check('the record is valid, with each source told apart', P.validateRecord(rec).length === 0 && rec.turns.some((t) => t.provenance.origin === 'researcher_reported' && /pasted into the place of a message missing/.test(t.provenance.source_ref)) &&
    rec.turns.some((t) => t.provenance.origin === 'system_recorded' && /printed to PDF, page/.test(t.provenance.source_ref)) &&
    rec.turns.every((t) => t.timestamp === null) && rec.coverage.status === 'partial' && rec.turns[0].content_origins[0].type === 'external_ai');
  const [bk] = await Promise.all([p.waitForEvent('download'), p.click('text=Back up all sessions')]);
  const backupPath = await bk.path();
  await p.click('text=Delete all sessions'); await p.waitForTimeout(400);
  await p.setInputFiles('#rsFile', backupPath); await p.waitForTimeout(600);
  const rec2 = await sw.evaluate(async () => { const all = await self.SPLC.db.all(); return self.SPLC.record.build(all[0]); });
  check('a backup restores every source, gap and declaration exactly', JSON.stringify(rec2.turns) === JSON.stringify(rec.turns) && JSON.stringify(rec2.gaps) === JSON.stringify(rec.gaps) && JSON.stringify(rec2.events) === JSON.stringify(rec.events));

  /* transfer to the Lab: provenance and declarations arrive */
  const sid = (await sw.evaluate(async () => (await self.SPLC.db.all())[0].id));
  await sw.evaluate(async (x) => { const s = await self.SPLC.db.get(x.sid); s.reviewed = true; s.approvedAt = new Date().toISOString(); await self.SPLC.db.put(s); await chrome.storage.local.set({ labAddress: x.spl, activeId: x.sid }); }, { sid, spl: SPL });
  await p.reload(); await p.waitForSelector('text=Your sessions');
  const [lab] = await Promise.all([ctx.waitForEvent('page'), p.click('text=Transfer to Scholarly Prompt Lab')]);
  lab.on('dialog', (d) => d.accept());
  await lab.waitForSelector('#ciBody button:has-text("Add as a new conversation")', { timeout: 20000 }).catch(async (e) => { console.log('LAB SHOWS:', (await lab.textContent('body').catch(() => '')).slice(0, 600)); throw e; });
  await lab.click('#ciBody button:has-text("Add as a new conversation")'); await lab.waitForTimeout(1200);
  const conv = await lab.evaluate(() => { const all = window.LAB_CONV.all(); const c = all[all.length - 1]; return { origins: c.turns[0].contentOrigins, refs: c.turns.map((t) => t.provenance.origin + '|' + t.provenance.source_ref), gaps: c.gaps.map((g) => g.resolved) }; });
  check('the Lab keeps the provenance of every message, the gaps (restored and open) and the declaration', conv.origins.length === 1 && conv.refs.some((r) => /^researcher_reported\|.*pasted into the place/.test(r)) && conv.gaps.some(Boolean) && conv.gaps.some((g) => !g), conv);
  await lab.evaluate(() => { const b = document.querySelector('button.cv-mode, #logMode button[data-mode="conv"]'); if (b) b.click(); });
  check('the Lab shows the declaration on the message', /Material from elsewhere, as declared by the researcher/.test(await lab.textContent('body')));
  await lab.close();

  /* thousands of turns stay responsive */
  const t0 = Date.now();
  await sw.evaluate(async () => {
    const S = self.SPLC.session, turns = [];
    for (let i = 1; i <= 1500; i++) turns.push({ role: 'researcher', text: 'Synthetic question ' + i, status: 'recovered', pages: [i, i] }, { role: 'ai', text: i % 4 ? 'Synthetic answer ' + i : '', status: i % 4 ? 'recovered' : 'missing', pages: [i, i] });
    const s = S.create({ companionVersion: '0.4.1', title: 'Synthetic long conversation' }); S.fromPaste(s, turns, { input: 'file', fileType: 'PDF' });
    await self.SPLC.db.put(s); await chrome.storage.local.set({ activeId: s.id });
  });
  await p.reload(); await p.waitForSelector('#cvList'); const renderMs = Date.now() - t0;
  await p.fill('#cvSearch', 'Synthetic answer 1499'); const ts = Date.now(); await p.waitForFunction(() => /1 of 3000 shown/.test(document.getElementById('cvCount').textContent)); const searchMs = Date.now() - ts;
  check('3,000 turns: the panel shows the conversation and searches it quickly', renderMs < 5000 && searchMs < 2000, { renderMs, searchMs });

  check('no errors in the panel', !errs.length, errs);
  await ctx.close();
  console.log(failures ? failures + ' check(s) failed' : 'all checks passed');
  process.exitCode = failures ? 1 : 0;
})().catch((e) => { console.error('FAILED', e); process.exit(1); });
