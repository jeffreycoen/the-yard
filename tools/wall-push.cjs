// the jeep into a wall: [AT=x,z,yaw] node tools/wall-push.cjs <seed> [speed m/s 2] [wall index, nearest when left out] [secs 10]
// he gets in, drives at the wall's middle at no more than the speed given, and it prints the slab's lean, its ground locks still holding, and when it became bricks.
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2] || 12345,
  vmax = +process.argv[3] || 2,
  secs = +process.argv[5] || 10;
console.log('seed', seed, 'speed', vmax);
if (process.env.AT) G._jeepAt = process.env.AT.split(',').map(Number); // x,z,yaw
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  w = g.w,
  F = w.F;
const e = Gm.jeepOf(g),
  o = Gm.op(g),
  hb = e.b * S;
e.fuel = 5; // (version 126) enough in the tank to drive at the wall (it starts near dry)
Gm.cmd(g, ['l', 2]);
Gm.runToRest(g);
for (const z of Gm.zEnts(g)) z.st = 5;
{
  const r = hb + 39;
  w.setPos(o.b, F[hb] + F[r] * 1.3 - F[r + 2] * 0.4, 0.86, F[hb + 2] + F[r + 6] * 1.3 - F[r + 8] * 0.4);
}
if (o.gun) w.setPos(o.gun.b, F[hb] + 1.3, 1.2, F[hb + 2] - 0.1);
Gm.cmd(g, ['w', 1]);
Gm.runToRest(g);
Gm.cmd(g, ['J']);
Gm.runToRest(g);
Gm.JEEP.vmax = vmax;
let W = s.walls[+process.argv[4]];
if (!W) {
  let bd = 1e9;
  for (const q of s.walls) {
    const d = Math.hypot(q.x - F[hb], q.z - F[hb + 2]);
    if (q.slab >= 0 && d < bd) ((bd = d), (W = q));
  }
}
console.log(
  'wall',
  W.id,
  'at',
  W.x.toFixed(1),
  W.z.toFixed(1),
  'runs',
  W.ax,
  W.az,
  'n',
  W.n,
  'courses',
  W.courses,
  'kg',
  W.kg,
  'tied',
  W.tied,
  'jeep at',
  F[hb].toFixed(1),
  F[hb + 2].toFixed(1),
);
// aim through the wall's middle, square to its face, from the side the jeep is on
const side = Math.sign(-(F[hb] - W.x) * W.az + (F[hb + 2] - W.z) * W.ax) || 1;
const nx = -W.az * side,
  nz = W.ax * side; // out of the face toward the jeep
let was = 0,
  top = 0;
let tms = 0,
  worst = 0;
for (let i = 0; i < 60 * secs; i++) {
  const t0 = process.hrtime.bigint();
  const px = F[hb],
    pz = F[hb + 2];
  // a point on the line square to the face, ahead of the jeep
  const dn = (px - W.x) * nx + (pz - W.z) * nz,
    tx = W.x + nx * (dn - 3),
    tz = W.z + nz * (dn - 3);
  const ddx = tx - px,
    ddz = tz - pz,
    dl = Math.hypot(ddx, ddz) || 1;
  Gm.cmd(g, ['w', 1, Math.round((ddx / dl) * 100), Math.round((ddz / dl) * 100)]);
  G._dbg = process.env.DBG ? 1 : 0;
  Gm.runToRest(g);
  G._dbg = 0;
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  tms += ms;
  worst = Math.max(worst, ms);
  const v = Gm.jeepSpeed(g, e);
  top = Math.max(top, Math.abs(v));
  if (W.slab < 0) {
    if (!was) console.log('t', (i / 60).toFixed(2), 'BRICKS at speed', v.toFixed(2), 'dist', dn.toFixed(2));
    was = 1;
    if (i % 30) continue;
  }
  if (i % 15 === 0 || (W.slab >= 0 && dn < 3.2 && i % 3 === 0)) {
    const so = W.slab * S;
    const tilt = W.slab >= 0 ? Math.acos(Math.min(1, 1 - 2 * (F[so + 4] * F[so + 4] + F[so + 6] * F[so + 6]))) : -1;
    console.log(
      't',
      (i / 60).toFixed(2),
      'v',
      v.toFixed(2),
      'to face',
      (dn - 1.6).toFixed(2),
      'tilt',
      tilt.toFixed(3),
      'impact',
      W.slab >= 0 ? F[so + G.core.O.IMPACT].toFixed(1) : '-',
      s.drive ? 'seated' : 'OUT',
    );
  }
}
console.log('top speed', top.toFixed(2), 'ms a step', (tms / (60 * secs)).toFixed(2), 'worst', worst.toFixed(1));
{
  const pieces = s.walls.filter((q) => q.slab >= 0),
    bricks = s.ents.filter((q) => q.t === 'wallb' && q.st === Gm.ST.OK).length;
  console.log(
    'pieces in one body',
    pieces.length,
    'courses',
    pieces.map((q) => q.courses).join(' '),
    '; loose bricks',
    bricks,
  );
}
