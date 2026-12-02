// Clear the Road (version 176): lays the road for a seed and reports the barricades, the gaps, the dead and how long the first steps take.
// node tools/road-test.cjs [seed ...]   (seeds drawn fresh when none are given, and printed first)
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game,
  S = G.core.S;
const seeds = process.argv.slice(2).map(Number);
if (!seeds.length) for (let i = 0; i < 3; i++) seeds.push(100000 + Math.floor(Math.random() * 900000));
console.log('seeds ' + seeds.join(' '));
for (const seed of seeds) {
  const t0 = Date.now(),
    g = Gm.newGame(seed, { yard: 1, mission: 'clear-road' }),
    L = g.M.lay,
    s = g.s;
  const t1 = Date.now();
  console.log('seed ' + seed + ' place ' + g.M.place + ' road x ' + g.M.road.x + ' built in ' + (t1 - t0) + ' ms');
  for (const B of L.bars) console.log('  barricade z ' + B.z + ' gaps at x ' + B.gaps.join(', '));
  console.log(
    '  containers ' +
      L.cov.length +
      ' stone walls ' +
      (s.stones || []).length +
      ' stones ' +
      s.ents.filter((e) => e.t === 'stone').length,
  );
  console.log(
    '  dead ' +
      Gm.zEnts(g).length +
      ' scenes ' +
      L.scenes.map((q) => q.k).join(',') +
      ' hill ' +
      (L.hill ? 'yes' : 'no'),
  );
  const e = Gm.jeepOf(g);
  console.log(
    '  jeep at ' +
      g.w.F[e.b * S].toFixed(1) +
      ', ' +
      g.w.F[e.b * S + 2].toFixed(1) +
      ' fuel ' +
      e.fuel +
      ' charges ' +
      s.kit.tools.charge +
      ' goal ' +
      JSON.stringify(s.goal),
  );
  const t2 = Date.now();
  Gm.cmd(g, ['l', 2]);
  Gm.runToRest(g);
  for (let i = 0; i < 20; i++) {
    Gm.cmd(g, ['w', 15]);
    Gm.runToRest(g);
  }
  console.log('  5 s of play in ' + (Date.now() - t2) + ' ms, steps ' + s.steps + ' over ' + JSON.stringify(s.over));
}
