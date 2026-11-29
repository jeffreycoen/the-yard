// the zombie laid face down (harness), then a hatchet chop straight down onto each limb part by direct call: does it come away?
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S,
  B = G.body,
  Mx = G.mech;
for (const [nm, wid] of [
  ['Rfarm', 'hatchet'],
  ['Rhand', 'hatchet'],
  ['Rshank', 'hatchet'],
  ['Rfoot', 'hatchet'],
  ['Ruarm', 'hatchet'],
  ['Rthigh', 'hatchet'],
  ['Rfarm', 'knife'],
  ['Rfarm', 'pipe'],
]) {
  const g = Gm.newGame(+process.argv[2] || 12345, { sure: 1, yard: 1 }),
    s = g.s,
    e = s.ents[s.zIdx],
    cr = Gm.zOf(g);
  const cx = cr.P.pelvis.pos.x,
    cz = cr.P.pelvis.pos.z,
    x0 = cx / 4,
    z0 = cz / 4;
  for (const b of cr.links) {
    b.pos.x -= cx;
    b.pos.z -= cz;
  }
  B.place(cr, Mx.lib.v3(1, 0, 0), Math.PI / 2, x0, 0.14, z0);
  cr.mode = 'limp';
  for (let i = 0; i < 300; i++) Mx.stepWorld(s.zw, null);
  const b = cr.P[nm],
    x = b.pos.x / 4,
    y = b.pos.y / 4,
    z = b.pos.z / 4;
  const r0 = s.radio.length;
  const d = [0.3, -0.954, 0];
  Gm.zBlow(g, e, cr, { k: 'swing', wid, b: -1, dir: d }, x - d[0] * 0.15, y - d[1] * 0.15, z - d[2] * 0.15, [0, 0, 0]);
  console.log(
    nm,
    s.radio
      .slice(r0)
      .map((r) => r.txt)
      .join(' | '),
    'lost:',
    Object.keys(cr.lost).join(',') || '-',
  );
}
