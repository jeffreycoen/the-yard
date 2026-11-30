// a trap between him and a zombie that walks at him: Rook stands RANGE m from the nearest zombie, the trap is set DIST m in front of him across its way,
// it is told he is there, and what happens is printed (did it touch the trap, did it fall, the push on the wire, the wounds a board left, how long it took to reach him).
// node tools/trap-test.cjs <seed> <wire|cordwire|spikes|jaw|none> [range 8] [dist 3]   (TIED=1: the wire holds what its line holds, as when both ends are tied off)
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
G._dbg = process.env.DBG;
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2] || 12345,
  kind = process.argv[3] || 'wire',
  range = +process.argv[4] || 8,
  dist = +process.argv[5] || 3;
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  w = g.w;
Gm.cmd(g, ['l', 2]);
Gm.runToRest(g);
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
let te = null;
if (kind !== 'none') {
  s.kit.traps[kind] = 1;
  s.kit.tools.hammer = 5;
  Gm._trapSet(g, { id: kind, p: { x: zx, z: zz - range + dist, fx: 0, fz: 1 } });
  te = s.ents[s.ents.length - 1];
  if (process.env.TIED && te.hold) te.hold = Gm.TRAP[kind].line; // as if both ends were tied to something solid
}
const mech = Gm.zOf(g, e),
  cr = Gm.zCr(mech);
Gm.zAlert(g, e, 'sight');
const far = () => Math.hypot(mech.hull.pos.x / 4 - w.F[o.b * S], mech.hull.pos.z / 4 - w.F[o.b * S + 2]);
const fallen = () => G.mech.mechFallen(mech) || mech.hull.R[4] < 0.5;
let fellAt = null,
  reach = null,
  touched = null,
  w0 = (cr.wounds || []).length;
for (let i = 0; i < 60 * 40; i++) {
  Gm.cmd(g, ['w', 1]);
  Gm.runToRest(g);
  if (te && touched == null && (te.trips || te.hits)) touched = (i / 60).toFixed(1);
  if (fellAt == null && fallen()) fellAt = (i / 60).toFixed(1) + ' s, ' + far().toFixed(1) + ' m from him';
  if (far() < 1.3) {
    reach = (i / 60).toFixed(1);
    break;
  }
}
console.log(
  JSON.stringify({
    seed,
    kind,
    touchedAt: touched,
    fell: fellAt,
    reachedHimAt: reach,
    trap: te ? { st: te.st, peakN: te.peak, hold: te.hold, hits: te.hits } : null,
    wounds: (cr.wounds || []).slice(w0).map((x) => x.part + (x.depth ? ' ' + x.depth : '')),
    legStr: Gm.zwLegStr(mech).toFixed(2),
    zwOff: e.zwOff | 0,
    why: e.zwWhy,
  }),
);
for (const r of s.radio.slice(-4)) console.log('  ' + r.who + ': ' + r.txt);
