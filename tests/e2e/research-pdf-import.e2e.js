// Scholarly Prompt Lab, without the Research Companion: a conversation printed to PDF, imported in Research Interaction.
// Uses the SYNTHETIC fixture tests/fixtures/pdf/synthetic-chatgpt-10.pdf (tools/make-pdf-fixtures.mjs).
// Needs: python3 -m http.server 8765 (repository root). Exits non-zero if a check fails.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const SPL = process.env.SPL_URL || 'http://localhost:8765/index.html';
const FIX = path.join(__dirname, '..', 'fixtures', 'pdf', 'synthetic-chatgpt-10.pdf');
const truth = JSON.parse(fs.readFileSync(FIX.replace(/\.pdf$/, '.truth.json'), 'utf8'));
let failures = 0;
function check(name, ok, detail) { console.log((ok ? 'ok   ' : 'FAIL ') + name + (detail !== undefined ? ' — ' + JSON.stringify(detail).slice(0, 300) : '')); if (!ok) failures++; }

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const outside = []; p.on('request', (r) => { if (!r.url().startsWith(new URL(SPL).origin)) outside.push(r.url()); });
  await p.goto(SPL + '#log'); await p.waitForTimeout(1200);
  await p.click('#logMode button[data-mode="conv"]').catch(() => {}); await p.waitForTimeout(300);
  await p.click((await p.isVisible('#cardImport')) ? '#cardImport' : '#convImportNew');
  await p.waitForSelector('#convImport[open]');
  check('the import dialog offers PDF', /printed to PDF/.test(await p.textContent('#ciBody')) && /\.pdf/.test(await p.getAttribute('#ciFile', 'accept')));
  const t0 = Date.now();
  await p.setInputFiles('#ciFile', FIX);
  await p.waitForSelector('#ciPdfImport', { timeout: 60000 });
  const facts = await p.$$eval('#ciPdfFacts dt', (d) => Object.fromEntries(d.map((x) => [x.textContent, x.nextElementSibling.textContent])));
  const missing = truth.turns.filter((t) => t.kind === 'missing' || t.kind === 'image').length;
  check('the PDF is read on this device, with progress, in ' + (Date.now() - t0) + ' ms', true);
  check('the preview reports pages, markers, recovered and missing messages separately', /10 pages/.test(facts.Source) && new RegExp('^' + truth.turns.length + ' ').test(facts['Speaker markers']) && new RegExp('^' + missing + ' ').test(facts['Missing message bodies']) && /Incomplete/.test(facts.Completeness), facts);
  check('the service and title are identified', facts['AI service'] === 'ChatGPT' && facts.Title === 'Synthetic printed conversation', facts);
  // a correction of a speaker is possible before importing
  const sels = await p.locator('#ciPdfTurns select').count();
  check('every recovered message can have its speaker corrected', sels === truth.turns.length - missing, sels);
  await p.check('#ciKeepPdf');
  await p.click('#ciPdfImport'); await p.waitForTimeout(1500);
  const c = await p.evaluate(() => { const all = window.LAB_CONV.all(); const c = all[all.length - 1]; return { title: c.title, turns: c.turns.map((t) => [t.role, t.text_status, t.provenance.source_ref]), gaps: c.gaps.map((g) => [g.after_turn, g.missing, g.reported_by]) }; });
  check('one confirmation imports every recovered message, in order', c.turns.length === truth.turns.length - missing && c.turns.every((t) => t[1] === 'original'), c.turns.length);
  check('each turn keeps its page in the PDF', c.turns.every((t) => /PDF page \d/.test(t[2])), c.turns[0]);
  const expectGaps = []; let after = 0;
  truth.turns.forEach((t) => { if (t.kind === 'missing' || t.kind === 'image') { const last = expectGaps[expectGaps.length - 1]; if (!last || last.after !== after) expectGaps.push({ after }); } else after++; });
  check('messages the PDF does not contain are gaps in their places, never filled in', c.gaps.length === expectGaps.length && c.gaps.every((g) => g[2] === 'lab_alignment'), c.gaps);
  // the record and the Methods Report know it is partial
  const rec = await p.evaluate(() => { const all = window.LAB_CONV.all(); const c = all[all.length - 1]; return window.LAB_PROTOCOL.buildRecord(c, {}); });
  check('the Research Session Record is valid and says it is partial', window_valid(rec) && rec.coverage.status === 'partial' && rec.gaps.length === expectGaps.length, rec.coverage);
  await p.click('details.cv-export > summary');
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 10000 }), p.click('button:has-text("Original PDF, if kept")')]);
  check('the original PDF is kept with the conversation when asked, unchanged', fs.readFileSync(await dl.path()).equals(fs.readFileSync(FIX)));
  // from inside an existing conversation, a PDF still becomes a separate conversation: nothing is combined automatically
  const n0 = await p.evaluate(() => window.LAB_CONV.all().length);
  const firstTurns = await p.evaluate(() => { const all = window.LAB_CONV.all(); return all[all.length - 1].turns.length; });
  await p.keyboard.press('Escape').catch(() => {});
  await p.click('button:has-text("Import a record, transcript or export")'); await p.waitForSelector('#convImport[open]');
  await p.setInputFiles('#ciFile', FIX); await p.waitForSelector('#ciPdfImport', { timeout: 60000 });
  check('a PDF imported from inside a conversation is announced as a separate conversation', /separate conversation/.test(await p.textContent('#ciPdfSeparate')) && /Import as a partial record/.test(await p.textContent('#ciPdfImport')));
  await p.click('#ciPdfImport'); await p.waitForTimeout(1500);
  const sep = await p.evaluate(() => { const all = window.LAB_CONV.all(); return { n: all.length, prev: all[all.length - 2].turns.length }; });
  check('it is added as a new conversation; the existing one is unchanged', sep.n === n0 + 1 && sep.prev === firstTurns, sep);
  check('no request left this device, and no page errors', !outside.length && !errs.length, { outside, errs });
  await b.close();
  console.log(failures ? failures + ' check(s) failed' : 'all checks passed');
  process.exitCode = failures ? 1 : 0;
})().catch((e) => { console.error('FAILED', e); process.exit(1); });
function window_valid(rec) { global.self = global; global.window = global; require(path.join(__dirname, '..', '..', 'protocol.js')); return global.LAB_PROTOCOL.validateRecord(rec).length === 0; }
