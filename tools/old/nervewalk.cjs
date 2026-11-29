// harness: nerves cut by hand, then auto-pause Waits; does the walk change (pace, falls, crawl)?
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js']) require('../../src/' + f);
const Gm = G.game;
const [nv, seed] = JSON.parse(process.argv[2]);
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  e = s.ents[s.zIdx],
  m = Gm.zOf(g);
Gm.cmd(g, ['l', 1]);
m.nv = {};
for (const n of nv) m.nv[n] = 1;
let out = [];
for (let i = 0; i < 5; i++) {
  const d0 = Gm.liveDist(g);
  Gm.cmdSync(g, ['w']);
  out.push(
    (d0 - Gm.liveDist(g)).toFixed(2) +
      '/' +
      m.mode +
      (m.walks ? '(trial ' + (m.walks.fell ? 'fell' : m.walks.pace.toFixed(2)) + ')' : ''),
  );
  if (Gm.liveDist(g) < 1.7) break;
}
console.log('seed', seed, nv.join(',') || 'none', 'm per wait:', out.join('  '), 'falls', e.falls | 0);
