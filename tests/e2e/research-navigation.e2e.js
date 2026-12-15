// Research Mode navigation (1.12.0) in a real browser: the five main areas and two secondary ones, links of earlier
// versions, project-level Claim History on teaching specimen SPL-UC-003, and the Library forms opened from Research Design.
const { chromium } = require('playwright');
const URL = process.env.SPL_URL || 'http://localhost:8765/index.html';
let failures = 0;
function check(name, ok, detail) { console.log((ok ? 'ok   ' : 'FAIL ') + name + (detail !== undefined ? ' — ' + JSON.stringify(detail) : '')); if (!ok) failures++; }
const ready = (p) => p.waitForFunction(() => window.LAB_APP && window.LAB_CONV && window.LAB_STORE && window.LAB_STORE.status().mode !== 'starting');

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  p.on('dialog', (d) => d.accept());
  await p.goto(URL); await ready(p);

  const labels = await p.$$eval('.tabs[role="tablist"]:not(.tm-nav) [role="tab"]', (ts) => ts.map((t) => t.textContent.trim()));
  check('the areas in the order of a study, then Methodology and Library', JSON.stringify(labels) === JSON.stringify(['Research Design', 'Research Interaction', 'Sensitivity Study', 'Claim History', 'Methods Report', 'Methodology', 'Library']), labels);
  for (const [hash, panel] of [['#build', 'panel-build'], ['#log', 'panel-log'], ['#study', 'panel-study'], ['#report', 'panel-report'], ['#framework', 'panel-framework']]) {
    await p.goto(URL + hash); await ready(p);
    check('a link of an earlier version still opens its area: ' + hash, await p.isVisible('#' + panel));
  }
  // keyboard: arrows move through every area, including the secondary ones
  await p.goto(URL + '#report'); await ready(p);
  await p.focus('#tab-report'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
  check('arrow keys reach the secondary areas', (await p.evaluate(() => document.activeElement.id)) === 'tab-library');

  /* Library: the forms open from Research Design and return there */
  await p.goto(URL + '#build'); await ready(p);
  await p.click('#addTheoryBtn');
  check('“Add your own theory” opens the form in Library', await p.isVisible('#panel-library') && await p.isVisible('#addTheoryForm'));
  check('and puts the focus in it', (await p.evaluate(() => document.activeElement.id)) === 'ntName');
  await p.click('#ntCancel');
  check('Cancel returns to Research Design', await p.isVisible('#panel-build'));
  await p.click('#addTheoryBtn');
  await p.fill('#ntName', 'Illustrative test framework ' + Date.now());
  await p.fill('#ntFocus', 'how an illustrative test framework would direct attention');
  await p.click('#ntSave');
  await p.waitForTimeout(300);
  check('Save and select returns to Research Design with the theory chosen', await p.isVisible('#panel-build') && /Illustrative test framework/.test(await p.textContent('#theoryChips')));
  await p.click('#discAddBtn');
  check('“Add your own discipline” opens the form in Library', await p.isVisible('#discAddForm') && await p.isVisible('#panel-library'));
  await p.click('#discCancel');
  check('and Cancel returns', await p.isVisible('#panel-build'));
  check('the theory library starts folded', await p.evaluate(() => document.getElementById('theoryLibrary').hidden));

  /* Claim History across the project, with teaching specimen SPL-UC-003 */
  await p.selectOption('#example', 'uc-conversation');
  await p.waitForLoadState('load'); await ready(p);
  await p.waitForTimeout(800);
  await p.click('#tab-claims');
  await p.waitForSelector('#projectClaims table', { timeout: 10000 });
  const rows = await p.locator('#projectClaims tbody tr').count();
  check('Claim History lists the claims of the project', rows >= 1, rows);
  check('with their developments in order', /Introduced only|Challenged|Narrowed|Qualified|Reworded|Evidence/.test(await p.textContent('#projectClaims tbody')));
  check('and no verdict on any claim', !/\b(verified|accepted|rejected)\b/i.test(await p.textContent('#projectClaims tbody')));
  await p.selectOption('#pcDev', 'retracted');
  const filtered = await p.locator('#projectClaims tbody tr').count();
  check('filtering by a development narrows the list (or says none)', filtered <= rows, filtered);
  await p.selectOption('#pcDev', '');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('text=Download this Claim History (CSV)')]);
  const csv = require('fs').readFileSync(await dl.path(), 'utf8');
  check('the CSV holds a header and one row per claim', csv.split(/\r\n/).length === rows + 1 && /claim_original_wording/.test(csv));
  const first = await p.locator('#projectClaims tbody tr th').first().textContent();
  await p.locator('#projectClaims tbody tr').first().getByRole('button', { name: /^Open/ }).click();
  await p.waitForTimeout(400);
  check('Open goes to the claim in Research Interaction', await p.isVisible('#panel-log') && (await p.evaluate(() => (document.activeElement.id || ''))).startsWith('claim-'), first);
  await p.goto(URL + '#claims'); await ready(p); await p.waitForSelector('#projectClaims table', { timeout: 10000 });
  check('a link straight to Claim History shows the claims', (await p.locator('#projectClaims tbody tr').count()) === rows);

  /* Methodology states what the Lab proposes */
  await p.click('#tab-framework');
  const m = await p.textContent('#panel-framework');
  check('Methodology marks CONTEXT and the four roles as proposed in the Lab', /CONTEXT is a framework proposed in Scholarly Prompt Lab/.test(m) && /A framing proposed in Scholarly Prompt Lab/.test(m));
  check('and constructed illustrations as not findings', /Constructed illustrations/.test(m) && /not empirical findings/.test(m));

  check('no page errors', !errs.length, errs);
  await b.close();
  console.log(failures ? failures + ' check(s) failed' : 'all checks passed');
  process.exitCode = failures ? 1 : 0;
})();
