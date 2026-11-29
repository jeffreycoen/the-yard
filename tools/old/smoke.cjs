globalThis.G = {};
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S;
const seed = +(process.argv[2] || 12345);
let t0 = Date.now();
const g = Gm.newGame(seed);
console.log('seed', seed, 'newGame ms', Date.now() - t0, 'bodies', g.w.n);
const cnt = {};
for (const e of g.s.ents) cnt[e.t + ':' + e.st] = (cnt[e.t + ':' + e.st] || 0) + 1;
console.log(JSON.stringify(cnt));
console.log(
  'caches',
  g.s.ents
    .filter((e) => e.t === 'cache')
    .map((e) => e.loot + e.n + '@' + g.w.F[e.b * S].toFixed(0) + ',' + g.w.F[e.b * S + 2].toFixed(0))
    .join(' '),
);
Gm.cmdSync(g, ['m', 1]);
for (let turn = 0; turn < 6; turn++) {
  t0 = Date.now();
  const st0 = g.s.steps;
  Gm.cmdSync(g, ['e']);
  const ms = Date.now() - t0;
  const al = g.s.ents.filter((e) => Gm.isG(e) && Gm.alive(e)).length,
    hunt = g.s.ents.filter((e) => e.t === 'dead' && e.st === 8).length;
  console.log(
    'turn',
    g.s.turn,
    'enemy turn ms',
    ms,
    'steps',
    g.s.steps - st0,
    'ms/step',
    (ms / Math.max(1, g.s.steps - st0)).toFixed(3),
    'humans alive',
    al,
    'dead hunting',
    hunt,
    'over',
    !!g.s.over,
  );
}
console.log(
  'radio',
  g.s.radio
    .slice(-4)
    .map((r) => r.who + ': ' + r.txt)
    .join(' | '),
);
