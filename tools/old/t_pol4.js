for (const f of ['core.js', 'walker.js']) require('../../src/' + f);
const Mx = G.mech;
const DH = +process.argv[2] || 0.25,
  SP = +process.argv[3] || 0.9,
  N = 690;
const mw = Mx.makeWorld(200, 200);
Mx.bindField(mw);
const m = Mx.buildMech(mw, { x: 0, z: 0, yaw: 0, team: 2 });
Mx.bindField(mw);
if (process.argv[5] === 'thr') {
  m.thrustersOn = true;
  m.thrustAssist = true;
}
for (let i = 0; i < 480; i++) Mx.stepWorld(mw, null);
let falls = 0,
  yaw = 0,
  minx = 0,
  maxx = 0,
  minz = 0,
  maxz = 0,
  lag = 0;
const wrap = (a) => {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
};
for (let turn = 0; turn < 220; turn++) {
  if (Math.abs(wrap(yaw - m.state.heading)) < 0.1) yaw = wrap(yaw + DH);
  else lag++;
  for (let i = 0; i < N; i++) {
    Mx.mechCommand(m, { travel: SP, lateral: 0, heading: yaw });
    Mx.stepWorld(mw, null);
    if (Mx.mechFallen(m)) {
      falls++;
      Mx.respawnMech(mw, m, m.hull.pos.x, m.hull.pos.z, m.state.heading);
      for (let k = 0; k < 480; k++) Mx.stepWorld(mw, null);
      break;
    }
  }
  const p = m.hull.pos;
  minx = Math.min(minx, p.x);
  maxx = Math.max(maxx, p.x);
  minz = Math.min(minz, p.z);
  maxz = Math.max(maxz, p.z);
}
console.log(
  'DH',
  DH,
  'SP',
  SP,
  'N',
  N,
  'falls',
  falls,
  'lag turns',
  lag,
  'extent x',
  (maxx - minx).toFixed(1),
  'z',
  (maxz - minz).toFixed(1),
  '(walker metres; game = x 4/9)',
);
