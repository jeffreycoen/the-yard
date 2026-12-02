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
  // (version 179) cure: the bite he arrives with is cleared by medicine before it turns him. bitten: he arrives bitten (the infection's clock is OPB.sick,
  // four minutes). onlyChem: the only medicine on the map is in the chemist's locker; every other place, body and trunk has had its medicine taken out.
  medicine: {
    name: 'Medicine Run',
    goal: 'cure',
    place: 'main',
    twist: ['bitten', 'onlyChem', 'parked'],
    reward: { med: 2 },
    fuel: 10,
    need: 0,
    charges: 1,
    blurb:
      'You arrive bitten. The only medicine is in a locker in a chemist with its doorway bricked up. Get in before it turns you.',
  },
  // (version 184) take: the surgeon's kit just inside the hall's doorway emptied into his pack and carried back to within 3 m of the jeep. unaware: most of the dead
  // sitting in the hall's chairs, as the place lays them. The end says how many of them noticed him.
  ward: {
    name: 'Quiet Ward',
    goal: 'take',
    place: 'hall',
    twist: ['unaware', 'parked'],
    reward: { med: 2, kit: 'surgeon' },
    fuel: 10,
    need: 0,
    blurb:
      "Rows of the dead sit in a roofless hall. Take the surgeon's kit from its far end and get back to the jeep without waking them.",
  },
  // (version 185) crush: at least `need` of the dead put down within BELL.after seconds of a charge going off at the barn (killed, or too hurt to stand), counted among
  // those up and within 2 m of its walls when it went off. bell: the barn's bell (places.js) calls the dead that hear it.
  barn: {
    name: 'Bell and Barn',
    goal: 'crush',
    place: 'farm',
    twist: ['bell', 'parked'],
    reward: { food: 4, opens: 'farm' },
    fuel: 10,
    need: 3,
    charges: 1,
    blurb: 'Ring the bell in the barn to call the dead to it, then bring the barn down on them with your one charge. Three of them, at least.',
  },
};
const MISSION_ORDER = ['petrol', 'clear-road', 'medicine', 'ward', 'barn'];
function missionOf(g) {
  return MISSIONS[(g.s && g.s.mission) || 'petrol'];
}
function jeepNeed(g) {
  const m = missionOf(g);
  if (g.s.town)
    return Math.max(
      g.s.town.homeL || 0,
      g.s.mission && m && m.goal === 'fetch' ? m.need || 0 : 0,
    ); /* (version 176) in the town: what the trip home takes from here (town.js), or what a fetch asks for */
  return m && m.need != null ? m.need : JEEP.need;
}
// newGame calls this once everything is set down and settled, before the briefing
function missionStart(g) {
  const s = g.s,
    m = missionOf(g),
    e = jeepOf(g);
  if (!s.mission) return jeepBrief(g); // Petrol Run as it has always been
  const tw = (k) => m.twist.indexOf(k) >= 0;
  if (tw('parked')) {
    s.arrived = 1; // no drive-in: the jeep is where the layout put it, he beside it
    if (e && !s.town) e.fuel = Math.min(JEEP.tankL, m.fuel || 0); // (version 179) in the town he keeps the petrol he came with
  }
  // the toolbox's one charge is in yardExtras; the mission tops him up to its count (in the town only up to it, so going back does not farm them)
  if (m.charges)
    s.kit.tools.charge = s.town
      ? Math.max(s.kit.tools.charge | 0, m.charges)
      : (s.kit.tools.charge | 0) + m.charges - 1;
  if (tw('onlyChem')) missionNoMed(g);
  s.goal = { done: false, text: '' };
  if (s.secBuild) return missionAfter(g); /* (version 187) a place of the whole town, built before he is there: what happens as he arrives waits until he does (sectors.js secEnter) */
  missionArrive(g);
}
// as he arrives: the twist that happens to him then, and what Moth says of the place
function missionArrive(g) {
  const s = g.s,
    m = missionOf(g),
    tw = (k) => m.twist.indexOf(k) >= 0;
  if (tw('bitten')) {
    const o = op(g);
    if (o && alive(o))
      (opBody(o), opInfect(g, o, OPB.sick, 'You were bitten on the way in, on the forearm, through the sleeve.'));
  }
  missionAfter(g);
  if (m.goal === 'open')
    radio(
      g,
      'MOTH',
      'The road north is closed. Two barricades cross it, a stone wall over the tarmac and containers out to the walls either side, and the dead are thick on it. Get the jeep through both and out of the north gap. You have ' +
        (m.charges || 0) +
        ' demolition charges. A gap between the containers lets you through on foot, not the jeep.',
    );
  else if (m.goal === 'cure')
    radio(
      g,
      'MOTH',
      "The chemist's is the one with its doorway bricked up and its roof gone. The medicine is in a locker against its back wall. Nothing else here has any left: it has all been taken. Get in through a wall, with the charge, the jeep or your shoulder, pry the locker, and take a dose before the bite turns you.",
    );
  else if (m.goal === 'crush')
    radio(
      g,
      'MOTH',
      'The barn is stone and empty, with a bell on a stand in the middle of its floor. Swing it and it rings on for half a minute, and every one of the dead in earshot comes to it. You have one charge. Set it against the barn while they are round it and get well clear: it will bring the barn down. I want three of them under it.',
    );
  else if (m.goal === 'take')
    radio(
      g,
      'MOTH',
      "The hall's roof is gone. The dead sit in rows of chairs facing its south wall, away from its one doorway at the north end. The surgeon's kit is on the floor just inside that doorway. Go round, in behind them, take what is in the kit, and walk it back to the jeep. Crouch, keep the wind off them, and let them sit.",
    );
  else if (!s.town) jeepBrief(g); // (version 179) in the town the frame's own brief says what petrol he needs
}
// (version 179) every dose of medicine on the map taken out, but the chemist's locker's: in places he searches, on the dead, in the jeep's trunk
function missionNoMed(g) {
  const s = g.s,
    keep = s.chemLocker;
  for (const e of s.ents) {
    if (e.id === keep || e.id < (s.secE0 | 0)) continue; // (version 187) in the whole town: this place's own things only
    if (e.t === 'cache' && e.b != null) boxItems(e);
    for (const k of ['items', 'hid']) if (Array.isArray(e[k])) e[k] = e[k].filter((it) => it.k !== 'med');
    if (e.kit && e.kit.items && e.kit.items.med) delete e.kit.items.med;
  }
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
  } else if (m.goal === 'take') {
    const k = s.ents[s.surgKit],
      o = op(g),
      left = k ? boxItems(k).length : 0;
    if (k && !left) s.goal.taken = 1;
    const woke = zEnts(g).filter((z) => z.noticed).length;
    s.goal.woke = woke;
    let near = false;
    if (e && o) near = !!s.drive || Math.hypot(F[o.b * S] - F[e.b * S], F[o.b * S + 2] - F[e.b * S + 2]) < 3;
    s.goal.done = !!(s.goal.taken && near && o && alive(o));
    s.goal.text = s.goal.done
      ? 'The kit is out'
      : s.goal.taken
        ? 'Back to the jeep with the kit'
        : "Take the surgeon's kit from the hall's far end" + (woke ? ' (' + woke + ' awake)' : '');
    if (s.goal.done && !s.town)
      endMission(
        g,
        true,
        "Back at the jeep with the surgeon's kit. " +
          (woke
            ? woke + (woke === 1 ? ' of the dead noticed you.' : ' of the dead noticed you.')
            : 'None of the dead noticed you: a clean job.'),
      );
  } else if (m.goal === 'cure') {
    const o = op(g);
    if (o && o.sickT != null) s.goal.bitten = 1;
    s.goal.done = !!(s.goal.bitten && o && alive(o) && o.sickT == null);
    s.goal.text = s.goal.done
      ? 'The bite is clean'
      : o && o.sickT != null
        ? 'Medicine before it turns you: ' + Math.floor(o.sickT / 60) + ':' + ('0' + Math.floor(o.sickT % 60)).slice(-2)
        : 'Find the medicine';
    if (s.goal.done && !s.town)
      endMission(g, true, "The medicine is in and the bite is clean. You got into the chemist's and out alive.");
  } else if (m.goal === 'crush') {
    const G0 = s.goal,
      B = L.barn,
      ch = s.charges || [];
    const Wd = (s.stones || []).find((W) => W.bldg && Math.hypot(W.x - B.x, W.z - B.z) < 0.5),
      half = Wd ? Wd.span[0] + 0.25 : 3.7,
      near = (z, m) => Math.abs(px(g, z.b) - B.x) < half + m && Math.abs(pz(g, z.b) - B.z) < half + m,
      down = (z) => z.st === ST.DOWN || !!z.noRise;
    // a charge set at the barn is watched; the step it is gone from s.charges it has gone off (masonry.js chargeStep)
    if (G0.at == null) {
      G0.armed = G0.armed || [];
      for (const id of G0.armed)
        if (ch.indexOf(id) < 0) {
          G0.at = s.steps | 0;
          G0.under = G0.near || []; // those up by the barn the step before it went off
          break;
        }
      for (const id of ch) if (G0.armed.indexOf(id) < 0 && near(s.ents[id], 1.5)) G0.armed.push(id);
      if (G0.at == null && G0.armed.length)
        G0.near = zEnts(g)
          .filter((z) => !down(z) && near(z, 2))
          .map((z) => z.id);
    }
    if (G0.at == null) {
      const inside = zEnts(g).filter((z) => !down(z) && near(z, -0.3)).length;
      G0.text = 'In the barn: ' + inside + ' of the dead. Bring it down on ' + m.need;
    } else {
      const fin = (s.steps | 0) - G0.at >= BELL.after * 60;
      if (!G0.fin) G0.n = G0.under.filter((id) => down(s.ents[id])).length; // counted until BELL.after seconds after the burst, then held
      if (G0.n >= m.need) G0.done = true;
      G0.text = G0.done
        ? s.town
          ? 'The barn is down on ' + G0.n + ' of them'
          : 'Drive out the north gap: the barn is down on ' + G0.n + ' of them'
        : 'The barn is down on ' + G0.n + ' of them' + (fin ? ', not ' + m.need : '');
      if (fin && !G0.fin) {
        G0.fin = 1;
        if (!G0.done && !s.town) endMission(g, false, 'The barn came down on ' + G0.n + ' of the dead, not ' + m.need + '.');
      }
    }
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
  if (m.goal === 'crush') return 'Out of the north gap in the jeep. The barn came down on ' + (g.s.goal.n | 0) + ' of the dead.';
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
