// continuous time: slices of 15 steps (0.25 s) issued back to back, as the page does while playing; distance over time, pauses, searches, replay
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js']) require('../../src/' + f);
const Gm = G.game;
const [seed, secs] = JSON.parse(process.argv[2]);
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  m = Gm.zOf(g),
  e = s.ents[s.zIdx];
Gm.cmd(g, ['l', 1]);
const out = [];
let t = 0,
  r0 = s.radio.length,
  n = 0;
const T0 = Date.now();
while (t < secs * 60 && !s.over) {
  if (!Gm.cmdSync(g, ['w', 15])) {
    out.push('w refused');
    break;
  }
  t += 15;
  n++;
  if (t % 60 === 0) out.push(t / 60 + 's ' + Gm.liveDist(g).toFixed(2) + (s.paused ? ' PAUSED(' + s.paused + ')' : ''));
  if (s.paused && /reach/.test(s.paused)) break;
}
console.log(
  'seed',
  seed,
  'slices',
  n,
  '|',
  out.join(' | '),
  '| falls',
  e.falls | 0,
  'turn',
  s.turn,
  'ms',
  Date.now() - T0,
);
console.log(
  'radio:',
  s.radio
    .slice(r0)
    .map((r) => r.txt)
    .join(' / ')
    .slice(0, 300),
);
const h = Gm.hashGame(g),
  rp = Gm.replay(seed, s.log, { yard: 1 });
console.log('replay', rp.ok, h === Gm.hashGame(rp.g));
