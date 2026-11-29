const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  for (const [W, H, n] of [
    [390, 844, 'phone'],
    [1440, 900, 'desktop'],
  ]) {
    const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: n === 'phone' });
    const errs = [];
    p.on('console', (m) => {
      if (m.type() === 'error') errs.push(m.text());
    });
    p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto('file://' + path.join(__dirname, '../../src', 'index.html'));
    await p.waitForTimeout(1500);
    await p.screenshot({ path: path.join(__dirname, '../shots/c-' + n + '-brief.png') });
    await p.evaluate(() => document.querySelector('#go').click());
    await p.waitForTimeout(800);
    await p.screenshot({ path: path.join(__dirname, '../shots/c-' + n + '-play.png') });
    const pr = await p.evaluate(() => G.tests.prove().replace(/<[^>]+>/g, ''));
    const t =
      n === 'phone'
        ? await p.evaluate(async () => {
            const r = await G.tests.runAll({ quick: true });
            return (
              r.filter((x) => x.pass).length +
              ' of ' +
              r.length +
              ' (quick) ' +
              r
                .filter((x) => !x.pass)
                .map((x) => x.name)
                .join(', ')
            );
          })
        : '';
    const scrollW = await p.evaluate(() => document.documentElement.scrollWidth);
    console.log(n, 'scrollWidth', scrollW, 'of', W, '\n' + pr, '\ntests', t, '\nerrors', errs.length ? errs : 'none');
  }
  await b.close();
})();
