// Clear the Road (version 176): the dead set aside, he gets in and drives up the road's middle at full stick into the barricades; when the jeep stalls against
// one it backs off (BACK m) and goes again. Prints where it is, the welds broken in each barricade's road wall, and how the mission ends.
// node tools/road-ram.cjs [seed ...]  (seeds drawn fresh when none are given, printed first). SECS: how long (default 40). BACK: m to back off (default 4).
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game,
  S = G.core.S;
const seeds = process.argv.slice(2).map(Number);
if (!seeds.length) for (let i = 0; i < 3; i++) seeds.push(100000 + Math.floor(Math.random() * 900000));
console.log('seeds ' + seeds.join(' '));
const SECS = +(process.env.SECS || 40),
  BACK = +(process.env.BACK || 4);
for (const seed of seeds) {
  const g = Gm.newGame(seed, { yard: 1, mission: 'clear-road' }),
    s = g.s,
    w = g.w,
    F = w.F,
    e = Gm.jeepOf(g),
    o = Gm.op(g),
    hb = e.b * S,
    L = g.M.lay,
    rx = g.M.road.x;
  Gm.cmd(g, ['l', 2]);
  Gm.runToRest(g);
  if (!process.env.AWAKE) for (const z of Gm.zEnts(g)) z.st = 5; // AWAKE=1 leaves the dead in play
  const r = hb + 39;
  w.setPos(o.b, F[hb] + F[r] * 1.3 - F[r + 2] * 0.4, 0.86, F[hb + 2] + F[r + 6] * 1.3 - F[r + 8] * 0.4);
  if (o.gun) w.setPos(o.gun.b, F[hb] + 1.3, 1.2, F[hb + 2] - 0.1);
  Gm.cmd(g, ['w', 1]);
  Gm.runToRest(g);
  Gm.cmd(g, ['J']);
  Gm.runToRest(g);
  for (let i = 0; i < 120; i++) {
    Gm.cmd(g, ['w', 1, 0, 0]);
    Gm.runToRest(g);
  }
  const roadW = s.stones.filter((Wd) => Math.abs(Wd.x - rx) < 0.01),
    broken = (Wd) => Wd.js.filter((j) => !w.jOn || true).length; // placeholder replaced below
  let tms = 0,
    mode = 'go',
    stuck = 0,
    backTo = 0,
    lastZ = F[hb + 2];
  for (let i = 0; i < 60 * SECS && !s.over; i++) {
    const x = F[hb],
      z = F[hb + 2],
      v = Gm.jeepSpeed(g, e);
    let sx, sz;
    if (mode === 'go') {
      const dl = Math.hypot(rx - x, 6);
      sx = Math.round(((rx - x) / dl) * 100);
      sz = Math.round((6 / dl) * 100);
      stuck = Math.abs(v) < 0.3 && i > 60 ? stuck + 1 : 0;
      if (stuck > 45) {
        mode = 'back';
        backTo = z - BACK;
        stuck = 0;
      }
    } else {
      sx = 0;
      sz = -100;
      if (z < backTo || (Math.abs(v) < 0.1 && ++stuck > 90)) {
        mode = 'go';
        stuck = 0;
      }
    }
    const t0 = Date.now();
    Gm.cmd(g, ['w', 1, sx, sz]);
    Gm.runToRest(g);
    tms += Date.now() - t0;
    if (i % 120 === 0)
      console.log(
        '  t ' +
          (i / 60).toFixed(0) +
          ' z ' +
          z.toFixed(1) +
          ' v ' +
          v.toFixed(1) +
          ' ' +
          mode +
          ' fuel ' +
          e.fuel.toFixed(2) +
          ' in seat ' +
          !!s.drive +
          ' goal ' +
          s.goal.text +
          ' | him ' +
          (Gm.alive(o) ? 'blood ' + (+o.blood || 0).toFixed(2) + ' sick ' + o.sick : 'DEAD') +
          ' | dead standing ' +
          Gm.zEnts(g).filter((z) => z.st !== 5).length +
          ' | step ms ' +
          (tms / Math.max(1, i)).toFixed(1),
      );
  }
  const moved = roadW.map(
    (Wd) =>
      Wd.bs.filter((b) => Math.abs(F[b * S + 2] - Wd.z) > 0.6 || F[b * S + 1] < 0.3).length + ' of ' + Wd.bs.length,
  );
  console.log(
    'seed ' +
      seed +
      ' road-wall stones shifted over 0.6 m: ' +
      moved.join(', ') +
      '; jeep z ' +
      F[hb + 2].toFixed(1) +
      ' up ' +
      F[r + 4].toFixed(2) +
      ' over ' +
      (s.over ? s.over.reason : 'no'),
  );
  console.log(
    '  ' +
      s.radio
        .slice(-4)
        .map((q) => q.who + ': ' + q.txt)
        .join(' | '),
  );
}
