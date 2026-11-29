for (const f of ['core.js', 'walker.js']) require('../../src/' + f);
const Mx = G.mech;
const LEN = +process.argv[2] || 20,
  DB = +process.argv[3] || 1.0,
  pol = process.argv[4] || 'hold',
  SP = +process.argv[5] || 0.9;
const mw = Mx.makeWorld(80, 80);
Mx.bindField(mw);
const m = Mx.buildMech(mw, { x: 0, z: 0, yaw: 0, team: 2 });
Mx.bindField(mw);
for (let i = 0; i < 480; i++) Mx.stepWorld(mw, null);
let wi = 1,
  falls = 0,
  minUp = 1,
  trips = 0;
const ends = [0, LEN];
for (let turn = 0; turn < 160; turn++) {
  let al = ends[wi] - m.hull.pos.z;
  if (Math.abs(al) < DB) {
    wi = 1 - wi;
    trips++;
  }
  let hold = 0;
  for (let i = 0; i < 690; i++) {
    const along = ends[wi] - m.hull.pos.z;
    let want = along > DB ? SP : along < -DB ? -SP : 0;
    if (pol === 'hold') {
      if (want * m.state.cmdT.f < 0 || (hold && m.state.mode !== 'STAND')) {
        want = 0;
        hold = 1;
      } else hold = 0;
    }
    Mx.mechCommand(m, { travel: want, lateral: 0, heading: 0 });
    Mx.stepWorld(mw, null);
    minUp = Math.min(minUp, m.hull.R[4]);
    if (Mx.mechFallen(m)) {
      falls++;
      if (0) console.log('fell turn', turn, 'step', i, 'z', m.hull.pos.z.toFixed(2), 'x', m.hull.pos.x.toFixed(2));
      Mx.respawnMech(mw, m, m.hull.pos.x, m.hull.pos.z, 0);
      for (let k = 0; k < 480; k++) Mx.stepWorld(mw, null);
      break;
    }
  }
}
console.log(
  'LEN',
  LEN,
  'DB',
  DB,
  pol,
  'falls',
  falls,
  'trips',
  trips,
  'minUp',
  minUp.toFixed(3),
  'SP',
  SP,
  'z',
  m.hull.pos.z.toFixed(1),
  'x drift',
  m.hull.pos.x.toFixed(2),
);
