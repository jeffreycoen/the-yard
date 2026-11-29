// browser: the opening camera shot (version 58). args: outdir phone|desktop dsf seed
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2],
    nm = process.argv[3] || 'phone',
    dsf = +(process.argv[4] || 1);
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const seed = process.argv[5] || '1';
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dsf, hasTouch: nm === 'phone' });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=' + seed);
  await p.waitForTimeout(1500);
  await p.click('#go');
  const t0 = Date.now();
  await p.evaluate(() => {
    G.app.A.intro.dur = 3200e3;
  });
  for (const ms of [300, 1100, 1900, 2700, 4000]) {
    if (ms < 3200) {
      await p.evaluate((m) => {
        G.app.A.intro.t0 = performance.now() - m * 1000;
      }, ms);
      await p.waitForTimeout(200);
    } else {
      await p.evaluate(() => {
        const A = G.app.A;
        if (A.intro) A.intro.t0 = -1e12;
      });
      await p.waitForTimeout(400);
    }
    await p.screenshot({ path: out + '/' + nm + '-intro-' + ms + '.png' });
    console.log(
      '[' + nm + ']',
      ms,
      Date.now() - t0,
      await p.evaluate(() =>
        JSON.stringify({
          intro: !!G.app.A.intro,
          yaw: +G.app.A.cam.yaw.toFixed(2),
          zoom: +G.app.A.cam.zoom.toFixed(1),
          steps: G.app.A.g.s.steps,
        }),
      ),
    );
  }
  console.log('[' + nm + '] errors', JSON.stringify(errs));
  await b.close();
})();
