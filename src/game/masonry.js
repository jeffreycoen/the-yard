// game.js, part: mortared brick walls that stand asleep, break at their mortar and fall as they fall. The parts are joined in the order src/sources.json lists and share one scope.
// =============================== MASONRY =================================
// A MORTARED BRICK WALL (the method of coldsnap's masonry: separate pieces, each held to its neighbours by joints that let go past a set force, asleep until
// something disturbs them). Every piece is one real brick, 215 x 65 x 102.5 mm, laid in running bond one brick thick with 10 mm of mortar between.
// WHILE ITS MORTAR IS WHOLE THE WALL IS ONE BODY, as a mortared wall is: a slab of the wall's size and weight, bonded to the ground under each brick of its
// bottom course by two mortar locks, one at each face. A push or a blow that bends it over pulls on the locks of the far face; when the solver's pull on one
// passes what that much mortar holds it lets go, and when enough have gone the wall rocks on its edge and, past its balance, falls.
// IT CRACKS ALONG A BED (version 106) where a step's pushes overload that bed's mortar (wallBeds): each piece is still one body and is asked again, so a wall
// driven into, or one that lands, ends as pieces of a few courses. A piece of two courses or fewer, struck or landing hard, and a wall a blast reaches, become
// their bricks: each brick is its own body, mortared to its neighbours: under each brick, wherever it lies over a brick of the course below, two locks, one
// at each face, each holding a sixth of what a bed of that area holds; between neighbours in a course, one lock for the upright joint. Bent, a pair of face
// locks gives the same moment as a real bed failing at its edge; pulled straight apart or slid it holds a third of the real bed, the price of two locks (a
// third lock in the middle sets the solver against itself and the wall bursts). A lock lets go when the pull or slide on it passes its hold (core.js MORTAR
// JOINTS); being pressed never breaks it. A brick whose mortar has gone is a loose brick.
// Why not bricks from the start: twenty-four courses of separately solved bricks bend like rubber under a hand's push (26 cm at the top under 430 N with
// no lock broken), which a mortared wall does not do. One body is exact for as long as no bed in it fails, and wallBeds asks each bed every step it moves.
// Nothing decides that a wall falls or where it breaks: pushes, blows and blasts load the locks and the beds, and the overloaded ones let go. Not done: a crack
// up through the upright joints (a piece cracks only along its beds, so it stays the wall's whole length until it is down to two courses).
// bond: the pull a square metre of mortar joint holds, Pa. (version 127) Sound mortar: 0.2 MPa, the characteristic flexural strength (the bed joint pulled open, fxk1) of clay brickwork in general-purpose mortar of class M6 or stronger in the UK National Annex to Eurocode 6 (EN 1996-1-1). That figure is from memory: a search confirmed the table but not its values. A characteristic value is the strength 95 in 100 walls beat, so many real walls hold more. Before version 127 it was 0.05 MPa, lime mortar weathered almost to sand.
// kgm3: mortar's density. The rest are a common clay brick's sizes and weight.
// shatter: the burst pressure, kPa, at which a wall in one piece is taken as its bricks (wallBlast). The same pressure that takes a limb off the dead; my number.
const MORTAR = { bond: 0.2e6, joint: 0.01, kgm3: 1800, shatter: 2500 };
const WALLM = { n: 11, courses: 24, behind: 0.75, apart: 0.6, tilt: 0.12 }; // eleven bricks long (2.47 m), twenty-four courses (1.8 m); the dead stood behind it: how far back, and how far to each side of its middle; tilt: leaning this far (radians) its weight is past its edge and it is going over
const SHOVE = { h: 1.35, steps: 90, reach: 1.1, lo: 0.8, hi: 1.0, noise: 6, hands: 0.2, follow: 0.35 }; // his shoulder's height, how long he leans into it (1.5 s), how near he must stand, how far his arms follow it
const WBLOW = { J: 2, gap: 6, most: 60 }; // the work masonry does on a part is gathered while it keeps arriving, and worked out as one wound once none has come for gap of the zombies' steps (25 ms) or most of them have passed (a quarter of a second); less than J joules is no wound
function wallDims(W) {
  const n = W ? W.n : WALLM.n,
    courses = W ? W.courses : WALLM.courses;
  const B = BRICK,
    J = MORTAR.joint,
    ux = 2 * B.hx + J, // one brick and one upright joint
    uy = 2 * B.hy + J; // one course
  return {
    B,
    J,
    ux,
    uy,
    hz: B.hz,
    n,
    courses,
    len: n * ux - J,
    h: courses * uy,
    kgm: (B.kg + (ux * uy - 4 * B.hx * B.hy) * 2 * B.hz * MORTAR.kgm3) / ux,
  }; // kgm: a brick and its share of the mortar, for each metre of course
}
function wallGround(w) {
  for (let b = 0; b < w.n; b++) if (w.I[b * NI + IO.KD] === K.GROUND) return b;
  return 0;
}
// where a point of the wall's own frame is in the yard as it was built: lx along it from its middle, lz out of its face
function wallAt(W, lx, lz) {
  return [W.x + W.ax * lx - W.az * lz, W.z + W.az * lx + W.ax * lz];
}
// and the other way: how far along a standing wall, and how far out from its face, a point of the yard is
function wallOf(W, x, z) {
  return [(x - W.x) * W.ax + (z - W.z) * W.az, -(x - W.x) * W.az + (z - W.z) * W.ax];
}
// o: n bricks long, courses high, and the way it runs (ax, az: one of the four compass ways). Left out, it is the first wall's size, running east to west.
function wallBuild(g, ent, cx, cz, o) {
  o = o || {};
  const w = g.w,
    s = g.s,
    D = wallDims({ n: o.n || WALLM.n, courses: o.courses || WALLM.courses }),
    ax = o.ax == null ? 1 : o.ax,
    az = o.az || 0,
    q0 = yawQ(-az, ax),
    kg = D.kgm * (D.len + D.J) * D.courses,
    b = w.addBox(cx, D.h / 2, cz, D.len / 2, D.h / 2, D.hz, kg, {
      kind: K.CRATE,
      friction: D.B.mu,
      restitution: 0.05,
      shun: ZGRP,
    }),
    W = {
      id: (s.walls || (s.walls = [])).length,
      x: cx,
      z: cz,
      ax,
      az,
      n: D.n,
      courses: D.courses,
      len: D.len,
      h: D.h,
      kg: Math.round(kg),
      slab: b,
      base: [],
      bs: [],
      n0: 0,
      tied: o.tied ? 1 : 0,
    },
    e = ent({
      t: 'wslab',
      b,
      st: ST.OK,
      wall: W.id,
      n: D.n,
      courses: D.courses,
      ux: D.ux,
      uy: D.uy,
      bhx: D.B.hx,
      bhy: D.B.hy,
      J: D.J,
    });
  w.I[b * NI + IO.OW] = e.id;
  w.setPose(b, cx, D.h / 2, cz, q0[0], q0[1], q0[2], q0[3]);
  w.I[b * NI + IO.FL] |= FL.F_SLEEP; // it stands asleep until something disturbs it
  const gnd = wallGround(w),
    hold = (MORTAR.bond * 2 * D.B.hx * 2 * D.hz) / 6;
  for (let i = 0; i < D.n; i++)
    for (const sg of [-1, 1]) {
      const at = wallAt(W, -D.len / 2 + D.B.hx + i * D.ux, sg * D.hz),
        j = w.joint(gnd, b, at[0], D.J / 2, at[1], hold, undefined, 3);
      w.JF[j * C.JS + 8] = ((kg * C.GRAV) / (2 * D.n)) * DT; // each starts out carrying its share of the wall's weight
      W.base.push(j);
    }
  s.walls.push(W);
  return W;
}
// THE SHED'S CORNERS AND ROOF. Where one wall meets the next the two are mortared together up the height of the corner: six mortar locks a corner, each holding what
// its sixth of that upright joint holds (the wall's thickness wide). The roof is bare rafters, 100 x 50 mm softwood, each its own body lying across the two side
// walls: the sheeting has gone, so what stands inside can be seen. A wall that breaks up loses its corners with it.
const ZGRP = 851; // the group the dead's parts carry in the yard's world (zombie-setup.js). Masonry leaves meeting them to the zombies' own world, where each pushes the other with its real weight: in the yard's world their parts are fixed things, and a wall leaning on one would be held up, or shoved aside, by a thing nothing can move
const SHEDM = { locks: 6, raft: { hx: 1.75, hy: 0.025, hz: 0.05, kgm3: 500 } };
function shedBuild(g, ent, Sh, Ws, Wd) {
  const w = g.w;
  for (const [ia, ib, x, z] of Wd ? [] : Sh.ties) {
    const A = Ws[Sh.w0 + ia],
      B = Ws[Sh.w0 + ib],
      hold = MORTAR.bond * 2 * BRICK.hz * (A.h / SHEDM.locks);
    A.tied = B.tied = 1;
    /* its face looks along the first wall's own z, toward the second wall. (version 98) Before, it looked along +z whichever side the second wall lay on, and at three
       of the four corners that was away from it: the joint took a pull for a press, so those corners could not be pulled apart, only sheared, and held the more
       the harder they were pulled. */
    const F = w.F,
      ra = A.slab * S + O.R0,
      toB = F[ra + 2] * (F[B.slab * S] - F[A.slab * S]) + F[ra + 8] * (F[B.slab * S + 2] - F[A.slab * S + 2]);
    for (let k = 0; k < SHEDM.locks; k++)
      w.joint(A.slab, B.slab, x, ((k + 0.5) * A.h) / SHEDM.locks, z, hold, undefined, toB >= 0 ? 4 : 7);
  }
  const R = SHEDM.raft,
    q = yawQ(-Sh.along[1], Sh.along[0]),
    top = Wd ? Wd.top : Ws[Sh.w0 + 1].h,
    rhx = Wd
      ? Math.abs(Sh.along[0]) * Wd.span[0] + Math.abs(Sh.along[1]) * Wd.span[1] /* (version 136) across coldsnap's stone ring (stonewall.js) */
      : Sh.rhx || R.hx; /* (version 104) a wider building has longer rafters */
  for (const [x, z] of Wd && Wd.roof != null ? [] : Sh.rafters) { // (version 144) a stone building has coldsnap's roof plate in their place (stonewall.js)
    const b = w.addBox(x, top + R.hy, z, rhx, R.hy, R.hz, 8 * rhx * R.hy * R.hz * R.kgm3, {
        kind: K.CRATE,
        friction: 0.5,
        restitution: 0.05,
      }),
      e = ent({ t: 'rafter', b, st: ST.OK });
    w.I[b * NI + IO.OW] = e.id;
    w.setPose(b, x, top + R.hy, z, q[0], q[1], q[2], q[3]);
    w.I[b * NI + IO.FL] |= FL.F_SLEEP;
  }
}
// THE WALL BECOMES ITS BRICKS: each brick is made where it was laid and mortared to its neighbours there, then given the place, turn and speed it has as part of the slab.
function wallBricks(g, W, pv) {
  if (W.slab < 0) return;
  const w = g.w,
    s = g.s,
    F = w.F,
    D = wallDims(W),
    B = D.B,
    J = D.J,
    hz = D.hz,
    len = D.len,
    x0 = -len / 2,
    q0 = yawQ(-W.az, W.ax),
    loc = [],
    sb = W.slab,
    so = sb * S;
  const P = [F[so + O.PX], F[so + O.PY], F[so + O.PZ]],
    Q = [F[so + O.QW], F[so + O.QX], F[so + O.QY], F[so + O.QZ]],
    V = pv ? pv.slice(0, 3) : [F[so + O.VX], F[so + O.VY], F[so + O.VZ]],
    Wv = pv ? pv.slice(3) : [F[so + O.WX], F[so + O.WY], F[so + O.WZ]],
    [qw, qx, qy, qz] = Q,
    R = [
      1 - 2 * (qy * qy + qz * qz),
      2 * (qx * qy - qw * qz),
      2 * (qx * qz + qw * qy),
      2 * (qx * qy + qw * qz),
      1 - 2 * (qx * qx + qz * qz),
      2 * (qy * qz - qw * qx),
      2 * (qx * qz - qw * qy),
      2 * (qy * qz + qw * qx),
      1 - 2 * (qx * qx + qy * qy),
    ],
    upright = R[4] > 0.9, // near enough upright that each lock can start out carrying the weight above it
    held = W.base.map((j) => !!w.JI[j * C.JNI + C.JALIVE]),
    se = s.ents[w.I[sb * NI + IO.OW]];
  w.remove(sb);
  removeFromOrder(w, sb);
  if (se) se.st = ST.GONE;
  W.slab = -1;
  const rows = [],
    gnd = wallGround(w);
  for (let c = 0; c < D.courses; c++) {
    const odd = (c + (W.c0 | 0)) & 1, // (version 106) a piece above a crack keeps the bond its courses were laid in
      y = J + B.hy + c * D.uy,
      row = [];
    for (let i = 0; i < D.n + odd; i++) {
      let xa = i * D.ux - (odd ? D.ux / 2 : 0),
        xb = xa + D.ux - J;
      if (xa < 0) xa = 0;
      if (xb > len) xb = len; // the ends of the odd courses are half bricks
      const kg = D.kgm * (xb - xa + J),
        at = wallAt(W, x0 + (xa + xb) / 2, 0),
        b = w.addBox(at[0], y, at[1], (xb - xa) / 2, B.hy, hz, kg, {
          kind: K.CRATE,
          friction: B.mu,
          restitution: 0.05,
          shun: ZGRP,
        }),
        e = { t: 'wallb', b, st: ST.OK, wall: W.id, id: s.ents.length };
      w.setPose(b, at[0], y, at[1], q0[0], q0[1], q0[2], q0[3]);
      loc.push([x0 + (xa + xb) / 2, y - W.h / 2]);
      s.ents.push(e);
      w.I[b * NI + IO.OW] = e.id;
      row.push({ b, xa, xb, y, load: kg * C.GRAV, on: [], i });
      W.bs.push(b);
    }
    rows.push(row);
  }
  /* what each brick carries, from the top down: its own weight and the weight handed down to it, passed on to the bricks it lies over in proportion to how much of it lies on each */
  const ground = W.c0 ? [] : [{ b: gnd, xa: -1, xb: len + 1, load: 0, on: [] }]; // (version 106) a piece above a crack lies loose on what is below it
  for (let c = D.courses - 1; c >= 0; c--) {
    const under = c ? rows[c - 1] : ground;
    for (const q of rows[c]) {
      let tot = 0;
      for (const u of under) {
        const a = Math.max(q.xa, u.xa),
          z = Math.min(q.xb, u.xb);
        if (z - a < 0.02) continue;
        q.on.push([u, a, z]);
        tot += z - a;
      }
      for (const o of q.on) {
        o[3] = (q.load * (o[2] - o[1])) / tot;
        o[0].load += o[3];
      }
    }
  }
  /* the mortar, from the ground up. Standing, each lock starts out carrying its share of the weight above it, so the wall is in balance from its first step as bricks. */
  for (let c = 0; c < D.courses; c++) {
    const row = rows[c];
    for (let i = 1; i < row.length; i++) {
      const at = wallAt(W, x0 + row[i].xa - J / 2, 0);
      w.joint(row[i - 1].b, row[i].b, at[0], row[i].y, at[1], MORTAR.bond * 2 * B.hy * 2 * hz, undefined, 2); // the upright joint between neighbours
    }
    for (const q of row)
      for (const [u, a, z, N] of q.on) {
        const hold = MORTAR.bond * (z - a) * 2 * hz; // what the bed holds where it lies over this brick
        [-1, 1].forEach((sg, k) => {
          if (!c && !held[q.i * 2 + k]) return; // a bottom lock that had let go while it was one body stays let go
          const at = wallAt(W, x0 + (a + z) / 2, sg * hz),
            j = w.joint(u.b, q.b, at[0], q.y - B.hy - J / 2, at[1], hold / 6, undefined, 3);
          if (upright) w.JF[j * C.JS + 8] = (N / 2) * DT;
        });
      }
  }
  /* now each goes where the slab has carried it */
  for (let k = 0; k < W.bs.length; k++) {
    const b = W.bs[k],
      o = b * S,
      lx = loc[k][0],
      ly = loc[k][1],
      lz = 0,
      rx = R[0] * lx + R[1] * ly + R[2] * lz,
      ry = R[3] * lx + R[4] * ly + R[5] * lz,
      rz = R[6] * lx + R[7] * ly + R[8] * lz;
    w.setPose(b, P[0] + rx, P[1] + ry, P[2] + rz, qw, qx, qy, qz);
    w.setVel(b, V[0] + Wv[1] * rz - Wv[2] * ry, V[1] + Wv[2] * rx - Wv[0] * rz, V[2] + Wv[0] * ry - Wv[1] * rx);
    F[o + O.WX] = Wv[0];
    F[o + O.WY] = Wv[1];
    F[o + O.WZ] = Wv[2];
  }
  W.n0 = W.bs.length;
  g._wadj = null;
}
// (version 106) WHAT EACH BED OF A PIECE OF WALL WENT THROUGH IN THE STEP JUST TAKEN. The piece is one body, so the solver has moved it as one: the change in
// its speed and spin over the step is known (W.pv is what it had just before), and so is everything that pushed on it from outside: its weight, each contact
// (where it touched and what it pushed) and each mortar lock (to the ground, or to the next wall at a corner). Take any bed: the part of the piece on one side
// of it changed its motion, and what changed it came from outside on that side, or through the bed. What came through the bed is the rest. The lighter side
// is taken, where the sums are surest. Out of that come the slide along the bed and the bend across it (out of the wall's face, and along its length), and
// each is set against what that bed holds: its mortar's bond, with the weight pressing on it added (friction for the slide; for the bend, the weight keeps
// the face closed until the pull passes it). Returns the worst bed: its number counted from the piece's bottom, how much of its hold it took (1 is all), and
// how. side (for testing): 1 always the part below, 2 always the part above.
function wallBeds(g, W, side) {
  const w = g.w,
    F = w.F,
    JF = w.JF,
    JI = w.JI,
    CF = w.CF,
    CI = w.CI,
    D = wallDims(W),
    o = W.slab * S,
    r = o + O.R0,
    hh = W.h / 2,
    hx = D.len / 2,
    hz = D.hz,
    m = F[o + O.MASS],
    pv = W.pv || [0, 0, 0, 0, 0, 0],
    loc = (x, y, z) => [
      F[r] * x + F[r + 3] * y + F[r + 6] * z,
      F[r + 1] * x + F[r + 4] * y + F[r + 7] * z,
      F[r + 2] * x + F[r + 5] * y + F[r + 8] * z,
    ],
    cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    dv = loc(F[o + O.VX] - pv[0], F[o + O.VY] - pv[1], F[o + O.VZ] - pv[2]),
    dw = loc(F[o + O.WX] - pv[3], F[o + O.WY] - pv[4], F[o + O.WZ] - pv[5]),
    gl = loc(0, -C.GRAV * DT, 0); // what its weight gives each kilogram of it in one step, in the piece's own frame
  // every push on it from outside in the step, and where, in its own frame: [where, what]
  const ext = [];
  for (let j = 0; j < w.nj; j++) {
    const oj = j * C.JNI;
    if (w.JK[j * 16 + 15] !== 1) continue; // a lock that took part in the step (one that broke at its end had pushed through it all the same)
    const a = JI[oj],
      b = JI[oj + 1];
    if (a !== W.slab && b !== W.slab) continue;
    const q = j * C.JS,
      sg = b === W.slab ? 1 : -1;
    ext.push([
      b === W.slab ? [JF[q + 3], JF[q + 4], JF[q + 5]] : [JF[q], JF[q + 1], JF[q + 2]],
      loc(sg * JF[q + 7], sg * JF[q + 8], sg * JF[q + 9]),
    ]);
  }
  for (let c = 0; c < w.nc; c++) {
    let a = CI[c * 2],
      b = CI[c * 2 + 1];
    if (a < 0) a = -1 - a;
    if (b < 0) b = -1 - b;
    if (a !== W.slab && b !== W.slab) continue;
    const q = c * C.CS,
      sg = b === W.slab ? 1 : -1,
      jn = CF[q + C.C_JN],
      j1 = CF[q + C.C_JT1],
      j2 = CF[q + C.C_JT2],
      P = [0, 1, 2].map((i) => sg * (CF[q + C.C_NX + i] * jn + CF[q + C.C_T1X + i] * j1 + CF[q + C.C_T2X + i] * j2));
    ext.push([
      loc(CF[q + C.C_PX] - F[o + O.PX], CF[q + C.C_PX + 1] - F[o + O.PY], CF[q + C.C_PX + 2] - F[o + O.PZ]),
      loc(P[0], P[1], P[2]),
    ]);
  }
  let best = { k: 0, r: 0, why: '' };
  for (let k = 1; k < W.courses; k++) {
    const yb = -hh + k * D.uy,
      lo = side ? side === 1 : yb < 0,
      y0 = lo ? -hh : yb,
      y1 = lo ? yb : hh,
      mp = (m * (y1 - y0)) / (2 * hh),
      h2 = (y1 - y0) / 2,
      c = [0, (y0 + y1) / 2, 0],
      cP = [0, c[1] - yb, 0],
      vc = cr(dw, c),
      p = [mp * (dv[0] + vc[0] - gl[0]), mp * (dv[1] + vc[1] - gl[1]), mp * (dv[2] + vc[2] - gl[2])], // what changed its motion, less its weight
      Ia = [(mp / 3) * (h2 * h2 + hz * hz), (mp / 3) * (hx * hx + hz * hz), (mp / 3) * (hx * hx + h2 * h2)],
      tq = cr(cP, p),
      L = [Ia[0] * dw[0] + tq[0], Ia[1] * dw[1] + tq[1], Ia[2] * dw[2] + tq[2]];
    for (const [at, J] of ext) {
      if (at[1] < y0 || at[1] > y1) continue; // a push on the other side of the bed
      const tj = cr([at[0], at[1] - yb, at[2]], J);
      for (let i = 0; i < 3; i++) {
        p[i] -= J[i];
        L[i] -= tj[i];
      }
    }
    const A = D.len * 2 * hz,
      N = Math.max(0, ((m * (hh - yb)) / (2 * hh)) * -gl[1]) / DT, // the weight of what is above the bed, pressing on it
      sig = MORTAR.bond + N / A,
      rs = Math.hypot(p[0], p[2]) / ((MORTAR.bond * A + D.B.mu * N) * DT),
      rx = Math.abs(L[0]) / (((sig * D.len * 4 * hz * hz) / 6) * DT),
      rz = Math.abs(L[2]) / (((sig * 2 * hz * D.len * D.len) / 6) * DT),
      rr = Math.max(rs, rx, rz);
    if (G._dbgBeds)
      console.log(
        '     bed',
        k,
        lo ? 'below' : 'above',
        'slide',
        rs.toFixed(2),
        'bend',
        rx.toFixed(2),
        'along',
        rz.toFixed(2),
      );
    if (rr > best.r) best = { k, r: rr, why: rr === rs ? 'slide' : rr === rx ? 'bend' : 'bend along' };
  }
  return best;
}
// (version 106) A PIECE OF WALL CRACKS ALONG A BED: the courses below it stay the body they were (made shorter), the courses above become a body of their own
// where they were. Every mortar lock on it stays with the side it was on; the bed that failed had none. Like the bricks (wallBricks), both pieces start with the
// speed they had before the blow, so the blow lands again on the piece it was touching.
function wallSplit(g, W, k, pv) {
  const w = g.w,
    s = g.s,
    F = w.F,
    JF = w.JF,
    JI = w.JI,
    D = wallDims(W),
    sb = W.slab,
    so = sb * S,
    r = so + O.R0,
    hh = W.h / 2,
    h0 = (k * D.uy) / 2, // the half-heights of the piece below and the piece above
    h1 = hh - h0,
    y0 = -hh + h0, // their middles, in the old piece's frame
    y1 = hh - h1,
    kg0 = Math.round((W.kg * k) / W.courses),
    kg1 = W.kg - kg0,
    P = [F[so + O.PX], F[so + O.PY], F[so + O.PZ]],
    Q = [F[so + O.QW], F[so + O.QX], F[so + O.QY], F[so + O.QZ]],
    V = pv ? pv.slice(0, 3) : [0, 0, 0], // no speed before the step: it was asleep, standing still
    Wv = pv ? pv.slice(3) : [0, 0, 0],
    at = (ly) => [P[0] + F[r + 1] * ly, P[1] + F[r + 4] * ly, P[2] + F[r + 7] * ly],
    vel = (ly) => {
      const rx = F[r + 1] * ly,
        ry = F[r + 4] * ly,
        rz = F[r + 7] * ly;
      return [V[0] + Wv[1] * rz - Wv[2] * ry, V[1] + Wv[2] * rx - Wv[0] * rz, V[2] + Wv[0] * ry - Wv[1] * rx];
    };
  const a1 = at(y1),
    nb = w.addBox(a1[0], a1[1], a1[2], D.len / 2, h1, D.hz, kg1, {
      kind: K.CRATE,
      friction: D.B.mu,
      restitution: 0.05,
      shun: ZGRP,
      q: Q,
    }),
    W2 = {
      id: s.walls.length,
      x: W.x,
      z: W.z,
      ax: W.ax,
      az: W.az,
      n: W.n,
      courses: W.courses - k,
      c0: (W.c0 | 0) + k,
      len: W.len,
      h: W.h - k * D.uy,
      kg: kg1,
      slab: nb,
      base: [],
      bs: [],
      n0: 0,
      tied: W.tied,
    },
    oe = s.ents[w.I[sb * NI + IO.OW]],
    e2 = { t: 'wslab', b: nb, st: ST.OK, wall: W2.id, id: s.ents.length };
  if (oe) for (const key of ['n', 'ux', 'uy', 'bhx', 'bhy', 'J']) e2[key] = oe[key];
  e2.courses = W2.courses;
  e2.c0 = W2.c0;
  s.ents.push(e2);
  w.I[nb * NI + IO.OW] = e2.id;
  s.walls.push(W2);
  // the locks: those above the crack go with the piece above, the rest stay, each held at the same place on the brick it was on
  for (let j = 0; j < w.nj; j++) {
    const oj = j * C.JNI;
    if (!JI[oj + C.JALIVE]) continue;
    for (const side of [0, 1]) {
      if (JI[oj + side] !== sb) continue;
      const q = j * C.JS + side * 3;
      if (JF[q + 1] > -hh + k * D.uy) {
        JI[oj + side] = nb;
        JF[q + 1] -= y1;
      } else JF[q + 1] -= y0;
    }
  }
  // the piece below: the same body, shorter and lighter, its middle where its own courses' middle is
  const a0 = at(y0);
  w.reshape(sb, D.len / 2, h0, D.hz, kg0);
  w.setPose(sb, a0[0], a0[1], a0[2], Q[0], Q[1], Q[2], Q[3]);
  W.courses = k;
  W.h = k * D.uy;
  W.kg = kg0;
  if (oe) oe.courses = k;
  for (const [b, ly] of [
    [sb, y0],
    [nb, y1],
  ]) {
    const v = vel(ly);
    w.wake(b);
    w.setVel(b, v[0], v[1], v[2]);
    F[b * S + O.WX] = Wv[0];
    F[b * S + O.WY] = Wv[1];
    F[b * S + O.WZ] = Wv[2];
  }
  W.pv = null;
  W2.pv = null;
  g._wadj = null;
  if (G._dbg)
    console.log(
      'wall',
      W.id,
      'cracks along bed',
      k + (W.c0 | 0),
      'from the ground:',
      kg0,
      'kg below,',
      kg1,
      'kg above (wall',
      W2.id + ')',
    );
}
function wallPre(g) {
  // (version 106) just before the world's step: how each piece in one body is moving, so wallStep can tell what the step did to it
  const F = g.w.F,
    I = g.w.I;
  for (const W of g.s.walls) {
    if (W.slab < 0) continue;
    const fl = I[W.slab * NI + IO.FL],
      o = W.slab * S;
    W.pv =
      !(fl & FL.F_ACTIVE) || fl & FL.F_SLEEP
        ? null
        : [F[o + O.VX], F[o + O.VY], F[o + O.VZ], F[o + O.WX], F[o + O.WY], F[o + O.WZ]];
  }
}
function wallStep(g) {
  // (version 106) runs just after the world's step, while what each contact pushed in it is still there to be read
  const s = g.s,
    w = g.w,
    F = w.F,
    I = w.I;
  for (let i = 0, n = s.walls.length; i < n; i++) {
    const W = s.walls[i]; // (a piece that cracked off in this step is first asked in the next)
    if (W.slab < 0) continue;
    const fl = I[W.slab * NI + IO.FL];
    if (!(fl & FL.F_ACTIVE) || fl & FL.F_SLEEP) continue;
    const o = W.slab * S,
      D = wallDims(W),
      one = ((MORTAR.bond * D.len * 2 * D.hz) / 3) * DT, // the push in one step that would shear the wall along one whole bed (at what the face locks hold). Less than that reaches the slab at a corner or along an edge, where it is spread over a course, and no course gives
      hit = I[W.slab * NI + IO.HIT],
      hk = hit >= 0 ? I[hit * NI + IO.KD] : -1,
      he = hit >= 0 ? entOfBody(g, hit) : null,
      soft = (hk >= K.MECH && hk <= K.MFOOT) || (he && (he.t === 'op' || he.t === 'zdead'));
    if (W.courses > 2) {
      // (version 106) THE MORTAR IS ASKED BED BY BED whether it held through the step (wallBeds), whatever pushed: the jeep, a load, the ground it lands on,
      // another piece of wall. Where a bed did not hold, the piece cracks along it into two pieces, each still one body, and the push lands again on the piece
      // it was on. A piece cracks again where it is overloaded again, and so a wall that is driven into or lands hard ends as pieces of a few courses.
      const B = wallBeds(g, W);
      if (G._dbg && B.r > 0.5)
        console.log(
          'wall',
          W.id,
          'worst bed',
          B.k,
          'of',
          W.courses,
          'at',
          B.r.toFixed(2),
          'of what it holds (' + B.why + '), step',
          s.steps,
          'struck by',
          hk,
          he && he.t,
        );
      if (B.r > 1) wallSplit(g, W, B.k, W.pv);
      continue;
    }
    // a piece of two courses or fewer has no bed worth asking: struck hard, or landing hard, it goes to its bricks, at their upright joints
    if (F[o + O.IMPACT] > one && !soft) {
      if (G._dbg)
        console.log(
          'wall',
          W.id,
          'becomes bricks: impact',
          F[o + O.IMPACT].toFixed(1),
          'by kind',
          hk,
          he && he.t,
          'step',
          s.steps,
        );
      wallBricks(g, W, W.pv);
    }
  }
}
// A BURST BESIDE A WALL IN ONE PIECE. The face turned to the burst is taken a patch at a time: each patch gets the burst's push at its own distance (imp: pascal
// seconds), doubled where it meets the face square on, as a wave thrown back from a wall is, and falling off with the square of the slant. The pushes go on the
// slab where each patch is, so a burst at the wall's foot shoves the foot and one at its end turns it. Whether the wall goes over is then the mortar's answer
// and its weight's. It stays one body: a wall that goes over breaks up where it lands (wallStep). Nothing between the burst and a patch is looked for.
// Returns the slabs it pushed, so the burst does not push them a second time as plain bodies.
function wallBlast(g, x, y, z, imp, far, kpa) {
  const s = g.s,
    w = g.w,
    F = w.F,
    out = [],
    P = 0.2; // a patch's side, m
  for (const W of s.walls || []) {
    if (W.slab < 0) continue;
    const q = W.slab * S,
      r = q + O.R0,
      hx = F[q + O.HX],
      hy = F[q + O.HY],
      hz = F[q + O.HZ],
      n = [F[r + 2], F[r + 5], F[r + 8]], // the way its face looks
      side = (x - F[q + O.PX]) * n[0] + (y - F[q + O.PY]) * n[1] + (z - F[q + O.PZ]) * n[2] < 0 ? -1 : 1; // which face the burst is on
    if (Math.hypot(x - F[q + O.PX], y - F[q + O.PY], z - F[q + O.PZ]) > far + hx) continue;
    {
      // how near the burst is to the face. Where its pressure there passes MORTAR.shatter the wall cannot take it as one body: the push differs too much from one
      // brick to the next, so it meets the burst as its bricks, each pushed for itself, and its mortar holds or does not.
      const lx = (x - F[q + O.PX]) * F[r] + (y - F[q + O.PY]) * F[r + 3] + (z - F[q + O.PZ]) * F[r + 6],
        ly = (x - F[q + O.PX]) * F[r + 1] + (y - F[q + O.PY]) * F[r + 4] + (z - F[q + O.PZ]) * F[r + 7],
        lz = (x - F[q + O.PX]) * n[0] + (y - F[q + O.PY]) * n[1] + (z - F[q + O.PZ]) * n[2],
        near = Math.hypot(
          Math.max(0, Math.abs(lx) - hx),
          Math.max(0, Math.abs(ly) - hy),
          Math.max(0, Math.abs(lz) - hz),
        );
      if (kpa && kpa(near) >= MORTAR.shatter) {
        const j0 = w.nj;
        wallBricks(g, W);
        /* and the mortar of every brick that itself lies where the pressure passes that mark is gone: those bricks are loose from the first instant */
        const gone = new Set();
        for (const b of W.bs)
          if (kpa(Math.hypot(F[b * S + O.PX] - x, F[b * S + O.PY] - y, F[b * S + O.PZ] - z)) >= MORTAR.shatter)
            gone.add(b);
        for (let j = j0; j < w.nj; j++)
          if (gone.has(w.JI[j * C.JNI + C.JA]) || gone.has(w.JI[j * C.JNI + C.JB])) w.JI[j * C.JNI + C.JALIVE] = 0;
        continue;
      }
    }
    out.push(W.slab);
    const nx = Math.round((2 * hx) / P),
      ny = Math.round((2 * hy) / P),
      dA = ((2 * hx) / nx) * ((2 * hy) / ny);
    let woke = false;
    for (let i = 0; i < nx; i++)
      for (let k = 0; k < ny; k++) {
        const lx = -hx + ((i + 0.5) * 2 * hx) / nx,
          ly = -hy + ((k + 0.5) * 2 * hy) / ny,
          lz = side * hz,
          px = F[q + O.PX] + F[r] * lx + F[r + 1] * ly + F[r + 2] * lz,
          py = F[q + O.PY] + F[r + 3] * lx + F[r + 4] * ly + F[r + 5] * lz,
          pz = F[q + O.PZ] + F[r + 6] * lx + F[r + 7] * ly + F[r + 8] * lz,
          d = Math.hypot(px - x, py - y, pz - z) || 0.01;
        if (d > far) continue;
        const c = Math.abs(((px - x) * n[0] + (py - y) * n[1] + (pz - z) * n[2]) / d), // how squarely the wave meets this patch
          J = imp(d) * dA * 2 * c * c;
        if (!woke) {
          w.wakeIsland(W.slab);
          woke = true;
        }
        impAt(w, W.slab, px, py, pz, -side * n[0] * J, -side * n[1] * J, -side * n[2] * J);
      }
  }
  return out;
}
// MASONRY ARRIVING ON A ZOMBIE. The solver has already pushed the two apart (the contact is in the zombie's own solve). What is worked out here is the wound:
// the work the piece did on the part it struck, which is the solver's own push at that contact times half the speed the two were closing at. For a part
// knocked freely that is the energy an inelastic blow loses; for a part caught between the masonry and the ground it is the far larger work of being
// crushed there. That energy goes into flesh and bone through the same code as a thrown brick. Masonry lying still on a part presses it and does no work.
function wallTouch(g, zw) {
  const s = g.s,
    w = g.w;
  if (s.stones) stoneTouch(g, zw); // (version 131) coldsnap's field walls (stonewall.js)
  if (!s.walls && !s.stones) return;
  let hit = null,
    pressed = null;
  const dts = (zw.dt * MS) / MRS,
    PN = (g._wtS = (g._wtS | 0) + 1);
  for (const c of zw.contacts) {
    const pr = c.b,
      lk = c.a;
    if (!pr || pr.ext == null || !c.rv || !(c.pn > 0) || !lk || !lk._zm) continue;
    if (c.fz) continue; // (version 130) the part was held by rule in this solve (as rigs.js rigTouch): it stopped the masonry as a fixed thing would, which it is not. The touch has woken it; they meet for real from the next step
    const be = s.ents[w.I[pr.ext * NI + IO.OW]];
    if (!be || (be.t !== 'wallb' && be.t !== 'wslab' && be.t !== 'pump' && be.t !== 'canopy' && be.t !== 'stone')) continue; /* (version 115) and the gas station's pumps and canopy. (version 131) coldsnap's stones also have coldsnap's rule (stonewall.js stoneTouch) */
    // (version 141) and a loose stone strikes each part it reaches as a blow, as a brick does: coldsnap's rule weighs a stone's push against the whole body,
    // which suits its 100 kg stones, but a 12.5 kg building stone falling on a head moves the body little and still breaks the skull. A stone still held in
    // its wall is fixed in the dead's world and strikes nothing.
    if (be.t === 'stone' && !pr.dyn) continue;
    if (c.n.y > RIGC.crush.down && be.t !== 'pump' && be.t !== 'canopy' && be.t !== 'stone') {
      // (version 130) masonry lying on the part, pressing it down: the push this step, newtons, and the weight of what presses (crushStep, below)
      if (lk._mN !== PN) {
        lk._mN = PN;
        lk._mNow = 0;
        lk._mKg = new Set();
        (pressed || (pressed = [])).push(lk);
      }
      lk._mNow += (c.pn * MS3 * MRS) / dts;
      lk._mKg.add(pr.ext);
      lk._mAt = [c.p.x * MS, c.p.y * MS, c.p.z * MS];
    }
    const nx = c.n.x,
      ny = c.n.y,
      nz = c.n.z,
      tx = lk.pos.x - c.p.x,
      ty = lk.pos.y - c.p.y,
      tz = lk.pos.z - c.p.z,
      sg = nx * tx + ny * ty + nz * tz < 0 ? -1 : 1, // the contact's line, turned to point from where they touch into the part
      vn = (c.rv[0] * nx + c.rv[1] * ny + c.rv[2] * nz) * sg * MRS; // how fast the masonry was closing on the part along that line, m/s
    if (vn <= 0) continue;
    const E = 0.5 * c.pn * MS3 * MRS * vn; // joules: the solver's push here (newton seconds) times half the closing speed
    if (!hit) hit = new Map();
    let H = hit.get(lk);
    if (!H) hit.set(lk, (H = { E: 0, top: 0 }));
    H.E += E;
    if (E >= H.top) {
      H.top = E;
      H.at = [c.p.x * MS, c.p.y * MS, c.p.z * MS];
      H.d = [nx * sg, ny * sg, nz * sg];
      H.v = vn;
    }
  }
  if (pressed) for (const lk of pressed) wallCrush(g, lk, PN);
  const pend = g._wPend || (g._wPend = new Set());
  if (hit)
    for (const [lk, H] of hit) {
      if (!pend.has(lk)) {
        pend.add(lk);
        lk._wE = 0;
        lk._wTop = 0;
        lk._wAge = 0;
      }
      lk._wE += H.E;
      lk._wIdle = 0;
      if (H.top >= lk._wTop) {
        lk._wTop = H.top;
        lk._wH = H;
      }
    }
  /* one blow for one arrival: the work is gathered while it keeps coming and worked out as a single wound when it has stopped (or after a quarter of a second) */
  for (const lk of pend) {
    lk._wAge++;
    if (lk._wIdle++ < WBLOW.gap && lk._wAge < WBLOW.most) continue;
    pend.delete(lk);
    const m = lk._zm,
      ze = s.ents[m.eid],
      E = lk._wE,
      H = lk._wH;
    lk._wH = null;
    if (!ze || E < WBLOW.J) continue;
    if (ze.st === ST.DOWN) {
      if (m.frozen) zFreeze(g, ze, false);
      continue;
    } // dead already: it is moved, nothing more is worked out
    if (m.zwA) zwOff(g, ze, m, 'hit');
    if (m.frozen) zAlert(g, ze, 'hit');
    const cr = zCr(m),
      v = Math.max(H.v, 0.6);
    zBlow(g, ze, cr, { wid: 'wbrick', k: 'fall', b: -1, E, noPush: 1, quiet: 1 }, H.at[0], H.at[1], H.at[2], [
      H.d[0] * v,
      H.d[1] * v,
      H.d[2] * v,
    ]);
    mscale(1); // zBlow leaves the scale set for the main world
    zAfter(g, ze, m, cr);
    const T = ze.crush || (ze.crush = { n: 0, J: 0, at: 0 });
    T.n++;
    T.J += E;
    T.at = s.steps | 0;
  }
}
// CRUSHED UNDER MASONRY (version 130), the logs' rule (rigs.js, CRUSHED UNDER A LOAD) carried over to masonry. A part with a piece of wall lying on it is not
// struck: the two are not closing, so the blows above count nothing. What the solver gives is the push down on the part. Once that push has stayed above what
// the part can bear (RIGC.crush.N, the same numbers) for RIGC.crush.steps of the zombies' steps running, the part gives way: the piece sinks RIGC.crush.give of
// the part's thickness into it, and the work is that distance times the push, never more than the weight of the pieces lying on it. Unlike a log's single
// give, the crushing goes on: for every MCRUSH.again seconds the push stays above what the part bears, it sinks the same share of what is left of the part
// again (my number). A head that gives way has its skull broken and the brain under it destroyed; a chest is crushed toward the line that ends the dead (ZDIE);
// a shin is broken and nothing more.
const MCRUSH = { again: 1.0 };
function wallCrush(g, lk, PN) {
  const s = g.s,
    w = g.w,
    F = w.F,
    CR = RIGC.crush,
    tol = CR.N[lk.seg];
  if (!tol) return;
  if (lk._mL !== PN - 1) lk._mH = [];
  lk._mL = PN;
  const H = lk._mH;
  H.push(lk._mNow);
  if (H.length > CR.steps) H.shift();
  if (H.length < CR.steps) return;
  let kg = 0;
  for (const b of lk._mKg) kg += F[b * S + O.MASS];
  const Fs = Math.min(Math.min.apply(null, H), C.GRAV * kg);
  if (lk._mT == null || PN - lk._mT > CR.rest) {
    lk._mPaid = 0;
    lk._mLeft = 1;
    lk._mT0 = PN;
  }
  if (Fs <= tol) return;
  lk._mT = PN;
  const per = Math.max(1, Math.round(MCRUSH.again / ((g.s.zw.dt * MS) / MRS))); // zombie steps in MCRUSH.again seconds
  const again = PN - lk._mT0 >= per;
  if (Fs <= lk._mPaid && !again) return;
  const o2 = lk.si * S,
    thick = 2 * Math.min(F[o2 + O.HX], F[o2 + O.HY], F[o2 + O.HZ]),
    sink = CR.give * lk._mLeft,
    E = sink * thick * (again ? Fs : Fs - lk._mPaid);
  if (again) {
    lk._mLeft -= sink;
    lk._mT0 = PN;
  } else if (!lk._mPaid) lk._mLeft -= sink;
  lk._mPaid = Fs;
  const ze = s.ents[lk._zm.eid];
  if (!ze || ze.st === ST.DOWN || E < RIGC.minJ) return;
  const m = lk._zm,
    cr = zCr(m),
    q = lk._mAt;
  if (m.zwA) zwOff(g, ze, m, 'hit');
  if (m.frozen) zAlert(g, ze, 'hit');
  zBlow(g, ze, cr, { wid: 'wbrick', k: 'fall', b: -1, E, noPush: 1, quiet: 1 }, q[0], q[1] + 0.05, q[2], [0, -0.6, 0]);
  mscale(1); // zBlow leaves the scale set for the main world
  zAfter(g, ze, m, cr);
  const T = ze.crush || (ze.crush = { n: 0, J: 0, at: 0 });
  T.n++;
  T.J += E;
  T.at = s.steps | 0;
  ze.pinJ = Math.round((ze.pinJ || 0) + E);
}
// (version 130) MASONRY LYING ON HIM. He is one box in the yard's world, so the part is found from where the piece touches him (opPart). A push down on that
// part above what it bears (the same RIGC.crush.N numbers) for RIGC.crush.steps steps running crushes it, and goes on crushing it once a second while it
// stays there: each time the harm is 50 for each time over what it bears the push is (my number), the push never counted above the weight of what lies on
// him. A whole wall's slab on his chest (about 2.2 times what it bears) kills him in a second; a crushed leg or arm is ruined but does not kill.
function wallOnHim(g) {
  const s = g.s,
    w = g.w,
    F = w.F,
    CI = w.CI,
    CF = w.CF,
    o = op(g);
  if (!o || !alive(o) || !(s.walls || s.stones)) return;
  const by = {};
  for (let c = 0; c < w.nc; c++) {
    let a = CI[c * 2],
      b = CI[c * 2 + 1];
    if (a < 0) a = -1 - a;
    if (b < 0) b = -1 - b;
    if (a !== o.b && b !== o.b) continue;
    const other = a === o.b ? b : a,
      be = s.ents[w.I[other * NI + IO.OW]];
    if (!be || (be.t !== 'wallb' && be.t !== 'wslab')) continue; // (version 131) coldsnap's stones harm him by coldsnap's rule (stonewall.js stoneStep)
    const q = c * C.CS,
      sg = b === o.b ? 1 : -1,
      fy = (sg * (CF[q + C.C_NX + 1] * CF[q + C.C_JN])) / DT; // up on him; pressed down is negative
    if (fy >= 0) continue;
    const part = opPart(g, o, CF[q + C.C_PX], CF[q + C.C_PX + 1], CF[q + C.C_PX + 2]),
      P = by[part] || (by[part] = { N: 0, kg: new Set() });
    P.N -= fy;
    P.kg.add(other);
  }
  const H = o.pin || (o.pin = {});
  for (const part of ['head', 'torso', 'Larm', 'Rarm', 'Lleg', 'Rleg']) {
    const P = by[part],
      h = H[part] || (H[part] = []);
    if (!P) {
      h.length = 0;
      continue;
    }
    let kg = 0;
    for (const b of P.kg) kg += F[b * S + O.MASS];
    h.push(Math.min(P.N, C.GRAV * kg));
    if (h.length > RIGC.crush.steps) h.shift();
    if (h.length < RIGC.crush.steps) continue;
    const tol = RIGC.crush.N[part === 'head' ? 'head' : part === 'torso' ? 'chest' : part[1] === 'a' ? 'uarm' : 'thigh'],
      Fs = Math.min.apply(null, h);
    if (Fs <= tol) continue;
    const k = part + 'T';
    if (H[k] != null && s.steps - H[k] < 60) continue;
    H[k] = s.steps;
    opWound(g, opBody(o), part, Math.round((50 * Fs) / tol), 0, 'crush');
    if (!alive(o)) return;
  }
}
// what the wall did to each it fell on, said once when the pieces have stopped arriving
function wallTell(g) {
  const s = g.s;
  if (!s.walls) return;
  for (const e of s.ents) {
    const T = e.crush;
    if (!T || !T.n || (s.steps | 0) - T.at < 60) continue;
    radio(
      g,
      'MOTH',
      'The wall came down on one. ' +
        (e.st === ST.DOWN
          ? e.cause === 'head'
            ? 'Its skull is crushed. It is dead.'
            : 'It is dead.'
          : 'It is still moving.'),
    );
    e.crushed = (e.crushed | 0) + T.n;
    e.crush = null;
  }
}
// THE SHOVE: both hands on the wall at shoulder height and his weight behind them. The force is what his boots can hold on the ground (the same grip the
// crowbar pull uses), set by Brawn with a seeded draw. It goes into the two bricks under his hands for a second and a half, and the same force goes back
// into him. Whether the wall goes over is the mortar's answer.
function wallStanding(g, W) {
  // the bricks still where they were laid, above his waist: what there is to put his hands on. A wall in one piece: the slab itself, while it stands
  const F = g.w.F,
    I = g.w.I,
    out = [];
  if (W.slab >= 0) {
    const o = W.slab * S;
    return 1 - 2 * (F[o + O.QX] * F[o + O.QX] + F[o + O.QZ] * F[o + O.QZ]) > Math.cos(WALLM.tilt) &&
      F[o + O.PY] + W.h / 2 > 0.9
      ? [W.slab]
      : out; // (version 106) and, a piece cracked off, its top above his waist
  }
  for (const b of W.bs) {
    if (!(I[b * NI + IO.FL] & FL.F_ACTIVE)) continue;
    const o = b * S;
    if (F[o + O.PY] < 0.9 || Math.abs(wallOf(W, F[o + O.PX], F[o + O.PZ])[1]) > 0.08) continue;
    out.push(b);
  }
  return out;
}
function wallUp(g, W) {
  const up = wallStanding(g, W);
  return W.slab >= 0 ? up.length > 0 : up.length >= 12;
}
function wallNear(g) {
  const s = g.s,
    o = op(g);
  if (!s.walls || !o) return null;
  const x = px(g, o.b),
    z = pz(g, o.b);
  for (const W of s.walls) {
    const at = wallOf(W, x, z);
    if (Math.abs(at[0]) > W.len / 2 + 0.2 || Math.abs(at[1]) > SHOVE.reach) continue;
    if (!wallUp(g, W)) continue;
    return { W, up: wallStanding(g, W), side: at[1] < 0 ? 1 : -1, along: at[0] };
  }
  return null;
}
function shoveForce(g, o, u) {
  const m = g.w.F[o.b * S + O.MASS];
  return PRY.mu * m * C.GRAV * (0.5 + (0.5 * ((o.sk || {}).brawn | 0)) / 100) * (SHOVE.lo + (SHOVE.hi - SHOVE.lo) * u);
}
// (version 141) coldsnap's stones (stonewall.js): the face he stands at, square on, within his reach at shoulder height. Returns the way he pushes (into
// the face), the point his hands meet it, and the stone or two under his hands, or null.
function stoneShoveNear(g) {
  const s = g.s,
    w = g.w,
    F = w.F,
    o = op(g);
  if (!s.stones || !o) return null;
  const x = px(g, o.b),
    z = pz(g, o.b);
  let best = null;
  for (const Wd of s.stones)
    for (const b of Wd.bs) {
      if (!(w.I[b * NI + IO.FL] & FL.F_ACTIVE)) continue;
      const q = b * S,
        r = q + O.R0,
        hy = F[q + O.HY];
      if (Math.abs(F[q + O.PY] - SHOVE.h) > hy + 0.15) continue; // a stone at his shoulder
      const dx = x - F[q + O.PX],
        dz = z - F[q + O.PZ];
      for (const ax of [0, 2]) {
        // its two upright faces' ways: its own x and z, which a stone laid square keeps level
        const nx = F[r + ax],
          nz = F[r + 6 + ax],
          nl = Math.hypot(nx, nz);
        if (nl < 0.9) continue; // tipped over: no face square to him
        const ux = nx / nl,
          uz = nz / nl,
          h = ax === 0 ? F[q + O.HX] : F[q + O.HZ],
          hs = ax === 0 ? F[q + O.HZ] : F[q + O.HX],
          dn = dx * ux + dz * uz,
          dt = -dx * uz + dz * ux;
        if (Math.abs(dn) < h || Math.abs(dn) - h > SHOVE.reach || Math.abs(dt) > hs + 0.1) continue;
        const gap = Math.abs(dn) - h;
        if (!best || gap < best.gap) {
          const sg = dn > 0 ? 1 : -1;
          best = { gap, b, Wd, mx: -ux * sg, mz: -uz * sg, tx: -uz, tz: ux, at: [F[q + O.PX] + ux * sg * h, F[q + O.PZ] + uz * sg * h] };
        }
      }
    }
  if (!best) return null;
  // his two hands, SHOVE.hands either side along the face: the stone nearest each at shoulder height
  const hands = [];
  for (const k of [-1, 1]) {
    const hx = best.at[0] + best.tx * k * SHOVE.hands,
      hz = best.at[1] + best.tz * k * SHOVE.hands;
    let bb = -1,
      bd = 1e9;
    for (const b of best.Wd.bs) {
      if (!(w.I[b * NI + IO.FL] & FL.F_ACTIVE)) continue;
      const q = b * S,
        d = Math.hypot(F[q + O.PX] - hx, F[q + O.PZ] - hz) + 2 * Math.abs(F[q + O.PY] - SHOVE.h);
      if (d < bd) ((bd = d), (bb = b));
    }
    if (bb >= 0 && hands.indexOf(bb) < 0) hands.push(bb);
  }
  if (!hands.length) hands.push(best.b);
  return { b: best.b, bs: hands, mx: best.mx, mz: best.mz, bldg: !!best.Wd.bldg };
}
function applyShove(g) {
  const s = g.s,
    w = g.w,
    o = op(g);
  if (!s.yard || !o || !alive(o) || s.busy || s.shove || o.stance === STANCE.PRONE) return false;
  const N = wallNear(g);
  if (!N) {
    const T = stoneShoveNear(g);
    if (!T) return false;
    s.shove = {
      o: o.id,
      stone: 1,
      bs: T.bs,
      p0: T.bs.map((b) => [w.F[b * S + O.PX], w.F[b * S + O.PY], w.F[b * S + O.PZ]]),
      n: SHOVE.steps,
      f: shoveForce(g, o, roll(s)),
      mx: T.mx,
      mz: T.mz,
      moved: 0,
    };
    faceBody(w, o.b, T.mx, T.mz);
    w.wakeIsland(T.bs[0]);
    return true;
  }
  const F = w.F,
    x = Math.max(-N.W.len / 2 + 0.1, Math.min(N.W.len / 2 - 0.1, N.along)), // how far along the wall his hands go
    hands = [];
  if (N.W.slab >= 0) hands.push(N.W.slab);
  else
    for (const hx of [x - SHOVE.hands, x + SHOVE.hands]) {
      let best = -1,
        bd = 1e9;
      for (const b of N.up) {
        const d =
          Math.abs(wallOf(N.W, F[b * S + O.PX], F[b * S + O.PZ])[0] - hx) + 2 * Math.abs(F[b * S + O.PY] - SHOVE.h);
        if (d < bd && hands.indexOf(b) < 0) {
          bd = d;
          best = b;
        }
      }
      if (best >= 0) hands.push(best);
    }
  if (!hands.length) return false;
  s.shove = { o: o.id, wall: N.W.id, bs: hands, n: SHOVE.steps, f: shoveForce(g, o, roll(s)), az: N.side, x, moved: 0 };
  faceBody(w, o.b, -N.W.az * N.side, N.W.ax * N.side);
  w.wakeIsland(hands[0]);
  return true;
}
function shoveStep(g) {
  const s = g.s,
    w = g.w,
    F = w.F,
    p = s.shove,
    o = s.ents[p.o],
    W = p.stone ? null : s.walls[p.wall];
  if (!o || !alive(o)) {
    s.shove = null;
    return;
  }
  if (p.stone) {
    // (version 141) at coldsnap's stones: the same push, square to the face, shared by the stones under his hands, and its reaction on him
    if (p.n > 0 && p.moved < SHOVE.follow) {
      const j = p.f * DT,
        bs = p.bs.filter((b) => w.I[b * NI + IO.FL] & FL.F_ACTIVE);
      for (const b of bs) {
        w.wake(b);
        impAt(w, b, F[b * S + O.PX], F[b * S + O.PY], F[b * S + O.PZ], (p.mx * j) / bs.length, 0, (p.mz * j) / bs.length);
      }
      if (bs.length) {
        w.applyImpulse(o.b, -p.mx * j, 0, -p.mz * j);
        const b = bs[0],
          i = p.bs.indexOf(b);
        p.moved = (F[b * S + O.PX] - p.p0[i][0]) * p.mx + (F[b * S + O.PZ] - p.p0[i][2]) * p.mz;
      }
    }
    if (--p.n > -60) return;
    s.shove = null;
    const went = p.bs.some((b, i) => !(w.I[b * NI + IO.FL] & FL.F_ACTIVE) || F[b * S + O.PY] < p.p0[i][1] - 0.3);
    noise(g, p.p0[0][0], p.p0[0][2], went ? 30 : SHOVE.noise, 'impact');
    radio(g, 'YOU', went ? 'It went over.' : p.moved > 0.02 ? 'It rocked but stayed up.' : 'It held. I cannot move it.');
    return;
  }
  const mx = -W.az * p.az,
    mz = W.ax * p.az; // the way he pushes: square to the wall, away from him
  if (p.n > 0 && p.moved < SHOVE.follow) {
    // his arms follow it a forearm's length and no further
    const j = p.f * DT;
    if (W.slab >= 0) {
      // where his hands are on the slab: at shoulder height, as far along it as he stands, on the face nearest him
      const q = W.slab * S,
        r = q + O.R0,
        lx = p.x,
        ly = Math.max(-W.h / 2, Math.min(W.h / 2, SHOVE.h - (W.c0 | 0) * wallDims(W).uy - W.h / 2)),
        hx = F[q + O.PX] + F[r] * lx + F[r + 1] * ly,
        hy = F[q + O.PY] + F[r + 3] * lx + F[r + 4] * ly,
        hz = F[q + O.PZ] + F[r + 6] * lx + F[r + 7] * ly;
      w.wake(W.slab);
      impAt(w, W.slab, hx, hy, hz, mx * j, 0, mz * j);
      p.moved = wallOf(W, hx, hz)[1] * p.az;
    } else {
      const bs = p.bs.filter((b) => w.I[b * NI + IO.FL] & FL.F_ACTIVE && W.bs.indexOf(b) >= 0);
      if (!bs.length) {
        /* it became its bricks under his hands: he pushes on the two now nearest them */
        const up = wallStanding(g, W)
          .map((b) => [
            Math.abs(wallOf(W, F[b * S + O.PX], F[b * S + O.PZ])[0] - p.x) + 2 * Math.abs(F[b * S + O.PY] - SHOVE.h),
            b,
          ])
          .sort((a, c) => a[0] - c[0]);
        p.bs = up.slice(0, 2).map((u) => u[1]);
        p.z0 = p.bs.length ? wallOf(W, F[p.bs[0] * S + O.PX], F[p.bs[0] * S + O.PZ])[1] - p.moved * p.az : 0;
      }
      for (const b of p.bs) {
        w.wake(b);
        impAt(
          w,
          b,
          F[b * S + O.PX],
          F[b * S + O.PY],
          F[b * S + O.PZ],
          (mx * j) / p.bs.length,
          0,
          (mz * j) / p.bs.length,
        );
      }
      if (p.bs.length)
        p.moved = (wallOf(W, F[p.bs[0] * S + O.PX], F[p.bs[0] * S + O.PZ])[1] - (p.z0 == null ? 0 : p.z0)) * p.az;
    }
    if (W.slab >= 0 || p.bs.length) w.applyImpulse(o.b, -mx * j, 0, -mz * j);
  }
  if (--p.n > -60) return;
  s.shove = null;
  const went = !wallUp(g, W);
  noise(g, W.x, W.z, went ? 30 : SHOVE.noise, 'impact');
  radio(g, 'YOU', went ? 'It went over.' : p.moved > 0.02 ? 'It rocked but stayed up.' : 'It held. I cannot move it.');
}
function shoveInfo(g) {
  const N = wallNear(g),
    T = N || !g.s.yard ? null : stoneShoveNear(g), // (version 141) or coldsnap's stones
    o = op(g);
  if (!N && !T) return null;
  const prone = o.stance === STANCE.PRONE;
  return {
    eid: g.w.I[(T ? T.b : N.W.slab >= 0 ? N.W.slab : N.W.bs[0]) * NI + IO.OW],
    cmd: prone || g.s.shove ? null : ['V'],
    name: T ? 'Stone wall' : 'Brick wall',
    act: 'SHOVE',
    tool: 'Put his shoulder into it.',
    skill: 'Brawn ' + o.sk.brawn,
    note: 'A loose wall may go over. A sound one will not move.',
    noise: 30,
    why: prone ? 'He has to get up first.' : g.s.shove ? 'Pushing.' : '',
  };
}

// THE DEMOLITION CHARGE. A bare charge with no casing: no fragments, only its burst. He kneels at a wall that is tied into a building, sets it against the foot of the
// wall on his side and lights its fuse; how long the setting takes is his Mechanics. It lies there as a real body until the fuse runs out, then bursts where it
// lies (hits-noise-blasts.js, grenBlast with big). What the burst does to the wall, the walls tied to it, the rafters, the dead and him is the burst's push and
// pressure at each one's distance; nothing is decided here.
// big: how many grenades' filling it holds. fuse: game steps (ten seconds). secs: seconds to set at Mechanics 0 and at 100. My numbers.
// (version 98) big 8 to 50, so the burst takes down the whole shed and not one side of it. Fifty grenades' filling is about 12 kg of TNT, near enough a
// military satchel charge of sixteen 1.25 lb blocks (figures from memory, not checked against a source); kg and size follow it (about 1600 kg a cubic metre).
// Measured with tools/charge-test.cjs over seeds 7 11 23 42 101 202 (notes.md, version 98): set at the back wall or either front wall, all five walls fall
// every time; at a side wall, the short front wall on the far side is left standing. Its wave tears his lungs within about 4 m, rings his ears to about 7 m,
// and from 9 m he is unharmed. clear: the distance the USE card tells him.
const CHARGE = { big: 50, fuse: 600, secs: [8, 3], kg: 10, hx: 0.15, hy: 0.075, hz: 0.075, clear: 9 };
function chargeSecs(o) {
  return CHARGE.secs[0] + ((CHARGE.secs[1] - CHARGE.secs[0]) * ((o.sk || {}).mech | 0)) / 100;
}
function chargeInfo(g) {
  const s = g.s,
    o = op(g),
    n = s.kit && s.kit.tools ? s.kit.tools.charge | 0 : 0;
  if (!n) return null;
  let N = wallNear(g);
  if (N && !N.W.tied) N = null;
  const Q = N ? null : stationNear(g); /* (version 115) or at the foot of a pump or a canopy post */
  if (!N && !Q) return null;
  const prone = o.stance === STANCE.PRONE;
  return {
    eid: Q ? Q.eid : g.w.I[(N.W.slab >= 0 ? N.W.slab : N.W.bs[0]) * NI + IO.OW],
    cmd: prone ? null : ['E'],
    name: Q ? Q.nm : 'Brick wall',
    act: 'SET CHARGE',
    tool: n + (n > 1 ? ' demolition charges left.' : ' demolition charge left.'),
    skill: 'Mechanics ' + o.sk.mech,
    note:
      'Takes ' +
      Math.round(chargeSecs(o)) +
      ' seconds to set. Then ' +
      Math.round(CHARGE.fuse / 60) +
      ' seconds to get at least ' +
      CHARGE.clear +
      ' metres away.',
    noise: 70,
    why: prone ? 'He has to get up first.' : '',
  };
}
function applyCharge(g) {
  const s = g.s,
    o = op(g);
  if (!busyOk(g) || !(s.kit.tools.charge > 0) || o.stance === STANCE.PRONE) return false;
  let N = wallNear(g);
  if (N && !N.W.tied) N = null;
  const Q = N ? null : stationNear(g);
  if (!N && !Q) return false;
  if (Q)
    return (
      busyStart(g, { k: 'charge', n: Math.round(chargeSecs(o) * 60), txt: 'Setting the charge', at: Q.at, yaw: Q.yaw }),
      true
    ); /* (version 115) at a pump's or a post's foot */
  busyStart(g, {
    k: 'charge',
    n: Math.round(chargeSecs(o) * 60),
    txt: 'Setting the charge',
    wall: N.W.id,
    side: N.side,
    along: Math.round(N.along * 100) / 100,
  });
  return true;
}
function chargeSet(g, j) {
  const s = g.s,
    w = g.w,
    W = j.at ? null : s.walls[j.wall];
  if (!(s.kit.tools.charge > 0)) return radio(g, 'YOU', 'Lost the charge.');
  if (--s.kit.tools.charge <= 0) delete s.kit.tools.charge;
  const at = j.at || wallAt(W, j.along, -j.side * (BRICK.hz + CHARGE.hz + 0.02)),
    q = j.at ? yawQ(Math.sin(j.yaw), Math.cos(j.yaw)) : yawQ(-W.az, W.ax),
    b = w.addBox(at[0], CHARGE.hy, at[1], CHARGE.hx, CHARGE.hy, CHARGE.hz, CHARGE.kg, {
      kind: K.CRATE,
      friction: 0.7,
      restitution: 0,
    }),
    e = { t: 'dcharge', b, st: ST.OK, fuse: CHARGE.fuse, id: s.ents.length };
  w.setPose(b, at[0], CHARGE.hy, at[1], q[0], q[1], q[2], q[3]);
  s.ents.push(e);
  w.I[b * NI + IO.OW] = e.id;
  (s.charges || (s.charges = [])).push(e.id);
  radio(g, 'YOU', 'Charge set. ' + Math.round(CHARGE.fuse / 60) + ' seconds. Get well clear.');
}
function chargeStep(g) {
  const s = g.s,
    w = g.w;
  for (let i = s.charges.length - 1; i >= 0; i--) {
    const e = s.ents[s.charges[i]];
    if (--e.fuse > 0) continue;
    s.charges.splice(i, 1);
    const x = px(g, e.b),
      y = py(g, e.b),
      z = pz(g, e.b),
      o = op(g);
    e.st = ST.GONE;
    w.remove(e.b);
    removeFromOrder(w, e.b);
    grenBlast(g, x, y, z, o ? o.id : -1, CHARGE.big);
  }
  if (!s.charges.length) s.charges = null;
}
