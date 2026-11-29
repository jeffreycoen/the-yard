// game.js, part: what the living say, check-ins and overwatch. The parts are joined in the order src/sources.json lists and share one scope.
// ---- guards speak: a line when a guard's state changes ----
const BK = {
  sus: ['Huh?', 'What was that?', 'Hm?'],
  search: ["Who's there?", 'Show yourself!', 'I heard something. Checking.'],
  alert: ['Contact!', 'Intruder!', 'There! I see them!'],
  lost: ['Lost them. Sweep the area.', 'Where did they go?'],
  cool: ['Nothing here.', 'Staying sharp.'],
  calm: ['Must have been the wind.', 'Just the ice settling.', 'Back to my post.'],
  wake: ['Ugh. What hit me?', 'Who did that?'],
};
function bark(g, e, txt) {
  const s = g.s;
  s.barks.push([++s.barkN, e.id, txt]);
  if (s.barks.length > 24) s.barks.shift();
}
function barkScan(g) {
  const s = g.s;
  for (const e of s.ents) {
    if (!isG(e)) continue;
    const a = e.bst,
      b = e.st;
    if (a === b) continue;
    e.bst = b;
    if (a === undefined) continue;
    let L = null;
    if (b === ST.ALERT) L = BK.alert;
    else if (b === ST.SEARCH) L = a === ST.ALERT ? BK.lost : BK.search;
    else if (b === ST.SUSP) L = a === ST.STUN ? BK.wake : a === ST.SEARCH ? BK.cool : a === ST.CALM ? BK.sus : null;
    else if (b === ST.CALM) L = a === ST.SUSP || a === ST.SEARCH ? BK.calm : null;
    if (L) bark(g, e, L[(e.id + s.turn + s.barkN) % L.length]);
  }
}
// ---- radio check-in: every few turns each post answers; a guard that cannot answer is missed and someone is sent ----
function checkIn(g) {
  const s = g.s,
    miss = s.ents.filter(
      (e) => isG(e) && !e.miss && (e.st === ST.STUN || e.st === ST.DOWN || e.st === ST.HELD || e.st === ST.GONE),
    );
  const able = s.ents.filter((e) => isG(e) && canAct(e));
  if (!able.length) return;
  if (!miss.length) {
    bark(g, able[0], 'All posts report. All quiet.');
    return;
  }
  if (s.codeIns > 0) {
    s.codeIns--;
    radio(
      g,
      'HALDEN',
      'Radio check-in. We answered for the missing with the stolen code. It works ' +
        s.codeIns +
        ' more time' +
        (s.codeIns === 1 ? '.' : 's.'),
    );
    return;
  }
  let sent = 0;
  for (const m of miss) {
    m.miss = 1;
    const act = g.w.I[m.b * NI + IO.FL] & FL.F_ACTIVE,
      mx = act ? px(g, m.b) : m.home[0],
      mz = act ? pz(g, m.b) : m.home[1];
    let best = null,
      bd = 1e18;
    for (const e of able) {
      if ((e.st !== ST.CALM && e.st !== ST.SUSP) || e.sent === s.turn) continue;
      const dx = px(g, e.b) - mx,
        dz = pz(g, e.b) - mz,
        d = dx * dx + dz * dz;
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    if (best) {
      best.st = ST.SEARCH;
      best.bst = ST.SEARCH;
      best.lk = [Math.round(mx * 100) / 100, Math.round(mz * 100) / 100];
      best.lost = 0;
      best.sent = s.turn;
      bark(g, best, 'Post ' + m.num + ' is not answering. Going to look.');
      sent++;
    }
  }
  radio(
    g,
    'HALDEN',
    'Radio check-in: ' +
      miss.length +
      (miss.length > 1 ? ' guards did' : ' guard did') +
      ' not answer. ' +
      (sent ? 'They are sending someone to look.' : 'Nobody is free to look.'),
  );
}
// overwatch: after the enemy has moved, Rook fires once at the nearest tagged or alerted enemy in his line of sight
function overwatchFire(g) {
  const s = g.s,
    r = rookOf(g);
  s.watch = 0;
  if (!s.old) return overwatchNew(g, r);
  if (!r || s.ammo.rifle <= 0 || s.over) return false;
  let t = null,
    bd = CLOSE.watch * CLOSE.watch;
  for (const tagged of [1, 0]) {
    // a tagged enemy first; failing that, an alerted one
    for (const e of s.ents) {
      if (!tagLive(e) || !(tagged ? e.tag : e.st === ST.ALERT)) continue;
      const dx = px(g, e.b) - px(g, r[0].b),
        dz = pz(g, e.b) - pz(g, r[0].b),
        d = dx * dx + dz * dz;
      if (d < bd && shotClear(g, r[0], e)) {
        bd = d;
        t = e;
      }
    }
    if (t) break;
  }
  if (!t) return false;
  s.fired = 0;
  s.res = { steps: 0, verb: VERB.WATCH, actor: -1, firstHit: -1, drag: -1, proj: -1, kind: 'enemy', movers: [] };
  const b = fireShot(g, r[0], 'rifle', 0, 1, partBody(g, t, 2));
  s.res.actor = b;
  s.res.proj = b;
  radio(g, 'ROOK', 'Overwatch. Taking the shot.');
  return true;
}
function overwatchNew(g, r) {
  // Rook alone: one shot from the ready gun at the nearest hunting dead (its head) or alerted holdout (its body) in a clear line
  const s = g.s,
    gi = r ? gunSlot(s) : -1;
  if (gi < 0 || s.over) return false;
  let t = null,
    bd = 16 * 16;
  for (const e of s.ents) {
    if (!(((e.t === 'dead' || e.t === 'zdead') && e.st === ST.HUNT) || (isG(e) && e.st === ST.ALERT))) continue;
    const dx = px(g, e.b) - px(g, r[0].b),
      dz = pz(g, e.b) - pz(g, r[0].b),
      d = dx * dx + dz * dz;
    if (d < bd && shotClear(g, r[0], e)) {
      bd = d;
      t = e;
    }
  }
  if (!t) return false;
  const wp = s.kit.ready[gi],
    W = WPN[wp.id];
  s.fired = 0;
  s.res = { steps: 0, verb: VERB.WATCH, actor: -1, firstHit: -1, drag: -1, proj: -1, kind: 'enemy', movers: [] };
  const b = fireRound(g, r[0], wp.id, 0, 1, 0, partBody(g, t, t.t === 'dead' || t.t === 'zdead' ? 1 : 2));
  s.kit.ammo[W.a]--;
  noise(g, px(g, r[0].b), pz(g, r[0].b), wpnNoise(wp), 'shot');
  if (wp.id === 'r22') wp.wear++;
  s.res.actor = b;
  s.res.proj = b;
  radio(g, 'ROOK', 'Overwatch. Taking the shot.');
  return true;
}
function dragTarget(g) {
  return opNear(
    g,
    ['guard', 'heavy', 'prisoner', 'dead'],
    1.9,
    (e) =>
      e.st === ST.STUN ||
      (e.st === ST.DOWN && e.t !== 'dead' && g.w.I[e.b * NI + IO.FL] & FL.F_ACTIVE) ||
      e.st === ST.FREE,
  );
}
