// harness: Rook stood 1.1 m from the zombie; one blow of a hand weapon at a called part, then turns are ended; prints distance each turn
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S;
const [wid, part, turns, seed, gap] = JSON.parse(process.argv[2]);
const g = Gm.newGame(seed, { sure: 1, yard: 1 }),
  s = g.s,
  w = g.w,
  o = Gm.op(g),
  e = s.ents[s.zIdx],
  m = Gm.zOf(g);
s.kit.ready[0] = { id: wid, dur: 9, wear: 0 };
{
  const zx = w.F[e.b * S],
    zz = w.F[e.b * S + 2],
    ox = w.F[o.b * S],
    oz = w.F[o.b * S + 2],
    l = Math.hypot(zx - ox, zz - oz);
  w.setPos(o.b, zx - ((zx - ox) / l) * gap, w.F[o.b * S + 1], zz - ((zz - oz) / l) * gap);
}
s.ap = 3;
const q = Gm.quantAim(w.F[e.b * S] - w.F[o.b * S], w.F[e.b * S + 2] - w.F[o.b * S + 2]);
Gm.cmdSync(g, ['a', Gm.VERB.W1, q[0], q[1], part]);
console.log(seed, s.radio.slice(-1)[0].txt);
const d = () => Math.hypot(m.P.pelvis.pos.x / 4 - w.F[o.b * S], m.P.pelvis.pos.z / 4 - w.F[o.b * S + 2]).toFixed(2);
// Rook steps back to 6 m (harness), then turns end
{
  const zx = w.F[e.b * S],
    zz = w.F[e.b * S + 2],
    ox = w.F[o.b * S],
    oz = w.F[o.b * S + 2],
    l = Math.hypot(zx - ox, zz - oz);
  w.setPos(o.b, zx - ((zx - ox) / l) * 6, w.F[o.b * S + 1], zz - ((zz - oz) / l) * 6);
}
for (let t = 0; t < turns; t++) {
  const t0 = Date.now();
  Gm.cmdSync(g, ['e']);
  console.log(
    seed,
    'turn',
    s.turn,
    'dist',
    d(),
    'mode',
    m.mode,
    'health',
    JSON.stringify(m.hp),
    (((Date.now() - t0) / 1000) | 0) + 's',
  );
}
