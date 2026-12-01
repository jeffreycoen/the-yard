// browser: the shed standing with the SET CHARGE card, the charge lying lit, and what is left after it bursts. args: outdir phone|desktop seed dsf   (WALL=0..4, CLEAR=m)
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2],
    nm = process.argv[3] || 'phone',
    seed = process.argv[4] || '7',
    dsf = +(process.argv[5] || 1),
    wl = +process.env.WALL || 0,
    clear = +process.env.CLEAR || 6;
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
  // (version 136) he arrives belted into the jeep: out of it first, or moving him drags him against the belt
  // (version 141) and only moved once he is out: the belt takes time to undo, and a GET OUT asked while he is still buckling up is not taken
  for (let i = 0; i < 40; i++) {
    if (!(await p.evaluate(() => !!G.app.A.g.s.drive))) break;
    await p.evaluate(() => G.game.cmd(G.app.A.g, ['J']));
    await p.waitForTimeout(1000);
  }
  await p.waitForTimeout(1000);
  const place = (d) =>
    p.evaluate(
      ([wl, d]) => {
        const g = G.app.A.g,
          Gm = G.game,
          w = g.w,
          S = G.core.S,
          o = Gm.op(g),
          Sh = g.M.lay.shed;
        if (!Sh) return null;
        const Wl = g.M.lay.walls[Sh.w0 + wl], // (version 136) where the layout put the wall: the shed is a ring of stones now
          out = Gm.wallOf(Wl, Sh.x, Sh.z)[1] > 0 ? 1 : -1;
        for (const z of Gm.zEnts(g)) if (Math.hypot(w.F[z.b * S] - Sh.x, w.F[z.b * S + 2] - Sh.z) > 2.6) z.st = 5; // the others are out of play for the picture
        let c = Gm.wallAt(Wl, 0, -d * out);
        if (Math.abs(c[0]) > 18 || Math.abs(c[1]) > 18) c = Gm.wallAt(Wl, d, -1 * out);
        const gx = o.gun ? w.F[o.gun.b * S] - w.F[o.b * S] : 0,
          gz = o.gun ? w.F[o.gun.b * S + 2] - w.F[o.b * S + 2] : 0;
        w.setPos(o.b, c[0], w.F[o.b * S + 1], c[1]);
        w.setVel(o.b, 0, 0, 0);
        if (o.gun) (w.setPos(o.gun.b, c[0] + gx, w.F[o.gun.b * S + 1], c[1] + gz), w.setVel(o.gun.b, 0, 0, 0)); // his pistol goes with him
        return { k: Sh.k, kg: Wl.kg };
      },
      [wl, d],
    );
  console.log('[' + nm + '] shed', JSON.stringify(await place(0.6)));
  await p.waitForTimeout(4000);
  await p.screenshot({ path: out + '/' + nm + '-shed-1-standing.png' });
  console.log('[' + nm + '] use', JSON.stringify(await p.evaluate(() => G.game.useInfo(G.app.A.g))));
  console.log('[' + nm + '] set', await p.evaluate(() => G.game.cmd(G.app.A.g, ['E'])));
  await p.waitForFunction(() => !G.app.A.g.s.busy, null, { timeout: 600000 });
  await p.screenshot({ path: out + '/' + nm + '-shed-2-charge-set.png' });
  await place(clear);
  await p.waitForFunction(() => (G.app.A.g.s.blasts | 0) > 0, null, { timeout: 900000 });
  const s0 = await p.evaluate(() => G.app.A.g.s.steps | 0);
  for (const [i, n] of [
    [3, 20],
    [4, 90],
    [5, 240],
  ]) {
    await p.waitForFunction((t) => (G.app.A.g.s.steps | 0) >= t, s0 + n, { timeout: 900000 });
    await p.screenshot({ path: out + '/' + nm + '-shed-' + i + '.png' });
  }
  await place(-2.5); // then he walks up to look at what is left, standing where the shed was
  await p.waitForTimeout(3000);
  await p.screenshot({ path: out + '/' + nm + '-shed-6-close.png' });
  console.log(
    '[' + nm + '] after',
    JSON.stringify(
      await p.evaluate(() => {
        const g = G.app.A.g,
          Sh = g.M.lay.shed;
        return {
          welds: (() => { const Wd = g.s.stones.find((q) => q.bldg && Math.hypot(q.x - Sh.x, q.z - Sh.z) < 1); return Wd.js.filter((q) => !g.w.JI[q[0] * G.core.JNI + G.core.JALIVE]).length + ' of ' + Wd.js.length + ' broken'; })(),
          hp: G.game.op(g).hp,
          radio: g.s.radio.slice(-3).map((r) => r.who + ': ' + r.txt),
        };
      }),
    ),
    'errors',
    JSON.stringify(errs),
  );
  await b.close();
})();
