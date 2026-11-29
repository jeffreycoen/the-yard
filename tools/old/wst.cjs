for (const f of ['core.js', 'walker.js', 'body.js']) require('../../src/' + f);
const Mx = G.mech,
  B = G.body;
const w = Mx.makeWorld(500, 500);
Mx.bindField(w);
const cr = B.build(w);
cr.mode = 'limp';
w.gravity = 1e-3;
B.place(cr, Mx.lib.v3(0, 1, 0), 0, 0, 1, 0);
for (const j of cr.joints) j.target = 0;
const j = cr.J.waist;
j.target = 0.3;
cr.P.pelvis.invM = 0;
cr.P.pelvis.invIb.x = cr.P.pelvis.invIb.y = cr.P.pelvis.invIb.z = 0;
console.log('kp', j.kp.toFixed(0), 'kd', j.kd.toFixed(0), 'I', j.Ichain.toFixed(0), 'tauMax', j.tauMax);
for (let i = 0; i < 6; i++) {
  Mx.stepWorld(w, null);
  console.log(
    i,
    'ang',
    j.angle.toFixed(4),
    'wRel',
    j.wRel.toFixed(4),
    'wTgt',
    j._wTgt.toFixed(4),
    'mAcc',
    j._mAcc.toFixed(1),
    'bud',
    j._mBudget.toFixed(1),
    'chest w',
    cr.P.chest.w.x.toFixed(4),
  );
}
