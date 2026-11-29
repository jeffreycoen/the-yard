// browser: the zombie's look on several seeds (version 59). args: outdir seeds...
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2],
    seeds = process.argv.slice(3);
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  for (const sd of seeds) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
    const errs = [];
    p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=' + sd);
    await p.waitForTimeout(1500);
    await p.click('#go');
    await p.evaluate(
      (ik) => {
        const A = G.app.A;
        A.intro.dur = 3200e3;
        A.intro.t0 = performance.now() - 0.55 * 3200e3;
        A.introK = ik;
      },
      +(process.env.IK || 0.6),
    );
    await p.waitForTimeout(400);
    await p.screenshot({ path: out + '/look-' + sd + '.png' });
    console.log('[' + sd + '] errors', JSON.stringify(errs));
    await p.close();
  }
  await b.close();
})();
