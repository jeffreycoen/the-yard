// game.js, part: the mound of earth in the yard and the pile of logs held on its slope. The parts are joined in the order src/sources.json lists and share one scope.
// =============================== THE HILL AND THE LOG PILE =================================
// THE HILL: a mound with flat faces standing on the yard's floor: a level top, a long front slope, a shorter back slope and two side slopes. Its height at any
// point is one function (hillAt in walker.js), read by the zombies' world for where their feet land. In the main world the same faces are solid boxes of earth
// whose top faces lie on those planes, so Rook, rounds, grenades and the logs rest on and are stopped by the same ground the zombies walk on. Earth stops sight.
// THE LOG PILE: logs lie across the front slope near its top, one against the next. One rope is hitched round the middle of the lowest log and runs up the slope,
// on the ground under the others, to a stake near the top. The rope does not stretch, so it is one of the solver's point locks between the stake and that log, as
// a hoist's rope is (rigs.js): hitched, the log can neither slide nor roll, and it holds the logs above it. The pull in the rope is the logs' weight down the slope.
// Cut where it is made fast at the stake, and the solver has the logs. (A timber laid below the logs as a chock was tried first: its grip on the earth held the
// pile on its own, rope or no rope, so the rope would have been for show.)
// A LOG is a row of balls welded into one stiff piece, because the engine's only round shape is the ball: it rolls as a log rolls (a ball's own spin weight is
// two fifths of m r r where a solid cylinder's is a half, so it picks up speed about 7% quicker than a true log would). In the zombies' world each ball
// meets the dead as its own body with its own share of the log's weight, and the welds bring the rest of the log's weight to bear over the next steps.
// WHAT THE LOGS DO TO THE DEAD is worked out as for a hung load (rigs.js, rigTouch): half the solver's push in each contact times the speed the two closed at.
// Every size, weight and slope here is my number: green oak at 1,100 kg a cubic metre, a front slope of about 16 degrees.
const HILLC = {
  sizes: [
    { H: 2.3, back: 4, top: 2, run: 8, half: 3, side: 4 }, // tried first; the smaller ones where the yard has no room for it. No face steeper than 30 degrees.
    { H: 1.7, back: 3, top: 2, run: 6, half: 2, side: 3 },
    { H: 1.45, back: 3, top: 2, run: 5, half: 2, side: 3 },
    { H: 1.2, back: 2, top: 2, run: 4, half: 2, side: 2 },
  ],
  thick: 0.3,
  out: 4, // clear ground kept past the foot of the front slope, metres
  foot: 2, // how many of the dead stand at the foot
  log: { n: 3, r: 0.45, kgm: 700, ball: 0.6 }, // 0.9 m through, green oak at 1,100 kg a cubic metre: 700 kg for each metre of length; ball: the most that lies between the middles of two balls of a log
  low: 3.1, // how far down the slope from the top edge the lowest log lies
  stake: { at: 0.5, h: 0.3 },
};
RIGC.logs = { n: 'Log rope' };
RIGC.load.logs = { n: 'Log pile', kg: 0 }; // its weight is set when the pile is made
BLOW.rig_logs = { n: 'log', ty: 'blunt', m: 800, d: 0.1, cl: 0.15 };
function hillY(g, x, z) {
  const h = g.M && g.M.hill;
  return h ? Mx.hillAt(h, x, z) : 0;
}
// the hill's own height and slopes at (u, v), measured from its top edge: [height, rise per metre downhill, rise per metre across]
function hillProf(h, u, v) {
  const a = u < -h.top ? (h.H * (u + h.top + h.back)) / h.back : u < 0 ? h.H : h.H * (1 - u / h.run),
    da = u < -h.top ? h.H / h.back : u < 0 ? 0 : -h.H / h.run,
    av = Math.abs(v),
    t = av < h.half ? 1 : 1 - (av - h.half) / h.side,
    dt = av < h.half ? 0 : (v > 0 ? -1 : 1) / h.side;
  return [a * t, da * t, a * dt];
}
// a body's turn from its three axes in the world (x: ex, y: n, z: ez)
function quatOf(ex, n, ez) {
  const m00 = ex[0],
    m10 = ex[1],
    m20 = ex[2],
    m01 = n[0],
    m11 = n[1],
    m21 = n[2],
    m02 = ez[0],
    m12 = ez[1],
    m22 = ez[2],
    tr = m00 + m11 + m22;
  let w, x, y, z;
  if (tr > 0) {
    const s = Math.sqrt(tr + 1) * 2;
    w = s / 4;
    x = (m21 - m12) / s;
    y = (m02 - m20) / s;
    z = (m10 - m01) / s;
  } else if (m00 > m11 && m00 > m22) {
    const s = Math.sqrt(1 + m00 - m11 - m22) * 2;
    w = (m21 - m12) / s;
    x = s / 4;
    y = (m01 + m10) / s;
    z = (m02 + m20) / s;
  } else if (m11 > m22) {
    const s = Math.sqrt(1 + m11 - m00 - m22) * 2;
    w = (m02 - m20) / s;
    x = (m01 + m10) / s;
    y = s / 4;
    z = (m12 + m21) / s;
  } else {
    const s = Math.sqrt(1 + m22 - m00 - m11) * 2;
    w = (m10 - m01) / s;
    x = (m02 + m20) / s;
    y = (m12 + m21) / s;
    z = s / 4;
  }
  return [w, x, y, z];
}
// the frame of a piece of the hill's surface round (u, v): where its middle is, and its three axes (down the slope, out of the ground, across)
function hillFrame(h, u, v) {
  const p = hillProf(h, u, v),
    gu = p[1],
    gv = p[2],
    U = [h.ux, 0, h.uz],
    V = [-h.uz, 0, h.ux],
    le = Math.hypot(1, gu),
    ex = [U[0] / le, gu / le, U[2] / le],
    ln = Math.hypot(gu, gv, 1),
    n = [(-gu * U[0] - gv * V[0]) / ln, 1 / ln, (-gu * U[2] - gv * V[2]) / ln],
    ez = [ex[1] * n[2] - ex[2] * n[1], ex[2] * n[0] - ex[0] * n[2], ex[0] * n[1] - ex[1] * n[0]];
  return { c: [h.x + u * h.ux - v * h.uz, p[0], h.z + u * h.uz + v * h.ux], ex, n, ez, gu, gv, q: quatOf(ex, n, ez) };
}
// is (x, z), with r to spare, on the hill or on the ground kept clear at its foot
function hillIn(M, x, z, r) {
  const h = M.lay && M.lay.hill;
  if (!h) return false;
  const dx = x - h.x,
    dz = z - h.z,
    u = dx * h.ux + dz * h.uz,
    v = dz * h.ux - dx * h.uz;
  return u > -h.top - h.back - r && u < h.run + HILLC.out + r && Math.abs(v) < h.half + h.side + r;
}
// where the hill stands (called as the yard is laid out, once everything else has its place): from its own seeded stream, clear of everything, its foot far from where
// he starts. Those of the dead whose places it covers, and enough others to make HILLC.foot, are moved to its foot.
function hillSpot(M, occ, L, R) {
  if (G._noRigs || G._noHill) return null;
  const rk = new RNG((M.seed ^ 0x4b11) >>> 0),
    S0 = M.start;
  occ = occ.concat((L.walls || []).map((q) => q.keep)); // the brick wall and the ruin, with the ground each keeps clear, where some of the dead stand
  let h = null;
  for (const sz of HILLC.sizes)
    for (let k = 0; k < 500 && !h; k++) {
      const a = rk.int(8) * (Math.PI / 4),
        ux = Math.round(Math.sin(a) * 1e4) / 1e4,
        uz = Math.round(Math.cos(a) * 1e4) / 1e4,
        x = Math.round(rk.range(-R + 2, R - 2) * 10) / 10,
        z = Math.round(rk.range(-R + 2, R - 2) * 10) / 10;
      if (Math.hypot(x + ux * (sz.run + 2) - S0[0], z + uz * (sz.run + 2) - S0[1]) < YGEN.zFar + 2) continue;
      if (Math.hypot(x - S0[0], z - S0[1]) < 9) continue;
      let ok = true;
      for (let u = -sz.top - sz.back; u <= sz.run + HILLC.out && ok; u += 0.5) {
        const wide = u > sz.run + 0.5 ? 2 : sz.half + sz.side;
        for (let v = -wide; v <= wide && ok; v += 0.5) {
          const X = x + u * ux - v * uz,
            Z = z + u * uz + v * ux;
          if (Math.abs(X) > R - 0.4 || Math.abs(Z) > R - 0.4) ok = false;
          else if (occ.some((o) => X + 0.6 > o[0] && X - 0.6 < o[2] && Z + 0.6 > o[1] && Z - 0.6 < o[3])) ok = false;
        }
      }
      if (ok) h = Object.assign({ x, z, ux, uz, k: 0.25 }, sz);
    }
  if (!h) return null;
  hillFoot(M, L, h, rk);
  return h;
}
// (version 104) those of the dead whose places the hill covers, and enough others to make HILLC.foot, moved to its foot. Split from hillSpot so the hill can be
// found early, before the rest of the map is set down round it, and the dead moved once they are all placed.
function hillFoot(M, L, h, rk) {
  rk = rk || new RNG((M.seed ^ 0x4b12) >>> 0);
  const uv = (q) => [(q[0] - h.x) * h.ux + (q[1] - h.z) * h.uz, (q[1] - h.z) * h.ux - (q[0] - h.x) * h.uz],
    spot = (i) => {
      const u = h.run + 1 + i * 1.1 + rk.range(0, 0.3),
        v = (i % 2 ? 0.7 : -0.7) + rk.range(-0.3, 0.3),
        yaw = Math.round((Math.atan2(h.ux, h.uz) + rk.range(-0.9, 0.9)) * 1000) / 1000; // (version 96) it faces away from the hill, give or take 50 degrees, so he can stand at the stake behind it unseen. It takes a pace of ZPACE the way it faces as it finds its feet (yard-layout.js), so it is set down that far back
      return [
        Math.round((h.x + u * h.ux - v * h.uz - ZPACE * Math.sin(yaw)) * 100) / 100,
        Math.round((h.z + u * h.uz + v * h.ux - ZPACE * Math.cos(yaw)) * 100) / 100,
        yaw,
      ];
    };
  let n = 0;
  const fixed = L.zFixed != null ? L.zFixed : (L.bw ? 2 : 0) + (L.shed ? SHED.dead.length : 0); // those placed for a reason (behind the brick wall, inside the buildings, at the pumps, on the road) keep their places
  for (let i = fixed; i < L.z.length; i++) {
    const p = uv(L.z[i]);
    if (p[0] > -h.top - h.back - 0.8 && p[0] < h.run + 0.6 && Math.abs(p[1]) < h.half + h.side + 0.8 && n < 3)
      L.z[i] = spot(n++);
    else if (p[0] >= h.run + 0.6 && p[0] < h.run + HILLC.out && Math.abs(p[1]) < 1) n++;
  }
  for (let i = L.z.length - 1; i >= fixed && n < HILLC.foot; i--) {
    const p = uv(L.z[i]);
    if (p[0] > h.run && p[0] < h.run + HILLC.out + 0.5 && Math.abs(p[1]) < 1) continue;
    L.z[i] = spot(n++);
  }
}
function hillPlace(g, ent) {
  const s = g.s,
    w = g.w,
    M = g.M,
    C0 = HILLC,
    h = M.lay && M.lay.hill;
  if (!h) return;
  M.hill = h;
  // the earth: one box for each flat face, and metre squares on the four corner pieces where two slopes meet
  const e = ent({ t: 'rig', k: 'logs', lk: 'logs', st: ST.OK, u: [h.ux, h.uz], hits: [], cutS: 0, posts: [] });
  const earth = (u0, u1, v0, v1) => {
    const f = hillFrame(h, (u0 + u1) / 2, (v0 + v1) / 2),
      hx = ((u1 - u0) / 2) * Math.hypot(1, f.gu) * (f.gu && f.gv ? 1.03 : 1),
      hz = ((v1 - v0) / 2) * Math.hypot(1, f.gv) * (f.gu && f.gv ? 1.03 : 1);
    w.addBox(f.c[0] - f.n[0] * C0.thick, f.c[1] - f.n[1] * C0.thick, f.c[2] - f.n[2] * C0.thick, hx, C0.thick, hz, 0, {
      kind: K.HILL,
      friction: 0.8,
      restitution: 0,
      q: f.q,
    });
  };
  const uB = -h.top - h.back,
    vS = h.half + h.side;
  earth(uB, -h.top, -h.half, h.half);
  earth(-h.top, 0, -h.half, h.half);
  earth(0, h.run, -h.half, h.half);
  earth(-h.top, 0, -vS, -h.half);
  earth(-h.top, 0, h.half, vS);
  for (const ur of [
    [uB, -h.top],
    [0, h.run],
  ])
    for (const sg of [-1, 1])
      for (let u = ur[0]; u < ur[1]; u++)
        for (let v = h.half; v < vS; v++) earth(u, u + 1, sg > 0 ? v : -v - 1, sg > 0 ? v + 1 : -v);
  // the front slope, measured along its surface from the top edge
  const th = Math.atan2(h.H, h.run),
    cs = Math.cos(th),
    sn = Math.sin(th),
    f = hillFrame(h, h.run / 2, 0),
    at = (d, up, v) => [
      h.x + d * cs * h.ux - v * h.uz + f.n[0] * up,
      h.H - d * sn + f.n[1] * up,
      h.z + d * cs * h.uz + v * h.ux + f.n[2] * up,
    ],
    own = (b) => ((w.I[b * NI + IO.OW] = e.id), b),
    len = Math.min(4, 2 * h.half - 0.8),
    Lg = {
      n: C0.log.n,
      r: C0.log.r,
      len,
      balls: 2 * Math.round((len - 2 * C0.log.r) / (2 * C0.log.ball)) + 1,
      kg: Math.round(C0.log.kgm * len),
    };
  e.kg = Lg.n * Lg.kg;
  e.logKg = Lg.kg;
  e.bods = [];
  e.logs = [];
  for (let i = 0; i < Lg.n; i++) {
    const d = C0.low - i * (2 * Lg.r + 0.01),
      row = [];
    for (let k = 0; k < Lg.balls; k++) {
      const v = -Lg.len / 2 + Lg.r + (k * (Lg.len - 2 * Lg.r)) / (Lg.balls - 1),
        p = at(d, Lg.r, v);
      row.push(
        own(
          w.add(C.SPHERE, p[0], p[1], p[2], Lg.r, Lg.r, Lg.r, Lg.kg / Lg.balls, {
            kind: K.CRATE,
            friction: 0.7,
            restitution: 0.02,
            group: 860 + i,
          }),
        ),
      );
      if (k) w.weld(row[k - 1], row[k], 1e9);
    }
    e.logs.push(row);
    for (const b of row) e.bods.push(b);
  }
  e.load = e.logs[0][(Lg.balls - 1) >> 1]; // the middle of the lowest log: where the rope is hitched
  {
    const p = at(C0.stake.at, 0.2, 0),
      tie = at(C0.stake.at, 0.08, 0),
      st = own(
        w.addBox(p[0], p[1], p[2], 0.05, C0.stake.h, 0.05, 0, { kind: K.CRATE, friction: 0.6, q: yawQ(h.ux, h.uz) }),
      );
    e.posts.push(st);
    e.P = tie;
    e.C = [p[0], p[1] + C0.stake.h + 0.05, p[2]];
    e.j = w.joint(st, e.load, tie[0], tie[1], tie[2], RIGC.rope.hold, undefined, false);
    e.b = own(
      w.addBox(e.C[0], e.C[1], e.C[2], 0.04, 0.1, 0.04, 0, { kind: K.CRATE, friction: 0.6, q: yawQ(h.ux, h.uz) }),
    );
    w.I[e.b * NI + IO.FL] |= FL.F_GHOST;
  }
  e.tens = Math.round(Lg.n * Lg.kg * 9.81 * sn); // the logs' weight down the slope
  s.rigs = (s.rigs | 0) + 1;
  if (s.zw) {
    mscale(1);
    s.zw.field.hill = Object.assign({}, h);
    Mx.bindField(s.zw);
    mscale(0);
  }
}
// every body of a rig that moves once it is let go
function rigBods(e) {
  return e.bods || [e.load];
}
// ROOK'S FEET ON THE HILL (version 96). Rook is one upright box with no legs; on the level the floor carries it. On the hill a box cannot stand as a person does:
// its lower edge digs into a slope and catches on the few centimetres between the squares of a corner piece. So on the hill his legs are stood in for as his
// grip is: each step his feet are brought to the highest ground under him, a little clear of it, no faster than a person rises or drops. The earth still stops
// everything else, and still stops him from the side.
function hillFeet(g, o) {
  const h = g.M && g.M.hill;
  if (!h || o.st === ST.DOWN) return;
  const F = g.w.F,
    b = o.b * S,
    x = F[b + O.PX],
    z = F[b + O.PZ],
    r = Math.max(F[b + O.HX], F[b + O.HZ]) + 0.05;
  let top = Mx.hillAt(h, x, z);
  for (let k = 0; k < 8; k++)
    top = Math.max(top, Mx.hillAt(h, x + r * C.fm.cos(k * 0.7853981), z + r * C.fm.sin(k * 0.7853981)));
  if (top <= 0) return;
  const up = top + 0.03 - (F[b + O.PY] - F[b + O.HY]);
  if (up < -0.35) return; // in the air above it: he falls to it
  F[b + O.VY] = Math.max(-3, Math.min(2.5, up / DT));
  g.w.wake(o.b);
  return true;
}
// the slope under Rook, where he is on the hill: how much the ground rises each metre east and north (gx, gz) and the slope's sine and cosine. Null on level ground.
function hillSlope(g, o) {
  const h = g.M && g.M.hill;
  if (!h) return null;
  const F = g.w.F,
    b = o.b * S,
    st = g.s.stick,
    sl0 = st ? Math.hypot(st[0], st[1]) || 1 : 1,
    lead = F[b + O.HX] + 0.1;
  let x = F[b + O.PX],
    z = F[b + O.PZ],
    y = Mx.hillAt(h, x, z);
  if (y <= 0 && st) {
    x += (st[0] / sl0) * lead;
    z += (st[1] / sl0) * lead;
    y = Mx.hillAt(h, x, z);
  }
  if (y <= 0 || F[b + O.PY] - F[b + O.HY] - y > 0.4) return null;
  const d = 0.05,
    gx = (Mx.hillAt(h, x + d, z) - Mx.hillAt(h, x - d, z)) / (2 * d),
    gz = (Mx.hillAt(h, x, z + d) - Mx.hillAt(h, x, z - d)) / (2 * d),
    gl = Math.hypot(gx, gz);
  if (gl < 0.02 || gl > 3) return null;
  const n = Math.hypot(1, gl);
  return { gx, gz, sin: gl / n, cos: 1 / n };
}
