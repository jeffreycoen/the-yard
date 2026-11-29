for (const f of ['core.js', 'walker.js', 'body.js']) require('../../src/' + f);
const Mx = G.mech,
  B = G.body;
const w = Mx.makeWorld(500, 500);
Mx.bindField(w);
const cr = B.build(w);
cr.mode = 'hold';
const t = (n) => B.tilt(cr.P[n], [0, 1], [1, 0])[0].toFixed(3);
for (let i = 0; i < 241; i += 1) {
  Mx.stepWorld(w, null);
  if (i % 40 === 0) {
    const c = B.com(cr);
    console.log(
      i,
      'com z',
      c[2].toFixed(3),
      'y',
      c[1].toFixed(3),
      'tilt foot',
      t('Lfoot'),
      'shank',
      t('Lshank'),
      'thigh',
      t('Lthigh'),
      'pelvis',
      t('pelvis'),
      'chest',
      t('chest'),
      'head',
      t('head'),
      '| ank',
      cr.J.Lankle.angle.toFixed(3),
      (cr.J.Lankle._mAcc / cr.J.Lankle._mBudget).toFixed(2),
      'knee',
      cr.J.Lknee.angle.toFixed(3),
      'hip',
      cr.J.LhipF.angle.toFixed(3),
      (cr.J.LhipF._mAcc / cr.J.LhipF._mBudget).toFixed(2),
      'waist',
      cr.J.waist.angle.toFixed(3),
      (cr.J.waist._mAcc / cr.J.waist._mBudget).toFixed(2),
      'foot y',
      (cr.P.Lfoot.pos.y / 4).toFixed(3),
    );
  }
}
