// test harness: the yard's zombie is laid face down, unhurt, at its start (harness only), then turns are ended
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S,
  B = G.body,
  Mx = G.mech;
const o = JSON.parse(process.argv[2] || '{}');
const g = Gm.newGame(o.seed || 12345, { yard: 1 }),
  s = g.s,
  w = g.w,
  op = Gm.op(g),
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
B.place(cr, Mx.lib.v3(1, 0, 0), ((o.supine ? -1 : 1) * Math.PI) / 2, x0, 0.14 - 0, z0 + (o.dz || 0));
for (const n of o.weak || []) cr.J[n].jHealth = o.h || 0.4;
if (o.broken) {
  cr.broken = {};
  for (const n of o.broken) cr.broken[n] = 1;
}
cr.mode = 'limp';
for (let i = 0; i < 300; i++) Mx.stepWorld(s.zw, null);
const d = () => Math.hypot(cr.P.pelvis.pos.x / 4 - w.F[op.b * S], cr.P.pelvis.pos.z / 4 - w.F[op.b * S + 2]).toFixed(2);
console.log('start', d(), 'pelvis y', (cr.P.pelvis.pos.y / 4).toFixed(2), 'face', cr.P.chest.R[7].toFixed(2));
for (let t = 0; t < (o.turns || 4); t++) {
  const t0 = Date.now();
  Gm.cmdSync(g, ['e']);
  console.log(
    'turn',
    s.turn,
    'dist',
    d(),
    'mode',
    cr.mode,
    'pelvis',
    (cr.P.pelvis.pos.y / 4).toFixed(2),
    'falls',
    e.falls,
    'searches',
    cr.searches | 0,
    'rise',
    cr.rise
      ? JSON.stringify({
          ok: !!cr.rise.p,
          tries: cr.rise.tries,
          secs: cr.rise.secs && +cr.rise.secs.toFixed(1),
          pace: cr.rise.pace && +cr.rise.pace.toFixed(2),
        })
      : '-',
    'walks',
    JSON.stringify(cr.walks || null),
    'found',
    cr.found ? cr.found.pace.toFixed(2) : '-',
    ((Date.now() - t0) / 1000).toFixed(0) + 's',
    '| nearest part to Rook',
    Math.min(...cr.links.map((b) => Math.hypot(b.pos.x / 4 - w.F[op.b * S], b.pos.z / 4 - w.F[op.b * S + 2]))).toFixed(
      2,
    ),
    'Rook at',
    w.F[op.b * S].toFixed(2),
    w.F[op.b * S + 2].toFixed(2),
    'hp',
    op.hp,
  );
}
