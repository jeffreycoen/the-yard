for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game;
const g = Gm.newGame(12345, { yard: 1 }),
  s = g.s,
  e = s.ents[s.zIdx];
const ok = Gm.cmdSync(g, ['a', Gm.VERB.WATCH, 0, 0]);
console.log('overwatch set', ok, Object.keys(Gm.VERB).join(' ').slice(0, 300));
Gm.cmdSync(g, ['e']);
console.log('turn', s.turn, 'ammo', JSON.stringify(s.kit.ammo), 'state', e.st, 'mode', Gm.zOf(g).mode);
