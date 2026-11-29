const { stage, Gm, S, V, ST } = require('./t_p3.js');
const C = G.core,
  NI = C.NI,
  IO = C.IO;
let a = stage(6, 12345, -1);
let qq = Gm.quantAim(a.gx - a.x, a.gz - a.z);
Gm.cmdSync(a.g, ['a', V.TAG, qq[0], qq[1]]);
Gm.cmdSync(a.g, ['c', 1]);
Gm.cmdSync(a.g, ['a', V.WATCH, 0, 0]);
Gm.cmd(a.g, ['e']);
let ph = 0,
  n = 0;
while (a.g.s.res) {
  const r = a.g.s.res;
  if (r.verb === V.WATCH) {
    const pb = r.proj,
      F = a.w.F;
    if (n < 14)
      console.log(
        n,
        'proj',
        F[pb * S].toFixed(2),
        F[pb * S + 1].toFixed(2),
        F[pb * S + 2].toFixed(2),
        'hit',
        a.w.I[pb * NI + IO.HIT],
        a.w.I[pb * NI + IO.HIT] >= 0 ? a.w.I[a.w.I[pb * NI + IO.HIT] * NI + IO.KD] : '',
        'guard',
        F[a.gd.b * S].toFixed(2),
        F[a.gd.b * S + 1].toFixed(2),
        F[a.gd.b * S + 2].toFixed(2),
        'st',
        a.gd.st,
      );
    n++;
  }
  Gm.tick(a.g);
}
console.log(
  'rook',
  a.w.F[a.r.b * S],
  a.w.F[a.r.b * S + 2],
  'st',
  Gm.STN[a.gd.st],
  a.g.s.radio.slice(-3).map((r) => r.txt),
);
