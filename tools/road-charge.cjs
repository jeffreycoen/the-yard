// Clear the Road (version 176): the dead set aside, he sets a demolition charge at the middle of the first barricade's road wall, walks 15 m off, and it
// bursts; then he drives the jeep up the road's middle through where the wall stood. Prints the stones the burst moved and whether the jeep got past.
// node tools/road-charge.cjs [seed ...]  (seeds drawn fresh when none are given, printed first)
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game,
  S = G.core.S;
const seeds = process.argv.slice(2).map(Number);
if (!seeds.length) for (let i = 0; i < 3; i++) seeds.push(100000 + Math.floor(Math.random() * 900000));
console.log('seeds ' + seeds.join(' '));
for (const seed of seeds) {
  const g = Gm.newGame(seed, { yard: 1, mission: 'clear-road' }),
    s = g.s,
    w = g.w,
    F = w.F,
    e = Gm.jeepOf(g),
    o = Gm.op(g),
    hb = e.b * S,
    rx = g.M.road.x,
    B = g.M.lay.bars[0];
  Gm.cmd(g, ['l', 2]);
  Gm.runToRest(g);
  for (const z of Gm.zEnts(g)) z.st = 5;
  const put = (x, z) => {
    const dx = x - F[o.b * S],
      dz = z - F[o.b * S + 2];
    w.setPos(o.b, x, F[o.b * S + 1], z);
    if (o.gun) w.setPos(o.gun.b, F[o.gun.b * S] + dx, F[o.gun.b * S + 1], F[o.gun.b * S + 2] + dz);
  };
  put(rx + 0.3, B.z - 1.0);
  for (let i = 0; i < 90; i++) {
    Gm.cmd(g, ['w', 1]);
    Gm.runToRest(g);
  }
  const ok = Gm.cmd(g, ['E']);
  if (process.env.DBG) console.log('  use', JSON.stringify(Gm.useInfo(g)), 'busy', JSON.stringify(s.busy));
  Gm.runToRest(g);
  if (process.env.DBG)
    console.log(
      '  busy after',
      JSON.stringify(s.busy),
      s.radio
        .slice(-3)
        .map((q) => q.txt)
        .join(' | '),
    );
  for (let i = 0; i < 900 && s.busy; i++) {
    Gm.cmd(g, ['w', 1]);
    Gm.runToRest(g);
    if (process.env.DBG && (i < 2 || !s.busy || i % 20 === 0))
      console.log('  him', F[o.b * S].toFixed(2), F[o.b * S + 2].toFixed(2), 'hp', o.hp, JSON.stringify(s.busy));
  }
  const Wd = s.stones.find((q) => Math.abs(q.x - rx) < 0.01 && q.z === B.z),
    p0 = Wd.bs.map((b) => [F[b * S], F[b * S + 2]]);
  console.log(
    'seed ' +
      seed +
      ' charge set ' +
      ok +
      ', charges left ' +
      (s.kit.tools.charge | 0) +
      ', live ' +
      (s.charges ? s.charges.length : 0),
  );
  put(rx - 1, B.z - 15);
  for (let i = 0; i < 60 * 14; i++) {
    Gm.cmd(g, ['w', 1]);
    Gm.runToRest(g);
  }
  const mv = Wd.bs.map((b, i) => Math.hypot(F[b * S] - p0[i][0], F[b * S + 2] - p0[i][1]));
  console.log(
    '  stones moved over 0.5 m: ' +
      mv.filter((d) => d > 0.5).length +
      ' of ' +
      mv.length +
      ', furthest ' +
      Math.max(...mv).toFixed(1) +
      ' m; him alive ' +
      Gm.alive(o) +
      ' ' +
      s.radio
        .slice(-2)
        .map((q) => q.txt)
        .join(' | '),
  );
  // into the jeep and up the road's middle
  const r = hb + 39;
  put(F[hb] + F[r] * 1.3 - F[r + 2] * 0.4, F[hb + 2] + F[r + 6] * 1.3 - F[r + 8] * 0.4);
  Gm.cmd(g, ['w', 1]);
  Gm.runToRest(g);
  Gm.cmd(g, ['J']);
  Gm.runToRest(g);
  for (let i = 0; i < 120; i++) {
    Gm.cmd(g, ['w', 1, 0, 0]);
    Gm.runToRest(g);
  }
  let best = -1e9;
  for (let i = 0; i < 60 * 12; i++) {
    const x = F[hb],
      dl = Math.hypot(rx - x, 6);
    Gm.cmd(g, ['w', 1, Math.round(((rx - x) / dl) * 60), Math.round((6 / dl) * 60)]);
    Gm.runToRest(g);
    best = Math.max(best, F[hb + 2]);
  }
  console.log('  jeep got to z ' + best.toFixed(1) + ' (the wall at ' + B.z + '), goal: ' + s.goal.text);
}
