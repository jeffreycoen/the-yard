for (const f of ['core.js', 'walker.js']) require('../../src/' + f);
const Mx = G.mech,
  fm = G.core.fm,
  R = Mx.RIG;
const base = JSON.parse(JSON.stringify(R));
function setRig(v) {
  Object.assign(R, JSON.parse(JSON.stringify(base)));
  if (v.hipX) R.hipX = v.hipX;
  if (v.fhx) R.foot.hx = v.fhx;
  if (v.fhz) R.foot.hz = v.fhz;
  if (v.hullhx) R.hull.hx = v.hullhx;
  if (v.wl) for (const k in R.wlFrac) R.wlFrac[k] *= v.wl;
}
function run(v, turn, travel, secs, stopAt) {
  setRig(v);
  let mech, mw;
  try {
    mw = Mx.makeWorld(500, 500);
    Mx.bindField(mw);
    mech = Mx.buildMech(mw, { x: 0, z: 0, yaw: 0, team: 2 });
    Mx.bindField(mw);
  } catch (e) {
    return 'BUILD FAILED ' + e.message;
  }
  mech.thrustersOn = !!v.thr;
  mech.thrustAssist = !!v.thr;
  mech.magicRide = 0;
  mech.magicAnchor = 0;
  mech.magicRail = 0;
  mech.magicSway = 0;
  mech.magicTd = 0;
  mech.noArrest = 1;
  for (let i = 0; i < 480; i++) {
    Mx.stepWorld(mw, null);
    if (Mx.mechFallen(mech)) return 'FELL while settling (' + (i / 120).toFixed(1) + ' s)';
  }
  const x0 = mech.hull.pos.x,
    z0 = mech.hull.pos.z;
  let fellAt = -1;
  const N = secs * 120;
  for (let i = 0; i < N; i++) {
    const hd = turn && i > 360 ? turn : 0;
    const tv = stopAt && i > stopAt * 120 ? 0 : travel;
    Mx.mechCommand(mech, { travel: tv, lateral: 0, heading: hd });
    Mx.stepWorld(mw, null);
    mw.events.length = 0;
    if (Mx.mechFallen(mech)) {
      fellAt = i / 120;
      break;
    }
  }
  const yaw = fm.atan2(mech.hull.R[6], mech.hull.R[8]);
  return (
    'went ' +
    Math.hypot(mech.hull.pos.x - x0, mech.hull.pos.z - z0).toFixed(1) +
    ', yaw ' +
    yaw.toFixed(2) +
    ', ' +
    (fellAt >= 0 ? 'FELL at ' + fellAt.toFixed(1) + ' s' : 'up')
  );
}
const vars = JSON.parse(process.argv[2]);
for (const v of vars) {
  console.log(JSON.stringify(v));
  for (const [nm, turn, tv, secs, stop] of [
    ['stand', 0, 0, 10, 0],
    ['walk', 0, 0.55, 30, 0],
    ['turn on spot', 1.57, 0, 30, 0],
    ['turn walking', 1.0, 0.3, 30, 0],
  ])
    console.log('   ', nm.padEnd(13), run(v, turn, tv, secs, stop));
}
