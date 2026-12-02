// game.js, part: the Yard, his home in the town: its layout, the shelves he keeps things on, the bench, and what is said as each visit begins. The parts are joined in the order src/sources.json lists and share one scope.
// (version 176) THE YARD. The south end of the town's road, behind the same walls every place has. Nothing dead inside, and none wander in. Along the west
// wall a row of steel shelves holds whatever he leaves on them, kept from one visit home to the next (the town's save keeps them); a workbench stands by
// them. He leaves by driving out either end of the road, and the map opens. Where things stand is my choice; the shelves are the standing shelf's size.
const HOME = {
  shelves: 4, // steel shelving units, each 0.9 m wide, 1.8 m high, 0.4 m deep
  apart: 1.3, // m between their middles
  wall: 1.2, // m their middle stands out from the west wall
  bench: [3.2, 0], // the workbench: this far east of the shelves' line, at the row's middle
};
function homeLayout(M, rng, R) {
  const RD = M.road,
    S0 = M.start,
    r2 = (v) => Math.round(v * 100) / 100;
  const L = { home: 1, cov: [], z: [], res: [], bldgs: [], petrol: [], scenes: [], walls: [], zFixed: 0 };
  L.road = { x: RD.x, hw: RD.hw };
  L.res.push([RD.x - RD.hw, -R, RD.x + RD.hw, R]);
  L.jeep = [r2(RD.x + ROAD.jeep[0]), r2(-R + ROAD.jeep[1]), 0];
  L.exit = [RD.x, R];
  // the shelves go along whichever side wall is further from the road, the row centred a little north of where he starts
  const side = RD.x > 0 ? -1 : 1,
    sx = r2(side * (R - HOME.wall)),
    z0 = r2(S0[1] + 6);
  L.shelves = [];
  for (let i = 0; i < HOME.shelves; i++) L.shelves.push([sx, r2(z0 + (i - (HOME.shelves - 1) / 2) * HOME.apart), side]);
  L.bench = [r2(sx - side * HOME.bench[0]), r2(z0 + HOME.bench[1])];
  for (const q of L.shelves) M.nav[cellOf(q[0], q[1])] = 1;
  M.nav[cellOf(L.bench[0], L.bench[1])] = 1;
  return L;
}
// the shelves (caches he can put things into and take them from) and the bench, then the jeep: nothing else of the yard's set
function homeItems(g, ent) {
  const s = g.s,
    w = g.w,
    L = g.M.lay,
    kept = s.townShelves || [];
  L.shelves.forEach((q, i) => {
    const b = w.addBox(q[0], 0.9, q[1], 0.2, 0.9, 0.45, 0, { kind: K.CACHE, friction: 0.6 });
    const c = ent({ t: 'cache', b, st: ST.OK, look: 'shelf', nm: 'Shelf ' + (i + 1), shelf: i, items: [], hid: [] });
    w.I[b * NI + IO.OW] = c.id;
    c.items = JSON.parse(JSON.stringify(kept[i] || []));
  });
  delete s.townShelves;
  // what yardExtras gives every game (craft.js), since the Yard does not call it: what he knows how to make, a spray can and one charge. A visit from
  // elsewhere puts back what he carried instead (carryApply)
  s.kit.mats = {};
  s.kit.books = {};
  s.kit.traps = {};
  s.kit.tools.spray = TOOL.spray.dur;
  s.kit.tools.charge = 1;
  s.know = { rcp: { bandage: 1, grip: 1, spikes: 1, firebottle: 1, cord: 1 }, read: {}, dead: 0 };
  {
    const B = YXB.bench,
      b = w.addBox(L.bench[0], B.hy, L.bench[1], B.hx, B.hy, B.hz, B.kg, {
        kind: K.CACHE,
        friction: 0.7,
        restitution: 0,
      });
    const c = ent({ t: 'cache', b, st: ST.OK, look: 'bench', nm: 'Workbench', bench: 1, items: [], hid: [] });
    w.I[b * NI + IO.OW] = c.id;
  }
  jeepPlace(g, ent);
}
// what the shelves hold now, for the town's save
function homeShelves(g) {
  const out = [];
  for (const e of g.s.ents)
    if (e.t === 'cache' && e.shelf != null) out[e.shelf] = JSON.parse(JSON.stringify(e.items || []));
  return out;
}
// THE START OF A VISIT: what Moth says over the radio as he arrives
function townBrief(g) {
  const s = g.s,
    T = s.town,
    e = jeepOf(g);
  if (T.home) {
    radio(
      g,
      'MOTH',
      'Home. Leave what you will not need on the shelves; they keep. When you are ready, drive out by the road and pick where to go on the map.',
    );
    return;
  }
  const back = T.homeL > 0 ? ' Keep ' + T.homeL.toFixed(1) + ' litres in the tank for the trip home.' : '';
  radio(
    g,
    'MOTH',
    (PLACEN[T.k] || 'Here') +
      '. ' +
      (s.goal && s.goal.text ? s.goal.text.replace(/[.!?]?$/, '.') + ' ' : '') +
      'Drive out by the road when you are done.' +
      back,
  );
  if (e && e.fuel < T.homeL)
    radio(g, 'YOU', 'The needle is below what it takes to get home. I need petrol before I leave.');
}
