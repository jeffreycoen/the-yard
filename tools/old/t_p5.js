for (const f of ['core.js', 'walker.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  C = G.core,
  S = C.S,
  NI = C.NI,
  IO = C.IO;
const g = Gm.newGame(12345);
Gm.cmd(g, ['e']);
let seen = {};
while (g.s.res) {
  const k = g.s.noise.length;
  const w = g.w;
  const evs = [];
  Gm.tick(g);
  for (let i = k; i < g.s.noise.length; i++) {
    const n = g.s.noise[i]; // find event
    let who = '';
    for (let q = 0; q < w.nev; q++) {
      const a = w.EV[q * 6],
        b = w.EV[q * 6 + 1];
      if (Math.abs(w.EV[q * 6 + 3] - n[0]) < 0.02 && Math.abs(w.EV[q * 6 + 5] - n[1]) < 0.02)
        who = w.I[a * NI + IO.KD] + '/' + w.I[b * NI + IO.KD] + ' imp ' + w.EV[q * 6 + 2].toFixed(1);
    }
    const key = who.split(' imp')[0];
    seen[key] = (seen[key] || 0) + 1;
    if (seen[key] < 4) console.log('step', g.s.res ? g.s.res.steps : '-', JSON.stringify(n), who);
  }
}
console.log(
  seen,
  g.s.ents.filter((e) => e.st === 1).map((e) => e.id),
);
