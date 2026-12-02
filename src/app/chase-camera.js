// app.js, part: the chase camera. The parts are joined in the order src/sources.json lists and share one scope.
// (version 158) THE CHASE CAMERA, an option in the menu (Jeff: "can we try a chase cam as an option? like a 3rd person following camera?"). A lens with
// perspective (cam.js persp) set behind him and above, looking past him along A.chaseYaw. The right stick swings the view and his aim together: across turns
// it, up and down carries the aim farther or nearer along the middle of the view. The left stick moves him the way it is pushed, seen from behind him, and
// he keeps facing the aim, so pushing it sideways steps him sideways. On a keyboard: Q and E turn the view, the mouse aims. The overhead view is unchanged.
const CHASE = { dist: 6.2, distTall: 8.5, pitch: 0.4, fov: 1.0, ahead: 2.2, aheadTall: 1.2, up: 0.35, turn: 2.6, reach: 14, near: 2, d0: 9, tagTurn: 6 }; // my numbers: metres, radians, per second
function chaseOn() {
  return !!(A.chase && A.g && A.g.s.live === 2 && !A.intro && !A.replay);
}
function chaseSet(on) {
  A.chase = !!on;
  try {
    localStorage.setItem('yard.chase', A.chase ? '1' : '0');
  } catch (e) {}
  if (A.chase) {
    A.chaseYaw = A.cam.yaw;
    A.chaseD = CHASE.d0;
  } else {
    A.cam.persp = 0;
    A.cam.yaw = CAMYAW;
    A.cam.zoom = defaultZoom();
    A.cam.update();
    A.ret = null;
  }
}
function chaseFwd() {
  return [-Math.sin(A.chaseYaw), -Math.cos(A.chaseYaw)];
}
// the view: behind him, looking at a point CHASE.ahead in front of him a little above his middle, drawn where he is between steps (p)
function chaseCam(p) {
  const cm = A.cam,
    o = Gm.op(A.g),
    F = A.g.w.F,
    y = o ? F[opBody() * S + 1] : 1,
    f = (A.chaseYaw == null && (A.chaseYaw = cm.yaw), chaseFwd());
  cm.persp = 1;
  cm.yaw = A.chaseYaw;
  const tall = cm.h > cm.w; /* a phone held upright: farther back, so he stands clear of the buttons */
  cm.dist = tall ? CHASE.distTall : CHASE.dist;
  cm.fov = CHASE.fov;
  cm.cpitch = CHASE.pitch;
  const ah = tall ? CHASE.aheadTall : CHASE.ahead;
  cm.tx = p[0] + f[0] * ah;
  cm.tz = p[1] + f[1] * ah;
  cm.ty = y + CHASE.up;
  cm.update();
}
// the right stick, each frame: across turns the view, up and down moves the aim along the middle of the view (rr: the weapon's reach)
function chaseAim(dt, rr) {
  if (A.chaseYaw == null) A.chaseYaw = A.cam.yaw;
  if (A.chaseD == null) A.chaseD = CHASE.d0;
  if (A.aimS) {
    const l = Math.hypot(A.aimS[0], A.aimS[1]) || 1,
      kx = (A.aimS[0] / l) * A.aimS[2],
      ky = (A.aimS[1] / l) * A.aimS[2];
    A.chaseYaw -= kx * Math.abs(kx) * CHASE.turn * dt; /* squared, so a small push turns slowly for fine aim */
    A.chaseD = Math.max(CHASE.near, Math.min(rr, A.chaseD - ky * Math.abs(ky) * CHASE.reach * dt));
    A.mouseAim = null;
  }
  if (!A.mouseAim) {
    const f = chaseFwd();
    A.ret = [f[0] * A.chaseD, f[1] * A.chaseD];
  }
}
// a held tag: the view swings round onto it
function chaseTag(dt) {
  if (!A.ret) return;
  const want = Math.atan2(-A.ret[0], -A.ret[1]);
  let d = want - A.chaseYaw;
  d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
  A.chaseYaw += d * Math.min(1, CHASE.tagTurn * dt);
}
// the left stick seen from behind him: up is the way the view looks, across is to its right
function chaseStick(dx, dy) {
  const f = chaseFwd(),
    r = [-f[1], f[0]];
  return [r[0] * dx - f[0] * dy, r[1] * dx - f[1] * dy];
}
