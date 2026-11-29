for (const f of ['core.js', 'walker.js']) require('../../src/' + f);
const Mx = G.mech;
const LEN = +process.argv[2] || 12,
  SP = +process.argv[3] || 0.9,
  BS = +process.argv[4] || SP;
const mw = Mx.makeWorld(80, 80);
Mx.bindField(mw);
const m = Mx.buildMech(mw, { x: 0, z: 0, yaw: 0, team: 2 });
Mx.bindField(mw);
m.thrustersOn = true;
m.thrustAssist = true;
for (let i = 0; i < 480; i++) Mx.stepWorld(mw, null);
let dir = 1,
  falls = 0,
  trips = 0,
  log = [],
  since = 0;
for (let step = 0; step < 150000; step++) {
  const z = m.hull.pos.z;
  if (dir > 0 && z > LEN) {
    dir = -1;
    trips++;
    since = 0;
  } else if (dir < 0 && z < 0) {
    dir = 1;
    trips++;
    since = 0;
  }
  since++;
  Mx.mechCommand(m, { travel: dir > 0 ? SP : -BS, lateral: 0, heading: 0 });
  Mx.stepWorld(mw, null);
  if (Mx.mechFallen(m)) {
    falls++;
    log.push((dir > 0 ? 'F' : 'B') + since);
    Mx.respawnMech(mw, m, m.hull.pos.x, m.hull.pos.z, 0);
    for (let k = 0; k < 480; k++) Mx.stepWorld(mw, null);
    since = 0;
  }
}
console.log(
  'LEN',
  LEN,
  'SP',
  SP,
  'BS',
  BS,
  'falls',
  falls,
  'trips',
  trips,
  log.join(' '),
  'x',
  m.hull.pos.x.toFixed(1),
);
