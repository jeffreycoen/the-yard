// browser: real-time play with the search in the background. Begin; shoot its right leg twice; let 25 s of game time run; record the longest frame and any time it waited on the search
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const seed = process.argv[2] || String(Math.floor(Math.random() * 1e9));
  console.log('seed', seed);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = [];
  p.on('pageerror', (e) => {
    if (errs.length < 2) errs.push(String(e.stack).slice(0, 600));
  });
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=' + seed);
  await p.waitForTimeout(1500);
  await p.click('#go');
  await p.waitForTimeout(1000);
  await p.evaluate(() => {
    const A = G.app.A;
    A.mx = { worst: 0, waits: 0, waitF: 0, jobs: [] };
    let last = performance.now(),
      lj = null;
    const f = () => {
      const t = performance.now(),
        d = t - last;
      last = t;
      if (d > A.mx.worst) A.mx.worst = d;
      const g = A.g;
      if (g.zbg && g.zbg !== lj) {
        lj = g.zbg;
        A.mx.jobs.push([(g.s.steps / 60).toFixed(1), g.zbg.kind]);
      }
      if (g.zbg && g.zbg.due <= g.s.steps && !g.zbg.done) A.mx.waitF++;
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  for (let k = 0; k < 3 && !(await p.evaluate(() => (G.game.zOf(G.app.A.g).hp || {}).Rleg === 0)); k++) {
    await p.evaluate(() => {
      const A = G.app.A,
        g = A.g,
        Gm = G.game,
        S = G.core.S,
        e = g.s.ents[g.s.zIdx],
        o = Gm.op(g);
      A.fq = [{ p: 4, q: Gm.quantAim(g.w.F[e.b * S] - g.w.F[o.b * S], g.w.F[e.b * S + 2] - g.w.F[o.b * S + 2]) }];
      A.slow = true;
    });
    await p.waitForTimeout(3000);
  } /* called shots at its right leg, as FOCUS would queue them */
  console.log('leg', await p.evaluate(() => JSON.stringify(G.game.zOf(G.app.A.g).hp)));
  const t0 = Date.now(),
    s0 = await p.evaluate(() => G.app.A.g.s.steps);
  await p.waitForTimeout(25000);
  console.log(
    await p.evaluate((s0) => {
      const A = G.app.A,
        s = A.g.s;
      return JSON.stringify({
        gameSecs: ((s.steps - s0) / 60).toFixed(1),
        worstFrameMs: Math.round(A.mx.worst),
        framesWaitingOnSearch: A.mx.waitF,
        jobs: A.mx.jobs,
        hp: G.game.zOf(A.g).hp,
        dist: G.game.liveDist(A.g).toFixed(2),
        it: document.getElementById('obj').textContent.slice(0, 60),
      });
    }, s0),
    'real secs',
    ((Date.now() - t0) / 1000).toFixed(1),
  );
  console.log('errors', errs);
  await b.close();
})();
