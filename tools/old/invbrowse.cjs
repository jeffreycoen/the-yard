// browser: Rook's inventory screen, then the harness stands him at the toolbox, Search is the game's own command, and the two-sided screen is tapped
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
  await p.click('#who button');
  await p.waitForTimeout(500);
  await p.screenshot({ path: out + '/' + nm + '-i1-inventory.png' });
  await p.click('[data-s="r0"]');
  await p.waitForTimeout(300);
  await p.screenshot({ path: out + '/' + nm + '-i1b-rifle-picked.png' });
  await p.click('[data-cl]');
  await p.evaluate(() => {
    const g = G.app.A.g,
      w = g.w,
      S = G.core.S,
      o = G.game.op(g),
      c = g.s.ents.find((e) => e.tool === 'crowbar');
    w.setPos(o.b, w.F[c.b * S], w.F[o.b * S + 1], w.F[c.b * S + 2] + 0.8);
    g.s.peace = 1;
    G.app.refreshHUD();
  });
  await p.waitForTimeout(600);
  console.log('search', await p.evaluate(() => G.app.doCmd(['a', G.game.VERB.SEARCH, 0, 0, 0])));
  for (let k = 0; k < 60; k++) {
    await p.waitForTimeout(250);
    if (await p.evaluate(() => !G.app.A.g.s.res && !G.app.A.run)) break;
  }
  await p.waitForTimeout(800);
  await p.screenshot({ path: out + '/' + nm + '-i2-toolbox-open.png' });
  await p.click('[data-s="b1"]');
  await p.waitForTimeout(300);
  await p.screenshot({ path: out + '/' + nm + '-i2b-hatchet-picked.png' });
  await p.click('[data-a="0"]');
  await p.waitForTimeout(400);
  await p.screenshot({ path: out + '/' + nm + '-i3-hatchet-taken.png' });
  await p.click('[data-cl]');
  await p.waitForTimeout(300);
  await p.click('#who button');
  await p.waitForTimeout(400);
  await p.screenshot({ path: out + '/' + nm + '-i4-inventory-after.png' });
  console.log('log', JSON.stringify(await p.evaluate(() => G.app.A.g.s.log)), 'errors', errs);
  await b.close();
})();
