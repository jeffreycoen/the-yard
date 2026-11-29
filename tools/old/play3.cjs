const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const outDir = process.argv[2];
  const W = 390,
    H = 844;
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true });
  const errs = [];
  p.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=12345');
  await p.waitForTimeout(1500);
  await p.evaluate(() => document.querySelector('#go').click());
  const settle = async () => {
    for (let i = 0; i < 300; i++) {
      if (!(await p.evaluate(() => !!G.app.A.g.s.res))) break;
      await p.waitForTimeout(100);
    }
  };
  const shot = async (n) => {
    await p.waitForTimeout(600);
    await p.screenshot({ path: path.join(outDir, n) });
  };
  const mv = async (dx, dz) => {
    await p.evaluate(
      ([dx, dz]) => {
        const g = G.app.A.g,
          S = G.core.S,
          o = G.game.op(g);
        G.app.pickVerb(0);
        G.app.setAimWorld(g.w.F[o.b * S] + dx, g.w.F[o.b * S + 2] + dz, true);
      },
      [dx, dz],
    );
    await p.waitForTimeout(250);
    await p.evaluate(() => G.app.confirmAim());
    await settle();
  };
  await mv(0, 6);
  await mv(1, 6);
  await p.evaluate(() => {
    G.app.A.cam.zoom = 7;
    G.app.A.cam.update();
  });
  await p.click('#stance button[data-s="1"]');
  await settle();
  await shot('s1-crouch.png');
  await p.evaluate(() => {
    const g = G.app.A.g,
      S = G.core.S,
      o = G.game.op(g);
    G.app.pickVerb(0);
    G.app.setAimWorld(g.w.F[o.b * S] - 3, g.w.F[o.b * S + 2] + 1, true);
  });
  await shot('s2-crouch-aim.png');
  await p.evaluate(() => G.app.confirmAim());
  await settle();
  await p.evaluate(() => G.app.doCmd(['e']));
  await settle();
  await p.click('#stance button[data-s="2"]');
  await settle();
  await shot('s3-prone.png');
  await p.evaluate(() => {
    const g = G.app.A.g,
      S = G.core.S,
      o = G.game.op(g);
    let best = null,
      bd = 1e9;
    for (const e of g.s.ents)
      if (e.t === 'guard' || e.t === 'heavy') {
        const d = (g.w.F[e.b * S] - g.w.F[o.b * S]) ** 2 + (g.w.F[e.b * S + 2] - g.w.F[o.b * S + 2]) ** 2;
        if (d < bd) {
          bd = d;
          best = e;
        }
      }
    G.app.pickVerb(1);
    G.app.setAimWorld(g.w.F[best.b * S], g.w.F[best.b * S + 2], true);
  });
  await shot('s4-prone-dart.png');
  console.log('errors:', errs.length ? errs.slice(0, 6) : 'none');
  await b.close();
})();
