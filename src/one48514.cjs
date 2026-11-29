for (const f of ['core.js', 'mech.gen.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('./' + f);
try {
  const r = G.tests.botPlay(48514, 60, 0);
  console.log('ok', r.g.s.turn, r.g.s.over);
} catch (e) {
  console.log(e.stack.split('\n').slice(0, 8).join('\n'));
}
