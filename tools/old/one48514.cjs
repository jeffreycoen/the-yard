for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
try {
  const r = G.tests.botPlay(48514, 60, 0);
  console.log('ok', r.g.s.turn, r.g.s.over);
} catch (e) {
  console.log(e.stack.split('\n').slice(0, 8).join('\n'));
}
