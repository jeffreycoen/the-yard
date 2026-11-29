const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const outDir = process.argv[2];
  const W = +process.argv[3] || 390,
    H = +process.argv[4] || 844;
  const seed = process.argv[5] || '12345';
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: W < 600 });
  const errs = [];
  p.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=' + seed);
  await p.waitForTimeout(1500);
  const shot = async (n) => {
    await p.waitForTimeout(600);
    await p.screenshot({ path: path.join(outDir, n) });
  };
  await shot('q0-brief.png');
  await p.evaluate(() => document.querySelector('#go').click());
  const settle = async () => {
    for (let i = 0; i < 300; i++) {
      const busy = await p.evaluate(() => !!G.app.A.g.s.res);
      if (!busy) break;
      await p.waitForTimeout(100);
    }
  };
  await shot('q1-start.png');
  // tap ahead of Moth to aim a dash (real pointer events)
  const tap = async (x, y) => {
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.up();
  };
  await tap(W * 0.6, H * 0.36);
  await shot('q2-move-aim.png');
  await p.evaluate(() => G.app.confirmAim());
  await settle();
  await p.evaluate(() => {
    const A = G.app.A,
      g = A.g,
      S = G.core.S;
    const o = G.game.op(g);
    const ox = g.w.F[o.b * S],
      oz = g.w.F[o.b * S + 2];
    G.app.pickVerb(0);
    G.app.setAimWorld(ox + 1, oz + 6, true);
  });
  await p.waitForTimeout(300);
  await p.evaluate(() => G.app.confirmAim());
  await settle();
  // dart at the nearest guard
  await p.evaluate(() => {
    const A = G.app.A,
      g = A.g,
      S = G.core.S;
    const o = G.game.op(g);
    const ox = g.w.F[o.b * S],
      oz = g.w.F[o.b * S + 2];
    let best = null,
      bd = 1e9;
    for (const e of g.s.ents)
      if (e.t === 'guard' || e.t === 'heavy') {
        const d = (g.w.F[e.b * S] - ox) ** 2 + (g.w.F[e.b * S + 2] - oz) ** 2;
        if (d < bd) {
          bd = d;
          best = e;
        }
      }
    G.app.pickVerb(1);
    G.app.setAimWorld(g.w.F[best.b * S], g.w.F[best.b * S + 2], true);
  });
  await shot('q3-dart-aim.png');
  await p.evaluate(() => G.app.confirmAim());
  await p.waitForTimeout(120);
  await shot('q4-dart-flight.png');
  await settle();
  await p.evaluate(() => G.app.doCmd(['e']));
  await p.waitForTimeout(500);
  await shot('q5-enemy-turn.png');
  await settle();
  // charge
  await p.evaluate(() => {
    const A = G.app.A,
      g = A.g,
      S = G.core.S;
    const o = G.game.op(g);
    const ox = g.w.F[o.b * S],
      oz = g.w.F[o.b * S + 2];
    G.app.pickVerb(5);
    G.app.setAimWorld(ox + 2, oz + 9, true);
  });
  await shot('q6-charge-aim.png');
  await p.evaluate(() => G.app.confirmAim());
  await p.waitForTimeout(1900);
  await p.screenshot({ path: path.join(outDir, 'q7a.png') });
  await p.waitForTimeout(250);
  await p.screenshot({ path: path.join(outDir, 'q7b.png') });
  await p.waitForTimeout(250);
  await p.screenshot({ path: path.join(outDir, 'q7c.png') });
  await settle();
  await shot('q8-after.png');
  // overview
  await p.evaluate(() => {
    const c = G.app.A.cam;
    c.tx = 0;
    c.tz = 4;
    c.zoom = 34;
    c.update();
    G.app.A.follow = false;
  });
  await shot('q9-overview.png');
  console.log(await p.evaluate(() => G.app.statsText()));
  console.log('errors:', errs.length ? errs.slice(0, 8) : 'none');
  await b.close();
})();
