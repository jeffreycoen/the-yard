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
    h = STN_H[n],
    foot = w.F[k + O.PY] - w.F[k + O.HY]; // (version 149) where his feet are now: on the hill too. Before, he was put back to the flat ground's height, which on the hill was inside it, and the hill threw him out
  w.F[k + O.HX] = h[0];
  w.F[k + O.HY] = h[1];
  w.F[k + O.HZ] = h[2];
  const hy = hillY(g, w.F[k + O.PX], w.F[k + O.PZ]);
  w.setPos(b, w.F[k + O.PX], (hy > 0 ? Math.max(foot, hy) : 0) + h[1] + 0.002, w.F[k + O.PZ]); // on flat ground exactly as before
  o.stance = n;
  w.wake(b);
  gunStance(g, o);
}
function stanceCost(g) {
  return g.s.stanceFree ? 0 : 1;
}
function canStance(g, n, busyOk) {
  const s = g.s,
    o = op(g);
  return !(
    s.drive /* (version 103) seated in the jeep */ ||
    s.hide /* (version 109) hidden, or under the box (hide.js) */ ||
    s.over ||
    s.pick ||
    s.phase !== 'player' ||
    (s.res && !(busyOk && s.live)) /* (version 119) busyOk: asked from the page while a slice of time runs; it is queued and starts when the slice ends */ ||
    !o ||
    !alive(o) ||
    o.hidden >= 0 ||
    n === o.stance ||
    !(n >= 0 && n <= 2) ||
    s.ap < stanceCost(g) ||
    s.ap <= 0
  );
}
// s from stance (row) to stance (column): stand, crouch, prone
const STN_T = [
  [0, 0.3, 0.8],
  [0.4, 0, 0.6],
  [1.0, 0.7, 0],
];
function stanceBusy(g, o) {
  return o && o.stDur > 0 && (g.s.steps | 0) - (o.stT0 | 0) < o.stDur;
}
// change stance: the first change each turn is free, later ones cost one action point
function applyStance(g, n) {
  if (!canStance(g, n)) return false;
  const s = g.s,
    o = op(g);
  s.ap -= stanceCost(g);
  s.stanceFree = false;
  const from = o.stance | 0;
  setStanceBody(g, o, n);
  // (version 119) a change of stance takes the time a person takes for it (my numbers, STN_T): up from lying flat to standing about 1 s, pushing up on the hands
  // and stepping through. Meanwhile he cannot set off; the figure is drawn going through it (scene.js).
  o.stFrom = from;
  o.stT0 = s.steps | 0;
  o.stDur = Math.round(STN_T[from][n] * 60);
  s.fired = 0;
  s.res = { steps: 0, verb: -2, actor: o.b, firstHit: -1, drag: -1, proj: -1, kind: 'player', movers: [o.b] };
  if (s.live) {
    s.res.slice = 2;
    liveGo(g, 1, 2);
  } /* (version 125) in running time the change is a slice like any other, two steps long. Before, it waited for him to come to rest: while he still moved
       (the stick held, a slope, a zombie on him) it never ended, and every stance press after it waited behind it, so he stayed down */
  return true;
}
