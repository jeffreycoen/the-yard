const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=12345');
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    document.querySelector('#go').click();
  });
  await p.waitForTimeout(1200);
  await p.evaluate(() => {
    const g = G.app.A.g;
    for (let t = 0; t < 3; t++) G.game.cmdSync(g, ['e']);
  });
  await p.click('#endturn');
  let best = -1,
    bi = -1;
  for (let i = 0; i < 30; i++) {
    await p.waitForTimeout(120);
    const thr = await p.evaluate(() => {
      const m = G.game.zOf(G.app.A.g);
      return [m.thrusters.reduce((a, x) => a + x.cur, 0), m.hull.R[4], !!G.app.A.g.s.res];
    });
    await p.screenshot({ path: path.join(process.argv[2], 'f' + String(i).padStart(2, '0') + '.png') });
    console.log(i, thr.map((v) => (typeof v === 'number' ? v.toFixed(2) : v)).join(' '));
    if (!thr[2] && i > 3) break;
  }
  console.log('errors', errs.slice(0, 3));
  await b.close();
})();
