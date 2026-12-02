// game.js, part: places to hide and the carton he can wear (version 109). The parts are joined in the order src/sources.json lists and share one scope.
// PLACES TO HIDE. Each is a real hollow thing built of panels: four walls standing on the ground, a floor (raised where the real thing stands on wheels), and a lid or
// roof. The panels are welded together into one body and have real mass, so the dead can lean on one, a blast can move one, and a tall one can be pushed over.
// Getting in takes time, beside the door, in the open. Then he is set down inside, on the floor, in the stance the thing has room for (the one step done by
// rule, as getting into the jeep is). Nothing marks him as hidden: the dead do not see him because every line from their eyes to him meets a panel. Rounds,
// arms and teeth are stopped by the same panels.
// What else a hidden man gives away: his smell gets out at a share of what it was (seal), so one close downwind can still find him; the sounds he makes are
// heard as ever, and getting in and out makes a noise (nIn, nOut, metres). One of the dead that sees him get in has seen where he went: it goes to the place
// and stays at it until he comes out.
// THE CARTON: a big cardboard box with no bottom. He carries one folded, and others lie about. Put over him he crouches under it, holding it up off the ground
// from inside (a weld to him that a knock of more than HIDEC.hold newtons tears loose), and walks with it at a crouch. The dead see the box, not him. A box
// that moves where one of them can see it is something moving, and it goes for it as it would for him; a box that stands still is a box.
// Every size, mass, time, noise and share below is my choice. Sizes are near real ones (a 1100 litre wheelie bin is 1.37 x 1.07 x 1.47 m).
const HIDEK = {
  dumpster: {
    hg: 'lid', // what opens: a lid hinged along the back's top edge, or a door hinged down one side
    open: 1.3, // how far it opens to get in or out (radians)
    n: 'Dumpster',
    W: 1.8,
    D: 1.1,
    H: 1.25,
    t: 0.04,
    fl: 0.14,
    seam: 1e7, // what one seam holds before it splits (N): welded steel does not split here
    kg: 280,
    stn: 2,
    col: [0.16, 0.33, 0.2],
    seal: 0.25,
    secs: 2,
    nIn: 8,
    nOut: 8,
    in: 'Into the dumpster. You lie down in the rubbish and let the lid down.',
    out: 'Out of the dumpster.',
    what: 'Lie in it, lid down',
  },
  bin: {
    hg: 'lid', // what opens: a lid hinged along the back's top edge, or a door hinged down one side
    open: 1.3, // how far it opens to get in or out (radians)
    n: 'Wheelie bin',
    W: 1.37,
    D: 1.07,
    H: 1.47,
    t: 0.03,
    fl: 0.2,
    seam: 1e7, // what one seam holds before it splits (N): moulded in one piece, it gives only at the lid
    kg: 60,
    stn: 1,
    col: [0.22, 0.25, 0.29],
    seal: 0.3,
    secs: 1.5,
    nIn: 5,
    nOut: 5,
    in: 'Into the bin. You crouch down and pull the lid shut.',
    out: 'Out of the bin.',
    what: 'Crouch in it, lid shut',
  },
  wardrobe: {
    hg: 'side', // what opens: a lid hinged along the back's top edge, or a door hinged down one side
    open: 1.6, // how far it opens to get in or out (radians)
    n: 'Wardrobe',
    W: 1.0,
    D: 0.62,
    H: 2.0,
    t: 0.03,
    fl: 0.06,
    seam: 1e7, // what one seam holds before it splits (N): chipboard on cam fittings would split at a few thousand, but with the door shut the solver loads the hinge side past that for good, so here it does not split; it gives at its door, or goes over
    kg: 55,
    stn: 0,
    col: [0.42, 0.29, 0.17],
    seal: 0.4,
    secs: 1,
    nIn: 3,
    nOut: 3,
    in: 'Into the wardrobe. You pull the door to.',
    out: 'Out of the wardrobe.',
    what: 'Stand in it, door shut',
  },
  cabinet: {
    hg: 'side', // what opens: a lid hinged along the back's top edge, or a door hinged down one side
    open: 1.6, // how far it opens to get in or out (radians)
    n: 'Steel cabinet',
    W: 0.92,
    D: 0.55,
    H: 1.95,
    t: 0.025,
    fl: 0.05,
    seam: 1e7, // what one seam holds before it splits (N): folded and spot-welded steel does not split here
    kg: 45,
    stn: 0,
    col: [0.45, 0.5, 0.53],
    seal: 0.4,
    secs: 1,
    nIn: 5,
    nOut: 5,
    in: 'Into the cabinet, its shelves long gone. You pull the door shut.',
    out: 'Out of the cabinet.',
    what: 'Stand in it, door shut',
  },
  cupboard: {
    // (version 120) stood inside the kiosk and the garage, where the roof's rafters (1.78 m up) leave no room for the tall cabinet or a lid to swing up
    hg: 'side', // what opens: a lid hinged along the back's top edge, or a door hinged down one side
    open: 1.6, // how far it opens to get in or out (radians)
    n: 'Steel cupboard',
    W: 0.9,
    D: 0.65,
    H: 1.3,
    t: 0.02,
    fl: 0.05,
    seam: 1e7, // what one seam holds before it splits (N): folded and spot-welded steel does not split here
    kg: 35,
    stn: 1,
    col: [0.38, 0.45, 0.4],
    seal: 0.4,
    secs: 1,
    nIn: 5,
    nOut: 5,
    in: 'Into the cupboard. You crouch in and pull the door shut.',
    out: 'Out of the cupboard.',
    what: 'Crouch in it, door shut',
  },
  crate: {
    hg: 'lid', // what opens: a lid hinged along the back's top edge, or a door hinged down one side
    open: 1.4, // how far it opens to get in or out (radians)
    n: 'Shipping crate',
    W: 1.3,
    D: 1.3,
    H: 1.3,
    t: 0.03,
    fl: 0.06,
    seam: 6500, // what one seam holds, carried for a while, before it splits (N): boards nailed
    kg: 70,
    stn: 1,
    col: [0.55, 0.42, 0.25],
    seal: 0.5,
    secs: 1.5,
    nIn: 4,
    nOut: 4,
    in: 'Into the crate. You crouch down and pull the lid back over.',
    out: 'Out of the crate.',
    what: 'Crouch in it, lid on',
  },
  carton: {
    n: 'Large carton',
    W: 0.8,
    D: 0.8,
    H: 1.22,
    t: 0.025, // double-wall board is about 8 mm; the walls are given 25 mm so the solver keeps a hand or a head from slipping through between steps
    fl: 0,
    seam: 250, // what one seam holds, carried for a while, before it splits (N): taped board
    kg: 3,
    stn: 1,
    col: [0.6, 0.43, 0.24],
    seal: 1,
    secs: 0.8,
    nIn: 0,
    nOut: 0,
    in: 'Under the box.',
    out: 'Box off, folded flat and carried.',
    what: 'Crouch under it, walk with it',
  },
};
const HIDEN = { dumpster: 1, bin: 2, wardrobe: 1, cabinet: 1, cupboard: 0, crate: 2, carton: 2 }; // how many of each are set out in the yard at random (the cupboards stand in the kiosk and the garage)
const HIDEC = {
  reach: 1.0,
  out: 0.42,
  hold: 400,
  lift: 0.03,
  seen: 0.25,
  arm: 250,
  cat: 12,
  crack: 0.2,
  kp: 8000,
  kd: 300,
}; // arm: the turning force (N m) he puts on a door or lid (about 250 N heaved at a metre); cat: what a catch holds a shut door with; crack: how far he holds it open to see out (radians); kp, kd: how stiffly the door follows his hand; reach: from the spot before its door; out: where he stands once out, from its front; hold: what the carton's hold on him takes (N); lift: how far he holds it off the ground; seen: a carton moving faster than this (m/s) draws the eye
const HIDEV = Object.keys(HIDEK);
// the panels of one place, about a middle at (x, z) with its door facing (fx, fz); floor and roof first. Each: [local x, y, z, half x, half y, half z, share of mass]
function hidePanels(T) {
  const W = T.W / 2,
    D = T.D / 2,
    t = T.t,
    h = t / 2,
    P = [];
  const lid = [0, T.fl + (T.H - T.fl) - h, 0, W - t, h, D - t],
    flo = [0, T.fl - h, 0, W - t, h, D - t];
  if (T.fl > 0) P.push(flo.concat(['floor']));
  P.push(lid.concat(['lid']));
  P.push([-(W - h), T.H / 2, 0, h, T.H / 2, D, 'side'], [W - h, T.H / 2, 0, h, T.H / 2, D, 'side']);
  P.push(
    [0, T.H / 2, -(D - h), W - t, T.H / 2, h, 'back'],
    [0, T.H / 2 + 0.01, D - h, W + 0.03, T.H / 2 - 0.01, h, 'door'], // (version 120) the front laps 3 cm over the sides' front edges, as an overlay door does, so no line of sight slips down the seam where a shut door meets a frame a little out of true
  );
  let A = 0;
  for (const p of P) A += p[3] * p[4] + p[4] * p[5] + p[3] * p[5];
  for (const p of P) p.push(((p[3] * p[4] + p[4] * p[5] + p[3] * p[5]) / A) * T.kg);
  return P;
}
// local to world for a place turned to face (fx, fz): local +z (its door) goes to (fx, fz), local +x to (fz, -fx)
function hideW(x, z, fx, fz, lx, lz) {
  return [x + lx * fz + lz * fx, z - lx * fx + lz * fz];
}
// build one place's panels (or move a carton's) about (x, y0, z): y0 is the height of its walls' feet
function hideBuild(g, e, x, y0, z, fx, fz) {
  const w = g.w,
    T = HIDEK[e.k],
    q = yawQ(fx, fz),
    P = hidePanels(T),
    fresh = !e.parts;
  if (fresh) e.parts = [];
  else for (const j of e.welds || []) w.cutJoint(j);
  e.welds = [];
  for (let i = 0; i < P.length; i++) {
    const p = P[i],
      c = hideW(x, z, fx, fz, p[0], p[2]);
    let b;
    if (fresh) {
      b = w.addBox(c[0], y0 + p[1], c[1], p[3], p[4], p[5], p[7], {
        kind: K.CRATE,
        friction: 0.6,
        restitution: 0.02,
        angDamp: 0.3,
        group: 1000 + e.id, // the panels of one place do not meet each other: the hinge's limits keep its door in its frame
        q,
      });
      w.I[b * NI + IO.OW] = e.id;
      e.parts.push(b);
    } else {
      b = e.parts[i];
      const fl = w.I[b * NI + IO.FL];
      if (!(fl & FL.F_ACTIVE)) {
        w.I[b * NI + IO.FL] = (fl | FL.F_ACTIVE) & ~FL.F_SLEEP;
        w.order[w.nOrder++] = b;
      }
      w.setPose(b, c[0], y0 + p[1], c[1], q[0], q[1], q[2], q[3]);
      w.setVel(b, 0, 0, 0);
      const o = b * S;
      w.F[o + O.WX] = w.F[o + O.WY] = w.F[o + O.WZ] = 0;
    }
  }
  e.b = e.parts[0]; // the floor, or the carton's top: where the place is and which way it faces
  // each panel welded to every panel it meets along an edge (floor and lid to the four walls, the sides to the back and the door): short welds hold a box square
  // where long ones to one panel would let it lean out of true under a load
  const opens = T.hg === 'lid' ? 'lid' : T.hg === 'side' ? 'door' : '',
    nm = P.map((p) => (p[6] === opens ? 'hinged' : p[6])),
    weld = (a, b2) => e.welds.push(w.weld(e.parts[a], e.parts[b2], 1e12)), // (version 120) each seam its own; it splits by what it carries for a while (hideDoors), not at one step's jolt
    walls = [];
  nm.forEach((n, i) => {
    if (n === 'side' || n === 'back' || n === 'door') walls.push(i);
  });
  nm.forEach((n, i) => {
    if (n === 'floor' || n === 'lid') for (const k of walls) weld(k, i);
  });
  for (const k of walls) if (nm[k] === 'side') for (const m of walls) if (nm[m] !== 'side') weld(k, m);
  e.split = 0;
  if (T.hg) {
    // the door or lid on a real hinge, with his hand (or the catch) as a motor of limited strength on it
    if (e.hg != null) w.cutHinge(e.hg);
    const iD = nm.indexOf('hinged'),
      W2 = T.W / 2,
      D2 = T.D / 2,
      lid = T.hg === 'lid',
      iA = lid ? nm.indexOf('back') : nm.indexOf('side'),
      hp = lid ? hideW(x, z, fx, fz, 0, -(D2 - T.t)) : hideW(x, z, fx, fz, -(W2 - T.t), D2),
      hy = y0 + (lid ? T.H : T.H / 2),
      ax = lid ? [fz, 0, -fx] : [0, 1, 0],
      sg = lid ? -1 : -1; // the way round that swings it outward and up (found by trial: see tools/hide-test.cjs)
    e.sg = sg;
    e.hg = w.hinge(e.parts[iA], e.parts[iD], hp[0], hy, hp[1], ax[0], ax[1], ax[2], {
      lo: Math.min(0, sg * T.open),
      hi: Math.max(0, sg * T.open),
      kp: HIDEC.kp,
      kd: HIDEC.kd,
      maxT: HIDEC.cat,
      target: 0,
    });
    e.door = e.parts[iD];
  }
  for (const b of e.parts) w.wake(b);
}
// set where his hand (or the catch) is taking the door or lid: to (0 shut, 1 open, or a crack), with how much turning force
// (version 120) what he holds it shut with from inside: no handle in there, only his fingers hooked round the inner edge of the door or lid, about 150 N
// (my number) at its far edge. Pushing it open he has his shoulder in it (HIDEC.arm)
function hideGrip(e) {
  const T = HIDEK[e.k];
  return HIDEC.grip * (T.hg === 'lid' ? T.D : T.W);
}
function hideDoor(g, e, to, tq) {
  if (e.hg == null) return;
  const w = g.w,
    T = HIDEK[e.k],
    a = to === 'crack' ? HIDEC.crack : to * T.open,
    o = e.hg * C.HS;
  // (version 120) the hand moves it at a hand's pace, not at once: the target is carried toward where he wants it in hideDoors. Swung shut at once,
  // a door struck its stop hard enough to split the seam its hinge is on
  if (e.tgt == null) e.tgt = w.hingeAngle(e.hg);
  e.goal = e.sg * a;
  w.HF[o + C.HO.H_MAXT] = tq;
  w.wake(e.door);
}
// each step: every door and lid a hand is moving goes on toward where it is wanted, 2 rad/s, easing to 0.5 rad/s over the last 0.25 rad (my numbers)
function hideDoors(g) {
  const w = g.w;
  for (const e of g.s.ents) {
    if (e.t !== 'hide') continue;
    if (e.welds && HIDEK[e.k].seam < 1e6) {
      // (version 120) A SEAM SPLITS under a load it carries for a while: the force on it, eased over a quarter of a second, past what its make holds
      // (HIDEK seam). The solver's force on a weld in one step jumps far past any real load when a lid or door strikes its stop (12000 N and more
      // measured), which would split a place each time it is shut; a pull, a shove or a weight is carried for longer and splits it. The quarter second
      // is my number.
      e.sf = e.sf || [];
      for (let i = 0; i < e.welds.length; i++) {
        const j = e.welds[i];
        if (!w.JI[j * C.JNI + 2]) continue;
        const o7 = j * C.JS,
          f = Math.hypot(w.JF[o7 + 7], w.JF[o7 + 8], w.JF[o7 + 9]) / DT;
        e.sf[i] = (e.sf[i] || 0) + (f - (e.sf[i] || 0)) * (DT / 0.25);
        if (e.sf[i] > HIDEK[e.k].seam) w.cutJoint(j);
      }
    }
    if (e.goal == null || e.hg == null) continue;
    const d = e.goal - e.tgt,
      v = (Math.abs(d) < 0.25 ? 0.5 : 2) * DT;
    e.tgt = Math.abs(d) <= v ? e.goal : e.tgt + Math.sign(d) * v;
    w.hingeTarget(e.hg, e.tgt);
    if (e.tgt === e.goal) e.goal = null;
  }
}
// how far open it is, 0 to 1
function hideOpen(g, e) {
  return e.hg == null ? 1 : (e.sg * g.w.hingeAngle(e.hg)) / HIDEK[e.k].open;
}
// where a place is: its middle on the ground and the way its door faces
function hideAt(g, e) {
  const w = g.w,
    F = w.F,
    b = e.b,
    f = fwdOf(w, b),
    l = Math.hypot(f[0], f[2]) || 1;
  return { x: F[b * S + O.PX], z: F[b * S + O.PZ], fx: f[0] / l, fz: f[2] / l, up: qrotB(F, b, 0, 1, 0)[1] };
}
function hideEnts(g) {
  return g.s.ents.filter((e) => e.t === 'hide');
}
// SETTING THEM OUT: from their own seeded stream, after everything else, on open ground clear of all else with room before the door. Each is marked on the
// dead's route map so they walk round it, unless that would cut one of them off from him, when it is left out.
function hidePlace(g, ent, seed) {
  const s = g.s,
    w = g.w,
    M = g.M,
    L = M.lay,
    R = YARD / 2,
    rk = new RNG((seed ^ 0x41de5) >>> 0);
  const occ = [];
  for (const e of s.ents) {
    if (e.b == null || e.t === 'op' || e.t === 'wallb' || e.t === 'rafter' || e.t === 'glass' || e.t === 'cartop')
      continue;
    w.inertia(e.b);
    const q = e.b * S,
      r = q + O.R0,
      F = w.F,
      ax = Math.abs(F[r]) * F[q + O.HX] + Math.abs(F[r + 2]) * F[q + O.HZ],
      az = Math.abs(F[r + 6]) * F[q + O.HX] + Math.abs(F[r + 8]) * F[q + O.HZ];
    occ.push([F[q + O.PX] - ax, F[q + O.PZ] - az, F[q + O.PX] + ax, F[q + O.PZ] + az]);
  }
  for (const z of L.z) occ.push([z[0] - 1.2, z[1] - 1.2, z[0] + 1.2, z[1] + 1.2]);
  for (const q of L.walls || []) occ.push(q.keep);
  for (const q of L.res || []) occ.push(q);
  occ.push([M.start[0] - 2, M.start[1] - 2, M.start[0] + 2, M.start[1] + 2]);
  const sc = cellOf(M.start[0], M.start[1]),
    starts = L.z.map((q) => cellOf(q[0], q[1])).filter((c) => bfs(M, c, sc)); // those of the dead with a way to him now
  const ways = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ];
  // (version 120) INSIDE THE KIOSK AND THE GARAGE: a steel cupboard stood against the back wall, right of the middle as you come in (the petrol can sits
  // in the middle of the kiosk's back wall and left in the garage's), its door to the doorway. Walk-round marks as below, and left out if that would cut one
  // of the dead off from him. Where it stands is my choice.
  for (const Bo of L.bldgs || []) {
    const B = bldgSpecs()[Bo.kind];
    if (!B) continue;
    const k = Bo.k,
      turn = (x, z) => (k === 0 ? [x, z] : k === 1 ? [-z, x] : k === 2 ? [-x, -z] : [z, -x]), // as the building was turned (yard-layout.js)
      T = HIDEK.cupboard,
      l = turn(B.W - 0.1 - T.W / 2 - 0.12 - ringIn(), B.back - T.D / 2 - 0.03 - ringIn()), // (version 136) inside the stone ring
      c = [Bo.x + l[0], Bo.z + l[1]],
      [fx, fz] = turn(0, -1),
      hx = (Math.abs(fz) * T.W + Math.abs(fx) * T.D) / 2,
      hz = (Math.abs(fx) * T.W + Math.abs(fz) * T.D) / 2,
      cells = [];
    for (let zz = Math.floor(c[1] - hz); zz <= Math.floor(c[1] + hz); zz++)
      for (let xx = Math.floor(c[0] - hx); xx <= Math.floor(c[0] + hx); xx++) {
        const q = cellOf(xx + 0.5, zz + 0.5);
        if (!M.nav[q]) cells.push(q);
      }
    for (const q of cells) M.nav[q] = 1;
    if (cells.length && starts.some((q) => !M.nav[q] && !bfs(M, q, sc))) {
      for (const q of cells) M.nav[q] = 0;
      continue;
    }
    occ.push([c[0] - hx, c[1] - hz, c[0] + hx, c[1] + hz]);
    const e = ent({ t: 'hide', k: 'cupboard', st: ST.OK, col: T.col, inB: Bo.kind });
    hideBuild(g, e, c[0], 0, c[1], fx, fz);
  }
  for (const k of HIDEV)
    for (let i = 0; i < HIDEN[k]; i++) {
      const T = HIDEK[k],
        f = ways[rk.int(4)],
        hx = (Math.abs(f[1]) * T.W + Math.abs(f[0]) * T.D) / 2,
        hz = (Math.abs(f[0]) * T.W + Math.abs(f[1]) * T.D) / 2;
      for (let n = 0; n < 400; n++) {
        const x = Math.round(rk.range(-R + 1.5, R - 1.5) * 100) / 100,
          z = Math.round(rk.range(-R + 1.5, R - 1.5) * 100) / 100,
          gap = 1.1; // room all round, and before the door to step out
        if (M.nav[cellOf(x, z)] || hillIn(M, x, z, Math.max(hx, hz) + 0.6)) continue;
        if (occ.some((o) => x + hx + gap > o[0] && x - hx - gap < o[2] && z + hz + gap > o[1] && z - hz - gap < o[3]))
          continue;
        const cells = [];
        if (k !== 'carton')
          for (let zz = Math.floor(z - hz); zz <= Math.floor(z + hz); zz++)
            for (let xx = Math.floor(x - hx); xx <= Math.floor(x + hx); xx++) {
              const c = cellOf(xx + 0.5, zz + 0.5);
              if (!M.nav[c]) cells.push(c);
            }
        for (const c of cells) M.nav[c] = 1;
        if (cells.length && starts.some((c) => !M.nav[c] && !bfs(M, c, sc))) {
          for (const c of cells) M.nav[c] = 0;
          continue;
        }
        occ.push([x - hx, z - hz, x + hx, z + hz]);
        const e = ent({ t: 'hide', k, st: ST.OK, col: T.col });
        hideBuild(g, e, x, 0, z, f[0], f[1]);
        break;
      }
    }
  // (version 132) he no longer starts with a carton: the ones lying about are found, folded and packed (boxPick), then equipped from the kit
}
// (version 132) THE BOX WEARS OUT. Board creases, tears at its folds and goes soft each time it is opened out and put on, knocked off or grabbed.
// Its wear runs from 0 to 1; at 1 it falls apart. Each: put on 0.07, taken off 0.03, knocked off 0.25, a hand of one of the dead taking hold 0.1; torn to
// pieces off him, it is done. About ten times on and off if nothing else happens to it. All my numbers: the wear is a count of what board stands, not
// a simulation of the board.
const BOXW = { on: 0.07, off: 0.03, knock: 0.25, grab: 0.1 };
// how many more times it goes on and comes off again whole, if nothing else happens to it
function boxLeft(e) {
  let w = e.wear || 0,
    n = 0;
  while (n < 99 && w + BOXW.on + BOXW.off < 1 - 1e-6) {
    w += BOXW.on + BOXW.off;
    n++;
  }
  return n;
}
function boxLeftWords(e) {
  const n = boxLeft(e);
  return n <= 0
    ? 'It is about to fall apart.'
    : n === 1
      ? 'Good for about one more time on.'
      : 'Good for about ' + n + ' more times on.';
}
// wear it; past what it stands, it falls apart where it is and is gone
function boxWear(g, e, a) {
  e.wear = Math.min(1, (e.wear || 0) + a);
  if (e.wear < 1 - 1e-6) return false;
  if (e.parts && !e.folded)
    for (const b of e.parts)
      if (g.w.F[b * S + O.MASS] > 0) {
        g.w.remove(b);
        removeFromOrder(g.w, b);
      }
  e.folded = 0;
  e.eq = 0;
  e.st = ST.GONE;
  radio(g, 'YOU', 'The box falls apart. It is no use any more.');
  return true;
}
// the carton lying before him: folded flat and packed
function boxPick(g, e) {
  const s = g.s,
    o = op(g);
  if (!e || e.k !== 'carton' || e.folded || e.st !== ST.OK || hideNear(g) !== e) return false;
  hideFold(g, e);
  if (!boxesCarried(g).some((q) => q.eq)) e.eq = 1; // the first he packs is ready to wear; another goes in the kit
  noise(g, px(g, o.b), pz(g, o.b), 2, 'work');
  radio(
    g,
    'YOU',
    e.eq
      ? 'You fold the box flat and keep it ready to wear. Put it on from your kit.'
      : 'You fold the box flat and pack it. Equip it in your kit to wear it.',
  );
  return true;
}
// equip one carried box, or put it away again
function applyBoxEq(g, id) {
  const e = g.s.ents[id];
  if (!e || e.t !== 'hide' || !e.folded || e.st !== ST.OK || g.s.hide) return false;
  const on = !e.eq;
  for (const q of boxesCarried(g)) q.eq = 0;
  e.eq = on ? 1 : 0;
  return true;
}
function hideFold(g, e) {
  const w = g.w;
  for (const b of e.parts) {
    w.remove(b);
    removeFromOrder(w, b);
  }
  e.folded = 1;
}
function boxesCarried(g) {
  return g.s.ents.filter((e) => e.t === 'hide' && e.folded && e.st === ST.OK);
}
// where he stands to get in or out: before its front, and for a door hung down one side, off to the side its edge opens from, clear of its swing
function hideSpot(e, A) {
  const T = HIDEK[e.k],
    sd = T.hg === 'side'; // a side door sweeps the ground before it, so he stands clear of its free edge's swing
  return hideW(A.x, A.z, A.fx, A.fz, sd ? T.W / 2 + 0.45 : 0, T.D / 2 + (sd ? 0.25 : HIDEC.out));
}
// the place he could get into now: the nearest whose door he stands before, upright, with nobody in it
function hideNear(g) {
  const s = g.s,
    o = op(g);
  if (!s.yard || !o || s.hide || s.drive) return null;
  const ox = px(g, o.b),
    oz = pz(g, o.b);
  let best = null,
    bd = 1e9;
  for (const e of hideEnts(g)) {
    if (e.folded || e.st !== ST.OK) continue;
    const A = hideAt(g, e),
      T = HIDEK[e.k],
      d =
        e.k === 'carton'
          ? Math.max(0, Math.hypot(ox - A.x, oz - A.z) - T.W / 2)
          : (() => {
              const P = hideSpot(e, A);
              return Math.hypot(ox - P[0], oz - P[1]);
            })();
    if (d < HIDEC.reach && (d < bd || e.id === s.useT)) { // (version 160) the place picked with NEXT wins, once in reach
      bd = d;
      best = e;
      if (e.id === s.useT) break;
    }
  }
  return best;
}
// Out in the yard his body is held upright by rule (the game turns him; nothing tips him). Shut in a place, that would make him a post that cannot lean, and a
// place pushed over with him in it would be fighting a body that cannot turn. So while he is shut in, his body turns as a real body of its size and weight does,
// and he is stood upright again when he gets out. (The three numbers after IM in a body's row are its inverse turning inertia, as core.js W.add sets them.)
function hideTilt(g, o, free) {
  const w = g.w,
    F = w.F,
    b = o.b * S,
    I3 = O.IM + 1;
  if (free) {
    const m = F[b + O.MASS],
      hx = F[b + O.HX],
      hy = F[b + O.HY],
      hz = F[b + O.HZ];
    w.I[o.b * NI + IO.FL] &= ~FL.F_LOCK;
    F[b + I3] = 3 / (m * (hy * hy + hz * hz));
    F[b + I3 + 1] = 3 / (m * (hx * hx + hz * hz));
    F[b + I3 + 2] = 3 / (m * (hx * hx + hy * hy));
  } else {
    w.I[o.b * NI + IO.FL] |= FL.F_LOCK;
    F[b + I3] = F[b + I3 + 1] = F[b + I3 + 2] = 0;
    F[b + O.WX] = F[b + O.WY] = F[b + O.WZ] = 0;
  }
  w.inertia(o.b);
}
// GETTING IN (command ['Y']): the time it takes, in the open beside it; then hideIn. Under the box: ['Z'] (put on the one carried, or take it off).
function applyHide(g, crack) {
  const s = g.s,
    o = op(g);
  if (!s.yard || !o || !alive(o) || s.over || s.drive || s.phase !== 'player' || o.st === ST.DOWN) return false;
  if (s.hide) {
    const H = s.hide,
      he = s.ents[H.id];
    if (H.worn) return hideOut(g);
    if (H.leaving != null) return false;
    if (crack) {
      // ['Y', 1]: he holds the door or lid open a crack to see out, or pulls it to again. What he can see through the gap can see him.
      H.crack = H.crack ? 0 : 1;
      hideDoor(g, he, H.crack ? 'crack' : 0, hideGrip(he));
      return true;
    }
    // he pushes the door or lid open; once it is open far enough he climbs out (hideStep)
    H.leaving = s.steps | 0;
    hideDoor(g, he, 1, HIDEC.arm);
    if (HIDEK[he.k].nOut) noise(g, px(g, o.b), pz(g, o.b), HIDEK[he.k].nOut, 'work');
    return true;
  }
  if (crack) return false;
  if (s.busy) return false;
  const e = hideNear(g);
  if (!e || e.k === 'carton') return false; // (version 132) a carton is picked up and equipped first (['Z', id])
  const T = HIDEK[e.k];
  busyStart(g, {
    k: 'hide',
    c: e.id,
    n: Math.round(T.secs * 60),
    txt: (e.k === 'carton' ? 'Getting under the ' : 'Getting into the ') + T.n.toLowerCase(),
  });
  if (T.nIn) noise(g, px(g, o.b), pz(g, o.b), T.nIn, 'work');
  hideDoor(g, e, 1, HIDEC.arm); // he pulls the door or heaves the lid open while the time runs
  return true;
}
function applyBox(g, pick) {
  const s = g.s,
    o = op(g);
  if (!s.yard || !o || !alive(o) || s.over || s.drive || s.phase !== 'player' || o.st === ST.DOWN) return false;
  if (s.hide) return s.hide.worn ? hideOut(g) : false;
  if (s.busy) return false;
  if (pick != null) return boxPick(g, s.ents[pick]); // (version 132) ['Z', id]: fold up the carton lying here and pack it
  const e = boxesCarried(g).find((q) => q.eq); // (version 132) only the box he has equipped
  if (!e) return false;
  busyStart(g, {
    k: 'hide',
    c: e.id,
    n: Math.round(HIDEK.carton.secs * 60),
    txt: 'Opening out the box and getting under it',
  });
  return true;
}
// which of the dead see him right now: the same test as their own sight (wind-scent.js zSense), changing nothing
// (version 120) HELD OPEN A CRACK: his face is at the gap. Sight both ways is taken from one point just inside the gap: where he looks out from, and the
// one point on him the dead can see in at. Inside the side of a door's free edge at his eye height, or under the front edge of a lid. Shut, or the place
// over on its side, there is none, and the panels stop every line as before. The point's place inside is my choice.
function hideEye(g) {
  const s = g.s,
    H = s.hide;
  if (!H || H.worn || !H.crack || H.leaving != null) return null;
  const e = s.ents[H.id],
    T = HIDEK[e.k];
  if (!T.hg || hideOpen(g, e) < (0.5 * HIDEC.crack) / T.open) return null;
  if (hideAt(g, e).up < 0.9) return null;
  // from the wall it is beside, as that wall stands now (the floor can sit a few centimetres off the walls' middle): a door, the far side wall's front
  // edge, just inside it; a lid, the front wall's top, just behind it
  const F = g.w.F,
    k = T.fl > 0 ? 1 : 0,
    side = T.hg === 'side',
    b = e.parts[k + (side ? 2 : 4)],
    v = side
      ? qrotB(F, b, -(T.t / 2 + 0.02), Math.min(1.6, T.H - 0.2) - T.H / 2, T.D / 2 - T.t / 2)
      : qrotB(F, b, 0, T.H / 2 + 0.02, -(T.t / 2 + 0.03));
  return [F[b * S] + v[0], F[b * S + 1] + v[1], F[b * S + 2] + v[2]];
}
// a clear line from one of the dead's eyes to him: to his chest as ever, or, held open a crack, to his face at the gap
function hideLos(g, a, o) {
  const P = hideEye(g);
  if (!P) return los(g, a, o);
  const w = g.w,
    ax = px(g, a.b),
    ay = py(g, a.b) + w.F[a.b * S + O.HY] * 0.6,
    az = pz(g, a.b),
    dx = P[0] - ax,
    dy = P[1] - ay,
    dz = P[2] - az,
    d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
  return w.raycast(ax, ay, az, dx / d, dy / d, dz / d, d, a.b, o.b, [0, 0]) < 0;
}
function zSeesHim(g, e, o) {
  const V = zSight(g, e, o),
    ox = px(g, o.b),
    oz = pz(g, o.b),
    d = Math.hypot(ox - V.x, oz - V.z);
  if (!(d < V.R)) return false;
  const inCone =
    d < V.near ||
    !V.cone ||
    (Math.sin(V.yaw) * (ox - V.x) + Math.cos(V.yaw) * (oz - V.z)) / (d || 1) > Math.cos(V.half);
  return inCone && hideLos(g, e, o);
}
// (version 120) GETTING AT HIM IN THERE. One of the dead that knows he is in a place (it saw him get in, saw him through the crack, or saw the box move)
// goes to it and puts its hands on it. A hand that touches a panel takes hold as it takes hold of him: the same grip (OPB.gripN times the arm's strength),
// the same spring pulling hand and panel together, the same tiring and slipping. With hold of a door or a wall it pulls back, of a lid it heaves up
// (zReach). What gives is the physics: a door pulled harder than he holds it (HIDEC.arm) swings open; a seam pulled past what it holds (HIDEK seam)
// splits, and that panel comes away; the place is pulled over; the box is pulled off him. One that never saw him go in has nothing to put its hands to.
function zAtHide(g, e) {
  const H = g.s.hide;
  return H && e && e.sawIn === H.id ? g.s.ents[H.id] : null;
}
function hideLocal(F, b, x, y, z) {
  const o = b * S,
    r = o + O.R0,
    dx = x - F[o + O.PX],
    dy = y - F[o + O.PY],
    dz = z - F[o + O.PZ];
  return [
    F[r] * dx + F[r + 3] * dy + F[r + 6] * dz,
    F[r + 1] * dx + F[r + 4] * dy + F[r + 7] * dz,
    F[r + 2] * dx + F[r + 5] * dy + F[r + 8] * dz,
  ];
}
function hideWorld(F, b, l) {
  const o = b * S,
    r = o + O.R0;
  return [
    F[o + O.PX] + F[r] * l[0] + F[r + 1] * l[1] + F[r + 2] * l[2],
    F[o + O.PY] + F[r + 3] * l[0] + F[r + 4] * l[1] + F[r + 5] * l[2],
    F[o + O.PZ] + F[r + 6] * l[0] + F[r + 7] * l[1] + F[r + 8] * l[2],
  ];
}
function hidePartName(e, b) {
  const T = HIDEK[e.k],
    i = e.parts.indexOf(b),
    k = T.fl > 0 ? 1 : 0,
    nm = e.k === 'carton' ? 'box' : T.n.toLowerCase();
  if (b === e.door) return nm + (T.hg === 'lid' ? "'s lid" : "'s door");
  return nm + (i === k ? "'s top" : '');
}
// where a hand can take hold of a place: a flat face gives a hand nothing to close on, so only within a hand's breadth (8 cm, my number) of a panel's
// edge, or at a door's handle. A hand at the top edge of the front wall of a place with a lid has the lid's lip, which stands over it: the hold is on the lid.
function hideGripAt(g, e, b, x, y, z) {
  const F = g.w.F,
    q = b * S,
    h = [F[q + O.HX], F[q + O.HY], F[q + O.HZ]],
    l = hideLocal(F, b, x, y, z),
    th = h.indexOf(Math.min(h[0], h[1], h[2])),
    T = HIDEK[e.k],
    k = T.fl > 0 ? 1 : 0,
    near = (a) => a !== th && Math.abs(l[a]) > h[a] - 0.08;
  let ok = near(0) || near(1) || near(2);
  if (!ok && b === e.door && T.hg === 'side') ok = l[0] > h[0] * 0.45 && l[0] < h[0] * 0.8 && Math.abs(l[1]) < 0.15; // the handle
  if (!ok) return null;
  if (T.hg === 'lid' && b === e.parts[k + 4] && l[1] > h[1] - 0.08)
    return { tb: e.door, pl: hideLocal(F, e.door, x, y, z) };
  return { tb: b, pl: l };
}
// one hand's hold on a panel, for one substep: false when the hand is torn off it or tires
function zHoldPanel(g, m, h, dts) {
  const w = g.w,
    F = w.F,
    b = h.tb,
    q = b * S;
  if (!(F[q + O.MASS] > 0)) return false;
  w.inertia(b);
  const L = m.links[h.li],
    pw = zWorld(L, h.lp),
    px = pw.x * MS,
    py = pw.y * MS,
    pz = pw.z * MS,
    T = hideWorld(F, b, h.pl),
    dx = T[0] - px,
    dy = T[1] - py,
    dz = T[2] - pz,
    rx = T[0] - F[q + O.PX],
    ry = T[1] - F[q + O.PY],
    rz = T[2] - F[q + O.PZ],
    vpx = F[q + O.VX] + F[q + O.WY] * rz - F[q + O.WZ] * ry,
    vpy = F[q + O.VY] + F[q + O.WZ] * rx - F[q + O.WX] * rz,
    vpz = F[q + O.VZ] + F[q + O.WX] * ry - F[q + O.WY] * rx,
    lrx = pw.x - L.pos.x,
    lry = pw.y - L.pos.y,
    lrz = pw.z - L.pos.z,
    vhx = (L.v.x + L.w.y * lrz - L.w.z * lry) * MRS,
    vhy = (L.v.y + L.w.z * lrx - L.w.x * lrz) * MRS,
    vhz = (L.v.z + L.w.x * lry - L.w.y * lrx) * MRS,
    mo = 1 / Math.max(1e-6, F[q + O.IM]),
    cD = 2 * Math.sqrt(OPB.k * Math.min(mo, 4));
  let fx = OPB.k * dx + cD * (vpx - vhx),
    fy = OPB.k * dy + cD * (vpy - vhy),
    fz = OPB.k * dz + cD * (vpz - vhz);
  const fm = Math.hypot(fx, fy, fz),
    cap = OPB.gripN * h.str;
  if (fm > cap) {
    fx *= cap / fm;
    fy *= cap / fm;
    fz *= cap / fm;
    const st = Math.hypot(dx, dy, dz),
      keep = cap / OPB.k;
    if (st > keep) {
      // pulled past its grip, the hand slides along the panel
      const k = keep / st;
      h.pl = hideLocal(F, b, px + dx * k, py + dy * k, pz + dz * k);
    }
    h.strain = (h.strain || 0) + dts;
  } else h.strain = Math.max(0, (h.strain || 0) - dts * 0.5);
  if (Math.hypot(dx, dy, dz) > OPB.tearGap || h.strain > OPB.tire) return false;
  h.f = [fx, fy, fz]; // what the hand puts on the panel (kept for tools/hide-chase.cjs)
  const jx = fx * dts,
    jy = fy * dts,
    jz = fz * dts; // onto the hand toward the panel, and the same back onto the panel where it is held
  impAt(w, b, T[0], T[1], T[2], -jx, -jy, -jz);
  const Jx = jx / MIMP,
    Jy = jy / MIMP,
    Jz = jz / MIMP;
  L.v.x += Jx * L.invM;
  L.v.y += Jy * L.invM;
  L.v.z += Jz * L.invM;
  const tqx = lry * Jz - lrz * Jy,
    tqy = lrz * Jx - lrx * Jz,
    tqz = lrx * Jy - lry * Jx,
    I = L.invIw;
  L.w.x += I[0] * tqx + I[1] * tqy + I[2] * tqz;
  L.w.y += I[3] * tqx + I[4] * tqy + I[5] * tqz;
  L.w.z += I[6] * tqx + I[7] * tqy + I[8] * tqz;
  return true;
}
function hideIn(g, j) {
  const s = g.s,
    w = g.w,
    F = w.F,
    I = w.I,
    o = op(g),
    e = s.ents[j.c];
  if (!e || !o || !alive(o)) return;
  const T = HIDEK[e.k];
  if (e.k !== 'carton' && hideAt(g, e).up < 0.9) {
    radio(g, 'YOU', 'It has gone over. No getting into it now.');
    return;
  }
  if (e.hg != null && hideOpen(g, e) < 0.6) {
    hideDoor(g, e, 0, HIDEC.cat);
    radio(g, 'YOU', 'It will not open far enough to get in.');
    return;
  }
  for (const z of zEnts(g)) if (z.st !== ST.DOWN && zSeesHim(g, z, o)) z.sawIn = e.id; // it watched him go in
  if (o.stk) {
    F[o.b * S + O.FR] = o.fr0;
    o.stk = 0;
  }
  s.stick = null;
  s.pf = null;
  s.burst = null;
  const b = o.b * S;
  if (e.k === 'carton') {
    // (version 132) opening it out and getting under it creases and tears the board; worn through, it comes apart in his hands
    if (boxWear(g, e, BOXW.on)) return;
    // he crouches where he is and the box goes over him, held off the ground from inside
    if ((o.stance | 0) !== T.stn) setStanceBody(g, o, T.stn);
    const f = fwdOf(w, o.b),
      l = Math.hypot(f[0], f[2]) || 1;
    e.folded = 0;
    hideBuild(g, e, F[b + O.PX], HIDEC.lift, F[b + O.PZ], f[0] / l, f[2] / l);
    e.split = 0;
    e.sf = [];
    // he holds it from inside: each step it goes where his hands put it (hideHold), and what it takes to do that is measured
    s.hide = { id: e.id, k: e.k, worn: 1, t0: s.steps | 0, v: [F[b + O.VX], F[b + O.VY], F[b + O.VZ]] };
    hideHold(g, o, s.hide, e);
  } else {
    const A = hideAt(g, e),
      h = STN_H[T.stn],
      fy = F[e.b * S + O.PY] + T.t / 2 + h[1] + 0.004;
    if ((o.stance | 0) !== T.stn) setStanceBody(g, o, T.stn);
    w.setPos(o.b, A.x, fy, A.z);
    w.setVel(o.b, 0, 0, 0);
    if (T.stn === 2)
      faceBody(w, o.b, A.fz, -A.fx); // lying, his length along the dumpster's
    else faceBody(w, o.b, A.fx, A.fz); // facing the door
    hideTilt(g, o, true);
    s.hide = { id: e.id, k: e.k, t0: s.steps | 0, crack: 0 };
    hideDoor(g, e, 0, hideGrip(e)); // and pulls it shut over him
  }
  if (o.gun) {
    // his gun is in his hands in there: it is kept out of the solver while he is shut in (it would otherwise press through the panels he is held in by)
    const gb = o.gun.b;
    I[gb * NI + IO.FL] |= FL.F_GHOST;
    w.setPos(gb, F[b + O.PX], F[b + O.PY], F[b + O.PZ]);
    w.setVel(gb, 0, 0, 0);
  }
  w.wake(o.b);
  radio(g, 'YOU', T.in);
}
// GETTING OUT: out of the door onto the ground before it, if that ground is clear; from under the box, the box comes off and is folded
function hideOut(g) {
  const s = g.s,
    w = g.w,
    F = w.F,
    I = w.I,
    o = op(g),
    H = s.hide,
    e = s.ents[H.id],
    T = HIDEK[e.k],
    b = o.b * S;
  let x = F[b + O.PX],
    z = F[b + O.PZ],
    y = STN_H[0][1] + 0.002;
  if (H.worn) {
    hideFold(g, e);
    boxWear(g, e, BOXW.off); // (version 132) taken off and folded again
  } else {
    const A = hideAt(g, e),
      dn = qrotB(F, e.b, 0, 0, 1); // the way the door faces now, the place standing or not
    if (dn[1] < -0.5) {
      radio(g, 'YOU', 'It has gone over onto its door. The door will not open.');
      return false;
    }
    // out onto the ground on the door's side; when the door faces the sky (the place on its back) he climbs out over the side he faces
    let ux = dn[0],
      uz = dn[2];
    if (Math.hypot(ux, uz) < 0.5) {
      const f = fwdOf(w, o.b);
      ux = f[0];
      uz = f[2];
    }
    const ul = Math.hypot(ux, uz) || 1,
      ext = A.up > 0.9 ? T.D / 2 : Math.max(T.D, T.H) / 2,
      cx = F[b + O.PX],
      cz = F[b + O.PZ],
      d0 = ext + 0.02,
      d1 = ext + HIDEC.out + 0.3;
    ux /= ul;
    uz /= ul;
    const gy = A.up > 0.9 ? F[e.b * S + O.PY] - (T.fl - T.t / 2) : 0; // the ground under it
    x = (A.up > 0.9 ? A.x : cx) + ux * (ext + HIDEC.out);
    z = (A.up > 0.9 ? A.z : cz) + uz * (ext + HIDEC.out);
    if (A.up > 0.9) [x, z] = hideSpot(e, A);
    y += gy;
    for (const hy of [0.3, 1.0, 1.6]) {
      const hb = w.raycastSolid(
        (A.up > 0.9 ? A.x : cx) + ux * d0,
        gy + hy,
        (A.up > 0.9 ? A.z : cz) + uz * d0,
        ux,
        0,
        uz,
        d1 - d0,
        o.b,
      );
      if (hb >= 0 && w.I[hb * NI + IO.OW] !== e.id) {
        radio(g, 'YOU', 'Something is in the way outside. You stay in.');
        H.leaving = null;
        hideDoor(g, e, H.crack ? 'crack' : 0, hideGrip(e));
        return false;
      }
    }
    for (const zz of zEnts(g)) {
      const m = zOf(g, zz);
      if (m && Math.hypot(m.hull.pos.x / 4 - x, m.hull.pos.z / 4 - z) < 0.6) {
        radio(g, 'YOU', 'One of them is right outside. You stay in.');
        H.leaving = null;
        hideDoor(g, e, H.crack ? 'crack' : 0, hideGrip(e));
        return false;
      }
    }
    hideTilt(g, o, false);
    setStanceBody(g, o, 0);
    w.setPos(o.b, x, y, z);
    w.setVel(o.b, 0, 0, 0);
    faceBody(w, o.b, ux, uz);
  }
  hideGunBack(g, o);
  s.hide = null;
  for (const z of zEnts(g)) z.sawIn = null;
  if (!H.worn) hideDoor(g, e, 0, HIDEC.cat); // he pushes it to behind him; the catch holds it
  if (T.nOut && H.worn) noise(g, x, z, T.nOut, 'work');
  w.wake(o.b);
  if (e.st === ST.OK) radio(g, 'YOU', T.out + (H.worn ? ' ' + boxLeftWords(e) : '')); // (version 132) fallen apart, it said so itself
  return true;
}
// his gun back in his hands, a solid body again
function hideGunBack(g, o) {
  const w = g.w,
    F = w.F,
    I = w.I,
    b = o.b * S;
  if (o.gun) {
    const gb = o.gun.b,
      P = GUNB.piv[o.stance | 0],
      pw = qrotB(F, o.b, P[0], P[1], P[2]),
      fz = qrotB(F, o.b, 0, 0, 1),
      Pr = gunProf(o.gun.wid),
      d = Pr.cz - Pr.pz;
    w.setPose(
      gb,
      F[b + O.PX] + pw[0] + fz[0] * d,
      F[b + O.PY] + pw[1] + fz[1] * d,
      F[b + O.PZ] + pw[2] + fz[2] * d,
      F[b + O.QW],
      F[b + O.QX],
      F[b + O.QY],
      F[b + O.QZ],
    );
    w.setVel(gb, 0, 0, 0);
    I[gb * NI + IO.FL] &= ~FL.F_GHOST;
    w.wake(gb);
  }
}
// the box where his hands hold it: over him, its walls' feet HIDEC.lift off the ground, turned as he is, moving as he moves
function hideHold(g, o, H, e) {
  const w = g.w,
    F = w.F,
    b = o.b * S,
    f = fwdOf(w, o.b),
    l = Math.hypot(f[0], f[2]) || 1,
    fx = f[0] / l,
    fz = f[2] / l,
    q = yawQ(fx, fz),
    P = hidePanels(HIDEK[e.k]),
    gy = F[b + O.PY] - F[b + O.HY]; // the ground under his feet
  for (let i = 0; i < P.length; i++) {
    const p = P[i],
      c = hideW(F[b + O.PX], F[b + O.PZ], fx, fz, p[0], p[2]),
      pb = e.parts[i],
      k = pb * S;
    w.setPose(pb, c[0], gy + HIDEC.lift + p[1], c[1], q[0], q[1], q[2], q[3]);
    w.setVel(pb, F[b + O.VX], F[b + O.VY], F[b + O.VZ]);
    F[k + O.WX] = F[k + O.WY] = F[k + O.WZ] = 0;
  }
  H.v = [F[b + O.VX], F[b + O.VY], F[b + O.VZ]];
}
// what his hands had to give the box over the last step to keep it where it was held: its mass times how far the solver moved it off the way he was going
// (with its own weight taken out), over the step. Past HIDEC.hold it is out of his hands.
function hideTug(g, H, e) {
  const F = g.w.F;
  let x = 0,
    y = 0,
    z = 0;
  for (const pb of e.parts) {
    const k = pb * S,
      m = F[k + O.MASS];
    x += m * (F[k + O.VX] - H.v[0]);
    y += m * (F[k + O.VY] - H.v[1] + C.GRAV * DT);
    z += m * (F[k + O.VZ] - H.v[2]);
  }
  H.J = [x, y, z];
  return Math.hypot(x, y, z) / DT;
}
// each step: the box held on him, or knocked off him; shut in a place, he stays as he is
function hideStep(g) {
  const s = g.s,
    H = s.hide,
    w = g.w,
    o = op(g);
  if (!H) return;
  {
    // (version 120) a seam of the place he is in has split: said once for each
    const e = s.ents[H.id];
    let n = 0;
    for (const j of e.welds || []) if (!w.JI[j * C.JNI + 2]) n++;
    if (n > (e.split | 0)) {
      const nm = e.k === 'carton' ? 'box' : HIDEK[e.k].n.toLowerCase(),
        half = (k) => k * 2 >= e.welds.length;
      if (!e.split) radio(g, 'YOU', 'The ' + nm + ' is coming apart.');
      else if (half(n) && !half(e.split))
        radio(g, 'YOU', 'The ' + nm + ' is falling to pieces. You can get out through it.');
      e.split = n;
    }
  }
  if (!o || !alive(o)) {
    if (!H.worn && o) hideTilt(g, o, false);
    s.hide = null;
    return;
  }
  if (!H.worn) {
    s.stick = null;
    if (H.leaving != null) {
      // getting out: once the door or lid is open far enough he climbs out; if it will not open in 2 s (something against it), he stays in
      const he = s.ents[H.id];
      if (hideOpen(g, he) >= 0.6 || (he.split | 0) * 2 >= (he.welds || []).length)
        hideOut(g); // or through it, half its seams gone
      else if ((s.steps | 0) - H.leaving > 120) {
        H.leaving = null;
        hideDoor(g, he, H.crack ? 'crack' : 0, hideGrip(he));
        radio(g, 'YOU', 'It will not open. Something is against it.');
      }
    }
    return;
  }
  const e = s.ents[H.id],
    tug = hideTug(g, H, e);
  H.tug = Math.round(tug);
  if (tug > HIDEC.hold || (e.split | 0) * 2 >= (e.welds || []).length || (e.wear || 0) >= 0.999) {
    // (version 120) or torn in pieces: nothing left to hold over himself
    // knocked out of his hands: it goes where the knock sent it
    const gb = o.gun ? o.gun.b : -1;
    if (gb >= 0) {
      w.I[gb * NI + IO.FL] &= ~FL.F_GHOST;
      w.wake(gb);
    }
    s.hide = null;
    for (const z of zEnts(g)) z.sawIn = null;
    const torn = !(tug > HIDEC.hold);
    radio(g, 'YOU', torn ? 'The box is torn to pieces off you.' : 'The box is knocked off you.');
    // (version 132) knocked off, it lies where it went, to be picked up again if it stands it; torn to pieces, it is done
    e.eq = 0;
    if (!boxWear(g, e, torn ? 1 : BOXW.knock)) radio(g, 'YOU', 'It lies where it fell. ' + boxLeftWords(e));
    return;
  }
  // what his hands gave the box, the box gave him back: a shove on the box moves him (level only; the floor takes the rest)
  w.applyImpulse(o.b, -H.J[0], 0, -H.J[2]);
  hideHold(g, o, H, e);
}
// what the dead make of the box he wears: seen moving, it is him
function zSeesBox(g, e, o) {
  const s = g.s,
    H = s.hide;
  if (!H || !H.worn) return false;
  const w = g.w,
    F = w.F,
    c = s.ents[H.id],
    b = c.b * S;
  if (Math.hypot(F[b + O.VX], F[b + O.VZ]) < HIDEC.seen) return false;
  const V = zSight(g, e, o),
    bx = F[b + O.PX],
    by = F[b + O.PY] - 0.3,
    bz = F[b + O.PZ],
    d = Math.hypot(bx - V.x, bz - V.z);
  if (!(d < V.R)) return false;
  if (
    !(
      d < V.near ||
      !V.cone ||
      (Math.sin(V.yaw) * (bx - V.x) + Math.cos(V.yaw) * (bz - V.z)) / (d || 1) > Math.cos(V.half)
    )
  )
    return false;
  const ax = px(g, e.b),
    ay = py(g, e.b) + F[e.b * S + O.HY] * 0.6,
    az = pz(g, e.b),
    dx = bx - ax,
    dy = by - ay,
    dz = bz - az,
    dl = Math.hypot(dx, dy, dz) || 1,
    hb = w.raycast(ax, ay, az, dx / dl, dy / dl, dz / dl, dl, e.b, c.b, [0, 0]);
  return hb < 0 || w.I[hb * NI + IO.OW] === c.id;
}
// the USE card: get out, get in, get under, or put the carried box on
function hideUse(g) {
  const s = g.s,
    o = op(g);
  if (!s.yard || !o) return null;
  if (s.hide) {
    const e = s.ents[s.hide.id],
      T = HIDEK[e.k];
    return {
      eid: e.id,
      cmd: s.hide.worn ? ['Z'] : s.hide.leaving != null ? null : ['Y'],
      name: T.n,
      act: s.hide.worn ? 'TAKE THE BOX OFF' : s.hide.leaving != null ? 'GETTING OUT' : 'GET OUT',
      tool: s.hide.worn
        ? 'Folded and carried'
        : T.hg === 'lid'
          ? 'Push the lid up and climb out'
          : 'Push the door open and step out',
      skill: '',
      note: s.hide.worn
        ? 'Still, it is a box. Moving, it draws the eye. ' + boxLeftWords({ wear: (e.wear || 0) + BOXW.off }) // counted from when it is off again
        : s.hide.crack
          ? 'Held open a crack. You can see out, and they can see in.'
          : 'Shut, they cannot see you. Your smell still gets out.',
      crack: s.hide.worn ? null : s.hide.crack ? 1 : 0,
      noise: T.nOut,
    };
  }
  const e = hideNear(g);
  if (!e) return null;
  const T = HIDEK[e.k],
    prone = o.stance === STANCE.PRONE;
  if (e.k === 'carton')
    // (version 132) a carton lying about is folded flat and packed; it goes on from the kit
    return {
      eid: e.id,
      cmd: ['Z', e.id],
      name: T.n,
      act: 'PICK UP',
      tool: 'Fold it flat and pack it.',
      skill: '',
      note: 'Equip it in your kit, then PUT IT ON there. ' + boxLeftWords(e),
      noise: 2,
    };
  return {
    eid: e.id,
    cmd: prone ? null : ['Y'],
    name: T.n,
    act: 'HIDE',
    tool: T.what + '. ' + hideSecs(T.secs),
    skill: '',
    note: 'Unseen once inside. Smell still gets out.',
    noise: T.nIn,
    why: prone ? 'Not while prone' : '',
  };
}
// how long getting in takes, in words
function hideSecs(t) {
  return t < 1.2 ? 'Takes a moment.' : t < 1.8 ? 'Takes a second or two.' : 'Takes a couple of seconds.';
}
function boxUse(g) {
  const s = g.s,
    o = op(g);
  if (!s.yard || !o || s.hide || s.drive || s.busy) return null;
  const e = boxesCarried(g).find((q) => q.eq); // (version 132) only the box he has equipped
  if (!e) return null;
  return {
    eid: e.id,
    cmd: ['Z'],
    name: 'Large carton, folded',
    act: 'PUT THE BOX ON',
    tool: 'Crouch under it. ' + hideSecs(HIDEK.carton.secs),
    skill: '',
    note: 'Still, it is a box. Moving, it draws the eye. ' + boxLeftWords(e),
    noise: 0,
  };
}
