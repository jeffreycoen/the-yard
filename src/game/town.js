// game.js, part: the town: its places along one road rolled from a seed, the way between them, and what he carries from one place to the next. The parts are joined in the order src/sources.json lists and share one scope.
// (version 176) THE TOWN. Jeff 02:54 UTC 2026-12-02: "we have a homebase to start, and there's a town very nearby but we have to clear out some zombies to
// get there"; 03:01: "i don't think there needs to be an order to the missions"; 03:07: "we're going to randomly generate the map". A town is a row of
// places along one road, south to north, each one of the 40 m maps the game already makes, loaded one at a time. The Yard, his home, is always the south
// end; the petrol station is always somewhere. The road out of the Yard is blocked by the dead until it is cleared, and the town proper (main street, the
// farm, the hall) lies past it: that is the only order there is. Everything else he picks from the map. Death ends the town: a new one is rolled.
// What carries from one place to the next: his kit and what he carries, his wounds, his blood and any infection, the petrol in the jeep and what is in
// its trunk. The places themselves are made fresh each time he goes to one (its own seed from the town's and the visit's count).
// Every number here is my choice: places along the road are about 2 km apart and a trip costs TOWN.hopL litres for each place passed (a Willys burns
// about 15 litres a 100 km on a good road; these roads are not, and he idles and backs and waits).
const TOWN = {
  hopL: 0.6, // litres for each step along the road between places
  fuel0: 5, // litres in the jeep's tank when a town begins
  petrol0: 4, // litres of petrol on the Yard's shelves when a town begins
  extra: 0.5, // the chance of one more place, a second main street or farm with nothing asked of him there
};
const PLACEW = {
  yard: 'Home. Walls, shelves for what you keep, a bench to work at, and nothing dead inside.',
  station: 'A petrol station on the road: pumps under a canopy, a kiosk, a garage.',
  road: 'The road north out of the Yard, choked with the dead. Past it lies the town.',
  main: 'Main street: shops along the road. Medicine, food, tools.',
  farm: 'A farm off the road: a barn, a yard, the dead in the fields.',
  hall: 'A hall with its roof fallen in, the dead still in their beds.',
  open: 'Open ground inside its walls: the road and nothing else, for now.',
};
// THE ROLL: the Yard first; the road next or with the station before it; past the road, the rest in any order
function townRoll(seed) {
  seed = seed >>> 0 || 1;
  const rk = new RNG((seed ^ 0x70e1) >>> 0),
    shuf = (a) => {
      for (let i = a.length - 1; i > 0; i--) {
        const j = rk.int(i + 1),
          t = a[i];
        a[i] = a[j];
        a[j] = t;
      }
      return a;
    };
  // (version 188) Jeff 12:08 UTC 2026-12-02: "let's make 9 areas in a square please". Three across and three up, place i in column i % 3 (west to east)
  // and row i / 3 (south to north). Home is the middle of the south row and the choked road is the place north of it, the middle of the square (my
  // choices). The station, main street, the farm and the hall fall on four of the other seven by the seed, and the three left are open ground (his choice
  // on the card "Fill the three extra places of the nine with what?": "Open ground for now").
  const rest = shuf(['station', 'main', 'farm', 'hall', 'open', 'open', 'open']),
    kinds = [];
  for (let i = 0; i < 9; i++) kinds.push(i === 1 ? 'yard' : i === 4 ? 'road' : rest.pop());
  const seen = {};
  const places = kinds.map((k, i) => {
    const first = !seen[k];
    seen[k] = 1;
    return { k, i, done: 0, gone: 0, first: first ? 1 : 0 };
  });
  const rx = Math.round(rk.range(-ROAD.off, ROAD.off) * 10) / 10; /* the road runs south to north through every column, the same distance off each place's middle */
  return { v: 3, seed, rx, cols: 3, places, at: 1, visits: 0, deaths: 0, shelves: null };
}
// the mission offered at place i, from the missions' table (missions.js), or null: only the first place of a kind has one, until it is done
function townMissions() {
  if (typeof MISSIONS === 'undefined' || !MISSIONS) return [];
  return Array.isArray(MISSIONS) ? MISSIONS : Object.keys(MISSIONS).map((k) => Object.assign({ id: k }, MISSIONS[k]));
}
function townMission(T, i) {
  const P = T.places[i];
  if (!P || !P.first || P.done || P.k === 'yard' || P.k === 'open') return null;
  return townMissions().find((m) => m.place === P.k) || null;
}
// can he get there from where he is: the road must be cleared before anything past it, and the jeep needs the petrol for the trip
function townCost(T, a, b) {
  return Math.round(Math.abs(a - b) * TOWN.hopL * 100) / 100;
}
function townBlock(T, i) {
  for (let j = 1; j < i; j++) if (T.places[j].k === 'road' && !T.places[j].done) return j;
  return -1;
}
// a place whose recipe is not written yet cannot be gone to (places.js; the Yard is home.js)
function townBuilt(k) {
  return k === 'yard' || !!(typeof PLACES !== 'undefined' && PLACES[k]);
}
function townCan(T, from, i, fuel) {
  if (i === from) return { ok: false, why: 'You are here.' };
  if (!townBuilt(T.places[i].k)) return { ok: false, why: 'Not built yet: this place is still being made.' };
  const b = townBlock(T, i);
  if (b >= 0) return { ok: false, why: 'The road is choked with the dead. Clear the road first.' };
  const c = townCost(T, from, i),
    home = townCost(T, i, 0);
  if (fuel + 1e-9 < c) return { ok: false, why: 'Not enough petrol: the trip takes ' + c.toFixed(1) + ' litres.' };
  return { ok: true, cost: c, home, why: '' };
}
// WHAT HE CARRIES: taken from the game as he leaves a place, and put into the next one as it is made. Plain data only (it is saved).
function carryTake(g) {
  const s = g.s,
    o = op(g),
    e = jeepOf(g),
    cp = (v) => JSON.parse(JSON.stringify(v));
  const c = {
    know: s.know ? cp(s.know) : null,
    kit: cp(s.kit),
    loot: cp(s.loot),
    load: o ? o.load | 0 : 0,
    fuel: e ? Math.max(0, e.fuel) : 0,
    trunk: e && e.items ? cp(e.items) : [],
  };
  if (o) {
    opBody(o);
    c.body = {
      ph: cp(o.ph),
      blood: o.blood,
      wounds: cp(o.wounds),
      sickT: o.sickT == null ? null : o.sickT,
      sick: o.sick | 0,
      hp: o.hp,
    };
    if (o.sk) c.sk = cp(o.sk);
  }
  return c;
}
function carryApply(g, c) {
  if (!c) return;
  const s = g.s,
    o = op(g),
    e = jeepOf(g),
    cp = (v) => JSON.parse(JSON.stringify(v));
  if (c.kit) s.kit = cp(c.kit);
  if (c.know) s.know = cp(c.know); /* what he has learned to make and read */
  if (c.loot) s.loot = cp(c.loot);
  if (o) {
    o.load = c.load | 0;
    if (c.body) {
      opBody(o);
      o.ph = cp(c.body.ph);
      o.blood = c.body.blood;
      o.wounds = cp(c.body.wounds);
      o.sickT = c.body.sickT;
      o.sick = c.body.sick | 0;
      if (c.body.hp != null) o.hp = c.body.hp;
    }
    if (c.sk) o.sk = cp(c.sk);
  }
  if (e) {
    if (c.fuel != null) e.fuel = c.fuel;
    if (c.trunk) e.items = cp(c.trunk);
  }
}
// LEAVING A PLACE (town play only): driving the jeep out through either end of the road ends the visit. Out without the petrol to get home, he is told
// and can turn back, as the first mission always did.
function townLeave(g) {
  const s = g.s,
    e = jeepOf(g),
    M = g.M,
    R = YARD / 2;
  if (!e || !s.drive || s.over || !M.road) return;
  const z = g.w.F[e.b * S + O.PZ];
  if (Math.abs(z) < R - 1)
    e.wasIn = 1; /* it counts only once the jeep has been inside the walls: it comes in from outside the south gap */
  if (!e.wasIn || s.arrive) return;
  const end = z > R + 2.2 ? 'north' : z < -R - 2.2 ? 'south' : null;
  if (!end) {
    e.outSaid = 0;
    return;
  }
  const need = (s.town && s.town.homeL) || 0;
  if (e.fuel + 1e-9 < need) {
    if (!e.outSaid) {
      e.outSaid = 1;
      radio(
        g,
        'MOTH',
        'There is not enough petrol to get home from here. You need ' +
          need.toFixed(1) +
          ' litres. Find more before you go.',
      );
    }
    return;
  }
  const done = !!(s.goal && s.goal.done);
  s.over = {
    win: done,
    left: end,
    goal: done ? 1 : 0,
    reason: 'Out by the ' + end + ' end of the road with ' + e.fuel.toFixed(1) + ' litres in the tank.',
  };
}
