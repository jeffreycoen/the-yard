const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const outDir = process.argv[2];
  const W = +(process.argv[3] || 390),
    H = +(process.argv[4] || 844);
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: W < 600 });
  const errs = [];
  p.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=12345');
  await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(outDir, 's0-brief-' + W + '.png') });
  await p.evaluate(() => {
    const m = document.querySelector('#modal .card');
    m.scrollTop = m.scrollHeight;
  });
  await p.waitForTimeout(200);
  await p.screenshot({ path: path.join(outDir, 's0b-brief-bottom-' + W + '.png') });
  if (process.argv[5] === 'peace')
    await p.evaluate(() => {
      document.querySelector('#pc').checked = true;
    });
  await p.evaluate(() => document.querySelector('#go').click());
  const settle = async () => {
    for (let i = 0; i < 600; i++) {
      if (!(await p.evaluate(() => !!G.app.A.g.s.res))) break;
      await p.waitForTimeout(100);
    }
  };
  await p.waitForTimeout(800);
  await p.screenshot({ path: path.join(outDir, 's1-two-' + W + '.png') });
  await p.evaluate(() => G.app.selectChar(1));
  await p.waitForTimeout(600);
  await p.evaluate(() => {
    G.app.pickVerb(10);
    const pp = G.app.opPos();
    G.app.setAimWorld(pp[0] + 1, pp[1] + 9, true);
  });
  await p.waitForTimeout(900);
  await p.screenshot({ path: path.join(outDir, 's2-rifle-aim-' + W + '.png') });
  await p.evaluate(() => G.app.confirmAim());
  await settle();
  await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(outDir, 's3-after-shot-' + W + '.png') });
  console.log(
    await p.evaluate(() => {
      const s = G.app.A.g.s;
      return JSON.stringify([s.sel, s.ap, s.aps, s.wear, s.ammo.rifle, s.peace, s.log]);
    }),
  );
  console.log('errors:', errs.length ? errs.slice(0, 6) : 'none');
  await b.close();
})();
