const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--autoplay-policy=no-user-gesture-required',
    ],
  });
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=12345');
  await p.waitForTimeout(1500);
  await p.click('#go');
  await p.mouse.click(200, 500);
  await p.waitForTimeout(1500);
  for (const m of [0, 1, 2, 3]) {
    await p.evaluate((m) => {
      G.app.A.mood = m;
      G.app.AU.hold = 0;
    }, m);
    await p.waitForTimeout(2500);
    console.log(
      'mood',
      m,
      await p.evaluate(() =>
        JSON.stringify([G.app.AU.ctx && G.app.AU.ctx.state, G.app.AU.lvl, G.app.AU.step, !!G.app.AU.mg]),
      ),
    );
  }
  await p.evaluate(() => {
    G.app.doCmd(['e']);
  });
  await p.waitForTimeout(6000);
  console.log('errors', errs.length ? errs.slice(0, 5) : 'none');
  await b.close();
})();
