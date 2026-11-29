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
  // screenshot harness only: the zombie is laid on the ground unhurt at its start, so the get-up can be photographed
  await p.evaluate((sup) => {
    const g = G.app.A.g,
      cr = G.game.zOf(g),
      B = G.body,
      Mx = G.mech;
    const cx = cr.P.pelvis.pos.x,
      cz = cr.P.pelvis.pos.z;
    for (const b of cr.links) {
      b.pos.x -= cx;
      b.pos.z -= cz;
    }
    B.place(cr, Mx.lib.v3(1, 0, 0), ((sup ? -1 : 1) * Math.PI) / 2, cx / 4, 0.14, cz / 4 + 1);
    cr.mode = 'limp';
    for (let i = 0; i < 300; i++) Mx.stepWorld(g.s.zw, null);
  }, +process.argv[5] || 0);
  for (let turn = 0; turn < turns; turn++) {
    const t0 = Date.now();
    await p.evaluate(() => document.querySelector('#endturn').click());
    if (turn === 0) {
      for (const [tag, t] of [
        ['a', 0.15],
        ['b', 1.3],
        ['c', 2.4],
        ['d', 3.3],
      ]) {
        try {
          await p.waitForFunction(
            (t) => {
              const m = G.game.zOf(G.app.A.g);
              return m.mode === 'keys' && m.ks && m.ks.t / 2 > t;
            },
            t,
            { polling: 'raf', timeout: 120000 },
          );
          await p.screenshot({ path: path.join(outDir, nm + '-rise-' + tag + '.png') });
        } catch (e) {
          console.log('no frame', tag);
        }
      }
    }
    for (let k = 0; k < 400; k++) {
      await p.waitForTimeout(700);
      const j = JSON.parse(await info());
      if (k % 2 === 0 && k < 60)
        await p.screenshot({
          path: path.join(outDir, nm + '-t' + turn + '-' + String(k).padStart(2, '0') + '-' + j.mode + '.png'),
        });
      if (!j.busy && k > 1) break;
    }
    await p.screenshot({ path: path.join(outDir, nm + '-t' + turn + '-end.png') });
    console.log('turn', turn, 'wall ms', Date.now() - t0, await info());
  }
  console.log('errors:', errs.length ? errs.slice(0, 6) : 'none');
  await b.close();
})();
