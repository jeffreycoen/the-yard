// The foot-slide check for gait.js (drawn feet): runs his feet through set moves at 60 frames a second and measures, for every foot on the ground,
// how far the point it stands on (heel, ball or the whole sole) moves, and how far its ankle had to be pulled toward the hip. Either over 1 cm is a
// foot seen to slide. Also counts steps and the longest a moving foot stayed down, so a foot that never steps shows up.
// node tools/gait-test.cjs [quiet]
require('../src/gait.js');
const GA = G.gait;
const moves = {
  'walk forward 1.3': (t) => ({ v: [0, 1.3], yaw: 0 }),
  'stroll 0.6': (t) => ({ v: [0, 0.6], yaw: 0 }),
  'run 4.5': (t) => ({ v: [0, 4.5], yaw: 0 }),
  'sprint 5': (t) => ({ v: [0, 5], yaw: 0 }),
  'sidestep right 1.0': (t) => ({ v: [1.0, 0], yaw: 0 }),
  'sidestep left 1.25': (t) => ({ v: [-1.25, 0], yaw: 0 }),
  'back up 0.75': (t) => ({ v: [0, -0.75], yaw: 0 }),
  'diagonal back 1.0': (t) => ({ v: [0.7, -0.7], yaw: 0 }),
  'crouch walk 1.0': (t) => ({ v: [0, 1.0], yaw: 0, c: 1 }),
  'crouch sidestep 1.0': (t) => ({ v: [1.0, 0], yaw: 0, c: 1 }),
  'crouch back 0.8': (t) => ({ v: [0, -0.8], yaw: 0, c: 1 }),
  'crouch fast 1.6': (t) => ({ v: [0, 1.6], yaw: 0, c: 1 }),
  'start and stop': (t) => ({ v: [0, t % 3 < 1.5 ? 1.3 : 0], yaw: 0 }),
  'turn on the spot 7 rad/s': (t) => ({ v: [0, 0], yaw: Math.min(Math.PI, Math.max(0, t % 3 - 1) * 7) * (Math.floor(t / 3) % 2 ? -1 : 1) }),
  'slow turn on the spot': (t) => ({ v: [0, 0], yaw: t * 1.2 }),
  'walk in a circle r 2': (t) => ({ v: [Math.sin(t * 0.65) * 1.3, Math.cos(t * 0.65) * 1.3], yaw: t * 0.65 }),
  // a full about-turn at walking pace (the stick flicked back): one leg may be pulled up to 3.5 cm for a moment as he spins on it (2 cm before version 154: the heel now rises further)
  'reverse sharply': (t) => ({ v: [0, t % 2 < 1 ? 1.3 : -1.3], yaw: t % 2 < 1 ? 0 : Math.PI }),
  'crouch down and up': (t) => ({ v: [0, 0], yaw: 0, c: Math.min(1, Math.max(0, Math.sin(t * 2) * 1.5 + 0.5)) }),
  'aim up standing': (t) => ({ v: [0, 0], yaw: 0, aim: t % 2 < 1 ? 1 : 0 }),
  'strafe while aiming 1.0': (t) => ({ v: [1, 0], yaw: 0, aim: 1 }),
};
const quiet = process.argv[2] === 'quiet';
let bad = 0;
for (const [name, f] of Object.entries(moves)) {
  const S = GA.make(),
    dt = 1 / 60;
  let x = 0,
    z = 0,
    yaw = 0,
    vx = 0,
    vz = 0,
    slide = 0,
    pull = 0,
    steps = 0,
    downMax = 0,
    reachMax = 0;
  const prev = [null, null],
    since = [0, 0];
  for (let k = 0; k < 600; k++) {
    const t = k * dt,
      m = f(t);
    // the game's own limits on him: speeding up 3.5 m/s/s, pulling up 4.5, turning 7 rad/s (STICK in live-time.js)
    const dvx = m.v[0] - vx,
      dvz = m.v[1] - vz,
      dl = Math.hypot(dvx, dvz),
      lim = (m.v[0] * vx + m.v[1] * vz >= 0 && Math.hypot(...m.v) >= Math.hypot(vx, vz) ? 3.5 : 4.5) * dt;
    vx += dl > lim ? (dvx * lim) / dl : dvx;
    vz += dl > lim ? (dvz * lim) / dl : dvz;
    x += vx * dt;
    z += vz * dt;
    const dy = m.yaw - yaw;
    yaw += Math.max(-7 * dt, Math.min(7 * dt, dy));
    m.v = [vx, vz];
    const o = GA.update(S, { t, x, z, y: 0, yaw, vx: m.v[0], vz: m.v[1], c: m.c || 0, aim: m.aim || 0, gy: () => 0, hipZ: -0.12 * (m.c || 0) });
    steps += o === null ? 0 : S.ev.length;
    for (let i = 0; i < 2; i++) {
      const F = S.f[i];
      // the point it stands on: the heel while tipped toe up, the ball while the heel is up, else the sole under the ankle
      const yw = o.yaw[i],
        p = o.pitch[i],
        off = p > 0 ? -GA.ROOK.heel : p < 0 ? GA.ROOK.ball : 0,
        cpt = [F.x + Math.sin(yw) * off, F.z + Math.cos(yw) * off];
      if (o.down[i]) {
        if (prev[i] && prev[i].land === F.land) slide = Math.max(slide, Math.hypot(cpt[0] - prev[i].c[0], cpt[1] - prev[i].c[1]) > 0 && Math.sign(p) === prev[i].s ? Math.hypot(cpt[0] - prev[i].c[0], cpt[1] - prev[i].c[1]) : 0);
        prev[i] = { land: F.land, c: cpt, s: Math.sign(p) };
        if (k > 60) pull = Math.max(pull, o.pull[i]);
        since[i] += dt;
        if (Math.hypot(m.v[0], m.v[1]) > 0.3 && k > 60) downMax = Math.max(downMax, since[i]);
      } else {
        prev[i] = null;
        since[i] = 0;
      }
      if (k > 60) reachMax = Math.max(reachMax, Math.hypot(o.ank[i][0] - x, o.ank[i][2] - z));
    }
  }
  const ok = slide < 0.01 && pull < (name === 'reverse sharply' ? 0.035 : 0.01) && downMax < 1.2;
  if (!ok) bad++;
  if (!quiet || !ok)
    console.log(
      (ok ? 'ok  ' : 'BAD ') + name.padEnd(28),
      'slide',
      (slide * 100).toFixed(1) + ' cm',
      'pulled',
      (pull * 100).toFixed(1) + ' cm',
      'steps',
      steps,
      'longest down moving',
      downMax.toFixed(2) + ' s',
      'furthest foot',
      reachMax.toFixed(2) + ' m',
    );
}
console.log(bad ? bad + ' moves failed' : 'all moves passed');
process.exitCode = bad ? 1 : 0;
