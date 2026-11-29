for (const f of ['core.js', 'walker.js', 'body.js']) require('../../src/' + f);
const Mx = G.mech,
  B = G.body,
  v3 = Mx.lib.v3;
const F = JSON.parse(require('fs').readFileSync(process.argv[2])),
  o = Object.assign({}, F.o, JSON.parse(process.argv[3] || '{}'));
const w = Mx.makeWorld(500, 500);
Mx.bindField(w);
const cr = B.build(w);
for (const j of cr.joints) {
  j.jHealth = 1;
  j.torn = false;
}
if (o.pose === 'supine') B.place(cr, v3(1, 0, 0), -Math.PI / 2, 0, 0.14, 0);
else B.place(cr, v3(1, 0, 0), Math.PI / 2, 0, 0.14, 0);
for (const n of o.torn || []) cr.J[n].torn = true;
cr.mode = 'limp';
for (const j of cr.joints) j.hMul = 0;
for (let i = 0; i < 360; i++) Mx.stepWorld(w, null);
for (const j of cr.joints) j.hMul = 1;
const f = B.frame(cr),
  c = cr.P.pelvis.pos,
  hl = Math.hypot(f.ux, f.uz) || 1;
const ahead = o.ahead || 8,
  side = o.side || 0;
cr.goal = {
  x: c.x / 4 + (f.ux / hl) * ahead + (f.uz / hl) * side,
  z: c.z / 4 + (f.uz / hl) * ahead - (f.ux / hl) * side,
};
cr.mode = 'found';
cr.fp = F.p;
const secs = o.secs || 8;
const d = () => Math.hypot(cr.goal.x - cr.P.pelvis.pos.x / 4, cr.goal.z - cr.P.pelvis.pos.z / 4);
const d0 = d();
let hi = 0,
  vmax = 0,
  sat = {},
  ld = {};
for (let i = 0; i < secs * 240; i++) {
  Mx.stepWorld(w, null);
  hi = Math.max(hi, cr.P.pelvis.pos.y / 4);
  for (const b of cr.links) {
    const v = Math.hypot(b.v.x, b.v.y, b.v.z) / 2;
    if (v > vmax) vmax = v;
  }
  for (const j of cr.joints) {
    const u = Math.abs(j._mAcc / (j._mBudget || 1));
    sat[j.kind] = (sat[j.kind] || 0) + u / (secs * 240);
  }
  for (const k in cr.load) ld[k] = (ld[k] || 0) + cr.load[k] / (secs * 240) / (cr.mass * 9.8);
  if (i % 240 === 239) process.stdout.write(' ' + (d0 - d()).toFixed(2));
}
console.log(
  '\npace',
  ((d0 - d()) / secs).toFixed(3),
  'm/s over',
  secs,
  's | pelvis highest',
  hi.toFixed(2),
  'm | fastest part',
  vmax.toFixed(1),
  'm/s | period',
  ((1.0 + 3.0 * Math.max(0, Math.min(1, F.p[B.NP - 4]))) / 2).toFixed(2),
  's',
);
console.log(
  'mean share of each muscle limit in use:',
  Object.keys(sat)
    .map((k) => k + ' ' + sat[k].toFixed(2))
    .join(', '),
);
console.log(
  'mean ground load share:',
  Object.keys(ld)
    .filter((k) => ld[k] > 0.03)
    .map((k) => k + ' ' + ld[k].toFixed(2))
    .join(', '),
);
