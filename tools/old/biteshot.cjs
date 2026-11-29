// browser: the zombie reaching the survivor and biting (version 56). args: outdir phone|desktop dsf seed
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
  await p.evaluate(() => {
    G.app.A._freeze = 1;
  });
  const adv = (sec) =>
    p.evaluate((sec) => {
      const g = G.app.A.g,
        Gm = G.game,
        s = g.s,
        o = Gm.op(g);
      for (let i = 0; i < 4 * sec; i++) {
        Gm.cmd(g, ['w', 15, 0, 0, 0, 100]);
        while (s.res) Gm.tick(g);
        {
          const hz = Gm.zOf(g).hold;
          if (hz && (hz.L || hz.R)) break;
        }
      }
      const hz = Gm.zOf(g).hold;
      return (
        (s.steps / 60).toFixed(1) +
        's wounds ' +
        (o.wounds ? o.wounds.length : 0) +
        (hz && (hz.L || hz.R) ? ' HOLD' : ' 0')
      );
    }, sec);
  for (let k = 0; k < 14; k++) {
    const r = await adv(5);
    console.log('[' + nm + ']', r);
    if (r.endsWith('HOLD')) break;
  }
  for (let r = 0; r < 6; r++) {
    await close(Math.PI * 0.8);
    await p.waitForTimeout(30);
  }
  await p.screenshot({ path: out + '/' + nm + '-bite1.png' });
  await p.evaluate(() => {
    const g = G.app.A.g,
      Gm = G.game,
      s = g.s;
    for (let i = 0; i < 8; i++) {
      Gm.cmd(g, ['w', 15, 0, 0, 0, 100]);
      while (s.res) Gm.tick(g);
    }
  });
  for (let r = 0; r < 6; r++) {
    await close(Math.PI * 1.2);
    await p.waitForTimeout(30);
  }
  await p.screenshot({ path: out + '/' + nm + '-bite2.png' });
  console.log('[' + nm + '] errors', JSON.stringify(errs));
  await b.close();
})();
