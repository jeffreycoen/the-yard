require('../../src/core.js');
require('../../src/walker.js');
const M = G.mech;
function run(s, dt, label) {
  const w = M.makeWorld();
  w.dt = dt;
  M.bindField(w);
  const mech = M.buildMech(w, { s, x: 0, z: 0, yaw: 0 });
  M.bindField(w);
  let minUp = 1;
  const hz = Math.round(1 / dt);
  const rep = (tag) =>
    console.log(
      label,
      tag,
      't',
      w.t.toFixed(2),
      mech.state.mode,
      'hull',
      mech.hull.pos.x.toFixed(2),
      mech.hull.pos.y.toFixed(2),
      mech.hull.pos.z.toFixed(2),
      'up',
      M.mechUp(mech).toFixed(3),
      'minUp',
      minUp.toFixed(3),
    );
  const steps = (sec) => {
    for (let i = 0; i < sec * hz; i++) {
      M.stepWorld(w);
      minUp = Math.min(minUp, M.mechUp(mech));
    }
  };
  steps(4);
  rep('stand 4s');
  M.mechCommand(mech, { travel: 0.9, heading: 0 });
  steps(5);
  rep('walk 5s');
  M.mechCommand(mech, { travel: 0, lateral: 0 });
  steps(3);
  rep('stop 3s');
  M.mechCommand(mech, { travel: 0.6, heading: 1.2 });
  steps(5);
  rep('turn 5s');
  M.mechCommand(mech, { travel: 0, lateral: 0 });
  steps(3);
  rep('stop 3s');
}
run(+process.argv[2] || 4 / 9, 1 / (+process.argv[3] || 180), 's=' + (process.argv[2] || '4/9'));
