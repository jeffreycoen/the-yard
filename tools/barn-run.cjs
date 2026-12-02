// Bell and Barn (version 185), the dead awake: he is put 3 m outside the barn's doorway, walks in on the stick to the bell on the back wall and rings it, walks
// out of the doorway and round the barn's side to the middle of its back wall, sets the charge there from outside, and walks 12 m straight off. Each second it
// prints how many of the dead are in the barn and near it and how many have noticed him; at the end, the mission's count.
// node tools/barn-run.cjs [seed ...]  (seeds drawn fresh when none are given, printed first). SIDE=1: the charge at the side wall he comes round instead.
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game,
  S = G.core.S;
const seeds = process.argv.slice(2).map(Number);
if (!seeds.length) for (let i = 0; i < 3; i++) seeds.push(100000 + Math.floor(Math.random() * 900000));
console.log('seeds ' + seeds.join(' '));
for (const seed of seeds) {
  const g = Gm.newGame(seed, { yard: 1, mission: 'barn' }),
    s = g.s,
    w = g.w,
    F = w.F,
    o = Gm.op(g),
    Bn = g.M.lay.barn,
    Lb = g.M.lay.bell,
    fx = Lb[2],
    fz = Lb[3], // from the back wall toward the doorway
    Wd = s.stones.find((q) => q.bldg && Math.hypot(q.x - Bn.x, q.z - Bn.z) < 0.5);
  Gm.cmd(g, ['l', 2]);
  Gm.runToRest(g);
  const put = (x, z) => {
    const dx = x - F[o.b * S],
      dz = z - F[o.b * S + 2];
    w.setPos(o.b, x, F[o.b * S + 1], z);
    w.setVel(o.b, 0, 0, 0);
    if (o.gun) w.setPos(o.gun.b, F[o.gun.b * S] + dx, F[o.gun.b * S + 1], F[o.gun.b * S + 2] + dz);
  };
  const half = 3.6,
    inB = (z, m) => Math.abs(F[z.b * S] - Bn.x) < half + m && Math.abs(F[z.b * S + 2] - Bn.z) < half + m,
    up = () => Gm.zEnts(g).filter((z) => z.st !== 5 && !z.noRise);
  let t = 0;
  const line = (k) =>
    console.log(
      '  ' + (t / 60).toFixed(0) + ' s ' + k + ': in the barn ' + up().filter((z) => inB(z, -0.3)).length + ', within 2 m of it ' +
        up().filter((z) => inB(z, 2)).length + ', up ' + up().length + ', noticed ' + Gm.zEnts(g).filter((z) => z.noticed).length +
        ', him ' + (Gm.alive(o) ? 'hp ' + Math.round(o.hp) : 'DEAD') + (s.grab ? ' GRABBED' : '') + '; goal: ' + s.goal.text,
    );
  const step = (sx, sz) => {
    Gm.cmd(g, ['w', 1, sx, sz]);
    Gm.runToRest(g);
    t++;
    if (process.env.DBG && !step.br) {
      const br = Wd.js.filter((q) => !w.JI[q[0] * G.core.JNI + G.core.JALIVE]);
      if (br.length) {
        step.br = 1;
        for (const q of br.slice(0, 4)) {
          const cs = [];
          for (let c = 0; c < w.nc; c++) {
            let a = w.CI[c * 2], b = w.CI[c * 2 + 1];
            if (a < 0) a = -1 - a;
            if (b < 0) b = -1 - b;
            for (const sb of [q[1], q[2]]) if (a === sb || b === sb) { const ob = a === sb ? b : a, oe = s.ents[w.I[ob * G.core.NI + G.core.IO.OW]]; cs.push(ob + ':' + w.I[ob * G.core.NI + G.core.IO.KD] + ':' + (oe ? oe.t + (oe.roof ? 'R' : '') : '-')); }
          }
          console.log('   broken weld ' + q[1] + '-' + q[2] + ' (' + [q[1], q[2]].map((b) => s.ents[w.I[b * G.core.NI + G.core.IO.OW]].t + (b === Wd.roof ? 'R' : '') + '@' + F[b * S + 1].toFixed(2)).join(' ') + ') touching ' + cs.join(' '));
        }
        const b0 = br[0][1];
        console.log('   first weld broke at ' + (t / 60).toFixed(1) + ' s, stone at ' + [F[b0 * S] - Bn.x, F[b0 * S + 1], F[b0 * S + 2] - Bn.z].map((v) => v.toFixed(2)).join(',') + '; him at ' + (F[o.b * S] - Bn.x).toFixed(2) + ',' + (F[o.b * S + 2] - Bn.z).toFixed(2) + '; dead near it ' + Gm.zEnts(g).filter((z) => Math.hypot(F[z.b * S] - F[b0 * S], F[z.b * S + 2] - F[b0 * S + 2]) < 1.2).map((z) => z.id + ' st ' + z.st).join(', '));
      }
    }
    if (t % 120 === 0) line('');
  };
  const walkTo = (x, z, cap) => {
    for (let i = 0; i < (cap || 900) && Gm.alive(o) && !s.over; i++) {
      const dx = x - F[o.b * S],
        dz = z - F[o.b * S + 2],
        d = Math.hypot(dx, dz);
      if (d < 0.35) return true;
      step(Math.round((dx / d) * 100), Math.round((dz / d) * 100));
    }
    return false;
  };
  const D = Bn.door;
  put(D[0] + fx * 2.5, D[1] + fz * 2.5);
  for (let i = 0; i < 30; i++) step(0, 0);
  line('at the doorway');
  const bl = s.ents[s.bell],
    bx = F[bl.b * S],
    bz = F[bl.b * S + 2];
  const a = walkTo(D[0] - fx * 1, D[1] - fz * 1),
    b = walkTo(bx + fx * 0.9, bz + fz * 0.9);
  const u = Gm.useAll(g).find((q) => q.cmd && q.cmd[0] === 'b') || Gm.useInfo(g);
  line('at the bell (reached ' + a + ' ' + b + '), USE ' + (u && u.name + ' ' + u.act));
  if (u && u.cmd) {
    Gm.cmd(g, u.cmd);
    Gm.runToRest(g);
    for (let i = 0; i < 900 && s.busy; i++) step(0, 0);
  }
  line('rung');
  // out, then round the side to the back
  const sx = -fz,
    sz = fx; // along the back wall
  walkTo(D[0] - fx * 0.5, D[1] - fz * 0.5);
  walkTo(D[0] + fx * 1.2, D[1] + fz * 1.2);
  walkTo(Bn.x + fx * (half + 1.2) + sx * (half + 1.2), Bn.z + fz * (half + 1.2) + sz * (half + 1.2));
  const SIDE = !!process.env.SIDE;
  if (!SIDE) {
    walkTo(Bn.x - fx * (half + 1.2) + sx * (half + 1.2), Bn.z - fz * (half + 1.2) + sz * (half + 1.2));
    walkTo(Bn.x - fx * (half + 0.55), Bn.z - fz * (half + 0.55));
  } else walkTo(Bn.x + sx * (half + 0.55), Bn.z + sz * (half + 0.55));
  for (let i = 0; i < 20; i++) step(0, 0);
  const uc = Gm.useAll(g).find((q) => q.cmd && q.cmd[0] === 'E');
  line('at the ' + (SIDE ? 'side' : 'back') + ' wall, charge ' + (uc ? 'offered' : 'NOT offered'));
  if (uc) {
    Gm.cmd(g, uc.cmd);
    Gm.runToRest(g);
    for (let i = 0; i < 900 && s.busy; i++) step(0, 0);
  }
  line('charge ' + (s.charges && s.charges.length ? 'set' : 'NOT set'));
  const ox = F[o.b * S] - Bn.x,
    oz = F[o.b * S + 2] - Bn.z,
    ol = Math.hypot(ox, oz);
  walkTo(Bn.x + (ox / ol) * (ol + 12), Bn.z + (oz / ol) * (ol + 12), 900);
  for (let i = 0; i < 60 * 14 && !s.goal.fin && !s.over; i++) step(0, 0);
  line('end');
  console.log(
    'seed ' + seed + ': ' + JSON.stringify({ n: s.goal.n, under: (s.goal.under || []).length, done: s.goal.done, fin: s.goal.fin, over: s.over && s.over.reason }) +
      ' him ' + (Gm.alive(o) ? 'alive' : 'DEAD') + ', bell ' + (w.JI[bl.weld * G.core.JNI + G.core.JALIVE] ? 'on the wall' : 'down'),
  );
}
