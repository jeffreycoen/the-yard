// coldsnap's stone shed and the demolition charge: he sets the charge at the foot of the shed's back wall from outside, gets clear, and it bursts.
// node tools/stone-charge.cjs <seed> [how far he gets clear, m 12]   (K=0..3 turns the shed). Prints what stood, what fell, and what became of the dead inside.
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
if (process.env.K != null) G._shedK = +process.env.K;
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2] || 7,
  clear = +process.argv[3] || 12;
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  w = g.w,
  F = w.F,
  Sh = g.M.lay.shed,
  o = Gm.op(g);
if (!Sh) {
  console.log('seed', seed, 'no shed');
  process.exit(0);
}
const Wd = s.stones.find((q) => q.bldg && Math.hypot(q.x - Sh.x, q.z - Sh.z) < 1);
Gm.cmd(g, ['l', 2]);
Gm.runToRest(g);
const inShed = Gm.zEnts(g).filter((z) => Math.hypot(F[z.b * S] - Sh.x, F[z.b * S + 2] - Sh.z) < 2.6);
for (const z of Gm.zEnts(g)) if (inShed.indexOf(z) < 0) z.st = 5; // the others are out of play for the measurement
const run = (n) => {
  for (let i = 0; i < n; i++) {
    Gm.cmd(g, ['w', 1]);
    Gm.runToRest(g);
  }
};
// outside the back wall's middle: the back is +z before the shed is turned (Sh.along is its +x)
const bx = -Sh.along[1],
  bz = Sh.along[0], // its +z, turned
  hz = (Math.abs(bx) * Wd.span[0] + Math.abs(bz) * Wd.span[1]) + 0.05;
w.setPos(o.b, Sh.x + bx * (hz + 0.62), F[o.b * S + 1], Sh.z + bz * (hz + 0.62));
if (o.gun) w.setPos(o.gun.b, Sh.x + bx * (hz + 0.62), F[o.gun.b * S + 1], Sh.z + bz * (hz + 0.62));
w.setVel(o.b, 0, 0, 0);
run(2);
const use = Gm.useInfo ? Gm.useInfo(g) : null;
console.log('seed', seed, 'shed turned', Sh.k, 'stones', Wd.bs.length, 'welds', Wd.js.length, 'inside', inShed.length, 'use', use && (use.name + ' ' + use.act), 'cmd', Gm.cmd(g, ['E']));
let n = 0;
while (s.busy && n++ < 900) run(1);
console.log('set after', (n / 60).toFixed(1), 's; charges', JSON.stringify(s.charges));
w.setPos(o.b, Sh.x + bx * (hz + clear), F[o.b * S + 1], Sh.z + bz * (hz + clear));
if (o.gun) w.setPos(o.gun.b, Sh.x + bx * (hz + clear), F[o.gun.b * S + 1], Sh.z + bz * (hz + clear));
w.setVel(o.b, 0, 0, 0);
const P0 = Wd.bs.map((b) => [F[b * S], F[b * S + 1], F[b * S + 2]]);
run(Gm.CHARGE.fuse + 60 * 8);
const moved = Wd.bs.filter((b, i) => Math.hypot(F[b * S] - P0[i][0], F[b * S + 1] - P0[i][1], F[b * S + 2] - P0[i][2]) > 0.3).length,
  stand = Wd.bs.filter((b, i) => Math.hypot(F[b * S] - P0[i][0], F[b * S + 1] - P0[i][1], F[b * S + 2] - P0[i][2]) < 0.05).length,
  broken = Wd.js.filter((q) => !w.JI[q[0] * G.core.JNI + G.core.JALIVE]).length;
console.log(
  JSON.stringify({
    seed,
    stonesMoved: moved + '/' + Wd.bs.length,
    stonesWhereLaid: stand + '/' + Wd.bs.length,
    weldsBroken: broken + '/' + Wd.js.length,
    dead: inShed.map((z) => (z.st === 5 ? 'killed ' + (z.stoneKill || z.cause) : 'up ' + z.st)),
    him: o.st,
    hp: o.ph,
  }),
);
