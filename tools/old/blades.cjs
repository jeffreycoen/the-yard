// yard, sure aim (harness), Rook stood near the zombie by the harness; one weapon or thrown thing at one called part; prints what each blow did
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[3] || 12345,
  gap = +process.argv[4] || 1.1;
for (const [wid, part, n] of JSON.parse(process.argv[2])) {
  const g = Gm.newGame(seed, { sure: 1, yard: 1 }),
    s = g.s,
    w = g.w,
    o = Gm.op(g),
    e = s.ents[s.zIdx],
    m = Gm.zOf(g);
  const thr = Gm.THRV.includes(wid);
  if (!thr) s.kit.ready[0] = { id: wid, dur: 9, wear: 0 };
  else s.kit.thr[wid] = 9;
  {
    const zx = w.F[e.b * S],
      zz = w.F[e.b * S + 2],
      ox = w.F[o.b * S],
      oz = w.F[o.b * S + 2],
      l = Math.hypot(zx - ox, zz - oz);
    const gg = thr ? 4 : gap;
    w.setPos(o.b, zx - ((zx - ox) / l) * gg, w.F[o.b * S + 1], zz - ((zz - oz) / l) * gg);
  }
  console.log('== seed', seed, wid, 'part', part);
  for (let i = 0; i < n; i++) {
    s.ap = 3;
    s.peace = 1;
    const r0 = s.radio.length;
    const tx = (thr ? w.F[m.P.chest.si * S] : w.F[e.b * S]) - w.F[o.b * S],
      tz = (thr ? w.F[m.P.chest.si * S + 2] : w.F[e.b * S + 2]) - w.F[o.b * S + 2];
    const q = Gm.quantAim(tx, tz);
    const verb = thr ? Gm.VERB[wid.toUpperCase()] : Gm.VERB.W1;
    const ok = Gm.cmdSync(g, ['a', verb, q[0], q[1], thr ? 0 : part]);
    for (const r of s.radio.slice(r0)) console.log('  ', r.txt);
    console.log(
      '   ->',
      ok ? '' : 'REFUSED',
      'state',
      e.st,
      m.mode,
      'health',
      JSON.stringify(m.hp || {}),
      'lost',
      Object.keys(m.lost).join(','),
    );
    if (e.st === 5) break;
  }
}
