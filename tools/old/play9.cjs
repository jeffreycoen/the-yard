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
  await p.evaluate(() => {
    document.querySelector('#pc').checked = true;
    document.querySelector('#go').click();
  });
  const settle = async () => {
    for (let i = 0; i < 900; i++) {
      if (!(await p.evaluate(() => !!G.app.A.g.s.res))) break;
      await p.waitForTimeout(100);
    }
  };
  await p.waitForTimeout(500);
  // staging only: both characters in the open 4.5 m in front of a patrol guard
  await p.evaluate(() => {
    const g = G.app.A.g,
      S = G.core.S,
      w = g.w,
      Gm = G.game;
    const ops = Gm.opsOf(g);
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
        if (
          Gm.lineFree(g.M, gx, gz, x, z) &&
          Gm.lineFree(g.M, gx + 0.6, gz + 0.6, x + 0.6, z + 0.6) &&
          Gm.lineFree(g.M, gx - 0.6, gz - 0.6, x - 0.6, z - 0.6)
        ) {
          w.setPos(ops[0].b, x, 0.862, z);
          w.setPos(ops[1].b, x + d[1] * 0.9, 0.862, z + d[0] * 0.9);
          window.__id = gd.id;
          return;
        }
      }
    }
  });
  for (let t = 0; t < 4; t++) {
    await p.evaluate(() => G.app.doCmd(['e']));
    await settle();
  }
  await p.evaluate(() => {
    const A = G.app.A;
    A.follow = false;
    const gg = A.g,
      e = gg.s.ents[window.__id];
    const o = G.game.op(gg);
    A.cam.tx = (gg.w.F[e.b * G.core.S] + gg.w.F[o.b * G.core.S]) / 2;
    A.cam.tz = (gg.w.F[e.b * G.core.S + 2] + gg.w.F[o.b * G.core.S + 2]) / 2;
    A.cam.zoom = 6;
    A.cam.update();
  });
  await p.waitForTimeout(800);
  await p.screenshot({ path: path.join(outDir, 'p1-peaceful-' + W + '.png') });
  console.log(
    await p.evaluate(() => {
      const g = G.app.A.g,
        s = g.s;
      return JSON.stringify([
        s.peace,
        s.turn,
        G.game.opsOf(g).map((o) => o.hp),
        s.ents.filter((e) => e.st === 2).length + ' alert',
        s.log.slice(0, 2),
      ]);
    }),
  );
  console.log('errors:', errs.length ? errs.slice(0, 6) : 'none');
  await b.close();
})();
