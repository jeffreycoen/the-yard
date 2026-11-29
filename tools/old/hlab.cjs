for (const f of ['core.js', 'walker.js', 'body.js']) require('../../src/' + f);
const Mx = G.mech,
  B = G.body;
const w = Mx.makeWorld(500, 500);
Mx.bindField(w);
const cr = B.build(w);
cr.mode = 'hold';
for (let i = 0; i < 40; i++) {
  Mx.stepWorld(w, null);
  if (i < 3 || i % 8 === 0) {
    const c = B.com(cr);
    console.log(
      i,
      'com',
      c.map((v) => v.toFixed(3)).join(' '),
      'angles',
      cr.joints
        .filter((j) => Math.abs(j.angle) > 0.02)
        .map((j) => j.name + ' ' + j.angle.toFixed(2))
        .join(', '),
      'loads',
      Object.keys(cr.load)
        .map((k) => k + ' ' + (cr.load[k] / (cr.mass * 9.8)).toFixed(2))
        .join(' '),
    );
  }
}
