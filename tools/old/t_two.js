for (const f of ['core.js', 'walker.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const GG = G.game,
  S = G.core.S;
const g = GG.newGame(12345);
const s = g.s;
console.log(
  'ops',
  s.ops,
  'sel',
  s.sel,
  'verbs moth',
  GG.availableVerbs(g)
    .map((v) => GG.VERBN[v])
    .join(','),
);
console.log('move moth', GG.cmdSync(g, ['a', 0, 2000, 0]), 'ap', s.ap, s.aps);
console.log(
  'select rook',
  GG.cmdSync(g, ['c', 1]),
  'ap',
  s.ap,
  'verbs',
  GG.availableVerbs(g)
    .map((v) => GG.VERBN[v])
    .join(','),
);
for (let i = 0; i < 2; i++) {
  console.log(
    'rifle',
    GG.cmdSync(g, ['a', 10, 0, 8000]),
    'ap',
    s.ap,
    s.aps,
    'sel',
    s.sel,
    'wear',
    s.wear,
    'noise',
    JSON.stringify(s.noise.slice(-1)),
    'next noise',
    GG.rifleNoise(s),
  );
}
console.log('phase', s.phase, 'turn', s.turn, 'sel', s.sel, 'ap', s.ap, s.aps);
console.log('end', GG.cmdSync(g, ['e']), 'turn', s.turn, 'ap', s.ap, s.aps, 'hash', GG.hashGame(g));
const r = GG.replay(12345, s.log);
console.log('replay ok', r.ok, GG.hashGame(r.g) === GG.hashGame(g));
const g2 = GG.newGame(12345);
console.log('peace', GG.cmdSync(g2, ['m', 1]), g2.s.peace);
