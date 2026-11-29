for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S,
  Mx = G.mech;
for (const [wid, part, n] of [
  ['r22', 1, 1],
  ['r22', 0, 3],
  ['r22', 4, 4],
  ['r22', 6, 4],
  ['hunt', 4, 2],
  ['shot', 2, 2],
  ['rev', 1, 2],
  ['r22', 3, 2],
]) {
  const g = Gm.newGame(12345, { sure: 1 }),
    s = g.s,
    w = g.w,
    o = Gm.op(g),
    e = s.ents[s.nearDead],
    m = Gm.zOf(g);
  s.peace = 1;
  s.kit.ready[0] = { id: wid, dur: 9, wear: 0 };
  for (const a in s.kit.ammo) s.kit.ammo[a] = 9;
  const q = Gm.quantAim(w.F[e.b * S] - w.F[o.b * S], w.F[e.b * S + 2] - w.F[o.b * S + 2]);
  const ch = Gm.hitChance(g, Gm.VERB.W1, q[0], q[1], part);
  const out = [];
  for (let i = 0; i < n; i++) {
    s.ap = 3;
    const ok = Gm.cmdSync(g, ['a', Gm.VERB.W1, q[0], q[1], part]);
    out.push(
      (ok ? '' : 'REFUSED ') +
        'st' +
        e.st +
        ' ' +
        m.state.mode +
        ' up' +
        m.hull.R[4].toFixed(2) +
        ' minJ' +
        Math.min(...m.joints.map((j) => j.jHealth)).toFixed(2) +
        ' torn' +
        m.joints
          .filter((j) => j.torn)
          .map((j) => j.name)
          .join('/'),
    );
  }
  console.log(wid, 'part', part, 'chance', ch && ch.p, '|', out.join(' | '), 'cause', e.cause);
}
