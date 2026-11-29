// lift and shove test: the harness stands Rook by the pinned crate, lifts through the game's own command; then by the standing shelf, shoves
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2] || 12345,
  brawn = process.argv[3];
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  w = g.w,
  o = Gm.op(g);
if (brawn) o.sk.brawn = +brawn;
s.peace = 1;
for (let i = 0; i < 90; i++) w.step();
const sh = s.ents.filter((e) => e.t === 'shelf'),
  cr = s.ents.find((e) => e.t === 'cache' && e.loot === 'food');
const P = (e) => [0, 1, 2].map((k) => w.F[e.b * S + k].toFixed(2)).join(',');
console.log('settled: standing', P(sh[0]), 'lying', P(sh[1]), 'crate', P(cr), 'covered', Gm.covering(g, cr) >= 0);
w.setPos(o.b, 6, w.F[o.b * S + 1], 3.0);
let t = Date.now();
console.log(
  'chance',
  JSON.stringify(Gm.liftChance(g)),
  'ms',
  Date.now() - t,
  'search offered',
  Gm.availableVerbs(g).includes(Gm.VERB.SEARCH),
);
for (let i = 0; i < 4 && Gm.covering(g, cr) >= 0; i++) {
  s.ap = 3;
  const ok = Gm.cmdSync(g, ['a', Gm.VERB.LIFT, 0, 0, 0]);
  console.log('lift', i, ok, 'shelf', P(sh[1]), 'rook', P(o), '|', s.radio[s.radio.length - 1].txt);
}
s.ap = 3;
console.log('search', Gm.cmdSync(g, ['a', Gm.VERB.SEARCH, 0, 0, 0]), s.radio[s.radio.length - 1].txt);
w.setPos(o.b, -6.5, w.F[o.b * S + 1], 1.2);
s.ap = 3;
const q = Gm.quantAim(0, 1);
console.log(
  'shove',
  Gm.cmdSync(g, ['a', Gm.VERB.SHOVE, q[0], q[1], 0]),
  'standing shelf now',
  P(sh[0]),
  'up',
  w.F[sh[0].b * S + G.core.O.R0 + 4].toFixed(2),
);
t = Date.now();
w.setPos(o.b, 8.6, w.F[o.b * S + 1], -4);
s.kit.tools.crowbar = 5;
console.log('pry chance by trials', JSON.stringify(Gm.pryChance(g)), 'ms', Date.now() - t);
