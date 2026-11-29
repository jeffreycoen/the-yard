// glass test: Rook stood in front of the cabinet by the harness; mode 'shove' or 'shot' through the game's own commands
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2] || 12345,
  mode = process.argv[3] || 'shove';
const g = Gm.newGame(seed, { yard: 1, sure: 1 }),
  s = g.s,
  w = g.w,
  o = Gm.op(g);
s.peace = 1;
const cab = s.ents.find((e) => e.cab);
for (let i = 0; i < 90; i++) w.step();
console.log(
  'after 1.5 s glazed',
  Gm.glazed(g, cab),
  'pane y',
  cab.glass.map((p) => w.F[p * S + 1].toFixed(2)).join(' '),
);
const X = mode === 'shove' ? -9.1 : -5;
w.setPos(o.b, X, w.F[o.b * S + 1], -3);
s.ap = 3;
const q = Gm.quantAim(w.F[cab.b * S] - X, 0);
const ok = Gm.cmdSync(g, ['a', mode === 'shove' ? Gm.VERB.SHOVE : Gm.VERB.W1, q[0], q[1], 0]);
console.log(
  mode,
  ok,
  'glazed',
  Gm.glazed(g, cab),
  'pane y',
  cab.glass.map((p) => w.F[p * S + 1].toFixed(2)).join(' '),
  '|',
  s.radio
    .slice(-2)
    .map((r) => r.txt)
    .join(' / '),
);
w.setPos(o.b, -9.1, w.F[o.b * S + 1], -3);
s.ap = 3;
console.log(
  'search',
  Gm.cmdSync(g, ['a', Gm.VERB.SEARCH, 0, 0, 0]),
  s.radio[s.radio.length - 1].txt,
  JSON.stringify(s.kit.tools),
);
