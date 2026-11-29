for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js']) require('../../src/' + f);
const Gm = G.game,
  C = G.core,
  S = C.S,
  O = C.O,
  NI = C.NI,
  IO = C.IO;
const g = Gm.newGame(12345, { groups: 0 });
const s = g.s,
  w = g.w,
  o = Gm.op(g);
const ox = w.F[o.b * S],
  oz = w.F[o.b * S + 2];
const e = s.ents.find((x) => x.t === 'dead');
for (const x of s.ents)
  if (x !== e && x.rig) {
    for (const p of x.parts) w.remove(p);
    x.st = Gm.ST.GONE;
  }
e.st = Gm.ST.HUNT;
Gm._pose(w, e, ox, oz + 1.2, 0, -1);
for (let i = 0; i < 200; i++) if (w.step() === 0 && i > 5) break;
s.kit.ready[0] = { id: process.argv[2] || 'pipe', dur: 99, wear: 0 };
s.peace = 1;
console.log(
  'DT',
  C.DT,
  'head',
  w.F[e.rig.p[0] * S].toFixed(2) - ox,
  w.F[e.rig.p[0] * S + 1].toFixed(2),
  (w.F[e.rig.p[0] * S + 2] - oz).toFixed(2),
);
console.log(Gm.cmd(g, ['a', Gm.VERB.W1, 0, 1200, 1]));
const pb = s.res.proj;
let n = 0;
while (g.s.res && n < 12) {
  const pe = s.ents.find((x) => x.b === pb);
  console.log(
    n,
    pe.st,
    (w.F[pb * S] - ox).toFixed(2),
    w.F[pb * S + 1].toFixed(2),
    (w.F[pb * S + 2] - oz).toFixed(2),
    'hit',
    w.I[pb * NI + IO.HIT],
    'kd',
    w.I[pb * NI + IO.HIT] >= 0 ? w.I[w.I[pb * NI + IO.HIT] * NI + IO.KD] : '',
    'headImp',
    w.F[e.rig.p[0] * S + O.IMPACT].toFixed(1),
  );
  Gm.tick(g);
  n++;
}
