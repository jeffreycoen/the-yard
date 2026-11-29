for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js']) require('../../src/' + f);
const Mx = G.mech,
  B = G.body,
  v3 = Mx.lib.v3;
const o = JSON.parse(process.argv[2] || '{}');
const w = Mx.makeWorld(500, 500);
Mx.bindField(w);
const cr = B.build(w);
for (const j of cr.joints) {
  j.jHealth = 1;
  j.torn = false;
}
B.place(cr, v3(1, 0, 0), Math.PI / 2, 0, 0.14, 0);
cr.mode = 'limp';
for (const j of cr.joints) j.hMul = 0;
for (let i = 0; i < 360; i++) Mx.stepWorld(w, null);
for (const j of cr.joints) j.hMul = 1;
const f0 = B.frame(cr);
console.log('lying: head end points', f0.ux.toFixed(2), f0.uz.toFixed(2));
cr.goal = { x: o.gx || 0, z: o.gz == null ? 8 : o.gz };
cr.mode = 'keys';
cr.kp = B.LIB.rise;
cr.ks = null;
for (let i = 0; i < 4000; i++) {
  Mx.stepWorld(w, null);
  if (cr.ks.done && i % 4 === 3) break;
}
cr.mode = 'stand';
for (let i = 0; i < (o.pause || 120); i++) Mx.stepWorld(w, null);
const yaw = Math.atan2(cr.P.pelvis.R[6], cr.P.pelvis.R[8]);
console.log(
  'up: pelvis',
  (cr.P.pelvis.pos.y / 4).toFixed(2),
  'at',
  (cr.P.pelvis.pos.x / 4).toFixed(2),
  (cr.P.pelvis.pos.z / 4).toFixed(2),
  'facing yaw',
  yaw.toFixed(2),
  '(0 is +z)',
);
cr.mode = 'walk';
cr.wk = null;
cr.halt = 0;
const out = [];
for (let i = 0; i < 1440; i++) {
  Mx.stepWorld(w, null);
  if (i % 240 === 239)
    out.push(
      (cr.P.pelvis.pos.x / 4).toFixed(2) +
        ',' +
        (cr.P.pelvis.pos.z / 4).toFixed(2) +
        ' h' +
        (cr.P.pelvis.pos.y / 4).toFixed(2) +
        ' rk' +
        Math.round(Math.hypot(cr.rk.f, cr.rk.s)) +
        ' st' +
        cr.wk.steps,
    );
}
console.log(out.join(' | '));
