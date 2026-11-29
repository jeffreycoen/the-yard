for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  g = Gm.newGame(12345),
  m = Gm.zOf(g),
  k = 0.25,
  kf = 75 / 19960;
const row = (n, b) =>
  console.log(
    n.padEnd(12),
    'full size m (x wide, y tall, z long)',
    (b.hx * 2 * k).toFixed(3),
    (b.hy * 2 * k).toFixed(3),
    (b.hz * 2 * k).toFixed(3),
    'kg',
    ((1 / b.invM) * kf).toFixed(1),
    'centre height m',
    (b.pos.y * k).toFixed(2),
  );
row('hull', m.hull);
if (m.waist) row('torso', m.waist.b);
for (const s of ['L', 'R'])
  for (const n in m.legs[s]) {
    const b = m.legs[s][n];
    if (b && b.hx) row(s + ' ' + n, b);
  }
for (const b of m.bodies || [])
  if (
    ![m.hull, m.waist && m.waist.b].includes(b) &&
    !Object.values(m.legs.L).includes(b) &&
    !Object.values(m.legs.R).includes(b)
  )
    row('other', b);
console.log(
  'feet centres apart m',
  (Math.abs(m.legs.L.foot.pos.x - m.legs.R.foot.pos.x) * k).toFixed(3),
  'total kg',
  (m.mass * kf).toFixed(1),
);
