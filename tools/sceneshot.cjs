// browser: pictures of the dead's scenes (version 158): sitting, a sound that is not his, and getting up once it has noticed him. The roof is left off so
// the room can be seen; the camera is put on the one in the scene. args: outdir [phone|desktop] [seed] [scene] [frames] [every ms]
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
(async () => {
  const out = process.argv[2] || 'shots',
    nm = process.argv[3] || 'phone',
    seed = process.argv[4] || '7',
    kind = process.argv[5] || 'chair',
    nF = +(process.argv[6] || 10),
    every = +(process.argv[7] || 300);
  fs.mkdirSync(out, { recursive: true });
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: nm === 'phone' });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 400)));
  await p.clock.install({ time: 1e6 });
  await p.goto('file://' + path.join(__dirname, '../src', 'index.html') + '?seed=' + seed);
  await p.clock.runFor(500);
  await p.waitForSelector('#go', { timeout: 60000 });
  await p.evaluate(() => {
    const r = G.app.A.r,
      d0 = r.draw;
    r.drawOverlay = function () {};
    G._r0 = r;
    r.draw = function (cam) {
      if (G._noGL) return;
      G._drawN = (G._drawN | 0) + 1;
      if (G._sceneAt) {
        cam.yaw = G._sceneYaw;
        cam.zoom = G._sceneZoom;
        for (let k = 0; k < 3; k++) {
          cam.update();
          const a = cam.unproject(cam.w / 2, cam.h * 0.45, 0.5);
          cam.tx += G._sceneAt[0] - a[0];
          cam.tz += G._sceneAt[1] - a[2];
        }
        cam.update();
      }
      return d0.apply(this, arguments);
    };
  });
  await p.evaluate(() => (G._zsDbg = []));
  await p.click('#go');
  await p.evaluate(() => (G._noGL = true));
  for (let i = 0; i < 200 && (await p.evaluate(() => !!G.app.A.g.s.arrive || !G.app.A.g.s.drive)); i++) {
    await p.evaluate(() => G.app.A.arr && G.app.A.arr.skip());
    await p.clock.runFor(200);
  }
  await p.evaluate(() => {
    G.app.A.intro = null;
    G.game.cmd(G.app.A.g, ['J']);
  });
  await p.clock.runFor(5000);
  const info = await p.evaluate((kind) => {
    G.app.A.intro = null;
    const g = G.app.A.g,
      e = G.game.zEnts(g).find((z) => z.scene && z.scene.k === kind);
    if (!e) return null;
    const m = G.game.zOf(g, e);
    G._sceneE = e.id;
    // he is put a few metres off, out of its sight and hearing, so the drawing (which draws what is round him) takes it in; it is marked as seen
    const o = G.game.op(g),
      S = G.core.S,
      F = g.w.F,
      hx = m.hull.pos.x * 0.25,
      hz = m.hull.pos.z * 0.25,
      B = (g.M.lay.bldgs || []).find((q) => Math.hypot(q.x - hx, q.z - hz) < 4),
      d = B
        ? [B.x + (B.k === 1 ? 5 : B.k === 3 ? -5 : 0), B.z + (B.k === 0 ? -5 : B.k === 2 ? 5 : 0)]
        : m._zwA && m._zwA.yaw != null
          ? [hx - 5 * Math.sin(m._zwA.yaw), hz - 5 * Math.cos(m._zwA.yaw)]
          : [hx + 5, hz],
      ox = F[o.b * S],
      oy = F[o.b * S + 1],
      oz = F[o.b * S + 2];
    g.w.setPos(o.b, d[0], oy, d[1]);
    g.w.setVel(o.b, 0, 0, 0);
    if (o.gun) {
      const k = o.gun.b * S;
      g.w.setPos(o.gun.b, F[k] + d[0] - ox, F[k + 1], F[k + 2] + d[1] - oz);
      g.w.setVel(o.gun.b, 0, 0, 0);
    }
    G.app.A.zSeen && G.app.A.zSeen.add(e.id);
    G._seeAll = 1;
    document.querySelectorAll('body > *:not(#cv)').forEach((el) => (el.style.visibility = 'hidden'));
    return {
      id: e.id,
      x: m.hull.pos.x * 0.25,
      y: m.hull.pos.y * 0.25,
      z: m.hull.pos.z * 0.25,
      zwA: !!m.zwA,
      sc: !!(m._zwA && m._zwA.scene),
      noticed: e.noticed | 0,
      by: e.noticedBy || '',
      why: e.zwWhy || '',
    };
  }, kind);
  await p.evaluate((r) => (G._noRoof = r), !process.env.ROOF);
  console.log('scene', JSON.stringify(info));
  if (!info) {
    console.log('errors', JSON.stringify(errs));
    await b.close();
    return;
  }
  await p.evaluate(
    ([x, z, zoom, yaw]) => {
      G._sceneAt = [x, z];
      G._sceneZoom = zoom;
      G._sceneYaw = yaw;
    },
    [
      info.x,
      info.z,
      +(process.env.ZOOM || 1.6),
      process.env.CAMYAW === 'side'
        ? await p.evaluate((off) => {
            const g = G.app.A.g,
              m = G.game.zOf(g, g.s.ents[G._sceneE]);
            return m._zwA.yaw + Math.PI / 2 + off;
          }, +process.env.CAMOFF || 0)
        : process.env.CAMYAW != null
          ? +process.env.CAMYAW
          : await p.evaluate(() => G.app.A.cam.yaw),
    ],
  );
  const shot = async (tag) => {
    await p.evaluate(() => {
      G._noGL = false;
      const A = G.app.A;
      if (A.zSeen) for (const z of G.game.zEnts(A.g)) A.zSeen.add(z.id);
    });
    await p.clock.runFor(17);
    await p.evaluate(() => (G._noGL = true));
    await p.screenshot({ path: out + '/' + nm + '-' + kind + '-' + tag + '.png' });
  };
  const state = () =>
    p.evaluate(() => {
      const g = G.app.A.g,
        e = g.s.ents[G._sceneE],
        m = G.game.zOf(g, e),
        A = m._zwA;
      return [
        A && A.scene ? A.scene.ph + ' ' + A.scene.t.toFixed(2) : A ? 'walk' : 'physics ' + m.state.mode,
        (m.hull.pos.y * 0.25).toFixed(2),
        (m.hull.pos.x * 0.25).toFixed(2),
        (m.hull.pos.z * 0.25).toFixed(2),
        A && A.prints ? ((A.prints.L.x + A.prints.R.x) / 8).toFixed(2) : '',
        e.zst,
        e.zwWhy || '',
        JSON.stringify((G._zsDbg || []).slice(-2)),
      ].join(' ');
    });
  const strip = async (tag) => {
    for (let i = 0; i < nF; i++) {
      await p.clock.runFor(every - 17);
      await shot(tag + '-' + String(i).padStart(2, '0'));
      console.log(tag, i, await state());
    }
  };
  console.log(
    'cam',
    await p.evaluate(() =>
      JSON.stringify([
        G._drawN,
        G.app.A.r === G._r0,
        G.app.A.cam.yaw,
        G.app.A.cam.zoom,
        G.app.A.cam.tx,
        G.app.A.cam.tz,
        G._sceneAt,
        !!G.app.A.r.draw,
      ]),
    ),
  );
  await shot('probe');
  console.log('cam2', await p.evaluate(() => JSON.stringify([G._drawN, G.app.A.cam.zoom, document.hidden])));
  await strip('sit');
  // a crash somewhere that is not his: it lifts its head toward it, then settles
  await p.evaluate(() => {
    const g = G.app.A.g,
      e = g.s.ents[G._sceneE],
      m = G.game.zOf(g, e);
    e.know = [m.hull.pos.x * 0.25 + 3, m.hull.pos.z * 0.25 - 2];
  });
  await strip('stir');
  await p.clock.runFor(2500);
  if (process.env.HIT) {
    // a shove while it sits, unaware: its physics body takes it; once still it takes up the scene again
    await p.evaluate(() => (G._zsKick = G._sceneE));
    await strip('hit');
    await p.clock.runFor(3000);
    await strip('back');
  }
  // it notices him: it gets up
  await p.evaluate(() => {
    const g = G.app.A.g,
      e = g.s.ents[G._sceneE];
    e.noticed = 1;
    e.noticedBy = 'sight';
    e.senseT = g.s.steps | 0;
    e.zst = 'hunting';
  });
  await strip('rise');
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
