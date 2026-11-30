// game.js, part: wind, air drag on rounds, and the survivor's scent on the wind. The parts are joined in the order src/sources.json lists and share one scope.
// WIND AND REAL FLIGHT (yard). The yard has a wind, steady in its quarter but gusting and veering a little, from the seed and the clock only (no dice drawn, no sine:
// every browser gets the same numbers). Rounds fly at their real speed and weight; air drag acc = AIR.rho x cd x area / (2 m) x v^2. Numbers are guesses.
const AIR = { rho: 1.34, cd: 0.32 },
  WIND = { min: 1.5, max: 7.5, gust: 0.35, veer: 0.35 },
  WINDH = { k: 0.8 };
function tri(x) {
  const f = x - Math.floor(x),
    t = f < 0.5 ? f * 2 : 2 - f * 2;
  return t * t * (3 - 2 * t) * 2 - 1;
} // a smooth wave between -1 and 1, period 1
function windAt(g) {
  const s = g.s,
    W0 = s.wind0;
  if (!W0) return null;
  const t = (s.steps | 0) / 60,
    sp = W0.v * (1 + WIND.gust * (0.6 * tri(t / 7.3 + W0.p) + 0.4 * tri(t / 2.9 + W0.p * 2))),
    a = WIND.veer * tri(t / 13.1 + W0.p * 3),
    c = 1 - (a * a) / 2 + (a * a * a * a) / 24,
    sn = a - (a * a * a) / 6;
  return [(W0.x * c - W0.z * sn) * sp, (W0.x * sn + W0.z * c) * sp];
}
function windSeed(seed) {
  let h = (seed | 0) ^ 0x5bd1e995;
  const nx = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  let x = nx() * 2 - 1,
    z = nx() * 2 - 1,
    l = Math.sqrt(x * x + z * z);
  if (l < 0.1) {
    x = 1;
    z = 0;
    l = 1;
  }
  return { x: x / l, z: z / l, v: WIND.min + (WIND.max - WIND.min) * nx(), p: nx() };
}
// SCENT (yard): Rook gives off scent, a puff every half second where he stands. Each puff rides the wind and spreads (still-air spreading plus eddies that grow
// with the distance it has gone), and fades out after SCENT.life. What the zombie smells is the sum of the puffs at its head. All numbers are guesses.
const SCENT = { every: 30, life: 40, s0: 0.3, D: 0.05, eddy: 0.15, thr: 0.15, far: 5 }; // (version 92) thr 0.15, was 0.05: at 0.05 a 5 m/s wind carried his smell 15 m and more, so some of the twelve always had him; now about 6 m
function scentStep(g) {
  const s = g.s,
    wd = windAt(g);
  if (!wd) return;
  const P = s.scent || (s.scent = []),
    o = op(g);
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i];
    p[0] += wd[0] * DT;
    p[1] += wd[1] * DT;
    p[2] += 1;
    p[3] += Math.sqrt(wd[0] * wd[0] + wd[1] * wd[1]) * DT;
    if (p[2] > SCENT.life * 60) P.splice(i, 1);
  }
  if (o && alive(o) && (s.steps | 0) % SCENT.every === 0) {
    const k = s.hide ? HIDEK[s.hide.k].seal : 1; // (version 109) shut in a place to hide, a share of his smell gets out (hide.js)
    P.push(k < 1 ? [px(g, o.b), pz(g, o.b), 0, 0, k] : [px(g, o.b), pz(g, o.b), 0, 0]);
  }
}
function scentAt(g, x, z) {
  const P = g.s.scent;
  if (!P) return 0;
  let c = 0;
  for (const p of P) {
    const t = p[2] / 60,
      s2 = SCENT.s0 * SCENT.s0 + 2 * SCENT.D * t + (SCENT.eddy * p[3]) ** 2,
      dx = x - p[0],
      dz = z - p[1],
      q = (dx * dx + dz * dz) / (2 * s2);
    if (q < 30) {
      let v = 1 / (1 + q / 16);
      v *= v;
      v *= v;
      v *= v;
      v *= v;
      c += ((p[4] == null ? 1 : p[4]) * v) / (2 * Math.PI * s2);
    }
  }
  return c;
} /* (1 + q/16)^-16 stands for e^-q: plain arithmetic, the same in every browser */
// (version 97) how far it sees: ZSEE.calm while unaware, ZSEE.alert once it has noticed him (hunting or searching); less for a low stance (STN_SEE). Jeff's numbers,
// 3 m and 9 m. It was 10 m either way, which with the dark and twelve of them meant he was seen from off the screen. The cone drawn on the ground (draw.js) is
// worked out by zSight, the same function the zombie uses, so what is drawn is what sees him.
const ZSEE = { cone: (120 * Math.PI) / 180, near: 1.2, calm: 3, alert: 9, blind: 1.5 };
// (version 99) a zombie on the ground, crawling or getting up sees nothing, and for ZSEE.blind seconds after it is back on its feet (Jeff: "blind them temporarily
// when they fall maybe?"; the 1.5 s is my number). Its body tumbles while it is down, so the way it faced swung about and its cone with it. It still hears and smells. // the same cone and near ring as his own sight (OSEE)
function zSight(g, e, o) {
  const zm = zOf(g, e),
    blind = e.downT != null && (g.s.steps | 0) - e.downT < ZSEE.blind * 60;
  return {
    x: zm ? zm.hull.pos.x * 0.25 : px(g, e.b),
    z: zm ? zm.hull.pos.z * 0.25 : pz(g, e.b),
    yaw: zm ? C.fm.atan2(zm.hull.R[6], zm.hull.R[8]) : 0,
    R: blind ? 0 : (e.noticed ? ZSEE.alert : ZSEE.calm) * STN_SEE[(o && o.stance) | 0],
    half: ZSEE.cone / 2,
    near: blind ? 0 : ZSEE.near,
    cone: !!zm && !blind,
    blind,
  };
}
function zSense(g, e, o) {
  // where the zombie goes: Rook if it sees him; else what it last heard; else up the wind while it smells him, toward the stronger side; else to where it last knew him; else casting across the wind
  const s = g.s,
    x = px(g, e.b),
    z = pz(g, e.b),
    ox = px(g, o.b),
    oz = pz(g, o.b),
    V = zSight(g, e, o),
    d = Math.hypot(ox - V.x, oz - V.z),
    R = V.R;
  // (version 91) its eyes face forward as his do: it sees him inside a cone of ZSEE.cone about the way its body faces, or within ZSEE.near of it whichever way it faces.
  // Until now it saw all round itself, so there was no coming up behind one.
  const inCone =
    d < V.near ||
    !V.cone ||
    (Math.sin(V.yaw) * (ox - V.x) + Math.cos(V.yaw) * (oz - V.z)) / (d || 1) > Math.cos(V.half);
  if (s.hide && e.sawIn === s.hide.id) {
    // (version 109) it watched him go in: it knows where he is and goes to it, and stays at it until he comes out (hide.js)
    const H = s.ents[s.hide.id];
    e.know = s.hide.worn ? [ox, oz] : [px(g, H.b), pz(g, H.b)];
    e.knowBy = 'sight';
    e.smelt = 0;
    return e.know;
  }
  if (
    (d < R &&
      inCone &&
      (o.hidden < 0 || s.ents[o.hidden].t === 'box') &&
      hideLos(g, e, o)) /* (version 112) held open a crack, it sees his face at the gap (hide.js) */ ||
    zSeesBox(g, e, o) /* (version 109) the box he wears, seen moving (hide.js) */
  ) {
    e.know = [ox, oz];
    e.knowBy = 'sight';
    e.smelt = 0;
    if (s.hide) e.sawIn = s.hide.id; // (version 112) it saw him through the crack, or saw the box move: it knows where he is now, and goes for it (hide.js)
    return [ox, oz];
  }
  const wd = windAt(g),
    wl = Math.hypot(wd[0], wd[1]) || 1,
    ux = -wd[0] / wl,
    uz = -wd[1] / wl,
    cx = -uz,
    cz = ux,
    c = scentAt(g, x, z);
  if (c > SCENT.thr) {
    const l = scentAt(g, x + cx, z + cz),
      r = scentAt(g, x - cx, z - cz),
      side = l > r * 1.05 ? 0.6 : r > l * 1.05 ? -0.6 : 0;
    e.smelt = 1;
    e.knowBy = 'smell';
    e.know = [x + (ux * 0.8 + cx * side) * SCENT.far, z + (uz * 0.8 + cz * side) * SCENT.far];
    return e.know;
  }
  if (e.know && Math.hypot(e.know[0] - x, e.know[1] - z) > 1.2) return e.know;
  e.know = null;
  e.knowBy = 'lost';
  const k = Math.floor((s.steps | 0) / 480) % 2 ? 1 : -1;
  return [x + (cx * k + ux * 0.3) * 4, z + (cz * k + uz * 0.3) * 4];
}
function airStep(g) {
  // each step in the yard: air drag on every round in flight, against the moving air, so it slows and is carried downwind; its real speed is kept for when it strikes
  const s = g.s,
    w = g.w,
    F = w.F,
    wd = windAt(g);
  if (!wd) return;
  for (const e of s.ents) {
    if (e.t !== 'proj' || e.k !== 'rifle' || e.st !== ST.OK || !RND[e.wid] || !(w.I[e.b * NI + IO.FL] & FL.F_ACTIVE))
      continue;
    const b = e.b * S,
      k = dragK(e.wid),
      rx = F[b + O.VX] - wd[0],
      ry = F[b + O.VY],
      rz = F[b + O.VZ] - wd[1],
      rv = Math.sqrt(rx * rx + ry * ry + rz * rz),
      f = k * rv * DT;
    F[b + O.VX] -= rx * f;
    F[b + O.VY] -= ry * f;
    F[b + O.VZ] -= rz * f;
    e.vr = Math.sqrt(F[b + O.VX] ** 2 + F[b + O.VY] ** 2 + F[b + O.VZ] ** 2);
  }
}
function dragK(wid) {
  const R = RND[wid];
  return R ? (AIR.rho * AIR.cd * Math.PI * R.d * R.d) / 4 / (2 * R.m) : 0;
}
function flightT(g, wid, X) {
  const R = RND[wid];
  if (!R || !g.s.yard) return X / (WPN[wid].v || 60);
  const k = dragK(wid);
  const y = k * X;
  return y < 1e-6
    ? X / R.v
    : (y + (y * y) / 2 + (y * y * y) / 6 + (y * y * y * y) / 24 + (y * y * y * y * y) / 120) / (k * R.v);
} // dv/dx = -k v, so t = (e^(kX) - 1) / (k v0)
function flyW(g, wid) {
  const W = WPN[wid],
    R = RND[wid];
  if (!W && R) return { n: R.n, c: 'gun', m: R.m, v: R.v, r: 0.003, edge: 2, dmg: 1 };
  /* a grenade fragment: no weapon of its own */ if (!g.s.yard || !R || W.c !== 'gun') return W;
  return Object.assign({}, W, { v: R.v, m: R.m });
} // in the yard a round flies at its own speed and weight
