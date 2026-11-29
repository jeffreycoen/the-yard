for (const f of ['core.js', 'walker.js']) require('../../src/' + f);
const Mx = G.mech;
const DH = +process.argv[2] || 0.28,
  SP = +process.argv[3] || 0.9,
  WALK = +process.argv[4] || 870;
const mw = Mx.makeWorld(200, 200);
Mx.bindField(mw);
const m = Mx.buildMech(mw, { x: 0, z: 0, yaw: 0, team: 2 });
Mx.bindField(mw);
if (process.argv[5] === 'thr') {
  m.thrustersOn = true;
  m.thrustAssist = true;
}
for (let i = 0; i < 480; i++) Mx.stepWorld(mw, null);
const wrap = (a) => {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
};
let falls = 0,
  yaw = 0,
  log = [],
  cyc = 0,
  stopSteps = [],
  trimSteps = [],
  dist = 0;
for (let c = 0; c < 150; c++) {
  // trim in STAND
  yaw = wrap(yaw + DH);
  let i = 0,
    fell = false,
    ph = 'T';
  const step = (cmd) => {
    Mx.mechCommand(m, cmd);
    Mx.stepWorld(mw, null);
    if (Mx.mechFallen(m)) {
      fell = true;
    }
  };
  for (i = 0; i < 600 && !fell; i++) {
    step({ travel: 0, lateral: 0, heading: yaw });
    if (Math.abs(wrap(yaw - m.state.heading)) < 0.02 && i > 30) break;
  }
  trimSteps.push(i);
  const p0 = { x: m.hull.pos.x, z: m.hull.pos.z };
  if (!fell) {
    ph = 'W';
    for (i = 0; i < WALK && !fell; i++) step({ travel: SP, lateral: 0, heading: yaw });
  }
  if (!fell) {
    ph = 'S';
    for (i = 0; i < 1500 && !fell; i++) {
      step({ travel: 0, lateral: 0, heading: yaw });
      if (m.state.mode === 'STAND' && i > 60) break;
    }
    stopSteps.push(i);
  }
  dist += Math.hypot(m.hull.pos.x - p0.x, m.hull.pos.z - p0.z);
  if (fell) {
    falls++;
    log.push(c + ph + i);
    yaw = m.state.heading;
    Mx.respawnMech(mw, m, m.hull.pos.x, m.hull.pos.z, yaw);
    for (let k = 0; k < 480; k++) Mx.stepWorld(mw, null);
  }
}
const avg = (a) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(0),
  mx = (a) => Math.max(...a);
console.log(
  'DH',
  DH,
  'SP',
  SP,
  'WALK',
  WALK,
  'falls',
  falls,
  'of 150',
  log.join(' '),
  '| trim avg/max',
  avg(trimSteps),
  mx(trimSteps),
  'stop avg/max',
  avg(stopSteps),
  mx(stopSteps),
  'leg m',
  (dist / 150).toFixed(2),
);
