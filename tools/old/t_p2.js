for (const f of ['core.js', 'walker.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  C = G.core,
  S = C.S,
  V = Gm.VERB,
  ST = Gm.ST,
  NI = C.NI,
  IO = C.IO;
function stage(dist, seed, side) {
  const g = Gm.newGame(seed || 12345),
    w = g.w,
    o = Gm.op(g);
  for (const gd of g.s.ents.filter((e) => e.t === 'guard')) {
    const gx = w.F[gd.b * S],
      gz = w.F[gd.b * S + 2],
      f = Gm.fwdOf(w, gd.b),
      k = side || -1;
    const x = gx + k * f[0] * dist,
      z = gz + k * f[2] * dist;
    if (
      Gm.lineFree(g.M, gx, gz, x, z) &&
      Gm.lineFree(g.M, gx + 0.6, gz + 0.6, x + 0.6, z + 0.6) &&
      Gm.lineFree(g.M, gx - 0.6, gz - 0.6, x - 0.6, z - 0.6)
    ) {
      w.setPos(o.b, x, 0.862, z);
      const r = g.s.ents[g.s.ops[1]];
      w.setPos(r.b, x + k * f[0] * 3 + 0.5, 0.862, z + k * f[2] * 3);
      return { g, w, gd, gx, gz, x, z, o, r };
    }
  }
  return null;
}
let a = stage(6, 12345, 1);
const q = Gm.quantAim(a.gx - a.x, a.gz - a.z);
console.log('guard id', a.gd.id, 'pos', a.gx, a.gz, 'moth', a.x, a.z, 'fwd', Gm.fwdOf(a.w, a.gd.b));
Gm.cmd(a.g, ['a', V.DART, q[0], q[1], 1]);
const pb = a.g.s.res.proj;
let n = 0;
while (a.g.s.res && n < 200) {
  const F = a.w.F;
  if (n < 12)
    console.log(
      n,
      F[pb * S].toFixed(2),
      F[pb * S + 1].toFixed(2),
      F[pb * S + 2].toFixed(2),
      'hit',
      a.w.I[pb * NI + IO.HIT],
      'head',
      F[a.gd.rig.p[0] * S].toFixed(2),
      F[a.gd.rig.p[0] * S + 1].toFixed(2),
      F[a.gd.rig.p[0] * S + 2].toFixed(2),
    );
  Gm.tick(a.g);
  n++;
}
console.log('first', 'st', Gm.STN[a.gd.st]);
a = stage(1.2);
const n0 = a.g.s.noise.length;
Gm.cmd(a.g, ['a', V.GRAB, 0, 0]);
while (a.g.s.res) {
  const k = a.g.s.noise.length;
  Gm.tick(a.g);
  for (let i = k; i < a.g.s.noise.length; i++)
    console.log('noise', a.g.s.res && a.g.s.res.steps, JSON.stringify(a.g.s.noise[i]));
}
console.log('n0', n0);
