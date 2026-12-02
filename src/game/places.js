// game.js, part: THE TOWN'S PLACES (version 176). The parts are joined in the order src/sources.json lists and share one scope.
// Each place is one of today's 40 m maps on the same road, laid out from the seed by its own recipe. 'station' is the gas station (yard-layout.js, unchanged);
// 'yard' is home (home.js, the town's frame); the rest are here. A recipe returns the layout as yardLayout does: the same fields, so everything that reads
// M.lay (the items, the walls, the jeep, the dead) works on any place. Every count, gap and distance in the recipes is my choice.
const PLACES = {
  station: (M, rng, R) => yardLayout(M, rng, R),
  road: (M, rng, R) => roadLayout(M, rng, R),
  yard: (M, rng, R) => (typeof homeLayout === 'function' ? homeLayout : yardLayout)(M, rng, R), // home.js, the town's frame
};
const PLACEN = {
  station: 'The petrol station',
  road: 'The road',
  yard: 'The Yard',
  main: 'Main street',
  farm: 'The farm',
  hall: 'The hall',
};
// THE ROAD: the road north out of the station, closed in two places by barricades someone put up and left: a stone wall across the tarmac, and containers and
// stone wall from there to the map's walls either side, with gaps between them a person can slip through and the jeep cannot (it is 1.96 m across its wheels).
// The dead are thick on it. bars: how far up the map each barricade stands, give or take jit. gap: the gaps a person slips through (the route map needs one
// whole metre clear to let the dead through, so they are wider than that). road: the stone wall over the road, stones long and courses high (a stone is 0.83 m).
// zN: the dead on the map, as many as the station (the game sets down at most twelve).
const ROADP = { bars: [-4, 8], jit: 1.5, gap: [1.2, 1.6], road: [10, 2], side: 2, zN: 12, onRoad: 6 };
// the helpers every recipe uses to set things down, the same rules yardLayout keeps
function placeKit(M, rng, R, L) {
  const occ = [],
    S0 = M.start;
  const inRes = (x, z, hx, hz, gap) =>
    L.res.some((o) => x + hx + gap > o[0] && x - hx - gap < o[2] && z + hz + gap > o[1] && z - hz - gap < o[3]);
  const fits = (x, z, hx, hz, gap, sc, anyRes) => {
    if (Math.abs(x) + hx > R - 0.6 || Math.abs(z) + hz > R - 0.6) return false;
    if (sc && Math.hypot(x - S0[0], z - S0[1]) < sc + Math.max(hx, hz)) return false;
    if (!anyRes && inRes(x, z, hx, hz, Math.min(gap, 0.3))) return false;
    for (const o of occ)
      if (x + hx + gap > o[0] && x - hx - gap < o[2] && z + hz + gap > o[1] && z - hz - gap < o[3]) return false;
    return true;
  };
  const r2 = (v) => Math.round(v * 100) / 100;
  const stood = (x, z, yaw) => L.z.push([r2(x - ZPACE * Math.sin(yaw)), r2(z - ZPACE * Math.cos(yaw)), yaw]);
  const yawR = () => Math.round(rng.range(-Math.PI, Math.PI) * 1000) / 1000;
  const take = (x, z, hx, hz) => occ.push([x - hx, z - hz, x + hx, z + hz]);
  const spot = (hx, hz, gap, sc, fx, fz) => {
    for (let k = 0; k < 300; k++) {
      const x = fx ? fx() : rng.range(-R + 1, R - 1),
        z = fz ? fz() : rng.range(-R + 1, R - 1);
      if (fits(x, z, hx, hz, gap, sc)) {
        take(x, z, hx, hz);
        return [r2(x), r2(z)];
      }
    }
    return null;
  };
  return { occ, S0, inRes, fits, r2, stood, yawR, take, spot };
}
// the things every place has, as the station has them: the toolbox on the verge near where he starts, the locker on the east wall, the glass cabinet on the west,
// the standing shelf and the food crate on its shelf
function placeKitItems(M, rng, R, L, K) {
  const RD = M.road,
    S0 = M.start;
  L.tool = K.spot(
    0.3,
    0.16,
    0.3,
    0,
    () => RD.x - RD.hw - rng.range(0.8, 3),
    () => S0[1] + rng.range(1.5, 4),
  ) || [K.r2(RD.x - RD.hw - 1.2), S0[1] + 2];
  L.locker = (K.spot(
    0.3,
    0.3,
    0.6,
    0,
    () => R - 0.3,
    () => rng.range(-R + 3, R - 3),
  ) || [0, 0])[1];
  L.cab = (K.spot(
    0.15,
    0.3,
    0.6,
    0,
    () => -R + 0.15,
    () => rng.range(-R + 3, R - 3),
  ) || [0, 0])[1];
  L.shelf = K.spot(0.45, 0.2, 0.8, 3) || [R - 3, 0];
  L.food = K.spot(0.9, 0.45, 0.8, 3) || [-R + 3, 0];
}
// the end of every recipe, as yardLayout ends: the route map marked, the rest of the dead set down where they fit with a way to him, the hill's foot, nearest first
function placeFinish(M, rng, R, L, K, zN, want) {
  const S0 = M.start,
    sc = cellOf(S0[0], S0[1]);
  for (const o of K.occ.slice(1)) {
    if (o.thin) {
      const t = o.thin;
      for (let zz = Math.floor(t[1]); zz <= Math.floor(t[3]); zz++)
        for (let xx = Math.floor(t[0]); xx <= Math.floor(t[2]); xx++) M.nav[cellOf(xx + 0.5, zz + 0.5)] = 1;
      continue;
    }
    for (let zz = Math.floor(o[1] - 0.5); zz <= o[3] + 0.5; zz++)
      for (let xx = Math.floor(o[0] - 0.5); xx <= o[2] + 0.5; xx++) {
        const cx = xx + 0.5,
          cz = zz + 0.5;
        if (cx > o[0] - 0.5 && cx < o[2] + 0.5 && cz > o[1] - 0.5 && cz < o[3] + 0.5) M.nav[cellOf(cx, cz)] = 1;
      }
  }
  // the places the recipe wants its dead (want: a function giving a spot, or null), each tried in turn, then anywhere
  const ok = (x, z, apart) =>
    Math.abs(x) < R - 1.5 &&
    Math.abs(z) < R - 1.5 &&
    Math.hypot(x - S0[0], z - S0[1]) >= YGEN.zFar &&
    !L.z.some((q) => Math.hypot(q[0] - x, q[1] - z) < apart) &&
    K.fits(x, z, 0.5, 0.5, 0, 0, 1) &&
    !M.nav[cellOf(x, z)] &&
    bfs(M, cellOf(x, z), sc);
  L.ok = ok;
  if (want) want(ok);
  delete L.ok;
  L.zFixed = L.z.length;
  for (let k = 0; k < 900 && L.z.length < zN; k++) {
    const x = rng.range(-R + 1.5, R - 1.5),
      z = rng.range(-R + 1.5, R - 1.5);
    if (Math.hypot(x - S0[0], z - S0[1]) < YGEN.zFar) continue;
    if (L.z.some((q) => Math.hypot(q[0] - x, q[1] - z) < YGEN.zApart)) continue;
    if (!K.fits(x, z, YGEN.zClear, YGEN.zClear, 0, 0, 1)) continue;
    if (M.nav[cellOf(x, z)] || !bfs(M, cellOf(x, z), sc)) continue;
    L.z.push([K.r2(x), K.r2(z), Math.round(rng.range(-Math.PI, Math.PI) * 1000) / 1000]);
  }
  if (L.hill) hillFoot(M, L, L.hill);
  L.z.sort((a, b) => Math.hypot(a[0] - S0[0], a[1] - S0[1]) - Math.hypot(b[0] - S0[0], b[1] - S0[1]));
  return L;
}
function placeBase(M, R) {
  const RD = M.road,
    L = {
      cov: [],
      z: [],
      res: [],
      bldgs: [],
      petrol: [],
      scenes: [],
      walls: [],
      stonesAt: [],
      shed: null,
      bw: null,
      sta: null,
    };
  L.road = { x: RD.x, hw: RD.hw };
  L.jeep = [Math.round((RD.x + ROAD.jeep[0]) * 100) / 100, Math.round((-R + ROAD.jeep[1]) * 100) / 100, 0];
  L.exit = [RD.x, R];
  return L;
}
// a barricade right across the map at z: a stone wall over the road, and from each end of it to the map's wall containers laid end on end and a short
// stone wall to fill what is left, every piece with a gap either side a person slips through. The containers are real 2,200 kg bodies the jeep cannot shift
// (its wheels grip with about 9.7 kN; a container held by its weight and friction needs about 13 kN); the stone walls are welded stones that break.
function roadBarricade(M, rng, R, L, K, z) {
  const RD = M.road,
    P = MASON.pitch,
    C = YC.cont,
    gap = () => K.r2(rng.range(ROADP.gap[0], ROADP.gap[1])),
    n0 = ROADP.road[0],
    half = (n0 * P) / 2,
    piece = (x0, x1) => {
      // one piece from x0 to x1 (x0 < x1), and the ground it stands on kept off the route map only where it stands
      const o = [x0, z - 0.45, x1, z + 0.45];
      o.thin = [x0 + 0.05, z - 0.4, x1 - 0.05, z + 0.4];
      K.occ.push(o);
    };
  const B = { z, road: [RD.x, z, n0, ROADP.road[1]], stones: [], gaps: [] };
  L.stonesAt.push([RD.x, z, 1, 0, n0, ROADP.road[1]]);
  piece(RD.x - half, RD.x + half);
  for (const sd of [-1, 1]) {
    let at = RD.x + sd * half; // the edge of what is laid so far, going outward
    const end = sd * R; // the map's wall
    for (;;) {
      const g1 = gap(),
        left = Math.abs(end - at) - g1;
      if (left >= 2 * C.hx + ROADP.gap[0]) {
        const cx = K.r2(at + sd * (g1 + C.hx));
        L.cov.push({ t: 'cont', x: cx, z, rot: 0, col: YCOL.cont[rng.int(YCOL.cont.length)], bar: 1 });
        piece(cx - C.hx, cx + C.hx);
        B.gaps.push(K.r2(at + (sd * g1) / 2));
        at = cx + sd * C.hx;
        continue;
      }
      // what is left: a stone wall in its middle with a gap either side, or only a gap
      const room = Math.abs(end - at),
        n = Math.floor((room - 2 * ROADP.gap[0]) / P);
      if (n >= 1) {
        const g2 = (room - n * P) / 2,
          cx = K.r2(at + sd * (g2 + (n * P) / 2));
        L.stonesAt.push([cx, z, 1, 0, n, ROADP.side]);
        piece(cx - (n * P) / 2, cx + (n * P) / 2);
        B.gaps.push(K.r2(at + (sd * g2) / 2), K.r2(end - (sd * g2) / 2));
      } else B.gaps.push(K.r2((at + end) / 2));
      break;
    }
  }
  return B;
}
function roadLayout(M, rng, R) {
  const L = placeBase(M, R),
    K = placeKit(M, rng, R, L),
    RD = M.road,
    S0 = M.start;
  K.take(S0[0] - 1, S0[1] - 1, 1, 1); // where he stands
  K.take(L.jeep[0], L.jeep[1], 1.2, 2.2); // where the jeep stands
  L.res.push([RD.x - RD.hw, -R, RD.x + RD.hw, R]);
  L.bars = ROADP.bars.map((z0) => roadBarricade(M, rng, R, L, K, K.r2(z0 + rng.range(-ROADP.jit, ROADP.jit))));
  for (const B of L.bars) L.res.push([-R, B.z - 1.6, R, B.z + 1.6]); // kept clear of anything set down at random, so no gap is stopped up
  // the hill above the road, where it fits: its logs can be rolled down onto whatever is on the tarmac
  L.hill = hillSpot(M, K.occ.slice(1).concat(L.res), L, R);
  if (L.hill) {
    const h = L.hill;
    let x0 = 99,
      z0 = 99,
      x1 = -99,
      z1 = -99;
    for (const u of [-h.top - h.back, h.run + HILLC.out])
      for (const v of [-(h.half + h.side), h.half + h.side]) {
        const X2 = h.x + u * h.ux - v * h.uz,
          Z2 = h.z + u * h.uz + v * h.ux;
        x0 = Math.min(x0, X2);
        x1 = Math.max(x1, X2);
        z0 = Math.min(z0, Z2);
        z1 = Math.max(z1, Z2);
      }
    L.res.push([x0, z0, x1, z1]);
  }
  placeKitItems(M, rng, R, L, K);
  // a container or two left beside the road between the barricades, as cover
  for (let i = 0; i < 2; i++) {
    const rot = rng.int(2),
      hx = rot ? YC.cont.hz : YC.cont.hx,
      hz = rot ? YC.cont.hx : YC.cont.hz,
      p = K.spot(hx, hz, YGEN.gap, YGEN.startClear);
    if (p) L.cov.push({ t: 'cont', x: p[0], z: p[1], rot, col: YCOL.cont[rng.int(YCOL.cont.length)] });
  }
  return placeFinish(M, rng, R, L, K, ROADP.zN, (ok) => {
    // on the tarmac: one eating over a body, one face down a few metres along from it, the rest standing about on the road between and past the barricades
    let eat = null;
    for (let k = 0; k < 60 && !eat; k++) {
      const x = K.r2(RD.x + rng.range(-RD.hw + 0.8, RD.hw - 0.8)),
        z = K.r2(rng.range(L.bars[0].z + 3, R - 3));
      if (!ok(x, z, 1.6)) continue;
      const yw = K.yawR();
      K.stood(x, z, yw);
      const Z = L.z[L.z.length - 1];
      L.scenes.push({ k: 'eat', x: Z[0], z: Z[1], yaw: yw, zx: Z[0], zz: Z[1] });
      eat = Z;
      const py = K.r2(yw + 2.1);
      for (const [dx, dz] of [
        [0.5, -6],
        [-0.5, 6],
        [0.5, -4.5],
        [-0.5, 4.5],
      ]) {
        const x2 = K.r2(RD.x + dx),
          z2 = K.r2(Z[1] + dz);
        if (!ok(x2, z2, 1.6) || !ok(x2 + 0.8 * Math.sin(py), z2 + 0.8 * Math.cos(py), 1.6)) continue;
        L.z.push([x2, z2, py]);
        L.scenes.push({ k: 'prone', x: x2, z: z2, yaw: py, zx: x2, zz: z2 });
        break;
      }
    }
    // one paws at the doors of a container left beside the road, as if something were shut in there (as on the station's map)
    for (const c of L.cov) {
      if (c.bar) continue;
      const D = YC.cont,
        nx = c.rot ? 0 : -1,
        nz = c.rot ? 1 : 0,
        fx = c.x + nx * D.hx,
        fz = c.z + nz * D.hx,
        x2 = K.r2(fx + nx * ZS.door.stand - nz * 0.25),
        z2 = K.r2(fz + nz * ZS.door.stand + nx * 0.25);
      if (!ok(fx + nx * 1.3, fz + nz * 1.3, 1.6) || Math.abs(x2) > R - 1.5 || Math.abs(z2) > R - 1.5) continue;
      const yw = K.r2(Math.atan2(-nx, -nz));
      L.z.push([x2, z2, yw]);
      L.scenes.push({ k: 'door', x: x2, z: z2, yaw: yw, zx: x2, zz: z2, face: [K.r2(fx), K.r2(fz), nx, nz] });
      break;
    }
    let n = 0;
    for (let k = 0; k < 400 && n < ROADP.onRoad; k++) {
      const x = K.r2(RD.x + rng.range(-RD.hw + 0.6, RD.hw - 0.6)),
        z = K.r2(rng.range(L.bars[0].z - 6, R - 2));
      if (!ok(x, z, 2.5)) continue;
      K.stood(x, z, K.yawR());
      n++;
    }
  });
}
// the things a place lays that the station's code does not: the barricades' stone walls (stonewall.js), set before the containers' dead are given their scenes
function placeItems(g, ent) {
  const L = g.M.lay;
  for (const q of L.stonesAt || []) stoneWallBuild(g, ent, q[0], q[1], q[2], q[3], q[4], q[5]);
}
