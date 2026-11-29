for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S;
const g = Gm.newGame(+process.argv[2] || 12345),
  s = g.s,
  w = g.w,
  o = Gm.op(g),
  e = s.ents[s.nearDead];
if (process.argv[3]) s.peace = 1;
const d = () => Math.hypot(w.F[e.b * S] - w.F[o.b * S], w.F[e.b * S + 2] - w.F[o.b * S + 2]).toFixed(2);
console.log('start', d(), 'awake', w.stats.awake);
for (let t = 0; t < 7 && !s.over; t++) {
  const st0 = s.steps;
  Gm.cmdSync(g, ['e']);
  const F = w.F,
    ob = e.b * S;
  console.log(
    'turn',
    s.turn,
    'dist',
    d(),
    'steps',
    s.steps - st0,
    'st',
    e.st,
    'y',
    F[ob + 1].toFixed(2),
    'up',
    (1 - 2 * (F[ob + 4] ** 2 + F[ob + 6] ** 2)).toFixed(2),
    'falls',
    e.falls | 0,
    'plan',
    e.plan && e.plan.ty,
    'hp',
    o.hp,
    'cap',
    s.capHits,
  );
}
