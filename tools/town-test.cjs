// the whole town in one world: node tools/town-test.cjs <seed> [seconds to drive north]
// rolls a town, builds every place into one world, prints what was made and what a step costs, then drives the jeep north along the road and prints each
// place he comes into, how many bodies are in the area where physics runs, and how many of the dead are his to deal with.
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2] || 4242,
  secs = +process.argv[3] || 60;
const T = Gm.townRoll(seed);
console.log('town', seed, T.places.map((p) => p.k + (Gm.townMission(T, p.i) ? '*' : '')).join(' > '));
const t0 = Date.now();
const g = Gm.newGame(seed, {
    yard: 1,
    town: { kinds: T.places.map((p) => p.k), cols: T.cols, places: T.places, rx: T.rx, carry: { fuel: 5 }, shelves: [[{ k: 'mat', m: 'petrol', n: 4 }]] },
  }),
  s = g.s,
  w = g.w,
  F = w.F;
console.log('made in', Date.now() - t0, 'ms; bodies', w.n, 'joints', w.nj, 'hinges', w.nh, 'ents', s.ents.length, 'dead', s.zw.mechs.length, 'in the area', w.nOrder);
console.log('radio', s.radio.map((r) => r.who + ': ' + r.txt).join(' | '));
const e = Gm.jeepOf(g),
  o = Gm.op(g);
console.log('jeep fuel', e.fuel, 'trunk', JSON.stringify(e.items), 'he at', F[o.b * S].toFixed(1), F[o.b * S + 2].toFixed(1), 'jeep at', F[e.b * S].toFixed(1), F[e.b * S + 2].toFixed(1));
const step = (c) => {
  Gm.cmd(g, c);
  Gm.runToRest(g);
};
step(['l', 2]);
let t1 = Date.now();
for (let i = 0; i < 120; i++) step(['w', 1, 0, 0]);
console.log('standing at home: ms a step', ((Date.now() - t1) / 120).toFixed(2), 'live dead', Gm.zEnts(g).length, 'steps', s.steps);
if (process.argv[4] === 'stand') process.exit(0);
Gm.jeepSeatNow(g, e); // he is put in the seat (the climb in is its own test)
let last = -1,
  tt = Date.now(),
  n0 = s.steps;
for (let i = 0; i < 60 * secs && !s.over; i++) {
  const hb = e.b * S,
    ddx = g.M.road.x - F[hb],
    ddz = 8,
    l = Math.hypot(ddx, ddz);
  step(['w', 1, Math.round((ddx / l) * 100), Math.round((ddz / l) * 100)]);
  if (s.sec !== last || i % 300 === 299) {
    console.log(
      (i / 60).toFixed(1) + ' s',
      'place', s.sec, s.town.k,
      'jeep z', F[hb + 2].toFixed(1), 'x', F[hb].toFixed(1), 'y', F[hb + 1].toFixed(2),
      'speed', Gm.jeepSpeed ? Gm.jeepSpeed(g, e).toFixed(1) : '',
      'fuel', e.fuel.toFixed(2),
      'in the area', w.nOrder, 'awake', w.stats.awake, 'band', w.band.map((v) => v.toFixed(0)).join('..'),
      'live dead', Gm.zEnts(g).length,
      'goal', s.goal ? s.goal.text : '-',
      'ms a step', ((Date.now() - tt) / Math.max(1, s.steps - n0)).toFixed(2),
    );
    last = s.sec;
    tt = Date.now();
    n0 = s.steps;
  }
}
console.log('radio', s.radio.slice(-6).map((r) => r.who + ': ' + r.txt).join(' | '));
console.log('over', JSON.stringify(s.over));
