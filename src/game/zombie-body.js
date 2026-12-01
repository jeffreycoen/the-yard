// game.js, part: the zombie's machine body at a person's scale, its world and contacts. The parts are joined in the order src/sources.json lists and share one scope.
// =============================== THE WALKER =================================
// The boss is coldsnap's walking machine, run by coldsnap's own code (walker.js) at its own size and its own
// step of 1/120 s. It appears here at 4/9 size by the scaling rule in coldsnap's mech spec: lengths x s, times and
// speeds x sqrt(s), masses x s^3. With s = 4/9 the square root is 2/3, so three of its steps fit one game step.
let MS = 4 / 9,
  MRS = 2 / 3,
  MSUB = 3,
  MS3 = MS * MS * MS,
  MS5 = MS3 * MS * MS,
  MIMP = MS3 * MRS;
// the same machine at a second size: the dead that walks on machine legs is coldsnap's machine at 1/4 size (1.78 m tall).
// Lengths x 1/4, times and speeds x 1/2, masses x 1/64, so four of its steps fit one game step. mscale(1) switches the
// shared conversion numbers to that size for the length of one call, mscale(0) back to the Walker's.
const ZBODY = {
  kg: 75,
  machineKg: 19960,
  hipX: 0.45,
  footHx: 0.25,
  footHz: 0.52,
  hullHx: 0.7,
  hullHz: 0.5,
  strength: 0.5,
  upper: { tHx: 0.8, tHz: 0.6, aX: 1.0, hHx: 0.32, hHy: 0.46, hHz: 0.4, kZ: 0.51, elbow: 1, aHy: 1.3, aM: 998 },
}; /* elbow: each arm in two on a real elbow hinge */ /* a person's shape: chest 0.4 m wide and 0.3 m deep (the machine's was 1.02 m by 0.575 m) with the shoulders brought in, hips 0.25 m deep, head 0.16 m wide, 0.23 m tall, 0.2 m deep, the pack close on its back; arms as the machine's at this scale */ // a person's build: 75 kg, feet 0.125 m wide and 0.26 m long, hips 0.225 m apart, joints at half the machine's strength for its weight
function mscale(z) {
  MS = z ? 0.25 : 4 / 9;
  MRS = z ? 0.5 : 2 / 3;
  MSUB = z ? 4 : 3;
  MS3 = z ? ZBODY.kg / ZBODY.machineKg : MS * MS * MS;
  MS5 = MS3 * MS * MS;
  MIMP = MS3 * MRS;
}
const Mx = G.mech;
function mechOf(g) {
  return g.s.mw ? g.s.mw.mechs[0] : null;
}
function mechEnt(g) {
  return g.s.mw ? g.s.ents[g.s.mechIdx] : null;
}
function spawnMech(g, x, z, yaw) {
  const s = g.s,
    w = g.w;
  const mw = Mx.makeWorld(HW / MS, HH / MS);
  Mx.bindField(mw);
  const mech = Mx.buildMech(mw, { x: x / MS, z: z / MS, yaw: yaw || 0, team: 2 });
  Mx.bindField(mw);
  mech.thrustersOn = true;
  mech.thrustAssist = true; // coldsnap's game always runs it with its stabilising rockets on; without them it trips several times as often
  const e = {
    t: 'mech',
    b: -1,
    st: ST.CALM,
    parts: [],
    plan: null,
    wi: 1,
    yaw: yaw || 0,
    id: s.ents.length,
    grp: 850,
    park: 0,
    act: null,
    fell: 0,
    still: 0,
    seenOp: 0,
  };
  s.ents.push(e);
  for (const b of mech.links) {
    const kind = b.kind === 'mech' ? K.MECH : b.kind === 'mechfoot' ? K.MFOOT : K.MLINK;
    const si = w.addBox(b.pos.x * MS, b.pos.y * MS, b.pos.z * MS, b.hx * MS, b.hy * MS, b.hz * MS, 0, {
      kind,
      group: 850,
      friction: b.friction,
      restitution: 0,
    });
    b.si = si;
    w.I[si * NI + IO.OW] = e.id;
    e.parts.push(si);
  }
  e.b = mech.hull.si;
  s.mw = mw;
  s.mechIdx = e.id;
  for (let i = 0; i < 480; i++) Mx.stepWorld(mw, null); // the machine's own spawn settle: feet loaded, crouch to walking height
  mechSync(g);
  e.park = 1;
  return e;
}
function mechSync(g, m) {
  const w = g.w;
  for (const b of (m || mechOf(g)).links)
    w.setPose(b.si, b.pos.x * MS, b.pos.y * MS, b.pos.z * MS, b.q.w, b.q.x, b.q.y, b.q.z);
}
// contacts between the machine and everything else, handed to its own solver in its own units
let MPROX = null;
function mechContacts(g, cw, mech) {
  const w = g.w,
    F = w.F,
    I = w.I,
    AB = w.AB,
    CF = w.CF,
    pairs = cw._mechPairs;
  MPROX = new Map();
  const prox = (j) => {
    let p = MPROX.get(j);
    if (p) return p;
    const o = j * S,
      fl = I[j * NI + IO.FL],
      se = g.s.ents[I[j * NI + IO.OW]],
      held = !!(se && se.t === 'stone' && se.nw > 0), // (version 136) a stone still welded into its wall: below
      dyn = !held && (fl & (FL.F_STATIC | FL.F_SLEEP)) === 0;
    p = {
      id: 1000 + j,
      ext: j,
      dyn,
      held,
      kind: 'prop',
      sleeping: false,
      friction: F[o + O.FR],
      restitution: F[o + O.RE],
      pos: { x: F[o + O.PX] / MS, y: F[o + O.PY] / MS, z: F[o + O.PZ] / MS },
      v: { x: dyn ? F[o + O.VX] / MRS : 0, y: dyn ? F[o + O.VY] / MRS : 0, z: dyn ? F[o + O.VZ] / MRS : 0 },
      w: { x: dyn ? F[o + O.WX] * MRS : 0, y: dyn ? F[o + O.WY] * MRS : 0, z: dyn ? F[o + O.WZ] * MRS : 0 },
      invM: dyn ? F[o + O.IM] * MS3 : 0,
      invIw: new Float64Array(9),
    };
    if (dyn) {
      const A = w.inertia(j),
        k = MS5;
      p.invIw[0] = A[0] * k;
      p.invIw[1] = A[1] * k;
      p.invIw[2] = A[2] * k;
      p.invIw[3] = A[1] * k;
      p.invIw[4] = A[3] * k;
      p.invIw[5] = A[4] * k;
      p.invIw[6] = A[2] * k;
      p.invIw[7] = A[4] * k;
      p.invIw[8] = A[5] * k;
    }
    MPROX.set(j, p);
    return p;
  };
  const emit = (la, lb, pb, lo, hi) => {
    // read the narrow phase result for the pair (lo, hi); la is the machine link
    for (let c = 0; c < w.nc; c++) {
      const o = c * C.CS,
        sg = la.si === lo ? 1 : -1;
      cw.contacts.push({
        a: la,
        b: lb || pb,
        p: { x: CF[o + C.C_PX] / MS, y: CF[o + C.C_PX + 1] / MS, z: CF[o + C.C_PX + 2] / MS },
        n: { x: CF[o + C.C_NX] * sg, y: CF[o + C.C_NX + 1] * sg, z: CF[o + C.C_NX + 2] * sg },
        depth: CF[o + C.C_D] / MS,
        fid: c,
        rv: pb ? [pb.v.x - la.v.x, pb.v.y - la.v.y, pb.v.z - la.v.z] : null /* how the thing was moving against the part before the solve, for masonry.js */,
        fz: la.frozen ? 1 : 0 /* (version 94) the part was held by rule in this solve, so it took nothing and gave way to nothing: rigs.js */,
        pn: 0,
        pt1: 0,
        pt2: 0,
      });
    }
    w.nc = 0;
  };
  const L = mech.links,
    nL = L.length;
  /* the world's bodies that could touch a link at all, found once for this step (version 71: the same checks, in the same order, as before; only done once instead of once per link) */
  let ux0 = 1e9,
    uy0 = 1e9,
    uz0 = 1e9,
    ux1 = -1e9,
    uy1 = -1e9,
    uz1 = -1e9;
  for (let a = 0; a < nL; a++) {
    const k = L[a].si * 6;
    if (AB[k] < ux0) ux0 = AB[k];
    if (AB[k + 1] < uy0) uy0 = AB[k + 1];
    if (AB[k + 2] < uz0) uz0 = AB[k + 2];
    if (AB[k + 3] > ux1) ux1 = AB[k + 3];
    if (AB[k + 4] > uy1) uy1 = AB[k + 4];
    if (AB[k + 5] > uz1) uz1 = AB[k + 5];
  }
  const cand = [];
  for (let j = 0; j < w.n; j++) {
    const fl = I[j * NI + IO.FL];
    if (!(fl & FL.F_ACTIVE) || fl & (FL.F_GHOST | FL.F_BULLET)) continue;
    const kd = I[j * NI + IO.KD];
    if (kd === K.GROUND || kd === K.HILL || kd === K.MECH || kd === K.MLINK || kd === K.MFOOT) continue;
    const kb = j * 6;
    if (
      ux0 > AB[kb + 3] ||
      AB[kb] > ux1 ||
      uy0 > AB[kb + 4] ||
      AB[kb + 1] > uy1 ||
      uz0 > AB[kb + 5] ||
      AB[kb + 2] > uz1
    )
      continue;
    cand.push(j);
  }
  /* (version 83) one box around each body the links belong to. Two links of different bodies are compared only when their bodies' boxes meet, and a link is compared only
     with the world's bodies that meet its own body's box. A pair this leaves out has boxes that are apart, so the checks below would have left it out too: the same
     contacts, in the same order. With six zombies spread over the yard this is about a sixth of the comparisons. */
  const grp = new Int32Array(nL),
    GB = [],
    gOf = new Map();
  for (let a = 0; a < nL; a++) {
    const r = L[a].mechRef || L[a];
    let gi = gOf.get(r);
    if (gi === undefined) {
      gi = GB.length;
      gOf.set(r, gi);
      GB.push([1e9, 1e9, 1e9, -1e9, -1e9, -1e9, null]);
    }
    grp[a] = gi;
    const B = GB[gi],
      k = L[a].si * 6;
    if (AB[k] < B[0]) B[0] = AB[k];
    if (AB[k + 1] < B[1]) B[1] = AB[k + 1];
    if (AB[k + 2] < B[2]) B[2] = AB[k + 2];
    if (AB[k + 3] > B[3]) B[3] = AB[k + 3];
    if (AB[k + 4] > B[4]) B[4] = AB[k + 4];
    if (AB[k + 5] > B[5]) B[5] = AB[k + 5];
  }
  const nG = GB.length,
    meet = new Uint8Array(nG * nG);
  for (let p = 0; p < nG; p++) {
    const P = GB[p];
    for (let q = 0; q < nG; q++) {
      const Q = GB[q];
      meet[p * nG + q] =
        p === q || !(P[0] > Q[3] || Q[0] > P[3] || P[1] > Q[4] || Q[1] > P[4] || P[2] > Q[5] || Q[2] > P[5]) ? 1 : 0;
    }
    const cg = (P[6] = []);
    for (let ci = 0; ci < cand.length; ci++) {
      const kb = cand[ci] * 6;
      if (
        P[0] > AB[kb + 3] ||
        AB[kb] > P[3] ||
        P[1] > AB[kb + 4] ||
        AB[kb + 1] > P[4] ||
        P[2] > AB[kb + 5] ||
        AB[kb + 2] > P[5]
      )
        continue;
      cg.push(cand[ci]);
    }
  }
  /* (version 84) a link held at rest by rule (unaware, or dead and settled; not one in the scripted walk) neither moves nor is moved, so its meeting another link at rest,
     or a thing that is fixed or asleep, changes nothing and is not worked out. With the boxes above this is what lets twelve stand in the yard for less work than six did. */
  const gS = new Int32Array(nG).fill(-1),
    gE = new Int32Array(nG),
    gFz = new Uint8Array(nG).fill(1);
  for (let a = 0; a < nL; a++) {
    const q = grp[a];
    if (gS[q] < 0) gS[q] = a;
    else if (gE[q] !== a) throw new Error('mechContacts: the links of one body are not listed together');
    gE[q] = a + 1;
    if (!L[a].frozen) gFz[q] = 0;
  } /* where each body's links start and end in the list, and whether all of it is held by rule */
  const RS = new Uint8Array(nL);
  for (let a = 0; a < nL; a++) if (L[a].frozen && L[a]._zm && !L[a]._zm.zwA) RS[a] = 1;
  for (let a = 0; a < nL; a++) {
    const la = L[a],
      si = la.si,
      k = si * 6;
    const moving = la.v.x * la.v.x + la.v.y * la.v.y + la.v.z * la.v.z > 0.0025;
    const ga = grp[a];
    /* (version 84) the other links are gone through a body at a time, in the same order as before: a body whose box is apart from this link's body is passed over
       whole, and so are the rest of this link's own body when all of it is held by rule. With twelve zombies the link-by-link pass was a quarter of all the work. */
    for (let q = ga; q < nG; q++) {
      if (q === ga ? la.frozen && gFz[q] : !meet[ga * nG + q]) continue;
      const b0 = q === ga ? a + 1 : gS[q],
        b1 = gE[q];
      for (let b = b0; b < b1; b++) {
        // links not joined through a hinge chain may touch (foot against foot)
        if (RS[a] && RS[b]) continue;
        if (q === ga && la.frozen && L[b].frozen)
          continue; /* two parts of one body that is held by rule cannot push each other */
        const lb = L[b],
          kb = lb.si * 6;
        if (
          AB[k] > AB[kb + 3] ||
          AB[kb] > AB[k + 3] ||
          AB[k + 1] > AB[kb + 4] ||
          AB[kb + 1] > AB[k + 4] ||
          AB[k + 2] > AB[kb + 5] ||
          AB[kb + 2] > AB[k + 5]
        )
          continue; /* boxes apart first: cheaper than the lookup below, and the same pairs pass both */
        const key = la.id < lb.id ? la.id * 100000 + lb.id : lb.id * 100000 + la.id;
        if (pairs.has(key)) continue;
        const lo = si < lb.si ? si : lb.si,
          hi = si < lb.si ? lb.si : si;
        w.nc = 0;
        w.collide(lo, hi);
        emit(la, lb, null, lo, hi);
      }
    }
    const cg = GB[grp[a]][6];
    for (let ci = 0; ci < cg.length; ci++) {
      const j = cg[ci],
        fl = I[j * NI + IO.FL];
      const kb = j * 6;
      if (
        AB[k] > AB[kb + 3] ||
        AB[kb] > AB[k + 3] ||
        AB[k + 1] > AB[kb + 4] ||
        AB[kb + 1] > AB[k + 4] ||
        AB[k + 2] > AB[kb + 5] ||
        AB[kb + 2] > AB[k + 5]
      )
        continue;
      if (RS[a] && fl & (FL.F_STATIC | FL.F_SLEEP)) continue;
      if (fl & FL.F_SLEEP && moving) w.touchWake(j, 0); /* (version 143) coldsnap's rule: a dead one's part wakes no stone still welded to its building (core.js touchWake) */
      const lo = si < j ? si : j,
        hi = si < j ? j : si;
      w.nc = 0;
      w.collide(lo, hi);
      if (w.nc > 0) emit(la, null, prox(j), lo, hi);
    }
  }
  w.nc = 0;
}
// after the machine's step: give the bodies it touched their new velocities, and hurt what it stepped on
function mechAfter(g, cw, mech) {
  const w = g.w,
    F = w.F,
    hurt = new Map();
  for (const c of cw.contacts) {
    const b = c.b;
    if (b && b.ext !== undefined && c.pn > 0) hurt.set(b.ext, (hurt.get(b.ext) || 0) + c.pn * MIMP);
  }
  // (version 136) A stone still welded into a wall or a building stands fixed in this world, and what the solve pushed on it is given to it in the yard's world as
  // that push, where its welds carry it to the stones round it. Handed over as a speed instead, as a loose thing is, a stone the dead lean on moved here as if
  // nothing held it, and its welds had to stop that speed in one step: two of the dead pressing on the shed's wall broke 80 kN welds in a few seconds.
  for (const c of cw.contacts) {
    const b = c.b;
    if (!b || !b.held || !(c.pn > 0)) continue;
    // (version 141) less the part of the solve's push that only undid overlap (c.bias, the speed the solve gives to push a part back out of the stone): the
    // stone is set here each step where it stands in the yard's world, so when it moves into a foot that push-out is no push the dead made, and handed back
    // to the stone it moved it further into the foot the next step. A foot pressed on the shed's corner wound it up to 5 kN in a few steps and broke its welds.
    const pn = c.pn - (c.bias > 0 && c.invKn > 0 ? c.bias * c.invKn : 0);
    if (!(pn > 0)) continue;
    const J = pn * MIMP;
    impAt(w, b.ext, c.p.x * MS, c.p.y * MS, c.p.z * MS, c.n.x * J, c.n.y * J, c.n.z * J);
    w.wake(b.ext);
  }
  for (const [j, p] of MPROX) {
    if (!p.dyn) continue;
    const o = j * S;
    F[o + O.VX] = p.v.x * MRS;
    F[o + O.VY] = p.v.y * MRS;
    F[o + O.VZ] = p.v.z * MRS;
    F[o + O.WX] = p.w.x / MRS;
    F[o + O.WY] = p.w.y / MRS;
    F[o + O.WZ] = p.w.z / MRS;
    w.wake(j);
  }
  for (const [j, imp] of hurt)
    if (imp > 12) {
      const e = entOfBody(g, j);
      if (e && e.t !== 'mech' && alive(e) && !(g.s.peace && e.t === 'op'))
        hitEntity(g, j, imp, mech.hull.si, mech.zd ? 'the thawed' : 'the Walker');
    }
  if (mech.zd && g.s.yard && !mech.frozen) zHold(g, cw, mech); // its hands and teeth on him (version 130: not while it is held still, as before, when this was not called for it then)
  // its cannon
  for (const sh of cw.shots) mechShell(g, sh);
  cw.shots.length = 0;
}
function mechShell(g, sh) {
  const s = g.s,
    w = g.w;
  const b = w.addSphere(sh.x * MS, sh.y * MS, sh.z * MS, 0.09, 0.05, {
    kind: K.SHELL,
    bullet: true,
    group: 850,
    restitution: 0,
    linDamp: 0,
    angDamp: 3,
  });
  w.setVel(b, sh.dx * sh.speed * MRS, sh.dy * sh.speed * MRS, sh.dz * sh.speed * MRS);
  const e = { t: 'shell', b, st: ST.OK, life: 0, r: T.shellR, kv: T.shellKv, id: s.ents.length };
  s.ents.push(e);
  w.I[b * NI + IO.OW] = e.id;
  noise(g, sh.x * MS, sh.z * MS, 30, 'shot');
  s.fired = (s.fired | 0) + 1;
  if (!s.muz) s.muz = [];
  s.muz.push([sh.x * MS, sh.y * MS, sh.z * MS, sh.dx, sh.dz]);
}
