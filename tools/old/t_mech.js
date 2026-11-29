require('../../src/core.js');
require('../../src/walker.js');
const M = G.mech;
function run(s, label) {
  const w = M.makeWorld();
  w.mechs = undefined;
  M.bindField(w);
  const mech = M.buildMech(w, { s, x: 0, z: 0, yaw: 0 });
  M.bindField(w);
  const t0 = Date.now();
  let minUp = 1;
  const rep = (tag) =>
    console.log(
      label,
      tag,
      't',
      w.t.toFixed(2),
      'mode',
      mech.state.mode,
      'hull',
      mech.hull.pos.x.toFixed(2),
      mech.hull.pos.y.toFixed(2),
      mech.hull.pos.z.toFixed(2),
      'up',
      M.mechUp(mech).toFixed(3),
      'minUp',
      minUp.toFixed(3),
      'torn',
      mech.joints.filter((j) => j.torn).length,
    );
  const steps = (n) => {
    for (let i = 0; i < n; i++) {
      M.stepWorld(w);
      minUp = Math.min(minUp, M.mechUp(mech));
    }
  };
  steps(600);
  rep('stand 5s');
  M.mechCommand(mech, { travel: 0.9, heading: 0 });
  steps(720);
  rep('walk 6s');
  M.mechCommand(mech, { travel: 0, lateral: 0 });
  steps(480);
  rep('stop 4s');
  M.mechCommand(mech, { travel: 0.6, heading: 1.2 });
  steps(720);
  rep('turn-walk 6s');
  M.mechCommand(mech, { travel: 0, lateral: 0 });
  steps(480);
  rep('stop 4s');
  console.log(
    label,
    'mass',
    mech.mass.toFixed(0),
    'ms per step',
    ((Date.now() - t0) / 3000).toFixed(3),
    'links',
    mech.links.length,
    'joints',
    mech.joints.length,
  );
}
run(1, 's=1  ');
run(0.5, 's=0.5');
