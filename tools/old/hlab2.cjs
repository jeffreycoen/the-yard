for (const f of ['core.js', 'walker.js', 'body.js']) require('../../src/' + f);
const Mx = G.mech,
  B = G.body;
const w = Mx.makeWorld(500, 500);
Mx.bindField(w);
const cr = B.build(w);
cr.mode = process.argv[2] || 'hold';
const J = cr.J,
  P = cr.P;
for (let i = 0; i < 16; i++) {
  Mx.stepWorld(w, null);
  console.log(
    i,
    'ank',
    J.Lankle.angle.toFixed(3),
    'mAcc',
    (J.Lankle._mAcc / J.Lankle._mBudget).toFixed(2),
    'knee',
    J.Lknee.angle.toFixed(3),
    (J.Lknee._mAcc / J.Lknee._mBudget).toFixed(2),
    'hip',
    J.LhipF.angle.toFixed(3),
    (J.LhipF._mAcc / J.LhipF._mBudget).toFixed(2),
    'foot y',
    P.Lfoot.pos.y.toFixed(3),
    'vy',
    P.Lfoot.v.y.toFixed(2),
    'wx',
    P.Lfoot.w.x.toFixed(2),
    'pelvis vy',
    P.pelvis.v.y.toFixed(2),
    'load',
    ((cr.load.Lfoot || 0) / (cr.mass * 9.8)).toFixed(2),
  );
}
console.log(
  'ankle kp',
  J.Lankle.kp.toFixed(0),
  'kd',
  J.Lankle.kd.toFixed(0),
  'I',
  J.Lankle.Ichain.toFixed(1),
  'tauMax',
  J.Lankle.tauMax,
  'knee kp',
  J.Lknee.kp.toFixed(0),
  'kd',
  J.Lknee.kd.toFixed(0),
  'I',
  J.Lknee.Ichain.toFixed(0),
);
