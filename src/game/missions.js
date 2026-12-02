// game.js, part: THE TOWN'S MISSIONS (version 176). The parts are joined in the order src/sources.json lists and share one scope.
// A mission is four parts: a goal, a place, a twist and a reward. The five named missions are five sets of those parts; random rolls come later. The goal is
// a small rule any place can use: missionAfter keeps g.s.goal = { done, text } up to date each step. Outside the town (a mission picked from the menu) a goal
// met ends the game as Petrol Run always has; in the town the frame ends the visit when he drives out, and reads s.goal.done then to pay the reward.
// GOALS. fetch: the jeep's tank holds what the mission needs and he drives it out of the north gap. open: the jeep gets past every barricade on the road.
// TWISTS. dry: the jeep arrives on its last drops (the drive-in). more: more dead than usual (the place's recipe holds the count). parked: no drive-in; the
// jeep stands at the south end with fuel litres in it and he stands beside it.
const MISSIONS = {
  petrol: {
    name: 'Petrol Run',
    goal: 'fetch',
    place: 'station',
    twist: ['dry'],
    reward: { petrol: 8 },
    need: 8,
    blurb: 'Your jeep is nearly dry at a petrol station. Find petrol, pour it in, drive out north.',
  },
  'clear-road': {
    name: 'Clear the Road',
    goal: 'open',
    place: 'road',
    twist: ['more', 'parked'],
    reward: { opens: 'town' },
    fuel: 20,
    need: 0,
    charges: 2,
    blurb: 'The road north is closed by two barricades and thick with the dead. Get the jeep through.',
  },
};
const MISSION_ORDER = ['petrol', 'clear-road'];
function missionOf(g) {
  return MISSIONS[(g.s && g.s.mission) || 'petrol'];
}
function jeepNeed(g) {
  const m = missionOf(g);
  if (g.s.town) return Math.max(g.s.town.homeL || 0, g.s.mission && m && m.goal === 'fetch' ? m.need || 0 : 0); /* (version 176) in the town: what the trip home takes from here (town.js), or what a fetch asks for */
  return m && m.need != null ? m.need : JEEP.need;
}
// newGame calls this once everything is set down and settled, before the briefing
function missionStart(g) {
  const s = g.s,
    m = missionOf(g),
    e = jeepOf(g);
  if (!s.mission) return jeepBrief(g); // Petrol Run as it has always been
  if (m.twist.indexOf('parked') >= 0) {
    s.arrived = 1; // no drive-in: the jeep is where the layout put it, he beside it
    if (e) e.fuel = Math.min(JEEP.tankL, m.fuel || 0);
  }
  if (m.charges) s.kit.tools.charge = (s.kit.tools.charge | 0) + m.charges - 1; // the toolbox's one is in yardExtras; the mission brings the rest
  s.goal = { done: false, text: '' };
  missionAfter(g);
  if (m.goal === 'open')
    radio(
      g,
      'MOTH',
      'The road north is closed. Two barricades cross it, a stone wall over the tarmac and containers out to the walls either side, and the dead are thick on it. Get the jeep through both and out of the north gap. You have ' +
        (m.charges || 0) +
        ' demolition charges. A gap between the containers lets you through on foot, not the jeep.',
    );
  else jeepBrief(g);
}
// after each step: the goal's state, and outside the town the end when it is met
function missionAfter(g) {
  const s = g.s,
    m = missionOf(g);
  if (!s.mission || !s.goal || s.over) return;
  const e = jeepOf(g),
    L = g.M.lay,
    F = g.w.F;
  if (m.goal === 'open') {
    const z = e ? F[e.b * S + O.PZ] : -1e9,
      bars = L.bars || [],
      past = bars.filter((B) => z > B.z + JEEP.hull.hz + 0.5).length;
    s.goal.past = past;
    s.goal.done = past >= bars.length;
    s.goal.text = s.goal.done
      ? 'Drive out the north gap'
      : 'Barricades: ' + past + ' of ' + bars.length + ' behind the jeep';
  } else if (m.goal === 'fetch') {
    const need = jeepNeed(g);
    s.goal.done = !!e && e.fuel >= need;
    s.goal.text = s.goal.done
      ? 'Drive out the north gate'
      : 'Petrol: ' + (e ? Math.floor(e.fuel + 0.05) : 0) + ' of ' + need + ' litres';
  }
}
// the words that end the mission, when the jeep goes out of the north gap
function missionWin(g, e) {
  const m = missionOf(g);
  if (m.goal === 'open') return 'Out of the north gap in the jeep, past both barricades: the road north is open.';
  return (
    'Out through the north gate in the jeep with ' + e.fuel.toFixed(1) + ' litres in the tank: enough to get home.'
  );
}
// whether driving out of the north gap meets the goal (Petrol Run: enough petrol; Clear the Road: past every barricade, which leaving north always is)
function missionMet(g, e) {
  const s = g.s;
  if (!s.mission) return e.fuel >= JEEP.need;
  return !!(s.goal && s.goal.done);
}
