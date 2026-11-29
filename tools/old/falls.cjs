const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const outDir = process.argv[2];
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const errs = [];
  for (const [side, nm] of [
    [0, 'front'],
    [1, 'side'],
    [2, 'behind'],
  ]) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=12345');
    await p.waitForTimeout(1500);
    await p.evaluate(() => {
      document.querySelector('#pc').checked = true;
      document.querySelector('#go').click();
    });
    await p.waitForTimeout(800);
    await p.evaluate((side) => {
      const A = G.app.A,
        g = A.g,
        Gm = G.game,
        w = g.w,
        S = G.core.S,
        o = Gm.op(g),
        e = g.s.ents.find((x) => x.t === 'dead' && x.st === Gm.ST.HUNT);
      const f = [
        [0, -1],
        [1, 0],
        [0, 1],
      ][side];
      Gm._pose(w, e, w.F[o.b * S], w.F[o.b * S + 2] + 5, f[0], f[1]);
      e.plan = null;
    }, side);
    await p.waitForTimeout(400);
    await p.evaluate(() => {
      G.app.pickVerb(21);
      const q = G.app.aimPos();
      G.app.setAimWorld(q[0], q[1] + 5, true);
    });
    await p.waitForTimeout(600);
    await p.evaluate(() => {
      const b = document.querySelector('#parts button[data-p="1"]');
      if (b) b.click();
    });
    await p.waitForTimeout(900);
    await p.screenshot({ path: path.join(outDir, 'fall-' + nm + '-1-aim.png') });
    await p.click('#confirm');
    for (let i = 0; i < 80; i++) {
      await p.waitForTimeout(400);
      if (await p.evaluate(() => !G.app.A.g.s.res && !G.app.A.run)) break;
    }
    await p.waitForTimeout(900);
    await p.screenshot({ path: path.join(outDir, 'fall-' + nm + '-2-down.png') });
    await p.close();
  }
  console.log('errors:', errs.length ? errs : 'none');
  await b.close();
})();
