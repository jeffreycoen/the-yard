// game.js, part: knock-downs, broken limbs, giving up, hurting the living, fire. The parts are joined in the order src/sources.json lists and share one scope.
// ---- what a weapon does to the part it strikes. The push itself is the collision; this is the wound. ----
function goCrawl(g, e, n) {
  if ((e.crawl | 0) < n) e.crawl = n;
  e.plan = null;
  rigLimp(g.w, e, true);
  g.w.wakeIsland(e.b);
}
function knockDown(g, e) {
  if (e.crawl || e.st !== ST.HUNT) return;
  e.st = ST.STUN;
  e.stun = 2;
  e.plan = null;
  rigLimp(g.w, e, true);
  g.w.wakeIsland(e.b);
}
function breakLimb(g, e, role) {
  const w = g.w;
  if (e.limp[role]) return;
  e.limp[role] = 1;
  w.hingeLimp(e.rig.h[role], true);
  w.wakeIsland(e.b);
  if (e.t === 'dead') {
    if (role >= 3) goCrawl(g, e, 1);
    return;
  }
  if (canAct(e)) bark(g, e, role >= 3 ? 'Agh! My leg!' : 'Agh! My arm!');
  if (role >= 3) {
    stunEnt(g, e, 'leg', -1);
    e.stun = 99;
  } else if (role === 2) {
    e.noGun = 1;
    giveUp(g, e);
  } else hurtSearch(g, e);
}
function giveUp(g, e) {
  // a holdout that can no longer hold its gun puts the other hand up
  if (!canAct(e)) return;
  const sh = g.s.res && g.s.res.shooter >= 0 ? g.s.res.shooter : g.s.opIdx;
  e.st = ST.HELD;
  e.held = 99;
  e.hby = sh;
  e.hk = 'yield';
  e.plan = null;
  e.sus = 0;
  if (!e.limp[1]) g.w.hingeTarget(e.rig.h[1], -2.6);
  bark(g, e, "I give up! Don't shoot!");
}
function weaponHit(g, e, role, imp, eff, se, cause) {
  const s = g.s,
    by = s.ents[se.by];
  if (se.wid === 'xbow' && !se.stuck) {
    se.stuck = 1;
    e.bolts = (e.bolts | 0) + 1;
  }
  if (s.steps - (e.pushAt | 0) > 20) e.push = 0;
  e.pushAt = s.steps;
  e.push = (e.push || 0) + imp;
  if (e.t === 'dead') {
    if (role === 0) {
      if (eff >= T.headKill) {
        if (eff >= T.tear * 1.5) tearLimb(g, e, 0, cause);
        else killEnt(g, e, cause);
      } else if (eff >= T.wound && e.st === ST.HUNT) {
        e.stag = 1;
        e.plan = null;
      }
    } else if (role > 0) {
      if (eff >= T.tear) tearLimb(g, e, role, cause);
      else if (eff >= T.limbBreak) breakLimb(g, e, role);
    }
    if (alive(e) && e.push >= T.knock) knockDown(g, e); // a hard enough push anywhere takes it off its feet; pellets add up
    return;
  }
  if (se.wid === 'knife' && by && canAct(e) && e.st !== ST.ALERT && behind(g, e, px(g, by.b), pz(g, by.b))) {
    killEnt(g, e, cause);
    if (s.res) s.res.hush = e.id;
    return;
  } // a knife from behind is silent and final
  if (role === 0) {
    if (eff >= T.headKill) {
      if (eff >= T.tear * 1.5) tearLimb(g, e, 0, cause);
      else killEnt(g, e, cause);
    } else if (eff >= T.wound) stunEnt(g, e, cause, -1);
  } else if (role > 0) {
    if (eff >= T.tear) tearLimb(g, e, role, cause);
    else if (eff >= T.limbBreak) breakLimb(g, e, role);
    else if (eff >= T.wound) {
      if (canAct(e)) bark(g, e, 'Agh!');
      hurtSearch(g, e);
    }
  } else if (eff >= (e.t === 'heavy' ? T.gKill * 1.3 : T.gKill)) killEnt(g, e, cause);
  else if (eff >= T.wound) {
    if (!e.bleed) e.bleed = 3;
    if (canAct(e)) bark(g, e, "Agh! I'm hit!");
    if (imp >= T.knock) {
      stunEnt(g, e, cause, -1);
      e.stun = 2;
    } else hurtSearch(g, e);
  }
}
function hurtOp(g, e, dmg, cause) {
  if (g.s.steps - (e.hurtAt | 0) <= 30) return;
  e.hp -= dmg;
  e.hurtAt = g.s.steps;
  g.s.hits = (g.s.hits | 0) + 1;
  if (e.hp <= 0) {
    e.hp = 0;
    killEnt(g, e, cause);
  } else radio(g, 'HALDEN', 'You are hit (' + cause + '). ' + e.hp + ' of 3 left.');
}
// fire on the ground: it burns whoever stands in it, and its noise and light draw the dead in
function burnTick(g) {
  const s = g.s;
  if (!s.fires) return;
  for (const f of s.fires)
    for (const e of s.ents) {
      if (!alive(e) || !(e.rig || e.t === 'op') || !(g.w.I[e.b * NI + IO.FL] & FL.F_ACTIVE)) continue;
      const dx = px(g, e.b) - f[0],
        dz = pz(g, e.b) - f[1];
      if (dx * dx + dz * dz > f[2] * f[2]) continue;
      if (e.t === 'op') hurtOp(g, e, 1, 'fire');
      else killEnt(g, e, 'fire');
    }
}
function burn(g, x, z) {
  const s = g.s;
  if (!s.fires) s.fires = [];
  s.fires.push([Math.round(x * 100) / 100, Math.round(z * 100) / 100, FIRE.r, FIRE.turns]);
  noise(g, x, z, FIRE.noise, 'fire');
  burnTick(g);
}

// =============================== ACTIONS =================================
const Q = 1000; // aim quantum (millimetres)
function quantAim(ax, az) {
  return [Math.round(ax * Q), Math.round(az * Q)];
}
function opNear(g, kinds, maxD, filter) {
  const o = op(g);
  const ox = px(g, o.b),
    oz = pz(g, o.b);
  let best = null,
    bd = maxD * maxD;
  const pk = g.s.useT != null ? g.s.ents[g.s.useT] : null; // (version 160) the thing picked with NEXT, when it is one of these and in reach
  if (pk && pk !== o && pk.b != null && kinds.indexOf(pk.t) >= 0 && (!filter || filter(pk)) && (px(g, pk.b) - ox) ** 2 + (pz(g, pk.b) - oz) ** 2 < bd) return pk;
  for (const e of g.s.ents) {
    if (kinds.indexOf(e.t) < 0 || e === o) continue;
    if (filter && !filter(e)) continue;
    const dx = px(g, e.b) - ox,
      dz = pz(g, e.b) - oz,
      d = dx * dx + dz * dz;
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  return best;
}

/* ---- YARD ITEMS: tools, skills, and things that open the way they really would ----
   The locker is a steel box fixed to the slab. Its door is a separate body on a real hinge, held shut by a latch that is a
   joint with a breaking force. Prying is a lever: the hand pushes the far end of the bar, the bar bears on the frame, and the
   tip pushes the door edge with the hand force times handle length over tip length. The hand force is what the feet can hold
   on this ground times a share set by Brawn; how short the tip seats is set by Mechanics. The solver decides whether the
   latch lets go. The bar stops pushing once the door edge has moved further than the tip can follow. Every number is a guess. */
