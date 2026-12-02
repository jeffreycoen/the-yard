// game.js, part: what places hold, materials, recipes, what he knows, and traps he sets. The parts are joined in the order src/sources.json lists and share one scope.
// =============================== FINDS THAT FIT THE PLACE =================================
// Every place to search draws its contents from its own table with its own seeded stream, so nothing else in the yard shifts. Some of what a
// place holds is tucked away: a search turns each such thing up by a draw against his Scavenging, and searching again tries again.
// Every name, count and weight below is my choice.
const MATN = {
  cloth: 'Rags',
  tape: 'Duct tape',
  wire: 'Wire',
  nails: 'Nails',
  plank: 'Plank',
  cans: 'Tin cans',
  cord: 'Cord',
  spirits: 'Spirits',
  scrap: 'Scrap metal',
  petrol: 'Petrol (litres)',
};
Object.assign(TOOL, {
  hammer: { n: 'Hammer', dur: 30, unit: 'jobs left' },
  pliers: { n: 'Pliers', dur: 30, unit: 'jobs left' },
  spray: { n: 'Clotting spray', dur: 3, unit: 'sprays left' },
  charge: { n: 'Demolition charge', dur: 1, least: 1, unit: 'left' }, // masonry.js
});
const BOOKN = {
  shop: 'Workshop manual',
  aid: 'First aid leaflet',
  trap: "Trapper's notebook",
};
const TRAPN = {
  wire: 'Tripwire',
  cordwire: 'Tripwire (cord)',
  spikes: 'Spiked boards',
  rattle: 'Can rattle',
  jaw: 'Jaw trap',
};
// a table row: [kind, which, weight, least, most]
const PLACE = {
  bench: {
    n: 'Workbench',
    picks: [4, 5],
    rows: [
      ['tool', 'hammer', 5],
      ['tool', 'pliers', 3],
      ['tool', 'charge', 1],
      ['mat', 'nails', 5, 8, 16],
      ['mat', 'tape', 3, 1, 2],
      ['mat', 'wire', 4, 1, 3],
      ['mat', 'scrap', 4, 1, 3],
      ['book', 'shop', 3],
    ],
  },
  duffel: {
    n: 'Duffel bag',
    picks: [2, 4],
    rows: [
      ['mat', 'cloth', 5, 2, 4],
      ['good', 'food', 3, 1, 1],
      ['mat', 'spirits', 3, 1, 1],
      ['ammo', 'a45', 3, 4, 10],
      ['ammo', 'a300', 2, 3, 5], // (version 111) silenced rifle rounds
      ['mat', 'cord', 3, 1, 2],
      ['book', 'aid', 2],
      ['book', 'trap', 2],
      ['tool', 'spray', 3],
      ['thr', 'bottle', 2, 1, 2],
    ],
  },
  pallet: {
    n: 'Pallet',
    picks: [1, 2],
    rows: [
      ['mat', 'plank', 8, 2, 4],
      ['mat', 'nails', 2, 2, 6],
      ['mat', 'cord', 2, 1, 1],
    ],
  },
  drum: {
    n: 'Oil drum',
    picks: [1, 2],
    rows: [
      ['good', 'fuel', 3, 1, 1],
      ['mat', 'petrol', 6, 1, 3],
      ['mat', 'cloth', 3, 1, 2],
      ['mat', 'scrap', 2, 1, 1],
    ],
  },
  bin: {
    n: 'Rubbish bin',
    picks: [2, 3],
    rows: [
      ['mat', 'cans', 6, 2, 5],
      ['thr', 'bottle', 4, 1, 2],
      ['mat', 'cloth', 3, 1, 2],
      ['mat', 'scrap', 2, 1, 1],
    ],
  },
  car: {
    n: 'Car',
    picks: [2, 3],
    rows: [
      ['mat', 'cord', 3, 1, 1],
      ['mat', 'cloth', 3, 1, 2],
      ['thr', 'flare', 2, 1, 1],
      ['mat', 'petrol', 3, 1, 2],
      ['mat', 'scrap', 2, 1, 2],
      ['tool', 'pliers', 2],
      ['good', 'food', 2, 1, 1],
      ['ammo', 'a45', 2, 3, 7],
      ['mat', 'tape', 2, 1, 1],
      ['tool', 'spray', 2],
      ['book', 'aid', 1],
    ],
  },
  van: {
    n: 'Van',
    picks: [3, 4],
    rows: [
      ['mat', 'wire', 4, 1, 3],
      ['mat', 'plank', 3, 1, 3],
      ['mat', 'nails', 3, 6, 12],
      ['mat', 'tape', 3, 1, 2],
      ['tool', 'hammer', 2],
      ['ammo', 'a556', 2, 10, 30],
      ['book', 'trap', 2],
      ['book', 'shop', 1],
      ['mat', 'petrol', 3, 1, 3],
      ['mat', 'scrap', 3, 1, 3],
      ['good', 'med', 1, 1, 1],
    ],
  },
  // (version 103) the jeep's trunk: what the car and the van used to hold, without their petrol
  trunk: {
    n: 'Jeep trunk',
    picks: [3, 5],
    rows: [
      ['mat', 'cord', 3, 1, 1],
      ['mat', 'cloth', 3, 1, 2],
      ['thr', 'flare', 2, 1, 1],
      ['mat', 'scrap', 2, 1, 2],
      ['tool', 'pliers', 2],
      ['good', 'food', 2, 1, 1],
      ['ammo', 'a45', 2, 3, 7],
      ['tool', 'spray', 2],
      ['mat', 'wire', 4, 1, 3],
      ['mat', 'plank', 3, 1, 3],
      ['mat', 'nails', 3, 6, 12],
      ['mat', 'tape', 3, 1, 2],
      ['tool', 'hammer', 2],
      ['ammo', 'a556', 2, 10, 30],
      ['book', 'trap', 2],
      ['book', 'shop', 1],
      ['good', 'med', 1, 1, 1],
    ],
  },
  // (version 103) a 20 litre jerry can with a little left in it
  jerry: {
    n: 'Jerry can',
    picks: [1, 1],
    rows: [['mat', 'petrol', 1, 2, 5]],
  },
  // what one of the dead had on it, by what it was in life
  z_nobody: {
    n: 'The body',
    picks: [0, 1],
    rows: [
      ['mat', 'cloth', 4, 1, 2],
      ['mat', 'cord', 1, 1, 1],
    ],
  },
  z_medic: {
    n: 'The body',
    picks: [2, 3],
    rows: [
      ['good', 'med', 3, 1, 1],
      ['tool', 'spray', 4],
      ['mat', 'spirits', 3, 1, 1],
      ['mat', 'cloth', 4, 2, 3],
      ['book', 'aid', 2],
    ],
  },
  z_guard: {
    n: 'The body',
    picks: [1, 2],
    rows: [
      ['ammo', 'a45', 5, 3, 9],
      ['ammo', 'a556', 3, 6, 20],
      ['ammo', 'a300', 2, 3, 5], // (version 111) silenced rifle rounds
      ['mat', 'cloth', 2, 1, 1],
    ],
  },
  z_worker: {
    n: 'The body',
    picks: [2, 3],
    rows: [
      ['mat', 'tape', 3, 1, 1],
      ['mat', 'nails', 3, 3, 8],
      ['mat', 'wire', 3, 1, 2],
      ['tool', 'pliers', 2],
      ['mat', 'cloth', 2, 1, 1],
    ],
  },
  z_cook: {
    n: 'The body',
    picks: [1, 2],
    rows: [
      ['good', 'food', 5, 1, 1],
      ['thr', 'bottle', 3, 1, 1],
      ['mat', 'cans', 3, 1, 2],
    ],
  },
  z_hunter: {
    n: 'The body',
    picks: [2, 3],
    rows: [
      ['mat', 'cord', 4, 1, 2],
      ['ammo', 'a22', 3, 4, 10],
      ['ammo', 'a300', 4, 3, 8], // (version 111) rounds for the silenced rifle: a hunter's quiet rifle (my counts and weights, as all here)
      ['book', 'trap', 2],
      ['good', 'food', 2, 1, 1],
    ],
  },
  // (version 114) two kinds only the dead that wander in from outside can have been (zombie-inflow.js); my counts and weights
  z_driver: {
    n: 'The body',
    picks: [1, 3],
    rows: [
      ['mat', 'petrol', 3, 1, 2], // a fuel can with a little in it
      ['mat', 'cord', 2, 1, 1],
      ['tool', 'pliers', 2],
      ['mat', 'tape', 2, 1, 1],
      ['thr', 'flare', 2, 1, 1],
      ['good', 'food', 1, 1, 1],
    ],
  },
  z_scav: {
    n: 'The body',
    picks: [2, 3],
    rows: [
      ['ammo', 'a300', 2, 2, 5],
      ['ammo', 'a45', 2, 3, 7],
      ['tool', 'spray', 2],
      ['good', 'med', 2, 1, 1],
      ['mat', 'cloth', 2, 1, 2],
      ['mat', 'tape', 2, 1, 1],
      ['mat', 'scrap', 1, 1, 2],
      ['good', 'food', 2, 1, 1],
    ],
  },
};
const ZLIFE = ['nobody', 'nobody', 'medic', 'guard', 'worker', 'cook', 'hunter', 'worker'];
const LIFEN = {
  nobody: 'nobody you can tell',
  medic: 'a medic',
  guard: 'a guard',
  worker: 'a yard hand',
  cook: 'a cook',
  hunter: 'a hunter',
  driver: 'a driver',
  scav: 'a scavenger',
};
const SCAVC = { hid: 0.35, base: 0.25, per: 0.0075, again: 0.5 }; // the share tucked away; the chance a search turns one up is base + per x Scavenging; each further search of the same place is worth half the one before
function lootThing(row, rk) {
  const [kind, id, , lo, hi] = row,
    n = lo == null ? 1 : lo + rk.int(hi - lo + 1);
  return kind === 'tool'
    ? { k: 'tool', t: id, u: Math.max(TOOL[id].least || 3, Math.round(TOOL[id].dur * (0.4 + 0.6 * rk.f()))), n: 1 }
    : kind === 'mat'
      ? { k: 'mat', m: id, n }
      : kind === 'book'
        ? { k: 'book', b: id, n: 1 }
        : kind === 'ammo'
          ? { k: 'ammo', a: id, n }
          : kind === 'thr'
            ? { k: 'thr', t: id, n }
            : { k: id, n };
}
function lootFill(c, table, rk) {
  // draws without putting back, by weight; what is tucked away goes to c.hid
  const P = PLACE[table],
    rows = P.rows.slice(),
    n = Math.min(rows.length, P.picks[0] + rk.int(P.picks[1] - P.picks[0] + 1));
  c.items = c.items || [];
  c.hid = c.hid || [];
  for (let i = 0; i < n; i++) {
    let tot = 0;
    for (const r of rows) tot += r[2];
    let u = rk.f() * tot,
      j = 0;
    while (j < rows.length - 1 && u >= rows[j][2]) u -= rows[j++][2];
    const it = lootThing(rows.splice(j, 1)[0], rk);
    (rk.f() < SCAVC.hid ? c.hid : c.items).push(it);
  }
}
function scavChance(o, c) {
  return Math.min(0.95, SCAVC.base + SCAVC.per * ((o.sk || {}).scav | 0)) * Math.pow(SCAVC.again, c.tries | 0);
}
function scavSearch(g, o, c) {
  // one search of a place: each tucked-away thing is found or not by its own draw
  const s = g.s,
    found = [],
    p = scavChance(o, c);
  if (!c.hid || !c.hid.length) return found;
  boxItems(c);
  for (let i = c.hid.length - 1; i >= 0; i--)
    if (roll(s) < p) {
      const it = c.hid.splice(i, 1)[0];
      c.items.push(it);
      found.push(it);
    }
  c.tries = (c.tries | 0) + 1;
  return found;
}
function placeName(c) {
  return c.nm
    ? c.nm
    : c.t === 'zdead'
      ? 'The body'
      : c.t === 'car'
        ? c.van
          ? 'Van'
          : 'Car'
        : c.cab
          ? 'First aid cabinet'
          : c.door != null
            ? 'Locker'
            : c.tool
              ? 'Toolbox'
              : 'Crate';
}
// how far he stands from a thing's nearest side, flat on the ground (a car is long: its middle is no measure of reach)
function sideDist(g, o, e) {
  const w = g.w,
    F = w.F,
    q = e.b * S,
    r = q + O.R0;
  w.inertia(e.b);
  const dx = F[o.b * S + O.PX] - F[q + O.PX],
    dz = F[o.b * S + O.PZ] - F[q + O.PZ];
  const lx = F[r] * dx + F[r + 6] * dz,
    lz = F[r + 2] * dx + F[r + 8] * dz,
    ex = Math.max(0, Math.abs(lx) - F[q + O.HX]),
    ez = Math.max(0, Math.abs(lz) - F[q + O.HZ]);
  return Math.sqrt(ex * ex + ez * ez);
}
function carNear(g) {
  return jeepTrunk(g); // (version 103) the jeep's trunk is the only vehicle left to search
}
// THE YARD'S EXTRA PLACES (version 84): a workbench, duffel bags, a pallet, oil drums and a bin, set down from their own seeded stream after
// everything else, and the cars and the van made searchable. The dead get what they carried in life.
const YX = { bench: 1, duffel: 2, pallet: 1, drum: 2, bin: 1, jerry: 3 };
const YXB = {
  bench: { hx: 0.7, hy: 0.45, hz: 0.3, kg: 0 },
  duffel: { hx: 0.34, hy: 0.14, hz: 0.16, kg: 8 },
  pallet: { hx: 0.6, hy: 0.09, hz: 0.5, kg: 0 },
  drum: { hx: 0.29, hy: 0.44, hz: 0.29, kg: 0 },
  bin: { hx: 0.3, hy: 0.45, hz: 0.3, kg: 0 },
  jerry: { hx: 0.17, hy: 0.235, hz: 0.083, kg: 0 }, // 0.34 x 0.47 x 0.165 m, a 20 litre can
};
function yardExtras(g, ent, seed) {
  const s = g.s,
    w = g.w,
    M = g.M,
    L = M.lay,
    R = YARD / 2,
    rk = new RNG((seed ^ 0x10075) >>> 0);
  const occ = [];
  for (const e of s.ents) {
    if (
      e.b == null ||
      e.t === 'op' ||
      e.t === 'wallb' ||
      e.t === 'wslab' ||
      e.t === 'rafter' ||
      e.t === 'glass' ||
      e.t === 'cartop'
    )
      continue;
    w.inertia(e.b);
    const q = e.b * S,
      r = q + O.R0,
      F = w.F,
      ax = Math.abs(F[r]) * F[q + O.HX] + Math.abs(F[r + 2]) * F[q + O.HZ],
      az = Math.abs(F[r + 6]) * F[q + O.HX] + Math.abs(F[r + 8]) * F[q + O.HZ];
    occ.push([F[q + O.PX] - ax, F[q + O.PZ] - az, F[q + O.PX] + ax, F[q + O.PZ] + az]);
  }
  for (const z of L.z) occ.push([z[0] - 1, z[1] - 1, z[0] + 1, z[1] + 1]);
  for (const q of L.walls || []) occ.push(q.keep); /* each brick wall and the ground it falls on */
  for (const q of L.res || []) occ.push(q); /* (version 104) the road, the forecourt and the kiosk */
  occ.push([M.start[0] - 1.5, M.start[1] - 1.5, M.start[0] + 1.5, M.start[1] + 1.5]);
  const spot = (hx, hz, gap) => {
    for (let k = 0; k < 400; k++) {
      const x = Math.round(rk.range(-R + 1.2, R - 1.2) * 100) / 100,
        z = Math.round(rk.range(-R + 1.2, R - 1.2) * 100) / 100;
      if (M.nav[cellOf(x, z)] || hillIn(M, x, z, Math.max(hx, hz) + 0.5)) continue;
      if (occ.some((o) => x + hx + gap > o[0] && x - hx - gap < o[2] && z + hz + gap > o[1] && z - hz - gap < o[3]))
        continue;
      occ.push([x - hx, z - hz, x + hx, z + hz]);
      return [x, z];
    }
    return null;
  };
  for (const kind of ['bench', 'duffel', 'pallet', 'drum', 'bin', 'jerry'])
    for (let i = 0; i < YX[kind]; i++) {
      const B = YXB[kind],
        pl = L.petrol && (kind === 'jerry' ? L.petrol[i] : kind === 'drum' ? L.petrol[3 + i] : null), // (version 103) where the map puts its petrol, when it says
        p = pl ? [pl[0], pl[1]] : spot(B.hx, B.hz, 0.9);
      if (!p) continue;
      const b = w.addBox(p[0], B.hy, p[1], B.hx, B.hy, B.hz, B.kg, { kind: K.CACHE, friction: 0.7, restitution: 0 });
      const c = ent({ t: 'cache', b, st: ST.OK, look: kind, nm: PLACE[kind].n, bench: kind === 'bench' ? 1 : 0 });
      lootFill(c, kind, rk);
    }
  for (const e of s.ents)
    if (e.t === 'zdead') {
      e.life = ZLIFE[rk.int(ZLIFE.length)];
      e.items = [];
      lootFill(e, 'z_' + e.life, rk);
    }
  s.kit.mats = {};
  s.kit.books = {};
  s.kit.traps = {};
  s.kit.tools.spray = TOOL.spray.dur; // he comes into the yard with one can
  s.kit.tools.charge = 1; // and one demolition charge (masonry.js); a workbench may hold another
  s.know = { rcp: { bandage: 1, grip: 1, spikes: 1, firebottle: 1, cord: 1 }, read: {}, dead: 0 };
}

// =============================== MAKING THINGS =================================
// A recipe takes materials, a tool and time. He stands still while he works and time runs on; if he walks off, is hurt, or one of the dead is on him,
// the work stops and nothing is used up. How long it takes is set by the skill it leans on. Every count and time below is my choice.
// need: materials. blade: a knife or hatchet carried. tool: a tool carried (one job of wear). bench: within reach of the workbench.
const RCP = {
  bandage: {
    n: 'Bandages from rags',
    need: { cloth: 2 },
    blade: 1,
    sk: 'med',
    secs: 6,
    gives: 'Bandages, 2 more',
    txt: 'Rags cut into strips and rolled.',
  },
  dressing: {
    n: 'Clean dressings',
    need: { cloth: 1, spirits: 1 },
    sk: 'med',
    secs: 8,
    gives: 'Bandages, 3 more',
    txt: 'Rags soaked in spirits.',
    from: 'aid',
  },
  grip: {
    n: 'Tape a handle',
    need: { tape: 1 },
    sk: 'mech',
    secs: 8,
    gives: 'His most worn hand weapon holds together longer',
    txt: 'Tape wound tight round a split handle.',
  },
  fixbar: {
    n: 'Straighten the crowbar',
    need: {},
    tool: 'hammer',
    bench: 1,
    sk: 'mech',
    secs: 12,
    noise: 14,
    gives: 'Crowbar, 8 more pulls',
    txt: 'Beaten straight against the jeep. Loud.',
    from: 'shop',
  },
  spikes: {
    n: 'Spiked boards',
    need: { plank: 2, nails: 16 },
    tool: 'hammer',
    sk: 'mech',
    secs: 16,
    noise: 12,
    gives: 'Spiked boards to lay down',
    txt: 'Two planks side by side, sixteen nails driven through, points up: 30 cm of nails to cross. Loud to make.',
    trap: 'spikes',
  },
  wire: {
    n: 'Tripwire',
    need: { plank: 1, wire: 1 },
    blade: 1,
    tool: 'pliers',
    sk: 'mech',
    secs: 10,
    gives: 'A tripwire to set',
    txt: 'A plank split into two stakes, wire cut and twisted between them.',
    trap: 'wire',
    from: 'trap',
  },
  cordwire: {
    n: 'Tripwire from cord',
    need: { plank: 1, cord: 1 },
    blade: 1,
    sk: 'mech',
    secs: 10,
    gives: 'A tripwire to set',
    txt: 'As the wire one, with cord. It parts under a lighter pull.',
    trap: 'wire',
    cord: 1,
    from: 'trap',
  },
  rattle: {
    n: 'Can rattle',
    need: { plank: 1, cans: 2, cord: 1 },
    blade: 1,
    sk: 'mech',
    secs: 10,
    gives: 'A can rattle to stand up',
    txt: 'Cans hung from a stake. The wind knocks them together and the dead come to the sound.',
    trap: 'rattle',
    from: 'trap',
  },
  jaw: {
    n: 'Jaw trap',
    need: { scrap: 3, wire: 1 },
    tool: 'hammer',
    bench: 1,
    sk: 'mech',
    secs: 20,
    noise: 14,
    gives: 'A jaw trap to set',
    txt: 'Two toothed jaws beaten out of scrap against the jeep, a bent leaf of steel for the spring, a pan to tread on. Loud to make.',
    trap: 'jaw',
    from: 'shop',
  },
  firebottle: {
    n: 'Petrol bomb',
    need: { petrol: 1, cloth: 1 },
    thr: 'bottle',
    sk: 'mech',
    secs: 6,
    gives: 'A petrol bomb to throw',
    txt: 'A bottle three parts full of petrol, a rag in the neck. SWAP brings it to hand.',
  },
  cord: {
    n: 'Cord from rags',
    need: { cloth: 2 },
    blade: 1,
    sk: 'mech',
    secs: 8,
    gives: 'Cord, 1 more',
    txt: 'Rags cut into strips and plaited.',
  },
  scrap: {
    n: 'Scrap from tin cans',
    need: { cans: 4 },
    tool: 'hammer',
    sk: 'mech',
    secs: 8,
    noise: 12,
    gives: 'Scrap metal, 1 more',
    txt: 'Cans beaten flat and folded together. Loud.',
    from: 'shop',
  },
};
const RCPV = Object.keys(RCP); // the order the commands count in
function hasBlade(s) {
  return s.kit.ready.concat(s.kit.pack).some((wp) => wp && (wp.id === 'knife' || wp.id === 'hatchet'));
}
function benchNear(g) {
  return opNear(g, ['cache'], 2.0, (e) => e.bench);
}
function craftSecs(o, R) {
  return Math.round(R.secs * (1.5 - ((o.sk || {})[R.sk] | 0) / 100) * 10) / 10;
}
// what a recipe still lacks, as words; empty when he can start
function craftLacks(g, id) {
  const s = g.s,
    R = RCP[id],
    out = [];
  if (!s.know || !s.know.rcp[id]) return ['not known'];
  for (const m in R.need) if ((s.kit.mats[m] | 0) < R.need[m]) out.push(R.need[m] + ' ' + MATN[m].toLowerCase());
  if (R.blade && !hasBlade(s)) out.push('a knife or hatchet');
  if (R.thr && !((s.kit.thr[R.thr] | 0) > 0)) out.push('a ' + THRN[R.thr].toLowerCase());
  if (R.tool && !((s.kit.tools[R.tool] | 0) > 0)) out.push('a ' + TOOL[R.tool].n.toLowerCase());
  if (!jeepTrunk(g)) out.push("the jeep's trunk"); // (version 124) things are made only at the jeep's trunk, which stands in for the workbench too
  if (id === 'fixbar' && !(s.kit.tools.crowbar > 0 && s.kit.tools.crowbar < TOOL.crowbar.dur))
    out.push('a worn crowbar');
  if (id === 'grip' && !wornHand(s)) out.push('a worn hand weapon');
  return out;
}
function wornHand(s) {
  let best = null;
  for (const wp of s.kit.ready.concat(s.kit.pack))
    if (
      wp &&
      WPN[wp.id].c === 'melee' &&
      wp.dur < (WPN[wp.id].dur | 0) &&
      (!best || wp.dur / WPN[wp.id].dur < best.dur / WPN[best.id].dur)
    )
      best = wp;
  return best;
}
function busyOk(g) {
  const s = g.s,
    o = op(g);
  return !!(s.yard && !s.over && !s.busy && o && alive(o) && o.st !== ST.DOWN && s.phase === 'player');
}
function busyStart(g, job) {
  const s = g.s,
    o = op(g);
  job.x = px(g, o.b);
  job.z = pz(g, o.b);
  job.hp = o.hp;
  job.n0 = job.n;
  s.busy = job;
}
function applyCraft(g, i) {
  const s = g.s,
    o = op(g),
    id = RCPV[i],
    R = RCP[id];
  if (!R || !busyOk(g) || craftLacks(g, id).length) return false;
  busyStart(g, { k: 'craft', id, n: Math.round(craftSecs(o, R) * 60), txt: R.n });
  return true;
}
function craftDone(g, id) {
  const s = g.s,
    o = op(g),
    R = RCP[id],
    k = s.kit;
  if (craftLacks(g, id).length) return radio(g, 'YOU', 'Lost what I needed for it.');
  for (const m in R.need) {
    k.mats[m] -= R.need[m];
    if (k.mats[m] <= 0) delete k.mats[m];
  }
  if (R.tool && --k.tools[R.tool] <= 0) {
    delete k.tools[R.tool];
    radio(g, 'YOU', 'The ' + TOOL[R.tool].n.toLowerCase() + ' is done for.');
  }
  if (R.thr) k.thr[R.thr]--;
  if (id === 'bandage') k.tools.bandage = (k.tools.bandage | 0) + 2;
  else if (id === 'firebottle') k.thr.petrol = (k.thr.petrol | 0) + 1;
  else if (id === 'cord' || id === 'scrap') k.mats[id] = (k.mats[id] | 0) + 1;
  else if (id === 'dressing') k.tools.bandage = (k.tools.bandage | 0) + 3;
  else if (id === 'grip') {
    const wp = wornHand(s),
      W = WPN[wp.id],
      add = Math.max(1, Math.round((W.dur | 0) * (0.25 + 0.25 * ((o.sk.mech | 0) / 100))));
    wp.dur = Math.min(W.dur | 0, wp.dur + add);
    return radio(g, 'YOU', 'Taped up the ' + W.n.toLowerCase() + '. ' + (wp.dur >= W.dur * 0.75 ? 'Nearly as good as new.' : 'It will hold a while longer.'));
  } else if (id === 'fixbar') k.tools.crowbar = Math.min(TOOL.crowbar.dur, k.tools.crowbar + 8);
  else if (R.trap) {
    const t = R.cord ? 'cordwire' : R.trap;
    k.traps[t] = (k.traps[t] | 0) + 1;
  }
  radio(g, 'YOU', 'Made ' + R.gives.toLowerCase() + '.');
}

// =============================== WHAT HE KNOWS =================================
// Recipes he does not know are learned by reading what he finds, and by taking one of the dead apart with a blade. Reading and cutting take time, standing
// still, like any other work. What is learned stays for this yard. (How this part works is my reading of "research".)
const BOOK = {
  shop: {
    secs: 20,
    rcp: ['fixbar', 'jaw', 'scrap'],
    sk: ['mech', 5],
    txt: 'Straightening bent steel, a sprung trap from scrap, and a steadier hand with tools.',
  },
  aid: { secs: 15, rcp: ['dressing'], sk: ['med', 10], txt: 'Clean dressings, and how to press a wound shut.' },
  trap: {
    secs: 20,
    rcp: ['wire', 'cordwire', 'rattle'],
    sk: null,
    txt: 'Tripwires and a rattle to draw game. It will do for the dead.',
  },
};
const STUDY = { secs: 15, noise: 3, max: 2 };
const BOOKV = Object.keys(BOOK);
function applyRead(g, i) {
  const s = g.s,
    id = BOOKV[i];
  if (!BOOK[id] || !busyOk(g) || !(s.kit.books[id] > 0) || s.know.read[id]) return false;
  busyStart(g, { k: 'read', id, n: BOOK[id].secs * 60, txt: 'Reading the ' + BOOKN[id].toLowerCase() });
  return true;
}
function readDone(g, id) {
  const s = g.s,
    o = op(g),
    B = BOOK[id];
  s.know.read[id] = 1;
  for (const r of B.rcp) s.know.rcp[r] = 1;
  if (B.sk) o.sk[B.sk[0]] = Math.min(100, (o.sk[B.sk[0]] | 0) + B.sk[1]);
  radio(
    g,
    'YOU', 'Read it. Now I know how to make ' + B.rcp.map((r) => RCP[r].n.toLowerCase()).join(' and ') + '.' + (B.sk ? ' It taught me something about ' + SKW[B.sk[0]].toLowerCase() + ' too.' : ''),
  );
}
function studyT(g) {
  const s = g.s;
  if (!s.know || s.know.dead >= STUDY.max || !hasBlade(s)) return null;
  return opNear(g, ['zdead'], 1.8, (e) => e.st === ST.DOWN && !e.studied);
}
function applyStudy(g) {
  const c = studyT(g);
  if (!c || !busyOk(g)) return false;
  busyStart(g, {
    k: 'study',
    c: c.id,
    n: Math.round(STUDY.secs * (1.5 - (op(g).sk.med | 0) / 100) * 60),
    txt: 'Cutting the body open',
  });
  return true;
}
function studyDone(g, cid) {
  const s = g.s,
    o = op(g),
    c = s.ents[cid];
  c.studied = 1;
  s.know.dead++;
  if (s.know.dead === 1)
    radio(
      g,
      'YOU', 'Cut it open. Now I know where to hit them, and I can tell how close one is to dropping.',
    );
  else {
    o.sk.med = Math.min(100, (o.sk.med | 0) + 10);
    radio(
      g,
      'YOU', 'Cut open another. I understand what keeps them going a little better now.',
    );
  }
}
// work in hand: counted down once a game step; it stops if he moves off, is hurt, or is grabbed
function busyStep(g) {
  const s = g.s,
    o = op(g),
    j = s.busy;
  if (!o || !alive(o) || o.hp < j.hp || Math.hypot(px(g, o.b) - j.x, pz(g, o.b) - j.z) > 0.35) {
    s.busy = null;
    if (o && alive(o))
      radio(
        g,
        'YOU',
        'Stopped ' +
          j.txt.charAt(0).toLowerCase() +
          j.txt.slice(1) +
          (j.k === 'fill' ? '. ' + (j.done | 0) + ((j.done | 0) === 1 ? ' litre' : ' litres') + ' went in.' : '. Nothing was used up.'), // (version 137) the petrol poured so far stays in the tank (jeep.js)
      );
    return;
  }
  if (j.k === 'fill') jeepFillTick(g, j);
  if (j.k === 'bell') bellTick(g, j); // (version 185) the barn's bell (places.js)
  const R = j.k === 'craft' ? RCP[j.id] : j.k === 'set' ? TRAP[j.id] : j.k === 'study' ? STUDY : null; // lifting a trap makes no noise
  if (R && R.noise && j.n % 60 === 30) noise(g, j.x, j.z, R.noise, 'work');
  if (--j.n > 0) return;
  s.busy = null;
  if (j.k === 'craft') craftDone(g, j.id);
  else if (j.k === 'read') readDone(g, j.id);
  else if (j.k === 'study') studyDone(g, j.c);
  else if (j.k === 'set') trapSet(g, j);
  else if (j.k === 'charge') chargeSet(g, j);
  else if (j.k === 'pick') pickDone(g, j.c);
  else if (j.k === 'cut')
    rigCutDone(g, j.c); // a rig's rope (rigs.js)
  else if (j.k === 'fill')
    jeepFillDone(g, j); // petrol into the jeep (jeep.js)
  else if (j.k === 'hide') hideIn(g, j); // into a place to hide, or under the box (hide.js)
}

// =============================== TRAPS =================================
// A trap is real bodies set down in the yard. Nothing about it is a zone: a zombie's legs meet the wire or the board as they meet anything else,
// and what happens next is the solver's.
// THE TRIPWIRE: two stakes driven into the ground 2.4 m apart and a line between them at shin height. The line is a solid body, so a shin that
// reaches it is stopped there while the rest of the zombie carries on. The push the solver puts on the line is measured each step; when it passes
// what the stakes hold (set by his Brawn: how hard he drove them) or what the line itself holds, the trap is torn out and lies loose.
// THE SPIKED BOARDS: two planks side by side on the ground with sixteen nails standing 8 cm up through them. A part of a zombie pressing down on it with more force than a shoe
// sole stops goes onto a nail: the wound is worked out by the same code as a knife thrust, with the work its own weight does sinking that far.
// THE CAN RATTLE: cans on a cord from a stake. The wind swings them together: the stronger the wind, the further it is heard. Calm air, no sound.
// Every size and strength below is my choice, not a measured value.
const TRAP = {
  wire: { n: 'Tripwire', secs: 8, noise: 10, span: 1.2, y: 0.22, hold: 1800, line: 2500, need: 'hammer or brick' },
  cordwire: {
    n: 'Tripwire (cord)',
    secs: 8,
    noise: 10,
    span: 1.2,
    y: 0.22,
    hold: 1800,
    line: 1000,
    need: 'hammer or brick',
  },
  spikes: { n: 'Spiked boards', secs: 3, hx: 0.45, hy: 0.012, hz: 0.15, kg: 5, sole: 300, nail: 0.08 },
  rattle: { n: 'Can rattle', secs: 6, noise: 10, every: 90, per: 2.5, calm: 2, max: 18, need: 'hammer or brick' },
  jaw: { n: 'Jaw trap', secs: 6, hx: 0.16, hy: 0.03, hz: 0.12, kg: 3, J: 160, pan: 60 },
  fuel: { n: 'Poured petrol', secs: 4, L: 2, pour: 1 },
};
// THE JAW TRAP: two steel jaws held open against a bent leaf spring, with a pan between them. A weight of TRAP.jaw.pan newtons on the pan lets them go.
// The spring's stored work (TRAP.jaw.J) is shared between the two jaws, and each strikes the leg from its own side as a blunt blow worked out by the same
// code as a swung pipe, so what it does to flesh and bone is that code's answer. The two blows are equal and opposite: they crush, they do not shove.
// POURED PETROL: two litres tipped on the ground make the same film a holed tank leaves (vehicles.js) and burn by the same code once something lights them:
// a petrol bomb's wick, a grenade's flash, fire that reaches it, or something already burning that walks into it.
// TYING OFF: a tripwire end that has something solid within reach along its line (a wall, a container, a vehicle, a post) is tied to that and needs no
// stake. A tied end holds what the line holds; a staked end holds what the stake holds.
// WHAT I LEFT SIMPLE, all of it my choice: the jaws do not stay shut round the leg and nothing chains them down; a mid-span push on a line pulls on its
// ends harder than the push itself (by how little the line sags), and that is not worked out: the push is compared straight with the hold.
BLOW.jaw = { n: 'jaw', ty: 'blunt', m: 0.6, d: 0.008, cl: 0.12 }; // one jaw and its share of the spring arm, an 8 mm toothed edge 12 cm long
const WIRE = { reach: 2.6, least: 0.5, solid: 100 }; // how far an end looks for something to tie to, the shortest half it will set, and how heavy (kg) a loose thing must be to tie to
const TRAPV = Object.keys(TRAP);
BLOW.nail = { n: 'nail', ty: 'blade', m: 1, v: 1, len: 0.08, w: 0.004, t: 0.004, tip: 0.01, e0: 0, cols: 1 }; // m and v are stand-ins: the blow is given the work done (see trapTouch)
function canDrive(s) {
  return (s.kit.tools.hammer | 0) > 0 || (s.kit.thr.brick | 0) > 0;
}
function trapSpot(g, id) {
  // where it would go: just ahead of him, the wire across his way
  const o = op(g),
    f = fwdOf(g.w, o.b),
    l = Math.hypot(f[0], f[2]) || 1,
    fx = f[0] / l,
    fz = f[2] / l,
    d = id === 'spikes' ? 0.8 : 0.9;
  return { x: px(g, o.b) + fx * d, z: pz(g, o.b) + fz * d, fx, fz };
}
// where the two ends of a wire would go: for each side, something solid along the line to tie to, or a stake at the usual span
function wireEnds(g, id, p) {
  const w = g.w,
    o = op(g),
    T = TRAP[id],
    ax = -p.fz,
    az = p.fx,
    out = [];
  for (const sg of [-1, 1]) {
    const hb = w.raycastSolid(p.x, T.y, p.z, ax * sg, 0, az * sg, WIRE.reach, o.b),
      t = w.rayT;
    let tie = 0;
    if (hb >= 0) {
      const fl = w.I[hb * NI + IO.FL],
        he = entOfBody(g, hb);
      tie = (fl & FL.F_STATIC || w.F[hb * S + O.MASS] >= WIRE.solid) && !(he && he.t === 'trap') ? 1 : 0;
    }
    const d = tie ? t : hb >= 0 && t < T.span + 0.05 ? t - 0.08 : T.span;
    out.push({ d, tie, x: p.x + ax * sg * d, z: p.z + az * sg * d, what: tie ? solidName(entOfBody(g, hb)) : '' });
  }
  return out;
}
function solidName(e) {
  return !e
    ? 'the wall'
    : e.t === 'car' || e.t === 'cartop'
      ? 'the ' + (e.van ? 'van' : 'car')
      : e.t === 'cont'
        ? 'the container'
        : e.nm
          ? 'the ' + e.nm.toLowerCase()
          : 'something solid';
}
function trapLacks(g, id) {
  const s = g.s,
    T = TRAP[id],
    out = [];
  if (T.pour) {
    if ((s.kit.mats.petrol | 0) < T.L) out.push(T.L + ' litres of petrol');
  } else if (!(s.kit.traps[id] > 0)) return ['none carried'];
  const p = trapSpot(g, id),
    R = YARD / 2 - 0.4,
    ends = T.span ? wireEnds(g, id, p) : null;
  if (T.need && !canDrive(s) && !(ends && ends[0].tie && ends[1].tie))
    out.push('a hammer or a brick to drive the stake');
  const pts = ends ? ends.filter((q) => !q.tie).map((q) => [q.x, q.z]) : [[p.x, p.z]];
  if (
    pts.some((q) => Math.abs(q[0]) > R || Math.abs(q[1]) > R || g.M.nav[cellOf(q[0], q[1])]) ||
    (ends && ends.some((q) => q.d < WIRE.least))
  )
    out.push('clear ground ahead');
  return out;
}
function applyTrap(g, i) {
  const s = g.s,
    id = TRAPV[i],
    T = TRAP[id];
  if (!T || !busyOk(g) || trapLacks(g, id).length) return false;
  const p = trapSpot(g, id);
  busyStart(g, { k: 'set', id, n: Math.round(T.secs * 60), txt: 'Setting the ' + T.n.toLowerCase(), p });
  return true;
}
function trapSet(g, j) {
  const s = g.s,
    w = g.w,
    o = op(g),
    id = j.id,
    T = TRAP[id],
    p = j.p,
    k = s.kit;
  if (trapLacks(g, id).filter((q) => q !== 'clear ground ahead').length)
    return radio(g, 'YOU', 'Lost what I needed for it.');
  if (T.pour) {
    k.mats.petrol -= T.L;
    if (k.mats.petrol <= 0) delete k.mats.petrol;
    if (!s.pools) s.pools = [];
    const P = { x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100, L: T.L, fire: 0, of: -1, t: 0 };
    s.pools.push(P);
    s.traps = 1;
    return radio(
      g,
      'YOU', 'Petrol poured out on the ground. It needs a flame to light it.',
    );
  }
  if (--k.traps[id] <= 0) delete k.traps[id];
  const ends = T.span ? wireEnds(g, id, p) : null,
    drove = T.need && !(ends && ends[0].tie && ends[1].tie);
  if (drove && (k.tools.hammer | 0) > 0 && --k.tools.hammer <= 0) delete k.tools.hammer;
  const ent = (q) => {
    q.id = s.ents.length;
    s.ents.push(q);
    return q;
  };
  const own = (b, e) => (w.I[b * NI + IO.OW] = e.id);
  if (id === 'spikes') {
    const b = w.addBox(p.x, T.hy + 0.002, p.z, T.hx, T.hy, T.hz, T.kg, {
      kind: K.CRATE,
      friction: 0.8,
      restitution: 0,
      group: 1,
      q: yawQ(-p.fx, -p.fz), // its long side across his way (yawQ turns +z onto what it is given)
    });
    own(b, ent({ t: 'trap', k: id, b, st: ST.OK, hits: 0 }));
    radio(g, 'YOU', 'Board down, points up.');
  } else if (id === 'jaw') {
    const b = w.addBox(p.x, T.hy + 0.002, p.z, T.hx, T.hy, T.hz, T.kg, {
      kind: K.CRATE,
      friction: 0.8,
      restitution: 0,
      group: 1,
      q: yawQ(-p.fx, -p.fz), // its long side across his way (yawQ turns +z onto what it is given)
    });
    own(b, ent({ t: 'trap', k: id, b, st: ST.OK, hits: 0 }));
    radio(g, 'YOU', 'Jaws open and set. Whatever steps on it gets caught.');
  } else if (id === 'rattle') {
    const b = w.addBox(p.x, 0.5, p.z, 0.02, 0.5, 0.02, 0, { kind: K.CRATE, friction: 0.6 });
    own(b, ent({ t: 'trap', k: id, b, st: ST.OK, at: s.steps | 0 }));
    radio(g, 'YOU', 'Rattle up. It sounds when the wind moves it.');
  } else {
    const ax = -p.fz,
      az = p.fx,
      stake = T.hold * (0.6 + (0.4 * (o.sk.brawn | 0)) / 100),
      tied = ends[0].tie && ends[1].tie,
      hold = Math.round(tied ? T.line : Math.min(stake, T.line)),
      e = ent({
        t: 'trap',
        k: id,
        st: ST.OK,
        hold,
        peak: 0,
        parts: [],
        win: [],
        ends: ends.map((q) => [q.x, q.z, q.tie]),
      });
    for (const q of ends) {
      if (q.tie) continue;
      const b = w.addBox(q.x, 0.15, q.z, 0.02, 0.15, 0.02, 0, { kind: K.CRATE, friction: 0.6, group: 1 });
      own(b, e);
      e.parts.push(b);
    }
    const half = (ends[0].d + ends[1].d) / 2,
      mid = (ends[1].d - ends[0].d) / 2;
    const b = w.addBox(p.x + ax * mid, T.y, p.z + az * mid, half, 0.008, 0.008, 0, {
      kind: K.CRATE,
      friction: 0.5,
      restitution: 0,
      group: 1,
      q: yawQ(-az, ax), // its length along the line between the two ends
    });
    own(b, e);
    e.b = b;
    e.parts.push(b);
    const tw = ends.filter((q) => q.tie).map((q) => q.what.toLowerCase() || 'something solid');
    radio(
      g,
      'YOU', 'Wire set at shin height' + (tw.length ? ', tied to ' + tw.join(' and ') + (tied ? '' : ' at one end') : '') + (tied ? '. It should hold.' : '. It may pull loose.'),
    );
  }
  noise(g, p.x, p.z, T.noise || 0, 'work');
}
// each step of the zombies' world: what their bodies press on, and how hard
const WIREW = 12; // the push on a line is taken over this many of the zombies' steps (0.05 s): a real line stretches and spreads a knock over about that long, where a rigid one shows a spike
function trapTouch(g, zw, dt) {
  const s = g.s;
  if (!s.traps) return;
  if (!g._trapL || g._trapN !== s.ents.length) {
    g._trapL = s.ents.filter((e) => e.t === 'trap');
    g._trapN = s.ents.length;
  }
  const now = s.steps | 0;
  for (const e of g._trapL) e.imp = 0;
  for (const c of zw.contacts) {
    const lk = c.a && c.a._zm ? c.a : c.b && c.b._zm ? c.b : null,
      pr = lk === c.a ? c.b : c.a;
    if (!lk || !pr || pr.ext == null) continue;
    const e = s.ents[g.w.I[pr.ext * NI + IO.OW]];
    if (!e || e.t !== 'trap' || e.st !== ST.OK) continue;
    const ze = s.ents[lk._zm.eid],
      J = (c.pn || 0) * MS3 * MRS, // the solver's push at this contact this step, newton seconds
      N = J / dt;
    if (e.k === 'spikes') {
      if (N < 20 || !ze) continue;
      const key = ze.id + (lk.nm || 'x');
      e.last = e.last || {};
      const was = e.last[key];
      if (N < TRAP.spikes.sole || Math.abs(c.n.y) < 0.6) {
        if (was != null) e.last[key] = now;
        continue;
      }
      e.last[key] = now;
      if (was != null && now - was < 30) continue; // still standing on the nail it is already on: one nail, one wound
      const E = N * TRAP.spikes.nail, // the work its weight does sinking the length of the nail
        v = Math.sqrt((2 * E) / BLOW.nail.m),
        x0 = c.p.x * MS,
        z0 = c.p.z * MS,
        cx = lk.pos.x * MS - x0,
        cz = lk.pos.z * MS - z0,
        cl = Math.hypot(cx, cz) || 1,
        k = Math.min(cl, 0.03) / cl; // the nail under the part, a little in from the edge the solver reported
      zBlow(g, ze, zCr(lk._zm), { wid: 'nail', k: 'trap', b: -1 }, x0 + cx * k, c.p.y * MS + 0.01, z0 + cz * k, [
        0,
        v,
        0,
      ]);
      mscale(1);
      zAfter(g, ze, lk._zm, zCr(lk._zm));
      e.hits++;
      zAlert(g, ze, 'touch');
    } else if (e.k === 'jaw') {
      if (N < TRAP.jaw.pan || !ze || !(lk.seg === 'foot' || lk.seg === 'shank')) continue;
      jawShut(g, e);
      const B = BLOW.jaw,
        v = Math.sqrt(TRAP.jaw.J / B.m), // half the spring's work to each jaw
        R = g.w.F,
        r = e.b * S + O.R0,
        ax = R[r],
        az = R[r + 6],
        al = Math.hypot(ax, az) || 1,
        x = lk.pos.x * MS,
        y = lk.pos.y * MS + (lk.seg === 'foot' ? 0.07 : 0),
        z = lk.pos.z * MS;
      for (const sg of [-1, 1]) {
        zBlow(g, ze, zCr(lk._zm), { wid: 'jaw', k: 'trap', b: -1 }, x, y, z, [
          (sg * ax * v) / al,
          0,
          (sg * az * v) / al,
        ]);
        mscale(1); // zBlow leaves the scale set for the main world
      }
      zAfter(g, ze, lk._zm, zCr(lk._zm)); // what the blows broke reaches its joints, and its getting up, as after a round or a swung blow
      zAlert(g, ze, 'touch');
    } else if (e.k === 'wire' || e.k === 'cordwire') {
      if (pr.ext !== e.b) continue;
      e.imp += J;
      e.trips = (e.trips | 0) + 1;
    }
  }
  for (const e of g._trapL) {
    if (!e.win || e.st !== ST.OK) continue;
    e.win.push(e.imp);
    if (e.win.length > WIREW) e.win.shift();
    let sum = 0;
    for (const q of e.win) sum += q;
    const N = sum / (WIREW * dt);
    if (N > e.peak) e.peak = Math.round(N);
    if (N > e.hold) e.tear = 1;
  }
}
function jawShut(g, e) {
  e.st = ST.DOWN;
  e.sprung = 1;
  e.hits = (e.hits | 0) + 1;
  noise(g, px(g, e.b), pz(g, e.b), 8, 'impact');
}
// HIM AND HIS OWN TRAPS. Rook is one body with no legs in the engine, so his feet are worked out from how far he has walked: one footfall every
// TREAD.stride metres, under his middle. A footfall on the board puts a nail in that foot; one on the pan shuts the jaws on that leg. A wire he
// crosses slower than TREAD.trip he steps over; faster, his shin takes it: the line gets the push of his whole weight stopped in the same 0.05 s the
// dead are measured over, and he goes down on his front. That fall is a rule, not a simulated fall (he has no legs to catch). All numbers mine.
const TREAD = {
  stride: 0.7,
  foot: 0.13,
  trip: 1.6,
  stop: 0.05,
  nail: 8,
  nailBl: 0.002,
  jaw: 30,
  jawBl: 0.004,
  fall: 4,
};
function opOnTraps(g, o) {
  const s = g.s,
    w = g.w,
    F = w.F,
    k = o.b * S,
    x = F[k + O.PX],
    z = F[k + O.PZ],
    x0 = o.trX == null ? x : o.trX,
    z0 = o.trZ == null ? z : o.trZ,
    d = Math.hypot(x - x0, z - z0);
  o.trX = x;
  o.trZ = z;
  if (d < 1e-5 || d > 1) return;
  const odo = (o.trOdo || 0) + d,
    fall = Math.floor(odo / TREAD.stride) > Math.floor((o.trOdo || 0) / TREAD.stride),
    prone = o.stance === STANCE.PRONE;
  o.trOdo = odo;
  for (const e of g._trapL || []) {
    if (e.st !== ST.OK) continue;
    if (e.ends) {
      // did this step carry him across the line between the two ends?
      const A = e.ends[0],
        B = e.ends[1],
        ux = B[0] - A[0],
        uz = B[1] - A[1],
        c0 = ux * (z0 - A[1]) - uz * (x0 - A[0]),
        c1 = ux * (z - A[1]) - uz * (x - A[0]),
        t = (ux * (x - A[0]) + uz * (z - A[1])) / (ux * ux + uz * uz);
      if (c0 * c1 >= 0 || t < 0 || t > 1 || prone) continue;
      const v = d / DT;
      if (v < TREAD.trip) continue;
      const m = F[k + O.MASS],
        N = Math.round((m * v) / TREAD.stop);
      if (N > e.peak) e.peak = N;
      if (N > e.hold) e.tear = 1;
      w.setVel(o.b, 0, F[k + O.VY], 0);
      if (s.walk && s.walk.b === o.b) walkEnd(g);
      setStanceBody(g, o, STANCE.PRONE);
      opWound(g, o, s.steps & 1 ? 'Larm' : 'Rarm', TREAD.fall, 0, 'fall');
      radio(g, 'YOU', 'Tripped on my own wire. I am down.');
      noise(g, x, z, 8, 'impact');
    } else if (fall && !prone && (e.k === 'spikes' || e.k === 'jaw')) {
      const T = TRAP[e.k],
        q = e.b * S,
        r = q + O.R0,
        dx = x - F[q + O.PX],
        dz = z - F[q + O.PZ],
        lx = F[r] * dx + F[r + 6] * dz,
        lz = F[r + 2] * dx + F[r + 8] * dz;
      if (Math.abs(lx) > T.hx + 0.05 || Math.abs(lz) > T.hz + TREAD.foot) continue;
      const leg = Math.floor(odo / TREAD.stride) & 1 ? 'Lleg' : 'Rleg';
      if (e.k === 'spikes') {
        e.hits++;
        opWound(g, o, leg, TREAD.nail, TREAD.nailBl, 'nail');
      } else {
        jawShut(g, e);
        opWound(g, o, leg, TREAD.jaw, TREAD.jawBl, 'jaw');
      }
    }
  }
}
// THE PETROL BOMB (the yard): the bottle breaks where it lands. What is inside becomes a film on the ground, the same film a holed tank leaves, already
// alight from the wick; whoever stands within FIREB.splash of the break, him included, takes FIREB.wet litres on their clothes, alight too. Fuel on a
// body burns away at petrol's own rate over FIREB.area of cloth, then the cloth burns FIREB.cloth seconds more; all that time the body takes the heat of
// standing in flames (VEH.flame) and adds it up as the fuel fire's own thermal dose. A burning body lights petrol it walks into and heats what it
// touches. He puts himself out by going prone (rolling it out): the dead do not know to. The splash, the share, the area and the cloth time are my numbers.
const FIREB = { L: 0.75, splash: 1.1, wet: 0.12, area: 0.3, cloth: 12, near: 1.0, nearQ: 30 };
function fireBottle(g, x, z) {
  const s = g.s;
  if (!s.pools) s.pools = [];
  let L = FIREB.L;
  const wet = (e) => {
    if (L < FIREB.wet + 0.1) return;
    L -= FIREB.wet;
    e.wet = (e.wet || 0) + FIREB.wet;
    e.lit = 1;
    e.litT = FIREB.cloth;
  };
  mscale(1); // the dead's own scale
  for (const ze of zEnts(g)) {
    if (ze.st === ST.DOWN) continue;
    const m = zOf(g, ze);
    if (m && Math.hypot(m.hull.pos.x * MS - x, m.hull.pos.z * MS - z) < FIREB.splash) {
      wet(ze);
      zAlert(g, ze, 'touch');
    }
  }
  mscale(0);
  const o = op(g);
  if (o && alive(o) && Math.hypot(px(g, o.b) - x, pz(g, o.b) - z) < FIREB.splash) {
    wet(o);
    radio(g, 'YOU', 'It is on me. Get down and roll.');
  }
  const P = { x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, L, fire: 0, of: -1, t: 0 };
  s.pools.push(P);
  s.traps = 1;
  noise(g, x, z, 10, 'glass');
  vehLight(g, P, 'the wick');
}
function litStep(g) {
  // ten times a second: bodies alight, and unlit petrol that fire has reached
  const s = g.s,
    o = op(g),
    dose = Math.pow(VEH.flame, 4 / 3) * 0.1,
    lit = [];
  const one = (e, x, z) => {
    if (e.wet > 0) e.wet = Math.max(0, e.wet - ((VEH.rate * FIREB.area) / VEH.rho) * 0.1);
    else if ((e.litT -= 0.1) <= 0) e.lit = 0;
    lit.push([x, z]);
  };
  for (const ze of zEnts(g)) {
    if (!ze.lit) continue;
    const m = zOf(g, ze);
    if (!m) continue;
    const x = m.hull.pos.x * MS,
      z = m.hull.pos.z * MS;
    one(ze, x, z);
    if (ze.st !== ST.DOWN) vehBurnZ(g, ze, m, dose);
    if (o && alive(o) && !o.lit && Math.hypot(px(g, o.b) - x, pz(g, o.b) - z) < FIREB.near)
      vehBurnOp(g, o, Math.pow(FIREB.nearQ, 4 / 3) * 0.1, false);
  }
  if (o && o.lit) {
    if (o.stance === STANCE.PRONE || !alive(o)) {
      o.lit = 0;
      o.wet = 0;
      if (alive(o)) radio(g, 'YOU', 'Rolled it out.');
    } else {
      one(o, px(g, o.b), pz(g, o.b));
      vehBurnOp(g, o, dose, false);
    }
  }
  for (const P of s.pools || []) {
    if (P.fire || !(P.L > 0.05)) continue;
    const r = poolR(P);
    if (lit.some((q) => Math.hypot(q[0] - P.x, q[1] - P.z) < r)) vehLight(g, P, 'something burning walked into it');
    else if (s.pools.some((Q2) => Q2.fire && Q2.L > 0 && Math.hypot(Q2.x - P.x, Q2.z - P.z) < poolR(Q2) + r))
      vehLight(g, P, 'fire reached it');
  }
}
function trapStep(g) {
  const s = g.s,
    w = g.w;
  if (!s.traps) {
    if (!s.ents.some((e) => e.t === 'trap')) return;
    s.traps = 1;
  }
  if (!g._trapL || g._trapN !== s.ents.length) {
    g._trapL = s.ents.filter((e) => e.t === 'trap');
    g._trapN = s.ents.length;
  }
  const o = op(g);
  if (o && alive(o)) opOnTraps(g, o);
  if (s.steps % 6 === 0) litStep(g);
  for (const e of g._trapL) {
    if (e.st !== ST.OK) continue;
    if (e.tear) {
      e.st = ST.GONE;
      for (const b of e.parts) w.remove(b);
      noise(
        g,
        e.ends ? (e.ends[0][0] + e.ends[1][0]) / 2 : 0,
        e.ends ? (e.ends[0][1] + e.ends[1][1]) / 2 : 0,
        6,
        'impact',
      );
      radio(g, 'YOU', 'The tripwire tore loose.');
    } else if (e.k === 'rattle' && ((s.steps | 0) - e.at) % TRAP.rattle.every === 0) {
      const wd = windAt(g),
        v = wd ? Math.hypot(wd[0], wd[1]) : 0;
      if (v >= TRAP.rattle.calm)
        noise(g, px(g, e.b), pz(g, e.b), Math.min(TRAP.rattle.max, v * TRAP.rattle.per), 'rattle');
    }
  }
}
// LIFTING A TRAP HE SET: bare hands, half the time it took to set (a sprung jaw trap is forced open again in the same time). It goes back in his kit.
function trapNear(g) {
  const o = op(g),
    x = px(g, o.b),
    z = pz(g, o.b);
  let best = null,
    bd = 1.5;
  for (const e of g.s.ents) {
    if (e.t !== 'trap' || !(e.st === ST.OK || (e.sprung && e.st === ST.DOWN))) continue;
    let d;
    if (e.ends) {
      const A = e.ends[0],
        B = e.ends[1],
        ux = B[0] - A[0],
        uz = B[1] - A[1],
        t = Math.max(0, Math.min(1, (ux * (x - A[0]) + uz * (z - A[1])) / (ux * ux + uz * uz)));
      d = Math.hypot(x - A[0] - ux * t, z - A[1] - uz * t);
    } else d = Math.hypot(px(g, e.b) - x, pz(g, e.b) - z);
    if (d < 1.5 && e.id === g.s.useT) return e; // (version 160) picked with NEXT
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  return best;
}
function pickSecs(e) {
  return Math.max(1, TRAP[e.k].secs / 2);
}
function applyTrapLift(g) {
  const e = trapNear(g);
  if (!e || !busyOk(g)) return false;
  busyStart(g, {
    k: 'pick',
    c: e.id,
    n: Math.round(pickSecs(e) * 60),
    txt: 'Lifting the ' + TRAP[e.k].n.toLowerCase(),
  });
  return true;
}
function pickDone(g, id) {
  const s = g.s,
    e = s.ents[id];
  if (!e || e.t !== 'trap' || e.st === ST.GONE) return;
  for (const b of e.parts || [e.b]) g.w.remove(b);
  e.st = ST.GONE;
  s.kit.traps[e.k] = (s.kit.traps[e.k] | 0) + 1;
  radio(g, 'YOU', TRAP[e.k].n + ' lifted and packed.');
}

// =============================== THE CLOTTING SPRAY, AND HOW CLOSE TO DEATH HE IS =================================
// A can of clotting spray (a powder that makes blood set where it lands) is sprayed over every open wound at once: one squeeze, no time to speak of.
// Each wound's bleeding falls to SPRAY.left of what it was, less with more Medicine (he knows to pack it in and press); a wound left seeping under
// SPRAY.shut closes. A wound sprayed once gains nothing from a second spray: what still seeps wants a bandage. It does not give blood back and does nothing for a bite's infection. A can holds three sprays; he starts with one can and more
// turn up on medics, in bags and in cars. All numbers mine.
const SPRAY = { left: 0.2, skill: 0.15, shut: 0.0005 };
function bleedRate(o) {
  let bl = 0;
  for (const w of o.wounds || []) bl += w.bl;
  return bl;
}
function applySpray(g) {
  const s = g.s,
    o = op(g);
  if (
    !s.yard ||
    s.over ||
    !o ||
    !alive(o) ||
    s.phase !== 'player' ||
    !((s.kit.tools.spray | 0) > 0) ||
    !o.wounds.some((w) => w.bl > 0 && !w.cl)
  )
    return false;
  const was = bleedRate(o),
    k = SPRAY.left - (SPRAY.skill * (o.sk.med | 0)) / 100;
  let n = 0;
  for (const w of o.wounds)
    if (w.bl > 0 && !w.cl) {
      w.cl = 1; // powder is in it: more spray does nothing more, a bandage finishes it
      w.bl *= k;
      if (w.bl < SPRAY.shut) w.bl = 0;
      n++;
    }
  if (--s.kit.tools.spray <= 0) delete s.kit.tools.spray;
  const now = bleedRate(o);
  radio(
    g,
    'YOU', 'Sprayed ' + (n > 1 ? n + ' wounds' : 'the wound') + '.' + (now <= 0 ? ' The bleeding has stopped.' : now < was * 0.5 ? ' The bleeding has slowed a lot.' : ' The bleeding has slowed a little.') + (s.kit.tools.spray ? '' : ' The can is empty.'),
  );
  return true;
}
// for the life bar: the share of what he can lose that he still has (blood, or his head or chest if either is worse), what he bleeds, and how long that leaves
function lifeInfo(g) {
  const o = op(g);
  if (!o) return null;
  if (!o.ph) return { frac: Math.max(0, (o.hp | 0) / 3), bl: 0, secs: null };
  const bl = bleedRate(o),
    blood = Math.max(0, (o.blood - OPB.dieL) / (OPB.L - OPB.dieL));
  return {
    frac: alive(o) ? Math.min(blood, o.ph.head / 100, o.ph.torso / 100) : 0,
    blood,
    bl,
    secs: bl > 0 ? Math.max(0, (o.blood - OPB.dieL) / bl) : null,
    wounds: o.wounds.filter((w) => w.bl > 0).length,
  };
}

// =============================== WHAT USE WOULD DO HERE =================================
// One answer for the page: the thing in reach, what USE does to it, the tool and skill behind it, the chance where there is one, how far it is heard.
// EVERYTHING IN THE YARD THAT USE CAN ACT ON, for the page to outline and name: places to search that still hold something (or have not been
// searched), the truly dead, vehicles, and traps of his own. Each comes with the bodies that make it up.
function usables(g) {
  const s = g.s,
    out = [];
  if (!s.yard) return out;
  for (const e of s.ents) {
    if (e.b == null) continue;
    if (e.t === 'cache' || e.t === 'car' || e.t === 'zdead') {
      if (e.t === 'cache' ? e.st !== ST.OK : e.t === 'zdead' ? e.st !== ST.DOWN : !e.items) continue;
      const bodies = [e.b],
        top = e.t === 'car' ? s.ents[e.id + 1] : null;
      if (top && top.t === 'cartop') bodies.push(top.b);
      if (e.door !== undefined && shut(g, e)) bodies.push(e.door);
      out.push({
        id: e.id,
        name: placeName(e),
        bodies,
        dead: e.t === 'zdead' ? 1 : 0,
        done: e.seen && !boxItems(e).length && !(e.hid || []).length ? 1 : 0,
      }); // done: searched right through and emptied
    } else if (e.t === 'trap' && (e.st === ST.OK || (e.sprung && e.st === ST.DOWN)))
      out.push({ id: e.id, name: TRAP[e.k].n + (e.sprung ? ', shut' : ''), bodies: e.parts || [e.b] });
    else if (e.t === 'hide' && !e.folded && !(s.hide && s.hide.worn && s.hide.id === e.id))
      out.push({ id: e.id, name: HIDEK[e.k].n, bodies: e.parts }); // (version 109) a place to hide (hide.js)
    else if (e.t === 'rig' && e.st === ST.OK) out.push({ id: e.id, name: RIGC[e.k].n, bodies: [e.b] }); // where a rig's rope is made fast (rigs.js)
  }
  for (const W of s.walls || []) {
    // a brick wall with enough still standing to put his hands on: outlined by its two bottom corners and the ends of its highest standing course
    if (!wallUp(g, W)) continue;
    if (W.slab >= 0) {
      out.push({ id: g.w.I[W.slab * NI + IO.OW], name: 'Brick wall', bodies: [W.slab] });
      continue;
    }
    const up = wallStanding(g, W),
      F = g.w.F;
    let top = up[0];
    for (const b of up) if (F[b * S + O.PY] > F[top * S + O.PY]) top = b;
    let l = top,
      r = top;
    for (const b of up)
      if (Math.abs(F[b * S + O.PY] - F[top * S + O.PY]) < 0.01) {
        const along = (c) => wallOf(W, F[c * S + O.PX], F[c * S + O.PZ])[0];
        if (along(b) < along(l)) l = b;
        if (along(b) > along(r)) r = b;
      }
    out.push({
      id: g.w.I[W.bs[0] * NI + IO.OW],
      name: 'Brick wall',
      bodies: [W.bs[0], W.bs[W.n - 1], l, r].filter((b) => g.w.I[b * NI + IO.FL] & FL.F_ACTIVE),
    });
  }
  return out;
}
// TREATING HIMSELF (version 90): the spray if a wound has not had it, else a bandage, else medicine for a bite or a hurt. It has its own button
// while there is something to treat; USE goes to what is in reach first and only treats him when nothing is.
// how fast he bleeds, said plainly for the card (version 105)
function bleedWords(bl, secs) {
  const m = Math.floor(secs / 60);
  return (
    (bl * 60 > 0.5 ? 'Losing blood fast.' : bl * 60 > 0.15 ? 'Losing blood.' : 'A slow bleed.') +
    (secs < 3600 ? ' ' + (m < 1 ? 'Under a minute' : 'About ' + m + (m > 1 ? ' minutes' : ' minute')) + ' before he bleeds out.' : '')
  );
}
function healInfo(g) {
  const s = g.s,
    o = op(g);
  if (!s.yard || !o || !alive(o) || s.busy) return null;
  const bl = o.wounds ? bleedRate(o) : 0;
  if (bl > 0) {
    const L = lifeInfo(g),
      sp = s.kit.tools.spray | 0,
      bd = s.kit.tools.bandage | 0,
      rate = bleedWords(bl, L.secs);
    if (sp > 0 && o.wounds.some((w) => w.bl > 0 && !w.cl))
      return {
        cmd: ['H'],
        name: 'Bleeding from ' + (L.wounds > 1 ? L.wounds + ' wounds' : 'a wound'),
        act: 'SPRAY',
        tool: 'Clotting spray, ' + sp + (sp > 1 ? ' cans left.' : ' can left.'),
        skill: 'Medicine ' + o.sk.med,
        note: rate,
        noise: null,
      };
    if (bd > 0)
      return {
        verb: VERB.BAND,
        name: 'Bleeding from ' + (L.wounds > 1 ? L.wounds + ' wounds' : 'a wound'),
        act: 'BANDAGE',
        p: Math.round((0.5 + (o.sk.med | 0) / 200) * 100),
        tool: 'Binds the worst wound. ' + bd + (bd > 1 ? ' bandages left.' : ' bandage left.'),
        skill: 'Medicine ' + o.sk.med,
        note: rate,
        noise: null,
      };
  }
  if (s.loot.med > 0 && (o.sick >= 0 || o.hp < 3))
    return {
      verb: VERB.MED,
      name: o.sick >= 0 ? 'The bite is infected' : 'Hurt',
      act: 'MEDICINE',
      tool: s.loot.med + (s.loot.med > 1 ? ' doses of medicine left.' : ' dose of medicine left.'),
      skill: '',
      note: o.sick >= 0 ? 'Clears the infection.' : 'Patches up his wounds.',
      noise: null,
    };
  return null;
}
// (version 160) EVERYTHING IN REACH: useList gives each thing USE could do where he stands, first the one USE does by itself (as useInfo always has),
// then the rest. The NEXT button steps through them (useAll).
function useList(g) {
  const L = [],
    add = (u) => u && L.push(u);
  const s = g.s,
    o = op(g);
  if (!s.yard || !o || !alive(o)) return L;
  if (s.busy) return [{ busy: 1, name: s.busy.txt, left: Math.ceil(s.busy.n / 60), frac: 1 - s.busy.n / s.busy.n0 }];
  if (s.drive) return [jeepUse(g)].filter(Boolean); // (version 103) in the jeep: getting out is all USE does
  if (s.hide) return [hideUse(g)].filter(Boolean); // (version 109) hidden: getting out, or the box off, is all USE does
  const prone = o.stance === STANCE.PRONE;
  const rg = rigNear(g);
  if (rg) add(rigUse(g, rg)); // a rope to cut (rigs.js)
  const pin = liftT(g);
  if (pin) {
    const c = liftChance(g);
    add({
      eid: pin.id,
      verb: prone ? null : VERB.LIFT,
      name: 'Crate under a shelf',
      act: 'LIFT',
      p: c ? c.p : null,
      tool: 'With his bare hands.',
      skill: 'Brawn ' + o.sk.brawn,
      note: 'The shelf is heavy' + (!c ? '.' : c.p < 50 ? ' and he may not manage it.' : ', but he can shift it.'), // (version 145) no chance yet while he walks (pry-lift.js chanceKey)
      noise: LIFT.noise,
      why: prone ? 'He has to get up first.' : '',
    });
  }
  const lat = pryT(g);
  if (lat) {
    const has = s.kit.tools.crowbar > 0,
      c = has ? pryChance(g) : null;
    add({
      eid: lat.id,
      verb: has && !prone ? VERB.PRY : null,
      name: placeName(lat),
      act: 'PRY',
      p: c ? c.p : null,
      tool: has ? 'With the crowbar. It is good for ' + s.kit.tools.crowbar + ' more.' : 'It needs a crowbar.',
      lack: !has,
      skill: 'Brawn ' + o.sk.brawn + ' · Mechanics ' + o.sk.mech,
      note: !c ? 'It is locked shut.' : c.tip >= c.latch ? 'He is strong enough to force it.' : 'The latch is stiff. It may take a few tries.',
      noise: PRY.noiseOk,
      why: !has ? 'Find a crowbar first.' : prone ? 'He has to get up first.' : '',
    });
  }
  const hu = hideUse(g),
    cn = hu ? cacheNear(g) : null;
  const huFirst = hu && !(cn && entD(g, cn) < entD(g, s.ents[hu.eid]));
  if (huFirst) add(hu); // (version 109) before a door to hide behind, or by a carton (hide.js). (version 157) Unless something to search is nearer
  // (version 157) a wall's charge or shove comes after everything else in reach (below): inside a building the walls are always in reach, and they took USE from
  // the cans, drums and bodies in there
  const gl = opNear(g, ['cache'], 1.8, (e) => e.st === ST.OK && glazed(g, e));
  if (gl)
    add({
      eid: gl.id,
      verb: null,
      name: placeName(gl),
      act: 'BREAK THE GLASS',
      tool: 'Shove it, throw something at it or shoot it.',
      skill: '',
      note: 'The glass is in the way.',
      noise: GLASS.noise,
      why: 'Break the glass first.',
    });
  const jp = jeepUse(g);
  add(jp);
  if (jp && jp.cmd && jp.cmd[0] === 'G') add(jeepUse(g, 1)); // (version 160) or get in without pouring // (version 103) beside the jeep: get in, or pour petrol in
  const c = cacheNear(g),
    tr = trapNear(g),
    trapU = () => ({
      eid: tr.id,
      cmd: ['U'],
      name: TRAP[tr.k].n + (tr.sprung ? ', sprung' : ', set'),
      act: 'LIFT IT',
      tool: 'Takes ' + pickSecs(tr) + ' seconds and goes back in the pack.',
      skill: '',
      note: tr.hits
        ? (tr.k === 'spikes' ? 'Stepped on ' : 'Caught ') + (tr.hits > 1 ? tr.hits + ' times.' : 'once.')
        : tr.peak
          ? 'Something hit it.'
          : 'Nothing has touched it.',
      noise: 0,
    });
  if (tr && !c) add(trapU());
  if (c) {
    const n = (c.hid || []).length,
      seen = !!c.seen;
    add({
      eid: c.id,
      verb: VERB.SEARCH,
      name: placeName(c) + (c.t === 'zdead' && c.life && seen ? ', once ' + LIFEN[c.life] : ''),
      act: seen ? 'SEARCH AGAIN' : 'SEARCH',
      p: seen && !n ? null : Math.round(scavChance(o, c) * 100),
      tool: '',
      skill: 'Scavenging ' + o.sk.scav,
      note: !seen
        ? 'Not searched yet.'
        : (boxItems(c).length ? boxItems(c).length + (boxItems(c).length > 1 ? ' things' : ' thing') + ' in it.' : 'Nothing left in it.') +
          (n ? ' There may be more.' : ''),
      noise: PACK.searchNoise,
      study: !!studyT(g),
    });
  }
  if (tr && c) add(trapU());
  if (hu && !huFirst) add(hu);
  add(bellUse(g)); // (version 185) the barn's bell (places.js)
  add(chargeInfo(g));
  add(shoveInfo(g));
  return L;
}
// every action in reach: useList as it stands, then what each other thing in reach offers when it is the one picked. Each has a key (what it does, to what),
// which the page holds on to while the player steps through them
function useAll(g) {
  const s = g.s,
    o = op(g);
  if (!s.yard || !o || !alive(o)) return [];
  const out = [],
    seen = {},
    put = (u) => {
      if (!u || u.busy) return;
      u.key = u.act + '|' + (u.eid == null ? '' : u.eid) + '|' + (u.cmd ? u.cmd[0] : u.verb);
      if (!seen[u.key]) {
        seen[u.key] = 1;
        out.push(u);
      }
    };
  const L0 = useList(g);
  if (L0.length === 1 && L0[0].busy) return L0;
  L0.forEach(put);
  if (s.drive || s.hide) return out;
  const x = px(g, o.b),
    z = pz(g, o.b),
    T0 = s.useT;
  const near = s.ents
    .filter((e) => (e.t === 'cache' || e.t === 'zdead' || e.t === 'hide' || e.t === 'trap') && e.b != null && Math.hypot(px(g, e.b) - x, pz(g, e.b) - z) < 2.6)
    .sort((a, b) => entD(g, a) - entD(g, b));
  for (const e of near) {
    s.useT = e.id;
    try {
      for (const u of useList(g)) if (u.eid === e.id) put(u);
    } finally {
      s.useT = T0;
    }
  }
  const wall = (u) => (u.cmd && (u.cmd[0] === 'E' || u.cmd[0] === 'V') ? 1 : 0);
  return out.slice(0, 1).concat(out.slice(1).sort((a, b) => wall(a) - wall(b))); // a wall's charge and shove after the things in reach, as in useList
}
function useInfo(g) {
  const o = op(g);
  if (!g.s.yard || !o || !alive(o)) return null;
  const L = useList(g);
  return L.length ? L[0] : healInfo(g); // nothing in reach: USE treats him, if he needs it. (version 132) The box goes on from the kit, not from USE
}
