// game.js, part: THE TOWN'S PLACES (version 176). The parts are joined in the order src/sources.json lists and share one scope.
// Each place is one of today's 40 m maps on the same road, laid out from the seed by its own recipe. 'station' is the gas station (yard-layout.js, unchanged);
// 'yard' is home (home.js, the town's frame); the rest are here. A recipe returns the layout as yardLayout does: the same fields, so everything that reads
// M.lay (the items, the walls, the jeep, the dead) works on any place. Every count, gap and distance in the recipes is my choice.
const PLACES = {
  station: (M, rng, R) => yardLayout(M, rng, R),
  road: (M, rng, R) => roadLayout(M, rng, R),
  main: (M, rng, R) => mainLayout(M, rng, R),
  hall: (M, rng, R) => hallLayout(M, rng, R),
  farm: (M, rng, R) => farmLayout(M, rng, R),
  open: (M, rng, R) => openLayout(M, rng, R), // (version 188) open ground: the road and nothing else
  yard: (M, rng, R) => (typeof homeLayout === 'function' ? homeLayout : yardLayout)(M, rng, R), // home.js, the town's frame
};
const PLACEN = {
  station: 'The petrol station',
  road: 'The road',
  yard: 'The Yard',
  main: 'Main street',
  farm: 'The farm',
  hall: 'The hall',
  open: 'Open ground',
};
// OPEN GROUND (version 188; Jeff chose "Open ground for now" for the three places of the nine that have no recipe yet): the walls, the road, bare ground.
function openLayout(M, rng, R) {
  const RD = M.road,
    L = { open: 1, cov: [], z: [], res: [], bldgs: [], petrol: [], scenes: [], walls: [], zFixed: 0 };
  L.road = { x: RD.x, hw: RD.hw };
  L.res.push([RD.x - RD.hw, -R, RD.x + RD.hw, R]);
  L.jeep = [Math.round((RD.x + ROAD.jeep[0]) * 100) / 100, Math.round((-R + ROAD.jeep[1]) * 100) / 100, 0];
  L.exit = [RD.x, R];
  return L;
}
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
// MAIN STREET (version 178): shops of the kiosk's make down both sides of the road, their doorways to it. One is the chemist's: its doorway bricked up and its
// roof gone, so its room can be seen from above, with a locker against its back wall that holds the medicine. shops: how far along the road each pair stands
// (each place taken or not by the seed), off: how far back from the road's edge. Every number is my choice.
const MAINP = { shops: [-8, 5], off: 1.4, zN: 12, onRoad: 4 };
// a brick building of the shed's make set down with its middle at (px, pz), turned k quarters (k 0: doorway to -z; 1: to +x; 2: to +z; 3: to -x), as
// yardLayout's own: its walls go into L.walls for coldsnap's stone ring (yard-items.js), and its dead stand where B.dead says
function placeBldg(L, K, B, px, pz, k, kind) {
  const turn = (x, z) => (k === 0 ? [x, z] : k === 1 ? [-z, x] : k === 2 ? [-x, -z] : [z, -x]),
    at = (x, z) => {
      const t = turn(x, z);
      return [Math.round((px + t[0]) * 1e5) / 1e5, Math.round((pz + t[1]) * 1e5) / 1e5];
    };
  const Bo = {
    x: px,
    z: pz,
    k,
    kind,
    w0: L.walls.length,
    ties: B.ties.map((t) => [t[0], t[1]].concat(at(t[2], t[3]))),
    rafters: B.rafters.map((z) => at(0, z)),
    rhx: B.rhx,
    along: turn(1, 0),
    at,
    turn,
  };
  for (const q of B.walls) {
    const c = at(q.x, q.z),
      a = turn(q.ax, q.az),
      hl = (q.n * (2 * BRICK.hx + MORTAR.joint)) / 2,
      hx = Math.abs(a[0]) * hl + 0.15,
      hz = Math.abs(a[1]) * hl + 0.15;
    L.walls.push({
      x: c[0],
      z: c[1],
      ax: a[0],
      az: a[1],
      n: q.n,
      courses: q.courses,
      tied: 1,
      keep: [px - B.half - 0.1, pz - B.half - 0.1, px + B.half + 0.1, pz + B.half + 0.1],
    });
    const o = [c[0] - hx, c[1] - hz, c[0] + hx, c[1] + hz];
    o.thin = [c[0] - hx + 0.05, c[1] - hz + 0.05, c[0] + hx - 0.05, c[1] + hz - 0.05];
    K.occ.push(o);
  }
  for (const q of B.dead || []) {
    const c = at(q[0], q[1]);
    K.stood(c[0], c[1], K.yawR());
  }
  L.bldgs.push(Bo);
  return Bo;
}
let SHOPS = null;
function shopSpecs() {
  return (SHOPS = SHOPS || {
    shop: Object.assign(bldgSpec(19, 13, 3, 24), { nm: 'Shop', dead: [[0.9, 0.2]] }), // the kiosk's size, 4.3 x 3.0 m, a 2.7 m doorway
    chem: Object.assign(bldgSpec(19, 13, 10, 24), { nm: "Chemist's", dead: [[-0.9, 0.2]] }), // the same with its two front walls run together: no doorway
  });
}
function mainLayout(M, rng, R) {
  const L = placeBase(M, R),
    K = placeKit(M, rng, R, L),
    RD = M.road,
    S0 = M.start,
    SP = shopSpecs();
  K.take(S0[0] - 1, S0[1] - 1, 1, 1);
  K.take(L.jeep[0], L.jeep[1], 1.2, 2.2);
  L.res.push([RD.x - RD.hw, -R, RD.x + RD.hw, R]);
  // the shops that fit, each side of the road; the chemist's is one of them by the seed, not the nearest to where he starts
  const plots = [];
  for (const z0 of MAINP.shops)
    for (const sd of [-1, 1]) {
      const B = SP.shop,
        px = K.r2(RD.x + sd * (RD.hw + MAINP.off + B.half - 0.9)),
        pz = K.r2(z0 + rng.range(-1, 1));
      if (K.fits(px, pz, B.half - 0.5, B.half - 0.5, 0, 0, 1)) plots.push([px, pz, sd]);
    }
  const far = plots.filter((q) => Math.hypot(q[0] - S0[0], q[1] - S0[1]) > 12),
    pick = far.length ? far[rng.int(far.length)] : plots[plots.length - 1];
  for (const q of plots) {
    const chem = q === pick,
      B = chem ? SP.chem : SP.shop,
      Bo = placeBldg(L, K, B, q[0], q[1], q[2] < 0 ? 1 : 3, chem ? 'chem' : 'shop');
    L.res.push([q[0] - B.half, q[1] - B.half, q[0] + B.half, q[1] + B.half]);
    if (chem) {
      Bo.noRoof = 1;
      const p = Bo.at(0.6, B.back - 0.3 - ringIn()),
        f = Bo.turn(0, -1);
      L.chem = { x: q[0], z: q[1], locker: [K.r2(p[0]), K.r2(p[1]), f[0], f[1]] };
    }
    delete Bo.at;
    delete Bo.turn;
  }
  placeKitItems(M, rng, R, L, K);
  for (let i = 0; i < 2; i++) {
    const rot = rng.int(2),
      hx = rot ? YC.cont.hz : YC.cont.hx,
      hz = rot ? YC.cont.hx : YC.cont.hz,
      p = K.spot(hx, hz, YGEN.gap, YGEN.startClear);
    if (p) L.cov.push({ t: 'cont', x: p[0], z: p[1], rot, col: YCOL.cont[rng.int(YCOL.cont.length)] });
  }
  return placeFinish(M, rng, R, L, K, MAINP.zN, (ok) => {
    // a few standing about in the street, one eating over a body on it
    let n = 0;
    for (let k = 0; k < 400 && n < MAINP.onRoad; k++) {
      const x = K.r2(RD.x + rng.range(-RD.hw + 0.6, RD.hw - 0.6)),
        z = K.r2(rng.range(-R + 10, R - 2));
      if (!ok(x, z, 2.5)) continue;
      const yw = K.yawR();
      K.stood(x, z, yw);
      if (!n) {
        const Z = L.z[L.z.length - 1];
        L.scenes.push({ k: 'eat', x: Z[0], z: Z[1], yaw: yw, zx: Z[0], zz: Z[1] });
      }
      n++;
    }
  });
}
// THE HALL (version 184): a long stone hall in the north half of the map, its roof burnt off (only the rafters left), its one doorway at its north end, the
// end away from where he starts. Inside, rows of chairs in the hall's south half facing the south wall, away from the doorway, most of the dead sitting in
// them; just inside the doorway, the surgeon's kit. So he can come round the hall, in behind them, and out again: what gives him away is a noise, his
// scent on the wind (they smell within a few metres), or being seen once he is in front of them. hall: bricks across, along and in each front wall (6.5
// x 10.1 m, a 1.4 m doorway). seats: the chairs' places across the room (m from its middle) and the rows' (from its middle, toward the south wall); sit: how
// many of the dead sit. Every number is my choice.
const HALLP = { hall: [29, 45, 11], seats: [-2.2, -0.9, 0.9, 2.2], rows: [0.2, 1.5, 2.8, 4.0], sit: 7, zN: 12 };
let HALLB = null;
function hallSpec() {
  return (HALLB =
    HALLB || Object.assign(bldgSpec(HALLP.hall[0], HALLP.hall[1], HALLP.hall[2], 24), { nm: 'Hall', dead: [] }));
}
function hallLayout(M, rng, R) {
  const L = placeBase(M, R),
    K = placeKit(M, rng, R, L),
    RD = M.road,
    S0 = M.start,
    B = hallSpec();
  K.take(S0[0] - 1, S0[1] - 1, 1, 1);
  K.take(L.jeep[0], L.jeep[1], 1.2, 2.2);
  L.res.push([RD.x - RD.hw, -R, RD.x + RD.hw, R]);
  // on the road's wider side, in the north half, its doorway to the north (k 2: the building's own front, -z, turned to +z)
  const sd = RD.x <= 0 ? 1 : -1,
    px = K.r2(RD.x + sd * (RD.hw + 1.0 + B.half - 0.4)),
    pz = K.r2(rng.range(1, 4));
  const Bo = placeBldg(L, K, B, px, pz, 2, 'hall');
  Bo.noRoof = 1;
  L.res.push([px - B.half, pz - B.half, px + B.half, pz + B.half]);
  {
    // the ground before the doorway kept clear of anything set down at random, so the way in is open
    const d = Bo.at(0, B.front - 2);
    L.res.push([d[0] - 1.5, d[1] - 2, d[0] + 1.5, d[1] + 2]);
  }
  // the chairs, all facing the south wall (the building's own +z, turned: yaw pi); the sitters in some, the seed choosing which
  const face = Bo.turn(0, 1),
    yaw = K.r2(Math.atan2(face[0], face[1]));
  const seats = [];
  for (const rz of HALLP.rows) for (const sx of HALLP.seats) seats.push(Bo.at(sx, rz));
  const sit = new Set();
  while (sit.size < Math.min(HALLP.sit, seats.length)) sit.add(rng.int(seats.length));
  L.chairs = [];
  seats.forEach((c, i) => {
    if (sit.has(i)) {
      K.stood(c[0], c[1], yaw);
      const Z = L.z[L.z.length - 1];
      L.scenes.push({ k: 'chair', x: K.r2(c[0]), z: K.r2(c[1]), yaw, zx: Z[0], zz: Z[1] });
    } else L.chairs.push([K.r2(c[0]), K.r2(c[1]), yaw]); // an empty chair
  });
  const kit = Bo.at(1.9, B.front + 0.9 + ringIn());
  L.kit = [K.r2(kit[0]), K.r2(kit[1])];
  L.hall = { x: px, z: pz, door: Bo.at(0, B.front - 0.6) };
  delete Bo.at;
  delete Bo.turn;
  placeKitItems(M, rng, R, L, K);
  for (let i = 0; i < 2; i++) {
    const rot = rng.int(2),
      hx = rot ? YC.cont.hz : YC.cont.hx,
      hz = rot ? YC.cont.hx : YC.cont.hz,
      p = K.spot(hx, hz, YGEN.gap, YGEN.startClear);
    if (p) L.cov.push({ t: 'cont', x: p[0], z: p[1], rot, col: YCOL.cont[rng.int(YCOL.cont.length)] });
  }
  return placeFinish(M, rng, R, L, K, HALLP.zN, (ok) => {
    // outside: one eating in the road
    for (let k = 0; k < 60; k++) {
      const x = K.r2(RD.x + rng.range(-RD.hw + 0.8, RD.hw - 0.8)),
        z = K.r2(rng.range(-4, R - 3));
      if (!ok(x, z, 1.6)) continue;
      const yw = K.yawR();
      K.stood(x, z, yw);
      const Z = L.z[L.z.length - 1];
      L.scenes.push({ k: 'eat', x: Z[0], z: Z[1], yaw: yw, zx: Z[0], zz: Z[1] });
      break;
    }
  });
}
// THE FARM (version 185): a barn of the garage's make, bigger (7.0 x 7.4 m, a 2.7 m doorway toward the road), roofed, with a field wall along the yard
// beside it and the hill with its log pile where it fits. The barn stands empty, a bell on a stand in its middle (bellBuild). barn: bricks across, along and in each front wall; wall:
// the field wall's stones long and courses high. Every number is my choice.
const FARMP = { barn: [31, 33, 9], wall: [7, 2], zN: 12, ny: 6 }; // ny: the barn's courses of stone, 2.24 m
let BARNB = null;
function barnSpec() {
  return (BARNB =
    BARNB ||
    Object.assign(bldgSpec(FARMP.barn[0], FARMP.barn[1], FARMP.barn[2], 24), {
      nm: 'Barn',
      dead: [], // empty: the bell calls them in
    }));
}
function farmLayout(M, rng, R) {
  const L = placeBase(M, R),
    K = placeKit(M, rng, R, L),
    RD = M.road,
    S0 = M.start,
    B = barnSpec();
  K.take(S0[0] - 1, S0[1] - 1, 1, 1);
  K.take(L.jeep[0], L.jeep[1], 1.2, 2.2);
  L.res.push([RD.x - RD.hw, -R, RD.x + RD.hw, R]);
  // the barn on the road's wider side, a little north of the middle, its doorway to the road
  const sd = RD.x <= 0 ? 1 : -1,
    px = K.r2(RD.x + sd * (RD.hw + 2.5 + B.half - 0.4)),
    pz = K.r2(rng.range(-1, 5));
  const Bo = placeBldg(L, K, B, px, pz, sd > 0 ? 3 : 1, 'barn');
  Bo.ny = FARMP.ny; // a barn's height: under the station's five courses (1.87 m) its roof plate's underside is at 1.68 m and he walks into it
  L.res.push([px - B.half, pz - B.half, px + B.half, pz + B.half]);
  {
    const d = Bo.at(0, B.front - 2);
    L.res.push([d[0] - 2, d[1] - 2, d[0] + 2, d[1] + 2]); // the ground before its doorway kept clear
  }
  L.barn = { x: px, z: pz, door: Bo.at(0, B.front - 0.6) };
  {
    const f = Bo.turn(0, -1); // the way the doorway faces
    L.bell = [px, pz, f[0], f[1]]; // the bell's stand in the middle of the floor, facing the doorway (placeItems, bellBuild)
  }
  // the field wall along the farmyard, south of the barn, running out from the road
  {
    const n = FARMP.wall[0],
      len = n * MASON.pitch,
      wx = K.r2(RD.x + sd * (RD.hw + 1.5 + len / 2)),
      wz = K.r2(pz - B.half - 2.5);
    if (K.fits(wx, wz, len / 2, 0.5, 0.3, 4, 1)) {
      L.stonesAt.push([wx, wz, 1, 0, n, FARMP.wall[1]]);
      K.take(wx, wz, len / 2, 0.45);
    }
  }
  delete Bo.at;
  delete Bo.turn;
  L.zFixed = L.z.length; // the barn's dead keep their places when hillSpot moves some of the dead to the hill's foot; placeFinish sets it again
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
  {
    const rot = rng.int(2),
      hx = rot ? YC.cont.hz : YC.cont.hx,
      hz = rot ? YC.cont.hx : YC.cont.hz,
      p = K.spot(hx, hz, YGEN.gap, YGEN.startClear);
    if (p) L.cov.push({ t: 'cont', x: p[0], z: p[1], rot, col: YCOL.cont[rng.int(YCOL.cont.length)] });
  }
  placeFinish(M, rng, R, L, K, FARMP.zN, (ok) => {
    // one eating in the farmyard before the barn, one face down in the road
    for (let k = 0; k < 60; k++) {
      const fx = L.bell[2],
        fz = L.bell[3],
        u = rng.range(2.5, 5), // out from the doorway, never inside the barn
        v = rng.range(-3, 3),
        x = K.r2(L.barn.door[0] + fx * u - fz * v),
        z = K.r2(L.barn.door[1] + fz * u + fx * v);
      if (!ok(x, z, 1.6)) continue;
      const yw = K.yawR();
      K.stood(x, z, yw);
      const Z = L.z[L.z.length - 1];
      L.scenes.push({ k: 'eat', x: Z[0], z: Z[1], yaw: yw, zx: Z[0], zz: Z[1] });
      break;
    }
  });
  // the barn stands empty: none of the dead set down at random inside it (its floor is open ground to the layout)
  const hb = barnSpec().half;
  L.z = L.z.filter((q) => Math.abs(q[0] - L.barn.x) > hb + 0.3 || Math.abs(q[1] - L.barn.z) > hb + 0.3);
  return L;
}
// a steel locker standing with its back to a wall, its door to (fx, fz): as the yard's locker (yard-items.js), shut on a latch he pries with the crowbar
function placeLocker(g, ent, x, z, fx, fz, loot, n, nm) {
  const w = g.w,
    b = w.addBox(x, 0.9, z, 0.3, 0.9, 0.25, 0, { kind: K.CACHE, friction: 0.7, q: yawQ(fx, fz) });
  w.inertia(b);
  const r = b * S + O.R0,
    F = w.F,
    tx = Math.round(F[r]),
    tz = Math.round(F[r + 6]),
    nx = Math.round(F[r + 2]),
    nz = Math.round(F[r + 8]);
  const d = w.addBox(x + nx * 0.27, 0.9, z + nz * 0.27, 0.28, 0.85, 0.015, PRY.door, {
    kind: K.CACHE,
    friction: 0.5,
    restitution: 0.05,
    angDamp: 0.6,
    q: yawQ(fx, fz),
  });
  const h = w.hinge(b, d, x + nx * 0.27 - tx * 0.29, 0.9, z + nz * 0.27 - tz * 0.29, 0, 1, 0, { lo: -2.4, hi: 2.4 });
  const j = w.joint(d, b, x + nx * 0.27 + tx * 0.27, 0.9, z + nz * 0.27 + tz * 0.27, PRY.latch, undefined, false);
  return ent({ t: 'cache', b, st: ST.OK, loot, n, door: d, hinge: h, latch: j, nx, nz, tx, tz, nm });
}
// the things a place lays that the station's code does not: the barricades' stone walls (stonewall.js), set before the containers' dead are given their scenes
function placeItems(g, ent) {
  const L = g.M.lay;
  for (const q of L.stonesAt || []) stoneWallBuild(g, ent, q[0], q[1], q[2], q[3], q[4], q[5]);
  for (const c of L.chairs || []) zsChairBuild(g, ent, c[0], c[1], Math.sin(c[2]), Math.cos(c[2])); // the hall's empty chairs
  if (L.kit) {
    // the surgeon's kit: a steel case on the floor at the hall's far wall, its things inside (my choice of them)
    const w = g.w,
      b = w.addBox(L.kit[0], 0.15, L.kit[1], 0.3, 0.15, 0.2, 9, { kind: K.CACHE, friction: 0.7, restitution: 0 }),
      e = ent({
        t: 'cache',
        b,
        st: ST.OK,
        loot: 'aid',
        n: 1,
        nm: "Surgeon's kit",
        items: [
          { k: 'med', n: 2 },
          { k: 'tool', t: 'bandage', u: TOOL.bandage.dur, n: 1 },
          { k: 'tool', t: 'spray', u: TOOL.spray.dur, n: 1 },
        ],
      });
    w.I[b * NI + IO.OW] = e.id;
    g.s.surgKit = e.id;
  }
  if (L.chem) {
    const q = L.chem.locker;
    g.s.chemLocker = placeLocker(g, ent, q[0], q[1], q[2], q[3], 'med', 3, 'Medicine locker').id;
  }
  if (L.bell) bellBuild(g, ent, L);
}
// THE BARN'S BELL (version 185): an iron farm bell on its own timber stand in the middle of the barn's floor, touching nothing: one body of 70 kg, 1.5 m high,
// its foot 0.5 x 0.5 m. It stands 3 m from every wall, so knocked over it cannot fall against one: a touch over 200 kg on the barn's stones wakes them, and
// the barn does not hold its roof well once awake. He swings it with its cord standing by it (['b'], BELL.secs), and once swung it rings on by itself as it
// swings down, a ring every BELL.every steps for BELL.swing seconds. Every one of the dead within BELL.r x 1.4 hears each ring and comes to it (noise,
// hits-noise-blasts.js). Knocked over, it stops. Every number is my choice.
const BELL = { kg: 70, hx: 0.25, hy: 0.75, r: 22, secs: 3, swing: 30, every: 90, reach: 1.6, after: 10 }; // after: seconds after the burst the mission counts the dead down (missions.js)
function bellBuild(g, ent, L) {
  const s = g.s,
    w = g.w,
    q = L.bell,
    b = w.addBox(q[0], BELL.hy + 0.01, q[1], BELL.hx, BELL.hy, BELL.hx, BELL.kg, {
      kind: K.CRATE,
      friction: 0.7,
      restitution: 0.05,
      q: yawQ(q[2], q[3]),
    }),
    e = ent({ t: 'bell', b, st: ST.OK });
  w.inertia(b);
  w.I[b * NI + IO.OW] = e.id;
  s.bell = e.id;
}
// whether the bell can be rung: he beside it
function bellNear(g) {
  const s = g.s,
    o = op(g),
    e = s.bell != null ? s.ents[s.bell] : null;
  if (!e || !o) return null;
  return Math.hypot(px(g, e.b) - px(g, o.b), pz(g, e.b) - pz(g, o.b)) < BELL.reach ? e : null;
}
// still standing: its stand's up axis within about 35 degrees of upright
function bellHung(g, e) {
  const F = g.w.F,
    o = e.b * S,
    qx = F[o + O.QX],
    qz = F[o + O.QZ];
  return 1 - 2 * (qx * qx + qz * qz) > 0.82;
}
function applyBell(g) {
  const o = op(g),
    e = bellNear(g);
  if (!e || !busyOk(g) || o.stance === STANCE.PRONE || !bellHung(g, e)) return false;
  busyStart(g, { k: 'bell', n: BELL.secs * 60, txt: 'Ringing the bell' });
  return true;
}
// each step of his pulling (busyStep): a ring on the beat; when he has done, it swings on by itself (bellSwing)
function bellTick(g, j) {
  const s = g.s,
    e = s.ents[s.bell];
  if (!e || !bellHung(g, e)) return;
  if (j.n % BELL.every === 0) noise(g, px(g, e.b), pz(g, e.b), BELL.r, 'bell');
  if (j.n === 1) s.bellT = BELL.swing * 60;
}
// each step (tick.js): the bell swinging down after he has let go of its cord
function bellSwing(g) {
  const s = g.s,
    e = s.ents[s.bell];
  if (!e || !bellHung(g, e)) return (s.bellT = 0);
  s.bellT--;
  if (s.bellT % BELL.every === 0) noise(g, px(g, e.b), pz(g, e.b), BELL.r, 'bell');
}
function bellUse(g) {
  const e = bellNear(g),
    o = op(g);
  if (!e) return null;
  const hung = bellHung(g, e),
    prone = o.stance === STANCE.PRONE;
  return {
    eid: e.id,
    cmd: hung && !prone ? ['b'] : null,
    name: 'Barn bell',
    act: g.s.bellT > 0 ? 'RING AGAIN' : 'RING',
    tool: 'Swing it with its cord for ' + BELL.secs + ' seconds; it rings on by itself for ' + BELL.swing + '.',
    skill: '',
    note: hung ? 'Every one of the dead in earshot will come to it.' : 'It has been knocked over.',
    noise: BELL.r,
    why: !hung ? 'It has been knocked over.' : prone ? 'He has to get up first.' : '',
  };
}
