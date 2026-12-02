// Medicine Run (version 179), step by step with him moved by hand between steps: he sets the charge at the middle of the chemist's front wall from outside,
// walks 12 m off, it bursts; he goes in (the front wall's stones still standing are counted, and he is walked to the locker through the gap if there is
// one), pries the locker with the crowbar, takes what is in it and doses himself. AWAKE=1 leaves the dead in play (else they are set aside).
// node tools/med-run.cjs [seed ...]  (seeds drawn fresh when none are given, printed first)
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game,
  S = G.core.S;
const seeds = process.argv.slice(2).map(Number);
if (!seeds.length) for (let i = 0; i < 3; i++) seeds.push(100000 + Math.floor(Math.random() * 900000));
console.log('seeds ' + seeds.join(' '));
for (const seed of seeds) {
  const g = Gm.newGame(seed, { yard: 1, mission: 'medicine' }),
    s = g.s,
    w = g.w,
    F = w.F,
    o = Gm.op(g),
    C = g.M.lay.chem,
    Bo = g.M.lay.bldgs.find((b) => b.kind === 'chem'),
    lk = s.ents[s.chemLocker];
  Gm.cmd(g, ['l', 2]);
  Gm.runToRest(g);
  if (!process.env.AWAKE)
    for (const z of Gm.zEnts(g)) if (Math.hypot(F[z.b * S] - C.x, F[z.b * S + 2] - C.z) > 2.5) z.st = 5; // the one shut in the chemist's stays
  const put = (x, z) => {
    const dx = x - F[o.b * S],
      dz = z - F[o.b * S + 2];
    w.setPos(o.b, x, F[o.b * S + 1], z);
    w.setVel(o.b, 0, 0, 0);
    if (o.gun) w.setPos(o.gun.b, F[o.gun.b * S] + dx, F[o.gun.b * S + 1], F[o.gun.b * S + 2] + dz);
  };
  const wait = (n) => {
    for (let i = 0; i < n && !s.over; i++) {
      Gm.cmd(g, ['w', 1]);
      Gm.runToRest(g);
    }
  };
  // the front face is toward the road: the doorway side, Bo.k 1 to +x, 3 to -x; its stones' outer face from the ring itself
  const sd = Bo.k === 1 ? 1 : -1,
    Wd = s.stones.find((q) => q.bldg && Math.hypot(q.x - C.x, q.z - C.z) < 0.5),
    fx = C.x + sd * (Math.max(...Wd.bs.map((b) => sd * (F[b * S] - C.x))) + 0.18);
  put(fx + sd * 0.55, C.z);
  wait(60);
  Gm.cmd(g, ['E']);
  Gm.runToRest(g);
  for (let i = 0; i < 900 && s.busy; i++) wait(1);
  console.log('seed ' + seed + ' charge ' + (s.charges ? 'set' : 'NOT set') + '; ' + s.radio.slice(-1)[0].txt);
  put(fx + sd * 2, C.z + (C.z > 0 ? -12 : 12));
  wait(60 * 12);
  const still = Wd.bs.filter(
      (b) => Math.abs(F[b * S] - fx + sd * 0.18) < 0.3 && Math.abs(F[b * S + 2] - C.z) < 2.2 && F[b * S + 1] < 1.2,
    ).length,
    gone = Wd.bs.filter((b) => F[b * S + 1] < 0.25 || Math.hypot(F[b * S] - C.x, F[b * S + 2] - C.z) > 3).length;
  console.log(
    '  after the burst: ' +
      gone +
      ' of ' +
      Wd.bs.length +
      ' stones down or thrown; front wall stones still standing low: ' +
      still +
      '; him ' +
      (Gm.alive(o) ? 'alive' : 'DEAD') +
      '; ' +
      s.radio
        .slice(-2)
        .map((q) => q.txt)
        .join(' | '),
  );
  // to the locker
  s.kit.tools.crowbar = s.kit.tools.crowbar || 20;
  const lx = F[lk.b * S] + lk.nx * 0.75,
    lz = F[lk.b * S + 2] + lk.nz * 0.75;
  put(lx, lz);
  wait(30);
  let u = Gm.useInfo(g);
  console.log('  at the locker: USE ' + JSON.stringify(u && { name: u.name, act: u.act, p: u.p }));
  for (let k = 0; k < 12 && u && (u.cmd || u.verb != null) && s.loot.med < 1; k++) {
    Gm.cmd(g, u.verb != null ? ['a', u.verb, 0, 0] : u.cmd);
    Gm.runToRest(g);
    for (let i = 0; i < 1200 && s.busy; i++) wait(1);
    if (process.env.DBG) console.log('   open ' + s.open + ' res ' + !!s.res);
    for (let t = 0; t < 5 && lk.items && lk.items.length; t++) {
      if (!Gm.cmd(g, ['T', 0])) break; // TAKE, as the box's screen does
      Gm.runToRest(g);
    }
    wait(30);
    u = Gm.useInfo(g);
    if (process.env.DBG)
      console.log(
        '   use step ' +
          k +
          ': ' +
          JSON.stringify(u && { name: u.name, act: u.act, cmd: u.cmd, verb: u.verb }) +
          ' | ' +
          s.radio.slice(-1)[0].txt +
          ' | locker ' +
          JSON.stringify(lk.items) +
          ' hid ' +
          JSON.stringify(lk.hid) +
          ' pack ' +
          JSON.stringify(s.kit.pack) +
          ' pick ' +
          JSON.stringify(s.pick && Object.keys(s.pick)) +
          ' loot ' +
          JSON.stringify(s.loot),
      );
  }
  console.log(
    '  medicine in hand ' +
      s.loot.med +
      '; ' +
      s.radio
        .slice(-2)
        .map((q) => q.txt)
        .join(' | '),
  );
  console.log('  MEDICINE: ' + Gm.cmd(g, ['a', Gm.VERB.MED, 0, 0])); // the red button by the sticks, or USE away from the locker
  Gm.runToRest(g);
  wait(10);
  console.log('  goal ' + JSON.stringify(s.goal) + ' over ' + (s.over ? s.over.reason : 'no') + ' sick ' + o.sick);
}
