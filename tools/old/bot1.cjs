for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const r = G.tests.botPlay ? G.tests.botPlay(+process.argv[2], 60, 0) : null;
console.log(
  r ? [r.actions, JSON.stringify(r.g.s.over), r.g.s.turn, JSON.stringify(r.g.s.kit.ammo), r.g.s.kills] : 'no export',
);
