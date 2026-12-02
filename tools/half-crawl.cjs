// A zombie torn in two at the waist, staged: every zombie told where he is, after 15 s the waist joint of the nearest standing one is torn through, and he
// stands still; the other dead are parked. Prints every 4 s how far its chest is from him, how far its legs lie from its chest, how it is moving, and its grabs and bites.
// node tools/half-crawl.cjs seed [secs 40]
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js']);
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2] || 5501,
  secs = +process.argv[3] || 40;
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  w = g.w;
Gm.cmd(g, ['l', 2]);
while (s.arrive) {
  if (!s.res && !Gm.cmd(g, ['w', Gm.LIVE.slice])) break;
  Gm.runToRest(g);
}
const o = Gm.op(g);
for (const e of Gm.zEnts(g)) Gm.zAlert(g, e, 'bench');
const run = (n) => {
  let k = 0;
  while (k < n) {
    o.hp = Math.max(o.hp, 100);
    if (!s.res && !Gm.cmd(g, ['w', Gm.LIVE.slice])) break;
    while (s.res && k < n) {
      Gm.tick(g);
      k++;
    }
  }
};
run(900);
const dOf = (e) => Math.hypot(w.F[e.b * S] - w.F[o.b * S], w.F[e.b * S + 2] - w.F[o.b * S + 2]);
const e = Gm.zEnts(g)
  .filter((z) => z.st !== Gm.ST.DOWN)
  .sort((a, b) => dOf(a) - dOf(b))[0];
const m = Gm.zOf(g, e);
for (const z of Gm.zEnts(g)) if (z !== e) z.park = 1; /* the others step out of it, so they do not kill him first */
m.joints.find((j) => j.name === 'waist').torn = true;
for (let t = 0; t <= secs; t += 4) {
  const c = m.links[13].pos,
    h = m.hull.pos;
  console.log(
    't+' +
      t +
      ' s: chest ' +
      Math.hypot(w.F[o.b * S] - c.x * 0.25, w.F[o.b * S + 2] - c.z * 0.25).toFixed(2) +
      ' m from him, legs ' +
      (Math.hypot(c.x - h.x, c.z - h.z) / 4).toFixed(2) +
      ' m from chest, st ' +
      e.st +
      ', half ' +
      (m.half | 0) +
      ', ' +
      ((m._crawl && m._crawl.mode) || '-') +
      ', frozen ' +
      (m.frozen | 0) +
      ', grabs ' +
      (m.nGrab | 0) +
      ', bites ' +
      (m.nBite | 0) +
      (s.over ? ', GAME OVER' : ''),
  );
  run(240);
  if (process.env.DBG)
    console.log(
      '   zwA',
      m.zwA,
      !!m._zwA,
      'links frozen',
      m.links.filter((b) => b.frozen).length,
      'v',
      Math.hypot(m.links[13].v.x, m.links[13].v.z).toFixed(3),
      'ct',
      m._crawl && m._crawl.t.toFixed(1),
      'Lab',
      m.joints.find((j) => j.name === 'LarmAb').angle.toFixed(2),
      m.joints.find((j) => j.name === 'LarmAb').target,
      'hold',
      JSON.stringify(m.hold || {}),
      'park',
      e.park,
      'rise',
      e.riseLeft,
      'leap',
      !!m.leap,
    );
}
