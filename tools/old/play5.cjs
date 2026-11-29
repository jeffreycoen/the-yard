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
    for (let i = 0; i < 400; i++) {
      if (!(await p.evaluate(() => !!G.app.A.g.s.res))) break;
      await p.waitForTimeout(100);
    }
  };
  const shot = async (n) => {
    await cam();
    await p.waitForTimeout(700);
    await p.screenshot({ path: path.join(outDir, n) });
  };
  // put Moth 5 m in front of the first patrol guard (screenshot staging only)
  const info = await p.evaluate(() => {
    const g = G.app.A.g,
      S = G.core.S,
      w = g.w,
      Gm = G.game;
    const o = Gm.op(g);
    for (const gd of g.s.ents.filter((e) => e.t === 'guard' && e.route)) {
      const gx = w.F[gd.b * S],
        gz = w.F[gd.b * S + 2];
      for (const d of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const x = gx + d[0] * 4.5,
          z = gz + d[1] * 4.5;
        let ok =
          Gm.lineFree(g.M, gx, gz, x, z) &&
          Gm.lineFree(g.M, gx + 0.6, gz + 0.6, x + 0.6, z + 0.6) &&
          Gm.lineFree(g.M, gx - 0.6, gz - 0.6, x - 0.6, z - 0.6);
        if (ok) {
          w.setPos(o.b, x, 0.862, z);
          G.app.A.follow = false;
          window.__id = gd.id;
          return [gd.id, gx, gz, d[0], d[1]];
        }
      }
    }
    return null;
  });
  const cam = async (zoom) =>
    p.evaluate((zoom) => {
      const A = G.app.A;
      A.follow = false;
      const gg = A.g,
        e = gg.s.ents[window.__id];
      A.cam.tx = gg.w.F[e.b * G.core.S];
      A.cam.tz = gg.w.F[e.b * G.core.S + 2];
      A.cam.zoom = zoom || 3.2;
      A.cam.update();
    }, zoom);
  await cam();
  await shot('j1-guard-jointed.png');
  const aim = async (verb, x, z) => {
    await p.evaluate(
      ([v, x, z]) => {
        G.app.pickVerb(v);
        G.app.setAimWorld(x, z, true);
      },
      [verb, x, z],
    );
    await p.waitForTimeout(400);
  };
  await p.evaluate(() => G.app.doCmd(['s', 1]));
  await settle();
  await aim(1, info[1] + info[4] * 0.14, info[2] + info[3] * 0.14);
  await shot('j2-dart-at-leg-aim.png');
  await p.evaluate(() => G.app.confirmAim());
  await settle();
  await shot('j3-leg-limp.png');
  console.log(
    await p.evaluate((id) => {
      const e = G.app.A.g.s.ents[id];
      return JSON.stringify([e.st, e.limp, e.noGun]);
    }, info[0]),
  );
  await p.evaluate(() => G.app.doCmd(['s', 0]));
  await settle();
  await aim(4, info[1] - info[4] * 0.34, info[2] - info[3] * 0.34);
  await shot('j4-heavy-aim.png');
  await p.evaluate(() => G.app.confirmAim());
  await cam();
  await p.waitForTimeout(350);
  await p.screenshot({ path: path.join(outDir, 'j5-heavy-hit.png') });
  await settle();
  await shot('j6-after-heavy.png');
  console.log(
    await p.evaluate((id) => {
      const e = G.app.A.g.s.ents[id];
      return JSON.stringify([e.st, e.limp, e.noGun, G.app.A.g.s.radio.slice(-2)]);
    }, info[0]),
  );
  console.log('errors:', errs.length ? errs.slice(0, 6) : 'none');
  await b.close();
})();
