for (const f of ['core.js', 'walker.js']) require('../../src/' + f);
const Mx = G.mech;
const mw = Mx.makeWorld(500, 500);
Mx.bindField(mw);
const mech = Mx.buildMech(mw, { x: 0, z: 0, yaw: 0, team: 2 });
Mx.bindField(mw);
const s = 16 / 49;
for (const b of mech.links)
  console.log(
    (b.name || b.kind).padEnd(14),
    b.kind.padEnd(9),
    'pos',
    (b.pos.x * s).toFixed(2),
    (b.pos.y * s).toFixed(2),
    (b.pos.z * s).toFixed(2),
    'half',
    (b.hx * s).toFixed(2),
    (b.hy * s).toFixed(2),
    (b.hz * s).toFixed(2),
    'kg',
    (b.m * s * s * s).toFixed(1),
  );
console.log(
  'mass kg',
  (mech.mass * s * s * s).toFixed(0),
  'joints',
  mech.joints.map((j) => j.name).join(','),
  Object.keys(mech).join(','),
);
console.log(
  'arms',
  JSON.stringify(Object.keys(mech.arms)),
  mech.arms.L ? Object.keys(mech.arms.L) : '',
  'legs.L',
  Object.keys(mech.legs.L).join(','),
  'head idx',
  mech.links.indexOf(mech.head),
  'torso idx',
  mech.links.indexOf(mech.torso),
  'upper',
  mech.upper && mech.links.indexOf(mech.upper),
  'waist',
  Object.keys(mech.waist),
);
for (const k of ['L', 'R'])
  console.log(
    k,
    'thigh idx',
    mech.links.indexOf(mech.legs[k].thigh),
    'x',
    mech.legs[k].thigh.pos.x,
    'arm',
    mech.arms[k] ? mech.links.indexOf(mech.arms[k].b || mech.arms[k]) : '?',
  );
