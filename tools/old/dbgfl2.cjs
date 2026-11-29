const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=12345');
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    document.querySelector('#go').click();
  });
  await p.waitForTimeout(1200);
  await p.evaluate(() => {
    const m = G.game.zOf(G.app.A.g);
    m.thrusters.forEach((t, i) => (t.cur = [0.7, 0.2, 0.5, 0.1, 0.9, 0.3][i]));
  });
  await p.waitForTimeout(600);
  await p.screenshot({
    path: path.join(process.argv[2], 'forced.png'),
    clip: { x: 60, y: 200, width: 270, height: 300 },
  });
  console.log('errors', errs.slice(0, 3));
  await b.close();
})();
