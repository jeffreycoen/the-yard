// the shed and the demolition charge: he sets the charge at the foot of one of the shed's walls from outside, gets clear, and it bursts.
// node tools/charge-test.cjs <seed> [wall 0..4: back, two sides, two front] [how far he gets clear, m]   (K=0..3 turns the shed; BIG=n overrides the charge's size)
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
G._dbg = process.env.DBG;
if (process.env.K != null) G._shedK = +process.env.K;
const Gm = G.game,
  C = G.core,
  S = C.S;
if (process.env.BIG) Gm.CHARGE.big = +process.env.BIG;
const seed = +process.argv[2] || 7,
  wi = +process.argv[3] || 0,
  clear = +process.argv[4] || 12;
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  w = g.w,
  Sh = g.M.lay.shed,
  o = Gm.op(g);
if (!Sh) {
  console.log('no shed in this yard');
  process.exit(0);
}
Gm.cmd(g, ['l', 2]);
Gm.runToRest(g);
const inShed = Gm.zEnts(g).filter((z) => Math.hypot(w.F[z.b * S] - Sh.x, w.F[z.b * S + 2] - Sh.z) < 2.6);
for (const z of Gm.zEnts(g)) if (inShed.indexOf(z) < 0 && !process.env.ALL) z.st = 5; // the others are out of play for the measurement
const W = s.walls[Sh.w0 + wi],
  out = Gm.wallOf(W, Sh.x, Sh.z)[1] > 0 ? 1 : -1, // which of the wall's faces looks away from the shed
  spot = (d) => Gm.wallAt(W, 0, -d * out);
const run = (n) => {
  const t = Date.now();
  for (let i = 0; i < n; i++) {
    Gm.cmd(g, ['w', 1]);
    Gm.runToRest(g);
  }
  return (Date.now() - t) / n;
};
const lean = () =>
  s.walls
    .slice(Sh.w0)
    .map((X) =>
      X.slab < 0
        ? X.bs.length + ' bricks'
        : (Math.acos(Math.min(1, 1 - 2 * (w.F[X.slab * S + 4] ** 2 + w.F[X.slab * S + 6] ** 2))) * 57.3).toFixed(0) +
          ' deg',
    )
    .join(', ');
const dead = () =>
  inShed
    .map((z) => {
      const m = Gm.zOf(g, z),
        cr = Gm.zCr(m);
      return (
        (z.st === 5 ? 'dead' + (z.cause ? ' (' + z.cause + ')' : '') : 'moving') +
        ', ' +
        Math.round(cr.dmgJ || 0) +
        ' J toward death, ' +
        (z.noRise || 'can stand')
      );
    })
    .join(' | ');
w.setPos(o.b, spot(0.55)[0], w.F[o.b * S + 1], spot(0.55)[1]);
w.setVel(o.b, 0, 0, 0);
run(2);
console.log('shed turned', Sh.k, 'wall', wi, W.kg, 'kg; inside', inShed.length, 'USE', JSON.stringify(Gm.useInfo(g)));
console.log('set', Gm.cmd(g, ['E']));
let n = 0;
while (s.busy && n++ < 900) run(1);
console.log(
  'set after',
  (n / 60).toFixed(1),
  's; charges',
  JSON.stringify(s.charges),
  'left in kit',
  s.kit.tools.charge | 0,
);
{
  // he gets clear: straight back from the wall if that stays inside the yard, else along it
  const R = 18;
  let c = spot(clear);
  if (Math.abs(c[0]) > R || Math.abs(c[1]) > R) c = Gm.wallAt(W, clear, -1 * out);
  if (Math.abs(c[0]) > R || Math.abs(c[1]) > R) c = Gm.wallAt(W, -clear, -1 * out);
  w.setPos(o.b, c[0], w.F[o.b * S + 1], c[1]);
}
w.setVel(o.b, 0, 0, 0);
run(Gm.CHARGE.fuse - 2);
console.log('before the burst: walls', lean());
let worst = 0;
for (let k = 0; k < 16; k++) {
  const ms = run(30);
  if (ms > worst) worst = ms;
  if (k < 4 || k % 4 === 3)
    console.log(
      ((k + 1) * 0.5).toFixed(1) + ' s after: ms a step',
      ms.toFixed(1),
      '| walls',
      lean(),
      '| him hp',
      o.hp,
      'at',
      clear,
      'm',
    );
}
{
  // where the charged wall's bricks went: how far each lies from where it was laid, measured square to the wall (plus is into the shed)
  let in1 = 0,
    out1 = 0,
    far = 0,
    up = 0,
    awake = 0,
    live = 0;
  for (let j = 0; j < w.nj; j++) if (w.JI[j * C.JNI + C.JALIVE]) live++;
  for (const b of W.bs) {
    const d = Gm.wallOf(W, w.F[b * S], w.F[b * S + 2])[1] * out;
    if (d > 0.5) in1++;
    if (d < -0.5) out1++;
    if (Math.abs(d) > far) far = Math.abs(d);
    if (w.F[b * S + 1] > 0.3) up++;
    if (!(w.I[b * C.NI + C.IO.FL] & C.FLAG.F_SLEEP)) awake++;
  }
  console.log(
    'charged wall:',
    W.bs.length,
    'bricks;',
    in1,
    'lie over 0.5 m into the shed,',
    out1,
    'over 0.5 m outside; furthest',
    far.toFixed(1),
    'm; still above 0.3 m',
    up,
    '; awake',
    awake,
    '; mortar joints alive in the yard',
    live,
  );
}
console.log('bursts', s.blasts || 0, 'charges still lit', JSON.stringify(s.charges));
console.log(
  'worst ms a step',
  worst.toFixed(1),
  '| rafters y',
  s.ents
    .filter((e) => e.t === 'rafter')
    .map((e) => w.F[e.b * S + 1].toFixed(2))
    .join(' '),
);
console.log('the dead inside:', dead());
console.log(
  s.radio
    .slice(-5)
    .map((r) => r.who + ': ' + r.txt)
    .join('\n'),
);
