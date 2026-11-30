// game.js, part: where everything in the yard stands, drawn from the seed. The parts are joined in the order src/sources.json lists and share one scope.
const YC = {
  cont: { hx: 3.03, hy: 1.295, hz: 1.22, kg: 2200 },
  car: { hx: 2.25, hy: 0.45, hz: 0.9, kg: 1400, cx: 1.25, cy: 0.275 },
  van: { hx: 2.5, hy: 1.05, hz: 1.0, kg: 2000 },
};
// THE LAYOUT (version 67): where everything in the yard stands, drawn from the seed so every game differs and a replay is exact. Every count, gap and distance below is my choice.
const YGEN = {
  cont: [4, 6],
  van: [1, 2],
  car: [2, 3],
  gap: 1.6,
  startClear: 5,
  zN: 12,
  zHid: 6,
  zFar: 11,
  zApart: 4,
  zClear: 1.2,
};
// THE SHED (masonry.js): a whole brick shed about its middle before it is turned. Five walls: the back, two sides butted against the back wall's inner face, and two short front walls
// either side of the doorway. ties: the corners where one wall is mortared to the next (the two walls, and where). rafters: where the roof timbers lie across the side walls.
// dead: where the two inside stand (well apart and clear of the walls: as they find their feet they shift up to half a metre). half: half the side of its plot. Sizes are my numbers.
const ZPACE = 0.64;
const SHED = {
  half: 2.6,
  walls: [
    { x: 0, z: 1.3, ax: 1, az: 0, n: 15, courses: 24 },
    { x: -1.63125, z: 0.00625, ax: 0, az: 1, n: 11, courses: 24 },
    { x: 1.63125, z: 0.00625, ax: 0, az: 1, n: 11, courses: 24 },
    { x: -1.125, z: -1.175, ax: 1, az: 0, n: 4, courses: 24 },
    { x: 1.125, z: -1.175, ax: 1, az: 0, n: 4, courses: 24 },
  ],
  ties: [
    [0, 1, -1.63125, 1.24375],
    [0, 2, 1.63125, 1.24375],
    [1, 3, -1.575, -1.175],
    [2, 4, 1.575, -1.175],
  ],
  rafters: [-1, -0.5, 0, 0.5, 1],
  dead: [
    [-0.75, 0],
    [0.75, 0],
  ],
};
const YCOL = {
  cont: [
    [0.62, 0.22, 0.16],
    [0.18, 0.4, 0.5],
    [0.3, 0.42, 0.25],
    [0.72, 0.52, 0.18],
    [0.45, 0.45, 0.48],
  ],
  car: [
    [0.3, 0.34, 0.24],
    [0.55, 0.12, 0.1],
    [0.2, 0.24, 0.36],
    [0.62, 0.62, 0.6],
  ],
  van: [
    [0.8, 0.8, 0.76],
    [0.34, 0.36, 0.4],
  ],
};
function yardLayout(M, rng, R) {
  const occ = [],
    S0 = M.start,
    L = { cov: [], z: [] };
  const fits = (x, z, hx, hz, gap, sc) => {
    if (Math.abs(x) + hx > R - 0.6 || Math.abs(z) + hz > R - 0.6) return false;
    if (sc && Math.hypot(x - S0[0], z - S0[1]) < sc + Math.max(hx, hz)) return false;
    for (const o of occ)
      if (x + hx + gap > o[0] && x - hx - gap < o[2] && z + hz + gap > o[1] && z - hz - gap < o[3]) return false;
    return true;
  };
  /* one of the dead that is to end up standing at a given spot: as it finds its feet it takes a pace of about ZPACE m the way it faces (measured: 0.59 to 0.70 over twelve),
     so it is set down that far back */
  const stood = (x, z, yaw) =>
    L.z.push([
      Math.round((x - ZPACE * Math.sin(yaw)) * 100) / 100,
      Math.round((z - ZPACE * Math.cos(yaw)) * 100) / 100,
      yaw,
    ]);
  const take = (x, z, hx, hz) => occ.push([x - hx, z - hz, x + hx, z + hz]);
  const spot = (hx, hz, gap, sc, fx, fz) => {
    for (let k = 0; k < 300; k++) {
      const x = fx ? fx() : rng.range(-R + 1, R - 1),
        z = fz ? fz() : rng.range(-R + 1, R - 1);
      if (fits(x, z, hx, hz, gap, sc)) {
        take(x, z, hx, hz);
        return [Math.round(x * 100) / 100, Math.round(z * 100) / 100];
      }
    }
    return null;
  };
  take(S0[0] - 1, S0[1] - 1, 1, 1); /* where he stands */
  L.tool = spot(
    0.3,
    0.16,
    0.3,
    0,
    () => S0[0] + rng.range(-4, 4),
    () => S0[1] + rng.range(1.5, 3.5),
  ) || [S0[0] - 3, S0[1] + 2];
  L.locker = (spot(
    0.3,
    0.3,
    0.6,
    0,
    () => R - 0.3,
    () => rng.range(-R + 3, R - 3),
  ) || [0, 0])[1];
  L.cab = (spot(
    0.15,
    0.3,
    0.6,
    0,
    () => -R + 0.15,
    () => rng.range(-R + 3, R - 3),
  ) || [0, 0])[1];
  for (const t of ['cont', 'van', 'car']) {
    const n = YGEN[t][0] + rng.int(YGEN[t][1] - YGEN[t][0] + 1),
      D = YC[t];
    for (let i = 0; i < n; i++) {
      const rot = rng.int(2),
        hx = rot ? D.hz : D.hx,
        hz = rot ? D.hx : D.hz,
        p = spot(hx, hz, YGEN.gap, YGEN.startClear);
      const col = YCOL[t][rng.int(YCOL[t].length)];
      if (p && t === 'cont') L.cov.push({ t, x: p[0], z: p[1], rot, col });
      /* (version 103) the car and the van are gone from the yard: their draws are still made so everything else stands where it stood for the seed */
    }
  }
  L.shelf = spot(0.45, 0.2, 0.8, 3) || [R - 3, 0];
  L.food = spot(0.9, 0.45, 0.8, 3) || [-R + 3, 0];
  /* the brick wall runs east to west with clear ground a wall's height deep on its north side, where it falls when shoved from the side he comes from. The place is found for
     the wall and that ground together; only the wall itself is then kept as standing in the way. Two of the dead stand on that ground, just behind the wall. */
  {
    const p = spot(1.5, 1.5, 0.8, 9);
    if (p) {
      L.bw = [p[0], p[1] - 1.1];
      occ[occ.length - 1] = [p[0] - 1.3, L.bw[1] - 0.15, p[0] + 1.3, L.bw[1] + 0.15];
      for (const sg of [-1, 1])
        stood(p[0] + sg * WALLM.apart, L.bw[1] + WALLM.behind, Math.round(rng.range(-0.6, 0.6) * 1000) / 1000);
    } else L.bw = null;
    L.walls = L.bw
      ? [
          {
            x: L.bw[0],
            z: L.bw[1],
            ax: 1,
            az: 0,
            n: WALLM.n,
            courses: WALLM.courses,
            keep: [L.bw[0] - 1.5, L.bw[1] - 0.4, L.bw[0] + 1.5, L.bw[1] + 2.2],
          },
        ]
      : [];
  }
  /* THE SHED: a whole brick shed, its walls mortared to each other at the corners, bare rafters across the top, a doorway in the front. It faces one of the four ways by the seed.
     Two of the dead stand inside. */
  {
    const p = spot(SHED.half, SHED.half, 0.8, 9);
    L.shed = null;
    if (p) {
      const k = G._shedK != null ? (rng.int(4), G._shedK) : rng.int(4), // G._shedK: tools/charge-test.cjs turns the shed a chosen way
        turn = (x, z) => (k === 0 ? [x, z] : k === 1 ? [-z, x] : k === 2 ? [-x, -z] : [z, -x]), // a quarter turn at a time
        at = (x, z) => {
          const t = turn(x, z);
          return [Math.round((p[0] + t[0]) * 1e5) / 1e5, Math.round((p[1] + t[1]) * 1e5) / 1e5];
        };
      occ.pop();
      L.shed = {
        x: p[0],
        z: p[1],
        k,
        w0: L.walls.length,
        ties: SHED.ties.map((t) => [t[0], t[1]].concat(at(t[2], t[3]))),
        rafters: SHED.rafters.map((z) => at(0, z)),
        along: turn(1, 0),
      };
      for (const q of SHED.walls) {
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
          keep: [p[0] - SHED.half - 1, p[1] - SHED.half - 1, p[0] + SHED.half + 1, p[1] + SHED.half + 1],
        });
        occ.push([c[0] - hx, c[1] - hz, c[0] + hx, c[1] + hz]);
      }
      for (const q of SHED.dead) {
        const c = at(q[0], q[1]);
        stood(c[0], c[1], Math.round(rng.range(-Math.PI, Math.PI) * 1000) / 1000);
      }
    }
  }
  /* the route map: everything placed, with half a metre to spare */ for (const o of occ.slice(1))
    for (let zz = Math.floor(o[1] - 0.5); zz <= o[3] + 0.5; zz++)
      for (let xx = Math.floor(o[0] - 0.5); xx <= o[2] + 0.5; xx++) {
        const cx = xx + 0.5,
          cz = zz + 0.5;
        if (cx > o[0] - 0.5 && cx < o[2] + 0.5 && cz > o[1] - 0.5 && cz < o[3] + 0.5) M.nav[cellOf(cx, cz)] = 1;
      }
  /* the dead: far enough from him, apart from each other, clear of everything, and with a way to him */ const sc =
    cellOf(S0[0], S0[1]);
  for (let k = 0; k < 900 && L.z.length < YGEN.zN; k++) {
    const x = rng.range(-R + 1.5, R - 1.5),
      z = rng.range(-R + 1.5, R - 1.5);
    if (Math.hypot(x - S0[0], z - S0[1]) < YGEN.zFar) continue;
    if (k < 600 && L.z.length < YGEN.zHid && lineFree(M, S0[0], S0[1], x, z)) continue;
    /* the first three placed where something stands between it and him */ if (
      L.z.some((q) => Math.hypot(q[0] - x, q[1] - z) < YGEN.zApart)
    )
      continue;
    if (!fits(x, z, YGEN.zClear, YGEN.zClear, 0, 0)) continue;
    if (M.nav[cellOf(x, z)] || !bfs(M, cellOf(x, z), sc)) continue;
    L.z.push([
      Math.round(x * 100) / 100,
      Math.round(z * 100) / 100,
      Math.round(rng.range(-Math.PI, Math.PI) * 1000) / 1000,
    ]);
  }
  L.hill = hillSpot(
    M,
    occ.slice(1),
    L,
    R,
  ); /* (version 94) the mound and its log pile (hills.js): its own stream, so everything above stands where it stood before */
  L.z.sort(
    (a, b) => Math.hypot(a[0] - S0[0], a[1] - S0[1]) - Math.hypot(b[0] - S0[0], b[1] - S0[1]),
  ); /* the nearest first: the opening shot goes to it */
  return L;
}
