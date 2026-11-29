// How one zombie closes on him on foot: Rook stands RANGE m from the nearest zombie, at an angle ANGLE degrees off the way it faces, and it is
// told he is there. Prints its distance, what it is doing and its falls each second, then the time it took to come within 1.6 m.
// node tools/walk-test.cjs <seed> [range 8] [angle 0] [secs 60] [quiet]
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
if (process.env.ZD) Object.assign(G.game.ZD, JSON.parse(process.env.ZD));
const Gm = G.game,
  S = G.core.S;
const [seed, range, ang, secs, quiet] = [
  +process.argv[2] || 12345,
  +process.argv[3] || 8,
  +process.argv[4] || 0,
  +process.argv[5] || 60,
  process.argv[6],
];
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
const m = Gm.zOf(g, e),
  yaw = m.state.heading + (ang * Math.PI) / 180,
  zx = m.hull.pos.x / 4,
  zz = m.hull.pos.z / 4;
w.setPos(o.b, zx + Math.sin(yaw) * range, w.F[o.b * S + 1], zz + Math.cos(yaw) * range);
w.setVel(o.b, 0, 0, 0);
Gm.zAlert(g, e, 'sight');
const dist = () => Math.hypot(m.hull.pos.x / 4 - w.F[o.b * S], m.hull.pos.z / 4 - w.F[o.b * S + 2]);
const fallen = () => G.mech.mechFallen(m) || m.hull.R[4] < 0.5;
const fellAt = [];
let falls = 0,
  was = false,
  reach = null,
  cpu = 0,
  path = 0,
  lx = m.hull.pos.x,
  lz = m.hull.pos.z;
for (let q = 0; q < secs * 4 && Gm.alive(o); q++) {
  if (q % 4 === 0) Gm.zAlert(g, e, 'sight');
  const t = process.hrtime.bigint();
  Gm.cmd(g, ['w', 15]);
  Gm.runToRest(g);
  cpu += Number(process.hrtime.bigint() - t) / 1e6;
  const f = fallen();
  if (f && !was) {
    falls++;
    fellAt.push((q + 1) / 4);
  }
  was = f;
  path += Math.hypot(m.hull.pos.x - lx, m.hull.pos.z - lz) / 4;
  lx = m.hull.pos.x;
  lz = m.hull.pos.z;
  if (reach == null && dist() < 1.6) reach = (q + 1) / 4;
  if (!quiet && (q % 8 === 7 || (process.env.FINE && q < 24)))
    console.log(
      seed +
        ' t ' +
        (q + 1) / 4 +
        ' s: ' +
        dist().toFixed(2) +
        ' m, mode ' +
        ((m._crawl && m._crawl.mode) || m.state.mode) +
        ', upright ' +
        m.hull.R[4].toFixed(2) +
        ', falls ' +
        falls +
        ', rises ' +
        (e.rises | 0) +
        (m.zwA ? ', scripted walk' : '') +
        (e.act && e.act.tx != null ? ', going to ' + e.act.tx.toFixed(1) + ',' + e.act.tz.toFixed(1) : ', no order') +
        ' (it ' +
        ((m.hull.pos.x / 4).toFixed(1) + ',' + (m.hull.pos.z / 4).toFixed(1)) +
        ', him ' +
        w.F[o.b * S].toFixed(1) +
        ',' +
        w.F[o.b * S + 2].toFixed(1) +
        ')',
    );
  if (reach != null && q > reach * 4 + 8) break;
}
console.log(
  JSON.stringify({
    seed,
    range,
    ang,
    reachedAt: reach,
    fellAt,
    walkOn: e.zwOn | 0,
    walkOff: e.zwOff | 0,
    lastWhy: e.zwWhy || null,
    end: +dist().toFixed(2),
    falls,
    rises: e.rises | 0,
    walked: +path.toFixed(1),
    msPerGameSec: Math.round(cpu / secs),
  }),
);
