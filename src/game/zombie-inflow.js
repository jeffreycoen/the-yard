// game.js, part: the dead wandering in from outside. The parts are joined in the order src/sources.json lists and share one scope.
// (version 106) ZOMBIES WANDERING IN (Jeff: "there should maybe be zombies wandering in. sometimes trickling in, rarely larger groups, and rarer still would be a
// horde"). While time runs in the yard, the dead come in from outside along the road, through the gaps where it crosses the north or the south wall. Mostly one
// or two at a time; now and then a group; very rarely a horde. Every choice (when, how many, which end, where they make for) comes from the game's seed and
// the time, so a replay brings the same ones at the same moments, and no draw is taken from the game's own stream. They come in unaware, walking in the
// scripted walk to a spot inside the yard (a group to one spot, a horde right through along the road toward the far gap), and stand there; from then on they
// are the same as the rest: hidden until he sees one, unaware until they see, hear or smell him, then hunting. All the numbers are my choices.
const ZIN = {
  on: 1,
  first: 90, // s of running time before the first ones come
  gap: 75, // s between arrivals on average (each wait drawn, never under ZIN.min)
  min: 12,
  trickle: [1, 2], // how many: mostly this
  group: [4, 6], // ZIN.pGroup of arrivals
  pGroup: 0.1,
  horde: [12, 16], // ZIN.pHorde of arrivals
  pHorde: 0.02,
  cap: 30, // never more than this many on their feet or crawling at once; an arrival is cut to fit
  out: 1.2, // m outside the wall the first row stands; rows and files 1.2 m apart
};
// a number in [0, 1) from the seed and a count: no draw from the game's own stream
function zinU(s, n) {
  let h = ((s.seed | 0) ^ Math.imul(n + 7919, 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  h = (h ^ (h >>> 15)) >>> 0;
  return h / 4294967296;
}
function zinWait(s, k) {
  return Math.max(ZIN.min, -Math.log(1 - zinU(s, k * 13 + 1)) * ZIN.gap) * 60;
}
// called as each slice of running time is handed out (liveGo): arrivals whose moment has come are brought in
function zInflow(g, steps) {
  const s = g.s,
    M = g.M;
  if (!ZIN.on || !s.yard || !M.road || !M.yard || s.over || s.peace || (s.town && (s.town.home || s.town.k === 'open'))) return; /* (version 176) none wander into his home */
  const t = (s.liveT2 = (s.liveT2 | 0) + steps);
  if (!s.zin) s.zin = { k: 0, next: ZIN.first * 60, n: 0 };
  const Z = s.zin;
  while (t >= Z.next) {
    Z.k++;
    zinArrive(g, Z.k);
    Z.next += zinWait(s, Z.k);
  }
}
function zinArrive(g, k) {
  const s = g.s,
    M = g.M,
    R = M.yard,
    rd = M.road,
    u = (i) => zinU(s, k * 13 + i);
  const r = u(2),
    kind = r < ZIN.pHorde ? 'horde' : r < ZIN.pHorde + ZIN.pGroup ? 'group' : 'trickle',
    span = ZIN[kind];
  let n = span[0] + Math.floor(u(3) * (span[1] - span[0] + 1));
  const up = zEnts(g).filter((e) => e.st !== ST.DOWN).length;
  n = Math.min(n, ZIN.cap - up);
  if (n <= 0) return;
  const o = op(g),
    far = o && pz(g, o.b) > 0 ? -1 : 1,
    sd = u(4) < 0.75 ? far : -far, // 1: in at the north gap, going south; -1: at the south gap, going north. Three times in four at the gap further from him
    files = Math.min(4, n),
    lane = Math.min(1.2, (2 * rd.hw - 1.6) / Math.max(1, files - 1));
  // where they make for: a free, reachable spot inside the yard (a horde: the far end of the road, so it passes right through)
  const sc = cellOf(rd.x, sd * (R - 1.5));
  let to = null;
  if (kind === 'horde') to = [rd.x, -sd * (R - 3)];
  else
    for (let i = 0; i < 40 && !to; i++) {
      const x = (u(10 + i) * 2 - 1) * (R - 3),
        z = (u(60 + i) * 2 - 1) * (R - 3),
        c = cellOf(x, z);
      if (!M.nav[c] && bfs(M, sc, c)) to = [x, z];
    }
  if (!to) to = [rd.x, 0];
  const yaw = sd > 0 ? C.fm.PI : 0;
  const made = [];
  for (let i = 0; i < n; i++) {
    const f = i % files,
      row = Math.floor(i / files),
      x = rd.x + (f - (files - 1) / 2) * lane + (u(200 + i) - 0.5) * 0.3,
      z = sd * (R + ZIN.out + row * 1.2 + (u(300 + i) - 0.5) * 0.3),
      e = spawnZ(g, x, z, yaw + (u(400 + i) - 0.5) * 0.4, 1);
    e.wander = [to[0] + (f - (files - 1) / 2) * 1.2, to[1] + sd * row * 1.2];
    e.wanderAt = (s.steps | 0) + Math.round((row * 2.0 + f * 0.5) * 60); /* rows set off 2 s apart, files half a second: a column, not a crush in the gap */
    e.inflow = kind;
    made.push(e);
  }
  for (const e of made) {
    const m = zOf(g, e);
    m.state.spawnDone = true;
    mechSync(g, m);
    if (!zwIdle(g, e, m)) zFreeze(g, e, true);
  } /* straight into the walk's standing stance: its body posed, not settled by the solver, so a horde arrives without a pause in the game */
  zinPockets(g, k, made, kind);
  Z_inN(s, n, kind);
}
// (version 114) WHAT THE ONES FROM OUTSIDE CARRY (Jeff: "zombies that wander in can carry different items"). Each was someone in life, drawn from ZINL (the
// yard's own kinds plus a driver and a scavenger, who come only from outside); its pockets are filled from that kind's table in craft.js, searched once it is
// dead like any other. In a crowd most were nobody you can tell, carrying a rag at most (ZINP: the share that carry anything), so a horde does not flood him.
// Every draw is from its own stream made from the seed and the arrival, never the game's. All numbers are my choices.
const ZINL = ['medic', 'guard', 'worker', 'cook', 'hunter', 'driver', 'driver', 'scav', 'scav'],
  ZINP = { trickle: 0.85, group: 0.5, horde: 0.25 };
function zinPockets(g, k, made, kind) {
  const s = g.s;
  made.forEach((e, i) => {
    const rk = new RNG(((s.seed | 0) ^ Math.imul(k * 64 + i + 1, 0x85ebca6b) ^ 0x5ca1ab1e) >>> 0);
    e.life = rk.f() < ZINP[kind] ? ZINL[rk.int(ZINL.length)] : 'nobody';
    e.items = [];
    e.hid = [];
    lootFill(e, 'z_' + e.life, rk);
  });
}
function Z_inN(s, n, kind) {
  s.zin.n += n;
  s.zin.last = { k: s.zin.k, n, kind, at: s.steps | 0 };
}
