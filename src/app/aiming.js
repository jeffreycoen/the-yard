// app.js, part: aiming at a point, a figure or a part. The parts are joined in the order src/sources.json lists and share one scope.
// with time running, the slices of running time do not count as something going on: aiming and orders stay open through them
function RB(s) {
  return !!(s.res && !(s.live && s.res.slice));
}
function canAim() {
  const g = A.g;
  return (
    !RB(g.s) &&
    !g.s.over &&
    !g.s.pick &&
    !A.modal &&
    g.s.phase === 'player' &&
    !A.run &&
    !chainFull() &&
    PG().s.ap > 0 &&
    !A.replay &&
    Gm.availableVerbs(PG()).indexOf(A.verb) >= 0 &&
    !NOAIM[A.verb]
  );
}
const NOAIM = {
  [VERB.HIDE]: 1,
  [VERB.FREE]: 1,
  [VERB.BOX]: 1,
  [VERB.GRAB]: 1,
  [VERB.HOLDUP]: 1,
  [VERB.CHOKE]: 1,
  [VERB.TALK]: 1,
  [VERB.WATCH]: 1,
  [VERB.SEARCH]: 1,
  [VERB.MED]: 1,
  [VERB.LEAVE]: 1,
  [VERB.LOOT]: 1,
  [VERB.PRY]: 1,
  [VERB.LIFT]: 1,
};
const isShot = (v) => v === VERB.DART || v === VERB.HEAVY || v === VERB.RIFLE || v === VERB.W1 || v === VERB.W2;
const isGunV = (g, v) => {
  if (v !== VERB.W1 && v !== VERB.W2) return false;
  const wp = g.s.kit.ready[v - VERB.W1];
  return !!wp && Gm.WPN[wp.id].c === 'gun';
};
function vname(g, v) {
  if (v === VERB.LIFT) {
    const c = Gm.liftChance(g);
    return 'Lift' + (c ? ' ' + c.p + '%' : '');
  }
  if (v === VERB.PRY) {
    const c = Gm.pryChance(g);
    return 'Pry' + (c ? ' ' + c.p + '%' : '');
  }
  if (v === VERB.W1 || v === VERB.W2) {
    const wp = g.s.kit.ready[v - VERB.W1];
    return wp ? Gm.WPN[wp.id].n : 'Empty';
  }
  return Gm.VERBN[v];
}
// the body part called for the shot in hand, or 0 when the aim is not on a jointed enemy
function aimPart() {
  return A.part && A.aim && isShot(A.verb) && Gm.aimExtra(PG(), A.verb, A.aim[0], A.aim[1], A.part) >= 0 ? A.part : 0;
}
function aimCost() {
  const p = aimPart();
  return Gm.vcost(PG(), A.verb) + (p ? Gm.aimExtra(PG(), A.verb, A.aim[0], A.aim[1], p) : 0);
}
function verbRange(v) {
  const g = PG(),
    o = Gm.op(g);
  if (v === VERB.MOVE || v === VERB.DRAG) return Gm.dashMax(g) * (o.hidden >= 0 ? 0.6 : 1);
  if (v === VERB.DECOY || v === VERB.CHARGE) return 14;
  if (v === VERB.SHOVE) return 1.56;
  return 0;
}
function setAimWorld(wx, wz, sticky) {
  const p = aimPos();
  let ax = wx - p[0],
    az = wz - p[1];
  const l = Math.hypot(ax, az);
  if (l < 0.3) return;
  const mx = verbRange(A.verb) || (A.verb === VERB.TAG ? 30 : 26),
    mn = A.verb === VERB.SHOVE ? 1.56 : 0;
  let d = Math.min(l, mx);
  if (mn) d = mn;
  ax = (ax / l) * d;
  az = (az / l) * d;
  A.aim = Gm.quantAim(ax, az);
  A.aimW = [p[0] + ax, p[1] + az];
  if (sticky) A.sticky = true;
  A.uiKey = '';
}
function setAimScreen(x, y, sticky) {
  // a tap on a figure's drawn body aims at that figure: a point on its chest or head lies over ground well behind it
  if (isShot(A.verb)) {
    const g = A.g,
      w = g.w,
      F = w.F,
      I = w.I,
      NI = G.core.NI,
      IO = G.core.IO,
      SS = G.core.S;
    let best = null,
      bd = 48 * 48;
    for (const e of g.s.ents) {
      if (!(e.rig || e.t === 'zdead') || !Gm.alive(e) || e.t === 'op' || !e.parts || !(I[e.b * NI + IO.FL] & 1))
        continue;
      for (const b of e.parts) {
        const q = A.cam.project(F[b * SS], F[b * SS + 1], F[b * SS + 2]);
        const d = (q[0] - x) * (q[0] - x) + (q[1] - y) * (q[1] - y);
        if (d < bd) {
          bd = d;
          best = e;
        }
      }
    }
    if (best) {
      setAimWorld(F[best.b * SS], F[best.b * SS + 2], sticky);
      return;
    }
  }
  const wpt = A.cam.unproject(x, y, 0);
  setAimWorld(wpt[0], wpt[2], sticky);
}
function clearAim() {
  A.aim = null;
  A.aimW = null;
  A.sticky = false;
  A.prev = null;
  A.prevKey = '';
  A.uiKey = '';
}
function reAim() {
  if (A.aimW && canAim()) {
    const w = A.aimW,
      st = A.sticky;
    A.prevKey = '';
    setAimWorld(w[0], w[1], st);
  } else clearAim();
}
function confirmAim() {
  if (!A.aim || !canAim()) return false;
  if (A.chain.length) return chainGo();
  const p = aimPart();
  if (p && aimCost() > A.g.s.ap) {
    showRadio('HALDEN', 'A called shot costs one more point than is left.');
    return false;
  }
  const ok = doCmd(p ? ['a', A.verb, A.aim[0], A.aim[1], p] : ['a', A.verb, A.aim[0], A.aim[1]]);
  clearAim();
  return ok;
}
