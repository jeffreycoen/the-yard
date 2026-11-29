for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  C = G.core,
  S = C.S,
  O = C.O;
for (const imp of [30, 100, 200, 400, 800]) {
  const g = Gm.newGame(12345),
    e = g.s.ents[g.s.nearDead],
    w = g.w;
  g.s.res = { steps: 0, movers: [] };
  Gm.gaitTick(g);
  w.step();
  w.wakeIsland(e.b);
  w.applyImpulse(e.b, imp, 0, 0);
  let minUp = 1;
  for (let i = 0; i < 240; i++) {
    Gm.gaitTick(g);
    w.step();
    const o = e.b * S,
      F = w.F;
    const u = 1 - 2 * (F[o + O.QX] ** 2 + F[o + O.QZ] ** 2);
    if (u < minUp) minUp = u;
  }
  console.log(
    imp,
    'st',
    e.st,
    'minUp',
    minUp.toFixed(3),
    'falls',
    e.falls | 0,
    'y',
    w.F[e.b * S + 1].toFixed(2),
    'locked',
    w.I[e.b * C.NI + C.IO.FL] & C.FLAG.F_LOCK,
    'limp',
    e.limp.join(''),
  );
}
