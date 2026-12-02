// Medicine Run (version 179): lays main street for a seed and reports the shops, the chemist's, its locker, the medicine left anywhere else, and his infection.
// node tools/med-test.cjs [seed ...]  (seeds drawn fresh when none are given, printed first)
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game,
  S = G.core.S;
const seeds = process.argv.slice(2).map(Number);
if (!seeds.length) for (let i = 0; i < 3; i++) seeds.push(100000 + Math.floor(Math.random() * 900000));
console.log('seeds ' + seeds.join(' '));
for (const seed of seeds) {
  const t0 = Date.now(),
    g = Gm.newGame(seed, { yard: 1, mission: 'medicine' }),
    L = g.M.lay,
    s = g.s,
    o = Gm.op(g);
  console.log(
    'seed ' +
      seed +
      ' place ' +
      g.M.place +
      ' built in ' +
      (Date.now() - t0) +
      ' ms; shops ' +
      L.bldgs.map((b) => b.kind + '@' + b.x + ',' + b.z).join(' '),
  );
  const lk = s.ents[s.chemLocker];
  let med = 0;
  for (const e of s.ents)
    for (const k of ['items', 'hid']) for (const it of e[k] || []) if (it.k === 'med' && e !== lk) med += it.n;
  console.log(
    '  chemist locker ' +
      (lk
        ? lk.loot + ' x' + lk.n + ' at ' + g.w.F[lk.b * S].toFixed(1) + ',' + g.w.F[lk.b * S + 2].toFixed(1)
        : 'NONE') +
      '; medicine elsewhere ' +
      med +
      '; stones ' +
      s.ents.filter((e) => e.t === 'stone').length,
  );
  console.log(
    '  dead ' +
      Gm.zEnts(g).length +
      ' scenes ' +
      L.scenes.map((q) => q.k).join(',') +
      '; him sick ' +
      o.sick +
      ' goal ' +
      JSON.stringify(s.goal) +
      ' charges ' +
      s.kit.tools.charge,
  );
  const t2 = Date.now();
  Gm.cmd(g, ['l', 2]);
  Gm.runToRest(g);
  for (let i = 0; i < 20; i++) {
    Gm.cmd(g, ['w', 15]);
    Gm.runToRest(g);
  }
  console.log('  5 s of play in ' + (Date.now() - t2) + ' ms; goal ' + s.goal.text);
}
