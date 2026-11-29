for (const f of ['core.js', 'walker.js']) require('../../src/' + f);
const Mx = G.mech;
const mw = Mx.makeWorld(500, 500);
Mx.bindField(mw);
const mech = Mx.buildMech(mw, { x: 0, z: 0, yaw: 0, team: 2 });
Mx.bindField(mw);
const s = 0.25,
  m3 = s * s * s,
  t4 = m3 * s; // torque scales with mass x length x (length/time^2 = 1)
const names = [
  'hull (pelvis)',
  'L hip block',
  'L yaw block',
  'L thigh',
  'L shin',
  'L ankle block',
  'L foot',
  'R hip block',
  'R yaw block',
  'R thigh',
  'R shin',
  'R ankle block',
  'R foot',
  'torso slab',
  'L arm',
  'R arm',
  'head',
  'tank',
  'tank',
];
let tot = 0,
  my = 0;
mech.links.forEach((b, i) => {
  const bm = 1 / b.invM;
  tot += bm;
  my += bm * b.pos.y;
  console.log(
    names[i].padEnd(15),
    'kg',
    ((1 / b.invM) * m3).toFixed(1).padStart(6),
    'size m',
    (2 * b.hx * s).toFixed(2),
    'x',
    (2 * b.hy * s).toFixed(2),
    'x',
    (2 * b.hz * s).toFixed(2),
    'friction',
    b.friction,
  );
});
console.log(
  'total kg',
  (tot * m3).toFixed(1),
  'mech.mass',
  mech.mass,
  'centre of mass height m',
  ((my / tot) * s).toFixed(2),
  'of top',
  ((mech.head.pos.y + mech.head.hy) * s).toFixed(2),
);
console.log('gravity', mw.gravity, 'dt', mw.dt);
for (const j of mech.joints.slice(0, 6).concat(mech.joints.slice(12)))
  console.log(
    j.name.padEnd(12),
    Object.keys(j)
      .filter((k) => typeof j[k] === 'number')
      .map((k) => k + '=' + +j[k].toPrecision(4))
      .join(' '),
  );
console.log('joint keys', Object.keys(mech.joints[0]).join(','));
console.log('k', JSON.stringify(mech.k).slice(0, 600));
