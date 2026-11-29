for (const f of ['core.js', 'walker.js']) require('../../src/' + f);
const Mx = G.mech;
const mode = process.argv[2] || 'walk',
  LW = +process.argv[3] || 20,
  LH = +process.argv[4] || 18,
  TR = +process.argv[5] || 0.9;
const mw = Mx.makeWorld(200, 200);
Mx.bindField(mw);
const m = Mx.buildMech(mw, { x: 0, z: 0, yaw: 0, team: 2 });
Mx.bindField(mw);
m.thrustersOn = true;
m.thrustAssist = true;
for (let i = 0; i < 480; i++) Mx.stepWorld(mw, null);
const wrap = (a) => {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
};
const wps = [
  [0, LH],
  [LW, LH],
  [LW, 0],
  [0, 0],
];
let wi = 0,
  falls = 0,
  log = [],
  corners = 0,
  lastC = 0,
  cs = [],
  gmin = 1e18,
  turning = false,
  since = 0;
for (let step = 0; step < 200000; step++) {
  const p = m.hull.pos,
    wp = wps[wi],
    dx = wp[0] - p.x,
    dz = wp[1] - p.z,
    d = Math.hypot(dx, dz);
  if (d < 2.5) {
    wi = (wi + 1) % 4;
    corners++;
    lastC = step;
    turning = true;
    since = 0;
    continue;
  }
  const yaw = Math.atan2(dx, dz),
    he = wrap(yaw - m.state.heading);
  since++;
  if (turning && Math.abs(he) < 0.15) {
    turning = false;
    cs.push(step - lastC);
  }
  let tr = TR;
  if (mode === 'stand' && turning) tr = 0;
  Mx.mechCommand(m, { travel: tr, lateral: 0, heading: yaw });
  Mx.stepWorld(mw, null);
  if (m.gasJ != null) gmin = Math.min(gmin, m.gasJ / m.gasMax);
  if (Mx.mechFallen(m)) {
    falls++;
    log.push((turning ? 'T' : 'S') + since);
    Mx.respawnMech(mw, m, p.x, p.z, m.state.heading);
    for (let k = 0; k < 480; k++) Mx.stepWorld(mw, null);
    since = 0;
  }
}
const avg = (a) => (a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(0) : '-');
console.log(
  mode,
  LW,
  LH,
  'travel',
  TR,
  'falls',
  falls,
  'corners',
  corners,
  log.join(' '),
  '| corner steps avg',
  avg(cs),
  'max',
  Math.max(...cs),
  'gas min',
  gmin.toFixed(2),
);
