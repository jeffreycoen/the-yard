for (const f of ['core.js', 'walker.js']) require('../../src/' + f);
const Mx = G.mech,
  fm = G.core.fm;
function run(thr, ride, turn, travel, secs) {
  const mw = Mx.makeWorld(500, 500);
  Mx.bindField(mw);
  const mech = Mx.buildMech(mw, { x: 0, z: 0, yaw: 0, team: 2 });
  Mx.bindField(mw);
  mech.thrustersOn = thr;
  mech.thrustAssist = thr;
  if (ride !== null) mech.magicRide = ride;
  for (let i = 0; i < 480; i++) Mx.stepWorld(mw, null);
  const x0 = mech.hull.pos.x,
    z0 = mech.hull.pos.z;
  let fellAt = -1,
    minUp = 1;
  const N = secs * 120;
  for (let i = 0; i < N; i++) {
    const hd = turn && i > 360 ? turn : 0;
    Mx.mechCommand(mech, { travel, lateral: 0, heading: hd });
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
    'dist ' +
    Math.hypot(dx, dz).toFixed(1) +
    ' m (machine units), hull height ' +
    mech.hull.pos.y.toFixed(2) +
    ', yaw ' +
    yaw.toFixed(2) +
    ', least upright ' +
    minUp.toFixed(2) +
    ', ' +
    (fellAt >= 0 ? 'FELL at ' + fellAt.toFixed(1) + ' s' : 'up')
  );
}
const secs = +process.argv[2] || 20;
for (const [thr, ride] of [
  [true, null],
  [false, null],
  [false, 0],
  [true, 0],
])
  for (const [turn, tv] of [
    [0, 0.55],
    [1.57, 0.55],
    [3.0, 0.55],
    [0, 1.0],
  ])
    console.log(
      'rockets',
      thr ? 'on ' : 'off',
      'ride damper',
      ride === null ? 'default' : ride,
      'turn',
      turn,
      'travel',
      tv,
      '->',
      run(thr, ride, turn, tv, secs),
    );
