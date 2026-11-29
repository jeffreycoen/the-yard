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
function run(v, secs) {
  setRig(v);
  const mw = Mx.makeWorld(500, 500);
  Mx.bindField(mw);
  const mech = Mx.buildMech(mw, { x: 0, z: 0, yaw: 0, team: 2 });
  Mx.bindField(mw);
  mech.thrustersOn = v.thr !== 0;
  mech.thrustAssist = v.thr !== 0;
  mech.magicRide = 0;
  mech.magicAnchor = 0;
  mech.magicRail = 0;
  mech.magicSway = 0;
  mech.magicTd = 0;
  mech.noArrest = 1;
  mech.gasJ = 0;
  mech.gasPwr = 0;
  const k = mech.k;
  if (v.cap) k.strideCap *= v.cap;
  if (v.rate) k.travelRate *= v.rate;
  for (const q in v.k || {}) k[q] = v.k[q];
  if (v.per) {
    k.tSS *= v.per;
    k.tDS *= v.per;
    k.stepPeriod *= v.per;
  }
  for (let i = 0; i < 360; i++) {
    Mx.stepWorld(mw, null);
  }
  const x0 = mech.hull.pos.x,
    z0 = mech.hull.pos.z;
  let fellAt = -1;
  const N = secs * 120;
  let thr = 0;
  for (let i = 0; i < N; i++) {
    Mx.mechCommand(mech, { travel: v.tv, lateral: 0, heading: 0 });
    Mx.stepWorld(mw, null);
    mw.events.length = 0;
    for (const t of mech.thrusters) thr += t.cur;
    if (Mx.mechFallen(mech)) {
      fellAt = i / 120;
      break;
    }
  }
  const T = fellAt >= 0 ? fellAt : secs;
  const dz = mech.hull.pos.z - z0,
    dx = mech.hull.pos.x - x0;
  return (
    'fwd ' +
    (dz * 0.25).toFixed(2) +
    ' m side ' +
    (dx * 0.25).toFixed(2) +
    ' m in ' +
    (T / 2).toFixed(1) +
    ' s = ' +
    ((dz * 0.25) / (T / 2)).toFixed(2) +
    ' m/s, rockets mean ' +
    (thr / (6 * T * 120)).toFixed(2) +
    ', ' +
    (fellAt >= 0 ? 'FELL' : 'up') +
    '  [period ' +
    (k.stepPeriod / 2).toFixed(2) +
    ' s, stride cap ' +
    (k.strideCap * 0.25).toFixed(2) +
    ' m]'
  );
}
const P = { hipX: 0.45, fhx: 0.25, fhz: 0.52, hullhx: 0.7, wl: 0.5 };
const vars = JSON.parse(process.argv[2]);
const secs = +process.argv[3] || 28;
for (const v of vars) {
  const u = v.mach ? v : Object.assign({}, P, v);
  console.log(JSON.stringify(v).padEnd(40), run(u, secs));
}
