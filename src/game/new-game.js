// game.js, part: starting a game: the map or the yard, characters, rigs, guards and the dead. The parts are joined in the order src/sources.json lists and share one scope.
// =============================== GAME =================================
// what he has in the yard at the start
function yardKit(s) {
  s.kit.thr.brick = 2;
  s.kit.ammo.a556 = 90;
  s.kit.pack.push(s.kit.ready[1]);
  s.kit.ready[1] = { id: 'ar', dur: 0, wear: 0 };
  s.kit.thr.gren = 3;
  s.kit.ready[0] = { id: 'p45', dur: 0, wear: 0 };
  s.kit.ammo.a45 = 21;
  s.kit.ammo.a22 = 0;
  s.kit.ready[2] = s.kit.ready[1];
  s.kit.ready[1] = s.kit.ready[0];
  s.kit.ready[0] = { id: 'snp', dur: 0, wear: 0 };
  s.kit.ammo.a300 = 15; // (version 117) the silenced rifle is first, in his hands at the start (three magazines of 5); then the .45, then the assault rifle
}
// what every game starts with, before anything is put on the map (version 187: taken out of newGame so the whole town, sectors.js, starts from the same)
function gameState(seed, opts, ents) {
  return {
    seed,
    turn: 1,
    ap: AP_MAX,
    phase: 'player',
    ents: ents || [],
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
}
function newGame(seed, opts) {
  if (opts && opts.town && opts.town.kinds) return townGame(seed, opts); /* (version 187) the whole town in one world (sectors.js) */
  // opts.groups: how many groups of walking dead (4 unless a test asks for a bare yard)
  seed = seed >>> 0;
  const garrison = !!(opts && opts.garrison),
    nGroups = garrison ? 0 : opts && opts.groups !== undefined ? opts.groups : 4; // opts.garrison: the old full guard force and a bare yard, for tests of the holdouts' own rules
  const yard = !!(opts && opts.yard);
  const mis = opts && opts.mission && MISSIONS[opts.mission] ? opts.mission : null; // (version 176) the mission (missions.js) names its place
  const { w, M, ents, rng } = buildMap(
    seed,
    yard,
    (opts && (opts.place || (opts.town && opts.town.k))) || (mis ? MISSIONS[mis].place : null),
  ); /* (version 176) a visit in the town names its place (town.js) */
  const g = { w, M, s: null, pw: null };
  const s = gameState(seed, opts, ents);
  if (mis) s.mission = mis;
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
      const hum = s.ents.filter((e) => e.t === 'guard' || e.t === 'heavy').map((e) => [w.F[e.b * S], w.F[e.b * S + 2]]);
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
  if (yard && opts && opts.town) {
    // (version 176) a visit in the town (town.js): where he is, and the petrol it takes to get home from here. What he carries is put in below.
    const T = opts.town;
    s.town = { at: T.at | 0, k: T.k || 'station', homeL: +T.homeL || 0, home: T.k === 'yard' ? 1 : 0 };
    if (s.town.home) s.townShelves = T.shelves || [];
  }
  if (yard) {
    if (M.lay.z.length) {
      const d = spawnZ(g, M.lay.z[0][0], M.lay.z[0][1], M.lay.z[0][2], 1);
      s.nearDead = d.id;
    } else {
      mscale(1);
      s.zw = Mx.makeWorld(HW / MS, HH / MS);
      s.zw.mechs = [];
      Mx.bindField(s.zw);
    } /* (version 176) the Yard, his home in the town, has none of the dead in it: their world is made empty */
    s.yard = 1;
    /* two more (version 62), further off and to either side so they come at him at different times: the first clear spot from a list, clear meaning no wall, prop or other body within 1.2 m and inside the yard's walls. The spots are my choice. */
    {
      for (const [x2, z2, y2] of M.lay.z.slice(1, 1 + ZD.more)) spawnZ(g, x2, z2, y2, 1);
      zSettle(g);
      if (!G.game || !G.game._noFreeze) for (const ze of zEnts(g)) if (!zwIdle(g, ze, zOf(g, ze))) zFreeze(g, ze, true);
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
    yardKit(s);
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
  if (yard && opts && opts.town) carryApply(g, opts.town.carry); /* (version 176) his kit, wounds, petrol and trunk from the place before (town.js) */
  if (yard)
    for (let j = 0; j < w.nj; j++)
      w.JF[j * 12 + 10] =
        -30; /* the yard's welds and latches were made before the count was set back: mark them old enough to break */
  if (yard && !s.town)
    radio(
      g,
      'HALDEN',
      'One yard, one of them, and you. It has your scent and it will keep coming with whatever it has left.',
    );
  if (yard) missionStart(g); // (version 103) the first mission: petrol for the jeep, then out through the north gate
  if (yard && s.town) townBrief(g); // (version 176) where he is in the town (home.js)
  if (!yard) {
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
// d: the measured detail behind a plain line (joules, speeds, depths), kept for the measuring tools and never shown (version 105)
function radio(g, who, txt, d) {
  if (who === 'HALDEN' && !g.s.old) who = 'MOTH';
  g.s.radio.push(d ? { t: g.s.turn, who, txt, d } : { t: g.s.turn, who, txt });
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
