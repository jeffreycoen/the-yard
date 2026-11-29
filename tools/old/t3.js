require('../../src/core.js');
require('../../src/game.js');
const Gm = G.game;
let t = performance.now();
const g = Gm.newGame(12345);
console.log('new ms', (performance.now() - t).toFixed(1), 'bodies', g.w.n, 'joints', g.w.nj, 'ents', g.s.ents.length);
console.log('verbs', Gm.availableVerbs(g));
console.log(
  g.s.ents
    .filter((e) => e.plan)
    .map((e) => e.t + ':' + e.plan.ty)
    .join(' '),
);
t = performance.now();
const p = Gm.preview(g, 0, 0, 4000);
console.log(
  'preview ms',
  (performance.now() - t).toFixed(1),
  'steps',
  p.steps,
  'path',
  p.path.length / 3,
  'hash',
  p.hash,
);
t = performance.now();
Gm.cmdSync(g, ['a', 0, 0, 4000]);
console.log('commit ms', (performance.now() - t).toFixed(1), 'hash', Gm.hashGame(g), 'eq', Gm.hashGame(g) === p.hash);
Gm.cmdSync(g, ['a', 1, 3000, 4000]);
Gm.cmdSync(g, ['e']);
console.log('turn', g.s.turn, 'ap', g.s.ap, 'phase', g.s.phase, 'over', g.s.over);
const r = Gm.replay(12345, g.s.log);
console.log('replay eq', Gm.hashGame(r.g) === Gm.hashGame(g), r.ok);
