for (const f of ['core.js', 'walker.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const GG = G.game;
let t0 = Date.now();
const g = GG.newGame(+process.argv[2] || 12345);
console.log('new', Date.now() - t0, 'ms');
const m = g.s.ents[g.s.mechIdx];
const mm = g.s.mw.mechs[0];
console.log('mech ent', m.id, 'hull', mm.hull.pos, 'op', GG.op(g).x, GG.op(g).z);
for (let turn = 0; turn < (+process.argv[3] || 8); turn++) {
  t0 = Date.now();
  const ok = GG.cmd(g, ['e']);
  const n = GG.runToRest(g);
  console.log(
    'turn',
    turn,
    'ok',
    ok,
    'ticks',
    n,
    'ms',
    Date.now() - t0,
    'mode',
    mm.state.mode,
    'fallen',
    G.mech.mechFallen(mm),
    'park',
    m.park,
    'plan',
    m.plan && m.plan.ty,
    'pos',
    [(mm.hull.pos.x * 4) / 9, (mm.hull.pos.y * 4) / 9, (mm.hull.pos.z * 4) / 9].map((v) => v.toFixed(2)).join(','),
    'torn',
    mm.joints.filter((j) => j.torn).length,
    'hash',
    GG.hashGame(g),
    'over',
    g.s.over,
  );
  if (g.s.over) break;
}
