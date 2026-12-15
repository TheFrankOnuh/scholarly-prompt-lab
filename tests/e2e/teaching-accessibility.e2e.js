const { chromium, devices } = require('playwright');
const fs = require('fs');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const OUT = require('path').join(__dirname, '..', '..', 'docs', 'teaching', 'screenshots') + '/';
// every instructor area (1.12.0 navigation), then every student area
const SUBS = [['overview','home'],['overview','class'],['activities','designer'],['work','baseline'],['work','authorship'],['work','interaction'],['work','language'],['claims','claims'],['defence','defence'],['assess','feedback'],['assess','transfer'],['reports','reports'],['resources','resources'],['resources','demonstration'],['data','data'],['data','research']];
const STUDENT_SUBS = [['activities','designer'],['activities','home'],['activities','resources'],['baseline','baseline'],['interaction','authorship'],['interaction','interaction'],['interaction','language'],['claims','claims'],['defence','defence'],['defence','transfer'],['feedback','feedback'],['data','data']];
(async () => {
  const b = await chromium.launch();
  const results = {};
  for (const [vname, opts] of [['desktop', { viewport: { width: 1440, height: 900 } }], ['tablet', devices['iPad (gen 7)']], ['mobile', devices['iPhone 13']]]) {
    for (const scheme of ['light', 'dark']) {
      const ctx = await b.newContext(Object.assign({}, opts, { colorScheme: scheme, deviceScaleFactor: opts.deviceScaleFactor || 2 }));
      const p = await ctx.newPage();
      const errs = []; p.on('pageerror', e => errs.push(e.message));
      await p.goto((process.env.SPL_URL || 'http://localhost:8765/index.html') + '#teach-overview-home');
      await p.waitForSelector('#tmPanel h2');
      await p.selectOption('#tmKind', 'demo'); await p.waitForTimeout(400);
      const ALL = SUBS.map((x) => x.concat('instructor')).concat(STUDENT_SUBS.map((x) => x.concat('student')));
      for (const [g, s, who] of ALL) {
        if (who === 'student' && !(await p.evaluate(() => document.querySelector('.tm-persp [aria-pressed="true"]').textContent === 'Student'))) {
          await p.locator('.tm-persp button', { hasText: 'Student' }).click(); await p.waitForTimeout(200);
        }
        await p.evaluate(([g, s]) => { location.hash = '#teach-' + g + '-' + s; }, [g, s]);
        await p.waitForTimeout(150);
        if (scheme === 'light' || vname === 'desktop') {
          await p.addScriptTag({ content: AXE }).catch(() => {});
          const r = await p.evaluate(async () => { const r = await axe.run(document.getElementById('teachingRoot').closest('body'), { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } }); return r.violations.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, t: v.nodes.slice(0, 3).map(n => n.target.join(' ')) })); });
          for (const v of r) { const k = v.id; (results[k] = results[k] || []).push(`${vname}/${scheme}/${who}/${g}-${s}: ${v.n} ${v.t.join(' | ')}`); }
        }
        const shots = { desktop: ['overview-home', 'assess-feedback', 'claims-claims', 'defence-defence', 'overview-class', 'activities-designer', 'reports-reports'], tablet: ['assess-feedback'], mobile: ['overview-home', 'assess-feedback'] };
        if (who === 'instructor' && (shots[vname] || []).includes(g + '-' + s) && (scheme === 'light' || g + '-' + s === 'assess-feedback')) await p.screenshot({ path: OUT + `${vname}-${scheme}-${g}-${s}.png`, fullPage: false });
        if (who === 'student' && vname !== 'tablet' && scheme === 'light' && g + '-' + s === 'activities-designer') await p.screenshot({ path: OUT + `${vname}-${scheme}-student-${g}.png`, fullPage: false });
      }
      if (vname === 'desktop' && scheme === 'light') {
        await p.locator('.tm-persp button', { hasText: 'Instructor' }).click(); await p.waitForTimeout(200);
        await p.evaluate(() => { location.hash = '#teach-resources-demonstration'; }); await p.waitForTimeout(150);
        await p.locator('#teachingRoot').getByRole('button', { name: 'Present' }).first().click();
        for (let i = 0; i < 4; i++) await p.keyboard.press('ArrowRight');
        await p.screenshot({ path: OUT + 'desktop-light-demonstration-presentation.png' });
        // a link saved with version 1.11.0 still arrives at the demonstration
        await p.keyboard.press('Escape');
        // the area's name in version 1.11.0 comes from the renaming table itself (teaching-legacy.js)
        await p.evaluate(() => { location.hash = '#teach-overview-' + Object.keys(window.LAB_TEACHING_LEGACY.AREAS)[0]; }); await p.waitForTimeout(200);
        console.log('old link opens:', await p.textContent('#tmPanel h2'));
        await p.keyboard.press('Escape');
      }
      console.log(vname, scheme, 'page errors:', errs.length ? errs : 'none', 'hscroll:', await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1));
      await ctx.close();
    }
  }
  console.log(JSON.stringify(results, null, 1));
  await b.close();
})();
