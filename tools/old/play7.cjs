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
  await p.evaluate(() => document.querySelector('#go').click());
  const settle = async () => {
    for (let i = 0; i < 600; i++) {
      if (!(await p.evaluate(() => !!G.app.A.g.s.res))) break;
      await p.waitForTimeout(100);
    }
  };
  const cam = async (zoom) =>
    p.evaluate((zoom) => {
      const A = G.app.A;
      A.follow = false;
      const gg = A.g,
        e = gg.s.ents[gg.s.mechIdx];
      A.cam.tx = gg.w.F[e.b * G.core.S];
      A.cam.tz = gg.w.F[e.b * G.core.S + 2];
      A.cam.zoom = zoom || 6;
      A.cam.update();
    }, zoom);
  const shot = async (n, z) => {
    await cam(z);
    await p.waitForTimeout(700);
    await p.screenshot({ path: path.join(outDir, n) });
  };
  await shot('w1-walker-standing.png');
  await p.evaluate(() => G.app.doCmd(['e']));
  await p.waitForTimeout(1800);
  await shot('w2-walker-midstride.png');
  await settle();
  await p.evaluate(() => G.app.doCmd(['e']));
  await settle();
  await shot('w3-walker-plan.png');
  // stage: put Moth 7 m ahead of it in the open so it sees and fires (screenshot staging only)
  await p.evaluate(() => {
    const g = G.app.A.g,
      S = G.core.S,
      w = g.w,
      o = G.game.op(g),
      e = g.s.ents[g.s.mechIdx];
    w.setPos(o.b, w.F[e.b * S] + 6.5, 0.862, w.F[e.b * S + 2] + 2);
  });
  await p.evaluate(() => G.app.doCmd(['e']));
  await settle();
  await shot('w4-walker-sees.png', 8);
  await p.evaluate(() => G.app.doCmd(['e']));
  for (let i = 0; i < 12; i++) {
    await p.waitForTimeout(250);
    await cam(8);
    await p.screenshot({ path: path.join(outDir, 'w5-fire-' + i + '.png') });
    if (!(await p.evaluate(() => !!G.app.A.g.s.res))) break;
  }
  await settle();
  await shot('w6-after-fire.png', 8);
  console.log(
    await p.evaluate(() => {
      const g = G.app.A.g,
        e = g.s.ents[g.s.mechIdx],
        o = G.game.op(g);
      return JSON.stringify([e.st, e.plan, o.hp, o.st, g.s.radio.slice(-4), g.s.over]);
    }),
  );
  console.log('errors:', errs.length ? errs.slice(0, 6) : 'none');
  await b.close();
})();
