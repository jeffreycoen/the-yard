// browser: the new item pictures. 1) Rook's kit, filled by the harness with one of most things so every picture shows; 2) the zombie shot through the head (aim made sure by the harness), Rook set beside it, Search, its pockets on the two-sided screen
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2],
    nm = process.argv[3] || 'phone';
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({
    viewport: { width: W, height: H },
    deviceScaleFactor: 2,
    hasTouch: nm === 'phone',
    isMobile: nm === 'phone',
  });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=12345');
  await p.waitForTimeout(1500);
  await p.evaluate(() => document.querySelector('#go').click());
  await p.waitForTimeout(1200);
  await p.evaluate(() => {
    const s = G.app.A.g.s,
      k = s.kit,
      o = G.game.op(G.app.A.g);
    k.pack.push({ id: 'shot', dur: 0, wear: 0 }, { id: 'rev', dur: 0, wear: 0 }, { id: 'hatchet', dur: 5, wear: 0 });
    s.loot.med = 1;
    s.loot.food = 1;
    o.load = 5;
    k.tools.crowbar = 12;
    k.tools.bandage = 3;
    k.thr.flare = 1;
    k.thr.petrol = 1;
    k.thr.pipeb = 1;
    k.ammo.shell = 4;
    G.app.refreshHUD();
  });
  await p.click('#who button');
  await p.waitForTimeout(500);
  await p.click('[data-s="r0"]');
  await p.waitForTimeout(300);
  await p.screenshot({ path: out + '/' + nm + '-a1-kit.png' });
  await p.click('[data-cl]');
  console.log(
    'shot',
    await p.evaluate(() => {
      const g = G.app.A.g,
        w = g.w,
        S = G.core.S,
        o = G.game.op(g),
        e = g.s.ents[g.s.zIdx];
      g.s.sure = 1;
      const q = G.game.quantAim(w.F[e.b * S] - w.F[o.b * S], w.F[e.b * S + 2] - w.F[o.b * S + 2]);
      return G.app.doCmd(['a', G.game.VERB.W1, q[0], q[1], 1]);
    }),
  );
  for (let k = 0; k < 120; k++) {
    await p.waitForTimeout(250);
    if (await p.evaluate(() => !G.app.A.g.s.res && !G.app.A.run && !G.app.A.g.zjob)) break;
  }
  await p.waitForTimeout(500);
  console.log(
    'down',
    await p.evaluate(() => {
      const g = G.app.A.g;
      g.s.sure = 0;
      return g.s.ents[g.s.zIdx].st === G.game.ST.DOWN;
    }),
  );
  await p.evaluate(() => {
    const g = G.app.A.g,
      w = g.w,
      S = G.core.S,
      o = G.game.op(g),
      e = g.s.ents[g.s.zIdx];
    w.setPos(o.b, w.F[e.b * S] + 0.9, w.F[o.b * S + 1], w.F[e.b * S + 2] + 0.3);
    g.s.ap = 3;
    G.app.refreshHUD();
  });
  await p.waitForTimeout(600);
  console.log('search', await p.evaluate(() => G.app.doCmd(['a', G.game.VERB.SEARCH, 0, 0, 0])));
  for (let k = 0; k < 60; k++) {
    await p.waitForTimeout(250);
    if (await p.evaluate(() => !G.app.A.g.s.res && !G.app.A.run)) break;
  }
  await p.waitForTimeout(800);
  await p.screenshot({ path: out + '/' + nm + '-a2-body-pockets.png' });
  await p.click('[data-s="b1"]');
  await p.waitForTimeout(300);
  await p.screenshot({ path: out + '/' + nm + '-a3-body-rounds-picked.png' });
  console.log('errors', errs);
  await b.close();
})();
