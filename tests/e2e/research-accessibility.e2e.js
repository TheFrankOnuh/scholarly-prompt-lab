// axe-core (WCAG 2.0, 2.1 and 2.2, A and AA) on every Research Mode area, at desktop and phone sizes, light and dark,
// with teaching specimen SPL-UC-003 open so that Claim History and the research conversation have content.
const { chromium, devices } = require('playwright');
const fs = require('fs');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const URL = process.env.SPL_URL || 'http://localhost:8765/index.html';
const AREAS = ['build', 'log', 'study', 'claims', 'report', 'framework', 'library'];
(async () => {
  const b = await chromium.launch();
  const results = {}; let failures = 0;
  for (const [vname, opts] of [['desktop', { viewport: { width: 1440, height: 900 } }], ['mobile', devices['iPhone 13']]]) {
    for (const scheme of ['light', 'dark']) {
      const ctx = await b.newContext(Object.assign({}, opts, { colorScheme: scheme }));
      const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('dialog', (d) => d.accept());
      await p.goto(URL); await p.waitForFunction(() => window.LAB_APP && window.LAB_CONV);
      await p.selectOption('#example', 'uc-conversation'); await p.waitForTimeout(1500);
      await p.waitForFunction(() => window.LAB_APP && window.LAB_CONV && window.LAB_CONV.ready);
      for (const a of AREAS) {
        await p.evaluate((a) => window.LAB_APP.showTab('tab-' + a), a); await p.waitForTimeout(400);
        await p.addScriptTag({ content: AXE }).catch(() => {});
        const r = await p.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.map((v) => ({ id: v.id, n: v.nodes.length, t: v.nodes.slice(0, 3).map((n) => n.target.join(' ')) })));
        r.forEach((v) => { failures++; (results[v.id] = results[v.id] || []).push(vname + '/' + scheme + '/' + a + ': ' + v.n + ' ' + v.t.join(' | ')); });
      }
      const hs = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      console.log(vname, scheme, 'page errors:', errs.length ? errs : 'none', 'sideways scroll:', hs);
      if (errs.length || hs) failures++;
      await ctx.close();
    }
  }
  console.log(JSON.stringify(results, null, 1));
  console.log(failures ? failures + ' problem(s)' : 'no violations');
  process.exitCode = failures ? 1 : 0;
  await b.close();
})();
