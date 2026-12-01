// game.js, part: field walls of big dressed stones, the kind coldsnap builds its town and its field walls from, for the jeep to push over. The parts are joined in the order src/sources.json lists and share one scope.
// =============================== STONE FIELD WALLS =================================
// (version 110) COLDSNAP'S WAY: every stone is a body of its own, laid in courses, joined to the stones it touches by joints that let go past a set force, and
// asleep until something disturbs it. Coldsnap's stones are 0.8 m cubes it calls 100 kg (that weight is a game's number, not stone's); these are smaller and
// carry stone's real weight: a block of limestone 500 x 300 x 250 mm, 2300 kg a cubic metre, 86 kg, laid in running bond
// one block thick, the ends of every other course a half block. Their joints are the brick walls' mortar locks (core.js MORTAR JOINTS, masonry.js), at the
// same mortar's strength (sound mortar since version 127): under each block, wherever it lies over a block of the course below (or the ground), two locks, one at each face, each
// holding a sixth of what that much bed holds; between neighbours in a course, one lock for the upright joint. A standing lattice of bricks could not stand
// in this solver (276 bodies bend like rubber); two dozen blocks of five courses do, each lock starting out carrying the weight above it. One block
// thick and 1.55 m high, a wall of them tips over its foot when pushed at the jeep's bumper with less than the jeep's whole engine (2.2 t on a 0.25 m
// footing against about 4.4 kN at 0.8 m); a heavier, squatter wall of 600 x 400 x 400 mm blocks stopped the jeep dead at anything under 6 m/s.
// Nothing decides that one falls: what pushes on a block loads its locks, and the overloaded ones let go. A block whose mortar has gone is a loose block.
// The blocks meet the dead in the dead's own world, as the bricks do (masonry.js ZGRP), and what a falling block does to one is masonry.js wallTouch's blow.
const STONEW = {
  B: { hx: 0.25, hy: 0.15, hz: 0.125, kgm3: 2300, mu: 0.7 }, // limestone on limestone, a friction of 0.7: a design choice, not measured
  joint: 0.01, // the mortar's thickness, m
  n: [4, 6], // blocks to a course, fewest and most
  courses: 5, // 1.55 m high: to his shoulder, well over the jeep's bumper
  count: 3, // walls set down on a map
};
// x, z: the wall's middle; ax, az: the way it runs (one of the four compass ways); n blocks to a course
function stoneWallBuild(g, ent, x, z, ax, az, n) {
  const w = g.w,
    s = g.s,
    B = STONEW.B,
    J = STONEW.joint,
    ux = 2 * B.hx + J, // a block and an upright joint
    uy = 2 * B.hy + J, // a course
    len = n * ux - J,
    x0 = -len / 2,
    q0 = yawQ(-az, ax),
    at = (lx) => [x + ax * lx, z + az * lx],
    gnd = wallGround(w),
    rows = [],
    Wd = { id: (s.stones || (s.stones = [])).length, x, z, ax, az, n, bs: [] };
  for (let c = 0; c < STONEW.courses; c++) {
    const odd = c & 1,
      y = J + B.hy + c * uy,
      row = [];
    for (let i = 0; i < n + odd; i++) {
      let xa = i * ux - (odd ? ux / 2 : 0),
        xb = xa + ux - J;
      if (xa < 0) xa = 0;
      if (xb > len) xb = len; // the ends of the odd courses are half blocks
      const kg = (xb - xa) * 2 * B.hy * 2 * B.hz * B.kgm3,
        p = at(x0 + (xa + xb) / 2),
        b = w.addBox(p[0], y, p[1], (xb - xa) / 2, B.hy, B.hz, kg, {
          kind: K.CRATE,
          friction: B.mu,
          restitution: 0.05,
          shun: ZGRP,
          q: q0,
        }),
        e = ent({ t: 'stone', b, st: ST.OK, sw: Wd.id });
      w.I[b * NI + IO.OW] = e.id;
      w.I[b * NI + IO.FL] |= FL.F_SLEEP; // it stands asleep until something disturbs it
      row.push({ b, xa, xb, y, load: kg * C.GRAV, on: [] });
      Wd.bs.push(b);
    }
    rows.push(row);
  }
  // what each block carries, from the top down: its own weight and what is handed down to it, passed on to what it lies over in proportion to how much lies on each
  const ground = [{ b: gnd, xa: -1, xb: len + 1, load: 0, on: [] }];
  for (let c = STONEW.courses - 1; c >= 0; c--) {
    const under = c ? rows[c - 1] : ground;
    for (const q of rows[c]) {
      let tot = 0;
      for (const u of under) {
        const a = Math.max(q.xa, u.xa),
          zz = Math.min(q.xb, u.xb);
        if (zz - a < 0.02) continue;
        q.on.push([u, a, zz]);
        tot += zz - a;
      }
      for (const o of q.on) {
        o[3] = (q.load * (o[2] - o[1])) / tot;
        o[0].load += o[3];
      }
    }
  }
  // the mortar, each lock starting out carrying its share of the weight above it
  for (let c = 0; c < STONEW.courses; c++) {
    const row = rows[c];
    for (let i = 1; i < row.length; i++) {
      const p = at(x0 + row[i].xa - J / 2);
      w.joint(row[i - 1].b, row[i].b, p[0], row[i].y, p[1], MORTAR.bond * 2 * B.hy * 2 * B.hz, undefined, 2); // the upright joint between neighbours
    }
    for (const q of row)
      for (const [u, a, zz, N] of q.on) {
        const hold = MORTAR.bond * (zz - a) * 2 * B.hz; // what the bed holds where it lies over this block
        for (const sg of [-1, 1]) {
          const lx = x0 + (a + zz) / 2,
            p = [x + ax * lx - az * sg * B.hz, z + az * lx + ax * sg * B.hz],
            j = w.joint(u.b, q.b, p[0], q.y - B.hy - J / 2, p[1], hold / 6, undefined, 3);
          w.JF[j * C.JS + 8] = (N / 2) * DT;
        }
      }
  }
  s.stones.push(Wd);
  return Wd;
}
// where they stand: STONEW.count walls, each on open, level ground the layout has not kept for the road, the forecourt or the station, clear of everything
// already set down and of the dead, and not between him and his jeep. From their own seeded stream, so nothing else on the map moves.
function stonePlace(g, ent) {
  const w = g.w,
    s = g.s,
    M = g.M,
    I = w.I,
    R = YARD / 2,
    rk = new RNG((s.seed ^ 0x570e) >>> 0),
    res = (M.lay && M.lay.res) || [];
  const clear = (x0, z0, x1, z1) => {
    if (hillIn(M, (x0 + x1) / 2, (z0 + z1) / 2, Math.max(x1 - x0, z1 - z0) / 2 + 0.5)) return false;
    if (res.some((o) => x1 > o[0] && x0 < o[2] && z1 > o[1] && z0 < o[3])) return false;
    for (let i = 0; i < w.n; i++) {
      const fl = I[i * NI + IO.FL];
      if (!(fl & FL.F_ACTIVE) || isGnd(I[i * NI + IO.KD])) continue;
      const k = i * 6,
        A = w.AB;
      if (A[k] < x1 && A[k + 3] > x0 && A[k + 2] < z1 && A[k + 5] > z0 && A[k + 4] > 0.05) return false;
    }
    for (const q of M.lay.z || []) if (q[0] > x0 - 1 && q[0] < x1 + 1 && q[1] > z0 - 1 && q[1] < z1 + 1) return false;
    const S0 = M.start;
    if (S0 && S0[0] > x0 - 3 && S0[0] < x1 + 3 && S0[1] > z0 - 3 && S0[1] < z1 + 3) return false;
    if (M.gate && Math.abs(M.gate[0] - (x0 + x1) / 2) < 6 && M.gate[1] - (z0 + z1) / 2 < 8) return false; // the way out stays open
    return true;
  };
  const B = STONEW.B;
  let made = 0;
  for (let k = 0; k < 400 && made < STONEW.count; k++) {
    const n = Math.round(rk.range(STONEW.n[0], STONEW.n[1])),
      len = n * (2 * B.hx + STONEW.joint),
      along = rk.range(0, 1) < 0.5,
      ax = along ? 1 : 0,
      az = along ? 0 : 1,
      x = Math.round(rk.range(-R + 3, R - 3) * 10) / 10,
      z = Math.round(rk.range(-R + 3, R - 3) * 10) / 10,
      hx = (along ? len / 2 : B.hz) + 2.5, // room round it to drive up to it and for it to fall into
      hz = (along ? B.hz : len / 2) + 2.5;
    if (Math.abs(x) + hx > R - 0.5 || Math.abs(z) + hz > R - 0.5) continue;
    if (!clear(x - hx, z - hz, x + hx, z + hz)) continue;
    if ((s.stones || []).some((Wd) => Math.hypot(Wd.x - x, Wd.z - z) < 7)) continue;
    stoneWallBuild(g, ent, x, z, ax, az, n);
    made++;
  }
}
