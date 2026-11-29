const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=12345');
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    document.querySelector('#go').click();
  });
  await p.waitForTimeout(1200);
  await p.click('#endturn');
  for (let i = 0; i < 60; i++) {
    await p.waitForTimeout(60);
    const r = await p.evaluate(() => {
      const g = G.app.A.g,
        m = G.game.zOf(g),
        S = G.core.S,
        e = g.s.ents[g.s.zIdx],
        tb = m.waist ? m.waist.b : m.hull;
      const thr = m.thrusters.map((x) => +x.cur.toFixed(2));
      return JSON.stringify({
        thr,
        res: !!g.s.res,
        run: !!G.app.A.run,
        tbpos: tb.pos && [tb.pos.x, tb.pos.y, tb.pos.z].map((v) => +(v * 0.25).toFixed(2)),
        keys: Object.keys(tb).slice(0, 14),
        ent: [g.w.F[e.b * S], g.w.F[e.b * S + 1], g.w.F[e.b * S + 2]].map((v) => +v.toFixed(2)),
        p0: m.thrusters[0].p,
        topN: G.app.A.ovTop && (G.app.A.ovTop.n || G.app.A.ovTop.count || Object.keys(G.app.A.ovTop)),
      });
    });
    const j = JSON.parse(r);
    if (i < 2 || j.thr.some((v) => v > 0.1)) {
      console.log(i, r);
      await p.screenshot({ path: path.join(process.argv[2], 'd' + i + '.png') });
      if (i > 2) break;
    }
  }
  console.log('errors', errs.slice(0, 3));
  await b.close();
})();
