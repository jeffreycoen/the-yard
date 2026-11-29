for (const f of ['core.js', 'walker.js', 'body.js']) require('../../src/' + f);
const Mx = G.mech,
  B = G.body;
const w = Mx.makeWorld(500, 500);
Mx.bindField(w);
const cr = B.build(w);
cr.mode = 'hold';
for (let i = 0; i < 60; i++) Mx.stepWorld(w, null);
cr.mode = 'walk';
let slipW = 0,
  wt = 0,
  slipMax = 0,
  sat = 0,
  n = 0;
const secs = 12;
for (let i = 0; i < secs * 240; i++) {
  Mx.stepWorld(w, null);
  for (const c of w.contacts) {
    if (c.b || c.a.seg !== 'foot' || c.pn <= 0) continue;
    const a = c.a,
      rx = c.p.x - a.pos.x,
      ry = c.p.y - a.pos.y,
      rz = c.p.z - a.pos.z;
    const vx = a.v.x + a.w.y * rz - a.w.z * ry,
      vz = a.v.z + a.w.x * ry - a.w.y * rx;
    const sp = Math.hypot(vx, vz) / 2;
    slipW += sp * c.pn * (1 / 240);
    wt += c.pn * (1 / 240);
    if (c.pn / w.dt > 0.1 * cr.mass * 9.8 && sp > slipMax) slipMax = sp;
    n++;
    if (Math.hypot(c.pt1, c.pt2) > 0.98 * c.mu * c.pn) sat++;
  }
}
const c = B.com(cr);
console.log(
  'went',
  c[2].toFixed(2),
  'm in',
  secs,
  's. Load-weighted slide speed of the foot where it touches:',
  (slipW / wt).toFixed(4),
  'm/s; fastest slide under a contact carrying over a tenth of body weight:',
  slipMax.toFixed(3),
  'm/s; share of foot contacts at the limit of grip:',
  (sat / n).toFixed(3),
);
