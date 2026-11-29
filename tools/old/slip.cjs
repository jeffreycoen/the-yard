for (const f of ['core.js', 'walker.js', 'body.js']) require('../../src/' + f);
const Mx = G.mech,
  B = G.body;
const o = JSON.parse(process.argv[2] || '{}');
Object.assign(B.WK, o.WK || {});
const w = Mx.makeWorld(500, 500);
Mx.bindField(w);
const cr = B.build(w);
if (o.iters) cr.iters = o.iters;
cr.mode = 'hold';
for (let i = 0; i < 60; i++) Mx.stepWorld(w, null);
cr.mode = 'walk';
let fwd = 0,
  side = 0,
  abs = 0,
  t = 0,
  yawd = 0;
const secs = o.secs || 12;
for (let i = 0; i < secs * 240; i++) {
  Mx.stepWorld(w, null);
  const st = cr.wk.st,
    f = cr.P[st + 'foot'];
  if ((cr.load[st + 'foot'] || 0) > 0.6 * cr.mass * 9.8) {
    const dt = 1 / 240;
    fwd += (f.v.z / 2) * dt;
    side += (f.v.x / 2) * dt;
    abs += (Math.hypot(f.v.x, f.v.z) / 2) * dt;
    yawd += Math.abs(f.w.y) * 2 * dt;
    t += dt;
  }
}
const c = B.com(cr);
console.log(
  JSON.stringify(o),
  'went',
  c[2].toFixed(2),
  'm in',
  secs,
  's | loaded standing foot: slid forward',
  fwd.toFixed(2),
  'm, sideways',
  side.toFixed(2),
  'm, path',
  abs.toFixed(2),
  'm, turned',
  yawd.toFixed(1),
  'rad in',
  t.toFixed(1),
  's',
  c[1] < 0.6 ? 'FELL' : '',
);
