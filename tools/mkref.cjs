for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../src/' + f);
const seed = process.argv[2] ? +process.argv[2] : require('crypto').randomBytes(4).readUInt32LE(0) >>> 1;
console.log('seed', seed);
const r = G.tests.botPlay(seed, 40, 0);
const g = r.g;
const h = G.game.hashGame(g);
const rp = G.game.replay(seed, g.s.log);
const h2 = G.game.hashGame(rp.g);
console.log(
  'inputs',
  g.s.log.length,
  'steps',
  g.s.steps,
  'over',
  g.s.over,
  'hash',
  G.core.hstr(h),
  'replay',
  rp.ok,
  G.core.hstr(h2),
);
if (!rp.ok || h !== h2) process.exit(1);
require('fs').writeFileSync(
  __dirname + '/../src/ref.js',
  '(globalThis.G = globalThis.G || {}).REF = ' +
    JSON.stringify({
      seed,
      log: g.s.log,
      hash: h,
      steps: g.s.steps,
      where: 'Node ' + process.version + ', Linux x64',
    }) +
    ';\n',
);
