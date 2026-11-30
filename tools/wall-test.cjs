// the brick wall: what it costs asleep and awake, whether it stands when woken, what a shove does, and what it does to the dead behind it.
// node tools/wall-test.cjs <seed> [stand|shove|grenade|cost] [brawn]
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
G._dbg = process.env.DBG;
const Gm = G.game,
  C = G.core,
  S = C.S;
const seed = +process.argv[2] || 12345,
  mode = process.argv[3] || 'shove';
const t0 = Date.now();
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  w = g.w;
console.log('new game ms', Date.now() - t0, 'bodies', w.n, 'joints', w.nj, 'ents', s.ents.length);
Gm.cmd(g, ['l', 2]);
Gm.runToRest(g);
const o = Gm.op(g),
  W = s.walls && s.walls[+process.env.WALL || 0], // WALL=1..3: the ruin's walls. SIDE=-1: he pushes from the other face
  SIDE = +process.env.SIDE || 1,
  spot = (d) => Gm.wallAt(W, 0, -d * SIDE);
let wms = 0;
{
  const st = w.step;
  w.step = function () {
    const t = process.hrtime.bigint(),
      r = st.call(this);
    wms += Number(process.hrtime.bigint() - t) / 1e6;
    return r;
  };
}
if (!W) {
  console.log('no wall in this yard');
  process.exit(0);
}
const live = () => {
  let n = 0;
  for (let j = 0; j < w.nj; j++) if (w.JI[j * C.JNI + C.JALIVE]) n++;
  return n;
};
const awake = () => W.bs.filter((b) => !(w.I[b * C.NI + C.IO.FL] & C.FLAG.F_SLEEP)).length;
const step = (n, cmdv) => {
  const t = Date.now();
  for (let i = 0; i < n; i++) {
    Gm.cmd(g, cmdv || ['w', 1]);
    Gm.runToRest(g);
  }
  return (Date.now() - t) / n;
};
const awk = () => (W.slab >= 0 ? (w.I[W.slab * C.NI + C.IO.FL] & C.FLAG.F_SLEEP ? 0 : 1) : awake());
const zs = Gm.zEnts(g).filter((z) => Math.hypot(w.F[z.b * S] - W.x, w.F[z.b * S + 2] - W.z) < 2.5);
for (const z of Gm.zEnts(g)) if (zs.indexOf(z) < 0 && !process.env.ALL) z.st = 5; // the others are out of play for the measurement
const ztell = () =>
  zs.map((z) => {
    const m = Gm.zOf(g, z),
      cr = Gm.zCr(m);
    return {
      st: z.st,
      cause: z.cause,
      dmgJ: Math.round(cr.dmgJ || 0),
      wounds: (cr.wounds || []).length,
      crushed: z.crushed | 0,
      noRise: z.noRise,
      y: +(m.hull.pos.y / 4).toFixed(2),
    };
  });
console.log(
  'wall',
  { x: W.x, z: W.z, kg: W.kg, bricks: W.n0, slab: W.slab },
  'joints live',
  live(),
  'rook',
  [w.F[o.b * S], w.F[o.b * S + 2]],
  'dead behind it',
  zs.length,
);
// he is put out of the others' reach for the measurement: far ones are left as they are
if (mode === 'cost') {
  console.log('ms a step, wall asleep', step(120).toFixed(2));
  w.wakeIsland(W.bs[0]);
  console.log('awake after waking', awake());
  console.log('ms a step, wall awake', step(30).toFixed(2), 'awake', awake(), 'live', live());
  console.log('ms a step, after', step(120).toFixed(2), 'awake', awake(), 'standing', Gm.wallStanding(g, W).length);
} else if (mode === 'stand') {
  const L0 = live();
  w.wakeIsland(W.bs[0]);
  let top = W.bs[W.bs.length - 1],
    y0 = w.F[top * S + 1],
    z0 = w.F[top * S + 2];
  for (let k = 0; k < 10; k++) {
    step(30);
    w.wakeIsland(W.bs[0]);
    console.log(
      k,
      'awake',
      awake(),
      'live',
      live(),
      'of',
      L0,
      'top dy mm',
      ((w.F[top * S + 1] - y0) * 1000).toFixed(2),
      'dz mm',
      ((w.F[top * S + 2] - z0) * 1000).toFixed(2),
    );
  }
} else {
  if (process.argv[4]) o.sk.brawn = +process.argv[4];
  w.setPos(o.b, spot(0.55)[0], w.F[o.b * S + 1], spot(0.55)[1]);
  w.setVel(o.b, 0, 0, 0);
  step(2);
  if (mode !== 'shove') {
    w.setPos(o.b, spot(7)[0], w.F[o.b * S + 1], spot(7)[1]);
    step(2);
  }
  if (mode === 'shove') {
    const u = Gm.useInfo(g);
    console.log('USE', JSON.stringify(u));
    const ok = Gm.cmd(g, ['V']);
    console.log('shove', ok, s.shove && Math.round(s.shove.f));
  } else {
    // a burst on the ground on his side of the wall, 1 m from it
    Gm._grenBlast(g, spot(+process.argv[4] || 1)[0], 0.1, spot(+process.argv[4] || 1)[1], o.id); // a grenade bursting on the ground on his side of the wall, this far from it (he is moved 6 m back first)
  }
  let worst = 0;
  for (let k = 0; k < (+process.env.SECS || 6) * 2; k++) {
    wms = 0;
    const ms = step(30);
    if (ms > worst) worst = ms;
    console.log(
      (k * 0.5).toFixed(1) + ' s',
      'ms/step',
      ms.toFixed(1),
      'of it the main world',
      (wms / 30).toFixed(1),
      'contacts',
      w.stats.contacts,
      'awake',
      awk(),
      'live',
      live(),
      'bricks',
      W.bs.length,
      'up',
      Gm.wallUp(g, W),
      W.why,
      'rook z',
      (w.F[o.b * S + 2] - W.z).toFixed(2),
      'hp',
      o.hp,
      JSON.stringify(ztell()),
    );
  }
  console.log(
    s.radio
      .slice(-6)
      .map((r) => r.who + ': ' + r.txt)
      .join('\n'),
  );
}
