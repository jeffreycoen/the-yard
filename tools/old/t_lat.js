for (const f of ['core.js', 'walker.js']) require('../../src/' + f);
const Mx = G.mech;
for (const [f, l, name] of [
  [0.9, 0, 'fwd'],
  [-0.9, 0, 'back'],
  [0, 0.9, 'lat+'],
  [0, -0.9, 'lat-'],
  [0.64, 0.64, 'diag'],
  [-0.64, 0.64, 'bdiag'],
]) {
  const mw = Mx.makeWorld(60, 60);
  Mx.bindField(mw);
  const m = Mx.buildMech(mw, { x: 0, z: 0, yaw: 0, team: 2 });
  Mx.bindField(mw);
  for (let i = 0; i < 480; i++) Mx.stepWorld(mw, null);
  let minUp = 1;
  const out = [];
  for (let turn = 0; turn < 12; turn++) {
    // walk 690 steps, freeze (no-op), repeat; last 3 turns reversed to test switching
    const sg = turn >= 8 ? -1 : 1;
    for (let i = 0; i < 690; i++) {
      Mx.mechCommand(m, { travel: f * sg, lateral: l * sg });
      Mx.stepWorld(mw, null);
      minUp = Math.min(minUp, m.hull.R[4]);
    }
    if (turn === 7 || turn === 11) out.push(m.hull.pos.x.toFixed(2) + ',' + m.hull.pos.z.toFixed(2));
  }
  console.log(
    name,
    'minUp',
    minUp.toFixed(3),
    'fallen',
    Mx.mechFallen(m),
    'pos after 8, 12:',
    out.join(' | '),
    'torn',
    m.joints.filter((j) => j.torn).length,
  );
}
