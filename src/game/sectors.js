// game.js, part: THE WHOLE TOWN IN ONE WORLD (version 187). The parts are joined in the order src/sources.json lists and share one scope.
// Jeff 11:11 UTC 2026-12-02: "my thought was that the map would be contiguous"; 11:16: "whole town but listen: we only run physics in a known area around the
// player (unless otherwise influenced)". Until now each place of the town was its own world, loaded when he drove to it from a map screen. Now every place is
// built at the start into one world, end to end along the one road, the Yard at the south end; he walks or drives from one into the next with nothing loaded
// and nothing reset: what he breaks stays broken, who he kills stays dead, what he leaves lies where he left it.
// HOW. The game's rules for a place are all written about that place's middle (its walls 20 m either side, its layout, its route map). So the world keeps its
// middle at the place he is in: as he passes the middle of the road between two places, everything in the world is moved back by one place's length (SEC.P), all
// at once and alike, so nothing moves against anything else, and the game's sheet for the place (its map, its mission) is changed for the next one's.
// THE AREA. Physics runs for the bodies in a band across the town: the place he is in and SEC.pad metres past the middle of the road on either side. A body
// awake and moving out of that band takes the band with it (a round, a thrown thing, a rolling one, the jeep), up to SEC.out metres further, so what it
// reaches is there to be struck and wakes as anything struck does. Everything else lies asleep as it was left, costing nothing, and is still drawn.
// THE DEAD of other places stand held as they were (as all the dead that have not noticed him already are) until he comes into their place, or until
// something reaches them: a sound they can hear, a round, a blast, a body against them. Then they are his to deal with wherever he goes.
// All the numbers are my choices.
const SEC = {
  P: 48, // m from one place's middle to the next: the 40 m place and 8 m of walled road between its wall and the next place's
  pad: 9, // the band of physics reaches this far past the middle of the road to the next place: 5 m inside the next place's wall
  out: 40, // and this much further at most, after a body that is awake and leaving it
  cap: 9000, // bodies and joints the one world has room for (seven places come to about 5,500 and 5,800)
  jcap: 14000,
  far: 32, // one of the dead that is after him is held where it is once it is this far from him along the road, and let go again within SEC.near
  near: 28,
  gw: 2.2, // (version 188) half the width of the gap in a side wall to the place east or west, and of the lane between
  hys: 1.5, // he is in the next place once he is this far past the middle of the road between them, so standing on the line does not flick back and forth
};
// what of the game's sheet belongs to one place, and is changed as he goes from one into the next
const SECK = ['mission', 'goal', 'chemLocker', 'surgKit', 'bell', 'bellT', 'zin', 'liveT2', 'nearDead', 'zIdx', 'rigs'];
function secSeed(seed, j) {
  return (seed + Math.imul(j, 7919)) >>> 0 || 1;
}
function secTake(s) {
  const st = {};
  for (const k of SECK) if (s[k] !== undefined) st[k] = s[k];
  return st;
}
function secPut(s, st) {
  for (const k of SECK) {
    if (st[k] !== undefined) s[k] = st[k];
    else delete s[k];
  }
}
// MOVING THE WORLD by dz along the road: every body of the yard's world and of the dead's, and every place the game has written down for later
function secShift(g, dz, dx) {
  const s = g.s,
    zw = s.zw;
  dx = dx || 0;
  if (!dz && !dx) return;
  g.w.shiftZ(dz, dx);
  if (zw) {
    mscale(1);
    const d = dz / MS,
      e2 = dx / MS,
      sh = (p) => {
        if (p && typeof p.z === 'number') (p.z += d), (p.x += e2);
      };
    for (const b of zw.bodies) (b.pos.z += d), (b.pos.x += e2);
    for (const m of zw.mechs || []) {
      const st = m.state || {};
      sh(st.pelvis);
      sh(st.centre);
      sh(st.from);
      sh(st.comRef);
      sh(st.swingTgt);
      if (st.prints) (sh(st.prints.L), sh(st.prints.R));
      if (st.poise) sh(st.poise.gTgt);
      sh(m.mslTarget);
      if (m._zwA) secDeep(m._zwA, d, 0, e2);
    }
    zw.warm.clear();
    mscale(0);
  }
  s.org = (s.org || 0) - dz; // how far north of the Yard's middle the world's middle now lies
  s.orgX = (s.orgX || 0) - dx; // and how far east of it
  for (const Wd of s.stones || []) (Wd.z += dz), (Wd.x += dx);
  for (const W of s.walls || []) if (typeof W.z === 'number') (W.z += dz), (W.x += dx);
  for (const q of s.noise || []) (q[1] += dz), (q[0] += dx);
  for (const q of s.scent || []) (q[1] += dz), (q[0] += dx);
  for (const q of s.fires || []) (q[1] += dz), (q[0] += dx);
  for (const q of s.pools || []) (q.z += dz), (q.x += dx);
  for (const q of s.fx || []) if (q && q.p) (q.p[2] += dz), (q.p[0] += dx);
  s.walk = null; // a walk to a tapped spot ends at the line
  for (const e of s.ents) {
    if (e.t !== 'zdead' || e.zfar) continue; // those held in other places keep what they have, written about their own place's middle
    secNotes(e, dx, dz);
    if (Array.isArray(e.wp)) (e.wp[1] += dz), (e.wp[3] += dz), (e.wp[0] += dx), (e.wp[2] += dx);
  }
}
// the spots one of the dead has written down (where it last knew him, where it is going), moved with the world or put about another place's middle
function secNotes(e, dx, dz, but) {
  for (const k of ['know', 'lk', 'goal', 'wander', 'inv', 'home'])
    if (k !== but && Array.isArray(e[k]) && e[k].length >= 2) (e[k][0] += dx), (e[k][1] += dz);
}
// (version 188) THE TOWN IS A SQUARE of places, s.town.cols across: place j stands in column j % cols (west to east) and row j / cols (south to north).
// secOff: how far place j's middle lies east and north of place k's
function secOff(s, j, k) {
  const c = (s.town && s.town.cols) || 1;
  return [((j % c) - (k % c)) * SEC.P, (((j / c) | 0) - ((k / c) | 0)) * SEC.P];
}
// the scripted walk's own notes (zombie-walk.js): every point in them, wherever it is kept. A point is a thing with an x and a z and no w (a turn has a w)
function secDeep(o, d, depth, dx) {
  if (!o || typeof o !== 'object' || depth > 5) return;
  if (Array.isArray(o)) {
    for (const v of o) secDeep(v, d, depth + 1, dx);
    return;
  }
  if (typeof o.x === 'number' && typeof o.z === 'number' && o.w === undefined) (o.z += d), (o.x += dx);
  for (const k in o) {
    if (k === 'keep' || k === 'u' || k === 'fy' || k === 'want') continue;
    const v = o[k];
    if (v && typeof v === 'object') secDeep(v, d, depth + 1, dx);
  }
}
// THE TOWN'S START: every place built in turn, each about the world's middle as a place always is, the world moved on by one place before the next
function townGame(seed, opts) {
  seed = seed >>> 0;
  const T = opts.town,
    kinds = T.kinds,
    n = kinds.length,
    w = new World(SEC.cap, SEC.jcap),
    s = gameState(seed, opts, []),
    g = { w, M: null, s, pw: null },
    ent = (o) => {
      o.id = s.ents.length;
      s.ents.push(o);
      return o;
    };
  s.yard = 1;
  const cols = T.cols || 1,
    rows = Math.ceil(n / cols),
    hj = Math.max(0, kinds.indexOf('yard')),
    ord = [hj].concat(kinds.map((k, i) => i).filter((i) => i !== hj)), // home is built first: he, his rifle and the jeep are there
    gaps = cols > 1 ? secGaps(seed, T, kinds, cols, rows) : null;
  s.town = { at: hj, k: kinds[hj], homeL: 0, home: 1, n, whole: 1, cols, hj };
  s.townShelves = T.shelves || [];
  s.secs = new Array(n).fill(null);
  s.sec = hj;
  s.org = 0;
  s.orgX = 0;
  s.secBuild = 1;
  mscale(1);
  s.zw = Mx.makeWorld(1e9, 1e9); // the dead's one world, as wide as the town
  Mx.bindField(s.zw);
  mscale(0);
  for (let q = 0; q < n; q++) {
    const j = ord[q];
    if (q) {
      const d = secOff(s, j, ord[q - 1]);
      secShift(g, -d[1], -d[0]);
    }
    const cx = j % cols,
      rz = (j / cols) | 0,
      sd = secSeed(seed, j),
      b0 = w.n,
      e0 = s.ents.length,
      j0 = w.nj,
      z0 = (s.zw.mechs || []).length;
    w.setBand(-SEC.P / 2 - 0.01, SEC.P / 2 + 0.01, cols > 1 ? -SEC.P / 2 - 0.01 : undefined, SEC.P / 2 + 0.01); // while it is built and settles, only this place is there
    const tw = { w, rx: T.rx, half: SEC.P / 2, capS: rz === 0, capN: rz === rows - 1 };
    if (gaps) (tw.hx = SEC.P / 2), (tw.gapW = cx > 0 ? gaps[j - 1] : null), (tw.gapE = cx < cols - 1 ? gaps[j] : null);
    const M = buildMap(sd, true, kinds[j], tw).M;
    g.M = M;
    M.sec = j;
    if (j !== hj) M.noJeep = 1; // one jeep: his, at home
    secPut(s, {});
    s.seed = sd; // each place lays its own things from its own seed
    delete s.zw.field.hill;
    Mx.bindField(s.zw);
    if (j === hj) {
      const sn = spawnOp(g, M.start[0], M.start[1]);
      sn.cls = 'sniper';
      sn.name = 'Rook';
      s.ops = [sn.id];
      s.opIdx = sn.id;
      s.aps = [AP_MAX];
      s.sfree = [true];
    }
    if (M.lay.z.length) {
      s.zIdx = s.nearDead = spawnZ(g, M.lay.z[0][0], M.lay.z[0][1], M.lay.z[0][2], 1).id;
      for (const [x2, z2, y2] of M.lay.z.slice(1, 1 + ZD.more)) spawnZ(g, x2, z2, y2, 1);
      for (let i = 0; i < z0; i++) secHold(s.zw.mechs[i], 1); // the dead of the places already built stand as they are while these settle
      zSettle(g);
      for (let i = 0; i < z0; i++) secHold(s.zw.mechs[i], 0);
      if (!G.game || !G.game._noFreeze)
        for (let i = z0; i < s.zw.mechs.length; i++) {
          const ze = s.ents[s.zw.mechs[i].eid];
          if (ze && !zwIdle(g, ze, s.zw.mechs[i])) zFreeze(g, ze, true);
        }
    }
    if (j === hj) {
      s.wind0 = windSeed(seed);
      buildGun(g, op(g));
    }
    yardItems(g, ent);
    if (j === hj) yardKit(s);
    const mi = townMission({ places: T.places }, j);
    if (mi) {
      s.mission = mi.id;
      s.secE0 = e0;
      missionStart(g);
      delete s.secE0;
    }
    for (let i = 0; i < 400; i++) if (w.step() === 0 && i > 5) break;
    for (let q2 = j0; q2 < w.nj; q2++) w.JF[q2 * 12 + 10] = -30; // as newGame: welds made before the count was set back are old enough to break
    const je = jeepOf(g);
    for (let i = e0; i < s.ents.length; i++) {
      const e = s.ents[i];
      if (e.t === 'op' || e === je || e.t === 'gun') continue; // he, his rifle and his jeep belong to no place
      e.sec = j;
      if (e.t === 'zdead') {
        secFar(e, s.zw.mechs[e.mi]); // held, until he is in its place (secEnter)
      }
    }
    s.secs[j] = { k: kinds[j], seed: sd, M, b0, b1: w.n, e0, e1: s.ents.length, st: secTake(s), hill: s.zw.field.hill || null, seen: j === hj ? 1 : 0, mis: mi ? mi.id : null, paid: 0 };
  }
  if (!s.zw.mechs) s.zw.mechs = [];
  {
    const d = secOff(s, ord[n - 1], hj);
    secShift(g, d[1], d[0]);
  }
  delete s.secBuild;
  s.kit.tools.charge = Math.max(1, ...s.secs.map((q) => (q.mis && MISSIONS[q.mis].charges) || 0)); // the charges the town's missions ask for, his from the start
  s.seed = seed;
  s.sec = -1;
  secEnter(g, hj, 1);
  w.stepCount = 0;
  s.arrived = 1; // no drive-in: the town begins with him at home beside the jeep
  if (T.carry) carryApply(g, T.carry);
  radio(
    g,
    'MOTH',
    cols > 1
      ? 'Home. The town is a square of nine places round you: ' +
          kinds
            .filter((k) => k !== 'yard' && k !== 'open')
            .map((k) => (PLACEN[k] || k).toLowerCase())
            .join(', ') +
          ', and open ground between. The road runs north; gaps in the side walls lead east and west. Leave what you will not need on the shelves.'
      : 'Home. The town lies north along the road, one place after another: ' +
          kinds
            .slice(1)
            .map((k) => PLACEN[k] || k)
            .join(', ') +
          '. Walk or drive, it is all one road. Leave what you will not need on the shelves.',
  );
  planEnemies(g);
  barkScan(g);
  s.res = null;
  return g;
}
// a body of the dead held or let go for a moment, as it was (for the settle of a place built later)
function secHold(m, on) {
  if (on) {
    m._sh = [m.frozen, m.links.map((b) => b.frozen)];
    m.frozen = 1;
    for (const b of m.links) b.frozen = 1;
  } else if (m._sh) {
    m.frozen = m._sh[0];
    m.links.forEach((b, i) => (b.frozen = m._sh[1][i]));
    delete m._sh;
  }
}
// HE IS IN PLACE j NOW: its sheet, its map, its hill, its things and its dead are the ones the game works with; the last place's are put by
function secEnter(g, j, first) {
  const s = g.s,
    was = s.sec;
  if (was >= 0) {
    s.secs[was].st = secTake(s);
    // the dead of the place he is leaving: those after him are no place's from now on and go with him; the rest are held where they stand, and what
    // they have written down stays about their own place's middle (so before the world is moved, which moves only what the live ones have written)
    for (const m of s.zw.mechs) {
      const e = s.ents[m.eid];
      if (!e || e.sec !== was || e.zfar) continue;
      if (secLoose(e, m)) e.sec = null;
      else secFar(e, m);
    }
    const d = secOff(s, was, j);
    secShift(g, d[1], d[0]);
  }
  const Sc = s.secs[j];
  s.sec = j;
  g.M = Sc.M;
  secPut(s, Sc.st);
  s.town.at = j;
  s.town.k = Sc.k;
  s.town.home = Sc.k === 'yard' ? 1 : 0;
  mscale(1);
  if (Sc.hill) s.zw.field.hill = Object.assign({}, Sc.hill);
  else delete s.zw.field.hill;
  Mx.bindField(s.zw);
  mscale(0);
  // the things of the other places are put by (their kind marked, so no rule of the game takes them for its own while their notes are about another
  // place's middle); the dead of the other places are held, but for those already after him or woken, which stay his wherever he is
  for (const e of s.ents) {
    if (e.sec == null) continue;
    if (e.t === 'zdead' || e.t === '~zdead') continue;
    const far = e.sec !== j,
      is = e.t.charCodeAt(0) === 126;
    if (far && !is) e.t = '~' + e.t;
    else if (!far && is) e.t = e.t.slice(1);
  }
  for (const m of s.zw.mechs) {
    const e = s.ents[m.eid];
    if (!e || e.sec == null) continue;
    if (e.sec === j) {
      e.zfar = m.zfar = 0;
      if (e.zheld) (secHold(m, 0), (e.zheld = 0), (e.sec = null));
    } else if (!e.zfar) secFar(e, m);
  }
  secBand(g, 1);
  if (!Sc.seen && !first) {
    Sc.seen = 1;
    radio(g, 'MOTH', (PLACEN[Sc.k] || 'A new place') + '. ' + (PLACEW[Sc.k] || ''));
    if (s.mission) missionArrive(g);
  }
}
// one of the dead set aside with its place: held as it is, with a note of how it stands, so that anything reaching it later shows (secStep)
function secSig(e, m) {
  return (m.frozen ? 1 : 0) + (m.zwA ? 2 : 0) + ':' + e.st + ':' + (e.noticed | 0) + ':' + (e.heardAt | 0) + ':' + (e.hurtAt | 0) + ':' + (e.falls | 0);
}
function secFar(e, m) {
  e.zfar = m.zfar = 1;
  e.zsig = secSig(e, m);
}
// one of the dead that has left what it was doing where it stood: awake, hunting, crawling, or knocked out of its pose
function secLoose(e, m) {
  return e.st !== ST.DOWN && !!(e.heardHim || e.noticed || (!m.frozen && !m.zwA));
}
// THE BAND where physics runs: the place he is in and a little of the road and the walls beyond, widened to hold whatever is awake and leaving it
function secBand(g, force) {
  const s = g.s,
    w = g.w,
    F = w.F,
    I = w.I,
    base = SEC.P / 2 + SEC.pad,
    grid = (s.town.cols || 1) > 1;
  let z0 = -base,
    z1 = base,
    x0 = -base,
    x1 = base;
  const take = (x, z) => {
    if (z - 6 < z0) z0 = z - 6;
    if (z + 6 > z1) z1 = z + 6;
    if (x - 6 < x0) x0 = x - 6;
    if (x + 6 > x1) x1 = x + 6;
  };
  for (let k = 0; k < w.nOrder; k++) {
    const i = w.order[k],
      fl = I[i * NI + IO.FL];
    if ((fl & (FL.F_ACTIVE | FL.F_STATIC | FL.F_SLEEP)) !== FL.F_ACTIVE) continue;
    take(F[i * S + O.PX], F[i * S + O.PZ]);
  }
  for (const m of s.zw.mechs) {
    if (m.zfar || m.frozen) continue; // one of the dead on its feet and after him takes the band with it too
    take(m.hull.pos.x * 0.25, m.hull.pos.z * 0.25);
  }
  z0 = Math.max(z0, -base - SEC.out);
  z1 = Math.min(z1, base + SEC.out);
  x0 = Math.max(x0, -base - SEC.out);
  x1 = Math.min(x1, base + SEC.out);
  if (!grid) (x0 = -1e9), (x1 = 1e9); // a town along one road: the band runs right across
  const B = w.band,
    same = (a, b, lo) => Math.abs(a - b) < 3 && (lo ? b >= a - 0.01 : b <= a + 0.01);
  if (!force && B && same(B[0], z0, 1) && same(B[1], z1, 0) && (!grid || (same(B[2], x0, 1) && same(B[3], x1, 0))) && (s.steps | 0) % 120) return;
  w.setBand(z0, z1, x0, x1);
}
// once a step, after the world's: which place he is in, the band, the dead of other places that something has reached, and a mission met
function secStep(g) {
  const s = g.s,
    w = g.w;
  if (!s.secs || s.over) return;
  const o = op(g),
    e = jeepOf(g),
    b = s.drive && e ? e.b : o ? o.b : -1;
  if (b >= 0) {
    const z = w.F[b * S + O.PZ],
      x = w.F[b * S + O.PX],
      lim = SEC.P / 2 + SEC.hys,
      c = s.town.cols || 1,
      cx = s.sec % c;
    if (z > lim && s.sec + c < s.secs.length) secEnter(g, s.sec + c);
    else if (z < -lim && s.sec - c >= 0) secEnter(g, s.sec - c);
    else if (x > lim && cx < c - 1) secEnter(g, s.sec + 1);
    else if (x < -lim && cx > 0) secEnter(g, s.sec - 1);
  }
  secBand(g, 0);
  // the dead of other places: any that something has reached is let go, and is no place's from then on
  for (const m of s.zw.mechs) {
    const ze = s.ents[m.eid];
    if (!ze) continue;
    if (ze.sec === undefined && ze.t === 'zdead') {
      ze.sec = s.sec; // one that came in from outside while he was here: this place's
      continue;
    }
    if (!ze.zfar) continue;
    if (ze.zheld) continue; // held for being far behind him: let go by nearness only (below)
    if (ze.zsig !== secSig(ze, m)) {
      // something has reached it: a sound it could hear, a round, a blast, a body against it
      const d = secOff(s, ze.sec, s.sec); // what it has written down is about its own place's middle: put about this one's
      secNotes(ze, d[0], d[1], 'know');
      ze.zfar = 0;
      m.zfar = 0;
      ze.sec = null;
    }
  }
  // THE DEAD THAT ARE AFTER HIM and have fallen far behind are outside the area: held as they are, and let go as they were when he is near again
  if (b >= 0 && (s.steps | 0) % 20 === 0) {
    const hz = w.F[b * S + O.PZ],
      hx = w.F[b * S + O.PX],
      c = s.town.cols || 1,
      rows = Math.ceil(s.secs.length / c);
    for (const m of s.zw.mechs) {
      const ze = s.ents[m.eid];
      if (!ze || ze.t !== 'zdead') continue;
      const mz = m.hull.pos.z * 0.25,
        mx = m.hull.pos.x * 0.25,
        d = Math.max(Math.abs(mz - hz), c > 1 ? Math.abs(mx - hx) : 0);
      if (!ze.zfar && d > SEC.far && (ze.sec == null || ze.sec !== s.sec)) {
        const kr = Math.max(0, Math.min(rows - 1, ((s.sec / c) | 0) + Math.round(mz / SEC.P))),
          kc = Math.max(0, Math.min(c - 1, (s.sec % c) + (c > 1 ? Math.round(mx / SEC.P) : 0))),
          k = Math.min(s.secs.length - 1, kr * c + kc),
          o2 = secOff(s, k, s.sec);
        secNotes(ze, -o2[0], -o2[1]);
        ze.sec = k;
        secFar(ze, m);
        ze.zheld = 1;
        if (!m.frozen) secHold(m, 1);
      } else if (ze.zheld && d < SEC.near) {
        const o2 = secOff(s, ze.sec, s.sec);
        secNotes(ze, o2[0], o2[1]);
        ze.zfar = m.zfar = 0;
        ze.zheld = 0;
        ze.sec = null;
        secHold(m, 0);
      }
    }
  }
  // a mission met where he stands is paid at once: its reward into the jeep's trunk, or onto the ground beside him if the jeep is not by
  const Sc = s.secs[s.sec];
  if (s.mission && s.goal && s.goal.done && !Sc.paid) {
    Sc.paid = 1;
    secPay(g, Sc);
  }
}
function secPay(g, Sc) {
  const s = g.s,
    m = MISSIONS[Sc.mis],
    e = jeepOf(g),
    r = (m && m.reward) || {},
    got = [];
  if (!m) return;
  const give = (it) => {
    if (e) (e.items || (e.items = [])).push(it);
  };
  if (r.petrol) (give({ k: 'mat', m: 'petrol', n: r.petrol }), got.push(r.petrol + ' litres of petrol'));
  if (r.med) (give({ k: 'med', n: r.med }), got.push(r.med + ' medicine'));
  if (r.food) (give({ k: 'food', n: r.food }), got.push(r.food + ' food'));
  s.done = s.done || {};
  s.done[Sc.mis] = s.steps | 0;
  radio(g, 'MOTH', m.name + ' is done.' + (got.length ? ' I have put ' + got.join(' and ') + ' in the jeep\'s trunk.' : ''));
}
// for the page: every thing of every place under its own kind while a frame is drawn (on), and put by again after (off)
function secView(g, on) {
  const s = g.s;
  if (!s.secs) return;
  for (const e of s.ents) {
    if (e.sec == null || e.sec === s.sec || e.t === 'zdead') continue;
    const is = e.t.charCodeAt(0) === 126;
    if (on && is) e.t = e.t.slice(1);
    else if (!on && !is) e.t = '~' + e.t;
  }
}
// (version 188) THE WAYS EAST AND WEST. Each place is walled; the road goes through the north and south walls. Between two places side by side a gap is
// left in the wall they share (SEC.gw either side of its middle), with a short walled lane across the ground between them. Where along the wall: each place
// is laid out once beforehand, as it will be, and the gap goes where the ground is clear furthest in from the wall on both sides (best of all, right to
// the road), nearest the middle of the wall among the equal. gaps[j]: where the gap between place j and the one east of it lies, north of their middles.
function secGaps(seed, T, kinds, cols, rows) {
  const R = YARD / 2,
    n = kinds.length,
    navs = [],
    gaps = new Array(n).fill(null);
  for (let j = 0; j < n; j++) {
    const w = new World(SEC.cap, SEC.jcap),
      rz = (j / cols) | 0;
    navs.push(buildMap(secSeed(seed, j), true, kinds[j], { w, rx: T.rx, half: SEC.P / 2, hx: SEC.P / 2, capS: rz === 0, capN: rz === rows - 1 }).M.nav);
  }
  // how far in from its wall on side sd (-1 west, 1 east) the ground of a place is clear, in a lane about z, as a part of the way to the road
  const run = (nav, sd, z) => {
    const need = Math.max(1, Math.floor(R - 1 - Math.abs(sd * (T.rx + sd * ROAD.hw))));
    let k = 0;
    for (; k < need; k++) {
      const x = sd * (R - 1 - k);
      let hit = 0;
      for (let dz = -2; dz <= 2; dz++) if (nav[cellOf(x, z + dz)]) hit = 1;
      if (hit) break;
    }
    return k / need;
  };
  for (let j = 0; j < n; j++) {
    if (j % cols === cols - 1 || j + 1 >= n) continue;
    let best = -1,
      bz = 0;
    for (let z = -R + 4.5; z <= R - 4.5; z += 1) {
      const sc = Math.min(run(navs[j], 1, z), run(navs[j + 1], -1, z));
      if (sc > best + 1e-9 || (Math.abs(sc - best) < 1e-9 && Math.abs(z) < Math.abs(bz))) (best = sc), (bz = z);
    }
    gaps[j] = bz;
  }
  return gaps;
}
