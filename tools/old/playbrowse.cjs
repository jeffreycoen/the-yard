// browser: starts paused; Play lets time run (the zombie closes in); an order given while time runs starts within a slice; Pause holds; auto-pause stops it
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2],
    nm = process.argv[3] || 'phone',
    dsf = +(process.argv[4] || 1);
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({
    viewport: { width: W, height: H },
    deviceScaleFactor: dsf,
    hasTouch: nm === 'phone',
    isMobile: nm === 'phone',
  });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=12345');
  await p.waitForTimeout(1500);
  await p.click('#go');
  await p.waitForTimeout(1500);
  const st = () =>
    p.evaluate(() => {
      const g = G.app.A.g;
      return {
        play: G.app.A.play,
        steps: g.s.steps,
        dist: +G.game.liveDist(g).toFixed(2),
        btn: document.getElementById('endturn').textContent,
        ap: document.getElementById('ap').textContent,
        log: g.s.log.length,
        paused: g.s.paused,
      };
    });
  console.log('after Begin', JSON.stringify(await st()));
  await p.screenshot({ path: out + '/' + nm + '-p1-paused-start.png' });
  await p.click('#endturn');
  await p.waitForTimeout(4000);
  console.log('4 s after Play', JSON.stringify(await st()));
  await p.screenshot({ path: out + '/' + nm + '-p2-running.png' });
  // an order while time runs: fire the rifle at it, through the game's own aim and Confirm path
  const r = await p.evaluate(() => {
    const g = G.app.A.g,
      w = g.w,
      S = G.core.S,
      o = G.game.op(g),
      e = g.s.ents[g.s.zIdx];
    const q = G.game.quantAim(w.F[e.b * S] - w.F[o.b * S], w.F[e.b * S + 2] - w.F[o.b * S + 2]);
    const n0 = g.s.log.length;
    const ok = G.app.doCmd(['a', G.game.VERB.W1, q[0], q[1]]);
    return { ok, pend: G.app.A.pend.length, n0 };
  });
  console.log('fire while running', JSON.stringify(r));
  await p.waitForTimeout(1500);
  console.log(
    '1.5 s later: last commands',
    JSON.stringify(await p.evaluate(() => G.app.A.g.s.log.slice(-4))),
    JSON.stringify(await st()),
  );
  await p.click('#endturn');
  await p.waitForTimeout(300);
  const a = await st();
  await p.waitForTimeout(1500);
  const b2 = await st();
  console.log('paused: steps', a.steps, '->', b2.steps, a.btn, '|', b2.ap);
  await p.screenshot({ path: out + '/' + nm + '-p3-paused.png' });
  await p.click('#endturn');
  for (let k = 0; k < 120; k++) {
    await p.waitForTimeout(500);
    const q = await st();
    if (!q.play) {
      console.log('stopped by itself', JSON.stringify(q));
      break;
    }
  }
  console.log('radio', JSON.stringify(await p.evaluate(() => G.app.A.g.s.radio.slice(-3).map((r) => r.txt))));
  await p.screenshot({ path: out + '/' + nm + '-p4-auto-paused.png' });
  console.log('errors', errs);
  await b.close();
})();
