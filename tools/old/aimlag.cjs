// browser: time running, aim the rifle at the zombie and at the ground for Move; how long each preview takes to work out (A.prevMs), sampled
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const nm = process.argv[2] || 'phone';
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({
    viewport: { width: W, height: H },
    deviceScaleFactor: 1,
    hasTouch: nm === 'phone',
    isMobile: nm === 'phone',
  });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=12345');
  await p.waitForTimeout(1500);
  await p.click('#go');
  await p.waitForTimeout(800);
  await p.click('#endturn');
  await p.waitForTimeout(800);
  for (const [lab, v, onZ] of [
    ['rifle at it', 'W1', 1],
    ['move', 'MOVE', 0],
  ]) {
    await p.evaluate(
      ([v, onZ]) => {
        const g = G.app.A.g,
          w = g.w,
          S = G.core.S,
          e = g.s.ents[g.s.zIdx],
          o = G.game.op(g);
        G.app.pickVerb(G.game.VERB[v]);
        const x = onZ ? w.F[e.b * S] : w.F[o.b * S] + 3,
          z = onZ ? w.F[e.b * S + 2] : w.F[o.b * S + 2] - 2;
        G.app.setAimWorld(x, z, true);
      },
      [v, onZ],
    );
    const ms = [];
    for (let i = 0; i < 12; i++) {
      await p.waitForTimeout(250);
      ms.push(await p.evaluate(() => +(G.app.A.prevMs || 0).toFixed(1)));
    }
    console.log(nm, lab, 'preview ms (sampled):', ms.join(' '), '| playing', await p.evaluate(() => G.app.A.play));
  }
  console.log('errors', errs);
  await b.close();
})();
