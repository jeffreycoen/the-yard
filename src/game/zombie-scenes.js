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
  // (version 165) kneeling over a body, eating: knees on the ground, feet behind, trunk bowed low over the body's chest, hands on it
  eat: {
    at: 0.5, // m from its knees to the middle of the body's chest
    feet: 0.42, // m behind its hips its feet lie
    tilt: 0.3, // rad its pelvis rolls forward
    bow: 1.35, // rad its trunk is bowed over the body, its head down at the chest
    chew: [1.8, 0.2, 0.28], // s for one bite (dip in, tear back), rad it dips, rad it twists as it tears
    stir: [0.4, 2.2, 1.4], // s: lifting its head to a sound, holding there, going back to eating
    stirBow: 0.55,
    rise: [0.35, 0.6, 0.7, 1.2, 0.45], // s: it stops chewing; its head comes up and round; one foot comes forward under it; it pushes up off that foot; it settles
    step: 0.12, // m ahead of its hips that foot is set down
    lift: 0.1, // m the foot is raised coming forward
  },
  // (version 166) the pump attendant: still serving, with nothing in its hand and no car there. One round: it turns to the pump and reaches for the
  // nozzle, lifts it across to where a car's filler would be, holds it there filling, takes it back and hangs it up, waits, and starts again. Each
  // round a little wrong: how long it fills, how high it holds, and now and then it jabs at the filler twice or misses the holster and tries again
  work: {
    off: 0.72, // m from the pump's middle to where it stands, across the lane
    holster: [0.27, 1.05, 0.0], // m from the pump's middle: toward it (its side face), height, along the lane
    filler: [0.15, 0.95, 0.5], // m from its hips: to its right, height, ahead along the lane
    times: [1.1, 0.5, 1.3, 3.6, 1.3, 0.6, 0.6, 1.0], // s: reach, grip, lift across, fill, take back, hang up, arm down, wait
    twist: [0.55, -0.3], // rad its trunk turns toward the pump and toward the car
    out: [0.3, 0.6, 0.4], // s noticing him: it stops dead, its head comes round as its arm drops, it steps off
  },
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
    if (q.k === 'eat') {
      const by = q.yaw - C.fm.PI / 2, // the body lies across in front of it, head to its left
        fx = C.fm.sin(q.yaw),
        fz = C.fm.cos(q.yaw),
        lx = C.fm.cos(q.yaw),
        lz = -C.fm.sin(q.yaw),
        cx = q.x + fx * ZS.eat.at,
        cz = q.z + fz * ZS.eat.at;
      mscale(0);
      const fe = spawnZ(g, cx - lx * 0.3, cz - lz * 0.3, by, 1);
      mscale(1);
      const fm = zOf(g, fe);
      zsLie(g, fe, fm, by);
      e.scene = { k: 'eat', food: fe.id, x: q.x, z: q.z, yaw: q.yaw };
      if (!zsBeginEat(g, e, zOf(g, e))) e.scene = null;
      else mechSync(g, zOf(g, e));
      continue;
    }
    if (q.k === 'work') {
      e.scene = { k: 'work', x: q.x, z: q.z, yaw: q.yaw, pump: q.pump };
      if (!zsBeginWork(g, e, zOf(g, e))) e.scene = null;
      else mechSync(g, zOf(g, e));
      continue;
    }
    if (q.k === 'bench') {
      const ce = zsBenchBuild(g, ent, q);
      e.scene = { k: 'bench', x: q.x, z: q.z, yaw: q.yaw, counter: q.counter, ce: ce.id };
      if (!zsBeginTill(g, e, zOf(g, e))) e.scene = null;
      else mechSync(g, zOf(g, e));
      continue;
    }
    if (q.k === 'till') {
      const ce = zsTillBuild(g, ent, q);
      e.scene = { k: 'till', x: q.x, z: q.z, yaw: q.yaw, counter: q.counter, ce: ce.id };
      if (!zsBeginTill(g, e, zOf(g, e))) e.scene = null;
      else mechSync(g, zOf(g, e));
      continue;
    }
    if (q.k === 'door') {
      e.scene = { k: 'door', x: q.x, z: q.z, yaw: q.yaw, face: q.face };
      if (!zsBeginDoor(g, e, zOf(g, e))) e.scene = null;
      else mechSync(g, zOf(g, e));
      continue;
    }
    if (q.k === 'prone') {
      e.scene = { k: 'prone', x: q.x, z: q.z, yaw: q.yaw };
      if (!zsBeginProne(g, e, zOf(g, e))) e.scene = null;
      else mechSync(g, zOf(g, e));
      continue;
    }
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
// (version 175) a start for the arm's angles found by trying them over its whole range: the few steps of zsArmIK find the nearest fit from where they
// start, and from a poor start (an arm thrown out sideways, a forearm folded back) they stay there
function zsArmSeed(m, A, sd, T, welds) {
  const aw = new Set([0, 23, 13, ...ZWARM[sd]]),
    lim = ['armAb', 'armSwing', 'elbow'].map((n) => zwJ(m, sd + n)),
    at = (j, k, n) => lim[j].lo + 0.02 + ((lim[j].hi - lim[j].lo - 0.04) * k) / n;
  let best = 1e9,
    u0 = null;
  for (let a = 0; a <= 6; a++)
    for (let b = 0; b <= 6; b++)
      for (let c = 0; c <= 5; c++) {
        const u = [at(0, a, 6), at(1, b, 6), at(2, c, 5)],
          f = zsHand(m, A, sd, u, welds, aw),
          d = Math.hypot(T.x - f.x, T.y - f.y, T.z - f.z) + (0.05 * Math.abs(u[0])) / MS;
        if (d < best) {
          best = d;
          u0 = u;
        }
      }
  return u0;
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
  if (S1.k === 'eat') return zsEatStep(g, e, m, first);
  if (S1.k === 'work') return zsWorkStep(g, e, m, first);
  if (S1.k === 'prone') return zsProneStep(g, e, m, first);
  if (S1.k === 'door') return zsDoorStep(g, e, m, first);
  if (S1.k === 'till' || S1.k === 'bench') return zsTillStep(g, e, m, first);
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
  zsApply(g, m, root, rq, ang, first);
  A.ang = ang;
  // up: standing over its feet, into the walk cycle as one that has stood up
  if (S1.ph === 'rise' && S1.t >= ZS.rise.reduce((a, b) => a + b, 0)) {
    for (const b of L) {
      b._av = { x: 0, y: 0, z: 0 };
      b._aw = { x: 0, y: 0, z: 0 };
    }
    zsStood(g, e, m);
  }
}
// stood up out of a scene: still, over its feet, into the walk cycle as one that has stood up
function zsStood(g, e, m) {
  for (const b of m.links) {
    b._av = { x: 0, y: 0, z: 0 };
    b._aw = { x: 0, y: 0, z: 0 };
  }
  m._zwA.scene.sit = 0;
  m._zwA.scene.done = 1;
  zwOff(g, e, m, 'stood up');
  if (zwCan(g, e, m, 1)) zwOn(g, e, m);
}
// the pose worked out for this step put on the body: nothing of it below the ground, eased in from the pose it had when it came from its physics body,
// and each link given the speed that took it there (handed to physics, it goes on with those)
function zsApply(g, m, root, rq, ang, first) {
  const zw = g.s.zw,
    A = m._zwA,
    L = m.links,
    dt = first ? 0 : DT,
    dtm = (MSUB * 1) / 120;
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

// (version 165) A BODY ON THE GROUND for one of the dead to eat: one of the dead's bodies, dead, laid on its back where it is (posed once, held still as a dead
// body at rest is: solid to rounds and bodies, let go into physics by a hit or a touch, zombie-tick.js zDeadRest). It carries a kit like the others.
function zsLie(g, e, m, yaw) {
  const zw = g.s.zw,
    L = m.links,
    rq = zwQM(zwQ({ x: 0, y: 1, z: 0 }, yaw), zwQ({ x: 1, y: 0, z: 0 }, -C.fm.PI / 2)),
    ang = {};
  for (const j of m.joints) ang[j.name] = 0;
  ang.Lknee = ang.Rknee = 0.15;
  ang.LarmAb = 0.35;
  ang.RarmAb = -0.5;
  ang.Lelbow = -0.4;
  ang.Relbow = -0.2;
  ang.LhipRoll = 0.08;
  ang.RhipRoll = -0.12;
  let root = { x: L[0].pos.x, y: zwGround(zw, L[0].pos.x, L[0].pos.z) + 1, z: L[0].pos.z },
    out = zwFK(m, root, rq, ang, [], null, zw.welds),
    low = 1e9;
  for (let i = 0; i < L.length; i++)
    low = Math.min(low, out[i].p.y - zwDown(L[i], out[i].q) - zwGround(zw, out[i].p.x, out[i].p.z));
  root = { x: root.x, y: root.y - low + 0.004 / MS, z: root.z };
  out = zwFK(m, root, rq, ang, [], null, zw.welds);
  for (let i = 0; i < L.length; i++) {
    const b = L[i];
    b.pos = { x: out[i].p.x, y: out[i].p.y, z: out[i].p.z };
    b.q = { w: out[i].q.w, x: out[i].q.x, y: out[i].q.y, z: out[i].q.z };
    b.v.x = b.v.y = b.v.z = b.w.x = b.w.y = b.w.z = 0;
    Mx.lib.qToR(b.q, b.R);
    Mx.lib.invInertiaWorld(b.R, b.invIb, b.invIw);
    b.frozen = 1;
    b._zm = m;
  }
  for (const j of m.joints) {
    j.angle = ang[j.name];
    j.target = ang[j.name];
  }
  m.state.mode = 'FALLEN';
  m.frozen = 1;
  e.st = ST.DOWN;
  e.food = 1;
  mechSync(g, m);
}
function zsBeginEat(g, e, m) {
  const sc = e.scene,
    E = ZS.eat,
    fx = C.fm.sin(sc.yaw),
    fz = C.fm.cos(sc.yaw),
    hx = (m.geom.hipX || 0.45) * 0.95,
    x = sc.x / MS,
    z = sc.z / MS;
  if (!m._stand || !g.s.ents[sc.food]) return false;
  const prints = {};
  for (const sd of ['L', 'R']) {
    const sx = sd === 'L' ? 1 : -1;
    prints[sd] = { x: x - fx * (E.feet / MS) + fz * sx * hx, z: z - fz * (E.feet / MS) - fx * sx * hx, yaw: sc.yaw };
  }
  const want = {};
  for (const sd of ['L', 'R']) want[sd] = new Set(ZWLEG[sd]);
  m._zwA = {
    x,
    z,
    h: m._stand.h,
    yaw: sc.yaw,
    t: 0,
    prints,
    u: { L: [0, -0.3, 1.8], R: [0, -0.3, 1.8] },
    fy: { L: 0.02, R: 0.02 },
    keep: Object.assign({}, m._stand.keep),
    want,
    root: null,
    rq: null,
    from: null,
    bt: 0,
    bT: 0,
    ph: 0,
    scene: {
      k: 'eat',
      ph: 'eat',
      t: 0,
      own: [],
      food: sc.food,
      know: e.know,
      stir: null,
      aU: { L: null, R: null },
      tw: 0,
      sit: 1,
      cur: null,
    },
  };
  m.zwA = 1;
  m.frozen = 1;
  for (const b of m.links) {
    b.frozen = 1;
    b._zm = m;
  }
  e.zsN = (e.zsN | 0) + 1;
  zsStep(g, e, m, 1);
  return true;
}
// a number from 0 to 1 that is the same each time for the same zombie and bite: each bite a little different, never random
function zsVary(id, n, k) {
  const v = Math.sin(id * 12.9898 + n * 78.233 + k * 37.719) * 43758.5453;
  return v - Math.floor(v);
}
function zsEatStep(g, e, m, first) {
  const zw = g.s.zw,
    A = m._zwA,
    S1 = A.scene,
    L = m.links,
    E = ZS.eat,
    dt = first ? 0 : DT,
    o = op(g),
    fx = C.fm.sin(A.yaw),
    fz = C.fm.cos(A.yaw);
  if (S1.ph === 'eat') {
    if (e.noticed) {
      S1.ph = 'rise';
      S1.t = 0;
      S1.from = Object.assign({ tw: S1.tw }, S1.cur || { tilt: E.tilt, bow: E.bow, pull: 0 });
      S1.lead = e.id & 1 ? 'R' : 'L';
      S1.p0 = Object.assign({}, A.prints[S1.lead]);
    } else if (e.know && e.know !== S1.know) {
      S1.know = e.know;
      S1.stir = { t: 0, x: e.know[0], z: e.know[1] };
    }
  }
  let tilt = E.tilt,
    bow = E.bow,
    tw = 0,
    pull = 0, // 0..1 its hands drawn back toward it, tearing
    up = 0, // 0 kneeling, 1 stood over its feet
    hands = 1;
  if (S1.ph === 'eat') {
    // biting: the head goes down into the body, then tears back with a twist and a pull of both hands; each bite its own length and strength
    const P = E.chew[0],
      ts = (g.s.steps | 0) / 60 + (e.id | 0) * 0.7,
      n = Math.floor(ts / P),
      ph = (ts / P) % 1,
      a = 0.6 + 0.6 * zsVary(e.id, n, 1),
      sg = zsVary(e.id, n, 2) < 0.5 ? -1 : 1,
      dip = ph < 0.25 ? zsSm(ph / 0.25) : ph < 0.4 ? 1 : 1 - zsSm((ph - 0.4) / 0.35),
      tear = ph < 0.35 ? 0 : ph < 0.5 ? zsSm((ph - 0.35) / 0.15) : 1 - zsSm((ph - 0.5) / 0.4);
    bow += E.chew[1] * a * dip - 0.12 * tear;
    tw = sg * E.chew[2] * a * tear;
    pull = tear;
    if (S1.stir) {
      const R = S1.stir,
        [p, q2, c] = E.stir;
      R.t += dt;
      const k = R.t < p ? zsSm(R.t / p) : R.t < p + q2 ? 1 : 1 - zsSm((R.t - p - q2) / c);
      bow += (E.stirBow - bow) * k;
      tilt += (0 - tilt) * k;
      tw += (zsTurnTo(A, R.x, R.z) - tw) * k;
      pull *= 1 - k;
      hands = 1 - 0.6 * k;
      if (R.t > p + q2 + c) S1.stir = null;
    }
  } else {
    const [t0, t1, t2, t3, t4] = E.rise,
      t = S1.t,
      F0 = S1.from,
      tt = o ? zsTurnTo(A, px(g, o.b), pz(g, o.b)) : 0;
    tilt = F0.tilt;
    bow = F0.bow;
    tw = F0.tw;
    if (t > t0) {
      const k = zsSm((t - t0) / t1);
      bow = F0.bow + (0.45 - F0.bow) * k;
      tilt = F0.tilt * (1 - k);
      tw = F0.tw + (tt * 0.7 - F0.tw) * k;
      hands = 1 - k;
    }
    if (t > t0 + t1) {
      // one foot brought forward under it: down on one knee
      const k = Math.min(1, (t - t0 - t1) / t2),
        ks = zsSm(k),
        P0 = S1.p0,
        sx = S1.lead === 'L' ? 1 : -1,
        hx = (m.geom.hipX || 0.45) * 0.95,
        P1 = { x: A.x + fx * (E.step / MS) + fz * sx * hx, z: A.z + fz * (E.step / MS) - fx * sx * hx, yaw: A.yaw };
      A.prints[S1.lead] = { x: P0.x + (P1.x - P0.x) * ks, z: P0.z + (P1.z - P0.z) * ks, yaw: A.yaw };
      A.fy[S1.lead] = 0.02 + (E.lift / MS) * C.fm.sin(C.fm.PI * k);
      bow = 0.45 + 0.25 * ks;
      tw = tt * 0.7 * (1 - 0.4 * ks);
      hands = 0;
    }
    if (t > t0 + t1 + t2) {
      // it pushes up off the forward foot, the hips rising and coming over the feet
      const f = (t - t0 - t1 - t2) / t3;
      up = zsSm(f);
      bow = 0.7 + ((A.keep.waistBow || 0) - 0.7) * zsSm(f * 1.3 - 0.3);
      tw = tt * 0.42 * (1 - zsSm(f));
    }
    if (t > t0 + t1 + t2 + t3) {
      up = 1;
      bow = A.keep.waistBow || 0;
      tw = 0;
      tilt = 0.05 * C.fm.sin(C.fm.PI * Math.min(1, (t - t0 - t1 - t2 - t3) / t4));
    }
    S1.sit = up < 0.3 ? 1 : 0;
  }
  S1.cur = { tilt, bow, pull };
  S1.tw = tw;
  const ang = Object.assign({}, A.keep);
  if (ang.waistBow != null) ang.waistBow = Math.max(-0.28, Math.min(1.55, bow));
  if (ang.waist != null) ang.waist = Math.max(-0.85, Math.min(0.85, tw));
  const rq = zwQM(zwQ({ x: 0, y: 1, z: 0 }, A.yaw), zwQ({ x: 1, y: 0, z: 0 }, tilt));
  const legs = (root) => {
    A.root = root;
    A.rq = rq;
    for (const sd of ['L', 'R']) {
      const P = A.prints[sd];
      ang[sd + 'hipYaw'] = 0;
      zwLegIK(m, ang, sd, { x: P.x, y: zwGround(zw, P.x, P.z) + A.fy[sd], z: P.z }, zw.welds);
    }
  };
  // kneeling: thigh upright, shin flat on the ground behind, the top of the foot down; the root set so the knees rest on the ground (a shin's half
  // thickness up). Set straight from the angles: there is one kneel, and the leg solver found a straight-legged lean as readily
  const kneel = S1.ph === 'eat' || S1.t <= E.rise[0] + E.rise[1];
  let root;
  if (kneel) {
    const kneeA = 1.5,
      set = (ank) => {
        for (const sd of ['L', 'R']) {
          ang[sd + 'hipYaw'] = 0;
          ang[sd + 'hipRoll'] = 0;
          ang[sd + 'hipPitch'] = Math.max(-1.23, -tilt);
          ang[sd + 'knee'] = kneeA;
          ang[sd + 'anklePitch'] = ank;
          ang[sd + 'ankleRoll'] = 0;
        }
      };
    const gy = zwGround(zw, A.x, A.z),
      r0 = { x: A.x, y: gy + 2, z: A.z };
    if (A.kAnk == null) {
      let best = -1e9;
      for (const ank of [-1.4, 0, 1.4]) {
        set(ank);
        const out = zwFK(m, r0, rq, ang, [], null, zw.welds);
        const lo = Math.min(...[6, 12].map((i) => out[i].p.y - zwDown(L[i], out[i].q)));
        if (lo > best) {
          best = lo;
          A.kAnk = ank;
        }
      } /* the way the foot lies flattest along the ground behind */
    }
    set(A.kAnk);
    const out = zwFK(m, r0, rq, ang, [], null, zw.welds);
    let low = 1e9;
    for (const sd of ['L', 'R']) {
      const i = ZWLEG[sd][3],
        r = zwRot(out[i].q, zwJ(m, sd + 'knee').rB);
      low = Math.min(low, out[i].p.y + r.y - L[i].hz - zwGround(zw, out[i].p.x + r.x, out[i].p.z + r.z));
    }
    root = { x: A.x, y: r0.y - low + 0.006 / MS, z: A.z };
    A.kneelY = root.y;
    A.root = root;
    A.rq = rq;
  } else {
    if (!S1.ik) {
      S1.ik = 1;
      for (const sd of ['L', 'R']) {
        const f = L[ZWLEG[sd][5]];
        A.prints[sd] = { x: f.pos.x, z: f.pos.z, yaw: A.yaw };
        A.fy[sd] = Math.max(0.02, f.pos.y - zwGround(zw, f.pos.x, f.pos.z));
        A.u[sd] = [A.ang[sd + 'hipRoll'], A.ang[sd + 'hipPitch'], A.ang[sd + 'knee']];
      }
      S1.p0 = Object.assign({}, A.prints[S1.lead]);
    } /* off its knees: from here its feet are set where they lie and the legs reach them */
    const mid = { x: (A.prints.L.x + A.prints.R.x) / 2, z: (A.prints.L.z + A.prints.R.z) / 2 };
    root = {
      x: A.x + (mid.x - A.x) * up,
      y: A.kneelY + (zwGround(zw, A.x, A.z) + A.h - A.kneelY) * up,
      z: A.z + (mid.z - A.z) * up,
    };
    legs(root);
  }
  // its hands on the body's chest, either side of the middle; tearing, they pull back toward it
  const fe = g.s.ents[S1.food],
    fm = fe && zOf(g, fe);
  if (hands > 0 && fm) {
    const ch = fm.links[13],
      top = ch.pos.y + zwDown(ch, ch.q);
    for (const sd of ['L', 'R']) {
      const sx = sd === 'L' ? 1 : -1,
        lx = C.fm.cos(A.yaw) * sx,
        lz = -C.fm.sin(A.yaw) * sx,
        back = (0.04 + 0.08 * pull) / MS,
        T = {
          x: ch.pos.x + lx * (0.13 / MS) - fx * back,
          y: top + L[ZWARM[sd][2]].hx,
          z: ch.pos.z + lz * (0.13 / MS) - fz * back,
        };
      if (!S1.aU[sd]) S1.aU[sd] = [ang[sd + 'armAb'] || 0, -0.9, -0.6];
      const u = S1.aU[sd];
      zsArmIK(m, ang, sd, T, zw.welds, u);
      for (const n of ['armAb', 'armSwing', 'elbow'])
        ang[sd + n] = A.keep[sd + n] + (ang[sd + n] - A.keep[sd + n]) * hands;
    }
  }
  zsApply(g, m, root, rq, ang, first);
  if (S1.ph === 'rise' && S1.t >= E.rise.reduce((a, b) => a + b, 0)) zsStood(g, e, m);
}

function zsBeginWork(g, e, m) {
  const sc = e.scene,
    fx = C.fm.sin(sc.yaw),
    fz = C.fm.cos(sc.yaw),
    hx = (m.geom.hipX || 0.45) * 0.95,
    x = sc.x / MS,
    z = sc.z / MS;
  if (!m._stand) return false;
  const pe = g.s.ents.find(
    (q) => q.t === 'pump' && q.b != null && Math.hypot(px(g, q.b) - sc.pump[0], pz(g, q.b) - sc.pump[1]) < 0.3,
  );
  if (!pe) return false;
  const prints = {};
  for (const sd of ['L', 'R']) {
    const sx = sd === 'L' ? 1 : -1;
    prints[sd] = { x: x + fz * sx * hx, z: z - fx * sx * hx, yaw: sc.yaw };
  }
  const want = {};
  for (const sd of ['L', 'R']) want[sd] = new Set(ZWLEG[sd]);
  m._zwA = {
    x,
    z,
    h: m._stand.h,
    yaw: sc.yaw,
    t: 0,
    prints,
    u: { L: [0, -0.2, 0.3], R: [0, -0.2, 0.3] },
    fy: { L: 0.02, R: 0.02 },
    keep: Object.assign({}, m._stand.keep),
    want,
    root: null,
    rq: null,
    from: null,
    bt: 0,
    bT: 0,
    ph: 0,
    scene: {
      k: 'work',
      ph: 'work',
      t: 0,
      own: [pe.b],
      pump: sc.pump,
      know: e.know,
      stir: null,
      aU: { L: null, R: null },
      tw: 0,
      sit: 0,
      n: 0,
      rt: 0,
      cur: null,
    },
  };
  m.zwA = 1;
  m.frozen = 1;
  for (const b of m.links) {
    b.frozen = 1;
    b._zm = m;
  }
  e.zsN = (e.zsN | 0) + 1;
  zsStep(g, e, m, 1);
  return true;
}
function zsWorkStep(g, e, m, first) {
  const zw = g.s.zw,
    A = m._zwA,
    S1 = A.scene,
    W = ZS.work,
    dt = first ? 0 : DT,
    o = op(g),
    fx = C.fm.sin(A.yaw),
    fz = C.fm.cos(A.yaw),
    rx = -C.fm.cos(A.yaw), // its right
    rz = C.fm.sin(A.yaw);
  if (S1.ph === 'work') {
    if (e.noticed) {
      S1.ph = 'out';
      S1.t = 0;
      S1.from = { tw: S1.tw, hand: S1.hand, w: S1.w || 0, bow: S1.bow || 0 };
    } else if (e.know && e.know !== S1.know) {
      S1.know = e.know;
      S1.stir = { t: 0, x: e.know[0], z: e.know[1] };
    }
  }
  // where the holster on the pump's side is, and where a car's filler would be, in its own units
  const P = S1.pump,
    px0 = P[0] / MS,
    pz0 = P[1] / MS,
    dxp = A.x - px0,
    dzp = A.z - pz0,
    dl = Math.hypot(dxp, dzp) || 1,
    gy = zwGround(zw, A.x, A.z),
    hol = {
      x: px0 + (dxp / dl) * (W.holster[0] / MS) + fx * (W.holster[2] / MS),
      y: gy + W.holster[1] / MS,
      z: pz0 + (dzp / dl) * (W.holster[0] / MS) + fz * (W.holster[2] / MS),
    },
    n = S1.n,
    v = (k) => zsVary(e.id, n, k),
    fil = {
      x: A.x + rx * (W.filler[0] / MS) + fx * ((W.filler[2] + 0.1 * (v(3) - 0.5)) / MS),
      y: gy + (W.filler[1] + 0.12 * (v(4) - 0.5)) / MS,
      z: A.z + rz * (W.filler[0] / MS) + fz * ((W.filler[2] + 0.1 * (v(3) - 0.5)) / MS),
    };
  const T = W.times.map((t, i) => (i === 3 ? t * (0.6 + 0.9 * v(5)) : i === 7 ? t * (0.4 + 1.6 * v(6)) : t)),
    TT = T.reduce((a, b) => a + b, 0),
    lerp = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k });
  let tw = 0,
    hand = null,
    w = 0,
    bow = 0;
  if (S1.ph === 'work') {
    if (!S1.stir) S1.rt += dt; /* listening, it stops where it is */
    if (S1.rt >= TT) {
      S1.rt -= TT;
      S1.n++;
    }
    const t = S1.rt,
      c = [0];
    for (const x of T) c.push(c[c.length - 1] + x);
    const seg = c.findIndex((x, i) => i > 0 && t < x) - 1,
      k = zsSm((t - c[seg]) / T[seg]),
      hang = { x: hol.x * 0.0 + A.x, y: gy + 0.7 / MS, z: A.z }; /* where the hand starts from, hanging */
    const [tp, tc] = W.twist;
    if (seg === 0) {
      tw = tp * k;
      w = k;
      hand = hol;
    } else if (seg === 1) {
      tw = tp;
      w = 1;
      hand = {
        x: hol.x,
        y: hol.y - (0.03 / MS) * C.fm.sin(C.fm.PI * k),
        z: hol.z,
      }; /* its fingers close on the nozzle that is not there */
    } else if (seg === 2) {
      tw = tp + (tc - tp) * k;
      w = 1;
      hand = lerp(hol, fil, k);
      hand.y += (0.1 / MS) * C.fm.sin(C.fm.PI * k);
    } else if (seg === 3) {
      tw = tc;
      w = 1;
      bow = 0.08;
      const jab =
        v(7) < 0.35 && k > 0.2 && k < 0.45
          ? C.fm.sin(((k - 0.2) / 0.25) * C.fm.TAU)
          : 0; /* now and then it jabs at the filler again */
      hand = {
        x: fil.x - fx * (0.05 / MS) * jab,
        y: fil.y + (0.01 / MS) * C.fm.sin(t * 7),
        z: fil.z - fz * (0.05 / MS) * jab,
      };
    } else if (seg === 4) {
      tw = tc + (tp - tc) * k;
      w = 1;
      hand = lerp(fil, hol, k);
      hand.y += (0.1 / MS) * C.fm.sin(C.fm.PI * k);
    } else if (seg === 5) {
      tw = tp;
      w = 1;
      const miss = v(8) < 0.3 ? C.fm.sin(C.fm.PI * k) : 0; /* now and then it misses the holster and puts it up again */
      hand = { x: hol.x, y: hol.y + (0.08 / MS) * miss, z: hol.z };
    } else if (seg === 6) {
      tw = tp * (1 - k);
      w = 1 - k;
      hand = hol;
    } else {
      tw = 0;
      w = 0;
      void hang;
    }
    if (S1.stir) {
      const R = S1.stir;
      R.t += dt;
      const kk = R.t < 0.5 ? zsSm(R.t / 0.5) : R.t < 2.3 ? 1 : 1 - zsSm((R.t - 2.3) / 1.0);
      tw += (zsTurnTo(A, R.x, R.z) - tw) * kk;
      if (R.t > 3.3) S1.stir = null;
    }
  } else {
    // it has noticed him: it stops dead with its hand where it was, then its head comes round and the arm drops, and it walks
    const [o0, o1, o2] = W.out,
      t = S1.t,
      F0 = S1.from,
      tt = o ? zsTurnTo(A, px(g, o.b), pz(g, o.b)) : 0,
      k = zsSm((t - o0) / o1);
    hand = F0.hand;
    w = t < o0 ? F0.w : F0.w * (1 - k);
    tw = t < o0 ? F0.tw : F0.tw + (tt * 0.8 - F0.tw) * k;
    bow = F0.bow * (1 - k);
  }
  S1.tw = tw;
  S1.hand = hand;
  S1.w = w;
  S1.bow = bow;
  // standing on its two feet, swaying a little as the dead do
  const id = (e.id | 0) + 1,
    ts = (g.s.steps | 0) / 60 + id * 1.7,
    sw = (0.015 / MS) * C.fm.sin((C.fm.TAU / 3.8) * ts),
    root = { x: A.x - rx * sw, y: gy + A.h, z: A.z - rz * sw },
    rq = zwQ({ x: 0, y: 1, z: 0 }, A.yaw),
    ang = Object.assign({}, A.keep);
  if (ang.waist != null) ang.waist = Math.max(-0.85, Math.min(0.85, tw));
  if (ang.waistBow != null) ang.waistBow = (A.keep.waistBow || 0) + bow;
  A.root = root;
  A.rq = rq;
  for (const sd of ['L', 'R']) {
    const Pp = A.prints[sd];
    ang[sd + 'hipYaw'] = 0;
    zwLegIK(m, ang, sd, { x: Pp.x, y: zwGround(zw, Pp.x, Pp.z) + A.fy[sd], z: Pp.z }, zw.welds);
  }
  // its left hand to the pump and across (the pump is on its left), the right hanging
  if (w > 0 && hand) {
    const sd = 'L';
    if (!S1.aU[sd]) S1.aU[sd] = [ang[sd + 'armAb'] || 0, ang[sd + 'armSwing'] || 0, -0.5];
    zsArmIK(m, ang, sd, hand, zw.welds, S1.aU[sd]);
    for (const nn of ['armAb', 'armSwing', 'elbow'])
      ang[sd + nn] = A.keep[sd + nn] + (ang[sd + nn] - A.keep[sd + nn]) * w;
  }
  zsApply(g, m, root, rq, ang, first);
  if (S1.ph === 'out' && S1.t >= W.out[0] + W.out[1] + W.out[2]) zsStood(g, e, m);
}

// (version 170) ONE FACE DOWN IN THE ROAD: lying flat on its front where it fell, one arm reached out ahead past its head, the other down by its side.
// Now and then the reached-out hand drags in a little along the road and slides back. Lying with its face on the road it sees nothing (it is blind as
// any of the dead on the ground are); it hears and smells. A sound that is not his: its chest comes up off the road on its hands, its head turned toward
// the sound a while, and it lies back down. Once it has noticed him it gets up the way a person gets up off their front: hands come in under its
// shoulders, it pushes up and draws its knees in under it onto all fours, kneels up, brings one foot forward and stands (the eater's last two moves).
// A hit or touch while it lies hands it to physics, limp.
ZS.prone = {
  tilt: 1.52, // rad its pelvis is pitched forward lying flat (a half turn would be straight; its front is not quite flat to the road)
  knee: 0.08,
  arch: -0.26, // rad its trunk arches back as its chest comes up off the road (its waist bends back no more than 0.3)
  reach: [0.45, 0.4], // m: its reached-out hand ahead of its chest and out to the side (its arm raised out sideways past its head: it swings forward no more than 75 degrees)
  side: [-0.38, 0.3], // m: its other hand behind its chest (by its hip) and out
  drag: [7, 0.16, 1.4], // s between drags (about), m dragged in, s for one drag in and back
  stir: [0.6, 2.2, 1.2], // s: coming up on its hands to a sound, holding, lying back down
  // getting up once it has noticed him
  rise: [0.3, 0.7, 1.1, 0.8], // s: it stops; hands in under its shoulders and chest up; push up onto all fours; kneel up (then the eater's foot forward and stand)
  four: { tilt: 1.15, bow: 0.15, knee: 1.55 }, // on all fours: pelvis pitched, trunk near level, shins flat behind
  kneel: { tilt: 0, bow: 0.45, knee: 1.5 }, // kneeling up: as the eater is when it starts to get up
  hands: [0.22, 0.2], // m: where its hands are planted to push up, ahead of its chest and out to each side
};
function zsBeginProne(g, e, m) {
  const sc = e.scene,
    fx = C.fm.sin(sc.yaw),
    fz = C.fm.cos(sc.yaw),
    hx = (m.geom.hipX || 0.45) * 0.95,
    x = sc.x / MS,
    z = sc.z / MS;
  if (!m._stand) return false;
  const prints = {};
  for (const sd of ['L', 'R']) {
    const sx = sd === 'L' ? 1 : -1;
    prints[sd] = { x: x + fz * sx * hx, z: z - fx * sx * hx, yaw: sc.yaw };
  }
  const want = {};
  for (const sd of ['L', 'R']) want[sd] = new Set(ZWLEG[sd]);
  m._zwA = {
    x,
    z,
    h: m._stand.h,
    yaw: sc.yaw,
    t: 0,
    prints,
    u: { L: [0, -0.3, 1.8], R: [0, -0.3, 1.8] },
    fy: { L: 0.02, R: 0.02 },
    keep: Object.assign({}, m._stand.keep),
    want,
    root: null,
    rq: null,
    from: null,
    bt: 0,
    bT: 0,
    ph: 0,
    scene: {
      k: 'prone',
      ph: 'lie',
      t: 0,
      own: [],
      know: e.know,
      stir: null,
      aU: { L: null, R: null },
      tw: 0,
      sit: 1,
      cur: null,
    },
  };
  m.zwA = 1;
  m.frozen = 1;
  for (const b of m.links) {
    b.frozen = 1;
    b._zm = m;
  }
  e.zsN = (e.zsN | 0) + 1;
  zsStep(g, e, m, 1);
  return true;
}
// a lying or kneeling pose's root: set so its lowest part (its arms left out: they reach for the road themselves) rests on the road
function zsOnGround(m, zw, root, rq, ang) {
  const L = m.links,
    arms = new Set(ZWARM.L.concat(ZWARM.R)),
    out = zwFK(m, root, rq, ang, [], null, zw.welds);
  let low = 1e9;
  for (let i = 0; i < L.length; i++) {
    if (arms.has(i) || !out[i]) continue;
    low = Math.min(low, out[i].p.y - zwDown(L[i], out[i].q) - zwGround(zw, out[i].p.x, out[i].p.z));
  }
  return { x: root.x, y: root.y - low + 0.005 / MS, z: root.z };
}
function zsProneStep(g, e, m, first) {
  const zw = g.s.zw,
    A = m._zwA,
    S1 = A.scene,
    P = ZS.prone,
    dt = first ? 0 : DT,
    o = op(g),
    fx = C.fm.sin(A.yaw),
    fz = C.fm.cos(A.yaw),
    lxOf = (sd) => (sd === 'L' ? 1 : -1);
  if (S1.ph === 'lie') {
    e.downT = g.s.steps | 0; /* its face on the road: it sees nothing (wind-scent.js zSight) */
    if (e.noticed) {
      S1.ph = 'rise';
      S1.t = 0;
      S1.from = Object.assign({}, S1.cur || { bow: 0, tw: 0, prop: 0 });
    } else if (e.know && e.know !== S1.know) {
      S1.know = e.know;
      S1.stir = { t: 0, x: e.know[0], z: e.know[1] };
    }
  }
  // the poses it moves between: lying flat, on all fours, kneeling up; each a pelvis pitch, a trunk bow and a knee bend, the thigh set from the pelvis
  const lie = { tilt: P.tilt, bow: 0, knee: P.knee },
    lerpP = (a, b, k) => ({
      tilt: a.tilt + (b.tilt - a.tilt) * k,
      bow: a.bow + (b.bow - a.bow) * k,
      knee: a.knee + (b.knee - a.knee) * k,
    });
  let pose = lie,
    tw = 0,
    prop = 0, // 0 its hands where they lie, 1 in under its shoulders
    hands = 1, // 0 its arms hang as it stood
    drag = 0;
  if (S1.ph === 'lie') {
    // now and then the reached-out hand drags in along the road and slides back out
    const id = (e.id | 0) + 1,
      ts = (g.s.steps | 0) / 60 + id * 2.3,
      n = Math.floor(ts / P.drag[0]),
      ph = ts - n * P.drag[0],
      at = P.drag[0] * 0.6 * zsVary(e.id, n, 1);
    if (ph > at && ph < at + P.drag[2])
      drag = C.fm.sin((C.fm.PI * (ph - at)) / P.drag[2]) * (0.5 + 0.5 * zsVary(e.id, n, 2));
    if (S1.stir) {
      const R = S1.stir,
        [a, b, c] = P.stir;
      R.t += dt;
      const k = R.t < a ? zsSm(R.t / a) : R.t < a + b ? 1 : 1 - zsSm((R.t - a - b) / c);
      pose = { tilt: P.tilt, bow: P.arch * k, knee: P.knee };
      tw = zsTurnTo(A, R.x, R.z) * k;
      prop = k;
      drag *= 1 - k;
      if (R.t > a + b + c) S1.stir = null;
    }
  } else {
    const [t0, t1, t2, t3] = P.rise,
      t = S1.t,
      F0 = S1.from,
      tt = o ? zsTurnTo(A, px(g, o.b), pz(g, o.b)) : 0;
    pose = { tilt: P.tilt, bow: F0.bow, knee: P.knee };
    tw = F0.tw;
    prop = F0.prop;
    if (t > t0) {
      // hands in under its shoulders, its chest coming up off the road, its head toward him
      const k = zsSm((t - t0) / t1);
      pose = { tilt: P.tilt, bow: F0.bow + (P.arch - F0.bow) * k, knee: P.knee };
      tw = F0.tw + (tt * 0.5 - F0.tw) * k;
      prop = F0.prop + (1 - F0.prop) * k;
    }
    if (t > t0 + t1) {
      // it pushes up and draws its knees in under it, onto all fours
      const k = zsSm((t - t0 - t1) / t2);
      pose = lerpP({ tilt: P.tilt, bow: P.arch, knee: P.knee }, P.four, k);
      tw = tt * 0.5;
      prop = 1;
    }
    if (t > t0 + t1 + t2) {
      // it kneels up, its hands coming off the road
      const k = zsSm((t - t0 - t1 - t2) / t3);
      pose = lerpP(P.four, P.kneel, k);
      tw = tt * (0.5 + 0.2 * k);
      hands = 1 - k;
    }
  }
  S1.cur = { bow: pose.bow, tw, prop };
  S1.tw = tw;
  const ang = Object.assign({}, A.keep);
  if (ang.waistBow != null) ang.waistBow = Math.max(-0.28, Math.min(1.55, pose.bow));
  if (ang.waist != null) ang.waist = Math.max(-0.85, Math.min(0.85, tw));
  const rq = zwQM(zwQ({ x: 0, y: 1, z: 0 }, A.yaw), zwQ({ x: 1, y: 0, z: 0 }, pose.tilt));
  // its feet: the way that lies flattest behind it, found once for lying and once for kneeling
  const legsSet = (ank) => {
    for (const sd of ['L', 'R']) {
      ang[sd + 'hipYaw'] = 0;
      ang[sd + 'hipRoll'] = 0;
      ang[sd + 'hipPitch'] = 0;
      ang[sd + 'knee'] = pose.knee;
      ang[sd + 'anklePitch'] = ank;
      ang[sd + 'ankleRoll'] = 0;
    }
  };
  // the thigh: flat behind it lying, upright on all fours and kneeling; between, as far as the knee has bent
  const thighK = Math.max(0, Math.min(1, (pose.knee - P.knee) / (P.four.knee - P.knee)));
  const flatAnk = (tl) => {
    let best = -1e9,
      pick = 0;
    for (const ank of [-1.4, 0, 1.4]) {
      legsSet(ank);
      for (const sd of ['L', 'R']) ang[sd + 'hipPitch'] = Math.max(-1.23, -tl * thighK);
      const out = zwFK(m, { x: A.x, y: 50, z: A.z }, rq, ang, [], null, zw.welds),
        lo =
          Math.min(...[6, 12].map((i) => out[i].p.y - zwDown(m.links[i], out[i].q))) -
          Math.min(out[0].p.y, out[13].p.y);
      if (lo > best) {
        best = lo;
        pick = ank;
      }
    }
    return pick;
  };
  if (A.pAnk == null) A.pAnk = flatAnk(pose.tilt);
  legsSet(A.pAnk);
  for (const sd of ['L', 'R']) ang[sd + 'hipPitch'] = Math.max(-1.23, -pose.tilt * thighK);
  if (A.kAnk == null && thighK > 0.5) A.kAnk = A.pAnk;
  const root = zsOnGround(m, zw, { x: A.x, y: zwGround(zw, A.x, A.z) + 3 / MS, z: A.z }, rq, ang);
  A.root = root;
  A.rq = rq;
  // its hands on the road: one reached out ahead and one by its side, or in under its shoulders to push
  if (hands > 0) {
    const out = zwFK(m, root, rq, ang, [], null, zw.welds),
      ch = out[13].p,
      gy = zwGround(zw, ch.x, ch.z);
    for (const sd of ['L', 'R']) {
      const sx = lxOf(sd),
        lx = C.fm.cos(A.yaw) * sx,
        lz = -C.fm.sin(A.yaw) * sx,
        rest = sd === 'L' ? [P.reach[0] - P.drag[1] * drag, P.reach[1]] : P.side,
        f = rest[0] + (P.hands[0] - rest[0]) * prop,
        s = rest[1] + (P.hands[1] - rest[1]) * prop,
        T = {
          x: ch.x + fx * (f / MS) + lx * (s / MS),
          y: gy + m.links[ZWARM[sd][2]].hx + (0.05 / MS) * C.fm.sin(C.fm.PI * prop) * (S1.ph === 'rise' ? 1 : 0),
          z: ch.z + fz * (f / MS) + lz * (s / MS),
        };
      if (S1.ph === 'rise' && S1.t > P.rise[0] + P.rise[1]) {
        if (!S1.plant) S1.plant = {};
        if (!S1.plant[sd]) S1.plant[sd] = { x: T.x, y: T.y, z: T.z };
        Object.assign(T, S1.plant[sd]); /* planted: its hands stay where they pushed from */
      }
      if (!S1.aU[sd]) S1.aU[sd] = sd === 'L' ? [2.2, -0.3, -0.3] : [-0.3, 0.3, -0.2];
      zsArmIK(m, ang, sd, T, zw.welds, S1.aU[sd]);
      for (const nn of ['armAb', 'armSwing', 'elbow'])
        ang[sd + nn] = A.keep[sd + nn] + (ang[sd + nn] - A.keep[sd + nn]) * hands;
    }
  }
  zsApply(g, m, root, rq, ang, first);
  // knelt up: from here it gets up as the eater does, one foot forward and up
  if (S1.ph === 'rise' && S1.t >= P.rise.reduce((a, b) => a + b, 0)) {
    const E = ZS.eat;
    A.kAnk = A.pAnk;
    A.kneelY = root.y;
    S1.k = 'eat';
    S1.food = null;
    S1.t = E.rise[0] + E.rise[1] - DT;
    S1.from = { tilt: 0, bow: P.kneel.bow, tw, pull: 0 };
    S1.lead = e.id & 1 ? 'R' : 'L';
    S1.p0 = Object.assign({}, A.prints[S1.lead]);
    S1.aU = { L: null, R: null };
  }
}

// (version 175) PAWING AT A DOOR: one stands at a shipping container's shut doors, leaning in, its forehead near the steel, clawing at them: a hand
// raised and laid on the door, dragged slowly down it, lifted and laid on again higher, the two hands out of step; now and then it draws both back and
// beats on the doors. A sound that is not his: it stops, its head turns toward it a while, and it goes back to the doors. Once it has noticed him: it
// stops dead, its hands slide off the doors and its head comes round, and it turns and walks. A hit or touch hands it to physics.
ZS.door = {
  stand: 0.36, // m from the doors to where it stands (its arm swings forward no more than 75 degrees, so it stands close)
  lean: 0.3, // rad its trunk leans in at the waist
  top: [1.48, 1.32], // m: how high a hand is laid on the doors (highest, lowest of the two)
  low: 1.02, // m: how far down a hand drags
  apart: 0.17, // m each hand from its middle, across the doors
  claw: [2.4, 0.22], // s for one claw of one hand (about), and the part of it spent lifting the hand back up
  beat: [5, 0.5, 0.14], // claws between beatings (about), s one beating takes, m both hands draw back before they strike
  out: [0.3, 0.6, 0.4], // s noticing him: it stops dead, its hands come off the doors and its head comes round, it steps off
};
function zsBeginDoor(g, e, m) {
  const sc = e.scene,
    fx = C.fm.sin(sc.yaw),
    fz = C.fm.cos(sc.yaw),
    hx = (m.geom.hipX || 0.45) * 0.95,
    x = sc.x / MS,
    z = sc.z / MS;
  if (!m._stand) return false;
  const prints = {};
  for (const sd of ['L', 'R']) {
    const sx = sd === 'L' ? 1 : -1;
    prints[sd] = { x: x + fz * sx * hx, z: z - fx * sx * hx, yaw: sc.yaw };
  }
  const want = {};
  for (const sd of ['L', 'R']) want[sd] = new Set(ZWLEG[sd]);
  m._zwA = {
    x,
    z,
    h: m._stand.h,
    yaw: sc.yaw,
    t: 0,
    prints,
    u: { L: [0, -0.2, 0.3], R: [0, -0.2, 0.3] },
    fy: { L: 0.02, R: 0.02 },
    keep: Object.assign({}, m._stand.keep),
    want,
    root: null,
    rq: null,
    from: null,
    bt: 0,
    bT: 0,
    ph: 0,
    scene: {
      k: 'door',
      ph: 'paw',
      t: 0,
      own: [], // the container, found on its first step
      face: sc.face,
      know: e.know,
      stir: null,
      aU: { L: null, R: null },
      tw: 0,
      sit: 0,
      rt: 0,
      cur: null,
    },
  };
  m.zwA = 1;
  m.frozen = 1;
  for (const b of m.links) {
    b.frozen = 1;
    b._zm = m;
  }
  e.zsN = (e.zsN | 0) + 1;
  zsStep(g, e, m, 1);
  return true;
}
function zsDoorStep(g, e, m, first) {
  const zw = g.s.zw,
    A = m._zwA,
    S1 = A.scene,
    D = ZS.door,
    dt = first ? 0 : DT,
    o = op(g),
    [fx0, fz0, nx, nz] = S1.face,
    lx = -nz, // across the doors (to its left, facing them)
    lz = nx;
  if (!S1.own.length) {
    const ce = g.s.ents.find(
      (q) =>
        q.t === 'cont' &&
        q.b != null &&
        Math.hypot(px(g, q.b) - (fx0 - nx * YC.cont.hx), pz(g, q.b) - (fz0 - nz * YC.cont.hx)) < 0.3,
    );
    if (ce) S1.own.push(ce.b);
  }
  if (S1.ph === 'paw') {
    if (e.noticed) {
      S1.ph = 'out';
      S1.t = 0;
      S1.from = { tw: S1.tw, hands: S1.hands, bow: S1.bow };
    } else if (e.know && e.know !== S1.know) {
      S1.know = e.know;
      S1.stir = { t: 0, x: e.know[0], z: e.know[1] };
    }
  }
  const gy = zwGround(zw, A.x, A.z),
    lat = (A.x * MS - fx0) * lx + (A.z * MS - fz0) * lz, // where it stands across the doors
    onDoor = (s0, h, off, s = s0 + lat) => ({
      x: fx0 / MS + lx * (s / MS) + nx * (off / MS),
      y: gy + h / MS,
      z: fz0 / MS + lz * (s / MS) + nz * (off / MS),
    });
  let tw = 0,
    bow = D.lean,
    hands = null,
    w = 1;
  if (S1.ph === 'paw') {
    if (!S1.stir) S1.rt += dt; /* listening, its hands stop where they are */
    const id = (e.id | 0) + 1,
      t = S1.rt + id * 0.9,
      fh = m.links[ZWARM.L[2]].hx * MS + 0.01;
    hands = {};
    // the beating: every few claws both hands draw back off the doors and strike them
    const P0 = D.claw[0],
      nB = Math.floor(t / (P0 * D.beat[0])),
      tb = t - nB * P0 * D.beat[0],
      bAt = P0 * D.beat[0] * (0.3 + 0.4 * zsVary(e.id, nB, 9)),
      beat = tb > bAt && tb < bAt + D.beat[1] ? (tb - bAt) / D.beat[1] : -1;
    for (const sd of ['L', 'R']) {
      const sx = sd === 'L' ? 1 : -1,
        tt = t + (sd === 'L' ? 0 : P0 * 0.5),
        n = Math.floor(tt / P0),
        P = P0 * (0.8 + 0.4 * zsVary(e.id, n, sd === 'L' ? 1 : 2)),
        ph = Math.min(1, (tt - n * P0) / P),
        top = D.top[1] + (D.top[0] - D.top[1]) * zsVary(e.id, n, sd === 'L' ? 3 : 4),
        s = sx * D.apart + 0.06 * (zsVary(e.id, n, sd === 'L' ? 5 : 6) - 0.5),
        lift = D.claw[1];
      let h, off;
      if (ph < lift) {
        // lifted off the doors and laid on again higher up
        const k = zsSm(ph / lift);
        h = D.low + (top - D.low) * k;
        off = fh + 0.07 * C.fm.sin(C.fm.PI * k);
      } else {
        // dragged down the doors, fingers pressed to the steel, slower at first
        const k = (ph - lift) / (1 - lift);
        h = top + (D.low - top) * k * k * (3 - 2 * k) * 0.5 + (D.low - top) * 0.5 * k;
        off = fh;
      }
      if (beat >= 0) {
        // drawn back, then struck flat on the doors
        const k = beat < 0.6 ? zsSm(beat / 0.6) : 1 - zsSm((beat - 0.6) / 0.15);
        h = (h + (D.top[1] - 0.05)) / 2;
        off = fh + D.beat[2] * Math.max(0, k);
      }
      hands[sd] = onDoor(s, h, off);
    }
    bow = D.lean + 0.04 * C.fm.sin(t * 1.3);
    tw = 0.06 * C.fm.sin(t * 0.7);
    if (S1.stir) {
      const R = S1.stir;
      R.t += dt;
      const k = R.t < 0.5 ? zsSm(R.t / 0.5) : R.t < 2.5 ? 1 : 1 - zsSm((R.t - 2.5) / 1.0);
      tw += (zsTurnTo(A, R.x, R.z) - tw) * k;
      bow += (0.05 - bow) * k;
      if (R.t > 3.5) S1.stir = null;
    }
  } else {
    // it has noticed him: it stops dead, its hands slide down off the doors as its head comes round, and it walks
    const [o0, o1] = D.out,
      t = S1.t,
      F0 = S1.from,
      tt = o ? zsTurnTo(A, px(g, o.b), pz(g, o.b)) : 0,
      k = zsSm((t - o0) / o1);
    hands = F0.hands;
    w = t < o0 ? 1 : 1 - k;
    tw = t < o0 ? F0.tw : F0.tw + (tt * 0.8 - F0.tw) * k;
    bow = F0.bow * (1 - k) + (A.keep.waistBow || 0) * 0;
  }
  S1.tw = tw;
  S1.hands = hands;
  S1.bow = bow;
  const id = (e.id | 0) + 1,
    sw = (0.012 / MS) * C.fm.sin((C.fm.TAU / 3.1) * ((g.s.steps | 0) / 60 + id)),
    root = { x: A.x + lx * sw, y: gy + A.h - (0.02 / MS) * (bow / D.lean), z: A.z + lz * sw },
    rq = zwQ({ x: 0, y: 1, z: 0 }, A.yaw),
    ang = Object.assign({}, A.keep);
  if (ang.waist != null) ang.waist = Math.max(-0.85, Math.min(0.85, tw));
  if (ang.waistBow != null) ang.waistBow = (A.keep.waistBow || 0) + bow;
  A.root = root;
  A.rq = rq;
  for (const sd of ['L', 'R']) {
    const Pp = A.prints[sd];
    ang[sd + 'hipYaw'] = 0;
    zwLegIK(m, ang, sd, { x: Pp.x, y: zwGround(zw, Pp.x, Pp.z) + A.fy[sd], z: Pp.z }, zw.welds);
  }
  if (w > 0 && hands)
    for (const sd of ['L', 'R']) {
      if (!S1.aU[sd]) S1.aU[sd] = zsArmSeed(m, ang, sd, hands[sd], zw.welds);
      zsArmIK(m, ang, sd, hands[sd], zw.welds, S1.aU[sd]);
      for (const nn of ['armAb', 'armSwing', 'elbow'])
        ang[sd + nn] = A.keep[sd + nn] + (ang[sd + nn] - A.keep[sd + nn]) * w;
    }
  zsApply(g, m, root, rq, ang, first);
  if (S1.ph === 'out' && S1.t >= D.out[0] + D.out[1] + D.out[2]) zsStood(g, e, m);
}

// (version 176) THE CASHIER: one of the dead still behind the kiosk's counter, stooped under the low ceiling (1.68 m, lower than it stands), its left
// hand leaning on the counter. Round after round it serves no one: its right hand takes up something that is not there from the counter, passes it over
// the till, puts it down, presses the till's keys, comes back to the counter's edge, and it waits, looking at the doorway, its head nodding. Each round a
// little different. A sound that is not his: it stops and its head turns toward it a while. Once it has noticed him: it stops dead, its hands come off
// the counter, its head comes round, and it walks (round the counter, or into it: then physics). A hit or touch hands it to physics.
// The counter and the till are real bodies: a counter 1.0 m long, 0.5 m deep, its top at 0.92 m, 60 kg; a till 0.36 x 0.14 x 0.32 m, 7 kg, on it.
ZS.till = {
  ahead: 0.6, // m from where it stands to the counter's middle (its knees clear of it)
  ctr: { hx: 0.5, hy: 0.46, hz: 0.25, kg: 60, col: [0.36, 0.27, 0.2] },
  reg: { hx: 0.18, hy: 0.07, hz: 0.16, kg: 7, col: [0.16, 0.16, 0.17], at: -0.27 }, // at: m along the counter to its right
  stoop: 0.5, // rad its trunk is bowed, under the ceiling
  sink: 0.05, // m its hips are lower than standing, knees a little bent
  times: [0.8, 0.35, 1.2, 0.35, 0.6, 1.1, 0.6, 2.6], // s: reach, take up, pass over the till, put down, to the keys, press, back to the edge, wait
  out: [0.3, 0.6, 0.4],
};
function zsTillBuild(g, ent, sc) {
  const w = g.w,
    T = ZS.till,
    fx = C.fm.sin(sc.yaw),
    fz = C.fm.cos(sc.yaw),
    q = yawQ(fx, fz),
    lx = C.fm.cos(sc.yaw),
    lz = -C.fm.sin(sc.yaw),
    [cx, cz] = sc.counter,
    e = ent({ t: 'counter', st: ST.OK, col: T.ctr.col, parts: [] });
  const c = w.addBox(cx, T.ctr.hy, cz, T.ctr.hx, T.ctr.hy, T.ctr.hz, T.ctr.kg, {
    kind: K.CRATE,
    friction: 0.6,
    restitution: 0.05,
    angDamp: 0.2,
    q,
  });
  w.I[c * NI + IO.OW] = e.id;
  e.b = c;
  e.parts.push(c);
  const r = w.addBox(
    cx - lx * T.reg.at,
    2 * T.ctr.hy + T.reg.hy,
    cz - lz * T.reg.at,
    T.reg.hx,
    T.reg.hy,
    T.reg.hz,
    T.reg.kg,
    {
      kind: K.CRATE,
      friction: 0.6,
      restitution: 0.05,
      angDamp: 0.2,
      q,
    },
  );
  const re = ent({ t: 'till', st: ST.OK, col: T.reg.col, b: r });
  w.I[r * NI + IO.OW] = re.id;
  e.parts.push(r);
  for (const b of e.parts) w.I[b * NI + IO.FL] |= FL.F_SLEEP;
  return e;
}
function zsBeginTill(g, e, m) {
  const sc = e.scene,
    fx = C.fm.sin(sc.yaw),
    fz = C.fm.cos(sc.yaw),
    hx = (m.geom.hipX || 0.45) * 0.95,
    x = sc.x / MS,
    z = sc.z / MS,
    ce = g.s.ents[sc.ce];
  if (!m._stand || !ce) return false;
  const prints = {};
  for (const sd of ['L', 'R']) {
    const sx = sd === 'L' ? 1 : -1;
    prints[sd] = { x: x + fz * sx * hx, z: z - fx * sx * hx, yaw: sc.yaw };
  }
  const want = {};
  for (const sd of ['L', 'R']) want[sd] = new Set(ZWLEG[sd]);
  m._zwA = {
    x,
    z,
    h: m._stand.h,
    yaw: sc.yaw,
    t: 0,
    prints,
    u: { L: [0, -0.2, 0.3], R: [0, -0.2, 0.3] },
    fy: { L: 0.02, R: 0.02 },
    keep: Object.assign({}, m._stand.keep),
    want,
    root: null,
    rq: null,
    from: null,
    bt: 0,
    bT: 0,
    ph: 0,
    scene: {
      k: sc.k,
      ph: 'serve',
      t: 0,
      own: ce.parts.slice(),
      counter: sc.counter,
      know: e.know,
      stir: null,
      aU: { L: null, R: null },
      tw: 0,
      sit: 0,
      n: 0,
      rt: 0,
      cur: null,
    },
  };
  m.zwA = 1;
  m.frozen = 1;
  for (const b of m.links) {
    b.frozen = 1;
    b._zm = m;
  }
  e.zsN = (e.zsN | 0) + 1;
  zsStep(g, e, m, 1);
  return true;
}
function zsTillStep(g, e, m, first) {
  const zw = g.s.zw,
    A = m._zwA,
    S1 = A.scene,
    T = S1.k === 'bench' ? ZS.bench : ZS.till,
    dt = first ? 0 : DT,
    o = op(g),
    fx = C.fm.sin(A.yaw),
    fz = C.fm.cos(A.yaw),
    lx = C.fm.cos(A.yaw), // its left
    lz = -C.fm.sin(A.yaw);
  if (S1.ph === 'serve') {
    if (e.noticed) {
      S1.ph = 'out';
      S1.t = 0;
      S1.from = { tw: S1.tw, hands: S1.hands, bow: S1.bow };
    } else if (e.know && e.know !== S1.know) {
      S1.know = e.know;
      S1.stir = { t: 0, x: e.know[0], z: e.know[1] };
    }
  }
  const gy = zwGround(zw, A.x, A.z),
    fh = Math.max(m.links[ZWARM.L[2]].hx, m.links[ZWARM.L[2]].hz) * MS + 0.015,
    top = 2 * T.ctr.hy,
    cx = S1.counter[0],
    cz = S1.counter[1],
    on = (l, f, h) => ({ x: (cx + lx * l + fx * f) / MS, y: gy + (top + fh + h) / MS, z: (cz + lz * l + fz * f) / MS }),
    n = S1.n,
    v = (k) => zsVary(e.id, n, k),
    lerp = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k });
  let tw = 0,
    bow = T.stoop,
    hands = null,
    w = 1;
  const restL = S1.k === 'bench' ? on(T.reg.at + 0.17, -0.04, 0) : on(0.36, -T.ctr.hz + 0.1, 0),
    restR = on(-0.05, -T.ctr.hz + 0.08, 0);
  if (S1.ph === 'serve' && S1.k === 'bench') {
    // (version 181) the mechanic's round: the wrench, the hammer, a reach along the bench, its head hung
    const TT0 = T.times.map((t, i) =>
        i === 6 ? t * (0.5 + 1.2 * v(1)) : i === 1 || i === 3 ? t * (0.7 + 0.6 * v(i + 1)) : t,
      ),
      TT = TT0.reduce((a, b) => a + b, 0);
    if (!S1.stir) S1.rt += dt;
    if (S1.rt >= TT) {
      S1.rt -= TT;
      S1.n++;
    }
    const t = S1.rt,
      c = [0];
    for (const x of TT0) c.push(c[c.length - 1] + x);
    const seg = Math.max(0, c.findIndex((x, i) => i > 0 && t < x) - 1),
      k = zsSm((t - c[seg]) / TT0[seg]),
      u = (t - c[seg]) / TT0[seg],
      vt = 2 * T.reg.hy,
      wa = on(T.reg.at - 0.13, -0.1, vt + 0.02), // the wrench on the work in the vise
      wb = on(T.reg.at - 0.2, -0.17, vt + 0.06), // the end of a pull
      ham = on(-0.45, 0.06, 0), // where the hammer lies
      hit = on(T.reg.at - 0.02, -0.02, vt + 0.03), // where it strikes
      far = on(-0.62, 0.14 + 0.06 * v(7), 0); // along the bench for another tool
    let R = restR;
    if (seg === 0) R = lerp(restR, wa, k);
    else if (seg === 1) {
      // short pulls on the wrench, each out and back
      const pulls = 4 + ((v(3) * 3) | 0),
        f = (u * pulls) % 1;
      R = lerp(wa, wb, f < 0.55 ? zsSm(f / 0.55) : 1 - zsSm((f - 0.55) / 0.45));
    } else if (seg === 2) {
      R = lerp(wa, ham, k);
      R.y += (0.1 / MS) * C.fm.sin(C.fm.PI * k);
    } else if (seg === 3) {
      // beating on the work: raised slowly, brought down fast
      const blows = 3 + ((v(4) * 3) | 0),
        f = (u * blows) % 1,
        up = f < 0.7 ? zsSm(f / 0.7) : f < 0.82 ? 1 - (f - 0.7) / 0.12 : 0;
      R = { x: hit.x - fx * (0.06 / MS) * up, y: hit.y + (0.3 / MS) * up, z: hit.z - fz * (0.06 / MS) * up };
      if (u < 0.12) R = lerp(ham, R, zsSm(u / 0.12));
    } else if (seg === 4) {
      R = lerp(hit, far, k);
      R.y += (0.08 / MS) * C.fm.sin(C.fm.PI * k);
    } else if (seg === 5) {
      R = lerp(far, restR, k);
      R.y += (0.06 / MS) * C.fm.sin(C.fm.PI * k);
    } else {
      // its head hung over the bench
      bow = T.stoop + 0.12 + 0.04 * C.fm.sin((t - c[6]) * 1.7);
    }
    tw = seg === 2 || seg === 4 ? -0.2 : seg === 5 ? -0.1 : 0;
    hands = { L: restL, R };
    if (S1.stir) {
      const Q = S1.stir;
      Q.t += dt;
      const kk = Q.t < 0.5 ? zsSm(Q.t / 0.5) : Q.t < 2.5 ? 1 : 1 - zsSm((Q.t - 2.5) / 1.0);
      tw += (zsTurnTo(A, Q.x, Q.z) - tw) * kk;
      bow += (T.stoop - 0.15 - bow) * kk;
      if (Q.t > 3.5) S1.stir = null;
    }
  } else if (S1.ph === 'serve') {
    const TT0 = T.times.map((t, i) => (i === 7 ? t * (0.5 + 1.2 * v(1)) : i === 5 ? t * (0.6 + 0.8 * v(2)) : t)),
      TT = TT0.reduce((a, b) => a + b, 0);
    if (!S1.stir) S1.rt += dt;
    if (S1.rt >= TT) {
      S1.rt -= TT;
      S1.n++;
    }
    const t = S1.rt,
      c = [0];
    for (const x of TT0) c.push(c[c.length - 1] + x);
    const seg = Math.max(0, c.findIndex((x, i) => i > 0 && t < x) - 1),
      k = zsSm((t - c[seg]) / TT0[seg]),
      pick = on(0.12 + 0.08 * (v(3) - 0.5), 0.02 + 0.08 * v(4), 0),
      over = on(T.reg.at + 0.1, -T.reg.hz - 0.06, 0.14),
      put = on(-0.02, 0.14 + 0.06 * v(5), 0),
      keys = on(T.reg.at, -T.reg.hz * 0.4, 2 * T.reg.hy + 0.025);
    let R = restR;
    if (seg === 0) R = lerp(restR, pick, k);
    else if (seg === 1) R = { x: pick.x, y: pick.y - (0.02 / MS) * C.fm.sin(C.fm.PI * k), z: pick.z };
    else if (seg === 2) {
      R = k < 0.5 ? lerp(pick, over, k * 2) : lerp(over, put, k * 2 - 1);
      R.y += (0.06 / MS) * C.fm.sin(C.fm.PI * k);
    } else if (seg === 3) R = { x: put.x, y: put.y + (0.02 / MS) * (1 - k), z: put.z };
    else if (seg === 4) {
      R = lerp(put, keys, k);
      R.y += (0.08 / MS) * C.fm.sin(C.fm.PI * k);
    } else if (seg === 5) {
      const taps = 3 + ((v(6) * 3) | 0),
        f = (((t - c[5]) / TT0[5]) * taps) % 1;
      R = {
        x: keys.x + lx * ((0.03 / MS) * (((((t - c[5]) / TT0[5]) * taps) | 0) % 2)),
        y: keys.y + (0.035 / MS) * Math.max(0, C.fm.sin(C.fm.PI * f * 2 - 0.3)),
        z: keys.z + lz * 0,
      };
    } else if (seg === 6) {
      R = lerp(keys, restR, k);
      R.y += (0.05 / MS) * C.fm.sin(C.fm.PI * k);
    } else {
      // waiting, looking at the doorway, its head nodding a little
      bow = T.stoop - 0.08 + 0.05 * C.fm.sin((t - c[7]) * 2.1);
    }
    tw = seg >= 0 && seg <= 3 ? -0.12 : seg <= 5 ? -0.22 : 0;
    hands = { L: restL, R };
    if (S1.stir) {
      const Q = S1.stir;
      Q.t += dt;
      const kk = Q.t < 0.5 ? zsSm(Q.t / 0.5) : Q.t < 2.5 ? 1 : 1 - zsSm((Q.t - 2.5) / 1.0);
      tw += (zsTurnTo(A, Q.x, Q.z) - tw) * kk;
      bow += (T.stoop - 0.15 - bow) * kk;
      if (Q.t > 3.5) S1.stir = null;
    }
  } else {
    const [o0, o1] = T.out,
      t = S1.t,
      F0 = S1.from,
      tt = o ? zsTurnTo(A, px(g, o.b), pz(g, o.b)) : 0,
      k = zsSm((t - o0) / o1);
    hands = F0.hands;
    w = t < o0 ? 1 : 1 - k;
    tw = t < o0 ? F0.tw : F0.tw + (tt * 0.8 - F0.tw) * k;
    bow = F0.bow;
  }
  S1.tw = tw;
  S1.hands = hands;
  S1.bow = bow;
  const root = { x: A.x, y: gy + A.h - T.sink / MS, z: A.z },
    rq = zwQ({ x: 0, y: 1, z: 0 }, A.yaw),
    ang = Object.assign({}, A.keep);
  if (ang.waist != null) ang.waist = Math.max(-0.85, Math.min(0.85, tw));
  if (ang.waistBow != null) ang.waistBow = Math.max(-0.28, Math.min(1.55, bow));
  A.root = root;
  A.rq = rq;
  for (const sd of ['L', 'R']) {
    const Pp = A.prints[sd];
    ang[sd + 'hipYaw'] = 0;
    zwLegIK(m, ang, sd, { x: Pp.x, y: zwGround(zw, Pp.x, Pp.z) + A.fy[sd], z: Pp.z }, zw.welds);
  }
  if (w > 0 && hands)
    for (const sd of ['L', 'R']) {
      if (!S1.aU[sd]) S1.aU[sd] = zsArmSeed(m, ang, sd, hands[sd], zw.welds);
      zsArmIK(m, ang, sd, hands[sd], zw.welds, S1.aU[sd]);
      for (const nn of ['armAb', 'armSwing', 'elbow'])
        ang[sd + nn] = A.keep[sd + nn] + (ang[sd + nn] - A.keep[sd + nn]) * w;
    }
  zsApply(g, m, root, rq, ang, first);
  if (S1.ph === 'out' && S1.t >= T.out[0] + T.out[1] + T.out[2]) zsStood(g, e, m);
}

// (version 181) THE MECHANIC: one of the dead still at the garage's workbench, stooped under the low roof, its left hand holding down something on the
// bench that is not there. Round after round its right hand works a wrench (short pulls, each back and forth), then takes up a hammer and beats on the
// work, then reaches along the bench for another tool and back; between rounds it stands with its head hung over the bench. Each round a little
// different. A sound that is not his: it stops, its head turns toward it a while. Once it has noticed him: it stops dead, its hands come off the bench,
// its head comes round, and it walks. A hit or touch hands it to physics. The bench is a real body: 1.4 m long, 0.55 m deep, its top at 0.9 m, 45 kg.
ZS.bench = {
  ahead: 0.6, // m from where it stands to the bench's middle (its knees clear of it)
  x: -0.2, // m across the garage (its own frame) the bench's middle stands
  ctr: { hx: 0.7, hy: 0.45, hz: 0.275, kg: 45, col: [0.3, 0.3, 0.28] },
  reg: { hx: 0.08, hy: 0.06, hz: 0.09, kg: 9, col: [0.2, 0.26, 0.32], at: 0.1 }, // at: m along the bench to its left
  stoop: 0.55,
  sink: 0.05,
  times: [0.5, 2.6, 0.6, 1.8, 0.7, 1.2, 2.0], // s: to the wrench, pulling, to the hammer, beating, reaching along, back, hanging its head
  out: [0.3, 0.6, 0.4],
};
function zsBenchBuild(g, ent, sc) {
  const w = g.w,
    T = ZS.bench,
    fx = C.fm.sin(sc.yaw),
    fz = C.fm.cos(sc.yaw),
    q = yawQ(fx, fz),
    lx = C.fm.cos(sc.yaw),
    lz = -C.fm.sin(sc.yaw),
    [cx, cz] = sc.counter,
    e = ent({ t: 'bench', st: ST.OK, col: T.ctr.col, parts: [] });
  const c = w.addBox(cx, T.ctr.hy, cz, T.ctr.hx, T.ctr.hy, T.ctr.hz, T.ctr.kg, {
    kind: K.CRATE,
    friction: 0.6,
    restitution: 0.05,
    angDamp: 0.2,
    q,
  });
  w.I[c * NI + IO.OW] = e.id;
  e.b = c;
  e.parts.push(c);
  const r = w.addBox(
    cx + lx * T.reg.at,
    2 * T.ctr.hy + T.reg.hy,
    cz + lz * T.reg.at,
    T.reg.hx,
    T.reg.hy,
    T.reg.hz,
    T.reg.kg,
    {
      kind: K.CRATE,
      friction: 0.6,
      restitution: 0.05,
      angDamp: 0.2,
      q,
    },
  );
  const re = ent({ t: 'vise', st: ST.OK, col: T.reg.col, b: r });
  w.I[r * NI + IO.OW] = re.id;
  e.parts.push(r);
  for (const b of e.parts) w.I[b * NI + IO.FL] |= FL.F_SLEEP;
  return e;
}
