for (const f of ['core.js', 'walker.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S,
  V = Gm.VERB,
  ST = Gm.ST;
function stage(dist, seed, side) {
  const g = Gm.newGame(seed || 12345),
    w = g.w,
    o = Gm.op(g);
  for (const gd of g.s.ents.filter((e) => e.t === 'guard')) {
    const gx = w.F[gd.b * S],
      gz = w.F[gd.b * S + 2],
      f = Gm.fwdOf(w, gd.b),
      k = side || -1;
    const x = gx + k * f[0] * dist,
      z = gz + k * f[2] * dist;
    if (
      Gm.lineFree(g.M, gx, gz, x, z) &&
      Gm.lineFree(g.M, gx + 0.6, gz + 0.6, x + 0.6, z + 0.6) &&
      Gm.lineFree(g.M, gx - 0.6, gz - 0.6, x - 0.6, z - 0.6)
    ) {
      w.setPos(o.b, x, 0.862, z);
      const r = g.s.ents[g.s.ops[1]];
      w.setPos(r.b, x + k * f[0] * 3 + 0.5, 0.862, z + k * f[2] * 3);
      return { g, w, gd, gx, gz, x, z, o, r };
    }
  }
  return null;
}
const names = (g) =>
  Gm.availableVerbs(g)
    .map((v) => Gm.VERBN[v])
    .join(',');
let a = stage(1.2);
console.log('behind 1.2:', names(a.g));
console.log(
  'grab',
  Gm.cmdSync(a.g, ['a', V.GRAB, 0, 0]),
  'st',
  a.gd.st,
  'held',
  a.gd.held,
  'noise',
  a.g.s.noise.length,
  'barks',
  JSON.stringify(a.g.s.barks),
);
console.log(' verbs', names(a.g));
console.log('talk', Gm.cmdSync(a.g, ['a', V.TALK, 0, 0]), 'code', a.g.s.codeIns, JSON.stringify(a.g.s.barks.slice(-1)));
console.log('choke? ap', a.g.s.ap, Gm.cmdSync(a.g, ['a', V.CHOKE, 0, 0]), 'st', a.gd.st, 'stun', a.gd.stun);
a = stage(1.2);
Gm.cmdSync(a.g, ['a', V.GRAB, 0, 0]);
console.log(
  'choke',
  Gm.cmdSync(a.g, ['a', V.CHOKE, 0, 0]),
  'st',
  a.gd.st,
  'stun',
  a.gd.stun,
  'noise',
  a.g.s.noise.length,
  'alerts',
  a.g.s.alerts,
);
a = stage(4);
console.log('behind 4:', names(a.g));
console.log(
  'holdup',
  Gm.cmdSync(a.g, ['a', V.HOLDUP, 0, 0]),
  'st',
  a.gd.st,
  'arm angle',
  a.w.hingeAngle(a.gd.rig.h[1]).toFixed(2),
  a.w.hingeAngle(a.gd.rig.h[2]).toFixed(2),
);
Gm.cmdSync(a.g, ['e']);
console.log(' after 1 enemy turn st', a.gd.st, 'held', a.gd.held, 'checkIn', a.g.s.checkIn);
Gm.cmdSync(a.g, ['e']);
console.log(' after 2 st', a.gd.st, a.gd.held);
Gm.cmdSync(a.g, ['e']);
console.log(' after 3 st', a.gd.st, 'alerts', a.g.s.alerts, JSON.stringify(a.g.s.barks.slice(-3)));
a = stage(4, 12345, 1);
console.log('front 4:', names(a.g));
// aimed shots
for (const part of [0, 1, 2, 3, 4]) {
  a = stage(6, 12345, 1);
  const q = Gm.quantAim(a.gx - a.x, a.gz - a.z);
  const c = part ? ['a', V.DART, q[0], q[1], part] : ['a', V.DART, q[0], q[1]];
  const ok = Gm.cmdSync(a.g, c);
  console.log(
    'dart front part',
    part,
    ok,
    'ap',
    a.g.s.ap,
    'st',
    Gm.STN[a.gd.st],
    'limp',
    a.gd.limp.join(''),
    'noGun',
    a.gd.noGun,
  );
}
for (const part of [0, 1, 2, 4]) {
  a = stage(6, 12345, -1);
  const q = Gm.quantAim(a.gx - a.x, a.gz - a.z);
  const c = part ? ['a', V.DART, q[0], q[1], part] : ['a', V.DART, q[0], q[1]];
  const ok = Gm.cmdSync(a.g, c);
  console.log('dart behind part', part, ok, 'ap', a.g.s.ap, 'st', Gm.STN[a.gd.st], 'limp', a.gd.limp.join(''));
}
// rook
for (const part of [1, 2, 3, 4]) {
  a = stage(6, 12345, 1);
  Gm.cmdSync(a.g, ['c', 1]);
  const r = a.r;
  const q = Gm.quantAim(a.gx - a.w.F[r.b * S], a.gz - a.w.F[r.b * S + 2]);
  const ok = Gm.cmdSync(a.g, ['a', V.RIFLE, q[0], q[1], part]);
  console.log('rifle front part', part, ok, 'st', Gm.STN[a.gd.st], 'limp', a.gd.limp.join(''));
}
// tag, overwatch, sync
a = stage(6, 12345, -1);
let q = Gm.quantAim(a.gx - a.x, a.gz - a.z);
console.log('tag', Gm.cmdSync(a.g, ['a', V.TAG, q[0], q[1]]), 'tag', a.gd.tag, 'ap', a.g.s.ap, 'verbs', names(a.g));
console.log(
  'sync',
  Gm.cmdSync(a.g, ['a', V.SYNC, q[0], q[1]]),
  'st',
  Gm.STN[a.gd.st],
  'aps',
  a.g.s.aps,
  'ap',
  a.g.s.ap,
  'ammo',
  JSON.stringify(a.g.s.ammo),
  'limp',
  a.gd.limp.join(''),
);
a = stage(6, 12345, -1);
q = Gm.quantAim(a.gx - a.x, a.gz - a.z);
Gm.cmdSync(a.g, ['a', V.TAG, q[0], q[1]]);
Gm.cmdSync(a.g, ['c', 1]);
console.log('rook verbs', names(a.g));
console.log('watch', Gm.cmdSync(a.g, ['a', V.WATCH, 0, 0]), 'watch', a.g.s.watch);
const am = a.g.s.ammo.rifle;
Gm.cmdSync(a.g, ['e']);
console.log(
  ' after end: rifle',
  am,
  '->',
  a.g.s.ammo.rifle,
  'st',
  Gm.STN[a.gd.st],
  'turn',
  a.g.s.turn,
  'radio',
  a.g.s.radio.slice(-1)[0].txt,
);
const rp = Gm.replay(12345, a.g.s.log);
console.log('replay', rp.ok, Gm.hashGame(rp.g) === Gm.hashGame(a.g));
// check-in
a = stage(1.2);
Gm.cmdSync(a.g, ['a', V.GRAB, 0, 0]);
Gm.cmdSync(a.g, ['a', V.CHOKE, 0, 0]);
for (let i = 0; i < 4; i++) {
  Gm.cmdSync(a.g, ['e']);
}
console.log(
  'checkin: turn',
  a.g.s.turn,
  'miss',
  a.gd.miss,
  a.g.s.radio.slice(-2).map((r) => r.txt),
  JSON.stringify(a.g.s.barks.slice(-3)),
);
a = Gm.newGame(12345);
for (let i = 0; i < 4; i++) Gm.cmdSync(a, ['e']);
console.log('quiet checkin', JSON.stringify(a.s.barks));
