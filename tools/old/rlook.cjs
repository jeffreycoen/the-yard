// browser: close-up screenshots of the yard's dead (version 37 look). args: outdir phone|desktop dsf seed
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
      const o = G.game.op(g);
      const S9 = G.core.S,
        P = [F[o.b * S9], F[o.b * S9 + 2]];
      const L = { zoom: 1.9, yaw };
      c.minZoom = 1;
      for (const k of ['zoom', 'yaw', 'tx', 'tz']) {
        delete c[k];
      }
      c.zoom = L.zoom;
      c.yaw = yaw;
      c.update();
      const bk = c.back;
      L.tx = P[0] - (bk[0] * 0.9) / bk[1];
      L.tz = P[1] - (bk[2] * 0.9) / bk[1];
      for (const k of ['zoom', 'yaw', 'tx', 'tz'])
        Object.defineProperty(c, k, { get: () => L[k], set: () => {}, configurable: true });
      c.update();
    }, yaw); /* the camera held on the zombie, close, for these pictures only */
  await p.evaluate(() => {
    const A = G.app.A;
    A._freeze = 1;
  });
  console.log(
    '[' + nm + '] buttons',
    await p.evaluate(() =>
      [...document.querySelectorAll('button')]
        .map((x) => x.id)
        .filter(Boolean)
        .join(','),
    ),
  );
  for (const [k, yw] of [
    [1, 0],
    [2, Math.PI * 0.4],
    [3, Math.PI * 0.75],
    [4, Math.PI],
    [5, Math.PI * 1.25],
    [6, Math.PI * 1.6],
  ]) {
    for (let r = 0; r < 6; r++) {
      await close(yw);
      await p.waitForTimeout(30);
    }
    await p.screenshot({ path: out + '/' + nm + '-rook' + k + '.png' });
  }
  console.log('[' + nm + '] errors', JSON.stringify(errs));
  await b.close();
})();
