// does hiding work against one of the dead: node tools/hide-chase.cjs <seed> <saw|lost> [kind wardrobe] [secs 30]
// The nearest of the dead to where he starts is used; the others are put out of play. A place of the kind is set down near it:
//  saw:  3.5 m before it, door toward it, with him at the door in its sight. He gets in while it watches.
//  lost: 4 m behind it (out of its sight cone), door away from it. It knows he is about (it heard him at the door), but does not see him go in.
// Then it prints, each 2 s, what it is doing (hunting / searching / unaware), how far it is from the place, and whether the place still stands.
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2] || 12345,
  mode = process.argv[3] || 'saw',
  kind = process.argv[4] || 'wardrobe',
  secs = +process.argv[5] || 30;
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  w = g.w,
  F = w.F;
Gm.cmd(g, ['l', 2]);
Gm.runToRest(g);
const o = Gm.op(g),
  Z = Gm.zEnts(g);
// a spot is clear if no other solid body's box overlaps the place's footprint (with 0.3 m to spare and room before its door)
const clear = (x, zq, fx, fz) => {
  const T = Gm.HIDEK[kind],
    r = Math.max(T.W, T.D) / 2 + 0.3;
  for (let b = 0; b < w.n; b++) {
    const fl = w.I[b * G.core.NI + G.core.IO.FL],
      kd = w.I[b * G.core.NI + G.core.IO.KD];
    if (
      !(fl & 1) ||
      kd === 1 ||
      kd === 34 ||
      kd === 28 ||
      kd === 29 ||
      kd === 30 ||
      b === o.b ||
      (o.gun && b === o.gun.b)
    )
      continue;
    const k = b * 6,
      AB = w.AB;
    for (const [qx, qz] of [
      [x, zq],
      [x + fx * (T.D / 2 + 0.6), zq + fz * (T.D / 2 + 0.6)],
    ])
      if (AB[k] < qx + r && AB[k + 3] > qx - r && AB[k + 2] < qz + r && AB[k + 5] > qz - r && AB[k + 1] < 2.2)
        return false;
  }
  return true;
};
let z = null;
for (const q of Z) {
  const mm = Gm.zOf(g, q),
    yw = Math.atan2(mm.hull.R[6], mm.hull.R[8]),
    d0 = mode === 'saw' ? 3.5 : -4;
  if (
    clear(mm.hull.pos.x / 4 + Math.sin(yw) * d0, mm.hull.pos.z / 4 + Math.cos(yw) * d0, -Math.sin(yw), -Math.cos(yw))
  ) {
    z = q;
    break;
  }
}
if (!z) {
  console.log('no clear ground by any of the dead');
  process.exit(0);
}
for (const q of Z) if (q !== z) q.st = 5;
const m = Gm.zOf(g, z),
  zx = m.hull.pos.x / 4,
  zz = m.hull.pos.z / 4,
  yaw = Math.atan2(m.hull.R[6], m.hull.R[8]),
  fx = Math.sin(yaw),
  fz = Math.cos(yaw);
const e = Gm.hideEnts(g).find((q) => q.k === kind && !q.folded);
const T = Gm.HIDEK[kind],
  d = mode === 'saw' ? 3.5 : -4,
  cx = zx + fx * d,
  cz = zz + fz * d;
Gm.hideBuild(g, e, cx, 0, cz, -fx, -fz); // saw: its door toward it; lost: behind it, its door away from it
const A = Gm.hideAt(g, e),
  P0 = Gm.hideSpot(e, A); // where he stands to get in
w.setPos(o.b, P0[0], 0.852, P0[1]);
if (o.gun) w.setPos(o.gun.b, P0[0] + A.fx * 0.4, 1.2, P0[1] + A.fz * 0.4);
console.log(
  'seed',
  seed,
  mode,
  kind,
  'zombie',
  z.id,
  'at',
  zx.toFixed(2),
  zz.toFixed(2),
  'place at',
  A.x.toFixed(2),
  A.z.toFixed(2),
  'door to',
  A.fx.toFixed(2),
  A.fz.toFixed(2),
);
Gm.cmd(g, ['w', 1]);
Gm.runToRest(g);
if (mode === 'lost') {
  // it knows he is about, where he stood a moment ago (as if it had just heard him there), and is hunting
  z.noticed = 1;
  z.know = [F[o.b * S], F[o.b * S + 2]];
  z.senseT = s.steps | 0;
}
console.log('it sees him at the door:', Gm.zSeesHim(g, z, o));
console.log(
  'get in',
  kind === 'carton' ? Gm.cmd(g, ['Z', e.id]) && Gm.cmd(g, ['Z']) : Gm.cmd(g, ['Y']), // (version 132) a carton is picked up, then put on
);
for (let i = 0; i < 300 && s.busy; i++) {
  Gm.cmd(g, ['w', 1]);
  Gm.runToRest(g);
}
console.log('hidden', !!s.hide, 'it saw him go in:', z.sawIn === e.id, 'it sees him now:', Gm.zSeesHim(g, z, o));
for (let t = 0; t < secs * 4; t++) {
  Gm.cmd(g, ['w', 15]);
  Gm.runToRest(g);
  if (t % (process.env.FINE ? 1 : 8) === (process.env.FINE ? 0 : 7)) {
    const B = Gm.hideAt(g, e);
    console.log(
      't',
      (t + 1) / 4,
      z.zst,
      'by',
      z.knowBy || '-',
      'from the place',
      Math.hypot(m.hull.pos.x / 4 - B.x, m.hull.pos.z / 4 - B.z).toFixed(2),
      'place moved',
      Math.hypot(B.x - A.x, B.z - A.z).toFixed(2),
      'up',
      B.up.toFixed(2),
      'hidden',
      !!s.hide,
      'open',
      Gm.hideOpen(g, e).toFixed(2),
      'hands on it',
      Object.values(m.hold || {})
        .filter((h) => h && h.tb != null && e.parts.indexOf(h.tb) >= 0)
        .map(
          (h) =>
            (h.tb === e.door ? 'door' : e.parts.indexOf(h.tb)) +
            (h.f ? '(' + h.f.map((v) => -v.toFixed(0)).join(',') + ' N)' : ''),
        )
        .join('+') || 0,
      'floor y',
      F[e.parts[0] * S + 1].toFixed(2),
      'lid y',
      F[e.parts[1] * S + 1].toFixed(2),
      'him y',
      F[o.b * S + 1].toFixed(2),
      'welds',
      (() => {
        let n = 0;
        for (const j of e.welds) if (w.JI[j * G.core.JNI + 2]) n++;
        return n;
      })(),
      'wear',
      (e.wear || 0).toFixed(2),
      'his blood',
      (o.blood != null ? o.blood : 0).toFixed ? (o.blood || 0).toFixed(2) : '',
    );
  }
}
console.log(
  'radio',
  s.radio
    .slice(-5)
    .map((r) => r.txt)
    .join(' | '),
);
console.log(
  'the place',
  e.k,
  'state',
  e.st,
  'wear',
  (e.wear || 0).toFixed(2),
  'folded',
  !!e.folded,
  'can be picked up',
  Gm.boxLeft(e),
); // (version 132)
