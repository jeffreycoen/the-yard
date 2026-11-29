const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=777');
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    document.querySelector('#go').click();
  });
  await p.waitForTimeout(1500);
  const st = () =>
    p.evaluate(() => {
      const g = G.app.A.g,
        w = g.w,
        S = G.core.S,
        o = G.game.op(g),
        c = g.s.ents.find((e) => e.cab);
      return JSON.stringify({
        yard: g.s.yard,
        step: w.stepCount,
        rook: [w.F[o.b * S], w.F[o.b * S + 1], w.F[o.b * S + 2]].map((v) => +v.toFixed(2)),
        stance: o.stance,
        cab: c ? [w.F[c.b * S], w.F[c.b * S + 2]] : null,
        glazed: c ? G.game.glazed(g, c) : null,
        panes: c ? c.glass.map((q) => [w.F[q * S], w.F[q * S + 1], w.F[q * S + 2]].map((v) => +v.toFixed(2))) : null,
        ap: g.s.ap,
      });
    });
  console.log(await st());
  await p.evaluate(() => {
    const g = G.app.A.g,
      o = G.game.op(g),
      S = G.core.S;
    g.s.peace = 1;
    g.w.setPos(o.b, -9.0, g.w.F[o.b * S + 1], -3);
    g.s.ap = 3;
  });
  console.log(
    await p.evaluate(() => {
      const q = G.game.quantAim(-1, 0);
      return JSON.stringify(q) + ' ' + G.app.doCmd(['a', G.game.VERB.SHOVE, q[0], q[1], 0]);
    }),
  );
  await p.waitForTimeout(3000);
  console.log(await st());
  await b.close();
})();
