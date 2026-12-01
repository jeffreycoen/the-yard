// browser: the jeep where he finds it, the GET IN card, driving, and the trunk with MAKE. args: outdir phone|desktop seed dsf
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2],
    nm = process.argv[3] || 'phone',
    seed = process.argv[4] || '7',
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
  const steps = () => p.evaluate(() => G.app.A.g.s.steps | 0);
  const wait = async (n) => {
    const s0 = await steps();
    await p.waitForFunction((t) => (G.app.A.g.s.steps | 0) >= t, s0 + n, { timeout: 900000 });
  };
  const put = (lx, lz) =>
    p.evaluate(
      ([lx, lz]) => {
        const g = G.app.A.g,
          Gm = G.game,
          w = g.w,
          S = G.core.S,
          o = Gm.op(g),
          e = Gm.jeepOf(g),
          F = w.F,
          h = e.b * S,
          r = h + 39;
        for (const z of Gm.zEnts(g)) z.st = 5; // the dead are out of play for the pictures
        const x = F[h] + F[r] * lx + F[r + 2] * lz,
          z = F[h + 2] + F[r + 6] * lx + F[r + 8] * lz,
          gx = o.gun ? F[o.gun.b * S] - F[o.b * S] : 0,
          gz = o.gun ? F[o.gun.b * S + 2] - F[o.b * S + 2] : 0;
        w.setPos(o.b, x, F[o.b * S + 1], z);
        w.setVel(o.b, 0, 0, 0);
        if (o.gun) w.setPos(o.gun.b, x + gx, F[o.gun.b * S + 1], z + gz), w.setVel(o.gun.b, 0, 0, 0);
        return [x, z];
      },
      [lx, lz],
    );
  await p.screenshot({ path: out + '/' + nm + '-jeep-1-start.png' });
  await put(1.4, -0.4);
  await wait(90);
  console.log('[' + nm + '] use', JSON.stringify(await p.evaluate(() => G.game.useInfo(G.app.A.g))));
  await p.screenshot({ path: out + '/' + nm + '-jeep-2-get-in.png' });
  if (!process.env.KEEPFUEL) await p.evaluate(() => (G.app.A.g.s.jeepFuelTest = G.game.jeepOf(G.app.A.g).fuel = 3)); // KEEPFUEL: leave the tank as he finds it
  console.log('[' + nm + '] in', await p.evaluate(() => G.game.cmd(G.app.A.g, ['J'])));
  await wait(100); // (version 126) past the buckling up
  await p.screenshot({ path: out + '/' + nm + '-jeep-3-in.png' });
  await p.keyboard.down('w');
  await wait(60);
  await p.screenshot({ path: out + '/' + nm + '-jeep-4-driving.png' });
  await p.keyboard.up('w');
  await wait(150);
  console.log('[' + nm + '] speed', await p.evaluate(() => G.game.jeepSpeed(G.app.A.g, G.game.jeepOf(G.app.A.g))));
  console.log('[' + nm + '] out', await p.evaluate(() => G.game.cmd(G.app.A.g, ['J'])));
  await wait(80); // (version 126) undoing the belt first
  await put(0, -2.3);
  await wait(60);
  console.log('[' + nm + '] trunk', JSON.stringify(await p.evaluate(() => G.game.useInfo(G.app.A.g))));
  await p.screenshot({ path: out + '/' + nm + '-jeep-5-trunk-card.png' });
  await p.evaluate(() =>
    document.getElementById('tuse').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })),
  );
  await p.waitForFunction(() => G.app.A.boxUp, null, { timeout: 600000 }).catch(() => console.log('no box'));
  await p.waitForTimeout(800);
  await p.screenshot({ path: out + '/' + nm + '-jeep-6-trunk-open.png' });
  console.log(
    '[' + nm + '] radio',
    JSON.stringify(await p.evaluate(() => G.app.A.g.s.radio.slice(-4).map((r) => r.txt))),
  );
  console.log('[' + nm + '] errors', errs.length ? errs : 'none');
  await b.close();
})();
