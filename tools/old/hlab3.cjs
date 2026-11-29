for (const f of ['core.js', 'walker.js', 'body.js']) require('../../src/' + f);
const Mx = G.mech,
  B = G.body;
const w = Mx.makeWorld(500, 500);
Mx.bindField(w);
const cr = B.build(w);
cr.mode = 'hold';
const J = cr.J,
  P = cr.P,
  j = J.Lankle;
for (let i = 0; i < 9; i++) {
  Mx.stepWorld(w, null);
  console.log(
    i,
    'ang',
    j.angle.toFixed(4),
    'tgt',
    j.target,
    'wRel(prep)',
    j.wRel.toFixed(3),
    'wTgt',
    j._wTgt.toFixed(3),
    'mAcc',
    j._mAcc.toFixed(1),
    'budget',
    j._mBudget.toFixed(0),
    'foot w',
    P.Lfoot.w.x.toFixed(3),
    'shank w',
    P.Lshank.w.x.toFixed(3),
    'foot q',
    P.Lfoot.q.x.toFixed(4),
    'shank q',
    P.Lshank.q.x.toFixed(4),
  );
}
