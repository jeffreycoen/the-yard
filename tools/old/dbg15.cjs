for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S;
for (const seed of [12345, 777, 31337, 2024]) {
  const g = Gm.newGame(seed),
    s = g.s,
    o = Gm.op(g),
    e = s.ents[s.nearDead];
  if (!e) {
    console.log(seed, 'none');
    continue;
  }
  const d = Math.hypot(g.w.F[e.b * S] - g.w.F[o.b * S], g.w.F[e.b * S + 2] - g.w.F[o.b * S + 2]);
  const n = s.ents.filter((x) => x.t === 'dead').length;
  const q = Gm.quantAim(g.w.F[e.b * S] - g.w.F[o.b * S], g.w.F[e.b * S + 2] - g.w.F[o.b * S + 2]);
  const ch = [0, 1, 2, 3, 4, 5, 6].map((p) => {
    const c = Gm.hitChance(g, Gm.VERB.W1, q[0], q[1], p);
    return c ? c.p : '-';
  });
  Gm.cmdSync(g, ['e']);
  const d1 = Math.hypot(g.w.F[e.b * S] - g.w.F[o.b * S], g.w.F[e.b * S + 2] - g.w.F[o.b * S + 2]);
  Gm.cmdSync(g, ['e']);
  const d2 = Math.hypot(g.w.F[e.b * S] - g.w.F[o.b * S], g.w.F[e.b * S + 2] - g.w.F[o.b * S + 2]);
  console.log(
    seed,
    'dead',
    n,
    'dist',
    d.toFixed(1),
    'chances',
    ch.join(','),
    'after 1 enemy turn',
    d1.toFixed(1),
    'after 2',
    d2.toFixed(1),
    'hp',
    o.hp,
    'dash',
    Gm.dashMax(g),
  );
}
