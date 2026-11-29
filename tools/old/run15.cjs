const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const outDir = process.argv[2];
  const nm = process.argv[3] || 'phone';
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const turns = +process.argv[4] || 5;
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
        e = g.s.ents[g.s.nearDead],
        m = G.game.zOf(g);
      return JSON.stringify({
        turn: g.s.turn,
        res: !!g.s.res || !!A.run,
        mode: m.state.mode,
        up: +m.hull.R[4].toFixed(2),
        falls: e.falls | 0,
        thr: +m.thrusters.reduce((q, t) => q + t.cur, 0).toFixed(2),
        hp: G.game.op(g).hp,
        over: !!g.s.over,
      });
    });
  let n = 0;
  for (let turn = 0; turn < turns; turn++) {
    const j0 = JSON.parse(await info());
    if (j0.over) break;
    await p.click('#endturn');
    for (let i = 0; i < 70; i++) {
      await p.waitForTimeout(450);
      const s = await info();
      const j = JSON.parse(s);
      if (i % 5 === 2 || j.up < 0.93 || j.thr > 0.8) {
        await p.screenshot({ path: path.join(outDir, nm + '-t' + turn + '-' + String(i).padStart(2, '0') + '.png') });
        console.log(turn, i, s);
        n++;
      }
      if (!j.res && i > 2) break;
    }
  }
  console.log('errors:', errs.length ? errs.slice(0, 6) : 'none', 'shots', n);
  await b.close();
})();
