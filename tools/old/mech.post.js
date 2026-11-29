// ---------------------------------------------------------------- coldsnap src/engine/mech.js ends
// The walker's own world: flat ground at height 0, a step of 1/120 s, and coldsnap's step order for its bodies:
// gravity and damping, contacts, welds, the walker's island (controller, hinges, its contacts), then positions.
const _qToR = __mech__.qToR, _invIw = __mech__.invInertiaWorld, _qInt = __mech__.qIntegrate;
function makeWorld(halfW, halfH) {
  return { dt: 1 / 120, t: 0, gravity: 9.8, bodies: [], welds: [], contacts: [], events: [], shots: [], warm: new Map(), _bid: 1,
    field: { hw: halfW || 1e9, hh: halfH || 1e9 } };
}
function bindField(world) { // functions are not part of the saved state; put them back after a copy
  const f = world.field;
  f.heightAt = (x, z) => (x > -f.hw && x < f.hw && z > -f.hh && z < f.hh ? 0 : -50);
  f.normalAt = (x, z, n) => { n.x = 0; n.y = 1; n.z = 0; return n; };
  delete world.mechStep;
  for (const mech of world.mechs || []) Object.defineProperty(mech, 'leapP', { get() { return this.gasJ / this.gasMax; }, set(v) { this.gasJ = clamp(v, 0, 1) * this.gasMax; }, configurable: true, enumerable: false });
  return world;
}
const _CORNERS = []; for (let sx = -1; sx <= 1; sx += 2) for (let sy = -1; sy <= 1; sy += 2) for (let sz = -1; sz <= 1; sz += 2) _CORNERS.push([sx, sy, sz]);
const _FACEPTS = [[1, 0, 0], [-1, 0, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
function strip(world) { delete world.field.heightAt; delete world.field.normalAt; delete world.mechStep; world.contacts.length = 0; world.shots.length = 0; } // before a copy: only plain data may remain
function terrainContacts(world, b) { // coldsnap terrainContacts: corners and face centres against the ground
  const R = b.R, field = world.field; let fid = 0;
  const test = (lx, ly, lz) => {
    const px = b.pos.x + R[0] * lx + R[3] * ly + R[6] * lz, py = b.pos.y + R[1] * lx + R[4] * ly + R[7] * lz, pz = b.pos.z + R[2] * lx + R[5] * ly + R[8] * lz;
    const h = field.heightAt(px, pz);
    if (py < h) world.contacts.push({ a: b, b: null, p: v3(px, py, pz), n: v3(0, -1, 0), depth: h - py, fid: 128 + fid, pn: 0, pt1: 0, pt2: 0 });
    fid++;
  };
  for (const c of _CORNERS) test(c[0] * b.hx, c[1] * b.hy, c[2] * b.hz);
  for (const c of _FACEPTS) test(c[0] * b.hx, c[1] * b.hy, c[2] * b.hz);
}
const _pA = v3(), _pB = v3(), _pC = v3();
function prepContacts(world) { // coldsnap prepContacts, without the tree and vehicle special cases
  const dt = world.dt;
  for (const c of world.contacts) {
    const a = c.a, b = c.b; c.mech = 1;
    c.rA = v3(); V.sub(c.rA, c.p, a.pos);
    if (b) { c.rB = v3(); V.sub(c.rB, c.p, b.pos); }
    const n = c.n;
    const kf = (tv) => {
      let k = a.invM + (b ? b.invM : 0);
      V.cross(_pA, c.rA, tv); iMulVec(a.invIw, _pA, _pB); V.cross(_pC, _pB, c.rA); k += V.dot(_pC, tv);
      if (b) { V.cross(_pA, c.rB, tv); iMulVec(b.invIw, _pA, _pB); V.cross(_pC, _pB, c.rB); k += V.dot(_pC, tv); }
      return 1 / Math.max(1e-9, k);
    };
    c.invKn = kf(n);
    const t1 = v3(); if (Math.abs(n.x) > 0.6) V.set(t1, n.y, -n.x, 0); else V.set(t1, 0, n.z, -n.y); V.norm(t1, t1);
    const tB = v3(); V.cross(tB, n, t1); c.t1 = t1; c.t2 = tB;
    c.invKt1 = kf(t1); c.invKt2 = kf(tB);
    c.mu = b ? Math.sqrt(a.friction * b.friction) : Math.sqrt(a.friction * 0.9);
    const vRel = relVelC(c), vn = V.dot(vRel, n);
    const e = b ? Math.min(a.restitution, b.restitution) : a.restitution;
    c.bounce = vn < -1.6 ? -e * vn : 0;
    c.bias = (0.18 / dt) * Math.max(0, c.depth - 0.008); if (c.bias > 5) c.bias = 5;
    const key = a.id * 262144 + (b ? b.id : 0) * 64 + (c.fid & 63); c.key = key;
    const old = world.warm.get(key);
    if (old) { c.pn = old[0]; c.pt1 = old[1]; c.pt2 = old[2]; applyImpulseC(c, V.scale(v3(), n, c.pn)); applyImpulseC(c, V.scale(v3(), c.t1, c.pt1)); applyImpulseC(c, V.scale(v3(), c.t2, c.pt2)); }
  }
}
const _w1 = v3(), _w2 = v3(), _wRA = v3(), _wRB = v3(), _wPA = v3(), _wPB = v3(), _wC = v3(), _wJ = v3(), _wAx = [v3(1, 0, 0), v3(0, 1, 0), v3(0, 0, 1)];
function solveWelds(world) { // coldsnap solveWelds
  const dt = world.dt;
  for (const w of world.welds) {
    if (w.broken) continue;
    const a = w.a, b = w.b;
    const rA = rMulVec(a.R, w.rA, _wRA), rB = rMulVec(b.R, w.rB, _wRB);
    const pa = V.add(_wPA, a.pos, rA), pb = V.add(_wPB, b.pos, rB);
    const C = V.sub(_wC, pb, pa);
    for (let ai = 0; ai < 3; ai++) {
      const ax = _wAx[ai];
      V.cross(_w1, a.w, rA); V.add(_w1, _w1, a.v);
      V.cross(_w2, b.w, rB); V.add(_w2, _w2, b.v);
      V.sub(_w2, _w2, _w1);
      const vRel = V.dot(_w2, ax);
      let k = a.invM + b.invM;
      const t1 = _w1, t2 = _w2;
      V.cross(t1, rA, ax); iMulVec(a.invIw, t1, t2); V.cross(t1, t2, rA); k += V.dot(t1, ax);
      V.cross(t1, rB, ax); iMulVec(b.invIw, t1, t2); V.cross(t1, t2, rB); k += V.dot(t1, ax);
      const cAx = V.dot(C, ax);
      const cSl = Math.abs(cAx) < 0.006 ? 0 : cAx - Math.sign(cAx) * 0.006;
      const bias = Math.max(-1.5, Math.min(1.5, (0.12 / dt) * cSl));
      const P = -(vRel + bias) / Math.max(1e-9, k);
      w.acc[ai] += P;
      const J = V.scale(_wJ, ax, P);
      V.addScaled(a.v, a.v, J, -a.invM); V.cross(t1, rA, J); iMulVec(a.invIw, t1, t2); V.addScaled(a.w, a.w, t2, -1);
      V.addScaled(b.v, b.v, J, b.invM); V.cross(t1, rB, J); iMulVec(b.invIw, t1, t2); V.addScaled(b.w, b.w, t2, 1);
    }
    const wr = V.sub(_w1, b.w, a.w);
    for (let i = 0; i < 3; i++) {
      const key = i === 0 ? 'x' : i === 1 ? 'y' : 'z';
      const ka = a.invIw[i * 3 + i] + b.invIw[i * 3 + i];
      if (ka < 1e-9) continue;
      const L = -wr[key] / ka;
      a.w[key] -= L * a.invIw[i * 3 + i]; b.w[key] += L * b.invIw[i * 3 + i];
    }
  }
}
// one step of 1/120 s. extra(world) may add contacts with bodies outside the walker.
function stepWorld(world, extra) {
  const dt = world.dt; world.t += dt;
  for (const b of world.bodies) {
    if (b.invM === 0) continue;
    _qToR(b.q, b.R); _invIw(b.R, b.invIb, b.invIw);
    b.v.y -= world.gravity * dt;
    b.v.x *= 1 - 0.02 * dt; b.v.y *= 1 - 0.02 * dt; b.v.z *= 1 - 0.02 * dt;
    b.w.x *= 1 - 0.08 * dt; b.w.y *= 1 - 0.08 * dt; b.w.z *= 1 - 0.08 * dt;
  }
  world.contacts.length = 0;
  for (const b of world.bodies) terrainContacts(world, b);
  // links of the walker that are not joined by a hinge chain may touch each other (foot against foot)
  if (extra) extra(world);
  prepContacts(world);
  for (const w of world.welds) { w.acc[0] = 0; w.acc[1] = 0; w.acc[2] = 0; }
  for (let it = 0; it < 12; it++) solveWelds(world);
  if (world.mechs) stepMechs(world);
  world.warm.clear();
  for (const c of world.contacts) world.warm.set(c.key, [c.pn, c.pt1, c.pt2]);
  for (const b of world.bodies) { if (b.invM === 0) continue; V.addScaled(b.pos, b.pos, b.v, dt); _qInt(b.q, b.w, dt); }
}
G.mech = { makeWorld, bindField, strip, stepWorld, buildMech, placeMech, respawnMech, mechCommand, mechFire, mechAimDir, mechPunt, mechPivot, mechAboutFace, mechMissiles, mechBarrage, mechLeap, mechLeapRange, mechLeapSolve, mechPoise, mechUp, mechFallen, mechCaps, RIG, lib: __mech__ };
})(typeof globalThis !== 'undefined' ? (globalThis.G = globalThis.G || {}) : this);
