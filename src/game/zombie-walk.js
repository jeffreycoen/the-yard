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
  stopD: 0.9, // (version 76) m from him where it comes to a stop in the cycle, then is handed to physics standing still to reach, grab and bite
  slowD: 0.6, // m over which it slows to that stop
  standD: 0.5, // m beyond stopD inside which its physics body stands instead of walking (zombie-tick.js zPre)
  stand: 1, // (version 82) handed to physics near him it stands where the cycle left it; it does not walk on in the physics body
  resumeV: 1.0, // m/s: it may go back into the cycle while still moving at up to this speed, upright and steady
  rise: 1, // (version 80) a downed zombie whose legs can still carry it gets up by a scripted rise, in his sight too
  riseWait: 0.5, // s it lies near still first
  riseT: 2.4, // s the rise takes: from how it lies into a squat over its feet (first part), then up
  riseSplit: 0.45, // share of the rise spent getting into the squat
  squat: 0.45, // hip height in the squat, as a share of standing
  lean: 0.55, // rad its trunk leans forward in the squat
  sway: 0.025, // (version 102) m its hips drift side to side when it stands (a little less fore and aft); my choice, a person standing sways 1 to 3 cm
  swayT: 3.5, // s for one side-to-side sway, each zombie between 0.8 and 1.2 times this
  swayIn: 1.0, // s to ease into the sway once it stands
  gapR: 1.1, // (version 112) m between hips within which it steers away from another zombie (my choice: a little more than a shoulder's width each)
  gapMin: 0.6, // m short of one squarely ahead where it has slowed to a stop
  gapP: 1.6, // m it keeps from one in its physics body (arms out, reaching, swaying)
  gapK: 1.2, // how hard it steers away, against its pull toward where it is going
  crawl: 1, // (version 100) a downed zombie that cannot get up crawls by a scripted crawl, handed to physics at any touch
  crawlIn: 0.8, // s to ease from how it lies into lying face down
  crawlT: 1.4, // s for one full cycle of its two arms (each reaches once)
  crawlSw: 0.35, // share of the cycle each hand is off the ground, reaching
  crawlAhead: 0.3, // m ahead of its shoulder each hand is set down
  crawlLift: 0.08, // m a reaching hand is raised at mid-reach
  crawlSide: 0.2, // m out to the side of its shoulder each hand is set down
  crawlTurn: 0.8, // rad/s it turns on the ground toward where it is going
  crawlOne: 0.55, // share of the two-arm speed with one arm left
  crawlLegs: 0.3, // share of the two-arm speed with no arm left, pushing with its legs
};
// (version 80) THE SCRIPTED RISE, for a zombie down but still able (Jeff: "do a scripted standup for now ... but it has to be flexible and work with physics").
// From the pose it really lies in: its feet are set on the real ground under where its hips will be, the legs reach them by the same leg solver as the walk,
// every part is kept above the ground, and the arms and trunk ease from how they lie into how it stood. Like the walk it is posed, not solved, so it costs
// almost nothing; any hit or touch hands the body back to physics from exactly its pose and speeds, and it can try again once still.
function zwRise(g, e, m) {
  const zw = g.s.zw,
    L = m.links;
  zCrawlEnd(m);
  const st0 = m._stand || { keep: {}, h: 3.5 };
  const yaw = (() => {
    const o = op(g);
    return o ? C.fm.atan2(px(g, o.b) / MS - L[0].pos.x, pz(g, o.b) / MS - L[0].pos.z) : zwYawOf(L[0].q);
  })(); /* it gets up facing him */
  const ang0 = {};
  for (const j of m.joints) ang0[j.name] = j.angle;
  const want = {};
  for (const sd of ['L', 'R']) want[sd] = new Set(ZWLEG[sd]);
  const fx = C.fm.sin(yaw),
    fz = C.fm.cos(yaw),
    hx = (m.geom.hipX || 0.45) * 0.95,
    cx = L[0].pos.x,
    cz = L[0].pos.z;
  const prints = {};
  for (const sd of ['L', 'R']) {
    const sx = sd === 'L' ? 1 : -1;
    prints[sd] = { x: cx + fx * 0.3 + C.fm.cos(yaw) * sx * hx, z: cz + fz * 0.3 - C.fm.sin(yaw) * sx * hx, yaw };
  } /* its feet go down a little ahead of its middle, hip-width apart, as a body gathers its feet under it to rise */
  m._zwA = {
    x: cx,
    z: cz,
    h: st0.h,
    yaw,
    t: 0,
    st: 'L',
    sw: null,
    prints,
    u: { L: [0, -1.6, 2.0], R: [0, -1.6, 2.0] }, // the leg solver starts each leg from a squat
    fy: { L: 0.02, R: 0.02 },
    keep: Object.assign({}, st0.keep),
    want,
    root: null,
    rq: null,
    from: L.map((b) => ({ p: { x: b.pos.x, y: b.pos.y, z: b.pos.z }, q: { w: b.q.w, x: b.q.x, y: b.q.y, z: b.q.z } })),
    bt: ZW.blend,
    prev: null,
    ph: 0,
    rise: { t: 0, ang0, q0: { w: L[0].q.w, x: L[0].q.x, y: L[0].q.y, z: L[0].q.z }, y0: L[0].pos.y, sq: null },
  };
  m.zwA = 1;
  m.frozen = 1;
  for (const b of L) {
    b.frozen = 1;
    b._zm = m;
  }
  e.zwRise = (e.zwRise | 0) + 1;
  e.zwR = 0;
}
function zwRiseStep(g, e, m) {
  const zw = g.s.zw,
    A = m._zwA,
    R = A.rise,
    L = m.links,
    dt = DT,
    dtm = (MSUB * 1) / 120;
  R.t += dt;
  const k = Math.min(1, R.t / ZW.riseT),
    gy = zwGround(zw, A.x, A.z),
    up = zwQ({ x: 0, y: 1, z: 0 }, A.yaw),
    sqQ = zwQM(up, zwQ({ x: 1, y: 0, z: 0 }, ZW.lean)),
    sqY = gy + A.h * ZW.squat;
  // the squat it rises from: its legs reaching the feet set down, worked out once
  if (!R.sq) {
    A.root = { x: A.x, y: sqY, z: A.z };
    A.rq = sqQ;
    const ang = Object.assign({}, A.keep);
    for (const sd of ['L', 'R']) {
      ang[sd + 'hipRoll'] = 0;
      ang[sd + 'hipPitch'] = -1.6;
      ang[sd + 'knee'] = 2.0;
      ang[sd + 'hipYaw'] = 0;
      const P = A.prints[sd];
      zwLegIK(m, ang, sd, { x: P.x, y: zwGround(zw, P.x, P.z) + A.fy[sd], z: P.z }, zw.welds);
    }
    if (ang.waistBow != null) ang.waistBow = (A.keep.waistBow || 0) + 0.3;
    R.sq = ang;
  }
  let ang, root, rq;
  if (k < ZW.riseSplit) {
    // first part: from how it lies, into the squat
    const f = k / ZW.riseSplit,
      s = f * f * (3 - 2 * f);
    ang = {};
    for (const n in R.sq) ang[n] = (R.ang0[n] != null ? R.ang0[n] : R.sq[n]) * (1 - s) + R.sq[n] * s;
    root = { x: A.x, y: R.y0 + (sqY - R.y0) * s, z: A.z };
    rq = zwNl(R.q0, sqQ, s);
  } else {
    // then up: the hips rise and the trunk straightens over the planted feet, the legs reaching them all the way
    const f = (k - ZW.riseSplit) / (1 - ZW.riseSplit),
      s = f * f * (3 - 2 * f);
    root = { x: A.x, y: sqY + (gy + A.h - sqY) * s, z: A.z };
    rq = zwNl(sqQ, up, s);
    A.root = root;
    A.rq = rq;
    ang = {};
    for (const n in R.sq) ang[n] = R.sq[n] * (1 - s) + (A.keep[n] != null ? A.keep[n] : R.sq[n]) * s;
    for (const sd of ['L', 'R']) {
      const P = A.prints[sd];
      zwLegIK(m, ang, sd, { x: P.x, y: zwGround(zw, P.x, P.z) + A.fy[sd], z: P.z }, zw.welds);
    }
  }
  let out = zwFK(m, root, rq, ang, [], null, zw.welds);
  // nothing of it below the ground: if a part would be, the whole body is raised by that much
  let low = 0;
  for (let i = 0; i < L.length; i++) {
    const o = out[i];
    if (!o) continue;
    const b = L[i],
      ext = Math.min(b.hx, b.hy, b.hz),
      d = o.p.y - ext - zwGround(zw, o.p.x, o.p.z);
    if (d < low) low = d;
  }
  if (low < 0) {
    root = { x: root.x, y: root.y - low, z: root.z };
    out = zwFK(m, root, rq, ang, [], null, zw.welds);
  }
  for (let i = 0; i < L.length; i++) {
    const o = out[i];
    if (!o) continue;
    const b = L[i],
      pq = b.q;
    b.v.x = (o.p.x - b.pos.x) / dtm;
    b.v.y = (o.p.y - b.pos.y) / dtm;
    b.v.z = (o.p.z - b.pos.z) / dtm;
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
  if (k >= 1) {
    for (const b of L) {
      b._av = { x: 0, y: 0, z: 0 };
      b._aw = { x: 0, y: 0, z: 0 };
    }
    zwOff(g, e, m, 'stood up');
    if (zwCan(g, e, m, 1)) zwOn(g, e, m);
  } /* up: standing still, into the walk if it may */
}
// (version 100) THE SCRIPTED CRAWL, for a zombie down that cannot get up (legs too weak or torn, or too hurt to stand). Jeff: "script the crawl".
// From the pose it really lies in it eases onto its front, its head the way it is going. Its hands are set down ahead of its shoulders in turn and stay
// exactly where they were set down while its body is drawn up past them (the arms reach the hands through their own shoulder and elbow hinges, as the legs
// reach the feet in the walk). The pace is ZD.crawlV (the speed its physics crawl was measured at on the bench) times how strong its arms still are; with
// one arm it goes slower, with no arm it pushes with what legs it has, and with nothing left it lies still. A part beyond a torn joint is not posed: it
// lies where it fell. Like the walk it is posed, not solved, so it costs almost nothing; anything touching it (a round, a blow, a thrown thing, Rook, another
// zombie, a wall, a trap) or coming within ZW.near of him hands the body to physics from exactly its pose and speeds, and the physics crawl, grabbing and
// biting go on from there.
const ZWARM = { L: [21, 14, 19], R: [22, 15, 20] };
function zwArmStr(m, sd) {
  let k = 1;
  for (const n of ['armAb', 'armSwing', 'elbow']) {
    const j = zwJ(m, sd + n);
    if (!j || j.torn) return 0;
    k = Math.min(k, j.hP != null ? j.hP : 1, j.hN != null ? j.hN : 1);
  }
  return k;
}
// the links still joined to its pelvis through joints that are not torn
function zwJoined(m, welds) {
  const T = zwTree(m, welds),
    on = new Set([0]);
  for (const o of T.order) if (on.has(o.p) && !(o.j && o.j.torn)) on.add(o.c);
  return on;
}
function zwCrawlCan(g, e, m) {
  if (!ZW.crawl || !g.s.yard || e.st === ST.DOWN || e.riseLeft || m.leap || m.right) return false;
  if (m.hold && Object.values(m.hold).some(Boolean)) return false;
  for (const j of m.joints)
    if (j.torn && /waist/.test(j.name)) return false; /* in two: its physics body crawls on (a shortfall) */
  return true;
}
function zwCrawl(g, e, m) {
  const zw = g.s.zw,
    L = m.links;
  zCrawlEnd(m);
  const hd = zwRot(L[13].q, { x: 0, y: 1, z: 0 }),
    yaw = Math.hypot(hd.x, hd.z) > 0.3 ? C.fm.atan2(hd.x, hd.z) : zwYawOf(L[0].q); /* its head the way its trunk lies */
  const ang0 = {};
  for (const j of m.joints) ang0[j.name] = j.angle;
  const on = zwJoined(m, zw.welds),
    arms = {},
    legs = {};
  for (const sd of ['L', 'R']) {
    arms[sd] = ZWARM[sd].every((i) => on.has(i)) ? zwArmStr(m, sd) : 0;
    legs[sd] = ZWLEG[sd].every((i) => on.has(i));
  }
  const nA = (arms.L > 0.25 ? 1 : 0) + (arms.R > 0.25 ? 1 : 0),
    kA = nA === 2 ? (arms.L + arms.R) / 2 : nA === 1 ? ZW.crawlOne * Math.max(arms.L, arms.R) : 0,
    nL = (legs.L ? 1 : 0) + (legs.R ? 1 : 0),
    v = (ZD.crawlV / MS) * (nA ? Math.min(1, kA) : nL ? ZW.crawlLegs * Math.min(1, zwLegStr(m) + 0.5) : 0);
  m._zwA = {
    x: L[0].pos.x,
    z: L[0].pos.z,
    yaw,
    t: 0,
    keep: Object.assign({}, ang0),
    want: on,
    root: null,
    rq: null,
    from: L.map((b) => ({ p: { x: b.pos.x, y: b.pos.y, z: b.pos.z }, q: { w: b.q.w, x: b.q.x, y: b.q.y, z: b.q.z } })),
    bt: 0,
    ph: 0,
    crawl: {
      v,
      arms: { L: arms.L > 0.25, R: arms.R > 0.25 },
      legs,
      nA,
      prints: { L: null, R: null },
      sw: { L: null, R: null },
      u: { L: [2.6, 0.6, -1.6], R: [-2.6, 0.6, -1.6] }, // each arm from over its head, elbow raised and forearm down to the hand: the way this body's shoulder and elbow hinges can set a hand down ahead of it
      aw: {
        L: new Set([0, 23, 13, ...ZWARM.L]),
        R: new Set([0, 23, 13, ...ZWARM.R]),
      },
      t: 0,
    },
  };
  m.zwA = 1;
  m.frozen = 1;
  for (const b of L) {
    b.frozen = 1;
    b._zm = m;
  }
  e.zwCrawl = (e.zwCrawl | 0) + 1;
  e.zwR = 0;
}
// where one hand ends up for given shoulder (out from the side, forward and back) and elbow angles
function zwHand(m, A, sd, u, welds) {
  A[sd + 'armAb'] = u[0];
  A[sd + 'armSwing'] = u[1];
  A[sd + 'elbow'] = u[2];
  const Z = m._zwA,
    o = zwFK(m, Z.root, Z.rq, A, [], Z.crawl.aw[sd], welds),
    i = ZWARM[sd][2],
    j = zwJ(m, sd + 'elbow'),
    r = zwRot(o[i].q, j.rB);
  return { x: o[i].p.x - r.x, y: o[i].p.y - r.y, z: o[i].p.z - r.z }; /* the far end of the forearm from the elbow */
}
// the arm's angles that put the hand at T: a few Newton steps from last step's angles, inside the joints' limits (the shoulder's forward reach as wide as the physics crawl allows, ZC.lo to ZC.hi)
function zwArmIK(m, A, sd, T, welds) {
  const R = m._zwA.crawl,
    e1 = zwArmIK1(m, A, sd, T, welds, R.u[sd]);
  if (e1 > 0.04 / MS) {
    const u2 = (sd === 'L' ? [2.6, 0.6, -1.6] : [-2.6, 0.6, -1.6]).slice(),
      e2 = zwArmIK1(m, A, sd, T, welds, u2);
    if (e2 < e1) R.u[sd] = u2;
  } /* stuck far off its hand: it tries again from the arm over its head, and keeps whichever reaches nearer */
  zwHand(m, A, sd, R.u[sd], welds);
}
function zwArmIK1(m, A, sd, T, welds, u) {
  const lim = ['armAb', 'armSwing', 'elbow'].map((n) => {
    const j = zwJ(m, sd + n);
    return n === 'armSwing' ? { lo: ZC.lo, hi: ZC.hi } : j;
  });
  for (let it = 0; it < 6; it++) {
    const f = zwHand(m, A, sd, u, welds),
      e = [T.x - f.x, T.y - f.y, T.z - f.z];
    if (e[0] * e[0] + e[1] * e[1] + e[2] * e[2] < 1e-6) break;
    const J = [];
    for (let k = 0; k < 3; k++) {
      const w = u.slice();
      w[k] += 1e-3;
      const g2 = zwHand(m, A, sd, w, welds);
      J.push([(g2.x - f.x) / 1e-3, (g2.y - f.y) / 1e-3, (g2.z - f.z) / 1e-3]);
    }
    const M = [0, 1, 2].map((a) =>
      [0, 1, 2].map((b) => J[a][0] * J[b][0] + J[a][1] * J[b][1] + J[a][2] * J[b][2] + (a === b ? 1e-2 : 0)),
    );
    const r = [0, 1, 2].map((a) => J[a][0] * e[0] + J[a][1] * e[1] + J[a][2] * e[2]);
    const det = (N) =>
      N[0][0] * (N[1][1] * N[2][2] - N[1][2] * N[2][1]) -
      N[0][1] * (N[1][0] * N[2][2] - N[1][2] * N[2][0]) +
      N[0][2] * (N[1][0] * N[2][1] - N[1][1] * N[2][0]);
    const d = det(M);
    if (Math.abs(d) < 1e-12) break;
    const col = (c, rr) => M.map((row, i) => row.map((x, k) => (k === c ? rr[i] : x)));
    for (let k = 0; k < 3; k++) {
      const du = Math.max(-0.3, Math.min(0.3, det(col(k, r)) / d));
      u[k] = Math.max(lim[k].lo + 0.02, Math.min(lim[k].hi - 0.02, u[k] + du));
    }
  }
  const f = zwHand(m, A, sd, u, welds);
  return Math.hypot(T.x - f.x, T.y - f.y, T.z - f.z);
}
// how far a posed link reaches below its middle: its box's half sizes along the up direction
function zwDown(b, q) {
  return (
    Math.abs(zwRot(q, { x: 1, y: 0, z: 0 }).y) * b.hx +
    Math.abs(zwRot(q, { x: 0, y: 1, z: 0 }).y) * b.hy +
    Math.abs(zwRot(q, { x: 0, y: 0, z: 1 }).y) * b.hz
  );
}
function zwCrawlStep(g, e, m) {
  const zw = g.s.zw,
    A = m._zwA,
    R = A.crawl,
    L = m.links,
    dt = DT,
    dtm = (MSUB * 1) / 120;
  R.t += dt;
  // where it is going: at him while it hunts him, else to where it last knew him; with neither it lies still
  const oh = op(g),
    dh = oh ? Math.hypot(px(g, oh.b) - A.x * MS, pz(g, oh.b) - A.z * MS) : 99;
  if (oh && dh < ZW.near) return zwOff(g, e, m, 'near him');
  let tx = null,
    tz = null;
  if (oh && e.zst === 'hunting') {
    tx = px(g, oh.b);
    tz = pz(g, oh.b);
  } else if (e.know && e.noticed) {
    tx = e.know[0];
    tz = e.know[1];
  }
  if (tx != null) {
    const x = A.x * MS,
      z = A.z * MS;
    if (!R.wp || R.t - R.wpT > 0.5 || Math.hypot(R.wp[2] - tx, R.wp[3] - tz) > 1) {
      R.wpT = R.t;
      let W = [tx, tz];
      if (!lineFree(g.M, x, z, tx, tz)) {
        const wp = stepToward(g.M, x, z, tx, tz, 40);
        if (wp) W = [wp[0], wp[1]];
      }
      R.wp = [W[0], W[1], tx, tz];
    }
    tx = R.wp[0];
    tz = R.wp[1];
  } /* round the containers and vehicles by the same route the walk takes, looked at again each half second */
  let v = 0;
  if (tx != null && R.t > ZW.crawlIn) {
    const dx = tx / MS - A.x,
      dz = tz / MS - A.z,
      d = Math.hypot(dx, dz) * MS;
    let err = C.fm.atan2(dx, dz) - A.yaw;
    while (err > C.fm.PI) err -= C.fm.TAU;
    while (err < -C.fm.PI) err += C.fm.TAU;
    if (d > 0.5) {
      if (R.v > 0) A.yaw += Math.max(-ZW.crawlTurn * dt, Math.min(ZW.crawlTurn * dt, err));
      v = R.v * Math.max(0, C.fm.cos(err)) * Math.min(1, (d - 0.5) / 0.5);
    }
  }
  const fx = C.fm.sin(A.yaw),
    fz = C.fm.cos(A.yaw);
  A.x += fx * v * dt;
  A.z += fz * v * dt;
  if (v > 0) A.ph += dt / ZW.crawlT; /* its limbs move only while it goes */
  // lying face down along the ground's slope, head first
  const h1 = zwGround(zw, A.x + fx * 2, A.z + fz * 2),
    h0 = zwGround(zw, A.x - fx * 2, A.z - fz * 2),
    pitch = C.fm.PI / 2 - Math.atan2(h1 - h0, 4),
    rq = zwQM(zwQ({ x: 0, y: 1, z: 0 }, A.yaw), zwQ({ x: 1, y: 0, z: 0 }, pitch));
  let root = { x: A.x, y: zwGround(zw, A.x, A.z) + L[0].hz, z: A.z };
  A.root = root;
  A.rq = rq;
  // the trunk, head and legs: legs stretched out behind, feet pointed; with no arms the legs draw up and push in turn
  const ang = Object.assign({}, A.keep);
  for (const n of ['waist', 'waistBow']) if (ang[n] != null) ang[n] = 0;
  for (const sd of ['L', 'R']) {
    const sx = sd === 'L' ? 1 : -1;
    let hp = 0.05,
      kn = 0.12,
      hr = 0.12 * sx;
    if (!R.nA && R.legs[sd]) {
      const p = Math.sin(C.fm.PI * ((A.ph + (sd === 'L' ? 0 : 0.5)) % 1)),
        s2 = p * p;
      hp = -0.6 * s2;
      kn = 0.12 + 1.0 * s2;
      hr = 0.45 * sx * s2 + 0.12 * sx;
    }
    ang[sd + 'hipYaw'] = 0;
    ang[sd + 'hipRoll'] = Math.max(zwJ(m, sd + 'hipRoll').lo, Math.min(zwJ(m, sd + 'hipRoll').hi, hr));
    ang[sd + 'hipPitch'] = hp;
    ang[sd + 'knee'] = kn;
    ang[sd + 'anklePitch'] = Math.max(-1.45, Math.min(1.45, 1.4 - hp - kn));
    ang[sd + 'ankleRoll'] = 0;
  }
  const isArm = new Set([...ZWARM.L, ...ZWARM.R]);
  const fit = (out, only) => {
    let low = 1e9;
    for (let i = 0; i < L.length; i++) {
      const o = out[i];
      if (!o || (only && isArm.has(i))) continue;
      const d = o.p.y - zwDown(L[i], o.q) - zwGround(zw, o.p.x, o.p.z);
      if (d < low) low = d;
    }
    return low;
  };
  // the trunk set on the ground: its lowest part just touching it
  let out = zwFK(m, root, rq, ang, [], A.want, zw.welds);
  const low = fit(out, 1);
  if (low < 1e9) root = A.root = { x: root.x, y: root.y - low, z: root.z };
  // the arms: each hand set down ahead of its shoulder and kept there while the body passes it, then lifted and reached forward again
  if (R.nA) {
    out = zwFK(m, root, rq, ang, [], A.want, zw.welds);
    for (const sd of ['L', 'R']) {
      if (!R.arms[sd]) continue;
      const sh = out[ZWARM[sd][0]].p,
        sx = sd === 'L' ? 1 : -1,
        side = ZW.crawlSide / MS,
        lx = C.fm.cos(A.yaw) * sx * side,
        lz = -C.fm.sin(A.yaw) * sx * side,
        hr = L[ZWARM[sd][2]].hx,
        p = R.nA === 2 ? (A.ph + (sd === 'L' ? 0 : 0.5)) % 1 : A.ph % 1,
        swing = p < ZW.crawlSw;
      const ahead = (ZW.crawlAhead + (ZD.crawlV * ZW.crawlT * ZW.crawlSw) / 2) / MS,
        spot = () => {
          const x = sh.x + fx * ahead + lx,
            z = sh.z + fz * ahead + lz;
          return { x, z };
        };
      if (!R.prints[sd]) R.prints[sd] = spot();
      if (swing && !R.sw[sd]) R.sw[sd] = { from: R.prints[sd], to: spot() };
      if (!swing && R.sw[sd]) {
        R.prints[sd] = R.sw[sd].to;
        R.sw[sd] = null;
      }
      let P = R.prints[sd],
        lift = 0;
      if (R.sw[sd]) {
        const k = p / ZW.crawlSw,
          ks = k * k * (3 - 2 * k),
          f = R.sw[sd].from,
          t = (R.sw[sd].to = spot()); /* reaching for a spot ahead of where its shoulder now is */
        P = { x: f.x + (t.x - f.x) * ks, z: f.z + (t.z - f.z) * ks };
        lift = (ZW.crawlLift / MS) * Math.sin(C.fm.PI * k);
      }
      zwArmIK(m, ang, sd, { x: P.x, y: zwGround(zw, P.x, P.z) + hr + lift, z: P.z }, zw.welds);
    }
  }
  out = zwFK(m, root, rq, ang, [], A.want, zw.welds);
  {
    const lo2 = fit(out, 0);
    if (lo2 < 0) {
      root = A.root = { x: root.x, y: root.y - lo2, z: root.z };
      out = zwFK(m, root, rq, ang, [], A.want, zw.welds);
    }
  } /* nothing of it below the ground: an arm that cannot reach its hand without going under lifts the body that much */
  // eased in from how it lay
  A.bt += dt;
  const kb = Math.min(1, A.bt / ZW.crawlIn),
    kk = kb * kb * (3 - 2 * kb);
  for (let i = 0; i < L.length; i++) {
    const b = L[i],
      o = out[i];
    if (!o) {
      b.v.x = b.v.y = b.v.z = b.w.x = b.w.y = b.w.z = 0;
      b._av = { x: 0, y: 0, z: 0 };
      b._aw = { x: 0, y: 0, z: 0 };
      continue;
    } /* a part torn off lies where it fell */
    if (kk < 1) {
      const f = A.from[i];
      o.p = { x: f.p.x + (o.p.x - f.p.x) * kk, y: f.p.y + (o.p.y - f.p.y) * kk, z: f.p.z + (o.p.z - f.p.z) * kk };
      o.q = zwNl(f.q, o.q, kk);
    }
    const pq = b.q;
    b.v.x = (o.p.x - b.pos.x) / dtm;
    b.v.y = (o.p.y - b.pos.y) / dtm;
    b.v.z = (o.p.z - b.pos.z) / dtm;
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
}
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
  return m._zwJ || (m._zwJ = Object.fromEntries(m.joints.map((j) => [j.name, j]))), m._zwJ[n];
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
  if ((!anyAct && (!e.act || e.act.ty !== 'zgo')) || (m.hold && Object.values(m.hold).some(Boolean))) return false; // (version 80) an emptied grip slot is not a grip
  for (const j of m.joints) if (j.torn && /waist/.test(j.name)) return false; // (version 80) a torn arm does not stop the walk; torn legs show in zwLegStr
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
  if (!m._stand)
    m._stand = {
      keep: Object.assign({}, keep),
      h: Math.max(3.0, Math.min(3.9, L[0].pos.y - gy)),
    }; /* (version 80) its own standing pose, the one it gets up into */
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
// (version 97) STANDING IDLE in the walk's own stance. An unaware zombie used to be held by rule in whatever pose its physics body had settled into: hunched 20
// degrees forward, hips bent 24 degrees, feet trailing behind its hips. When it noticed him the walk took it and snapped it upright in a third of a second.
// Now an unaware zombie on its feet stands in the walk's stance, feet planted, so it is the same body that sets off. Like the walk, it is posed, not solved;
// a hit or a touch hands it to physics as before. Returns whether it now stands so.
function zwIdle(g, e, m) {
  if (!m || m.zwA || !ZW.on) return !!(m && m.zwA);
  if (zwCan(g, e, m, 1)) zwOn(g, e, m);
  return !!m.zwA;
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
  if (A.scene) {
    const t0 = PF.on ? pfNow() : 0;
    zsStep(g, e, m);
    if (PF.on)
      PF.zScene = (PF.zScene || 0) + pfNow() - t0; /* (version 183) what the scenes cost, for the frame recorder */
    return;
  } /* (version 158) a scene: sitting, eating, working (zombie-scenes.js) */
  if (A.rise) return zwRiseStep(g, e, m);
  if (A.crawl) return zwCrawlStep(g, e, m);
  let v = 0;
  const oh = op(g),
    close = oh && e.zst === 'hunting' && Math.hypot(px(g, oh.b) - A.x * MS, pz(g, oh.b) - A.z * MS) < 4;
  if (close || (e.act && e.act.ty === 'zgo')) {
    const tx = close ? px(g, oh.b) : e.act.tx,
      tz = close ? pz(g, oh.b) : e.act.tz; /* hunting him within 4 m: straight at him */
    let dx = tx / MS - A.x,
      dz = tz / MS - A.z;
    const d = Math.hypot(dx, dz);
    // (version 112) KEEPING CLEAR OF THE OTHERS. A person walking in a crowd steers round the one ahead and waits behind it rather than walk into it;
    // so does the cycle, by where the others are (walking, standing in their bodies, or lying): within ZW.gapR of another's hips it turns away in
    // proportion to how close, and one squarely ahead of it within ZW.gapR slows it to a stop ZW.gapMin short. Walking into another hands both to
    // physics (zwTouch); in a horde that happened at every gate and corner and was most of what a horde cost.
    let slow = 1;
    if (ZW.gapR) {
      let rx = 0,
        rz = 0;
      const R = ZW.gapR / MS,
        hx = C.fm.sin(A.yaw),
        hz = C.fm.cos(A.yaw);
      for (const q of s.zw.mechs) {
        if (q === m || !q.zd) continue;
        const Q = q._zwA,
          qx = Q ? Q.x : q.hull.pos.x,
          qz = Q ? Q.z : q.hull.pos.z,
          ox = A.x - qx,
          oz = A.z - qz,
          od = Math.hypot(ox, oz),
          Rq = Q
            ? R
            : ZW.gapP / MS; /* one in its physics body reaches and sways with its arms out: kept further from */
        if (od >= Rq || od < 1e-6) continue;
        const w = 1 - od / Rq;
        rx += (ox / od) * w;
        rz += (oz / od) * w;
        const ahead = -(ox * hx + oz * hz),
          side = Math.abs(ox * hz - oz * hx);
        if (ahead > 0 && side < 0.45 / MS)
          slow = Math.min(slow, Math.max(0, (ahead * MS - (ZW.gapMin * Rq) / R) / ((Rq - (ZW.gapMin * Rq) / R) * MS)));
      }
      if (rx || rz) {
        const dl = Math.hypot(dx, dz) || 1;
        dx = dx / dl + rx * ZW.gapK;
        dz = dz / dl + rz * ZW.gapK;
      }
    }
    const rch =
      !close && e.act && e.act.corner
        ? ZCORNER
        : ZD.reach; /* (version 104) a corner of its route: walked right up to */
    if (close || d * MS > rch) {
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
          : Math.min(
              1,
              (d * MS - rch) / 0.5,
            )); /* (version 76) as fast as its legs have strength left; near him it slows to a stop ZW.stopD away */
      v *= slow; /* (version 112) one squarely ahead: it waits behind it */
    }
  }
  if (A.halt) v = 0;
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
  // (version 102) standing, it sways gently: its hips drift a little over its planted feet, its trunk and arms follow late. Its own pace and phase,
  // so no two sway together; eased in as it comes to a stand and out as it sets off. The hips do not turn, so the way it faces (and its drawn sight) holds still.
  const stand = v === 0 && !A.sw;
  A.swK = Math.max(0, Math.min(1, (A.swK || 0) + (stand ? dt / ZW.swayIn : -dt / 0.3)));
  let sx = 0,
    sz = 0,
    sb = 0,
    sw2 = 0,
    sa = 0;
  if (A.swK > 0) {
    const id = (e.id | 0) + 1,
      T1 = ZW.swayT * (0.8 + 0.4 * ((id * 0.618) % 1)),
      t = (g.s.steps | 0) / 60 + id * 1.7,
      w = (C.fm.TAU / T1) * t,
      k = A.swK * A.swK * (3 - 2 * A.swK),
      side = (ZW.sway / MS) * k * C.fm.sin(w),
      fwd = (ZW.sway / MS) * 0.6 * k * C.fm.sin(0.5 * w + id);
    sx = C.fm.cos(A.yaw) * side + C.fm.sin(A.yaw) * fwd;
    sz = -C.fm.sin(A.yaw) * side + C.fm.cos(A.yaw) * fwd;
    sb = 0.05 * k * C.fm.sin(0.5 * w + id - 0.6); // trunk bowing forward and back, behind the hips
    sw2 = 0.04 * k * C.fm.sin(w - 0.7); // trunk turning a little at the waist
    sa = 0.07 * k * C.fm.sin(w - 1.2); // arms hanging, carried late
  }
  A.root = { x: A.x + sx, y: gy + A.h + bob, z: A.z + sz };
  A.rq = zwQ({ x: 0, y: 1, z: 0 }, A.yaw);
  // its upper body held as it stood, the arms swinging a little against the legs
  const ang = Object.assign({}, A.keep);
  if (A.swK > 0) {
    if (ang.waistBow != null) ang.waistBow += sb;
    if (ang.waist != null) ang.waist += sw2;
    if (ang.LarmSwing != null) ang.LarmSwing += sa;
    if (ang.RarmSwing != null) ang.RarmSwing += sa * 0.8;
  }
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
    if (dh < ZW.stopD - 0.35) zwOff(g, e, m, 'near him');
    else if ((dh < ZW.stopD + 0.1 || A.halt) && !A.sw && v === 0) {
      // (version 82) before the handover it brings its weight over the middle of its feet (its hips ease there, feet planted), so the physics body starts
      // balanced: handed over with its weight 12 cm behind its feet it stepped backward and fell
      let M = 0,
        cx = 0,
        cz = 0;
      for (const b of m.links) {
        M += b.mass;
        cx += b.mass * b.pos.x;
        cz += b.mass * b.pos.z;
      }
      const ox = cx / M - (A.prints.L.x + A.prints.R.x) / 2,
        oz = cz / M - (A.prints.L.z + A.prints.R.z) / 2;
      A.bal = (A.bal | 0) + 1;
      if (Math.hypot(ox, oz) * MS > 0.02 && A.bal < 60) {
        A.x -= ox * 0.12;
        A.z -= oz * 0.12;
      } else zwOff(g, e, m, 'near him');
    } else A.bal = 0;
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
  if (A.crawl || (A.scene && A.scene.sit)) {
    st.mode = 'FALLEN';
    st._limped = false;
    e.zwWhy = why;
    e.zwOff = (e.zwOff | 0) + 1;
    e.zwS = 0;
    return;
  } /* (version 100) out of the scripted crawl it is still on the ground: its physics body lies limp and crawls on from there */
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
      if (
        p._zm._zwA &&
        p._zm._zwA.scene &&
        ((q.ext != null && p._zm._zwA.scene.own.includes(q.ext)) || (q._zm && q._zm.eid === p._zm._zwA.scene.food))
      )
        continue; /* (version 158) the chair it sits in; (version 165) the body it eats */
      const e = g.s.ents[p._zm.eid];
      if (!e) continue;
      const o = op(g);
      if (o && o.gun && q.ext === o.gun.b && !q._zm) {
        p._zm._zwA.halt = 1;
        continue;
      } /* (version 82) the gun in his hands touching it: it stops where it is, settles its weight over its feet and is then handed over standing. Handed over
      mid-stride at the first touch of his barrel (1.15 m out) it fell within seconds, every time */
      zwOff(g, e, p._zm, q._zm ? 'another zombie' : 'touched something');
    }
}
// back into the cycle once it has stood steady on its own for ZW.steady s
function zwCheck(g, e, m) {
  if (m.zwA || m.frozen) return;
  if (ZW.rise && (Mx.mechFallen(m) || m._crawl)) {
    const v = m.hull.v,
      sp = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z) / 2,
      o = op(g),
      dh = o ? Math.hypot(px(g, o.b) - m.hull.pos.x * MS, pz(g, o.b) - m.hull.pos.z * MS) : 99;
    const can =
      e.st !== ST.DOWN &&
      !e.noRise &&
      !e.riseLeft &&
      zwLegStr(m) >= ZW.legMin &&
      !m.joints.some((j) => j.torn && /waist/.test(j.name)) && // a torn arm does not stop it; a torn leg shows in zwLegStr
      !(m.hold && Object.values(m.hold).some(Boolean)) &&
      !m.leap &&
      dh > ZW.stopD + 0.6;
    e.zwR = !can
      ? 0
      : sp < 1.0
        ? (e.zwR || 0) + DT
        : Math.max(
            0,
            (e.zwR || 0) - DT,
          ); /* a moment of its body slower than 1 m/s, not lost at the first jerk of a flailing limb */
    if (e.zwR >= ZW.riseWait) {
      if (!zsResume(g, e, m))
        zwRise(g, e, m); /* (version 158) still in its chair: the scene again, or up out of it (zombie-scenes.js) */
    } else if ((e.noRise || zwLegStr(m) < ZW.legMin) && zwCrawlCan(g, e, m) && dh > ZW.near + 0.4) {
      e.zwC = sp < 1.0 ? (e.zwC || 0) + DT : Math.max(0, (e.zwC || 0) - DT);
      if (e.zwC >= ZW.riseWait) {
        e.zwC = 0;
        zwCrawl(g, e, m);
      }
    } /* (version 100) down and unable to get up: once it has lain still a moment it crawls, scripted */
    return;
  } /* (version 80) down but its legs still able: once it has lain still a moment it gets up, scripted */
  const v = m.hull.v,
    sp = Math.sqrt(v.x * v.x + v.z * v.z) / 2;
  if (zwCan(g, e, m) && m.hull.R[4] > 0.97 && sp < ZW.resumeV && m.state.mode !== 'FALLEN') e.zwS = (e.zwS || 0) + DT;
  else e.zwS = 0;
  if (e.zwS >= ZW.steady) zwOn(g, e, m);
}
