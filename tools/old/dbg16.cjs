for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S;
for (const part of [6, 1]) {
  let harm = 0,
    hit = 0,
    N = 30;
  for (let i = 0; i < N; i++) {
    const g = Gm.newGame(12345),
      s = g.s,
      o = Gm.op(g),
      e = s.ents[s.nearDead];
    s.peace = 1;
    s.roll = (i * 2654435761 + 7) >>> 0 || 1;
    const q = Gm.quantAim(g.w.F[e.b * S] - g.w.F[o.b * S], g.w.F[e.b * S + 2] - g.w.F[o.b * S + 2]);
    const pu = e.push || 0;
    Gm.cmdSync(g, ['a', Gm.VERB.W1, q[0], q[1], part]);
    if (e.limp.some((v) => v) || e.crawl || e.st === Gm.ST.DOWN) harm++;
    if ((e.push || 0) > pu || e.limp.some((v) => v) || e.st === Gm.ST.DOWN || e.stag) hit++;
  }
  console.log('part', part, 'harmed', harm, 'any hit', hit, 'of', N);
}
