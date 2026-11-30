// browser: the brick wall standing, the SHOVE card, and what is left after the shove. args: outdir phone|desktop seed dsf
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2],
    nm = process.argv[3] || 'phone',
    seed = process.argv[4] || '12345',
    dsf = +(process.argv[5] || 1);
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dsf, hasTouch: nm === 'phone' });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, '../src', 'index.html') + '?seed=' + seed);
  await p.waitForSelector('#go', { timeout: 60000 });
  await p.click('#go');
  await p.waitForTimeout(300);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(1500);
  // he is stood on the near side of the wall, in reach of it
  const info = await p.evaluate(
    ([wi, side]) => {
      const g = G.app.A.g,
        Gm = G.game,
        w = g.w,
        S = G.core.S,
        o = Gm.op(g),
        W = g.s.walls && g.s.walls[wi];
      if (!W) return null;
      for (const z of Gm.zEnts(g)) if (Math.hypot(w.F[z.b * S] - W.x, w.F[z.b * S + 2] - W.z) > 3) z.st = 5; // the others are put out of play for the picture
      const at = Gm.wallAt(W, 0.3, -0.6 * side);
      w.setPos(o.b, at[0], w.F[o.b * S + 1], at[1]);
      w.setVel(o.b, 0, 0, 0);
      return { x: W.x, z: W.z, kg: W.kg };
    },
    [+process.env.WALL || 0, +process.env.SIDE || 1],
  );
  console.log('[' + nm + '] wall', JSON.stringify(info));
  if (!info) return b.close();
  await p.waitForTimeout(4000);
  await p.screenshot({ path: out + '/' + nm + '-wall-1-standing.png' });
  console.log('[' + nm + '] use', JSON.stringify(await p.evaluate(() => G.game.useInfo(G.app.A.g))));
  const ok = await p.evaluate(() => G.game.cmd(G.app.A.g, ['V']));
  for (let i = 2; i <= 5; i++) {
    await p.waitForFunction(
      (n) => (G.app.A.g.s.steps | 0) >= n,
      (await p.evaluate(() => G.app.A.g.s.steps | 0)) + (i === 2 ? 50 : 60),
      { timeout: 240000 },
    );
    await p.screenshot({ path: out + '/' + nm + '-wall-' + i + '.png' });
  }
  console.log(
    '[' + nm + '] shove',
    ok,
    JSON.stringify(
      await p.evaluate(
        (wi) => ({
          bricks: G.app.A.g.s.walls[wi].bs.length,
          lie: (() => {
            const g = G.app.A.g,
              w = g.w,
              S = G.core.S,
              W = g.s.walls[wi];
            let y0 = 9,
              y1 = -9,
              z0 = 99,
              z1 = -99;
            for (const b of W.bs.length ? W.bs : [W.slab]) {
              const y = w.F[b * S + 1],
                z = w.F[b * S + 2] - W.z;
              y0 = Math.min(y0, y);
              y1 = Math.max(y1, y);
              z0 = Math.min(z0, z);
              z1 = Math.max(z1, z);
            }
            return [y0, y1, z0, z1].map((v) => +v.toFixed(2));
          })(),
          radio: G.app.A.g.s.radio.slice(-3).map((r) => r.who + ': ' + r.txt),
        }),
        +process.env.WALL || 0,
      ),
    ),
    'errors',
    JSON.stringify(errs),
  );
  await b.close();
})();
