for (const f of ['core.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const C = G.core,
  Gm = G.game,
  S = C.S,
  NI = C.NI;
for (const seed of [1000, 8919, 16838]) {
  const r = G.tests.botPlay(seed, 25, 0);
  console.log(
    'seed',
    seed,
    'caps',
    r.g.s.capHits,
    'over',
    JSON.stringify(r.g.s.over),
    'turn',
    r.g.s.turn,
    'radio:',
    r.g.s.radio
      .slice(-3)
      .map((m) => m.txt)
      .join(' | '),
  );
  const g = Gm.newGame(seed);
  for (const c of r.g.s.log) {
    Gm.cmd(g, c);
    let n = 0;
    while (g.s.res) {
      Gm.tick(g);
      n++;
      if (n === 880) {
        const aw = [];
        for (let b = 0; b < g.w.n; b++) {
          const fl = g.w.I[b * NI + 1];
          if (fl & 1 && !(fl & 6))
            aw.push(
              b +
                ':k' +
                g.w.I[b * NI + 3] +
                ':v' +
                Math.hypot(g.w.F[b * S + 7], g.w.F[b * S + 8], g.w.F[b * S + 9]).toFixed(3) +
                ':w' +
                Math.hypot(g.w.F[b * S + 10], g.w.F[b * S + 11], g.w.F[b * S + 12]).toFixed(3) +
                ':y' +
                g.w.F[b * S + 1].toFixed(2),
            );
        }
        console.log(' cap cmd', JSON.stringify(c), aw.join(' '));
      }
    }
  }
}
