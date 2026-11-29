for (const f of ['core.js', 'mech.gen.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('./' + f);
const Gm = G.game,
  C = G.core,
  S = C.S,
  NI = C.NI,
  IO = C.IO,
  O = C.O,
  FL = C.FLAG;
// wrap tick to catch a resolution that reaches the cap
const seeds = process.argv.slice(2).map(Number);
const orig = Gm.tick;
for (const seed of seeds) {
  G.capDbg = [];
  const r = G.tests.botPlay(seed, 60, 0);
  console.log(seed, 'capHits', r.g.s.capHits, 'max', r.g.s.maxResSteps, 'turn', r.g.s.turn, JSON.stringify(G.capDbg));
}
