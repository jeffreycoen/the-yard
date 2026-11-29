for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  h = G.tests._h,
  S = G.core.S;
const seed = +process.argv[2] || 12345;
const N = +process.argv[3] || 40;
const want = { 1: 0, 3: 2, 5: 1, 4: 4, 6: 3 };
for (const [wid, dist] of [
  ['r22', 6],
  ['r22', 15],
  ['r22', 28],
  ['rev', 6],
  ['rev', 15],
  ['hunt', 28],
  ['shot', 6],
  ['xbow', 10],
  ['knife', 1.2],
  ['pipe', 1.2],
  ['hatchet', 1.2],
]) {
  const row = [];
  for (const p of [0, 1, 2, 3, 4]) {
    const a = h.stageHit(seed, 'dead', 0, wid, dist, 1);
    const c = Gm.hitChance(a.g, Gm.VERB.W1, a.q[0], a.q[1], p);
    let n = 0;
    for (let i = 0; i < N; i++) {
      const b = h.stageHit(seed, 'dead', 0, wid, dist, 1);
      b.g.s.roll = (seed * 31 + i * 2654435761) >>> 0 || 1;
      const e = b.e,
        pu0 = e.push || 0;
      Gm.cmdSync(b.g, ['a', Gm.VERB.W1, b.q[0], b.q[1], p]);
      const hit =
        p === 0 || p === 2
          ? (e.push || 0) > pu0 || e.limp.some((v) => v) || e.st === Gm.ST.DOWN || e.stag
          : p === 1
            ? e.st === Gm.ST.DOWN || e.limp[0] > 0 || e.stag
            : e.limp[want[p]] > 0;
      if (hit) n++;
    }
    row.push(Gm.PARTN[p] || 'plain', (c ? c.p : '-') + '% shown', Math.round((n / N) * 100) + '% real |');
  }
  console.log(wid, dist + ' m:', row.join(' '));
}
