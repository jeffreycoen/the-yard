for (const f of ['core.js', 'walker.js']) require('../../src/' + f);
const Mx = G.mech,
  fm = G.core.fm;
function run(turn, travel, secs, stopAt) {
  const mw = Mx.makeWorld(500, 500);
  Mx.bindField(mw);
  const mech = Mx.buildMech(mw, { x: 0, z: 0, yaw: 0, team: 2 });
  Mx.bindField(mw);
  mech.thrustersOn = false;
  mech.thrustAssist = false;
  mech.magicRide = 0;
  mech.magicAnchor = 0;
  mech.magicRail = 0;
  mech.magicSway = 0;
  mech.magicTd = 0;
  mech.noArrest = 1;
  let fellAt = -1,
    minUp = 1;
  for (let i = 0; i < 480; i++) {
    Mx.stepWorld(mw, null);
    if (Mx.mechFallen(mech)) {
      return 'FELL while settling at step ' + i;
    }
  }
  const x0 = mech.hull.pos.x,
    z0 = mech.hull.pos.z;
  const N = secs * 120;
  for (let i = 0; i < N; i++) {
    const hd = turn && i > 360 ? turn : 0;
    const tv = stopAt && i > stopAt * 120 ? 0 : travel;
    Mx.mechCommand(mech, { travel: tv, lateral: 0, heading: hd });
    Mx.stepWorld(mw, null);
    mw.events.length = 0;
    const u = Mx.mechUp(mech);
    if (u < minUp) minUp = u;
    if (Mx.mechFallen(mech) && fellAt < 0) {
      fellAt = i / 120;
      break;
    }
  }
  const dx = mech.hull.pos.x - x0,
    dz = mech.hull.pos.z - z0;
  const yaw = fm.atan2(mech.hull.R[6], mech.hull.R[8]);
  return (
    'went ' +
    Math.hypot(dx, dz).toFixed(1) +
    ' m, yaw ' +
    yaw.toFixed(2) +
    ', least upright ' +
    minUp.toFixed(2) +
    ', mode ' +
    mech.state.mode +
    ', ' +
    (fellAt >= 0 ? 'FELL at ' + fellAt.toFixed(1) + ' s' : 'up')
  );
}
for (const [turn, tv, secs, stop] of [
  [0, 0, 10, 0],
  [0, 0.55, 30, 0],
  [0, 0.3, 30, 0],
  [0, 1.0, 30, 0],
  [0, 0.55, 30, 10],
  [0.5, 0.55, 30, 0],
  [1.0, 0.55, 30, 0],
  [1.57, 0.55, 30, 0],
  [1.57, 0.3, 30, 0],
  [-1.57, 0.55, 30, 0],
  [3.0, 0.55, 40, 0],
  [1.57, 0, 30, 0],
])
  console.log('turn', turn, 'travel', tv, 'secs', secs, 'stop at', stop, '->', run(turn, tv, secs, stop));
