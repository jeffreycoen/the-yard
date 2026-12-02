// game.js, part: time running in the yard, the wait, focus and the movement stick. The parts are joined in the order src/sources.json lists and share one scope.
// =============================== DRIVER: log, replay, hash =================================
// =============================== AUTO-PAUSE: time runs, and stops itself =================================
// With it on (the yard only), there are no turns. Every action Rook takes runs in the same time as the zombie: an action point is
// LIVE.ap steps of time (a turn's 7 s over 3 points), and the zombie moves through that much time while he acts. Wait lets one point
// of time pass with Rook still. Time stops by itself, mid-stride if need be, when something happens that a player would want to
// answer: it comes within reach, it goes down or gets up, it is hit. Every 7 s of time counts as a turn passing.
const LIVE = { slice: 15, ap: Math.round(ZD.dur / AP_MAX), near: 1.6 };
function applyLive(g, on) {
  const s = g.s;
  if (!s.yard || s.over || s.res || s.phase !== 'player') return false;
  s.live = on === 2 ? 2 : on ? 1 : 0;
  if (s.live) {
    s.ap = AP_MAX;
    s.aps[s.sel] = AP_MAX;
  }
  return true;
}
function liveGo(g, pts, n) {
  // the zombie's time for this action (or n steps of running time): it goes for Rook for as long as that lasts
  const s = g.s,
    steps = n || LIVE.ap * pts;
  s.ap = AP_MAX;
  s.aps[s.sel] = AP_MAX;
  if (s.live === 2) s.focus = Math.min(FOCUS.max, (s.focus == null ? FOCUS.max : s.focus) + (FOCUS.fill * steps) / 60);
  s.liveT = (s.liveT | 0) + steps;
  while (s.liveT >= ZD.dur) {
    s.liveT -= ZD.dur;
    s.turn++;
  }
  zInflow(g, steps); /* (version 106) the dead wandering in from outside */
  for (const e of zEnts(g)) liveGoZ(g, e, steps);
}
function liveGoZ(g, e, steps) {
  const s = g.s; // one zombie's orders for this slice of time
  if (!e || !canAct(e) || s.peace || s.still) return;
  const p = planZ(g, e);
  if (!p) return;
  const cr = zOf(g, e);
  if (p.ty === 'zrise') {
    e.fellT = (e.fellT | 0) + steps;
    if (e.fellT >= ZD.rise * ZD.dur && !(s.yard && seesZ(g, e))) zRiseNow(g, e);
    /* the rule stands it up only while he cannot see it: in his sight it never rises by rule */ p.tx = p.ex;
    p.tz = p.ez;
  } else e.fellT = 0; // fallen: it lies ZD.rise turns of time, then the rule stands it up
  // an order of its own lasts one point of time (LIVE.ap steps) whatever slices the time comes in, so its checks at the start of each order
  // (how it is doing, whether to drop and crawl) keep their spacing; until: the step where this slice of time runs out and it stands still in time
  if (e.act && e.act.ty === 'zgo' && e.act.until != null) {
    e.act.until = e.act.t + steps;
    e.act.tx = p.tx;
    e.act.tz = p.tz;
    e.act.corner = zCorner(p);
  } else e.act = { ty: 'zgo', t: 0, dur: LIVE.ap, until: steps, tx: p.tx, tz: p.tz, corner: zCorner(p) };
  e.park = 0;
  e.still = 0;
  e.run = 0;
  if (!s.lw || e.id === s.zIdx) s.lw = {};
  s.lw[e.id] = {
    falls: e.falls | 0,
    rising: e.rises | 0,
    hp: JSON.stringify(cr.hp || {}),
    near: zDist(g, e) < LIVE.near ? 1 : 0,
    st: e.st,
  }; /* what each zombie was like when its time started, for the auto-pause */
}
function zDist(g, e) {
  const m = zOf(g, e),
    o = op(g);
  return m && o ? Math.hypot(m.hull.pos.x * MS - px(g, o.b), m.hull.pos.z * MS - pz(g, o.b)) : 99;
}
function liveDist(g) {
  const ze = zNear(g),
    cr = ze ? zOf(g, ze) : zOf(g),
    o = op(g);
  return cr && o ? Math.hypot(cr.hull.pos.x / 4 - px(g, o.b), cr.hull.pos.z / 4 - pz(g, o.b)) : 99;
}
function applyWait(g, n, sx, sz, ax, az, fv, fq0, fq1, fp, fy, fr, hx, hz) {
  const s = g.s;
  if (s.arrive) {
    sx = sz = null; /* (version 128) driving in: the sticks and buttons do nothing (jeep.js) */
    ax = az = fv = hx = hz = 0;
  }
  s.faceH = hx || hz ? [hx, hz] : null;
  /* strafe: the way he keeps facing while the stick moves him (version 65) */ if (
    !s.live ||
    s.over ||
    s.res ||
    s.phase !== 'player'
  )
    return false;
  s.fired = 0;
  s.res = {
    steps: 0,
    verb: -3,
    actor: -1,
    firstHit: -1,
    drag: -1,
    proj: -1,
    kind: 'player',
    movers: [],
    slice: n > 0 ? Math.min(LIVE.ap, n | 0) : 0,
  };
  liveGo(g, 1, s.res.slice);
  const o = op(g);
  const shut = s.hide && !s.hide.worn; // (version 109) shut in a place to hide: he stays as he is, and does not attack from in there (hide.js)
  if (shut || s.hide) {
    fv = 0;
    s.pf = null;
  }
  if (o && sx != null && o.hidden < 0 && o.st !== ST.DOWN && !shut) {
    const l = Math.hypot(sx, sz);
    s.stick = l > 0.5 ? [sx / Math.max(100, l), sz / Math.max(100, l)] : null;
    if (s.stick && !o.stk) {
      o.fr0 = o.fr0 != null ? o.fr0 : g.w.F[o.b * S + O.FR];
      o.stk = 1;
      g.w.F[o.b * S + O.FR] = 0;
    }
  } else s.stick = null;
  s.aimd = (ax || az) && !shut ? [ax, az] : null;
  s.aimTb = null;
  s.aimFy = s.aimd && fy != null ? fy / 1e5 : null;
  s.aimX = fr ? fr / 100 : null; // fy, fr: the line up or down to the spot aimed at (hundred-thousandths of a radian) and its range (cm), from the muzzle
  if (fv && o && alive(o) && !(s.cool > 0) && !s.pf)
    s.pf = { fv, fq0, fq1, fp, fy: fy == null ? null : fy, fr: fr || 0, ax, az, t0: s.steps | 0 }; // fy: a FOCUS shot's own line up or down (hundred-thousandths of a radian), picked on the target as Rook sees it // an attack: with a gun he first brings the rifle onto the line, then fires
  if (s.pf && o && alive(o)) {
    const P = s.pf,
      wp0 = s.kit.ready[wSlot(P.fv)],
      isG = wp0 && WPN[wp0.id] && WPN[wp0.id].c === 'gun' && s.yard && gunOk(g, o);
    if (isG) {
      s.aimd = P.fy != null && (P.ax || P.az) ? [P.ax, P.az] : [P.fq0, P.fq1];
      if (P.fy != null) {
        s.aimFy = P.fy / 1e5;
        s.aimX = P.fr ? P.fr / 100 : null;
      } else if (P.fp >= 1 && P.fp <= 6) {
        const F0 = g.w.F,
          tg = aimEnt(g, F0[o.b * S + O.PX] + P.fq0 / Q, F0[o.b * S + O.PZ] + P.fq1 / Q, 1.0);
        if (tg) s.aimTb = partBody(g, tg, P.fp);
      }
      if (!(P.fp >= 1 && P.fp <= 6)) {
        const F0 = g.w.F,
          rb = rigAim(g, F0[o.b * S + O.PX] + P.fq0 / Q, F0[o.b * S + O.PZ] + P.fq1 / Q);
        if (rb >= 0) {
          s.aimTb = rb;
          s.aimFy = null;
        } /* the aim set down on a rig's rope where it is made fast: the shot is laid on the rope there, not on the ground under it (rigs.js) */
      }
    }
    // (version 173) only a FOCUS shot at a called part waits for the bore to settle on its line (GUNB.tolF); ATTACK goes as soon as the rifle is near it, as before
    // version 162 (that wait, on every shot, held ATTACK back up to 1.5 s and landed no more heads)
    if (!isG || gunOnLine(g, o, P.fy != null && P.fp >= 1 && P.fp <= 6 ? P.fr / 100 || 10 : 0) || (s.steps | 0) - P.t0 >= GUNB.wait) {
      s.pf = null;
      fv = P.fv;
      fq0 = P.fq0;
      fq1 = P.fq1;
      fp = P.fp;
    } else fv = 0;
  } else s.pf = null;
  if (fv && o && alive(o) && !(s.cool > 0)) {
    // the attack itself: the ready weapon, along the aim. A called part spends focus.
    const called = fp >= 1 && fp <= 6;
    if (!called || (s.focus == null ? FOCUS.max : s.focus) >= FOCUS.cost) {
      const sl = s.res;
      s.res = null;
      s.ap = AP_MAX;
      s.aps[s.sel] = AP_MAX;
      if (applyAction(g, fv, fq0, fq1, called ? fp : 0)) {
        s.res.slice = sl.slice;
        s.res.att = 1;
        const wp = s.kit.ready[wSlot(fv)];
        s.cool = Math.round(60 * FOCUS.cool * (wp ? WPN[wp.id].ap : 1));
        if (called) s.focus = (s.focus == null ? FOCUS.max : s.focus) - FOCUS.cost;
      } else s.res = sl;
      s.ap = AP_MAX;
      s.aps[s.sel] = AP_MAX;
    }
  }
  return true;
} // n: a slice of running time, in steps; sx, sz: the movement stick, -100 to 100 each, in the world's own directions; ax, az: the aim stick; fv, fq0, fq1, fp: an attack (weapon verb, aim, called part)
// FOCUS (two-stick play): time stops while parts are picked, then the called shots play out slowed. Each called shot spends FOCUS.cost of a FOCUS.max meter,
// which fills FOCUS.fill a second. Between attacks the weapon needs FOCUS.cool seconds per point the action used to cost. All four numbers are my guesses.
const FOCUS = { max: 100, cost: 34, fill: 10, cool: 0.35 };
// THE MOVEMENT STICK (time running). While it is held Rook goes where it points, as fast as it is pushed: the ground's grip speeds him up and slows him
// down as in a Move (walkStep), and his sliding friction is off while his feet carry him. Full push is STICK.v for his stance. Let go and he eases to a stop.
// It costs time, not action points. Speeds are my guesses at a person's: a sprint standing, a quick crouched walk, a crawl.
const STICK = {
  v: [5.0, 1.6, 0.5],
  noise: 2.0,
  acc: 3.5,
  brake: 4.5,
  turn: 7,
  turnAim: 10,
}; /* acc, brake: how hard he speeds up and pulls up, m/s/s; the stick's push is squared, so half a push is a walk (1.25 m/s) and a full push a sprint */ /* turn, turnAim: the fastest he turns his body, walking and bringing the rifle round, rad/s (a person turns half round in about half a second; my guess) */ /* acc: the hardest a person's feet push him up to speed on good ground, m/s/s (a guess near a sprinter's start); the snow's grip still caps it */
