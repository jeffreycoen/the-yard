// Rook's Move in the yard: speed over time, how long it takes, where it ends; then a replay check
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S;
const [seed, dist, stance] = JSON.parse(process.argv[2]);
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  w = g.w,
  o = Gm.op(g);
Gm.cmd(g, ['l', 1]);
Gm.cmd(g, ['m', 1]);
if (stance) Gm.cmd(g, ['s', stance]);
const x0 = w.F[o.b * S],
  z0 = w.F[o.b * S + 2];
const q = Gm.quantAim(dist, 0);
console.log('move cmd', Gm.cmd(g, ['a', Gm.VERB.MOVE, q[0], q[1]]));
let k = 0,
  done = -1,
  pk = 0,
  line = [];
while (s.res && k < 2000) {
  Gm.tick(g);
  k++;
  const v = Math.hypot(w.F[o.b * S + 7], w.F[o.b * S + 9]);
  pk = Math.max(pk, v);
  if (k % 20 === 0) line.push(v.toFixed(2));
  if (done < 0 && !s.walk) done = k;
}
console.log(
  'seed',
  seed,
  'stance',
  stance,
  'asked',
  dist,
  'm: moved',
  Math.hypot(w.F[o.b * S] - x0, w.F[o.b * S + 2] - z0).toFixed(2),
  'm in',
  (done / 60).toFixed(2),
  's, top speed',
  pk.toFixed(2),
  'm/s; action lasted',
  (k / 60).toFixed(2),
  's | speed every 1/3 s:',
  line.join(' '),
);
const h = Gm.hashGame(g),
  rp = Gm.replay(seed, s.log, { yard: 1 });
console.log('replay', rp.ok, h === Gm.hashGame(rp.g));
