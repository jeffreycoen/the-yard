// game.js, part: weapons, ammunition, skills, aim spread and the chance to hit. The parts are joined in the order src/sources.json lists and share one scope.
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
  // (version 117) the silenced rifle: a bolt-action .458 SOCOM with a suppressor and a scope, firing 500 grain subsonic hollow points (rounds-in-flesh.js RND.snp),
  // slower than sound, so there is no crack along their path. A chest hit stops inside and leaves about 1,660 J, so two body hits kill (ZDIE.J 2000) and the first
  // usually drops it. (Version 108 was a .300 Blackout, about 128 dB and heard about 11 m away, but four body hits to kill.) The bigger charge is louder: about
  // 133 dB at the shooter, my estimate with no published figure, which on the game's hearing scale (the .45 heard at 39 m from about 157 dB, the 5.56 at 56 m; each dB about
  // 4.6% farther) is noise 10, heard about 14 m away. ap 2: the bolt is worked between shots, 0.7 s (a called shot needs a point spare, so 3 would forbid Focus).
  snp: { n: 'Silenced rifle', c: 'gun', a: 'a300', ap: 2, noise: 10, r: 0.035, m: 0.6, v: 100, edge: 3.5, dmg: 2 },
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
  a300: '.458 subsonic rounds', // (version 117) the key stays a300 so saves keep their rounds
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
  if (wSlot(v) >= 0) {
    const wp = g.s.kit && g.s.kit.ready[wSlot(v)];
    return wp ? WPN[wp.id].ap : 9;
  }
  return COST[v];
}
function gunSlot(s) {
  for (let i = 0; i < 3; i++) {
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
  snp: 'rifle',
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
  snp: 0.004, // (version 108) a scoped bolt rifle: the steadiest of his guns (my number; the hunting rifle is 0.007)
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
    if (!(fl & FL.F_ACTIVE) || fl & (FL.F_GHOST | FL.F_BULLET | FL.F_FAR) || I[i * NI + IO.KD] === 1 || i === o.b) continue;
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
  if (wSlot(verb) < 0) return null;
  const wp = s.kit && s.kit.ready[wSlot(verb)];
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
