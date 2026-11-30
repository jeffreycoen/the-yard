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
// the ruin (masonry.js): half its plot's side, its three standing walls about its middle before it is turned (where, which way each runs, bricks long, courses high: a ruin's walls stand to different heights), and where the two dead inside stand. My numbers.
const RUIN = {
  half: 2.1,
  walls: [
    { x: 0, z: 1.25, ax: 1, az: 0, n: 11, courses: 24 },
    { x: -1.4, z: 0.1, ax: 0, az: 1, n: 9, courses: 22 },
    { x: 1.4, z: 0.1, ax: 0, az: 1, n: 9, courses: 18 },
  ],
  dead: [
    [-0.5, 0.45],
    [0.5, -0.1],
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
      if (p) L.cov.push({ t, x: p[0], z: p[1], rot, col: YCOL[t][rng.int(YCOL[t].length)] });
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
        L.z.push([
          Math.round((p[0] + sg * WALLM.apart) * 100) / 100,
          Math.round((L.bw[1] + WALLM.behind) * 100) / 100,
          Math.round(rng.range(-0.6, 0.6) * 1000) / 1000,
        ]);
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
  /* THE RUIN: what is left of a brick shed. Its back wall and two side walls still stand, each on its own (the corners have gone, so nothing ties one to the next), the front and the roof long
     fallen. It opens one of the four ways by the seed. Two of the dead stand inside. Any of the three can be shoved over, inward from outside or outward from inside. */
  {
    const p = spot(RUIN.half, RUIN.half, 0.8, 9);
    L.ruin = null;
    if (p) {
      const k = rng.int(4),
        turn = (x, z) => (k === 0 ? [x, z] : k === 1 ? [-z, x] : k === 2 ? [-x, -z] : [z, -x]), // a quarter turn at a time
        at = (x, z) => {
          const t = turn(x, z);
          return [Math.round((p[0] + t[0]) * 100) / 100, Math.round((p[1] + t[1]) * 100) / 100];
        };
      occ.pop();
      L.ruin = { x: p[0], z: p[1], k };
      for (const q of RUIN.walls) {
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
          keep: [p[0] - RUIN.half - 1, p[1] - RUIN.half - 1, p[0] + RUIN.half + 1, p[1] + RUIN.half + 1],
        });
        occ.push([c[0] - hx, c[1] - hz, c[0] + hx, c[1] + hz]);
      }
      for (const q of RUIN.dead) {
        const c = at(q[0], q[1]);
        L.z.push([c[0], c[1], Math.round(rng.range(-Math.PI, Math.PI) * 1000) / 1000]);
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
  L.hill = hillSpot(M, occ.slice(1), L, R); /* (version 94) the mound and its log pile (hills.js): its own stream, so everything above stands where it stood before */
  L.z.sort(
    (a, b) => Math.hypot(a[0] - S0[0], a[1] - S0[1]) - Math.hypot(b[0] - S0[0], b[1] - S0[1]),
  ); /* the nearest first: the opening shot goes to it */
  return L;
}
