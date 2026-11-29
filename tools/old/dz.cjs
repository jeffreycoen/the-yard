for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S;
const opts = JSON.parse(process.argv[4] || 'null');
const g = Gm.newGame(+process.argv[2] || 12345, opts),
  s = g.s,
  w = g.w,
  o = Gm.op(g),
  e = s.ents[s.zIdx],
  cr = Gm.zOf(g);
const d = () => Math.hypot(w.F[e.b * S] - w.F[o.b * S], w.F[e.b * S + 2] - w.F[o.b * S + 2]).toFixed(2);
console.log('start dist', d(), 'mode', cr.mode, 'pelvis y', w.F[e.b * S + 1].toFixed(2));
const t0 = Date.now();
for (let t = 0; t < (+process.argv[3] || 6) && !s.over; t++) {
  const a = s.steps;
  Gm.cmdSync(g, ['e']);
  const rk = cr.rk || { sum: 0, n: 1, pk: 0 };
  console.log(
    'turn',
    s.turn,
    'dist',
    d(),
    'steps',
    s.steps - a,
    'mode',
    cr.mode,
    'up',
    cr.P.chest.R[4].toFixed(2),
    'falls',
    e.falls,
    'steps walked',
    cr.wk && cr.wk.steps,
    'hp',
    o.hp,
    'rockets mean N',
    (rk.sum / rk.n).toFixed(1),
    'peak',
    rk.pk.toFixed(0),
  );
}
console.log('ms per turn', ((Date.now() - t0) / (+process.argv[3] || 6)).toFixed(0));
