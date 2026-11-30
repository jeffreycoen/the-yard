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
};
Object.assign(TOOL, {
  hammer: { n: 'Hammer', dur: 30, unit: 'jobs left' },
  pliers: { n: 'Pliers', dur: 30, unit: 'jobs left' },
});
const BOOKN = {
  shop: 'Workshop manual',
  aid: 'First aid leaflet',
  trap: "Trapper's notebook",
};
const TRAPN = { wire: 'Tripwire', spikes: 'Spiked board', rattle: 'Can rattle' };
// a table row: [kind, which, weight, least, most]
const PLACE = {
  bench: {
    n: 'Workbench',
    picks: [4, 5],
    rows: [
      ['tool', 'hammer', 5],
      ['tool', 'pliers', 3],
      ['mat', 'nails', 5, 8, 16],
      ['mat', 'tape', 3, 1, 2],
      ['mat', 'wire', 4, 1, 3],
      ['mat', 'scrap', 2, 1, 2],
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
      ['mat', 'cord', 3, 1, 2],
      ['book', 'aid', 2],
      ['book', 'trap', 2],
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
      ['good', 'fuel', 6, 1, 2],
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
      ['tool', 'pliers', 2],
      ['good', 'food', 2, 1, 1],
      ['ammo', 'a45', 2, 3, 7],
      ['mat', 'tape', 2, 1, 1],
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
      ['good', 'med', 1, 1, 1],
    ],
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
      ['book', 'trap', 2],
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
};
const SCAVC = { hid: 0.35, base: 0.25, per: 0.0075, again: 0.5 }; // the share tucked away; the chance a search turns one up is base + per x Scavenging; each further search of the same place is worth half the one before
function lootThing(row, rk) {
  const [kind, id, , lo, hi] = row,
    n = lo == null ? 1 : lo + rk.int(hi - lo + 1);
  return kind === 'tool'
    ? { k: 'tool', t: id, u: Math.max(3, Math.round(TOOL[id].dur * (0.4 + 0.6 * rk.f()))), n: 1 }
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
  const o = op(g);
  let best = null,
    bd = 1.0;
  for (const e of g.s.ents) {
    if (e.t !== 'car' || !e.items) continue;
    const d = sideDist(g, o, e);
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  return best;
}
// THE YARD'S EXTRA PLACES (version 81): a workbench, duffel bags, a pallet, oil drums and a bin, set down from their own seeded stream after
// everything else, and the cars and the van made searchable. The dead get what they carried in life.
const YX = { bench: 1, duffel: 2, pallet: 1, drum: 2, bin: 1 };
const YXB = {
  bench: { hx: 0.7, hy: 0.45, hz: 0.3, kg: 0 },
  duffel: { hx: 0.34, hy: 0.14, hz: 0.16, kg: 8 },
  pallet: { hx: 0.6, hy: 0.09, hz: 0.5, kg: 0 },
  drum: { hx: 0.29, hy: 0.44, hz: 0.29, kg: 0 },
  bin: { hx: 0.3, hy: 0.45, hz: 0.3, kg: 0 },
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
    if (e.b == null || e.t === 'op' || e.t === 'wallb' || e.t === 'glass' || e.t === 'cartop') continue;
    w.inertia(e.b);
    const q = e.b * S,
      r = q + O.R0,
      F = w.F,
      ax = Math.abs(F[r]) * F[q + O.HX] + Math.abs(F[r + 2]) * F[q + O.HZ],
      az = Math.abs(F[r + 6]) * F[q + O.HX] + Math.abs(F[r + 8]) * F[q + O.HZ];
    occ.push([F[q + O.PX] - ax, F[q + O.PZ] - az, F[q + O.PX] + ax, F[q + O.PZ] + az]);
  }
  for (const z of L.z) occ.push([z[0] - 1, z[1] - 1, z[0] + 1, z[1] + 1]);
  occ.push([L.bw[0] - 1, L.bw[1] - 0.4, L.bw[0] + 1, L.bw[1] + 0.4]);
  occ.push([M.start[0] - 1.5, M.start[1] - 1.5, M.start[0] + 1.5, M.start[1] + 1.5]);
  const spot = (hx, hz, gap) => {
    for (let k = 0; k < 400; k++) {
      const x = Math.round(rk.range(-R + 1.2, R - 1.2) * 100) / 100,
        z = Math.round(rk.range(-R + 1.2, R - 1.2) * 100) / 100;
      if (M.nav[cellOf(x, z)]) continue;
      if (occ.some((o) => x + hx + gap > o[0] && x - hx - gap < o[2] && z + hz + gap > o[1] && z - hz - gap < o[3]))
        continue;
      occ.push([x - hx, z - hz, x + hx, z + hz]);
      return [x, z];
    }
    return null;
  };
  for (const kind of ['bench', 'duffel', 'pallet', 'drum', 'bin'])
    for (let i = 0; i < YX[kind]; i++) {
      const B = YXB[kind],
        p = spot(B.hx, B.hz, 0.9);
      if (!p) continue;
      const b = w.addBox(p[0], B.hy, p[1], B.hx, B.hy, B.hz, B.kg, { kind: K.CACHE, friction: 0.7, restitution: 0 });
      const c = ent({ t: 'cache', b, st: ST.OK, look: kind, nm: PLACE[kind].n, bench: kind === 'bench' ? 1 : 0 });
      lootFill(c, kind, rk);
    }
  for (const e of s.ents)
    if (e.t === 'car') {
      e.nm = e.van ? 'Van' : 'Car';
      lootFill(e, e.van ? 'van' : 'car', rk);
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
  s.know = { rcp: { bandage: 1, grip: 1, spikes: 1 }, read: {}, dead: 0 };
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
    txt: 'Beaten straight on the bench. Loud.',
    from: 'shop',
  },
  spikes: {
    n: 'Spiked board',
    need: { plank: 1, nails: 8 },
    tool: 'hammer',
    sk: 'mech',
    secs: 12,
    noise: 12,
    gives: 'A spiked board to lay down',
    txt: 'Eight nails driven through a plank, points up. Loud to make.',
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
  if (R.tool && !((s.kit.tools[R.tool] | 0) > 0)) out.push('a ' + TOOL[R.tool].n.toLowerCase());
  if (R.bench && !benchNear(g)) out.push('the workbench');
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
  if (id === 'bandage') k.tools.bandage = (k.tools.bandage | 0) + 2;
  else if (id === 'dressing') k.tools.bandage = (k.tools.bandage | 0) + 3;
  else if (id === 'grip') {
    const wp = wornHand(s),
      W = WPN[wp.id],
      add = Math.max(1, Math.round((W.dur | 0) * (0.25 + 0.25 * ((o.sk.mech | 0) / 100))));
    wp.dur = Math.min(W.dur | 0, wp.dur + add);
    return radio(g, 'YOU', 'Taped the ' + W.n.toLowerCase() + '. ' + wp.dur + ' of ' + W.dur + ' swings in it.');
  } else if (id === 'fixbar') k.tools.crowbar = Math.min(TOOL.crowbar.dur, k.tools.crowbar + 8);
  else if (R.trap) {
    const t = R.cord ? 'cordwire' : R.trap;
    k.traps[t] = (k.traps[t] | 0) + 1;
  }
  radio(g, 'YOU', 'Made: ' + R.gives.toLowerCase() + '.');
}

// =============================== WHAT HE KNOWS =================================
// Recipes he does not know are learned by reading what he finds, and by taking one of the dead apart with a blade. Reading and cutting take time, standing
// still, like any other work. What is learned stays for this yard. (How this part works is my reading of "research".)
const BOOK = {
  shop: {
    secs: 20,
    rcp: ['fixbar'],
    sk: ['mech', 5],
    txt: 'Straightening bent steel, and a steadier hand with tools.',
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
    'YOU',
    'Read it. Now I can make: ' +
      B.rcp.map((r) => RCP[r].n.toLowerCase()).join(', ') +
      '.' +
      (B.sk ? ' ' + SKW[B.sk[0]] + ' ' + o.sk[B.sk[0]] + '.' : ''),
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
      'YOU',
      'Cut it open. I can see what it takes to finish one now: the damage left to do shows beside the nearest.',
    );
  else {
    o.sk.med = Math.min(100, (o.sk.med | 0) + 10);
    radio(
      g,
      'YOU',
      'A second one, slower. Nothing in it works but the brain and the muscle. Medicine ' + o.sk.med + '.',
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
    if (o && alive(o)) radio(g, 'YOU', 'Stopped: ' + j.txt.toLowerCase() + '. Nothing used.');
    return;
  }
  const R = j.k === 'craft' ? RCP[j.id] : j.k === 'set' ? TRAP[j.id] : j.k === 'study' ? STUDY : null;
  if (R && R.noise && j.n % 60 === 30) noise(g, j.x, j.z, R.noise, 'work');
  if (--j.n > 0) return;
  s.busy = null;
  if (j.k === 'craft') craftDone(g, j.id);
  else if (j.k === 'read') readDone(g, j.id);
  else if (j.k === 'study') studyDone(g, j.c);
  else if (j.k === 'set') trapSet(g, j);
}

// =============================== TRAPS =================================
// A trap is real bodies set down in the yard. Nothing about it is a zone: a zombie's legs meet the wire or the board as they meet anything else,
// and what happens next is the solver's.
// THE TRIPWIRE: two stakes driven into the ground 2.4 m apart and a line between them at shin height. The line is a solid body, so a shin that
// reaches it is stopped there while the rest of the zombie carries on. The push the solver puts on the line is measured each step; when it passes
// what the stakes hold (set by his Brawn: how hard he drove them) or what the line itself holds, the trap is torn out and lies loose.
// THE SPIKED BOARD: a plank on the ground with eight 6 cm nails up through it. A part of a zombie pressing down on it with more force than a shoe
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
  spikes: { n: 'Spiked board', secs: 2, hx: 0.45, hy: 0.012, hz: 0.07, kg: 2.5, sole: 300, nail: 0.06 },
  rattle: { n: 'Can rattle', secs: 6, noise: 10, every: 90, per: 2.5, calm: 2, max: 18, need: 'hammer or brick' },
};
const TRAPV = Object.keys(TRAP);
BLOW.nail = { n: 'nail', ty: 'blade', m: 1, v: 1, len: 0.06, w: 0.004, t: 0.004, tip: 0.01, e0: 0, cols: 1 }; // m and v are stand-ins: the blow is given the work done (see trapTouch)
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
function trapLacks(g, id) {
  const s = g.s,
    T = TRAP[id],
    out = [];
  if (!(s.kit.traps[id] > 0)) return ['none carried'];
  if (T.need && !canDrive(s)) out.push('a hammer or a brick to drive the stake');
  const p = trapSpot(g, id),
    R = YARD / 2 - 0.4;
  const pts =
    id === 'spikes' || id === 'rattle'
      ? [[p.x, p.z]]
      : [
          [p.x - p.fz * T.span, p.z + p.fx * T.span],
          [p.x + p.fz * T.span, p.z - p.fx * T.span],
        ];
  if (pts.some((q) => Math.abs(q[0]) > R || Math.abs(q[1]) > R || g.M.nav[cellOf(q[0], q[1])]))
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
  if (!(k.traps[id] > 0)) return;
  if (--k.traps[id] <= 0) delete k.traps[id];
  if (T.need && (k.tools.hammer | 0) > 0 && --k.tools.hammer <= 0) delete k.tools.hammer;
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
      q: yawQ(-p.fz, p.fx),
    });
    own(b, ent({ t: 'trap', k: id, b, st: ST.OK, hits: 0 }));
    radio(g, 'YOU', 'Board down, points up.');
  } else if (id === 'rattle') {
    const b = w.addBox(p.x, 0.5, p.z, 0.02, 0.5, 0.02, 0, { kind: K.CRATE, friction: 0.6 });
    own(b, ent({ t: 'trap', k: id, b, st: ST.OK, at: s.steps | 0 }));
    radio(g, 'YOU', 'Rattle up. It sounds when the wind moves it.');
  } else {
    const ax = -p.fz,
      az = p.fx,
      hold = T.hold * (0.6 + (0.4 * (o.sk.brawn | 0)) / 100),
      e = ent({ t: 'trap', k: id, st: ST.OK, hold: Math.round(Math.min(hold, T.line)), peak: 0, parts: [], win: [] });
    for (const sg of [-1, 1]) {
      const b = w.addBox(p.x + ax * T.span * sg, 0.15, p.z + az * T.span * sg, 0.02, 0.15, 0.02, 0, {
        kind: K.CRATE,
        friction: 0.6,
      });
      own(b, e);
      e.parts.push(b);
    }
    const b = w.addBox(p.x, T.y, p.z, T.span, 0.008, 0.008, 0, {
      kind: K.CRATE,
      friction: 0.5,
      restitution: 0,
      q: yawQ(ax, az),
    });
    own(b, e);
    e.b = b;
    e.parts.push(b);
    radio(g, 'YOU', 'Wire set at shin height. It holds about ' + e.hold + ' N.');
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
      e.hits++;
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
function trapStep(g) {
  const s = g.s,
    w = g.w;
  if (!s.traps) {
    if (!s.ents.some((e) => e.t === 'trap')) return;
    s.traps = 1;
  }
  for (const e of s.ents) {
    if (e.t !== 'trap' || e.st !== ST.OK) continue;
    if (e.tear) {
      e.st = ST.DOWN;
      for (const b of e.parts) w.remove(b);
      noise(g, px(g, e.b), pz(g, e.b), 6, 'impact');
      radio(g, 'YOU', 'The tripwire tore out at ' + e.peak + ' N.');
    } else if (e.k === 'rattle' && ((s.steps | 0) - e.at) % TRAP.rattle.every === 0) {
      const wd = windAt(g),
        v = wd ? Math.hypot(wd[0], wd[1]) : 0;
      if (v >= TRAP.rattle.calm)
        noise(g, px(g, e.b), pz(g, e.b), Math.min(TRAP.rattle.max, v * TRAP.rattle.per), 'rattle');
    }
  }
}

// =============================== WHAT USE WOULD DO HERE =================================
// One answer for the page: the thing in reach, what USE does to it, the tool and skill behind it, the chance where there is one, how far it is heard.
function useInfo(g) {
  const s = g.s,
    o = op(g);
  if (!s.yard || !o || !alive(o)) return null;
  if (s.busy) return { busy: 1, name: s.busy.txt, left: Math.ceil(s.busy.n / 60), frac: 1 - s.busy.n / s.busy.n0 };
  const prone = o.stance === STANCE.PRONE;
  const pin = liftT(g);
  if (pin) {
    const c = liftChance(g);
    return {
      verb: prone ? null : VERB.LIFT,
      name: 'Crate under a shelf',
      act: 'LIFT',
      p: c.p,
      tool: 'Bare hands',
      skill: 'Brawn ' + o.sk.brawn,
      note: c.f + ' N under ' + c.kg + ' kg',
      noise: LIFT.noise,
      why: prone ? 'Not while prone' : '',
    };
  }
  const lat = pryT(g);
  if (lat) {
    const has = s.kit.tools.crowbar > 0,
      c = has ? pryChance(g) : null;
    return {
      verb: has && !prone ? VERB.PRY : null,
      name: placeName(lat),
      act: 'PRY',
      p: c ? c.p : null,
      tool: 'Crowbar' + (has ? ' · ' + s.kit.tools.crowbar + ' pulls' : ''),
      lack: !has,
      skill: 'Brawn ' + o.sk.brawn + ' · Mechanics ' + o.sk.mech,
      note: c ? c.tip + ' N of ' + c.latch + ' at the tip' : 'Latched',
      noise: PRY.noiseOk,
      why: !has ? 'Needs a crowbar' : prone ? 'Not while prone' : '',
    };
  }
  const gl = opNear(g, ['cache'], 1.8, (e) => e.st === ST.OK && glazed(g, e));
  if (gl)
    return {
      verb: null,
      name: placeName(gl),
      act: 'BREAK THE GLASS',
      tool: 'A shove, a thrown thing or a round',
      skill: '',
      note: 'Glass holds ' + GLASS.hold + ' N',
      noise: GLASS.noise,
      why: 'Break the glass first',
    };
  const c = cacheNear(g);
  if (c) {
    const n = (c.hid || []).length,
      seen = !!c.seen;
    return {
      verb: VERB.SEARCH,
      name: placeName(c) + (c.t === 'zdead' && c.life && seen ? ', once ' + LIFEN[c.life] : ''),
      act: seen ? 'SEARCH AGAIN' : 'SEARCH',
      p: seen && !n ? null : Math.round(scavChance(o, c) * 100),
      tool: 'Bare hands',
      skill: 'Scavenging ' + o.sk.scav,
      note: seen ? boxItems(c).length + ' in sight' + (n ? '' : ', nothing hidden') : 'Not searched',
      noise: PACK.searchNoise,
      study: !!studyT(g),
    };
  }
  return null;
}
