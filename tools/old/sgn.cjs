for (const f of ['core.js', 'walker.js', 'body.js']) require('../../src/' + f);
const Mx = G.mech,
  B = G.body;
for (const [nm, a] of [
  ['LhipF', -0.5],
  ['Lknee', 0.6],
  ['Lankle', 0.3],
  ['LhipA', 0.3],
  ['RhipA', 0.3],
  ['LshF', -0.6],
  ['LshA', 0.6],
  ['RshA', 0.6],
  ['Lelbow', -0.6],
  ['waist', 0.3],
]) {
  const w = Mx.makeWorld(500, 500);
  Mx.bindField(w);
  const cr = B.build(w);
  cr.mode = 'limp';
  w.gravity = 1e-3;
  B.place(cr, Mx.lib.v3(0, 1, 0), 0, 0, 1, 0);
  for (const j of cr.joints) j.target = 0;
  cr.J[nm].target = a;
  cr.P.pelvis.invM = 0;
  cr.P.pelvis.invIb.x = cr.P.pelvis.invIb.y = cr.P.pelvis.invIb.z = 0;
  const end = {
    LhipF: 'Lfoot',
    Lknee: 'Lfoot',
    Lankle: 'Lfoot',
    LhipA: 'Lfoot',
    RhipA: 'Rfoot',
    LshF: 'Lhand',
    LshA: 'Lhand',
    RshA: 'Rhand',
    Lelbow: 'Lhand',
    waist: 'head',
  }[nm];
  const p0 = { ...cr.P[end].pos };
  for (let i = 0; i < 240; i++) Mx.stepWorld(w, null);
  const p = cr.P[end].pos;
  console.log(
    nm,
    a,
    '->',
    end,
    'moved x',
    ((p.x - p0.x) / 4).toFixed(2),
    'y',
    ((p.y - p0.y) / 4).toFixed(2),
    'z',
    ((p.z - p0.z) / 4).toFixed(2),
    'angle',
    cr.J[nm].angle.toFixed(2),
  );
}
