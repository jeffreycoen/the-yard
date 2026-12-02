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
function secShift(g, dz) {
  const s = g.s,
    zw = s.zw;
  if (!dz) return;
  g.w.shiftZ(dz);
  if (zw) {
    mscale(1);
    const d = dz / MS,
      sh = (p) => {
        if (p && typeof p.z === 'number') p.z += d;
      };
    for (const b of zw.bodies) b.pos.z += d;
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
      if (m._zwA) secDeep(m._zwA, d, 0);
    }
    zw.warm.clear();
    mscale(0);
  }
  s.org = (s.org || 0) - dz; // how far north of the Yard's middle the world's middle now lies
  for (const Wd of s.stones || []) Wd.z += dz;
  for (const W of s.walls || []) if (typeof W.z === 'number') W.z += dz;
  for (const q of s.noise || []) q[1] += dz;
  for (const q of s.scent || []) q[1] += dz;
  for (const q of s.fires || []) q[1] += dz;
  for (const q of s.pools || []) q.z += dz;
  for (const q of s.fx || []) if (q && q.p) q.p[2] += dz;
  s.walk = null; // a walk to a tapped spot ends at the line
  for (const e of s.ents) {
    if (e.t !== 'zdead' || e.zfar) continue; // those held in other places keep what they have, written about their own place's middle
    for (const k of ['know', 'lk', 'goal', 'wander', 'inv', 'home']) if (Array.isArray(e[k]) && e[k].length >= 2) e[k][1] += dz;
    if (Array.isArray(e.wp)) (e.wp[1] += dz), (e.wp[3] += dz);
  }
}
// the scripted walk's own notes (zombie-walk.js): every point in them, wherever it is kept. A point is a thing with an x and a z and no w (a turn has a w)
function secDeep(o, d, depth) {
  if (!o || typeof o !== 'object' || depth > 5) return;
  if (Array.isArray(o)) {
    for (const v of o) secDeep(v, d, depth + 1);
    return;
  }
  if (typeof o.x === 'number' && typeof o.z === 'number' && o.w === undefined) o.z += d;
  for (const k in o) {
    if (k === 'keep' || k === 'u' || k === 'fy' || k === 'want') continue;
    const v = o[k];
    if (v && typeof v === 'object') secDeep(v, d, depth + 1);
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
  s.town = { at: 0, k: kinds[0], homeL: 0, home: 1, n, whole: 1 };
  s.townShelves = T.shelves || [];
  s.secs = [];
  s.sec = 0;
  s.org = 0;
  s.secBuild = 1;
  mscale(1);
  s.zw = Mx.makeWorld(1e9, 1e9); // the dead's one world, as wide as the town
  Mx.bindField(s.zw);
  mscale(0);
  for (let j = 0; j < n; j++) {
    if (j) secShift(g, -SEC.P);
    const sd = secSeed(seed, j),
      b0 = w.n,
      e0 = s.ents.length,
      j0 = w.nj,
      z0 = (s.zw.mechs || []).length;
    w.setBand(-SEC.P / 2 - 0.01, SEC.P / 2 + 0.01); // while it is built and settles, only this place is there
    const M = buildMap(sd, true, kinds[j], { w, rx: T.rx, half: SEC.P / 2, capS: j === 0, capN: j === n - 1 }).M;
    g.M = M;
    M.sec = j;
    if (j) M.noJeep = 1; // one jeep: his, at home
    secPut(s, {});
    s.seed = sd; // each place lays its own things from its own seed
    delete s.zw.field.hill;
    Mx.bindField(s.zw);
    if (j === 0) {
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
    if (j === 0) {
      s.wind0 = windSeed(seed);
      buildGun(g, op(g));
    }
    yardItems(g, ent);
    if (j === 0) yardKit(s);
    const mi = townMission({ places: T.places }, j);
    if (mi) {
      s.mission = mi.id;
      s.secE0 = e0;
      missionStart(g);
      delete s.secE0;
    }
    for (let i = 0; i < 400; i++) if (w.step() === 0 && i > 5) break;
    for (let q = j0; q < w.nj; q++) w.JF[q * 12 + 10] = -30; // as newGame: welds made before the count was set back are old enough to break
    const je = jeepOf(g);
    for (let i = e0; i < s.ents.length; i++) {
      const e = s.ents[i];
      if (e.t === 'op' || e === je || e.t === 'gun') continue; // he, his rifle and his jeep belong to no place
      e.sec = j;
      if (e.t === 'zdead') {
        secFar(e, s.zw.mechs[e.mi]); // held, until he is in its place (secEnter)
      }
    }
    s.secs.push({ k: kinds[j], seed: sd, M, b0, b1: w.n, e0, e1: s.ents.length, st: secTake(s), hill: s.zw.field.hill || null, seen: j === 0 ? 1 : 0, mis: mi ? mi.id : null, paid: 0 });
  }
  if (!s.zw.mechs) s.zw.mechs = [];
  secShift(g, SEC.P * (n - 1));
  delete s.secBuild;
  s.kit.tools.charge = Math.max(1, ...s.secs.map((q) => (q.mis && MISSIONS[q.mis].charges) || 0)); // the charges the town's missions ask for, his from the start
  s.seed = seed;
  s.sec = -1;
  secEnter(g, 0, 1);
  w.stepCount = 0;
  s.arrived = 1; // no drive-in: the town begins with him at home beside the jeep
  if (T.carry) carryApply(g, T.carry);
  radio(
    g,
    'MOTH',
    'Home. The town lies north along the road, one place after another: ' +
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
    secShift(g, (was - j) * SEC.P);
  }
  const Sc = s.secs[j];
  s.sec = j;
  g.M = Sc.M;
  secPut(s, Sc.st);
  s.town.at = j;
  s.town.k = Sc.k;
  s.town.home = j === 0 ? 1 : 0;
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
    base = SEC.P / 2 + SEC.pad;
  let z0 = -base,
    z1 = base;
  for (let k = 0; k < w.nOrder; k++) {
    const i = w.order[k],
      fl = I[i * NI + IO.FL];
    if ((fl & (FL.F_ACTIVE | FL.F_STATIC | FL.F_SLEEP)) !== FL.F_ACTIVE) continue;
    const z = F[i * S + O.PZ];
    if (z - 6 < z0) z0 = z - 6;
    if (z + 6 > z1) z1 = z + 6;
  }
  for (const m of s.zw.mechs) {
    if (m.zfar || m.frozen) continue; // one of the dead on its feet and after him takes the band with it too
    const z = m.hull.pos.z * 0.25;
    if (z - 6 < z0) z0 = z - 6;
    if (z + 6 > z1) z1 = z + 6;
  }
  z0 = Math.max(z0, -base - SEC.out);
  z1 = Math.min(z1, base + SEC.out);
  const B = w.band;
  if (!force && B && Math.abs(B[0] - z0) < 3 && Math.abs(B[1] - z1) < 3 && z0 >= B[0] - 0.01 && z1 <= B[1] + 0.01 && (s.steps | 0) % 120) return;
  w.setBand(z0, z1);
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
      lim = SEC.P / 2 + SEC.hys;
    if (z > lim && s.sec < s.secs.length - 1) secEnter(g, s.sec + 1);
    else if (z < -lim && s.sec > 0) secEnter(g, s.sec - 1);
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
      const dz = (ze.sec - s.sec) * SEC.P; // what it has written down is about its own place's middle: put about this one's
      for (const k of ['know', 'lk', 'goal', 'wander', 'inv', 'home']) if (Array.isArray(ze[k]) && ze[k].length >= 2 && k !== 'know') ze[k][1] += dz;
      ze.zfar = 0;
      m.zfar = 0;
      ze.sec = null;
    }
  }
  // THE DEAD THAT ARE AFTER HIM and have fallen far behind are outside the area: held as they are, and let go as they were when he is near again
  if (b >= 0 && (s.steps | 0) % 20 === 0) {
    const hz = w.F[b * S + O.PZ];
    for (const m of s.zw.mechs) {
      const ze = s.ents[m.eid];
      if (!ze || ze.t !== 'zdead') continue;
      const d = Math.abs(m.hull.pos.z * 0.25 - hz);
      if (!ze.zfar && d > SEC.far && (ze.sec == null || ze.sec !== s.sec)) {
        const k = Math.max(0, Math.min(s.secs.length - 1, s.sec + Math.round((m.hull.pos.z * 0.25) / SEC.P)));
        for (const f of ['know', 'lk', 'goal', 'wander', 'inv', 'home']) if (Array.isArray(ze[f]) && ze[f].length >= 2) ze[f][1] -= (k - s.sec) * SEC.P;
        ze.sec = k;
        secFar(ze, m);
        ze.zheld = 1;
        if (!m.frozen) secHold(m, 1);
      } else if (ze.zheld && d < SEC.near) {
        for (const f of ['know', 'lk', 'goal', 'wander', 'inv', 'home']) if (Array.isArray(ze[f]) && ze[f].length >= 2) ze[f][1] += (ze.sec - s.sec) * SEC.P;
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
