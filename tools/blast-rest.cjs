// The dead coming apart: every zombie told where he is; after LEAD seconds a grenade bursts at the zombie nearest him (and again at the next nearest),
// then for SECS seconds this prints, each second, how many of the dead are in full physics, how many are dead and not yet at rest, the fastest part
// of a dead body (m/s, its solver speed halved), the torn joints, and the game step time. Last line: when each dead one came to rest.
// node tools/blast-rest.cjs seed [lead 15] [secs 20] [key=val ...] (ZD fields)
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js']);
const Gm = G.game,
  S = G.core.S;
const [seed, lead, secs, ...kv] = process.argv.slice(2);
for (const p of kv) {
  const [k, v] = p.split('=');
  Gm.ZD[k] = +v;
}
const g = Gm.newGame(+seed, { yard: 1 }),
  s = g.s,
  w = g.w;
Gm.cmd(g, ['l', 2]);
while (s.arrive) {
  if (!s.res && !Gm.cmd(g, ['w', Gm.LIVE.slice])) break;
  Gm.runToRest(g);
}
s.peace = 1;
for (const e of Gm.zEnts(g)) Gm.zAlert(g, e, 'bench');
const PF = G.pf;
function run(n, each) {
  let k = 0;
  while (k < n) {
    if (!s.res && !Gm.cmd(g, ['w', Gm.LIVE.slice])) break;
    while (s.res && k < n) {
      PF.on = 1;
      const t0 = performance.now();
      Gm.tick(g);
      each && each(performance.now() - t0);
      PF.on = 0;
      k++;
    }
  }
}
run(+(lead || 15) * 60);
const o = Gm.op(g),
  ox = w.F[o.b * S],
  oz = w.F[o.b * S + 2];
const Z = Gm.zEnts(g)
  .map((e) => [e, Math.hypot(w.F[e.b * S] - ox, w.F[e.b * S + 2] - oz)])
  .sort((a, b) => a[1] - b[1]);
// the burst goes where the most of the dead stand within 5 m of it
let best = null,
  bn = -1;
for (const [e] of Z) {
  const x = w.F[e.b * S],
    z = w.F[e.b * S + 2],
    n = Z.filter(([f]) => Math.hypot(w.F[f.b * S] - x, w.F[f.b * S + 2] - z) < 5).length;
  if (n > bn) ((bn = n), (best = [x + 0.8, z + 0.5]));
}
console.log('burst among ' + bn + ' of the dead');
Gm.grenBlast(g, best[0], 0.3, best[1], -1, 0);
const restAt = {};
const N = +(secs || 20);
const lines = [];
for (let sec = 0; sec < N; sec++) {
  let ms = 0,
    n = 0,
    vmax = 0,
    loose = 0,
    phys = 0;
  run(60, (t) => {
    ms += t;
    n++;
    phys += PF.nPhys;
  });
  let deadMoving = 0,
    torn = 0;
  for (const e of Gm.zEnts(g)) {
    const m = Gm.zOf(g, e);
    if (!m) continue;
    for (const j of m.joints) if (j.broken || j.torn || j.off) torn++;
    if (e.st !== Gm.ST.DOWN) continue;
    if (m.frozen) {
      if (restAt[e.id] == null) restAt[e.id] = sec;
      continue;
    }
    deadMoving++;
    for (const b of m.links) vmax = Math.max(vmax, Math.hypot(b.v.x, b.v.y, b.v.z) / 2);
  }
  lines.push(
    't+' +
      (sec + 1) +
      ' s: in physics ' +
      (phys / n).toFixed(1) +
      ', dead not at rest ' +
      deadMoving +
      ', fastest dead part ' +
      vmax.toFixed(1) +
      ' m/s, torn joints ' +
      torn +
      ', step ' +
      (ms / n).toFixed(1) +
      ' ms',
  );
}
console.log(
  (kv.join(' ') || 'as now') +
    '\n' +
    lines.join('\n') +
    '\nat rest (s after the bursts): ' +
    JSON.stringify(restAt) +
    ' over ' +
    !!s.over,
);
