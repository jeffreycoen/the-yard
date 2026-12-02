// Quiet Ward (version 184), the dead awake: he is put 4 m outside the hall's doorway (its north end), crouches, and walks in on the stick (crouched) up the middle aisle to
// the surgeon's kit, searches it and takes everything, walks back out of the doorway, and is then put beside the jeep. Each second it prints how many of
// the dead have noticed him. node tools/ward-run.cjs [seed ...]  (seeds drawn fresh when none are given, printed first). STAND=1: he walks upright.
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game,
  S = G.core.S;
const seeds = process.argv.slice(2).map(Number);
if (!seeds.length) for (let i = 0; i < 3; i++) seeds.push(100000 + Math.floor(Math.random() * 900000));
console.log('seeds ' + seeds.join(' '));
for (const seed of seeds) {
  const g = Gm.newGame(seed, { yard: 1, mission: 'ward' }),
    s = g.s,
    w = g.w,
    F = w.F,
    o = Gm.op(g),
    H = g.M.lay.hall,
    kit = g.M.lay.kit,
    e = Gm.jeepOf(g);
  Gm.cmd(g, ['l', 2]);
  Gm.runToRest(g);
  const put = (x, z) => {
    const dx = x - F[o.b * S],
      dz = z - F[o.b * S + 2];
    w.setPos(o.b, x, F[o.b * S + 1], z);
    w.setVel(o.b, 0, 0, 0);
    if (o.gun) w.setPos(o.gun.b, F[o.gun.b * S] + dx, F[o.gun.b * S + 1], F[o.gun.b * S + 2] + dz);
  };
  const woke = () => Gm.zEnts(g).filter((z) => z.noticed).length,
    sitting = () => Gm.zEnts(g).filter((z) => z.scene && z.scene.k === 'chair').length;
  let t = 0,
    grabs = 0;
  const step = (sx, sz) => {
    Gm.cmd(g, ['w', 1, sx, sz]);
    Gm.runToRest(g);
    t++;
    if (o.held || s.grab) grabs++;
    if (process.env.NOISE && s.noise.length)
      for (const n of s.noise.slice(-3))
        if (n !== step.last && (step.last = n)) console.log('   noise ' + JSON.stringify(n));
    if (t % 60 === 0)
      console.log(
        '  t ' +
          t / 60 +
          ' s at ' +
          F[o.b * S].toFixed(1) +
          ',' +
          F[o.b * S + 2].toFixed(1) +
          ' noticed ' +
          woke() +
          ' by ' +
          Gm.zEnts(g)
            .filter((z) => z.noticed)
            .map((z) => z.noticedBy)
            .join(',') +
          ' sitting ' +
          sitting() +
          ' stance ' +
          o.stance +
          ' ' +
          (Gm.alive(o) ? '' : 'DEAD'),
      );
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
  const out = H.door[1] > H.z ? 1 : -1; // which way the doorway faces along z
  put(H.door[0], H.door[1] + out * 4);
  for (let i = 0; i < 30; i++) step(0, 0);
  if (!process.env.STAND) (Gm.cmd(g, ['s', 1]), Gm.runToRest(g));
  console.log(
    'seed ' + seed + ' at the door, crouched ' + (o.stance === 1) + ', noticed ' + woke() + ', sitting ' + sitting(),
  );
  const ok1 = walkTo(H.door[0], H.door[1]),
    ok2 = walkTo(H.door[0], H.door[1] - out * 1.2),
    ok3 = walkTo(kit[0] + (kit[0] > H.door[0] ? -0.7 : 0.7), kit[1]);
  console.log(
    '  reached door ' +
      ok1 +
      ', inside ' +
      ok2 +
      ', kit ' +
      ok3 +
      ' after ' +
      (t / 60).toFixed(0) +
      ' s; noticed ' +
      woke(),
  );
  const u = Gm.useInfo(g);
  if (u && u.verb != null) {
    Gm.cmd(g, ['a', u.verb, 0, 0]);
    Gm.runToRest(g);
    for (let i = 0; i < 900 && s.busy; i++) step(0, 0);
    for (let k = 0; k < 6; k++) if (!Gm.cmd(g, ['T', 0])) break;
  }
  console.log(
    '  USE was ' +
      (u && u.name + ' ' + u.act) +
      '; kit left ' +
      JSON.stringify(s.ents[s.surgKit].items) +
      ' loot ' +
      JSON.stringify(s.loot) +
      ' goal ' +
      s.goal.text,
  );
  walkTo(H.door[0], H.door[1] - out * 1.2);
  walkTo(H.door[0], H.door[1] + out * 3);
  console.log(
    '  out of the door after ' +
      (t / 60).toFixed(0) +
      ' s; noticed ' +
      woke() +
      ', grabbed for ' +
      grabs +
      ' steps, ' +
      (Gm.alive(o) ? 'alive' : 'DEAD'),
  );
  put(F[e.b * S] + 2, F[e.b * S + 2]);
  for (let i = 0; i < 5; i++) step(0, 0);
  console.log('  at the jeep: goal ' + JSON.stringify(s.goal) + ' over ' + (s.over ? s.over.reason : 'no'));
}
