const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const DL = fs.mkdtempSync(path.join(require('os').tmpdir(), 'spl-tm-'));
const URL0 = process.env.SPL_URL || 'http://localhost:8765/index.html';
const log = (...a) => console.log(...a);
async function setup(ctx, name, answers) {
  const p = await ctx.newPage();
  p.errs = [];
  p.on('pageerror', e => p.errs.push(name + ' pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') p.errs.push(name + ' console: ' + m.text()); });
  p.on('dialog', d => { if (d.type() === 'prompt') d.accept(p.nextPrompt != null ? String(p.nextPrompt) : ''); else d.accept(); });
  return p;
}
async function grab(p, fn) { const [d] = await Promise.all([p.waitForEvent('download'), fn()]); const f = path.join(DL, d.suggestedFilename()); await d.saveAs(f); return f; }
async function upload(p, fn, file) { const [c] = await Promise.all([p.waitForEvent('filechooser'), fn()]); await c.setFiles(file); await p.waitForTimeout(400); }
async function check(p, label) { const e = await p.evaluate(() => window.LAB_TEACHING_UI && window.LAB_TEACHING_UI.state().lastError); if (e) { log('PANEL ERROR at', label, e); process.exitCode = 1; } }
const status = async (p) => { await p.waitForTimeout(150); return p.evaluate(() => { const a = document.getElementById('tmAnnounce'); return a ? a.textContent : ''; }); };
(async () => {
  const b = await chromium.launch();
  const ic = await b.newContext({ acceptDownloads: true, viewport: { width: 1366, height: 900 } });
  const sc = await b.newContext({ acceptDownloads: true, viewport: { width: 390, height: 844 } });
  const I = await setup(ic, 'instructor', {}), St = await setup(sc, 'student', {});
  await I.goto(URL0);
  await I.fill('#question', 'Research question typed before switching');
  await I.click('#modeTeaching'); await I.waitForSelector('#tmPanel h2');
  // course and roster
  await I.click('#ttab-overview'); await I.locator('#teachingRoot').getByRole('tab', { name: 'Class overview' }).click();
  await I.locator('#teachingRoot').getByLabel('Course code').fill('WRIT 100');
  await I.locator('#teachingRoot').getByLabel('Course title').fill('Introduction to Academic Writing');
  await I.locator('#teachingRoot').getByRole('button', { name: 'Add the course' }).click();
  await I.locator('#teachingRoot').getByRole('button', { name: 'Add 30 pseudonymous students' }).click();
  await I.waitForTimeout(200);
  log('roster rows:', await I.locator('#tmPanel table').nth(1).locator('tbody tr').count());
  await check(I, 'class');
  // activity
  await I.click('#ttab-activities');
  await I.locator('#teachingRoot').getByRole('button', { name: 'New activity' }).click();
  await I.locator('[data-f="act-title"]').fill('Declarations and rights: who is included?');
  await I.locator('#teachingRoot').getByLabel('Course', { exact: true }).selectOption({ index: 1 });
  await I.waitForTimeout(100);
  await I.locator('summary', { hasText: '2. Learning design' }).click();
  await I.locator('[data-f="act-question"]').fill('How do DOC-01 and DOC-02 define who holds rights?');
  await I.locator('[data-f="act-keyConcepts"]').fill('rights; consent; equality');
  await I.locator('summary', { hasText: '3. Source materials' }).click();
  await I.locator('#teachingRoot').getByLabel('Source text').fill('[DOC-01: Declaration A]\nP1: We hold these truths to be self-evident, that all men are created equal.\n[DOC-02: Declaration B]\nP1: We hold these truths to be self-evident: that all men and women are created equal.');
  await I.locator('#teachingRoot').getByLabel('Transfer assessment').check().catch(() => {});
  await I.locator('summary', { hasText: '6. Independent baseline' }).click();
  await I.locator('#teachingRoot').getByRole('button', { name: 'Add a question' }).click();
  await I.locator('#teachingRoot').getByLabel('Question 1 wording').fill('In your own words, who does DOC-01 include when it says "all men"?');
  await I.locator('#teachingRoot').getByRole('button', { name: 'Save as a new version' }).click();
  log('save:', await status(I));
  await check(I, 'designer');
  const pkg = await grab(I, () => I.locator('#teachingRoot').getByRole('button', { name: /^Student package/ }).first().click());
  const pj = JSON.parse(fs.readFileSync(pkg, 'utf8'));
  log('package format', pj.format, 'has instructorNotes?', JSON.stringify(pj).includes('instructorNotes'));
  // student
  await St.goto(URL0);
  await St.click('#modeTeaching'); await St.waitForSelector('#tmPanel h2');
  await St.locator('#teachingRoot').getByRole('button', { name: 'Student', exact: true }).click();
  await St.click('#ttab-activities'); await St.locator('#teachingRoot').getByRole('tab', { name: 'My activities' }).click();
  await upload(St, () => St.locator('#teachingRoot').getByRole('button', { name: 'Open an activity package' }).click(), pkg);
  log('student open:', await status(St));
  await St.locator('#teachingRoot').getByRole('button', { name: 'Work on this activity' }).click();
  await St.locator('#teachingRoot').getByRole('button', { name: 'Start the baseline' }).click();
  await St.locator('textarea[data-f^="bq-"]').fill('I think "all men" may mean only some men, since women are not named.');
  await St.locator('#teachingRoot').getByRole('button', { name: 'Submit the baseline' }).click();
  log('baseline:', await status(St));
  await check(St, 'baseline');
  await St.click('#ttab-interaction'); await St.locator('#teachingRoot').getByRole('tab', { name: 'Research interaction' }).click();
  await St.locator('#teachingRoot').getByRole('button', { name: 'Use teaching specimen SPL-UC-003' }).click();
  await St.waitForTimeout(600);
  log('attach:', await status(St));
  await St.locator('#teachingRoot').getByRole('tab', { name: 'Prompt authorship' }).click();
  await St.locator('#teachingRoot').getByRole('button', { name: "Add the student's prompts from the conversation" }).click();
  await St.locator('.tm-prompt-card').first().getByLabel('I wrote this prompt independently').check().catch(async () => { await St.locator('.tm-prompt-card input[type=radio]').first().check(); });
  await check(St, 'authorship');
  await St.click('#ttab-claims');
  await St.locator('#teachingRoot').getByLabel('Accepted', { exact: true }).check();
  await St.locator('#teachingRoot').getByLabel(/Why did you accept/).first().fill('Because DOC-02 P1 names women explicitly.').catch(() => log('no justify field matched'));
  await check(St, 'claims');
  St.nextPrompt = 'S-001';
  await St.click('#ttab-activities'); await St.locator('#teachingRoot').getByRole('tab', { name: 'My activities' }).click();
  const sub = await grab(St, () => St.locator('#teachingRoot').getByRole('button', { name: 'Export my submission' }).click());
  log('submission file', path.basename(sub));
  // instructor imports
  await I.click('#ttab-overview');
  await I.locator('#teachingRoot').getByRole('tab', { name: 'Class overview' }).click();
  await upload(I, () => I.locator('#teachingRoot').getByRole('button', { name: 'Import submission files' }).click(), sub);
  log('import:', await status(I));
  await upload(I, () => I.locator('#teachingRoot').getByRole('button', { name: 'Import submission files' }).click(), sub);
  log('re-import:', await status(I));
  await I.locator('#teachingRoot').getByRole('button', { name: 'Open work: S-001' }).click();
  await check(I, 'open work');
  await I.click('#ttab-defence');
  await I.locator('#tmPanel .tm-checks input[type=checkbox]').first().check();
  await I.locator('#teachingRoot').getByRole('button', { name: 'Propose questions for the selected claims' }).click();
  log('propose:', await status(I));
  const nq = await I.locator('.tm-q').count();
  for (let i = 0; i < Math.min(3, nq); i++) await I.locator('.tm-q-proposed').first().getByRole('button', { name: 'Approve' }).click();
  await I.locator('#teachingRoot').getByRole('button', { name: 'Release the approved questions' }).click();
  const dpk = await grab(I, () => I.locator('#teachingRoot').getByRole('button', { name: "Download the student's defence package" }).click());
  const dj = fs.readFileSync(dpk, 'utf8');
  log('defence package: guidance leaked?', /"guidance"|"expected"|proposalReason/.test(dj), 'questions', JSON.parse(dj).questions.length);
  await check(I, 'defence');
  // student answers
  await St.click('#ttab-defence');
  await upload(St, () => St.locator('#teachingRoot').getByRole('button', { name: 'Open a defence package' }).click(), dpk);
  log('student defence open:', await status(St));
  const rs = St.locator('textarea[data-f^="dr-"]'); const nr = await rs.count();
  for (let i = 0; i < nr; i++) await rs.nth(i).fill('Answer ' + (i + 1) + ' in my own words, citing DOC-02 P1.');
  const dsub = await grab(St, () => St.locator('#teachingRoot').getByRole('button', { name: 'Export my defence responses' }).click());
  await check(St, 'student defence');
  await I.click('#ttab-overview'); await I.locator('#teachingRoot').getByRole('tab', { name: 'Class overview' }).click();
  await upload(I, () => I.locator('#teachingRoot').getByRole('button', { name: 'Import submission files' }).click(), dsub);
  log('defence import:', await status(I));
  await I.click('#ttab-defence');
  log('responses recorded:', await I.locator('.tm-response textarea').first().inputValue());
  await I.click('#ttab-assess'); await I.locator('#teachingRoot').getByRole('tab', { name: 'Assessment and feedback' }).click();
  await I.locator('.tm-judge select:visible').first().selectOption('3');
  await check(I, 'feedback');
  await I.click('#ttab-reports');
  const LABEL = { 'student-learning': 'Student learning report', 'instructor-assessment': 'Instructor assessment report', provenance: 'Prompt authorship and provenance report', 'claim-defence': 'Claim defence report', transfer: 'Independent transfer report', cohort: 'Cohort summary report', activity: 'Teaching activity report' };
  for (const r of ['student-learning', 'instructor-assessment', 'provenance', 'claim-defence', 'transfer', 'cohort', 'activity']) {
    const pickR = I.locator('.tm-report-list button', { hasText: LABEL[r] }); if (await pickR.count()) await pickR.first().click();
    await I.waitForTimeout(100);
    const md = await grab(I, () => I.locator('#teachingRoot').getByRole('button', { name: 'Download Markdown' }).click()).catch(() => null);
    log('report', r, md ? fs.statSync(md).size + ' bytes' : 'NO DOWNLOAD', (await I.textContent('#tmPanel')).includes('was blocked') ? 'BLOCKED' : '');
    await check(I, 'report ' + r);
  }
  await I.click('#modeResearch');
  log('research question intact:', await I.inputValue('#question'));
  // reload persistence
  await I.reload(); await I.waitForTimeout(500);
  log('after reload mode:', await I.evaluate(() => document.body.classList.contains('tm-on')), 'q:', await I.inputValue('#question'));
  log('ERRORS', I.errs.concat(St.errs));
  await b.close();
})().catch(e => { console.error('FAILED', e); process.exit(1); });
