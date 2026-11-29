// version 36: Rook keeps moving to the zombie's side (stick sideways 3 s in every 10), 150 s; counts falls and rule rises; then shots: .22 at a leg, then the head. Replay check.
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
function run(c) {
  Gm.cmd(g, c);
  while (s.res) Gm.tick(g);
}
const ev = [];
let lf = 0,
  lr = 0;
for (let i = 0; i < 4 * 150; i++) {
  const side = i % 40 < 12;
  run(['w', 15, side ? (((i / 40) | 0) % 2 ? 100 : -100) : 0, 0, 0, 100]);
  if ((e.falls | 0) > lf) {
    lf = e.falls;
    ev.push('fell ' + (s.steps / 60).toFixed(0) + 's');
  }
  if ((e.rises | 0) > lr) {
    lr = e.rises;
    ev.push('stood up by rule ' + (s.steps / 60).toFixed(0) + 's');
  }
}
console.log(
  '[' +
    seed +
    '] moving Rook 150 s: ' +
    ev.join(', ') +
    ' | falls ' +
    (e.falls | 0) +
    ' rises ' +
    (e.rises | 0) +
    ' dist ' +
    Gm.liveDist(g).toFixed(1) +
    ' hp ' +
    JSON.stringify(Gm.zOf(g).hp),
);
const aim = (part) => {
  const dx = w.F[e.b * S] - w.F[o.b * S],
    dz = w.F[e.b * S + 2] - w.F[o.b * S + 2];
  const q = Gm.quantAim(dx, dz);
  return ['w', 6, 0, 0, dx > 0 ? 1 : -1, 100, Gm.VERB.W1, q[0], q[1], part];
};
s.focus = 100;
for (let k = 0; k < 3; k++) {
  run(aim(4));
  for (let i = 0; i < 8; i++) run(['w', 15, 0, 0, 0, 100]);
}
console.log(
  '[' +
    seed +
    '] after 3 called shots at its right thigh: hp ' +
    JSON.stringify(Gm.zOf(g).hp) +
    ' st ' +
    e.st +
    ' falls ' +
    (e.falls | 0) +
    ' ready ' +
    JSON.stringify(s.kit.ready.map((r) => r && r.id)),
);
s.focus = 100;
for (let k = 0; k < 3 && e.st !== Gm.ST.DOWN; k++) {
  run(aim(1));
  for (let i = 0; i < 8; i++) run(['w', 15, 0, 0, 0, 100]);
}
console.log(
  '[' + seed + '] after head shots: st ' + e.st + ' cause ' + e.cause + ' hp ' + JSON.stringify(Gm.zOf(g).hp),
);
const rp = Gm.replay(seed, s.log, { yard: 1 });
console.log('[' + seed + '] replay same', Gm.hashGame(rp.g) === Gm.hashGame(g));
