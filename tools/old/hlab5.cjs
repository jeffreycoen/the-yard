for (const f of ['core.js', 'walker.js', 'body.js']) require('../../src/' + f);
const Mx = G.mech,
  B = G.body;
const o = JSON.parse(process.argv[2] || '{}');
const w = Mx.makeWorld(500, 500);
Mx.bindField(w);
const cr = B.build(w);
cr.mode = 'hold';
for (const j of cr.joints) {
  if (o.tau) j.tauMax *= o.tau;
  if (o.kp) j.kp *= o.kp;
  if (o.kd) j.kd *= o.kd;
  if (o.nopre)
    Object.defineProperty(j, 'wPre', {
      get() {
        return null;
      },
      set() {},
    });
  if (o.I) j.Ichain *= o.I;
}
let mx = 0;
for (let i = 0; i < 30; i++) {
  Mx.stepWorld(w, null);
  const t = B.tilt(cr.P.pelvis, [0, 1], [1, 0])[0];
  if (Math.abs(t) > Math.abs(mx)) mx = t;
}
console.log(
  JSON.stringify(o),
  'pelvis tilt peak',
  mx.toFixed(3),
  'hip sat',
  (cr.J.LhipF._mAcc / cr.J.LhipF._mBudget).toFixed(2),
  'kp',
  cr.J.LhipF.kp.toFixed(0),
  'kd',
  cr.J.LhipF.kd.toFixed(0),
  'I',
  cr.J.LhipF.Ichain.toFixed(0),
);
