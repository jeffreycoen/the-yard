// pry test: Rook beside the locker with a crowbar; pulls through the game's own command; prints what the solver did
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2] || 12345,
  brawn = process.argv[3],
  mech = process.argv[4];
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  w = g.w,
  o = Gm.op(g);
const lk = s.ents.find((e) => e.door !== undefined);
if (brawn) o.sk.brawn = +brawn;
if (mech) o.sk.mech = +mech;
s.peace = 1;
for (let i = 0; i < 60; i++) w.step();
w.setPos(o.b, 8.6, w.F[o.b * S + 1], -4);
s.kit.tools.crowbar = 20;
const st = () =>
  'rook x ' + w.F[o.b * S].toFixed(3) + ' door ang ' + w.hingeAngle(lk.hinge).toFixed(2) + ' shut ' + Gm.shut(g, lk);
console.log('chance', JSON.stringify(Gm.pryChance(g)), st());
for (let i = 0; i < 4 && Gm.shut(g, lk); i++) {
  s.ap = 3;
  const ok = Gm.cmdSync(g, ['a', Gm.VERB.PRY, 0, 0, 0]);
  console.log('pull', i, ok, st(), '|', s.radio[s.radio.length - 1].txt, '| bar left', s.kit.tools.crowbar);
}
s.ap = 3;
console.log('verbs has search', Gm.availableVerbs(g).includes(Gm.VERB.SEARCH));
const ok = Gm.cmdSync(g, ['a', Gm.VERB.SEARCH, 0, 0, 0]);
console.log('search', ok, s.radio[s.radio.length - 1].txt, JSON.stringify(s.loot));
