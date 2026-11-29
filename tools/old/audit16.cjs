for (const f of ['core.js', 'walker.js', 'body.js']) require('../../src/' + f);
const Mx = G.mech,
  B = G.body;
const w = Mx.makeWorld(500, 500);
Mx.bindField(w);
const cr = B.build(w);
console.log('PARTS (kg, full size m wide x tall x deep, grip):');
const seen = {};
for (const b of cr.links) {
  if (seen[b.seg]) continue;
  seen[b.seg] = 1;
  console.log(
    '  ',
    b.seg.padEnd(7),
    (b.mass / 64).toFixed(2).padStart(6),
    'kg',
    (b.hx / 2).toFixed(3),
    (b.hy / 2).toFixed(3),
    (b.hz / 2).toFixed(3),
    'grip',
    b.friction,
    ' share of body',
    (((100 * b.mass) / cr.mass) * (b.seg === 'pelvis' || b.seg === 'chest' || b.seg === 'head' ? 1 : 1)).toFixed(1) +
      '%',
  );
}
console.log('total kg', (cr.mass / 64).toFixed(1));
cr.mode = 'hold';
for (let i = 0; i < 60; i++) Mx.stepWorld(w, null);
cr.mode = 'walk';
const pk = {},
  mn = {},
  sp = {};
let n = 0,
  slip = 0,
  slipN = 0;
const secs = 20;
for (let i = 0; i < secs * 240; i++) {
  Mx.stepWorld(w, null);
  n++;
  for (const j of cr.joints) {
    const tq = Math.abs(j._mAcc) / w.dt / 256,
      k = j.kind;
    pk[k] = Math.max(pk[k] || 0, tq);
    mn[k] = (mn[k] || 0) + tq;
    sp[k] = Math.max(sp[k] || 0, Math.abs(j.wPre || 0) * 2);
  }
  const st = cr.wk.st,
    f = cr.P[st + 'foot'];
  if ((cr.load[st + 'foot'] || 0) > 0.5 * cr.mass * 9.8) {
    slip += (Math.hypot(f.v.x, f.v.z) / 2) * (1 / 240) * 2;
    slipN++;
  }
}
console.log('JOINTS in a 20 s walk (limit N m | peak used | mean used | peak speed rad/s):');
for (const k in pk)
  console.log(
    '  ',
    k.padEnd(6),
    String(B.TAU[k]).padStart(4),
    '|',
    pk[k].toFixed(0).padStart(4),
    '|',
    (mn[k] / n / (k === 'neck' || k === 'waist' ? 1 : 2)).toFixed(0).padStart(4),
    '|',
    sp[k].toFixed(1),
  );
console.log(
  'standing foot slid',
  slip.toFixed(3),
  'm in all while loaded, over',
  (slipN / 240).toFixed(1),
  's of loaded stance',
);
const c = B.com(cr);
console.log(
  'went',
  c[2].toFixed(2),
  'm; rockets mean',
  (cr.rk.sum / cr.rk.n).toFixed(1),
  'N peak',
  cr.rk.pk.toFixed(0),
  'N; body weight',
  ((cr.mass / 64) * 9.8).toFixed(0),
  'N',
);
