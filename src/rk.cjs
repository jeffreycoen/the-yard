for (const f of ['core.js', 'mech.gen.js', 'body.js', 'lib.js', 'game.js']) require('/home/user/st/' + f);
const Gm = G.game;
const seed = +process.argv[2];
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s;
Gm.cmd(g, ['l', 2]);
const cr = Gm.zOf(g);
let fire = 0,
  n = 0;
const orig = G.body.rockets;
for (let i = 0; i < 30; i++) {
  Gm.cmdSync(g, ['w', 15, 0, 0, 0, 100]);
}
const rk = cr.rk || {};
console.log(
  '[' + seed + '] mode',
  cr.mode,
  'rocket samples',
  rk.n,
  'mean N',
  rk.n ? (rk.sum / rk.n).toFixed(1) : 0,
  'peak N',
  (rk.pk || 0).toFixed(0),
  'dist',
  Gm.liveDist(g).toFixed(2),
  'game s',
  (s.steps / 60).toFixed(1),
);
