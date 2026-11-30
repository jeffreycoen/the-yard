// shooting a rig's rope where it is made fast: node tools/rope-shot.cjs <seed> [range 6] [shots 10] [slot 0 = pistol, 1 = rifle]
// he stands RANGE m out from the cleat, sets the aim on it and fires; prints what each round did to the rope.
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
G._dbg = process.env.DBG;
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2] || 12345,
  range = +process.argv[3] || 6,
  shots = +process.argv[4] || 10,
  slot = +process.argv[5] || 0;
const n = Gm.rigList(Gm.newGame(seed, { yard: 1 })).length;
for (let ri = 0; ri < n; ri++) {
  const g = Gm.newGame(seed, { yard: 1 }),
    s = g.s,
    w = g.w;
  Gm.cmd(g, ['l', 2]);
  Gm.runToRest(g);
  const e = Gm.rigList(g)[ri],
    o = Gm.op(g);
  // a place to stand: RANGE m from the cleat, inside the yard, with nothing between; the side the rope faces first
  let dx = 0,
    dz = 0;
  {
    const ox = e.C[0] - e.P[0],
      oz = e.C[2] - e.P[2],
      a0 = Math.atan2(ox, oz);
    for (let k = 0; k < 16; k++) {
      const a = a0 + ((k + 1) >> 1) * (k & 1 ? -1 : 1) * (Math.PI / 8),
        ux = Math.sin(a),
        uz = Math.cos(a),
        x = e.C[0] + ux * range,
        z = e.C[2] + uz * range;
      if (Math.abs(x) > 18.5 || Math.abs(z) > 18.5) continue;
      if (w.raycastSolid(e.C[0] + ux * 0.2, 1.1, e.C[2] + uz * 0.2, ux, 0, uz, range, o.b) >= 0) continue;
      dx = ux;
      dz = uz;
      break;
    }
    if (!dx && !dz) {
      console.log(e.k, 'no clear place to stand at', range, 'm');
      continue;
    }
  }
  for (const z of Gm.zEnts(g)) z.st = Gm.ST.DOWN; // the dead are out of play: this measures the shooting only
  {
    // he and the gun in his hands are moved together
    const mx = e.C[0] + dx * range - w.F[o.b * S],
      mz = e.C[2] + dz * range - w.F[o.b * S + 2];
    for (const b of [o.b, o.gun.b]) w.setPos(b, w.F[b * S] + mx, w.F[b * S + 1], w.F[b * S + 2] + mz);
  }
  const v = Gm.VERB.W1 + slot,
    wp = s.kit.ready[slot];
  let fired = 0,
    at = null;
  for (let i = 0; i < 60 * 60 && fired < shots && e.st === Gm.ST.OK; i++) {
    const c = ['w', 2, 0, 0, Math.round(-dx * 10000), Math.round(-dz * 10000)];
    if (!(s.cool > 0) && !s.pf && i > 60) {
      c.push(
        v,
        Math.round(-dx * range * Gm.Q),
        Math.round(-dz * range * Gm.Q),
        0,
        Math.round(Math.atan2(-1.3, range) * 1e5),
        Math.round(range * 100),
      );
      fired++;
    }
    if (c.length > 6) c[14] = slot + 1;
    Gm.cmd(g, c);
    Gm.runToRest(g);
    if (e.st !== Gm.ST.OK && at == null) at = fired;
  }
  console.log(
    e.k,
    e.lk,
    wp && wp.id,
    'from',
    range,
    'm:',
    fired,
    'fired, rope hits',
    e.hits.length,
    'worst cut',
    Math.round(e.cutS * 100) + '%',
    e.st === Gm.ST.OK ? 'still holding' : 'let go by round ' + at + ' (' + e.how + ')',
  );
  for (const r of s.radio.filter((r) => /rope/.test(r.txt)).slice(-3)) console.log('   ' + r.txt);
}
