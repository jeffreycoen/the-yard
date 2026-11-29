for (const f of ['core.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const C = G.core,
  Gm = G.game,
  S = C.S,
  NI = C.NI;
let shown = 0;
for (const seed of Array.from({ length: 12 }, (_, i) => 1000 + i * 7919)) {
  const r = G.tests.botPlay(seed, 60, 0);
  if (!r.g.s.capHits) continue;
  const g = Gm.newGame(seed);
  for (const c of r.g.s.log) {
    Gm.cmd(g, c);
    let n = 0;
    while (g.s.res) {
      Gm.tick(g);
      n++;
      if (n === 890 && shown < 4) {
        shown++;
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
        console.log(
          seed,
          'cap cmd',
          JSON.stringify(c),
          aw.join(' '),
          'pending',
          g.s.ents
            .filter((e) => (e.t === 'charge' || e.t === 'drum') && e.st === 11 && (e.fuse >= 0 || e.t === 'charge'))
            .map((e) => e.t + e.fuse + '/' + e.life)
            .join(','),
        );
      }
    }
  }
}
