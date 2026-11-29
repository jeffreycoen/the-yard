// game.js, part: the survivor's walking pace on the ground. The parts are joined in the order src/sources.json lists and share one scope.
// MOVING AT A PERSON'S PACE (the yard). Rook has no legs in the engine: he is one body on the ground, and his feet are stood in for by the
// ground's grip. Each step the ground pushes him toward his walking speed, no harder than PACE.acc and no harder than the grip allows, and he
// eases to a stop at the point. His speed is set so every Move, from start to stop, takes the action's own time (one point, 2.3 s): 2 m is a stroll
// at 0.9 m/s, 4 m a jog at 2 m/s, the 6 m most a standing Move allows is a hard run peaking at 4.5 m/s. PACE.acc is my guess at how hard a
// person starts and stops (sprinters manage more).
const PACE = { acc: 4.5, end: 0.1 };
function paceFor(d, a) {
  const T = LIVE.ap * DT - PACE.end,
    q = a * a * T * T - 4 * a * d;
  return q > 0 ? (a * T - Math.sqrt(q)) / 2 : (a * T) / 2;
} // the top speed that covers d in time T, speeding up and slowing down at a
function walkStep(g) {
  const s = g.s,
    w = g.w,
    F = w.F,
    M = s.walk,
    o = M.b * S,
    rx = M.tx - F[o + O.PX],
    rz = M.tz - F[o + O.PZ],
    r = Math.hypot(rx, rz),
    vx = F[o + O.VX],
    vz = F[o + O.VZ];
  const want = r < 0.03 ? 0 : Math.min(M.v, Math.sqrt(2 * M.a * Math.max(0, r - 0.03))),
    ux = r > 1e-6 ? rx / r : 0,
    uz = r > 1e-6 ? rz / r : 0;
  let dvx = ux * want - vx,
    dvz = uz * want - vz;
  const dv = Math.hypot(dvx, dvz),
    lim = M.a * DT;
  if (dv > lim) {
    dvx *= lim / dv;
    dvz *= lim / dv;
  }
  w.setVel(M.b, vx + dvx, F[o + O.VY], vz + dvz);
  w.wakeIsland(M.b);
  M.t = (M.t | 0) + 1;
  M.slow = Math.hypot(vx, vz) < 0.1 && M.t > 30 ? (M.slow | 0) + 1 : 0; // held up against something solid: he gives up after half a second
  if ((r < 0.03 && Math.hypot(vx + dvx, vz + dvz) < 0.02) || M.slow > 30 || M.t > LIVE.ap * 2) {
    w.setVel(M.b, 0, F[o + O.VY], 0);
    walkEnd(g);
  }
}
function walkEnd(g) {
  const M = g.s.walk;
  if (!M) return;
  g.w.F[M.b * S + O.FR] = M.fr;
  g.s.walk = null;
}
