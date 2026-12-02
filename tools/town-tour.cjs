// the whole town, toured: node tools/town-tour.cjs <seed> [seconds in each place]
// He is driven north along the road; at each place the jeep stops in the middle for a while (the dead come), and where the road is barred the jeep is lifted
// past the bar (a test's liberty). At the north end he turns round and is driven back home. After every place it prints what the game holds and looks for
// anything gone wrong: a body with no number for its place, one of the dead fallen through the ground or flung away, a place's things under the wrong kind.
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2] || 4242,
  stay = +process.argv[3] || 8;
const T = Gm.townRoll(seed);
console.log('town', seed, T.places.map((p) => p.k).join(' > '));
const g = Gm.newGame(seed, { yard: 1, town: { kinds: T.places.map((p) => p.k), cols: T.cols, places: T.places, rx: T.rx, carry: { fuel: 40 } } }),
  s = g.s,
  w = g.w,
  F = w.F,
  e = Gm.jeepOf(g);
const step = (c) => {
  if (!Gm.cmd(g, c)) throw new Error('refused ' + JSON.stringify(c));
  Gm.runToRest(g);
};
step(['l', 2]);
Gm.jeepSeatNow(g, e);
let bad = 0;
const check = (why) => {
  let nan = 0,
    low = 0,
    wild = 0,
    kind = 0;
  for (let i = 0; i < w.n; i++) if (!(F[i * S] === F[i * S]) || !(F[i * S + 2] === F[i * S + 2])) nan++;
  for (const m of s.zw.mechs) {
    const y = m.hull.pos.y * 0.25,
      x = m.hull.pos.x * 0.25;
    if (y < -0.5) low++;
    if (Math.abs(x) > 30 || y > 6) wild++;
  }
  for (const q of s.ents) if (q.sec != null && q.t !== 'zdead' && (q.sec === s.sec) === (q.t.charCodeAt(0) === 126)) kind++;
  const live = Gm.zEnts(g),
    phys = live.filter((z) => !Gm.zOf(g, z).frozen).length;
  console.log(
    why.padEnd(22),
    'place', s.sec, (s.town.k + '      ').slice(0, 8),
    'jeep z', F[e.b * S + 2].toFixed(1).padStart(6),
    'area', String(w.nOrder).padStart(4), 'awake', String(w.stats.awake).padStart(3),
    'dead live', String(live.length).padStart(2), 'in physics', String(phys).padStart(2), 'held', s.ents.filter((q) => q.zheld).length,
    'goal', s.goal ? s.goal.text : '-',
    nan || low || wild || kind ? 'WRONG: nan ' + nan + ' low ' + low + ' wild ' + wild + ' kind ' + kind : '',
  );
  if (nan || low || wild || kind) bad++;
};
const drive = (dir, until, cap) => {
  let stuck = 0,
    lz = F[e.b * S + 2],
    sec0 = s.sec;
  for (let i = 0; i < cap && !s.over; i++) {
    const hb = e.b * S,
      ddx = g.M.road.x - F[hb],
      l = Math.hypot(ddx, 8);
    step(['w', 1, Math.round((ddx / l) * 100), Math.round(((dir * 8) / l) * 100)]);
    if (until()) return true;
    if (i % 60 === 59) {
      const z = F[hb + 2] + (s.sec - sec0) * Gm.SEC.P * 0;
      if (s.sec === sec0 && Math.abs(z - lz) < 0.5) stuck++;
      else stuck = 0;
      lz = z;
      sec0 = s.sec;
      if (stuck >= 3) return false;
    }
  }
  return false;
};
const lift = (dz) => {
  // the jeep and he lifted along the road past whatever bars it
  const o = Gm.op(g);
  for (const b of [e.b, e.scr].concat(e.wh, [o.b])) w.setPos(b, F[b * S], F[b * S + 1], F[b * S + 2] + dz);
  if (o.gun) w.setPos(o.gun.b, F[o.gun.b * S], F[o.gun.b * S + 1], F[o.gun.b * S + 2] + dz);
};
const t0 = Date.now();
check('start');
for (const dir of [1, -1]) {
  const end = dir > 0 ? s.secs.length - 1 : 0;
  while (s.sec !== end && !s.over) {
    const from = s.sec;
    let tries = 0;
    while (s.sec === from && !s.over && tries++ < 6) {
      if (!drive(dir, () => s.sec !== from, 60 * 40)) {
        const z = F[e.b * S + 2];
        lift(dir * Math.max(6, Math.min(14, 23 - dir * z)));
        console.log('  barred at z', z.toFixed(1), ': lifted on to', F[e.b * S + 2].toFixed(1));
      }
    }
    if (s.sec === from) throw new Error('could not leave place ' + from);
    check(dir > 0 ? 'north into' : 'south into');
    drive(dir, () => dir * F[e.b * S + 2] > -6, 60 * 20); // to near the middle
    for (let i = 0; i < 60 * stay && !s.over; i++) step(['w', 1, 0, 0]);
    check('  after ' + stay + ' s there');
  }
}
console.log('radio', s.radio.slice(-4).map((r) => r.who + ': ' + r.txt).join(' | ').slice(0, 500));
console.log('over', JSON.stringify(s.over), 'steps', s.steps, 'ms a step overall', ((Date.now() - t0) / s.steps).toFixed(2), bad ? 'WRONG ' + bad + ' times' : 'nothing wrong found');
