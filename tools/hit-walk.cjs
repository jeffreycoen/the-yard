// a zombie shot while it walks at him: Rook stands RANGE m from the nearest zombie, it is told he is there, and he fires SHOTS rounds at PART.
// node tools/hit-walk.cjs <seed> <weapon> <part 0 body> [range] [shots]

require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game,
  S = G.core.S,
  O = G.core.O;
const [seed, wid, part, range, maxN] = [
  +process.argv[2] || 12345,
  process.argv[3] || 'r22',
  +process.argv[4] || 0,
  +process.argv[5] || 8,
  +process.argv[6] || 20,
];
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  w = g.w;
Gm.cmd(g, ['l', 2]);
Gm.runToRest(g);
s.peace = 1;
const o = Gm.op(g);
let e = null,
  bd = 1e9;
for (const z of Gm.zEnts(g)) {
  const d = Math.hypot(w.F[z.b * S] - w.F[o.b * S], w.F[z.b * S + 2] - w.F[o.b * S + 2]);
  if (d < bd) {
    bd = d;
    e = z;
  }
}
const zx = w.F[e.b * S],
  zz = w.F[e.b * S + 2];
w.setPos(o.b, zx, w.F[o.b * S + 1], zz - range);
w.setVel(o.b, 0, 0, 0);
s.kit.ready[0] = { id: wid, dur: 99, wear: 0 };
for (const a in s.kit.ammo) s.kit.ammo[a] = 999;
s.wsel = 0;
// (hit-walk) the zombie is told he is there and walks at him; Rook fires SHOTS body shots, one every 1.5 s once it walks; after each round that
// strikes, whether it is still on its feet 1.5 s later; then whether it reaches him and whether it falls on arriving.
const SHOTS = +process.argv[6] || 3;
s.peace = 0;
const mech = Gm.zOf(g, e);
Gm.zAlert(g, e, 'sight');
const dist = () => Math.hypot(mech.hull.pos.x / 4 - w.F[o.b * S], mech.hull.pos.z / 4 - w.F[o.b * S + 2]);
const fallen = () => G.mech.mechFallen(mech) || mech.hull.R[4] < 0.5;
const step = (n) => { for (let i = 0; i < n; i++) { Gm.cmd(g, ['w', 1]); Gm.runToRest(g); } };
step(60);
const after = [];
let struckN = 0, tries = 0;
while (struckN < SHOTS && tries < 12 && e.st !== Gm.ST.DOWN && dist() > 2.5) {
  tries++;
  const dx = w.F[e.b * S] - w.F[o.b * S], dz = w.F[e.b * S + 2] - w.F[o.b * S + 2], l = Math.hypot(dx, dz), q = Gm.quantAim(dx, dz);
  const r0 = s.radio.length;
  Gm.cmd(g, ['w', 6, 0, 0, Math.round((dx / l) * 100), Math.round((dz / l) * 100), Gm.VERB.W1, q[0], q[1], part]);
  Gm.runToRest(g);
  for (let j = 0; j < 4; j++) { Gm.cmd(g, ['w', 6, 0, 0, Math.round((dx / l) * 100), Math.round((dz / l) * 100)]); Gm.runToRest(g); }
  const hit = s.radio.slice(r0).some((r) => / round at /.test(r.d || r.txt) && !/went past|missed/.test(r.txt));
  if (hit) { struckN++; let fell = false; for (let i = 0; i < 150; i++) { step(1); if (fallen()) fell = true; } after.push(e.st === Gm.ST.DOWN ? 'dead' : fell ? 'fell' : 'stayed up'); }
  else step(30);
}
let reachAt = null, fellNear = false, t = 0;
for (; t < 25 * 4 && e.st !== Gm.ST.DOWN; t++) {
  step(15);
  if (reachAt == null && dist() < 1.6) reachAt = t / 4;
  if (reachAt != null && fallen()) fellNear = true;
  if (reachAt != null && t / 4 > reachAt + 4) break;
}
console.log(JSON.stringify({ seed, wid, shotsStruck: struckN, afterEachHit: after, noRise: e.noRise || null, reachedAfterShots: reachAt, fellNearHim: fellNear, walkOns: e.zwOn | 0, end: +dist().toFixed(2) }));
