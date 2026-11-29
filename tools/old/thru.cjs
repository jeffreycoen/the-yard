// does a round that leaves the body carry on? a crate is not needed: print the round's speed and place after the hit
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S;
const g = Gm.newGame(12345, { sure: 1, yard: 1 }),
  s = g.s,
  w = g.w,
  o = Gm.op(g),
  e = s.ents[s.zIdx];
s.kit.ready[0] = { id: process.argv[2] || 'hunt', dur: 9, wear: 0 };
for (const a in s.kit.ammo) s.kit.ammo[a] = 9;
s.ap = 3;
const q = Gm.quantAim(w.F[e.b * S] - w.F[o.b * S], w.F[e.b * S + 2] - w.F[o.b * S + 2]);
Gm.cmd(g, ['a', Gm.VERB.W1, q[0], q[1], +process.argv[3] || 2]);
let pr = null,
  n = 0,
  seen = 0;
while (g.s.res && n < 400) {
  Gm.tick(g);
  n++;
  pr = pr || s.ents.find((x) => x.t === 'proj' && x.wid);
  if (pr && pr.zdone && seen < 4 && pr.st !== Gm.ST.GONE) {
    seen++;
    console.log(
      'step',
      n,
      'round at z',
      w.F[pr.b * S + 2].toFixed(2),
      'y',
      w.F[pr.b * S + 1].toFixed(2),
      'game speed',
      Math.hypot(w.F[pr.b * S + 7] || 0, w.F[pr.b * S + 8] || 0, w.F[pr.b * S + 9] || 0).toFixed(1),
      'real speed',
      Math.round(pr.vr),
      'zombie z',
      w.F[e.b * S + 2].toFixed(2),
    );
  }
}
console.log(s.radio.slice(-1)[0].txt, '| round gone', pr && pr.st === Gm.ST.GONE);
