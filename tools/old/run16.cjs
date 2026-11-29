const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const outDir = process.argv[2];
  const nm = process.argv[3] || 'phone';
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const turns = +process.argv[4] || 2;
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const errs = [];
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  p.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=12345');
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    document.querySelector('#go').click();
  });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(outDir, nm + '-start.png') });
  const info = () =>
    p.evaluate(() => {
      const A = G.app.A,
        g = A.g,
        e = g.s.ents[g.s.zIdx],
        m = G.game.zOf(g),
        S = G.core.S,
        o = G.game.op(g);
      return JSON.stringify({
        turn: g.s.turn,
        res: !!g.s.res || !!A.run,
        mode: m.mode,
        up: +m.P.chest.R[4].toFixed(2),
        dist: +Math.hypot(g.w.F[e.b * S] - g.w.F[o.b * S], g.w.F[e.b * S + 2] - g.w.F[o.b * S + 2]).toFixed(2),
        rk: m.rk ? [Math.round(m.rk.f), Math.round(m.rk.s)] : 0,
      });
    });
  for (let turn = 0; turn < turns; turn++) {
    await p.click('#endturn');
    for (let i = 0; i < 80; i++) {
      await p.waitForTimeout(400);
      const s = await info();
      const j = JSON.parse(s);
      if (i % 4 === 1) {
        await p.screenshot({ path: path.join(outDir, nm + '-t' + turn + '-' + String(i).padStart(2, '0') + '.png') });
        console.log(turn, i, s);
      }
      if (!j.res && i > 2) break;
    }
    await p.screenshot({ path: path.join(outDir, nm + '-t' + turn + '-end.png') });
    console.log(turn, 'end', await info());
  }
  console.log('errors:', errs.length ? errs.slice(0, 6) : 'none');
  await b.close();
})();
