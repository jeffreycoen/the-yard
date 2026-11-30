// what a rig does when it is let go: node tools/rig-test.cjs <seed> [secs 6]
// prints each rig, where it stands, the zombie under it, and after the rope is let go: what the load did (energy handed over, wounds, who died) and how long the steps took.
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2] || 12345,
  secs = +process.argv[3] || 6;
const n = (() => {
  const g = Gm.newGame(seed, { yard: 1 });
  return Gm.rigList(g).length;
})();
console.log('seed', seed, 'rigs', n);
for (let ri = 0; ri < n; ri++) {
  if (process.env.ONLY && +process.env.ONLY !== ri) continue;
  const g = Gm.newGame(seed, { yard: 1 }),
    s = g.s,
    w = g.w;
  Gm.cmd(g, ['l', 2]);
  Gm.runToRest(g);
  for (let i = 0; i < 30; i++) {
    Gm.cmd(g, ['w', 1]);
    Gm.runToRest(g);
  }
  const e = Gm.rigList(g)[ri],
    Z = Gm.zEnts(g),
    lb = e.load * S,
    c = e.k === 'swing' ? e.A : e.P;
  const near = Z.map((z) => [z, Math.hypot(w.F[z.b * S] - c[0], w.F[z.b * S + 2] - c[2])]).sort(
    (a, b) => a[1] - b[1],
  )[0];
  const before = Z.map((z) => (Gm.zCr(Gm.zOf(g, z)).wounds || []).length);
  console.log(
    e.k,
    e.lk,
    'load at',
    [w.F[lb], w.F[lb + 1], w.F[lb + 2]].map((v) => v.toFixed(2)).join(','),
    'nearest zombie',
    near[1].toFixed(2),
    'm, rope tension',
    Gm.useInfo ? e.tens : 0,
    'N',
  );
  Gm._rigLoose(g, e, 'test');
  let t = 0,
    worst = 0,
    minY = 1e9,
    maxV = 0;
  for (let i = 0; i < 60 * secs; i++) {
    const t0 = process.hrtime.bigint();
    Gm.cmd(g, ['w', 1]);
    Gm.runToRest(g);
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    t += ms;
    if (ms > worst) worst = ms;
    minY = Math.min(minY, w.F[lb + 1]);
    maxV = Math.max(maxV, Math.hypot(w.F[lb + 7], w.F[lb + 8], w.F[lb + 9]));
    if (process.env.TRACE && i % 6 === 0)
      console.log(
        '  t',
        (i / 60).toFixed(2),
        'load',
        [w.F[lb], w.F[lb + 1], w.F[lb + 2]].map((v) => v.toFixed(2)).join(','),
        'speed',
        Math.hypot(w.F[lb + 7], w.F[lb + 8], w.F[lb + 9]).toFixed(2),
      );
  }
  console.log(
    '  ->',
    JSON.stringify({
      loadEnds: [w.F[lb], w.F[lb + 1], w.F[lb + 2]].map((v) => +v.toFixed(2)),
      lowest: +minY.toFixed(2),
      topSpeed: +maxV.toFixed(2),
      dealtJ: e.dealt | 0,
      kills: e.kills | 0,
      msPerStep: +(t / (60 * secs)).toFixed(2),
      worstMs: +worst.toFixed(1),
    }),
  );
  Z.forEach((z, i) => {
    const cr = Gm.zCr(Gm.zOf(g, z)),
      W = (cr.wounds || []).slice(before[i]);
    if (W.length)
      console.log(
        '   zombie',
        z.id,
        'state',
        z.st === 5 ? 'dead (' + z.cause + ')' : 'not dead',
        'toward death',
        Math.round(cr.dmgJ || 0),
        'J;',
        z.noRise || 'can stand',
        ';',
        W.map((x) => x.part + ' ' + x.lost).join(', '),
      );
  });
}
