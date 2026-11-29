// browser run: the harness stands Rook by the pinned crate and by the standing shelf; the lift, search and shove are the game's own commands; screenshots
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
  const place = (x, z) =>
    p.evaluate(
      ([x, z]) => {
        const g = G.app.A.g,
          o = G.game.op(g),
          S = G.core.S;
        g.s.peace = 1;
        g.w.setPos(o.b, x, g.w.F[o.b * S + 1], z);
        g.s.ap = 3;
        G.app.refreshHUD();
      },
      [x, z],
    );
  const settle = async () => {
    for (let i = 0; i < 100; i++) {
      await p.waitForTimeout(300);
      if (await p.evaluate(() => !G.app.A.run && !G.app.A.g.s.res)) break;
    }
  };
  const shot = (t) => p.screenshot({ path: path.join(outDir, nm + '-' + t + '.png') });
  const last = () =>
    p.evaluate(() => {
      const r = G.app.A.g.s.radio;
      return r[r.length - 1].txt;
    });
  await shot('0-yard');
  await place(6, 3.0);
  await p.waitForTimeout(900);
  await shot('1-pinned');
  console.log('lift', await p.evaluate(() => G.app.doCmd(['a', G.game.VERB.LIFT, 0, 0, 0])));
  await p.waitForTimeout(700);
  await shot('2-lifting');
  await p.waitForTimeout(600);
  await shot('3-lifting');
  await settle();
  console.log(await last());
  await shot('4-clear');
  await p.evaluate(() => {
    G.app.A.g.s.ap = 3;
  });
  console.log('search', await p.evaluate(() => G.app.doCmd(['a', G.game.VERB.SEARCH, 0, 0, 0])));
  await settle();
  console.log(await last());
  await place(-6.5, 1.2);
  await p.waitForTimeout(900);
  await shot('5-shelf-standing');
  console.log(
    'shove',
    await p.evaluate(() => {
      const q = G.game.quantAim(0, 1);
      return G.app.doCmd(['a', G.game.VERB.SHOVE, q[0], q[1], 0]);
    }),
  );
  await p.waitForTimeout(600);
  await shot('6-tipping');
  await settle();
  await shot('7-shelf-down');
  console.log('errors:', errs.length ? errs.slice(0, 6) : 'none');
  await b.close();
})();
