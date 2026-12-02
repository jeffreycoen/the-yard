// app.js, part: the goal line and the first-game tips (version 110). The parts are joined in the order src/sources.json lists and share one scope.
// THE GOAL LINE: the first line at the top while the jeep needs petrol, in plain words, with how much is in the tank and how much he carries.
function goalLine(g) {
  const s = g.s,
    e = Gm.jeepOf ? Gm.jeepOf(g) : null;
  if (!s.yard || !e || s.over) return '';
  if (s.town) return '<b class="goal">' + townGoal(g, false) + '</b>'; /* (version 176) town-ui.js */
  if (s.mission && s.goal) return '<b class="goal">' + s.goal.text + '.</b>'; // (version 176) the mission's own goal (missions.js)
  const need = Gm.JEEP.need,
    inT = Math.floor(e.fuel + 0.05),
    carry = s.kit && s.kit.mats ? s.kit.mats.petrol | 0 : 0;
  if (e.fuel >= need) return '<b class="goal">The tank has enough. ' + (s.drive ? 'Drive out' : 'Get in and drive out') + ' through the gate in the north wall.</b>';
  return (
    '<b class="goal">Find petrol for the jeep: ' +
    inT +
    ' of ' +
    need +
    ' litres in the tank.' +
    (carry ? ' You carry ' + carry + (carry > 1 ? ' litres. Pour them in at the jeep.' : ' litre. Pour it in at the jeep.') : '') +
    '</b>'
  );
}
// (version 116) the places that still hold petrol: jerry cans and drums, searched or not, with petrol left in them
function petrolSpots(g) {
  return g.s.ents.filter(
    (e) => e.t === 'cache' && (e.look === 'jerry' || e.look === 'drum') && e.b != null && (e.items || []).concat(e.hid || []).some((it) => it.k === 'mat' && it.m === 'petrol' && it.n > 0),
  );
}
// THE OPENING (version 116, replacing the tips): after the opening card, the view starts on the jeep as its engine dies, then visits each place with petrol,
// then comes back to him. A caption says what each stop is. Any tap or key ends it. The tank's petrol and the cans are the game's own; nothing is moved.
function tourStops(g) {
  const F = g.w.F,
    e = Gm.jeepOf ? Gm.jeepOf(g) : null,
    L = [];
  if (e && !g.s.arrived) L.push({ p: [F[e.b * S], F[e.b * S + 2]], dur: 2600, zoom: 0.7, txt: 'The jeep coughs and dies. Its tank is all but empty.' }); // (version 128) not after the drive in, which showed it
  if (g.s.mission && Gm.missionOf(g).goal === 'open') {
    // (version 176) Clear the Road: each barricade, then back to him
    (g.M.lay.bars || []).forEach((B, i) =>
      L.push({
        p: [g.M.road.x, B.z],
        dur: 2200,
        zoom: 0.8,
        txt:
          (i === 0 ? 'The first barricade. ' : 'The second barricade. ') +
          'Containers out to the walls: the jeep cannot shift them, but there are gaps he can slip through. The stone wall over the road can be rammed or blown.',
      }),
    );
    return L;
  }
  if (g.s.mission && Gm.missionOf(g).goal === 'take' && g.M.lay.hall) {
    // (version 184) Quiet Ward: the hall, the kit, then back to him
    L.push({ p: [g.M.lay.hall.x, g.M.lay.hall.z], dur: 2600, zoom: 0.8, txt: 'The hall. Its roof burnt off. The dead sit in rows inside.' });
    L.push({ p: g.M.lay.kit, dur: 2000, zoom: 0.6, txt: "The surgeon's kit, just inside the doorway at the hall's far end." });
    return L;
  }
  if (g.s.mission && Gm.missionOf(g).goal === 'crush' && g.M.lay.barn) {
    // (version 185) Bell and Barn: the barn, its bell, then back to him
    L.push({ p: [g.M.lay.barn.x, g.M.lay.barn.z], dur: 2600, zoom: 0.8, txt: 'The barn. Stone walls and a roof, and nothing inside but a bell.' });
    if (g.M.lay.bell) L.push({ p: [g.M.lay.bell[0], g.M.lay.bell[1]], dur: 2000, zoom: 0.6, txt: 'The bell, on its stand in the middle of the barn. Ring it and they come.' });
    return L;
  }
  if (g.s.mission && Gm.missionOf(g).goal === 'cure' && g.M.lay.chem) {
    // (version 179) Medicine Run: the chemist's, then back to him
    L.push({ p: [g.M.lay.chem.x, g.M.lay.chem.z], dur: 2600, zoom: 0.8, txt: "The chemist's: no way in, and the medicine locker against its back wall." });
    return L;
  }
  const P = petrolSpots(g);
  P.forEach((c, i) =>
    L.push({
      p: [F[c.b * S], F[c.b * S + 2]],
      dur: 1500,
      zoom: 0.8,
      txt: (i === 0 ? 'Petrol: ' : 'More petrol: ') + (c.look === 'drum' ? 'a fuel drum' : 'a jerry can') + '. Marked in red on the map.',
    }),
  );
  return L;
}
function tourCap(txt) {
  const el = $('tip');
  if (!el) return;
  if (!txt) {
    el.style.display = 'none';
    return;
  }
  if (el.dataset.t !== txt) {
    el.dataset.t = txt;
    el.innerHTML = '<p>' + txt + '</p><p class="sk">Tap to skip</p>';
  }
  el.style.display = 'block';
}
// (version 128) THE DRIVE IN, the page's part: after the opening card the page sends ['A'] (jeep.js applyArrive) and lets time run with the view on Rook
// at the wheel, a caption saying what is happening, until the jeep has stopped. Then the petrol tour. A tap or key skips: the rest of the drive in is run at
// once (the same steps, as fast as the page can go, so the game is the one it would have been) and the tour is left out.
function startArrive() {
  if (!doCmd(['A'])) return false;
  arriveHook();
  return true;
}
function arriveHook() {
  const R = (A.arr = { ff: 0 }),
    skip = () => {
      R.ff = 1;
    };
  R.skip = skip;
  window.addEventListener('pointerdown', skip, true);
  window.addEventListener('keydown', skip, true);
}
function arriveFrame(g) {
  const s = g.s;
  if (!A.arr) arriveHook(); // the page was opened again part way through it
  const R = A.arr;
  if (s.arrive && R.ff) {
    const t0 = performance.now();
    while (s.arrive && performance.now() - t0 < 40) {
      if (!s.res && !Gm.cmd(g, ['w', Gm.LIVE.slice])) break;
      Gm.runToRest(g);
    }
    A.prevF.set(g.w.F);
  }
  if (s.arrive) {
    tourCap(s.arrive.die ? 'The engine coughs and dies. The tank is dry.' : 'The jeep is running on the last of its petrol.');
    return;
  }
  window.removeEventListener('pointerdown', R.skip, true);
  window.removeEventListener('keydown', R.skip, true);
  A.arr = null;
  tourCap(null);
  save();
  refreshHUD();
  if (!R.ff) startIntro();
}
