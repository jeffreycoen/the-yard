for (const f of ['core.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const C = G.core,
  Gm = G.game,
  S = C.S,
  NI = C.NI;
const r = G.tests.botPlay(8919, 25, 0);
const g = Gm.newGame(8919);
for (const c of r.g.s.log) {
  Gm.cmd(g, c);
  if (c[0] === 'a' && c[1] === 1 && c[2] === 3123) {
    const d = g.s.res.proj;
    for (let n = 0; n < 40; n++) {
      Gm.tick(g);
      const o = d * S;
      console.log(
        n,
        'p',
        g.w.F[o].toFixed(2),
        g.w.F[o + 1].toFixed(2),
        g.w.F[o + 2].toFixed(2),
        'v',
        g.w.F[o + 7].toFixed(1),
        g.w.F[o + 8].toFixed(1),
        g.w.F[o + 9].toFixed(1),
        'hit',
        g.w.I[d * NI + 6],
        'fl',
        g.w.I[d * NI + 1],
        'nc',
        g.w.nc,
      );
    }
    break;
  }
  Gm.runToRest(g);
}
