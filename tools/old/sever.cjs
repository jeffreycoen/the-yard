// a hatchet chop straight across the right forearm and the right shin, from the side, by direct call (harness): does the part come away?
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S;
for (const nm of ['Rfarm', 'Rhand', 'Rshank', 'Rfoot']) {
  const g = Gm.newGame(+process.argv[2] || 12345, { sure: 1, yard: 1 }),
    s = g.s,
    e = s.ents[s.zIdx],
    m = Gm.zOf(g),
    b = m.P[nm];
  const x = b.pos.x / 4,
    y = b.pos.y / 4,
    z = b.pos.z / 4;
  const r0 = s.radio.length;
  for (const wid of ['hatchet']) {
    const px = m.P.pelvis.pos.x / 4,
      pz = m.P.pelvis.pos.z / 4;
    let hx = x - px,
      hz = z - pz;
    const l = Math.hypot(hx, hz);
    hx /= l;
    hz /= l;
    const d = [-hx * 0.8, -0.6, -hz * 0.8];
    Gm.zBlow(g, e, m, { k: 'swing', wid, b: -1, dir: d }, x - d[0] * 0.06, y - d[1] * 0.06, z - d[2] * 0.06, [0, 0, 0]);
  }
  console.log(
    nm,
    s.radio
      .slice(r0)
      .map((r) => r.txt)
      .join(' | '),
    'lost:',
    Object.keys(m.lost).join(','),
  );
}
