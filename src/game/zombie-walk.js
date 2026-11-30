// game.js, part: the scripted walk. The parts are joined in the order src/sources.json lists and share one scope.
// SCRIPTED WALK (version 73). While a zombie walks upright and nothing touches it, its body is posed by a walk cycle instead of solved: its
// hips move toward him at a steady pace, each foot is set down and stays exactly where it was set down while it carries weight, and the legs reach
// their feet through their own hinges (the same joints, at angles worked out from where the hips and the feet are). Its links are held out of the
// solver meanwhile, as an unaware zombie's are, so they cost almost nothing. The moment anything strikes it or touches it (a round, a blow, a thrown
// thing, Rook, another zombie, a wall, a prop), or it comes within ZW.near of him, it is handed to the real physics body from exactly the pose
// and the speeds the cycle had at that instant, and everything after (falling, crawling, grabbing, biting, wounds) is physics as before. Once it
// stands steady again on its own, away from him, it goes back to the walk cycle, eased in over ZW.blend s.
const ZW = {
  on: 1,
  speed: 0.9, // m/s of game time on the flat (my choice: a steady shamble, a little slower than a person's 1.3 m/s walk)
  stepT: 0.62, // s per step (one foot's swing and the two-foot moment after it)
  ds: 0.18, // share of each step with both feet down
  lift: 0.07, // m the swinging foot is raised at mid-swing
  turn: 1.6, // rad/s its hips turn toward where it is going
  near: 1.2, // m from him: handed to physics to reach, grab and bite
  blend: 0.3, // s to ease from the physics pose into the cycle
  steady: 0.75, // s it must stand steady before the cycle takes it back
  bob: 0.012, // m its hips rise and fall in a step
  arm: 0.18, // rad its arms swing
  legMin: 0.5, // (version 76) the weakest leg joint's strength left, each way, below which the cycle does not take it: it stays in the physics body
  stopD: 0.95, // (version 76) m from him where it comes to a stop in the cycle, then is handed to physics standing still to reach, grab and bite
  slowD: 0.6, // m over which it slows to that stop
  resumeV: 1.0, // m/s: it may go back into the cycle while still moving at up to this speed, upright and steady
};
// (version 76) the strength its legs have left: the weakest of its hip, knee and ankle joints, each way (wounds, cut nerves, broken bones, and the trunk's own wounds)
function zwLegStr(m) {
  let k = 1;
  for (const j of m.joints)
    if (/hip|knee|ankle/.test(j.name)) {
      if (j.torn) return 0;
      k = Math.min(k, j.hP != null ? j.hP : 1, j.hN != null ? j.hN : 1);
    }
  return k;
}
// the body's tree, parent first: for each link, how it hangs from its parent (a hinge with its axis and anchors, or a weld)
function zwTree(m, welds) {
  if (m._zwT) return m._zwT;
  const L = m.links,
    ix = new Map(L.map((b, i) => [b, i]));
  const kids = L.map(() => []);
  for (const j of m.joints) kids[ix.get(j.a)].push({ j, c: ix.get(j.b) });
  for (const wd of welds || []) {
    const p = ix.get(wd.a),
      c = ix.get(wd.b);
    if (p != null && c != null) kids[p].push({ w: wd, c });
  } /* the head and the pack hang from the chest at a point (a weld), turned as the chest is */
  const order = [];
  const walk = (p) => {
    for (const k of kids[p]) {
      order.push({ p, c: k.c, j: k.j, w: k.w });
      walk(k.c);
    }
  };
  walk(0);
  m._zwT = { order, ang: {} };
  return m._zwT;
}
function zwQ(ax, a) {
  const h = a / 2,
    s = Math.sin(h);
  return { w: Math.cos(h), x: ax.x * s, y: ax.y * s, z: ax.z * s };
}
function zwQM(a, b) {
  return {
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
  };
}
function zwRot(q, v) {
  const tx = 2 * (q.y * v.z - q.z * v.y),
    ty = 2 * (q.z * v.x - q.x * v.z),
    tz = 2 * (q.x * v.y - q.y * v.x);
  return {
    x: v.x + q.w * tx + (q.y * tz - q.z * ty),
    y: v.y + q.w * ty + (q.z * tx - q.x * tz),
    z: v.z + q.w * tz + (q.x * ty - q.y * tx),
  };
}
// the whole body's pose from its root (position, orientation) and its joint angles (by name); only the links listed in want, when given
function zwFK(m, root, rq, ang, out, want, welds) {
  const T = zwTree(m, welds);
  out[0] = { p: root, q: rq };
  for (const o of T.order) {
    if (want && !want.has(o.c)) continue;
    const P = out[o.p];
    if (!P) continue;
    if (o.w) {
      const ra = zwRot(P.q, o.w.rA),
        rb = zwRot(P.q, o.w.rB);
      out[o.c] = { p: { x: P.p.x + ra.x - rb.x, y: P.p.y + ra.y - rb.y, z: P.p.z + ra.z - rb.z }, q: P.q };
    } else {
      const j = o.j,
        q = zwQM(P.q, zwQ(j.axA, ang[j.name] != null ? ang[j.name] : j.angle));
      const ra = zwRot(P.q, j.rA),
        rb = zwRot(q, j.rB);
      out[o.c] = { p: { x: P.p.x + ra.x - rb.x, y: P.p.y + ra.y - rb.y, z: P.p.z + ra.z - rb.z }, q };
    }
  }
  return out;
}
const ZWLEG = { L: [1, 2, 3, 4, 5, 6], R: [7, 8, 9, 10, 11, 12] };
function zwYawOf(q) {
  const f = zwRot(q, { x: 0, y: 0, z: 1 });
  return C.fm.atan2(f.x, f.z);
}
function zwJ(m, n) {
  return (m._zwJ || (m._zwJ = Object.fromEntries(m.joints.map((j) => [j.name, j]))), m._zwJ[n]);
}
// where one foot ends up for given hip roll, hip pitch and knee (its ankle keeps the sole level and the hip yaw is set): the leg's own chain
function zwFoot(m, A, sd, u, welds) {
  A[sd + 'hipRoll'] = u[0];
  A[sd + 'hipPitch'] = u[1];
  A[sd + 'knee'] = u[2];
  A[sd + 'anklePitch'] = -(u[1] + u[2]);
  A[sd + 'ankleRoll'] = -u[0];
  const o = zwFK(m, m._zwA.root, m._zwA.rq, A, [], m._zwA.want[sd], welds);
  return o[ZWLEG[sd][5]].p;
}
// the leg's angles that put the foot's middle at T: a few Newton steps from last step's angles, inside the joints' limits
function zwLegIK(m, A, sd, T, welds) {
  const u = m._zwA.u[sd],
    lim = ['hipRoll', 'hipPitch', 'knee'].map((n) => zwJ(m, sd + n));
  for (let it = 0; it < 6; it++) {
    const f = zwFoot(m, A, sd, u, welds),
      e = [T.x - f.x, T.y - f.y, T.z - f.z];
    if (e[0] * e[0] + e[1] * e[1] + e[2] * e[2] < 1e-6) break;
    const J = [];
    for (let k = 0; k < 3; k++) {
      const v = u.slice();
      v[k] += 1e-3;
      const g2 = zwFoot(m, A, sd, v, welds);
      J.push([(g2.x - f.x) / 1e-3, (g2.y - f.y) / 1e-3, (g2.z - f.z) / 1e-3]);
    }
    // (J^T J + l I) du = J^T e, J's columns are J[k]
    const M = [0, 1, 2].map((a) =>
      [0, 1, 2].map((b) => J[a][0] * J[b][0] + J[a][1] * J[b][1] + J[a][2] * J[b][2] + (a === b ? 1e-3 : 0)),
    );
    const r = [0, 1, 2].map((a) => J[a][0] * e[0] + J[a][1] * e[1] + J[a][2] * e[2]);
    const d =
      M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) -
      M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) +
      M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
    if (Math.abs(d) < 1e-12) break;
    const col = (c, rr) => M.map((row, i) => row.map((x, k) => (k === c ? rr[i] : x)));
    const det = (N) =>
      N[0][0] * (N[1][1] * N[2][2] - N[1][2] * N[2][1]) -
      N[0][1] * (N[1][0] * N[2][2] - N[1][2] * N[2][0]) +
      N[0][2] * (N[1][0] * N[2][1] - N[1][1] * N[2][0]);
    for (let k = 0; k < 3; k++) {
      const du = Math.max(-0.3, Math.min(0.3, det(col(k, r)) / d));
      u[k] = Math.max(lim[k].lo + 0.02, Math.min(lim[k].hi - 0.02, u[k] + du));
    }
    if (u[2] < 0.06) u[2] = 0.06; /* the knee never quite straight */
  }
  zwFoot(m, A, sd, u, welds);
}
function zwGround(zw, x, z) {
  return zw.field.heightAt(x, z);
}
// can the walk cycle take it: upright, steady, unhurt in the legs, going somewhere, away from him
function zwCan(g, e, m, anyAct) {
  const s = g.s,
    o = op(g);
  if (!ZW.on || !s.yard || !o || e.st === ST.DOWN || e.noRise || Mx.mechFallen(m) || m._crawl || m.right) return false;
  if ((!anyAct && (!e.act || e.act.ty !== 'zgo')) || (m.hold && Object.keys(m.hold).length)) return false;
  for (const j of m.joints) if (j.torn) return false;
  if (zwLegStr(m) < ZW.legMin) return false; /* legs too weak for the cycle: it stays in the physics body */
  const d = Math.hypot(px(g, o.b) - m.hull.pos.x * MS, pz(g, o.b) - m.hull.pos.z * MS);
  return d > ZW.stopD + 0.5;
}
// into the walk cycle from the pose it has now
function zwOn(g, e, m) {
  const zw = g.s.zw,
    L = m.links;
  const yaw = zwYawOf(L[0].q),
    gy = zwGround(zw, L[0].pos.x, L[0].pos.z);
  const prints = {},
    u = {},
    fy = {};
  for (const sd of ['L', 'R']) {
    const f = L[ZWLEG[sd][5]];
    prints[sd] = { x: f.pos.x, z: f.pos.z, yaw: zwYawOf(f.q) };
    fy[sd] = Math.max(0.02, f.pos.y - zwGround(zw, f.pos.x, f.pos.z));
    u[sd] = [zwJ(m, sd + 'hipRoll').angle, zwJ(m, sd + 'hipPitch').angle, Math.max(0.06, zwJ(m, sd + 'knee').angle)];
  }
  const keep = {};
  for (const j of m.joints) keep[j.name] = j.angle;
  const want = {};
  for (const sd of ['L', 'R']) want[sd] = new Set(ZWLEG[sd]);
  // stance is the foot further back along its heading: the other steps first
  const fx = C.fm.sin(yaw),
    fz = C.fm.cos(yaw),
    back =
      (prints.L.x - L[0].pos.x) * fx + (prints.L.z - L[0].pos.z) * fz <
      (prints.R.x - L[0].pos.x) * fx + (prints.R.z - L[0].pos.z) * fz
        ? 'L'
        : 'R';
  m._zwA = {
    x: L[0].pos.x,
    z: L[0].pos.z,
    h: Math.max(3.0, Math.min(3.9, L[0].pos.y - gy)),
    yaw,
    t: 0,
    st: back,
    sw: null,
    prints,
    u,
    fy,
    keep,
    want,
    root: null,
    rq: null,
    from: L.map((b) => ({ p: { x: b.pos.x, y: b.pos.y, z: b.pos.z }, q: { w: b.q.w, x: b.q.x, y: b.q.y, z: b.q.z } })),
    bt: 0,
    prev: null,
    ph: 0,
  };
  m.zwA = 1;
  m.frozen = 1;
  for (const b of L) {
    b.frozen = 1;
    b._zm = m;
  }
  e.zwOn = (e.zwOn | 0) + 1;
  e.zwS = 0;
}
function zwNl(a, b, k) {
  const s = a.w * b.w + a.x * b.x + a.y * b.y + a.z * b.z < 0 ? -1 : 1;
  const q = {
      w: a.w + (s * b.w - a.w) * k,
      x: a.x + (s * b.x - a.x) * k,
      y: a.y + (s * b.y - a.y) * k,
      z: a.z + (s * b.z - a.z) * k,
    },
    n = Math.hypot(q.w, q.x, q.y, q.z);
  return { w: q.w / n, x: q.x / n, y: q.y / n, z: q.z / n };
}
// one game step of the cycle: hips on toward where it is going, feet set down and kept, legs reaching them, every link posed with its speed
function zwStep(g, e, m) {
  const s = g.s,
    zw = s.zw,
    A = m._zwA,
    L = m.links,
    dt = DT,
    dtm = (MSUB * 1) / 120;
  const a = e.act;
  if (a) a.t++;
  if (a && a.until == null && a.t >= a.dur + ZD.halt) e.act = null;
  e.run = (e.run | 0) + 1;
  let v = 0;
  const oh = op(g),
    close = oh && e.zst === 'hunting' && Math.hypot(px(g, oh.b) - A.x * MS, pz(g, oh.b) - A.z * MS) < 4;
  if (close || (e.act && e.act.ty === 'zgo')) {
    const tx = close ? px(g, oh.b) : e.act.tx,
      tz = close ? pz(g, oh.b) : e.act.tz; /* hunting him within 4 m: straight at him */
    const dx = tx / MS - A.x,
      dz = tz / MS - A.z,
      d = Math.hypot(dx, dz);
    if (close || d * MS > ZD.reach) {
      let err = C.fm.atan2(dx, dz) - A.yaw;
      while (err > C.fm.PI) err -= C.fm.TAU;
      while (err < -C.fm.PI) err += C.fm.TAU;
      A.yaw += Math.max(-ZW.turn * dt, Math.min(ZW.turn * dt, err));
      v =
        (ZW.speed / MS) *
        Math.min(1, zwLegStr(m)) *
        Math.max(0, C.fm.cos(err)) *
        (close
          ? d * MS < ZW.stopD + 0.08
            ? 0
            : Math.max(0.15, Math.min(1, (d * MS - ZW.stopD) / ZW.slowD))
          : Math.min(1, (d * MS - ZD.reach) / 0.5)); /* (version 76) as fast as its legs have strength left; near him it slows to a stop ZW.stopD away */
    }
  }
  const fx = C.fm.sin(A.yaw),
    fz = C.fm.cos(A.yaw);
  A.x += fx * v * dt;
  A.z += fz * v * dt;
  // the steps: both feet down for the first ds share of each step, then the free foot swings to a spot half a step ahead of where the hips will be
  const T = ZW.stepT,
    T0 = ZW.ds * T,
    sw = A.st === 'L' ? 'R' : 'L';
  A.t += dt;
  if (!A.sw && A.t >= T0) {
    const sx = sw === 'L' ? 1 : -1,
      lead = v * (T - T0) + (v * T) / 2,
      hx = (m.geom.hipX || 0.45) * 0.95;
    const to = {
      x: A.x + fx * lead + C.fm.cos(A.yaw) * sx * hx,
      z: A.z + fz * lead - C.fm.sin(A.yaw) * sx * hx,
      yaw: A.yaw,
    };
    const P = A.prints[sw],
      far = Math.hypot(to.x - P.x, to.z - P.z) * MS,
      twist = Math.abs(((to.yaw - P.yaw + 3 * C.fm.PI) % C.fm.TAU) - C.fm.PI);
    if (v > 0 || far > 0.04 || twist > 0.15) A.sw = { from: { x: P.x, z: P.z, yaw: P.yaw }, to };
    else A.t = T0; /* standing with its feet in place: it waits */
  }
  if (A.sw && A.t >= T) {
    A.prints[sw] = A.sw.to;
    A.sw = null;
    A.st = sw;
    A.t = 0;
  }
  const k = A.sw ? Math.min(1, (A.t - T0) / (T - T0)) : 0,
    ks = k * k * (3 - 2 * k);
  // the hips: over the ground, a little higher as they pass over the standing foot
  const gy = zwGround(zw, A.x, A.z),
    bob = A.sw ? (ZW.bob / MS) * C.fm.sin(C.fm.PI * k) : 0;
  A.root = { x: A.x, y: gy + A.h + bob, z: A.z };
  A.rq = zwQ({ x: 0, y: 1, z: 0 }, A.yaw);
  // its upper body held as it stood, the arms swinging a little against the legs
  const ang = Object.assign({}, A.keep);
  A.ph += dt / T;
  const swing = ZW.arm * C.fm.sin(C.fm.PI * A.ph);
  if (ang.LarmSwing != null) ang.LarmSwing = A.keep.LarmSwing + swing;
  if (ang.RarmSwing != null) ang.RarmSwing = A.keep.RarmSwing - swing;
  // each leg reaches its foot
  for (const sd of ['L', 'R']) {
    let P = A.prints[sd],
      y = A.fy[sd],
      fyaw = P.yaw;
    if (A.sw && sd === sw) {
      const f = A.sw.from,
        t = A.sw.to;
      let dy = t.yaw - f.yaw;
      while (dy > C.fm.PI) dy -= C.fm.TAU;
      while (dy < -C.fm.PI) dy += C.fm.TAU;
      P = { x: f.x + (t.x - f.x) * ks, z: f.z + (t.z - f.z) * ks };
      fyaw = f.yaw + dy * ks;
      y += (ZW.lift / MS) * C.fm.sin(C.fm.PI * k);
    }
    let hy = fyaw - A.yaw;
    while (hy > C.fm.PI) hy -= C.fm.TAU;
    while (hy < -C.fm.PI) hy += C.fm.TAU;
    const jy = zwJ(m, sd + 'hipYaw');
    ang[sd + 'hipYaw'] = Math.max(jy.lo, Math.min(jy.hi, hy));
    zwLegIK(m, ang, sd, { x: P.x, y: zwGround(zw, P.x, P.z) + y, z: P.z }, zw.welds);
  }
  const out = zwFK(m, A.root, A.rq, ang, [], null, zw.welds);
  // eased in from the pose it had
  A.bt += dt;
  const kb = Math.min(1, A.bt / ZW.blend),
    kk = kb * kb * (3 - 2 * kb);
  for (let i = 0; i < L.length; i++) {
    const o = out[i];
    if (!o) continue;
    if (kk < 1) {
      const f = A.from[i];
      o.p = { x: f.p.x + (o.p.x - f.p.x) * kk, y: f.p.y + (o.p.y - f.p.y) * kk, z: f.p.z + (o.p.z - f.p.z) * kk };
      o.q = zwNl(f.q, o.q, kk);
    }
    const b = L[i],
      pq = b.q;
    b.v.x = (o.p.x - b.pos.x) / dtm;
    b.v.y = (o.p.y - b.pos.y) / dtm;
    b.v.z = (o.p.z - b.pos.z) / dtm;
    // spin from the turn between last pose and this one
    const sg = pq.w * o.q.w + pq.x * o.q.x + pq.y * o.q.y + pq.z * o.q.z < 0 ? -1 : 1,
      dq = zwQM(
        { w: sg * o.q.w, x: sg * o.q.x, y: sg * o.q.y, z: sg * o.q.z },
        { w: pq.w, x: -pq.x, y: -pq.y, z: -pq.z },
      );
    b.w.x = (2 * dq.x) / dtm;
    b.w.y = (2 * dq.y) / dtm;
    b.w.z = (2 * dq.z) / dtm;
    b.pos.x = o.p.x;
    b.pos.y = o.p.y;
    b.pos.z = o.p.z;
    b.q = { w: o.q.w, x: o.q.x, y: o.q.y, z: o.q.z };
    Mx.lib.qToR(b.q, b.R);
    Mx.lib.invInertiaWorld(b.R, b.invIb, b.invIw);
    b._av = { x: b.v.x, y: b.v.y, z: b.v.z };
    b._aw = { x: b.w.x, y: b.w.y, z: b.w.z };
  }
  A.ang = ang;
  const o = op(g);
  if (o) {
    const dh = Math.hypot(px(g, o.b) - A.x * MS, pz(g, o.b) - A.z * MS);
    if ((dh < ZW.stopD + 0.1 && !A.sw && v === 0) || dh < ZW.stopD - 0.35) zwOff(g, e, m, 'near him');
  } /* (version 76) handed over standing still with both feet down at the stop, or at once if he comes right up to it */
}
// out of the walk cycle into the physics body, from exactly the pose and speeds the cycle had
function zwOff(g, e, m, why) {
  const A = m._zwA;
  if (!A) return;
  m._zwA = null;
  m.zwA = 0;
  m.frozen = 0;
  for (const b of m.links) {
    b.frozen = 0;
    if (b._av) {
      b.v.x = b._av.x;
      b.v.y = b._av.y;
      b.v.z = b._av.z;
      b.w.x = b._aw.x;
      b.w.y = b._aw.y;
      b.w.z = b._aw.z;
    }
    b.sleeping = false;
    b.sleepT = 0;
  }
  const ang = A.ang || A.keep;
  for (const j of m.joints)
    if (ang[j.name] != null) {
      j.angle = ang[j.name];
      j.target = ang[j.name];
    }
  const st = m.state;
  st.mode = 'STAND';
  st.t = 0;
  st.swing = null;
  st.ramp = 1;
  st.phases = null;
  st.pi = 0;
  st.pt = 0;
  st.comRef = null;
  st.comOff = null;
  st.hRec = 0;
  st.heading = A.yaw;
  st.headingT = A.yaw;
  st.cmd = { f: 0, l: 0 };
  st.cmdT = { f: 0, l: 0 };
  st.pelvis = { x: m.hull.pos.x, z: m.hull.pos.z };
  st.prints = {};
  for (const sd of ['L', 'R']) {
    const f = m.legs[sd].foot;
    st.prints[sd] = { x: f.pos.x, z: f.pos.z, yaw: zwYawOf(f.q) };
  }
  st.hold = {};
  st.holdCop = {};
  st.stopping = false;
  st.stopPlan = null;
  st.spawnDone = true;
  st.recoverT = 0;
  st._downT2 = 0;
  e.zwWhy = why;
  e.zwOff = (e.zwOff | 0) + 1;
  e.zwS = 0;
}
// after its solver steps: anything but the ground touching a link of a walking zombie hands it to physics
function zwTouch(g, zw) {
  for (const c of zw.contacts)
    for (const [p, q] of [
      [c.a, c.b],
      [c.b, c.a],
    ]) {
      if (!p || !q || !p._zm || !p._zm.zwA || q._zm === p._zm) continue;
      const e = g.s.ents[p._zm.eid];
      if (e) zwOff(g, e, p._zm, q._zm ? 'another zombie' : 'touched something');
    }
}
// back into the cycle once it has stood steady on its own for ZW.steady s
function zwCheck(g, e, m) {
  if (m.zwA || m.frozen) return;
  const v = m.hull.v,
    sp = Math.sqrt(v.x * v.x + v.z * v.z) / 2;
  if (zwCan(g, e, m) && m.hull.R[4] > 0.97 && sp < ZW.resumeV && m.state.mode !== 'FALLEN') e.zwS = (e.zwS || 0) + DT;
  else e.zwS = 0;
  if (e.zwS >= ZW.steady) zwOn(g, e, m);
}
