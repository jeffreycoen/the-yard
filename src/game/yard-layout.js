// game.js, part: where everything in the yard stands, drawn from the seed. The parts are joined in the order src/sources.json lists and share one scope.
const YC = {
  cont: { hx: 3.03, hy: 1.295, hz: 1.22, kg: 2200 },
  car: { hx: 2.25, hy: 0.45, hz: 0.9, kg: 1400, cx: 1.25, cy: 0.275 },
  van: { hx: 2.5, hy: 1.05, hz: 1.0, kg: 2000 },
};
// THE LAYOUT (version 67): where everything in the yard stands, drawn from the seed so every game differs and a replay is exact. Every count, gap and distance below is my choice.
const YGEN = {
  cont: [1, 3],
  van: [0, 0],
  car: [0, 0],
  gap: 1.6,
  startClear: 5,
  zN: 12,
  zHid: 2,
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
    [-0.55, 0],
    [0.55, 0],
  ], // (version 136) 0.2 m nearer the middle than before: the stone ring's inner face stands 0.3 m further in than the brick walls' did
};
// THE GAS STATION (version 104): mission one's map. ROAD: half its width, how far its middle may lie off the map's middle, how far west of it he starts, where the jeep
// stands (east of the middle, back from the south wall). STA: the forecourt and its canopy, measured out from the road's edge (u) and along the road (z) from the
// station's middle; the two pump islands under the canopy, a post at each end of an island; the kiosk behind. Every size and place is my number.
const ROAD = { hw: 3.5, off: 6, start: 1.0, jeep: [1.7, 4.6] };
const STA = {
  fc: [0.3, 9.2, 6.2], // forecourt: from u0 to u1, and this far each way along the road
  zc: [-4, 8], // the station's middle along the road
  isl: [2.9, 6.3], // the islands' middle, out from the road's edge
  ihz: 2.5, // half an island's length
  posts: 2.0, // the canopy's posts, this far along from an island's middle
  pumps: 0.9, // the two pumps on an island, this far along from its middle
  roof: [4.6, 3.6, 4.6, 4.4], // the canopy's roof: its middle out from the edge, half across, half along, its underside's height
  store: 10.0, // the kiosk's front, out from the road's edge
};
// A brick building of the shed's make (masonry.js), its numbers from how many bricks long its back, sides and the two front walls beside the doorway are. Centred
// on its plot, door to -z before it is turned. dead and cans: places inside, in its own frame.
function bldgSpec(nB, nS, nF, courses) {
  const ux = 2 * BRICK.hx + MORTAR.joint,
    J = MORTAR.joint,
    hz = BRICK.hz,
    len = (n) => n * ux - J,
    W = len(nB) / 2,
    Ls = len(nS),
    zb = (2 * hz + J + Ls) / 2 - hz,
    zs = zb - hz - J - Ls / 2,
    zf = zs - Ls / 2 + hz,
    xs = W - hz,
    xf = W - 2 * hz - J - len(nF) / 2,
    r5 = (v) => Math.round(v * 1e5) / 1e5;
  const raft = [];
  for (let z = zf + 0.4; z < zb - 0.3; z += 0.5) raft.push(r5(z));
  return {
    half: Math.max(W, zb + hz) + 0.9,
    W,
    back: r5(zb - hz), // the back wall's inner face
    front: r5(zf - hz), // (version 158) the front walls' outer face
    walls: [
      { x: 0, z: r5(zb), ax: 1, az: 0, n: nB, courses },
      { x: -r5(xs), z: r5(zs), ax: 0, az: 1, n: nS, courses },
      { x: r5(xs), z: r5(zs), ax: 0, az: 1, n: nS, courses },
      { x: -r5(xf), z: r5(zf), ax: 1, az: 0, n: nF, courses },
      { x: r5(xf), z: r5(zf), ax: 1, az: 0, n: nF, courses },
    ],
    ties: [
      [0, 1, -r5(xs), r5(zb - hz - J / 2)],
      [0, 2, r5(xs), r5(zb - hz - J / 2)],
      [1, 3, -r5(W - 2 * hz - J / 2), r5(zf)],
      [2, 4, r5(W - 2 * hz - J / 2), r5(zf)],
    ],
    rafters: raft,
    rhx: r5(W + 0.07),
  };
}
// (version 136) how much further in the room's walls stand now the buildings are rings of stone (stonewall.js) and not single bricks thick
function ringIn() {
  return 2 * SBLDG.hcs - 2 * BRICK.hz;
}
let BLDG = null; // made the first time a map is laid out (the brick's size is set further on in the joined code)
function bldgSpecs() {
  return (BLDG = BLDG || {
    store: Object.assign(bldgSpec(19, 13, 3, 24), {
      nm: 'Kiosk',
      dead: [
        [-0.9, -0.2],
        [0.9, -0.2],
      ],
    }), // (version 136) the dead 0.2 m nearer the middle, clear of the stone ring. 4.3 x 3.0 m, its shopfront open 2.7 m wide (the glass gone)
    garage: Object.assign(bldgSpec(19, 19, 2, 24), { nm: 'Garage', dead: [[0.9, 0.3]] }), // 4.3 x 4.4 m, a 3.2 m opening
  });
}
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
    RD = M.road,
    L = { cov: [], z: [], res: [], bldgs: [], petrol: [], scenes: [] },
    BLDG = bldgSpecs();
  /* res: ground kept clear of anything set down at random (the road, the forecourt, the station's buildings with the ground round them); it is not marked on the
     route map, so the dead can walk it */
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
  /* one of the dead that is to end up standing at a given spot: as it finds its feet it takes a pace of about ZPACE m the way it faces (measured: 0.59 to 0.70 over twelve),
     so it is set down that far back */
  const stood = (x, z, yaw) =>
    L.z.push([
      Math.round((x - ZPACE * Math.sin(yaw)) * 100) / 100,
      Math.round((z - ZPACE * Math.cos(yaw)) * 100) / 100,
      yaw,
    ]);
  const yawR = () => Math.round(rng.range(-Math.PI, Math.PI) * 1000) / 1000;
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
  const r2 = (v) => Math.round(v * 100) / 100;
  take(S0[0] - 1, S0[1] - 1, 1, 1); /* where he stands */
  /* THE ROAD AND THE STATION (version 104). The road is kept clear its whole length; the jeep stands in its east half near the south wall, facing north, and the
     way out is where the road meets the north wall. The station is on the road's wider side: s is the way out from the road to it. */
  L.road = { x: RD.x, hw: RD.hw };
  L.res.push([RD.x - RD.hw, -R, RD.x + RD.hw, R]);
  L.jeep = [r2(RD.x + ROAD.jeep[0]), r2(-R + ROAD.jeep[1]), 0];
  L.exit = [RD.x, R];
  const sd = RD.x <= 0 ? 1 : -1,
    edge = RD.x + sd * RD.hw,
    zc = Math.round(rng.range(STA.zc[0], STA.zc[1]) * 10) / 10,
    X = (u) => r2(edge + sd * u); /* out from the road's edge to the world's x */
  {
    const a = X(STA.fc[0]),
      b = X(STA.fc[1]);
    L.res.push([Math.min(a, b), zc - STA.fc[2], Math.max(a, b), zc + STA.fc[2]]);
  }
  L.sta = { s: sd, edge, zc, islands: [], pumps: [], posts: [], roof: null };
  for (const u of STA.isl) {
    L.sta.islands.push([X(u), zc, 0.3, STA.ihz]);
    for (const k of [-1, 1]) {
      L.sta.pumps.push([X(u), r2(zc + k * STA.pumps)]);
      L.sta.posts.push([X(u), r2(zc + k * STA.posts)]);
      take(X(u), zc + k * STA.pumps, 0.35, 0.4);
      take(X(u), zc + k * STA.posts, 0.2, 0.2);
    }
  }
  L.sta.roof = [X(STA.roof[0]), zc, STA.roof[1], STA.roof[2], STA.roof[3]];
  /* a building of the shed's make set down with its middle at (px, pz), turned k quarters (k 0: doorway to -z; 1: to +x; 2: to +z; 3: to -x) */
  const bldg = (B, px, pz, k, kind) => {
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
      occ.push(o);
    }
    (B.dead || []).forEach((q, i) => {
      if (kind === 'store' && i === 0 && B.front != null) {
        // (version 158) the first of the kiosk's dead sits on a chair outside, against the front wall beside the shopfront, facing the forecourt
        // (zombie-scenes.js). Outside: the kiosk's ceiling is 1.68 m and the dead stand 1.78 m, so one getting up in there puts its head into the roof
        const ch = at(-B.W + 0.45, B.front - 0.62),
          d = turn(0.3, -0.95),
          yw = yawR();
        stood(ch[0], ch[1], yw);
        const Z = L.z[L.z.length - 1];
        L.scenes.push({
          k: 'chair',
          x: ch[0],
          z: ch[1],
          yaw: Math.round(Math.atan2(d[0], d[1]) * 1000) / 1000,
          zx: Z[0],
          zz: Z[1],
        });
        return;
      }
      if (kind === 'garage' && i === 0 && B.back != null) {
        // (version 181) the garage's one is still the mechanic: at a workbench against the back wall, facing it, left of the steel cupboard and right of the petrol can (zombie-scenes.js)
        const zb = B.back - ringIn() - ZS.bench.ctr.hz - 0.02,
          c = at(ZS.bench.x, zb - ZS.bench.ahead),
          d = turn(0, 1),
          cc = at(ZS.bench.x, zb),
          yw = yawR();
        void yw;
        L.z.push([c[0], c[1], Math.round(Math.atan2(d[0], d[1]) * 1000) / 1000]);
        L.scenes.push({
          k: 'bench',
          x: c[0],
          z: c[1],
          yaw: Math.round(Math.atan2(d[0], d[1]) * 1000) / 1000,
          zx: c[0],
          zz: c[1],
          counter: [cc[0], cc[1]],
        });
        return;
      }
      if (kind === 'store' && i === 1 && B.front != null) {
        // (version 176) the second is still the cashier: behind a counter by the shopfront, facing the way customers come in (zombie-scenes.js)
        const c = at(q[0], q[1]),
          d = turn(0, -1),
          cc = at(q[0], q[1] - ZS.till.ahead),
          yw = yawR();
        L.z.push([c[0], c[1], yw]);
        L.scenes.push({
          k: 'till',
          x: c[0],
          z: c[1],
          yaw: Math.round(Math.atan2(d[0], d[1]) * 1000) / 1000,
          zx: c[0],
          zz: c[1],
          counter: [cc[0], cc[1]],
        });
        return;
      }
      const c = at(q[0], q[1]);
      stood(c[0], c[1], yawR());
    });
    return Bo;
  };
  L.walls = [];
  /* the kiosk behind the forecourt, its doorway to the road */
  let store = null;
  {
    const B = BLDG.store,
      px = X(STA.store + B.half - 0.9),
      pz = zc;
    if (fits(px, pz, B.half - 0.5, B.half - 0.5, 0, 0, 1)) {
      store = bldg(B, px, pz, sd > 0 ? 3 : 1, 'store');
      L.bldgs.push(store);
      L.res.push([px - B.half, pz - B.half, px + B.half, pz + B.half]);
      L.petrol.push(
        store.at(0, B.back - 0.35 - ringIn()),
      ); /* (version 136) clear of the stone ring's inner face (stonewall.js) */
    }
  }
  /* (version 104) the hill is found now, before the rest of the map, so it still has room (its own stream, as before); the dead go to its foot once all are placed */
  {
    const zf = L.zFixed;
    L.zFixed = 0;
    const zs = L.z;
    L.z = [];
    L.hill = hillSpot(M, occ.slice(1).concat(L.res), L, R);
    L.z = zs;
    L.zFixed = zf;
    const h = L.hill;
    if (h) {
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
      L.res.push([x0, z0, x1, z1]); /* kept clear of anything set down at random, as the road is */
    }
  }
  /* a can by the first island's far end */
  L.petrol.push([X(STA.isl[0]), r2(zc - STA.ihz - 0.6)]);
  /* the toolbox: on the road's verge near where he starts */
  L.tool = spot(
    0.3,
    0.16,
    0.3,
    0,
    () => RD.x - RD.hw - rng.range(0.8, 3),
    () => S0[1] + rng.range(1.5, 4),
  ) || [r2(RD.x - RD.hw - 1.2), S0[1] + 2];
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
  /* the garage: somewhere off the road, its wide opening toward it */
  {
    const B = BLDG.garage,
      p = spot(B.half, B.half, 0.8, 9);
    if (p) {
      occ.pop();
      const g0 = bldg(B, p[0], p[1], p[0] > RD.x ? 3 : 1, 'garage');
      L.bldgs.push(g0);
      L.petrol.push(g0.at(-1.4, B.back - 0.5 - ringIn()));
      L.petrol.push(g0.at(-(B.W + 0.6), 0.6));
    }
  }
  if (store) L.petrol.push(store.at(0.8, BLDG.store.back + 0.75));
  for (const q of L.petrol) take(q[0], q[1], 0.35, 0.35);
  for (const t of ['cont']) {
    /* (version 104) only containers now: the car and the van went in version 103, and the station's map does not keep their draws */
    const n = YGEN[t][0] + rng.int(YGEN[t][1] - YGEN[t][0] + 1),
      D = YC[t];
    for (let i = 0; i < n; i++) {
      const rot = rng.int(2),
        hx = rot ? D.hz : D.hx,
        hz = rot ? D.hx : D.hz,
        p = spot(hx, hz, YGEN.gap, YGEN.startClear);
      const col = YCOL[t][rng.int(YCOL[t].length)];
      if (p) L.cov.push({ t, x: p[0], z: p[1], rot, col });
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
    /* the free-standing wall goes first among the walls, as it always has (tools count it as wall 0); the kiosk's and the garage's were set down above */
    if (L.bw)
      L.walls.unshift({
        x: L.bw[0],
        z: L.bw[1],
        ax: 1,
        az: 0,
        n: WALLM.n,
        courses: WALLM.courses,
        keep: [L.bw[0] - 1.5, L.bw[1] - 0.4, L.bw[0] + 1.5, L.bw[1] + 2.2],
      });
    if (L.bw) for (const Bo of L.bldgs) Bo.w0++;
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
  /* the route map: everything placed, with half a metre to spare. (version 104) The kiosk's and the garage's walls mark only the cells they pass through, so
     the ground inside and the way in stay open on the route map and the dead inside can find the door */
  for (const o of occ.slice(1)) {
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
  /* (version 104) the dead put where the place gives them a reason to be, now that it is built: two among the pumps, one out on the road north of the station */
  const sc = cellOf(S0[0], S0[1]),
    ok = (x, z) =>
      Math.abs(x) < R - 1.5 &&
      Math.abs(z) < R - 1.5 &&
      Math.hypot(x - S0[0], z - S0[1]) >= YGEN.zFar &&
      !L.z.some((q) => Math.hypot(q[0] - x, q[1] - z) < 1.6) &&
      fits(x, z, 0.5, 0.5, 0, 0, 1) &&
      !M.nav[cellOf(x, z)] &&
      bfs(M, cellOf(x, z), sc);
  for (const [u, dz] of [
    [(STA.isl[0] + STA.isl[1]) / 2, 2.2],
    [STA.fc[1] - 0.6, 4.5],
  ])
    for (let k = 0; k < 40; k++) {
      const x = X(u + rng.range(-0.4, 0.4)),
        z = r2(zc + rng.range(-dz, dz));
      if (ok(x, z)) {
        const yw = yawR();
        if (u === (STA.isl[0] + STA.isl[1]) / 2) {
          // (version 166) the first among the pumps still works the pump: it stands in the lane beside the first island's pump, the pump on its left,
          // facing along the lane where a car would stand (zombie-scenes.js). The random draws above are kept so nothing else on the map moves
          const ax = X(STA.isl[0] + ZS.work.off),
            az = r2(zc + STA.pumps + 0.1),
            ay = sd > 0 ? Math.round(Math.PI * 1000) / 1000 : 0;
          L.z.push([ax, az, ay]);
          L.scenes.push({
            k: 'work',
            x: ax,
            z: az,
            yaw: ay,
            zx: ax,
            zz: az,
            pump: [X(STA.isl[0]), r2(zc + STA.pumps)],
          });
          break;
        }
        stood(x, z, yw);
        break;
      }
    }
  for (let k = 0; k < 40; k++) {
    const x = r2(RD.x + rng.range(-RD.hw + 0.8, RD.hw - 0.8)),
      z = r2(rng.range(Math.max(zc + 4, -2), R - 3));
    if (ok(x, z)) {
      const yw = yawR();
      stood(x, z, yw);
      // (version 165) this one kneels in the road over a body, eating (zombie-scenes.js); the body lies across in front of it
      const Z = L.z[L.z.length - 1];
      L.scenes.push({ k: 'eat', x: Z[0], z: Z[1], yaw: yw, zx: Z[0], zz: Z[1] });
      // (version 170) one lies face down in the road a few metres off along it (zombie-scenes.js). No random draw: the first spot that fits, so nothing
      // else on the map moves (the last of the dead set down anywhere is the one left out)
      const py = r2(yw + 2.1);
      for (const [dx, dz] of [
        [0.5, -6],
        [-0.5, 6],
        [0.5, -9],
        [-0.5, 9],
        [0.5, -4.5],
        [-0.5, 4.5],
      ]) {
        const x2 = r2(RD.x + dx),
          z2 = r2(Z[1] + dz);
        if (!ok(x2, z2) || !ok(x2 + 0.8 * Math.sin(py), z2 + 0.8 * Math.cos(py))) continue;
        L.z.push([x2, z2, py]);
        L.scenes.push({ k: 'prone', x: x2, z: z2, yaw: py, zx: x2, zz: z2 });
        break;
      }
      break;
    }
  }
  // (version 175) one paws at a container's doors, as if something were shut in there (zombie-scenes.js). No random draw: the first container whose door
  // end has room in front, so nothing else on the map moves (the last of the dead set down anywhere is the one left out)
  for (const c of L.cov) {
    if (c.t !== 'cont') continue;
    const D = YC.cont,
      nx = c.rot ? 0 : -1,
      nz = c.rot ? 1 : 0, // the door end is the container's own -x end; turned a quarter, that faces +z
      fx = c.x + nx * D.hx,
      fz = c.z + nz * D.hx,
      x2 = r2(fx + nx * ZS.door.stand - nz * 0.25),
      z2 = r2(fz + nz * ZS.door.stand + nx * 0.25),
      ox = fx + nx * 1.3,
      oz = fz + nz * 1.3;
    if (
      Math.abs(x2) > R - 1.5 ||
      Math.abs(z2) > R - 1.5 ||
      Math.hypot(x2 - S0[0], z2 - S0[1]) < YGEN.zFar ||
      L.z.some((q) => Math.hypot(q[0] - x2, q[1] - z2) < 1.6) ||
      !fits(ox, oz, 0.4, 0.4, 0, 0, 1) ||
      M.nav[cellOf(ox, oz)] ||
      !bfs(M, cellOf(ox, oz), sc)
    )
      continue;
    const yw = r2(Math.atan2(-nx, -nz));
    L.z.push([x2, z2, yw]);
    L.scenes.push({ k: 'door', x: x2, z: z2, yaw: yw, zx: x2, zz: z2, face: [r2(fx), r2(fz), nx, nz] });
    break;
  }
  L.zFixed =
    L.z.length; /* these keep their places; the rest are set down anywhere they fit, and the hill may move them to its foot */
  /* the rest: far enough from him, apart from each other, clear of everything, and with a way to him */
  for (let k = 0; k < 900 && L.z.length < YGEN.zN; k++) {
    const x = rng.range(-R + 1.5, R - 1.5),
      z = rng.range(-R + 1.5, R - 1.5);
    if (Math.hypot(x - S0[0], z - S0[1]) < YGEN.zFar) continue;
    if (k < 600 && L.z.length - L.zFixed < YGEN.zHid && lineFree(M, S0[0], S0[1], x, z)) continue;
    /* the first placed where something stands between it and him */ if (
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
  if (L.hill)
    hillFoot(
      M,
      L,
      L.hill,
    ); /* (version 94) the mound and its log pile (hills.js); (version 104) found above, the dead moved to its foot now */
  L.z.sort(
    (a, b) => Math.hypot(a[0] - S0[0], a[1] - S0[1]) - Math.hypot(b[0] - S0[0], b[1] - S0[1]),
  ); /* the nearest first: the opening shot goes to it */
  for (const B of L.bldgs) delete B.at;
  return L;
}
