const fs = require('fs');
let s = fs.readFileSync('game.js', 'utf8');
function rep(a, b) {
  const i = s.indexOf(a);
  if (i < 0) throw new Error('no match: ' + a.slice(0, 70));
  if (s.indexOf(a, i + 1) >= 0) throw new Error('multi match: ' + a.slice(0, 70));
  s = s.slice(0, i) + b + s.slice(i + a.length);
}
rep('BOUND: 9, FREE: 10, OK: 11 };', 'BOUND: 9, FREE: 10, OK: 11, HELD: 12 };');
rep("'bound', 'free', 'ok'];", "'bound', 'free', 'ok', 'held'];");
rep(
  'BOX: 9, RIFLE: 10 };',
  'BOX: 9, RIFLE: 10, GRAB: 11, HOLDUP: 12, CHOKE: 13, TALK: 14, TAG: 15, WATCH: 16, SYNC: 17 };',
);
rep("'Box', 'Rifle'];", "'Box', 'Rifle', 'Grab', 'Hold up', 'Choke', 'Question', 'Tag', 'Overwatch', 'Sync'];");
rep(
  'const COST = [1, 1, 1, 1, 2, 2, 2, 1, 1, 1, 2];',
  `const COST = [1, 1, 1, 1, 2, 2, 2, 1, 1, 1, 2, 1, 1, 2, 1, 0, 2, 2];
// close moves, teamwork and radio check-ins: distances in metres, lengths in turns. All guesses.
const CLOSE = { grab: 1.6, grabKeep: 1.8, grabTurns: 2, hold: 5, holdKeep: 6.5, holdTurns: 3, choke: 1.6, chokeStun: 6, talk: 6, tag: 30, watch: 40, checkEvery: 4, behind: -0.3 };
const PARTN = ['', 'Head', 'Body', 'Arm', 'Leg'];`,
);
rep('e.st !== ST.DORMANT && e.st !== ST.BOUND; }', 'e.st !== ST.DORMANT && e.st !== ST.BOUND && e.st !== ST.HELD; }');
rep(
  'wear: 0, peace: 0, reserve: 0,',
  'wear: 0, peace: 0, reserve: 0, barks: [], barkN: 0, checkIn: CLOSE.checkEvery, codeIns: 0, talks: 0, watch: 0, tagged: 0, nG: 0,',
);
rep(
  's.ents.push(e); buildRig(g, e, x, z, grp, K.GUARD, heavy ? 50 : 36);',
  's.ents.push(e); buildRig(g, e, x, z, grp, K.GUARD, heavy ? 50 : 36); e.home = [x, z]; e.num = ++s.nG;',
);
rep('  planEnemies(g);\n  s.res = null;\n  return g;', '  planEnemies(g); barkScan(g);\n  s.res = null;\n  return g;');
// hurtSearch: a hit from behind does not give the shooter away
rep(
  `  const o = op(g); if (!o || !canAct(e) || e.t === 'dead') return;
  if (e.st === ST.CALM || e.st === ST.SUSP) { e.st = ST.SEARCH; e.lk = [Math.round(px(g, o.b) * 100) / 100, Math.round(pz(g, o.b) * 100) / 100]; e.lost = 0; }`,
  `  const sh = g.s.res && g.s.res.shooter >= 0 ? g.s.ents[g.s.res.shooter] : null, o = sh || op(g); if (!o || !canAct(e) || e.t === 'dead') return;
  if (e.st !== ST.CALM && e.st !== ST.SUSP) return;
  if (behind(g, e, px(g, o.b), pz(g, o.b))) { e.st = ST.SUSP; e.inv = [Math.round(px(g, e.b) * 100) / 100, Math.round(pz(g, e.b) * 100) / 100]; e.susT = 3; e.sus = Math.max(e.sus, 50); } // hit from behind: it does not know where the shot came from
  else { e.st = ST.SEARCH; e.lk = [Math.round(px(g, o.b) * 100) / 100, Math.round(pz(g, o.b) * 100) / 100]; e.lost = 0; }`,
);
rep(
  '  if (role === 2) e.noGun = 1;\n  hurtSearch(g, e);',
  "  if (role === 2) e.noGun = 1;\n  if (canAct(e) && e.t !== 'dead') bark(g, e, role >= 3 ? 'Agh! My leg!' : 'Agh! My arm!');\n  hurtSearch(g, e);",
);
// verbs
rep(
  "  if (opNear(g, ['prisoner'], 1.8, (e) => e.st === ST.BOUND)) out.push(VERB.FREE);\n  return out;",
  `  if (opNear(g, ['prisoner'], 1.8, (e) => e.st === ST.BOUND)) out.push(VERB.FREE);
  if (!sn && !prone) { if (grabT(g)) out.push(VERB.GRAB); if (holdT(g)) out.push(VERB.HOLDUP); if (chokeT(g)) out.push(VERB.CHOKE); if (talkT(g)) out.push(VERB.TALK); }
  if (!sn && !s.tagged) out.push(VERB.TAG);
  if (sn && s.ammo.rifle > 0 && !s.watch) out.push(VERB.WATCH);
  if (!sn && s.ammo.dart > 0 && syncOk(g)) out.push(VERB.SYNC);
  return out;`,
);
rep(
  'function dragTarget(g) {',
  `// ---- facing, lines of sight, close moves, teamwork ----
const isG = (e) => e.t === 'guard' || e.t === 'heavy';
const tagLive = (e) => (isG(e) && canAct(e)) || (e.t === 'dead' && e.st === ST.HUNT);
function behind(g, e, x, z) { const f = fwdOf(g.w, e.b), dx = x - px(g, e.b), dz = z - pz(g, e.b), l = Math.sqrt(dx * dx + dz * dz) || 1; return (f[0] * dx + f[2] * dz) / l < CLOSE.behind; }
function los(g, a, e) { // a clear line from a's eyes to e's torso
  const w = g.w, ax = px(g, a.b), ay = py(g, a.b) + w.F[a.b * S + O.HY] * 0.6, az = pz(g, a.b);
  const dx = px(g, e.b) - ax, dy = py(g, e.b) - ay, dz = pz(g, e.b) - az, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d < 1e-6) return true;
  return w.raycast(ax, ay, az, dx / d, dy / d, dz / d, d, a.b, e.b, [0, 0]) < 0;
}
function opBehind(g, e) { const o = op(g); return behind(g, e, px(g, o.b), pz(g, o.b)); }
function grabT(g) { return opNear(g, ['guard'], CLOSE.grab, (e) => canAct(e) && opBehind(g, e)); }
function holdT(g) { const o = op(g); return opNear(g, ['guard', 'heavy'], CLOSE.hold, (e) => (e.st === ST.CALM || e.st === ST.SUSP) && opBehind(g, e) && los(g, o, e)); }
function chokeT(g) { return opNear(g, ['guard', 'heavy'], CLOSE.choke, (e) => e.st === ST.HELD); }
function talkT(g) { return opNear(g, ['guard', 'heavy'], CLOSE.talk, (e) => e.st === ST.HELD && !e.asked); }
function rookOf(g) { const s = g.s; for (let i = 0; i < s.ops.length; i++) { const c = s.ents[s.ops[i]]; if (c.cls === 'sniper') return alive(c) && c.hidden < 0 ? [c, i] : null; } return null; }
function syncOk(g) { const s = g.s, r = rookOf(g); if (!r || s.ammo.rifle <= 0 || s.aps[r[1]] < 2) return false; return s.ents.some((e) => e.tag && tagLive(e) && los(g, r[0], e)); }
// the jointed figure nearest to a point, within r
function aimEnt(g, x, z, r, f) { let best = null, bd = r * r; for (const e of g.s.ents) { if (!e.rig || !alive(e) || !(g.w.I[e.b * NI + IO.FL] & FL.F_ACTIVE) || (f && !f(e))) continue; const dx = px(g, e.b) - x, dz = pz(g, e.b) - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; best = e; } } return best; }
// the body a called shot goes for: 1 head, 2 body, 3 arm (the rifle arm first), 4 leg
function partBody(g, e, part) { const w = g.w, R = e.rig, ok = (i) => e.limp[i] !== 2 && w.hingeAlive(R.h[i]);
  if (part === 1 && ok(0)) return R.p[0]; if (part === 3) { if (ok(2)) return R.p[2]; if (ok(1)) return R.p[1]; } if (part === 4) { if (ok(4)) return R.p[4]; if (ok(3)) return R.p[3]; } return e.b; }
function aimExtra(g, verb, qx, qz, part) { // the extra point a called shot costs; -1 when there is nothing to call it on
  const o = op(g); if (!(part >= 1 && part <= 4) || (verb !== VERB.DART && verb !== VERB.HEAVY && verb !== VERB.RIFLE)) return -1;
  const t = aimEnt(g, px(g, o.b) + qx / Q, pz(g, o.b) + qz / Q, 1.0); if (!t) return -1; return o.cls === 'sniper' && t.tag ? 0 : 1; }
const SHOT = { dart: [0.035, 0.08, 46, 0.4], heavy: [0.06, 2.4, 70, 0.4], rifle: [0.035, RIFLE.mass, RIFLE.speed, 0.45] }; // radius, mass, speed, muzzle distance
// one round from o: level along dx,dz, or, when tb is a body, solved to arrive at its centre
function fireShot(g, o, k, dx, dz, tb) {
  const s = g.s, w = g.w, F = w.F, oo = o.b * S, P = SHOT[k];
  const m = k === 'heavy' ? P[1] * (1 + s.up.heavym) : P[1], sp = k === 'dart' ? P[2] * (1 + s.up.dartv) : P[2];
  if (tb >= 0) { dx = F[tb * S + O.PX] - F[oo + O.PX]; dz = F[tb * S + O.PZ] - F[oo + O.PZ]; const l = Math.sqrt(dx * dx + dz * dz) || 1; dx /= l; dz /= l; }
  const off = P[3] + (o.stance === STANCE.PRONE ? 0.35 : 0);
  const sx = F[oo + O.PX] + dx * off, sz = F[oo + O.PZ] + dz * off, sy = F[oo + O.PY] + F[oo + O.HY] * 0.55;
  faceBody(w, o.b, dx, dz);
  let vy = 0;
  if (tb >= 0) { const hx = F[tb * S + O.PX] - sx, hz = F[tb * S + O.PZ] - sz, hd = Math.sqrt(hx * hx + hz * hz) || 0.01, t = hd / sp; vy = (F[tb * S + O.PY] - sy) / t + 0.5 * C.GRAV * t; }
  const b = w.addSphere(sx, sy, sz, P[0], m, { kind: k === 'dart' ? K.DART : K.SHOT, bullet: true, group: 1, friction: 0.4, restitution: 0.1, linDamp: 0, angDamp: 3 });
  w.setVel(b, dx * sp, vy, dz * sp);
  const e = { t: 'proj', b, st: ST.OK, k, life: 0, hit: 0, id: s.ents.length }; s.ents.push(e); w.I[b * NI + IO.OW] = e.id;
  if (k === 'heavy') { s.ammo.heavy--; noise(g, sx, sz, 26, 'shot'); } else if (k === 'dart') s.ammo.dart--; else { s.ammo.rifle--; noise(g, sx, sz, rifleNoise(s), 'shot'); s.wear = (s.wear | 0) + 1; }
  if (s.res) s.res.shooter = o.id;
  return b;
}
function armsTo(w, e, a) { if (e.rig) for (const i of [1, 2]) if (!e.limp[i]) w.hingeTarget(e.rig.h[i], a); }
function holdEnt(g, e, o, how) { // grabbed from behind, or held at gunpoint: it does nothing while the hold lasts
  const w = g.w; e.st = ST.HELD; e.held = how === 'grab' ? CLOSE.grabTurns : CLOSE.holdTurns; e.hby = o.id; e.hk = how; e.plan = null; e.sus = 0;
  armsTo(w, e, how === 'hold' ? -2.6 : 0.9); w.wakeIsland(e.b);
  bark(g, e, how === 'grab' ? 'Mmph!' : ["Don't shoot!", 'Easy. Easy.', 'All right, all right!'][(e.id + g.s.turn) % 3]);
}
function releaseHeld(g, e, c) { // the hold ran out or the captor left: it shouts
  armsTo(g.w, e, 0); e.held = 0; e.st = ST.SUSP; e.bst = ST.ALERT; e.lk = [Math.round(px(g, c.b) * 100) / 100, Math.round(pz(g, c.b) * 100) / 100]; e.seen = 1;
  bark(g, e, 'Intruder! Over here!'); setAlert(g, e);
}
function question(g, e) { // what a held guard gives up; the three answers come round in turn
  const s = g.s, k = s.talks % 3; s.talks++; e.asked = 1;
  if (k === 0) { s.codeIns = 2; bark(g, e, 'The check-in code is Borealis.'); radio(g, 'HALDEN', 'Good. We answer their next two radio check-ins with that code. Missing guards will not be noticed.'); }
  else if (k === 1) { s.ammo.dart += 3; s.ammo.rifle += 2; bark(g, e, 'Take my kit. Just take it.'); radio(g, 'HALDEN', 'Three darts and two rifle rounds from its kit.'); }
  else { let n = 0; for (const x of s.ents) if (isG(x) && (x.st === ST.SEARCH || x.st === ST.SUSP)) { x.st = ST.CALM; x.sus = 0; x.lk = null; x.inv = null; n++; } bark(g, e, 'The stand-down word is Thaw.'); radio(g, 'HALDEN', 'Stand-down word sent on their radio. ' + n + ' searching guard' + (n === 1 ? ' returns' : 's return') + ' to post.'); }
}
// ---- guards speak: a line when a guard's state changes ----
const BK = { sus: ['Huh?', 'What was that?', 'Hm?'], search: ["Who's there?", 'Show yourself!', 'I heard something. Checking.'], alert: ['Contact!', 'Intruder!', 'There! I see them!'],
  lost: ['Lost them. Sweep the area.', 'Where did they go?'], cool: ['Nothing here.', 'Staying sharp.'], calm: ['Must have been the wind.', 'Just the ice settling.', 'Back to my post.'], wake: ['Ugh. What hit me?', 'Who did that?'] };
function bark(g, e, txt) { const s = g.s; s.barks.push([++s.barkN, e.id, txt]); if (s.barks.length > 24) s.barks.shift(); }
function barkScan(g) {
  const s = g.s;
  for (const e of s.ents) { if (!isG(e)) continue; const a = e.bst, b = e.st; if (a === b) continue; e.bst = b; if (a === undefined) continue;
    let L = null;
    if (b === ST.ALERT) L = BK.alert; else if (b === ST.SEARCH) L = a === ST.ALERT ? BK.lost : BK.search; else if (b === ST.SUSP) L = a === ST.STUN ? BK.wake : a === ST.SEARCH ? BK.cool : a === ST.CALM ? BK.sus : null; else if (b === ST.CALM) L = a === ST.SUSP || a === ST.SEARCH ? BK.calm : null;
    if (L) bark(g, e, L[(e.id + s.turn + s.barkN) % L.length]);
  }
}
// ---- radio check-in: every few turns each post answers; a guard that cannot answer is missed and someone is sent ----
function checkIn(g) {
  const s = g.s, miss = s.ents.filter((e) => isG(e) && !e.miss && (e.st === ST.STUN || e.st === ST.DOWN || e.st === ST.HELD || e.st === ST.GONE));
  const able = s.ents.filter((e) => isG(e) && canAct(e)); if (!able.length) return;
  if (!miss.length) { bark(g, able[0], 'All posts report. All quiet.'); return; }
  if (s.codeIns > 0) { s.codeIns--; radio(g, 'HALDEN', 'Radio check-in. We answered for the missing with the stolen code. It works ' + s.codeIns + ' more time' + (s.codeIns === 1 ? '.' : 's.')); return; }
  let sent = 0;
  for (const m of miss) { m.miss = 1; const act = g.w.I[m.b * NI + IO.FL] & FL.F_ACTIVE, mx = act ? px(g, m.b) : m.home[0], mz = act ? pz(g, m.b) : m.home[1];
    let best = null, bd = 1e18; for (const e of able) { if ((e.st !== ST.CALM && e.st !== ST.SUSP) || e.sent === s.turn) continue; const dx = px(g, e.b) - mx, dz = pz(g, e.b) - mz, d = dx * dx + dz * dz; if (d < bd) { bd = d; best = e; } }
    if (best) { best.st = ST.SEARCH; best.bst = ST.SEARCH; best.lk = [Math.round(mx * 100) / 100, Math.round(mz * 100) / 100]; best.lost = 0; best.sent = s.turn; bark(g, best, 'Post ' + m.num + ' is not answering. Going to look.'); sent++; } }
  radio(g, 'HALDEN', 'Radio check-in: ' + miss.length + (miss.length > 1 ? ' guards did' : ' guard did') + ' not answer. ' + (sent ? 'They are sending someone to look.' : 'Nobody is free to look.'));
}
// overwatch: after the enemy has moved, Rook fires once at the nearest tagged or alerted enemy in his line of sight
function overwatchFire(g) {
  const s = g.s, r = rookOf(g); s.watch = 0; if (!r || s.ammo.rifle <= 0 || s.over) return false;
  let t = null, bd = CLOSE.watch * CLOSE.watch;
  for (const e of s.ents) { if (!tagLive(e) || !(e.tag || e.st === ST.ALERT)) continue; const dx = px(g, e.b) - px(g, r[0].b), dz = pz(g, e.b) - pz(g, r[0].b), d = dx * dx + dz * dz; if (d < bd && los(g, r[0], e)) { bd = d; t = e; } }
  if (!t) return false;
  s.fired = 0; s.res = { steps: 0, verb: VERB.WATCH, actor: -1, firstHit: -1, drag: -1, proj: -1, kind: 'enemy', movers: [] };
  const b = fireShot(g, r[0], 'rifle', 0, 1, partBody(g, t, 2)); s.res.actor = b; s.res.proj = b;
  radio(g, 'ROOK', 'Overwatch. Taking the shot.');
  return true;
}
function dragTarget(g) {`,
);
// applyAction
rep('function applyAction(g, verb, qx, qz) {', 'function applyAction(g, verb, qx, qz, part) {');
rep(
  '  const needAim = verb !== VERB.HIDE && verb !== VERB.FREE && verb !== VERB.BOX;',
  '  const needAim = verb !== VERB.HIDE && verb !== VERB.FREE && verb !== VERB.BOX && verb !== VERB.GRAB && verb !== VERB.HOLDUP && verb !== VERB.CHOKE && verb !== VERB.TALK && verb !== VERB.WATCH;',
);
rep(
  '  const mu = Math.sqrt((0.8 + s.up.grip) * 0.8);\n  s.fired = 0;',
  `  const mu = Math.sqrt((0.8 + s.up.grip) * 0.8);
  part = part | 0; let extra = 0, tgt = null; const shotV = verb === VERB.DART || verb === VERB.HEAVY || verb === VERB.RIFLE, tx = F[oo + O.PX] + ax, tz = F[oo + O.PZ] + az;
  if (shotV && part >= 1 && part <= 4) { tgt = aimEnt(g, tx, tz, 1.0); if (tgt) { extra = o.cls === 'sniper' && tgt.tag ? 0 : 1; if (s.ap < COST[verb] + extra) return false; } } // a called shot costs one more point; Rook calls shots on tagged targets for nothing
  if (verb === VERB.TAG) { tgt = aimEnt(g, tx, tz, 1.5, (e) => !e.tag && tagLive(e) && los(g, o, e)); if (!tgt || (px(g, tgt.b) - F[oo + O.PX]) ** 2 + (pz(g, tgt.b) - F[oo + O.PZ]) ** 2 > CLOSE.tag * CLOSE.tag) return false; }
  if (verb === VERB.SYNC) { tgt = aimEnt(g, tx, tz, 1.5, (e) => e.tag && tagLive(e)); if (!tgt) return false; }
  s.fired = 0;`,
);
// replace dart/heavy and rifle blocks
{
  const a = s.indexOf('  } else if (verb === VERB.DART || verb === VERB.HEAVY) {'),
    b = s.indexOf('  } else if (verb === VERB.DECOY || verb === VERB.CHARGE) {');
  if (a < 0 || b < a) throw new Error('shot block');
  s =
    s.slice(0, a) +
    `  } else if (shotV) {
    const b = fireShot(g, o, verb === VERB.DART ? 'dart' : verb === VERB.HEAVY ? 'heavy' : 'rifle', dx, dz, tgt ? partBody(g, tgt, part) : -1);
    s.res.actor = b; s.res.proj = b;
` +
    s.slice(b);
}
rep(
  `      hitEntity(g, hb, imp, ob, 'shove');
      noise(g, F[oo + O.PX] + dx, F[oo + O.PZ] + dz, 4, 'shove');`,
  `      const he = entOfBody(g, hb), quiet = he && isG(he) && canAct(he) && behind(g, he, F[oo + O.PX], F[oo + O.PZ]); // a shove from behind makes no sound
      hitEntity(g, hb, imp, ob, 'shove');
      if (!quiet) noise(g, F[oo + O.PX] + dx, F[oo + O.PZ] + dz, 4, 'shove');`,
);
rep(
  '  }\n  s.ap -= COST[verb];\n  return true;',
  `  } else if (verb === VERB.GRAB) { holdEnt(g, grabT(g), o, 'grab');
  } else if (verb === VERB.HOLDUP) { const e = holdT(g); faceBody(w, ob, px(g, e.b) - F[oo + O.PX], pz(g, e.b) - F[oo + O.PZ]); holdEnt(g, e, o, 'hold');
  } else if (verb === VERB.CHOKE) { const e = chokeT(g); armsTo(w, e, 0); e.held = 0; stunEnt(g, e, 'choke', ob); e.stun = CLOSE.chokeStun;
  } else if (verb === VERB.TALK) { question(g, talkT(g));
  } else if (verb === VERB.TAG) { tgt.tag = 1; s.tagged = 1;
  } else if (verb === VERB.WATCH) { s.watch = 1;
  } else if (verb === VERB.SYNC) {
    // Moth's dart goes for the head of the tagged enemy aimed at; Rook's round goes for the body of the nearest other tagged enemy he can see, or the same one
    const r = rookOf(g); let t2 = null, bd = 1e18;
    for (const e of s.ents) { if (e === tgt || !e.tag || !tagLive(e) || !los(g, r[0], e)) continue; const ddx = px(g, e.b) - px(g, r[0].b), ddz = pz(g, e.b) - pz(g, r[0].b), d = ddx * ddx + ddz * ddz; if (d < bd) { bd = d; t2 = e; } }
    if (!t2) t2 = tgt;
    const b = fireShot(g, o, 'dart', dx, dz, partBody(g, tgt, 1)); fireShot(g, r[0], 'rifle', 0, 1, partBody(g, t2, 2));
    s.aps[r[1]] -= 2; s.res.actor = b; s.res.proj = b;
  }
  s.ap -= COST[verb] + extra;
  return true;`,
);
// found bodies and held comrades
rep(
  "if ((f.t !== 'guard' && f.t !== 'heavy') || f === e || (f.st !== ST.STUN && f.st !== ST.DOWN) || f.foundBy) continue;",
  "if ((f.t !== 'guard' && f.t !== 'heavy') || f === e || (f.st !== ST.STUN && f.st !== ST.DOWN && f.st !== ST.HELD) || f.foundBy) continue;",
);
rep(
  '      if (d > 0) { f.foundBy = e.id + 1; if (e.st === ST.CALM',
  "      if (d > 0 && f.st === ST.HELD) { if (e.st !== ST.ALERT) { e.lk = [Math.round(px(g, f.b) * 100) / 100, Math.round(pz(g, f.b) * 100) / 100]; e.seen = 1; setAlert(g, e); } continue; } // a comrade with its hands up gives the game away\n      if (d > 0) { f.foundBy = e.id + 1; bark(g, e, 'Man down!'); if (e.st === ST.CALM",
);
rep('  if (r.steps % 10 === 0) sightSample(g);', '  if (r.steps % 10 === 0) { sightSample(g); barkScan(g); }');
rep(
  '  if (r.drag >= 0) w.cutJoint(r.drag);\n  sightSample(g);',
  '  if (r.drag >= 0) w.cutJoint(r.drag);\n  sightSample(g); barkScan(g);',
);
rep(
  "  else if (s.phase === 'enemy') afterEnemy(g);",
  "  else if (s.phase === 'enemy') { if (s.watch && overwatchFire(g)) return; afterEnemy(g); }",
);
rep(
  'w.wakeIsland(e.b); e.st = ST.SUSP; e.inv = [x, z]; e.susT = 3; e.sus = 60; e.foundBy = 0;',
  'w.wakeIsland(e.b); e.st = ST.SUSP; e.inv = [x, z]; e.susT = 3; e.sus = 60; e.foundBy = 0; e.miss = 0; armsTo(w, e, 0);',
);
rep(
  '  const s = g.s, o = op(g);\n  // state upkeep\n',
  `  const s = g.s, o = op(g);
  // holds run down; a guard whose captor has gone, or whose time is up, breaks free and shouts
  for (const e of s.ents) if (e.st === ST.HELD) {
    const c = s.ents[e.hby], keep = e.hk === 'grab' ? CLOSE.grabKeep : CLOSE.holdKeep, dx = px(g, c.b) - px(g, e.b), dz = pz(g, c.b) - pz(g, e.b);
    if (--e.held <= 0 || !alive(c) || c.hidden >= 0 || dx * dx + dz * dz > keep * keep) releaseHeld(g, e, c);
  }
  // state upkeep
`,
);
rep(
  '    e.seen = 0;\n  }\n',
  '    e.seen = 0;\n  }\n  if (--s.checkIn <= 0) { s.checkIn = CLOSE.checkEvery; checkIn(g); }\n  barkScan(g); s.tagged = 0; s.watch = 0;\n',
);
rep(
  "  if (c[0] === 'a') { if (!applyAction(g, c[1], c[2], c[3])) return false; }",
  "  if (c[0] === 'a') { if (!applyAction(g, c[1], c[2], c[3], c[4])) return false; }",
);
rep(
  'e.hidden, e.hp, e.stance, e.limp, e.noGun]), g.s.turn,',
  'e.hidden, e.hp, e.stance, e.limp, e.noGun, e.tag | 0, e.held | 0, e.asked | 0, e.miss | 0]), g.s.checkIn, g.s.codeIns, g.s.watch, g.s.talks, g.s.barkN, g.s.turn,',
);
rep('function preview(g, verb, qx, qz) {', 'function preview(g, verb, qx, qz, part) {');
rep(
  "  if (!cmd(c, ['a', verb, qx, qz])) return null;",
  "  if (!cmd(c, part ? ['a', verb, qx, qz, part] : ['a', verb, qx, qz])) return null;",
);
rep(
  'RIFLE, rifleNoise, nextOp, canMode };',
  'RIFLE, rifleNoise, nextOp, canMode, CLOSE, PARTN, isG, tagLive, behind, los, grabT, holdT, chokeT, talkT, rookOf, syncOk, aimEnt, aimExtra, partBody, barkScan, checkIn };',
);
// the left arm comes down when a guard plans again
rep(
  '      if (e.rig && !e.limp[2]) w.hingeTarget(e.rig.h[2],',
  '      if (e.rig && !e.limp[1]) w.hingeTarget(e.rig.h[1], 0);\n      if (e.rig && !e.limp[2]) w.hingeTarget(e.rig.h[2],',
);
fs.writeFileSync('game.js', s);
