for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S;
const base = Object.assign({}, Gm.GAIT);
const sets = JSON.parse(process.argv[2]);
const hd = JSON.parse(process.argv[3] || '[0.3,1]');
const N = +process.argv[4] || 300;
for (const ov of sets) {
  Object.assign(Gm.GAIT, base, ov);
  const g = Gm.newGame(12345),
    s = g.s,
    w = g.w,
    e = s.ents[s.nearDead];
  s.res = { steps: 0, movers: [] };
  const l = Math.hypot(hd[0], hd[1]);
  const x0 = w.F[e.b * S],
    z0 = w.F[e.b * S + 2];
  Gm.gaitStart(g, e, hd[0], hd[1], N - 60);
  let fell = -1,
    minUp = 1;
  for (let i = 0; i < N; i++) {
    Gm.gaitTick(g);
    w.step();
    const o = e.b * S,
      F = w.F;
    const uy = 1 - 2 * (F[o + 4] * F[o + 4] + F[o + 6] * F[o + 6]);
    if (uy < minUp) minUp = uy;
    if (e.st === 4 && fell < 0) {
      fell = i;
    }
    if (!e.gait && fell < 0 && i > N - 60) break;
  }
  const F = w.F,
    o = e.b * S;
  const along = ((F[o] - x0) * hd[0] + (F[o + 2] - z0) * hd[1]) / l,
    side = ((F[o] - x0) * hd[1] - (F[o + 2] - z0) * hd[0]) / l;
  const f = Gm.fwdOf(w, e.b);
  console.log(
    JSON.stringify(ov),
    'along',
    along.toFixed(2),
    'side',
    side.toFixed(2),
    'minUp',
    minUp.toFixed(2),
    fell >= 0 ? 'FELL at ' + fell : 'up',
    'fwd',
    f[0].toFixed(2),
    f[2].toFixed(2),
  );
}
