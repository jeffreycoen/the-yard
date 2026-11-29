for (const f of ['core.js', 'walker.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  C = G.core,
  S = C.S,
  V = Gm.VERB;
const src = require('fs').readFileSync('newtests.js', 'utf8');
const stageBy = eval('(' + src.slice(src.indexOf('function stageBy'), src.indexOf('const sum =')) + ')');
const f = stageBy(12345, 1.2, 1);
console.log(
  'guard',
  f.gd.id,
  Gm.STN[f.gd.st],
  'ap',
  f.g.s.ap,
  'd',
  Math.hypot(f.gx - f.w.F[f.o.b * S], f.gz - f.w.F[f.o.b * S + 2]),
  'gpos now',
  f.w.F[f.gd.b * S],
  f.gx,
);
console.log(
  Gm.cmdSync(f.g, ['a', V.SHOVE, f.q[0], f.q[1]]),
  Gm.STN[f.gd.st],
  JSON.stringify(f.g.s.noise),
  f.g.s.turn,
  f.g.s.phase,
);
