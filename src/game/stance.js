// game.js, part: standing, crouching and lying down. The parts are joined in the order src/sources.json lists and share one scope.
function packOver(o) {
  return Math.max(0, ((o && o.load) | 0) - PACK.free);
}
function dashMax(g) {
  const o = op(g);
  return (
    6 *
    (1 + g.s.up.dash) *
    (o && o.hidden < 0 ? STN_DASH[o.stance | 0] : 1) *
    Math.max(0.4, 1 - PACK.slow * packOver(o))
  );
}
function setStanceBody(g, o, n) {
  const w = g.w,
    b = o.b,
    k = b * S,
    h = STN_H[n];
  w.F[k + O.HX] = h[0];
  w.F[k + O.HY] = h[1];
  w.F[k + O.HZ] = h[2];
  w.setPos(b, w.F[k + O.PX], h[1] + 0.002, w.F[k + O.PZ]);
  o.stance = n;
  w.wake(b);
  gunStance(g, o);
}
function stanceCost(g) {
  return g.s.stanceFree ? 0 : 1;
}
function canStance(g, n) {
  const s = g.s,
    o = op(g);
  return !(
    s.drive /* (version 103) seated in the jeep */ ||
    s.hide /* (version 106) hidden, or under the box (hide.js) */ ||
    s.over ||
    s.pick ||
    s.phase !== 'player' ||
    s.res ||
    !o ||
    !alive(o) ||
    o.hidden >= 0 ||
    n === o.stance ||
    !(n >= 0 && n <= 2) ||
    s.ap < stanceCost(g) ||
    s.ap <= 0
  );
}
// change stance: the first change each turn is free, later ones cost one action point
function applyStance(g, n) {
  if (!canStance(g, n)) return false;
  const s = g.s,
    o = op(g);
  s.ap -= stanceCost(g);
  s.stanceFree = false;
  setStanceBody(g, o, n);
  s.fired = 0;
  s.res = { steps: 0, verb: -2, actor: o.b, firstHit: -1, drag: -1, proj: -1, kind: 'player', movers: [o.b] };
  return true;
}
