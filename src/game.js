// ===== game.js : rules, map, enemies, turns. No DOM. Deterministic (no Math.random, no trig). =====
(function (G) {
  'use strict';
  const C = G.core,
    World = C.World,
    RNG = C.RNG,
    S = C.S,
    NI = C.NI,
    O = C.O,
    IO = C.IO,
    FL = C.FLAG;
  const DT = C.DT;

  // ---- kinds (stored in the body's kind slot) ----
  const K = {
    GROUND: 1,
    WALL: 2,
    CRATE: 3,
    HOLLOW: 4,
    DRUM: 5,
    OP: 6,
    GUARD: 7,
    PLATE: 8,
    DEAD: 9,
    HAULER: 10,
    PRISONER: 11,
    DART: 12,
    SHOT: 13,
    DECOY: 14,
    CHARGE: 15,
    TAPE: 16,
    MAST: 17,
    CONT: 18,
    GANTRY: 19,
    ROCK: 20,
    FENCE: 21,
    HPLATE: 22,
    ESHOT: 23,
    BOX: 24,
    GHEAD: 25,
    GARM: 26,
    GLEG: 27,
    MECH: 28,
    MLINK: 29,
    MFOOT: 30,
    SHELL: 31,
    CACHE: 32,
    GUN: 33,
  };
  // ---- entity states ----
  const ST = {
    CALM: 0,
    SUSP: 1,
    ALERT: 2,
    SEARCH: 3,
    STUN: 4,
    DOWN: 5,
    GONE: 6,
    DORMANT: 7,
    HUNT: 8,
    BOUND: 9,
    FREE: 10,
    OK: 11,
    HELD: 12,
  };
  const STN = [
    'calm',
    'suspicious',
    'alert',
    'search',
    'stunned',
    'down',
    'gone',
    'dormant',
    'hunting',
    'bound',
    'free',
    'ok',
    'held',
  ];
  const VERB = {
    MOVE: 0,
    DART: 1,
    SHOVE: 2,
    DECOY: 3,
    HEAVY: 4,
    CHARGE: 5,
    DRAG: 6,
    HIDE: 7,
    FREE: 8,
    BOX: 9,
    RIFLE: 10,
    GRAB: 11,
    HOLDUP: 12,
    CHOKE: 13,
    TALK: 14,
    TAG: 15,
    WATCH: 16,
    SYNC: 17,
    SEARCH: 18,
    MED: 19,
    LEAVE: 20,
    W1: 21,
    W2: 22,
    BOTTLE: 23,
    BRICK: 24,
    PETROL: 25,
    FLARE: 26,
    PIPEB: 27,
    LOOT: 28,
    PRY: 29,
    LIFT: 30,
    GREN: 31,
    BAND: 32,
  };
  const VERBN = [
    'Move',
    'Dart',
    'Shove',
    'Decoy',
    'Heavy',
    'Charge',
    'Drag',
    'Hide',
    'Free',
    'Box',
    'Rifle',
    'Grab',
    'Hold up',
    'Choke',
    'Question',
    'Tag',
    'Overwatch',
    'Sync',
    'Search',
    'Medicine',
    'Leave',
    'Weapon 1',
    'Weapon 2',
    'Bottle',
    'Brick',
    'Petrol bomb',
    'Flare',
    'Pipe bomb',
    'Loot',
    'Pry',
    'Lift',
    'Grenade',
    'Bandage',
  ];
  // action-point costs; three points per turn. Drag, hide and free are guesses.
  const COST = [1, 1, 1, 1, 2, 2, 2, 1, 1, 1, 2, 1, 1, 2, 1, 0, 2, 2, 1, 1, 0, 1, 1, 1, 1, 1, 1, 2, 1, 2, 2, 1, 1];
  // the supply run. All guesses: a pack holds 6, the first 3 are free, each one above that takes a tenth off the dash and adds a metre to the sound of a step
  const PACK = { cap: 6, free: 3, slow: 0.1, searchNoise: 4, want: 6 };
  const LOOTN = { food: 'Food', med: 'Medicine', fuel: 'Fuel', info: 'Papers', ammo: 'Ammunition' };
  // close moves, teamwork and radio check-ins: distances in metres, lengths in turns. All guesses.
  const CLOSE = {
    grab: 1.6,
    grabKeep: 1.8,
    grabTurns: 2,
    hold: 5,
    holdKeep: 6.5,
    holdTurns: 3,
    choke: 1.6,
    chokeStun: 6,
    talk: 6,
    tag: 30,
    watch: 40,
    checkEvery: 4,
    behind: -0.3,
  };
  const PARTN = ['', 'Head', 'Torso', 'Right arm', 'Right leg', 'Left arm', 'Left leg']; // 3 and 4 are the right side (the gun arm), 5 and 6 the left; a limb that is gone sends the shot to the other one
  // the sniper's rifle is quiet, not silent: a fresh suppressor is heard RIFLE.n0 metres away, and every shot through it adds RIFLE.wear metres, up to RIFLE.max
  const RIFLE = { n0: 5, wear: 3, max: 26, mass: 1.2, speed: 90, rounds: 6 };
  function rifleNoise(s) {
    const r = RIFLE.n0 + RIFLE.wear * (s.wear | 0);
    return r > RIFLE.max ? RIFLE.max : r;
  }
  const AP_MAX = 3;
  // stances: stand, crouch, prone. Half extents of the body, dash range factor, the share of a guard's sight range
  // at which Moth can be seen, how fast suspicion builds, and the distance of instant detection. All guesses.
  const STANCE = { STAND: 0, CROUCH: 1, PRONE: 2 },
    STANCEN = ['Stand', 'Crouch', 'Prone'];
  const STN_H = [
      [0.26, 0.85, 0.2],
      [0.28, 0.55, 0.26],
      [0.28, 0.22, 0.6],
    ],
    STN_DASH = [1, 0.67, 0.34],
    STN_SEE = [1, 0.8, 0.55],
    STN_GAIN = [1, 0.6, 0.3],
    STN_NEAR = [4, 3, 2],
    STEP_NOISE = 5;
  const MAPW = 52,
    MAPH = 64,
    HW = MAPW / 2,
    HH = MAPH / 2,
    YARD = 40; // the yard's side in metres: 20 until version 67, now a larger map made from the seed
  const INV_SQRT2 = 0.7071067811865476;

  // thresholds (impulse in newton-seconds); design choices, see the guess list
  const T = {
    guardStun: 2.0,
    guardKill: 230,
    heavyKill: 260,
    deadKill: 140,
    opStun: 30,
    opKill: 70,
    opHard: 100,
    opCrush: 200,
    prisKill: 70,
    boxPop: 6,
    plateShare: 0.3,
    drumTrig: 25,
    haulerCore: 600,
    shellR: 2.2,
    shellKv: 2.4,
    mechArc: 0.85,
    mechSee: 18,
    mechNear: 30,
    headKill: 60,
    limbTear: 60,
    blastTear: 8,
    tear: 110,
    limbBreak: 30,
    knock: 55,
    wound: 18,
    gKill: 150, // weapon hits: tear a limb off, break it, knock a body down, wound, kill a living body through the chest (guesses)
    // a hard hit to the head kills; a hard hit to a limb tears it off (guesses)
    noiseK: 1.1,
    noiseMax: 40,
  };
  const UPG = [
    { id: 'dash', name: 'Longer dash', d: [0.15, 0.25], txt: (v) => '+' + Math.round(v * 100) + '% dash range' },
    { id: 'mass', name: 'Heavier frame', d: [15, 25], txt: (v) => '+' + v + ' kg body mass' },
    { id: 'dartv', name: 'Faster darts', d: [0.12, 0.2], txt: (v) => '+' + Math.round(v * 100) + '% dart speed' },
    { id: 'darts', name: 'Dart pouch', d: [3, 5], txt: (v) => '+' + v + ' darts' },
    { id: 'blast', name: 'Bigger charges', d: [0.2, 0.35], txt: (v) => '+' + Math.round(v * 100) + '% blast radius' },
    {
      id: 'heavym',
      name: 'Heavier rounds',
      d: [0.25, 0.4],
      txt: (v) => '+' + Math.round(v * 100) + '% heavy round mass',
    },
    { id: 'shove', name: 'Stronger shove', d: [0.25, 0.4], txt: (v) => '+' + Math.round(v * 100) + '% shove impulse' },
    { id: 'decoy', name: 'Louder decoys', d: [0.3, 0.5], txt: (v) => '+' + Math.round(v * 100) + '% decoy noise' },
    {
      id: 'preview',
      name: 'Longer preview',
      d: [1, 2],
      txt: (v) => 'preview shows ' + v + ' more impact' + (v > 1 ? 's' : ''),
    },
    { id: 'grip', name: 'Grip soles', d: [0.1, 0.2], txt: (v) => '+' + v + ' friction (shorter slides)' },
    { id: 'charges', name: 'Spare charge', d: [1, 2], txt: (v) => '+' + v + ' charge' + (v > 1 ? 's' : '') },
    { id: 'heavies', name: 'Heavy rounds', d: [2, 3], txt: (v) => '+' + v + ' heavy rounds' },
  ];

  // ---- yaw quaternion from a direction, no trig: half-angle identities ----
  function yawQ(dx, dz) {
    const l = Math.sqrt(dx * dx + dz * dz);
    if (l < 1e-9) return [1, 0, 0, 0];
    const c = dz / l,
      s = dx / l; // rotation about y mapping +z to (dx,dz)
    let hw = Math.sqrt((1 + c) / 2),
      hy = Math.sqrt((1 - c) / 2);
    if (s < 0) hy = -hy;
    if (hw < 1e-9) return [0, 0, 1, 0];
    return [hw, 0, hy, 0];
  }
  function faceBody(w, b, dx, dz) {
    const q = yawQ(dx, dz),
      o = b * S;
    w.F[o + O.QW] = q[0];
    w.F[o + O.QX] = 0;
    w.F[o + O.QY] = q[2];
    w.F[o + O.QZ] = 0;
  }
  // turn a body toward a direction no faster than rate radians a second: a person turns, he does not snap round
  function turnBody(w, b, dx, dz, rate) {
    const f = fwdOf(w, b),
      y0 = Math.atan2(f[0], f[2]);
    let d = Math.atan2(dx, dz) - y0;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    const m = rate * DT,
      y = y0 + Math.max(-m, Math.min(m, d));
    faceBody(w, b, Math.sin(y), Math.cos(y));
  }
  function fwdOf(w, b) {
    // local +z in world
    const o = b * S,
      F = w.F;
    const qw = F[o + O.QW],
      qx = F[o + O.QX],
      qy = F[o + O.QY],
      qz = F[o + O.QZ];
    return [2 * (qx * qz + qw * qy), 2 * (qy * qz - qw * qx), 1 - 2 * (qx * qx + qy * qy)];
  }
  const px = (g, b) => g.w.F[b * S + O.PX],
    py = (g, b) => g.w.F[b * S + O.PY],
    pz = (g, b) => g.w.F[b * S + O.PZ];

  // =============================== MAP =================================
  function buildMap(seed, yard) {
    const rng = new RNG(seed ^ 0x5eed1234);
    const w = new World(
      yard ? 2400 : 720,
      352,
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
    w.addBox(0, -1, 0, HW, 1, HH, 0, { kind: K.GROUND, friction: 0.8, noSight: false });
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
      M.start = [Math.round(rng.range(-R + 6, R - 6) * 10) / 10, -R + 3];
      M.lz = [];
      M.gates = [];
      M.caches = [];
      M.blocks = [];
      wall(0, -R - 0.25, R + 0.5, 0.25, 1.1);
      wall(0, R + 0.25, R + 0.5, 0.25, 1.1);
      wall(-R - 0.25, 0, 0.25, R, 1.1);
      wall(R + 0.25, 0, 0.25, R, 1.1);
      for (let z = 0; z < MAPH; z++)
        for (let x = 0; x < MAPW; x++) {
          const cx = x - HW + 0.5,
            cz = z - HH + 0.5;
          if (Math.abs(cx) > R - 0.4 || Math.abs(cz) > R - 0.4) M.nav[z * MAPW + x] = 1;
        }
      M.lay = yardLayout(M, rng, R);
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

  // =============================== GAME =================================
  function newGame(seed, opts) {
    // opts.groups: how many groups of walking dead (4 unless a test asks for a bare yard)
    seed = seed >>> 0;
    const garrison = !!(opts && opts.garrison),
      nGroups = garrison ? 0 : opts && opts.groups !== undefined ? opts.groups : 4; // opts.garrison: the old full guard force and a bare yard, for tests of the holdouts' own rules
    const yard = !!(opts && opts.yard);
    const { w, M, ents, rng } = buildMap(seed, yard);
    const g = { w, M, s: null, pw: null };
    const s = {
      seed,
      turn: 1,
      ap: AP_MAX,
      phase: 'player',
      ents,
      log: [],
      over: null,
      alerts: 0,
      kills: 0,
      stuns: 0,
      cleanSince: true,
      up: {
        dash: 0,
        mass: 0,
        dartv: 0,
        darts: 0,
        blast: 0,
        heavym: 0,
        shove: 0,
        decoy: 0,
        preview: 0,
        grip: 0,
        charges: 0,
        heavies: 0,
      },
      ammo: { dart: 8, heavy: 4, decoy: 3, charge: 2, rifle: RIFLE.rounds },
      objectives: { varga: 0, tapes: 0, mast: 0, hauler: 0, recruits: 0 },
      loot: { food: 0, med: 0, fuel: 0, info: 0 },
      pick: null,
      reinf: -1,
      radio: [],
      noise: [],
      sightLog: [],
      res: null,
      opIdx: -1,
      ops: [],
      sel: 0,
      aps: [AP_MAX, AP_MAX],
      sfree: [true, true],
      wear: 0,
      peace: 0,
      reserve: 0,
      barks: [],
      barkN: 0,
      checkIn: CLOSE.checkEvery,
      codeIns: 0,
      talks: 0,
      watch: 0,
      tagged: 0,
      nG: 0,
      rngUp: (seed ^ 0xa11ce) >>> 0,
      rngFx: (seed ^ 0xb00b5) >>> 0,
      old: opts && (opts.old || opts.garrison) ? 1 : 0,
      sure: opts && opts.sure ? 1 : 0,
      roll: (seed ^ 0x51ab1e) >>> 0 || 1,
      kit: {
        ready: [
          { id: 'r22', dur: 0, wear: 0 },
          { id: 'knife', dur: WPN.knife.dur, wear: 0 },
        ],
        pack: [],
        ammo: { bolt: 0, a22: 8, a38: 0, shell: 0, rf: 0 },
        thr: { bottle: 2, brick: 0, petrol: 0, flare: 1, pipeb: 0 },
        tools: {},
      },
      fires: [],
      stanceFree: true,
      ndone: 0,
      fired: 0,
      exposure: 0,
      steps: 0,
      maxResSteps: 0,
      capHits: 0,
    };
    g.s = s;
    const ent = (o) => {
      o.id = s.ents.length;
      s.ents.push(o);
      return o;
    };
    // operative
    if (s.old) {
      const op = spawnOp(g, M.start[0], M.start[1]);
      op.cls = 'moth';
      op.name = 'Moth';
      const sn = spawnOp(g, M.start[0] + 0.9, M.start[1] + 0.3);
      sn.cls = 'sniper';
      sn.name = 'Rook';
      s.ops = [op.id, sn.id];
      s.opIdx = op.id;
    } else {
      const sn = spawnOp(g, M.start[0], M.start[1]);
      sn.cls = 'sniper';
      sn.name = 'Rook';
      s.ops = [sn.id];
      s.opIdx = sn.id;
      s.aps = [AP_MAX];
      s.sfree = [true];
    } // Rook goes alone; Moth is the second voice at camp
    // prisoner
    if (M.spawns.prisoner) {
      const [x, z] = M.spawns.prisoner;
      const b = w.addBox(x, 0.8, z, 0.24, 0.8, 0.2, 60, {
        kind: K.PRISONER,
        lockTilt: true,
        friction: 0.8,
        group: 900,
      });
      const e = ent({ t: 'prisoner', b, st: ST.BOUND, parts: [b] });
      w.I[b * NI + IO.OW] = e.id;
      s.vargaIdx = e.id;
    }
    if (!yard) {
      // guards: posts and patrols
      let gid = 0;
      const addGuard = (x, z, heavy, route) => {
        const e = spawnGuard(g, x, z, heavy, 100 + gid++);
        e.route = route || null;
        e.wi = 0;
        return e;
      };
      const rngG = rng;
      const freeOut = () => {
        // random outdoor free cell within compound lanes
        for (let k = 0; k < 200; k++) {
          const x = rngG.range(-19, 19),
            z = rngG.range(-13, 21);
          const c = cellOf(x, z);
          if (!M.nav[c] && !M.indoor[c]) return cellXZ(c);
        }
        return [0, 0];
      };
      for (const key of garrison ? ['post1', 'post2', 'post3'] : ['post1', 'post2'])
        if (M.spawns[key]) {
          const [x, z] = M.spawns[key];
          const c = cellXZ(nearestFree(M, cellOf(x, z)));
          addGuard(c[0], c[1], key === 'post1', null);
        }
      const nPatrol = garrison ? 6 : 1; // the holdouts are few now: two at posts, one on patrol, one at the gate
      for (let i = 0; i < nPatrol; i++) {
        const route = [];
        const nw = 3 + rngG.int(2);
        for (let k = 0; k < nw; k++) route.push(freeOut());
        // ensure route waypoints are mutually reachable
        let ok = true;
        for (let k = 0; k < route.length; k++) {
          const a = route[k],
            b2 = route[(k + 1) % route.length];
          if (!bfs(M, cellOf(a[0], a[1]), cellOf(b2[0], b2[1]))) ok = false;
        }
        if (!ok) {
          i--;
          continue;
        }
        addGuard(route[0][0], route[0][1], i >= 4, route);
      }
      // outer sentry near the south gate (visible early)
      {
        const c = cellXZ(nearestFree(M, cellOf(M.gates[0][0] + 2, M.gates[0][1] + 2)));
        addGuard(c[0], c[1], false, [
          [c[0], c[1]],
          [c[0] - 6, c[1] + 1],
          [c[0] + 6, c[1] + 1],
        ]);
      }
      // the dead, dormant in the freezer
      if (M.spawns.dead) for (const [x, z] of M.spawns.dead) spawnDead(g, x, z, ST.DORMANT);
      // and the dead that walk the yard: four loose groups of three, away from the start and from the holdouts
      {
        const hum = s.ents
          .filter((e) => e.t === 'guard' || e.t === 'heavy')
          .map((e) => [w.F[e.b * S], w.F[e.b * S + 2]]);
        for (let gi = 0; gi < nGroups; gi++) {
          let a = null;
          for (let k = 0; k < 60 && !a; k++) {
            const c = freeOut();
            if ((c[0] - M.start[0]) ** 2 + (c[1] - M.start[1]) ** 2 < 13 * 13) continue;
            if (hum.some((h) => (h[0] - c[0]) ** 2 + (h[1] - c[1]) ** 2 < 8 * 8)) continue;
            a = c;
          }
          if (!a) a = freeOut();
          for (let i = 0; i < 3; i++) {
            const c = cellXZ(nearestFree(M, cellOf(a[0] + [0, 1.6, -1.2][i], a[1] + [0, 0.8, 1.5][i])));
            const d = spawnDead(g, c[0], c[1], ST.HUNT);
            d.home = [a[0], a[1]];
          }
        }
      }
    }
    if (yard) {
      const d = spawnZ(g, M.lay.z[0][0], M.lay.z[0][1], M.lay.z[0][2], 1);
      s.nearDead = d.id;
      s.yard = 1;
      /* two more (version 62), further off and to either side so they come at him at different times: the first clear spot from a list, clear meaning no wall, prop or other body within 1.2 m and inside the yard's walls. The spots are my choice. */
      {
        for (const [x2, z2, y2] of M.lay.z.slice(1, 1 + ZD.more)) spawnZ(g, x2, z2, y2, 1);
        zSettle(g);
        if (!G.game || !G.game._noFreeze) for (const ze of zEnts(g)) zFreeze(g, ze, true);
      }
      s.wind0 = windSeed(seed);
      buildGun(g, op(g));
    } // the one zombie, 8.5 m in front of Rook, facing him
    // one of the dead stands close to the start: 8 to 10 m on foot, two moves for Rook, with a clear line to it where the ground allows
    if (!yard && !s.old && nGroups > 0) {
      let best = null,
        bs = 1e9;
      const sc = cellOf(M.start[0], M.start[1]);
      for (let dz = -10; dz <= 10; dz++)
        for (let dx = -10; dx <= 10; dx++) {
          const d = Math.sqrt(dx * dx + dz * dz);
          if (d < 7.5 || d > 9.5) continue;
          const x = M.start[0] + dx,
            z = M.start[1] + dz,
            c = cellOf(x, z);
          if (M.nav[c] || Math.abs(x) > HW - 2 || Math.abs(z) > HH - 2) continue;
          const p = bfs(M, sc, c);
          if (!p) continue;
          let len = 0;
          for (let i = 1; i < p.length; i++)
            len += p[i] % MAPW !== p[i - 1] % MAPW && ((p[i] / MAPW) | 0) !== ((p[i - 1] / MAPW) | 0) ? 1.4142 : 1;
          if (len > 10.5) continue;
          const sc2 =
            Math.abs(d - 8.5) +
            (lineFree(M, M.start[0], M.start[1], x, z) ? 0 : 5) +
            (dz > 0 ? 0 : 2) +
            Math.abs(dx) * 0.4;
          if (sc2 < bs) {
            bs = sc2;
            best = cellXZ(c);
          }
        }
      if (best) {
        const d = spawnZ(g, best[0], best[1], C.fm.atan2(M.start[0] - best[0], M.start[1] - best[1]));
        s.nearDead = d.id;
      }
    }
    // the machine
    if (M.spawns.hauler) {
      const L = M.spawns.haulerLoop;
      spawnMech(g, M.spawns.hauler[0], M.spawns.hauler[1], C.fm.atan2(L[1][0] - L[0][0], L[1][1] - L[0][1]));
    }
    for (const c of M.caches) {
      const b = w.addBox(c[0], 0.36, c[1], 0.42, 0.36, 0.3, 45, {
        kind: K.CACHE,
        friction: 0.7,
        restitution: 0,
        q: yawQ(c[2], 1),
      });
      ent({ t: 'cache', b, st: ST.OK, loot: c[3], n: c[4] });
    }
    if (yard) {
      yardItems(g, ent);
      s.kit.thr.brick = 2;
      s.kit.ammo.a556 = 90;
      s.kit.pack.push(s.kit.ready[1]);
      s.kit.ready[1] = { id: 'ar', dur: 0, wear: 0 };
      s.kit.thr.gren = 3;
      s.kit.ready[0] = { id: 'p45', dur: 0, wear: 0 };
      s.kit.ammo.a45 = 21;
      s.kit.ammo.a22 = 0;
    } /* the yard: a .45 pistol (three magazines of 7) and an assault rifle ready (the .22 rifle is no longer in his starting kit; it stays in the game), the knife in his pack, three magazines of 30, three grenades */ // two bricks to throw
    if (!s.old) {
      // what everyone carries. Its own random stream, so nothing else on the map shifts.
      const rk = new RNG((seed ^ 0xdead1) >>> 0);
      let hi = 0;
      const HK = [
        ['shot', 'shell', 3, 'pipe', { med: 1 }],
        ['hunt', 'rf', 4, 'knife', { food: 1 }],
        ['rev', 'a38', 5, 'pipe', { fuel: 1 }],
        ['rev', 'a38', 4, 'hatchet', { food: 1 }],
      ];
      for (const e of s.ents) {
        if (e.t === 'guard' || e.t === 'heavy') {
          const h = HK[e.t === 'heavy' ? 0 : 1 + (hi++ % 3)];
          e.kit = { gun: h[0], at: h[1], rounds: h[2], melee: h[3], ammo: {}, thr: {}, items: Object.assign({}, h[4]) };
          e.sk = Object.assign({}, HOLD_SK[HK.indexOf(h)]);
        } else if (e.t === 'dead') {
          const r = rk.int(8); // what it had in life
          e.kit = { gun: null, at: null, rounds: 0, melee: null, ammo: {}, thr: {}, items: {} };
          e.life = ['nobody', 'nobody', 'medic', 'guard', 'worker', 'hunter', 'cook', 'driver'][r];
          if (r === 2) e.kit.items.med = 1;
          else if (r === 3) {
            e.kit.gun = 'rev';
            e.kit.at = 'a38';
            e.kit.rounds = 2 + rk.int(2);
          } else if (r === 4) {
            e.kit.melee = rk.int(2) ? 'pipe' : 'hatchet';
          } else if (r === 5) {
            if (rk.int(3) === 0) e.kit.gun = 'xbow';
            e.kit.ammo.bolt = 2 + rk.int(2);
          } else if (r === 6) {
            e.kit.items.food = 1;
            e.kit.thr.bottle = 1;
          } else if (r === 7) {
            e.kit.items.fuel = 1;
            e.kit.thr[rk.int(2) ? 'petrol' : 'flare'] = 1;
          }
        }
      }
    }
    // settle the world: run until asleep so the first frame is at rest
    for (let i = 0; i < 400; i++) if (w.step() === 0 && i > 5) break;
    w.stepCount = 0;
    if (yard)
      for (let j = 0; j < w.nj; j++)
        w.JF[j * 12 + 10] =
          -30; /* the yard's welds and latches were made before the count was set back: mark them old enough to break */
    if (yard)
      radio(
        g,
        'HALDEN',
        'One yard, one of them, and you. It has your scent and it will keep coming with whatever it has left.',
      );
    else {
      radio(
        g,
        'HALDEN',
        'Camp needs food, medicine and fuel, and anything that says where more is. Search the station and carry it out.' +
          (s.old ? '' : ' Everyone in there carries something. Take what you can use.'),
      );
      if (s.nearDead !== undefined)
        radio(
          g,
          'HALDEN',
          'One of them is standing close to you, a big one, slow on its feet. It has your scent and it will not stop coming.',
        );
      radio(
        g,
        'HALDEN',
        'The dead walk the yard and follow sound. A few holdouts still keep the place. Leave from a green zone when the packs are full.',
      );
    }
    planEnemies(g);
    barkScan(g);
    s.res = null;
    return g;
  }
  function radio(g, who, txt) {
    if (who === 'HALDEN' && !g.s.old) who = 'MOTH';
    g.s.radio.push({ t: g.s.turn, who, txt });
    if (g.s.radio.length > 40) g.s.radio.shift();
  }
  function spawnOp(g, x, z) {
    const s = g.s,
      w = g.w;
    const b = w.addBox(x, 0.86, z, 0.26, 0.85, 0.2, 75 + s.up.mass, {
      kind: K.OP,
      lockTilt: true,
      friction: 0.8 + s.up.grip,
      restitution: 0,
      group: 1,
      angDamp: 4,
    });
    const e = {
      t: 'op',
      b,
      st: ST.OK,
      sk: Object.assign({}, ROOK_SK),
      stun: 0,
      sick: -1,
      hidden: -1,
      hp: 3,
      hurtAt: -100,
      stance: 0,
      load: 0,
      parts: [b],
      id: s.ents.length,
    };
    s.ents.push(e);
    w.I[b * NI + IO.OW] = e.id;
    return e;
  }
  // ---- jointed figures: a torso that stays upright, with a head, two arms and two legs on motor hinges ----
  // roles: 0 head, 1 left arm, 2 right arm (the rifle arm), 3 left leg, 4 right leg. Sizes, masses and joint ratings are guesses.
  const RIG_Y = 1.19,
    RIG_EYE = 0.45;
  const RIG_P = [
    [0, 0.46, 0.12, 0.13, 0.13, 5, K.GHEAD],
    [0.34, -0.01, 0.07, 0.3, 0.08, 4, K.GARM],
    [-0.34, -0.01, 0.07, 0.3, 0.08, 4, K.GARM],
    [0.14, -0.745, 0.11, 0.44, 0.12, 11, K.GLEG],
    [-0.14, -0.745, 0.11, 0.44, 0.12, 11, K.GLEG],
  ];
  const RIG_H = [
    [0, 0.32, 300, 30, -0.6, 0.6, 4000],
    [0.34, 0.25, 60, 8, -2.6, 1.0, 6000],
    [-0.34, 0.25, 60, 8, -2.6, 1.0, 6000],
    [0.14, -0.31, 6000, 500, -1.4, 1.0, 9000],
    [-0.14, -0.31, 6000, 500, -1.4, 1.0, 9000],
  ]; // lx, ly, stiffness, damping, lo, hi, tear force
  function buildRig(g, e, x, z, grp, kind, torsoMass) {
    const w = g.w;
    const b = w.addBox(x, RIG_Y, z, 0.26, 0.31, 0.16, torsoMass, {
      kind,
      lockTilt: true,
      friction: 0.75,
      restitution: 0,
      group: grp,
      angDamp: 4,
    });
    e.b = b;
    e.parts = [b];
    e.plates = [];
    e.pl = [];
    e.rig = { p: [], h: [] };
    e.limp = [0, 0, 0, 0, 0];
    e.noGun = 0;
    e.grp = grp;
    w.I[b * NI + IO.OW] = e.id;
    for (let i = 0; i < 5; i++) {
      const P = RIG_P[i],
        H = RIG_H[i];
      const pb = w.addBox(x + P[0], RIG_Y + P[1], z, P[2], P[3], P[4], P[5], {
        kind: P[6],
        group: grp,
        friction: i >= 3 ? 0.75 : 0.6,
        restitution: 0,
        angDamp: 2,
      });
      w.I[pb * NI + IO.OW] = e.id;
      e.parts.push(pb);
      e.rig.p.push(pb);
      e.rig.h.push(
        w.hinge(b, pb, x + H[0], RIG_Y + H[1], z, 1, 0, 0, { kp: H[2], kd: H[3], lo: H[4], hi: H[5], breakF: H[6] }),
      );
    }
    return b;
  }
  function rigPlate(g, e, role, lx, ly, lz, hx, hy, hz, m, brk) {
    // a plate welded to the torso (role -1) or to a limb
    const w = g.w,
      par = role < 0 ? e.b : e.rig.p[role],
      o = par * S;
    const p = w.addBox(w.F[o + O.PX] + lx, w.F[o + O.PY] + ly, w.F[o + O.PZ] + lz, hx, hy, hz, m, {
      kind: K.PLATE,
      group: e.grp,
      friction: 0.5,
      angDamp: 1.5,
    });
    w.weld(par, p, brk);
    w.I[p * NI + IO.OW] = e.id;
    e.plates.push(p);
    e.parts.push(p);
    e.pl.push([p, role, lx, ly, lz]);
  }
  // stand the figure at x,z facing dx,dz: every part still attached goes to its place. Torn parts stay where they lie.
  function poseEnt(w, e, x, z, dx, dz) {
    if (!e.rig) {
      faceBody(w, e.b, dx, dz);
      return;
    }
    const q = yawQ(dx, dz),
      l = Math.sqrt(dx * dx + dz * dz) || 1,
      c = dz / l,
      sn = dx / l,
      F = w.F;
    const put = (b, lx, ly, lz) => {
      const o = b * S;
      F[o + O.QW] = q[0];
      F[o + O.QX] = 0;
      F[o + O.QY] = q[2];
      F[o + O.QZ] = 0;
      for (let k = 7; k <= 12; k++) F[o + k] = 0;
      w.setPos(b, x + lx * c + lz * sn, RIG_Y + 0.002 + ly, z - lx * sn + lz * c);
    };
    put(e.b, 0, 0, 0);
    for (let i = 0; i < 5; i++) if (w.hingeAlive(e.rig.h[i])) put(e.rig.p[i], RIG_P[i][0], RIG_P[i][1], 0);
    for (const P of e.pl) {
      const role = P[1],
        par = role < 0 ? e.b : e.rig.p[role];
      if ((role < 0 || w.hingeAlive(e.rig.h[role])) && w.jointedTo(par, P[0]))
        put(P[0], (role < 0 ? 0 : RIG_P[role][0]) + P[2], (role < 0 ? 0 : RIG_P[role][1]) + P[3], P[4]);
    }
  }
  function faceEnt(w, e, dx, dz) {
    if (e.rig) poseEnt(w, e, w.F[e.b * S + O.PX], w.F[e.b * S + O.PZ], dx, dz);
    else faceBody(w, e.b, dx, dz);
  }
  // start a slide: every attached part gets the same velocity
  function launchEnt(w, e, vx, vy, vz, movers) {
    w.wakeIsland(e.b);
    w.setVel(e.b, vx, vy, vz);
    if (movers) movers.push(e.b);
    if (!e.rig) return;
    for (let i = 0; i < 5; i++)
      if (w.hingeAlive(e.rig.h[i])) {
        w.setVel(e.rig.p[i], vx, vy, vz);
        if (movers) movers.push(e.rig.p[i]);
      }
    for (const P of e.pl) {
      const role = P[1],
        par = role < 0 ? e.b : e.rig.p[role];
      if ((role < 0 || w.hingeAlive(e.rig.h[role])) && w.jointedTo(par, P[0])) {
        w.setVel(P[0], vx, vy, vz);
        if (movers) movers.push(P[0]);
      }
    }
  }
  // limp: the torso may tip and every joint lets go. Not limp: upright again, joints hold, except limbs that were hit.
  function rigLimp(w, e, limp) {
    w.setLock(e.b, !limp);
    if (!e.rig) return;
    // a body built of rigid boxes would balance on its slack legs. A real one never does: its weight sits ahead of its ankles.
    // So a body going slack gets one small forward lean at the chest (0.35 m/s). Everything after that is the fall itself.
    if (limp && !e.slack) {
      e.slack = 1;
      const f = fwdOf(w, e.b),
        m = w.F[e.b * S + O.MASS] * 0.35;
      w.applyImpulse(e.b, f[0] * m, 0, f[2] * m);
    } else if (!limp) e.slack = 0;
    for (let i = 0; i < 5; i++) {
      w.HF[e.rig.h[i] * C.HS + C.HO.H_BRK] = RIG_H[i][6] * (limp ? 4 : 1);
      if (limp) w.hingeSlack(e.rig.h[i]);
      else w.hingeLimp(e.rig.h[i], e.limp[i] > 0);
    } // a slack body is jointed like a rag doll: every joint turns any way
  }
  function legFactor(e) {
    return e.rig && (e.limp[3] || e.limp[4]) ? 0.5 : 1;
  }
  function tearLimb(g, e, role, cause) {
    const w = g.w;
    if (!e.rig || e.limp[role] === 2) return;
    e.limp[role] = 2;
    w.cutHinge(e.rig.h[role]);
    if (!alive(e)) return;
    if (role === 0) {
      killEnt(g, e, cause);
      return;
    }
    if (e.t === 'dead') {
      if (role >= 3) goCrawl(g, e, 2);
      return;
    } // the dead keep coming, at a crawl without a leg
    if (role === 2) {
      e.noGun = 1;
      hurtSearch(g, e);
    }
    if (role >= 3) {
      stunEnt(g, e, cause, -1);
      e.stun = 99;
    } // a guard without a leg is out of the fight
  }
  function limbHurt(g, e, role) {
    // a dart in a limb: that limb hangs loose
    const w = g.w;
    if (e.limp[role]) return;
    e.limp[role] = 1;
    w.hingeLimp(e.rig.h[role], true);
    w.wakeIsland(e.b);
    if (role === 2) e.noGun = 1;
    if (canAct(e) && e.t !== 'dead') bark(g, e, role >= 3 ? 'Agh! My leg!' : 'Agh! My arm!');
    hurtSearch(g, e);
  }
  function hurtSearch(g, e) {
    // a guard that is hit but still standing looks for the shooter
    const sh = g.s.res && g.s.res.shooter >= 0 ? g.s.ents[g.s.res.shooter] : null,
      o = sh || op(g);
    if (!o || !canAct(e) || e.t === 'dead') return;
    if (e.st !== ST.CALM && e.st !== ST.SUSP) return;
    if (behind(g, e, px(g, o.b), pz(g, o.b))) {
      e.st = ST.SUSP;
      e.inv = [Math.round(px(g, e.b) * 100) / 100, Math.round(pz(g, e.b) * 100) / 100];
      e.susT = 3;
      e.sus = Math.max(e.sus, 50);
    } // hit from behind: it does not know where the shot came from
    else {
      e.st = ST.SEARCH;
      e.lk = [Math.round(px(g, o.b) * 100) / 100, Math.round(pz(g, o.b) * 100) / 100];
      e.lost = 0;
    }
  }
  function spawnGuard(g, x, z, heavy, grp) {
    const s = g.s;
    const e = {
      t: heavy ? 'heavy' : 'guard',
      b: -1,
      st: ST.CALM,
      sus: 0,
      stun: 0,
      sick: -1,
      inv: null,
      lk: null,
      lost: 0,
      susT: 0,
      route: null,
      wi: 0,
      plan: null,
      seen: 0,
      found: [],
      id: s.ents.length,
    };
    s.ents.push(e);
    buildRig(g, e, x, z, grp, K.GUARD, heavy ? 50 : 36);
    e.home = [x, z];
    e.num = ++s.nG;
    const brk = heavy ? 16000 : 9000;
    rigPlate(g, e, -1, 0, 0.0, 0.195, 0.25, 0.27, 0.03, 6, brk);
    if (heavy) {
      rigPlate(g, e, -1, 0, 0.0, -0.195, 0.25, 0.27, 0.03, 6, brk);
      rigPlate(g, e, 0, 0, 0.165, 0, 0.14, 0.03, 0.15, 3, brk);
      rigPlate(g, e, 3, 0.145, 0.12, 0, 0.03, 0.28, 0.11, 4, brk);
      rigPlate(g, e, 4, -0.145, 0.12, 0, 0.03, 0.28, 0.11, 4, brk);
    }
    poseEnt(g.w, e, x, z, ((x * 7.3) % 2) - 1 || 0.3, 1);
    return e;
  }
  function spawnGuardOld(g, x, z, heavy, grp) {
    const s = g.s,
      w = g.w;
    const b = w.addBox(x, 0.91, z, 0.3, 0.9, 0.2, heavy ? 95 : 80, {
      kind: K.GUARD,
      lockTilt: true,
      friction: 0.75,
      restitution: 0,
      group: grp,
      angDamp: 4,
    });
    const e = {
      t: heavy ? 'heavy' : 'guard',
      b,
      st: ST.CALM,
      sus: 0,
      stun: 0,
      sick: -1,
      parts: [b],
      plates: [],
      inv: null,
      lk: null,
      lost: 0,
      susT: 0,
      route: null,
      wi: 0,
      plan: null,
      seen: 0,
      found: [],
      id: s.ents.length,
      grp,
    };
    s.ents.push(e);
    w.I[b * NI + IO.OW] = e.id;
    const plate = (lx, ly, lz, hx, hy, hz, m) => {
      const p = w.addBox(x + lx, 0.91 + ly, z + lz, hx, hy, hz, m, {
        kind: K.PLATE,
        group: grp,
        friction: 0.5,
        angDamp: 1.5,
      });
      w.weld(b, p, heavy ? 16000 : 9000);
      w.I[p * NI + IO.OW] = e.id;
      e.plates.push(p);
      e.parts.push(p);
    };
    plate(0, 0.25, 0.235, 0.27, 0.32, 0.035, 6);
    if (heavy) {
      plate(0, 0.25, -0.235, 0.27, 0.32, 0.035, 6);
      plate(0, 0.95, 0, 0.2, 0.05, 0.17, 3);
      plate(0.335, 0.1, 0, 0.035, 0.45, 0.17, 5);
      plate(-0.335, 0.1, 0, 0.035, 0.45, 0.17, 5);
    }
    // face a random-ish direction from position (deterministic)
    faceBody(w, b, ((x * 7.3) % 2) - 1 || 0.3, 1);
    for (const p of e.plates) {
      /* plates keep their spawn orientation; weld holds relative pose */
    }
    return e;
  }
  function spawnDead(g, x, z, st) {
    const s = g.s,
      w = g.w;
    const e = { t: 'dead', b: -1, st, tgt: -1, goal: null, plan: null, id: s.ents.length };
    s.ents.push(e);
    buildRig(g, e, x, z, 500 + e.id, K.DEAD, 30);
    poseEnt(w, e, x, z, 0.3, 1);
    return e;
  }
  // =============================== THE WALKER =================================
  // The boss is coldsnap's walking machine, run by coldsnap's own code (mech.gen.js) at its own size and its own
  // step of 1/120 s. It appears here at 4/9 size by the scaling rule in coldsnap's mech spec: lengths x s, times and
  // speeds x sqrt(s), masses x s^3. With s = 4/9 the square root is 2/3, so three of its steps fit one game step.
  let MS = 4 / 9,
    MRS = 2 / 3,
    MSUB = 3,
    MS3 = MS * MS * MS,
    MS5 = MS3 * MS * MS,
    MIMP = MS3 * MRS;
  // the same machine at a second size: the dead that walks on machine legs is coldsnap's machine at 1/4 size (1.78 m tall).
  // Lengths x 1/4, times and speeds x 1/2, masses x 1/64, so four of its steps fit one game step. mscale(1) switches the
  // shared conversion numbers to that size for the length of one call, mscale(0) back to the Walker's.
  const ZBODY = {
    kg: 75,
    machineKg: 19960,
    hipX: 0.45,
    footHx: 0.25,
    footHz: 0.52,
    hullHx: 0.7,
    hullHz: 0.5,
    strength: 0.5,
    upper: { tHx: 0.8, tHz: 0.6, aX: 1.0, hHx: 0.32, hHy: 0.46, hHz: 0.4, kZ: 0.51, elbow: 1, aHy: 1.3, aM: 998 },
  }; /* elbow: each arm in two on a real elbow hinge */ /* a person's shape: chest 0.4 m wide and 0.3 m deep (the machine's was 1.02 m by 0.575 m) with the shoulders brought in, hips 0.25 m deep, head 0.16 m wide, 0.23 m tall, 0.2 m deep, the pack close on its back; arms as the machine's at this scale */ // a person's build: 75 kg, feet 0.125 m wide and 0.26 m long, hips 0.225 m apart, joints at half the machine's strength for its weight
  function mscale(z) {
    MS = z ? 0.25 : 4 / 9;
    MRS = z ? 0.5 : 2 / 3;
    MSUB = z ? 4 : 3;
    MS3 = z ? ZBODY.kg / ZBODY.machineKg : MS * MS * MS;
    MS5 = MS3 * MS * MS;
    MIMP = MS3 * MRS;
  }
  const Mx = G.mech;
  function mechOf(g) {
    return g.s.mw ? g.s.mw.mechs[0] : null;
  }
  function mechEnt(g) {
    return g.s.mw ? g.s.ents[g.s.mechIdx] : null;
  }
  function spawnMech(g, x, z, yaw) {
    const s = g.s,
      w = g.w;
    const mw = Mx.makeWorld(HW / MS, HH / MS);
    Mx.bindField(mw);
    const mech = Mx.buildMech(mw, { x: x / MS, z: z / MS, yaw: yaw || 0, team: 2 });
    Mx.bindField(mw);
    mech.thrustersOn = true;
    mech.thrustAssist = true; // coldsnap's game always runs it with its stabilising rockets on; without them it trips several times as often
    const e = {
      t: 'mech',
      b: -1,
      st: ST.CALM,
      parts: [],
      plan: null,
      wi: 1,
      yaw: yaw || 0,
      id: s.ents.length,
      grp: 850,
      park: 0,
      act: null,
      fell: 0,
      still: 0,
      seenOp: 0,
    };
    s.ents.push(e);
    for (const b of mech.links) {
      const kind = b.kind === 'mech' ? K.MECH : b.kind === 'mechfoot' ? K.MFOOT : K.MLINK;
      const si = w.addBox(b.pos.x * MS, b.pos.y * MS, b.pos.z * MS, b.hx * MS, b.hy * MS, b.hz * MS, 0, {
        kind,
        group: 850,
        friction: b.friction,
        restitution: 0,
      });
      b.si = si;
      w.I[si * NI + IO.OW] = e.id;
      e.parts.push(si);
    }
    e.b = mech.hull.si;
    s.mw = mw;
    s.mechIdx = e.id;
    for (let i = 0; i < 480; i++) Mx.stepWorld(mw, null); // the machine's own spawn settle: feet loaded, crouch to walking height
    mechSync(g);
    e.park = 1;
    return e;
  }
  function mechSync(g, m) {
    const w = g.w;
    for (const b of (m || mechOf(g)).links)
      w.setPose(b.si, b.pos.x * MS, b.pos.y * MS, b.pos.z * MS, b.q.w, b.q.x, b.q.y, b.q.z);
  }
  // contacts between the machine and everything else, handed to its own solver in its own units
  let MPROX = null;
  function mechContacts(g, cw, mech) {
    const w = g.w,
      F = w.F,
      I = w.I,
      AB = w.AB,
      CF = w.CF,
      pairs = cw._mechPairs;
    MPROX = new Map();
    const prox = (j) => {
      let p = MPROX.get(j);
      if (p) return p;
      const o = j * S,
        fl = I[j * NI + IO.FL],
        dyn = (fl & (FL.F_STATIC | FL.F_SLEEP)) === 0;
      p = {
        id: 1000 + j,
        ext: j,
        dyn,
        kind: 'prop',
        sleeping: false,
        friction: F[o + O.FR],
        restitution: F[o + O.RE],
        pos: { x: F[o + O.PX] / MS, y: F[o + O.PY] / MS, z: F[o + O.PZ] / MS },
        v: { x: dyn ? F[o + O.VX] / MRS : 0, y: dyn ? F[o + O.VY] / MRS : 0, z: dyn ? F[o + O.VZ] / MRS : 0 },
        w: { x: dyn ? F[o + O.WX] * MRS : 0, y: dyn ? F[o + O.WY] * MRS : 0, z: dyn ? F[o + O.WZ] * MRS : 0 },
        invM: dyn ? F[o + O.IM] * MS3 : 0,
        invIw: new Float64Array(9),
      };
      if (dyn) {
        const A = w.inertia(j),
          k = MS5;
        p.invIw[0] = A[0] * k;
        p.invIw[1] = A[1] * k;
        p.invIw[2] = A[2] * k;
        p.invIw[3] = A[1] * k;
        p.invIw[4] = A[3] * k;
        p.invIw[5] = A[4] * k;
        p.invIw[6] = A[2] * k;
        p.invIw[7] = A[4] * k;
        p.invIw[8] = A[5] * k;
      }
      MPROX.set(j, p);
      return p;
    };
    const emit = (la, lb, pb, lo, hi) => {
      // read the narrow phase result for the pair (lo, hi); la is the machine link
      for (let c = 0; c < w.nc; c++) {
        const o = c * C.CS,
          sg = la.si === lo ? 1 : -1;
        cw.contacts.push({
          a: la,
          b: lb || pb,
          p: { x: CF[o + C.C_PX] / MS, y: CF[o + C.C_PX + 1] / MS, z: CF[o + C.C_PX + 2] / MS },
          n: { x: CF[o + C.C_NX] * sg, y: CF[o + C.C_NX + 1] * sg, z: CF[o + C.C_NX + 2] * sg },
          depth: CF[o + C.C_D] / MS,
          fid: c,
          pn: 0,
          pt1: 0,
          pt2: 0,
        });
      }
      w.nc = 0;
    };
    const L = mech.links,
      nL = L.length;
    for (let a = 0; a < nL; a++) {
      const la = L[a],
        si = la.si,
        k = si * 6;
      const moving = la.v.x * la.v.x + la.v.y * la.v.y + la.v.z * la.v.z > 0.0025;
      for (let b = a + 1; b < nL; b++) {
        // links not joined through a hinge chain may touch (foot against foot)
        const lb = L[b],
          key = la.id < lb.id ? la.id * 100000 + lb.id : lb.id * 100000 + la.id;
        if (pairs.has(key)) continue;
        const kb = lb.si * 6;
        if (
          AB[k] > AB[kb + 3] ||
          AB[kb] > AB[k + 3] ||
          AB[k + 1] > AB[kb + 4] ||
          AB[kb + 1] > AB[k + 4] ||
          AB[k + 2] > AB[kb + 5] ||
          AB[kb + 2] > AB[k + 5]
        )
          continue;
        const lo = si < lb.si ? si : lb.si,
          hi = si < lb.si ? lb.si : si;
        w.nc = 0;
        w.collide(lo, hi);
        emit(la, lb, null, lo, hi);
      }
      for (let j = 0; j < w.n; j++) {
        const fl = I[j * NI + IO.FL];
        if (!(fl & FL.F_ACTIVE) || fl & (FL.F_GHOST | FL.F_BULLET)) continue;
        const kd = I[j * NI + IO.KD];
        if (kd === K.GROUND || kd === K.MECH || kd === K.MLINK || kd === K.MFOOT) continue;
        const kb = j * 6;
        if (
          AB[k] > AB[kb + 3] ||
          AB[kb] > AB[k + 3] ||
          AB[k + 1] > AB[kb + 4] ||
          AB[kb + 1] > AB[k + 4] ||
          AB[k + 2] > AB[kb + 5] ||
          AB[kb + 2] > AB[k + 5]
        )
          continue;
        if (fl & FL.F_SLEEP && moving) w.wakeIsland(j);
        const lo = si < j ? si : j,
          hi = si < j ? j : si;
        w.nc = 0;
        w.collide(lo, hi);
        if (w.nc > 0) emit(la, null, prox(j), lo, hi);
      }
    }
    w.nc = 0;
  }
  // after the machine's step: give the bodies it touched their new velocities, and hurt what it stepped on
  function mechAfter(g, cw, mech) {
    const w = g.w,
      F = w.F,
      hurt = new Map();
    for (const c of cw.contacts) {
      const b = c.b;
      if (b && b.ext !== undefined && c.pn > 0) hurt.set(b.ext, (hurt.get(b.ext) || 0) + c.pn * MIMP);
    }
    for (const [j, p] of MPROX) {
      if (!p.dyn) continue;
      const o = j * S;
      F[o + O.VX] = p.v.x * MRS;
      F[o + O.VY] = p.v.y * MRS;
      F[o + O.VZ] = p.v.z * MRS;
      F[o + O.WX] = p.w.x / MRS;
      F[o + O.WY] = p.w.y / MRS;
      F[o + O.WZ] = p.w.z / MRS;
      w.wake(j);
    }
    for (const [j, imp] of hurt)
      if (imp > 12) {
        const e = entOfBody(g, j);
        if (e && e.t !== 'mech' && alive(e) && !(g.s.peace && e.t === 'op'))
          hitEntity(g, j, imp, mech.hull.si, mech.zd ? 'the thawed' : 'the Walker');
      }
    if (mech.zd && g.s.yard) zHold(g, cw, mech); // its hands and teeth on him
    // its cannon
    for (const sh of cw.shots) mechShell(g, sh);
    cw.shots.length = 0;
  }
  function mechShell(g, sh) {
    const s = g.s,
      w = g.w;
    const b = w.addSphere(sh.x * MS, sh.y * MS, sh.z * MS, 0.09, 0.05, {
      kind: K.SHELL,
      bullet: true,
      group: 850,
      restitution: 0,
      linDamp: 0,
      angDamp: 3,
    });
    w.setVel(b, sh.dx * sh.speed * MRS, sh.dy * sh.speed * MRS, sh.dz * sh.speed * MRS);
    const e = { t: 'shell', b, st: ST.OK, life: 0, r: T.shellR, kv: T.shellKv, id: s.ents.length };
    s.ents.push(e);
    w.I[b * NI + IO.OW] = e.id;
    noise(g, sh.x * MS, sh.z * MS, 30, 'shot');
    s.fired = (s.fired | 0) + 1;
    if (!s.muz) s.muz = [];
    s.muz.push([sh.x * MS, sh.y * MS, sh.z * MS, sh.dx, sh.dz]);
  }
  // ---- the dead that walks on machine legs (version 15's zombie, back in version 36) ----
  // Its body is coldsnap's walking machine, built by coldsnap's own code in a second machine world, redrawn to a person's
  // build (ZBODY). Twelve leg joints and the machine's own foot placement carry it. With narrow feet and half strength that is
  // not enough, so it keeps the machine's six steadying rockets on its torso; they are drawn whenever they fire. Everything
  // else that is not legs is off: no hull damper, no foot latch, no height rail, no sway shaper, no touchdown ease, no runaway brake.
  // The version 16 body that moved by search (crawl, getting up, rounds through flesh and bone, part health, nerves) is kept in src/pre-mech/.
  const ZPART = [0, 16, 13, 15, 9, 14, 3]; // its links for the picker: hull, head, torso, right arm, right thigh, left arm, left thigh
  const ZD = {
    more: 5,
    right: 1,
    retry: 8,
    gasTry: 4e6,
    walkV: 0.15,
    crawlV: 0.45,
    noCrawl: 0,
    pace: 0.55,
    turnTol: 0.35,
    reach: 1.0,
    dur: 420,
    halt: 40,
    rise: 2,
    headKill: 3,
    jointHurt: 60,
    shove: 3,
    feed: 1,
    armK: 3,
    slim: 1,
    elbowT: -1.1,
  }; // feed: steer the way coldsnap's game steers from a stick (zFeed); armK: its shoulders take 3 times the machine's rated load before an arm tears off (my guess for a person's)
  function zOf(g, e) {
    const zw = g.s.zw;
    if (!zw) return null;
    return e && e.mi != null ? zw.mechs[e.mi] : zw.mechs[0];
  } // a zombie's own body; with no zombie named, the first one
  function zEnts(g) {
    const s = g.s;
    return s.zw ? s.ents.filter((e) => e.t === 'zdead' && e.mi != null) : [];
  } // every zombie in the yard (version 62: three)
  function zNear(g) {
    const o = op(g);
    let best = null,
      bd = 1e9;
    if (!o) return null;
    for (const e of zEnts(g)) {
      if (e.st === ST.DOWN) continue;
      const m = zOf(g, e),
        d = Math.hypot(m.hull.pos.x * MS - px(g, o.b), m.hull.pos.z * MS - pz(g, o.b));
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    return best;
  } // the nearest one still up
  function spawnZ(g, x, z, yaw, later) {
    // later: the settle waits until all are placed, so each settles once, together
    const s = g.s,
      w = g.w;
    mscale(1);
    const first = !s.zw,
      zw = s.zw || Mx.makeWorld(HW / MS, HH / MS);
    if (first)
      Mx.bindField(zw); /* every zombie stands in the one machine world, so their bodies meet each other for real */
    const R = Mx.RIG,
      keep = JSON.stringify(R);
    R.hipX = ZBODY.hipX;
    R.foot.hx = ZBODY.footHx;
    R.foot.hz = ZBODY.footHz;
    R.hull.hx = ZBODY.hullHx;
    if (ZD.slim) {
      if (ZBODY.hullHz) R.hull.hz = ZBODY.hullHz;
      R.upper = ZBODY.upper;
    }
    for (const k in R.wlFrac) R.wlFrac[k] *= ZBODY.strength; // the machine's plan redrawn to a person's build, for this one build only
    const mech = Mx.buildMech(zw, { x: x / MS, z: z / MS, yaw: yaw || 0, team: 2 });
    Mx.bindField(zw);
    Object.assign(R, JSON.parse(keep));
    delete R.upper;
    mech.thrustersOn = true;
    mech.thrustAssist = true;
    mech.magicRide = 0;
    mech.magicAnchor = 0;
    mech.magicRail = 0;
    mech.magicSway = 0;
    mech.magicTd = 0;
    mech.noArrest = 1;
    mech.zd = 1;
    if (ZD.gov) mech._govCap = ZD.gov;
    if (ZD.armKp)
      for (const sd of ['L', 'R']) {
        const j = mech.arms[sd];
        j.kp *= ZD.armKp;
        j.kd *= Math.sqrt(ZD.armKp);
      }
    if (ZD.armK)
      for (const j of mech.joints)
        if (j.name.indexOf('armSwing') >= 0 || j.name.indexOf('armAb') >= 0) j.env *= ZD.armK;
    /* the shoulder's second axis is rated as its first */ if (ZD.legK)
      for (const j of mech.joints) if (j.name.indexOf('arm') < 0 && j.name !== 'waist') j.env *= ZD.legK;
    mech.gasJ = ZD.right ? mech.gasMax : 0;
    mech.gasPwr = ZD.right ? 500e3 : 0; // gas: the compressor charges the store while it is down, and a charged store buys a try at getting up (coldsnap's self-righting), full at the start
    const e = {
      t: 'zdead',
      b: -1,
      st: ST.HUNT,
      parts: [],
      plan: null,
      id: s.ents.length,
      grp: 851,
      park: 0,
      act: null,
      fell: 0,
      falls: 0,
      still: 0,
      run: 0,
      near: 1,
    };
    s.ents.push(e);
    for (const b of mech.links) {
      const kind = b.kind === 'mech' ? K.MECH : b.kind === 'mechfoot' ? K.MFOOT : K.MLINK;
      const si = w.addBox(b.pos.x * MS, b.pos.y * MS, b.pos.z * MS, b.hx * MS, b.hy * MS, b.hz * MS, 0, {
        kind,
        group: 851,
        friction: b.friction,
        restitution: 0,
      });
      b.si = si;
      w.I[si * NI + IO.OW] = e.id;
      e.parts.push(si);
    }
    e.b = mech.hull.si;
    s.zw = zw;
    if (first) s.zIdx = e.id;
    e.mi = zw.mechs.indexOf(mech);
    mech.eid = e.id;
    e.park = 1;
    mech.hp = zHealthM(mech, e);
    mscale(0);
    if (!later) zSettle(g);
    return e;
  }
  function zSettle(g) {
    const zw = g.s.zw;
    mscale(1);
    for (let i = 0; i < 480; i++) Mx.stepWorld(zw, null);
    /* the machines' own spawn settle */ for (const m of zw.mechs) mechSync(g, m);
    mscale(0);
  }
  // COLDSNAP'S STICK FEED (DepotGame feedMechCommands), with the way to its prey as the stick: forward share as travel (up to ZD.pace), sideways share as a
  // side step (up to 0.22), the heading target led at most 0.5 rad past where it faces, and a held hard turn (over 0.5 rad for 0.6 s) while walking
  // sent through coldsnap's march-in-place pivot, which it ends when the turn is in, as coldsnap does when the stick is let go.
  function zEndPivot(mech) {
    const st = mech.state;
    st.aboutFace = null;
    st.headingT = st.heading;
    st.recoverT = Math.max(st.recoverT || 0, 0.5);
  }
  function zFeed(zw, mech, e, ux, uz, err) {
    const st = mech.state,
      h = st.heading;
    err = C.fm.atan2(ux, uz) - h;
    while (err > C.fm.PI) err -= C.fm.TAU;
    while (err < -C.fm.PI) err += C.fm.TAU;
    const fS = ux * C.fm.sin(h) + uz * C.fm.cos(h),
      lS = ux * C.fm.cos(h) - uz * C.fm.sin(h),
      dt = (1 / 120) * MSUB;
    const tf = fS >= 0 ? Math.min(ZD.pace, fS * ZD.pace) : Math.max(-0.42, fS * 0.42),
      tl = Math.max(-0.22, Math.min(0.22, lS * 0.26));
    e.hardT = Math.abs(err) > (ZD.pe || 0.5) ? (e.hardT || 0) + dt : 0;
    if (e.hardT > (ZD.pt == null ? 0.6 : ZD.pt) && st.mode === 'WALK' && !st.aboutFace) {
      Mx.mechPivot(zw, mech);
      e.hardT = 0;
    }
    if (st.aboutFace && st.afLive && Math.abs(err) < 0.1) zEndPivot(mech);
    Mx.mechCommand(mech, {
      travel: tf,
      lateral: ZD.side ? tl : 0,
      heading: h + Math.max(-(ZD.lead || 0.5), Math.min(ZD.lead || 0.5, err)),
    });
  }
  // CRAWLING (version 49). Down, it drags itself at its prey with what it has. Each arm reaches and pulls in turn, the chest twisted onto the pulling side
  // so the reaching shoulder rides clear of the ground; the knee on the reaching side draws up and the other leg pushes off. Ground grip does all the moving:
  // the forearm on the ground (skin and fingers, friction 0.95, as the soles) holds while the shoulder and elbow drag the body across it (cloth, 0.6).
  // Each limb works with what its joints have left (hP, hN), and a torn limb is simply not there. Phases change on what the body has done, not on a clock.
  // Shoulder and elbow strength (80 and 60 newton metres, a grown man's) and the shoulder's reach (170 degrees up, 50 back) are my numbers, not measured.
  const ZC = {
    sh: 85000,
    el: 64000,
    kpS: 1.2,
    kdS: 0.1,
    lo: -3.0,
    hi: 0.9,
    grip: 0.95,
    hlo: -2.0,
    reach: -2.207,
    pull: -0.066,
    elR: -1.724,
    elP: -1.888,
    roll: 0.652,
    hipF: -0.832,
    kneeF: 2.142,
    hipP: 0.626,
    kneeP: 0.648,
    hRr: 0.243,
    hRp: 0.354,
    anR: 0.495,
    anP: 0.389,
    T: 1.277,
    kT: 0.124,
    kRe: 0.948,
    kW: -0.406,
    kAR: -0.151,
    kY: -0.367,
    rHip: -1.215,
    rKnee: 1.6,
    rRoll: -0.141,
    rYaw: 0.105,
    rHip2: 0.296,
    rKnee2: 0.358,
    rArm: -2.331,
    rArm2: -2.275,
    rEl: -0.764,
    rWaist: -0.43,
    rSd: -0.073,
    flip: 0.493,
    pvOn: 9,
    pvA: -0.056,
    pvE: -1.792,
    pvR: -0.406,
    pvY: 0.456,
    pvH: -0.12,
    pvH2: 0.711,
    pvK: 2.178,
    pvB: 0.468,
    pvW: 0.007,
    pvT: 1.233,
    back: 2,
    cA: 1.3,
    cAA: 0.8,
    cE: -0.306,
    cES: -1.316,
    cH: -0.684,
    cHA: 0.59,
    cK: 1.528,
    cKL: 0.635,
    cAn: -0.055,
    cT: 1.254,
    cS: -0.352,
    cW: -0.301,
    gReach: 2.2,
    gNear: 1.0,
    army: 1,
    aMin: 0.35,
    aT: 0.6,
    abR: 2.387,
    abP: 0.795,
    swR: 0.4,
    swP: -0.706,
    elA: -1.055,
    elB: -0.536,
    lgR: 0.152,
    lgH: 0.125,
    lgK: 1.663,
    lgA: -0.253,
    lpR: -0.103,
    lpH: 0.572,
    lpK: 0.765,
    lpA: 0.143,
    lgY: 0.036,
    aW: -0.066,
    kSt: 0.8,
    jit: 0.12,
    quad: 0,
    aC: -1.5,
    aA: 0.4,
    hC: -1.4,
    hA: 0.3,
    kQ: 1.6,
    kL: 0.4,
    eQ: -0.1,
    eS: -0.8,
    qT: 0.7,
    anQ: 0,
    qS: 0,
    qW: 0,
  }; // the crawl's settings: found by a cross-entropy search on the bench (cem2.py, seed 3982538672), scored on ground closed head first from five starts
  const ZCV = [{}]; // one way of crawling for now (trying several and keeping the best measured did worse on the bench)
  const ZCW = { win: 4, min: 0.1 }; // it judges each way over 3 s of its own time and keeps the best while it closes at least 5 cm a second, else it tries the next
  // THE SURVIVOR'S BODY, AND THE ZOMBIE TAKING HOLD OF HIM (version 56). His health is kept by part (head, torso, each arm, each leg, 0 to 100) with
  // the blood in him (OPB.L litres) and what each wound bleeds. A bite starts the infection, which turns him after OPB.sick seconds unless medicine is in him first.
  // The zombie grips with its real hands: a hand that touches him holds the point it touched with a spring that pulls both bodies equally, up to the grip its
  // arm has left; pulled harder than that, the hold slips. Its head must touch him to bite. Numbers are mine, not measured, except where marked:
  // 5 litres of blood in a grown man and death past about 40 percent lost (the ATLS haemorrhage classes); a hand grips with 450 N, near a grown man's measured hand grip of about 45 kg (version 70; it was 250 N, too weak for a downed one to haul itself to him); the rest ( 0.6 litre a minute from a
  // bite, 4 minutes to turn) are guesses.
  const OPB = {
    L: 5.0,
    dieL: 3.0,
    gripN: 450,
    k: 3000,
    tearGap: 0.12,
    tire: 1.5,
    reach: 1.5,
    biteCd: 90,
    sick: 240,
    more: 30,
    bBite: 0.01,
    bFrag: 0.003,
  };
  const OPPN = {
    head: 'head',
    torso: 'chest',
    Larm: 'left arm',
    Rarm: 'right arm',
    Lleg: 'left leg',
    Rleg: 'right leg',
  };
  function opBody(o) {
    if (!o.ph) {
      o.ph = { head: 100, torso: 100, Larm: 100, Rarm: 100, Lleg: 100, Rleg: 100 };
      o.blood = OPB.L;
      o.wounds = [];
    }
    return o;
  }
  function opPart(g, o, x, y, z) {
    // which part of him a point on his box is: by height up his body and how far it lies to his side
    const F = g.w.F,
      b = o.b * S,
      cx = F[b + O.PX],
      cy = F[b + O.PY],
      cz = F[b + O.PZ],
      hy = F[b + O.HY],
      hx = F[b + O.HX];
    const qw = F[b + O.QW],
      qx = F[b + O.QX],
      qy = F[b + O.QY],
      qz = F[b + O.QZ],
      fx = 2 * (qx * qz + qw * qy),
      fz = 1 - 2 * (qx * qx + qy * qy),
      lx = (x - cx) * fz - (z - cz) * fx; // his left, in his own frame
    const h = (y - (cy - hy)) / (2 * hy),
      sd = lx > 0 ? 'L' : 'R';
    if (h < 0.47) return sd + 'leg';
    if (h > 0.86) return 'head';
    if (Math.abs(lx) > 0.62 * hx) return sd + 'arm';
    return 'torso';
  }
  function opWound(g, o, part, dmg, bleed, cause) {
    opBody(o);
    const s = g.s;
    (s.hurt || (s.hurt = [])).push({ k: cause, part: OPPN[part] || part, at: s.steps });
    o.ph[part] = Math.max(0, o.ph[part] - dmg);
    if (bleed > 0) o.wounds.push({ part, bl: bleed, cause });
    if (o.ph.head <= 0 || o.ph.torso <= 0) {
      killEnt(g, o, cause);
      return;
    }
    radio(
      g,
      'YOU',
      (cause === 'bite'
        ? 'It bit my '
        : cause === 'scratch'
          ? 'It scratched my '
          : cause === 'fragment'
            ? 'Fragment in my '
            : 'Hit in the ') +
        OPPN[part] +
        '.' +
        (bleed > 0 ? ' Bleeding.' : ''),
    );
  }
  function opBodyStep(g) {
    // each step: blood runs out of open wounds; the infection runs on its clock
    if (g.s.hurt && g.s.hurt.length > 20) g.s.hurt.splice(0, g.s.hurt.length - 20);
    const o = op(g);
    if (!o || !o.ph || !alive(o)) return;
    let bl = 0;
    for (const w of o.wounds) bl += w.bl;
    if (bl > 0) {
      o.blood -= bl * DT;
      if (o.blood <= OPB.dieL) {
        killEnt(g, o, 'blood loss');
        return;
      }
    }
    o.hp = Math.min(o.hp, Math.max(1, Math.ceil((3 * (o.blood - OPB.dieL)) / (OPB.L - OPB.dieL)))); // the hearts show the blood he has left
    if (o.sickT != null) {
      o.sickT -= DT;
      o.sick = Math.max(0, Math.ceil(o.sickT));
      if (o.sickT <= 0) {
        o.sickT = null;
        o.sick = -1;
        killEnt(g, o, 'turned');
      }
    }
  }
  // already infected, each further bite takes OPB.more seconds off what is left and each infected scratch OPS.more (both my guesses); one dose of medicine still clears it
  function opInfect(g, o, T, how, more) {
    T = T || OPB.sick;
    more = more == null ? OPB.more : more;
    const s = g.s,
      hu = s.hurt || (s.hurt = []);
    if (o.sickT != null) {
      const was = o.sickT,
        now = Math.max(1, Math.min(was - more, T));
      o.sickT = now;
      o.sick = Math.ceil(now);
      hu.push({ k: 'faster', dt: Math.round(was - now), at: s.steps });
      radio(g, 'CAMP', 'The infection is faster now: ' + Math.round(was - now) + ' seconds gone.');
      return;
    }
    o.sickT = T;
    o.sick = Math.ceil(T);
    hu.push({ k: 'infected', T, at: s.steps });
    radio(
      g,
      'CAMP',
      (how || 'You were bitten.') +
        ' The infection turns you in ' +
        Math.round(T / 60) +
        ' minutes. Medicine stops it.',
    );
  }
  // SCRATCHES (version 59): a hand dragged along him as he pulls against its grip, or torn off him, rakes him with its nails. Bare skin always takes it; cloth
  // stops it some of the time (OPS.through, by part: his head and neck are bare, his coat covers chest and arms, trousers his legs). Through the skin a scratch
  // bleeds a little, and infects by chance (OPS.inf), on a slower clock than a bite. Every number here is my guess, to tune.
  const OPS = {
    more: 10,
    slide: 0.06,
    cd: 45,
    inf: 0.25,
    sick: 480,
    bl: 0.0015,
    dmg: 3,
    through: { head: 1, torso: 0.15, Larm: 0.4, Rarm: 0.4, Lleg: 0.25, Rleg: 0.25 },
  };
  function opScratch(g, o, part, sd, m) {
    const s = g.s;
    if (s.steps - (m['scr' + sd] | 0) < OPS.cd) return;
    m['scr' + sd] = s.steps;
    m.nScr = (m.nScr | 0) + 1;
    if (roll(s) >= (OPS.through[part] == null ? 1 : OPS.through[part])) {
      radio(g, 'YOU', 'Its nails dragged across my ' + OPPN[part] + '. The cloth held.');
      (s.hurt || (s.hurt = [])).push({ k: 'held', part: OPPN[part], at: s.steps });
      return;
    }
    m.nScrSkin = (m.nScrSkin | 0) + 1;
    opWound(g, o, part, OPS.dmg, OPS.bl, 'scratch');
    if (roll(s) < OPS.inf) {
      m.nScrInf = (m.nScrInf | 0) + 1;
      opInfect(g, o, OPS.sick, 'A scratch broke the skin and it is infected.', OPS.more);
    }
  }

  // its hands and teeth on him, read from the contacts its world just solved, then the holds pulling both bodies
  function zHold(g, cw, m) {
    const s = g.s,
      o = op(g),
      e = s.ents[m.eid != null ? m.eid : s.zIdx];
    if (!o || !alive(o) || !e || e.st === ST.DOWN || s.peace) return;
    opBody(o);
    const F = g.w.F,
      ob = o.b * S,
      hand = { 19: 'L', 20: 'R' };
    m.hold = m.hold || {};
    for (const c of cw.contacts) {
      const b = c.b;
      if (!b || b.ext !== o.b) continue;
      const li = m.links.indexOf(c.a);
      if (hand[li] && !m.hold[hand[li]] && !(s.steps < (m['free' + hand[li]] | 0))) {
        const sd = hand[li],
          j = zJ(m, sd + 'elbow'),
          sh = zJ(m, sd + 'armSwing');
        if (!j || j.torn || sh.torn) continue; // a torn arm takes no hold
        const str = Math.min(sh.hP != null ? sh.hP : 1, j.hP != null ? j.hP : 1, j.jHealth != null ? j.jHealth : 1);
        if (str <= 0.05) continue;
        const hx = c.p.x * MS,
          hy = c.p.y * MS,
          hz = c.p.z * MS;
        m.nGrab = (m.nGrab | 0) + 1;
        m.hold[sd] = {
          li,
          lp: zLocal(c.a, c.p),
          off: [hx - F[ob + O.PX], hy - F[ob + O.PY], hz - F[ob + O.PZ]],
          str,
          part: opPart(g, o, hx, hy, hz),
        };
        if (!m['said' + sd] || s.steps - m['said' + sd] > 120)
          radio(g, 'YOU', 'It has my ' + OPPN[m.hold[sd].part] + '!');
        m['said' + sd] = s.steps;
      }
      if (li === 16 && s.steps - (e.biteAt | 0) > OPB.biteCd) {
        e.biteAt = s.steps;
        m.nBite = (m.nBite | 0) + 1;
        const part = opPart(g, o, c.p.x * MS, c.p.y * MS, c.p.z * MS);
        opWound(g, o, part, 25, OPB.bBite, 'bite');
        opInfect(g, o);
        s.hits = (s.hits | 0) + 1;
      }
    }
    const dts = DT / MSUB;
    for (const sd in m.hold) {
      const h = m.hold[sd];
      if (!h) continue;
      const L = m.links[h.li],
        pw = zWorld(L, h.lp),
        px = pw.x * MS,
        py = pw.y * MS,
        pz = pw.z * MS;
      const tx = F[ob + O.PX] + h.off[0],
        ty = F[ob + O.PY] + h.off[1],
        tz = F[ob + O.PZ] + h.off[2],
        dx = tx - px,
        dy = ty - py,
        dz = tz - pz;
      const rx = pw.x - L.pos.x,
        ry = pw.y - L.pos.y,
        rz = pw.z - L.pos.z,
        vhx = (L.v.x + L.w.y * rz - L.w.z * ry) * MRS,
        vhy = (L.v.y + L.w.z * rx - L.w.x * rz) * MRS,
        vhz = (L.v.z + L.w.x * ry - L.w.y * rx) * MRS;
      const mo = 1 / Math.max(1e-6, F[ob + O.IM]),
        cD = 2 * Math.sqrt(OPB.k * Math.min(mo, 4));
      let fx = OPB.k * dx + cD * (F[ob + O.VX] - vhx),
        fy = OPB.k * dy + cD * (F[ob + O.VY] - vhy),
        fz = OPB.k * dz + cD * (F[ob + O.VZ] - vhz);
      const fm = Math.hypot(fx, fy, fz),
        cap = OPB.gripN * h.str;
      if (fm > cap) {
        fx *= cap / fm;
        fy *= cap / fm;
        fz *= cap / fm;
        const st = Math.hypot(dx, dy, dz),
          keep = cap / OPB.k;
        if (st > keep) {
          h.slide = (h.slide || 0) + (st - keep);
          if (h.slide > OPS.slide) {
            h.slide = 0;
            opScratch(g, o, h.part, sd, m);
          }
          const q = keep / st;
          h.off[0] = px + dx * q - F[ob + O.PX];
          h.off[1] = py + dy * q - F[ob + O.PY];
          h.off[2] = pz + dz * q - F[ob + O.PZ];
        }
        h.strain = (h.strain || 0) + dts;
      } /* pulled past its grip, the hand slides along him rather than letting go at once */ else
        h.strain = Math.max(0, (h.strain || 0) - dts * 0.5);
      {
        const hb = o.b * S,
          ax = Math.abs(px - F[hb + O.PX]) - F[hb + O.HX],
          ay = Math.abs(py - F[hb + O.PY]) - F[hb + O.HY],
          az = Math.abs(pz - F[hb + O.PZ]) - F[hb + O.HZ],
          gap = Math.hypot(Math.max(0, ax), Math.max(0, ay), Math.max(0, az));
        if (gap > OPB.tearGap || h.strain > OPB.tire) {
          opScratch(g, o, h.part, sd, m);
          if (!alive(o)) return;
          m.hold[sd] = null;
          m['free' + sd] = s.steps + 45;
          radio(g, 'YOU', 'Tore free of its ' + (sd === 'L' ? 'left' : 'right') + ' hand.');
          continue;
        }
      } /* it loses the hold only when its hand is torn off him, or after straining at the limit of its grip for OPB.tire seconds */
      const jx = fx * dts,
        jy = fy * dts,
        jz = fz * dts; // the impulse this step: onto the hand toward him, and the same back onto him
      F[ob + O.VX] -= jx * F[ob + O.IM];
      F[ob + O.VY] -= jy * F[ob + O.IM];
      F[ob + O.VZ] -= jz * F[ob + O.IM];
      g.w.wake(o.b);
      const Jx = jx / MIMP,
        Jy = jy / MIMP,
        Jz = jz / MIMP;
      L.v.x += Jx * L.invM;
      L.v.y += Jy * L.invM;
      L.v.z += Jz * L.invM;
      const tqx = ry * Jz - rz * Jy,
        tqy = rz * Jx - rx * Jz,
        tqz = rx * Jy - ry * Jx,
        I = L.invIw;
      L.w.x += I[0] * tqx + I[1] * tqy + I[2] * tqz;
      L.w.y += I[3] * tqx + I[4] * tqy + I[5] * tqz;
      L.w.z += I[6] * tqx + I[7] * tqy + I[8] * tqz;
    }
  }
  function zLocal(L, p) {
    const R = L.R,
      dx = p.x - L.pos.x,
      dy = p.y - L.pos.y,
      dz = p.z - L.pos.z;
    return {
      x: R[0] * dx + R[1] * dy + R[2] * dz,
      y: R[3] * dx + R[4] * dy + R[5] * dz,
      z: R[6] * dx + R[7] * dy + R[8] * dz,
    };
  }
  function zWorld(L, q) {
    const R = L.R;
    return {
      x: L.pos.x + R[0] * q.x + R[3] * q.y + R[6] * q.z,
      y: L.pos.y + R[1] * q.x + R[4] * q.y + R[7] * q.z,
      z: L.pos.z + R[2] * q.x + R[5] * q.y + R[8] * q.z,
    };
  }
  // reaching: close to him and on its feet, its arms come up and forward at him with muscle in them, elbows a little bent; the hands find him by touch
  function zReach(g, e, m) {
    const o = op(g);
    if (!o) return;
    const F = g.w.F,
      d = Math.hypot(F[o.b * S] / MS - m.links[13].pos.x, F[o.b * S + 2] / MS - m.links[13].pos.z) * MS,
      near = d < OPB.reach && Mx.mechFallen(m) === false && !g.s.peace;
    for (const sd of ['L', 'R']) {
      const j = zJ(m, sd + 'armSwing'),
        el = zJ(m, sd + 'elbow');
      if (!j || j.torn) continue;
      if (near) {
        if (!j._kp0) j._kp0 = [j.kp, j.kd, j.tauMax];
        j.kp = (ZC.sh * 0.5) / 0.3;
        j.kd = 0.1 * j.kp;
        j.tauMax = ZC.sh * 0.5;
        j.target = -1.35 + (m.bow ? Math.max(0, m.bow.angle) : 0);
        j.ovr = j.target;
        if (el && !el.torn) el.target = -0.35;
      } /* reaching level at him: the bow already carries the shoulder forward by its angle */ else if (j._kp0) {
        [j.kp, j.kd, j.tauMax] = j._kp0;
        j._kp0 = null;
        j.target = 0;
        j.ovr = null;
        if (el) el.target = ZD.elbowT;
      }
    }
  }
  // THE LUNGE (version 59): coldsnap's leap, the machine's own crouch, piston drive from its gas store, flight and cushioned landing, aimed at where its prey
  // will be when it lands (his speed times the time a leap takes). It lunges when he is between ZL.min and ZL.max metres away and the store can pay; to leap it
  // must first come to a stand, as coldsnap's machine must. While it crouches it keeps re-aiming. The window, lead time and wait between lunges are my numbers.
  const ZL = { on: 1, min: 1.5, max: 3.2, lead: 1.1, cd: 150, stopMax: 90 };
  function zLunge(g, e, m) {
    const s = g.s,
      o = op(g);
    if (!ZL.on || e.noRise || (s.yard && !e.noticed) || !o || !alive(o) || s.peace || !s.yard) {
      e.lunge = 0;
      return false;
    }
    const zw = s.zw,
      F = g.w.F,
      ob = o.b * S;
    const aim = () => {
      const T = ZL.lead,
        tx = (F[ob] + F[ob + O.VX] * T) / MS,
        tz = (F[ob + 2] + F[ob + O.VZ] * T) / MS,
        hx = m.hull.pos.x,
        hz = m.hull.pos.z,
        dx = tx - hx,
        dz = tz - hz,
        d = Math.hypot(dx, dz),
        mx = ZL.max / MS;
      return d > mx ? [hx + (dx * mx) / d, hz + (dz * mx) / d] : [tx, tz];
    };
    if (m.leap) {
      if (m.leap.phase === 'crouch') {
        const [tx, tz] = aim(),
          sv = Mx.mechLeapSolve(zw, m, tx, tz);
        if (sv.ok) {
          m.leap.tgt = { x: tx, z: tz };
          m.leap.d = sv.d;
          m.leap.rho = sv.rho;
          m.leap.v0S = sv.v0;
          m.leap.tgtY = sv.tgtY;
        }
      }
      return true;
    }
    const d = Math.hypot(F[ob] / MS - m.hull.pos.x, F[ob + 2] / MS - m.hull.pos.z) * MS;
    if (e.lunge) {
      e.lunge++;
      if (d > ZL.max + 0.5 || d < ZL.min * 0.7 || e.lunge > ZL.stopMax) {
        e.lunge = 0;
        e.lungeAt = s.steps;
        return false;
      }
      if (m.state.mode === 'STAND') {
        const [tx, tz] = aim();
        if (Mx.mechLeap(zw, m, tx, tz)) {
          e.lunge = 0;
          e.lungeAt = s.steps;
          e.nLunge = (e.nLunge | 0) + 1;
          return true;
        }
      }
      Mx.mechCommand(m, { travel: 0, lateral: 0 });
      return true;
    }
    if (d < ZL.min || d > ZL.max || s.steps - (e.lungeAt == null ? -1e9 : e.lungeAt) < ZL.cd || m.state.aboutFace)
      return false;
    const [tx, tz] = aim();
    if (!Mx.mechLeapSolve(zw, m, tx, tz).ok) return false;
    e.lunge = 1;
    Mx.mechCommand(m, { travel: 0, lateral: 0 });
    return true;
  }
  // LEANING IN TO BITE (version 59): close to its prey it bows forward from the waist's bend, the head first, pointing its upper body at his neck and shoulders,
  // so the head can reach him without its hands holding him first. The bite lands when the head touches him, as before. ZB.dist and the aim height are my numbers.
  const ZB = { dist: 1.7, top: 0.25, max: 1.5, more: 0.35 };
  function zLean(g, e, m) {
    const j = m.bow;
    if (!j) return;
    const o = op(g);
    let tg = 0;
    if (o && alive(o) && !g.s.peace && !Mx.mechFallen(m) && !m.leap) {
      const F = g.w.F,
        ob = o.b * S,
        pv = m.bowB.pos,
        hx = F[ob] / MS - pv.x,
        hz = F[ob + 2] / MS - pv.z,
        D = Math.hypot(hx, hz),
        dm = D * MS;
      if (dm < ZB.dist) {
        const ty = (F[ob + O.PY] + F[ob + O.HY] - ZB.top) / MS - pv.y,
          hd = m.links[16].pos,
          L = Math.hypot(hd.x - pv.x, hd.y - pv.y, hd.z - pv.z);
        /* the bow that puts the head over the point: the head swings on a circle of radius L about the bend; it bows until the head is as far out as he is, or as low as his neck */
        const want = Math.atan2(Math.min(D, L), Math.max(0.05, ty)),
          fw = Math.cos(zYaw(m)) * hz + Math.sin(zYaw(m)) * hx;
        const late = g.s.steps - (e.biteAt | 0) > OPB.biteCd;
        e.bowX =
          fw > 0 && late
            ? Math.min(ZB.max, (e.bowX || 0) + ZB.more / 60)
            : Math.max(
                0,
                (e.bowX || 0) - 2 / 60,
              ); /* its head has not met him: it bows on further, a little more each moment, until its teeth find something or it can bow no more */
        tg = fw > 0 ? Math.max(0, Math.min(ZB.max, want + e.bowX)) : 0;
      } else e.bowX = 0;
    }
    j.target = tg * (ZB.sgn || 1);
    e.bow = tg;
  }
  function zJit(s, n) {
    /* a stroke's wobble, from the game's seed and the stroke's count: no draw from the game's own stream */ const out =
      [];
    let h = ((s.seed | 0) ^ Math.imul(n + 1, 0x9e3779b1)) >>> 0;
    for (let i = 0; i < 3; i++) {
      h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
      h = (h ^ (h >>> 12)) >>> 0;
      out.push(1 + ZC.jit * ((h / 4294967296) * 2 - 1));
    }
    return out;
  }
  function zJ(m, n) {
    if (!m._jn) {
      m._jn = {};
      for (const j of m.joints) m._jn[j.name] = j;
    }
    return m._jn[n];
  }
  function zCrawlEnd(m) {
    const c = m._crawl;
    if (!c) return;
    for (const n in c.keep) Object.assign(zJ(m, n), c.keep[n]);
    for (const i of [19, 20]) if (m.links[i]) m.links[i].friction = c.fr;
    m._crawl = null;
  }
  function zCrawl(g, e, m) {
    const s = g.s,
      o = op(g);
    if (!o) return;
    let c = m._crawl;
    if (m.right) {
      if (c) {
        c.mode = 'getting up';
        c.tried = 1;
      }
      return;
    }
    if (c && e.noRise) c.wantUp = 0; /* too hurt to stand (zAfter): it does not try */
    if (c && c.tried) {
      c.tried = 0;
      c.waitT = ZD.retry;
    }
    if (c && c.waitT > 0) c.waitT -= (1 / 120) * MSUB;
    if (!c || !c.wantUp || c.waitT > 0 || m.gasJ < ZD.gasTry) m.state._downT2 = 0;
    else
      c.wantUp = 0; /* it chooses when to try to get up: when walking is the faster way it knows (ZD.walkV against ZD.crawlV, both measured on the bench), or when its crawl has gone too slow; never sooner than ZD.retry s after a failed try, and only with a well charged store (ZD.gasTry J) */ /* coldsnap's self-righting has the body: jets roll it upright and the legs tuck under */
    if (!c) {
      c = m._crawl = { keep: {}, ph: 'L', t: 0, fr: m.links[19].friction };
      c.wantUp = ZD.walkV > ZD.crawlV ? 1 : 0;
      c.back =
        ZC.back === 1
          ? 'crab'
          : ZC.back === 2 && zJit(s, 977 + (e.falls | 0))[0] > 1
            ? 'crab'
            : 'roll'; /* on its back: roll over or crab walk; ZC.back 2 lets each fall choose */
      for (const n of ['LarmSwing', 'RarmSwing', 'Lelbow', 'Relbow', 'LarmAb', 'RarmAb']) {
        const j = zJ(m, n);
        if (!j) continue;
        c.keep[n] = { tauMax: j.tauMax, kp: j.kp, kd: j.kd, lo: j.lo, hi: j.hi };
        const sh = n.indexOf('arm') > 0,
          T = sh ? ZC.sh : ZC.el;
        j.tauMax = T;
        j.kp = (T * ZC.kpS) / 0.3;
        j.kd = j.kp * ZC.kdS;
        if (sh && n.indexOf('Swing') > 0) {
          j.lo = ZC.lo;
          j.hi = ZC.hi;
        }
      }
      for (const n of ['LhipPitch', 'RhipPitch']) {
        const j = zJ(m, n);
        c.keep[n] = { lo: j.lo };
        j.lo = ZC.hlo;
      } /* a person's hip folds further than the machine's: 115 degrees */
      for (const i of [19, 20]) m.links[i].friction = ZC.grip;
    }
    const dt = (1 / 120) * MSUB,
      tor = m.links[13],
      R = tor.R,
      pel = m.links[0],
      up = R[7],
      frontY = R[7],
      hx = R[3],
      hz = R[5];
    const dx = g.w.F[o.b * S] / MS - pel.pos.x,
      dz = g.w.F[o.b * S + 2] / MS - pel.pos.z,
      dd = Math.hypot(dx, dz) || 1,
      hl = Math.hypot(hx, hz) || 1;
    let err = C.fm.atan2(dx / dd, dz / dd) - C.fm.atan2(hx / hl, hz / hl);
    while (err > C.fm.PI) err -= C.fm.TAU;
    while (err < -C.fm.PI) err += C.fm.TAU;
    c.err = err;
    {
      const d = Math.hypot(dx, dz) * MS;
      if (c.w0 == null) {
        c.w0 = d;
        c.wt = 0;
        c.vi = 0;
        c.rate = ZCV.map(() => null);
      }
      c.wt += dt;
      if (c.wt >= ZCW.win) {
        const r = (c.w0 - d) / c.wt,
          q = c.rate[c.vi];
        c.rate[c.vi] = q == null ? r : 0.5 * q + 0.5 * r;
        c.wt = 0;
        c.w0 = d; // TRY AND MEASURE: how fast this way of crawling closed on its prey in the last window
        c.lastRate = r;
        if (r < ZCW.min) {
          c.slow = (c.slow | 0) + 1;
          if (R[7] > ZC.flip)
            c.back = c.back === 'crab' ? 'roll' : 'crab'; /* too slow on its back: it tries the other way */
          else c.wantUp = 1; /* too slow on its front: it tries to get up now if it has the gas */
        }
      }
    }
    const P = c.P && c.P.vi === c.vi ? c.P : (c.P = Object.assign({ vi: c.vi }, ZC, ZCV[c.vi]));
    const tilt = R[1],
      sg = (x) => (x < 0 ? -1 : 1),
      ec = Math.max(-1, Math.min(1, err));
    c.t += dt;
    const set = (n, v) => {
      const j = zJ(m, n);
      if (j && !j.torn) {
        j.target = v;
        j.tauFF = 0;
      }
    };
    if (R[7] > P.flip && c.back === 'crab') {
      // THE CRAB WALK, belly up: hands planted behind the shoulders on straight arms, feet planted with the knees bent, hips held off the ground. A diagonal pair
      // (one hand, the other foot) lifts and steps toward the way it is going while the other pair pushes; it goes feet first or head first, whichever points nearer its prey. The pair changes when
      // the stepping arm has got there, or after P.cT. Every step has the same seeded wobble as the crawl.
      const fx = -hx,
        fz = -hz;
      let ef = C.fm.atan2(dx / dd, dz / dd) - C.fm.atan2(fx / hl, fz / hl);
      while (ef > C.fm.PI) ef -= C.fm.TAU;
      while (ef < -C.fm.PI) ef += C.fm.TAU;
      const feet = Math.abs(ef) < Math.abs(err),
        dir = feet ? 1 : -1,
        e2 = Math.max(-1, Math.min(1, feet ? ef : err));
      c.err = feet ? ef : err;
      if (!c.jit) c.jit = zJit(s, c.n | 0);
      const sw = c.ph,
        aS = zJ(m, sw + 'armSwing'),
        tgt = P.cA + dir * P.cAA * c.jit[0];
      if (c.t > P.cT * c.jit[2] || (aS && !aS.torn && Math.abs(aS.angle - tgt) < 0.12 && c.t > 0.3 * P.cT)) {
        c.ph = sw === 'L' ? 'R' : 'L';
        c.t = 0;
        c.n = (c.n | 0) + 1;
        c.jit = zJit(s, c.n);
      }
      const r = c.ph,
        q = r === 'L' ? 'R' : 'L',
        jt = c.jit,
        k2 = 1 + P.cS * e2 * (r === 'L' ? 1 : -1);
      set(r + 'armAb', 0);
      set(q + 'armAb', 0);
      set(r + 'armSwing', P.cA + dir * P.cAA * jt[0] * k2);
      set(r + 'elbow', P.cES);
      set(q + 'armSwing', P.cA - dir * P.cAA * k2);
      set(q + 'elbow', P.cE);
      set(q + 'hipPitch', P.cH - dir * P.cHA * jt[1] * k2);
      set(q + 'knee', P.cK + P.cKL);
      set(r + 'hipPitch', P.cH + dir * P.cHA * k2);
      set(r + 'knee', P.cK);
      for (const S2 of ['L', 'R']) {
        set(S2 + 'hipRoll', 0);
        set(S2 + 'hipYaw', 0);
        set(S2 + 'anklePitch', P.cAn);
        set(S2 + 'ankleRoll', 0);
      }
      set('waist', P.cW * e2);
      c.mode = 'crab';
      return;
    }
    if (R[7] > P.flip) {
      // on its back or its side: it rolls itself over onto its front, one knee drawn up and thrown across, the arm on that side flung over
      const sd = tilt * P.rSd > 0 ? 'L' : 'R',
        ot = sd === 'L' ? 'R' : 'L',
        k = sd === 'L' ? -1 : 1;
      c.roll = (c.roll | 0) + 1;
      set(sd + 'hipPitch', P.rHip);
      set(sd + 'knee', P.rKnee);
      set(sd + 'hipRoll', k * P.rRoll);
      set(sd + 'hipYaw', k * P.rYaw);
      set(ot + 'hipPitch', P.rHip2);
      set(ot + 'knee', P.rKnee2);
      set(ot + 'hipRoll', 0);
      set(ot + 'hipYaw', 0);
      set(sd + 'armSwing', P.rArm);
      set(sd + 'elbow', P.rEl);
      set(ot + 'armSwing', P.rArm2);
      set(ot + 'elbow', P.rEl);
      set('waist', k * P.rWaist);
      return;
    }
    if (Math.abs(err) > P.pvOn && R[7] < P.flip) {
      // far off its line: it turns on the spot first. Both forearms stay planted as the pivot, and the legs sweep the hips round:
      // pressed into the ground on the stroke toward the turn, lifted on the way back (Ph: which stroke)
      if (!c.pvS || (Math.abs(err) < 2.4 && !c.pvF)) c.pvS = err > 0 ? 1 : -1;
      c.pw = (c.pw || 0) + dt;
      if (c.pe == null) c.pe = Math.abs(err);
      if (c.pw > 4) {
        if (c.pe - Math.abs(err) < 0.2) {
          c.pvS = -c.pvS;
          c.pvF = 1;
        } else c.pvF = 0;
        c.pw = 0;
        c.pe = Math.abs(err);
      }
      /* it feels whether it is coming round: if 4 s of turning did not bring it 0.2 rad nearer its line, it turns the other way */ const sg2 =
        c.pvS;
      /* near straight behind it keeps the way it began to turn, so it does not dither */ c.pt = (c.pt || 0) + dt;
      if (c.pt > P.pvT) {
        c.pt = 0;
        c.pv = !c.pv;
      }
      const st = c.pv ? 1 : -P.pvB;
      for (const S2 of ['L', 'R']) {
        set(S2 + 'armSwing', P.pvA);
        set(S2 + 'elbow', P.pvE);
        set(S2 + 'hipRoll', (S2 === 'L' ? -1 : 1) * 0 + sg2 * st * P.pvR);
        set(S2 + 'hipYaw', sg2 * st * P.pvY);
        set(S2 + 'hipPitch', c.pv ? P.pvH : P.pvH2);
        set(S2 + 'knee', P.pvK);
        set(S2 + 'anklePitch', 0);
        set(S2 + 'ankleRoll', 0);
      }
      set('waist', sg2 * st * P.pvW);
      c.mode = 'pivot';
      return;
    }
    c.mode = 'crawl';
    if (P.quad) {
      // ON HANDS AND KNEES: chest held up on straight arms, hips over bent knees; a diagonal pair (one arm, the other leg) swings forward while the other pair pushes back.
      // The pair changes when the swinging arm has come through, or after P.qT. Steering: the swing on the side away from the turn is longer.
      c.t += 0;
      const sw = c.ph,
        ot = sw === 'L' ? 'R' : 'L',
        aS = zJ(m, sw + 'armSwing'),
        kS = 1 + P.qS * ec * (sw === 'L' ? -1 : 1);
      if (c.t > P.qT || (aS && !aS.torn && aS.angle < P.aC - P.aA * kS + 0.1 && c.t > 0.15)) {
        c.ph = ot;
        c.t = 0;
        c.n = (c.n | 0) + 1;
      }
      const r = c.ph,
        q = r === 'L' ? 'R' : 'L',
        k2 = 1 + P.qS * ec * (r === 'L' ? -1 : 1);
      set(r + 'armSwing', P.aC - P.aA * k2);
      set(r + 'elbow', P.eS);
      set(q + 'armSwing', P.aC + P.aA * k2);
      set(q + 'elbow', P.eQ);
      set(q + 'hipPitch', P.hC - P.hA * k2);
      set(q + 'knee', P.kQ + P.kL);
      set(r + 'hipPitch', P.hC + P.hA * k2);
      set(r + 'knee', P.kQ);
      for (const S2 of ['L', 'R']) {
        set(S2 + 'hipRoll', 0);
        set(S2 + 'hipYaw', 0);
        set(S2 + 'anklePitch', P.anQ);
        set(S2 + 'ankleRoll', 0);
      }
      set('waist', P.qW * ec);
      c.mode = 'quad';
      return;
    }
    if (P.army && zJ(m, 'LarmAb')) {
      // THE ARMY CRAWL, belly down. One arm reaches overhead along the ground, lifted a little clear, while the knee on the same side draws up and out along the ground;
      // then that forearm presses down and the shoulder sweeps it back to the side and the elbow bends, dragging the trunk up past the planted forearm, while that knee's leg straightens and shoves through
      // the inside of the foot. Then the other side. The stroke changes when the reaching arm has got there (or after P.aT if it cannot), and every stroke is a little different: a seeded wobble on
      // how far it reaches, how hard it presses and how long it takes. Steering: the hand on the side it must turn to plants further out, the other further across.
      const r = c.ph,
        q = r === 'L' ? 'R' : 'L',
        xr = r === 'L' ? 1 : -1,
        aR = zJ(m, r + 'armAb');
      if (!c.jit) c.jit = zJit(s, c.n | 0);
      if (c.t > P.aT * c.jit[2] || (aR && !aR.torn && Math.abs(aR.angle - aR.target) < 0.25 && c.t > P.aMin * P.aT)) {
        c.ph = q;
        c.t = 0;
        c.n = (c.n | 0) + 1;
        c.jit = zJit(s, c.n);
      }
      const R2 = c.ph,
        Q2 = R2 === 'L' ? 'R' : 'L',
        x2 = R2 === 'L' ? 1 : -1,
        jt = c.jit,
        st2 = P.kSt * ec * x2;
      set(R2 + 'armAb', x2 * (P.abR * jt[0] - st2));
      set(R2 + 'armSwing', P.swR);
      set(R2 + 'elbow', P.elA);
      set(Q2 + 'armAb', -x2 * P.abP);
      set(Q2 + 'armSwing', P.swP * jt[1]);
      set(Q2 + 'elbow', P.elB);
      set(R2 + 'hipRoll', x2 * P.lgR);
      set(R2 + 'hipPitch', P.lgH * jt[0]);
      set(R2 + 'knee', P.lgK);
      set(R2 + 'anklePitch', P.lgA);
      set(Q2 + 'hipRoll', -x2 * P.lpR);
      set(Q2 + 'hipPitch', P.lpH);
      set(Q2 + 'knee', P.lpK * jt[1]);
      set(Q2 + 'anklePitch', P.lpA);
      for (const S2 of ['L', 'R']) {
        set(S2 + 'hipYaw', x2 * (S2 === R2 ? 1 : -1) * P.lgY);
        set(S2 + 'ankleRoll', 0);
      }
      set('waist', -x2 * P.aW + P.kW * tilt);
      {
        const o2 = op(g);
        if (o2) {
          const F2 = g.w.F,
            rx = F2[o2.b * S] / MS - tor.pos.x,
            rz = F2[o2.b * S + 2] / MS - tor.pos.z,
            dm = Math.hypot(rx, rz) * MS;
          if (dm < P.gReach) {
            // REACHING FOR HIM from the ground: each hand goes out along the ground the way he is, arm straight; a hand that holds him hauls, sweeping back with the elbow bending, which drags its head to the hold
            const tx = rx * R[0] + rz * R[2],
              ty = rx * R[3] + rz * R[5],
              ab = C.fm.atan2(tx, -ty);
            for (const S2 of ['L', 'R']) {
              const held = m.hold && m.hold[S2];
              if (held) {
                set(S2 + 'armAb', (S2 === 'L' ? 1 : -1) * P.abP);
                set(S2 + 'armSwing', P.swP);
                set(S2 + 'elbow', -2.2);
              } else if (S2 === R2 || dm < P.gNear) {
                set(S2 + 'armAb', S2 === 'L' ? Math.max(-0.2, Math.min(2.9, ab)) : Math.max(-2.9, Math.min(0.2, ab)));
                set(S2 + 'armSwing', -0.25);
                set(S2 + 'elbow', -0.15);
              }
            }
            c.mode = 'reach';
          }
        }
      } /* the stroke goes on: the reaching hand goes for him instead of straight ahead; within arm's length both do */
      if (c.mode !== 'reach') c.mode = 'army';
      return;
    }
    const Ph = c.ph,
      Q = Ph === 'L' ? 'R' : 'L',
      aP = zJ(m, Ph + 'armSwing'),
      aQ = zJ(m, Q + 'armSwing'),
      tP = P.T * (1 + P.kT * ec * (Ph === 'L' ? 1 : -1)); // steering: the arm on the side it must turn to pulls longer
    if (c.t > tP || ((aP.torn || aP.angle < P.reach + 0.3) && (aQ.torn || aQ.angle > P.pull - 0.25))) {
      c.ph = Q;
      c.t = 0;
      c.n = (c.n | 0) + 1;
    }
    const r = c.ph,
      q = r === 'L' ? 'R' : 'L',
      sr = r === 'L' ? -1 : 1;
    set(r + 'armSwing', P.reach + P.kRe * ec * sr);
    set(r + 'elbow', P.elR);
    set(q + 'armSwing', P.pull);
    set(q + 'elbow', P.elP);
    set('waist', sr * P.roll + P.kW * tilt);
    set(r + 'hipPitch', P.hipF);
    set(r + 'knee', P.kneeF);
    set(q + 'hipPitch', P.hipP);
    set(q + 'knee', P.kneeP);
    set(r + 'anklePitch', P.anR);
    set(q + 'anklePitch', P.anP);
    set(r + 'hipRoll', sr * P.hRr + P.kAR * tilt);
    set(q + 'hipRoll', -sr * P.hRp + P.kAR * tilt);
    for (const S2 of ['L', 'R']) {
      set(S2 + 'hipYaw', P.kY * ec);
      set(S2 + 'ankleRoll', 0);
    }
  }
  function zYaw(mech) {
    return C.fm.atan2(mech.hull.R[6], mech.hull.R[8]);
  }
  // what the readout shows: each joint's wear (version 15's wound rule), 0 to 100. Head is 0 once a hard blow has ended it.
  const ZPRT = {
    21: 'Larm',
    22: 'Rarm',
    16: 'head',
    13: 'torso',
    0: 'torso',
    17: 'torso',
    18: 'torso',
    14: 'Larm',
    19: 'Larm',
    15: 'Rarm',
    20: 'Rarm',
    1: 'Lleg',
    2: 'Lleg',
    3: 'Lleg',
    4: 'Lleg',
    5: 'Lleg',
    6: 'Lleg',
    7: 'Rleg',
    8: 'Rleg',
    9: 'Rleg',
    10: 'Rleg',
    11: 'Rleg',
    12: 'Rleg',
  };
  function zHealthM(m, e) {
    const D = (e && e.zDam) || {},
      J0 = (n) => {
        let v = 1;
        for (const j of m.joints) if (n.indexOf(j.name) >= 0) v = Math.min(v, j.torn ? 0 : j.jHealth);
        return Math.round(v * 100);
      },
      J = (n, pt) => Math.min(J0(n), Math.round(100 * (1 - (D[pt] || 0)))),
      leg = (S) => ['hipYaw', 'hipRoll', 'hipPitch', 'knee', 'anklePitch', 'ankleRoll'].map((q) => S + q);
    return {
      head: e && e.st === ST.DOWN && e.cause === 'head' ? 0 : Math.max(5, Math.round(100 * (1 - (D.head || 0)))),
      torso: J(['waist'], 'torso'),
      Larm: J(['LarmSwing'], 'Larm'),
      Rarm: J(['RarmSwing'], 'Rarm'),
      Lleg: J(leg('L'), 'Lleg'),
      Rleg: J(leg('R'), 'Rleg'),
    };
  }
  const ZJOB = {};
  function zWork() {} // no searches any more: kept so the page's frame loop needs no change
  // one game step of it: its orders, four of its own steps, then time stops for it when its order has run out
  function zTick(g) {
    // every zombie gets its orders, then their one world steps, then each takes stock (version 62)
    const s = g.s,
      zw = s.zw;
    if (!zw) return;
    const Z = zEnts(g);
    if (!Z.length || Z.every((e) => e.park)) return;
    mscale(1);
    for (const e of Z) zPre(g, e, zOf(g, e));
    const all = { links: [] };
    for (const m of zw.mechs) for (const b of m.links) all.links.push(b);
    for (let k = 0; k < MSUB; k++) {
      Mx.stepWorld(zw, (cw) => mechContacts(g, cw, all));
      if (!zw.mechs[0].frozen) mechAfter(g, zw, zw.mechs[0]);
      for (let i = 1; i < zw.mechs.length; i++)
        if (zw.mechs[i].zd && s.yard && !zw.mechs[i].frozen) zHold(g, zw, zw.mechs[i]);
      zTouch(g, zw);
      for (const m of zw.mechs) mechSync(g, m);
    }
    zw.events.length = 0;
    for (const e of Z) zPost(g, e, zOf(g, e));
    mscale(0);
  }
  // FROZEN (version 65): a zombie that has not yet seen, heard or smelt him is held by rule where it stands: its body is not stepped, its joints not solved,
  // its controller not run. Its links stay solid, so rounds, blows and bodies still meet it. It wakes into full physics when its senses pick him up,
  // when it is struck, or when something moving touches it (Rook, another zombie, a thrown or falling thing).
  function zFreeze(g, e, on) {
    const m = zOf(g, e);
    if (!m || !!m.frozen === !!on) return;
    m.frozen = on ? 1 : 0;
    for (const b of m.links) {
      b.frozen = on ? 1 : 0;
      b._zm = m;
      {
        b.v.x = b.v.y = b.v.z = 0;
        b.w.x = b.w.y = b.w.z = 0;
      }
    }
  }
  // a held zombie turned on the spot by rule to face its first leg (version 65): every part of it turned together about its middle, as it stands
  function zTurnHeld(g, m, want) {
    let d = want - zYaw(m);
    while (d > C.fm.PI) d -= C.fm.TAU;
    while (d < -C.fm.PI) d += C.fm.TAU;
    if (Math.abs(d) < 0.03) return;
    const c = C.fm.cos(d),
      sn = C.fm.sin(d),
      cw = C.fm.cos(d / 2),
      sy = C.fm.sin(d / 2),
      hx = m.hull.pos.x,
      hz = m.hull.pos.z,
      rp = (P) => {
        const rx = P.x - hx,
          rz = P.z - hz;
        P.x = hx + rx * c + rz * sn;
        P.z = hz - rx * sn + rz * c;
      };
    for (const b of m.links) {
      rp(b.pos);
      const q = b.q,
        x = q.x,
        y = q.y,
        z = q.z,
        w = q.w;
      q.x = cw * x + sy * z;
      q.y = cw * y + sy * w;
      q.z = cw * z - sy * x;
      q.w = cw * w - sy * y;
      zqR(q, b.R);
    }
    const st = m.state;
    st.heading += d;
    st.headingT += d;
    if (st.pelvis) rp(st.pelvis);
    for (const k of ['L', 'R'])
      if (st.prints && st.prints[k]) {
        rp(st.prints[k]);
        st.prints[k].yaw += d;
      }
    st.stopPlan = null;
    mechSync(g, m);
  }
  function zqR(q, R) {
    const x = q.x,
      y = q.y,
      z = q.z,
      w = q.w,
      x2 = x + x,
      y2 = y + y,
      z2 = z + z,
      xx = x * x2,
      xy = x * y2,
      xz = x * z2,
      yy = y * y2,
      yz = y * z2,
      zz = z * z2,
      wx = w * x2,
      wy = w * y2,
      wz = w * z2;
    R[0] = 1 - (yy + zz);
    R[1] = xy + wz;
    R[2] = xz - wy;
    R[3] = xy - wz;
    R[4] = 1 - (xx + zz);
    R[5] = yz + wx;
    R[6] = xz + wy;
    R[7] = yz - wx;
    R[8] = 1 - (xx + yy);
  } /* the machine's own quaternion to matrix, column by column */
  const ZG = { hunt: 2, give: 25 }; // seconds: 'hunting' while it has sensed him within the last 2 s; it gives up after 25 s with no sight, sound or smell of him (both my guesses)
  function zStirs(m) {
    const v = m.hull.v;
    return (v.x * v.x + v.y * v.y + v.z * v.z) / 4 > 0.04;
  } // its middle moving faster than 0.2 m/s (solver speeds are twice real ones); standing, its balance keeps the limbs stirring a little, so the middle is what is asked
  function zAlert(g, e, why) {
    e.senseT = g.s.steps | 0;
    e.zst = 'hunting';
    if (!e.noticed) {
      e.noticed = 1;
      e.noticedBy = why;
    }
    zFreeze(g, e, false);
  }
  function zTouch(g, zw) {
    if (!zw.mechs.some((m) => m.frozen)) return;
    for (const c of zw.contacts) {
      for (const [p, q] of [
        [c.a, c.b],
        [c.b, c.a],
      ]) {
        if (!p || !p.frozen || !q) continue;
        const m = p._zm;
        const mover = q._zm
          ? q._zm !== m && !q._zm.frozen
          : q.kind === 'prop' && q.dyn && q.v.x * q.v.x + q.v.y * q.v.y + q.v.z * q.v.z > 0.01;
        if (mover) {
          const e = g.s.ents[m.eid];
          if (e) zAlert(g, e, 'touch');
        }
      }
    }
  }
  function zPre(g, e, mech) {
    const s = g.s,
      zw = s.zw;
    const a = e.act,
      fallen = Mx.mechFallen(mech);
    if (a) a.t++;
    if (e.st !== ST.DOWN && !fallen) {
      if (e.settle > 0) {
        e.settle--;
        Mx.mechCommand(mech, { travel: 0, lateral: 0 });
      } else if (s.yard && zLunge(g, e, mech)) {
        /* lunging: the leap owns the body */
      } else if (a && a.ty === 'zgo') {
        const hx = mech.hull.pos.x * MS,
          hz = mech.hull.pos.z * MS,
          dx = a.tx - hx,
          dz = a.tz - hz,
          d = Math.sqrt(dx * dx + dz * dz),
          want = C.fm.atan2(dx, dz);
        let err = want - zYaw(mech);
        while (err > C.fm.PI) err -= C.fm.TAU;
        while (err < -C.fm.PI) err += C.fm.TAU;
        const standing = mech.state.mode === 'STAND',
          over = a.until == null && a.t >= a.dur; // with time running (until set) its order runs on until time stops
        if (over || d < ZD.reach) {
          Mx.mechCommand(mech, { travel: 0, lateral: 0 });
          if (mech.state.aboutFace && mech.state.afLive) zEndPivot(mech);
        } // there, or out of time: it stops
        else if (ZD.feed)
          zFeed(zw, mech, e, dx / (d || 1), dz / (d || 1), err); // steered the way coldsnap's own game steers its machine from a stick
        else if (Math.abs(err) > ZD.turnTol) {
          if (standing) Mx.mechCommand(mech, { travel: 0, lateral: 0, heading: want });
          else Mx.mechCommand(mech, { travel: 0, lateral: 0 });
        } // far off its line: it halts, then turns on the spot
        else Mx.mechCommand(mech, { travel: ZD.pace, lateral: 0, heading: want }); // on its line: it walks, steering a little as it goes
        if (a.until == null && a.t >= a.dur + ZD.halt) e.act = null;
      } else {
        Mx.mechCommand(mech, { travel: 0, lateral: 0 });
        if (a && a.until == null) e.act = null;
      }
    } else if (a && a.until == null) e.act = null;
    if (fallen && e.st !== ST.DOWN && s.yard && !ZD.noCrawl) zCrawl(g, e, mech);
    else if (mech._crawl) zCrawlEnd(mech);
    if (e.noRise && mech.state) {
      mech.state._downT2 = 0;
      if (mech.right) {
        mech.right = null;
        for (const th of mech.thrusters) th.cmd = 0;
      }
    } /* too hurt to stand: its jets do not right it */
    if (s.yard && e.st !== ST.DOWN) {
      zReach(g, e, mech);
      zLean(g, e, mech);
    }
    if (e.st === ST.DOWN && mech.hold) mech.hold = {}; /* ended, its hands let go */
    e.run = (e.run | 0) + 1;
    if (mech.elbows && !mech._crawl)
      for (const sd in mech.elbows)
        mech.elbows[sd].target =
          ZD.elbowT; /* its elbows held a little bent, forearms forward: a held pose, not a played motion */
  }
  function zPost(g, e, mech) {
    const s = g.s,
      zw = s.zw;
    {
      let q = 0;
      for (const th of mech.thrusters) q += th.cur;
      e.thrSum = (e.thrSum || 0) + q;
      e.thrN = (e.thrN | 0) + 1;
      if (q > (e.thrPeak || 0)) e.thrPeak = q;
    } // how hard its rockets work, for the record
    if (Mx.mechFallen(mech) && !e.downMsg && e.st !== ST.DOWN) {
      e.downMsg = 1;
      e.falls = (e.falls | 0) + 1;
    }
    {
      let n = 0;
      for (const j of mech.joints) if (j.torn) n++;
      if (n !== (e.tornN | 0)) zAfter(g, e, mech, zCr(mech));
    } // a joint torn under load: its limb is a loose body now
    let v2 = 0;
    for (const b of mech.links) {
      const q = b.v.x * b.v.x + b.v.y * b.v.y + b.v.z * b.v.z;
      if (q > v2) v2 = q;
    }
    const fl = Mx.mechFallen(mech),
      tipping = !fl && mech.hull.R[4] < 0.9,
      late = s.res && s.res.steps > 800,
      live = e.act && e.act.until != null;
    e.still = (fl || e.st === ST.DOWN) && v2 < 0.02 ? e.still + 1 : 0;
    if (
      late ||
      (live ? e.act.t >= e.act.until : fl || e.st === ST.DOWN ? e.still > 12 : !e.act && !tipping && e.run >= 45)
    ) {
      e.park = 1;
      e.still = 0;
      e.run = 0;
    }
  }
  function zWake(g) {
    if (g.s.still) return;
    for (const e of zEnts(g))
      if (e.park) {
        e.park = 0;
        e.still = 0;
        e.run = 0;
      }
  }
  // coldsnap's machine has no way to climb up by itself, so this one step is a rule, not physics: set back on its feet facing Rook

  // WHAT THE CHARACTER SEES (the yard): a cone of SIGHT.cone from his eyes, the way his body faces (where he aims, or where he walks), out to SIGHT.far, blocked by
  // anything solid at eye height; and anything within SIGHT.near of him, which he senses without looking. The cone's width and the near ring are my choices.
  const OSEE = { cone: (120 * Math.PI) / 180, far: 40, near: 1.2, eye: 0.65 };
  function eyeOf(g, o) {
    const F = g.w.F,
      b = o.b * S;
    return [F[b + O.PX], F[b + O.PY] + F[b + O.HY] * OSEE.eye, F[b + O.PZ]];
  }
  function sightRay(g, o, E, dx, dy, dz, far, stat) {
    // stat: for the drawn view: the zombie's own body (and rounds in flight) do not cast a shadow, so it never hides itself // how far his eyes see along a line: his own body and the rifle in his hands do not block his view
    const w = g.w,
      gb = o.gun && o.gun.b != null ? o.gun.b : -1;
    let t0 = 0;
    for (let k = 0; k < 12; k++) {
      const hb = w.raycastSolid(E[0] + dx * t0, E[1] + dy * t0, E[2] + dz * t0, dx, dy, dz, far - t0, o.b);
      if (hb < 0) return { t: far, hb: -1 };
      const t = t0 + w.rayT;
      if (
        hb !== gb &&
        !(stat && (w.I[hb * NI + IO.KD] === K.SHOT || (g.s.ents[w.I[hb * NI + IO.OW]] || {}).t === 'zdead'))
      )
        return { t, hb };
      t0 = t + 0.02;
    }
    return { t: far, hb: -1 };
  }
  function seesPt(g, o, x, y, z, own) {
    // can he see the point x,y,z? own: an entity whose own bodies do not block the view of it
    const w = g.w,
      E = eyeOf(g, o);
    let dx = x - E[0],
      dy = y - E[1],
      dz = z - E[2];
    const d = Math.hypot(dx, dy, dz) || 1e-6;
    if (Math.hypot(dx, dz) < OSEE.near) return true;
    if (d > OSEE.far) return false;
    const f = fwdOf(w, o.b),
      c = (dx * f[0] + dz * f[2]) / (Math.hypot(dx, dz) || 1e-6);
    if (c < Math.cos(OSEE.cone / 2)) return false;
    dx /= d;
    dy /= d;
    dz /= d;
    const hb = sightRay(g, o, E, dx, dy, dz, d - 0.05).hb;
    if (hb < 0) return true;
    const oe = w.I[hb * NI + IO.OW];
    return own != null && oe === own;
  }
  function seesZ(g, ze) {
    if (ze === undefined) return zEnts(g).some((z) => seesZ(g, z)); // does he see any part of the yard's zombie: its head, its chest, its hips, or a hand or foot
    const s = g.s,
      o = op(g),
      e = ze,
      zm = zOf(g, ze);
    if (!o || !zm || !e || !alive(o)) return false;
    for (const i of [16, 13, 0, 6, 12, 19, 20]) {
      const b = zm.links[i];
      if (b && seesPt(g, o, b.pos.x / 4, b.pos.y / 4, b.pos.z / 4, e.id)) return true;
    }
    return false;
  }
  function zRiseNow(g, e) {
    if (e.noRise) {
      e.fellT = 0;
      return;
    } // a broken leg bone, a cut spine or a leg torn off: no rule stands it up
    const s = g.s,
      w = g.w,
      zm = zOf(g, e),
      ro = op(g);
    e.fell = 0;
    e.fellT = 0;
    e.downMsg = 0;
    e.rises = (e.rises | 0) + 1;
    mscale(1);
    zCrawlEnd(zm);
    {
      const RG = Mx.RIG,
        keep = JSON.stringify(RG);
      RG.hipX = ZBODY.hipX;
      RG.foot.hx = ZBODY.footHx;
      RG.foot.hz = ZBODY.footHz;
      RG.hull.hx = ZBODY.hullHx;
      if (ZD.slim) {
        if (ZBODY.hullHz) RG.hull.hz = ZBODY.hullHz;
        RG.upper = ZBODY.upper;
      }
      Mx.respawnMech(
        s.zw,
        zm,
        zm.hull.pos.x,
        zm.hull.pos.z,
        C.fm.atan2(w.F[ro.b * S] - zm.hull.pos.x * MS, w.F[ro.b * S + 2] - zm.hull.pos.z * MS),
      );
      Object.assign(RG, JSON.parse(keep));
      delete RG.upper;
    }
    if (ZD.fresh) {
      s.zw.warm.clear();
      const yw = zm.state.heading;
      zm.state = {
        mode: 'STAND',
        phase: 'DS',
        t: 0,
        swing: null,
        lastSwing: 'R',
        ramp: 1,
        cmd: { f: 0, l: 0 },
        cmdT: { f: 0, l: 0 },
        heading: yw,
        headingT: yw,
        pelvis: { x: 0, z: 0 },
        prints: {},
        hold: {},
        holdCop: {},
        stopping: false,
        stopPlan: null,
        settled: 0,
      };
      Mx.placeMech(s.zw, zm, zm.hull.pos.x, zm.hull.pos.z, yw);
      for (const th of zm.thrusters) {
        th.cur = 0;
        th.cmd = 0;
        th.eC = { x: th.e.x, y: th.e.y, z: th.e.z };
        th.eT = { x: th.e.x, y: th.e.y, z: th.e.z };
      }
    } // its controller starts afresh, as when it was first built
    for (let i = 0; i < 480; i++) Mx.stepWorld(s.zw, null); // and it settles on its feet as it did when it was first placed (no game time passes: part of the same rule)
    mechSync(g, zm);
    mscale(0);
    e.park = 0;
    e.still = 0;
    e.run = 0;
    e.settle = ZD.settle | 0; // stood up, it stands still a moment and lets its legs take the crouch before it sets off
  }
  // it goes for Rook, by what it senses of him in the yard (sight, hearing, smell on the wind). Fallen, it lies ZD.rise turns and is then set back on its feet.
  function planZ(g, e) {
    const s = g.s,
      mech = zOf(g, e);
    if (e.st === ST.DOWN) return null;
    const o = op(g);
    if (s.yard && s.wind0 && !s.old && o && alive(o)) {
      // WHAT IT KNOWS OF HIM (versions 65 and 68): sight, a sound he made, his smell; it notices, hunts, searches, and gives up
      const now = s.steps | 0;
      e.knowBy = null;
      const t = zSense(g, e, o) || [px(g, o.b), pz(g, o.b)],
        x = mech.hull.pos.x * 0.25,
        z =
          mech.hull.pos.z *
          0.25; /* 0.25: the yard's machine scale (MS is not set to it outside the zombie's own step) */
      const heard = e.heardAt != null && e.heardAt > (e.heardChk == null ? -1 : e.heardChk);
      e.heardChk = now;
      const fresh = e.knowBy === 'sight' || e.knowBy === 'smell' || heard;
      if (!e.knowBy) e.knowBy = 'know';
      if (fresh) {
        e.senseT = now;
        if (!e.noticed) {
          e.noticed = 1;
          e.noticedBy = heard ? 'hearing' : e.knowBy;
        }
      }
      if (e.noticed && now - (e.senseT | 0) > ZG.give * 60) {
        e.noticed = 0;
        e.know = null;
        e.wp = null;
        e.calmT = now;
      } /* nothing of him for ZG.give seconds: it gives up where it is (version 68) */
      e.zst = !e.noticed ? 'unaware' : now - (e.senseT | 0) < ZG.hunt * 60 ? 'hunting' : 'searching';
      const fallen = Mx.mechFallen(mech);
      if (!e.noticed) {
        if (!mech.frozen && !zStirs(mech) && (fallen || mech.state.mode !== 'FALLEN')) zFreeze(g, e, true);
        return fallen ? null : { ty: 'zgo', tx: x, tz: z, ex: x, ez: z };
      } /* unaware: it stands, or lies, where it is, and once at rest it is held there by rule, as at the start */
      if (mech.frozen) {
        if (!fallen) {
          let W = t;
          if (!lineFree(g.M, x, z, t[0], t[1])) {
            const wp = stepToward(g.M, x, z, t[0], t[1], 40);
            if (wp) W = [wp[0], wp[1]];
          }
          if (!G.game._noTurn) zTurnHeld(g, mech, C.fm.atan2(W[0] - x, W[1] - z));
        }
        zFreeze(g, e, false);
      } /* held and now aware: turned to its first leg while still held, then let go */
      if (fallen) return { ty: 'zrise', ex: px(g, e.b), ez: pz(g, e.b) };
      let W = t;
      if (!lineFree(g.M, x, z, t[0], t[1])) {
        const P = e.wp;
        if (
          P &&
          Math.hypot(P[0] - x, P[1] - z) > 1.5 &&
          Math.hypot(P[2] - t[0], P[3] - t[1]) < 2 &&
          lineFree(g.M, x, z, P[0], P[1])
        )
          W = [P[0], P[1]];
        else {
          const wp = stepToward(g.M, x, z, t[0], t[1], 40);
          if (wp) W = [wp[0], wp[1]];
        }
        e.wp = [W[0], W[1], t[0], t[1]];
      } else e.wp = null; /* the route round the containers and vehicles; a corner is kept until it is within 1.5 m */
      return { ty: 'zgo', tx: W[0], tz: W[1], ex: t[0], ez: t[1] };
    }
    if (Mx.mechFallen(mech)) return { ty: 'zrise', ex: px(g, e.b), ez: pz(g, e.b) };
    if (!o || !alive(o)) return null;
    return { ty: 'zgo', tx: px(g, o.b), tz: pz(g, o.b), ex: px(g, o.b), ez: pz(g, o.b) };
  }
  // a round or a swing that strikes it: the blow lands on the struck part and its joints carry it or not. A hard blow on the
  // head ends it; blows near a joint weaken that joint's muscle, and a joint worn through lets the limb come away. It keeps coming with what is left.
  // =============================== ROUNDS AS REAL MATERIAL =================================
  // A round that reaches the zombie is worked out at its real weight and speed along its real line through each body part it meets.
  // In flesh and in bone it is slowed by the material's own strength and by pushing the material aside (density x speed squared):
  //   v(x)^2 = (v0^2 + b/a) e^(-2 a x) - b/a,   a = density x Cd x area / (2 x mass),   b = strength x area / mass.
  // It stops where v reaches 0, or leaves the far side with what speed is left and carries on. Every number below is a design choice, not a measured table.
  const RND = {
    // m kg, v m/s at the muzzle, d m across, cd: drag in the body with its yaw or spread counted in, wr: radius of crushed tissue as a multiple of the round's own
    r22: { n: '.22 round', m: 0.0026, v: 330, d: 0.0056, cd: 1.0, wr: 1.5 },
    rev: { n: '.38 round', m: 0.0102, v: 260, d: 0.009, cd: 0.8, wr: 1.2 },
    shot: { n: 'buckshot pellet', m: 0.0035, v: 370, d: 0.0084, cd: 0.47, wr: 1.0 },
    hunt: { n: 'rifle round', m: 0.0097, v: 820, d: 0.0123, cd: 0.9, wr: 3.0 }, // a soft point, counted at its opened width
    frag: { n: 'grenade fragment', m: 0.0006, v: 1400, d: 0.0055, cd: 1.6, wr: 1.5 }, // a notched-wire or cast-body fragment: weight and speed are my numbers in the published range
    p45: { n: '.45 round', m: 0.0149, v: 253, d: 0.01148, cd: 0.8, wr: 1.2 }, // 230 grain full metal jacket at about 830 ft/s, the common published load; drag in flesh and crush width as the .38's (my numbers)
    ar: { n: '5.56 round', m: 0.0036, v: 990, d: 0.0057, cd: 1.1, wr: 2.5 }, // 55 grain at 990 m/s, as the published load; its drag in flesh (it yaws and breaks up) is my number
    xbow: { n: 'bolt', m: 0.026, v: 100, d: 0.0124, db: 0.006, cd: 0.5, wr: 1.3 }, // db: the width of its point, which is all that meets bone
  };
  const MAT = { flesh: { rho: 1040, s: 1.0e6 }, bone: { rho: 1900, s: 150e6 }, brain: { rho: 1040, s: 0.3e6 } };
  const ZBONE = { thigh: 0.014, shank: 0.012, uarm: 0.011, farm: 0.009, hand: 0.008, foot: 0.012 }; // radius of the bone down the middle of each limb part, m
  const ZBREAK = { thigh: 80, shank: 60, uarm: 50, farm: 30, hand: 15, foot: 25, spine: 40 }; // energy into the bone that breaks it, joules
  const ZMUS = {
    uarm: ['elbow', 'shF', 'shA'],
    farm: ['wrist', 'elbow'],
    hand: ['wrist'],
    thigh: ['knee', 'hipF', 'hipA', 'hipY'],
    shank: ['ankle', 'ankR', 'knee'],
    foot: ['ankle', 'ankR'],
  }; // the joints each limb part's muscle works
  const ZPARTN = {
    head: 'head',
    chest: 'chest',
    pelvis: 'belly',
    uarm: 'upper arm',
    farm: 'forearm',
    hand: 'hand',
    thigh: 'thigh',
    shank: 'shin',
    foot: 'foot',
  };
  // NERVES. Each runs down a limb part as a cord at a set place in its cross-section (x toward the outside of the limb, z to its front, metres from the
  // bone's line; y the stretch of the part it runs through). A wound channel or an edge that passes through the cord cuts it, and the muscles it drives
  // go silent. Each muscle group turns its joint one way only, so a cut nerve takes away the joint's strength in that one direction (P: toward a larger
  // joint angle, N: toward a smaller one; knee P bends it, N straightens it; ankle P points the toes, N lifts them; hip P swings the thigh back, N forward;
  // elbow P straightens it, N bends it). Places, widths and shares are my reading of the human limb, not measured; they are guesses.
  const NERVE = {
    thigh: [
      {
        n: 'sciatic',
        x: 0,
        z: -0.03,
        r: 0.007,
        y0: -1,
        y1: 1,
        cut: { knee: [1, 0], ankle: [1, 1], ankR: [1, 1], hipF: [0.4, 0] },
        say: 'the big nerve at the back of the thigh cut: the knee cannot bend and the foot hangs',
      },
      {
        n: 'femoral',
        x: -0.02,
        z: 0.03,
        r: 0.006,
        y0: 0.07,
        y1: 1,
        cut: { knee: [0, 1], hipF: [0, 0.3] },
        say: 'the nerve at the front of the thigh cut: the knee cannot straighten',
      },
    ],
    shank: [
      {
        n: 'tibial',
        x: 0,
        z: -0.022,
        r: 0.004,
        y0: -1,
        y1: 1,
        cut: { ankle: [1, 0], ankR: [0.5, 0.5] },
        say: 'the nerve at the back of the shin cut: the toes cannot push off',
      },
      {
        n: 'peroneal',
        x: 0.035,
        z: -0.01,
        r: 0.004,
        y0: 0.15,
        y1: 1,
        cut: { ankle: [0, 1], ankR: [0.5, 0.5] },
        say: 'the nerve below the knee cut: the foot cannot lift',
      },
      {
        n: 'deep peroneal',
        x: 0.015,
        z: 0.02,
        r: 0.003,
        y0: -1,
        y1: 0.15,
        cut: { ankle: [0, 1] },
        say: 'the nerve at the front of the shin cut: the foot cannot lift',
      },
    ],
    uarm: [
      {
        n: 'radial',
        x: 0.01,
        z: -0.02,
        r: 0.004,
        y0: -0.08,
        y1: 0.05,
        cut: { elbow: [0.5, 0], wrist: [0.5, 0.5] },
        say: 'the nerve behind the upper arm cut: the elbow is weak to straighten and the hand droops',
      },
      {
        n: 'arm bundle',
        x: -0.022,
        z: 0,
        r: 0.006,
        y0: -1,
        y1: 1,
        cut: { elbow: [0, 0.8], wrist: [0.5, 0.5] },
        say: 'the nerves inside the upper arm cut: the elbow cannot bend and the grip is weak',
      },
    ],
    farm: [
      {
        n: 'median',
        x: 0,
        z: 0.015,
        r: 0.003,
        y0: -1,
        y1: 1,
        cut: { wrist: [0.35, 0.35] },
        say: 'a nerve in the forearm cut: the wrist is weaker',
      },
      {
        n: 'ulnar',
        x: -0.02,
        z: 0.01,
        r: 0.003,
        y0: -1,
        y1: 1,
        cut: { wrist: [0.15, 0.15] },
        say: 'a nerve in the forearm cut: the wrist is weaker',
      },
      {
        n: 'forearm radial',
        x: 0.02,
        z: 0.005,
        r: 0.002,
        y0: -1,
        y1: 1,
        cut: { wrist: [0.4, 0.4] },
        say: 'a nerve in the forearm cut: the wrist is weaker',
      },
    ],
  };
  // does the wound at this point (part axes) of this part, rw wide either side, cut one of its nerves? Returns the words for any newly cut.
  function zNerve(cr, b, c, rw) {
    const L = NERVE[b.seg];
    if (!L) return null;
    const S = b.nm[0],
      lat = S === 'L' ? 1 : -1,
      hy = b.hy / 4;
    cr.nv = cr.nv || {};
    let said = null;
    for (const N of L) {
      const k = S + N.n;
      if (cr.nv[k] || c[1] < N.y0 * hy || c[1] > N.y1 * hy) continue;
      const dx = c[0] - N.x * lat,
        dz = c[2] - N.z;
      if (dx * dx + dz * dz < (N.r + rw) * (N.r + rw)) {
        cr.nv[k] = 1;
        said = (said ? said + ', ' : '') + N.say;
      }
    }
    return said;
  }
  // each joint's strength left in each direction, from the nerves cut so far
  function zNerveMul(cr) {
    for (const j of cr.joints) {
      j.hP = 1;
      j.hN = 1;
    }
    if (!cr.nv) return;
    for (const seg in NERVE)
      for (const N of NERVE[seg])
        for (const S of ['L', 'R']) {
          if (!cr.nv[S + N.n]) continue;
          for (const k in N.cut) {
            const j = cr.J[S + k];
            if (!j) continue;
            j.hP *= 1 - N.cut[k][0];
            j.hN *= 1 - N.cut[k][1];
          }
        }
  }
  // what the round is in at a point inside a part (the part's own axes, metres; +y is up the part, +z is its front)
  function zMat(seg, x, y, z, hx, hy, hz) {
    const rb = ZBONE[seg];
    if (rb) return (seg === 'foot' ? x * x + y * y : x * x + z * z) < rb * rb ? 'bone' : 'flesh';
    if (seg === 'head') {
      const t = 0.006,
        inner = Math.abs(x) < hx - t && Math.abs(y) < hy - t && Math.abs(z) < hz - t,
        cran = y > -hy * 0.35;
      return inner ? (cran ? 'brain' : 'flesh') : cran || Math.abs(x) > hx - t ? 'bone' : 'flesh';
    }
    if (seg === 'chest' || seg === 'pelvis') {
      const sx = x,
        sz = z + hz - 0.035;
      if (sx * sx + sz * sz < 0.02 * 0.02 && (seg === 'chest' || y > 0)) return 'spine';
      if (seg === 'chest') {
        const wall = Math.abs(x) > hx - 0.01 || Math.abs(z) > hz - 0.01;
        if (wall) {
          if (z > hz - 0.012 && Math.abs(x) < 0.02) return 'bone';
          const f = (y + hy) / 0.035;
          if (f - Math.floor(f) < 0.4) return 'bone';
        }
        return 'flesh';
      }
      if (Math.abs(x) > hx - 0.012 || (z < -hz + 0.015 && Math.abs(x) < 0.05)) return 'bone';
    }
    return 'flesh';
  }
  function zHealth(cr) {
    // each part's health, 0 to 100, read off what has really been done to it
    const M = cr.mus || {},
      B = cr.broken || {},
      limb = (S, segs) =>
        segs.some((q) => B[S + q] || cr.lost[S + q])
          ? 0
          : Math.round(100 * segs.reduce((a, q) => a * (M[S + q] == null ? 1 : M[S + q]), 1));
    return {
      head: cr.brain ? 0 : Math.round(100 * (M.head == null ? 1 : M.head)),
      torso: cr.spine ? 0 : Math.round(100 * (M.chest == null ? 1 : M.chest) * (M.pelvis == null ? 1 : M.pelvis)),
      Larm: limb('L', ['uarm', 'farm', 'hand']),
      Rarm: limb('R', ['uarm', 'farm', 'hand']),
      Lleg: limb('L', ['thigh', 'shank', 'foot']),
      Rleg: limb('R', ['thigh', 'shank', 'foot']),
    };
  }
  function fxPush(g, f) {
    if (g.fx && g.fx.length < 300) g.fx.push(f);
  } // what the page draws for a hit (blood, dust, sparks). Only the live game has g.fx; it never touches the simulation
  function zRound(g, e, cr, pe, x, y, z) {
    const s = g.s,
      w = g.w,
      R = RND[pe.wid],
      d = pe.dir,
      A0 = (Math.PI * R.d * R.d) / 4,
      AB = R.db ? (Math.PI * R.db * R.db) / 4 : A0,
      rw = (R.wr * R.d) / 2;
    let A = A0;
    pe.zdone = 1;
    zWake(g);
    let v = pe.vr || R.v;
    const v0 = v,
      ox = x - d[0] * 0.6,
      oy = y - d[1] * 0.6,
      oz = z - d[2] * 0.6; // a point on its line, before the body
    // every part its straight line crosses, nearest first
    const hits = [];
    for (const b of cr.links) {
      if (!ZPARTN[b.seg] || cr.lost[b.nm]) continue;
      const Rm = b.R,
        hx = b.hx / 4,
        hy = b.hy / 4,
        hz = b.hz / 4,
        rx = ox - b.pos.x / 4,
        ry = oy - b.pos.y / 4,
        rz = oz - b.pos.z / 4;
      const p = [
          rx * Rm[0] + ry * Rm[1] + rz * Rm[2],
          rx * Rm[3] + ry * Rm[4] + rz * Rm[5],
          rx * Rm[6] + ry * Rm[7] + rz * Rm[8],
        ],
        q = [
          d[0] * Rm[0] + d[1] * Rm[1] + d[2] * Rm[2],
          d[0] * Rm[3] + d[1] * Rm[4] + d[2] * Rm[5],
          d[0] * Rm[6] + d[1] * Rm[7] + d[2] * Rm[8],
        ],
        h = [hx, hy, hz];
      let t0 = -1e9,
        t1 = 1e9,
        ax = 0,
        ok = true;
      for (let i = 0; i < 3; i++) {
        if (Math.abs(q[i]) < 1e-9) {
          if (Math.abs(p[i]) > h[i]) {
            ok = false;
            break;
          }
          continue;
        }
        let a = (-h[i] - p[i]) / q[i],
          c = (h[i] - p[i]) / q[i];
        if (a > c) {
          const t = a;
          a = c;
          c = t;
        }
        if (a > t0) {
          t0 = a;
          ax = i;
        }
        if (c < t1) t1 = c;
      }
      if (ok && t1 > t0 && t1 > 0) hits.push({ b, p, q, h, t0: Math.max(0, t0), t1, ax });
    }
    hits.sort((a, c) => a.t0 - c.t0);
    const ball = (px_, py_, pz_, dir, sp) => {
      w.setPose(pe.b, px_, py_, pz_, 1, 0, 0, 0);
      const k = (flyW(g, pe.wid).v * sp) / R.v;
      w.setVel(pe.b, dir[0] * k, dir[1] * k, dir[2] * k);
      pe.vr = sp;
    };
    if (!hits.length) {
      radio(g, 'MOTH', R.n + ' went past it: close, but its line touched nothing.');
      ball(x + d[0] * 0.4, y + d[1] * 0.4, z + d[2] * 0.4, d, v);
      return;
    } // its line clears every part: it flies on
    const out = [];
    let last = 0,
      stopped = false,
      glanced = false;
    mscale(1);
    for (const H of hits) {
      if (stopped || glanced) break;
      const b = H.b,
        seg = b.seg,
        vin = v,
        side = b.nm[0] === 'L' ? 'left ' : b.nm[0] === 'R' ? 'right ' : '';
      fxPush(g, {
        k: 'zin',
        p: [ox + d[0] * H.t0, oy + d[1] * H.t0, oz + d[2] * H.t0],
        d: [d[0], d[1], d[2]],
        v: vin,
        m: R.m,
        seg,
      });
      const at = (t) => [H.p[0] + H.q[0] * t, H.p[1] + H.q[1] * t, H.p[2] + H.q[2] * t];
      // a round meeting the skull at a shallow angle, without the speed across the bone to break in, glances off
      if (seg === 'head') {
        const c = at(H.t0 + 0.001),
          cs = Math.abs(H.q[H.ax]);
        if (
          zMat('head', c[0], c[1], c[2], H.h[0], H.h[1], H.h[2]) === 'bone' &&
          cs < 0.5 &&
          0.5 * R.m * v * v * cs * cs < MAT.bone.s * A * 0.006
        ) {
          const n = [0, 0, 0];
          n[H.ax] = H.q[H.ax] > 0 ? 1 : -1;
          const dn = H.q[0] * n[0] + H.q[1] * n[1] + H.q[2] * n[2],
            ql = [H.q[0] - 1.3 * dn * n[0], H.q[1] - 1.3 * dn * n[1], H.q[2] - 1.3 * dn * n[2]],
            ll = Math.hypot(ql[0], ql[1], ql[2]) || 1,
            Rm = b.R;
          const nd = [
            (ql[0] * Rm[0] + ql[1] * Rm[3] + ql[2] * Rm[6]) / ll,
            (ql[0] * Rm[1] + ql[1] * Rm[4] + ql[2] * Rm[7]) / ll,
            (ql[0] * Rm[2] + ql[1] * Rm[5] + ql[2] * Rm[8]) / ll,
          ];
          v *= 0.75;
          glanced = true;
          cr.mus = cr.mus || {};
          cr.mus.head = (cr.mus.head == null ? 1 : cr.mus.head) * 0.9;
          zPush(
            cr,
            b,
            ox + d[0] * H.t0,
            oy + d[1] * H.t0,
            oz + d[2] * H.t0,
            [d[0] * vin - nd[0] * v, d[1] * vin - nd[1] * v, d[2] * vin - nd[2] * v],
            R.m,
          );
          out.push('glanced off the skull at ' + Math.round(v) + ' m/s');
          ball(ox + d[0] * H.t0 + nd[0] * 0.3, oy + d[1] * H.t0 + nd[1] * 0.3, oz + d[2] * H.t0 + nd[2] * 0.3, nd, v);
          break;
        }
      }
      // through the part a millimetre at a time
      let len = { flesh: 0, bone: 0, brain: 0, spine: 0 },
        eb = 0,
        es = 0,
        t = H.t0,
        depth = 0;
      const nw = [];
      const sinA = Math.sqrt(Math.max(0, 1 - H.q[seg === 'foot' ? 2 : 1] * H.q[seg === 'foot' ? 2 : 1]));
      for (; t < H.t1; t += 0.001) {
        const c = at(t + 0.0005),
          mk = zMat(seg, c[0], c[1], c[2], H.h[0], H.h[1], H.h[2]);
        let M;
        M = mk === 'spine' ? MAT.bone : MAT[mk];
        A = M === MAT.bone ? AB : A0;
        const a = (M.rho * R.cd * A) / (2 * R.m),
          bb = (M.s * A) / R.m,
          v2 = (v * v + bb / a) * Math.exp(-2 * a * 0.001) - bb / a,
          e0 = 0.5 * R.m * v * v;
        len[mk] += 0.001;
        depth += 0.001;
        if (mk === 'flesh' && NERVE[seg]) {
          const q = zNerve(cr, b, c, rw);
          if (q) nw.push(q);
        }
        if (v2 <= 0) {
          if (mk === 'bone') eb += e0;
          if (mk === 'spine') es += e0;
          v = 0;
          stopped = true;
          break;
        }
        const nv = Math.sqrt(v2),
          de = e0 - 0.5 * R.m * nv * nv;
        if (mk === 'bone') eb += de;
        if (mk === 'spine') es += de;
        v = nv;
      }
      last = t;
      if (!stopped)
        fxPush(g, {
          k: 'zout',
          p: [ox + d[0] * H.t1, oy + d[1] * H.t1, oz + d[2] * H.t1],
          d: [d[0], d[1], d[2]],
          v,
          m: R.m,
          seg,
        });
      zPush(
        cr,
        b,
        ox + d[0] * H.t0,
        oy + d[1] * H.t0,
        oz + d[2] * H.t0,
        [d[0] * (vin - v), d[1] * (vin - v), d[2] * (vin - v)],
        R.m,
      ); // the part takes exactly the momentum the round lost in it
      // what that did there
      cr.mus = cr.mus || {};
      cr.broken = cr.broken || {};
      const S = b.nm[0] === 'L' || b.nm[0] === 'R' ? b.nm[0] : '',
        words = [];
      const cut = Math.min(
        0.9,
        (2 * rw * (len.flesh + len.brain) * (ZBONE[seg] ? sinA : 1)) /
          (4 * (seg === 'foot' ? H.h[0] * H.h[1] : H.h[0] * H.h[2])),
      ); // the share of the part's muscle the wound channel severs
      const dE = 0.5 * R.m * (vin * vin - v * v),
        cutE = ZE[seg]
          ? Math.min(0.9, dE / ZE[seg])
          : 0; /* the energy the round left in this part tears the flesh round its channel too (version 70) */
      cr.mus[b.nm] = (cr.mus[b.nm] == null ? 1 : cr.mus[b.nm]) * (1 - cut) * (1 - cutE);
      const kinds = ZMUS[seg]
        ? ZMUS[seg].map((k) => S + k)
        : seg === 'chest'
          ? [
              'waist',
              'neck',
              (H.p[0] + H.q[0] * H.t0 > 0 ? 'L' : 'R') + 'shF',
              (H.p[0] + H.q[0] * H.t0 > 0 ? 'L' : 'R') + 'shA',
            ]
          : seg === 'pelvis'
            ? [
                'waist',
                (H.p[0] + H.q[0] * H.t0 > 0 ? 'L' : 'R') + 'hipF',
                (H.p[0] + H.q[0] * H.t0 > 0 ? 'L' : 'R') + 'hipA',
              ]
            : ['neck'];
      for (const j of new Set(kinds.map((k) => cr.J[k]))) {
        if (j && !j.torn) j.jHealth = Math.max(0.001, j.jHealth * (1 - cut));
      }
      words.push(Math.round((len.flesh + len.brain) * 100) + ' cm of ' + (len.brain > 0 ? 'skull and brain' : 'flesh'));
      if (len.bone > 0) {
        const tot = zBoneE(cr, b.nm, eb),
          brk = ZBREAK[seg] != null && tot > ZBREAK[seg];
        if (brk && !cr.broken[b.nm]) zBreak(cr, b, S);
        words.push(
          seg === 'head'
            ? 'through the skull'
            : seg === 'chest'
              ? 'a rib'
              : brk
                ? 'bone broken (' +
                  Math.round(eb) +
                  ' J' +
                  (tot > eb + 0.5 ? ', ' + Math.round(tot) + ' J in all' : '') +
                  ')'
                : ZBREAK[seg] == null
                  ? 'bone struck (' + Math.round(eb) + ' J)'
                  : 'bone cracked (' + Math.floor(tot) + ' of the ' + ZBREAK[seg] + ' J that breaks it)',
        );
      } else if (ZBONE[seg]) words.push('missed the bone');
      if (len.spine > 0 && es > ZBREAK.spine && !cr.spine) {
        cr.spine = 1;
        for (const n of ZLEG) cr.J[n].dead = 1;
        if (seg === 'chest') cr.J.waist.dead = 1;
        words.push('spine cut');
      }
      if (len.brain > 0.01 && !cr.brain) {
        cr.brain = 1;
        words.push('brain destroyed');
      }
      for (const q of nw) words.push(q);
      out.push(
        side +
          ZPARTN[seg] +
          ': ' +
          words.join(', ') +
          (stopped ? ', stopped ' + Math.round(depth * 100) + ' cm in' : ', out at ' + Math.round(v) + ' m/s'),
      );
      cr.wounds = cr.wounds || [];
      cr.wounds.push({
        part: b.nm,
        wid: pe.wid,
        vin: Math.round(vin),
        vout: Math.round(v),
        flesh: +(len.flesh + len.brain).toFixed(3),
        bone: +len.bone.toFixed(3),
        eb: Math.round(eb),
        stopped,
      });
    }
    mscale(0);
    if (cr.brain && e.st !== ST.DOWN) {
      e.st = ST.DOWN;
      e.act = null;
      e.plan = null;
      e.cause = 'head';
    }
    cr.hp = zHealth(cr);
    radio(g, 'MOTH', R.n + ' at ' + Math.round(v0) + ' m/s. ' + out.join('. ') + '.');
    if (glanced) return;
    if (stopped) {
      pe.st = ST.GONE;
      w.remove(pe.b);
      removeFromOrder(w, pe.b);
      return;
    } // it stays in the body
    const far = hits[hits.length - 1].t1 + 0.12;
    ball(ox + d[0] * far, oy + d[1] * far, oz + d[2] * far, d, v); // it went through: it carries on from the far side with the speed it has left
  }
  // MOVING AT A PERSON'S PACE (the yard). Rook has no legs in the engine: he is one body on the ground, and his feet are stood in for by the
  // ground's grip. Each step the ground pushes him toward his walking speed, no harder than PACE.acc and no harder than the grip allows, and he
  // eases to a stop at the point. His speed is set so every Move, from start to stop, takes the action's own time (one point, 2.3 s): 2 m is a stroll
  // at 0.9 m/s, 4 m a jog at 2 m/s, the 6 m most a standing Move allows is a hard run peaking at 4.5 m/s. PACE.acc is my guess at how hard a
  // person starts and stops (sprinters manage more).
  const PACE = { acc: 4.5, end: 0.1 };
  function paceFor(d, a) {
    const T = LIVE.ap * DT - PACE.end,
      q = a * a * T * T - 4 * a * d;
    return q > 0 ? (a * T - Math.sqrt(q)) / 2 : (a * T) / 2;
  } // the top speed that covers d in time T, speeding up and slowing down at a
  function walkStep(g) {
    const s = g.s,
      w = g.w,
      F = w.F,
      M = s.walk,
      o = M.b * S,
      rx = M.tx - F[o + O.PX],
      rz = M.tz - F[o + O.PZ],
      r = Math.hypot(rx, rz),
      vx = F[o + O.VX],
      vz = F[o + O.VZ];
    const want = r < 0.03 ? 0 : Math.min(M.v, Math.sqrt(2 * M.a * Math.max(0, r - 0.03))),
      ux = r > 1e-6 ? rx / r : 0,
      uz = r > 1e-6 ? rz / r : 0;
    let dvx = ux * want - vx,
      dvz = uz * want - vz;
    const dv = Math.hypot(dvx, dvz),
      lim = M.a * DT;
    if (dv > lim) {
      dvx *= lim / dv;
      dvz *= lim / dv;
    }
    w.setVel(M.b, vx + dvx, F[o + O.VY], vz + dvz);
    w.wakeIsland(M.b);
    M.t = (M.t | 0) + 1;
    M.slow = Math.hypot(vx, vz) < 0.1 && M.t > 30 ? (M.slow | 0) + 1 : 0; // held up against something solid: he gives up after half a second
    if ((r < 0.03 && Math.hypot(vx + dvx, vz + dvz) < 0.02) || M.slow > 30 || M.t > LIVE.ap * 2) {
      w.setVel(M.b, 0, F[o + O.VY], 0);
      walkEnd(g);
    }
  }
  function walkEnd(g) {
    const M = g.s.walk;
    if (!M) return;
    g.w.F[M.b * S + O.FR] = M.fr;
    g.s.walk = null;
  }
  // =============================== BLADES, BLOWS AND THROWN THINGS AS REAL MATERIAL =================================
  // A swing or a thrown thing that reaches the zombie is worked out at the real weight and speed of what strikes, along its real line.
  // A blade (knife point, hatchet edge) is followed into the body a millimetre at a time across the width of its edge: at each step every
  // slice of the edge is in flesh, bone or brain, and each pushes back with that material's strength times the slice's area, so a knife
  // slides through flesh and is stopped by bone, a hatchet edge splits bone if it still has the energy. A blunt thing (pipe, brick, bottle)
  // does not go in: the blow is a collision between what strikes and the part it strikes; the energy that collision loses is taken first by
  // the flesh over the bone, crushing it, and the rest goes into the bone. Every number below is a design choice, not a measured table.
  // m: the moving mass behind the point of contact (the tool and the share of the arm that drives it), kg. v: its speed at contact, m/s.
  const BLOW = {
    knife: { n: 'knife', ty: 'blade', m: 1.6, v: 7, len: 0.12, w: 0.025, t: 0.002, tip: 0.02, e0: 0, cols: 5 }, // a thrust: the point widens to full width over its first 2 cm
    hatchet: { n: 'hatchet', ty: 'blade', m: 1.3, v: 14, len: 0.08, w: 0.09, t: 0.012, tip: 0.04, e0: 0.0005, cols: 9 }, // a chop: a 9 cm edge, 8 cm from edge to eye,, a wedge 0.5 mm at the edge and 12 mm at 4 cm back
    pipe: { n: 'pipe', ty: 'blunt', m: 1.4, v: 13, d: 0.033, cl: 0.08 },
    brick: { n: 'brick', ty: 'blunt', m: 2.5, d: 0.065, cl: 0.1 },
    bottle: { n: 'bottle', ty: 'blunt', m: 0.35, d: 0.07, cl: 0.06 },
  };
  const CUTB = { s: 60e6, tc: 0.002 }; // bone meeting an edge: its shear strength, Pa, over the edge's own thickness, m (past that the bone splits ahead of the wedge)
  const BLUNT = { e: 0.2, squash: 0.4, crush: 60, skull: 50, brain: 15, rib: 25 }; // e: how much a blow bounces; squash: the share of the flesh's depth a blow can crush; crush: joules that take half a part's muscle; skull, brain, rib: joules to break the skull, then destroy the brain past it, and to break a rib
  const ZSEVER = { uarm: 'shF', farm: 'elbow', hand: 'wrist', thigh: 'hipF', shank: 'knee', foot: 'ankR' }; // a limb part cut through comes away at the joint above it: each part is one rigid piece
  function zLine(cr, ox, oy, oz, d) {
    // every part the straight line from o along d crosses, nearest first, in each part's own axes
    const hits = [];
    for (const b of cr.links) {
      if ((b.seg && !ZPARTN[b.seg]) || (cr.lost && cr.lost[b.nm])) continue;
      const Rm = b.R,
        hx = b.hx / 4,
        hy = b.hy / 4,
        hz = b.hz / 4,
        rx = ox - b.pos.x / 4,
        ry = oy - b.pos.y / 4,
        rz = oz - b.pos.z / 4;
      const p = [
          rx * Rm[0] + ry * Rm[1] + rz * Rm[2],
          rx * Rm[3] + ry * Rm[4] + rz * Rm[5],
          rx * Rm[6] + ry * Rm[7] + rz * Rm[8],
        ],
        q = [
          d[0] * Rm[0] + d[1] * Rm[1] + d[2] * Rm[2],
          d[0] * Rm[3] + d[1] * Rm[4] + d[2] * Rm[5],
          d[0] * Rm[6] + d[1] * Rm[7] + d[2] * Rm[8],
        ],
        h = [hx, hy, hz];
      let t0 = -1e9,
        t1 = 1e9,
        ax = 0,
        ok = true;
      for (let i = 0; i < 3; i++) {
        if (Math.abs(q[i]) < 1e-9) {
          if (Math.abs(p[i]) > h[i]) {
            ok = false;
            break;
          }
          continue;
        }
        let a = (-h[i] - p[i]) / q[i],
          c = (h[i] - p[i]) / q[i];
        if (a > c) {
          const t = a;
          a = c;
          c = t;
        }
        if (a > t0) {
          t0 = a;
          ax = i;
        }
        if (c < t1) t1 = c;
      }
      if (ok && t1 > t0 && t1 > 0) hits.push({ b, p, q, h, t0: Math.max(0, t0), t1, ax, R: Rm });
    }
    return hits.sort((a, c) => a.t0 - c.t0);
  }
  function zHurtJoints(cr, b, H, t, cut) {
    // a part's muscle loses this share: the joints it works are weakened by the same share
    const seg = b.seg,
      S = b.nm[0] === 'L' || b.nm[0] === 'R' ? b.nm[0] : '',
      xs = H.p[0] + H.q[0] * t > 0 ? 'L' : 'R';
    cr.mus = cr.mus || {};
    cr.mus[b.nm] = (cr.mus[b.nm] == null ? 1 : cr.mus[b.nm]) * (1 - cut);
    const kinds = ZMUS[seg]
      ? ZMUS[seg].map((k) => S + k)
      : seg === 'chest'
        ? ['waist', 'neck', xs + 'shF', xs + 'shA']
        : seg === 'pelvis'
          ? ['waist', xs + 'hipF', xs + 'hipA']
          : ['neck'];
    for (const k of kinds) {
      const j = cr.J[k];
      if (j && !j.torn) j.jHealth = Math.max(0.001, j.jHealth * (1 - cut));
    }
  }
  function zBoneE(cr, nm, eb) {
    cr.boneE = cr.boneE || {};
    cr.boneE[nm] = (cr.boneE[nm] || 0) + eb;
    return cr.boneE[nm];
  } // energy a bone has taken so far: each hit leaves it cracked, and the cracks add up (a guess at how bone fails)
  function zBreak(cr, b, S) {
    if (cr.broken[b.nm]) return;
    cr.broken[b.nm] = 1;
    if (cr.mech) return;
    for (const k of ZMUS[b.seg] || []) {
      const j = cr.J[S + k];
      if (j && !j.torn) {
        j.cut = 1;
        j.jHealth = Math.min(j.jHealth, 0.02);
      }
    }
  }
  // pe: the swing or the thrown thing; x, y, z: where it met the body (metres); vel: its velocity just before
  function zBlow(g, e, cr, pe, x, y, z, vel) {
    const s = g.s,
      w = g.w,
      B = BLOW[pe.wid];
    pe.zdone = 1;
    zWake(g);
    let sp = Math.hypot(vel[0], vel[1], vel[2]);
    if (pe.k === 'swing') sp = B.v;
    if (sp < 0.5) return; // a swing strikes at the speed the arm drives it; a thrown thing at the speed it flies
    const d = pe.k === 'swing' && pe.dir ? pe.dir : [vel[0] / sp, vel[1] / sp, vel[2] / sp];
    const ox = x - d[0] * 0.3,
      oy = y - d[1] * 0.3,
      oz = z - d[2] * 0.3,
      hits = zLine(cr, ox, oy, oz, d);
    if (!hits.length) return;
    cr.mus = cr.mus || {};
    cr.broken = cr.broken || {};
    cr.wounds = cr.wounds || [];
    const E0 = 0.5 * B.m * sp * sp,
      out = [];
    let E = E0;
    mscale(1);
    if (B.ty === 'blunt') {
      const H = hits[0],
        b = H.b,
        seg = b.seg,
        S = b.nm[0] === 'L' || b.nm[0] === 'R' ? b.nm[0] : '',
        side = S === 'L' ? 'left ' : S === 'R' ? 'right ' : '',
        m2 = cr.mech ? b.mass * MS3 : b.mass / 64;
      const mu = (B.m * m2) / (B.m + m2),
        J = (1 + BLUNT.e) * mu * sp,
        lost = 0.5 * mu * sp * sp * (1 - BLUNT.e * BLUNT.e); // a collision of what strikes with the part it strikes
      zPush(
        cr,
        b,
        ox + d[0] * H.t0,
        oy + d[1] * H.t0,
        oz + d[2] * H.t0,
        [(d[0] * J) / B.m, (d[1] * J) / B.m, (d[2] * J) / B.m],
        B.m,
      );
      let tf = 0;
      for (let t = H.t0; t < H.t1; t += 0.001) {
        const c = [H.p[0] + H.q[0] * (t + 0.0005), H.p[1] + H.q[1] * (t + 0.0005), H.p[2] + H.q[2] * (t + 0.0005)];
        if (zMat(seg, c[0], c[1], c[2], H.h[0], H.h[1], H.h[2]) !== 'flesh') break;
        tf += 0.001;
      } // flesh over the bone, along the line of the blow
      const hasBone = !!ZBONE[seg] || seg === 'head' || seg === 'chest',
        ef = hasBone && tf < H.t1 - H.t0 - 0.001 ? Math.min(lost, MAT.flesh.s * B.d * B.cl * tf * BLUNT.squash) : lost,
        eb = lost - ef,
        words = [];
      const crush = (0.5 * ef) / (ef + BLUNT.crush);
      zHurtJoints(cr, b, H, H.t0, crush);
      if (tf > 0) words.push(Math.round(ef) + ' J into ' + Math.round(tf * 100) + ' cm of flesh');
      if (eb > 0.5) {
        if (seg === 'head') {
          if (eb > BLUNT.skull) {
            words.push('skull broken (' + Math.round(eb) + ' J)');
            cr.skull = 1;
            if (eb - BLUNT.skull > BLUNT.brain && !cr.brain) {
              cr.brain = 1;
              words.push('brain destroyed');
            }
          } else words.push('skull struck (' + Math.round(eb) + ' J)');
        } else if (seg === 'chest')
          words.push(
            eb > BLUNT.rib ? 'a rib broken (' + Math.round(eb) + ' J)' : 'a rib struck (' + Math.round(eb) + ' J)',
          );
        else {
          const tot = zBoneE(cr, b.nm, eb),
            brk = tot > ZBREAK[seg];
          if (brk) zBreak(cr, b, S);
          words.push(
            brk
              ? 'bone broken (' + Math.round(eb) + ' J)'
              : 'bone cracked (' + Math.floor(tot) + ' of the ' + ZBREAK[seg] + ' J that breaks it)',
          );
        }
      }
      out.push(side + ZPARTN[seg] + ': ' + words.join(', '));
      cr.wounds.push({
        part: b.nm,
        wid: pe.wid,
        blunt: 1,
        E: Math.round(E0),
        lost: Math.round(lost),
        flesh: Math.round(ef),
        bone: Math.round(eb),
      });
      const vb = sp - J / B.m;
      if (pe.b >= 0 && w.I[pe.b * NI + IO.FL] & FL.F_ACTIVE) w.setVel(pe.b, d[0] * vb, d[1] * vb, d[2] * vb); // what struck carries on with the speed the collision left it
    } else {
      // across the edge: a line of slices; the edge lies square to the blow, level for a thrust, in the plane of the swing for a chop
      let ex, ey, ez;
      if (pe.wid === 'hatchet') {
        const u = d[1];
        ex = -u * d[0];
        ey = 1 - u * d[1];
        ez = -u * d[2];
      } else {
        ex = -d[2];
        ey = 0;
        ez = d[0];
      }
      {
        const l = Math.hypot(ex, ey, ez);
        if (l < 0.2) {
          ex = -d[2];
          ey = 0;
          ez = d[0];
        }
        const l2 = Math.hypot(ex, ey, ez) || 1;
        ex /= l2;
        ey /= l2;
        ez /= l2;
      }
      let dep = 0,
        last = hits[0].t0,
        stopped = false,
        bottomed = false;
      const N = B.cols;
      for (const H of hits) {
        if (stopped || bottomed) break;
        const b = H.b,
          seg = b.seg,
          S = b.nm[0] === 'L' || b.nm[0] === 'R' ? b.nm[0] : '',
          side = S === 'L' ? 'left ' : S === 'R' ? 'right ' : '',
          Rm = H.R;
        dep += Math.max(0, H.t0 - last);
        if (dep >= B.len) {
          bottomed = true;
          break;
        }
        const el = [
            ex * Rm[0] + ey * Rm[1] + ez * Rm[2],
            ex * Rm[3] + ey * Rm[4] + ez * Rm[5],
            ex * Rm[6] + ey * Rm[7] + ez * Rm[8],
          ],
          Ein = E,
          vin = Math.sqrt((2 * E) / B.m);
        let cutA = 0,
          len = { flesh: 0, bone: 0, brain: 0, spine: 0 },
          eb = 0,
          es = 0,
          t = H.t0,
          out1 = false,
          boneA = 0;
        const nw = [];
        for (; t < H.t1; t += 0.001) {
          if (dep >= B.len) {
            bottomed = true;
            break;
          }
          const f = B.tip ? Math.min(1, dep / B.tip) : 1,
            cw = (B.w / N) * (pe.wid === 'knife' ? Math.max(0.1, f) : 1),
            th = pe.wid === 'knife' ? B.t * Math.max(0.1, f) : Math.min(B.t, B.e0 + (B.t - B.e0) * f);
          let F = 0,
            fb = 0,
            fs = 0;
          for (let k = 0; k < N; k++) {
            const o = ((k - (N - 1) / 2) / N) * B.w * (pe.wid === 'knife' ? Math.max(0.1, f) : 1),
              c = [
                H.p[0] + H.q[0] * (t + 0.0005) + el[0] * o,
                H.p[1] + H.q[1] * (t + 0.0005) + el[1] * o,
                H.p[2] + H.q[2] * (t + 0.0005) + el[2] * o,
              ];
            if (Math.abs(c[0]) > H.h[0] || Math.abs(c[1]) > H.h[1] || Math.abs(c[2]) > H.h[2]) continue; // this slice of the edge is past the part's side, in air
            const mk = zMat(seg, c[0], c[1], c[2], H.h[0], H.h[1], H.h[2]),
              M = mk === 'spine' ? MAT.bone : MAT[mk],
              bn = M === MAT.bone,
              A = cw * (bn ? Math.min(th, CUTB.tc) : th),
              f1 = (bn ? CUTB.s : M.s) * A + (0.5 * M.rho * A * 2 * E) / B.m;
            if (mk === 'bone') boneA += cw * 0.001; // the area of bone the edge has cut through, in the plane of the cut
            F += f1;
            if (mk === 'flesh' && NERVE[seg]) {
              const q = zNerve(cr, b, c, 0.0005);
              if (q) nw.push(q);
            }
            if (M === MAT.bone) {
              if (mk === 'spine') fs += f1;
              else fb += f1;
            }
            len[mk] += 0.001 / N;
            if (mk === 'flesh' || mk === 'brain') cutA += cw * 0.001;
          }
          const dE = F * 0.001;
          if (dE >= E) {
            const sh = E / (dE || 1);
            eb += fb * 0.001 * sh;
            es += fs * 0.001 * sh;
            E = 0;
            stopped = true;
            break;
          }
          E -= dE;
          eb += fb * 0.001;
          es += fs * 0.001;
          dep += 0.001;
        }
        if (!stopped && !bottomed && t >= H.t1) out1 = true;
        last = t;
        const vout = Math.sqrt((2 * E) / B.m);
        zPush(
          cr,
          b,
          ox + d[0] * H.t0,
          oy + d[1] * H.t0,
          oz + d[2] * H.t0,
          [d[0] * (vin - vout), d[1] * (vin - vout), d[2] * (vin - vout)],
          B.m,
        ); // the part takes the momentum the blade lost in it
        const words = [],
          area = seg === 'foot' ? 4 * H.h[0] * H.h[1] : 4 * H.h[0] * H.h[2],
          cut = Math.min(
            0.9,
            (cutA *
              (ZBONE[seg]
                ? Math.sqrt(Math.max(0, 1 - H.q[seg === 'foot' ? 2 : 1] * H.q[seg === 'foot' ? 2 : 1]))
                : 1)) /
              area,
          );
        zHurtJoints(cr, b, H, H.t0, cut);
        words.push(
          (pe.wid === 'knife' ? 'in ' : 'cut ') +
            Math.round((t - H.t0) * 100) +
            ' cm' +
            (len.brain > 0 ? ' through skull into brain' : ''),
        );
        let brk = false;
        if (len.bone > 0) {
          const tot = ZBREAK[seg] != null ? zBoneE(cr, b.nm, eb) : eb;
          brk = ZBREAK[seg] != null && (tot > ZBREAK[seg] || boneA > 0.6 * Math.PI * ZBONE[seg] * ZBONE[seg]);
          /* broken by the energy put into it, or cut through most of its width */ if (brk) zBreak(cr, b, S);
          words.push(
            seg === 'head'
              ? len.brain > 0
                ? 'skull split'
                : 'skull struck (' + Math.round(eb) + ' J)'
              : seg === 'chest'
                ? 'a rib'
                : brk
                  ? 'bone split (' + Math.round(eb) + ' J)'
                  : 'bone struck (' + Math.round(eb) + ' J)',
          );
        } else if (ZBONE[seg]) words.push('missed the bone');
        if (len.spine > 0 && es > ZBREAK.spine && !cr.spine) {
          cr.spine = 1;
          for (const n of ZLEG) cr.J[n].dead = 1;
          if (seg === 'chest') cr.J.waist.dead = 1;
          words.push('spine cut');
        }
        if (len.brain > 0.005 && !cr.brain) {
          cr.brain = 1;
          words.push('brain destroyed');
        }
        for (const q of nw) words.push(q);
        // cut clean through: out the far side, the bone split (or none), and the edge as wide as the limb across the cut
        if (out1 && ZSEVER[seg] && (brk || !ZBONE[seg]) && Math.abs(el[1]) < 0.6) {
          const span = Math.abs(el[0]) * 2 * H.h[0] + Math.abs(el[2]) * 2 * H.h[2];
          if (B.w * Math.sqrt(1 - el[1] * el[1]) >= span * 0.95) {
            const j = cr.J[S + ZSEVER[seg]];
            if (j && !j.torn) {
              j.torn = true;
              j.jHealth = 0;
              zLost(cr);
              words.push('cut off');
            }
          }
        }
        out.push(
          side + ZPARTN[seg] + ': ' + words.join(', ') + (stopped ? ', stopped' : bottomed ? ', in to the hilt' : ''),
        );
        cr.wounds.push({
          part: b.nm,
          wid: pe.wid,
          Ein: Math.round(Ein),
          Eout: Math.round(E),
          cm: Math.round((t - H.t0) * 100),
          bone: +len.bone.toFixed(3),
          eb: Math.round(eb),
          stopped,
          out: out1,
        });
      }
      if (bottomed && E > 0) {
        const H = hits.find((h) => !cr.lost[h.b.nm]) || hits[0],
          v = Math.sqrt((2 * E) / B.m);
        zPush(cr, H.b, ox + d[0] * H.t0, oy + d[1] * H.t0, oz + d[2] * H.t0, [d[0] * v, d[1] * v, d[2] * v], B.m);
      } // in to the hilt: the hand behind it pushes on
    }
    mscale(0);
    if (cr.brain && e.st !== ST.DOWN) {
      e.st = ST.DOWN;
      e.act = null;
      e.plan = null;
      e.cause = 'head';
    }
    cr.hp = zHealth(cr);
    radio(
      g,
      'MOTH',
      (B.ty === 'blade'
        ? pe.wid === 'knife'
          ? 'Knife thrust'
          : 'Hatchet chop'
        : pe.k === 'swing'
          ? 'Pipe swing'
          : B.n[0].toUpperCase() + B.n.slice(1)) +
        ', ' +
        Math.round(E0) +
        ' J. ' +
        out.join('. ') +
        '.',
    );
  }
  // a push on one part at a point: the part gains exactly momentum dp x mass (real units in, the solver's units applied)
  function zPush(cr, b, px_, py_, pz_, dv, m) {
    const K9 = cr.mech ? 1 / MIMP : 128,
      J = { x: dv[0] * m * K9, y: dv[1] * m * K9, z: dv[2] * m * K9 },
      r = { x: px_ * 4 - b.pos.x, y: py_ * 4 - b.pos.y, z: pz_ * 4 - b.pos.z }; // lengths x 4, masses x 64, times x 2: momentum x 128
    b.v.x += J.x * b.invM;
    b.v.y += J.y * b.invM;
    b.v.z += J.z * b.invM;
    const tq = { x: r.y * J.z - r.z * J.y, y: r.z * J.x - r.x * J.z, z: r.x * J.y - r.y * J.x },
      I = b.invIw;
    b.w.x += I[0] * tq.x + I[3] * tq.y + I[6] * tq.z;
    b.w.y += I[1] * tq.x + I[4] * tq.y + I[7] * tq.z;
    b.w.z += I[2] * tq.x + I[5] * tq.y + I[8] * tq.z;
  }
  // THE MACHINE'S LINKS AS A PERSON'S PARTS (version 40). Each link of the zombie is named as the part of a person it stands for, so rounds and blows are
  // followed through it in flesh, bone and brain exactly as they were through the version 16 body (zRound, zBlow). What that does to it is physical:
  // muscle cut in a part takes the same share of strength from the joints that part works; a cut nerve silences its joint one way; a broken bone leaves
  // the joints it levers with 8% of their strength (my guess at what the flesh round a broken bone still carries); every wound lowers the load its joints
  // take before they tear, and a joint that tears lets its limb go as a loose body. A destroyed brain or a cut spine leaves the joints it drove limp.
  // WOUNDS ADD UP (version 70). Besides the flesh its channel cuts, a round tears the flesh round the channel in proportion to the energy it leaves in
  // the part: ZE joules leave a part with none of its muscle working. The trunk carries the body's weight over the legs, so the muscle left in chest and
  // belly scales the hips, knees and waist; with too little left in the trunk or in a leg, it cannot stand and is not stood up. All ZE numbers and both
  // thresholds are my guesses, set so three or four .45 rounds to the body put it down.
  const ZE = { chest: 1200, pelvis: 1200, thigh: 900, shank: 900, uarm: 900, farm: 900, foot: 900 },
    ZDOWN = { trunk: 0.35, leg: 0.3 };
  function zTrunk(cr) {
    const M = cr.mus || {};
    return (M.chest == null ? 1 : M.chest) * (M.pelvis == null ? 1 : M.pelvis);
  }
  const ZML = ['pelvis', 'thigh', 'thigh', 'thigh', 'shank', 'shank', 'foot']; // pelvis, then each leg's yaw block, hip block, thigh, shin, ankle block, foot
  const ZLEG = [
    'LhipYaw',
    'LhipRoll',
    'LhipPitch',
    'Lknee',
    'LanklePitch',
    'LankleRoll',
    'RhipYaw',
    'RhipRoll',
    'RhipPitch',
    'Rknee',
    'RanklePitch',
    'RankleRoll',
  ];
  const ZJA = {
    knee: 'knee',
    hipF: 'hipPitch',
    hipA: 'hipRoll',
    hipY: 'hipYaw',
    ankle: 'anklePitch',
    ankR: 'ankleRoll',
    elbow: 'elbow',
    shF: 'armSwing',
    shA: 'armSwing',
    wrist: 'elbow',
  }; // a shoulder and an elbow; no wrist, its hand is the end of its forearm
  function zCr(mech) {
    if (mech.cr) return mech.cr;
    mech.links.forEach((b, i) => {
      if (i === 0) {
        b.seg = 'pelvis';
        b.nm = 'pelvis';
      } else if (i <= 12) {
        const S = i <= 6 ? 'L' : 'R',
          k = i <= 6 ? i : i - 6;
        b.seg = ZML[k];
        b.nm = S + ZML[k];
      } else if (i === 13) {
        b.seg = 'chest';
        b.nm = 'chest';
      } else if (i === 14 || i === 15) {
        b.seg = 'uarm';
        b.nm = (i === 14 ? 'L' : 'R') + 'uarm';
      } else if (i === 16) {
        b.seg = 'head';
        b.nm = 'head';
      } else if (i >= 19) {
        b.seg = 'farm';
        b.nm = (i === 19 ? 'L' : 'R') + 'farm';
      } else {
        b.seg = 'pack';
        b.nm = 'pack' + i;
      }
    }); // 19, 20: the forearms
    const J = {};
    for (const j of mech.joints) J[j.name] = j;
    for (const S of ['L', 'R']) for (const k in ZJA) J[S + k] = J[S + ZJA[k]];
    return (mech.cr = { mech: 1, links: mech.links, joints: mech.joints, J, lost: {}, mus: {}, broken: {} });
  }
  function zMechMul(cr) {
    // each joint's strength each way: nerves, then the muscle left in the parts that work it, then broken bones
    zNerveMul(cr);
    const M = cr.mus || {},
      B = cr.broken || {},
      m = (k) => (M[k] == null ? 1 : M[k]);
    for (const S of ['L', 'R']) {
      const f = (segs) => segs.reduce((a, q) => a * m(S + q), 1) * (segs.some((q) => B[S + q]) ? 0.08 : 1),
        set = (n, segs) => {
          const j = cr.J[S + n],
            k = f(segs);
          j.hP *= k;
          j.hN *= k;
        };
      set('hipYaw', ['thigh']);
      set('hipRoll', ['thigh']);
      set('hipPitch', ['thigh']);
      set('knee', ['thigh', 'shank']);
      set('anklePitch', ['shank']);
      set('ankleRoll', ['shank']);
      set('armSwing', ['uarm']);
      if (cr.J[S + 'elbow'] && cr.J[S + 'elbow'].name) set('elbow', ['uarm']);
    }
    const wj = cr.J.waist,
      k = m('chest') * m('pelvis');
    wj.hP *= k;
    wj.hN *= k;
    for (const S of ['L', 'R'])
      for (const n of ['hipPitch', 'knee']) {
        const j = cr.J[S + n];
        j.hP *= k;
        j.hN *= k;
      } /* the trunk carries its weight over the legs */
    for (const j of cr.joints)
      if (j.dead) {
        j.hP = 0;
        j.hN = 0;
      }
  }
  function zAfter(g, e, mech, cr) {
    // after any wound: strengths, its health readout, and whether its legs can stand it up again
    if (e.st === ST.DOWN && e.cause === 'head') {
      for (const j of cr.joints) j.dead = 1;
      mech.thrustersOn = false;
    }
    zMechMul(cr);
    const h = zHealth(cr);
    for (const S of ['L', 'R']) {
      if (cr.J[S + 'armSwing'].torn || (cr.J[S + 'elbow'] && cr.J[S + 'elbow'].torn)) h[S + 'arm'] = 0;
      if (ZLEG.some((n) => n[0] === S && cr.J[n].torn)) h[S + 'leg'] = 0;
    }
    if (e.st === ST.DOWN && e.cause === 'head') h.head = 0;
    mech.hp = h;
    e.zwear = 600 - Object.values(h).reduce((p, v) => p + v, 0);
    const B = cr.broken;
    e.noRise =
      e.noRise ||
      (cr.spine
        ? 'its spine is cut'
        : B.Lthigh || B.Rthigh
          ? 'a thigh bone is broken'
          : B.Lshank || B.Rshank
            ? 'a shin bone is broken'
            : mechLegTorn(mech)
              ? 'a leg is torn off'
              : zTrunk(cr) < ZDOWN.trunk
                ? 'its body is too torn to carry it'
                : ['L', 'R'].some(
                      (S) =>
                        (cr.mus[S + 'thigh'] == null ? 1 : cr.mus[S + 'thigh']) *
                          (cr.mus[S + 'shank'] == null ? 1 : cr.mus[S + 'shank']) <
                        ZDOWN.leg,
                    )
                  ? 'a leg is too torn to stand on'
                  : null);
    e.tornN = mech.joints.filter((j) => j.torn).length;
  }
  // a round or a swing that strikes it (version 15's rule): the blow lands on the struck link and its joints carry it or not. A hard blow on the
  // head ends it; blows near a joint wear that joint, and a leg joint worn through ends its walking. A gun round counts with version 15's
  // game-sized weight times speed (WPN m x v), not the real round's, so hits do what they did in version 15.
  function zStruck(g, e, sb, imp, x, y, z, ob) {
    const mech = zOf(g, e);
    if (!mech || e.st === ST.DOWN) return;
    if (mech.frozen) zAlert(g, e, 'hit');
    const pe = ob != null && ob >= 0 ? entOfBody(g, ob) : null;
    if (pe && pe.wid && BLOW[pe.wid] && (pe.k === 'swing' || pe.t === 'decoy' || pe.k === 'brick')) {
      if (!pe.zdone) {
        const cr = zCr(mech);
        zBlow(g, e, cr, pe, x, y, z, pe.lv || [0, 0, 0]);
        zAfter(g, e, mech, cr);
      }
      return;
    } // a swing or a thrown thing: followed into flesh and bone
    if (pe && pe.t === 'proj' && pe.wid && RND[pe.wid] && pe.dir) {
      if (!pe.zdone) {
        const cr = zCr(mech);
        zRound(g, e, cr, pe, x, y, z);
        zAfter(g, e, mech, cr);
      }
      return;
    } // a round: followed through flesh and bone, and on out if it gets through
    if (pe && pe.t === 'proj' && pe.wid && WPN[pe.wid] && WPN[pe.wid].c === 'gun') {
      if (pe.zdone) return;
      pe.zdone = 1;
      imp = WPN[pe.wid].m * WPN[pe.wid].v;
    }
    if (imp < 1) return;
    mscale(1);
    zWake(g);
    const X = x / MS,
      Y = y / MS,
      Z = z / MS;
    for (const b of mech.links)
      if (b.si === sb) {
        const dv = Math.min(ZD.shove, (imp / MIMP) * b.invM);
        const p = b.pos;
        let nx = p.x - X,
          ny = p.y - Y,
          nz = p.z - Z;
        const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        b.v.x += (nx / l) * dv;
        b.v.y += (ny / l) * dv;
        b.v.z += (nz / l) * dv;
      }
    let best = null,
      bd = 1e9;
    for (const j of mech.joints) {
      if (j.torn) continue;
      const p = j.b.pos;
      const d = (p.x - X) * (p.x - X) + (p.y - Y) * (p.y - Y) + (p.z - Z) * (p.z - Z);
      if (d < bd) {
        bd = d;
        best = j;
      }
    }
    if (best && bd < 1.6 * 1.6) best.jHealth = Math.max(0, best.jHealth - Math.min(0.5, imp / ZD.jointHurt));
    {
      const li = mech.links.findIndex((b) => b.si === sb),
        pt = ZPRT[li];
      if (pt) {
        if (!e.zDam) e.zDam = {};
        e.zDam[pt] = Math.min(1, (e.zDam[pt] || 0) + imp / (pt === 'head' ? 2 * ZD.headKill : ZD.jointHurt));
        e.zHitT = { p: pt, t: g.s.steps | 0 };
      }
    } /* what each part has taken in all, for the readout: the struck part itself, not only the joint nearest the blow */
    if (mech.head && sb === mech.head.si && imp >= ZD.headKill) {
      e.st = ST.DOWN;
      e.act = null;
      e.plan = null;
      e.cause = 'head';
      for (const j of mech.joints) j.jHealth = 0;
    }
    mech.hp = zHealthM(mech, e);
    e.zwear = 600 - Object.values(mech.hp).reduce((p, v) => p + v, 0);
    mscale(0); // zwear: how much its joints are worn in all, for the preview words
  }

  function mechYawTo(g, e, tx, tz) {
    return C.fm.atan2(tx - px(g, e.b), tz - pz(g, e.b));
  }
  function mechLegTorn(mech) {
    for (const j of mech.joints)
      if (j.torn && j.name.indexOf('arm') < 0 && j.name.indexOf('elbow') < 0 && j.name !== 'waist') return true;
    return false;
  }
  // one game step of the machine: its orders, three of its own steps, then parking when it stands still
  function mechTick(g) {
    const s = g.s,
      mw = s.mw;
    if (!mw) return;
    const e = s.ents[s.mechIdx],
      mech = mw.mechs[0],
      w = g.w;
    if (e.park) return;
    const a = e.act;
    if (e.st !== ST.DOWN && !Mx.mechFallen(mech)) {
      if (a && a.ty === 'mwalk') {
        // it keeps one heading and walks its line forward or backward: coldsnap's machine is steady both ways and falls in long turns
        a.t++;
        const dx = a.tx - px(g, e.b),
          dz = a.tz - pz(g, e.b),
          along = dx * C.fm.sin(e.yaw) + dz * C.fm.cos(e.yaw);
        let want = along > 0.45 ? 0.55 : along < -0.45 ? -0.55 : 0;
        if (want * mech.state.cmdT.f < 0 || (a.hold && mech.state.mode !== 'STAND')) {
          want = 0;
          a.hold = 1;
        } else a.hold = 0; // it halts before it reverses
        Mx.mechCommand(mech, { travel: want, lateral: 0, heading: e.yaw });
        if (a.t >= a.dur) e.act = null;
      } else if (a && a.ty === 'mstand') {
        Mx.mechCommand(mech, { travel: 0, lateral: 0 });
        if (++a.t >= a.dur) e.act = null;
      } else if (a && a.ty === 'mfire') {
        a.t++;
        const yaw = mechYawTo(g, e, a.tx, a.tz);
        mech.aimYaw = yaw;
        const dx = a.tx - px(g, e.b),
          dz = a.tz - pz(g, e.b);
        mech.aimRange = Math.sqrt(dx * dx + dz * dz) / MS;
        Mx.mechCommand(mech, { travel: 0, lateral: 0, heading: e.yaw }); // the legs stay put; the waist ring swings the cannon, 0.87 rad to either side
        const torso = mech.waist.b;
        let bear = yaw - C.fm.atan2(torso.R[6], torso.R[8]);
        while (bear > C.fm.PI) bear -= C.fm.TAU;
        while (bear < -C.fm.PI) bear += C.fm.TAU;
        if (bear < 0.12 && bear > -0.12 && a.shots < 1 && !s.peace) {
          if (Mx.mechFire(mw, mech)) a.shots++;
        }
        if (a.shots >= 1 || a.t > 300) {
          if (!a.end) a.end = a.t;
          if (a.t > a.end + 20) {
            e.act = null;
            mech.aimYaw = null;
          }
        }
      }
    } else e.act = null;
    e.run = (e.run | 0) + 1;
    for (let k = 0; k < MSUB; k++) {
      Mx.stepWorld(mw, (cw) => mechContacts(g, cw, mech));
      mechAfter(g, mw, mech);
      mechSync(g);
    }
    mw.events.length = 0;
    if (e.st !== ST.DOWN && mechLegTorn(mech)) {
      // a torn leg joint ends it
      e.st = ST.DOWN;
      e.act = null;
      e.plan = null;
      radio(g, 'HALDEN', 'The Walker has lost a leg. It is finished.');
      objectiveDone(g, 'hauler');
    }
    if (Mx.mechFallen(mech) && !e.downMsg && e.st !== ST.DOWN) {
      e.downMsg = 1;
      radio(g, 'HALDEN', 'The Walker is down. It will get up again. Hit it now.');
    }
    // freeze: its order has run out. Time stops for it between turns, in mid stride if need be. A machine that is tipping over is left to finish the fall.
    let v2 = 0;
    for (const b of mech.links) {
      const q = b.v.x * b.v.x + b.v.y * b.v.y + b.v.z * b.v.z;
      if (q > v2) v2 = q;
    }
    const fallen = Mx.mechFallen(mech),
      tipping = !fallen && mech.hull.R[4] < 0.9,
      late = s.res && s.res.steps > 800;
    e.still = fallen && v2 < 0.02 ? e.still + 1 : 0;
    if (late || (fallen ? e.still > 12 : !e.act && !tipping && e.run >= 45)) {
      e.park = 1;
      e.still = 0;
      e.run = 0;
    }
  }
  function mechWake(g) {
    const e = mechEnt(g);
    if (e && e.park) {
      e.park = 0;
      e.still = 0;
      e.run = 0;
    }
  }
  // something struck the machine: the nearest joint is wounded, by coldsnap's wound rule scaled to the hit
  function mechStruck(g, sb, imp, x, y, z, ob) {
    {
      const oe = g.s.ents[g.w.I[sb * NI + IO.OW]];
      if (oe && oe.t === 'zdead') {
        zStruck(g, oe, sb, imp, x, y, z, ob);
        return;
      }
    }
    const mech = mechOf(g),
      e = mechEnt(g);
    if (!mech || imp < 20) return;
    mechWake(g);
    let best = null,
      bd = 1e9;
    const X = x / MS,
      Y = y / MS,
      Z = z / MS;
    for (const j of mech.joints) {
      if (j.torn) continue;
      const p = j.b.pos;
      const d = (p.x - X) * (p.x - X) + (p.y - Y) * (p.y - Y) + (p.z - Z) * (p.z - Z);
      if (d < bd) {
        bd = d;
        best = j;
      }
    }
    if (best && bd < 2.2 * 2.2) best.jHealth = Math.max(0, best.jHealth - Math.min(0.3, imp / 900));
    // and the blow itself lands on the struck link
    for (const b of mech.links)
      if (b.si === sb) {
        const dv = Math.min(1.5, (imp / MIMP) * b.invM);
        const p = b.pos;
        let nx = p.x - X,
          ny = p.y - Y,
          nz = p.z - Z;
        const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        b.v.x += (nx / l) * dv;
        b.v.y += (ny / l) * dv;
        b.v.z += (nz / l) * dv;
      }
  }
  function planMech(g, e) {
    const s = g.s,
      mech = mechOf(g);
    if (e.st === ST.DOWN) return null;
    if (Mx.mechFallen(mech)) return { ty: 'mrise', ex: px(g, e.b), ez: pz(g, e.b) };
    // does it see an operative? eye at the head, 18 m, any direction the torso can swing to
    let tgt = null,
      bd = T.mechSee * T.mechSee;
    const hb = mech.head.si,
      hx = px(g, hb),
      hy = py(g, hb),
      hz = pz(g, hb),
      out = [0, 0];
    for (const o of opsOf(g)) {
      if (!alive(o) || o.hidden >= 0) continue;
      const dx = px(g, o.b) - hx,
        dy = py(g, o.b) - hy,
        dz = pz(g, o.b) - hz,
        d2 = dx * dx + dz * dz;
      if (d2 > bd) continue;
      let br = C.fm.atan2(dx, dz) - C.fm.atan2(mech.hull.R[6], mech.hull.R[8]);
      while (br > C.fm.PI) br -= C.fm.TAU;
      while (br < -C.fm.PI) br += C.fm.TAU;
      if (br > T.mechArc || br < -T.mechArc) continue; // outside the swing of its waist it neither sees nor fires
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (g.w.raycast(hx, hy, hz, dx / d, dy / d, dz / d, d, hb, o.b, out) >= 0) continue;
      bd = d2;
      tgt = o;
    }
    if (tgt) {
      if (!e.seenOp) {
        e.seenOp = 1;
        e.st = ST.ALERT;
        radio(
          g,
          'HALDEN',
          s.peace
            ? 'The Walker has seen you. In peaceful mode it only watches.'
            : 'The Walker has seen you. Its cannon fires where you stand now. Move.',
        );
      }
      if (!s.peace)
        return {
          ty: 'mfire',
          tx: Math.round(px(g, tgt.b) * 100) / 100,
          tz: Math.round(pz(g, tgt.b) * 100) / 100,
          ex: Math.round(px(g, tgt.b) * 100) / 100,
          ez: Math.round(pz(g, tgt.b) * 100) / 100,
        };
    } else if (e.st === ST.ALERT) e.st = ST.CALM;
    const loop = g.M.spawns.haulerLoop;
    let wp = loop[e.wi];
    const al = (wp[0] - px(g, e.b)) * C.fm.sin(e.yaw) + (wp[1] - pz(g, e.b)) * C.fm.cos(e.yaw);
    if (al < 0.7 && al > -0.7 && mech.state.mode === 'STAND') {
      e.wi = e.wi ? 0 : 1;
      wp = loop[e.wi];
    }
    const ddx = wp[0] - px(g, e.b),
      ddz = wp[1] - pz(g, e.b),
      dd = Math.sqrt(ddx * ddx + ddz * ddz) || 1,
      stp = Math.min(dd, 1.5);
    return {
      ty: 'mwalk',
      tx: wp[0],
      tz: wp[1],
      ex: Math.round((px(g, e.b) + (ddx / dd) * stp) * 100) / 100,
      ez: Math.round((pz(g, e.b) + (ddz / dd) * stp) * 100) / 100,
    };
  }
  function cloneState(s) {
    // the machine's state holds two helper functions; they come off for the copy and go back on
    const mw = s.mw,
      zw = s.zw;
    if (mw) Mx.strip(mw);
    if (zw) Mx.strip(zw);
    const c = structuredClone(s);
    if (mw) {
      Mx.bindField(mw);
      Mx.bindField(c.mw);
    }
    if (zw) {
      Mx.bindField(zw);
      Mx.bindField(c.zw);
    }
    return c;
  }
  function spawnHauler(g, x, z) {
    const s = g.s,
      w = g.w;
    const grp = 800;
    const b = w.addBox(x, 0.75, z, 1.1, 0.7, 1.5, 3000, {
      kind: K.HAULER,
      lockTilt: true,
      friction: 0.9,
      restitution: 0,
      group: grp,
      angDamp: 4,
    });
    const e = { t: 'hauler', b, st: ST.CALM, parts: [b], plates: [], plan: null, wi: 0, id: s.ents.length, grp };
    s.ents.push(e);
    w.I[b * NI + IO.OW] = e.id;
    const plate = (lx, ly, lz, hx, hy, hz) => {
      const p = w.addBox(x + lx, 0.75 + ly, z + lz, hx, hy, hz, 80, { kind: K.HPLATE, group: grp, friction: 0.6 });
      w.weld(b, p, 90000);
      w.I[p * NI + IO.OW] = e.id;
      e.plates.push(p);
      e.parts.push(p);
    };
    plate(0, 0.1, 1.6, 1.0, 0.55, 0.08);
    plate(0, 0.1, -1.6, 1.0, 0.55, 0.08);
    plate(1.2, 0.1, 0, 0.08, 0.55, 1.3);
    plate(-1.2, 0.1, 0, 0.08, 0.55, 1.3);
    return e;
  }
  // two playable characters. op(g) is the selected one; the action points and the free stance change shown in s.ap and
  // s.stanceFree are the selected character's, and each character's own are kept in s.aps and s.sfree.
  let OPX = null;
  const op = (g) => OPX || g.s.ents[g.s.opIdx];
  const opsOf = (g) => g.s.ops.map((i) => g.s.ents[i]);
  function selectOp(g, i) {
    const s = g.s;
    if (i === s.sel) return;
    s.aps[s.sel] = s.ap;
    s.sfree[s.sel] = s.stanceFree;
    s.sel = i;
    s.opIdx = s.ops[i];
    s.ap = s.aps[i];
    s.stanceFree = s.sfree[i];
  }
  function applySelect(g, i) {
    const s = g.s;
    if (
      s.over ||
      s.pick ||
      s.phase !== 'player' ||
      s.res ||
      i === s.sel ||
      !(i >= 0 && i < s.ops.length) ||
      !alive(s.ents[s.ops[i]])
    )
      return false;
    selectOp(g, i);
    return true;
  }
  function wearer(g, id) {
    for (const o of opsOf(g)) if (o.hidden === id) return o;
    return null;
  }
  // peaceful mode: enemies still patrol and notice, and never attack a playable character. It can only be switched before the first action.
  function canMode(g) {
    const s = g.s;
    return !(s.over || s.res || s.turn !== 1 || s.log.some((c) => c[0] !== 'm' && c[0] !== 'c'));
  }
  function applyMode(g, on) {
    if (!canMode(g)) return false;
    g.s.peace = on ? 1 : 0;
    planEnemies(g);
    return true;
  }
  function alive(e) {
    return e.st !== ST.DOWN && e.st !== ST.GONE;
  }
  function canAct(e) {
    return alive(e) && e.st !== ST.STUN && e.st !== ST.DORMANT && e.st !== ST.BOUND && e.st !== ST.HELD;
  }

  // =============================== WEAPONS AND KITS =================================
  // Every number here is a guess. m and v are the mass and speed of the object that really flies or swings, so they set the
  // push on the part it strikes. edge is how much more it wounds than its push alone would: a blade or a small fast round
  // wounds far beyond its weight. dmg is the hit points it takes off a playable character.
  const WPN = {
    knife: {
      n: 'Knife',
      c: 'melee',
      ap: 1,
      noise: 0,
      m: 3,
      v: 10,
      reach: 1.5,
      dur: 14,
      side: 0,
      up: 0,
      edge: 4,
      dmg: 1,
    },
    pipe: { n: 'Pipe', c: 'melee', ap: 1, noise: 4, m: 8, v: 12, reach: 1.7, dur: 10, side: 1, up: 0, edge: 3, dmg: 1 },
    hatchet: {
      n: 'Hatchet',
      c: 'melee',
      ap: 2,
      noise: 3,
      m: 5,
      v: 16,
      reach: 1.6,
      dur: 8,
      side: -0.6,
      up: 0.5,
      edge: 6,
      dmg: 2,
    },
    xbow: { n: 'Crossbow', c: 'gun', a: 'bolt', ap: 2, noise: 3, r: 0.03, m: 0.5, v: 60, edge: 4, dmg: 1 },
    r22: { n: '.22 rifle', c: 'gun', a: 'a22', ap: 2, noise: 0, r: 0.03, m: 0.25, v: 90, edge: 4, dmg: 1 },
    rev: { n: 'Revolver', c: 'gun', a: 'a38', ap: 1, noise: 24, r: 0.035, m: 0.5, v: 75, edge: 3, dmg: 1 },
    shot: {
      n: 'Shotgun',
      c: 'gun',
      a: 'shell',
      ap: 2,
      noise: 32,
      r: 0.03,
      m: 0.6,
      v: 70,
      pel: 7,
      spread: 0.03,
      edge: 2.4,
      dmg: 2,
    },
    p45: { n: '.45 pistol', c: 'gun', a: 'a45', ap: 1, noise: 28, r: 0.035, m: 0.5, v: 75, edge: 3, dmg: 1 }, // a seven-round pistol; noise between the revolver and the shotgun (my number)
    ar: {
      n: 'Assault rifle',
      c: 'gun',
      a: 'a556',
      ap: 1,
      noise: 40,
      r: 0.03,
      m: 0.3,
      v: 100,
      edge: 3.5,
      dmg: 2,
      burst: 3,
      gap: 5,
    }, // burst: three rounds a pull, gap steps apart (750 a minute)
    hunt: { n: 'Hunting rifle', c: 'gun', a: 'rf', ap: 2, noise: 36, r: 0.035, m: 0.6, v: 100, edge: 3.5, dmg: 2 },
    brick: { n: 'Brick', c: 'thrown', m: 2.5, edge: 1, dmg: 1 },
  };
  const AMMON = {
    a45: '.45 rounds',
    bolt: 'bolts',
    a22: '.22 rounds',
    a38: '.38 rounds',
    shell: 'shells',
    rf: 'rifle rounds',
    a556: '5.56 rounds',
  };
  const THRV = ['bottle', 'brick', 'petrol', 'flare', 'pipeb'],
    THRN = {
      bottle: 'Bottle',
      brick: 'Brick',
      petrol: 'Petrol bomb',
      flare: 'Flare',
      pipeb: 'Pipe bomb',
      gren: 'Grenade',
    };
  const FIRE = { r: 2.2, turns: 3, noise: 9 },
    FLARE = { turns: 4, noise: 14 };
  function r22Noise(wp) {
    const r = RIFLE.n0 + RIFLE.wear * (wp.wear | 0);
    return r > RIFLE.max ? RIFLE.max : r;
  }
  function wpnNoise(wp) {
    return wp.id === 'r22' ? r22Noise(wp) : WPN[wp.id].noise;
  }
  function vcost(g, v) {
    if (v === VERB.W1 || v === VERB.W2) {
      const wp = g.s.kit && g.s.kit.ready[v - VERB.W1];
      return wp ? WPN[wp.id].ap : 9;
    }
    return COST[v];
  }
  function gunSlot(s) {
    for (let i = 0; i < 2; i++) {
      const wp = s.kit.ready[i];
      if (wp && WPN[wp.id].c === 'gun' && s.kit.ammo[WPN[wp.id].a] > 0) return i;
    }
    return -1;
  }
  // ---- chance to hit ----
  // No shot and no swing goes exactly where it is pointed. Each leaves its line by a small error drawn from the game's own seeded
  // roll; how wide depends on the weapon, the skill of whoever holds it, and how it stands. The round is still a real object:
  // whether it hits is decided by where it then flies. The chance shown is the share of 32 fixed sample lines, spread the same
  // way, that strike the target (or the called part) first, with walls, cover and other bodies in the way counted.
  const SKW = {
    mech: 'Mechanics',
    brawn: 'Brawn',
    ath: 'Athletics',
    stealth: 'Stealth',
    scav: 'Scavenging',
    med: 'Medicine',
    thr: 'Throwing',
  };
  const SKN = { rifle: 'Rifle', pistol: 'Pistol', shotgun: 'Shotgun', bow: 'Crossbow', hand: 'Hand weapons' };
  const ROOK_SK = {
    rifle: 75,
    pistol: 45,
    shotgun: 55,
    bow: 60,
    hand: 60,
    mech: 40,
    brawn: 55,
    ath: 55,
    stealth: 65,
    scav: 50,
    med: 35,
    thr: 50,
  };
  const HOLD_SK = [
    { shotgun: 55, hand: 45 },
    { rifle: 60, hand: 40 },
    { pistol: 45, hand: 50 },
    { pistol: 35, hand: 55 },
  ];
  const WSK = {
    p45: 'pistol',
    ar: 'rifle',
    r22: 'rifle',
    hunt: 'rifle',
    rev: 'pistol',
    shot: 'shotgun',
    xbow: 'bow',
    knife: 'hand',
    pipe: 'hand',
    hatchet: 'hand',
  };
  const SPR = {
    p45: 0.018,
    ar: 0.009,
    r22: 0.011,
    hunt: 0.007,
    rev: 0.018,
    shot: 0.02,
    xbow: 0.014,
    knife: 0.05,
    pipe: 0.09,
    hatchet: 0.08,
  }; // guns: radians at skill 64; hand weapons: metres
  const AIMF = { crouch: 0.8, prone: 0.6, moved: 1.35, hurt: 1.25, unskilled: 40 };
  function skillOf(e, wid) {
    const k = WSK[wid];
    return e.sk && e.sk[k] !== undefined ? e.sk[k] : AIMF.unskilled;
  }
  function aimFactors(g, o) {
    const f = [];
    if (o.t === 'op') {
      if (o.stance === STANCE.CROUCH) f.push(['crouched', AIMF.crouch]);
      else if (o.stance === STANCE.PRONE) f.push(['prone', AIMF.prone]);
      if (o.mvT === g.s.turn) f.push(['moved', AIMF.moved]);
      else if (g.s.yard && o.stance !== STANCE.PRONE && braced(g, o)) f.push(['braced', BRACE.k]);
      if (o.hp < 3) f.push(['hurt', AIMF.hurt]);
    } else if ((o.bleed | 0) > 0) f.push(['hurt', AIMF.hurt]);
    return f;
  }
  const BRACE = { r: 1.2, k: 0.85, top: 0.6, m: 40 }; // coldsnap's: a gun rested on something solid within 1.2 m (a wall, a car, a crate of 40 kg or more, standing 0.6 m or higher) holds 15% steadier; prone is rested already
  function braced(g, o) {
    const w = g.w,
      F = w.F,
      I = w.I,
      AB = w.AB,
      x = F[o.b * S + O.PX],
      z = F[o.b * S + O.PZ];
    for (let i = 0; i < w.n; i++) {
      const fl = I[i * NI + IO.FL];
      if (!(fl & FL.F_ACTIVE) || fl & (FL.F_GHOST | FL.F_BULLET) || I[i * NI + IO.KD] === 1 || i === o.b) continue;
      if (!(fl & FL.F_STATIC) && !(F[i * S + O.IM] > 0 && 1 / F[i * S + O.IM] >= BRACE.m)) continue;
      {
        const oe = g.s.ents[I[i * NI + IO.OW]];
        if (oe && oe.rig !== undefined && (oe.t === 'zdead' || oe.t === 'op' || oe.t === 'dead' || isG(oe))) continue;
        if (oe && (oe.t === 'zdead' || oe.t === 'op')) continue;
      } /* not a body, living or dead */
      const k = i * 6;
      if (AB[k + 4] < BRACE.top || AB[k + 1] > 1.6) continue;
      const dx = x < AB[k] ? AB[k] - x : x > AB[k + 3] ? x - AB[k + 3] : 0,
        dz = z < AB[k + 2] ? AB[k + 2] - z : z > AB[k + 5] ? z - AB[k + 5] : 0;
      if (dx * dx + dz * dz < BRACE.r * BRACE.r && dx * dx + dz * dz > 0) return true;
    }
    return false;
  }
  function spreadOf(g, o, wid) {
    if (g.s.sure || g.s.old || !(wid in SPR)) return 0;
    let a = SPR[wid] * (1.9 - (1.4 * skillOf(o, wid)) / 100);
    for (const f of aimFactors(g, o)) a *= f[1];
    return a;
  }
  function roll(s) {
    let x = s.roll >>> 0;
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    s.roll = x;
    return (x >>> 8) / 16777216;
  }
  function bell(s) {
    return (roll(s) + roll(s) + roll(s) + roll(s) - 2) * 1.7320508;
  } // four rolls summed: a bell shape of width 1, with no sine or logarithm, so every browser gets the same number
  const BELLS = (() => {
    const st = { roll: 0x9e3779b9 },
      t = [];
    for (let i = 0; i < 64; i++) t.push(bell(st));
    return t;
  })();
  // where a shot starts: the same place for the real round and for the sample lines
  function muzzle(g, o, dx, dz) {
    const F = g.w.F,
      oo = o.b * S,
      isOp = o.t === 'op',
      off = 0.45 + (isOp && o.stance === STANCE.PRONE ? 0.35 : 0);
    return [F[oo + O.PX] + dx * off, isOp ? F[oo + O.PY] + F[oo + O.HY] * 0.55 : 1.35, F[oo + O.PZ] + dz * off];
  }
  function sameLimb(e, h, tb) {
    if (h === tb) return true;
    if (!e.pl) return false;
    for (const P of e.pl) if (P[0] === h) return (P[1] < 0 ? e.b : e.rig.p[P[1]]) === tb;
    return false;
  }
  // the chance that the weapon in hand, aimed there, strikes the figure under the aim (part 0) or the called part. null when no figure is under the aim.
  function hitChance(g, verb, qx, qz, part) {
    const s = g.s,
      w = g.w,
      F = w.F,
      o = op(g);
    if (verb !== VERB.W1 && verb !== VERB.W2) return null;
    const wp = s.kit && s.kit.ready[verb - VERB.W1];
    if (!wp) return null;
    const W = flyW(g, wp.id);
    const oo = o.b * S,
      ax = qx / Q,
      az = qz / Q,
      len = Math.sqrt(ax * ax + az * az);
    if (len < 0.05) return null;
    let dx = ax / len,
      dz = az / len;
    part = part | 0;
    const sp = spreadOf(g, o, wp.id),
      fac = aimFactors(g, o),
      skill = skillOf(o, wp.id);
    let t = null,
      tb = -1,
      n = 0;
    const own = (h) => h >= 0 && s.ents[w.I[h * NI + IO.OW]] === t && (part ? sameLimb(t, h, tb) : true);
    if (W.c === 'melee') {
      t =
        (part ? aimEnt(g, F[oo + O.PX] + ax, F[oo + O.PZ] + az, 1.0) : null) ||
        aimEnt(g, F[oo + O.PX] + dx, F[oo + O.PZ] + dz, 1.25);
      if (!t) return null;
      tb = partBody(g, t, part ? part : wp.id === 'knife' ? 1 : 2);
      const q = swingLine(g, o, wp.id, dx, dz, tb);
      for (let i = 0; i < 32; i++) {
        const ea = BELLS[i * 2] * sp,
          eb = BELLS[i * 2 + 1] * sp;
        let ux = q[3] - q[7] * ea - q[0],
          uy = q[4] + eb - q[1],
          uz = q[5] + q[6] * ea - q[2];
        const l = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1;
        if (own(w.raycastSolid(q[0], q[1], q[2], ux / l, uy / l, uz / l, l + 0.3, o.b))) n++;
      }
    } else {
      t = aimEnt(g, F[oo + O.PX] + ax, F[oo + O.PZ] + az, 1.0);
      if (!t) return null;
      let slope, hd;
      if (part) {
        tb = partBody(g, t, part);
        dx = F[tb * S + O.PX] - F[oo + O.PX];
        dz = F[tb * S + O.PZ] - F[oo + O.PZ];
        const l = Math.sqrt(dx * dx + dz * dz) || 1;
        dx /= l;
        dz /= l;
      }
      const m = muzzle(g, o, dx, dz);
      if (part) {
        const hx = F[tb * S + O.PX] - m[0],
          hz = F[tb * S + O.PZ] - m[2];
        hd = Math.sqrt(hx * hx + hz * hz) || 0.01;
        slope = (F[tb * S + O.PY] - m[1]) / hd;
      } else {
        const hx = F[t.b * S + O.PX] - m[0],
          hz = F[t.b * S + O.PZ] - m[2];
        hd = Math.sqrt(hx * hx + hz * hz) || 0.01;
        slope = (-0.5 * C.GRAV * hd) / (W.v * W.v);
      } // a level shot has dropped this far by the time it arrives
      const np = W.pel || 1;
      for (let i = 0; i < 32; i++) {
        const ea = BELLS[i * 2] * sp,
          eb = BELLS[i * 2 + 1] * sp;
        let hit = false;
        for (let k = 0; k < np && !hit; k++) {
          const a = np > 1 ? (k - (np - 1) / 2) * W.spread : 0,
            up = np > 1 && a !== 0 ? (k & 1 ? 0.5 : -0.5) * W.spread : 0;
          let ux = dx - dz * (ea + a),
            uy = slope + eb + up,
            uz = dz + dx * (ea + a);
          const l = Math.sqrt(ux * ux + uy * uy + uz * uz);
          hit = own(w.raycastSolid(m[0], m[1], m[2], ux / l, uy / l, uz / l, hd * l + 2, o.b));
        }
        if (hit) n++;
      }
    }
    return { p: Math.round((n / 32) * 100), id: t.id, skill, kind: WSK[wp.id], fac };
  }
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
  const SCENT = { every: 30, life: 40, s0: 0.3, D: 0.05, eddy: 0.15, thr: 0.05, far: 5 };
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
    if (o && alive(o) && (s.steps | 0) % SCENT.every === 0) P.push([px(g, o.b), pz(g, o.b), 0, 0]);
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
        c += v / (2 * Math.PI * s2);
      }
    }
    return c;
  } /* (1 + q/16)^-16 stands for e^-q: plain arithmetic, the same in every browser */
  function zSense(g, e, o) {
    // where the zombie goes: Rook if it sees him; else what it last heard; else up the wind while it smells him, toward the stronger side; else to where it last knew him; else casting across the wind
    const s = g.s,
      w = g.w,
      F = w.F,
      x = px(g, e.b),
      z = pz(g, e.b),
      ox = px(g, o.b),
      oz = pz(g, o.b),
      d = Math.hypot(ox - x, oz - z),
      R = DEADS.see * STN_SEE[o.stance | 0];
    if (d < R && (o.hidden < 0 || s.ents[o.hidden].t === 'box') && los(g, e, o)) {
      e.know = [ox, oz];
      e.knowBy = 'sight';
      e.smelt = 0;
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
  // one shot from o with weapon wid: level along dx,dz with rise dy, or, when tb is a body, solved to arrive at its centre.
  // Every pellet is its own object. Returns the first.
  function fireRound(g, o, wid, dx, dz, dy, tb) {
    const s = g.s,
      w = g.w,
      F = w.F,
      oo = o.b * S,
      W = flyW(g, wid),
      isOp = o.t === 'op';
    if (isOp && s.yard && gunOk(g, o)) return gunFire(g, o, wid);
    let lx = 0,
      lz = 0,
      ly = 0; // the lead: where the target will be when the round gets there, from its velocity now and the round's time of flight (two passes, as coldsnap's shooters do)
    if (tb >= 0 && s.yard && isOp && g.noLead !== 1)
      for (let li = 0; li < 2; li++) {
        const hx = F[tb * S + O.PX] + lx - F[oo + O.PX],
          hz = F[tb * S + O.PZ] + lz - F[oo + O.PZ],
          tof = flightT(g, wid, Math.sqrt(hx * hx + hz * hz));
        lx = F[tb * S + O.VX] * tof;
        lz = F[tb * S + O.VZ] * tof;
        ly = F[tb * S + O.VY] * tof;
      }
    if (tb >= 0) {
      dx = F[tb * S + O.PX] + lx - F[oo + O.PX];
      dz = F[tb * S + O.PZ] + lz - F[oo + O.PZ];
      const l = Math.sqrt(dx * dx + dz * dz) || 1;
      dx /= l;
      dz /= l;
    }
    const off = 0.45 + (isOp && o.stance === STANCE.PRONE ? 0.35 : 0);
    const sx = F[oo + O.PX] + dx * off,
      sz = F[oo + O.PZ] + dz * off,
      sy = isOp ? F[oo + O.PY] + F[oo + O.HY] * 0.55 : 1.35;
    if (isOp) faceBody(w, o.b, dx, dz);
    let vy = (dy || 0) * W.v;
    if (tb >= 0) {
      const hx = F[tb * S + O.PX] + lx - sx,
        hz = F[tb * S + O.PZ] + lz - sz,
        hd = Math.sqrt(hx * hx + hz * hz) || 0.01,
        t = hd / W.v;
      vy = (F[tb * S + O.PY] + ly - sy) / t + 0.5 * C.GRAV * t;
    }
    {
      const sp = spreadOf(g, o, wid);
      if (sp > 0) {
        const ea = bell(s) * sp,
          eb = bell(s) * sp,
          nx = dx - dz * ea,
          nz = dz + dx * ea;
        dx = nx;
        dz = nz;
        vy += eb * W.v;
      }
    } // the error of this shot: sideways and up or down
    {
      const wd = windAt(g);
      if (wd && RND[wid]) {
        // the wind: the round is carried sideways by its drag against moving air. For drag of any law the drift is the crosswind times the lag (time of flight less range over muzzle speed). Rook reads it at the target's range and aims into the wind for part of it (WINDH.k times his skill); the drift itself is the air acting on the round in flight, in airStep.
        let X = 15;
        if (tb >= 0) {
          const hx = F[tb * S + O.PX] - sx,
            hz = F[tb * S + O.PZ] - sz;
          X = Math.sqrt(hx * hx + hz * hz) || 1;
        }
        const lag = flightT(g, wid, X) - X / RND[wid].v,
          cw = wd[0] * dz - wd[1] * dx,
          hold = isOp ? (WINDH.k * skillOf(o, wid)) / 100 : WINDH.k * 0.5,
          turn =
            (-cw * lag * hold) /
            X; /* aimed into the wind by what he reads; the drift itself happens in flight (airStep) */
        const nx = dx + dz * turn,
          nz = dz - dx * turn,
          l = Math.sqrt(nx * nx + nz * nz) || 1;
        dx = nx / l;
        dz = nz / l;
      }
    }
    const n = W.pel || 1;
    let first = -1;
    for (let i = 0; i < n; i++) {
      const a = n > 1 ? (i - (n - 1) / 2) * W.spread : 0,
        ux = dx - dz * a,
        uz = dz + dx * a,
        up = n > 1 && a !== 0 ? (i & 1 ? 0.5 : -0.5) * W.spread * W.v : 0;
      const b = w.addSphere(sx, sy, sz, W.r, W.m, {
        kind: isOp ? K.SHOT : K.ESHOT,
        bullet: true,
        group: isOp ? 1 : o.grp,
        friction: 0.4,
        restitution: 0.1,
        linDamp: 0,
        angDamp: 3,
      });
      w.setVel(b, ux * W.v, vy + up, uz * W.v);
      const e = { t: 'proj', b, st: ST.OK, k: 'rifle', wid, by: o.id, life: 0, hit: 0, id: s.ents.length };
      {
        const vx = ux * W.v,
          vyy = vy + up,
          vz = uz * W.v,
          l = Math.sqrt(vx * vx + vyy * vyy + vz * vz) || 1;
        e.dir = [vx / l, vyy / l, vz / l];
        e.vr = RND[wid] ? RND[wid].v : 0;
      }
      /* the way it flies, and its real speed */ s.ents.push(e);
      w.I[b * NI + IO.OW] = e.id;
      if (first < 0) first = b;
    }
    if (s.res) s.res.shooter = o.id;
    return first;
  }

  // a shot from the rifle he holds: from the muzzle, along the bore as it points this step, with the rifle's own velocity added; the round's momentum kicks the rifle back
  function gunFire(g, o, wid) {
    const s = g.s,
      w = g.w,
      F = w.F,
      W = flyW(g, wid),
      m = gunMuzzle(g, o, wid),
      gb = o.gun.b * S,
      n = W.pel || 1;
    let first = -1;
    for (let i = 0; i < n; i++) {
      const a = n > 1 ? (i - (n - 1) / 2) * W.spread : 0,
        up = n > 1 && a !== 0 ? (i & 1 ? 0.5 : -0.5) * W.spread : 0;
      let ux = m[3] - m[5] * a,
        uy = m[4] + up,
        uz = m[5] + m[3] * a;
      const l = Math.hypot(ux, uy, uz);
      ux /= l;
      uy /= l;
      uz /= l;
      const b = w.addSphere(m[0] + ux * 0.02, m[1] + uy * 0.02, m[2] + uz * 0.02, W.r, W.m, {
        kind: K.SHOT,
        bullet: true,
        group: 1,
        friction: 0.4,
        restitution: 0.1,
        linDamp: 0,
        angDamp: 3,
      });
      const vx = ux * W.v + F[gb + O.VX],
        vy = uy * W.v + F[gb + O.VY],
        vz = uz * W.v + F[gb + O.VZ];
      w.setVel(b, vx, vy, vz);
      const e = { t: 'proj', b, st: ST.OK, k: 'rifle', wid, by: o.id, life: 0, hit: 0, id: s.ents.length };
      {
        const vl = Math.hypot(vx, vy, vz) || 1;
        e.dir = [vx / vl, vy / vl, vz / vl];
        e.vr = RND[wid] ? RND[wid].v : 0;
        e.p0 = [m[0], m[1], m[2]];
      }
      s.ents.push(e);
      w.I[b * NI + IO.OW] = e.id;
      w.applyImpulse(o.gun.b, -ux * W.m * W.v, -uy * W.m * W.v, -uz * W.m * W.v); // the recoil: what the round carries forward, the rifle takes back
      if (first < 0) first = b;
    }
    w.wakeIsland(o.gun.b);
    if (s.res) s.res.shooter = o.id;
    return first;
  }
  // a swing: its head is a real object. It starts beside the body (to the side for a pipe, above for a hatchet, straight for a
  // knife) and travels to the struck part, so the push comes from the side the swing came from.
  function swingLine(g, o, wid, dx, dz, tb) {
    // start and end of a swing, and the way it faces: [sx, sy, sz, tx, ty, tz, dx, dz]
    const s = g.s,
      w = g.w,
      F = w.F,
      oo = o.b * S,
      W = WPN[wid];
    const ox = F[oo + O.PX],
      oz = F[oo + O.PZ];
    let tx = ox + dx * W.reach,
      ty = 1.2,
      tz = oz + dz * W.reach;
    if (tb >= 0) {
      tx = F[tb * S + O.PX];
      ty = F[tb * S + O.PY];
      tz = F[tb * S + O.PZ];
      const hx = tx - ox,
        hz = tz - oz,
        hd = Math.sqrt(hx * hx + hz * hz) || 1;
      if (hd > W.reach + 0.35) {
        tx = ox + (hx / hd) * W.reach;
        tz = oz + (hz / hd) * W.reach;
      }
      dx = hx / hd;
      dz = hz / hd;
    }
    let sd = W.side; // a swing called on an arm or a leg comes in from that limb's side, so the body is not in its way
    if (tb >= 0 && sd) {
      const te = s.ents[w.I[tb * NI + IO.OW]];
      if (te && te.rig && te.b !== tb) {
        const lat = (tx - F[te.b * S + O.PX]) * -dz + (tz - F[te.b * S + O.PZ]) * dx;
        if (Math.abs(lat) > 0.08) sd = Math.abs(sd) * (lat > 0 ? 1 : -1);
      }
    }
    return [ox + dx * 0.3 - dz * sd * 0.7, ty + W.up, oz + dz * 0.3 + dx * sd * 0.7, tx, ty, tz, dx, dz];
  }
  function swing(g, o, wid, dx, dz, tb) {
    const s = g.s,
      w = g.w,
      F = w.F,
      oo = o.b * S,
      W = WPN[wid],
      isOp = o.t === 'op';
    const ox = F[oo + O.PX],
      oz = F[oo + O.PZ],
      q = swingLine(g, o, wid, dx, dz, tb),
      sx = q[0],
      sy = q[1],
      sz = q[2];
    let tx = q[3],
      ty = q[4],
      tz = q[5];
    dx = q[6];
    dz = q[7];
    if (isOp) faceBody(w, o.b, dx, dz);
    {
      const sp = spreadOf(g, o, wid);
      if (sp > 0) {
        const ea = bell(s) * sp,
          eb = bell(s) * sp;
        tx -= dz * ea;
        tz += dx * ea;
        ty += eb;
      }
    } // the error of this swing: sideways and up or down
    let ux = tx - sx,
      uy = ty - sy,
      uz = tz - sz;
    const l = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1;
    ux /= l;
    uy /= l;
    uz /= l;
    const b = w.addSphere(sx, sy, sz, 0.07, W.m, {
      kind: isOp ? K.SHOT : K.ESHOT,
      bullet: true,
      group: isOp ? 1 : o.grp,
      friction: 0.4,
      restitution: 0,
      linDamp: 0,
      angDamp: 3,
    });
    w.setVel(b, ux * W.v, uy * W.v + 0.5 * C.GRAV * (l / W.v), uz * W.v);
    const e = {
      t: 'proj',
      b,
      st: ST.OK,
      k: 'swing',
      wid,
      by: o.id,
      life: 0,
      ml: Math.ceil((l + 0.5) / (W.v * DT)),
      hit: 0,
      id: s.ents.length,
      dir: [ux, uy, uz],
    };
    s.ents.push(e);
    w.I[b * NI + IO.OW] = e.id;
    if (W.noise > 0) noise(g, ox, oz, W.noise, 'swing');
    if (s.res) s.res.shooter = o.id;
    return b;
  }
  // ---- what a figure carries, and taking it ----
  function kitHas(e) {
    const k = e.kit;
    if ((e.bolts | 0) > 0) return true;
    if (!k) return false;
    if (k.gun || k.melee || k.rounds > 0) return true;
    for (const a in k.ammo) if (k.ammo[a] > 0) return true;
    for (const a in k.items) if (k.items[a] > 0) return true;
    return false;
  }
  function lootT(g) {
    return opNear(
      g,
      ['guard', 'heavy', 'dead'],
      1.9,
      (e) =>
        (e.st === ST.DOWN || e.st === ST.STUN || e.st === ST.HELD) &&
        kitHas(e) &&
        g.w.I[e.b * NI + IO.FL] & FL.F_ACTIVE,
    );
  }
  function takeWeapon(s, o, id, dur) {
    // into an empty ready slot, else into the pack; false when there is no room
    const wp = { id, dur: dur === undefined ? WPN[id].dur | 0 : dur, wear: 0 },
      k = s.kit,
      slot = k.ready[0] ? (k.ready[1] ? -1 : 1) : 0;
    if (slot >= 0) {
      k.ready[slot] = wp;
      return true;
    }
    if ((o.load | 0) < PACK.cap) {
      k.pack.push(wp);
      o.load = (o.load | 0) + 1;
      return true;
    }
    return false;
  }
  function lootEnt(g, o, e) {
    const s = g.s,
      k = e.kit || { ammo: {}, items: {} },
      got = [],
      left = [];
    if (e.bolts > 0) {
      s.kit.ammo.bolt += e.bolts;
      got.push(e.bolts + (e.bolts === 1 ? ' bolt pulled out' : ' bolts pulled out'));
      e.bolts = 0;
    }
    if (k.gun) {
      const W = WPN[k.gun];
      if (takeWeapon(s, o, k.gun)) {
        got.push(W.n.toLowerCase());
        k.gun = null;
        e.noGun = 1;
      } else left.push(W.n.toLowerCase());
    }
    if (k.rounds > 0 && k.at) {
      s.kit.ammo[k.at] += k.rounds;
      got.push(k.rounds + ' ' + AMMON[k.at]);
      k.rounds = 0;
    }
    if (k.melee) {
      const W = WPN[k.melee];
      if (takeWeapon(s, o, k.melee)) {
        got.push(W.n.toLowerCase());
        k.melee = null;
      } else left.push(W.n.toLowerCase());
    }
    for (const a in k.ammo)
      if (k.ammo[a] > 0) {
        s.kit.ammo[a] += k.ammo[a];
        got.push(k.ammo[a] + ' ' + AMMON[a]);
        k.ammo[a] = 0;
      }
    for (const a in k.thr)
      if (k.thr[a] > 0) {
        s.kit.thr[a] += k.thr[a];
        got.push(k.thr[a] + ' ' + THRN[a].toLowerCase());
        k.thr[a] = 0;
      }
    for (const a in k.items)
      if (k.items[a] > 0) {
        const n = Math.min(k.items[a], PACK.cap - (o.load | 0));
        if (n > 0) {
          s.loot[a] += n;
          o.load = (o.load | 0) + n;
          k.items[a] -= n;
          got.push(n + ' ' + LOOTN[a].toLowerCase());
        }
        if (k.items[a] > 0) left.push(LOOTN[a].toLowerCase());
      }
    radio(
      g,
      'ROOK',
      (got.length ? 'Took ' + got.join(', ') + '.' : 'Nothing I can carry.') +
        (left.length ? ' No room for the ' + left.join(', ') + '.' : '') +
        ' Pack ' +
        (o.load | 0) +
        ' of ' +
        PACK.cap +
        '.',
    );
  }
  // ---- CONTAINERS AS INVENTORIES (the yard): Search opens a container (1 point, a little noise) and shows what is in it beside what Rook
  // carries. Moving things across is free while it is open and he stands at it. The other side is any list of things, so a trader can sit there later.
  // A thing: { k: 'med' | 'food' | 'fuel' | 'info' (goods, one pack slot each) | 'tool' (t: crowbar or bandage, u: uses) | 'wpn' (id, dur, wear: a slot each) | 'ammo' (a) | 'thr' (t), n }
  function boxItems(c) {
    if (c.items) return c.items;
    const L = [];
    if (c.t === 'zdead') {
      L.push({ k: 'food', n: 1 });
      L.push({ k: 'ammo', a: 'a22', n: 3 });
      L.push({ k: 'thr', t: 'bottle', n: 1 });
    } // what it had on it when it died (my choice of things)
    if (c.loot === 'aid') {
      L.push({ k: 'tool', t: 'bandage', u: TOOL.bandage.dur, n: 1 });
      L.push({ k: 'med', n: 1 });
    } else if (c.loot === 'tool') {
      L.push({ k: 'tool', t: c.tool, u: TOOL[c.tool].dur, n: 1 });
      if (c.wpn) L.push({ k: 'wpn', id: c.wpn, dur: WPN[c.wpn].dur | 0, wear: 0, n: 1 });
    } else if (LOOTN[c.loot] && c.loot !== 'ammo') L.push({ k: c.loot, n: c.n });
    c.items = L;
    return L;
  }
  function itemName(it) {
    return it.k === 'tool'
      ? TOOL[it.t].n
      : it.k === 'wpn'
        ? WPN[it.id].n
        : it.k === 'ammo'
          ? AMMON[it.a]
          : it.k === 'thr'
            ? THRN[it.t]
            : LOOTN[it.k];
  }
  // what Rook carries, as a list of the same things (the order is fixed, so a logged index means the same thing on replay)
  function carried(g) {
    const s = g.s,
      k = s.kit,
      L = [];
    for (const a of ['med', 'food', 'fuel', 'info']) if (s.loot[a] > 0) L.push({ k: a, n: s.loot[a] });
    k.pack.forEach((wp, i) => L.push({ k: 'wpn', id: wp.id, dur: wp.dur, wear: wp.wear, n: 1, pi: i }));
    for (const t of Object.keys(k.tools).sort()) if (k.tools[t] > 0) L.push({ k: 'tool', t, u: k.tools[t], n: 1 });
    for (const a of Object.keys(AMMON)) if (k.ammo[a] > 0) L.push({ k: 'ammo', a, n: k.ammo[a] });
    for (const t of THRV.concat(['gren'])) if (k.thr[t] > 0) L.push({ k: 'thr', t, n: k.thr[t] });
    return L;
  }
  function openBox(g) {
    const s = g.s,
      o = op(g);
    if (s.open == null || s.over || s.res || s.phase !== 'player' || !o || !alive(o)) return null;
    const c = s.ents[s.open];
    if (!c || Math.hypot(px(g, c.b) - px(g, o.b), pz(g, c.b) - pz(g, o.b)) > 2.2) return null;
    return c;
  }
  function applyTake(g, i) {
    // one of the container's things into Rook's kit; goods one at a time
    const s = g.s,
      o = op(g),
      c = openBox(g);
    if (!c) return false;
    const L = boxItems(c),
      it = L[i];
    if (!it) return false;
    const k = s.kit;
    if (it.k === 'wpn') {
      if (!takeWeapon(s, o, it.id, it.dur)) return false;
      const w2 =
        k.ready[0] && k.ready[0].id === it.id && k.ready[0].dur === it.dur
          ? k.ready[0]
          : k.ready[1] && k.ready[1].id === it.id
            ? k.ready[1]
            : k.pack[k.pack.length - 1];
      if (w2) w2.wear = it.wear | 0;
      L.splice(i, 1);
    } else if (it.k === 'tool') {
      k.tools[it.t] = (k.tools[it.t] | 0) + it.u;
      L.splice(i, 1);
    } else if (it.k === 'ammo') {
      k.ammo[it.a] += it.n;
      L.splice(i, 1);
    } else if (it.k === 'thr') {
      k.thr[it.t] += it.n;
      L.splice(i, 1);
    } else {
      if ((o.load | 0) >= PACK.cap) return false;
      s.loot[it.k]++;
      o.load = (o.load | 0) + 1;
      if (--it.n <= 0) L.splice(i, 1);
    }
    return true;
  }
  function applyPut(g, i) {
    // one of Rook's things into the open container; goods one at a time
    const s = g.s,
      o = op(g),
      c = openBox(g);
    if (!c) return false;
    const it = carried(g)[i];
    if (!it) return false;
    const k = s.kit,
      L = boxItems(c);
    const add = (x) => {
      const m = L.find((y) => y.k === x.k && y.k !== 'wpn' && y.k !== 'tool' && y.a === x.a && y.t === x.t);
      if (m) m.n += x.n;
      else L.push(x);
    };
    if (it.k === 'wpn') {
      k.pack.splice(it.pi, 1);
      o.load--;
      L.push({ k: 'wpn', id: it.id, dur: it.dur, wear: it.wear, n: 1 });
    } else if (it.k === 'tool') {
      delete k.tools[it.t];
      L.push({ k: 'tool', t: it.t, u: it.u, n: 1 });
    } else if (it.k === 'ammo') {
      k.ammo[it.a] = 0;
      add({ k: 'ammo', a: it.a, n: it.n });
    } else if (it.k === 'thr') {
      k.thr[it.t]--;
      add({ k: 'thr', t: it.t, n: 1 });
    } else {
      s.loot[it.k]--;
      if (o.load > 0) o.load--;
      add({ k: it.k, n: 1 });
    }
    return true;
  }
  // kit changes: swap a ready weapon with one in the pack (1 point), or drop one (free). Dropped things are gone.
  function kitOk(g) {
    const s = g.s,
      o = op(g);
    return !(s.old || s.over || s.pick || s.phase !== 'player' || s.res || !o || !alive(o) || o.hidden >= 0);
  }
  function applyKitSwap(g, slot, pi) {
    const s = g.s,
      o = op(g);
    if (!kitOk(g) || !(slot === 0 || slot === 1) || !(pi >= 0 && pi < s.kit.pack.length) || s.ap < 1) return false;
    const a = s.kit.ready[slot],
      b = s.kit.pack[pi];
    s.kit.ready[slot] = b;
    if (a) s.kit.pack[pi] = a;
    else {
      s.kit.pack.splice(pi, 1);
      o.load--;
    }
    s.ap -= 1;
    s.fired = 0;
    s.res = { steps: 0, verb: -2, actor: o.b, firstHit: -1, drag: -1, proj: -1, kind: 'player', movers: [o.b] };
    g.w.wake(o.b);
    return true;
  }
  function applyKitDrop(g, where, i) {
    const s = g.s,
      o = op(g);
    if (!kitOk(g)) return false;
    if (where === 0) {
      if (!(i === 0 || i === 1) || !s.kit.ready[i]) return false;
      s.kit.ready[i] = null;
    } else {
      if (!(i >= 0 && i < s.kit.pack.length)) return false;
      s.kit.pack.splice(i, 1);
      o.load--;
    }
    return true;
  }
  // ---- what a weapon does to the part it strikes. The push itself is the collision; this is the wound. ----
  function goCrawl(g, e, n) {
    if ((e.crawl | 0) < n) e.crawl = n;
    e.plan = null;
    rigLimp(g.w, e, true);
    g.w.wakeIsland(e.b);
  }
  function knockDown(g, e) {
    if (e.crawl || e.st !== ST.HUNT) return;
    e.st = ST.STUN;
    e.stun = 2;
    e.plan = null;
    rigLimp(g.w, e, true);
    g.w.wakeIsland(e.b);
  }
  function breakLimb(g, e, role) {
    const w = g.w;
    if (e.limp[role]) return;
    e.limp[role] = 1;
    w.hingeLimp(e.rig.h[role], true);
    w.wakeIsland(e.b);
    if (e.t === 'dead') {
      if (role >= 3) goCrawl(g, e, 1);
      return;
    }
    if (canAct(e)) bark(g, e, role >= 3 ? 'Agh! My leg!' : 'Agh! My arm!');
    if (role >= 3) {
      stunEnt(g, e, 'leg', -1);
      e.stun = 99;
    } else if (role === 2) {
      e.noGun = 1;
      giveUp(g, e);
    } else hurtSearch(g, e);
  }
  function giveUp(g, e) {
    // a holdout that can no longer hold its gun puts the other hand up
    if (!canAct(e)) return;
    const sh = g.s.res && g.s.res.shooter >= 0 ? g.s.res.shooter : g.s.opIdx;
    e.st = ST.HELD;
    e.held = 99;
    e.hby = sh;
    e.hk = 'yield';
    e.plan = null;
    e.sus = 0;
    if (!e.limp[1]) g.w.hingeTarget(e.rig.h[1], -2.6);
    bark(g, e, "I give up! Don't shoot!");
  }
  function weaponHit(g, e, role, imp, eff, se, cause) {
    const s = g.s,
      by = s.ents[se.by];
    if (se.wid === 'xbow' && !se.stuck) {
      se.stuck = 1;
      e.bolts = (e.bolts | 0) + 1;
    }
    if (s.steps - (e.pushAt | 0) > 20) e.push = 0;
    e.pushAt = s.steps;
    e.push = (e.push || 0) + imp;
    if (e.t === 'dead') {
      if (role === 0) {
        if (eff >= T.headKill) {
          if (eff >= T.tear * 1.5) tearLimb(g, e, 0, cause);
          else killEnt(g, e, cause);
        } else if (eff >= T.wound && e.st === ST.HUNT) {
          e.stag = 1;
          e.plan = null;
        }
      } else if (role > 0) {
        if (eff >= T.tear) tearLimb(g, e, role, cause);
        else if (eff >= T.limbBreak) breakLimb(g, e, role);
      }
      if (alive(e) && e.push >= T.knock) knockDown(g, e); // a hard enough push anywhere takes it off its feet; pellets add up
      return;
    }
    if (se.wid === 'knife' && by && canAct(e) && e.st !== ST.ALERT && behind(g, e, px(g, by.b), pz(g, by.b))) {
      killEnt(g, e, cause);
      if (s.res) s.res.hush = e.id;
      return;
    } // a knife from behind is silent and final
    if (role === 0) {
      if (eff >= T.headKill) {
        if (eff >= T.tear * 1.5) tearLimb(g, e, 0, cause);
        else killEnt(g, e, cause);
      } else if (eff >= T.wound) stunEnt(g, e, cause, -1);
    } else if (role > 0) {
      if (eff >= T.tear) tearLimb(g, e, role, cause);
      else if (eff >= T.limbBreak) breakLimb(g, e, role);
      else if (eff >= T.wound) {
        if (canAct(e)) bark(g, e, 'Agh!');
        hurtSearch(g, e);
      }
    } else if (eff >= (e.t === 'heavy' ? T.gKill * 1.3 : T.gKill)) killEnt(g, e, cause);
    else if (eff >= T.wound) {
      if (!e.bleed) e.bleed = 3;
      if (canAct(e)) bark(g, e, "Agh! I'm hit!");
      if (imp >= T.knock) {
        stunEnt(g, e, cause, -1);
        e.stun = 2;
      } else hurtSearch(g, e);
    }
  }
  function hurtOp(g, e, dmg, cause) {
    if (g.s.steps - (e.hurtAt | 0) <= 30) return;
    e.hp -= dmg;
    e.hurtAt = g.s.steps;
    g.s.hits = (g.s.hits | 0) + 1;
    if (e.hp <= 0) {
      e.hp = 0;
      killEnt(g, e, cause);
    } else radio(g, 'HALDEN', 'You are hit (' + cause + '). ' + e.hp + ' of 3 left.');
  }
  // fire on the ground: it burns whoever stands in it, and its noise and light draw the dead in
  function burnTick(g) {
    const s = g.s;
    if (!s.fires) return;
    for (const f of s.fires)
      for (const e of s.ents) {
        if (!alive(e) || !(e.rig || e.t === 'op') || !(g.w.I[e.b * NI + IO.FL] & FL.F_ACTIVE)) continue;
        const dx = px(g, e.b) - f[0],
          dz = pz(g, e.b) - f[1];
        if (dx * dx + dz * dz > f[2] * f[2]) continue;
        if (e.t === 'op') hurtOp(g, e, 1, 'fire');
        else killEnt(g, e, 'fire');
      }
  }
  function burn(g, x, z) {
    const s = g.s;
    if (!s.fires) s.fires = [];
    s.fires.push([Math.round(x * 100) / 100, Math.round(z * 100) / 100, FIRE.r, FIRE.turns]);
    noise(g, x, z, FIRE.noise, 'fire');
    burnTick(g);
  }

  // =============================== ACTIONS =================================
  const Q = 1000; // aim quantum (millimetres)
  function quantAim(ax, az) {
    return [Math.round(ax * Q), Math.round(az * Q)];
  }
  function opNear(g, kinds, maxD, filter) {
    const o = op(g);
    const ox = px(g, o.b),
      oz = pz(g, o.b);
    let best = null,
      bd = maxD * maxD;
    for (const e of g.s.ents) {
      if (kinds.indexOf(e.t) < 0 || e === o) continue;
      if (filter && !filter(e)) continue;
      const dx = px(g, e.b) - ox,
        dz = pz(g, e.b) - oz,
        d = dx * dx + dz * dz;
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    return best;
  }

  /* ---- YARD ITEMS: tools, skills, and things that open the way they really would ----
   The locker is a steel box fixed to the slab. Its door is a separate body on a real hinge, held shut by a latch that is a
   joint with a breaking force. Prying is a lever: the hand pushes the far end of the bar, the bar bears on the frame, and the
   tip pushes the door edge with the hand force times handle length over tip length. The hand force is what the feet can hold
   on this ground times a share set by Brawn; how short the tip seats is set by Mechanics. The solver decides whether the
   latch lets go. The bar stops pushing once the door edge has moved further than the tip can follow. Every number is a guess. */
  const TOOL = {
    crowbar: { n: 'Crowbar', dur: 20, L: 0.6, unit: 'pulls left' },
    bandage: { n: 'Bandages', dur: 3, unit: 'left' },
  };
  /* The first aid cabinet has a front of 3 mm glass in four pieces, each welded to the cabinet. A push or a thrown thing breaks it when the
   solver's load on a weld passes the pane's strength. A round breaks it when it arrives with more energy than the glass can take. */
  const GLASS = { hold: 2000, joules: 3, kg: 0.45, noise: 14 };
  const PRY = {
    tip: 0.025,
    slop: 0.05,
    lo: 0.8,
    hi: 1.0,
    travel: 0.02,
    steps: 30,
    latch: 4500,
    noiseOk: 12,
    noiseNo: 6,
    mu: 0.8,
    door: 6,
  };
  function yardItems(g, ent) {
    const w = g.w,
      R = YARD / 2;
    const L = g.M.lay;
    {
      const b = w.addBox(L.tool[0], 0.15, L.tool[1], 0.3, 0.15, 0.16, 9, {
        kind: K.CACHE,
        friction: 0.7,
        restitution: 0,
      });
      ent({ t: 'cache', b, st: ST.OK, loot: 'tool', tool: 'crowbar', wpn: 'hatchet', n: 1 });
    } // the toolbox: a crowbar and a hatchet
    {
      const lx = R - 0.26,
        lz = L.locker,
        b = w.addBox(lx, 0.9, lz, 0.3, 0.9, 0.25, 0, { kind: K.CACHE, friction: 0.7, q: yawQ(-1, 0) });
      w.inertia(b);
      const r = b * S + O.R0,
        F = w.F,
        tx = Math.round(F[r]),
        tz = Math.round(F[r + 6]),
        nx = Math.round(F[r + 2]),
        nz = Math.round(F[r + 8]);
      const d = w.addBox(lx + nx * 0.27, 0.9, lz + nz * 0.27, 0.28, 0.85, 0.015, PRY.door, {
        kind: K.CACHE,
        friction: 0.5,
        restitution: 0.05,
        angDamp: 0.6,
        q: yawQ(-1, 0),
      });
      const h = w.hinge(b, d, lx + nx * 0.27 - tx * 0.29, 0.9, lz + nz * 0.27 - tz * 0.29, 0, 1, 0, {
        lo: -2.4,
        hi: 2.4,
      });
      const j = w.joint(d, b, lx + nx * 0.27 + tx * 0.27, 0.9, lz + nz * 0.27 + tz * 0.27, PRY.latch, undefined, false);
      ent({ t: 'cache', b, st: ST.OK, loot: 'med', n: 2, door: d, hinge: h, latch: j, nx, nz, tx, tz });
    }
    {
      const cx = -R + 0.12,
        cz = L.cab,
        b = w.addBox(cx, 1.3, cz, 0.12, 0.3, 0.26, 0, { kind: K.CACHE, friction: 0.7 }),
        c = ent({ t: 'cache', b, st: ST.OK, loot: 'aid', n: 1, cab: 1, glass: [] });
      let j0;
      for (const sy of [-1, 1])
        for (const sz of [-1, 1]) {
          const p = w.addBox(cx + 0.128, 1.3 + sy * 0.145, cz + sz * 0.125, 0.006, 0.14, 0.12, GLASS.kg, {
              kind: K.CRATE,
              friction: 0.4,
              restitution: 0.1,
            }),
            ge = ent({ t: 'glass', b: p, st: ST.OK, of: c.id });
          w.I[p * NI + IO.OW] = ge.id;
          const j = w.weld(p, b, GLASS.hold, j0);
          if (j0 === undefined) j0 = j;
          c.glass.push(p);
        }
      c.gset = j0;
    }
    const shelf = (x, y, z, hx, hy, hz, m) => {
      const b = w.addBox(x, y, z, hx, hy, hz, m, { kind: K.CRATE, friction: 0.55, restitution: 0.02 });
      const e = ent({ t: 'shelf', b, st: ST.OK });
      w.I[b * NI + IO.OW] = e.id;
      return b;
    };
    shelf(L.shelf[0], 0.9, L.shelf[1], 0.45, 0.9, 0.2, LIFT.stand);
    {
      const [fx, fz] = L.food,
        b = w.addBox(fx, 0.36, fz, 0.42, 0.36, 0.3, 45, { kind: K.CACHE, friction: 0.7, restitution: 0 });
      ent({ t: 'cache', b, st: ST.OK, loot: 'food', n: 2 });
      shelf(fx, 0.925, fz, 0.9, 0.2, 0.45, LIFT.shelf);
    }
    // A DRY-STACKED BRICK WALL: loose bricks with no mortar, laid in running bond, one brick thick. Each brick is its own body, held only by its weight
    // and the friction between bricks, so anything that pushes hard enough (Rook, the zombie, a round, a thrown brick) moves them and the wall falls as it falls.
    {
      const B = BRICK,
        n = 7,
        x0 = L.bw[0] - n * B.hx,
        gap = 0.0004;
      for (let c = 0; c < WALLB.courses; c++) {
        const odd = c & 1,
          y = B.hy + c * (2 * B.hy + gap);
        for (let i = 0; i < n + odd; i++) {
          let xa = x0 + i * 2 * B.hx - (odd ? B.hx : 0),
            xb = xa + 2 * B.hx;
          xa = Math.max(xa, x0);
          xb = Math.min(xb, x0 + n * 2 * B.hx);
          const hx = (xb - xa) / 2 - gap / 2;
          if (hx < 0.02) continue; // the ends of the odd courses are half bricks
          const b = w.addBox((xa + xb) / 2, y, L.bw[1], hx, B.hy, B.hz, (B.kg * hx) / B.hx, {
            kind: K.CRATE,
            friction: B.mu,
            restitution: 0.05,
          });
          const e = ent({ t: 'wallb', b, st: ST.OK });
          w.I[b * NI + IO.OW] = e.id;
        }
      }
    }
    // CONTAINERS AND VEHICLES (version 65): solid bodies with real mass that stop sight, rounds and bodies, so some of the dead start out of his view.
    // A 20-foot steel container is 6.06 x 2.44 x 2.59 m and 2,200 kg empty; a car 4.5 x 1.8 x 1.45 m, 1,400 kg; a van 5.0 x 2.0 x 2.1 m, 2,000 kg (published sizes and typical weights). They rest on the ground by their weight and friction (the cars as if braked: 0.8, a guess); where they stand is my choice.
    for (const c of L.cov) {
      const yw = c.rot
        ? yawQ(1, 0)
        : undefined; /* turned a quarter: its length runs along z (the route map was marked when the layout was made) */
      if (c.t === 'cont') {
        const b = w.addBox(c.x, YC.cont.hy, c.z, YC.cont.hx, YC.cont.hy, YC.cont.hz, YC.cont.kg, {
          kind: K.CONT,
          friction: 0.6,
          restitution: 0,
          q: yw,
        });
        const e = ent({ t: 'cont', b, st: ST.OK, col: c.col });
        w.I[b * NI + IO.OW] = e.id;
      } else if (c.t === 'van') {
        const V = YC.van,
          b = w.addBox(c.x, V.hy, c.z, V.hx, V.hy, V.hz, V.kg, { kind: K.PLATE, friction: 0.8, restitution: 0, q: yw });
        const e = ent({ t: 'car', van: 1, b, st: ST.OK, col: c.col });
        w.I[b * NI + IO.OW] = e.id;
      } else {
        const V = YC.car,
          lo = w.addBox(c.x, V.hy, c.z, V.hx, V.hy, V.hz, V.kg * 0.8, {
            kind: K.PLATE,
            friction: 0.8,
            restitution: 0,
            q: yw,
          }),
          up = w.addBox(
            c.x - (c.rot ? 0 : 0.15),
            2 * V.hy + V.cy,
            c.z + (c.rot ? 0.15 : 0),
            V.cx,
            V.cy,
            V.hz * 0.9,
            V.kg * 0.2,
            { kind: K.PLATE, friction: 0.8, restitution: 0, q: yw },
          );
        const e = ent({ t: 'car', b: lo, st: ST.OK, col: c.col }),
          e2 = ent({ t: 'cartop', b: up, st: ST.OK, col: c.col });
        w.I[lo * NI + IO.OW] = e.id;
        w.I[up * NI + IO.OW] = e2.id;
        w.weld(lo, up, 1e7);
      }
    }
  }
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
    zN: 6,
    zHid: 3,
    zFar: 11,
    zApart: 4,
    zClear: 1.2,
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
    L.bw = spot(0.8, 0.15, 0.8, 3) || [0, 0];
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
    L.z.sort(
      (a, b) => Math.hypot(a[0] - S0[0], a[1] - S0[1]) - Math.hypot(b[0] - S0[0], b[1] - S0[1]),
    ); /* the nearest first: the opening shot goes to it */
    return L;
  }
  const BRICK = { hx: 0.1075, hy: 0.0325, hz: 0.05125, kg: 2.3, mu: 0.6 }; // a common clay brick, 215 x 65 x 102.5 mm, 2.3 kg; 0.6: brick on brick friction (a design choice, not measured)
  const WALLB = { x: -1.6, z: -3.2, courses: 8 }; // the wall's middle; it runs across the yard to the left of the line between Rook and where it starts
  function shut(g, e) {
    return e.door !== undefined && g.w.jointedTo(e.door, e.b);
  }
  function glazed(g, e) {
    return !!e.cab && g.w.jointedTo(e.glass[0], e.b);
  }
  function glassCheck(g) {
    const s = g.s,
      w = g.w;
    for (const e of s.ents) {
      if (!e.cab || e.broke) continue;
      if (!glazed(g, e)) {
        e.broke = 1;
        noise(g, px(g, e.b), pz(g, e.b), GLASS.noise, 'glass');
        radio(g, 'MOTH', 'Glass. Heard ' + GLASS.noise + ' m off.');
      }
    }
  }
  function glassRound(g, pane, pe) {
    const c = g.s.ents[g.s.ents[g.w.I[pane * NI + IO.OW]].of],
      R = RND[pe.wid],
      v = pe.vr || R.v,
      J = 0.5 * R.m * v * v;
    if (!c.broke && J > GLASS.joules) g.w.breakSet(c.gset);
  }
  function pryT(g) {
    return opNear(g, ['cache'], 1.8, (e) => e.st === ST.OK && shut(g, e));
  }
  function pryForce(g, o, u) {
    const w = g.w,
      m = w.F[o.b * S + O.MASS],
      sk = o.sk || {};
    const hand = PRY.mu * m * C.GRAV * (0.5 + (0.5 * (sk.brawn | 0)) / 100) * (PRY.lo + (PRY.hi - PRY.lo) * u),
      d = PRY.tip + (1 - (sk.mech | 0) / 100) * PRY.slop;
    return { hand, tip: (hand * TOOL.crowbar.L) / d, ratio: TOOL.crowbar.L / d };
  }
  function trialWorld(g) {
    if (!PREV || PREV.cap !== g.w.cap)
      PREV = { w: new World(g.w.cap, g.w.jcap), pw: new World(g.w.cap, g.w.jcap), cap: g.w.cap };
    PREV.w.copyFrom(g.w);
    return PREV.w;
  }
  /* the chance is counted, not worked out: the same pull is run on a copy of the world for sixteen evenly spaced draws, and the share that opens is shown */
  function pryChance(g) {
    const o = op(g),
      c = pryT(g);
    if (!c) return null;
    const w0 = g.w,
      key = [c.id, Math.round(px(g, o.b) * 50), Math.round(pz(g, o.b) * 50), o.sk.brawn, o.sk.mech].join(',');
    const f = pryForce(g, o, 0.5);
    if (!g._pry || g._pry.key !== key) {
      let n = 0;
      const od = c.door * S;
      for (let i = 0; i < 16; i++) {
        const w = trialWorld(g),
          t = pryForce(g, o, (i + 0.5) / 16),
          p = { hand: t.hand, tip: t.tip, x0: w0.F[od + O.PX], z0: w0.F[od + O.PZ] };
        for (let k = 0; k < PRY.steps; k++) {
          pryPush(w, c, o, p);
          w.step();
        }
        if (!w.jointedTo(c.door, c.b)) n++;
      }
      g._pry = { key, p: Math.round((n / 16) * 100) };
    }
    return {
      p: g._pry.p,
      hand: Math.round(f.hand),
      tip: Math.round(f.tip),
      latch: PRY.latch,
      left: g.s.kit.tools.crowbar | 0,
    };
  }
  /* A shelf unit is a loose steel body. Standing, a shove tips it. Lying on a crate, it pins the crate shut until it is off.
   Lift: both hands under the near edge. The force is set by Brawn with a seeded draw; it points up at first and leans away as
   the edge rises, the same force goes back into Rook, and it ends when the edge passes his reach or his hold runs out. */
  const LIFT = {
    base: 400,
    per: 5,
    lo: 0.8,
    hi: 1.0,
    steps: 90,
    rest: 120,
    rise: 0.9,
    shelf: 120,
    stand: 60,
    noise: 10,
  };
  function covering(g, e, w) {
    w = w || g.w;
    const F = w.F,
      I = w.I,
      o = e.b * S,
      top = F[o + O.PY] + F[o + O.HY];
    for (let b = 0; b < w.n; b++) {
      if (b === e.b) continue;
      const fl = I[b * NI + IO.FL];
      if (!(fl & FL.F_ACTIVE) || fl & FL.F_STATIC || I[b * NI + IO.KD] !== K.CRATE) continue;
      const q = b * S,
        dx = F[q + O.PX] - F[o + O.PX],
        dz = F[q + O.PZ] - F[o + O.PZ],
        dy = F[q + O.PY] - top;
      if (dx * dx + dz * dz < 0.8 * 0.8 && dy > -0.2 && dy < 0.6) return b;
    }
    return -1;
  }
  function liftT(g) {
    return opNear(g, ['cache'], 2.0, (e) => e.st === ST.OK && e.door === undefined && !e.cab && covering(g, e) >= 0);
  }
  function liftForce(o, u) {
    return (LIFT.base + LIFT.per * ((o.sk || {}).brawn | 0)) * (LIFT.lo + (LIFT.hi - LIFT.lo) * u);
  }
  function liftStart(g, c, o, u) {
    const w = g.w,
      F = w.F,
      b = covering(g, c),
      q = b * S,
      r = q + O.R0;
    w.inertia(b);
    let dx = F[o.b * S + O.PX] - F[q + O.PX],
      dz = F[o.b * S + O.PZ] - F[q + O.PZ];
    const l = Math.sqrt(dx * dx + dz * dz) || 1;
    dx /= l;
    dz /= l;
    const hx = F[q + O.HX],
      hz = F[q + O.HZ];
    let lx = F[r] * dx + F[r + 6] * dz,
      lz = F[r + 2] * dx + F[r + 8] * dz;
    const k = Math.min(hx / (Math.abs(lx) || 1e-9), hz / (Math.abs(lz) || 1e-9));
    lx *= k;
    lz *= k;
    return { c: c.id, o: o.id, b, n: LIFT.steps, f: liftForce(o, u), lx, lz, ax: -dx, az: -dz, y0: F[q + O.PY] };
  }
  function liftPush(w, o, p) {
    const F = w.F,
      q = p.b * S,
      r = q + O.R0;
    w.inertia(p.b);
    const gx = F[q + O.PX] + F[r] * p.lx + F[r + 2] * p.lz,
      gy = F[q + O.PY] + F[r + 3] * p.lx + F[r + 5] * p.lz,
      gz = F[q + O.PZ] + F[r + 6] * p.lx + F[r + 8] * p.lz;
    let t = (gy - p.y0) / LIFT.rise;
    if (t > 1) return false;
    if (t < 0) t = 0;
    const up = Math.sqrt(1 - t * t * 0.64),
      j = p.f * DT;
    impAt(w, p.b, gx, gy, gz, p.ax * t * 0.8 * j, up * j, p.az * t * 0.8 * j);
    w.applyImpulse(o.b, -p.ax * t * 0.8 * j, -up * j, -p.az * t * 0.8 * j);
    return true;
  }
  function liftChance(g) {
    const o = op(g),
      c = liftT(g);
    if (!c) return null;
    const key = [c.id, Math.round(px(g, o.b) * 50), Math.round(pz(g, o.b) * 50), o.sk.brawn, g.w.stepCount].join(',');
    if (!g._lift || g._lift.key !== key) {
      let n = 0;
      for (let i = 0; i < 8; i++) {
        const p = liftStart(g, c, o, (i + 0.5) / 8),
          w = trialWorld(g);
        for (let k = 0; k < LIFT.steps + LIFT.rest; k++) {
          if (k < LIFT.steps) liftPush(w, o, p);
          w.step();
        }
        if (covering(g, c, w) < 0) n++;
      }
      const b = covering(g, c);
      g._lift = {
        key,
        p: Math.round((n / 8) * 100),
        f: Math.round(liftForce(o, 0.5)),
        kg: Math.round(g.w.F[b * S + O.MASS]),
      };
    }
    return g._lift;
  }
  function liftStep(g) {
    const s = g.s,
      w = g.w,
      p = s.lift,
      c = s.ents[p.c],
      o = s.ents[p.o];
    if (p.n > 0) liftPush(w, o, p);
    if (--p.n > -LIFT.rest) return;
    const off = covering(g, c) < 0,
      nm = (o.name || 'Rook').toUpperCase();
    s.lift = null;
    noise(g, w.F[p.b * S + O.PX], w.F[p.b * S + O.PZ], LIFT.noise, 'lift');
    radio(
      g,
      nm,
      off
        ? 'It went over. ' + Math.round(p.f) + ' N under the edge. The crate is clear.'
        : 'It came back down. ' + Math.round(p.f) + ' N under the edge was not enough.',
    );
  }
  function impAt(w, b, x, y, z, jx, jy, jz) {
    const o = b * S,
      F = w.F;
    if (!(F[o + O.MASS] > 0)) return;
    const A = w.inertia(b),
      rx = x - F[o + O.PX],
      ry = y - F[o + O.PY],
      rz = z - F[o + O.PZ],
      tx = ry * jz - rz * jy,
      ty = rz * jx - rx * jz,
      tz = rx * jy - ry * jx;
    w.applyImpulse(b, jx, jy, jz);
    F[o + O.WX] += A[0] * tx + A[1] * ty + A[2] * tz;
    F[o + O.WY] += A[1] * tx + A[3] * ty + A[4] * tz;
    F[o + O.WZ] += A[2] * tx + A[4] * ty + A[5] * tz;
  }
  function pryPush(w, c, o, p) {
    const F = w.F,
      od = c.door * S;
    const moved = 2 * ((F[od + O.PX] - p.x0) * c.nx + (F[od + O.PZ] - p.z0) * c.nz);
    if (moved < PRY.travel) {
      impAt(
        w,
        c.door,
        p.x0 + c.tx * 0.27 + c.nx * 0.015,
        F[od + O.PY],
        p.z0 + c.tz * 0.27 + c.nz * 0.015,
        c.nx * p.tip * DT,
        0,
        c.nz * p.tip * DT,
      );
      w.applyImpulse(o.b, c.nx * p.hand * DT, 0, c.nz * p.hand * DT);
    }
  }
  function pryStep(g) {
    const s = g.s,
      w = g.w,
      F = w.F,
      p = s.pry,
      c = s.ents[p.c],
      o = s.ents[p.o],
      od = c.door * S;
    pryPush(w, c, o, p);
    if (--p.n > 0) return;
    const open = !shut(g, c),
      nm = (o.name || 'Rook').toUpperCase();
    s.pry = null;
    noise(g, F[od + O.PX], F[od + O.PZ], open ? PRY.noiseOk : PRY.noiseNo, 'pry');
    radio(
      g,
      nm,
      open
        ? 'The latch let go at ' + Math.round(p.tip) + ' N on the bar tip. The door is open.'
        : 'The latch held. ' + Math.round(p.tip) + ' N on the tip, it needs ' + PRY.latch + '.',
    );
    if ((s.kit.tools.crowbar | 0) <= 0) {
      delete s.kit.tools.crowbar;
      radio(g, nm, 'The crowbar is bent past use.');
    }
  }
  function cacheNear(g) {
    return (
      opNear(g, ['cache'], 1.8, (e) => e.st === ST.OK && !shut(g, e) && !glazed(g, e) && covering(g, e) < 0) ||
      (g.s.yard ? opNear(g, ['zdead'], 1.8, (e) => e.st === ST.DOWN) : null)
    );
  } // in the yard a body that is truly dead can be searched too
  function inAnyLZ(g, b) {
    return g.M.lz.some((l) => {
      const dx = px(g, b) - l[0],
        dz = pz(g, b) - l[1];
      return dx * dx + dz * dz < 2.8 * 2.8;
    });
  }
  function canLeave(g) {
    const live = opsOf(g).filter((o) => o && alive(o));
    return live.length > 0 && live.every((o) => o.hidden < 0 && inAnyLZ(g, o.b));
  } // every living character stands in a green zone
  function supplies(s) {
    return s.loot.food + s.loot.med + s.loot.fuel;
  }
  function availableVerbs(g) {
    const s = g.s,
      o = op(g),
      out = [];
    if (s.over || s.pick || s.phase !== 'player' || s.ap <= 0 || !o || o.st === ST.DOWN) return out;
    const all = availableVerbsAnyAP(g);
    return all.filter((v) => vcost(g, v) <= s.ap);
  }
  function availableVerbsAnyAP(g) {
    const s = g.s,
      o = op(g),
      out = [];
    if (o.hidden >= 0) {
      out.push(VERB.MOVE, VERB.HIDE);
      return out;
    }
    const prone = o.stance === STANCE.PRONE;
    if (!s.old) {
      // Rook alone, with what he carries
      out.push(VERB.MOVE);
      if (cacheNear(g)) out.push(VERB.SEARCH);
      if (!prone && s.kit.tools.crowbar > 0 && pryT(g)) out.push(VERB.PRY);
      if (!prone && liftT(g)) out.push(VERB.LIFT);
      if (lootT(g)) out.push(VERB.LOOT);
      if (s.loot.med > 0 && (o.sick >= 0 || o.hp < 3)) out.push(VERB.MED);
      if (s.yard && o.wounds && o.wounds.some((w) => w.bl > 0) && (s.kit.tools.bandage | 0) > 0) out.push(VERB.BAND);
      if (canLeave(g)) out.push(VERB.LEAVE);
      for (let i = 0; i < 2; i++) {
        const wp = s.kit.ready[i];
        if (!wp) continue;
        const W = WPN[wp.id];
        if (W.c === 'melee' ? !prone : s.kit.ammo[W.a] > 0) out.push(VERB.W1 + i);
      }
      if (!prone) {
        out.push(VERB.SHOVE);
        for (let i = 0; i < THRV.length; i++) if (s.kit.thr[THRV[i]] > 0) out.push(VERB.BOTTLE + i);
        if (s.kit.thr.gren > 0) out.push(VERB.GREN);
      }
      if (!prone && dragTarget(g)) out.push(VERB.DRAG);
      if (opNear(g, ['hollow'], 1.7)) out.push(VERB.HIDE);
      out.push(VERB.BOX);
      if (opNear(g, ['prisoner'], 1.8, (e) => e.st === ST.BOUND)) out.push(VERB.FREE);
      if (!prone) {
        if (grabT(g)) out.push(VERB.GRAB);
        if (holdT(g)) out.push(VERB.HOLDUP);
        if (chokeT(g)) out.push(VERB.CHOKE);
        if (talkT(g)) out.push(VERB.TALK);
      }
      if (gunSlot(s) >= 0 && !s.watch) out.push(VERB.WATCH);
      return out;
    }
    out.push(VERB.MOVE);
    if (cacheNear(g)) out.push(VERB.SEARCH);
    if (s.loot.med > 0 && (o.sick >= 0 || o.hp < 3)) out.push(VERB.MED);
    if (s.yard && o.wounds && o.wounds.some((w) => w.bl > 0) && (s.kit.tools.bandage | 0) > 0) out.push(VERB.BAND);
    if (canLeave(g)) out.push(VERB.LEAVE);
    const sn = o.cls === 'sniper';
    if (sn && s.ammo.rifle > 0) out.push(VERB.RIFLE);
    if (!sn && s.ammo.dart > 0) out.push(VERB.DART);
    if (!prone) out.push(VERB.SHOVE);
    if (!sn && s.ammo.decoy > 0 && !prone) out.push(VERB.DECOY);
    if (!sn && s.ammo.heavy > 0) out.push(VERB.HEAVY);
    if (!sn && s.ammo.charge > 0 && !prone) out.push(VERB.CHARGE);
    if (!prone && dragTarget(g)) out.push(VERB.DRAG);
    if (opNear(g, ['hollow'], 1.7)) out.push(VERB.HIDE);
    if (!sn) out.push(VERB.BOX);
    if (opNear(g, ['prisoner'], 1.8, (e) => e.st === ST.BOUND)) out.push(VERB.FREE);
    if (!sn && !prone) {
      if (grabT(g)) out.push(VERB.GRAB);
      if (holdT(g)) out.push(VERB.HOLDUP);
      if (chokeT(g)) out.push(VERB.CHOKE);
      if (talkT(g)) out.push(VERB.TALK);
    }
    if (!sn && !s.tagged) out.push(VERB.TAG);
    if (sn && s.ammo.rifle > 0 && !s.watch) out.push(VERB.WATCH);
    if (!sn && s.ammo.dart > 0 && syncOk(g)) out.push(VERB.SYNC);
    return out;
  }
  // ---- facing, lines of sight, close moves, teamwork ----
  const isG = (e) => e.t === 'guard' || e.t === 'heavy';
  const tagLive = (e) => (isG(e) && canAct(e)) || (e.t === 'dead' && e.st === ST.HUNT);
  function behind(g, e, x, z) {
    const f = fwdOf(g.w, e.b),
      dx = x - px(g, e.b),
      dz = z - pz(g, e.b),
      l = Math.sqrt(dx * dx + dz * dz) || 1;
    return (f[0] * dx + f[2] * dz) / l < CLOSE.behind;
  }
  function los(g, a, e) {
    // a clear line from a's eyes to e's torso
    const w = g.w,
      ax = px(g, a.b),
      ay = py(g, a.b) + w.F[a.b * S + O.HY] * 0.6,
      az = pz(g, a.b);
    const dx = px(g, e.b) - ax,
      dy = py(g, e.b) - ay,
      dz = pz(g, e.b) - az,
      d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d < 1e-6) return true;
    return w.raycast(ax, ay, az, dx / d, dy / d, dz / d, d, a.b, e.b, [0, 0]) < 0;
  }
  function shotClear(g, a, e) {
    // the first solid thing on the line from a's muzzle to e's torso is e itself (fences stop rounds, though not eyes)
    const w = g.w,
      ax = px(g, a.b),
      ay = py(g, a.b) + w.F[a.b * S + O.HY] * 0.55,
      az = pz(g, a.b);
    const dx = px(g, e.b) - ax,
      dy = py(g, e.b) - ay,
      dz = pz(g, e.b) - az,
      d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d < 1e-6) return true;
    const h = w.raycastSolid(ax, ay, az, dx / d, dy / d, dz / d, d + 0.5, a.b);
    return h >= 0 && entOfBody(g, h) === e;
  }
  function opBehind(g, e) {
    const o = op(g);
    return behind(g, e, px(g, o.b), pz(g, o.b));
  }
  function grabT(g) {
    return opNear(g, ['guard'], CLOSE.grab, (e) => canAct(e) && opBehind(g, e));
  }
  function holdT(g) {
    const o = op(g);
    return opNear(
      g,
      ['guard', 'heavy'],
      CLOSE.hold,
      (e) => (e.st === ST.CALM || e.st === ST.SUSP) && opBehind(g, e) && los(g, o, e),
    );
  }
  function chokeT(g) {
    return opNear(g, ['guard', 'heavy'], CLOSE.choke, (e) => e.st === ST.HELD);
  }
  function talkT(g) {
    return opNear(g, ['guard', 'heavy'], CLOSE.talk, (e) => e.st === ST.HELD && !e.asked);
  }
  function rookOf(g) {
    const s = g.s;
    if (!s.old) {
      const c = s.ents[s.ops[0]];
      return alive(c) && c.hidden < 0 ? [c, 0] : null;
    }
    for (let i = 0; i < s.ops.length; i++) {
      const c = s.ents[s.ops[i]];
      if (c.cls === 'sniper') return alive(c) && c.hidden < 0 ? [c, i] : null;
    }
    return null;
  }
  function syncOk(g) {
    const s = g.s,
      r = rookOf(g);
    if (!r || s.ammo.rifle <= 0 || s.aps[r[1]] < 2) return false;
    return s.ents.some((e) => e.tag && tagLive(e) && shotClear(g, r[0], e));
  }
  // the jointed figure nearest to a point, within r
  function aimEnt(g, x, z, r, f) {
    let best = null,
      bd = r * r;
    for (const e of g.s.ents) {
      if ((!e.rig && !(e.t === 'zdead' && !f)) || !alive(e) || !(g.w.I[e.b * NI + IO.FL] & FL.F_ACTIVE) || (f && !f(e)))
        continue;
      const dx = px(g, e.b) - x,
        dz = pz(g, e.b) - z,
        d = dx * dx + dz * dz;
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    return best;
  }
  // the body a called shot goes for: 1 head, 2 body, 3 arm (the rifle arm first), 4 leg
  function partBody(g, e, part) {
    if (e.t === 'zdead') return e.parts[ZPART[part] | 0];
    const w = g.w,
      R = e.rig,
      ok = (i) => !!R && R.h[i] != null && (!e.limp || e.limp[i] !== 2) && w.hingeAlive(R.h[i]); // a figure with no limb record (seed 48514 met one) is aimed at by its body
    if (part === 1 && ok(0)) return R.p[0];
    if (part === 3) {
      if (ok(2)) return R.p[2];
      if (ok(1)) return R.p[1];
    }
    if (part === 4) {
      if (ok(4)) return R.p[4];
      if (ok(3)) return R.p[3];
    }
    if (part === 5) {
      if (ok(1)) return R.p[1];
      if (ok(2)) return R.p[2];
    }
    if (part === 6) {
      if (ok(3)) return R.p[3];
      if (ok(4)) return R.p[4];
    }
    return e.b;
  }
  function aimExtra(g, verb, qx, qz, part) {
    // the extra point a called shot costs; -1 when there is nothing to call it on
    const o = op(g);
    if (
      !(part >= 1 && part <= 6) ||
      (verb !== VERB.DART && verb !== VERB.HEAVY && verb !== VERB.RIFLE && verb !== VERB.W1 && verb !== VERB.W2)
    )
      return -1;
    const t = aimEnt(g, px(g, o.b) + qx / Q, pz(g, o.b) + qz / Q, 1.0);
    if (!t) return -1;
    return o.cls === 'sniper' && t.tag ? 0 : 1;
  }
  const SHOT = {
    dart: [0.035, 0.08, 46, 0.4],
    heavy: [0.06, 2.4, 70, 0.4],
    rifle: [0.035, RIFLE.mass, RIFLE.speed, 0.45],
  }; // radius, mass, speed, muzzle distance
  // one round from o: level along dx,dz, or, when tb is a body, solved to arrive at its centre
  function fireShot(g, o, k, dx, dz, tb) {
    const s = g.s,
      w = g.w,
      F = w.F,
      oo = o.b * S,
      P = SHOT[k];
    const m = k === 'heavy' ? P[1] * (1 + s.up.heavym) : P[1],
      sp = k === 'dart' ? P[2] * (1 + s.up.dartv) : P[2];
    if (tb >= 0) {
      dx = F[tb * S + O.PX] - F[oo + O.PX];
      dz = F[tb * S + O.PZ] - F[oo + O.PZ];
      const l = Math.sqrt(dx * dx + dz * dz) || 1;
      dx /= l;
      dz /= l;
    }
    const off = P[3] + (o.stance === STANCE.PRONE ? 0.35 : 0);
    const sx = F[oo + O.PX] + dx * off,
      sz = F[oo + O.PZ] + dz * off,
      sy = F[oo + O.PY] + F[oo + O.HY] * 0.55;
    faceBody(w, o.b, dx, dz);
    let vy = 0;
    if (tb >= 0) {
      const hx = F[tb * S + O.PX] - sx,
        hz = F[tb * S + O.PZ] - sz,
        hd = Math.sqrt(hx * hx + hz * hz) || 0.01,
        t = hd / sp;
      vy = (F[tb * S + O.PY] - sy) / t + 0.5 * C.GRAV * t;
    }
    const b = w.addSphere(sx, sy, sz, P[0], m, {
      kind: k === 'dart' ? K.DART : K.SHOT,
      bullet: true,
      group: 1,
      friction: 0.4,
      restitution: 0.1,
      linDamp: 0,
      angDamp: 3,
    });
    w.setVel(b, dx * sp, vy, dz * sp);
    const e = { t: 'proj', b, st: ST.OK, k, life: 0, hit: 0, id: s.ents.length };
    s.ents.push(e);
    w.I[b * NI + IO.OW] = e.id;
    if (k === 'heavy') {
      s.ammo.heavy--;
      noise(g, sx, sz, 26, 'shot');
    } else if (k === 'dart') s.ammo.dart--;
    else {
      s.ammo.rifle--;
      noise(g, sx, sz, rifleNoise(s), 'shot');
      s.wear = (s.wear | 0) + 1;
    }
    if (s.res) s.res.shooter = o.id;
    return b;
  }
  function armsTo(w, e, a) {
    if (e.rig) for (const i of [1, 2]) if (!e.limp[i]) w.hingeTarget(e.rig.h[i], a);
  }
  function holdEnt(g, e, o, how) {
    // grabbed from behind, or held at gunpoint: it does nothing while the hold lasts
    const w = g.w;
    e.st = ST.HELD;
    e.held = how === 'grab' ? CLOSE.grabTurns : CLOSE.holdTurns;
    e.hby = o.id;
    e.hk = how;
    e.plan = null;
    e.sus = 0;
    armsTo(w, e, how === 'hold' ? -2.6 : 0.9);
    w.wake(e.b);
    bark(
      g,
      e,
      how === 'grab' ? 'Mmph!' : ["Don't shoot!", 'Easy. Easy.', 'All right, all right!'][(e.id + g.s.turn) % 3],
    );
  }
  function releaseHeld(g, e, c) {
    // the hold ran out or the captor left: it shouts
    armsTo(g.w, e, 0);
    e.held = 0;
    e.st = ST.SUSP;
    e.bst = ST.ALERT;
    e.lk = [Math.round(px(g, c.b) * 100) / 100, Math.round(pz(g, c.b) * 100) / 100];
    e.seen = 1;
    bark(g, e, 'Intruder! Over here!');
    setAlert(g, e);
  }
  function question(g, e) {
    // what a held guard gives up; the three answers come round in turn
    const s = g.s,
      k = s.talks % 3;
    s.talks++;
    e.asked = 1;
    if (k === 0) {
      s.codeIns = 2;
      bark(g, e, 'The check-in code is Borealis.');
      radio(
        g,
        'HALDEN',
        'Good. We answer their next two radio check-ins with that code. Missing guards will not be noticed.',
      );
    } else if (k === 1) {
      if (s.old) {
        s.ammo.dart += 3;
        s.ammo.rifle += 2;
      } else s.kit.ammo.a22 += 4;
      bark(g, e, 'Take my kit. Just take it.');
      radio(g, 'HALDEN', s.old ? 'Three darts and two rifle rounds from its kit.' : 'Four .22 rounds from its stash.');
    } else {
      let n = 0;
      for (const x of s.ents)
        if (isG(x) && (x.st === ST.SEARCH || x.st === ST.SUSP)) {
          x.st = ST.CALM;
          x.sus = 0;
          x.lk = null;
          x.inv = null;
          n++;
        }
      bark(g, e, 'The stand-down word is Thaw.');
      radio(
        g,
        'HALDEN',
        'Stand-down word sent on their radio. ' +
          n +
          ' searching guard' +
          (n === 1 ? ' returns' : 's return') +
          ' to post.',
      );
    }
  }
  // ---- guards speak: a line when a guard's state changes ----
  const BK = {
    sus: ['Huh?', 'What was that?', 'Hm?'],
    search: ["Who's there?", 'Show yourself!', 'I heard something. Checking.'],
    alert: ['Contact!', 'Intruder!', 'There! I see them!'],
    lost: ['Lost them. Sweep the area.', 'Where did they go?'],
    cool: ['Nothing here.', 'Staying sharp.'],
    calm: ['Must have been the wind.', 'Just the ice settling.', 'Back to my post.'],
    wake: ['Ugh. What hit me?', 'Who did that?'],
  };
  function bark(g, e, txt) {
    const s = g.s;
    s.barks.push([++s.barkN, e.id, txt]);
    if (s.barks.length > 24) s.barks.shift();
  }
  function barkScan(g) {
    const s = g.s;
    for (const e of s.ents) {
      if (!isG(e)) continue;
      const a = e.bst,
        b = e.st;
      if (a === b) continue;
      e.bst = b;
      if (a === undefined) continue;
      let L = null;
      if (b === ST.ALERT) L = BK.alert;
      else if (b === ST.SEARCH) L = a === ST.ALERT ? BK.lost : BK.search;
      else if (b === ST.SUSP) L = a === ST.STUN ? BK.wake : a === ST.SEARCH ? BK.cool : a === ST.CALM ? BK.sus : null;
      else if (b === ST.CALM) L = a === ST.SUSP || a === ST.SEARCH ? BK.calm : null;
      if (L) bark(g, e, L[(e.id + s.turn + s.barkN) % L.length]);
    }
  }
  // ---- radio check-in: every few turns each post answers; a guard that cannot answer is missed and someone is sent ----
  function checkIn(g) {
    const s = g.s,
      miss = s.ents.filter(
        (e) => isG(e) && !e.miss && (e.st === ST.STUN || e.st === ST.DOWN || e.st === ST.HELD || e.st === ST.GONE),
      );
    const able = s.ents.filter((e) => isG(e) && canAct(e));
    if (!able.length) return;
    if (!miss.length) {
      bark(g, able[0], 'All posts report. All quiet.');
      return;
    }
    if (s.codeIns > 0) {
      s.codeIns--;
      radio(
        g,
        'HALDEN',
        'Radio check-in. We answered for the missing with the stolen code. It works ' +
          s.codeIns +
          ' more time' +
          (s.codeIns === 1 ? '.' : 's.'),
      );
      return;
    }
    let sent = 0;
    for (const m of miss) {
      m.miss = 1;
      const act = g.w.I[m.b * NI + IO.FL] & FL.F_ACTIVE,
        mx = act ? px(g, m.b) : m.home[0],
        mz = act ? pz(g, m.b) : m.home[1];
      let best = null,
        bd = 1e18;
      for (const e of able) {
        if ((e.st !== ST.CALM && e.st !== ST.SUSP) || e.sent === s.turn) continue;
        const dx = px(g, e.b) - mx,
          dz = pz(g, e.b) - mz,
          d = dx * dx + dz * dz;
        if (d < bd) {
          bd = d;
          best = e;
        }
      }
      if (best) {
        best.st = ST.SEARCH;
        best.bst = ST.SEARCH;
        best.lk = [Math.round(mx * 100) / 100, Math.round(mz * 100) / 100];
        best.lost = 0;
        best.sent = s.turn;
        bark(g, best, 'Post ' + m.num + ' is not answering. Going to look.');
        sent++;
      }
    }
    radio(
      g,
      'HALDEN',
      'Radio check-in: ' +
        miss.length +
        (miss.length > 1 ? ' guards did' : ' guard did') +
        ' not answer. ' +
        (sent ? 'They are sending someone to look.' : 'Nobody is free to look.'),
    );
  }
  // overwatch: after the enemy has moved, Rook fires once at the nearest tagged or alerted enemy in his line of sight
  function overwatchFire(g) {
    const s = g.s,
      r = rookOf(g);
    s.watch = 0;
    if (!s.old) return overwatchNew(g, r);
    if (!r || s.ammo.rifle <= 0 || s.over) return false;
    let t = null,
      bd = CLOSE.watch * CLOSE.watch;
    for (const tagged of [1, 0]) {
      // a tagged enemy first; failing that, an alerted one
      for (const e of s.ents) {
        if (!tagLive(e) || !(tagged ? e.tag : e.st === ST.ALERT)) continue;
        const dx = px(g, e.b) - px(g, r[0].b),
          dz = pz(g, e.b) - pz(g, r[0].b),
          d = dx * dx + dz * dz;
        if (d < bd && shotClear(g, r[0], e)) {
          bd = d;
          t = e;
        }
      }
      if (t) break;
    }
    if (!t) return false;
    s.fired = 0;
    s.res = { steps: 0, verb: VERB.WATCH, actor: -1, firstHit: -1, drag: -1, proj: -1, kind: 'enemy', movers: [] };
    const b = fireShot(g, r[0], 'rifle', 0, 1, partBody(g, t, 2));
    s.res.actor = b;
    s.res.proj = b;
    radio(g, 'ROOK', 'Overwatch. Taking the shot.');
    return true;
  }
  function overwatchNew(g, r) {
    // Rook alone: one shot from the ready gun at the nearest hunting dead (its head) or alerted holdout (its body) in a clear line
    const s = g.s,
      gi = r ? gunSlot(s) : -1;
    if (gi < 0 || s.over) return false;
    let t = null,
      bd = 16 * 16;
    for (const e of s.ents) {
      if (!(((e.t === 'dead' || e.t === 'zdead') && e.st === ST.HUNT) || (isG(e) && e.st === ST.ALERT))) continue;
      const dx = px(g, e.b) - px(g, r[0].b),
        dz = pz(g, e.b) - pz(g, r[0].b),
        d = dx * dx + dz * dz;
      if (d < bd && shotClear(g, r[0], e)) {
        bd = d;
        t = e;
      }
    }
    if (!t) return false;
    const wp = s.kit.ready[gi],
      W = WPN[wp.id];
    s.fired = 0;
    s.res = { steps: 0, verb: VERB.WATCH, actor: -1, firstHit: -1, drag: -1, proj: -1, kind: 'enemy', movers: [] };
    const b = fireRound(g, r[0], wp.id, 0, 1, 0, partBody(g, t, t.t === 'dead' || t.t === 'zdead' ? 1 : 2));
    s.kit.ammo[W.a]--;
    noise(g, px(g, r[0].b), pz(g, r[0].b), wpnNoise(wp), 'shot');
    if (wp.id === 'r22') wp.wear++;
    s.res.actor = b;
    s.res.proj = b;
    radio(g, 'ROOK', 'Overwatch. Taking the shot.');
    return true;
  }
  function dragTarget(g) {
    return opNear(
      g,
      ['guard', 'heavy', 'prisoner', 'dead'],
      1.9,
      (e) =>
        e.st === ST.STUN ||
        (e.st === ST.DOWN && e.t !== 'dead' && g.w.I[e.b * NI + IO.FL] & FL.F_ACTIVE) ||
        e.st === ST.FREE,
    );
  }
  function packOver(o) {
    return Math.max(0, ((o && o.load) | 0) - PACK.free);
  }
  function dashMax(g) {
    const o = op(g);
    return (
      6 *
      (1 + g.s.up.dash) *
      (o && o.hidden < 0 ? STN_DASH[o.stance | 0] : 1) *
      Math.max(0.4, 1 - PACK.slow * packOver(o))
    );
  }
  function setStanceBody(g, o, n) {
    const w = g.w,
      b = o.b,
      k = b * S,
      h = STN_H[n];
    w.F[k + O.HX] = h[0];
    w.F[k + O.HY] = h[1];
    w.F[k + O.HZ] = h[2];
    w.setPos(b, w.F[k + O.PX], h[1] + 0.002, w.F[k + O.PZ]);
    o.stance = n;
    w.wake(b);
    gunStance(g, o);
  }
  function stanceCost(g) {
    return g.s.stanceFree ? 0 : 1;
  }
  function canStance(g, n) {
    const s = g.s,
      o = op(g);
    return !(
      s.over ||
      s.pick ||
      s.phase !== 'player' ||
      s.res ||
      !o ||
      !alive(o) ||
      o.hidden >= 0 ||
      n === o.stance ||
      !(n >= 0 && n <= 2) ||
      s.ap < stanceCost(g) ||
      s.ap <= 0
    );
  }
  // change stance: the first change each turn is free, later ones cost one action point
  function applyStance(g, n) {
    if (!canStance(g, n)) return false;
    const s = g.s,
      o = op(g);
    s.ap -= stanceCost(g);
    s.stanceFree = false;
    setStanceBody(g, o, n);
    s.fired = 0;
    s.res = { steps: 0, verb: -2, actor: o.b, firstHit: -1, drag: -1, proj: -1, kind: 'player', movers: [o.b] };
    return true;
  }
  // apply a player action (aim in quantized millimetres). Returns false if invalid.
  function applyAction(g, verb, qx, qz, part) {
    const s = g.s,
      w = g.w,
      o = op(g);
    if (availableVerbs(g).indexOf(verb) < 0) return false;
    const ax = qx / Q,
      az = qz / Q;
    const len = Math.sqrt(ax * ax + az * az);
    const wslot = verb === VERB.W1 || verb === VERB.W2 ? verb - VERB.W1 : -1,
      thr = verb >= VERB.BOTTLE && verb <= VERB.PIPEB ? THRV[verb - VERB.BOTTLE] : verb === VERB.GREN ? 'gren' : null;
    const needAim =
      verb !== VERB.LOOT &&
      verb !== VERB.HIDE &&
      verb !== VERB.FREE &&
      verb !== VERB.BOX &&
      verb !== VERB.GRAB &&
      verb !== VERB.HOLDUP &&
      verb !== VERB.CHOKE &&
      verb !== VERB.TALK &&
      verb !== VERB.WATCH &&
      verb !== VERB.SEARCH &&
      verb !== VERB.MED &&
      verb !== VERB.BAND &&
      verb !== VERB.LEAVE &&
      verb !== VERB.PRY &&
      verb !== VERB.LIFT;
    if (needAim && len < 0.05) return false;
    const dx = ax / (len || 1),
      dz = az / (len || 1);
    const ob = o.b,
      oo = ob * S,
      F = w.F;
    if (o.stk) {
      F[oo + O.FR] = o.fr0;
      o.stk = 0;
      s.stick = null;
    } // any action takes him off the stick: his feet plant and the ground's friction is his again
    const mu = Math.sqrt((0.8 + s.up.grip) * 0.8);
    part = part | 0;
    let extra = 0,
      tgt = null;
    const shotV = verb === VERB.DART || verb === VERB.HEAVY || verb === VERB.RIFLE || wslot >= 0,
      tx = F[oo + O.PX] + ax,
      tz = F[oo + O.PZ] + az;
    if (shotV && part >= 1 && part <= 6) {
      tgt = aimEnt(g, tx, tz, 1.0);
      if (tgt) {
        extra = s.old && o.cls === 'sniper' && tgt.tag ? 0 : 1;
        if (s.ap < vcost(g, verb) + extra) return false;
      }
    } // a called shot costs one more point; Rook calls shots on tagged targets for nothing
    if (verb === VERB.TAG) {
      tgt = aimEnt(g, tx, tz, 1.5, (e) => !e.tag && tagLive(e) && los(g, o, e));
      if (!tgt || (px(g, tgt.b) - F[oo + O.PX]) ** 2 + (pz(g, tgt.b) - F[oo + O.PZ]) ** 2 > CLOSE.tag * CLOSE.tag)
        return false;
    }
    if (verb === VERB.SYNC) {
      tgt = aimEnt(g, tx, tz, 1.5, (e) => e.tag && tagLive(e));
      if (!tgt) return false;
    }
    s.fired = 0;
    s.res = { steps: 0, verb, actor: ob, firstHit: -1, drag: -1, proj: -1, kind: 'player', movers: [] };
    if (verb === VERB.MOVE || verb === VERB.DRAG) {
      o.mvT = s.turn;
      let d = len;
      const mx = o.hidden >= 0 ? dashMax(g) * (s.ents[o.hidden].t === 'box' ? 0.5 : 0.6) : dashMax(g);
      if (d > mx) d = mx;
      if (d < 0.4) d = 0.4;
      let body = ob;
      if (o.hidden >= 0) body = s.ents[o.hidden].b;
      const v = Math.sqrt(2 * mu * C.GRAV * d) * (verb === VERB.DRAG ? 1.25 : 1);
      if (body === ob) faceBody(w, ob, dx, dz);
      // running upright is heard nearby; crouched and prone movement is silent; dragging is louder
      if (body === ob && (o.stance === STANCE.STAND || verb === VERB.DRAG))
        noise(g, F[oo + O.PX], F[oo + O.PZ], (verb === VERB.DRAG ? STEP_NOISE + 2 : STEP_NOISE) + packOver(o), 'steps');
      if (s.yard && verb === VERB.MOVE) {
        s.walk = {
          b: body,
          tx: F[body * S + O.PX] + dx * d,
          tz: F[body * S + O.PZ] + dz * d,
          v: paceFor(d, Math.min(PACE.acc, mu * C.GRAV)),
          a: Math.min(PACE.acc, mu * C.GRAV),
          fr: F[body * S + O.FR],
        };
        F[body * S + O.FR] = 0;
        walkStep(g);
      } // his feet do not slide, so while he walks the only push between him and the ground is the one walkStep gives, capped by the grip // the yard: a person's pace, not a shove
      else w.setVel(body, dx * v, 0, dz * v);
      w.wakeIsland(body);
      s.res.actor = body;
      s.res.movers.push(body);
      if (verb === VERB.DRAG) {
        const t = dragTarget(g);
        const tb = t.b;
        const jx = F[oo + O.PX] - dx * 0.35,
          jz = F[oo + O.PZ] - dz * 0.35;
        w.wakeIsland(tb);
        for (const p of t.parts) s.res.movers.push(p);
        s.res.drag = w.joint(ob, tb, jx, 0.5, jz, 1e9, 3000 + w.nj, false);
        s.res.dragEnt = t.id;
        // pull target toward the anchor
      }
    } else if (wslot >= 0) {
      const wp = s.kit.ready[wslot],
        W = WPN[wp.id];
      let b;
      if (W.c === 'melee') {
        // with no part called, a swing goes for the nearest figure in reach along the aim: its body, or its head with a knife
        const t2 = tgt || aimEnt(g, F[oo + O.PX] + dx, F[oo + O.PZ] + dz, 1.25);
        b = swing(g, o, wp.id, dx, dz, t2 ? partBody(g, t2, tgt ? part : wp.id === 'knife' ? 1 : 2) : -1);
        if (--wp.dur <= 0) {
          s.kit.ready[wslot] = null;
          radio(g, 'ROOK', 'The ' + W.n.toLowerCase() + ' broke.');
        }
      } else {
        b = fireRound(g, o, wp.id, dx, dz, 0, tgt ? partBody(g, tgt, part) : -1);
        s.kit.ammo[W.a]--;
        if (W.burst && s.yard && gunOk(g, o))
          s.burst = {
            wid: wp.id,
            slot: wslot,
            n: W.burst - 1,
            at: (s.steps | 0) + W.gap,
          }; /* the rest of the burst fires on its own as the rifle cycles: each round from wherever the recoil has put the muzzle */
        noise(g, F[oo + O.PX], F[oo + O.PZ], wpnNoise(wp), 'shot');
        if (wp.id === 'r22') wp.wear++;
      }
      s.res.actor = b;
      s.res.proj = b;
    } else if (thr) {
      const P = {
        bottle: [0.1, 0.3, K.DECOY, 'decoy', 14],
        brick: [0.09, 2.5, K.SHOT, 'proj', 10],
        petrol: [0.1, 0.8, K.CHARGE, 'petrol', 12],
        flare: [0.08, 0.3, K.DECOY, 'flare', 14],
        pipeb: [0.12, 1.2, K.CHARGE, 'charge', 14],
        gren: [0.035, 0.4, K.CHARGE, 'gren', 30],
      }[thr];
      let d = thr === 'gren' && s.yard && s.aimX > 0.5 ? s.aimX - 0.4 : len;
      if (d > P[4]) d = P[4];
      if (d < 1.5) d = 1.5; /* the grenade goes to the spot under the reticle */
      let gx = dx,
        gz = dz;
      if (thr === 'gren') {
        const sk = ((o.sk || {}).thr | 0) / 100,
          ea = bell(s) * GREN.err * (1.5 - sk),
          ed = 1 + bell(s) * GREN.err * (1.5 - sk);
        const nx = gx - gz * ea,
          nz = gz + gx * ea,
          nl = Math.hypot(nx, nz) || 1;
        gx = nx / nl;
        gz = nz / nl;
        d *= ed;
      } /* the throw is off by his Throwing skill: sideways and long or short (seeded) */
      const v =
        thr === 'gren' ? Math.sqrt((C.GRAV * d * d) / (d + F[oo + O.PY] + F[oo + O.HY])) : Math.sqrt(C.GRAV * d) * 0.96;
      faceBody(
        w,
        ob,
        gx,
        gz,
      ); /* the grenade: the 45-degree speed that lands it d away from his hand's height, with no air drag (a 0.4 kg ball at this speed loses under 1%) */
      const b = w.addSphere(
        F[oo + O.PX] + gx * 0.4,
        F[oo + O.PY] + F[oo + O.HY] + 0.05,
        F[oo + O.PZ] + gz * 0.4,
        P[0],
        P[1],
        {
          kind: P[2],
          group: 1,
          friction: 0.6,
          restitution: thr === 'petrol' ? 0 : 0.25,
          linDamp: thr === 'gren' ? 0 : 0.4,
          angDamp: thr === 'gren' ? 0.3 : 3,
        },
      );
      w.setVel(b, gx * v * INV_SQRT2, v * INV_SQRT2, gz * v * INV_SQRT2);
      const e = { t: P[3], b, st: ST.OK, fuse: -1, hits: 0, life: 0, id: s.ents.length };
      if (thr === 'brick') {
        e.k = 'brick';
        e.wid = 'brick';
        e.by = o.id;
      } else if (thr === 'bottle') {
        e.wid = 'bottle';
        e.by = o.id;
      }
      if (thr === 'flare') e.turns = FLARE.turns;
      if (thr === 'gren') {
        e.fuse = GREN.fuse;
        e.by = o.id;
      }
      s.ents.push(e);
      w.I[b * NI + IO.OW] = e.id;
      s.kit.thr[thr]--;
      s.res.actor = b;
      s.res.proj = b;
      s.res.shooter = o.id;
    } else if (verb === VERB.LOOT) {
      const e = lootT(g);
      lootEnt(g, o, e);
      if (e.st === ST.HELD) bark(g, e, 'Take it. Take it all.');
    } else if (shotV) {
      const b = fireShot(
        g,
        o,
        verb === VERB.DART ? 'dart' : verb === VERB.HEAVY ? 'heavy' : 'rifle',
        dx,
        dz,
        tgt ? partBody(g, tgt, part) : -1,
      );
      s.res.actor = b;
      s.res.proj = b;
    } else if (verb === VERB.DECOY || verb === VERB.CHARGE) {
      const ch = verb === VERB.CHARGE;
      let d = len;
      if (d > 14) d = 14;
      if (d < 1.5) d = 1.5;
      const v = Math.sqrt(C.GRAV * d) * 0.96;
      faceBody(w, ob, dx, dz);
      const b = w.addSphere(
        F[oo + O.PX] + dx * 0.4,
        F[oo + O.PY] + F[oo + O.HY] + 0.05,
        F[oo + O.PZ] + dz * 0.4,
        ch ? 0.12 : 0.1,
        ch ? 1.2 : 0.3,
        { kind: ch ? K.CHARGE : K.DECOY, group: 1, friction: 0.6, restitution: 0.25, linDamp: 0.4, angDamp: 3 },
      );
      w.setVel(b, dx * v * INV_SQRT2, v * INV_SQRT2, dz * v * INV_SQRT2);
      const e = { t: ch ? 'charge' : 'decoy', b, st: ST.OK, fuse: -1, hits: 0, life: 0, id: s.ents.length };
      s.ents.push(e);
      w.I[b * NI + IO.OW] = e.id;
      if (ch) s.ammo.charge--;
      else s.ammo.decoy--;
      s.res.actor = b;
      s.res.proj = b;
    } else if (verb === VERB.SHOVE) {
      faceBody(w, ob, dx, dz);
      const out = [0, 0];
      // the reach is felt along five lines, chest and waist high and a hand to either side, so a push cannot slip between a guard's legs
      let hb = -1,
        hbT = 1e9;
      for (const c of [
        [0.4, 0],
        [0, 0],
        [0.4, 0.15],
        [0.4, -0.15],
        [0, 0.15],
      ]) {
        w.raycast(
          F[oo + O.PX] - dz * c[1],
          F[oo + O.PY] + F[oo + O.HY] * c[0],
          F[oo + O.PZ] + dx * c[1],
          dx,
          0,
          dz,
          0.26 + 1.3,
          ob,
          -1,
          out,
        );
        if (out[1] >= 0 && out[0] < hbT) {
          hbT = out[0];
          hb = out[1];
        }
      }
      if (hb >= 0 && !(w.I[hb * NI + IO.FL] & FL.F_STATIC)) {
        const imp = 110 * (1 + s.up.shove);
        w.wakeIsland(hb);
        w.applyImpulse(hb, dx * imp, imp * 0.12, dz * imp);
        const he = entOfBody(g, hb),
          quiet = he && isG(he) && canAct(he) && behind(g, he, F[oo + O.PX], F[oo + O.PZ]); // a shove from behind makes no sound
        hitEntity(g, hb, imp, ob, 'shove');
        if (!quiet) noise(g, F[oo + O.PX] + dx, F[oo + O.PZ] + dz, 4, 'shove');
        else s.res.hush = he.id;
        s.res.firstHit = hb;
      }
      w.wake(ob);
    } else if (verb === VERB.HIDE) {
      if (o.hidden >= 0 && s.ents[o.hidden].t === 'box') {
        popBox(g, s.ents[o.hidden]);
      } else if (o.hidden >= 0) {
        // climb out
        const cb = s.ents[o.hidden].b;
        const cx = F[cb * S + O.PX],
          cz = F[cb * S + O.PZ];
        const ex = len > 0.05 ? dx : 0,
          ez = len > 0.05 ? dz : -1;
        w.I[ob * NI + IO.FL] |= FL.F_ACTIVE;
        w.setPos(ob, cx + ex * 1.15, 0.87, cz + ez * 1.15);
        w.setVel(ob, 0, 0, 0);
        o.hidden = -1;
        w.order[w.nOrder++] = ob; // re-enter broadphase
      } else {
        const h = opNear(g, ['hollow'], 1.7);
        if (o.stance) setStanceBody(g, o, 0);
        o.hidden = h.id;
        w.remove(ob);
        removeFromOrder(w, ob);
        w.wake(h.b);
      }
    } else if (verb === VERB.BOX) {
      // the carried cardboard box: Moth crouches under it. It is light, so any real knock takes it off.
      if (o.stance !== STANCE.CROUCH) setStanceBody(g, o, STANCE.CROUCH);
      const x = F[oo + O.PX],
        z = F[oo + O.PZ],
        q = [F[oo + O.QW], F[oo + O.QX], F[oo + O.QY], F[oo + O.QZ]];
      w.remove(ob);
      removeFromOrder(w, ob);
      const b = w.addBox(x, 0.425, z, 0.42, 0.42, 0.42, 45, {
        kind: K.BOX,
        lockTilt: true,
        friction: 0.6,
        restitution: 0,
        group: 1,
        angDamp: 4,
        q,
      });
      const e = { t: 'box', b, st: ST.OK, mv: 0, id: s.ents.length };
      s.ents.push(e);
      w.I[b * NI + IO.OW] = e.id;
      o.hidden = e.id;
      s.res.actor = b;
      if (!s.boxMsg) {
        s.boxMsg = 1;
        radio(g, 'HALDEN', 'A cardboard box. On an ice sheet. Fine. Hold still when they look your way.');
      }
    } else if (verb === VERB.SEARCH) {
      // open a cache: one point, a little noise, and what is inside goes in the pack
      const c = cacheNear(g),
        nm = (o.name || 'Moth').toUpperCase();
      noise(g, F[oo + O.PX], F[oo + O.PZ], PACK.searchNoise, 'search');
      if (s.yard) {
        const L = boxItems(c);
        s.open = c.id;
        c.seen = 1;
        radio(
          g,
          nm,
          L.length
            ? (c.t === 'zdead' ? 'Its pockets: ' : 'Open. ') +
                L.map((it) => (it.n > 1 ? it.n + ' ' : '') + itemName(it).toLowerCase()).join(', ') +
                '.'
            : 'Empty.',
        );
      } // the yard: it opens, and what moves where is chosen on the screen
      else {
        c.st = ST.DOWN;
        if (c.loot === 'aid') {
          s.kit.tools.bandage = (s.kit.tools.bandage | 0) + TOOL.bandage.dur;
          const n = Math.min(1, PACK.cap - (o.load | 0));
          if (n > 0) {
            s.loot.med += n;
            o.load = (o.load | 0) + n;
          }
          radio(g, nm, 'Three bandages' + (n > 0 ? ' and one medicine.' : '. The medicine stays, my pack is full.'));
        } else if (c.loot === 'tool') {
          s.kit.tools[c.tool] = (s.kit.tools[c.tool] | 0) + TOOL[c.tool].dur;
          radio(g, nm, 'A ' + TOOL[c.tool].n.toLowerCase() + '. Good for ' + TOOL[c.tool].dur + ' pulls.');
          if (c.wpn) {
            const ok = takeWeapon(s, o, c.wpn);
            radio(
              g,
              nm,
              ok
                ? 'And a ' + WPN[c.wpn].n.toLowerCase() + '. In my kit.'
                : 'And a ' + WPN[c.wpn].n.toLowerCase() + ', but I have no room for it.',
            );
            if (ok) c.wpn = null;
          }
        } else if (c.loot === 'ammo' && !s.old) {
          const k = c.id % 3,
            A = s.kit.ammo;
          if (k === 0) {
            A.a22 += 4;
            radio(g, nm, 'Four .22 rounds.');
          } else if (k === 1) {
            A.shell += 2;
            A.a38 += 2;
            s.kit.thr.brick++;
            radio(g, nm, 'Two shells, two .38 rounds and a brick.');
          } else {
            A.bolt += 2;
            A.rf += 1;
            s.kit.thr.flare++;
            radio(g, nm, 'Two bolts, a rifle round and a flare.');
          }
        } else if (c.loot === 'ammo') {
          s.ammo.dart += 2;
          s.ammo.rifle += 2;
          radio(g, nm, 'Ammunition. Two darts, two rifle rounds.');
        } else if (c.loot === 'info') {
          s.loot.info++;
          radio(g, nm, 'Papers. A map with marks on it. Camp will want this.');
        } else {
          const n = Math.min(c.n, PACK.cap - (o.load | 0));
          if (n <= 0) {
            c.st = ST.OK;
            radio(g, nm, 'My pack is full. ' + LOOTN[c.loot] + ' stays here.');
          } else {
            s.loot[c.loot] += n;
            o.load = (o.load | 0) + n;
            if (n < c.n) {
              c.n -= n;
              c.st = ST.OK;
            }
            radio(
              g,
              nm,
              LOOTN[c.loot] +
                ', ' +
                n +
                '. Pack ' +
                o.load +
                ' of ' +
                PACK.cap +
                '.' +
                (o.load > PACK.free ? ' It slows me.' : ''),
            );
          }
        }
      }
    } else if (verb === VERB.MED) {
      const nm = (o.name || 'Moth').toUpperCase();
      s.loot.med--;
      if (o.load > 0) o.load--;
      else {
        const p = opsOf(g).find((c) => c !== o && c.load > 0);
        if (p) p.load--;
      }
      if (o.sick >= 0) {
        o.sick = -1;
        o.sickT = null;
        radio(g, nm, 'Medicine in. The bite is clean.');
      } else {
        o.hp = Math.min(3, (o.hp | 0) + 1);
        radio(g, nm, 'Patched up.');
      }
    } else if (verb === VERB.BAND) {
      /* a bandage on the worst bleeding: pressed and wrapped well enough to stop it, or only slowed, by his Medicine skill */
      s.kit.tools.bandage--;
      const wd = o.wounds.filter((x) => x.bl > 0).sort((a, b) => b.bl - a.bl)[0],
        ok = roll(s) < 0.5 + (o.sk.med | 0) / 200;
      if (wd) {
        wd.bl = ok ? 0 : wd.bl * 0.6;
        radio(
          g,
          'YOU',
          (ok ? 'Bandaged the ' : 'Bandage on the ') +
            OPPN[wd.part] +
            (ok ? '. Bleeding stopped.' : '. Still seeping.'),
        );
      }
    } else if (verb === VERB.PRY) {
      const c = pryT(g),
        f = pryForce(g, o, roll(s)),
        od = c.door * S;
      s.kit.tools.crowbar--;
      faceBody(w, ob, -c.nx, -c.nz);
      s.pry = { c: c.id, o: o.id, n: PRY.steps, hand: f.hand, tip: f.tip, x0: F[od + O.PX], z0: F[od + O.PZ] };
      w.wake(c.door);
    } else if (verb === VERB.LIFT) {
      const c = liftT(g);
      s.lift = liftStart(g, c, o, roll(s));
      faceBody(w, ob, s.lift.ax, s.lift.az);
      w.wake(s.lift.b);
    } else if (verb === VERB.LEAVE) {
      endMission(g, true);
    } else if (verb === VERB.FREE) {
      const p = opNear(g, ['prisoner'], 1.8, (e) => e.st === ST.BOUND);
      p.st = ST.FREE;
      radio(g, 'VARGA', 'You came. My legs are frozen — you will have to drag me.');
      radio(g, 'HALDEN', 'Drag her to a landing zone. Dragging is slow and loud. Mind the cones.');
    } else if (verb === VERB.GRAB) {
      holdEnt(g, grabT(g), o, 'grab');
    } else if (verb === VERB.HOLDUP) {
      const e = holdT(g);
      faceBody(w, ob, px(g, e.b) - F[oo + O.PX], pz(g, e.b) - F[oo + O.PZ]);
      holdEnt(g, e, o, 'hold');
    } else if (verb === VERB.CHOKE) {
      const e = chokeT(g);
      armsTo(w, e, 0);
      e.held = 0;
      stunEnt(g, e, 'choke', ob);
      e.stun = CLOSE.chokeStun;
      s.res.hush = e.id;
    } else if (verb === VERB.TALK) {
      question(g, talkT(g));
    } else if (verb === VERB.TAG) {
      tgt.tag = 1;
      s.tagged = 1;
    } else if (verb === VERB.WATCH) {
      s.watch = 1;
    } else if (verb === VERB.SYNC) {
      // Moth's dart goes for the head of the tagged enemy aimed at; Rook's round goes for the body of the nearest other tagged enemy he can see, or the same one
      const r = rookOf(g);
      let t2 = null,
        bd = 1e18;
      for (const e of s.ents) {
        if (e === tgt || !e.tag || !tagLive(e) || !shotClear(g, r[0], e)) continue;
        const ddx = px(g, e.b) - px(g, r[0].b),
          ddz = pz(g, e.b) - pz(g, r[0].b),
          d = ddx * ddx + ddz * ddz;
        if (d < bd) {
          bd = d;
          t2 = e;
        }
      }
      if (!t2) t2 = tgt;
      const b = fireShot(g, o, 'dart', dx, dz, partBody(g, tgt, 1));
      fireShot(g, r[0], 'rifle', 0, 1, partBody(g, t2, 2));
      s.aps[r[1]] -= 2;
      s.res.actor = b;
      s.res.proj = b;
    }
    s.ap -= vcost(g, verb) + extra;
    return true;
  }
  // take the box off: Moth reappears crouched where the box stood
  function popBox(g, e) {
    const s = g.s,
      w = g.w,
      o = wearer(g, e.id) || op(g);
    if (e.st !== ST.OK) return;
    const x = px(g, e.b),
      z = pz(g, e.b);
    e.st = ST.GONE;
    w.remove(e.b);
    removeFromOrder(w, e.b);
    if (o.hidden === e.id) {
      w.I[o.b * NI + IO.FL] |= FL.F_ACTIVE;
      w.setPos(o.b, x, STN_H[o.stance | 0][1] + 0.002, z);
      w.setVel(o.b, 0, 0, 0);
      o.hidden = -1;
      w.order[w.nOrder++] = o.b;
    }
  }
  function removeFromOrder(w, b) {
    let k = 0;
    for (let i = 0; i < w.nOrder; i++) if (w.order[i] !== b) w.order[k++] = w.order[i];
    w.nOrder = k;
  }

  // =============================== DAMAGE, NOISE, BLAST =================================
  function entOfBody(g, b) {
    const k = g.w.I[b * NI + IO.OW];
    return k >= 0 ? g.s.ents[k] : null;
  }
  function hitEntity(g, b, imp, src, cause) {
    const e = entOfBody(g, b);
    if (!e || !alive(e)) return;
    const w = g.w,
      kind = w.I[b * NI + IO.KD];
    if (e.t === 'box') {
      const o = wearer(g, e.id) || op(g);
      if (o.hidden === e.id && imp >= T.boxPop) {
        popBox(g, e);
        radio(g, 'HALDEN', 'The box is gone (' + cause + '). You are in the open.');
        hitEntity(g, o.b, imp, src, cause);
      }
      return;
    }
    let eff = imp;
    if (kind === K.PLATE) eff = imp * T.plateShare;
    const role = e.rig && kind !== K.PLATE ? e.rig.p.indexOf(b) : -1;
    if (role >= 0 && e.limp[role] === 2) return; // a limb already torn off is only debris
    const se = src >= 0 ? entOfBody(g, src) : null,
      W = se && se.t === 'proj' && se.wid ? WPN[se.wid] : null;
    if (W) {
      cause = W.n.toLowerCase();
      if (e.rig && (e.t === 'dead' || isG(e))) {
        weaponHit(g, e, kind === K.PLATE ? -1 : role, eff, eff * W.edge, se, cause);
        return;
      }
      if (e.t === 'op') {
        if (imp >= 3) hurtOp(g, e, W.dmg, cause);
        return;
      }
    }
    if (W) {
      eff = imp = imp * W.edge;
    }
    if (e.t === 'guard' || e.t === 'heavy') {
      const kill = e.t === 'heavy' ? T.heavyKill : T.guardKill;
      if (role === 0) {
        if (eff >= T.headKill) {
          if (eff >= T.limbTear * 2) tearLimb(g, e, 0, cause);
          else killEnt(g, e, cause);
        } else if (eff >= T.guardStun) stunEnt(g, e, cause, src);
      } else if (role > 0) {
        if (eff >= T.limbTear) tearLimb(g, e, role, cause);
        else if (eff >= T.guardStun) {
          if (cause === 'dart') limbHurt(g, e, role);
          else stunEnt(g, e, cause, src);
        }
      } else if (eff >= kill) killEnt(g, e, cause);
      else if (eff >= T.guardStun && kind !== K.HPLATE) stunEnt(g, e, cause, src);
    } else if (e.t === 'dead') {
      if (role === 0) {
        if (eff >= T.headKill) tearLimb(g, e, 0, cause);
      } else if (role > 0) {
        if (eff >= T.limbTear) tearLimb(g, e, role, cause);
      } else if (eff >= T.deadKill) killEnt(g, e, cause);
    } else if (e.t === 'op' && !g.s.yard) {
      /* in the yard Rook is not hurt by a bump: how a body striking him hurts him is not built yet */
      // three hit points: a rifle round takes one, a heavy round two, anything crushing takes all
      if (eff >= T.opStun && g.s.steps - (e.hurtAt | 0) > 30) {
        const dmg = eff >= T.opCrush ? 3 : eff >= T.opHard ? 2 : 1;
        e.hp -= dmg;
        e.hurtAt = g.s.steps;
        g.s.hits = (g.s.hits | 0) + 1;
        if (e.hp <= 0) {
          e.hp = 0;
          killEnt(g, e, cause);
        } else {
          radio(g, 'HALDEN', 'You are hit (' + cause + '). ' + e.hp + ' of 3 left. Get out of the line.');
          if (dmg >= 2) e.stun = 1;
        }
      }
    } else if (e.t === 'prisoner') {
      if (eff >= T.prisKill) killEnt(g, e, cause);
    } else if (e.t === 'drum') {
      if (imp >= T.drumTrig && e.fuse < 0) e.fuse = 4;
    } else if (e.t === 'hauler') {
      // only the room hurts the machine: impacts from props, the container, drums, falling
      const sk = src >= 0 ? w.I[src * NI + IO.KD] : 0;
      const room =
        sk === K.CONT ||
        sk === K.CRATE ||
        sk === K.HOLLOW ||
        sk === K.DRUM ||
        sk === K.MAST ||
        cause === 'blast-drum' ||
        cause === 'fall';
      if (room && kind === K.HAULER && e.plates.every((p) => !w.jointedTo(e.b, p)) && imp >= T.haulerCore)
        killEnt(g, e, cause);
    }
  }
  function stunEnt(g, e, cause, src) {
    const s = g.s,
      w = g.w;
    if (e.st === ST.STUN) {
      e.stun = 3;
      return;
    }
    e.st = ST.STUN;
    e.stun = 3;
    e.plan = null;
    s.stuns++;
    rigLimp(w, e, true);
    // the body falls however the blow sent it. Only a choke, which strikes nothing, gets a small push from the one letting it down.
    if (cause === 'choke' && src >= 0) {
      let dx = px(g, e.b) - px(g, src),
        dz = pz(g, e.b) - pz(g, src);
      const l = Math.sqrt(dx * dx + dz * dz) || 1;
      w.applyImpulse(e.b, (dx / l) * 25, 0, (dz / l) * 25);
    } else if (s.old) {
      let dx = 0,
        dz = 1;
      if (src >= 0) {
        dx = px(g, e.b) - px(g, src);
        dz = pz(g, e.b) - pz(g, src);
        const l = Math.sqrt(dx * dx + dz * dz) || 1;
        dx /= l;
        dz /= l;
      }
      const o = e.b * S;
      w.F[o + O.WX] += dz * 2.2;
      w.F[o + O.WZ] -= dx * 2.2;
    }
    w.wakeIsland(e.b);
  }
  function killEnt(g, e, cause) {
    const s = g.s,
      w = g.w;
    if (!alive(e)) return;
    const prev = e.st;
    e.st = ST.DOWN;
    e.plan = null;
    e.cause = cause;
    if (e.t === 'guard' || e.t === 'heavy' || e.t === 'dead') {
      s.kills++;
    }
    if (e.t === 'guard' || e.t === 'heavy') {
      for (let j = 0; j < w.nj; j++)
        if (w.JI[j * C.JNI + C.JALIVE] && e.plates.indexOf(w.JI[j * C.JNI + C.JB]) >= 0) w.cutJoint(j);
    }
    if ((e.b >= 0 && e.t !== 'op') || (e.t === 'op' && e.hidden < 0)) {
      rigLimp(w, e, true);
      w.wakeIsland(e.b);
    }
    if (e.t === 'op') {
      const slot = s.ops.indexOf(e.id),
        nm = e.name || 'Moth',
        other = opsOf(g).find((x) => x !== e && alive(x));
      if (s.reserve > 0) {
        s.reserve--;
        radio(g, 'HALDEN', nm + ' is down. Sending in a recruit from the landing zone.');
        const l = g.M.lz[0];
        const n = spawnOp(g, l[0] + 1, l[1] + 1);
        n.cls = e.cls;
        n.name = nm;
        s.ops[slot] = n.id;
        if (slot === s.sel) s.opIdx = n.id;
        e.t = 'opdead';
      } else if (other) {
        radio(
          g,
          'HALDEN',
          nm +
            (cause === 'turned' ? ' has turned. ' : ' is down (' + cause + '). ') +
            other.name +
            ' carries on alone.',
        );
        s.aps[slot] = 0;
        if (slot === s.sel) {
          s.ap = 0;
          selectOp(g, s.ops.indexOf(other.id));
        }
      } else {
        s.over = { win: false, reason: cause === 'turned' ? nm + ' turned.' : nm + ' was killed (' + cause + ').' };
      }
    }
    if (e.t === 'prisoner' && s.objectives.varga === 0) {
      radio(g, 'HALDEN', 'Varga is dead.');
      s.objectives.varga = -1;
    }
    if (e.t === 'hauler') {
      radio(g, 'HALDEN', 'The Hauler is scrap. Good work.');
      objectiveDone(g, 'hauler');
    }
  }
  function noise(g, x, z, r, why) {
    const s = g.s;
    if (r < 1.2) return;
    if (s.noise.length < 64)
      s.noise.push([
        Math.round(x * 100) / 100,
        Math.round(z * 100) / 100,
        Math.round(r * 100) / 100,
        s.res ? s.res.steps : 0,
      ]);
    for (const e of s.ents) {
      if (!canAct(e) && e.st !== ST.DORMANT) continue;
      const dx = px(g, e.b) - x,
        dz = pz(g, e.b) - z,
        d2 = dx * dx + dz * dz;
      if (e.t === 'zdead') {
        if (s.yard && d2 < r * r * 1.96) {
          e.know = [x, z];
          const o = op(g);
          if (why !== 'impact' || (o && Math.hypot(px(g, o.b) - x, pz(g, o.b) - z) < 3)) {
            e.heardHim = 1;
            e.heardAt = (s.steps | 0) + 1;
          }
        }
        continue;
      } /* heardHim: a sound he made (version 65); a crash elsewhere turns its head but does not wake it */ // the yard's zombie turns to what it hears
      if (e.t === 'guard' || e.t === 'heavy') {
        if (d2 > r * r) continue;
        if (e.st === ST.CALM || e.st === ST.SUSP) {
          if (r >= 20 && d2 < r * 0.6 * (r * 0.6)) {
            e.st = ST.SEARCH;
            e.lk = [x, z];
            e.lost = 0;
          } else {
            e.st = ST.SUSP;
            e.inv = [x, z];
            e.susT = 3;
            e.sus = Math.max(e.sus, 40);
          }
        } else if (e.st === ST.SEARCH) {
          e.lk = [x, z];
          e.lost = 0;
        }
      } else if (e.t === 'dead') {
        const rr = r * 1.4;
        if (d2 > rr * rr) continue;
        if (e.st === ST.DORMANT) {
          e.st = ST.HUNT;
          if (!s.deadAwake) {
            s.deadAwake = 1;
            radio(g, 'HALDEN', 'The cold store is open. More of them are coming out.');
          }
        }
        if (!e.goal || d2 < (e.goal[0] - px(g, e.b)) ** 2 + (e.goal[1] - pz(g, e.b)) ** 2) e.goal = [x, z];
      }
    }
  }
  // A HAND GRENADE (the yard). Thrown at the speed its 45-degree arc needs (his arm is not simulated), off by his Throwing skill; it bounces and rolls as a real
  // 0.4 kg ball and goes off GREN.fuse steps after it leaves his hand. Two things then happen, both physical: GREN.n fragments fly out in every direction as real rounds,
  // each worked out through flesh and bone like any other round; and the blast wave pushes on everything near by its specific impulse (pascal seconds) times the area it
  // shows, falling off with distance. The charge, fragment count, impulse at 1 m and its fall-off are my numbers, not measured (a real grenade throws far more fragments).
  const GREN = { crr: 0.3, fuse: 270, n: 300, i1: 60, fall: 1.6, far: 8, err: 0.08 };
  function grenBlast(g, x, y, z, by) {
    const s = g.s,
      w = g.w,
      F = w.F,
      I = w.I;
    s.blasts = (s.blasts || 0) + 1;
    if (!s.fx) s.fx = [];
    if (s.fx.length < 16) s.fx.push([Math.round(x * 100) / 100, Math.round(z * 100) / 100, 3]);
    const rng = new RNG(s.rngFx);
    s.rngFx = (rng.u32() ^ 0x6a09) >>> 0;
    const R = RND.frag;
    for (let i = 0; i < GREN.n; i++) {
      const u = 2 * rng.f() - 1,
        a = 2 * Math.PI * rng.f(),
        r = Math.sqrt(1 - u * u),
        ux = r * Math.cos(a),
        uy = u,
        uz = r * Math.sin(a);
      const b = w.addSphere(x + ux * 0.05, y + uy * 0.05, z + uz * 0.05, 0.003, R.m, {
        kind: K.SHOT,
        bullet: true,
        group: 77,
        friction: 0.4,
        restitution: 0.1,
        linDamp: 0,
        angDamp: 3,
      });
      w.setVel(b, ux * R.v, uy * R.v, uz * R.v);
      const e = {
        t: 'proj',
        b,
        st: ST.OK,
        k: 'rifle',
        wid: 'frag',
        by,
        life: 0,
        hit: 0,
        id: s.ents.length,
        dir: [ux, uy, uz],
        vr: R.v,
        p0: [x, y, z],
      };
      s.ents.push(e);
      w.I[b * NI + IO.OW] = e.id;
    }
    const imp = (d) => GREN.i1 * Math.pow(Math.max(0.3, d), -GREN.fall); // pascal seconds at distance d
    for (let b = 0; b < w.n; b++) {
      const fl = I[b * NI + IO.FL];
      if (!(fl & FL.F_ACTIVE) || fl & FL.F_STATIC || I[b * NI + IO.KD] === K.SHOT) continue;
      const o = b * S,
        dx = F[o + O.PX] - x,
        dy = F[o + O.PY] - y,
        dz = F[o + O.PZ] - z,
        d = Math.hypot(dx, dy, dz) || 0.01;
      if (d > GREN.far) continue;
      const hb = w.raycastSolid(x, y + 0.05, z, dx / d, dy / d, dz / d, d, b);
      if (hb >= 0 && I[hb * NI + IO.FL] & FL.F_STATIC) continue; // a wall between: it takes nothing (no wrap-round counted)
      const A = 4 * Math.max(F[o + O.HX] * F[o + O.HY], F[o + O.HY] * F[o + O.HZ], F[o + O.HX] * F[o + O.HZ]) * 0.6,
        J = imp(d) * A;
      w.wakeIsland(b);
      w.applyImpulse(b, (dx / d) * J, (dy / d) * J, (dz / d) * J);
    }
    for (const zm of s.zw ? s.zw.mechs : []) {
      mscale(1);
      zWake(g);
      const X = x / MS,
        Y = y / MS,
        Z = z / MS,
        kg = ZBODY.kg / ZBODY.machineKg;
      for (const b of zm.links) {
        const dx = b.pos.x - X,
          dy = b.pos.y - Y,
          dz = b.pos.z - Z,
          dm = Math.hypot(dx, dy, dz) || 0.01,
          d = dm * MS;
        if (d > GREN.far) continue;
        const A = 4 * Math.max(b.hx * b.hy, b.hy * b.hz, b.hx * b.hz) * MS * MS * 0.6,
          J = imp(d) * A,
          dv = J / (b.mass * kg) / MS;
        b.v.x += (dx / dm) * dv;
        b.v.y += (dy / dm) * dv;
        b.v.z += (dz / dm) * dv;
      }
      mscale(0);
    }
    noise(g, x, z, 45, 'blast');
  }
  function explode(g, x, y, z, r, kv, cause) {
    // method from the coldsnap engine's explode(): linear falloff, lifted direction, mass temper,
    // cover lets 40% of the push through, welds snap on shock
    const s = g.s,
      w = g.w,
      F = w.F,
      I = w.I;
    s.blasts = (s.blasts || 0) + 1;
    if (!s.fx) s.fx = [];
    if (s.fx.length < 16) s.fx.push([Math.round(x * 100) / 100, Math.round(z * 100) / 100, r]);
    const rng = new RNG(s.rngFx);
    s.rngFx = (rng.u32() ^ 0x9e37) >>> 0;
    const out = [0, 0];
    for (let b = 0; b < w.n; b++) {
      const fl = I[b * NI + IO.FL];
      if (!(fl & FL.F_ACTIVE) || fl & FL.F_STATIC) continue;
      const o = b * S;
      const ddx = F[o + O.PX] - x,
        ddy = F[o + O.PY] - y,
        ddz = F[o + O.PZ] - z;
      let dist = Math.sqrt(ddx * ddx + ddy * ddy + ddz * ddz);
      if (dist < 0.4) dist = 0.4;
      const hmax = Math.max(F[o + O.HX], F[o + O.HY], F[o + O.HZ]);
      const reach = r + hmax;
      if (dist > reach) continue;
      const f = 1 - dist / reach;
      let dxn = ddx / dist,
        dyn = ddy / dist + 0.5,
        dzn = ddz / dist;
      const dl = Math.sqrt(dxn * dxn + dyn * dyn + dzn * dzn);
      dxn /= dl;
      dyn /= dl;
      dzn /= dl;
      // cover: any static body between burst and target
      const hit = w.raycast(x, y + 0.3, z, ddx / dist, ddy / dist, ddz / dist, dist - hmax, b, -1, out);
      const occ = hit >= 0 && I[hit * NI + IO.FL] & FL.F_STATIC ? 0 : 1;
      const m = F[o + O.MASS];
      const temper = Math.min(1, Math.sqrt(220 / Math.max(80, m)));
      const dvT = m <= 600 ? temper : Math.sqrt(220 / 600) * (600 / m);
      const dv = kv * f * dvT * (0.4 + 0.6 * occ);
      w.wakeIsland(b);
      F[o + O.VX] += dxn * dv;
      F[o + O.VY] += dyn * dv;
      F[o + O.VZ] += dzn * dv;
      const jx = rng.f() - 0.5,
        jz = rng.f() - 0.5;
      if (!(fl & FL.F_LOCK)) {
        F[o + O.WX] += jz * dv * 0.8;
        F[o + O.WZ] -= jx * dv * 0.8;
      }
      // weld shock
      const jmag = m * dv * 0.7;
      for (let j = 0; j < w.nj; j++) {
        const oj = j * C.JNI;
        if (!w.JI[oj + C.JALIVE]) continue;
        if (w.JI[oj + C.JA] !== b && w.JI[oj + C.JB] !== b) continue;
        if (jmag / DT > w.JF[j * C.JS + 6]) w.cutJoint(j);
      }
      const e = entOfBody(g, b),
        kd = I[b * NI + IO.KD];
      if (e && e.rig && (kd === K.GHEAD || kd === K.GARM || kd === K.GLEG)) {
        if (dv >= T.blastTear) tearLimb(g, e, e.rig.p.indexOf(b), cause);
        continue;
      } // a near blast tears limbs; the torso takes the blast damage
      hitEntity(
        g,
        b,
        (e && e.rig && b === e.b ? (e.t === 'heavy' ? 95 : e.t === 'dead' ? 70 : 80) : m) * dv,
        -1,
        cause,
      );
      if (e && e.t === 'drum' && e.fuse < 0) e.fuse = 6;
    }
    if (s.mw && cause !== 'shell') {
      // a burst wounds the machine's joints (coldsnap's rule) and shoves its links
      const mech = mechOf(g);
      s.mw.events.push({ type: 'boom', x: x / MS, y: y / MS, z: z / MS, r: r / MS });
      let near = false;
      for (const b of mech.links) {
        const ddx = b.pos.x * MS - x,
          ddy = b.pos.y * MS - y,
          ddz = b.pos.z * MS - z;
        let d = Math.sqrt(ddx * ddx + ddy * ddy + ddz * ddz);
        if (d < 0.4) d = 0.4;
        if (d > r + 1) continue;
        near = true;
        const f = 1 - d / (r + 1),
          dv = (kv * f * Math.sqrt(220 / 600) * (600 / (mech.mass * MS3))) / MRS;
        b.v.x += (ddx / d) * dv;
        b.v.y += (ddy / d + 0.5) * dv * 0.5;
        b.v.z += (ddz / d) * dv;
      }
      if (near) mechWake(g);
    }
    noise(g, x, z, 35, 'blast');
  }
  function objectiveDone(g, key) {
    const s = g.s;
    if (s.objectives[key] === 1 && key !== 'recruits') return;
    if (key === 'recruits') s.objectives.recruits++;
    else s.objectives[key] = 1;
    if (key !== 'recruits' && key !== 'varga') offerPick(g);
    if (key === 'varga') offerPick(g);
  }
  function offerPick(g) {
    const s = g.s;
    const rng = new RNG(s.rngUp);
    const tier = s.cleanSince ? 1 : 0;
    const idx = [];
    while (idx.length < 3) {
      const k = rng.int(UPG.length);
      if (idx.indexOf(k) < 0) idx.push(k);
    }
    s.rngUp = rng.u32();
    s.pick = { tier, opts: idx.map((k) => [k, UPG[k].d[tier]]) };
    s.cleanSince = true;
  }
  function applyPick(g, i) {
    const s = g.s;
    if (!s.pick || i < 0 || i > 2) return false;
    const [k, v] = s.pick.opts[i];
    const u = UPG[k];
    if (u.id === 'darts') s.ammo.dart += v;
    else if (u.id === 'charges') s.ammo.charge += v;
    else if (u.id === 'heavies') s.ammo.heavy += v;
    else s.up[u.id] += v;
    if (u.id === 'mass') for (const o of opsOf(g)) if (alive(o)) g.w.setMass(o.b, 75 + s.up.mass);
    if (u.id === 'grip') for (const o of opsOf(g)) if (alive(o)) g.w.F[o.b * S + O.FR] = 0.8 + s.up.grip;
    s.pick = null;
    return true;
  }

  // =============================== SIGHT =================================
  const SIGHT = { calmR: 13, alertR: 22, calmCos: 0.6, alertCos: 0.42 };
  function sees(g, e, tb, tx, ty, tz) {
    const w = g.w,
      eb = e.b;
    const ex = px(g, eb),
      ez = pz(g, eb),
      ey = py(g, eb) + (e.rig ? RIG_EYE : 0.7);
    const dx = tx - ex,
      dy = ty - ey,
      dz = tz - ez;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d < 1e-6) return 0;
    const alertish = e.st === ST.ALERT || e.st === ST.SEARCH;
    const R = alertish ? SIGHT.alertR : SIGHT.calmR;
    if (d > R) return 0;
    const f = fwdOf(w, eb);
    const hd = Math.sqrt(dx * dx + dz * dz) || 1;
    const c = (f[0] * dx + f[2] * dz) / hd;
    if (c < (alertish ? SIGHT.alertCos : SIGHT.calmCos) && d > 1.6) return 0;
    const out = [0, 0];
    const hit = w.raycast(ex, ey, ez, dx / d, dy / d, dz / d, d, eb, tb, out);
    if (hit >= 0) return 0;
    return d;
  }
  // what one of the dead makes of a living thing at x,y,z: 2 it knows it is there (smell within 4 m, or a clear line within 10 m, less for a low stance); 0 a solid thing hides it; -1 too far
  const DEADS = { smell: 4, see: 10 };
  function deadSense(g, e, x, y, z, stn, skipB, hit) {
    const w = g.w,
      hb = e.rig ? e.rig.p[0] : e.b,
      ex = px(g, e.b),
      ez = pz(g, e.b),
      ey = py(g, hb),
      dx = x - ex,
      dy = y - ey,
      dz = z - ez,
      hd2 = dx * dx + dz * dz;
    if (hd2 < DEADS.smell * DEADS.smell) return 2;
    const R = DEADS.see * STN_SEE[stn];
    if (hd2 > R * R) return -1;
    const d = Math.sqrt(hd2 + dy * dy) || 1,
      out = [0, 0];
    if (w.raycast(ex, ey, ez, dx / d, dy / d, dz / d, d, e.b, skipB, out) < 0) return 2;
    if (hit) {
      hit[0] = ex + (dx / d) * out[0];
      hit[1] = ey + (dy / d) * out[0];
      hit[2] = ez + (dz / d) * out[0];
    }
    return 0;
  }
  // COVER: what every guard and the Walker would make of a figure standing at x,z in stance stn. It reads the world and changes nothing.
  // One row per watcher in reach: [id, see, shot, bx, by, bz]. see 0: something solid hides the spot from it; 1: it would see the spot if it turned that way; 2: it sees the spot now.
  // shot 1: a straight round from it reaches the spot; 0: something stops it; -1: not judged. bx,by,bz: where its line of sight is stopped.
  function coverAt(g, x, z, stn, skipB) {
    const w = g.w,
      s = g.s,
      rows = [],
      out = [0, 0],
      hy = STN_H[stn][1],
      cy = hy + 0.002;
    for (const e of s.ents) {
      if (isG(e) && canAct(e)) {
        const eb = e.b,
          ex = px(g, eb),
          ez = pz(g, eb),
          ey = py(g, eb) + (e.rig ? RIG_EYE : 0.7);
        const al = e.st === ST.ALERT || e.st === ST.SEARCH,
          R = al ? SIGHT.alertR : SIGHT.calmR;
        let see = -1,
          bx = 0,
          by = 0,
          bz = 0;
        for (let k = 0; k < 2 && see < 1; k++) {
          // the same two points the guards' own sight uses: near the head, then the middle
          const ty = k ? cy : cy + hy * 0.7,
            dx = x - ex,
            dy = ty - ey,
            dz = z - ez,
            d = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (d < 1e-6 || d > R || d > R * STN_SEE[stn]) continue;
          if (w.raycast(ex, ey, ez, dx / d, dy / d, dz / d, d, eb, skipB, out) >= 0) {
            if (see < 0) {
              see = 0;
              bx = ex + (dx / d) * out[0];
              by = ey + (dy / d) * out[0];
              bz = ez + (dz / d) * out[0];
            }
            continue;
          }
          const f = fwdOf(w, eb),
            hd = Math.sqrt(dx * dx + dz * dz) || 1,
            c = (f[0] * dx + f[2] * dz) / hd;
          see = c < (al ? SIGHT.alertCos : SIGHT.calmCos) && d > 1.6 ? 1 : 2;
        }
        if (see < 0) continue;
        let shot = 0;
        if (see > 0 && !e.noGun) {
          const dx = x - ex,
            dz = z - ez,
            l = Math.sqrt(dx * dx + dz * dz) || 1; // the three lines a guard tries: at the figure and a quarter metre to each side
          for (const c of [0, 0.25, -0.25]) {
            const tx = x + (-dz / l) * c - ex,
              tz = z + (dx / l) * c - ez,
              ty = cy - 1.35,
              d = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
            const h = w.raycastSolid(ex, 1.35, ez, tx / d, ty / d, tz / d, d, eb);
            if (h < 0 || h === skipB) {
              shot = 1;
              break;
            }
          }
        }
        rows.push([e.id, see, shot, bx, by, bz]);
      } else if (e.t === 'dead' && e.st === ST.HUNT) {
        const hp = [0, 0, 0],
          k = deadSense(g, e, x, cy, z, stn, skipB, hp);
        if (k >= 0) rows.push([e.id, k, -1, hp[0], hp[1], hp[2]]);
      } else if (e.t === 'mech' && e.st !== ST.DOWN) {
        const mech = mechOf(g);
        if (!mech || Mx.mechFallen(mech)) continue;
        const hb = mech.head.si,
          hx = px(g, hb),
          hyy = py(g, hb),
          hz = pz(g, hb),
          dx = x - hx,
          dy = cy - hyy,
          dz = z - hz;
        if (dx * dx + dz * dz > T.mechSee * T.mechSee) continue;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
        if (w.raycast(hx, hyy, hz, dx / d, dy / d, dz / d, d, hb, skipB, out) >= 0) {
          rows.push([e.id, 0, -1, hx + (dx / d) * out[0], hyy + (dy / d) * out[0], hz + (dz / d) * out[0]]);
          continue;
        }
        let br = C.fm.atan2(dx, dz) - C.fm.atan2(mech.hull.R[6], mech.hull.R[8]);
        while (br > C.fm.PI) br -= C.fm.TAU;
        while (br < -C.fm.PI) br += C.fm.TAU;
        rows.push([e.id, br > T.mechArc || br < -T.mechArc ? 1 : 2, -1, 0, 0, 0]);
      }
    }
    return rows;
  }
  function coverWorst(rows) {
    let m = -1;
    for (const r of rows) if (r[1] > m) m = r[1];
    return m;
  } // -1 nothing in reach, 0 in cover, 1 seen if one turns, 2 seen now
  function sightSample(g) {
    const keep = OPX;
    for (const o of opsOf(g)) {
      OPX = o;
      sightSample1(g);
    }
    OPX = keep;
  }
  function sightSample1(g) {
    const s = g.s,
      w = g.w,
      o = op(g);
    if (!o || !alive(o)) return;
    for (const e of s.ents) {
      if ((e.t !== 'guard' && e.t !== 'heavy') || !canAct(e)) continue;
      if (o.hidden >= 0) {
        const cb = s.ents[o.hidden].b;
        const v2 = w.F[cb * S + O.VX] ** 2 + w.F[cb * S + O.VZ] ** 2;
        const isBox = s.ents[o.hidden].t === 'box',
          hunting = e.st === ST.ALERT || e.st === ST.SEARCH;
        const d = sees(g, e, cb, px(g, cb), py(g, cb), pz(g, cb));
        // a moving box or crate draws the eye; a still cardboard box only fails up close, or to a guard already hunting
        let add = 0;
        if (d > 0) {
          if (v2 > 0.25) add = isBox ? 25 : 15;
          else if (isBox && (d < 2.5 || (hunting && d < 6))) add = hunting ? 35 : 12;
        }
        if (add) {
          e.sus += add;
          e.inv = [px(g, cb), pz(g, cb)];
          if (e.st === ST.CALM) {
            e.st = ST.SUSP;
            e.susT = 3;
          }
          if (isBox && e.sus >= 100) {
            const bx = px(g, cb),
              bz = pz(g, cb);
            popBox(g, s.ents[o.hidden]);
            radio(g, 'HALDEN', 'A guard lifted the box.');
            e.lk = [Math.round(bx * 100) / 100, Math.round(bz * 100) / 100];
            e.seen = 1;
            setAlert(g, e);
          }
        }
      } else {
        const ob = o.b;
        const tx = px(g, ob),
          tz = pz(g, ob);
        let d = sees(g, e, ob, tx, py(g, ob) + w.F[ob * S + O.HY] * 0.7, tz);
        if (!d) d = sees(g, e, ob, tx, py(g, ob), tz);
        const stn = o.stance | 0,
          R = e.st === ST.ALERT || e.st === ST.SEARCH ? SIGHT.alertR : SIGHT.calmR;
        if (d > R * STN_SEE[stn]) d = 0; // a low profile is seen from less far
        if (d > 0) {
          s.exposure++;
          const v2 = w.F[ob * S + O.VX] ** 2 + w.F[ob * S + O.VZ] ** 2;
          let gain = (12 + 40 * (1 - d / R)) * (v2 > 1 ? 1.5 : 1) * STN_GAIN[stn];
          if (d < STN_NEAR[stn]) gain = 100;
          e.sus += gain;
          e.lk = [Math.round(tx * 100) / 100, Math.round(tz * 100) / 100];
          e.seen = 1;
          if (e.st === ST.ALERT) {
            e.lost = 0;
          } else if (e.sus >= 100) setAlert(g, e);
          else if (e.sus >= 35 && e.st === ST.CALM) {
            e.st = ST.SUSP;
            e.inv = e.lk;
            e.susT = 3;
          } else if (e.st === ST.SEARCH) setAlert(g, e);
        }
      }
      // found bodies
      for (const f of s.ents) {
        if (
          (f.t !== 'guard' && f.t !== 'heavy') ||
          f === e ||
          (f.st !== ST.STUN && f.st !== ST.DOWN && f.st !== ST.HELD) ||
          f.foundBy
        )
          continue;
        if (!(w.I[f.b * NI + IO.FL] & FL.F_ACTIVE)) continue;
        const d = sees(g, e, f.b, px(g, f.b), py(g, f.b), pz(g, f.b));
        if (d > 0 && f.st === ST.HELD) {
          if (e.st !== ST.ALERT) {
            e.lk = [Math.round(px(g, f.b) * 100) / 100, Math.round(pz(g, f.b) * 100) / 100];
            e.seen = 1;
            setAlert(g, e);
          }
          continue;
        } // a comrade with its hands up gives the game away
        if (d > 0) {
          f.foundBy = e.id + 1;
          bark(g, e, 'Man down!');
          if (e.st === ST.CALM || e.st === ST.SUSP) {
            e.st = ST.SEARCH;
            e.lk = [px(g, f.b), pz(g, f.b)];
            e.lost = 0;
          }
          if (s.foundMsg !== s.turn) {
            s.foundMsg = s.turn;
            radio(g, 'HALDEN', 'They found a body. That guard is searching.');
          }
        }
      }
    }
  }
  function setAlert(g, e) {
    const s = g.s;
    if (e.st === ST.ALERT) return;
    const wasAny = s.ents.some((x) => (x.t === 'guard' || x.t === 'heavy') && x.st === ST.ALERT);
    e.st = ST.ALERT;
    e.sus = 100;
    e.lost = 0;
    if (!wasAny) {
      s.alerts++;
      s.cleanSince = false;
      radio(g, 'HALDEN', 'You are spotted! Break their line of sight.');
      const mast = s.ents.find((x) => x.t === 'mast');
      if (mast && mast.st === ST.OK && s.reinf < 0) {
        s.reinf = 2;
        radio(g, 'HALDEN', 'They are radioing for reinforcements. Two turns.');
      }
    }
    for (const x of s.ents)
      if ((x.t === 'guard' || x.t === 'heavy') && canAct(x) && x !== e && (x.st === ST.CALM || x.st === ST.SUSP)) {
        const dx = px(g, x.b) - px(g, e.b),
          dz = pz(g, x.b) - pz(g, e.b);
        if (dx * dx + dz * dz < 18 * 18) {
          x.st = ST.SEARCH;
          x.lk = e.lk;
          x.lost = 0;
        }
      }
  }

  // =============================== RESOLUTION =================================
  const MAX_RES = 900;
  function tick(g) {
    const s = g.s,
      w = g.w,
      F = w.F,
      I = w.I,
      r = s.res;
    if (g.zbg && (s.steps | 0) >= g.zbg.due) {
      const J = g.zbg;
      if (!J.done) {
        zJobStep(J);
        if (!J.done) return 'wait';
      }
      g.zbg = null;
      mscale(1);
      J.apply(J.val);
      mscale(0);
    } // its answer is due: used now, or, if not yet worked out, time waits for it
    zTick(g);
    if (s.yard) {
      airStep(g);
      scentStep(g);
      opBodyStep(g);
    }
    if (s.live && r.kind === 'player') livePause(g);
    mechTick(g);
    if (s.yard) glassCheck(g);
    if (s.pry) pryStep(g);
    if (s.lift) liftStep(g);
    if (s.walk) walkStep(g);
    else if (s.live && r.slice) stickStep(g);
    if (s.yard) gunStep(g);
    if (s.burst && (s.steps | 0) >= s.burst.at) {
      const B = s.burst,
        o = op(g),
        wp = s.kit.ready[B.slot];
      if (!o || !alive(o) || !wp || wp.id !== B.wid || !(s.kit.ammo[WPN[B.wid].a] > 0) || !gunOk(g, o)) s.burst = null;
      else {
        gunFire(g, o, B.wid);
        s.kit.ammo[WPN[B.wid].a]--;
        noise(g, px(g, o.b), pz(g, o.b), wpnNoise(wp), 'shot');
        if (--B.n <= 0) s.burst = null;
        else B.at += WPN[B.wid].gap;
      }
    }
    if (s.live && r.slice && s.cool > 0) s.cool--;
    for (const e of s.ents)
      if (e.st === ST.OK && (e.k === 'swing' || e.k === 'brick' || e.wid === 'bottle')) {
        const o = e.b * S;
        e.lv = [F[o + O.VX], F[o + O.VY], F[o + O.VZ]];
      } // what a blow or a thrown thing is doing just before it may strike
    w.step();
    r.steps++;
    s.steps++;
    // impacts: noise from contact events, damage from the per-body peak impact this step
    const EV = w.EV;
    for (let k = 0; k < w.nev; k++) {
      const a = EV[k * 6],
        b = EV[k * 6 + 1],
        imp = EV[k * 6 + 2];
      if (g.fx) {
        const ea = entOfBody(g, a),
          eb = entOfBody(g, b),
          pr =
            ea && ea.t === 'proj' && ea.wid && RND[ea.wid]
              ? ea
              : eb && eb.t === 'proj' && eb.wid && RND[eb.wid]
                ? eb
                : null,
          ot = pr === ea ? eb : ea,
          ob = pr === ea ? b : a;
        if (pr && (!ot || (ot.t !== 'zdead' && ot !== op(g))) && (pr.fxn | 0) < 2) {
          pr.fxn = (pr.fxn | 0) + 1;
          const pb = pr.b * S;
          fxPush(g, {
            k: 'hit',
            p: [EV[k * 6 + 3], EV[k * 6 + 4], EV[k * 6 + 5]],
            d: [F[pb + O.VX], F[pb + O.VY], F[pb + O.VZ]],
            ground: I[ob * NI + IO.KD] === K.GROUND,
            metal: !!(ot && (ot.t === 'car' || ot.t === 'cont' || ot.t === 'locker')),
          });
        }
      } /* a round striking anything but the dead or him: for the page's dust and sparks */
      {
        const ea = entOfBody(g, a),
          eb = entOfBody(g, b);
        if (ea && eb) {
          if (ea.t === 'glass' && eb.t === 'proj' && eb.wid && RND[eb.wid]) glassRound(g, a, eb);
          else if (eb.t === 'glass' && ea.t === 'proj' && ea.wid && RND[ea.wid]) glassRound(g, b, ea);
        }
      }
      {
        const ea = entOfBody(g, a),
          eb = entOfBody(g, b),
          za = ea && ea.t === 'zdead',
          zb = eb && eb.t === 'zdead',
          pt = za ? eb : zb ? ea : null;
        if (
          pt &&
          pt.wid &&
          !pt.zdone &&
          ((pt.t === 'proj' && ((WPN[pt.wid] && WPN[pt.wid].c === 'gun') || pt.wid === 'frag')) || BLOW[pt.wid])
        )
          zStruck(g, za ? ea : eb, za ? a : b, imp, EV[k * 6 + 3], EV[k * 6 + 4], EV[k * 6 + 5], za ? b : a);
      } // a blow or a thrown thing is worked out however lightly it lands
      if (imp < 1.5) continue;
      let mult = 1;
      const ka = I[a * NI + IO.KD],
        kb = I[b * NI + IO.KD];
      if (ka >= K.MECH && ka <= K.MFOOT && kb !== K.SHELL)
        mechStruck(g, a, imp, EV[k * 6 + 3], EV[k * 6 + 4], EV[k * 6 + 5], b);
      else if (kb >= K.MECH && kb <= K.MFOOT && ka !== K.SHELL)
        mechStruck(g, b, imp, EV[k * 6 + 3], EV[k * 6 + 4], EV[k * 6 + 5], a);
      if ((ka === K.GROUND && r.movers.indexOf(b) >= 0) || (kb === K.GROUND && r.movers.indexOf(a) >= 0)) continue; // footfalls are covered by the step noise rule
      if (ka === K.DECOY || kb === K.DECOY) mult = 8 * (1 + s.up.decoy);
      if (ka === K.DART || kb === K.DART) mult = 0.6;
      {
        const pa =
          ka === K.SHOT || ka === K.ESHOT ? entOfBody(g, a) : kb === K.SHOT || kb === K.ESHOT ? entOfBody(g, b) : null;
        if (pa && pa.k === 'swing' && WPN[pa.wid].noise === 0) continue;
      } // a knife makes no sound going in
      const rr = Math.min(T.noiseMax, T.noiseK * Math.sqrt(imp)) * mult;
      if (r.kind === 'enemy' && r.verb === -1) continue; // what the station's own people bump into on their rounds alarms nobody
      if (rr > 2 && !(r.hush >= 0 && (I[a * NI + IO.OW] === r.hush || I[b * NI + IO.OW] === r.hush)))
        noise(g, EV[k * 6 + 3], EV[k * 6 + 5], Math.min(rr, 30), 'impact'); // a guard taken from behind is let down without a sound
      if (r.firstHit < 0 && (a === r.actor || b === r.actor) && ka !== K.GROUND && kb !== K.GROUND)
        r.firstHit = a === r.actor ? b : a;
    }
    for (let b = 0; b < w.n; b++) {
      const fl = I[b * NI + IO.FL];
      if (!(fl & FL.F_ACTIVE) || fl & (FL.F_STATIC | FL.F_SLEEP)) continue;
      const o = b * S;
      const imp = F[o + O.IMPACT];
      if (imp > 1) {
        const src = I[b * NI + IO.HIT];
        const sk = src >= 0 ? I[src * NI + IO.KD] : 0;
        // a body moving under its own power is not hurt by what it walks into; only projectiles,
        // the container and the machine can hurt it mid-move. Ground contact hurts only hard falls.
        const mover = r.movers.indexOf(b) >= 0;
        const hurts = mover
          ? sk === K.DART || sk === K.SHOT || sk === K.ESHOT || sk === K.CONT || sk === K.HAULER
          : sk !== K.GROUND || imp > 40;
        if (hurts) hitEntity(g, b, imp, src, src >= 0 ? kindName(sk) : 'impact');
      }
      // bites: the dead touching the living
      if (imp > 0.2 && I[b * NI + IO.OW] >= 0) {
        const e = s.ents[I[b * NI + IO.OW]];
        if (e && e.t === 'dead' && e.st === ST.HUNT && I[b * NI + IO.HIT] >= 0) {
          const v = entOfBody(g, I[b * NI + IO.HIT]);
          if (v && v !== e) bite(g, e, v);
        }
      }
      if (F[o + O.PY] < -3) {
        const e = entOfBody(g, b);
        if (e && alive(e) && e.b === b) {
          if (e.t === 'hauler') hitEntity(g, b, 1e9, -1, 'fall');
          killEnt(g, e, 'fall');
        }
      }
      if (F[o + O.PY] < -12) {
        w.remove(b);
        removeFromOrder(w, b);
      }
    }
    // slack joints rub: a rag-doll limb does not spin for ever
    for (const e of s.ents)
      if (e.slack && e.rig)
        for (const p of e.parts) {
          const fl = I[p * NI + IO.FL];
          if (!(fl & FL.F_ACTIVE) || fl & FL.F_SLEEP) continue;
          const o = p * S;
          F[o + O.WX] *= 0.96;
          F[o + O.WY] *= 0.96;
          F[o + O.WZ] *= 0.96;
        }
    // joints torn by sustained load (crushed, pulled apart)
    for (const e of s.ents)
      if (e.rig)
        for (let i = 0; i < 5; i++)
          if (e.limp[i] !== 2 && !w.hingeAlive(e.rig.h[i]) && I[e.b * NI + IO.FL] & FL.F_ACTIVE)
            tearLimb(g, e, i, 'torn');
    // fuses
    for (const e of s.ents) {
      if (e.t === 'drum' && e.fuse >= 0 && e.st === ST.OK) {
        if (e.fuse-- === 0) {
          e.st = ST.GONE;
          const x = px(g, e.b),
            y = py(g, e.b),
            z = pz(g, e.b);
          w.remove(e.b);
          removeFromOrder(w, e.b);
          explode(g, x, y, z, 7 * 1, 16, 'blast-drum');
        }
      } else if (e.t === 'shell' && e.st === ST.OK) {
        e.life++;
        const hb = I[e.b * NI + IO.HIT];
        if (hb >= 0 || F[e.b * S + O.PY] < 0.12 || e.life > 240) {
          e.st = ST.GONE;
          const x = px(g, e.b),
            y = Math.max(0.2, py(g, e.b)),
            z = pz(g, e.b);
          w.remove(e.b);
          removeFromOrder(w, e.b);
          explode(g, x, y, z, e.r, e.kv, 'shell');
        }
      } else if (e.t === 'proj' && e.st === ST.OK && e.ml) {
        if (++e.life > e.ml || I[e.b * NI + IO.HIT] >= 0) {
          e.st = ST.GONE;
          w.remove(e.b);
          removeFromOrder(w, e.b);
        }
      } // a swing ends at what it strikes, or at the end of its reach
      else if (
        e.t === 'proj' &&
        e.st === ST.OK &&
        e.wid === 'frag' &&
        s.yard &&
        I[e.b * NI + IO.HIT] >= 0 &&
        (entOfBody(g, I[e.b * NI + IO.HIT]) || {}).t === 'op'
      ) {
        const ov = entOfBody(g, I[e.b * NI + IO.HIT]),
          fo = e.b * S;
        if (alive(ov) && !s.peace)
          opWound(g, opBody(ov), opPart(g, ov, F[fo + O.PX], F[fo + O.PY], F[fo + O.PZ]), 12, OPB.bFrag, 'fragment');
        e.st = ST.GONE;
        w.remove(e.b);
        removeFromOrder(w, e.b);
      } /* a fragment in him: a wound where it struck, and it stays in him */ else if (
        e.t === 'proj' &&
        e.st === ST.OK &&
        e.wid === 'frag' &&
        I[e.b * NI + IO.HIT] >= 0 &&
        !(entOfBody(g, I[e.b * NI + IO.HIT]) || {}).t
      ) {
        e.st = ST.GONE;
        w.remove(e.b);
        removeFromOrder(w, e.b);
      } // a fragment that strikes the ground or a wall stays in it
      else if (e.t === 'proj' && e.st === ST.OK && e.wid && !s.old) {
        if (++e.life > 150) {
          if (s.zw && RND[e.wid] && !e.zdone && e.wid !== 'frag' && e.by === op(g).id)
            radio(g, 'MOTH', 'Missed: the ' + RND[e.wid].n + ' never touched it.');
          e.st = ST.GONE;
          w.remove(e.b);
          removeFromOrder(w, e.b);
        }
      } // a spent round is gone after two and a half seconds
      else if (e.t === 'gren' && e.st === ST.OK) {
        {
          const o = e.b * S;
          if (F[o + O.PY] < 0.05) {
            const vh = Math.hypot(F[o + O.VX], F[o + O.VZ]),
              dv = GREN.crr * C.GRAV * DT;
            if (vh > 1e-4) {
              const k = Math.max(0, vh - dv) / vh;
              F[o + O.VX] *= k;
              F[o + O.VZ] *= k;
              F[o + O.WX] *= k;
              F[o + O.WZ] *= k;
              F[o + O.WY] *= k;
            }
          }
        }
        /* on the ground it ploughs the snow: rolling resistance, Crr x weight */ if (e.fuse-- <= 0) {
          e.st = ST.GONE;
          const x = px(g, e.b),
            y = Math.max(0.05, py(g, e.b)),
            z = pz(g, e.b);
          w.remove(e.b);
          removeFromOrder(w, e.b);
          grenBlast(g, x, y, z, e.by);
        }
      } else if (e.t === 'petrol' && e.st === ST.OK) {
        e.life++;
        if (F[e.b * S + O.IMPACT] > 0 || e.life > 150) {
          e.st = ST.GONE;
          const x = px(g, e.b),
            z = pz(g, e.b);
          w.remove(e.b);
          removeFromOrder(w, e.b);
          burn(g, x, z);
        }
      } else if (e.t === 'charge' && e.st === ST.OK) {
        e.life++;
        if (e.fuse < 0 && (F[e.b * S + O.IMPACT] > 0 || e.life > 150)) e.fuse = 40;
        if (e.fuse >= 0 && e.fuse-- === 0) {
          e.st = ST.GONE;
          const x = px(g, e.b),
            y = py(g, e.b),
            z = pz(g, e.b);
          w.remove(e.b);
          removeFromOrder(w, e.b);
          explode(g, x, y, z, 5.5 * (1 + s.up.blast), 13, 'blast');
        }
      }
    }
    // hidden operative rides the crate
    for (const o of opsOf(g))
      if (o && o.hidden >= 0) {
        const cb = s.ents[o.hidden].b;
        F[o.b * S + O.PX] = F[cb * S + O.PX];
        F[o.b * S + O.PZ] = F[cb * S + O.PZ];
      }
    if (r.steps % 10 === 0) {
      sightSample(g);
      barkScan(g);
    }
    if (r.steps > 480) {
      // settle: anything left barely moving is put to sleep (welded jitter, slow rolls)
      for (let b = 0; b < w.n; b++) {
        const fl = I[b * NI + IO.FL];
        if (!(fl & FL.F_ACTIVE) || fl & (FL.F_STATIC | FL.F_SLEEP)) continue;
        const o = b * S;
        if (
          F[o + O.VX] ** 2 + F[o + O.VY] ** 2 + F[o + O.VZ] ** 2 < 0.25 &&
          F[o + O.WX] ** 2 + F[o + O.WY] ** 2 + F[o + O.WZ] ** 2 < 4.0
        ) {
          I[b * NI + IO.FL] |= FL.F_SLEEP;
          for (let k = 7; k <= 12; k++) F[o + k] = 0;
        }
      }
    }
    const pending =
      s.ents.some((e) => (e.t === 'drum' || e.t === 'charge' || e.t === 'gren') && e.st === ST.OK && e.fuse >= 0) ||
      s.ents.some((e) => (e.t === 'charge' || e.t === 'shell' || e.t === 'petrol') && e.st === ST.OK);
    const me = mechEnt(g),
      mechBusy = (me && !me.park) || zEnts(g).some((z) => !z.park);
    const done =
      (w.stats.awake === 0 && !pending && !s.pry && !s.lift && !s.walk && !mechBusy && r.steps > 2) ||
      (r.slice && r.steps >= r.slice && !s.pry && !s.lift && !s.walk && zEnts(g).every((z) => z.park)) ||
      r.steps >= MAX_RES ||
      s.over; // a slice of running time ends on time: whatever still moves carries on in the next
    if (done) finishResolution(g);
    return done;
  }
  function kindName(k) {
    return (
      {
        [K.DART]: 'dart',
        [K.SHOT]: 'heavy round',
        [K.ESHOT]: 'rifle',
        [K.CRATE]: 'crate',
        [K.HOLLOW]: 'crate',
        [K.CONT]: 'container',
        [K.OP]: 'slam',
        [K.GUARD]: 'body',
        [K.DEAD]: 'the thawed',
        [K.HAULER]: 'the Hauler',
        [K.WALL]: 'wall',
        [K.DRUM]: 'drum',
        [K.MAST]: 'mast',
        [K.PLATE]: 'armor',
        [K.SHELL]: 'shell',
        [K.MECH]: 'the Walker',
        [K.MLINK]: 'the Walker',
        [K.MFOOT]: 'the Walker',
        [K.GHEAD]: 'body',
        [K.GARM]: 'body',
        [K.GLEG]: 'body',
      }[k] || 'impact'
    );
  }
  function bite(g, d, v) {
    if (v.t === 'box') {
      const o = wearer(g, v.id);
      if (!o) return;
      popBox(g, v);
      v = o;
    }
    if (v.t === 'op' && g.s.peace) return; // the thawed smell through cardboard
    if (
      !alive(v) ||
      v.t === 'dead' ||
      v.t === 'drum' ||
      v.t === 'proj' ||
      v.t === 'hollow' ||
      v.t === 'tape' ||
      v.t === 'mast' ||
      v.t === 'cont' ||
      v.t === 'hauler' ||
      v.t === 'charge' ||
      v.t === 'decoy' ||
      v.t === 'cache'
    )
      return;
    if (v.sick >= 0 && v.sick !== undefined) return;
    v.sick = v.t === 'op' ? 8 : 3;
    if (v.t === 'op') radio(g, 'HALDEN', 'You were bitten. The sickness turns you in eight turns. Medicine stops it.');
  }
  function finishResolution(g) {
    walkEnd(g);
    const s = g.s,
      w = g.w,
      r = s.res;
    if (r.steps > s.maxResSteps) s.maxResSteps = r.steps;
    if (r.steps >= MAX_RES) {
      s.capHits++;
      if (g.dbg) {
        const aw = {};
        for (let b = 0; b < w.n; b++) {
          const fl = w.I[b * NI + IO.FL];
          if (fl & FL.F_ACTIVE && !(fl & (FL.F_STATIC | FL.F_SLEEP))) {
            const k = w.I[b * NI + IO.KD];
            aw[k] = (aw[k] | 0) + 1;
          }
        }
        g.dbg.push([
          s.turn,
          r.kind,
          r.verb,
          JSON.stringify(aw),
          s.ents
            .filter(
              (e) =>
                (e.t === 'charge' || e.t === 'shell' || e.t === 'petrol' || (e.t === 'drum' && e.fuse >= 0)) &&
                e.st === ST.OK,
            )
            .map((e) => e.t)
            .join(),
          mechEnt(g) ? mechEnt(g).park : '-',
        ]);
      }
    }
    if (r.drag >= 0) w.cutJoint(r.drag);
    sightSample(g);
    barkScan(g);
    // projectiles are removed once the action ends
    for (const e of s.ents)
      if ((e.t === 'proj' || e.t === 'decoy') && e.st === ST.OK) {
        e.st = ST.GONE;
        w.remove(e.b);
        removeFromOrder(w, e.b);
      }
    // tapes, freeing, extraction
    for (const o of opsOf(g))
      if (o && alive(o)) {
        const ox = px(g, o.b),
          oz = pz(g, o.b);
        for (const e of s.ents)
          if (e.t === 'tape' && e.st === ST.OK) {
            const dx = px(g, e.b) - ox,
              dz = pz(g, e.b) - oz;
            if (dx * dx + dz * dz < 1.6 * 1.6) {
              e.st = ST.GONE;
              w.remove(e.b);
              removeFromOrder(w, e.b);
              s.objectives.tapes++;
              radio(g, 'HALDEN', 'Tape ' + s.objectives.tapes + ' of 3 recovered.');
              if (s.objectives.tapes === 3) objectiveDone(g, 'tapesAll');
            }
          }
      }
    for (const l of g.M.lz) {
      const inLZ = (b) => {
        const dx = px(g, b) - l[0],
          dz = pz(g, b) - l[1];
        return dx * dx + dz * dz < 2.8 * 2.8;
      };
      for (const e of s.ents) {
        if (e.t === 'prisoner' && e.st === ST.FREE && inLZ(e.b)) {
          e.st = ST.GONE;
          w.remove(e.b);
          removeFromOrder(w, e.b);
          s.objectives.varga = 1;
          radio(g, 'HALDEN', 'Varga is with us. She knows this place. Good.');
          objectiveDone(g, 'varga');
        }
        if ((e.t === 'guard' || e.t === 'heavy') && e.st === ST.STUN && inLZ(e.b)) {
          e.st = ST.GONE;
          for (const p of e.parts) {
            if (e.rig && e.rig.p.indexOf(p) >= 0 && e.limp[e.rig.p.indexOf(p)] === 2) continue;
            w.remove(p);
            removeFromOrder(w, p);
          }
          s.reserve++;
          s.objectives.recruits++;
          radio(g, 'HALDEN', 'Recruit aboard. They will wait in reserve.');
        }
      }
    }
    // leaving is the player's own action now (Leave), offered when every living character stands in a green zone
    // mast down?
    const mast = s.ents.find((e) => e.t === 'mast');
    if (mast && mast.st === ST.OK) {
      const top = mast.segs[mast.segs.length - 1];
      if (py(g, top) < 4) {
        mast.st = ST.DOWN;
        s.reinf = -1;
        radio(g, 'HALDEN', 'The radio mast is down. They cannot call for help.');
        objectiveDone(g, 'mast');
      }
    }
    s.res = null;
    if (s.over) return;
    if (s.live && s.phase === 'player') {
      s.lw = null;
      if (s.watch && overwatchFire(g)) return;
      s.ap = AP_MAX;
      s.aps[s.sel] = AP_MAX;
      if (!alive(op(g))) endMission(g, false, 'Rook is dead.');
      return;
    } // with time running there are no turns: the overwatch shot goes as soon as the action's time is up
    if (s.phase === 'player') {
      s.aps[s.sel] = s.ap;
      if (s.ap <= 0 || !alive(op(g))) {
        const k = nextOp(g);
        if (k >= 0) selectOp(g, k);
        else enemyPhase(g, true);
      }
    } else if (s.phase === 'enemy') {
      if (s.watch && overwatchFire(g)) return;
      afterEnemy(g);
    }
  }
  function nextOp(g) {
    const s = g.s;
    for (let i = 0; i < s.ops.length; i++) if (i !== s.sel && s.aps[i] > 0 && alive(s.ents[s.ops[i]])) return i;
    return -1;
  } // another character who can still act
  function endMission(g, win, reason) {
    const s = g.s;
    if (s.over) return;
    const sup = supplies(s),
      inf = s.loot.info + s.objectives.tapes,
      side = s.objectives.mast + s.objectives.hauler + (s.objectives.recruits > 0 ? 1 : 0);
    const score =
      300 * sup + 400 * inf + (s.objectives.varga === 1 ? 1000 : 0) + 400 * side - 250 * s.alerts - 10 * s.turn;
    const rank =
      sup + inf === 0
        ? 'E'
        : score >= 4000
          ? 'S'
          : score >= 3000
            ? 'A'
            : score >= 2000
              ? 'B'
              : score >= 1000
                ? 'C'
                : 'D';
    if (!reason)
      reason =
        'Out with ' +
        sup +
        (sup === 1 ? ' supply' : ' supplies') +
        ' and ' +
        inf +
        (inf === 1 ? ' piece' : ' pieces') +
        ' of information' +
        (s.objectives.varga === 1 ? ', and Varga.' : '.');
    s.over = { win, reason, score, rank, side };
  }

  // =============================== ENEMY PHASE =================================
  function endTurn(g) {
    const s = g.s;
    if (s.over || s.pick || s.phase !== 'player' || s.res) return false;
    enemyPhase(g, false);
    return true;
  }
  function enemyPhase(g) {
    const s = g.s,
      w = g.w;
    s.phase = 'enemy';
    s.noise = [];
    s.fx = [];
    // timers
    for (const e of s.ents) {
      if (e.st === ST.STUN && e.t !== 'op') {
        if (--e.stun <= 0) {
          // stand up
          if (e.t === 'dead') {
            if (!e.crawl) {
              const x = px(g, e.b),
                z = pz(g, e.b);
              rigLimp(w, e, false);
              poseEnt(w, e, x, z, 1, 0);
            }
            w.wakeIsland(e.b);
            e.st = ST.HUNT;
            continue;
          }
          const x = px(g, e.b),
            z = pz(g, e.b);
          rigLimp(w, e, false);
          poseEnt(w, e, x, z, 1, 0);
          w.wakeIsland(e.b);
          e.st = ST.SUSP;
          e.inv = [x, z];
          e.susT = 3;
          e.sus = 60;
          e.foundBy = 0;
          e.miss = 0;
          armsTo(w, e, 0);
        }
      }
      if (e.sick >= 0 && alive(e) && e.t !== 'op') {
        if (e.sick-- === 0) {
          turnDead(g, e);
        }
      }
    }
    if (s.reinf >= 0) {
      if (s.reinf-- === 0) {
        const gt = g.M.gates[1];
        for (let i = 0; i < 2; i++) {
          const c = cellXZ(nearestFree(g.M, cellOf(gt[0] + i * 1.5 - 0.75, gt[1] - 2)));
          const e = spawnGuard(g, c[0], c[1], i === 1, 300 + s.ents.length);
          const ol = s.ents.find((x) => x.st === ST.ALERT);
          e.st = ST.SEARCH;
          e.lk = ol ? ol.lk : [0, 0];
        }
        radio(g, 'HALDEN', 'Reinforcements at the north gate.');
        s.reinf = -1;
      }
    }
    // fires burn and call the dead; flares call them too
    if (s.fires && s.fires.length) {
      burnTick(g);
      for (const f of s.fires) {
        noise(g, f[0], f[1], FIRE.noise, 'fire');
        f[3]--;
      }
      s.fires = s.fires.filter((f) => f[3] > 0);
    }
    for (const e of s.ents)
      if (e.t === 'flare' && e.st === ST.OK) {
        noise(g, px(g, e.b), pz(g, e.b), FLARE.noise, 'flare');
        if (--e.turns <= 0) {
          e.st = ST.GONE;
          w.remove(e.b);
          removeFromOrder(w, e.b);
        }
      }
    for (const e of s.ents) if (e.stag) e.stag = 0;
    // execute plans
    s.res = { steps: 0, verb: -1, actor: -1, firstHit: -1, drag: -1, proj: -1, kind: 'enemy', movers: [] };
    for (const e of s.ents) {
      const p = e.plan;
      if (!p || !canAct(e)) continue;
      if (e.t === 'zdead') {
        if (p.ty === 'zrise') {
          if (++e.fell >= ZD.rise) zRiseNow(g, e);
        } else if (p.ty === 'zgo' && !s.peace) {
          e.act = { ty: 'zgo', t: 0, dur: ZD.dur, tx: p.tx, tz: p.tz };
          e.park = 0;
          e.still = 0;
          e.run = 0;
        }
        continue;
      }
      if (e.t === 'mech') {
        const mech = mechOf(g);
        if (p.ty === 'mwalk') {
          let near = false;
          for (const o of opsOf(g)) {
            const dx = px(g, o.b) - px(g, e.b),
              dz = pz(g, o.b) - pz(g, e.b);
            if (dx * dx + dz * dz < T.mechNear * T.mechNear) near = true;
          }
          if (!near) continue;
        } // it patrols only while a character is within reach; far away it stands frozen and the turn is short
        if (p.ty === 'mrise') {
          if (++e.fell >= 2) {
            e.fell = 0;
            e.downMsg = 0;
            const t = mech.waist.b;
            Mx.respawnMech(s.mw, mech, mech.hull.pos.x, mech.hull.pos.z, e.yaw);
            mechSync(g);
            radio(g, 'HALDEN', 'The Walker is back on its feet.');
            e.act = { ty: 'mstand', t: 0, dur: 170 };
            e.park = 0;
            e.still = 0;
            e.run = 0;
          }
        } else {
          e.act =
            p.ty === 'mwalk'
              ? { ty: 'mwalk', t: 0, dur: 230, tx: p.tx, tz: p.tz }
              : { ty: 'mfire', t: 0, shots: 0, end: 0, tx: p.tx, tz: p.tz };
          e.park = 0;
          e.still = 0;
          e.run = 0;
        }
        continue;
      }
      if (p.ty === 'move' || p.ty === 'ram' || p.ty === 'lunge') {
        if (e.crawl) {
          w.wakeIsland(e.b);
          w.setVel(e.b, p.vx, 0, p.vz);
        } // a crawler drags its slack body along; nothing stands it up
        else {
          faceEnt(w, e, p.vx, p.vz);
          launchEnt(w, e, p.vx, 0, p.vz, p.ty === 'move' ? s.res.movers : null);
        }
      } else if (p.ty === 'swing') {
        faceEnt(w, e, p.dx, p.dz);
        swing(g, e, e.kit.melee, p.dx, p.dz, p.tb);
      } else if (p.ty === 'shoot') {
        faceEnt(w, e, p.dx, p.dz);
        fireEnemy(g, e, p.dx, p.dz, p.dy);
      }
    }
  }
  function fireEnemy(g, e, dx, dz, dy) {
    const s = g.s,
      w = g.w;
    const heavy = e.t === 'heavy';
    if (e.kit && e.kit.gun) {
      e.kit.rounds--;
      noise(g, px(g, e.b), pz(g, e.b), WPN[e.kit.gun].noise, 'shot');
      return fireRound(g, e, e.kit.gun, dx, dz, dy, -1);
    } // its own gun, and one round fewer
    const b = w.addSphere(px(g, e.b) + dx * 0.45, 1.35, pz(g, e.b) + dz * 0.45, 0.05, heavy ? 2.0 : 1.4, {
      kind: K.ESHOT,
      bullet: true,
      group: e.grp,
      restitution: 0.1,
      linDamp: 0,
      angDamp: 3,
    });
    w.setVel(b, dx * 60, (dy || 0) * 60, dz * 60);
    const pe = { t: 'proj', b, st: ST.OK, k: 'rifle', life: 0, id: s.ents.length };
    s.ents.push(pe);
    w.I[b * NI + IO.OW] = pe.id;
    noise(g, px(g, e.b), pz(g, e.b), 24, 'shot');
    return b;
  }
  function turnDead(g, e) {
    const w = g.w;
    if (e.t === 'op') return;
    e.t = 'dead';
    e.st = ST.HUNT;
    e.sick = -1;
    e.plan = null;
    w.I[e.b * NI + IO.KD] = K.DEAD;
    rigLimp(w, e, false);
    const x = px(g, e.b),
      z = pz(g, e.b);
    poseEnt(w, e, x, z, 0, 1);
    radio(g, 'HALDEN', 'A bitten guard has turned.');
  }
  function afterEnemy(g) {
    const s = g.s,
      o = op(g);
    // holds run down; a guard whose captor has gone, or whose time is up, breaks free and shouts
    for (const e of s.ents)
      if (e.st === ST.HELD) {
        const c = s.ents[e.hby],
          keep = e.hk === 'grab' ? CLOSE.grabKeep : CLOSE.holdKeep,
          dx = px(g, c.b) - px(g, e.b),
          dz = pz(g, c.b) - pz(g, e.b);
        if (e.hk === 'yield') continue; // it has given up for good
        if (--e.held <= 0 || !alive(c) || c.hidden >= 0 || dx * dx + dz * dz > keep * keep) releaseHeld(g, e, c);
      }
    // state upkeep
    for (const e of s.ents) {
      if (e.t !== 'guard' && e.t !== 'heavy') continue;
      if (!canAct(e)) continue;
      e.sus = Math.max(0, e.sus - 15);
      if (e.st === ST.ALERT) {
        if (!e.seen) {
          if (++e.lost >= 2) {
            e.st = ST.SEARCH;
            e.lost = 0;
          }
        }
      } else if (e.st === ST.SEARCH) {
        if (!e.seen && ++e.lost >= 4) {
          e.st = ST.SUSP;
          e.susT = 2;
          e.inv = e.lk;
        }
      } else if (e.st === ST.SUSP) {
        if (--e.susT <= 0 && e.sus < 35) e.st = ST.CALM;
      }
      e.seen = 0;
    }
    if (--s.checkIn <= 0) {
      s.checkIn = CLOSE.checkEvery;
      checkIn(g);
    }
    barkScan(g);
    s.tagged = 0;
    s.watch = 0;
    for (const e of s.ents)
      if (isG(e) && e.bleed > 0 && alive(e)) {
        if (--e.bleed === 0) {
          killEnt(g, e, 'bled out');
        }
      }
    burnTick(g);
    for (const o of opsOf(g))
      if (o && o.sick >= 0 && alive(o)) {
        if (o.sick-- === 0) killEnt(g, o, 'turned');
      }
    if (s.over) return;
    s.turn++;
    s.phase = 'player';
    for (let i = 0; i < s.ops.length; i++) {
      const o = s.ents[s.ops[i]];
      s.sfree[i] = true;
      s.aps[i] = alive(o) ? AP_MAX : 0;
      if (alive(o) && o.stun > 0) {
        o.stun--;
        s.aps[i] = 0;
        radio(g, 'HALDEN', (o.name || 'Moth') + ' is stunned and loses this turn.');
      }
    }
    s.ap = s.aps[s.sel];
    s.stanceFree = true;
    if (s.ap <= 0) {
      const k = nextOp(g);
      if (k >= 0) selectOp(g, k);
    }
    planEnemies(g);
    if (s.ap <= 0) enemyPhase(g, true);
  }
  // forward simulation helper: copy world, apply velocity, run until the body sleeps or a contact; returns end pos
  function getPW(g) {
    if (!g.pw) g.pw = new World(g.w.cap, g.w.jcap);
    g.pw.copyFrom(g.w);
    return g.pw;
  }
  function simMove(g, e, vx, vz, maxSteps) {
    const w = getPW(g),
      b = e.b;
    faceEnt(w, e, vx, vz);
    launchEnt(w, e, vx, 0, vz, null);
    let n = 0;
    for (; n < maxSteps; n++) {
      w.step();
      if (w.I[b * NI + IO.FL] & FL.F_SLEEP) break;
    }
    return [w.F[b * S + O.PX], w.F[b * S + O.PY], w.F[b * S + O.PZ], n];
  }
  function simShot(g, e, dx, dz, dy) {
    const w = getPW(g);
    const heavy = e.t === 'heavy',
      W = e.kit && e.kit.gun ? WPN[e.kit.gun] : null,
      sp = W ? W.v : 60;
    const ex = w.F[e.b * S + O.PX],
      ez = w.F[e.b * S + O.PZ];
    const b = w.addSphere(ex + dx * 0.45, 1.35, ez + dz * 0.45, W ? W.r : 0.05, W ? W.m : heavy ? 2.0 : 1.4, {
      kind: K.ESHOT,
      bullet: true,
      group: e.grp,
      restitution: 0.1,
      linDamp: 0,
    });
    w.setVel(b, dx * sp, (dy || 0) * sp, dz * sp);
    for (let n = 0; n < 60; n++) {
      w.step();
      const h = w.I[b * NI + IO.HIT];
      if (h >= 0) return [h, w.F[b * S + O.PX], w.F[b * S + O.PZ]];
      if (w.F[b * S + O.PY] < 0.1) break;
    }
    return [-1, w.F[b * S + O.PX], w.F[b * S + O.PZ]];
  }
  function planMoveTo(g, e, tx, tz, maxD, stopShort) {
    const M = g.M,
      x = px(g, e.b),
      z = pz(g, e.b);
    if (e.crawl) {
      // a crawler: straight at it, a short drag, no forward look
      let dx = tx - x,
        dz = tz - z;
      const l = Math.sqrt(dx * dx + dz * dz) || 1,
        d = Math.min(l, maxD * (e.crawl > 1 ? 0.3 : 0.45));
      if (d < 0.2) return null;
      const v = Math.sqrt(2 * 0.8 * C.GRAV * d) * 1.6;
      return {
        ty: 'move',
        vx: Math.round((dx / l) * v * 1000) / 1000,
        vz: Math.round((dz / l) * v * 1000) / 1000,
        ex: Math.round((x + (dx / l) * d) * 100) / 100,
        ez: Math.round((z + (dz / l) * d) * 100) / 100,
      };
    }
    const st = stepToward(M, x, z, tx, tz, maxD * legFactor(e));
    if (!st) return null;
    let [gx, gz, d] = st;
    if (stopShort) {
      const rem = Math.sqrt((tx - x) ** 2 + (tz - z) ** 2);
      if (rem - d < stopShort) d = Math.max(0, rem - stopShort);
    }
    if (d < 0.3) return null;
    const dx = gx - x,
      dz = gz - z;
    const l = Math.sqrt(dx * dx + dz * dz) || 1;
    const mu = Math.sqrt(g.w.F[e.b * S + O.FR] * 0.8);
    for (let tries = 0; tries < 3; tries++) {
      const v = Math.sqrt(2 * mu * C.GRAV * d);
      const vx = Math.round((dx / l) * v * 1000) / 1000,
        vz = Math.round((dz / l) * v * 1000) / 1000;
      const end = simMove(g, e, vx, vz, 150);
      if (end[1] > -0.5)
        return { ty: 'move', vx, vz, ex: Math.round(end[0] * 100) / 100, ez: Math.round(end[2] * 100) / 100 };
      d *= 0.5;
    }
    return null;
  }
  function planEnemies(g) {
    const s = g.s,
      w = g.w,
      M = g.M;
    let o = null,
      ox = 0,
      oz = 0;
    for (const e of s.ents) {
      e.plan = null;
      if (!canAct(e)) continue;
      if (e.t === 'guard' || e.t === 'heavy') {
        // its quarry: the living, unhidden character nearest to where it last saw one, or nearest to itself
        {
          o = null;
          let bd = 1e18;
          const rx = e.lk ? e.lk[0] : px(g, e.b),
            rz = e.lk ? e.lk[1] : pz(g, e.b);
          for (const c of opsOf(g)) {
            if (!c || !alive(c) || c.hidden >= 0) continue;
            const dx = px(g, c.b) - rx,
              dz = pz(g, c.b) - rz,
              d = dx * dx + dz * dz;
            if (d < bd) {
              bd = d;
              o = c;
            }
          }
          ox = o ? px(g, o.b) : 0;
          oz = o ? pz(g, o.b) : 0;
        }
        if (e.rig && !e.limp[1]) w.hingeTarget(e.rig.h[1], 0);
        if (e.rig && !e.limp[2]) w.hingeTarget(e.rig.h[2], e.st === ST.ALERT ? -1.35 : e.st === ST.SEARCH ? -0.7 : 0); // the rifle arm comes up with the alarm
        if (e.st === ST.ALERT && o && alive(o) && o.hidden < 0) {
          // see now? then choose a shot by forward simulation
          const vis =
            sees(g, Object.assign({}, e, { st: ST.ALERT }), o.b, ox, py(g, o.b), oz) ||
            sees(g, Object.assign({}, e, { st: ST.ALERT }), o.b, ox, py(g, o.b) + w.F[o.b * S + O.HY] * 0.7, oz);
          const dry = e.kit && e.kit.rounds <= 0;
          if (vis && dry && e.kit.melee && !s.peace) {
            const bx = px(g, e.b),
              bz = pz(g, e.b),
              dx = ox - bx,
              dz = oz - bz,
              l = Math.sqrt(dx * dx + dz * dz) || 1;
            if (l < WPN[e.kit.melee].reach + 0.2) {
              e.plan = {
                ty: 'swing',
                dx: Math.round((dx / l) * 1000) / 1000,
                dz: Math.round((dz / l) * 1000) / 1000,
                tb: o.b,
                ex: ox,
                ez: oz,
              };
              continue;
            }
            e.plan = planMoveTo(g, e, ox, oz, 5, 1.1);
            continue;
          }
          if (vis && !e.noGun && !dry && !s.peace) {
            const bx = px(g, e.b),
              bz = pz(g, e.b);
            const dx = ox - bx,
              dz = oz - bz,
              l = Math.sqrt(dx * dx + dz * dz) || 1;
            const cands = [
              [0, 0],
              [0.25, 0],
              [-0.25, 0],
            ];
            let chosen = null;
            for (const c of cands) {
              const tx = ox + (-dz / l) * c[0],
                tz = oz + (dx / l) * c[0];
              const ddx = tx - bx,
                ddz = tz - bz,
                ll = Math.sqrt(ddx * ddx + ddz * ddz) || 1;
              const ux = Math.round((ddx / ll) * 1000) / 1000,
                uz = Math.round((ddz / ll) * 1000) / 1000,
                uy = Math.round(((py(g, o.b) - 1.35) / ll) * 1000) / 1000;
              const r = simShot(g, e, ux, uz, uy);
              if (r[0] === o.b) {
                chosen = {
                  ty: 'shoot',
                  dy: uy,
                  dx: ux,
                  dz: uz,
                  hx: Math.round(r[1] * 100) / 100,
                  hz: Math.round(r[2] * 100) / 100,
                  hit: 1,
                };
                break;
              }
              if (!chosen)
                chosen = {
                  ty: 'shoot',
                  dy: uy,
                  dx: ux,
                  dz: uz,
                  hx: Math.round(r[1] * 100) / 100,
                  hz: Math.round(r[2] * 100) / 100,
                  hit: 0,
                };
            }
            if (chosen && chosen.hit) {
              e.plan = chosen;
              continue;
            }
          }
          if (e.lk) e.plan = planMoveTo(g, e, e.lk[0], e.lk[1], 5, 3);
        } else if (e.st === ST.ALERT || e.st === ST.SEARCH) {
          if (e.lk) {
            const k = (s.turn + e.id) % 4;
            const off = [
              [0, 0],
              [3, 0],
              [0, 3],
              [-3, -3],
            ][k];
            e.plan = planMoveTo(g, e, e.lk[0] + off[0], e.lk[1] + off[1], 5, 0.5);
          }
        } else if (e.st === ST.SUSP) {
          if (e.inv) e.plan = planMoveTo(g, e, e.inv[0], e.inv[1], 4, 1.5);
        } else if (e.st === ST.CALM && e.route) {
          let wp = e.route[e.wi];
          const dx = wp[0] - px(g, e.b),
            dz = wp[1] - pz(g, e.b);
          if (dx * dx + dz * dz < 1.2 * 1.2) {
            e.wi = (e.wi + 1) % e.route.length;
            wp = e.route[e.wi];
          }
          e.plan = planMoveTo(g, e, wp[0], wp[1], 4, 0);
        } else if (e.st === ST.CALM && !e.route) {
          // posted: turn to face the next quarter every other turn
          if ((s.turn + e.id) % 2 === 0) {
            const k = ((s.turn >> 1) + e.id) % 4;
            const d = [
              [0, 1],
              [1, 0],
              [0, -1],
              [-1, 0],
            ][k];
            faceEnt(w, e, d[0], d[1]);
          }
        }
      } else if (e.t === 'dead') {
        if (e.st !== ST.HUNT) continue;
        // prey: the one it already follows while within 14 m; else the nearest living it smells (4 m) or sees (10 m, less for a low stance)
        let best = null,
          bd = 14 * 14;
        const prey = (v) =>
          alive(v) &&
          ((v.t === 'op' && !s.peace && (v.hidden < 0 || s.ents[v.hidden].t === 'box')) ||
            v.t === 'guard' ||
            v.t === 'heavy' ||
            v.t === 'prisoner');
        const cur = e.tgt >= 0 ? s.ents[e.tgt] : null;
        if (cur && prey(cur)) {
          const dx = px(g, cur.b) - px(g, e.b),
            dz = pz(g, cur.b) - pz(g, e.b);
          if (dx * dx + dz * dz < bd) best = cur;
        }
        if (!best)
          for (const v of s.ents) {
            if (!prey(v)) continue;
            const dx = px(g, v.b) - px(g, e.b),
              dz = pz(g, v.b) - pz(g, e.b),
              d = dx * dx + dz * dz;
            if (d >= bd) continue;
            if (deadSense(g, e, px(g, v.b), py(g, v.b), pz(g, v.b), v.t === 'op' ? v.stance | 0 : 0, v.b, null) === 2) {
              bd = d;
              best = v;
            }
          }
        e.tgt = best ? best.id : -1;
        if (best) {
          const dx = px(g, best.b) - px(g, e.b),
            dz = pz(g, best.b) - pz(g, e.b),
            d = Math.sqrt(dx * dx + dz * dz) || 1;
          const lv = e.crawl ? 2.5 : 5 - (e.limp ? 1.5 * ((e.limp[1] ? 1 : 0) + (e.limp[2] ? 1 : 0)) : 0); // a broken or missing arm cannot grab: the lunge is weaker
          if (d < (e.crawl ? 1.2 : 1.9)) {
            e.plan = {
              ty: 'lunge',
              vx: Math.round((dx / d) * lv * 1000) / 1000,
              vz: Math.round((dz / d) * lv * 1000) / 1000,
              ex: px(g, best.b),
              ez: pz(g, best.b),
            };
            continue;
          }
          e.plan = planMoveTo(g, e, px(g, best.b), pz(g, best.b), 2.5, 0.9);
          e.goal = null;
        } else if (e.goal) {
          const dx = e.goal[0] - px(g, e.b),
            dz = e.goal[1] - pz(g, e.b);
          if (dx * dx + dz * dz < 1.5 * 1.5) e.goal = null;
          else e.plan = planMoveTo(g, e, e.goal[0], e.goal[1], 2.5, 0);
        } else if (e.home && (s.turn + e.id) % 2 === 0) {
          // nothing to hunt: drift about its patch
          const k = ((s.turn >> 1) + e.id) % 4,
            d = [
              [2.5, 0],
              [0, 2.5],
              [-2.5, 0],
              [0, -2.5],
            ][k];
          e.plan = planMoveTo(g, e, e.home[0] + d[0], e.home[1] + d[1], 1.4, 0);
        }
      } else if (e.t === 'zdead') {
        e.plan = planZ(g, e);
      } else if (e.t === 'mech') {
        e.plan = planMech(g, e);
      } else if (e.t === 'hauler') {
        const vis =
          o &&
          o.hidden < 0 &&
          alive(o) &&
          sees(g, Object.assign({}, e, { st: ST.ALERT }), o.b, ox, py(g, o.b), oz) &&
          (ox - px(g, e.b)) ** 2 + (oz - pz(g, e.b)) ** 2 < 18 * 18;
        if (vis) {
          const dx = ox - px(g, e.b),
            dz = oz - pz(g, e.b),
            d = Math.sqrt(dx * dx + dz * dz) || 1;
          const v = Math.sqrt(2 * 0.85 * C.GRAV * 9);
          const vx = Math.round((dx / d) * v * 1000) / 1000,
            vz = Math.round((dz / d) * v * 1000) / 1000;
          const end = simMove(g, e, vx, vz, 200);
          e.plan = { ty: 'ram', vx, vz, ex: Math.round(end[0] * 100) / 100, ez: Math.round(end[2] * 100) / 100 };
          if (e.st !== ST.ALERT) {
            e.st = ST.ALERT;
            radio(g, 'HALDEN', 'The Hauler has seen you. Nothing you carry can hurt it. Use the yard.');
          }
        } else {
          const loop = g.M.spawns.haulerLoop;
          let wp = loop[e.wi];
          const dx = wp[0] - px(g, e.b),
            dz = wp[1] - pz(g, e.b);
          if (dx * dx + dz * dz < 1.5 * 1.5) {
            e.wi = (e.wi + 1) % loop.length;
            wp = loop[e.wi];
          }
          const dd = Math.sqrt((wp[0] - px(g, e.b)) ** 2 + (wp[1] - pz(g, e.b)) ** 2) || 1;
          const d = Math.min(3, dd);
          const v = Math.sqrt(2 * Math.sqrt(0.9 * 0.8) * C.GRAV * d);
          const vx = Math.round(((wp[0] - px(g, e.b)) / dd) * v * 1000) / 1000,
            vz = Math.round(((wp[1] - pz(g, e.b)) / dd) * v * 1000) / 1000;
          const end = simMove(g, e, vx, vz, 150);
          e.plan = { ty: 'move', vx, vz, ex: Math.round(end[0] * 100) / 100, ez: Math.round(end[2] * 100) / 100 };
        }
      }
    }
  }

  // =============================== DRIVER: log, replay, hash =================================
  // =============================== AUTO-PAUSE: time runs, and stops itself =================================
  // With it on (the yard only), there are no turns. Every action Rook takes runs in the same time as the zombie: an action point is
  // LIVE.ap steps of time (a turn's 7 s over 3 points), and the zombie moves through that much time while he acts. Wait lets one point
  // of time pass with Rook still. Time stops by itself, mid-stride if need be, when something happens that a player would want to
  // answer: it comes within reach, it goes down or gets up, it is hit. Every 7 s of time counts as a turn passing.
  const LIVE = { slice: 15, ap: Math.round(ZD.dur / AP_MAX), near: 1.6 };
  function applyLive(g, on) {
    const s = g.s;
    if (!s.yard || s.over || s.res || s.phase !== 'player') return false;
    s.live = on === 2 ? 2 : on ? 1 : 0;
    if (s.live) {
      s.ap = AP_MAX;
      s.aps[s.sel] = AP_MAX;
    }
    return true;
  }
  function liveGo(g, pts, n) {
    // the zombie's time for this action (or n steps of running time): it goes for Rook for as long as that lasts
    const s = g.s,
      steps = n || LIVE.ap * pts;
    s.ap = AP_MAX;
    s.aps[s.sel] = AP_MAX;
    if (s.live === 2)
      s.focus = Math.min(FOCUS.max, (s.focus == null ? FOCUS.max : s.focus) + (FOCUS.fill * steps) / 60);
    s.liveT = (s.liveT | 0) + steps;
    while (s.liveT >= ZD.dur) {
      s.liveT -= ZD.dur;
      s.turn++;
    }
    for (const e of zEnts(g)) liveGoZ(g, e, steps);
  }
  function liveGoZ(g, e, steps) {
    const s = g.s; // one zombie's orders for this slice of time
    if (!e || !canAct(e) || s.peace || s.still) return;
    const p = planZ(g, e);
    if (!p) return;
    const cr = zOf(g, e);
    if (p.ty === 'zrise') {
      e.fellT = (e.fellT | 0) + steps;
      if (e.fellT >= ZD.rise * ZD.dur && !(s.yard && seesZ(g, e))) zRiseNow(g, e);
      /* the rule stands it up only while he cannot see it: in his sight it never rises by rule */ p.tx = p.ex;
      p.tz = p.ez;
    } else e.fellT = 0; // fallen: it lies ZD.rise turns of time, then the rule stands it up
    // an order of its own lasts one point of time (LIVE.ap steps) whatever slices the time comes in, so its checks at the start of each order
    // (how it is doing, whether to drop and crawl) keep their spacing; until: the step where this slice of time runs out and it stands still in time
    if (e.act && e.act.ty === 'zgo' && e.act.until != null) {
      e.act.until = e.act.t + steps;
      e.act.tx = p.tx;
      e.act.tz = p.tz;
    } else e.act = { ty: 'zgo', t: 0, dur: LIVE.ap, until: steps, tx: p.tx, tz: p.tz };
    e.park = 0;
    e.still = 0;
    e.run = 0;
    if (!s.lw || e.id === s.zIdx) s.lw = {};
    s.lw[e.id] = {
      falls: e.falls | 0,
      rising: e.rises | 0,
      hp: JSON.stringify(cr.hp || {}),
      near: zDist(g, e) < LIVE.near ? 1 : 0,
      st: e.st,
    }; /* what each zombie was like when its time started, for the auto-pause */
  }
  function zDist(g, e) {
    const m = zOf(g, e),
      o = op(g);
    return m && o ? Math.hypot(m.hull.pos.x * MS - px(g, o.b), m.hull.pos.z * MS - pz(g, o.b)) : 99;
  }
  function liveDist(g) {
    const ze = zNear(g),
      cr = ze ? zOf(g, ze) : zOf(g),
      o = op(g);
    return cr && o ? Math.hypot(cr.hull.pos.x / 4 - px(g, o.b), cr.hull.pos.z / 4 - pz(g, o.b)) : 99;
  }
  function applyWait(g, n, sx, sz, ax, az, fv, fq0, fq1, fp, fy, fr, hx, hz) {
    const s = g.s;
    s.faceH = hx || hz ? [hx, hz] : null;
    /* strafe: the way he keeps facing while the stick moves him (version 65) */ if (
      !s.live ||
      s.over ||
      s.res ||
      s.phase !== 'player'
    )
      return false;
    s.fired = 0;
    s.res = {
      steps: 0,
      verb: -3,
      actor: -1,
      firstHit: -1,
      drag: -1,
      proj: -1,
      kind: 'player',
      movers: [],
      slice: n > 0 ? Math.min(LIVE.ap, n | 0) : 0,
    };
    liveGo(g, 1, s.res.slice);
    const o = op(g);
    if (o && sx != null && o.hidden < 0 && o.st !== ST.DOWN) {
      const l = Math.hypot(sx, sz);
      s.stick = l > 0.5 ? [sx / Math.max(100, l), sz / Math.max(100, l)] : null;
      if (s.stick && !o.stk) {
        o.fr0 = o.fr0 != null ? o.fr0 : g.w.F[o.b * S + O.FR];
        o.stk = 1;
        g.w.F[o.b * S + O.FR] = 0;
      }
    } else s.stick = null;
    s.aimd = ax || az ? [ax, az] : null;
    s.aimTb = null;
    s.aimFy = s.aimd && fy != null ? fy / 1e5 : null;
    s.aimX = fr ? fr / 100 : null; // fy, fr: the line up or down to the spot aimed at (hundred-thousandths of a radian) and its range (cm), from the muzzle
    if (fv && o && alive(o) && !(s.cool > 0) && !s.pf)
      s.pf = { fv, fq0, fq1, fp, fy: fy == null ? null : fy, fr: fr || 0, ax, az, t0: s.steps | 0 }; // fy: a FOCUS shot's own line up or down (hundred-thousandths of a radian), picked on the target as Rook sees it // an attack: with a gun he first brings the rifle onto the line, then fires
    if (s.pf && o && alive(o)) {
      const P = s.pf,
        wp0 = s.kit.ready[P.fv - VERB.W1],
        isG = wp0 && WPN[wp0.id] && WPN[wp0.id].c === 'gun' && s.yard && gunOk(g, o);
      if (isG) {
        s.aimd = P.fy != null && (P.ax || P.az) ? [P.ax, P.az] : [P.fq0, P.fq1];
        if (P.fy != null) {
          s.aimFy = P.fy / 1e5;
          s.aimX = P.fr ? P.fr / 100 : null;
        } else if (P.fp >= 1 && P.fp <= 6) {
          const F0 = g.w.F,
            tg = aimEnt(g, F0[o.b * S + O.PX] + P.fq0 / Q, F0[o.b * S + O.PZ] + P.fq1 / Q, 1.0);
          if (tg) s.aimTb = partBody(g, tg, P.fp);
        }
      }
      if (!isG || gunOnLine(g, o) || (s.steps | 0) - P.t0 >= GUNB.wait) {
        s.pf = null;
        fv = P.fv;
        fq0 = P.fq0;
        fq1 = P.fq1;
        fp = P.fp;
      } else fv = 0;
    } else s.pf = null;
    if (fv && o && alive(o) && !(s.cool > 0)) {
      // the attack itself: the ready weapon, along the aim. A called part spends focus.
      const called = fp >= 1 && fp <= 6;
      if (!called || (s.focus == null ? FOCUS.max : s.focus) >= FOCUS.cost) {
        const sl = s.res;
        s.res = null;
        s.ap = AP_MAX;
        s.aps[s.sel] = AP_MAX;
        if (applyAction(g, fv, fq0, fq1, called ? fp : 0)) {
          s.res.slice = sl.slice;
          s.res.att = 1;
          const wp = s.kit.ready[fv - VERB.W1];
          s.cool = Math.round(60 * FOCUS.cool * (wp ? WPN[wp.id].ap : 1));
          if (called) s.focus = (s.focus == null ? FOCUS.max : s.focus) - FOCUS.cost;
        } else s.res = sl;
        s.ap = AP_MAX;
        s.aps[s.sel] = AP_MAX;
      }
    }
    return true;
  } // n: a slice of running time, in steps; sx, sz: the movement stick, -100 to 100 each, in the world's own directions; ax, az: the aim stick; fv, fq0, fq1, fp: an attack (weapon verb, aim, called part)
  // FOCUS (two-stick play): time stops while parts are picked, then the called shots play out slowed. Each called shot spends FOCUS.cost of a FOCUS.max meter,
  // which fills FOCUS.fill a second. Between attacks the weapon needs FOCUS.cool seconds per point the action used to cost. All four numbers are my guesses.
  const FOCUS = { max: 100, cost: 34, fill: 10, cool: 0.35 };
  // THE MOVEMENT STICK (time running). While it is held Rook goes where it points, as fast as it is pushed: the ground's grip speeds him up and slows him
  // down as in a Move (walkStep), and his sliding friction is off while his feet carry him. Full push is STICK.v for his stance. Let go and he eases to a stop.
  // It costs time, not action points. Speeds are my guesses at a person's: a sprint standing, a quick crouched walk, a crawl.
  const STICK = {
    v: [5.0, 1.6, 0.5],
    noise: 2.0,
    acc: 3.5,
    brake: 4.5,
    turn: 7,
    turnAim: 10,
  }; /* acc, brake: how hard he speeds up and pulls up, m/s/s; the stick's push is squared, so half a push is a walk (1.25 m/s) and a full push a sprint */ /* turn, turnAim: the fastest he turns his body, walking and bringing the rifle round, rad/s (a person turns half round in about half a second; my guess) */ /* acc: the hardest a person's feet push him up to speed on good ground, m/s/s (a guess near a sprinter's start); the snow's grip still caps it */

  // ---- ROOK'S RIFLE AS A REAL BODY (yard). It is held at his right shoulder on two joints, a turn about the upright and a lift about the side axis, that his arms drive
  // (motors with a torque limit). Where he means to point it is worked out each step; how it really points is where the joints have got it to. Every round leaves the
  // muzzle along the bore, with the rifle's own movement added, and kicks the rifle back. His unsteadiness is a wander of the point of aim, not a dice roll on the shot.
  // Numbers: a .22 rifle with a suppressor and scope, about 2.6 kg and 1.2 m; motor stiffness, damping and the 60 N m limit are my guesses at a person's arms.
  const GUNB = {
    kg: 2.6,
    hx: 0.025,
    hy: 0.05,
    hz: 0.6,
    cz: 0.16,
    pz: -0.44,
    muz: [0, 0.012, 0.76],
    grip: [
      [0, -0.075, -0.09],
      [-0.01, -0.045, 0.2],
    ],
    blk: 1.0,
    kp: 320,
    kd: 38,
    kpY: 320,
    kdY: 30,
    maxT: 60,
    low: -0.75,
    tau: 0.5,
    wait: 90,
    tol: 0.012,
    sy: 1,
    sp: -1,
    piv: [
      [0.115, 0.48, -0.05],
      [0.115, 0.45, -0.02],
      [0.115, 0.03, 0.32],
    ],
  }; // piv: the shoulder pocket in his body's own frame for each stance (standing, crouched, prone)
  function qrotB(F, b, lx, ly, lz) {
    const o = b * S,
      w = F[o + O.QW],
      x = F[o + O.QX],
      y = F[o + O.QY],
      z = F[o + O.QZ];
    const cx = y * lz - z * ly + w * lx,
      cy = z * lx - x * lz + w * ly,
      cz = x * ly - y * lx + w * lz;
    return [lx + 2 * (y * cz - z * cy), ly + 2 * (z * cx - x * cz), lz + 2 * (x * cy - y * cx)];
  }
  function qinvB(F, b, vx, vy, vz) {
    const o = b * S,
      w = F[o + O.QW],
      x = -F[o + O.QX],
      y = -F[o + O.QY],
      z = -F[o + O.QZ];
    const cx = y * vz - z * vy + w * vx,
      cy = z * vx - x * vz + w * vy,
      cz = x * vy - y * vx + w * vz;
    return [vx + 2 * (y * cz - z * cy), vy + 2 * (z * cx - x * cz), vz + 2 * (x * cy - y * cx)];
  }
  function buildGun(g, o) {
    const w = g.w,
      F = w.F,
      b = o.b,
      P = GUNB.piv[o.stance | 0],
      pw = qrotB(F, b, P[0], P[1], P[2]),
      px0 = F[b * S + O.PX] + pw[0],
      py0 = F[b * S + O.PY] + pw[1],
      pz0 = F[b * S + O.PZ] + pw[2];
    const ax = qrotB(F, b, 1, 0, 0),
      ay = qrotB(F, b, 0, 1, 0),
      fz = qrotB(F, b, 0, 0, 1),
      q = [F[b * S + O.QW], F[b * S + O.QX], F[b * S + O.QY], F[b * S + O.QZ]],
      d = GUNB.cz - GUNB.pz;
    const gun = w.addBox(px0 + fz[0] * d, py0 + fz[1] * d, pz0 + fz[2] * d, GUNB.hx, GUNB.hy, GUNB.hz, GUNB.kg, {
      kind: K.GUN,
      group: 1,
      friction: 0.5,
      restitution: 0.05,
      q,
    });
    w.I[gun * NI + IO.OW] = o.id;
    const hp = w.hinge(b, gun, px0, py0, pz0, ax[0], ax[1], ax[2], {
      kp: GUNB.kp,
      kd: GUNB.kd,
      lo: -1.45,
      hi: 1.2,
      maxT: GUNB.maxT,
    });
    o.gun = {
      b: gun,
      hy: hp,
      hp,
      e: [0, 0],
    }; /* one joint at the shoulder, the lift: he points it left and right by turning his body (a light second joint for the turn would not hold against the rifle's weight in this solver) */
  }
  function gunOk(g, o) {
    return !!(o && o.gun && g.w.hingeAlive(o.gun.hy) && g.w.hingeAlive(o.gun.hp));
  }
  function gunStance(g, o) {
    if (!gunOk(g, o)) return;
    const w = g.w,
      HF = w.HF,
      P = GUNB.piv[o.stance | 0],
      h = o.gun.hp * C.HS;
    HF[h] = P[0];
    HF[h + 1] = P[1];
    HF[h + 2] = P[2];
    w.wake(o.b);
    w.wake(o.gun.b);
  } // the shoulder pocket moves with his stance
  const MUZ = { p45: [0, 0.03, 0.36] }; // a pistol's muzzle: just ahead of his front hand, where it is drawn (the held body is still the rifle's)
  function gunMuzzle(g, o, wid) {
    const F = g.w.F,
      b = o.gun.b,
      M = (wid && MUZ[wid]) || GUNB.muz,
      m = qrotB(F, b, M[0], M[1], M[2] - GUNB.cz),
      d = qrotB(F, b, 0, 0, 1);
    return [F[b * S + O.PX] + m[0], F[b * S + O.PY] + m[1], F[b * S + O.PZ] + m[2], d[0], d[1], d[2]];
  }
  // the line a shot must leave on to arrive: toward a called part with its lead and drop, or level along the aim; aimed into the wind for what he reads of it
  function shotLine(g, o, wid, dx, dz, tb, sx, sy, sz) {
    const s = g.s,
      F = g.w.F,
      W = flyW(g, wid);
    let lx = 0,
      lz = 0,
      ly = 0;
    if (tb >= 0 && g.noLead !== 1)
      for (let li = 0; li < 2; li++) {
        const hx = F[tb * S + O.PX] + lx - sx,
          hz = F[tb * S + O.PZ] + lz - sz,
          tof = flightT(g, wid, Math.sqrt(hx * hx + hz * hz));
        lx = F[tb * S + O.VX] * tof;
        lz = F[tb * S + O.VZ] * tof;
        ly = F[tb * S + O.VY] * tof;
      }
    let vy = 0;
    if (tb >= 0) {
      dx = F[tb * S + O.PX] + lx - sx;
      dz = F[tb * S + O.PZ] + lz - sz;
      const hd = Math.sqrt(dx * dx + dz * dz) || 0.01;
      dx /= hd;
      dz /= hd;
      const t = hd / W.v;
      vy = (F[tb * S + O.PY] + ly - sy) / t + 0.5 * C.GRAV * t;
    }
    const wd = windAt(g);
    if (wd && RND[wid]) {
      let X = 15;
      if (tb >= 0) {
        const hx = F[tb * S + O.PX] - sx,
          hz = F[tb * S + O.PZ] - sz;
        X = Math.sqrt(hx * hx + hz * hz) || 1;
      }
      const lag = flightT(g, wid, X) - X / RND[wid].v,
        cw = wd[0] * dz - wd[1] * dx,
        turn = (-cw * lag * WINDH.k * skillOf(o, wid)) / 100 / X;
      const nx = dx + dz * turn,
        nz = dz - dx * turn,
        l = Math.sqrt(nx * nx + nz * nz) || 1;
      dx = nx / l;
      dz = nz / l;
    }
    const l = Math.sqrt(1 + (vy / W.v) ** 2);
    return [dx / l, vy / W.v / l, dz / l];
  }
  // each step: where he means the bore to point, then the joints are told. The point of aim wanders as a person's does (a drift with half a second's memory
  // whose spread is the shot spread for his skill, stance, movement and the rifle's wear), so the laser and the shot both show it.
  function gunOnLine(g, o) {
    const G2 = o.gun;
    if (!G2.D) return false;
    const m = gunMuzzle(g, o),
      F = g.w.F,
      b = G2.b * S,
      c = m[3] * G2.D[0] + m[4] * G2.D[1] + m[5] * G2.D[2],
      wv = Math.hypot(F[b + O.WX], F[b + O.WY], F[b + O.WZ]);
    return c > Math.cos(GUNB.tol) && wv < 0.6;
  } // on the line he means, and steady
  function gunStep(g) {
    const s = g.s,
      w = g.w,
      F = w.F,
      o = op(g);
    if (!gunOk(g, o)) return;
    const G2 = o.gun;
    const v = s.kit && s.kit.ready ? s.kit.ready.find((r) => r && WPN[r.id] && WPN[r.id].c === 'gun') : null,
      sp = v && !s.sure ? spreadOf(g, o, v.id) : 0,
      a = Math.exp(-DT / GUNB.tau),
      kq = Math.sqrt(1 - a * a);
    G2.e[0] = G2.e[0] * a + kq * bell(s);
    G2.e[1] = G2.e[1] * a + kq * bell(s);
    let D = null;
    const up = s.aimd && alive(o) && o.st !== ST.DOWN && v;
    if (up) {
      const l = Math.hypot(s.aimd[0], s.aimd[1]) || 1,
        m = gunMuzzle(g, o, v.id);
      D = shotLine(g, o, v.id, s.aimd[0] / l, s.aimd[1] / l, s.aimTb != null ? s.aimTb : -1, m[0], m[1], m[2]);
      if (s.aimFy != null) {
        const h = Math.hypot(D[0], D[2]) || 1,
          zi = s.ents[s.zIdx],
          X = s.aimX || (zi ? Math.hypot(F[zi.b * S + O.PX] - m[0], F[zi.b * S + O.PZ] - m[2]) : 10),
          W = flyW(g, v.id),
          p = s.aimFy + (0.5 * C.GRAV * X) / (W.v * W.v);
        D = [(D[0] / h) * Math.cos(p), Math.sin(p), (D[2] / h) * Math.cos(p)];
      } /* a FOCUS shot: the line picked, raised for the drop at the target's range as a sighted-in scope does */
      const ea = G2.e[0] * sp,
        eb = G2.e[1] * sp;
      D = [D[0] - D[2] * ea, D[1] + eb, D[2] + D[0] * ea];
      const dl = Math.hypot(D[0], D[1], D[2]) || 1;
      D = [D[0] / dl, D[1] / dl, D[2] / dl];
    } /* kept a unit line: unnormalised, a steep aim never read as on the line and the shot went at the time limit */
    let yT = 0,
      pT = GUNB.low;
    if (D) {
      const L = qinvB(F, o.b, D[0], D[1], D[2]);
      yT = Math.atan2(L[0], L[2]);
      pT = Math.atan2(L[1], Math.hypot(L[0], L[2]));
    }
    const ff = (GUNB.kg * C.GRAV * (GUNB.cz - GUNB.pz) * Math.cos(pT)) / GUNB.kp; // his arms carry the rifle's weight as well as turning it: what holding it level against gravity takes, added to the lift
    G2.D = D;
    const TD = D || (s.aimd && o.hidden < 0 ? [s.aimd[0], 0, s.aimd[1]] : null);
    if (TD) {
      turnBody(w, o.b, TD[0], TD[2], STICK.turnAim);
      F[o.b * S + O.WX] = 0;
      F[o.b * S + O.WY] = 0;
      F[o.b * S + O.WZ] = 0;
    }
    /* left and right: he turns his body onto the line */ w.hingeTarget(G2.hp, GUNB.sp * (pT + ff));
  }
  function stickStep(g) {
    const s = g.s,
      w = g.w,
      F = w.F,
      o = op(g);
    if (!o) return;
    if (s.aimd && o.hidden < 0 && !(s.yard && gunOk(g, o))) {
      const l = Math.hypot(s.aimd[0], s.aimd[1]) || 1;
      turnBody(w, o.b, s.aimd[0] / l, s.aimd[1] / l, STICK.turnAim);
      F[o.b * S + O.WX] = 0;
      F[o.b * S + O.WY] = 0;
      F[o.b * S + O.WZ] = 0;
    }
    /* he turns to the aim; no spin is left in him */ if (!o.stk) return;
    const b = o.b * S,
      st = s.stick,
      vm = STICK.v[o.stance | 0],
      rr = st ? Math.hypot(st[0], st[1]) : 0;
    const tx = st ? st[0] * rr * vm : 0,
      tz = st ? st[1] * rr * vm : 0,
      vx = F[b + O.VX],
      vz = F[b + O.VZ],
      a = Math.min(
        tx * vx + tz * vz >= 0 && tx * tx + tz * tz >= vx * vx + vz * vz ? STICK.acc : STICK.brake,
        Math.sqrt((0.8 + s.up.grip) * 0.8) * C.GRAV,
      );
    let dx = tx - vx,
      dz = tz - vz;
    const dv = Math.hypot(dx, dz),
      lim = a * DT;
    if (dv > lim) {
      dx *= lim / dv;
      dz *= lim / dv;
    }
    const nx = vx + dx,
      nz = vz + dz,
      sp = Math.hypot(nx, nz);
    w.setVel(o.b, nx, F[b + O.VY], nz);
    w.wakeIsland(o.b);
    if (sp > 0.3 && !s.aimd && s.faceH) {
      const l = Math.hypot(s.faceH[0], s.faceH[1]) || 1;
      turnBody(w, o.b, s.faceH[0] / l, s.faceH[1] / l, STICK.turn);
      F[b + O.WX] = 0;
      F[b + O.WY] = 0;
      F[b + O.WZ] = 0;
    } /* strafing: he holds his facing and his feet carry him any way */ else if (sp > 0.3 && !s.aimd) {
      turnBody(w, o.b, nx / sp, nz / sp, STICK.turn);
      F[b + O.WX] = 0;
      F[b + O.WY] = 0;
      F[b + O.WZ] = 0;
    }
    if (sp > 0.3) o.mvT = s.turn;
    if (sp > STICK.noise && !o.stance && s.steps % 30 === 0)
      noise(g, F[b + O.PX], F[b + O.PZ], STEP_NOISE + packOver(o), 'steps'); // running upright is heard, as a Move is
    if (!st && sp < 0.02) {
      w.setVel(o.b, 0, F[b + O.VY], 0);
      F[b + O.FR] = o.fr0;
      o.stk = 0;
    }
  }
  function livePause(g) {
    // called each step while time runs: stop the zombie's time when something happens worth answering
    if (g.s.live === 2) return;
    const s = g.s;
    if (!s.lw) return;
    let why = null;
    for (const e of zEnts(g)) {
      const L = s.lw[e.id];
      if (!e.act || !L) continue;
      const cr = zOf(g, e),
        n = zEnts(g).length > 1 ? 'one of them ' : 'it ';
      if (e.st !== L.st && e.st === ST.DOWN) why = n + 'is down';
      else if (JSON.stringify(cr.hp || {}) !== L.hp) why = n + 'is hit';
      else if ((e.falls | 0) > L.falls) why = n + 'has fallen';
      else if ((e.rises | 0) > L.rising) why = n + 'is back on its feet';
      else if (!L.near && zDist(g, e) < LIVE.near) why = n + 'is within reach';
      if (why) break;
    }
    if (!why) return;
    for (const z of zEnts(g)) z.act = null;
    s.lw = null;
    s.paused = why;
    s.pauseN = (s.pauseN | 0) + 1;
    radio(g, 'MOTH', 'Paused: ' + why + '.');
  }
  function cmd(g, c) {
    // apply one logged command; start resolution (caller runs ticks)
    const s = g.s;
    if (c[0] !== 'T' && c[0] !== 'P' && c[0] !== 'k' && c[0] !== 'x') s.open = null; // anything else Rook does closes the container he had open
    if (c[0] === 'a') {
      const ap0 = s.ap;
      if (!applyAction(g, c[1], c[2], c[3], c[4])) return false;
      if (s.live) {
        s.paused = null;
        liveGo(g, Math.max(1, ap0 - s.ap));
      }
    } else if (c[0] === 'T') {
      if (!applyTake(g, c[1])) return false;
    } else if (c[0] === 'P') {
      if (!applyPut(g, c[1])) return false;
    } else if (c[0] === 'C') {
    } else if (c[0] === 'l') {
      if (!applyLive(g, c[1])) return false;
    } else if (c[0] === 'w') {
      s.paused = null;
      if (!applyWait(g, c[1], c[2], c[3], c[4], c[5], c[6], c[7], c[8], c[9], c[10], c[11], c[12], c[13])) return false;
    } else if (c[0] === 'e') {
      if (!endTurn(g)) return false;
    } else if (c[0] === 'p') {
      if (!applyPick(g, c[1])) return false;
    } else if (c[0] === 's') {
      if (!applyStance(g, c[1])) return false;
    } else if (c[0] === 'c') {
      if (!applySelect(g, c[1])) return false;
    } else if (c[0] === 'm') {
      if (!applyMode(g, c[1])) return false;
    } else if (c[0] === 'k') {
      if (!applyKitSwap(g, c[1], c[2])) return false;
    } else if (c[0] === 'x') {
      if (!applyKitDrop(g, c[1], c[2])) return false;
    } else return false;
    s.log.push(c);
    return true;
  }
  function runToRest(g) {
    let n = 0;
    while (g.s.res && n < 20000) {
      tick(g);
      n++;
    }
    return n;
  }
  function cmdSync(g, c) {
    const ok = cmd(g, c);
    if (ok) runToRest(g);
    return ok;
  }
  function hashGame(g) {
    let h = g.w.hash();
    const str = JSON.stringify([
      g.s.loot,
      g.s.ents.map((e) => [
        e.t,
        e.st,
        e.sus | 0,
        e.stun | 0,
        e.sick,
        e.plan ? [e.plan.ty, e.plan.vx, e.plan.vz, e.plan.dx, e.plan.dz] : 0,
        e.lk,
        e.inv,
        e.hidden,
        e.hp,
        e.stance,
        e.limp,
        e.noGun,
        e.tag | 0,
        e.held | 0,
        e.asked | 0,
        e.miss | 0,
        e.crawl | 0,
        e.bleed | 0,
        e.bolts | 0,
        e.kit ? [e.kit.gun, e.kit.rounds | 0, e.kit.melee] : 0,
      ]),
      g.s.kit,
      g.s.roll,
      g.s.fires,
      g.s.checkIn,
      g.s.codeIns,
      g.s.watch,
      g.s.talks,
      g.s.barkN,
      g.s.turn,
      g.s.ap,
      g.s.alerts,
      g.s.kills,
      g.s.objectives,
      g.s.ammo,
      g.s.up,
      g.s.noise,
      g.s.exposure,
      g.s.reinf,
      g.s.sel,
      g.s.aps,
      g.s.wear,
      g.s.peace,
      g.s.zw ? [zOf(g).state.mode, zOf(g).joints.map((j) => Math.round(j.jHealth * 1e6))] : 0,
      g.s.mw
        ? [
            mechOf(g).state.mode,
            mechOf(g).joints.map((j) => [j.torn ? 1 : 0, Math.round(j.jHealth * 1e6)]),
            mechEnt(g).park,
            mechEnt(g).act ? mechEnt(g).act.t : -1,
          ]
        : 0,
    ]);
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0;
    return h >>> 0;
  }
  function replay(seed, log, opts) {
    const g = newGame(seed, opts);
    for (const c of log) {
      if (!cmd(g, c)) return { g, ok: false };
      runToRest(g);
    }
    return { g, ok: true };
  }
  function cloneGame(g) {
    const c = { w: getPW(g), M: g.M, s: cloneState(g.s), pw: null };
    c.pw = new World(g.w.cap, g.w.jcap);
    return c;
  }
  // clone that reuses scratch worlds (for previews): world copy plus game state copy
  let FORK = null;
  function forkGame(g) {
    // an independent copy of the whole game, for planning a chain of actions ahead. Only one fork is alive at a time
    if (!FORK || FORK.cap !== g.w.cap)
      FORK = { w: new World(g.w.cap, g.w.jcap), pw: new World(g.w.cap, g.w.jcap), cap: g.w.cap };
    FORK.w.copyFrom(g.w);
    return { w: FORK.w, M: g.M, s: cloneState(g.s), pw: FORK.pw };
  }
  let PREV = null;
  function previewClone(g) {
    if (!PREV || PREV.cap !== g.w.cap)
      PREV = { w: new World(g.w.cap, g.w.jcap), pw: new World(g.w.cap, g.w.jcap), cap: g.w.cap };
    PREV.w.copyFrom(g.w);
    return { w: PREV.w, M: g.M, s: cloneState(g.s), pw: PREV.pw };
  }
  // preview: run the action on a copy; record the actor path up to the first impact(s), noise, sight, end poses
  function preview(g, verb, qx, qz, part) {
    const c = previewClone(g);
    c.s.sure = 1;
    if (c.s.zw) {
      c.s.still = 1;
      for (const z of zEnts(c)) z.park = 1;
    } // the zombie holds still in a preview: the preview shows what Rook's action does, and moving it there costs a phone most of a second // the preview shows the shot going exactly where it is pointed; the chance is shown beside it
    const before = new Float64Array(g.w.n * 3);
    for (let b = 0; b < g.w.n; b++) {
      before[b * 3] = g.w.F[b * S];
      before[b * 3 + 1] = g.w.F[b * S + 1];
      before[b * 3 + 2] = g.w.F[b * S + 2];
    }
    const susBefore = c.s.ents.map((e) => [e.st, e.sus]);
    if (!cmd(c, part ? ['a', verb, qx, qz, part] : ['a', verb, qx, qz])) return null;
    const actor = c.s.res.actor;
    const path = [];
    const impactsAllowed = 1 + (g.s.up.preview | 0);
    let impacts = 0,
      lastHit = -2,
      pathDone = false;
    const hitPts = [];
    let n = 0,
      nz = c.s.noise.slice(); // the noise of the action itself, kept even when the action ends the turn
    const nMax =
      verb === VERB.GREN
        ? 120
        : 20000; /* a thrown grenade is previewed to where it comes to rest, not through its blast: three hundred fragments run four times a second slowed the game to a crawl while one was in hand (version 65 fix) */
    while (c.s.res && n < nMax) {
      const r = c.s.res;
      const pre = r.firstHit;
      tick(c);
      n++;
      if (r.kind === 'player' && c.s.noise.length >= nz.length && c.s.phase === 'player') nz = c.s.noise.slice();
      if (!pathDone && actor >= 0) {
        const o = actor * S;
        const F = c.w.F;
        path.push(F[o], F[o + 1], F[o + 2]);
        const h = c.w.I[actor * NI + IO.HIT];
        const kd = h >= 0 ? c.w.I[h * NI + IO.KD] : 0;
        if (h >= 0 && kd !== K.GROUND && h !== lastHit) {
          impacts++;
          lastHit = h;
          hitPts.push(F[o], F[o + 1], F[o + 2]);
          if (impacts >= impactsAllowed) pathDone = true;
        }
        if (c.w.I[actor * NI + IO.FL] & FL.F_SLEEP || !(c.w.I[actor * NI + IO.FL] & FL.F_ACTIVE)) pathDone = true;
        if (path.length > 3 * 400) pathDone = true;
      }
    }
    // ghosts: bodies that moved
    const ghosts = [];
    for (let b = 0; b < g.w.n; b++) {
      const fl = c.w.I[b * NI + IO.FL];
      if (fl & FL.F_STATIC) continue;
      const dx = c.w.F[b * S] - before[b * 3],
        dy = c.w.F[b * S + 1] - before[b * 3 + 1],
        dz = c.w.F[b * S + 2] - before[b * 3 + 2];
      if (c.w.I[b * NI + IO.KD] === K.GUN) continue; // his rifle moves with him; no ghost of it
      if (dx * dx + dy * dy + dz * dz > 0.0025 || !(fl & FL.F_ACTIVE) !== !(g.w.I[b * NI + IO.FL] & FL.F_ACTIVE))
        ghosts.push(b);
    }
    const sight = c.s.ents
      .map((e, i) =>
        i < susBefore.length && (e.st !== susBefore[i][0] || (e.sus | 0) > (susBefore[i][1] | 0))
          ? [i, e.st, e.sus | 0]
          : null,
      )
      .filter(Boolean);
    return {
      path,
      hitPts,
      noise: nz,
      ghosts,
      gw: c.w,
      sight,
      hash: hashGame(c),
      steps: n,
      over: c.s.over,
      fx: (c.s.fx || []).slice(),
      ents: c.s.ents,
    };
  }

  G.game = {
    ZG,
    _st: stepToward,
    _bfs: bfs,
    zEnts,
    zNear,
    OPS,
    opScratch,
    ZL,
    ZB,
    OPB,
    ZCW,
    opBody,
    opWound,
    opInfect,
    opPart,
    GREN,
    grenBlast,
    sightRay,
    ZC,
    zCrawl,
    zCrawlEnd,
    zJ,
    OSEE,
    seesPt,
    seesZ,
    eyeOf,
    zCr,
    buildGun,
    GUNB,
    gunMuzzle,
    gunOk,
    gunOnLine,
    qinvB,
    ZBODY,
    zWork,
    zHealthM,
    zRiseNow,
    windAt,
    scentAt,
    SCENT,
    zLine,
    FOCUS,
    boxItems,
    itemName,
    carried,
    openBox,
    LIVE,
    liveDist,
    BLOW,
    zBlow,
    GLASS,
    glazed,
    LIFT,
    liftT,
    liftChance,
    covering,
    SKW,
    TOOL,
    PRY,
    pryT,
    pryChance,
    shut,
    STANCE,
    STANCEN,
    STN_SEE,
    STN_DASH,
    canStance,
    stanceCost,
    K,
    ST,
    STN,
    VERB,
    VERBN,
    COST,
    AP_MAX,
    UPG,
    T,
    MAPW,
    MAPH,
    newGame,
    cmd,
    cmdSync,
    tick,
    runToRest,
    hashGame,
    replay,
    preview,
    availableVerbs,
    op,
    alive,
    canAct,
    dashMax,
    quantAim,
    Q,
    bfs,
    cellOf,
    lineFree,
    yawQ,
    fwdOf,
    sees,
    SIGHT,
    endMission,
    previewClone,
    mechOf,
    mechEnt,
    opsOf,
    mechWake,
    RIFLE,
    rifleNoise,
    nextOp,
    canMode,
    CLOSE,
    PARTN,
    isG,
    tagLive,
    behind,
    los,
    shotClear,
    grabT,
    holdT,
    chokeT,
    talkT,
    rookOf,
    syncOk,
    aimEnt,
    aimExtra,
    partBody,
    hitChance,
    zOf,
    zTick,
    planZ,
    zStruck,
    ZD,
    spawnZ,
    mscale,
    spreadOf,
    skillOf,
    aimFactors,
    SKN,
    WSK,
    SPR,
    AIMF,
    barkScan,
    checkIn,
    coverAt,
    coverWorst,
    STN_H,
    forkGame,
    PACK,
    LOOTN,
    supplies,
    canLeave,
    cacheNear,
    deadSense,
    DEADS,
    packOver,
    WPN,
    AMMON,
    THRV,
    THRN,
    FIRE,
    FLARE,
    vcost,
    wpnNoise,
    gunSlot,
    lootT,
    kitHas,
    kitOk,
    fireRound,
    swing,
    hitEntity,
    killEnt,
    rigLimp,
    _pose: poseEnt,
  };
})(typeof globalThis !== 'undefined' ? (globalThis.G = globalThis.G || {}) : this);
