// game.js, part: kits, looting, containers and the inventory. The parts are joined in the order src/sources.json lists and share one scope.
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
      (e.st === ST.DOWN || e.st === ST.STUN || e.st === ST.HELD) && kitHas(e) && g.w.I[e.b * NI + IO.FL] & FL.F_ACTIVE,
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
    'ROOK', (got.length ? 'Took ' + got.join(', ') + '.' : 'Nothing I can carry.') + (left.length ? ' No room for the ' + left.join(', ') + '.' : '') + (o.load >= PACK.cap ? ' My pack is full.' : o.load > PACK.free ? ' My pack is heavy. It slows me down.' : ''),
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
          : it.k === 'mat'
            ? MATN[it.m]
            : it.k === 'book'
              ? BOOKN[it.b]
              : it.k === 'trap'
                ? TRAP[it.t].n
                : it.k === 'cbox'
                  ? 'Large carton, folded'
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
  for (const m of Object.keys(MATN)) if (k.mats && k.mats[m] > 0) L.push({ k: 'mat', m, n: k.mats[m] });
  for (const b of Object.keys(BOOKN)) if (k.books && k.books[b] > 0) L.push({ k: 'book', b, n: k.books[b] });
  for (const t of Object.keys(TRAP)) if (k.traps && k.traps[t] > 0) L.push({ k: 'trap', t, n: k.traps[t] });
  for (const e of boxesCarried(g)) L.push({ k: 'cbox', id: e.id, eq: e.eq ? 1 : 0, wear: e.wear || 0, n: 1 }); // (version 132) the folded cartons he has packed
  return L;
}
function openBox(g) {
  const s = g.s,
    o = op(g);
  if (s.open == null || s.over || s.res || s.phase !== 'player' || !o || !alive(o)) return null;
  const c = s.ents[s.open];
  if (!c || (c.t === 'car' || c.t === 'jeep' ? sideDist(g, o, c) > 1.4 || g.s.drive : Math.hypot(px(g, c.b) - px(g, o.b), pz(g, c.b) - pz(g, o.b)) > 2.2)) return null;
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
  } else if (it.k === 'mat' || it.k === 'book' || it.k === 'trap') {
    const B = it.k === 'mat' ? k.mats : it.k === 'book' ? k.books : k.traps,
      id = it.k === 'mat' ? it.m : it.k === 'book' ? it.b : it.t;
    B[id] = (B[id] | 0) + it.n;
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
  if (!it || it.k === 'cbox') return false; // (version 132) the folded box stays with him
  const k = s.kit,
    L = boxItems(c);
  const add = (x) => {
    const m = L.find((y) => y.k === x.k && y.k !== 'wpn' && y.k !== 'tool' && y.a === x.a && y.t === x.t && y.m === x.m && y.b === x.b);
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
  } else if (it.k === 'mat' || it.k === 'book' || it.k === 'trap') {
    const B = it.k === 'mat' ? k.mats : it.k === 'book' ? k.books : k.traps,
      id = it.k === 'mat' ? it.m : it.k === 'book' ? it.b : it.t;
    delete B[id];
    add(Object.assign({}, it));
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
  if (!kitOk(g) || !(slot === 0 || slot === 1 || (slot === 2 && s.kit.ready.length > 2)) || !(pi >= 0 && pi < s.kit.pack.length) || s.ap < 1) return false;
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
    if (!(i === 0 || i === 1 || i === 2) || !s.kit.ready[i]) return false;
    s.kit.ready[i] = null;
  } else {
    if (!(i >= 0 && i < s.kit.pack.length)) return false;
    s.kit.pack.splice(i, 1);
    o.load--;
  }
  return true;
}
