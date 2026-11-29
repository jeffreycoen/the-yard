// the movement stick in node: slices of 6 steps with the stick held one way, then let go; Rook's speed, distance, stop; replay
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S;
const [seed, push, stance] = JSON.parse(process.argv[2]);
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  w = g.w,
  o = Gm.op(g);
Gm.cmd(g, ['l', 1]);
Gm.cmd(g, ['m', 1]);
if (stance) Gm.cmdSync(g, ['s', stance]);
const x0 = w.F[o.b * S],
  z0 = w.F[o.b * S + 2],
  sp = [];
let t = 0;
for (let i = 0; i < 20; i++) {
  Gm.cmdSync(g, ['w', 6, push, 0]);
  t += 6;
  if (i % 2) sp.push(Math.hypot(w.F[o.b * S + 7], w.F[o.b * S + 9]).toFixed(2));
}
sp.push('|let go|');
for (let i = 0; i < 10; i++) {
  Gm.cmdSync(g, ['w', 6]);
  if (i % 2) sp.push(Math.hypot(w.F[o.b * S + 7], w.F[o.b * S + 9]).toFixed(2));
}
console.log(
  'seed',
  seed,
  'push',
  push,
  'stance',
  stance,
  'speed every 0.2 s:',
  sp.join(' '),
  '| moved',
  Math.hypot(w.F[o.b * S] - x0, w.F[o.b * S + 2] - z0).toFixed(2),
  'm, stk',
  o.stk,
  'friction',
  w.F[o.b * S + G.core.O.FR],
);
const h = Gm.hashGame(g),
  rp = Gm.replay(seed, s.log, { yard: 1 });
console.log('replay', rp.ok, h === Gm.hashGame(rp.g));
