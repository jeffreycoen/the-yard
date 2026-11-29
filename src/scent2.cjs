for (const f of ['core.js', 'mech.gen.js', 'body.js', 'lib.js', 'game.js']) require('/home/user/st/' + f);
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2],
  up = +process.argv[3];
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  w = g.w,
  o = Gm.op(g),
  e = s.ents[s.zIdx];
Gm.cmd(g, ['l', 2]);
const wd = Gm.windAt(g),
  wl = Math.hypot(wd[0], wd[1]);
const zx = w.F[e.b * S],
  zz = w.F[e.b * S + 2];
// Rook placed 8 m up- or downwind of it, lying flat (it can see a flat body only close)
w.F[o.b * S] = zx - ((up * wd[0]) / wl) * 8;
w.F[o.b * S + 2] = zz - ((up * wd[1]) / wl) * 8;
Gm.cmdSync(g, ['s', 2]);
console.log('[' + seed + '] stance', o.stance, up > 0 ? 'upwind' : 'downwind');
for (let i = 0; i < 60; i++) {
  Gm.cmdSync(g, ['w', 15, 0, 0, 0, 0]);
  if (i % 6 === 0)
    console.log(
      '[' + seed + '] t',
      (s.steps / 60).toFixed(1),
      'by',
      e.knowBy,
      'dist',
      Gm.liveDist(g).toFixed(2),
      'scent',
      Gm.scentAt(g, w.F[e.b * S], w.F[e.b * S + 2]).toFixed(3),
    );
}
