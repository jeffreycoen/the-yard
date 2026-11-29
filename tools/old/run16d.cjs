// browser run: the harness stands Rook at the toolbox, then at the locker (placing him is the harness, the actions are the game's own commands); screenshots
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
        if (G.app.refreshHUD) G.app.refreshHUD();
      },
      [x, z],
    );
  const cmd = (v) => p.evaluate((v) => G.app.doCmd(['a', G.game.VERB[v], 0, 0, 0]), v);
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
      return (
        r[r.length - 1].txt +
        ' | tools ' +
        JSON.stringify(G.app.A.g.s.kit.tools) +
        ' loot ' +
        JSON.stringify(G.app.A.g.s.loot)
      );
    });
  await place(8.55, -4);
  await p.waitForTimeout(900);
  await shot('1-locker-no-bar');
  await place(-4, -6.7);
  await p.waitForTimeout(900);
  await shot('2-toolbox');
  console.log('search', await cmd('SEARCH'));
  await settle();
  console.log(await last());
  await place(8.55, -4);
  await p.waitForTimeout(900);
  await shot('3-locker-chance');
  for (let i = 0; i < 8; i++) {
    await p.evaluate(() => {
      G.app.A.g.s.ap = 3;
    });
    const ok = await cmd('PRY');
    if (!ok) break;
    await p.waitForTimeout(450);
    await shot('4-pull' + i);
    await settle();
    console.log('pull', i, await last());
    if (
      await p.evaluate(() => {
        const g = G.app.A.g;
        return !G.game.pryT(g);
      })
    )
      break;
  }
  await p.waitForTimeout(600);
  await shot('5-open');
  await p.evaluate(() => {
    G.app.A.g.s.ap = 3;
  });
  console.log('search', await cmd('SEARCH'));
  await settle();
  console.log(await last());
  await shot('6-searched');
  await p.evaluate(() => document.querySelector('#squad') && document.querySelector('#squad').click());
  await p.waitForTimeout(500);
  await shot('7-kit');
  console.log('errors:', errs.length ? errs.slice(0, 6) : 'none');
  await b.close();
})();
