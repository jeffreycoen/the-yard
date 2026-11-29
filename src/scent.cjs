for (const f of ['core.js', 'mech.gen.js', 'body.js', 'lib.js', 'game.js']) require('/home/user/st/' + f);
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2];
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  w = g.w,
  o = Gm.op(g),
  e = s.ents[s.zIdx];
Gm.cmd(g, ['l', 2]);
const wd = Gm.windAt(g);
console.log(
  '[' + seed + '] wind',
  wd.map((v) => v.toFixed(2)),
  'rook',
  w.F[o.b * S].toFixed(1),
  w.F[o.b * S + 2].toFixed(1),
  'zombie',
  w.F[e.b * S].toFixed(1),
  w.F[e.b * S + 2].toFixed(1),
);
// Rook runs away to the side for 4 s, then stands; log what the zombie goes by
for (let i = 0; i < 90; i++) {
  const sx = i < 16 ? 100 : 0;
  Gm.cmdSync(g, ['w', 15, sx, -60, 0, 0]);
  if (i % 8 === 0)
    console.log(
      '[' + seed + '] t',
      (s.steps / 60).toFixed(1),
      'by',
      e.knowBy,
      'dist',
      Gm.liveDist(g).toFixed(2),
      'scent at it',
      Gm.scentAt(g, w.F[e.b * S], w.F[e.b * S + 2]).toFixed(3),
    );
}
