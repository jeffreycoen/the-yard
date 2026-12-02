// game.js, part: the dead doing things while unaware (version 158). The parts are joined in the order src/sources.json lists and share one scope.
// SCENES. Jeff: "zombies could also start sitting in chairs or laying down on a flat surface or hunched over eating something ... how do they transition out
// of it and what does animation look like?" and "maybe also some are just still trying to do their jobs. that could be creepy". A scene is a pose (or a
// loop) a zombie holds while it is unaware, posed the way the scripted walk poses it: its links set from a root and joint angles, its feet and hands put
// where they belong by its own hinges, held out of the solver so it costs almost nothing. What it notices sets how it comes out: a sound that is not his
// (a crash somewhere) lifts its head toward it a while and it settles back; once it has noticed him it gets up in its own way, slowly enough to be seen,
// and walks on in the walk cycle. Any hit or touch hands it to the physics body at once, from exactly its pose and speeds (zwOff), as the walk does; a
// sitter goes limp where it sits, and once it lies still in its chair it takes up the scene again (or gets up, if it knows of him) from the pose it has.
// The things it uses are real bodies: the chair is a seat, four legs and a back, welded, with their weights. Every size, weight and time here is my number.
const ZS = {
  on: 1,
  // the chair: a shop's steel-legged chair. Seat top 0.45 m (a usual chair is 0.43 to 0.48 m), seat 0.42 m wide and 0.40 m deep, back posts to 0.86 m
  chair: {
    top: 0.45,
    hw: 0.21,
    hd: 0.2,
    seatT: 0.015,
    leg: 0.012,
    post: 0.86,
    backY: [0.62, 0.82],
    kgSeat: 1.6,
    kgLeg: 0.35,
    kgPost: 0.6,
    kgBack: 0.7,
    col: [0.2, 0.32, 0.33],
  },
  feet: 0.55, // m ahead of the seat's middle its feet are set on the floor, hip width apart
  hipBack: 0.04, // m behind the seat's middle its hips sit
  clear: 0.008, // m kept between it and the seat
  tilt: -0.45, // rad its pelvis rolls back, slumped
  bow: 0.78, // rad its trunk hangs forward at the waist, head down over its knees
  rock: [0.04, 5.5], // rad and s: a slow nodding sway while it sits
  stir: [0.5, 2.0, 1.6], // s: lifting its head to a sound, holding there, settling back
  stirBow: 0.25, // rad the trunk comes up to while it listens
  // getting up once it has noticed him: a person rises from a chair in 1.5 to 2 s (sit-to-stand), the dead slower and in pieces
  rise: [0.3, 0.6, 0.8, 1.2, 0.45], // s: it stops; its head comes up and turns toward him; it leans forward with its hands on its thighs; it pushes up off them; it settles
  lean: -0.2, // rad its pelvis is still rolled back as it leans (its hip bends no further than 72 degrees, so the lean is in its trunk)
  leanBow: 0.95, // rad its trunk is bowed forward at the push, its weight brought over its feet
  roll: 0.12, // rad its pelvis tips to one side as it pushes up (one leg leads)
  shove: 0.35, // m/s the chair is shoved back by the backs of its legs as its weight leaves the seat
  back: 0.8, // s to ease from how its physics body lay into the scene
};
// THE CHAIR: built where the layout put it (yard-layout.js L.scenes), facing (fx, fz)
function zsChairBuild(g, ent, x, z, fx, fz) {
  const w = g.w,
    C1 = ZS.chair,
    q = yawQ(fx, fz),
    e = ent({ t: 'chair', st: ST.OK, col: C1.col, parts: [] });
  const add = (lx, y, lz, hx, hy, hz, kg) => {
    const c = hideW(x, z, fx, fz, lx, lz),
      b = w.addBox(c[0], y, c[1], hx, hy, hz, kg, {
        kind: K.CRATE,
        friction: 0.5,
        restitution: 0.05,
        angDamp: 0.2,
        group: 1000 + e.id,
        q,
      });
    w.I[b * NI + IO.OW] = e.id;
    e.parts.push(b);
    return b;
  };
  const sy = C1.top - C1.seatT,
    lx = C1.hw - C1.leg,
    lz = C1.hd - C1.leg,
    seat = add(0, sy, 0, C1.hw, C1.seatT, C1.hd, C1.kgSeat);
  e.b = seat;
  const legs = [
    add(lx, (sy - C1.seatT) / 2, lz, C1.leg, (sy - C1.seatT) / 2, C1.leg, C1.kgLeg),
    add(-lx, (sy - C1.seatT) / 2, lz, C1.leg, (sy - C1.seatT) / 2, C1.leg, C1.kgLeg),
  ];
  const posts = [
    add(lx, C1.post / 2, -lz, C1.leg, C1.post / 2, C1.leg, C1.kgPost),
    add(-lx, C1.post / 2, -lz, C1.leg, C1.post / 2, C1.leg, C1.kgPost),
  ];
  const back = add(
    0,
    (C1.backY[0] + C1.backY[1]) / 2,
    -lz,
    C1.hw - 2 * C1.leg,
    (C1.backY[1] - C1.backY[0]) / 2,
    C1.leg * 0.8,
    C1.kgBack,
  );
  e.welds = [];
  for (const b of legs.concat(posts)) e.welds.push(w.weld(seat, b, 1e12));
  for (const b of posts) e.welds.push(w.weld(b, back, 1e12));
  for (const b of e.parts) w.I[b * NI + IO.FL] |= FL.F_SLEEP;
  return e;
}
// where the chair's seat is now, in the dead's own units: its middle, its top, the way it faces, and whether it still stands upright
function zsSeatOf(g, ce) {
  const F = g.w.F,
    o = ce.b * S,
    r = o + O.R0,
    up = F[r + 4],
    fx = F[r + 2],
    fz = F[r + 8];
  return {
    x: F[o + O.PX] / MS,
    z: F[o + O.PZ] / MS,
    top: (F[o + O.PY] + ZS.chair.seatT) / MS,
    yaw: C.fm.atan2(fx, fz),
    up,
  };
}
// how far above the seat's top the lowest of the given links is, over the seat only (a thigh reaches past the seat's front edge and its knee is lower
// there, in the air): each link sampled at points along its length, each point's underside from its cross-section
function zsOverSeat(L, out, st, ix) {
  const fx = C.fm.sin(st.yaw),
    fz = C.fm.cos(st.yaw),
    hd = ZS.chair.hd / MS,
    hw = ZS.chair.hw / MS;
  let low = 1e9;
  for (const i of ix) {
    const b = L[i],
      q = out[i].q,
      ax = zwRot(q, { x: 1, y: 0, z: 0 }),
      ay = zwRot(q, { x: 0, y: 1, z: 0 }),
      az = zwRot(q, { x: 0, y: 0, z: 1 }),
      dn = Math.abs(ax.y) * b.hx + Math.abs(az.y) * b.hz;
    for (let k = -4; k <= 4; k++) {
      const t = (k / 4) * b.hy,
        p = { x: out[i].p.x + ay.x * t, y: out[i].p.y + ay.y * t, z: out[i].p.z + ay.z * t },
        u = (p.x - st.x) * fx + (p.z - st.z) * fz,
        v = (p.x - st.x) * fz - (p.z - st.z) * fx;
      if (Math.abs(u) > hd || Math.abs(v) > hw + b.hx) continue;
      const d = p.y - dn - st.top;
      if (d < low) low = d;
    }
  }
  return low < 1e9 ? low : 0;
}
// put a zombie into its scene: e.scene says which and with what; from: ease in from the pose it has now (s), else set straight into it
function zsBegin(g, e, m, ph, from) {
  const zw = g.s.zw,
    L = m.links,
    sc = e.scene;
  if (!m._stand) return false;
  const ce = g.s.ents[sc.chair];
  if (!ce) return false;
  const st = zsSeatOf(g, ce),
    fx = C.fm.sin(st.yaw),
    fz = C.fm.cos(st.yaw),
    hx = (m.geom.hipX || 0.45) * 0.95,
    fd = ZS.feet / MS;
  const prints = {};
  for (const sd of ['L', 'R']) {
    const sx = sd === 'L' ? 1 : -1;
    prints[sd] = { x: st.x + fx * fd + fz * sx * hx, z: st.z + fz * fd - fx * sx * hx, yaw: st.yaw };
  }
  const want = {};
  for (const sd of ['L', 'R']) want[sd] = new Set(ZWLEG[sd]);
  if (m._zwA) m._zwA = null;
  m._zwA = {
    x: st.x - fx * (ZS.hipBack / MS),
    z: st.z - fz * (ZS.hipBack / MS),
    h: m._stand.h,
    yaw: st.yaw,
    t: 0,
    prints,
    u: { L: [0, -1.2, 1.4], R: [0, -1.2, 1.4] },
    fy: { L: 0.02, R: 0.02 },
    keep: Object.assign({}, m._stand.keep),
    want,
    root: null,
    rq: null,
    from: from
      ? L.map((b) => ({ p: { x: b.pos.x, y: b.pos.y, z: b.pos.z }, q: { w: b.q.w, x: b.q.x, y: b.q.y, z: b.q.z } }))
      : null,
    bt: 0,
    bT: from || 0,
    ph: 0,
    scene: {
      k: sc.k,
      ph,
      t: 0,
      seat: st,
      ce: sc.chair,
      own: ce.parts.slice(),
      know: e.know,
      stir: null,
      aU: { L: null, R: null },
      tw: 0,
      sit: 1,
      shoved: 0,
      from: { tilt: ZS.tilt, bow: ZS.bow, tw: 0 },
    },
  };
  m.zwA = 1;
  m.frozen = 1;
  for (const b of L) {
    b.frozen = 1;
    b._zm = m;
  }
  e.zsN = (e.zsN | 0) + 1;
  zsStep(g, e, m, 1);
  return true;
}
// at the start: the dead the layout gave a scene are put into it, and the things they use are built
function zsPlace(g, ent) {
  const L = g.M.lay,
    s = g.s;
  if (!ZS.on || !L || !L.scenes || !s.zw) return;
  mscale(1);
  for (const q of L.scenes) {
    const e = zEnts(g).find((z) => {
      const m = zOf(g, z);
      return !z.scene && m && Math.hypot(m.hull.pos.x * MS - q.zx, m.hull.pos.z * MS - q.zz) < 1.2;
    });
    if (!e) continue;
    if (q.k === 'chair') {
      const ce = zsChairBuild(g, ent, q.x, q.z, C.fm.sin(q.yaw), C.fm.cos(q.yaw));
      e.scene = { k: 'chair', chair: ce.id };
      const m = zOf(g, e);
      if (!zsBegin(g, e, m, 'sit', 0)) e.scene = null;
      else mechSync(g, m);
    }
  }
  mscale(0);
}
// the arm's hand (the far end of its forearm) for given shoulder and elbow angles
function zsHand(m, A, sd, u, welds, aw) {
  A[sd + 'armAb'] = u[0];
  A[sd + 'armSwing'] = u[1];
  A[sd + 'elbow'] = u[2];
  const Z = m._zwA,
    o = zwFK(m, Z.root, Z.rq, A, [], aw, welds),
    j = zwJ(m, sd + 'elbow'),
    r = zwRot(o[ZWARM[sd][2]].q, j.rB);
  return { x: o[ZWARM[sd][2]].p.x - r.x, y: o[ZWARM[sd][2]].p.y - r.y, z: o[ZWARM[sd][2]].p.z - r.z };
}
// the arm's angles that put the hand at T, a few Newton steps from last step's, inside its joints' limits
function zsArmIK(m, A, sd, T, welds, u) {
  const aw = new Set([0, 23, 13, ...ZWARM[sd]]),
    lim = ['armAb', 'armSwing', 'elbow'].map((n) => zwJ(m, sd + n));
  for (let it = 0; it < 6; it++) {
    const f = zsHand(m, A, sd, u, welds, aw),
      e = [T.x - f.x, T.y - f.y, T.z - f.z];
    if (e[0] * e[0] + e[1] * e[1] + e[2] * e[2] < 1e-6) break;
    const J = [];
    for (let k = 0; k < 3; k++) {
      const v = u.slice();
      v[k] += 1e-3;
      const g2 = zsHand(m, A, sd, v, welds, aw);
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
  zsHand(m, A, sd, u, welds, aw);
}
function zsSm(x) {
  const k = Math.max(0, Math.min(1, x));
  return k * k * (3 - 2 * k);
}
// the angle from the way it sits to a point, held inside what its waist can turn
function zsTurnTo(A, x, z) {
  let a = C.fm.atan2(x / MS - A.x, z / MS - A.z) - A.yaw;
  while (a > C.fm.PI) a -= C.fm.TAU;
  while (a < -C.fm.PI) a += C.fm.TAU;
  return Math.max(-0.8, Math.min(0.8, a));
}
// one game step of a scene. first: the step that sets it into its pose (no time passes)
function zsStep(g, e, m, first) {
  const zw = g.s.zw,
    A = m._zwA,
    S1 = A.scene,
    L = m.links,
    dt = first ? 0 : DT,
    dtm = (MSUB * 1) / 120;
  S1.t += dt;
  if (G._zsKick === e.id && !first) {
    G._zsKick = null;
    for (const z of zEnts(g)) z.park = 0;
    zwOff(g, e, m, 'touched something');
    for (const i of [13, 16, 23])
      m.links[i].v.x += -C.fm.sin(A.yaw) * 1.5; /* tools/sceneshot.cjs HIT: a shove to the chest, handed to physics */
    return;
  }
  const o = op(g),
    st = S1.seat;
  // what it notices: him (it gets up), or a sound that is not his (it lifts its head toward it and settles)
  if (S1.ph === 'sit') {
    if (e.noticed) {
      S1.ph = 'rise';
      S1.t = 0;
      S1.from = { tilt: S1.cur ? S1.cur.tilt : ZS.tilt, bow: S1.cur ? S1.cur.bow : ZS.bow, tw: S1.tw };
    } else if (e.know && e.know !== S1.know) {
      S1.know = e.know;
      S1.stir = { t: 0, x: e.know[0], z: e.know[1] };
    }
  }
  let tilt = ZS.tilt,
    bow = ZS.bow,
    tw = 0,
    up = 0, // 0 seated, 1 stood over its feet
    fwd = 0, // 0 its hips over the seat, 1 over its feet
    roll = 0,
    hands = 1; // 0 its arms hang as it stood, 1 its hands on its thighs
  if (S1.ph === 'sit') {
    const id = (e.id | 0) + 1,
      ts = (g.s.steps | 0) / 60 + id * 1.3;
    bow += ZS.rock[0] * C.fm.sin((C.fm.TAU / ZS.rock[1]) * ts);
    tw = 0.04 * C.fm.sin((C.fm.TAU / (ZS.rock[1] * 1.7)) * ts + id);
    if (S1.stir) {
      const R = S1.stir,
        [a, b, c] = ZS.stir;
      R.t += dt;
      const k = R.t < a ? zsSm(R.t / a) : R.t < a + b ? 1 : 1 - zsSm((R.t - a - b) / c);
      bow += (ZS.stirBow - bow) * k;
      tw += (zsTurnTo(A, R.x, R.z) - tw) * k;
      if (R.t > a + b + c) S1.stir = null;
    }
  } else if (S1.ph === 'rise') {
    const [t0, t1, t2, t3, t4] = ZS.rise,
      t = S1.t,
      F0 = S1.from,
      tt = o ? zsTurnTo(A, px(g, o.b), pz(g, o.b)) : 0;
    tilt = F0.tilt;
    bow = F0.bow;
    tw = F0.tw;
    if (t > t0) {
      // its head comes up and round toward him
      const k = zsSm((t - t0) / t1);
      bow = F0.bow + (ZS.stirBow - F0.bow) * k;
      tw = F0.tw + (tt * 0.7 - F0.tw) * k;
    }
    if (t > t0 + t1) {
      // it leans its weight forward over its feet, hands on its thighs
      const k = zsSm((t - t0 - t1) / t2);
      tilt = ZS.tilt + (ZS.lean - ZS.tilt) * k;
      bow = ZS.stirBow + (ZS.leanBow - ZS.stirBow) * k;
      tw = tt * 0.7 * (1 - 0.5 * k);
    }
    if (t > t0 + t1 + t2) {
      // it pushes up off its thighs: hips forward first, then up; one side leads; the trunk straightens as the legs do
      const f = (t - t0 - t1 - t2) / t3;
      fwd = zsSm(f * 1.6);
      up = zsSm(f);
      tilt = ZS.lean * (1 - zsSm(f * 1.2 - 0.2));
      bow = ZS.leanBow + ((A.keep.waistBow || 0) - ZS.leanBow) * zsSm(f * 1.3 - 0.3);
      roll = ZS.roll * C.fm.sin(C.fm.PI * Math.min(1, f)) * ((e.id & 1) * 2 - 1);
      hands = 1 - zsSm(f * 2 - 0.6);
      tw = tt * 0.35 * (1 - zsSm(f));
      if (!S1.shoved && f > 0.25) {
        S1.shoved = 1;
        const ce = g.s.ents[S1.ce];
        if (ce) for (const b of ce.parts) g.w.setVel(b, -C.fm.sin(st.yaw) * ZS.shove, 0, -C.fm.cos(st.yaw) * ZS.shove);
      } /* its weight off the seat, the backs of its legs push the chair away as it straightens */
      S1.sit = f < 0.3 ? 1 : 0;
    }
    if (t > t0 + t1 + t2 + t3) {
      // stood: a little sway forward as it finds its balance
      const k = Math.min(1, (t - t0 - t1 - t2 - t3) / t4);
      fwd = 1;
      up = 1;
      tilt = 0.06 * C.fm.sin(C.fm.PI * k);
      bow = A.keep.waistBow || 0;
      hands = 0;
      roll = 0;
      tw = 0;
    }
  }
  S1.cur = { tilt, bow };
  S1.tw = tw;
  // the root: its hips over the seat, or on their way up and over its feet
  const gy = zwGround(zw, A.x, A.z),
    mid = { x: (A.prints.L.x + A.prints.R.x) / 2, z: (A.prints.L.z + A.prints.R.z) / 2 },
    fx = C.fm.sin(A.yaw),
    fz = C.fm.cos(A.yaw),
    ang = Object.assign({}, A.keep);
  if (ang.waistBow != null) ang.waistBow = Math.max(-0.28, Math.min(1.55, bow));
  if (ang.waist != null) ang.waist = Math.max(-0.85, Math.min(0.85, tw));
  const rqOf = (tl, rl) =>
    zwQM(zwQM(zwQ({ x: 0, y: 1, z: 0 }, A.yaw), zwQ({ x: 1, y: 0, z: 0 }, tl)), zwQ({ x: 0, y: 0, z: 1 }, rl));
  let rq = rqOf(tilt, roll);
  const legs = (root) => {
    A.root = root;
    A.rq = rq;
    for (const sd of ['L', 'R']) {
      const P = A.prints[sd];
      ang[sd + 'hipYaw'] = 0;
      zwLegIK(m, ang, sd, { x: P.x, y: zwGround(zw, P.x, P.z) + A.fy[sd], z: P.z }, zw.welds);
      ang[sd + 'anklePitch'] = Math.max(
        -1.43,
        Math.min(1.43, ang[sd + 'anklePitch'] - tilt),
      ); /* the sole kept flat on the floor under a pelvis rolled back or forward */
    }
  };
  // seated: the root set so its hips and thighs rest on the seat (its lowest part there just clear of it), worked out from where the root was last step
  const seatRoot = () => {
    let y =
      A.sitY != null
        ? A.sitY
        : st.top +
          0.3 / MS; /* from low: begun high, its legs reach their feet straight and the thighs hang below the seat */
    for (let it = 0, n = A.sitY != null ? 1 : 4; it < n; it++) {
      const r0 = { x: A.x, y, z: A.z };
      legs(r0);
      const out = zwFK(m, r0, rq, ang, [], null, zw.welds);
      const low = zsOverSeat(L, out, st, [0, 3, 9]);
      y -= low - ZS.clear / MS;
    }
    A.sitY = y;
    return { x: A.x, y, z: A.z };
  };
  let root;
  if (up <= 0 && fwd <= 0) root = seatRoot();
  else {
    if (A.sitY == null) seatRoot();
    const sy = A.sitY,
      sx = A.x,
      sz = A.z,
      hy = gy + A.h;
    root = { x: sx + (mid.x - sx) * fwd, y: sy + (hy - sy) * up, z: sz + (mid.z - sz) * fwd };
    legs(root);
  }
  // its hands on its thighs, a little behind its knees and in toward its middle; as it gets up they come away into how its arms hung standing
  if (hands > 0) {
    let out = zwFK(m, root, rq, ang, [], null, zw.welds);
    for (const sd of ['L', 'R']) {
      const kj = zwJ(m, sd + 'knee'),
        th = L[ZWLEG[sd][2]],
        kn = zwRot(out[ZWLEG[sd][3]].q, kj.rB),
        K0 = { x: out[ZWLEG[sd][3]].p.x + kn.x, y: out[ZWLEG[sd][3]].p.y + kn.y, z: out[ZWLEG[sd][3]].p.z + kn.z },
        sx = sd === 'L' ? 1 : -1,
        T = {
          x: K0.x - fx * (0.07 / MS) - fz * sx * (0.03 / MS),
          y: K0.y + th.hz + L[ZWARM[sd][2]].hx,
          z: K0.z - fz * (0.07 / MS) + fx * sx * (0.03 / MS),
        };
      if (!S1.aU[sd])
        S1.aU[sd] = [ang[sd + 'armAb'] || 0, ang[sd + 'armSwing'] || 0, Math.min(-0.3, ang[sd + 'elbow'] || -0.3)];
      const u = S1.aU[sd];
      zsArmIK(m, ang, sd, T, zw.welds, u);
      for (const n of ['armAb', 'armSwing', 'elbow'])
        ang[sd + n] = A.keep[sd + n] + (ang[sd + n] - A.keep[sd + n]) * hands;
    }
  }
  let out = zwFK(m, root, rq, ang, [], null, zw.welds);
  // nothing of it below the floor
  let low = 0;
  for (let i = 0; i < L.length; i++) {
    const b = L[i],
      d = out[i].p.y - zwDown(b, out[i].q) - zwGround(zw, out[i].p.x, out[i].p.z);
    if (d < low) low = d;
  }
  if (low < 0) {
    root = { x: root.x, y: root.y - low, z: root.z };
    out = zwFK(m, root, rq, ang, [], null, zw.welds);
  }
  // eased in from the pose it had, when it came from its physics body
  A.bt += dt;
  const kk = A.from && A.bT > 0 ? zsSm(A.bt / A.bT) : 1;
  for (let i = 0; i < L.length; i++) {
    const b = L[i],
      o2 = out[i];
    if (kk < 1) {
      const f = A.from[i];
      o2.p = { x: f.p.x + (o2.p.x - f.p.x) * kk, y: f.p.y + (o2.p.y - f.p.y) * kk, z: f.p.z + (o2.p.z - f.p.z) * kk };
      o2.q = zwNl(f.q, o2.q, kk);
    }
    const pq = b.q;
    if (first) {
      b.v.x = b.v.y = b.v.z = b.w.x = b.w.y = b.w.z = 0;
    } else {
      b.v.x = (o2.p.x - b.pos.x) / dtm;
      b.v.y = (o2.p.y - b.pos.y) / dtm;
      b.v.z = (o2.p.z - b.pos.z) / dtm;
      const sg = pq.w * o2.q.w + pq.x * o2.q.x + pq.y * o2.q.y + pq.z * o2.q.z < 0 ? -1 : 1,
        dq = zwQM(
          { w: sg * o2.q.w, x: sg * o2.q.x, y: sg * o2.q.y, z: sg * o2.q.z },
          { w: pq.w, x: -pq.x, y: -pq.y, z: -pq.z },
        );
      b.w.x = (2 * dq.x) / dtm;
      b.w.y = (2 * dq.y) / dtm;
      b.w.z = (2 * dq.z) / dtm;
    }
    b.pos.x = o2.p.x;
    b.pos.y = o2.p.y;
    b.pos.z = o2.p.z;
    b.q = { w: o2.q.w, x: o2.q.x, y: o2.q.y, z: o2.q.z };
    Mx.lib.qToR(b.q, b.R);
    Mx.lib.invInertiaWorld(b.R, b.invIb, b.invIw);
    b._av = { x: b.v.x, y: b.v.y, z: b.v.z };
    b._aw = { x: b.w.x, y: b.w.y, z: b.w.z };
  }
  A.ang = ang;
  // up: standing over its feet, into the walk cycle as one that has stood up
  if (S1.ph === 'rise' && S1.t >= ZS.rise.reduce((a, b) => a + b, 0)) {
    for (const b of L) {
      b._av = { x: 0, y: 0, z: 0 };
      b._aw = { x: 0, y: 0, z: 0 };
    }
    S1.sit = 0;
    S1.done = 1;
    zwOff(g, e, m, 'stood up');
    if (zwCan(g, e, m, 1)) zwOn(g, e, m);
  }
}
// (from zwCheck) lying still in its physics body: still in its chair, it takes up the scene again from the pose it has, or gets up out of it if it knows of him
function zsResume(g, e, m) {
  const sc = e.scene;
  if (!ZS.on || !sc || sc.k !== 'chair' || sc.left) return false;
  const ce = g.s.ents[sc.chair];
  if (!ce || m.joints.some((j) => j.torn)) return false;
  const st = zsSeatOf(g, ce),
    h = m.hull.pos;
  if (
    st.up < 0.9 ||
    Math.hypot(h.x - st.x, h.z - st.z) * MS > 0.35 ||
    (h.y - st.top) * MS < 0.05 ||
    (h.y - st.top) * MS > 0.45
  ) {
    sc.left = 1; /* out of its chair, or the chair over: from here it gets up as any of the dead does */
    return false;
  }
  return zsBegin(g, e, m, e.noticed ? 'rise' : 'sit', ZS.back);
}
