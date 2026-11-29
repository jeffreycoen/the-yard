// browser run: the harness stands Rook 1.1 m from the zombie and puts a hatchet in his second slot; the strikes and the throw are the game's own commands; screenshots
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const outDir = process.argv[2];
  const nm = process.argv[3] || 'phone';
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const seed = +process.argv[4] || 12345;
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const errs = [];
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  p.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=' + seed);
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    document.querySelector('#go').click();
  });
  await p.waitForTimeout(1500);
  const settle = async () => {
    for (let i = 0; i < 200; i++) {
      await p.waitForTimeout(300);
      if (await p.evaluate(() => !G.app.A.run && !G.app.A.g.s.res && !G.app.A.g.zjob)) break;
    }
  };
  const shot = (t) => p.screenshot({ path: path.join(outDir, nm + '-' + t + '.png') });
  const last = (n) =>
    p.evaluate((n) => {
      const r = G.app.A.g.s.radio;
      return r
        .slice(-n)
        .map((x) => x.txt)
        .join(' / ');
    }, n || 1);
  const near = (gap) =>
    p.evaluate((gap) => {
      const g = G.app.A.g,
        w = g.w,
        S = G.core.S,
        o = G.game.op(g),
        e = g.s.ents[g.s.zIdx];
      g.s.peace = 1;
      const zx = w.F[e.b * S],
        zz = w.F[e.b * S + 2],
        ox = w.F[o.b * S],
        oz = w.F[o.b * S + 2],
        l = Math.hypot(zx - ox, zz - oz);
      w.setPos(o.b, zx - ((zx - ox) / l) * gap, w.F[o.b * S + 1], zz - ((zz - oz) / l) * gap);
      g.s.ap = 3;
      g.s.kit.ready[1] =
        g.s.kit.ready[1] && g.s.kit.ready[1].id === 'knife' && window.__h
          ? { id: 'hatchet', dur: 8, wear: 0 }
          : g.s.kit.ready[1];
      G.app.refreshHUD();
    }, gap);
  const hit = (slot, part) =>
    p.evaluate(
      ([slot, part]) => {
        const g = G.app.A.g,
          w = g.w,
          S = G.core.S,
          o = G.game.op(g),
          e = g.s.ents[g.s.zIdx];
        const q = G.game.quantAim(w.F[e.b * S] - w.F[o.b * S], w.F[e.b * S + 2] - w.F[o.b * S + 2]);
        return G.app.doCmd(['a', G.game.VERB.W1 + slot, q[0], q[1], part]);
      },
      [slot, part],
    );
  await near(1.1);
  await p.waitForTimeout(800);
  await shot('1-close');
  console.log('knife at the left leg', await hit(1, 6));
  await p.waitForTimeout(250);
  await shot('2-thrust');
  await settle();
  console.log(await last());
  await shot('3-after-knife');
  await p.evaluate(() => {
    window.__h = 1;
  });
  await near(1.1);
  console.log('hatchet at the body', await hit(1, 2));
  await p.waitForTimeout(250);
  await shot('4-chop');
  await settle();
  console.log(await last());
  await shot('5-after-hatchet');
  await near(4);
  console.log(
    'brick',
    await p.evaluate(() => {
      const g = G.app.A.g,
        w = g.w,
        S = G.core.S,
        o = G.game.op(g),
        cr = G.game.zOf(g);
      const q = G.game.quantAim(w.F[cr.P.chest.si * S] - w.F[o.b * S], w.F[cr.P.chest.si * S + 2] - w.F[o.b * S + 2]);
      return G.app.doCmd(['a', G.game.VERB.BRICK, q[0], q[1], 0]);
    }),
  );
  await p.waitForTimeout(500);
  await shot('6-brick');
  await settle();
  console.log(await last());
  await shot('7-after-brick');
  console.log('errors:', errs.length ? errs.slice(0, 6) : 'none');
  await b.close();
})();
