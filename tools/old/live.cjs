// auto-pause in the yard: Rook waits in place; each Wait lets 2.3 s pass; prints distance, pauses, and a replay check
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js']) require('../../src/' + f);
const Gm = G.game;
const seed = +process.argv[2] || 12345;
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s;
console.log('live on', Gm.cmd(g, ['l', 1]));
for (let i = 0; i < 8 && !s.over; i++) {
  const r0 = s.radio.length,
    t0 = Date.now();
  const ok = Gm.cmdSync(g, ['w']);
  console.log(
    seed,
    'wait',
    i + 1,
    ok,
    'dist',
    Gm.liveDist(g).toFixed(2),
    'turn',
    s.turn,
    'ap',
    s.ap,
    'phase',
    s.phase,
    s.radio
      .slice(r0)
      .map((r) => r.txt)
      .join(' | '),
    (((Date.now() - t0) / 1000) | 0) + 's',
  );
}
const q = Gm.quantAim(0, 1);
console.log(
  'shoot',
  Gm.cmdSync(g, ['a', Gm.VERB.W1, q[0], q[1], 4]),
  s.radio
    .slice(-2)
    .map((r) => r.txt)
    .join(' | '),
);
const h = Gm.hashGame(g),
  rp = Gm.replay(seed, s.log, { yard: 1 });
console.log('replay', rp.ok, h === Gm.hashGame(rp.g));
