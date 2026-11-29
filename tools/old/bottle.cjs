// harness: Rook 3 m from the zombie throws a bottle or brick at its pelvis; prints every body the thrown thing touched
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S;
const [wid, gap, seed] = JSON.parse(process.argv[2]);
const g = Gm.newGame(seed, { sure: 1, yard: 1 }),
  s = g.s,
  w = g.w,
  o = Gm.op(g),
  e = s.ents[s.zIdx],
  m = Gm.zOf(g);
s.kit.thr[wid] = 3;
s.peace = 1;
{
  const zx = w.F[e.b * S],
    zz = w.F[e.b * S + 2],
    ox = w.F[o.b * S],
    oz = w.F[o.b * S + 2],
    l = Math.hypot(zx - ox, zz - oz);
  w.setPos(o.b, zx - ((zx - ox) / l) * gap, w.F[o.b * S + 1], zz - ((zz - oz) / l) * gap);
}
s.ap = 3;
const q = Gm.quantAim(w.F[e.b * S] - w.F[o.b * S], w.F[e.b * S + 2] - w.F[o.b * S + 2]);
const r0 = s.radio.length;
Gm.cmd(g, ['a', Gm.VERB[wid.toUpperCase()], q[0], q[1], 0]);
let n = 0,
  th = null;
while (g.s.res && n < 600) {
  Gm.tick(g);
  n++;
  th = th || s.ents.find((x) => x.wid === wid);
  if (th && n % 5 == 0 && n < 80)
    console.log(
      'step',
      n,
      'y',
      w.F[th.b * S + 1].toFixed(2),
      'to zombie',
      Math.hypot(w.F[th.b * S] - w.F[e.b * S], w.F[th.b * S + 2] - w.F[e.b * S + 2]).toFixed(2),
      th.zdone ? 'zdone' : '',
    );
}
console.log(
  s.radio
    .slice(r0)
    .map((r) => r.txt)
    .join(' | '),
);
