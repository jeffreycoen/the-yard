for (const f of ['core.js', 'walker.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const GG = G.game,
  S = G.core.S;
const g = GG.newGame(12345);
const m = g.s.ents[g.s.mechIdx],
  mm = g.s.mw.mechs[0],
  w = g.w,
  o = GG.op(g);
GG.cmdSync(g, ['e']);
GG.cmdSync(g, ['e']);
w.setPos(o.b, w.F[m.b * S] + 6.5, 0.862, w.F[m.b * S + 2] + (+process.argv[2] || 2));
for (let t = 0; t < 5; t++) {
  GG.cmd(g, ['e']);
  let n = 0,
    fired = 0;
  while (g.s.res && n < 2000) {
    GG.tick(g);
    n++;
    const sh = g.s.ents.filter((e) => e.t === 'shell' && e.st === 11).length;
    if (sh) fired = Math.max(fired, sh);
    if (n % 40 === 0)
      console.log(
        ' ',
        n,
        'act',
        JSON.stringify(m.act),
        'mode',
        mm.state.mode,
        'park',
        m.park,
        'aimYaw',
        mm.aimYaw,
        'torsoYaw',
        Math.atan2(mm.waist.b.R[6], mm.waist.b.R[8]).toFixed(2),
      );
  }
  console.log(
    'turn',
    t,
    'ticks',
    n,
    'plan',
    JSON.stringify(m.plan),
    'hp',
    o.hp,
    'ost',
    o.st,
    'shells seen',
    fired,
    'fired',
    g.s.fired,
    g.s.radio.slice(-1)[0].txt,
  );
}
