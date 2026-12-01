// the jeep: node tools/jeep-test.cjs <seed> [secs 8] [dirX dirZ]
// he gets in, holds the move stick one way, and it prints speed, fuel, where it is, and what it did to the dead.
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2] || 12345,
  secs = +process.argv[3] || 8,
  dx = process.argv[4] != null ? +process.argv[4] : 0,
  dz = process.argv[5] != null ? +process.argv[5] : 100;
if (process.env.YAW) G._jeepYaw = +process.env.YAW;
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  w = g.w,
  F = w.F;
const e = Gm.jeepOf(g),
  o = Gm.op(g);
console.log(
  'seed',
  seed,
  'jeep at',
  F[e.b * S].toFixed(2),
  F[e.b * S + 2].toFixed(2),
  'him',
  F[o.b * S].toFixed(2),
  F[o.b * S + 2].toFixed(2),
  'gate',
  g.M.gate,
);
Gm.cmd(g, ['l', 2]);
Gm.runToRest(g);
if (process.env.PEACE) for (const z of Gm.zEnts(g)) z.st = 5;
// walk him to the driver's door
const hb = e.b * S;
{
  const r = hb + 39;
  w.setPos(o.b, F[hb] + F[r] * 1.3 - F[r + 2] * 0.4, 0.86, F[hb + 2] + F[r + 6] * 1.3 - F[r + 8] * 0.4);
}
if (o.gun) w.setPos(o.gun.b, F[hb] + 1.3, 1.2, F[hb + 2] - 0.1);
Gm.cmd(g, ['w', 1]);
Gm.runToRest(g);
console.log('use', JSON.stringify(Gm.useInfo(g)));
if (process.env.FUEL) e.fuel = +process.env.FUEL;
if (process.env.ROT) {
  const q = Gm.yawQ ? Gm.yawQ(1, 0) : [0.7071, 0, 0.7071, 0];
  w.setPose(o.b, F[o.b * S], F[o.b * S + 1], F[o.b * S + 2], q[0], q[1], q[2], q[3]);
}
if (!process.env.NOJEEP) console.log('get in', Gm.cmd(g, ['J']));
Gm.runToRest(g);
const kills0 = e.kills | 0;
let tms = 0,
  worst = 0;
for (let i = 0; i < 60 * secs; i++) {
  const t0 = process.hrtime.bigint();
  let sx = dx,
    sz = dz;
  if (process.env.GATE) {
    const G0 = g.M.gate,
      tz = F[hb + 2] < G0[1] - 6 ? G0[1] - 7 : G0[1] + 6,
      ddx = G0[0] - F[hb],
      ddz = tz - F[hb + 2],
      dl = Math.hypot(ddx, ddz) || 1;
    sx = Math.round((ddx / dl) * 100);
    sz = Math.round((ddz / dl) * 100);
  }
  if (process.env.TARGET) {
    // steer at the nearest of the dead that is still up
    const MS = Gm.MS || 4 / 9;
    let best = null,
      bd = 1e9;
    for (const z of Gm.zEnts(g)) {
      if (z.st === 5) continue;
      const m = Gm.zOf(g, z),
        zx = w.F[z.b * S],
        zz = w.F[z.b * S + 2],
        d = Math.hypot(zx - F[hb], zz - F[hb + 2]);
      if (d < bd) {
        bd = d;
        best = [zx, zz];
      }
    }
    if (best) {
      sx = Math.round(((best[0] - F[hb]) / bd) * 100);
      sz = Math.round(((best[1] - F[hb + 2]) / bd) * 100);
    }
  }
  Gm.cmd(g, ['w', 1, sx, sz]);
  Gm.runToRest(g);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  if (process.env.JT && s.drive) {
    const o2 = s.drive.j * 12,
      f = s.drive.belt ? s.drive.bf : Math.hypot(w.JF[o2 + 7], w.JF[o2 + 8], w.JF[o2 + 9]) * 60;
    if (f > +(process.env.JMIN || 2000)) console.log('   seat force', f.toFixed(0), 'N at', (i / 60).toFixed(2));
  }
  tms += ms;
  worst = Math.max(worst, ms);
  if (i % (+process.env.EVERY || 30) === 0)
    console.log(
      't',
      (i / 60).toFixed(1),
      'v',
      Gm.jeepSpeed(g, e).toFixed(2),
      'pos',
      F[hb].toFixed(2),
      F[hb + 1].toFixed(2),
      F[hb + 2].toFixed(2),
      'fuel',
      e.fuel.toFixed(4),
      'steer',
      e.steer.toFixed(2),
      'him',
      F[o.b * S].toFixed(2),
      F[o.b * S + 1].toFixed(2),
      F[o.b * S + 2].toFixed(2),
      'yaw',
      Math.atan2(F[hb + 39 + 2], F[hb + 39 + 8]).toFixed(2),
      'up',
      F[hb + 39 + 4].toFixed(2),
      'drive',
      !!s.drive,
      'thr',
      (e.thr || 0).toFixed(2),
      JSON.stringify(s.stick),
      o.st,
      s.over ? 'OVER ' + s.over.reason : '',
    );
}
console.log(
  'dealt',
  e.dealt | 0,
  'J, kills',
  (e.kills | 0) - kills0,
  'ms/step',
  (tms / (60 * secs)).toFixed(2),
  'worst',
  worst.toFixed(1),
);
console.log(
  s.radio
    .slice(-6)
    .map((r) => r.who + ': ' + r.txt)
    .join('\n'),
);
