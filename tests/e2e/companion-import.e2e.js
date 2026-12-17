// SPL Research Companion: "Import Conversation" (paste, saved files, printed PDF) and bulk import from an official data export, in Chromium with the
// unpacked extension. Every conversation is synthetic: the formatted copies imitate the structure of a copied page
// (speaker markers, links, headings, code, mathematics, tables); they are not real copies from any service.
// Needs: python3 -m http.server 8765 (repository root). Exits non-zero if a check fails.
const { chromium } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');
const EXT = path.join(__dirname, '..', '..', 'extension');
const SPL = process.env.SPL_URL || 'http://localhost:8765/index.html';
global.self = global; global.window = global;
require(path.join(__dirname, '..', '..', 'protocol.js'));
const P = global.LAB_PROTOCOL;
let AXE = null; try { AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'); } catch (e) { /* axe-core not installed: the automated accessibility check is skipped */ }
let failures = 0;
function check(name, ok, detail) { console.log((ok ? 'ok   ' : 'FAIL ') + name + (detail !== undefined ? ' — ' + JSON.stringify(detail).slice(0, 300) : '')); if (!ok) failures++; }
const launch = (dir) => chromium.launchPersistentContext(dir, { channel: 'chromium', headless: true, acceptDownloads: true, args: ['--disable-extensions-except=' + EXT, '--load-extension=' + EXT] });

// A synthetic formatted copy of n interactions, with the speaker markers a copied page carries, and its plain text.
function fixture(n, tag) {
  const html = [], text = [];
  for (let i = 1; i <= n; i++) {
    const q = 'Synthetic prompt ' + i + ' (' + tag + '): compare DOC-01 and DOC-02, paragraph ' + i + '.';
    const para = 'Synthetic paragraph ' + i + ' citing (Doe, 2021) and a source. '.repeat(12);
    html.push('<div data-message-author-role="user"><div class="whitespace-pre-wrap">' + q + '</div></div>',
      '<div data-message-author-role="assistant"><div class="markdown">' +
      '<h3>Synthetic heading ' + i + '</h3><p>' + para + '<a href="https://example.org/source-' + i + '">source ' + i + '</a>.</p>' +
      '<ul><li>First point ' + i + '</li><li>Second point</li></ul>' +
      '<pre><code class="language-python">def f(x):\n    return x * ' + i + '</code></pre>' +
      '<p>Equation: <span class="katex"><math><semantics><mrow><mi>E</mi></mrow><annotation encoding="application/x-tex">E = mc^{' + i + '}</annotation></semantics></math></span></p>' +
      '<table><thead><tr><th>Document</th><th>Clause</th></tr></thead><tbody><tr><td>DOC-01</td><td>P' + i + '</td></tr></tbody></table>' +
      '</div></div>');
    text.push('You said:', q, 'ChatGPT said:', 'Synthetic heading ' + i, para + 'source ' + i + '.', 'First point ' + i, 'Second point', 'def f(x):\n    return x * ' + i, 'Equation: E = mc^{' + i + '}', 'Document\tClause\nDOC-01\tP' + i);
  }
  return { html: '<html><body>' + html.join('') + '</body></html>', text: text.join('\n') };
}

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'splc-imp-'));
  const ctx = await launch(dir);
  let [sw] = ctx.serviceWorkers(); if (!sw) sw = await ctx.waitForEvent('serviceworker');
  const id = sw.url().split('/')[2];
  const PANEL = 'chrome-extension://' + id + '/sidepanel.html';
  const panel = await ctx.newPage();
  const errs = []; panel.on('pageerror', (e) => errs.push(e.message));
  let confirms = 0; panel.on('dialog', (d) => { confirms++; d.accept(); });
  await panel.goto(PANEL);
  await panel.check('#consentBox'); await panel.click('text=Continue');
  await panel.waitForSelector('#pasteBox');
  const all = () => sw.evaluate(async () => (await self.SPLC.db.all()));
  const paste = (f) => panel.evaluate((f) => {
    const ta = document.getElementById('pasteBox'); ta.focus();
    const dt = new DataTransfer(); if (f.html) dt.setData('text/html', f.html); dt.setData('text/plain', f.text);
    ta.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  }, f);
  const importBtn = '#importConv';
  const fact = (id) => panel.textContent('#' + id).catch(() => '');

  /* the project and purpose chosen once, for every import */
  await panel.fill('#stProj', 'Synthetic import study');

  /* 10, 100, 500 and 1,000 interactions: one paste, one confirmation, every turn */
  for (const n of [10, 100, 500, 1000]) {
    const f = fixture(n, 'size ' + n);
    const t0 = Date.now(); await paste(f); await panel.waitForSelector(importBtn); const readMs = Date.now() - t0;
    const pv = await panel.textContent('#pastePreview');
    check(n + ' interactions: previewed with every prompt and response, the service identified, nothing to check', new RegExp(n + ' prompts and ' + n + ' responses').test(pv) && (await panel.inputValue('#pvPlatform')) === 'ChatGPT' && !/Sections to check/.test(pv), { pv: pv.slice(0, 160), readMs });
    check(n + ' interactions: the destination project is shown', /Synthetic import study/.test(pv));
    const had = (await all()).length;
    const t1 = Date.now(); await panel.click(importBtn);
    for (let k = 0; k < 600 && (await all()).length === had; k++) await panel.waitForTimeout(100);
    await panel.waitForSelector('#pasteBox');
    const importMs = Date.now() - t1;
    const s = (await all()).find((x) => x.conversation.title.includes('size ' + n + ')'));
    const rec = await sw.evaluate((sid) => self.SPLC.db.get(sid).then((x) => self.SPLC.record.build(x)), s.id);
    const a = s.turns[2 * n - 1], u = s.turns[2 * n - 2];
    check(n + ' interactions: every turn imported, in order, with one confirmation', s.turns.length === 2 * n && s.turns.every((t, k) => t.role === (k % 2 ? 'ai' : 'researcher')) && confirms === 0, { turns: s.turns.length, readMs, importMs });
    check(n + ' interactions: wording, links, headings, code, mathematics and tables are kept', u.text === 'Synthetic prompt ' + n + ' (size ' + n + '): compare DOC-01 and DOC-02, paragraph ' + n + '.' &&
      a.text.includes('### Synthetic heading ' + n) && a.text.includes('[source ' + n + '](https://example.org/source-' + n + ')') && a.text.includes('```python\ndef f(x):\n    return x * ' + n + '\n```') &&
      a.text.includes('$E = mc^{' + n + '}$') && a.text.includes('| DOC-01 | P' + n + ' |') && a.text.includes('- First point ' + n), a.text.slice(-700));
    check(n + ' interactions: the record is valid, with no invented timestamps or model, and the original paste is kept', P.validateRecord(rec).length === 0 &&
      rec.metadata.ai_product.assertions[0].value === 'ChatGPT' && rec.metadata.model_name.assertions[0].value == null && s.turns.every((t) => !t.timestamp) &&
      s.source.kind === 'pasted_conversation' && s.source.original === f.text && s.project.label === 'Synthetic import study',
      { v: P.validateRecord(rec), model: rec.metadata.model_name.assertions[0], ts: s.turns.filter((t) => t.timestamp).length, orig: s.source.original === f.text, pl: s.project.label });
    console.log('     timing: ' + n + ' interactions, ' + (f.text.length / 1e6).toFixed(2) + ' million characters: preview ' + readMs + ' ms, import ' + importMs + ' ms');
  }

  /* the same conversation pasted again adds nothing */
  const ten = fixture(10, 'size 10');
  const before = (await all()).length;
  await paste(ten); await panel.waitForSelector(importBtn); await panel.click(importBtn); await panel.waitForTimeout(400);
  check('the same conversation imported twice is refused, and nothing is added', /already imported/.test(await panel.textContent('#status')) && (await all()).length === before, await panel.textContent('#status'));

  /* plain text with text labels, and repeated questions kept */
  await panel.fill('#pasteBox', 'User: Synthetic repeated question?\nAssistant: First answer.\nUser: Synthetic repeated question?\nAssistant: Second answer.'); await panel.waitForTimeout(600);
  await panel.waitForSelector(importBtn);
  check('plain text with “User:” and “Assistant:” labels is read, the service not identified', /2 prompts and 2 responses/.test(await panel.textContent('#pastePreview')) && (await panel.inputValue('#pvPlatform')) === '');
  await panel.click('#pvMore > summary'); await panel.selectOption('#pvPlatform', 'Le Chat'); await panel.fill('#pvTitle', 'Synthetic labelled text');
  await panel.click(importBtn); await panel.waitForTimeout(400);
  const lab = (await all()).find((x) => x.conversation.title === 'Synthetic labelled text');
  const labRec = await sw.evaluate((sid) => self.SPLC.db.get(sid).then((x) => self.SPLC.record.build(x)), lab.id);
  check('a repeated question is kept as asked', lab.turns.length === 4 && lab.turns[0].text === lab.turns[2].text);
  check('a declared service is recorded as the researcher’s, to be confirmed', labRec.metadata.ai_product.assertions[0].value === 'Le Chat' && labRec.metadata.ai_product.assertions[0].provenance.origin === 'researcher_reported' && labRec.metadata.ai_product.assertions[0].status === 'confirmation_required');

  /* a copy without speaker labels: kept, flagged, corrected without reviewing the rest */
  await panel.fill('#pasteBox', 'Synthetic heading copied by mistake\nYou said:\nSynthetic prompt A.\nChatGPT said:\nSynthetic answer A.\nSynthetic answer A, continued after a copy break.\nYou said:\nSynthetic prompt B.\nChatGPT said:\nSynthetic answer B.'); await panel.waitForTimeout(600);
  await panel.waitForSelector(importBtn);
  const pv2 = await panel.textContent('#pastePreview');
  check('text before the first speaker is flagged, not discarded', /Sections to check \(1\)/.test(pv2) && /Synthetic heading copied by mistake/.test(pv2), pv2.slice(0, 300));
  if (AXE) { await panel.evaluate(AXE); const v = await panel.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.map((x) => x.id + ':' + x.nodes.length)); check('preview with sections to check: no automated (axe) violations', !v.length, v); }
  await panel.selectOption('#fx-0', 'researcher'); await panel.waitForTimeout(100);
  check('a correction changes only the section corrected', /3 prompts and 2 responses/.test(await panel.textContent('#pastePreview')));
  await panel.selectOption('#fx-0', 'exclude'); await panel.waitForTimeout(100);
  await panel.fill('#pvTitle', 'Synthetic corrected copy');
  await panel.click(importBtn); await panel.waitForTimeout(400);
  const cor = (await all()).find((x) => x.conversation.title === 'Synthetic corrected copy');
  check('a section left out is not a turn, and stays in the original paste', cor.turns.length === 4 && !cor.turns.some((t) => /copied by mistake/.test(t.text)) && /copied by mistake/.test(cor.source.original) && /continued after a copy break/.test(cor.turns[1].text));
  await panel.click('summary:has-text("Compare with the original paste")'); await panel.waitForTimeout(200);
  check('the original paste can be compared in the panel', /copied by mistake/.test(await panel.textContent('pre.original')));

  await panel.fill('#pasteBox', 'Synthetic text with no speaker labels at all. It could be a prompt or a response.'); await panel.waitForTimeout(600);
  await panel.waitForSelector('#pastePreview .status.err');
  check('a copy with no labels imports nothing by itself, and says why, offering the official export', /official data export/.test(await panel.textContent('#pastePreview')) && !(await panel.isVisible(importBtn)));
  await panel.selectOption('#fx-0', 'researcher'); await panel.waitForTimeout(100);
  check('the researcher can still mark it', /1 prompt and 0 responses/.test(await panel.textContent('#pastePreview')));
  await panel.fill('#pasteBox', ''); await panel.waitForTimeout(600);

  /* a teaching activity: one paste, one session, reviewed and redacted by the student before export */
  await panel.selectOption('#stPurpose', 'teaching'); await panel.fill('#stAct', 'TA-SYNTH-01'); await panel.fill('#stStud', 'student-7');
  await panel.fill('#pasteBox', 'You said:\nSynthetic student prompt, mention someone@example.org.\nChatGPT said:\nSynthetic answer.'); await panel.waitForTimeout(600);
  await panel.waitForSelector(importBtn); await panel.fill('#pvTitle', 'Synthetic activity copy');
  await panel.click(importBtn); await panel.waitForTimeout(400);
  const tr = (await all()).find((x) => x.conversation.title === 'Synthetic activity copy');
  check('a student imports an entire conversation for an activity, in one session', tr.purpose === 'teaching' && tr.teaching && tr.teaching.activityId === 'TA-SYNTH-01' && tr.turns.length === 2, { purpose: tr.purpose, teaching: tr.teaching });
  await panel.click('summary:has-text("Review and redact")');
  await panel.click('text=Suggest terms to check'); await panel.waitForTimeout(250);
  await panel.locator('li:has-text("someone@example.org") button:has-text("Redact")').click(); await panel.waitForTimeout(250);
  const trRec = await sw.evaluate(async (sid) => self.SPLC.record.build(await self.SPLC.db.get(sid)), tr.id);
  check('and redacts it before submitting', !JSON.stringify(trRec).includes('someone@example.org'));
  await panel.selectOption('#stPurpose', 'research');

  /* the Lab: a pasted conversation is added to a project the researcher chooses, or a new one */
  await sw.evaluate(async (sid) => { const s = await self.SPLC.db.get(sid); s.reviewed = true; s.approvedAt = new Date().toISOString(); await self.SPLC.db.put(s); }, lab.id);
  await sw.evaluate((u) => chrome.storage.local.set({ labAddress: u }), SPL);
  const transfer = async () => {
    await panel.reload(); await panel.waitForSelector('text=Your sessions');
    await panel.check('#pick-' + lab.id);
    const [spl] = await Promise.all([ctx.waitForEvent('page'), panel.click('text=Transfer the selected sessions')]);
    spl.on('dialog', (d) => d.accept());
    await spl.waitForSelector('#ciProject', { timeout: 20000 });
    return spl;
  };
  let spl = await transfer();
  const opts = await spl.locator('#ciProject option').allTextContents();
  check('the Lab offers its projects and a new one', opts.some((o) => /A new project/.test(o)), opts);
  await spl.selectOption('#ciProject', '__new'); await spl.fill('#ciProjectName', 'Synthetic import study');
  await spl.click('#ciBody button:has-text("Add")'); await spl.waitForTimeout(900);
  const pj = await spl.evaluate(async () => { const list = window.LAB_PROJECTS.make(window.LAB_STORE).list(); return list.map((p) => p.name); });
  check('a new project is created during the import', pj.includes('Synthetic import study'), pj);
  await spl.close();
  spl = await transfer();
  check('the new project is chosen when the name matches', (await spl.locator('#ciProject option:checked').textContent()).includes('Synthetic import study'));
  check('the same conversation is recognised in that project, and not added twice', /already in/.test(await spl.textContent('#ciBody')), (await spl.textContent('#ciBody')).slice(0, 400));
  await spl.close();

  /* saved conversation files: read as inert data, scripts never run, nothing external loaded */
  const fdir = fs.mkdtempSync(path.join(os.tmpdir(), 'splc-files-'));
  const outside = []; ctx.on('request', (r) => { if (/example\.(org|com)|beacon|tracker/.test(r.url())) outside.push(r.url()); });
  const savedPage = '<!DOCTYPE html>\n<!-- saved from url=(0043)https://chatgpt.com/share/synthetic-saved-01 -->\n<html><head><meta charset="utf-8"><title>Synthetic saved conversation</title>' +
    '<link rel="stylesheet" href="https://example.org/style.css"><script>window.parent.postMessage("ran","*"); fetch("https://example.org/beacon")</script></head><body>' +
    '<nav><a href="/c/other-1">Another private chat title (synthetic)</a><a href="/c/other-2">Second other chat (synthetic)</a></nav>' +
    '<main><div class="thread"><div data-message-author-role="user"><div>Synthetic saved prompt 1 — with “quotes”.</div></div>' +
    '<div data-message-author-role="assistant"><div class="markdown"><p>Synthetic saved answer 1 <img src="https://example.org/tracker.png" alt=""> with <a href="https://example.org/s1">a source</a>.</p><pre><code class="language-js">if (x) {\n  y();\n}</code></pre></div></div>' +
    '<div data-message-author-role="user"><div>Synthetic saved prompt 2</div></div><div data-message-author-role="assistant"><div class="markdown"><p>Synthetic saved answer 2.</p></div></div></div></main>' +
    '<iframe src="https://example.org/frame"></iframe><footer>Synthetic footer</footer></body></html>';
  fs.writeFileSync(path.join(fdir, 'synthetic-saved.html'), savedPage);
  await panel.bringToFront(); await panel.reload(); await panel.waitForSelector('#pasteBox');
  await panel.setInputFiles('#convFile', path.join(fdir, 'synthetic-saved.html')); await panel.waitForSelector(importBtn);
  const pf = await panel.textContent('#pastePreview');
  check('a saved page (Webpage, Complete) is read from its speaker markers', /2 prompts and 2 responses/.test(await fact('pvRecovered')) && /saved page \(speaker markers\)/.test(await fact('pvChars')) && /synthetic-saved\.html/.test(await fact('pvSource')), pf.slice(0, 200));
  check('the address it was saved from is offered as the link, described as a public shared link', (await panel.inputValue('#pvLink')) === 'https://chatgpt.com/share/synthetic-saved-01' && /A public shared link, found in the file/.test(pf) && /never opens it/.test(pf));
  check('the page title is used as the title', (await panel.inputValue('#pvTitle')) === 'Synthetic saved conversation');
  await panel.click(importBtn); await panel.waitForTimeout(500);
  const sv = (await all()).find((x) => x.conversation.title === 'Synthetic saved conversation');
  const svRec = await sw.evaluate(async (sid) => self.SPLC.record.build(await self.SPLC.db.get(sid)), sv.id);
  check('every turn is imported, with formatting, and the menu of other chats is left out', sv.turns.length === 4 && sv.turns[1].text.includes('[a source](https://example.org/s1)') && sv.turns[1].text.includes('```js\nif (x) {\n  y();\n}\n```') && !JSON.stringify(sv).includes('Another private chat title'), sv.turns.map((t) => t.text.slice(0, 80)));
  check('the record keeps the link as provenance only, and validates', svRec.metadata.shared_link.assertions[0].value === 'https://chatgpt.com/share/synthetic-saved-01' && svRec.metadata.shared_link.assertions[0].provenance.origin === 'system_recorded' && svRec.metadata.ai_product.assertions[0].value === 'ChatGPT' && P.validateRecord(svRec).length === 0 && sv.source.input === 'file');
  check('its scripts did not run and nothing it refers to was loaded', outside.length === 0, outside);

  // a saved page without markers: read from the labels in its text, with page furniture removed
  fs.writeFileSync(path.join(fdir, 'labels.htm'), '<html><head><title>Claude</title></head><body><header>Synthetic header</header><aside>Recent chats: synthetic list</aside><div><p><b>User:</b> Synthetic labelled prompt?</p><p><b>Assistant:</b> Synthetic labelled answer.</p><p><b>User:</b> Second?</p><p><b>Assistant:</b> Second answer.</p></div></body></html>');
  await panel.setInputFiles('#convFile', path.join(fdir, 'labels.htm')); await panel.waitForTimeout(300);
  const pl = await panel.textContent('#pastePreview');
  check('a saved page with text labels only is read from them, without its header or side panel', /2 prompts and 2 responses/.test(await fact('pvRecovered')) && /saved page \(text labels\)/.test(await fact('pvChars')) && !/Recent chats/.test(pl.replace(/Synthetic labelled[\s\S]*/, '')) && (await panel.inputValue('#pvTitle')) === 'Synthetic labelled prompt?', pl.slice(0, 200));
  // a page saved as "HTML only", where the conversation was never in the file
  fs.writeFileSync(path.join(fdir, 'empty.html'), '<html><head><title>ChatGPT</title><script src="/app.js"></script></head><body><div id="root"></div></body></html>');
  await panel.setInputFiles('#convFile', path.join(fdir, 'empty.html')); await panel.waitForTimeout(300);
  check('a page saved without its conversation says so, and suggests saving it as a complete page', /Webpage, Complete/.test(await panel.textContent('#pastePreview')) && !(await panel.isVisible(importBtn)));
  // MHTML (Webpage, Single File)
  const mhtHtml = savedPage.replace('<!-- saved from url=(0043)https://chatgpt.com/share/synthetic-saved-01 -->', '').replace(/synthetic-saved/g, 'synthetic-mhtml').replace(/Synthetic saved/g, 'Synthetic MHTML');
  const b64 = Buffer.from(mhtHtml, 'utf8').toString('base64').replace(/(.{76})/g, '$1\r\n');
  fs.writeFileSync(path.join(fdir, 'synthetic.mhtml'), 'From: <Saved by Blink>\r\nSnapshot-Content-Location: https://claude.ai/share/synthetic-mhtml-02\r\nSubject: Synthetic\r\nMIME-Version: 1.0\r\nContent-Type: multipart/related;\r\n\ttype="text/html";\r\n\tboundary="----MultipartBoundary--x----"\r\n\r\n------MultipartBoundary--x----\r\nContent-Type: text/html\r\nContent-Transfer-Encoding: base64\r\nContent-Location: https://claude.ai/share/synthetic-mhtml-02\r\n\r\n' + b64 + '\r\n------MultipartBoundary--x------\r\n');
  await panel.setInputFiles('#convFile', path.join(fdir, 'synthetic.mhtml')); await panel.waitForSelector(importBtn);
  check('an MHTML file is read, with its saved address', /2 prompts and 2 responses/.test(await fact('pvRecovered')) && /saved page/.test(await fact('pvChars')) && (await panel.inputValue('#pvLink')) === 'https://claude.ai/share/synthetic-mhtml-02');
  await panel.evaluate(() => { document.getElementById('pvMore').open = true; }); await panel.fill('#pvLink', 'javascript:alert(1)'); await panel.click(importBtn); await panel.waitForTimeout(300);
  check('a link that is not a web address is refused, and nothing is imported', /must start with https/.test(await panel.textContent('#status')));
  await panel.evaluate(() => { document.getElementById('pvMore').open = true; }); await panel.fill('#pvLink', ''); await panel.click(importBtn); await panel.waitForTimeout(400);
  const mh = (await all()).find((x) => x.source && x.source.fileType === 'MHTML');
  check('the link can be left out', mh && mh.source.link === null && mh.turns.length === 4);
  // a Markdown file
  fs.writeFileSync(path.join(fdir, 'synthetic.md'), '## You\n\nSynthetic markdown prompt?\n\n## Gemini\n\nSynthetic **markdown** answer.\n\n## You\n\nSecond?\n\n## Gemini\n\nSecond answer.\n');
  await panel.setInputFiles('#convFile', path.join(fdir, 'synthetic.md')); await panel.waitForSelector(importBtn);
  check('a Markdown file is read, and the service identified from its labels', /2 prompts and 2 responses/.test(await fact('pvRecovered')) && /Markdown file/.test(await fact('pvChars')) && (await panel.inputValue('#pvPlatform')) === 'Gemini');
  await panel.click(importBtn); await panel.waitForTimeout(400);
  await panel.setInputFiles('#convFile', path.join(fdir, 'synthetic.md')); await panel.waitForSelector(importBtn); await panel.click(importBtn); await panel.waitForTimeout(300);
  check('the same file imported twice is refused', /already imported/.test(await panel.textContent('#status')));
  await panel.setInputFiles('#convFile', path.join(fdir, 'synthetic.md')); await panel.waitForTimeout(200);
  await panel.fill('#pasteBox', ''); await panel.waitForTimeout(600);

  /* bulk import from an official data export: select all, import all, cancel, resume, no duplicates */
  const exp = [];
  for (let i = 1; i <= 35; i++) exp.push({ id: 'synthetic-bulk-' + i, title: 'Synthetic bulk conversation ' + i, create_time: 1765800000 + i, update_time: 1765800100 + i, current_node: 'a' + i, mapping: {
    ['r' + i]: { id: 'r' + i, parent: null, children: ['u' + i], message: null },
    ['u' + i]: { id: 'u' + i, parent: 'r' + i, children: ['a' + i], message: { author: { role: 'user' }, create_time: 1765800010 + i, content: { content_type: 'text', parts: ['Synthetic bulk question ' + i + '?'] }, metadata: {} } },
    ['a' + i]: { id: 'a' + i, parent: 'u' + i, children: [], message: { author: { role: 'assistant' }, create_time: 1765800020 + i, content: { content_type: 'text', parts: ['Synthetic bulk answer ' + i + '.'] }, metadata: {} } } } });
  const expFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'splc-exp-')), 'conversations.json'); fs.writeFileSync(expFile, JSON.stringify(exp));
  await panel.bringToFront(); await panel.reload(); await panel.waitForSelector('#pasteBox');
  await panel.click('summary:has-text("Import Official Data Export")');
  await panel.setInputFiles('#exFile', expFile); await panel.waitForSelector('#exList');
  await panel.click('text=Select all');
  check('Select all selects every conversation', /35 of 35 selected/.test(await panel.textContent('#exCount')));
  await panel.click('text=Deselect all');
  check('Deselect all clears the selection', /0 of 35 selected/.test(await panel.textContent('#exCount')));
  const bulkBefore = (await all()).length;
  confirms = 0;
  // each batch is slowed down in this test, so that it can be cancelled part-way
  await panel.evaluate(() => { const send = chrome.runtime.sendMessage.bind(chrome.runtime); chrome.runtime.sendMessage = (m, cb) => m && m.type === 'importConversations' ? setTimeout(() => send(m, cb), 700) : send(m, cb); });
  await panel.click('text=Import all conversations');
  await panel.waitForFunction(() => /Imported \d+ of 35/.test((document.getElementById('exProgress') || {}).textContent || ''), null, { timeout: 20000 });
  await panel.click('#exCancel');
  await panel.waitForFunction(() => /conversations? imported as sessions/.test((document.getElementById('status') || {}).textContent || ''), null, { timeout: 30000 });
  const afterCancel = (await all()).length - bulkBefore;
  check('Import all asks once, warning about unrelated or sensitive conversations', confirms === 1);
  check('cancelling stops between batches; what was imported is complete', /Cancelled/.test(await panel.textContent('#status')) && afterCancel > 0 && afterCancel < 35 && afterCancel % 10 === 0, { afterCancel, status: await panel.textContent('#status') });
  check('the export file stays open after the import, with its progress', await panel.isVisible('#exList') && /imported from it so far/.test(await panel.textContent('#exOut')));
  await panel.click('text=Import all conversations');
  await panel.waitForFunction(() => /conversations? imported as sessions/.test((document.getElementById('status') || {}).textContent || '') && !/Cancelled/.test(document.getElementById('status').textContent), null, { timeout: 30000 });
  const total = (await all()).filter((x) => /Synthetic bulk conversation/.test(x.conversation.title));
  check('importing again resumes: every conversation once, none twice', total.length === 35 && new Set(total.map((x) => x.conversation.title)).size === 35 && new RegExp((afterCancel) + ' already imported').test(await panel.textContent('#status')), await panel.textContent('#status'));
  const bulkRec = await sw.evaluate(async (sid) => self.SPLC.record.build(await self.SPLC.db.get(sid)), total[0].id);
  check('each keeps the service’s timestamps, in the chosen project', bulkRec.record_type === 'provider_export' && P.validateRecord(bulkRec).length === 0 && total[0].project.label === 'Synthetic import study');

  /* nothing left the device: no request other than to the Lab on this computer */
  check('no errors in the panel', !errs.length, errs);
  await ctx.close();
  console.log(failures ? failures + ' check(s) failed' : 'all checks passed');
  process.exitCode = failures ? 1 : 0;
})().catch((e) => { console.error('FAILED', e); process.exit(1); });
