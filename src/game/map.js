// game.js, part: the old map's grid, paths and lines of sight across cells. The parts are joined in the order src/sources.json lists and share one scope.
// =============================== MAP =================================
// (version 187) tw: a place of the whole town (sectors.js): the town's one world to build into (tw.w), the one road's place across the map (tw.rx), half the
// distance from this place's middle to the next's (tw.half, where its ground and the road's walls end and the next place's begin), and whether the road is
// closed past it to the south (tw.capS) or the north (tw.capN), which it is only at the two ends of the town
function buildMap(seed, yard, place, tw) {
  const rng = new RNG(seed ^ 0x5eed1234);
  const w = tw
    ? tw.w
    : new World(
    yard ? 2800 : 720,
    yard ? 8000 : 352,
  ); /* the yard: room for three grenades of 300 fragments each, and the preview of a fourth (version 65 fix; 720 ran out and the throw preview failed every frame) */
  const M = {
    seed,
    statics: [],
    nav: new Uint8Array(MAPW * MAPH),
    indoor: new Uint8Array(MAPW * MAPH),
    rooms: [],
    lz: [],
    spawns: {},
    routes: [],
  };
  const ents = [];
  const ent = (o) => {
    o.id = ents.length;
    ents.push(o);
    return o;
  };
  w.addBox(0, -1, 0, tw && tw.hx ? tw.hx : HW, 1, tw ? tw.half : HH, 0, { kind: K.GROUND, friction: 0.8, noSight: false });
  const wall = (x, z, hx, hz, hy, kind, opt) => {
    hy = hy || 1.5;
    const b = w.addBox(x, hy, z, hx, hy, hz, 0, Object.assign({ kind: kind || K.WALL, friction: 0.6 }, opt || {}));
    M.statics.push([x, z, hx, hz, hy, kind || K.WALL]);
    return b;
  };
  if (yard) {
    // THE YARD: twenty metres square, bare ground inside a wall, for one zombie and Rook. Everything else is set aside for now.
    const R = YARD / 2;
    M.yard = R;
    /* (version 104) THE ROAD: mission one's map is a gas station on a road. The road runs south to north straight through, ROAD.hw each side of its middle, which
       lies ROAD.off or less from the map's middle by the seed. The jeep comes in at the south end and leaves by the north; the wall is open where the road crosses it. */
    let rx = Math.round(rng.range(-ROAD.off, ROAD.off) * 10) / 10;
    if (tw) rx = tw.rx; /* the draw is still taken, so the place is laid as it is on its own */
    M.road = { x: rx, hw: ROAD.hw };
    M.start = [Math.round((rx - ROAD.start) * 10) / 10, -R + 3];
    M.lz = [];
    M.gates = [];
    M.caches = [];
    M.blocks = [];
    for (const zz of [-R - 0.25, R + 0.25]) {
      const a = rx - ROAD.hw,
        b = rx + ROAD.hw;
      wall((-R - 0.5 + a) / 2, zz, (a + R + 0.5) / 2, 0.25, 1.1);
      wall((b + R + 0.5) / 2, zz, (R + 0.5 - b) / 2, 0.25, 1.1);
    }
    for (const sx of [-1, 1]) {
      const gz = tw ? (sx < 0 ? tw.gapW : tw.gapE) : null;
      if (gz == null) {
        wall(sx * (R + 0.25), 0, 0.25, R, 1.1);
        continue;
      }
      /* (version 188) the town is a square of places: a gap in this wall to the place beside it, and a short walled lane over the ground between (sectors.js) */
      const gw = SEC.gw;
      wall(sx * (R + 0.25), (-R + gz - gw) / 2, 0.25, (gz - gw + R) / 2, 1.1);
      wall(sx * (R + 0.25), (gz + gw + R) / 2, 0.25, (R - gz - gw) / 2, 1.1);
      for (const sg of [-1, 1]) wall((sx * (R + 0.5 + tw.hx)) / 2, gz + sg * (gw + 0.25), (tw.hx - R - 0.5) / 2, 0.25, 1.1);
      (M.sideGaps || (M.sideGaps = [])).push([sx, gz]);
    }
    /* (version 123) OUTSIDE THE GAPS the road runs on between walls to where the ground ends (HH), and is closed there by a line of concrete road barriers, 0.9 m
       high: before, the jeep (or he on foot) went out through either gap, on along the road, and off the edge of the world, and fell. Static, as the yard's own
       walls are: they are where the map ends. */
    for (const sz of [-1, 1]) {
      const cap = !tw || (sz < 0 ? tw.capS : tw.capN), // in the town the road runs on into the next place: closed only at the town's two ends
        z0 = R + 0.5,
        z1 = !tw ? HH - 0.6 : cap ? tw.half - 0.6 : tw.half,
        zm = (sz * (z0 + z1)) / 2;
      wall(rx - ROAD.hw - 0.25, zm, 0.25, (z1 - z0) / 2, 1.1);
      wall(rx + ROAD.hw + 0.25, zm, 0.25, (z1 - z0) / 2, 1.1);
      if (cap) wall(rx, sz * (z1 - 0.3), ROAD.hw, 0.3, 0.45);
    }
    for (let z = 0; z < MAPH; z++)
      for (let x = 0; x < MAPW; x++) {
        const cx = x - HW + 0.5,
          cz = z - HH + 0.5;
        if (Math.abs(cx) > R - 0.4 || Math.abs(cz) > R - 0.4) M.nav[z * MAPW + x] = 1;
      }
    M.place = PLACES[place] ? place : 'station'; // (version 176) which of the town's places to lay out (places.js)
    M.lay = PLACES[M.place](M, rng, R);
    return { w, M, ents, rng };
  }
  // --- zones ---
  // compound: x [-20,20], z [-14,22]; insertion south; LZs at corners
  M.start = [0, -27];
  M.lz = [
    [-19, -26],
    [20, 27],
  ];
  // perimeter fence (blocks movement, not sight) with gates
  const fx0 = -20,
    fx1 = 20,
    fz0 = -14,
    fz1 = 22;
  const gateS = Math.round(rng.range(-8, 8)),
    gateW = Math.round(rng.range(-6, 14)),
    gateE = Math.round(rng.range(-6, 14)),
    gateN = Math.round(rng.range(-8, 8));
  const fenceH = 0.9;
  const fenceSeg = (x0, z0, x1, z1) => {
    // axis-aligned segment
    const cx = (x0 + x1) / 2,
      cz = (z0 + z1) / 2,
      hx = Math.abs(x1 - x0) / 2 + 0.06,
      hz = Math.abs(z1 - z0) / 2 + 0.06;
    if (hx < 0.3 && hz < 0.3) return;
    wall(cx, cz, hx, hz, fenceH, K.FENCE, { noSight: true });
  };
  const G2 = 1.6;
  fenceSeg(fx0, fz0, gateS - G2, fz0);
  fenceSeg(gateS + G2, fz0, fx1, fz0);
  fenceSeg(fx0, fz1, gateN - G2, fz1);
  fenceSeg(gateN + G2, fz1, fx1, fz1);
  fenceSeg(fx0, fz0, fx0, gateW - G2);
  fenceSeg(fx0, gateW + G2, fx0, fz1);
  fenceSeg(fx1, fz0, fx1, gateE - G2);
  fenceSeg(fx1, gateE + G2, fx1, fz1);
  M.gates = [
    [gateS, fz0],
    [gateN, fz1],
    [fx0, gateW],
    [fx1, gateE],
  ];
  // blocks 3x3
  const roles = ['prison', 'mast', 'freezer', 'yard', 'barracks', 'barracks', 'depot', 'office', 'depot'];
  for (let i = roles.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    const t = roles[i];
    roles[i] = roles[j];
    roles[j] = t;
  }
  // the yard must not sit on the south row (insertion side) so the start is quiet
  let yi = roles.indexOf('yard');
  if (yi < 3) {
    const j = 3 + rng.int(6);
    const t = roles[yi];
    roles[yi] = roles[j];
    roles[j] = t;
  }
  const bw = (fx1 - fx0) / 3,
    bd = (fz1 - fz0) / 3;
  const blocks = [];
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++)
      blocks.push({
        role: roles[r * 3 + c],
        x0: fx0 + c * bw,
        z0: fz0 + r * bd,
        x1: fx0 + (c + 1) * bw,
        z1: fz0 + (r + 1) * bd,
        r,
        c,
      });
  M.blocks = blocks;
  const T2 = 0.15; // half wall thickness
  const building = (b, wid, dep, doors) => {
    const cx = (b.x0 + b.x1) / 2 + rng.range(-1, 1),
      cz = (b.z0 + b.z1) / 2 + rng.range(-1, 1);
    const x0 = cx - wid / 2,
      x1 = cx + wid / 2,
      z0 = cz - dep / 2,
      z1 = cz + dep / 2;
    const dw = 1.1;
    const side = (sx0, sz0, sx1, sz1, door) => {
      if (door === null) {
        wall((sx0 + sx1) / 2, (sz0 + sz1) / 2, Math.abs(sx1 - sx0) / 2 + T2, Math.abs(sz1 - sz0) / 2 + T2);
        return;
      }
      if (sz0 === sz1) {
        wall((sx0 + door - dw) / 2, sz0, (door - dw - sx0) / 2 + T2, T2);
        wall((door + dw + sx1) / 2, sz0, (sx1 - door - dw) / 2 + T2, T2);
      } else {
        wall(sx0, (sz0 + door - dw) / 2, T2, (door - dw - sz0) / 2 + T2);
        wall(sx0, (door + dw + sz1) / 2, T2, (sz1 - door - dw) / 2 + T2);
      }
    };
    const dS = doors.indexOf('s') >= 0 ? Math.round(rng.range(x0 + 1.5, x1 - 1.5)) : null;
    const dN = doors.indexOf('n') >= 0 ? Math.round(rng.range(x0 + 1.5, x1 - 1.5)) : null;
    const dW = doors.indexOf('w') >= 0 ? Math.round(rng.range(z0 + 1.5, z1 - 1.5)) : null;
    const dE = doors.indexOf('e') >= 0 ? Math.round(rng.range(z0 + 1.5, z1 - 1.5)) : null;
    side(x0, z0, x1, z0, dS);
    side(x0, z1, x1, z1, dN);
    side(x0, z0, x0, z1, dW);
    side(x1, z0, x1, z1, dE);
    const room = { x0, z0, x1, z1, cx, cz, doors: { s: dS, n: dN, w: dW, e: dE }, role: b.role };
    M.rooms.push(room);
    for (let z = Math.ceil(z0 + HH); z < z1 + HH; z++)
      for (let x = Math.ceil(x0 + HW); x < x1 + HW; x++)
        if (x >= 0 && z >= 0 && x < MAPW && z < MAPH) M.indoor[z * MAPW + x] = 1;
    return room;
  };
  const pickDoors = () => {
    const all = ['s', 'n', 'w', 'e'];
    const n = 1 + rng.int(2);
    const out = [];
    while (out.length < n) {
      const d = all[rng.int(4)];
      if (out.indexOf(d) < 0) out.push(d);
    }
    return out.join('');
  };
  const crate = (x, y, z, hs, mass, hollow) => {
    const b = w.addBox(x, y, z, hs, hs, hs, mass, {
      kind: hollow ? K.HOLLOW : K.CRATE,
      friction: 0.55,
      restitution: 0.05,
      q: yawQ(rng.range(-0.2, 0.2), 1),
    });
    if (hollow) ent({ t: 'hollow', b, st: ST.OK, mv: 0 });
    return b;
  };
  const drum = (x, z) => {
    const b = w.addSphere(x, 0.42, z, 0.42, 30, {
      kind: K.DRUM,
      friction: 0.5,
      restitution: 0.1,
      linDamp: 0.3,
      angDamp: 1.5,
    });
    ent({ t: 'drum', b, st: ST.OK, fuse: -1 });
    return b;
  };
  const tapeSpots = [];
  for (const b of blocks) {
    const cx = (b.x0 + b.x1) / 2,
      cz = (b.z0 + b.z1) / 2;
    if (b.role === 'prison') {
      const rm = building(b, 7, 6, pickDoors());
      M.spawns.prisoner = [rm.cx + rng.range(-1.5, 1.5), rm.cz + rng.range(-1, 1)];
      M.spawns.post1 = [rm.cx + rng.range(-2, 2), rm.cz + 2];
      crate(rm.x0 + 0.8, 0.4, rm.z1 - 0.8, 0.4, 20);
    } else if (b.role === 'barracks') {
      const rm = building(b, 8, 6, pickDoors());
      crate(rm.x0 + 1, 0.45, rm.z0 + 1, 0.45, 24);
      crate(rm.x1 - 1, 0.45, rm.z0 + 1, 0.45, 24);
      crate(rm.x1 - 1, 1.35, rm.z0 + 1, 0.45, 24);
      tapeSpots.push([rm.cx + rng.range(-2, 2), rm.cz + rng.range(-1.5, 1.5)]);
      crate(cx + (rng.f() < 0.5 ? -5 : 5), 0.55, b.z0 + 1.6, 0.55, 30, true);
      if (!M.spawns.post2) M.spawns.post2 = [rm.cx, rm.cz];
      else M.spawns.post3 = [rm.cx, rm.cz];
    } else if (b.role === 'office') {
      const rm = building(b, 6, 5, pickDoors());
      tapeSpots.push([rm.cx + rng.range(-1.5, 1.5), rm.cz + rng.range(-1, 1)]);
      crate(rm.x1 - 0.8, 0.4, rm.z1 - 0.8, 0.4, 18);
    } else if (b.role === 'freezer') {
      const rm = building(b, 7, 7, pickDoors().slice(0, 1));
      M.spawns.dead = [];
      for (let i = 0; i < 4; i++)
        M.spawns.dead.push([
          rm.cx + (i % 2 ? 1.2 : -1.2) + rng.range(-0.3, 0.3),
          rm.cz + (i < 2 ? 1.2 : -1.2) + rng.range(-0.3, 0.3),
        ]);
      crate(rm.x0 + 0.8, 0.4, rm.z0 + 0.8, 0.4, 20);
    } else if (b.role === 'depot') {
      const n = 3 + rng.int(3);
      for (let i = 0; i < n; i++) {
        const x = cx + rng.range(-4.5, 4.5),
          z = cz + rng.range(-4, 4),
          hgt = 1 + rng.int(3);
        for (let k = 0; k < hgt; k++) crate(x, 0.5 + k * 1.0, z, 0.5, 26);
      }
      drum(cx + rng.range(-4, 4), cz + rng.range(-4, 4));
      drum(cx + rng.range(-4, 4), cz + rng.range(-4, 4));
      crate(cx + rng.range(-3, 3), 0.55, cz + rng.range(-3, 3), 0.55, 30, true);
      tapeSpots.push([cx + rng.range(-4, 4), cz + rng.range(-4, 4)]);
    } else if (b.role === 'mast') {
      const mx = cx + rng.range(-2, 2),
        mz = cz + rng.range(-2, 2);
      wall(mx, mz, 0.7, 0.7, 0.3, K.WALL);
      const segs = [];
      let prev = -1;
      for (let k = 0; k < 4; k++) {
        const sb = w.addBox(mx, 0.6 + 1.25 + k * 2.5, mz, 0.18, 1.25, 0.18, 60, { kind: K.MAST, friction: 0.6 });
        segs.push(sb);
        if (k === 0) {
          const base = w.n - 2;
          w.weld(base, sb, 9000, 1000);
        } else w.weld(prev, sb, 14000, 1000 + k);
        prev = sb;
      }
      ent({ t: 'mast', b: segs[0], segs, st: ST.OK, x: mx, z: mz });
      crate(mx + 2.5, 0.45, mz - 1, 0.45, 24);
      crate(mx - 2.4, 0.45, mz + 1.5, 0.45, 24);
      M.spawns.mast = [mx, mz];
    } else if (b.role === 'yard') {
      // the yard: a loop for the machine, a gantry with a hanging container, fuel drums
      const gx = cx + rng.range(-1.5, 1.5),
        gz = cz + rng.range(-1, 1);
      wall(gx - 3.2, gz, 0.25, 0.25, 3.2, K.GANTRY);
      wall(gx + 3.2, gz, 0.25, 0.25, 3.2, K.GANTRY);
      const beam = w.addBox(gx, 6.6, gz, 3.5, 0.2, 0.25, 0, { kind: K.GANTRY });
      M.statics.push([gx, gz, 3.5, 0.25, 0.2, -1]);
      const cont = w.addBox(gx, 5.0, gz, 1.1, 0.9, 1.1, 900, { kind: K.CONT, friction: 0.6, noSleep: false });
      w.joint(beam, cont, gx, 6.4, gz, 15000, 2000, true);
      ent({ t: 'cont', b: cont, st: ST.OK });
      M.spawns.hauler = [gx - 4.5, gz - 4];
      M.spawns.haulerLoop = [
        [gx - 4.5, gz - 4],
        [gx + 4.5, gz - 4],
        [gx + 4.5, gz + 4],
        [gx - 4.5, gz + 4],
      ];
      drum(gx - 5.5, gz + rng.range(-1, 1));
      drum(gx + 5.5, gz + rng.range(-1, 1));
      drum(gx + rng.range(-1, 1), gz + 5.5);
    }
  }
  // outside cover: rocks and crates
  for (let i = 0; i < 14; i++) {
    let x = rng.range(-HW + 3, HW - 3),
      z = rng.range(-HH + 3, HH - 3);
    if (x > fx0 - 2 && x < fx1 + 2 && z > fz0 - 2 && z < fz1 + 2) continue;
    if (Math.abs(x - M.start[0]) < 3 && Math.abs(z - M.start[1]) < 3) continue;
    let near = false;
    for (const l of M.lz) if (Math.abs(x - l[0]) < 4 && Math.abs(z - l[1]) < 4) near = true;
    if (near) continue;
    const q = yawQ(rng.range(-1, 1), rng.range(-1, 1));
    const hx = rng.range(0.8, 1.8),
      hz = rng.range(0.6, 1.4),
      hy = rng.range(0.6, 1.2);
    w.addBox(x, hy, z, hx, hy, hz, 0, { kind: K.ROCK, q, friction: 0.7 });
    M.statics.push([x, z, hx + hz * 0.5, hz + hx * 0.5, hy, K.ROCK]);
  }
  for (let i = 0; i < 8; i++) {
    const x = rng.range(-HW + 4, HW - 4),
      z = rng.range(-HH + 4, fz0 - 2);
    if (Math.abs(x - M.start[0]) < 2.5 && Math.abs(z - M.start[1]) < 2.5) continue;
    crate(x, 0.5, z, 0.5, 26);
  }
  // tapes
  for (let i = 0; i < 3 && i < tapeSpots.length; i++) {
    const [x, z] = tapeSpots[i];
    const b = w.addBox(x, 0.08, z, 0.14, 0.08, 0.1, 0.5, { kind: K.TAPE, noSight: true, friction: 0.8 });
    ent({ t: 'tape', b, st: ST.OK });
  }
  // caches to search: two in every room, a few outside. What each holds is drawn here, once, from its own stream of draws so the rest of the map is as it was.
  // They are only listed here; newGame builds them last, so nothing made before them changes its number
  {
    const rc = new RNG((seed ^ 0xcac4e) >>> 0),
      LT = ['food', 'food', 'med', 'fuel', 'ammo', 'info', 'food', 'med', 'info', 'fuel'];
    M.caches = [];
    const cache = (x, z) => {
      const yaw = rc.range(-0.3, 0.3),
        k = LT[rc.int(LT.length)];
      M.caches.push([x, z, yaw, k, k === 'info' || k === 'ammo' ? 1 : 1 + rc.int(2)]);
    };
    for (const rm of M.rooms) {
      cache(rm.x0 + 0.9, rm.z0 + 0.9);
      cache(rm.x1 - 0.9, rm.z1 - 0.9);
    }
    for (let i = 0; i < 4; i++) cache(rc.range(-HW + 5, HW - 5), rc.range(-HH + 8, HH - 6));
  }
  // nav grid: blocked cells near statics (axis-aligned bounds, inflated)
  for (const s of M.statics) {
    if (s[5] === -1) continue; // overhead beam
    const inf = 0.3;
    // block the cells whose centers fall inside the inflated footprint
    const x0 = Math.ceil(s[0] - s[2] - inf + HW - 0.5),
      x1 = Math.floor(s[0] + s[2] + inf + HW - 0.5),
      z0 = Math.ceil(s[1] - s[3] - inf + HH - 0.5),
      z1 = Math.floor(s[1] + s[3] + inf + HH - 0.5);
    for (let z = z0; z <= z1; z++)
      for (let x = x0; x <= x1; x++) if (x >= 0 && z >= 0 && x < MAPW && z < MAPH) M.nav[z * MAPW + x] = 1;
  }
  for (let x = 0; x < MAPW; x++) {
    M.nav[x] = 1;
    M.nav[(MAPH - 1) * MAPW + x] = 1;
  }
  for (let z = 0; z < MAPH; z++) {
    M.nav[z * MAPW] = 1;
    M.nav[z * MAPW + MAPW - 1] = 1;
  }
  return { w, M, ents, rng };
}

// ---- nav: BFS distance field, path, straight-line check ----
function cellOf(x, z) {
  let cx = Math.floor(x + HW),
    cz = Math.floor(z + HH);
  cx = cx < 0 ? 0 : cx >= MAPW ? MAPW - 1 : cx;
  cz = cz < 0 ? 0 : cz >= MAPH ? MAPH - 1 : cz;
  return cz * MAPW + cx;
}
function cellXZ(c) {
  return [(c % MAPW) - HW + 0.5, Math.floor(c / MAPW) - HH + 0.5];
}
function nearestFree(M, c) {
  if (!M.nav[c]) return c;
  for (let r = 1; r < 6; r++)
    for (let dz = -r; dz <= r; dz++)
      for (let dx = -r; dx <= r; dx++) {
        const x = (c % MAPW) + dx,
          z = Math.floor(c / MAPW) + dz;
        if (x < 0 || z < 0 || x >= MAPW || z >= MAPH) continue;
        const k = z * MAPW + x;
        if (!M.nav[k]) return k;
      }
  return c;
}
function bfs(M, from, to) {
  // returns array of cells from 'from' to 'to' or null
  const N = MAPW * MAPH;
  const prev = new Int32Array(N).fill(-1);
  const q = new Int32Array(N);
  from = nearestFree(M, from);
  to = nearestFree(M, to);
  let h = 0,
    t = 0;
  q[t++] = from;
  prev[from] = from;
  while (h < t) {
    const c = q[h++];
    if (c === to) break;
    const x = c % MAPW,
      z = (c / MAPW) | 0;
    for (let k = 0; k < 8; k++) {
      const dx = [1, -1, 0, 0, 1, 1, -1, -1][k],
        dz = [0, 0, 1, -1, 1, -1, 1, -1][k];
      const nx = x + dx,
        nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= MAPW || nz >= MAPH) continue;
      const n = nz * MAPW + nx;
      if (M.nav[n] || prev[n] >= 0) continue;
      if (k >= 4 && (M.nav[z * MAPW + nx] || M.nav[nz * MAPW + x])) continue;
      prev[n] = c;
      q[t++] = n;
    }
  }
  if (prev[to] < 0) return null;
  const path = [];
  let c = to;
  while (c !== from) {
    path.push(c);
    c = prev[c];
  }
  path.push(from);
  path.reverse();
  return path;
}
function lineFree(M, x0, z0, x1, z1) {
  const dx = x1 - x0,
    dz = z1 - z0;
  const len = Math.sqrt(dx * dx + dz * dz);
  const n = Math.ceil(len * 3) + 1;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    if (M.nav[cellOf(x0 + dx * t, z0 + dz * t)]) return false;
  }
  return true;
}
// furthest point along the nav path toward (tx,tz) within maxD with a straight free line
function stepToward(M, x, z, tx, tz, maxD) {
  const path = bfs(M, cellOf(x, z), cellOf(tx, tz));
  if (!path) return null;
  let best = null;
  for (let i = path.length - 1; i >= 1; i--) {
    let [cx, cz] = cellXZ(path[i]);
    if (i === path.length - 1 && lineFree(M, cx, cz, tx, tz)) {
      cx = tx;
      cz = tz;
    }
    const dx = cx - x,
      dz = cz - z,
      d = Math.sqrt(dx * dx + dz * dz);
    if (d <= maxD && lineFree(M, x, z, cx, cz)) {
      best = [cx, cz, d];
      break;
    }
  }
  if (!best) {
    // clamp first segment
    const [cx, cz] = cellXZ(path[Math.min(1, path.length - 1)]);
    const dx = cx - x,
      dz = cz - z,
      d = Math.sqrt(dx * dx + dz * dz) || 1;
    const s = Math.min(maxD, d);
    best = [x + (dx / d) * s, z + (dz / d) * s, s];
  }
  return best;
}
