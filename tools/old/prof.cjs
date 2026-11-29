for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js']) require('../../src/' + f);
const Mx = G.mech,
  B = G.body,
  v3 = Mx.lib.v3;
for (const it of [20, 10]) {
  const w = Mx.makeWorld(500, 500);
  Mx.bindField(w);
  const cr = B.build(w);
  cr.iters = it;
  B.place(cr, v3(1, 0, 0), Math.PI / 2, 0, 0.14, 0);
  cr.mode = 'limp';
  for (let i = 0; i < 240; i++) Mx.stepWorld(w, null);
  cr.goal = { x: 0, z: 8 };
  cr.fp = B.LIB.down;
  cr.mode = 'found';
  const z0 = cr.P.pelvis.pos.z / 4;
  let t0 = Date.now();
  for (let i = 0; i < 1440; i++) Mx.stepWorld(w, null);
  const t = Date.now() - t0;
  t0 = Date.now();
  Mx.strip(w);
  for (let i = 0; i < 20; i++) structuredClone(w);
  Mx.bindField(w);
  console.log(
    'iters',
    it,
    'ms/step',
    (t / 1440).toFixed(3),
    'moved',
    (cr.P.pelvis.pos.z / 4 - z0).toFixed(2),
    'clone ms',
    ((Date.now() - t0) / 20).toFixed(1),
    'contacts',
    w.contacts.length,
  );
}
