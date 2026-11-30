// game.js, part: things already rigged in the yard that kill by falling or swinging once he lets them go. The parts are joined in the order src/sources.json lists and share one scope.
// =============================== RIGS =================================
// A rig is real bodies that were in the yard before he came: a steel frame, something heavy hung from it, and one rope that holds it there. He sets nothing up.
// He cuts the rope with a blade where it is made fast, or a round cuts it, and from then on the solver has the load: it falls or swings, and what it meets it meets
// as any body meets another.
// THE SUSPENDED LOAD: a frame of two posts and a beam, a load hung under the middle of the beam on a rope that runs over a block on the beam, along it to the head of a post, and from there down to a stake some metres off, where it is made fast.
// THE HANGING WEIGHT: the same frame, a weight on a chain from the beam, drawn back to one side and held there by a tie rope that runs through a ring on a third post
// and down to a cleat. Let go, it swings through the gap between the posts and comes back.
// HOW THE ROPE HOLDS: the rope does not stretch and weighs nothing next to what it carries, so it is a straight pull from the block (or the ring) to the load. That pull
// is one of the solver's point locks between the frame and the load, and the force in it each step is the rope's tension. The lock breaks by the solver's own rule when
// that force passes what the rope has left. The run from the block down to the cleat is made fast to a fixed frame, so it adds nothing to the motion: it is where the
// rope can be reached and cut, and a cut there lets the whole rope run free through the block.
// A ROUND ON THE ROPE: the round's path this step and the rope are two straight lines; where they pass closer than the two half-widths, the round cuts the share of
// the rope's cross-section its own width covers, and the rope keeps that share less of its strength there. Hits within RIGC.near of each other along the rope add up.
// WHAT THE LOAD DOES TO THE DEAD: the contact is the solver's (the zombies' world, both ways: the load is slowed by what it lands on). Each step, for each part it
// presses, the energy lost in that contact is half the push the solver made there times the speed the two closed at before the step. That energy goes into the part
// through the same code as a blunt blow (flesh crushed, bone broken, skull and brain), and it counts toward death from wounds in full on head, chest and belly and
// by ZDIE.limb on limbs, as a round's does. A part caught between the load and the ground takes all the load has left, because the solver's push there is what stops it.
// WHAT I LEFT SIMPLE, all of it my choice: the frames are fixed and cannot be brought down; the load is one solid block (bricks do not scatter, an engine does not
// break); a load hangs as if on a stiff link from the block, so it does not turn on its hook; the rope is not there once cut; a chain cannot be cut or shot through;
// the block and the ring have no friction. Every size, weight and strength below is my number, the weights and the rope's strength within published ranges.
const RIGC = {
  frame: { post: 0.07, beam: 0.09, half: 1.5 },
  rope: { d: 0.014, hold: 30000 }, // a 14 mm polyester rope: its breaking load, newtons
  hoist: { n: 'Hoist rope', top: 5.0, clear: 3.1, cleat: 1.0, far: [7, 6, 5] }, // far: how far from the post the stake stands where the rope is made fast, metres: the first that has room
  swing: { n: 'Tie rope', top: 6.0, reach: 4.6, ang: 1.25, out: 1.2, up: 0.4, cleat: 1.1 },
  load: {
    engine: { n: 'Truck engine', kg: 560, hx: 0.55, hy: 0.42, hz: 0.36 }, // a six-cylinder diesel with its flywheel housing: 1.1 m long; the weight is my number in the range makers publish for such engines
    block: { n: 'Concrete block', kg: 920, hx: 0.4, hy: 0.3, hz: 0.4 }, // 0.8 x 0.6 x 0.8 m of concrete at 2,400 kg a cubic metre
    bricks: { n: 'Pallet of bricks', kg: 780, hx: 0.55, hy: 0.42, hz: 0.45 },
    drum: { n: 'Drum of concrete', kg: 480, hx: 0.29, hy: 0.44, hz: 0.29 },
    jeep: { n: 'Jeep', kg: 1100, hx: 0.85, hy: 0.3, hz: 1.6 }, // (version 103) never hung: rigTouch works out what the jeep does to the dead it meets (jeep.js)
  },
  cut: { knife: 1.5, hatchet: 0.6, noise: 3 }, // seconds to cut a loaded rope through at Hand weapons 50
  // what a part bears before it is crushed, newtons: my numbers, from memory of published tests on people (skull and chest about 3 to 5 kN, pelvis about 8 kN, the long
  // bones a few kN across the shaft); give: how far the load sinks into a part that gives way, as a share of its thickness (my guess)
  crush: {
    N: {
      head: 5000,
      chest: 3300,
      pelvis: 8000,
      thigh: 4500,
      shank: 3500,
      foot: 2500,
      uarm: 2500,
      farm: 1500,
      hand: 1000,
    },
    give: 0.4,
    down: 0.7,
    steps: 4,
    rest: 60,
  },
  behind: 0.7, // the cleat lies within 45 degrees of straight behind the zombie under the load (the cosine)
  near: 0.03,
  aim: 0.6,
  quiet: 3.5,
  minJ: 15, // a meeting that lost less than this in a part leaves no wound
  span: 12, // a part pressed for longer than this many of the zombies' steps (0.05 s) has what it took so far handed over, and the count starts again
  minV: 0.3,
  apart: 7,
};
for (const k in RIGC.load)
  BLOW['rig_' + k] = { n: RIGC.load[k].n.toLowerCase(), ty: 'blunt', m: RIGC.load[k].kg, d: 0.1, cl: 0.15 }; // what meets the part: a hand's breadth of a flat face or an edge
function rigQ(ux, uz, tilt) {
  // the frame's turn about the upright (its beam along (ux, uz)), then a lean of tilt radians about the beam
  const a = yawQ(ux, uz);
  if (!tilt) return a;
  const h = tilt / 2,
    sn = Math.sin(h),
    b = [Math.cos(h), ux * sn, 0, uz * sn];
  return [
    b[0] * a[0] - b[1] * a[1] - b[2] * a[2] - b[3] * a[3],
    b[0] * a[1] + b[1] * a[0] + b[2] * a[3] - b[3] * a[2],
    b[0] * a[2] - b[1] * a[3] + b[2] * a[0] + b[3] * a[1],
    b[0] * a[3] + b[1] * a[2] - b[2] * a[1] + b[3] * a[0],
  ];
}
function rigList(g) {
  if (!g._rigL || g._rigN !== g.s.ents.length) {
    g._rigL = g.s.ents.filter((e) => e.t === 'rig');
    g._rigN = g.s.ents.length;
  }
  return g._rigL;
}
// where the rope runs, as straight pieces [x0, y0, z0, x1, y1, z1]: from the load to the block or ring, and from there to the cleat
function rigRope(g, e) {
  const F = g.w.F,
    o = e.load * S,
    r = o + O.R0,
    hy = F[o + O.HY],
    P = e.P,
    C = e.C;
  if (e.k === 'logs')
    return [
      [C[0], C[1], C[2], P[0], P[1], P[2]],
      [P[0], P[1], P[2], F[o + O.PX], F[o + O.PY], F[o + O.PZ]],
    ]; // from the stake's head down to its foot, and along the slope under the logs to the chock
  if (e.k === 'hoist') {
    const tx = F[o + O.PX] + F[r + 1] * hy,
      ty = F[o + O.PY] + F[r + 4] * hy,
      tz = F[o + O.PZ] + F[r + 7] * hy;
    return [
      [tx, ty, tz, P[0], P[1], P[2]],
      [P[0], P[1], P[2], e.T[0], e.T[1], e.T[2]],
      [e.T[0], e.T[1], e.T[2], C[0], C[1], C[2]],
    ];
  }
  const dx = P[0] - F[o + O.PX],
    dy = P[1] - F[o + O.PY],
    dz = P[2] - F[o + O.PZ],
    dl = Math.hypot(dx, dy, dz) || 1,
    k = Math.min(1, (F[o + O.HX] * 1.1) / dl);
  return [
    [F[o + O.PX] + dx * k, F[o + O.PY] + dy * k, F[o + O.PZ] + dz * k, P[0], P[1], P[2]],
    [P[0], P[1], P[2], C[0], C[1], C[2]],
  ];
}
function rigsPlace(g, ent, seed) {
  if (G._noRigs) return; // for measuring the yard without them
  const s = g.s,
    w = g.w,
    M = g.M,
    R = YARD / 2,
    F = w.F,
    rk = new RNG((seed ^ 0x51c6) >>> 0),
    occ = [];
  for (const e of s.ents) {
    if (e.b == null || e.t === 'op' || e.t === 'zdead' || e.t === 'glass' || e.t === 'cartop' || e.t === 'proj')
      continue;
    w.inertia(e.b);
    const q = e.b * S,
      r = q + O.R0,
      ax = Math.abs(F[r]) * F[q + O.HX] + Math.abs(F[r + 2]) * F[q + O.HZ],
      az = Math.abs(F[r + 6]) * F[q + O.HX] + Math.abs(F[r + 8]) * F[q + O.HZ];
    occ.push([F[q + O.PX] - ax, F[q + O.PZ] - az, F[q + O.PX] + ax, F[q + O.PZ] + az]);
  }
  occ.push([M.start[0] - 2.5, M.start[1] - 2.5, M.start[0] + 2.5, M.start[1] + 2.5]);
  const Z = zEnts(g).map((e) => {
    const m = zOf(g, e),
      fl = m ? Math.hypot(m.hull.R[6], m.hull.R[8]) || 1 : 1;
    return [px(g, e.b), pz(g, e.b), m ? m.hull.R[6] / fl : 0, m ? m.hull.R[8] / fl : 1]; // where it stands and the way it faces
  });
  const free = (x, z, r, zi) =>
    Math.abs(x) < R - 0.8 - r &&
    Math.abs(z) < R - 0.8 - r &&
    !M.nav[cellOf(x, z)] &&
    !hillIn(M, x, z, r + 0.5) &&
    !((M.lay && M.lay.walls) || []).some(
      (q) => x + r > q.keep[0] && x - r < q.keep[2] && z + r > q.keep[1] && z - r < q.keep[3],
    ) && // (version 96) no frame on the ground a brick wall or the shed keeps clear
    !((M.lay && M.lay.res) || []).some((o) => x + r > o[0] && x - r < o[2] && z + r > o[1] && z - r < o[3]) && // (version 104) nor on the road or the forecourt
    !occ.some((o) => x + r > o[0] && x - r < o[2] && z + r > o[1] && z - r < o[3]) &&
    !Z.some((q, i) => i !== zi && Math.hypot(q[0] - x, q[1] - z) < r + 0.6);
  const quiet = (x, z, zi) => !Z.some((q, i) => i !== zi && Math.hypot(q[0] - x, q[1] - z) < RIGC.quiet); // where he stands to cut: none of the other dead close by
  const own = (b, e) => (w.I[b * NI + IO.OW] = e.id),
    FR = RIGC.frame,
    order = Z.map((q, i) => i).slice(1); // not the nearest: the opening belongs to it
  for (let i = order.length - 1; i > 0; i--) {
    const j = rk.int(i + 1),
      t = order[i];
    order[i] = order[j];
    order[j] = t;
  }
  // (version 105) no hung loads are set out: he asked for the drop traps to go. Their code stays (kinds 'hoist' and 'swing'); the hill's log pile is hills.js. Nothing was posted for
  // them: each was built over one of the dead where it already stood, so the dead and the ground are as the layout left them.
  const kinds = [];
  let nth = 0;
  const made = [];
  const frame = (e, cx, cz, ux, uz, top) => {
    const q = yawQ(ux, uz);
    e.posts = [];
    for (const sg of [-1, 1]) {
      const b = w.addBox(cx + ux * sg * FR.half, top / 2, cz + uz * sg * FR.half, FR.post, top / 2, FR.post, 0, {
        kind: K.CRATE,
        friction: 0.6,
        q,
      });
      own(b, e);
      e.posts.push(b);
      occ.push([
        cx + ux * sg * FR.half - 0.3,
        cz + uz * sg * FR.half - 0.3,
        cx + ux * sg * FR.half + 0.3,
        cz + uz * sg * FR.half + 0.3,
      ]);
      M.nav[cellOf(cx + ux * sg * FR.half, cz + uz * sg * FR.half)] = 1; // on the route map, so the dead walk round a post, not into it
    }
    e.beam = w.addBox(cx, top + FR.beam, cz, FR.post, FR.beam, FR.half + FR.post, 0, {
      kind: K.CRATE,
      friction: 0.6,
      q,
    });
    own(e.beam, e);
  };
  for (const kind of kinds) {
    let done = false;
    for (const zi of order) {
      if (done) break;
      const cx = Math.round(Z[zi][0] * 100) / 100,
        cz = Math.round(Z[zi][1] * 100) / 100;
      if (made.some((q) => Math.hypot(q[0] - cx, q[1] - cz) < RIGC.apart)) continue;
      const k0 = rk.int(16);
      for (let k = 0; k < 16 && !done; k++) {
        const a = ((k0 + k) % 16) * (Math.PI / 8),
          ux = Math.round(Math.sin(a) * 1e4) / 1e4,
          uz = Math.round(Math.cos(a) * 1e4) / 1e4,
          vx = -uz,
          vz = ux,
          ok = (t, d, r) => free(cx + ux * t + vx * d, cz + uz * t + vz * d, r, zi);
        if (!ok(-FR.half, 0, 0.3) || !ok(FR.half, 0, 0.3)) continue;
        if (kind === 'hoist' && ux * Z[zi][2] + uz * Z[zi][3] < RIGC.behind) continue; // (version 96) the cleat goes on the post behind the one under the load, so he can come up to it out of its sight
        if (kind === 'hoist') {
          const H = RIGC.hoist,
            lk = ['engine', rk.int(2) ? 'bricks' : 'block', 'engine'][nth],
            Ld = RIGC.load[lk];
          // (version 96) the rope runs over the block, along the beam and from the head of the post down to a stake some metres off behind the zombie: he cuts it there
          let far = 0;
          for (const d of H.far)
            if (
              !far &&
              ok(-FR.half - d, 0, 0.35) &&
              ok(-FR.half - d - 0.7, 0, 0.35) &&
              quiet(cx - ux * (FR.half + d + 0.6), cz - uz * (FR.half + d + 0.6), zi)
            )
              far = d;
          if (!ok(0, 0, 0.8) || !far) continue;
          const e = ent({ t: 'rig', k: 'hoist', lk, st: ST.OK, u: [ux, uz], hits: [], cutS: 0 });
          frame(e, cx, cz, ux, uz, H.top);
          e.load = w.addBox(cx, H.clear + Ld.hy, cz, Ld.hx, Ld.hy, Ld.hz, Ld.kg, {
            kind: K.CRATE,
            friction: 0.6,
            restitution: 0.02,
            group: 851, // the dead's own group: the main world leaves the load and their parts to the zombies' world, where each can move the other
            q: yawQ(ux, uz),
          });
          own(e.load, e);
          e.P = [cx, H.top, cz];
          e.T = [cx - ux * FR.half, H.top, cz - uz * FR.half]; // the head of the post, where the rope turns down toward the stake
          e.C = [cx - ux * (FR.half + far), H.cleat, cz - uz * (FR.half + far)];
          e.stake = w.addBox(
            e.C[0] + ux * 0.09,
            H.cleat / 2 + 0.1,
            e.C[2] + uz * 0.09,
            0.05,
            H.cleat / 2 + 0.1,
            0.05,
            0,
            { kind: K.CRATE, friction: 0.6, q: yawQ(ux, uz) },
          );
          own(e.stake, e);
          occ.push([e.C[0] - 0.3, e.C[2] - 0.3, e.C[0] + 0.3, e.C[2] + 0.3]);
          M.nav[cellOf(e.C[0], e.C[2])] = 1;
          e.j = w.joint(e.beam, e.load, cx, H.top, cz, RIGC.rope.hold, undefined, false);
          e.b = w.addBox(e.C[0], e.C[1], e.C[2], 0.04, 0.1, 0.04, 0, { kind: K.CRATE, friction: 0.6, q: yawQ(ux, uz) });
          own(e.b, e);
          w.I[e.b * NI + IO.FL] |= FL.F_GHOST; // the cleat is a place, not an obstacle: a round reaches the rope on it
          e.tens = Math.round(Ld.kg * 9.81);
          nth++;
          made.push([cx, cz]);
          done = true;
        } else {
          const W = RIGC.swing,
            Ld = RIGC.load.drum,
            sg = rk.int(2) ? 1 : -1,
            out = W.reach * Math.sin(W.ang),
            y = W.top - W.reach * Math.cos(W.ang);
          let clear = true;
          for (let d = -out - 0.6; d <= out + W.out + 0.9 && clear; d += 0.6)
            if (Math.abs(d) > 0.5 && !ok(0, d * sg, 0.55)) clear = false;
          if (!clear || !quiet(cx + vx * sg * (out + W.out + 0.5), cz + vz * sg * (out + W.out + 0.5), zi)) continue;
          const e = ent({ t: 'rig', k: 'swing', lk: 'drum', st: ST.OK, u: [ux, uz], hits: [], cutS: 0 });
          frame(e, cx, cz, ux, uz, W.top);
          const wx = cx + vx * sg * out,
            wz = cz + vz * sg * out,
            tx = cx + vx * sg * (out + W.out),
            tz = cz + vz * sg * (out + W.out);
          e.load = w.addBox(wx, y, wz, Ld.hx, Ld.hy, Ld.hz, Ld.kg, {
            kind: K.CRATE,
            friction: 0.6,
            restitution: 0.02,
            group: 851,
            q: rigQ(ux, uz, -sg * W.ang), // leaning along its chain
          });
          own(e.load, e);
          e.tie = w.addBox(tx, (y + W.up) / 2, tz, FR.post, (y + W.up) / 2, FR.post, 0, {
            kind: K.CRATE,
            friction: 0.6,
            q: yawQ(ux, uz),
          });
          own(e.tie, e);
          occ.push([tx - 0.3, tz - 0.3, tx + 0.3, tz + 0.3]);
          M.nav[cellOf(tx, tz)] = 1;
          e.A = [cx, W.top, cz]; // where the chain hangs from
          e.P = [tx, y + W.up + 0.04, tz]; // the ring on the post's top
          e.C = [tx + vx * sg * (FR.post + 0.03), W.cleat, tz + vz * sg * (FR.post + 0.03)];
          e.ch = w.joint(e.beam, e.load, cx, W.top, cz, 1e9, undefined, false);
          e.j = w.joint(e.tie, e.load, e.P[0], e.P[1], e.P[2], RIGC.rope.hold, undefined, false);
          e.b = w.addBox(e.C[0], e.C[1], e.C[2], 0.04, 0.1, 0.04, 0, { kind: K.CRATE, friction: 0.6, q: yawQ(ux, uz) });
          own(e.b, e);
          w.I[e.b * NI + IO.FL] |= FL.F_GHOST; // the cleat is a place, not an obstacle: a round reaches the rope on it
          {
            // what the tie rope carries, from the weight at rest between its chain and its tie: the two pulls, each along its own line, add up to the weight
            const a = [-out / W.reach, (W.top - y) / W.reach],
              bl = Math.hypot(W.out, W.up + 0.04),
              b = [W.out / bl, (W.up + 0.04) / bl],
              t1 = (Ld.kg * 9.81) / (a[1] - (a[0] * b[1]) / b[0]);
            e.tens = Math.round((-a[0] * t1) / b[0]);
          }
          made.push([cx, cz]);
          done = true;
        }
      }
    }
  }
  s.rigs = made.length;
}
function rigTension(g, e) {
  return e.tens; // the rope's pull with the load at rest, newtons (worked out when the rig was made)
}
function rigLoose(g, e, how) {
  const w = g.w;
  if (e.st !== ST.OK) return;
  e.st = ST.DOWN;
  e.how = how;
  e.at = g.s.steps | 0;
  w.cutJoint(e.j);
  for (const b of rigBods(e)) w.wake(b);
  noise(g, e.C[0], e.C[2], 6, 'impact');
}
// the rope where it is made fast, as something to lay the sights on: the cleat's body, when the aim's point on the ground is within RIGC.aim of it
function rigAim(g, x, z) {
  if (!g.s.rigs) return -1;
  for (const e of rigList(g)) if (e.st === ST.OK && Math.hypot(e.C[0] - x, e.C[2] - z) < RIGC.aim) return e.b;
  return -1;
}
function rigNear(g) {
  const o = op(g);
  if (!o || !g.s.rigs) return null;
  const x = px(g, o.b),
    z = pz(g, o.b);
  let best = null,
    bd = 1.4;
  for (const e of rigList(g)) {
    if (e.st !== ST.OK) continue;
    const d = Math.hypot(e.C[0] - x, e.C[2] - z);
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  return best;
}
function rigBlade(s) {
  const all = s.kit.ready.concat(s.kit.pack);
  return all.some((wp) => wp && wp.id === 'hatchet')
    ? 'hatchet'
    : all.some((wp) => wp && wp.id === 'knife')
      ? 'knife'
      : null;
}
function rigCutSecs(g, e) {
  const o = op(g),
    bl = rigBlade(g.s);
  return bl ? Math.round(RIGC.cut[bl] * (1 - e.cutS) * (1.5 - ((o.sk || {}).hand | 0) / 100) * 10) / 10 : 0;
}
function rigUse(g, e) {
  const o = op(g),
    bl = rigBlade(g.s),
    Ld = e.kg ? { n: RIGC.load[e.lk].n, kg: e.kg } : RIGC.load[e.lk],
    prone = o.stance === STANCE.PRONE;
  return {
    eid: e.id,
    cmd: bl && !prone ? ['X'] : null,
    name: RIGC[e.k].n,
    act: 'CUT IT',
    tool: bl ? (bl === 'hatchet' ? 'Hatchet' : 'Knife') + ' · ' + rigCutSecs(g, e) + ' s' : 'A blade',
    lack: !bl,
    skill: 'Hand weapons ' + ((o.sk || {}).hand | 0),
    note:
      Ld.n +
      ', ' +
      Ld.kg +
      ' kg · ' +
      rigTension(g, e) +
      ' N on the rope' +
      (e.cutS > 0 ? ' · ' + Math.round(e.cutS * 100) + '% shot through' : ''),
    noise: RIGC.cut.noise,
    why: !bl ? 'Needs a knife or a hatchet' : prone ? 'Not while prone' : '',
  };
}
function applyRigCut(g) {
  const e = rigNear(g);
  if (!e || !busyOk(g) || !rigBlade(g.s) || op(g).stance === STANCE.PRONE) return false;
  busyStart(g, {
    k: 'cut',
    c: e.id,
    n: Math.max(1, Math.round(rigCutSecs(g, e) * 60)),
    txt: 'Cutting the ' + RIGC[e.k].n.toLowerCase(),
  });
  return true;
}
function rigCutDone(g, id) {
  const e = g.s.ents[id];
  if (!e || e.t !== 'rig' || e.st !== ST.OK) return;
  rigLoose(g, e, 'cut');
  radio(g, 'YOU', 'Through. ' + RIGC.load[e.lk].n + ' away.');
}
// the share of a round rope's cross-section that lies within half a round's width of a line passing m from its middle
function rigShare(m, r, Rr) {
  const f = (t) => {
    t = Math.max(-1, Math.min(1, t));
    return (t * Math.sqrt(1 - t * t) + Math.asin(t)) / Math.PI + 0.5;
  };
  return f((m + r) / Rr) - f((m - r) / Rr);
}
// the closest the two straight pieces p0-p1 and q0-q1 come: [distance, how far along the second, 0 to 1]
function rigSegs(a, b) {
  const ux = a[3] - a[0],
    uy = a[4] - a[1],
    uz = a[5] - a[2],
    vx = b[3] - b[0],
    vy = b[4] - b[1],
    vz = b[5] - b[2],
    wx = a[0] - b[0],
    wy = a[1] - b[1],
    wz = a[2] - b[2],
    A = ux * ux + uy * uy + uz * uz,
    B = ux * vx + uy * vy + uz * vz,
    Cc = vx * vx + vy * vy + vz * vz,
    D = ux * wx + uy * wy + uz * wz,
    E = vx * wx + vy * wy + vz * wz,
    den = A * Cc - B * B;
  let sc = den > 1e-12 ? (B * E - Cc * D) / den : 0;
  sc = Math.max(0, Math.min(1, sc));
  let tc = Cc > 1e-12 ? (B * sc + E) / Cc : 0;
  if (tc < 0 || tc > 1) {
    tc = Math.max(0, Math.min(1, tc));
    sc = A > 1e-12 ? Math.max(0, Math.min(1, (B * tc - D) / A)) : 0;
  }
  return [Math.hypot(wx + ux * sc - vx * tc, wy + uy * sc - vy * tc, wz + uz * sc - vz * tc), tc];
}
// once a game step, before the zombies' world is stepped
function rigStep(g) {
  const s = g.s;
  if (!s.rigs) return;
  const w = g.w,
    F = w.F,
    I = w.I,
    L = rigList(g);
  for (const e of L) {
    if (e.st === ST.OK) {
      if (!w.JI[e.j * C.JNI + C.JALIVE]) {
        rigLoose(g, e, 'parted');
        radio(g, 'MOTH', 'The ' + RIGC[e.k].n.toLowerCase() + ' parted. ' + RIGC.load[e.lk].n + ' away.');
      }
    }
    if (e.st === ST.DOWN) {
      // how each of its moving bodies goes into this step (none noted once all are asleep)
      let any = false;
      const V = {};
      for (const b of rigBods(e)) {
        if (I[b * NI + IO.FL] & FL.F_SLEEP) continue;
        const o = b * S;
        V[b] = [F[o + O.VX], F[o + O.VY], F[o + O.VZ], F[o + O.WX], F[o + O.WY], F[o + O.WZ]];
        any = true;
      }
      e.V = any ? V : null;
    }
  }
}
// once a game step, straight after the main world's step: rounds and fragments across the ropes. A round's path this step is the straight line it was on
// before the step, as far as the first solid thing on it.
function rigRounds(g) {
  const s = g.s;
  if (!s.rigs) return;
  const w = g.w,
    F = w.F,
    L = rigList(g);
  if (!L.some((e) => e.st === ST.OK)) return;
  const now = s.steps | 0;
  for (const p of s.ents) {
    if (p.t !== 'proj' || p.st !== ST.OK || !p.wid || !RND[p.wid]) continue;
    const o = p.b * S,
      x = F[o + O.PX],
      y = F[o + O.PY],
      z = F[o + O.PZ],
      vx = F[o + O.VX],
      vy = F[o + O.VY],
      vz = F[o + O.VZ],
      old = p.rp && p.rp[6] === now - 1 ? p.rp : null,
      fresh = !old && p.p0 && p.dir && p.vr, // its first step: from the muzzle, on the line and at the speed it left with (after the step its own place and speed may already be a bounce's)
      x0 = old ? old[0] : fresh ? p.p0[0] : x - vx * C.DT,
      y0 = old ? old[1] : fresh ? p.p0[1] : y - vy * C.DT,
      z0 = old ? old[2] : fresh ? p.p0[2] : z - vz * C.DT,
      ux = (old ? old[3] : fresh ? p.dir[0] * p.vr : vx) * C.DT,
      uy = (old ? old[4] : fresh ? p.dir[1] * p.vr : vy) * C.DT,
      uz = (old ? old[5] : fresh ? p.dir[2] * p.vr : vz) * C.DT,
      len = Math.hypot(ux, uy, uz);
    p.rp = [x, y, z, vx, vy, vz, now];
    if (len < 1e-6) continue;
    for (const e of L) {
      if (e.st !== ST.OK) continue;
      const P = e.P,
        far = 8 + len;
      if (Math.abs(x0 - P[0]) > far || Math.abs(z0 - P[2]) > far) continue;
      const path = [x0, y0, z0, x0 + ux, y0 + uy, z0 + uz],
        rr = RND[p.wid].d / 2,
        Rr = RIGC.rope.d / 2,
        segs = rigRope(g, e);
      for (let k = 0; k < segs.length; k++) {
        const hit = rigSegs(path, segs[k]),
          d = hit[0],
          t = hit[1];
        if (G._dbg === 'rig') console.log('round', p.wid, 'piece', k, 'passes', d.toFixed(3), 'm off');
        if (d >= rr + Rr) continue;
        // is the rope the first thing on the line? the frame, the load or anything else solid in front of it stops the round short
        const sg = segs[k],
          hx = sg[0] + (sg[3] - sg[0]) * t,
          hy = sg[1] + (sg[4] - sg[1]) * t,
          hz = sg[2] + (sg[5] - sg[2]) * t,
          along = ((hx - x0) * ux + (hy - y0) * uy + (hz - z0) * uz) / len;
        if (w.raycastSolid(x0, y0, z0, ux / len, uy / len, uz / len, len, p.b) >= 0 && w.rayT < along - 0.02) continue;
        const at = t * Math.hypot(sg[3] - sg[0], sg[4] - sg[1], sg[5] - sg[2]);
        let sh = rigShare(d, rr, Rr);
        for (const h of e.hits) if (h[0] === k && Math.abs(h[1] - at) < RIGC.near) sh += h[2];
        sh = Math.min(1, sh);
        e.hits.push([k, at, sh]);
        if (sh > e.cutS) e.cutS = sh;
        const left = RIGC.rope.hold * (1 - e.cutS);
        w.JF[e.j * C.JS + 6] = left;
        for (const b of rigBods(e)) w.wake(b);
        if (left < rigTension(g, e)) {
          rigLoose(g, e, 'shot');
          radio(g, 'MOTH', 'The ' + RND[p.wid].n + ' cut the rope through. ' + RIGC.load[e.lk].n + ' away.');
        } else
          radio(
            g,
            'MOTH',
            'The ' +
              RND[p.wid].n +
              ' cut ' +
              Math.round(e.cutS * 100) +
              '% of the rope. It holds ' +
              Math.round(left) +
              ' N; the load pulls ' +
              rigTension(g, e) +
              ' N.',
          );
        break;
      }
    }
  }
}
// each step of the zombies' world: what a loose load presses on, how hard, and how fast the two met
function rigTouch(g, zw, dt) {
  const s = g.s,
    je = jeepOf(g); /* (version 103) the jeep meets the dead as a loose load does */
  if (!s.rigs && !(je && je.V)) return;
  const w = g.w,
    F = w.F,
    L = rigList(g);
  let live = null,
    undo = null,
    pressed = null;
  for (const e of L) if (e.st === ST.DOWN && e.V) (live || (live = [])).push(e);
  if (je && je.V) (live || (live = [])).push(je);
  if (!live) return;
  const N = (g._rigS = (g._rigS | 0) + 1);
  for (const c of zw.contacts) {
    const lk = c.a && c.a._zm ? c.a : c.b && c.b._zm ? c.b : null,
      pr = lk === c.a ? c.b : c.a;
    if (!lk || !pr || pr.ext == null || !(c.pn > 0)) continue;
    const e = s.ents[w.I[pr.ext * NI + IO.OW]];
    if (!e || (e.t !== 'rig' && e.t !== 'jeep') || !e.V || !e.V[pr.ext]) continue;
    const ze = s.ents[lk._zm.eid];
    if (!ze) continue;
    if (c.fz) {
      // (version 94) the part was held by rule in this solve (one standing unaware, or in the scripted walk): it met the load as a fixed thing. That touch has already
      // handed its body to the solver (zTouch, zwTouch); what the solve did to the load against a fixed part is undone, and the two meet for real from the next step.
      (undo || (undo = new Set())).add(pr.ext);
      continue;
    }
    if (Math.abs(c.n.y) > RIGC.crush.down) {
      // pressed from above against the ground: the push on the part this step, newtons (all its contacts added up below)
      if (lk._cN !== N) {
        lk._cN = N;
        lk._cNow = 0;
        (pressed || (pressed = [])).push(lk);
      }
      lk._cNow += (c.pn * MS3 * MRS) / dt;
      lk._cAt = [c.p.x * MS, c.p.y * MS, c.p.z * MS];
      lk._cR = e.id;
    }
    const v0 = e.V[pr.ext],
      o = pr.ext * S,
      x = c.p.x * MS,
      y = c.p.y * MS,
      z = c.p.z * MS,
      rx = x - F[o + O.PX],
      ry = y - F[o + O.PY],
      rz = z - F[o + O.PZ],
      pv = lk._rv && lk._rvS === N - 1 ? lk._rv : null, // the part's own velocity before this step, where it was noted
      ax = v0[0] + v0[4] * rz - v0[5] * ry - (pv ? pv[0] : lk.v.x) * MRS,
      ay = v0[1] + v0[5] * rx - v0[3] * rz - (pv ? pv[1] : lk.v.y) * MRS,
      az = v0[2] + v0[3] * ry - v0[4] * rx - (pv ? pv[2] : lk.v.z) * MRS,
      rel = ax * c.n.x + ay * c.n.y + az * c.n.z,
      sp = Math.abs(rel);
    if (sp < RIGC.minV) continue;
    const E = 0.5 * c.pn * MS3 * MRS * sp; // the energy this contact lost this step, joules
    if (!lk._rgE) {
      lk._rgE = 0;
      lk._rgB = N;
      lk._rgV = 0;
      (g._rigP || (g._rigP = [])).push(lk);
    }
    lk._rgE += E;
    lk._rgS = N;
    lk._rgR = e.id;
    if (sp >= lk._rgV) {
      // the blow is given where, and along the line, the two closed fastest
      const sg = rel > 0 ? 1 : -1;
      lk._rgV = sp;
      lk._rgP = [x, y, z, c.n.x * sg, c.n.y * sg, c.n.z * sg];
    }
  }
  // CRUSHED UNDER A LOAD (version 94). A part with a load resting on it loses nothing by the count above, because the two are not closing. What the solver
  // gives is the push on the part. Where that push has stayed above what the part can bear for RIGC.crush.steps steps running (so the spike of a blow is not
  // counted twice), the part gives way: the load sinks RIGC.crush.give of the part's thickness into it, and the work done is that distance times the push. It is
  // handed over as part of the same blow. The push counted is never more than the load's own weight, so the work is the load's weight sinking that far. Pressed harder later in the same press, it gives the difference; a new press starts after RIGC.crush.rest steps free.
  if (pressed)
    for (const lk of pressed) {
      const CR = RIGC.crush,
        tol = CR.N[lk.seg];
      if (!tol) continue;
      if (lk._cL !== N - 1) lk._cH = [];
      lk._cL = N;
      const H = lk._cH;
      H.push(lk._cNow);
      if (H.length > CR.steps) H.shift();
      if (H.length < CR.steps) continue;
      const er = s.ents[lk._cR],
        Fs = Math.min(Math.min.apply(null, H), 9.81 * (er ? er.logKg || RIGC.load[er.lk].kg : 0)); // no more than the weight of the one thing lying on it: what a blow adds on top is counted as the blow
      if (lk._cT == null || N - lk._cT > CR.rest) lk._cPaid = 0;
      if (Fs <= tol) continue;
      lk._cT = N;
      if (Fs <= lk._cPaid) continue;
      const o2 = lk.si * S,
        thick = 2 * Math.min(F[o2 + O.HX], F[o2 + O.HY], F[o2 + O.HZ]),
        E = CR.give * thick * (Fs - lk._cPaid);
      lk._cPaid = Fs;
      if (!lk._rgE) {
        lk._rgE = 0;
        lk._rgB = N;
        lk._rgV = 0;
        (g._rigP || (g._rigP = [])).push(lk);
      }
      lk._rgE += E;
      lk._rgS = N;
      lk._rgR = lk._cR;
      lk._rgC = (lk._rgC || 0) + E;
      if (!(lk._rgV > 0)) lk._rgP = [lk._cAt[0], lk._cAt[1], lk._cAt[2], 0, -1, 0];
    }
  // one meeting of load and part is one blow: handed over when the part has gone a step with nothing more lost in it, or after RIGC.span steps of being pressed
  const P = g._rigP;
  if (P)
    for (let i = P.length - 1; i >= 0; i--) {
      const lk = P[i];
      if (lk._rgS === N && N - lk._rgB < RIGC.span) continue;
      P.splice(i, 1);
      const Ej = lk._rgE,
        e = s.ents[lk._rgR],
        ze = s.ents[lk._zm.eid],
        q = lk._rgP,
        v = Math.max(lk._rgV, 0.6);
      lk._rgE = 0;
      if (lk._rgC && e) e.crushJ = Math.round((e.crushJ || 0) + lk._rgC);
      lk._rgC = 0;
      if (Ej < RIGC.minJ || !e || !ze) continue;
      const cr = zCr(lk._zm),
        n0 = (cr.wounds || []).length,
        was = ze.st;
      zBlow(g, ze, cr, { wid: 'rig_' + e.lk, k: 'trap', b: -1, solved: 1, lostJ: Ej }, q[0], q[1], q[2], [
        q[3] * v,
        q[4] * v,
        q[5] * v,
      ]);
      mscale(1); // zBlow leaves the scale set for the main world
      const wd = (cr.wounds || [])[n0];
      if (!wd) continue;
      const b = cr.links.find((k) => k.nm === wd.part);
      cr.dmgJ = (cr.dmgJ || 0) + wd.lost * (b && ZDIE.full[b.seg] ? 1 : ZDIE.limb);
      e.dealt = Math.round((e.dealt || 0) + wd.lost);
      if (ze.st !== ST.DOWN && cr.dmgJ >= ZDIE.J) {
        ze.st = ST.DOWN;
        ze.act = null;
        ze.plan = null;
        ze.cause = 'wounds';
        radio(g, 'MOTH', 'The ' + RIGC.load[e.lk].n.toLowerCase() + ' has finished it.');
      }
      if (was !== ST.DOWN && ze.st === ST.DOWN) e.kills = (e.kills | 0) + 1;
      zAfter(g, ze, lk._zm, cr);
    }
  // note, for the next step, how the load and the parts near it are moving now
  const first = zw.mechs[0] && zw.mechs[0].frozen;
  for (const e of live)
    for (const bk in e.V) {
      const lb = +bk,
        p = MPROX && MPROX.get(lb),
        o = lb * S;
      if (undo && undo.has(lb)) {
        const v0 = e.V[lb];
        F[o + O.VX] = v0[0];
        F[o + O.VY] = v0[1];
        F[o + O.VZ] = v0[2];
        F[o + O.WX] = v0[3];
        F[o + O.WY] = v0[4];
        F[o + O.WZ] = v0[5];
        w.wake(lb);
      } else if (p && p.dyn) {
        const v0 = (e.V[lb] = [p.v.x * MRS, p.v.y * MRS, p.v.z * MRS, p.w.x / MRS, p.w.y / MRS, p.w.z / MRS]);
        if (first) {
          // the first zombie is held by rule, so the usual hand-back of what was touched did not run this step: the load takes its new velocity here
          F[o + O.VX] = v0[0];
          F[o + O.VY] = v0[1];
          F[o + O.VZ] = v0[2];
          F[o + O.WX] = v0[3];
          F[o + O.WY] = v0[4];
          F[o + O.WZ] = v0[5];
          w.wake(lb);
        }
      }
      const lx = F[o + O.PX] / MS,
        lz = F[o + O.PZ] / MS,
        near = 3.5 / MS;
      for (const m of zw.mechs) {
        if (Math.abs(m.hull.pos.x - lx) > near || Math.abs(m.hull.pos.z - lz) > near) continue;
        for (const b of m.links) {
          if (b._rvS === N) continue;
          const q = b._rv || (b._rv = [0, 0, 0]);
          q[0] = b.v.x;
          q[1] = b.v.y;
          q[2] = b.v.z;
          b._rvS = N;
        }
      }
    }
}
