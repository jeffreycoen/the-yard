// the zombie's search while time runs: shoot its leg, let it come while Rook backs off; the page is stood in for by 8 ms of search work per game step.
// prints every search (when started, kind, and how long time had to wait for it when it fell due)
for (const f of ['core.js', 'mech.gen.js', 'body.js', 'lib.js', 'game.js']) require('/home/user/st/' + f);
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2],
  budget = +(process.argv[3] || 8);
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  w = g.w,
  o = Gm.op(g),
  e = s.ents[s.zIdx];
Gm.cmd(g, ['l', 2]);
const log = [];
let last = null,
  freeze = 0,
  worst = 0,
  tot = 0;
function run(c) {
  Gm.cmd(g, c);
  while (s.res) {
    const J = g.zbg;
    if (J && J !== last) {
      last = J;
      log.push([(s.steps / 60).toFixed(1), J.kind]);
    }
    const wt = !!(g.zbg && g.zbg.due <= s.steps && !g.zbg.done);
    const t0 = performance.now();
    Gm.tick(g);
    const dt = performance.now() - t0;
    if (wt) {
      freeze += dt;
    } else {
      if (freeze > 0) {
        worst = Math.max(worst, freeze);
        tot += freeze;
        log[log.length - 1].push('waited ' + Math.round(freeze) + ' ms');
        freeze = 0;
      }
      Gm.zWork(g, budget);
    }
  }
}
const aimq = () => {
  const dx = w.F[e.b * S] - w.F[o.b * S],
    dz = w.F[e.b * S + 2] - w.F[o.b * S + 2];
  return Gm.quantAim(dx, dz);
};
for (let i = 0; i < 20; i++) run(['w', 15, 0, 0, 0, 100]);
for (let k = 0; k < 3; k++) {
  const q = aimq();
  run(['w', 6, 0, 0, 0, 100, Gm.VERB.W1, q[0], q[1], 4]);
  for (let i = 0; i < 10; i++) run(['w', 15, 0, 0, 0, 100]);
}
for (let i = 0; i < 120; i++) run(['w', 15, 0, -100, 0, 100]);
console.log(
  '[' + seed + '] game time',
  (s.steps / 60).toFixed(1),
  's | searches',
  JSON.stringify(log),
  '| worst wait',
  Math.round(worst),
  'ms, total',
  Math.round(tot),
  'ms | dist',
  Gm.liveDist(g).toFixed(2),
  'hp',
  JSON.stringify(Gm.zOf(g).hp),
  'hash',
  Gm.hashGame(g).toString(16),
);
const rp = Gm.replay(seed, s.log, { yard: 1 });
console.log('[' + seed + '] replay same', Gm.hashGame(rp.g) === Gm.hashGame(g));
