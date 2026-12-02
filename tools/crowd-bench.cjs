// The dead crowding him: every zombie told where he is, he stands still, and the game runs for the given seconds. Prints the time a game step takes
// (all steps, and steps with one or more of the dead within 6 m of him), how many were near and down near him, his bites, and the final hash.
// node tools/crowd-bench.cjs seed secs [key=val ...]: key=val sets ZD fields (nearIT, downIT, farIT) before the game is made.
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js']);
const Gm = G.game;
const [seed, secs, ...kv] = process.argv.slice(2);
for (const p of kv) {
  const [k, v] = p.split('=');
  Gm.ZD[k] = +v;
}
const g = Gm.newGame(+seed, { yard: 1 }),
  s = g.s;
Gm.cmd(g, ['l', 2]);
while (s.arrive) {
  if (!s.res && !Gm.cmd(g, ['w', Gm.LIVE.slice])) break;
  Gm.runToRest(g);
}
for (const e of Gm.zEnts(g)) Gm.zAlert(g, e, 'bench');
const PF = G.pf;
const N = Math.round(+secs * 60);
let all = 0,
  nAll = 0,
  crowd = 0,
  nCrowd = 0,
  near = 0,
  down = 0,
  worst = 0,
  cPhys = 0,
  cThink = 0,
  cYard = 0,
  phys = 0,
  scr = 0;
const t00 = performance.now();
while ((s.steps | 0) < N + 0 && !s.over) {
  if (!s.res && !Gm.cmd(g, ['w', Gm.LIVE.slice])) break;
  while (s.res) {
    PF.on = 1;
    PF.zPhys = PF.zTouch = PF.zThink = PF.yard = 0;
    const t0 = performance.now();
    Gm.tick(g);
    const ms = performance.now() - t0;
    PF.on = 0;
    all += ms;
    nAll++;
    worst = Math.max(worst, ms);
    near += PF.nNear;
    phys += PF.nPhys;
    scr += PF.nScript;
    down += PF.nDown;
    if (PF.nNear >= 1) {
      cPhys += PF.zPhys;
      cThink += PF.zThink + PF.zTouch;
      cYard += PF.yard;
      crowd += ms;
      nCrowd++;
    }
  }
}
const o = Gm.op(g);
console.log(
  JSON.stringify({
    seed: +seed,
    set: kv.join(' ') || 'as now',
    steps: nAll,
    msStep: +(all / nAll).toFixed(2),
    msCrowdStep: nCrowd ? +(crowd / nCrowd).toFixed(2) : null,
    crowdSteps: nCrowd,
    nearPhys: nCrowd ? +(cPhys / nCrowd).toFixed(2) : null,
    nearThinkTouch: nCrowd ? +(cThink / nCrowd).toFixed(2) : null,
    nearYard: nCrowd ? +(cYard / nCrowd).toFixed(2) : null,
    worst: +worst.toFixed(1),
    physAvg: +(phys / nAll).toFixed(2),
    scriptAvg: +(scr / nAll).toFixed(2),
    nearAvg: +(near / nAll).toFixed(2),
    downNearAvg: +(down / nAll).toFixed(2),
    hp: o ? o.hp : null,
    over: !!s.over,
    wall: +((performance.now() - t00) / 1000).toFixed(0),
    hash: Gm.hashGame(g),
  }),
);
