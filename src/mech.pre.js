// ===== mech.gen.js : the walking machine. Built by mkmech.cjs. =====
// The middle of this file is coldsnap's src/engine/mech.js, copied whole. Three things are changed by the build:
// the module lines are removed, sine / cosine / arctangent / exponent calls go to the fixed routines in core.js,
// and it runs on the small copy of coldsnap's body, weld and contact code below instead of coldsnap's core.
(function (G) {
'use strict';
const fm = G.core.fm;
const __mech__ = (function () {
  function v3(x = 0, y = 0, z = 0) { return { x, y, z }; }
  function qIdent() { return { x: 0, y: 0, z: 0, w: 1 }; }
  function qNorm(q) { const l = Math.sqrt(q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w) || 1; q.x /= l; q.y /= l; q.z /= l; q.w /= l; return q; }
  function qFromAxis(axis, ang) { const s = fm.sin(ang / 2); return { x: axis.x * s, y: axis.y * s, z: axis.z * s, w: fm.cos(ang / 2) }; }
  function qMul(o, a, b) {
    const x = a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y;
    const y = a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x;
    const z = a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w;
    const w = a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z;
    o.x = x; o.y = y; o.z = z; o.w = w; return o;
  }
  function qIntegrate(q, w, dt) {
    const hx = w.x * dt * 0.5, hy = w.y * dt * 0.5, hz = w.z * dt * 0.5;
    const dq = { x: hx, y: hy, z: hz, w: 0 };
    const r = qMul({ x: 0, y: 0, z: 0, w: 0 }, dq, q);
    q.x += r.x; q.y += r.y; q.z += r.z; q.w += r.w;
    return qNorm(q);
  }
  function qToR(q, R) {
    const x = q.x, y = q.y, z = q.z, w = q.w;
    const x2 = x + x, y2 = y + y, z2 = z + z;
    const xx = x * x2, xy = x * y2, xz = x * z2;
    const yy = y * y2, yz = y * z2, zz = z * z2;
    const wx = w * x2, wy = w * y2, wz = w * z2;
    R[0] = 1 - (yy + zz); R[1] = xy + wz; R[2] = xz - wy;
    R[3] = xy - wz; R[4] = 1 - (xx + zz); R[5] = yz + wx;
    R[6] = xz + wy; R[7] = yz - wx; R[8] = 1 - (xx + yy);
    return R;
  }
  const V = {
    set: (o, x, y, z) => { o.x = x; o.y = y; o.z = z; return o; },
    copy: (o, a) => { o.x = a.x; o.y = a.y; o.z = a.z; return o; },
    add: (o, a, b) => { o.x = a.x + b.x; o.y = a.y + b.y; o.z = a.z + b.z; return o; },
    sub: (o, a, b) => { o.x = a.x - b.x; o.y = a.y - b.y; o.z = a.z - b.z; return o; },
    scale: (o, a, s) => { o.x = a.x * s; o.y = a.y * s; o.z = a.z * s; return o; },
    addScaled: (o, a, b, s) => { o.x = a.x + b.x * s; o.y = a.y + b.y * s; o.z = a.z + b.z * s; return o; },
    dot: (a, b) => a.x * b.x + a.y * b.y + a.z * b.z,
    cross: (o, a, b) => { const x = a.y * b.z - a.z * b.y, y = a.z * b.x - a.x * b.z, z = a.x * b.y - a.y * b.x; o.x = x; o.y = y; o.z = z; return o; },
    len: (a) => Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z),
    len2: (a) => a.x * a.x + a.y * a.y + a.z * a.z,
    norm: (o, a) => { const l = V.len(a) || 1; return V.scale(o, a, 1 / l); },
  };
  function rMulVec(R, v, o) { const x = v.x, y = v.y, z = v.z; o.x = R[0] * x + R[3] * y + R[6] * z; o.y = R[1] * x + R[4] * y + R[7] * z; o.z = R[2] * x + R[5] * y + R[8] * z; return o; }
  function rTMulVec(R, v, o) { const x = v.x, y = v.y, z = v.z; o.x = R[0] * x + R[1] * y + R[2] * z; o.y = R[3] * x + R[4] * y + R[5] * z; o.z = R[6] * x + R[7] * y + R[8] * z; return o; }
  function invInertiaWorld(R, d, o) {
    const a = d.x, b = d.y, c = d.z;
    const m00 = R[0] * a, m01 = R[3] * b, m02 = R[6] * c;
    const m10 = R[1] * a, m11 = R[4] * b, m12 = R[7] * c;
    const m20 = R[2] * a, m21 = R[5] * b, m22 = R[8] * c;
    o[0] = m00 * R[0] + m01 * R[3] + m02 * R[6];
    o[1] = m00 * R[1] + m01 * R[4] + m02 * R[7];
    o[2] = m00 * R[2] + m01 * R[5] + m02 * R[8];
    o[3] = o[1];
    o[4] = m10 * R[1] + m11 * R[4] + m12 * R[7];
    o[5] = m10 * R[2] + m11 * R[5] + m12 * R[8];
    o[6] = o[2]; o[7] = o[5];
    o[8] = m20 * R[2] + m21 * R[5] + m22 * R[8];
    return o;
  }
  function iMulVec(I, v, o) { const x = v.x, y = v.y, z = v.z; o.x = I[0] * x + I[3] * y + I[6] * z; o.y = I[1] * x + I[4] * y + I[7] * z; o.z = I[2] * x + I[5] * y + I[8] * z; return o; }
  function boxInertiaInv(m, hx, hy, hz) { if (m <= 0) return v3(0, 0, 0); const k = 3 / m; return v3(k / (hy * hy + hz * hz), k / (hx * hx + hz * hz), k / (hx * hx + hy * hy)); }
  function wake(b) { b.sleeping = false; b.sleepT = 0; }
  function makeBody(o) {
    const m = o.mass || 0;
    const b = {
      id: 0, kind: o.kind || 'prop', team: o.team || 0, hx: o.hx, hy: o.hy, hz: o.hz, mass: m, invM: m > 0 ? 1 / m : 0,
      invIb: boxInertiaInv(m, o.hx, o.hy, o.hz),
      pos: v3(o.x || 0, o.y || 0, o.z || 0), q: o.q ? qNorm({ x: o.q.x, y: o.q.y, z: o.q.z, w: o.q.w }) : qIdent(),
      v: v3(), w: v3(), R: new Float64Array(9), invIw: new Float64Array(9),
      hp: o.hp != null ? o.hp : 1e9, alive: true, sleeping: false, sleepT: 0, grounded: false, airT: 0,
      group: o.group || '', friction: o.friction != null ? o.friction : 0.6, restitution: o.restitution != null ? o.restitution : 0.05,
    };
    qToR(b.q, b.R); invInertiaWorld(b.R, b.invIb, b.invIw);
    return b;
  }
  return { V, v3, qIdent, qNorm, qFromAxis, qMul, qIntegrate, qToR, rMulVec, rTMulVec, invInertiaWorld, iMulVec, wake, makeBody };
})();
function addBody(world, o) { const b = __mech__.makeBody(o); b.id = world._bid++; world.bodies.push(b); return b; }
function addWeld(world, a, b, breakF = 4.0e4) {
  const M = __mech__, rA = M.v3(), rB = M.v3(), mid = M.v3();
  M.V.add(mid, a.pos, b.pos); M.V.scale(mid, mid, 0.5);
  const la = M.v3(); M.V.sub(la, mid, a.pos); M.rTMulVec(a.R, la, rA);
  const lb = M.v3(); M.V.sub(lb, mid, b.pos); M.rTMulVec(b.R, lb, rB);
  const w = { a, b, rA, rB, breakF, broken: false, stress: 0, acc: [0, 0, 0], born: world.t };
  world.welds.push(w); return w;
}
function fireProjectile(world, from, dir, speed, spec) { world.shots.push({ x: from.x, y: from.y, z: from.z, dx: dir.x, dy: dir.y, dz: dir.z, speed, r: spec.r || 0, kv: spec.kv || 0, pmass: spec.pmass || 1, kind: spec.kind || 'shell' }); return { life: 0 }; }
// ---------------------------------------------------------------- coldsnap src/engine/mech.js begins
