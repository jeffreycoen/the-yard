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
  const settle = async () => {
    for (let i = 0; i < 900; i++) {
      if (!(await p.evaluate(() => !!G.app.A.g.s.res))) break;
      await p.waitForTimeout(100);
    }
  };
  const keep = () =>
    p.evaluate(() => {
      for (const q of G.app.A.bubbles) q.t = performance.now() + 20000;
    });
  const shot = async (n) => {
    await p.waitForTimeout(500);
    await p.screenshot({ path: path.join(outDir, n + '-' + W + '.png') });
  };
  const load = async () => {
    await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=12345');
    await p.waitForTimeout(1500);
    await p.evaluate(() => {
      document.querySelector('#go').click();
    });
    await p.waitForTimeout(400);
  };
  // staging only: Moth dist metres behind (side -1) or in front (side 1) of a guard with a clear line, Rook 3 m further out
  const stage = (dist, side) =>
    p.evaluate(
      ([dist, side]) => {
        const g = G.app.A.g,
          S = G.core.S,
          w = g.w,
          Gm = G.game,
          o = Gm.opsOf(g)[0],
          r = Gm.opsOf(g)[1];
        for (const gd of g.s.ents.filter((e) => e.t === 'guard')) {
          const gx = w.F[gd.b * S],
            gz = w.F[gd.b * S + 2],
            f = Gm.fwdOf(w, gd.b),
            x = gx + side * f[0] * dist,
            z = gz + side * f[2] * dist;
          if (
            !(
              Gm.lineFree(g.M, gx, gz, x, z) &&
              Gm.lineFree(g.M, gx + 0.6, gz + 0.6, x + 0.6, z + 0.6) &&
              Gm.lineFree(g.M, gx - 0.6, gz - 0.6, x - 0.6, z - 0.6)
            )
          )
            continue;
          const ox = w.F[o.b * S],
            oz = w.F[o.b * S + 2],
            rx = w.F[r.b * S],
            rz = w.F[r.b * S + 2];
          w.setPos(o.b, x, 0.852, z);
          w.setPos(r.b, x + side * f[0] * 3 + 0.6, 0.852, z + side * f[2] * 3);
          if (Gm.shotClear(g, o, gd) && Gm.shotClear(g, r, gd)) {
            window.__id = gd.id;
            G.app.A.prevF.set(w.F);
            return gd.id;
          }
          w.setPos(o.b, ox, 0.852, oz);
          w.setPos(r.b, rx, 0.852, rz);
        }
        return -1;
      },
      [dist, side],
    );
  const look = (zoom) =>
    p.evaluate((zoom) => {
      const A = G.app.A,
        gg = A.g,
        e = gg.s.ents[window.__id],
        S = G.core.S,
        o = G.game.op(gg),
        F = gg.w.F;
      A.follow = false;
      const mx = (F[e.b * S] + F[o.b * S]) / 2,
        mz = (F[e.b * S + 2] + F[o.b * S + 2]) / 2;
      A.cam.tx = mx;
      A.cam.tz = mz;
      A.cam.zoom = zoom;
      A.cam.update();
      for (let k = 0; k < 4; k++) {
        const q = A.cam.project(mx, 1, mz),
          ex = A.cam.w / 2 - q[0],
          ey = A.cam.h * 0.47 - q[1];
        const u0 = A.cam.unproject(q[0], q[1], 1),
          u1 = A.cam.unproject(q[0] + ex, q[1] + ey, 1);
        A.cam.tx -= u1[0] - u0[0];
        A.cam.tz -= u1[2] - u0[2];
        A.cam.update();
      }
      G.app.doCmd(['zz']);
    }, zoom);
  await load();
  await p.evaluate(() => {
    const A = G.app.A;
    A.follow = false;
    A.cam.tx = 0;
    A.cam.tz = 2;
    A.cam.zoom = 21;
    A.cam.update();
  });
  await shot('a-patrol-routes');
  await stage(4, -1);
  await look(W < 600 ? 8 : 5);
  await shot('b-behind-guard');
  console.log('holdup', await p.evaluate(() => G.app.doCmd(['a', G.game.VERB.HOLDUP, 0, 0])));
  await p.waitForTimeout(900);
  await keep();
  await look(W < 600 ? 8 : 5);
  await shot('c-hold-up');
  await settle();
  console.log('question', await p.evaluate(() => G.app.doCmd(['a', G.game.VERB.TALK, 0, 0])));
  await p.waitForTimeout(900);
  await keep();
  await shot('d-question');
  await settle();
  await p.evaluate(() => {
    const g = G.app.A.g,
      S = G.core.S,
      w = g.w,
      e = g.s.ents[window.__id],
      o = G.game.op(g),
      f = G.game.fwdOf(w, e.b);
    w.setPos(o.b, w.F[e.b * S] - f[0] * 1.2, 0.852, w.F[e.b * S + 2] - f[2] * 1.2);
  });
  console.log(
    'choke',
    await p.evaluate(() => {
      G.app.A.g.s.ap = 3;
      return G.app.doCmd(['a', G.game.VERB.CHOKE, 0, 0]);
    }),
  );
  await p.waitForTimeout(1200);
  await look(W < 600 ? 8 : 5);
  await shot('e-choke');
  await settle();
  // called shot
  await load();
  await stage(6, 1);
  await look(W < 600 ? 10 : 6);
  await p.evaluate(() => {
    const A = G.app.A,
      g = A.g,
      S = G.core.S,
      e = g.s.ents[window.__id];
    G.app.pickVerb(G.game.VERB.DART);
    G.app.setAimWorld(g.w.F[e.b * S], g.w.F[e.b * S + 2], true);
    A.part = 1;
    A.prevKey = '';
    A.uiKey = '';
  });
  await p.waitForTimeout(600);
  await shot('f-called-shot-head');
  console.log('confirm', await p.evaluate(() => G.app.confirmAim()));
  await p.waitForTimeout(450);
  await shot('g-head-dart-lands');
  await settle();
  // tag, overwatch
  await load();
  await stage(7, -1);
  await look(W < 600 ? 11 : 7);
  console.log(
    'tag',
    await p.evaluate(() => {
      const A = G.app.A,
        g = A.g,
        S = G.core.S,
        e = g.s.ents[window.__id],
        o = G.game.op(g);
      const q = G.game.quantAim(g.w.F[e.b * S] - g.w.F[o.b * S], g.w.F[e.b * S + 2] - g.w.F[o.b * S + 2]);
      return G.app.doCmd(['a', G.game.VERB.TAG, q[0], q[1]]);
    }),
  );
  await settle();
  console.log(
    'watch',
    await p.evaluate(() => {
      G.app.selectChar(1);
      return G.app.doCmd(['a', G.game.VERB.WATCH, 0, 0]);
    }),
  );
  await settle();
  await look(W < 600 ? 11 : 7);
  await shot('h-tagged-overwatch-set');
  await p.evaluate(() => {
    G.app.selectChar(0);
    const A = G.app.A,
      g = A.g,
      S = G.core.S,
      e = g.s.ents[window.__id];
    G.app.pickVerb(G.game.VERB.SYNC);
    G.app.setAimWorld(g.w.F[e.b * S], g.w.F[e.b * S + 2], true);
  });
  await p.waitForTimeout(600);
  await shot('i-sync-aim');
  console.log(
    'state',
    await p.evaluate(() => {
      const s = G.app.A.g.s;
      return JSON.stringify([
        s.turn,
        s.ap,
        s.aps,
        s.watch,
        s.checkIn,
        G.game.availableVerbs(G.app.A.g).map((v) => G.game.VERBN[v]),
      ]);
    }),
  );
  console.log('errors:', errs.length ? errs.slice(0, 6) : 'none');
  await b.close();
})();
