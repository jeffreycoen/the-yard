for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  C = G.core,
  S = C.S,
  O = C.O;
const g = Gm.newGame(12345),
  e = g.s.ents[g.s.nearDead],
  w = g.w;
g.s.res = { steps: 0, movers: [] };
Gm.gaitTick(g);
w.step();
const o = e.b * S,
  F = w.F;
const x0 = F[o];
w.applyImpulse(e.b, 400, 0, 0);
console.log('v after impulse', F[o + O.VX], 'IM', F[o + O.IM], 'mass', F[o + O.MASS]);
for (let i = 0; i < 40; i++) {
  Gm.gaitTick(g);
  w.step();
  if (i % 5 === 0)
    console.log(
      i,
      'x',
      (F[o] - x0).toFixed(3),
      'vx',
      F[o + O.VX].toFixed(2),
      'q',
      F[o + O.QW].toFixed(3),
      F[o + O.QX].toFixed(3),
      F[o + O.QY].toFixed(3),
      F[o + O.QZ].toFixed(3),
      'w',
      F[o + O.WX].toFixed(2),
      F[o + O.WZ].toFixed(2),
      'st',
      e.st,
    );
}
