// the town: node tools/town-test.cjs <seed> [place]
// rolls a town, starts a visit (the Yard unless a place is named) with what he carries, lets the jeep drive in, then drives him out by the north end
// of the road and prints what he carries out: fuel, kit, blood.
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2] || 4242,
  kind = process.argv[3] || 'yard';
const T = Gm.townRoll(seed);
console.log('town', seed, T.places.map((p) => p.k + (Gm.townMission(T, p.i) ? '*' : '')).join(' > '));
const at = Math.max(
  0,
  T.places.findIndex((p) => p.k === kind),
);
const carry = {
  fuel: 3.3,
  kit: null,
  trunk: [{ k: 'mat', m: 'petrol', n: 2 }],
};
const t0 = Date.now();
const g = Gm.newGame(seed + 1, {
    yard: 1,
    town: { k: kind, at, homeL: Gm.townCost(T, at, 0), carry, shelves: [[{ k: 'mat', m: 'petrol', n: 4 }]] },
    mission: process.argv[4] || undefined,
  }),
  s = g.s,
  w = g.w,
  F = w.F;
console.log('made in', Date.now() - t0, 'ms; place', g.M.place, 'dead', Gm.zEnts(g).length, 'ents', s.ents.length);
console.log('radio', s.radio.map((r) => r.who + ': ' + r.txt).join(' | '));
const e = Gm.jeepOf(g);
console.log('jeep fuel', e.fuel, 'trunk', JSON.stringify(e.items));
const sh = s.ents.filter((q) => q.shelf != null);
console.log('shelves', sh.length, JSON.stringify(sh.map((q) => q.items)));
console.log('arrive', Gm.cmd(g, ['A']));
Gm.runToRest(g);
Gm.cmd(g, ['l', 2]);
Gm.runToRest(g);
let i = 0;
for (; i < 60 * 40 && s.arrive; i++) {
  Gm.cmd(g, ['w', 1, 0, 0]);
  Gm.runToRest(g);
}
const hb = e.b * S;
console.log(
  'arrived after',
  (i / 60).toFixed(1),
  's at z',
  F[hb + 2].toFixed(2),
  'fuel',
  e.fuel.toFixed(3),
  'drive',
  !!s.drive,
);
for (i = 0; i < 60 * 30 && !s.over; i++) {
  const ddx = g.M.road.x - F[hb],
    ddz = 8,
    l = Math.hypot(ddx, ddz);
  Gm.cmd(g, ['w', 1, Math.round((ddx / l) * 100), Math.round((ddz / l) * 100)]);
  Gm.runToRest(g);
}
console.log(
  'after',
  (i / 60).toFixed(1),
  's: over',
  JSON.stringify(s.over),
  'z',
  F[hb + 2].toFixed(2),
  'fuel',
  e.fuel.toFixed(3),
);
const c = Gm.carryTake(g);
console.log(
  'carry out: fuel',
  c.fuel.toFixed(3),
  'blood',
  c.body && c.body.blood,
  'ready',
  c.kit.ready.map((r) => r && r.id).join(','),
);
console.log('shelves now', JSON.stringify(Gm.homeShelves(g)));
