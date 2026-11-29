for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S,
  Mx = G.mech;
const g = Gm.newGame(+process.argv[2] || 12345),
  s = g.s,
  w = g.w,
  o = Gm.op(g),
  e = s.ents[s.zIdx],
  m = Gm.zOf(g);
const N = +process.argv[3] || 9;
for (let t = 0; t < N; t++) Gm.cmdSync(g, ['e']);
const yaw = () => Math.atan2(m.hull.R[6], m.hull.R[8]);
Gm.cmd(g, ['e']);
let i = 0;
let last = '';
while (s.res && i < 900) {
  Gm.tick(g);
  i++;
  const a = e.act;
  const hx = m.hull.pos.x * 0.25,
    hz = m.hull.pos.z * 0.25;
  const want = a ? Math.atan2(a.tx - hx, a.tz - hz) : 0;
  if (i % 20 === 0)
    console.log(
      i,
      m.state.mode,
      'up',
      m.hull.R[4].toFixed(2),
      'yaw',
      yaw().toFixed(2),
      'want',
      want.toFixed(2),
      'pos',
      hx.toFixed(2),
      hz.toFixed(2),
      'tgt',
      a && [a.tx.toFixed(2), a.tz.toFixed(2), a.t],
      'thr',
      m.thrusters.map((x) => x.cur.toFixed(1)).join(''),
    );
}
console.log('joints', m.joints.map((j) => j.jHealth.toFixed(2) + (j.torn ? 'T' : '')).join(' '));
console.log('rook', w.F[o.b * S].toFixed(2), w.F[o.b * S + 2].toFixed(2));
