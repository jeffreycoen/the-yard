// the square town, walked: node tools/town-walk.cjs <seed> [seconds in each place]
// He is set down just inside each gap in turn (a test's liberty) and walks through it into the next place: east along the south row, north, west along the
// middle row, north, east along the north row, then back south and west to the place west of home. After each crossing and each stay it prints what the game
// holds and looks for anything gone wrong: a body with no number for its place, one of the dead under the ground or flung up, a thing under the wrong kind.
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2] || 4242,
  stay = +process.argv[3] || 5;
const T = Gm.townRoll(seed);
console.log('town', seed, T.places.map((p) => p.k).join(' '));
const g = Gm.newGame(seed, { yard: 1, town: { kinds: T.places.map((p) => p.k), cols: T.cols, places: T.places, rx: T.rx, carry: { fuel: 5 } } }),
  s = g.s,
  w = g.w,
  F = w.F,
  o = Gm.op(g),
  c = s.town.cols;
const step = (cm) => {
  if (!Gm.cmd(g, cm)) throw new Error('refused ' + JSON.stringify(cm));
  Gm.runToRest(g);
};
step(['l', 2]);
let bad = 0;
const check = (why) => {
  let nan = 0,
    low = 0,
    wild = 0,
    kind = 0;
  for (let i = 0; i < w.n; i++) if (!(F[i * S] === F[i * S]) || !(F[i * S + 2] === F[i * S + 2])) nan++;
  for (const m of s.zw.mechs) {
    const y = m.hull.pos.y * 0.25;
    if (y < -0.5) low++;
    if (y > 6) wild++;
  }
  for (const q of s.ents) if (q.sec != null && q.t !== 'zdead' && (q.sec === s.sec) === (q.t.charCodeAt(0) === 126)) kind++;
  const live = Gm.zEnts(g),
    phys = live.filter((z) => !Gm.zOf(g, z).frozen).length;
  console.log(
    why.padEnd(20),
    'place', s.sec + 1, (s.town.k + '      ').slice(0, 8),
    'he at', F[o.b * S].toFixed(1).padStart(6), F[o.b * S + 2].toFixed(1).padStart(6),
    'area', String(w.nOrder).padStart(4), 'awake', String(w.stats.awake).padStart(3),
    'band', w.band.map((v) => v.toFixed(0)).join(' '),
    'dead live', String(live.length).padStart(2), 'in physics', String(phys).padStart(2), 'held', s.ents.filter((q) => q.zheld).length,
    'hp', o.hp,
    nan || low || wild || kind ? 'WRONG: nan ' + nan + ' low ' + low + ' wild ' + wild + ' kind ' + kind : '',
  );
  if (nan || low || wild || kind) bad++;
};
const put = (x, z) => {
  const dx = x - F[o.b * S],
    dz = z - F[o.b * S + 2];
  for (const b of [o.b].concat(o.gun ? [o.gun.b] : [])) (w.setPos(b, F[b * S] + dx, F[b * S + 1], F[b * S + 2] + dz), w.setVel(b, 0, 0, 0));
};
const gapOf = (sx) => ((g.M.sideGaps || []).find((v) => v[0] === sx) || [])[1];
const go = (to) => {
  const from = s.sec,
    d = to - from;
  let sx = 0,
    sz = 0;
  if (d === 1 || d === -1) {
    const gz = gapOf(d);
    if (gz == null) throw new Error('no gap from ' + (from + 1) + ' to ' + (to + 1));
    put(d * 18.5, gz);
    sx = d * 100;
  } else {
    put(g.M.road.x, (d > 0 ? 1 : -1) * 18.5);
    sz = d > 0 ? 100 : -100;
  }
  for (let i = 0; i < 60 * 30 && s.sec === from && !s.over; i++) step(['w', 1, sx, sz]);
  if (s.sec !== to) {
    console.log('  DID NOT GET from', from + 1, 'to', to + 1, ': he is in', s.sec + 1, 'at', F[o.b * S].toFixed(1), F[o.b * S + 2].toFixed(1));
    bad++;
    return false;
  }
  check('into ' + (to + 1));
  for (let i = 0; i < 60 * stay && !s.over; i++) step(['w', 1, 0, 0]);
  check('  after ' + stay + ' s');
  return true;
};
const t0 = Date.now();
check('start');
const tour = c === 3 ? [2, 5, 4, 3, 6, 7, 8, 5, 2, 1, 0, 1] : [];
for (const to of tour) if (s.over || !go(to)) break;
console.log('radio', s.radio.slice(-4).map((r) => r.who + ': ' + r.txt).join(' | ').slice(0, 400));
console.log('over', JSON.stringify(s.over), 'steps', s.steps, 'ms a step overall', ((Date.now() - t0) / Math.max(1, s.steps)).toFixed(2), bad ? 'WRONG ' + bad + ' times' : 'nothing wrong found');
