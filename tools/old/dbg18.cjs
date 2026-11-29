for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S;
for (const sd of [31337, 2024, 99, 5, 424242]) {
  const g = Gm.newGame(sd),
    s = g.s,
    w = g.w,
    o = Gm.op(g),
    e = s.ents[s.nearDead];
  const d = () => Math.hypot(w.F[e.b * S] - w.F[o.b * S], w.F[e.b * S + 2] - w.F[o.b * S + 2]).toFixed(1);
  const d0 = d();
  let log = [];
  for (let t = 0; t < 6 && !s.over; t++) {
    Gm.cmdSync(g, ['e']);
    log.push(d() + (e.st === 4 ? 'F' : '') + (e.crawl ? 'c' : ''));
  }
  console.log(
    sd,
    'start',
    d0,
    log.join(' '),
    'limp',
    e.limp.join(''),
    'falls',
    e.falls | 0,
    'hp',
    o.hp,
    'life',
    e.life,
  );
}
