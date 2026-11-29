for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S;
for (const [wid, part, n, after] of JSON.parse(process.argv[2])) {
  const g = Gm.newGame(+process.argv[3] || 12345, { sure: 1, yard: 1 }),
    s = g.s,
    w = g.w,
    o = Gm.op(g),
    e = s.ents[s.nearDead],
    m = Gm.zOf(g);
  s.kit.ready[0] = { id: wid, dur: 9, wear: 0 };
  for (const a in s.kit.ammo) s.kit.ammo[a] = 9;
  const d = () => Math.hypot(w.F[e.b * S] - w.F[o.b * S], w.F[e.b * S + 2] - w.F[o.b * S + 2]).toFixed(2);
  const out = [];
  for (let i = 0; i < n; i++) {
    s.ap = 3;
    const q = Gm.quantAim(w.F[e.b * S] - w.F[o.b * S], w.F[e.b * S + 2] - w.F[o.b * S + 2]);
    const ok = Gm.cmdSync(g, ['a', Gm.VERB.W1, q[0], q[1], part]);
    out.push(
      (ok ? '' : 'REFUSED ') +
        'st' +
        e.st +
        ' ' +
        m.mode +
        ' up' +
        m.P.chest.R[4].toFixed(2) +
        ' minJ' +
        Math.min(...m.joints.map((j) => j.jHealth)).toFixed(2) +
        ' torn:' +
        m.joints
          .filter((j) => j.torn)
          .map((j) => j.name)
          .join('/') +
        ' lost:' +
        Object.keys(m.lost).join('/'),
    );
  }
  console.log(wid, 'part', part, '|', out.join(' | '), 'cause', e.cause);
  const tr = [];
  for (let t = 0; t < after; t++) {
    Gm.cmdSync(g, ['e']);
    tr.push(
      d() + ' ' + m.mode + (m.P.chest.R[7] < -0.3 ? ' face down' : m.P.chest.R[7] > 0.3 ? ' face up' : ' on side'),
    );
  }
  console.log('   then end turns: dist', tr.join(' | '));
}
