for (const f of ['core.js', 'walker.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const GG = G.game;
const g = GG.newGame(12345);
const m = g.s.ents[g.s.mechIdx],
  mm = g.s.mw.mechs[0],
  mw = g.s.mw;
console.log('loop', JSON.stringify(g.M.spawns.haulerLoop));
const names = {};
for (const k in GG.K) names[GG.K[k]] = k;
for (let turn = 0; turn < +process.argv[2]; turn++) {
  GG.cmd(g, ['e']);
  let n = 0;
  while (g.s.res && n < 2000) {
    GG.tick(g);
    n++;
    if (n % +process.argv[3] === 0 || !g.s.res) {
      const touched = {};
      for (const c of mw.contacts) {
        if (c.b && c.b.ext !== undefined) {
          const kd = g.w.I[c.b.ext * 8 + 0];
          touched[c.a.name + '>' + c.b.ext] = (c.pn || 0).toFixed(0);
        }
      }
      console.log(
        turn,
        n,
        mm.state.mode,
        'act',
        m.act && m.act.ty,
        m.act && m.act.t,
        'park',
        m.park,
        'still',
        m.still,
        'y',
        ((mm.hull.pos.y * 4) / 9).toFixed(2),
        'xz',
        ((mm.hull.pos.x * 4) / 9).toFixed(2),
        ((mm.hull.pos.z * 4) / 9).toFixed(2),
        'up',
        mm.hull.R[4].toFixed(3),
        'hd',
        mm.state.heading.toFixed(2),
        mm.state.headingT.toFixed(2),
        'hull',
        Math.atan2(mm.hull.R[6], mm.hull.R[8]).toFixed(2),
        'go',
        m.act && m.act.go,
        'rT',
        (mm.state.recoverT || 0).toFixed(1),
        'res',
        g.s.res && g.s.res.kind,
        JSON.stringify(touched),
      );
    }
  }
}
