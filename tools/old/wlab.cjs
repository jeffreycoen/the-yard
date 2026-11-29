for (const f of ['core.js', 'walker.js', 'body.js']) require('../../src/' + f);
const Mx = G.mech,
  B = G.body;
const ov = JSON.parse(process.argv[2] || '{}');
Object.assign(B.WK, ov.WK || {});
Object.assign(B.RK, ov.RK || {});
if (ov.kpd) B.setKpd(ov.kpd);
if (ov.vm) B.setVm(ov.vm);
const w = Mx.makeWorld(500, 500);
Mx.bindField(w);
const cr = B.build(w);
cr.mode = 'hold';
for (let i = 0; i < (ov.settle || 60); i++) Mx.stepWorld(w, null);
cr.mode = ov.mode || 'walk';
if (ov.goal) cr.goal = { x: ov.goal[0], z: ov.goal[1] };
const secs = ov.secs || 10;
const c0 = B.com(cr);
let fell = -1;
for (let i = 0; i < secs * 240; i++) {
  Mx.stepWorld(w, null);
  const c = B.com(cr);
  if (ov.log && i % ov.log === 0) {
    const W = cr.wk || {};
    console.log(
      (i / 240).toFixed(2),
      'com',
      c.map((v) => v.toFixed(2)).join(' '),
      'st',
      W.st,
      W.s,
      'd',
      (W.d || 0).toFixed(2),
      'v',
      (W.v || 0).toFixed(2),
      'dl',
      (W.dl || 0).toFixed(2),
      'up',
      cr.P.chest.R[4].toFixed(2),
      'steps',
      W.steps,
      'rk f',
      cr.rk && cr.rk.f.toFixed(0),
      's',
      cr.rk && cr.rk.s.toFixed(0),
      'tilt',
      B.tilt(cr.P.chest, [0, 1], [1, 0])
        .map((v) => v.toFixed(2))
        .join(' '),
      'pelv',
      B.tilt(cr.P.pelvis, [0, 1], [1, 0])
        .map((v) => v.toFixed(2))
        .join(' '),
    );
  }
  if (c[1] < 0.6) {
    fell = i / 240;
    break;
  }
}
const c1 = B.com(cr),
  T = fell >= 0 ? fell : secs;
const rk = cr.rk || { sum: 0, n: 1, pk: 0 };
console.log('rockets mean N', (rk.sum / rk.n).toFixed(0), 'peak', rk.pk.toFixed(0));
console.log(
  'fwd',
  (c1[2] - c0[2]).toFixed(2),
  'side',
  (c1[0] - c0[0]).toFixed(2),
  'in',
  T.toFixed(1),
  's =',
  ((c1[2] - c0[2]) / T).toFixed(2),
  'm/s steps',
  cr.wk && cr.wk.steps,
  fell >= 0 ? 'FELL' : 'up',
  ov.goal ? 'dist to goal ' + Math.hypot(c1[0] - ov.goal[0], c1[2] - ov.goal[1]).toFixed(2) : '',
);
