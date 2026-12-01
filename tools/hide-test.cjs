// places to hide: node tools/hide-test.cjs <seed> [kind] [secs 6]
// lists the places set out, then walks him to the door of one (kind: dumpster, bin, wardrobe, cabinet, crate, carton, or box: the same as carton; a carton is picked up, then put on),
// gets him in, and prints whether each of the dead within 12 m could see him before and after, how far the place moved, and the time per step.
// SEE=1 stands the nearest of the dead 2.5 m in front of the door, facing it, to check it sees him go in and stays (PEACE=1: the dead out of play).
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2] || 12345,
  kind = process.argv[3] || 'dumpster',
  secs = +process.argv[4] || 6;
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  w = g.w,
  F = w.F;
const P = Gm.hideEnts(g);
console.log(
  'seed',
  seed,
  'places',
  P.map(
    (e) => e.k + (e.folded ? '(carried)' : '') + '@' + F[e.b * S].toFixed(1) + ',' + F[e.b * S + 2].toFixed(1),
  ).join(' '),
);
Gm.cmd(g, ['l', 2]);
Gm.runToRest(g);
if (process.env.PEACE) for (const z of Gm.zEnts(g)) z.st = 5;
const o = Gm.op(g);
const e = P.find((q) => q.k === (kind === 'box' ? 'carton' : kind) && !q.folded);
if (!e) {
  console.log('no', kind, 'in this yard');
  process.exit(0);
}
const T = Gm.HIDEK[e ? e.k : 'carton'];
let A0 = e ? Gm.hideAt(g, e) : null;
if (e) {
  const d = e.k === 'carton' ? T.W / 2 + 0.5 : T.D / 2 + 0.42,
    P0 = e.k === 'carton' ? [A0.x + A0.fx * d, A0.z + A0.fz * d] : Gm.hideSpot(e, A0); // where he stands to get in
  w.setPos(o.b, P0[0], 0.852, P0[1]);
  if (o.gun) w.setPos(o.gun.b, P0[0] + A0.fx * 0.5, 1.2, P0[1] + A0.fz * 0.5);
  if (process.env.SEE) {
    let best = null,
      bd = 1e9;
    for (const z of Gm.zEnts(g)) {
      const dd = Math.hypot(F[z.b * S] - A0.x, F[z.b * S + 2] - A0.z);
      if (dd < bd) {
        bd = dd;
        best = z;
      }
    }
    const m = Gm.zOf(g, best),
      tx = A0.x + A0.fx * (d + 2.5),
      tz = A0.z + A0.fz * (d + 2.5);
    G.mech.placeMech(s.zw, m, tx * 4, tz * 4, Math.atan2(-A0.fx, -A0.fz));
    Gm.mechSync && Gm.mechSync(g, m);
    best.noticed = 1;
    console.log('one of the dead stood 2.5 m before the door, facing it: id', best.id);
  }
}
Gm.cmd(g, ['w', 1]);
Gm.runToRest(g);
const seeing = () =>
  Gm.zEnts(g)
    .filter((z) => Math.hypot(F[z.b * S] - F[o.b * S], F[z.b * S + 2] - F[o.b * S + 2]) < 12)
    .map((z) => z.id + ':' + (Gm.zSeesHim(g, z, o) ? 'SEES' : 'no') + '/' + (z.zst || '-'));
console.log('use', JSON.stringify(Gm.useInfo(g)));
console.log('before, the dead within 12 m:', seeing().join(' '));
const ok = e.k === 'carton' ? Gm.cmd(g, ['Z', e.id]) && Gm.cmd(g, ['Z']) : Gm.cmd(g, ['Y']); // (version 132)
console.log('get in', ok);
for (let i = 0; i < 200 && s.busy; i++) {
  Gm.cmd(g, ['w', 1]);
  Gm.runToRest(g);
}
console.log(
  'hidden',
  JSON.stringify(s.hide),
  'him at',
  F[o.b * S].toFixed(2),
  F[o.b * S + 1].toFixed(3),
  F[o.b * S + 2].toFixed(2),
  'stance',
  o.stance,
);
console.log('use', JSON.stringify(Gm.useInfo(g)));
const he = s.hide ? s.ents[s.hide.id] : null;
if (process.env.CRACK && he) {
  console.log('open a crack', Gm.cmd(g, ['Y', 1]));
  for (let i = 0; i < 40; i++) {
    Gm.cmd(g, ['w', 1]);
    Gm.runToRest(g);
  }
  console.log('open', Gm.hideOpen(g, he).toFixed(2), 'use', JSON.stringify(Gm.useInfo(g)));
}
A0 = he ? Gm.hideAt(g, he) : null;
let tms = 0,
  worst = 0,
  n = 0;
const mv = process.env.MOVE ? +process.env.MOVE : 0;
for (let i = 0; i < secs * 4; i++) {
  const t0 = process.hrtime.bigint();
  Gm.cmd(g, ['w', 15, mv, mv ? 0 : 0]);
  Gm.runToRest(g);
  const dt = Number(process.hrtime.bigint() - t0) / 1e6 / 15;
  tms += dt;
  worst = Math.max(worst, dt);
  n++;
  if (i % 4 === 3)
    console.log(
      't',
      ((i + 1) / 4).toFixed(1),
      'him',
      F[o.b * S].toFixed(2),
      F[o.b * S + 1].toFixed(3),
      F[o.b * S + 2].toFixed(2),
      he
        ? 'place moved ' +
            Math.hypot(Gm.hideAt(g, he).x - A0.x, Gm.hideAt(g, he).z - A0.z).toFixed(3) +
            ' up ' +
            Gm.hideAt(g, he).up.toFixed(3)
        : '',
      'hidden',
      !!s.hide,
      s.hide && s.hide.worn ? 'tug ' + s.hide.tug + ' N' : '',
      'dead:',
      seeing().join(' '),
    );
}
console.log('ms a step', (tms / n).toFixed(2), 'worst', worst.toFixed(2));
console.log(
  'radio',
  s.radio
    .slice(-4)
    .map((r) => r.txt)
    .join(' | '),
);
if (s.hide) {
  console.log('get out', Gm.cmd(g, s.hide.worn ? ['Z'] : ['Y']));
  for (let i = 0; i < 150 && s.hide; i++) {
    Gm.cmd(g, ['w', 1]);
    Gm.runToRest(g);
  }
  console.log(
    'him at',
    F[o.b * S].toFixed(2),
    F[o.b * S + 1].toFixed(3),
    F[o.b * S + 2].toFixed(2),
    'stance',
    o.stance,
    'hidden',
    !!s.hide,
    'radio',
    s.radio.slice(-1)[0].txt,
  );
}
