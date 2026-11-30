// what the log pile on the hill does: node tools/log-test.cjs <seed> [secs 8] [hold 2]
// prints the hill, the dead at its foot, whether the pile lies still while held (hold seconds), and after the rope is let go: how fast and far each log went, what the
// logs did to the dead, and how long the steps took.
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2] || 3,
  secs = +process.argv[3] || 8,
  hold = process.argv[4] === undefined ? 2 : +process.argv[4];
const g = Gm.newGame(seed, { yard: 1 }),
  w = g.w,
  F = w.F,
  e = Gm.rigList(g).find((r) => r.k === 'logs'),
  h = g.M.hill;
if (!e) {
  console.log('seed', seed, 'has no hill');
  process.exit(0);
}
const uv = (x, z) => [(x - h.x) * h.ux + (z - h.z) * h.uz, (z - h.z) * h.ux - (x - h.x) * h.uz];
const Z = Gm.zEnts(g);
const step = (n) => {
  let t = 0,
    worst = 0;
  for (let i = 0; i < n; i++) {
    const t0 = process.hrtime.bigint();
    Gm.cmd(g, ['w', 1]);
    Gm.runToRest(g);
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    t += ms;
    if (ms > worst) worst = ms;
    if (process.env.TRACE && i % 15 === 0)
      console.log(
        '  t',
        (i / 60).toFixed(2),
        e.logs
          .map(
            (r) =>
              uv(F[r[0] * S], F[r[0] * S + 2])[0].toFixed(2) +
              '/' +
              Math.hypot(F[r[0] * S + 7], F[r[0] * S + 8], F[r[0] * S + 9]).toFixed(1),
          )
          .join('  '),
      );
  }
  return [t / n, worst];
};
console.log('seed', seed, 'hill', JSON.stringify(h), 'logs', e.logs.length, 'x', e.logKg, 'kg, rope', e.tens, 'N');
console.log(
  'dead near the foot:',
  Z.map((z) => uv(F[z.b * S], F[z.b * S + 2]))
    .filter((p) => p[0] > h.run - 1 && p[0] < h.run + 6 && Math.abs(p[1]) < 3)
    .map((p) => p.map((v) => v.toFixed(1)).join('/'))
    .join('  '),
);
Gm.cmd(g, ['l', 2]);
Gm.runToRest(g);
const at0 = e.logs.map((r) => uv(F[r[0] * S], F[r[0] * S + 2])[0]);
const idle = step(Math.round(hold * 60));
console.log(
  'held for',
  hold,
  's: logs moved',
  e.logs.map((r, i) => (uv(F[r[0] * S], F[r[0] * S + 2])[0] - at0[i]).toFixed(3)).join(' '),
  'm; rope whole:',
  e.st === Gm.ST.OK,
  '; ms per step',
  idle[0].toFixed(2),
);
const before = Z.map((z) => (Gm.zCr(Gm.zOf(g, z)).wounds || []).length);
Gm._rigLoose(g, e, 'test');
const run = step(60 * secs);
console.log(
  ' ->',
  JSON.stringify({
    logsEnd: e.logs.map((r) => uv(F[r[0] * S], F[r[0] * S + 2]).map((v) => +v.toFixed(1))),
    dealtJ: e.dealt | 0,
    crushJ: e.crushJ | 0,
    kills: e.kills | 0,
    msPerStep: +run[0].toFixed(2),
    worstMs: +run[1].toFixed(1),
  }),
);
Z.forEach((z, i) => {
  const cr = Gm.zCr(Gm.zOf(g, z)),
    W = (cr.wounds || []).slice(before[i]);
  if (W.length)
    console.log(
      '   zombie',
      z.id,
      z.st === Gm.ST.DOWN ? 'dead (' + z.cause + ')' : 'not dead',
      'toward death',
      Math.round(cr.dmgJ || 0),
      'J;',
      z.noRise || 'can stand',
      ';',
      W.map((x) => x.part + ' ' + x.lost).join(', '),
    );
});
