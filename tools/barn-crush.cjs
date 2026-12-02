// Bell and Barn, measured (version 185): the farm's barn with the dead inside it, and what a charge set against its back wall does to them. The dead
// outside the barn are set aside, and EXTRA (3 when left out) are stood inside, spread over the floor (spawnZ after the start: it settles every one of the
// dead's machines again, which on some seeds shoves the barn down before the charge; the DBG lines show the roof's height before it goes off). He
// sets the charge at the middle of the back wall (IN=1: from inside, against its inner face), is moved 12 m off, and after SECS (15) seconds it prints the
// stones down, the roof, and each of the dead: killed (and how), on the floor and unable to rise, on the floor, or up.
// node tools/barn-crush.cjs [seed ...]  (seeds drawn fresh when none are given, printed first)
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game,
  S = G.core.S;
const seeds = process.argv.slice(2).map(Number);
if (!seeds.length) for (let i = 0; i < 3; i++) seeds.push(100000 + Math.floor(Math.random() * 900000));
console.log('seeds ' + seeds.join(' '));
const extra = process.env.EXTRA != null ? +process.env.EXTRA : 3,
  secs = +(process.env.SECS || 15),
  IN = !!process.env.IN;
for (const seed of seeds) {
  const g = Gm.newGame(seed, { yard: 1, place: 'farm' }),
    s = g.s,
    w = g.w,
    F = w.F,
    o = Gm.op(g),
    Bn = g.M.lay.barn,
    Bo = g.M.lay.bldgs.find((b) => b.kind === 'barn'),
    Wd = s.stones.find((q) => q.bldg && Math.hypot(q.x - Bn.x, q.z - Bn.z) < 0.5);
  s.kit.tools.charge = 1;
  Gm.cmd(g, ['l', 2]);
  Gm.runToRest(g);
  const ins = (x, z, m) => Math.abs(x - Bn.x) < m && Math.abs(z - Bn.z) < m;
  // the ring's half-width from its stones
  const half = Math.max(...Wd.bs.filter((b) => b !== Wd.roof).map((b) => Math.max(Math.abs(F[b * S] - Bn.x), Math.abs(F[b * S + 2] - Bn.z))));
  const zs = Gm.zEnts(g).filter((z) => ins(F[z.b * S], F[z.b * S + 2], half - 0.2));
  for (const z of Gm.zEnts(g)) if (zs.indexOf(z) < 0) z.st = 5;
  // the doorway faces the road: Bo.k 3 to -x, 1 to +x; the back wall is the other way
  const fd = Bo.k === 1 ? 1 : -1,
    back = -fd;
  const spots = [[0.5, -1.8], [-0.8, 1.9], [1.6, -0.2], [-1.9, -1.4], [0.9, 2.0], [-0.2, 0.9]];
  for (let i = 0; i < extra; i++) {
    const p = spots[i % spots.length];
    zs.push(Gm.spawnZ(g, Bn.x + back * p[0] * 0.9, Bn.z + p[1], Math.random() * 6.28));
  }
  for (let i = 0; i < 30; i++) {
    Gm.cmd(g, ['w', 1]);
    Gm.runToRest(g);
  }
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
  const rf = (k) => process.env.DBG && console.log('  ' + k + ': roof ' + (Wd.roof != null ? F[Wd.roof * S + 1].toFixed(2) : '-'));
  rf('dead stood');
  const bx = Bn.x + back * (half + 0.18) + (IN ? -back * 0.75 : back * 0.55);
  put(bx, Bn.z);
  wait(60);
  rf('he is at the wall');
  Gm.cmd(g, ['E']);
  Gm.runToRest(g);
  for (let i = 0; i < 900 && s.busy; i++) wait(1);
  rf('charge done');
  const set = !!(s.charges && s.charges.length);
  put(Bn.x + back * (half + 12), Bn.z);
  const B0 = Wd.bs.map((b) => [F[b * S], F[b * S + 1], F[b * S + 2]]),
    r0 = Wd.roof != null ? F[Wd.roof * S + 1] : null;
  const t0 = Date.now();
  wait(60 * secs);
  const moved = Wd.bs.filter((b, i) => Math.hypot(F[b * S] - B0[i][0], F[b * S + 1] - B0[i][1], F[b * S + 2] - B0[i][2]) > 0.3).length,
    broken = Wd.js.filter((q) => !w.JI[q[0] * G.core.JNI + G.core.JALIVE]).length;
  const tally = { killed: 0, cantRise: 0, floor: 0, up: 0 };
  const each = zs.map((z) => {
    const k = z.st === 5 ? 'killed ' + (z.stoneKill || z.cause) : z.noRise ? 'down, cannot rise (' + z.noRise + ')' : z.st === Gm.ST.DOWN || z.st === 3 ? 'down ' + z.st : 'up ' + z.st;
    if (z.st === 5) tally.killed++;
    else if (z.noRise) tally.cantRise++;
    else if (k.startsWith('down')) tally.floor++;
    else tally.up++;
    return k;
  });
  console.log(
    'seed ' + seed + ' charge ' + (set ? 'set ' + (IN ? 'inside' : 'outside') : 'NOT set') + ', ' + zs.length + ' dead inside; ' +
      moved + ' of ' + Wd.bs.length + ' stones moved, ' + broken + ' of ' + Wd.js.length + ' welds broken; roof ' +
      (r0 == null ? 'none' : r0.toFixed(2) + ' m -> ' + F[Wd.roof * S + 1].toFixed(2) + ' m') + '; him ' + (Gm.alive(o) ? 'alive' : 'DEAD') +
      '; ' + JSON.stringify(tally) + ' (' + ((Date.now() - t0) / (60 * secs)).toFixed(1) + ' ms a step)',
  );
  console.log('  ' + each.join(' | '));
}
