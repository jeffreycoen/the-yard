// loot the zombie: a sure head shot from the start, Rook set beside the body, Search, take all
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2] || 12345;
const g = Gm.newGame(seed, { yard: 1, sure: 1 }),
  s = g.s,
  w = g.w,
  o = Gm.op(g),
  e = s.ents[s.zIdx];
const q = Gm.quantAim(w.F[e.b * S] - w.F[o.b * S], w.F[e.b * S + 2] - w.F[o.b * S + 2]);
const r0 = s.radio.length;
console.log(
  'head shot',
  Gm.cmdSync(g, ['a', Gm.VERB.W1, q[0], q[1], 1]),
  s.radio
    .slice(r0)
    .map((r) => r.txt)
    .join(' | '),
  'down',
  e.st === Gm.ST.DOWN,
);
Gm.cmdSync(g, ['e']);
w.setPos(o.b, w.F[e.b * S] + 0.9, w.F[o.b * S + 1], w.F[e.b * S + 2]);
console.log('verbs has search', Gm.availableVerbs(g).includes(Gm.VERB.SEARCH));
console.log('search', Gm.cmdSync(g, ['a', Gm.VERB.SEARCH, 0, 0, 0]), s.radio.slice(-1)[0].txt, 'open', s.open === e.id);
let n = 0;
while (Gm.boxItems(e).length && n < 10) {
  Gm.cmd(g, ['T', 0]);
  n++;
}
console.log(
  'after take all: body',
  Gm.boxItems(e).length,
  '| rook:',
  Gm.carried(g)
    .map((i) => i.n + ' ' + Gm.itemName(i))
    .join(', '),
);
