// version 36: the machine-legged zombie walking at a still Rook in the yard, two-stick time. Prints seconds to come within 1.6 m (Rook's reach), falls, rises.
for (const f of ['core.js', 'mech.gen.js', 'body.js', 'lib.js', 'game.js']) require('/home/user/st/' + f);
const Gm = G.game;
const seed = +process.argv[2];
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  e = s.ents[s.zIdx];
Gm.cmd(g, ['l', 2]);
const d0 = Gm.liveDist(g);
let tReach = null,
  minD = 99;
const marks = [];
const t0 = performance.now();
function run(c) {
  Gm.cmd(g, c);
  while (s.res) Gm.tick(g);
}
for (let i = 0; i < 4 * 120 && tReach == null; i++) {
  run(['w', 15, 0, 0, 0, 100]);
  const d = Gm.liveDist(g);
  minD = Math.min(minD, d);
  if (i % 20 === 19) marks.push((s.steps / 60).toFixed(0) + 's:' + d.toFixed(1));
  if (d < 1.6) tReach = s.steps / 60;
}
console.log(
  '[' +
    seed +
    '] start ' +
    d0.toFixed(2) +
    ' m | reach 1.6 m at ' +
    (tReach == null ? 'never in 120 s' : tReach.toFixed(1) + ' s') +
    ' | closest ' +
    minD.toFixed(2) +
    ' | falls ' +
    (e.falls | 0) +
    ' rises ' +
    (e.rises | 0) +
    ' st ' +
    e.st +
    ' | rockets mean ' +
    ((e.thrSum || 0) / (e.thrN || 1)).toFixed(3) +
    ' peak ' +
    (e.thrPeak || 0).toFixed(2) +
    ' | ' +
    marks.join(' ') +
    ' | cpu ' +
    ((performance.now() - t0) / 1000).toFixed(1) +
    ' s',
);
