// browser run: Rook shoots its leg with the .22 each turn through the game's own commands, then ends turns; prints time per turn and takes screenshots
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const outDir = process.argv[2];
  const nm = process.argv[3] || 'phone';
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const turns = +process.argv[4] || 4,
    part = +process.argv[5] || 4,
    seed = +process.argv[6] || 12345;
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
        busy: !!A.run || g.s.phase !== 'player',
        mode: m.mode,
        face: +m.P.chest.R[7].toFixed(2),
        dist: +Math.hypot(g.w.F[e.b * S] - g.w.F[o.b * S], g.w.F[e.b * S + 2] - g.w.F[o.b * S + 2]).toFixed(2),
        lost: Object.keys(m.lost).join('/'),
        searches: m.searches | 0,
        pace: m.found ? +m.found.pace.toFixed(2) : null,
        hp: o.hp,
        obj: document.querySelector('#obj').textContent,
      });
    });
  const settle = async (tag) => {
    const t0 = Date.now();
    for (let i = 0; i < 200; i++) {
      await p.waitForTimeout(300);
      const j = JSON.parse(await info());
      if (!j.busy && i > 1) break;
    }
    return Date.now() - t0;
  };
  await p.evaluate(() => {
    G.app.A.g.s.sure = 1;
  }); // screenshot harness only: aim without stray, so the leg is struck on a known turn
  await p.screenshot({ path: path.join(outDir, nm + '-start.png') });
  const nshots = +process.argv[7] || 2;
  for (let turn = 0; turn < turns; turn++) {
    let shot = null;
    const t0 = Date.now();
    if (turn < nshots)
      shot = await p.evaluate((part) => {
        const g = G.app.A.g,
          Gm = G.game,
          S = G.core.S,
          e = g.s.ents[g.s.zIdx],
          o = Gm.op(g);
        const q = Gm.quantAim(g.w.F[e.b * S] - g.w.F[o.b * S], g.w.F[e.b * S + 2] - g.w.F[o.b * S + 2]);
        return G.app.doCmd(['a', Gm.VERB.W1, q[0], q[1], part]);
      }, part);
    if (shot) {
      await p.waitForTimeout(700);
      await p.screenshot({ path: path.join(outDir, nm + '-t' + turn + '-shot.png') });
      await settle();
    }
    const st = JSON.parse(await info());
    if (!shot || st.turn === turn + 1) await p.evaluate(() => document.querySelector('#endturn').click());
    for (const k of [1, 2, 3]) {
      await p.waitForTimeout(1300);
      await p.screenshot({ path: path.join(outDir, nm + '-t' + turn + '-mid' + k + '.png') });
    }
    await settle();
    await p.screenshot({ path: path.join(outDir, nm + '-t' + turn + '-end.png') });
    console.log('turn', turn, 'shot', shot, 'wall ms', Date.now() - t0, await info());
  }
  console.log('errors:', errs.length ? errs.slice(0, 6) : 'none');
  await b.close();
})();
