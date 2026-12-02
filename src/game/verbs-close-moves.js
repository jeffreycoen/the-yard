// game.js, part: which actions are offered, close moves (grab, hold, choke, question) and aiming. The parts are joined in the order src/sources.json lists and share one scope.
function cacheNear(g) {
  const c = opNear(g, ['cache'], 1.8, (e) => e.st === ST.OK && !shut(g, e) && !glazed(g, e) && covering(g, e) < 0),
    d = g.s.yard ? opNear(g, ['zdead'], 1.8, (e) => e.st === ST.DOWN) : null;
  if (c && d) return g.s.useT === c.id ? c : g.s.useT === d.id ? d : entD(g, d) < entD(g, c) ? d : c; // (version 157) the nearer of the two: a body lying among cans and cupboards could never be searched
  return c || d || (g.s.yard ? carNear(g) : null);
} // in the yard a body that is truly dead can be searched too
// how far a thing's body is from his, on the ground
function entD(g, e) {
  const o = op(g);
  return e && e.b != null && o ? Math.hypot(px(g, e.b) - px(g, o.b), pz(g, e.b) - pz(g, o.b)) : 99;
}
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
    for (let i = 0; i < 3; i++) {
      const wp = s.kit.ready[i];
      if (!wp) continue;
      const W = WPN[wp.id];
      if (W.c === 'melee' ? !prone : s.kit.ammo[W.a] > 0) out.push(wVerb(i));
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
    (verb !== VERB.DART && verb !== VERB.HEAVY && verb !== VERB.RIFLE && verb !== VERB.W1 && verb !== VERB.W2 && verb !== VERB.W3)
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
