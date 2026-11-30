// the jeep into a stone field wall: node tools/stone-push.cjs <seed> [speed m/s 3] [wall 0] [secs 8] [side 1|-1]
// the jeep is put 5 m from the wall's face, square to it, he gets in and drives at it; it prints where the blocks went and how many of their locks still hold.
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2] || 7,
  vmax = +process.argv[3] || 3,
  k = +process.argv[4] || 0,
  secs = +process.argv[5] || 8,
  side = +process.argv[6] || 1;
// first find the wall, then make the game again with the jeep put in front of it
let g = Gm.newGame(seed, { yard: 1 });
const W0 = g.s.stones[k];
if (!W0) return console.log('seed', seed, 'has no stone wall', k);
const nx = -W0.az * side,
  nz = W0.ax * side;
G._jeepAt = [W0.x + nx * 6, W0.z + nz * 6, Math.atan2(-nx, -nz)];
g = Gm.newGame(seed, { yard: 1 });
const s = g.s,
  w = g.w,
  F = w.F,
  W = s.stones[k],
  e = Gm.jeepOf(g),
  o = Gm.op(g),
  hb = e.b * S;
console.log(
  'seed',
  seed,
  'speed',
  vmax,
  'wall',
  k,
  'at',
  W.x,
  W.z,
  'blocks',
  W.bs.length,
  'jeep at',
  F[hb].toFixed(1),
  F[hb + 2].toFixed(1),
);
Gm.cmd(g, ['l', 2]);
Gm.runToRest(g);
for (const z of Gm.zEnts(g)) z.st = 5;
{
  const r = hb + 39;
  w.setPos(o.b, F[hb] + F[r] * 1.3 - F[r + 2] * 0.4, 0.86, F[hb + 2] + F[r + 6] * 1.3 - F[r + 8] * 0.4);
}
if (o.gun) w.setPos(o.gun.b, F[hb] + 1.3, 1.2, F[hb + 2] - 0.1);
Gm.cmd(g, ['w', 1]);
Gm.runToRest(g);
console.log('get in', Gm.cmd(g, ['J']));
Gm.runToRest(g);
e.fuel = 5;
Gm.JEEP.vmax = vmax;
const y0 = W.bs.map((b) => F[b * S + 1]);
const locks = () => {
  let n = 0;
  const set = new Set(W.bs);
  for (let j = 0; j < w.nj; j++) if (w.JI[j * 4 + 2] && (set.has(w.JI[j * 4]) || set.has(w.JI[j * 4 + 1]))) n++;
  return n;
};
const L0 = locks();
let tms = 0,
  worst = 0,
  top = 0;
for (let i = 0; i < 60 * secs; i++) {
  const t0 = process.hrtime.bigint();
  Gm.cmd(g, ['w', 1, Math.round(-nx * 100), Math.round(-nz * 100)]);
  Gm.runToRest(g);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  tms += ms;
  worst = Math.max(worst, ms);
  const v = Gm.jeepSpeed(g, e);
  top = Math.max(top, v);
  if (i % 30 === 0) {
    const d = (F[hb] - W.x) * nx + (F[hb + 2] - W.z) * nz - 1.6 - 0.2;
    const fallen = W.bs.filter((b, q) => F[b * S + 1] < y0[q] - 0.1).length;
    console.log(
      't',
      (i / 60).toFixed(1),
      'v',
      v.toFixed(2),
      'bumper to face',
      d.toFixed(2),
      'locks',
      locks() + '/' + L0,
      'blocks down',
      fallen + '/' + W.bs.length,
      s.drive ? '' : 'OUT',
    );
  }
}
console.log('top speed', top.toFixed(2), 'ms a step', (tms / (60 * secs)).toFixed(2), 'worst', worst.toFixed(1));
