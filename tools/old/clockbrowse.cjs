// browser: the short opening popup, then how long a Wait and a Move take to watch, in real seconds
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
  await p.screenshot({ path: out + '/' + nm + '-c1-opening.png' });
  await p.click('#go');
  await p.waitForTimeout(800);
  console.log('live', await p.evaluate(() => G.app.A.g.s.live));
  const watch = async (cmd) => {
    const f0 = await p.evaluate(() => G.app.A.frameN);
    const t0 = Date.now();
    await p.evaluate((c) => G.app.doCmd(c), cmd);
    let search = 0;
    for (let k = 0; k < 400; k++) {
      await p.waitForTimeout(50);
      const st = await p.evaluate(() => [!!G.app.A.g.s.res, !!G.app.A.g.zjob]);
      if (st[1]) search += 50;
      if (!st[0]) break;
    }
    const f1 = await p.evaluate(() => G.app.A.frameN);
    console.log(
      '   frames',
      f1 - f0,
      'average frame',
      ((Date.now() - t0) / (f1 - f0)).toFixed(0),
      'ms (the page counts at most 100 ms of game time per frame)',
    );
    return [(Date.now() - t0) / 1000, search / 1000];
  };
  for (let i = 0; i < 2; i++) {
    const r = await watch(['w']);
    console.log(
      nm,
      'wait',
      i + 1,
      'took',
      r[0].toFixed(2),
      's to watch, of which about',
      r[1].toFixed(2),
      's working out how to move',
    );
  }
  const q = await p.evaluate(() => G.game.quantAim(-4, 0));
  const mv = await p.evaluate(() => G.game.VERB.MOVE);
  const r = await watch(['a', mv, q[0], q[1]]);
  console.log(nm, 'move 4 m took', r[0].toFixed(2), 's to watch, search', r[1].toFixed(2));
  await p.evaluate(() => G.app.showHelp());
  await p.waitForTimeout(400);
  await p.screenshot({ path: out + '/' + nm + '-c2-how-to-play.png' });
  console.log('errors', errs);
  await b.close();
})();
