for (const f of ['core.js', 'walker.js', 'body.js']) require('../../src/' + f);
const Mx = G.mech,
  B = G.body,
  v3 = Mx.lib.v3;
const ov = JSON.parse(process.argv[2] || '{}');
Object.assign(B.DR, ov.DR || {});
const w = Mx.makeWorld(500, 500);
Mx.bindField(w);
const cr = B.build(w);
console.log('mass kg', (cr.mass / B.BM).toFixed(1), 'joints', cr.joints.length, 'parts', cr.links.length);
// lay it face down, head toward +z
B.place(cr, v3(1, 0, 0), Math.PI / 2, 0, 0.14, 0);
cr.mode = ov.mode0 || 'hold';
for (let i = 0; i < 240; i++) Mx.stepWorld(w, null);
const c0 = B.com(cr);
console.log(
  'settled com',
  c0.map((v) => v.toFixed(2)).join(' '),
  'head',
  (cr.P.head.pos.z / 4).toFixed(2),
  (cr.P.head.pos.y / 4).toFixed(2),
  'chest front y',
  cr.P.chest.R[7].toFixed(2),
);
cr.mode = ov.mode || 'drag';
if (ov.goal) cr.goal = { x: ov.goal[0], z: ov.goal[1] };
const secs = ov.secs || 14;
let ld = {};
for (let i = 0; i < secs * 240; i++) {
  Mx.stepWorld(w, null);
  for (const k in cr.load) ld[k] = (ld[k] || 0) + cr.load[k];
  if (i % 480 === 479) {
    const c = B.com(cr);
    console.log(
      't',
      ((i + 1) / 240).toFixed(0),
      's com x',
      c[0].toFixed(2),
      'y',
      c[1].toFixed(2),
      'z',
      c[2].toFixed(2),
      'Lhand',
      ['x', 'y', 'z'].map((a) => (cr.P.Lhand.pos[a] / 4).toFixed(2)).join(','),
      'steer',
      (cr.steer || 0).toFixed(2),
    );
  }
}
const c1 = B.com(cr);
const T = secs;
console.log('speed m/s', (Math.hypot(c1[0] - c0[0], c1[2] - c0[2]) / T).toFixed(3), 'fwd', (c1[2] - c0[2]).toFixed(2));
const W = cr.mass * 9.8;
console.log(
  'mean ground load, share of weight:',
  Object.keys(ld)
    .map((k) => k + ' ' + (ld[k] / (secs * 240) / W).toFixed(2))
    .join(', '),
);
