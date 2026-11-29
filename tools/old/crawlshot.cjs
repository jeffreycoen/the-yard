// browser: the yard's dead knocked flat and crawling (version 53). args: outdir phone|desktop dsf seed
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2],
    nm = process.argv[3] || 'phone',
    dsf = +(process.argv[4] || 1);
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const seed = process.argv[5] || String(Math.floor(Math.random() * 1e9));
  console.log('[' + nm + '] seed', seed);
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dsf, hasTouch: nm === 'phone' });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=' + seed);
  await p.waitForTimeout(1500);
  await p.click('#go');
  await p.waitForTimeout(4000);
  const close = (yaw) =>
    p.evaluate((yaw) => {
      const A = G.app.A,
        g = A.g,
        z = g.s.ents[g.s.zIdx],
        F = g.w.F,
        c = A.cam;
      const zm = G.game.zOf(g),
        P = [zm.hull.pos.x / 4, zm.hull.pos.z / 4];
      const L = { zoom: 2.0, yaw };
      c.minZoom = 1;
      for (const k of ['zoom', 'yaw', 'tx', 'tz']) {
        delete c[k];
      }
      c.zoom = L.zoom;
      c.yaw = yaw;
      c.update();
      const bk = c.back;
      L.tx = P[0] - (bk[0] * 1.25) / bk[1];
      L.tz = P[1] - (bk[2] * 1.25) / bk[1];
      for (const k of ['zoom', 'yaw', 'tx', 'tz'])
        Object.defineProperty(c, k, { get: () => L[k], set: () => {}, configurable: true });
      c.update();
    }, yaw); /* the camera held on the zombie, close, for these pictures only */
  const FACE = +(process.argv[6] || 1);
  await p.evaluate((FACE) => {
    const A = G.app.A;
    A._freeze = 1;
    if (FACE < 0) G.game.ZC.back = 1;
    const g = A.g,
      Gm = G.game,
      s = g.s,
      e = s.ents[s.zIdx],
      m = Gm.zOf(g);
    const h = Math.atan2(m.hull.R[6], m.hull.R[8]);
    for (const b of m.links) {
      b.v.x += FACE * Math.sin(h) * b.pos.y * 1.2;
      b.v.z += FACE * Math.cos(h) * b.pos.y * 1.2;
    }
    e.noRise = 'shot';
  }, FACE);
  const adv = (sec) =>
    p.evaluate((sec) => {
      const g = G.app.A.g,
        Gm = G.game,
        s = g.s;
      for (let i = 0; i < 4 * sec; i++) {
        Gm.cmd(g, ['w', 15, 0, 0, 0, 100]);
        while (s.res) Gm.tick(g);
      }
      const m = Gm.zOf(g),
        c = m._crawl;
      return (s.steps / 60).toFixed(1) + 's ' + (c ? c.mode + ' strokes ' + (c.n | 0) : 'no crawl');
    }, sec);
  let k = 0;
  for (const [sec, yw] of FACE < 0
    ? [
        [1.5, Math.PI * 0.75],
        [1.5, Math.PI * 0.75],
        [1.5, Math.PI * 1.5],
        [1.5, Math.PI],
      ]
    : [
        [3, Math.PI * 0.75],
        [3, Math.PI * 0.75],
        [3, Math.PI * 1.5],
        [4, Math.PI],
      ]) {
    console.log('[' + nm + ']', await adv(sec));
    for (let r = 0; r < 6; r++) {
      await close(yw);
      await p.waitForTimeout(30);
    }
    await p.screenshot({ path: out + '/' + nm + (FACE < 0 ? '-crab' : '-crawl') + ++k + '.png' });
  }
  console.log('[' + nm + '] errors', JSON.stringify(errs));
  await b.close();
})();
