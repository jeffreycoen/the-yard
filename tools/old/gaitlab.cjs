for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S,
  O = G.core.O;
const ov = JSON.parse(process.argv[2] || '{}');
Object.assign(Gm.GAIT, ov);
const hd = JSON.parse(process.argv[3] || '[0,-1]');
const N = +process.argv[4] || 300;
const g = Gm.newGame(12345),
  s = g.s,
  w = g.w,
  e = s.ents[s.nearDead];
s.res = { steps: 0, movers: [] };
const f0 = Gm.fwdOf(w, e.b);
const x0 = w.F[e.b * S],
  z0 = w.F[e.b * S + 2];
Gm.gaitStart(g, e, hd[0], hd[1], N - 60);
for (let i = 0; i < N; i++) {
  Gm.gaitTick(g);
  w.step();
  if (i % 30 === 29 || (!e.gait && i % 30 === 0)) {
    const o = e.b * S,
      F = w.F;
    const qw = F[o + 3],
      qx = F[o + 4],
      qy = F[o + 5],
      qz = F[o + 6];
    const uy = 1 - 2 * (qx * qx + qz * qz);
    const f = Gm.fwdOf(w, e.b);
    console.log(
      i + 1,
      'pos',
      (F[o] - x0).toFixed(2),
      (F[o + 2] - z0).toFixed(2),
      'y',
      F[o + 1].toFixed(2),
      'up',
      uy.toFixed(3),
      'fwd',
      f[0].toFixed(2),
      f[2].toFixed(2),
      'st',
      e.st,
      e.gait ? 'gait' : '-',
      'hip',
      w.hingeAngle(e.rig.h[3]).toFixed(2),
      w.hingeAngle(e.rig.h[4]).toFixed(2),
    );
  }
  if (!e.gait && i > N - 5) break;
}
console.log('start fwd', f0.map((v) => v.toFixed(2)).join(','));
