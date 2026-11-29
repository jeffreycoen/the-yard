// yard, sure aim (harness), one weapon, shots at one called part; prints what each round did
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S;
for (const [wid, part, n] of JSON.parse(process.argv[2])) {
  const g = Gm.newGame(+process.argv[3] || 12345, { sure: 1, yard: 1 }),
    s = g.s,
    w = g.w,
    o = Gm.op(g),
    e = s.ents[s.zIdx],
    m = Gm.zOf(g);
  s.kit.ready[0] = { id: wid, dur: 9, wear: 0 };
  for (const a in s.kit.ammo) s.kit.ammo[a] = 9;
  console.log('==', wid, 'aimed at part', part);
  for (let i = 0; i < n; i++) {
    s.ap = 3;
    const r0 = s.radio.length;
    const q = Gm.quantAim(w.F[e.b * S] - w.F[o.b * S], w.F[e.b * S + 2] - w.F[o.b * S + 2]);
    const ok = Gm.cmdSync(g, ['a', Gm.VERB.W1, q[0], q[1], part]);
    for (const r of s.radio.slice(r0)) console.log('  ', r.txt);
    console.log(
      '   ->',
      ok ? '' : 'REFUSED',
      'state',
      e.st,
      m.mode,
      'health',
      JSON.stringify(m.hp || {}),
      'dist',
      Math.hypot(w.F[e.b * S] - w.F[o.b * S], w.F[e.b * S + 2] - w.F[o.b * S + 2]).toFixed(1),
      'weak joints',
      m.joints
        .filter((j) => j.jHealth < 0.99)
        .map((j) => j.name + ':' + j.jHealth.toFixed(2))
        .join(' '),
    );
    if (e.st === 5) break;
  }
}
