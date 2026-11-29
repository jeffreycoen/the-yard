require('../../src/core.js');
require('../../src/walker.js');
const M = G.mech;
for (const tr of [0.9, 1.5, 2.5]) {
  const w = M.makeWorld();
  M.bindField(w);
  const mech = M.buildMech(w, { x: 0, z: 0 });
  M.bindField(w);
  let minUp = 1;
  const steps = (sec) => {
    for (let i = 0; i < sec * 120; i++) {
      M.stepWorld(w);
      minUp = Math.min(minUp, M.mechUp(mech));
    }
  };
  steps(3);
  M.mechCommand(mech, { travel: tr, heading: 0 });
  steps(4);
  const z0 = mech.hull.pos.z;
  steps(6);
  const v = (mech.hull.pos.z - z0) / 6;
  M.mechCommand(mech, { travel: 0, lateral: 0 });
  let ts = 0;
  while (mech.state.mode !== 'STAND' && ts < 10) {
    steps(0.25);
    ts += 0.25;
  }
  console.log(
    'travel',
    tr,
    'speed m/s',
    v.toFixed(2),
    'mode',
    mech.state.mode,
    'stop time',
    ts,
    'minUp',
    minUp.toFixed(3),
    'caps',
    JSON.stringify(M.mechCaps(mech, w.dt)).slice(0, 200),
  );
}
