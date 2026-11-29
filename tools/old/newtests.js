// ---- push 1: speech and check-ins, moves from behind, called shots, teamwork ----
// staging helper: Moth dist metres behind (side -1) or in front (side 1) of a guard, with a clear line of fire; Rook 3 m further out. Positions are set by hand, so staged runs are not replayed.
function stageBy(seed, dist, side) {
  const g = Gm.newGame(seed),
    w = g.w,
    o = Gm.opsOf(g)[0],
    r = Gm.opsOf(g)[1];
  for (const gd of g.s.ents.filter((e) => e.t === 'guard')) {
    const gx = w.F[gd.b * S],
      gz = w.F[gd.b * S + 2],
      f = Gm.fwdOf(w, gd.b),
      x = gx + side * f[0] * dist,
      z = gz + side * f[2] * dist;
    if (
      !(
        Gm.lineFree(g.M, gx, gz, x, z) &&
        Gm.lineFree(g.M, gx + 0.6, gz + 0.6, x + 0.6, z + 0.6) &&
        Gm.lineFree(g.M, gx - 0.6, gz - 0.6, x - 0.6, z - 0.6)
      )
    )
      continue;
    const ox = w.F[o.b * S],
      oz = w.F[o.b * S + 2],
      rx = w.F[r.b * S],
      rz = w.F[r.b * S + 2];
    w.setPos(o.b, x, 0.852, z);
    w.setPos(r.b, x + side * f[0] * 3 + 0.6, 0.852, z + side * f[2] * 3);
    if (Gm.shotClear(g, o, gd) && Gm.shotClear(g, r, gd)) {
      for (let i = 0; i < 30; i++) w.step();
      g.s.noise.length = 0;
      return { g, w, gd, o, r, gx, gz, x, z, q: Gm.quantAim(gx - x, gz - z) };
    }
    w.setPos(o.b, ox, 0.852, oz);
    w.setPos(r.b, rx, 0.852, rz);
  }
  return null;
}
const sum = (res, seed) => {
  const bad = res.filter((x) => !x[1]);
  return {
    pass: bad.length === 0,
    detail: res.map((x) => (x[1] ? '✓ ' : '✗ ') + x[0]).join('; ') + ' (seed ' + seed + ')',
  };
};
const has = (g, v) => Gm.availableVerbs(g).indexOf(v) >= 0;
test('game', 'Guards speak when their state changes, and a guard that misses the radio check-in is looked for', () => {
  const res = [],
    seed = 12345,
    V = Gm.VERB,
    ST = Gm.ST;
  let g = Gm.newGame(seed);
  for (let i = 0; i < Gm.CLOSE.checkEvery; i++) Gm.cmdSync(g, ['e']);
  res.push([
    'with every post answering, the check-in on turn ' + Gm.CLOSE.checkEvery + ' is one "all quiet" line',
    g.s.barks.some((b) => b[2].indexOf('All quiet') >= 0) && g.s.checkIn === Gm.CLOSE.checkEvery,
  ]);
  res.push([
    'guards on their rounds alarm nobody in ' + Gm.CLOSE.checkEvery + ' untouched turns',
    g.s.ents.every((e) => !Gm.isG(e) || e.st === ST.CALM) && g.s.alerts === 0,
  ]);
  let a = stageBy(seed, 1.2, -1);
  if (!a) return { pass: false, detail: 'no guard to stage on seed ' + seed };
  Gm.cmdSync(a.g, ['a', V.GRAB, 0, 0]);
  Gm.cmdSync(a.g, ['a', V.CHOKE, 0, 0]);
  const n0 = a.g.s.barkN;
  a.w.setPos(a.o.b, a.g.M.start[0], 0.852, a.g.M.start[1]);
  a.w.setPos(a.r.b, a.g.M.start[0] + 1, 0.852, a.g.M.start[1]); // staging: both characters leave
  for (let i = 0; i < Gm.CLOSE.checkEvery; i++) Gm.cmdSync(a.g, ['e']);
  const sent = a.g.s.ents.filter((e) => Gm.isG(e) && e.sent);
  res.push([
    'a choked guard misses the check-in and one guard is sent to its place',
    a.gd.miss === 1 && sent.length === 1 && a.g.s.radio.some((m) => m.txt.indexOf('did not answer') >= 0),
  ]);
  res.push([
    'the guard sent says so, and guards speak as they search (' + (a.g.s.barkN - n0) + ' lines)',
    a.g.s.barks.some((b) => b[2].indexOf('not answering') >= 0),
  ]);
  a = stageBy(seed, 1.2, -1);
  Gm.cmdSync(a.g, ['a', V.GRAB, 0, 0]);
  Gm.cmdSync(a.g, ['a', V.TALK, 0, 0]);
  const code = a.g.s.codeIns;
  a.g.s.ap = 2;
  Gm.cmdSync(a.g, ['a', V.CHOKE, 0, 0]); // staging: one extra point to choke after questioning
  a.w.setPos(a.o.b, a.g.M.start[0], 0.852, a.g.M.start[1]);
  a.w.setPos(a.r.b, a.g.M.start[0] + 1, 0.852, a.g.M.start[1]);
  for (let i = 0; i < Gm.CLOSE.checkEvery; i++) Gm.cmdSync(a.g, ['e']);
  res.push([
    "with the questioned guard's code the missing guard is not noticed (code uses " +
      code +
      ' to ' +
      a.g.s.codeIns +
      ')',
    code === 2 && a.g.s.codeIns === 1 && !a.gd.miss && !a.g.s.ents.some((e) => Gm.isG(e) && e.sent),
  ]);
  return sum(res, seed);
});
test('game', 'From behind: grab, hold up, choke and question; a shove from behind is silent', () => {
  const res = [],
    seed = 12345,
    V = Gm.VERB,
    ST = Gm.ST;
  let a = stageBy(seed, 1.2, 1);
  if (!a) return { pass: false, detail: 'no guard to stage on seed ' + seed };
  res.push(['in front of a guard there is no grab and no hold up', !has(a.g, V.GRAB) && !has(a.g, V.HOLDUP)]);
  a = stageBy(seed, 1.2, -1);
  res.push(['1.2 m behind it both are offered', has(a.g, V.GRAB) && has(a.g, V.HOLDUP)]);
  Gm.cmdSync(a.g, ['a', V.GRAB, 0, 0]);
  res.push([
    'grab costs 1 point, holds the guard and makes no sound',
    a.gd.st === ST.HELD && a.g.s.ap === 2 && a.g.s.noise.length === 0 && !Gm.canAct(a.gd),
  ]);
  res.push(['a held guard can be choked or questioned', has(a.g, V.CHOKE) && has(a.g, V.TALK)]);
  Gm.cmdSync(a.g, ['a', V.CHOKE, 0, 0]);
  res.push([
    'choke costs 2 points, stuns for ' + Gm.CLOSE.chokeStun + ' turns, no sound, no alert',
    a.gd.st === ST.STUN &&
      a.gd.stun === Gm.CLOSE.chokeStun &&
      a.g.s.ap === 0 &&
      a.g.s.noise.length === 0 &&
      a.g.s.alerts === 0,
  ]);
  a = stageBy(seed, 4, -1);
  Gm.cmdSync(a.g, ['a', V.HOLDUP, 0, 0]);
  const ang = a.w.hingeAngle(a.gd.rig.h[1]);
  res.push([
    'hold up from 4 m behind: hands go up (arm at ' + ang.toFixed(2) + ' rad) and it speaks',
    a.gd.st === ST.HELD && ang < -2 && a.g.s.barks.length === 1,
  ]);
  const answers = [];
  for (let k = 0; k < 3; k++) {
    const b = stageBy(seed, 4, -1);
    b.g.s.talks = k;
    Gm.cmdSync(b.g, ['a', V.HOLDUP, 0, 0]);
    const d0 = b.g.s.ammo.dart;
    Gm.cmdSync(b.g, ['a', V.TALK, 0, 0]);
    answers.push(b.g.s.codeIns === 2 ? 'code' : b.g.s.ammo.dart === d0 + 3 ? 'kit' : 'word');
    if (k === 0) res.push(['a guard answers once', !has(b.g, V.TALK)]);
  }
  res.push(['questioning gives, in turn: ' + answers.join(', '), answers.join() === 'code,kit,word']);
  Gm.cmdSync(a.g, ['e']);
  Gm.cmdSync(a.g, ['e']);
  const mid = a.gd.st;
  Gm.cmdSync(a.g, ['e']);
  res.push([
    'the hold lasts ' + Gm.CLOSE.holdTurns + ' turns, then the guard shouts and the alarm is up',
    mid === ST.HELD &&
      a.gd.st !== ST.HELD &&
      a.g.s.alerts >= 1 &&
      a.g.s.barks.some((b) => b[2].indexOf('Over here') >= 0),
  ]);
  a = stageBy(seed, 1.2, -1);
  Gm.cmdSync(a.g, ['a', V.SHOVE, a.q[0], a.q[1]]);
  const nb = a.g.s.noise.length;
  const f = stageBy(seed, 1.2, 1);
  Gm.cmdSync(f.g, ['a', V.SHOVE, f.q[0], f.q[1]]);
  res.push([
    'a shove from behind stuns with ' + nb + ' sounds; the same shove from the front makes ' + f.g.s.noise.length,
    a.gd.st === ST.STUN && nb === 0 && f.g.s.noise.length > 0,
  ]);
  return sum(res, seed);
});
test('game', 'Called shots: head, arm and leg do what they say, for one more point', () => {
  const res = [],
    seed = 12345,
    V = Gm.VERB,
    ST = Gm.ST;
  const fire = (verb, part, side, rook) => {
    const a = stageBy(seed, 6, side);
    if (rook) Gm.cmdSync(a.g, ['c', 1]);
    const o = Gm.op(a.g),
      q = Gm.quantAim(a.gx - a.w.F[o.b * S], a.gz - a.w.F[o.b * S + 2]);
    const ap = a.g.s.ap;
    a.ok = Gm.cmdSync(a.g, part ? ['a', verb, q[0], q[1], part] : ['a', verb, q[0], q[1]]);
    a.spent = ap - a.g.s.aps[rook ? 1 : 0];
    return a;
  };
  if (!stageBy(seed, 6, 1)) return { pass: false, detail: 'no guard to stage on seed ' + seed };
  let a = fire(V.DART, 0, 1);
  res.push(['a level dart at the chest plate does nothing (1 point)', a.ok && a.gd.st !== ST.STUN && a.spent === 1]);
  a = fire(V.DART, 1, 1);
  res.push(['a dart called on the head stuns (2 points)', a.gd.st === ST.STUN && a.spent === 2]);
  a = fire(V.DART, 3, 1);
  res.push(['on the arm it drops the rifle', a.gd.noGun === 1 && a.gd.limp[2] === 1]);
  a = fire(V.DART, 4, 1);
  res.push(['on the leg the leg hangs limp', a.gd.limp[3] === 1 || a.gd.limp[4] === 1]);
  a = fire(V.DART, 4, -1);
  res.push(['a guard hit from behind turns suspicious, not on the shooter', a.gd.st === ST.SUSP && a.g.s.alerts === 0]);
  a = fire(V.RIFLE, 1, 1, true);
  res.push(["Rook's round called on the head kills", a.gd.st === ST.DOWN]);
  a = fire(V.RIFLE, 4, 1, true);
  res.push(['on the leg it tears the leg off', a.gd.limp[3] === 2 || a.gd.limp[4] === 2]);
  {
    const b = stageBy(seed, 6, 1);
    b.g.s.ap = 1;
    const ok = Gm.cmdSync(b.g, ['a', V.DART, b.q[0], b.q[1], 1]);
    res.push(['a called shot is refused with one point left', !ok && b.g.s.ammo.dart === 8]);
  }
  {
    const g = Gm.newGame(seed);
    Gm.cmdSync(g, ['a', V.DART, 0, 6000, 1]);
    res.push(['with no enemy under the aim the call is dropped and the shot costs 1', g.s.ap === 2]);
    Gm.cmdSync(g, ['c', 1]);
    Gm.cmdSync(g, ['a', V.WATCH, 0, 0]);
    Gm.cmdSync(g, ['e']);
    const r = Gm.replay(seed, g.s.log);
    res.push(['the run replays to the same hash', r.ok && Gm.hashGame(r.g) === Gm.hashGame(g)]);
  }
  return sum(res, seed);
});
test('game', 'Teamwork: tag, overwatch and the synced shot', () => {
  const res = [],
    seed = 12345,
    V = Gm.VERB,
    ST = Gm.ST;
  let a = stageBy(seed, 6, -1);
  if (!a) return { pass: false, detail: 'no guard to stage on seed ' + seed };
  res.push(['before a tag there is no sync', !has(a.g, V.SYNC)]);
  Gm.cmdSync(a.g, ['a', V.TAG, a.q[0], a.q[1]]);
  res.push([
    'tag is free and marks the guard; one tag a turn',
    a.gd.tag === 1 && a.g.s.ap === 3 && !has(a.g, V.TAG) && has(a.g, V.SYNC),
  ]);
  Gm.cmdSync(a.g, ['c', 1]);
  const qr = Gm.quantAim(a.gx - a.w.F[a.r.b * S], a.gz - a.w.F[a.r.b * S + 2]);
  Gm.cmdSync(a.g, ['a', V.RIFLE, qr[0], qr[1], 4]);
  res.push([
    'Rook calls a shot on a tagged guard for no extra point',
    a.g.s.aps[1] === 1 && (a.gd.limp[3] === 2 || a.gd.limp[4] === 2),
  ]);
  a = stageBy(seed, 6, -1);
  Gm.cmdSync(a.g, ['a', V.TAG, a.q[0], a.q[1]]);
  const am = Object.assign({}, a.g.s.ammo);
  Gm.cmdSync(a.g, ['a', V.SYNC, a.q[0], a.q[1]]);
  res.push([
    'sync takes 2 points from each, one dart and one round, and the guard goes down or out (' + Gm.STN[a.gd.st] + ')',
    a.g.s.aps[0] === 1 &&
      a.g.s.aps[1] === 1 &&
      a.g.s.ammo.dart === am.dart - 1 &&
      a.g.s.ammo.rifle === am.rifle - 1 &&
      (a.gd.st === ST.STUN || a.gd.st === ST.DOWN),
  ]);
  a = stageBy(seed, 6, -1);
  Gm.cmdSync(a.g, ['a', V.TAG, a.q[0], a.q[1]]);
  Gm.cmdSync(a.g, ['c', 1]);
  Gm.cmdSync(a.g, ['a', V.WATCH, 0, 0]);
  res.push(['overwatch costs Rook 2 points', a.g.s.aps[1] === 1 || a.g.s.ap === 1]);
  const r0 = a.g.s.ammo.rifle;
  Gm.cmdSync(a.g, ['e']);
  res.push([
    'after the enemy moves Rook fires one round at the tagged guard, if he has the line (rounds ' +
      r0 +
      ' to ' +
      a.g.s.ammo.rifle +
      ', guard ' +
      Gm.STN[a.gd.st] +
      ')',
    a.g.s.watch === 0 &&
      (a.g.s.ammo.rifle === r0 - 1
        ? a.g.s.radio.some((m) => m.who === 'ROOK')
        : !Gm.shotClear(a.g, a.r, a.gd) || !Gm.tagLive(a.gd)),
  ]);
  {
    const g = Gm.newGame(seed);
    Gm.cmdSync(g, ['c', 1]);
    Gm.cmdSync(g, ['a', V.WATCH, 0, 0]);
    const r1 = g.s.ammo.rifle;
    Gm.cmdSync(g, ['e']);
    res.push([
      'with nothing tagged or alerted in his line, overwatch holds its fire',
      g.s.ammo.rifle === r1 && g.s.turn === 2,
    ]);
  }
  return sum(res, seed);
});
