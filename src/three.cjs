for (const f of ['core.js', 'mech.gen.js', 'body.js', 'lib.js', 'game.js']) require('/home/user/st/' + f);
const Gm = G.game,
  S = G.core.S;
const seed = +(process.argv[2] || 1),
  T = +(process.argv[3] || 60),
  mode = process.argv[4] || 'still';
let t0 = Date.now();
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s;
console.log('newGame ms', Date.now() - t0);
Gm.cmd(g, ['l', 2]);
const o = Gm.op(g),
  F = g.w.F;
const Z = Gm.zEnts(g);
console.log(
  'zombies',
  Z.length,
  Z.map((e) => {
    const m = Gm.zOf(g, e);
    return [(m.hull.pos.x / 4).toFixed(1), (m.hull.pos.z / 4).toFixed(1)].join(',');
  }).join(' | '),
  'rook',
  F[o.b * S].toFixed(1),
  F[o.b * S + 2].toFixed(1),
);
t0 = Date.now();
let slices = 0;
for (let i = 0; i < 4 * T; i++) {
  let sx = 0;
  if (mode === 'strafe' && Gm.liveDist(g) < 3) sx = ((i / 8) | 0) % 2 ? 100 : -100;
  Gm.cmd(g, ['w', 15, sx, 0, 0, 100]);
  while (s.res) Gm.tick(g);
  slices++;
  if (i % 20 == 19)
    console.log(
      (s.steps / 60).toFixed(0) + 's',
      Z.map((e) => {
        const m = Gm.zOf(g, e);
        return (
          Math.hypot(m.hull.pos.x / 4 - F[o.b * S], m.hull.pos.z / 4 - F[o.b * S + 2]).toFixed(1) +
          (G.mech.mechFallen(m) ? 'F' : '')
        );
      }).join(' '),
      'bites',
      Z.map((e) => Gm.zOf(g, e).nBite | 0).join('/'),
      'grabs',
      Z.map((e) => Gm.zOf(g, e).nGrab | 0).join('/'),
      'blood',
      (o.blood || 5).toFixed(2),
      'alive',
      Gm.alive(o),
      s.over ? s.over.reason : '',
    );
  if (s.over) break;
}
const ms = Date.now() - t0;
console.log('sim ms per game second', (ms / (slices / 4)).toFixed(0));
