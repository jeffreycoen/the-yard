for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S,
  Mx = G.mech;
const g = Gm.newGame(+process.argv[2] || 12345),
  s = g.s,
  w = g.w,
  o = Gm.op(g),
  e = s.ents[s.nearDead],
  m = Gm.zOf(g);
const kf = 75 / 19960;
console.log(
  'mass kg',
  (m.mass * kf).toFixed(0),
  'thrustMax N each',
  (m.thrustMax * kf).toFixed(0),
  'weight N',
  (m.mass * kf * 9.8).toFixed(0),
  'foot',
  (m.legs.L.foot.hx * 0.5).toFixed(3),
  (m.legs.L.foot.hz * 0.5).toFixed(3),
  'hips apart',
  (Math.abs(m.legs.L.foot.pos.x - m.legs.R.foot.pos.x) * 0.25).toFixed(2),
);
const d = () => Math.hypot(w.F[e.b * S] - w.F[o.b * S], w.F[e.b * S + 2] - w.F[o.b * S + 2]).toFixed(2);
console.log('start dist', d(), 'mode', m.state.mode, 'up', m.hull.R[4].toFixed(2));
// thrust log
let peak = 0,
  sum = 0,
  n = 0;
const st0 = Mx.stepWorld;
for (let t = 0; t < (+process.argv[3] || 10) && !s.over; t++) {
  const a = s.steps;
  Gm.cmdSync(g, ['e']);
  const th = m.thrusters.map((x) => x.cur.toFixed(2)).join(',');
  console.log(
    'turn',
    s.turn,
    'dist',
    d(),
    'steps',
    s.steps - a,
    'mode',
    m.state.mode,
    'up',
    m.hull.R[4].toFixed(2),
    'falls',
    e.falls,
    'st',
    e.st,
    'plan',
    e.plan && e.plan.ty,
    'hp',
    o.hp,
    'rockets now',
    th,
    'cap',
    s.capHits,
  );
}
