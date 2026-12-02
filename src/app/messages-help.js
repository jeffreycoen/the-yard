// app.js, part: radio lines, popups, the briefing and how to play. The parts are joined in the order src/sources.json lists and share one scope.
// THE YARD: the characters go unnamed on screen for now. Every name shown passes through here (the game keeps its own names inside)
function unname(t) {
  return String(t)
    .replace(/SILENT THAW/g, 'THE YARD')
    .replace(/Kestrel Station/g, 'the station')
    .replace(/\bROOK\b/g, 'YOU')
    .replace(/\bMOTH\b/g, 'CAMP')
    .replace(/(^|[.!?:]\s+|>\s*)Rook\b/g, '$1The survivor')
    .replace(/\bRook\b/g, 'the survivor')
    .replace(/(^|[.!?:]\s+|>\s*)Moth\b/g, '$1Camp')
    .replace(/\bMoth\b/g, 'camp');
}
function showRadio(who, txt) {
  const el = $('radio');
  el.innerHTML = '<b>' + unname(who) + '</b> ' + unname(txt);
  el.classList.add('show');
  clearTimeout(A.radioT);
  A.radioT = setTimeout(() => el.classList.remove('show'), 4200 + txt.length * 40);
}
function modal(html) {
  const m = $('modal');
  m.innerHTML = '<div class="card">' + unname(html) + '</div>';
  m.style.display = 'flex';
  A.modal = true;
  document.body.classList.add('mo');
  return m;
}
function hideModal() {
  $('modal').style.display = 'none';
  A.modal = false;
  document.body.classList.remove('mo');
}
// is the zombie's real body moving? (its pieces in the main world only follow it, so the stillness check there cannot see it)
function zMoving(g) {
  const s = g.s;
  if (!s.zw) return false;
  return Gm.zEnts(g).some((e) => zMoving1(g, e));
}
function zMoving1(g, e) {
  if (!e || e.park) return false;
  const m = Gm.zOf(g, e);
  if (!m) return false;
  let v2 = 0;
  for (const b of m.links) {
    const q = b.v.x * b.v.x + b.v.y * b.v.y + b.v.z * b.v.z;
    if (q > v2) v2 = q;
  }
  return v2 / 4 > 0.0025;
} // solver speeds are twice real ones
// (version 176) the opening card's words for a mission other than Petrol Run
function missionBriefText(g) {
  const m = Gm.missionOf(g);
  if (m.goal === 'open')
    return 'The road north is closed by two barricades: a stone wall across the tarmac, and containers from there out to the walls either side. The dead are thick on it. Get the jeep past both and out of the gap in the north wall. The containers will not shift, but the gaps between them let you through on foot. The wall over the road can be rammed with the jeep or blown with a demolition charge (you have ' + (m.charges || 0) + ').';
  if (m.goal === 'take')
    return "A roofless hall stands north of you. Its one doorway is at its far, north end. The dead sit in rows of chairs inside, facing the south wall, away from that doorway. The surgeon's kit is on the floor just inside it. Go round the hall, in behind them, take what is in the kit with USE, and get back to the jeep. They have not noticed you: crouch, keep downwind, and do not bump into anything. The end says how many you woke.";
  if (m.goal === 'crush')
    return 'A stone barn stands by the road, its doorway toward it, empty but for an iron bell on a timber frame in the middle of its floor. Stand by it and swing it with USE: it rings on by itself for half a minute, and every one of the dead in earshot comes to it. Get out before they reach you, set your one demolition charge against the barn from outside while they crowd round it, and get well clear: the barn comes down. Bring it down on at least ' + m.need + ' of them, then drive out of the north gap.';
  if (m.goal === 'cure')
    return "You were bitten on the way into town, and the bite turns you in four minutes. The only medicine left is in a locker against the back wall of the chemist's: the shop with its doorway bricked up and its roof gone. Get in through a wall with the charge, the jeep or your shoulder, pry the locker with the crowbar from the toolbox, and take a dose with USE.";
  return m.blurb;
}
function showBrief() {
  // the opening popup: a few lines; the rest is under Menu, How to play
  if (!A.g.s.yard) return showHelp();
  if (A.g.s.town) return townBriefCard(); /* (version 176) a visit in the town (town-ui.js) */
  const live = Gm.LIVE.ap / 60,
    m = modal(
      (A.g.s.mission
        ? '<h1>' + Gm.missionOf(A.g).name.toUpperCase() + '</h1><p><b>The mission.</b> ' + missionBriefText(A.g) + '</p>' // (version 176) missions.js
        : '<h1>SILENT THAW</h1><p><b>The mission.</b> Your jeep has run dry at a gas station full of the dead. Find ' +
          Gm.JEEP.need +
          ' litres of petrol, pour it into the tank, and drive out through the gate in the north wall. The jerry cans are marked in red on the map.</p>') +
        '<p><b>How it plays.</b> Everything happens in real time. The left stick moves you and the right stick aims; ATTACK fires. USE searches, opens and climbs into whatever is next to you. The dead see in a cone in front of them and hear every shot, so crouch, hide, or pick your fights. Treat your wounds before you bleed out, bring what you find back to the jeep, where you can make things at the trunk, and do not stay long: more of them wander in.</p>' +
        '<p class="sub">Everything else, and the switches: Menu, How to play.</p><button class="big" id="go">Begin</button><button class="opt" id="tnw">Or start a town: the Yard and eight places round it, in a square</button><button class="opt" id="hp">How to play</button>',
    );
  m.querySelector('#go').onclick = () => {
    const fr = s0intro();
    hideModal();
    au();
    if (A.g.s.log.length === 0 && !A.g.s.live) {
      doCmd(['l', 2]);
      refreshHUD();
      if (fr && !startArrive()) startIntro(); // (version 128) the jeep drives in, then the petrol tour (tips.js)
    }
  };
  m.querySelector('#hp').onclick = showHelp;
  m.querySelector('#tnw').onclick = () => {
    hideModal();
    townNew();
  }; /* (version 176) town-ui.js */
}
// (version 105) the yard's own help, in plain sentences; the old station help below is for the older missions only
function yardHelp() {
  return (
    '<h1>SILENT THAW</h1><p class="sub">Seed ' +
    A.g.s.seed +
    '.</p>' +
    '<p><b>The goal.</b> Your jeep is almost out of petrol. Find ' +
    Gm.JEEP.need +
    ' litres in the yard, pour it into the tank, and drive out through the gate in the north wall.</p>' +
    '<p><b>The dead.</b> Each one looks ahead of itself. Tap one to keep your aim on it, and the ground shows what it can see. A calm one only sees a few steps. Once it has noticed you it sees much further. Crouching makes you harder to see. They hear gunshots, breaking glass and running, and they can smell you when the wind blows from you to them. You only see the ones you have spotted yourself. More wander in from the road as time goes on.</p>' +
    '<p><b>Fighting them.</b> You start with the silenced rifle in your hands, and carry a .45 pistol and an assault rifle too; SWAP changes between them. The pistol and the assault rifle are heard across the yard. The silenced rifle is heard only about twenty paces away. Its heavy rounds stop inside a body: one to the chest usually drops one of the dead, a second finishes it, and one to the head kills at once. Where you hit matters. A shot to the brain kills at once. Enough hits to the body kill too. A broken leg puts one on the ground, but it will crawl after you. A bite or scratch can infect you. Medicine cures the infection if you take it in time.</p>' +
    '<p><b>Staying alive.</b> The bar at the top is your life. Wounds bleed. Clotting spray seals them fast, a bandage binds the worst one, and medicine patches you up. The red button by the sticks does whichever is needed next.</p>' +
    '<p><b>Hiding.</b> Bins, dumpsters, wardrobes, cabinets and crates can be climbed into: press USE beside one. A large cardboard carton lying about can be worn over you: USE beside it to fold it flat and pack it, then EQUIP it in your kit, and PUT IT ON there puts it over you. USE takes it off again. The board tears each time it goes on, comes off, is knocked off or grabbed, so it lasts about ten times on; the bar on it in your kit shows what is left. A box that keeps still is just a box; one that moves gets noticed.</p>' +
    '<p><b>Searching.</b> Things you can search are outlined in purple when you are close. They turn grey once emptied. Press USE to search. Weapons, food and medicine take a pack slot each. Materials, ammunition and things to throw weigh nothing. Carry more than three things in your pack and you slow down.</p>' +
    '<p><b>Making things.</b> Things are made only at the jeep\'s trunk: stand at the back of the jeep, press USE, and tap MAKE. Books and notes you find teach new things to make. Cutting open a dead one teaches you how close the others are to dropping.</p>' +
    '<p><b>Traps.</b> Traps you have made are set anywhere, from the MAKE tab in your kit (tap your card on the left). They go on the ground just ahead of you. A tripwire knocks the dead over, spikes and jaws catch their feet, and poured petrol burns when fire reaches it. Stand by one of your traps and press USE to pick it back up.</p>' +
    '<p><b>Walls.</b> A loose brick wall can be shoved over, and a demolition charge brings one down. Whatever is under it when it falls gets crushed.</p>' +
    '<p><b>Looking around.</b> Drag the ground to look around. Pinch to zoom, twist to turn the view. The buttons on the right do the same.</p>' +
    (Gm.canMode(A.g)
      ? '<label class="chk"><input type="checkbox" id="pc"' +
        (A.g.s.peace ? ' checked' : '') +
        '> <b>Peaceful mode.</b> The dead still notice you, but never attack.</label>'
      : '<p class="sub">Peaceful mode is ' + (A.g.s.peace ? 'on' : 'off') + '. It can only be changed at the start.</p>') +
    '<button class="big" id="go">' +
    (A.g.s.log.length ? 'Done' : 'Begin') +
    '</button>'
  );
}
function showHelp() {
  const m = modal(A.g.s.yard ? yardHelp() :
    '<h1>SILENT THAW</h1><p class="sub">Kestrel Station, the far north, long after the fall. Seed ' +
      A.g.s.seed +
      '.</p>' +
      '<p><b>MOTH, at camp:</b> Rook, we are short of everything. Kestrel Station still has stores. Search it, fill your pack with food, medicine and fuel, bring back any papers that say where more is, and walk out alive. Camp asked for ' +
      Gm.PACK.want +
      ' supplies. You go alone. I am on the radio.</p>' +
      '<p><b>The dead.</b> They walk the yard in small groups and more lie in the cold store. They smell the living within 4 m and see them within 10 m, less if you crouch. They follow sound. A bite turns you in eight turns unless medicine is used.</p>' +
      "<p><b>Chance to hit.</b> No shot or swing goes exactly where it is pointed. How far it strays depends on the weapon, on Rook's skill with it (see his kit), and on how he stands: crouched is steadier, a shot after moving or while hurt is looser. The percentage is the share of such shots that strike the target, or the called part, from where he stands now, with cover and other bodies in the way counted. A small or half-hidden part is a low number. The word beside it is what the hit does if it lands. The holdouts shoot by the same rule with their own skills.</p>" +
      '<p><b>Where you hit them.</b> Every round and every swing is a real object. It pushes the part it strikes, from the side it came from, and the body falls however that sends it. <b>Head:</b> a hard hit puts the dead down for good; a weak one staggers it. <b>Chest:</b> it only shoves them; a shotgun or a pipe knocks them off their feet for two turns. <b>Leg:</b> a broken or torn leg drops them and they crawl. <b>Arm:</b> a broken arm weakens the lunge. The living flinch, cry out, bleed and die of it in 3 turns, drop the gun and give up when the gun arm breaks.</p>' +
      '<p><b>Weapons.</b> Two are ready; their buttons are at the bottom. Guns use counted rounds of their own kind. Hand weapons wear out and break. Start: a .22 rifle (quiet, louder with each shot) with 8 rounds, a knife (silent; goes for the head, and kills a living enemy from behind), 2 bottles and a flare; in the yard also 2 bricks, and a hatchet in the toolbox. Against the zombie a knife, hatchet, pipe, brick or bottle is followed into the body as real material, like a round. Tap <b>Rook · KIT</b> on the left for the inventory: ready weapons, the six pack slots, ammunition, thrown things, tools and skills. Swap weapons from the pack (1 point) or drop one. In the yard, Search opens a container and shows what is in it beside what Rook carries: tap a thing to move it either way.</p>' +
      '<p><b>Loot.</b> Everyone carries something. Stand next to anyone who is down, knocked out or has given up and press Loot (1 point). A holdout carries the gun it shot at you with and the rounds it had not fired. The dead carry what they had in life. Bolts can be pulled back out. Holdouts run out too, and then come at you with what is in their hands.</p>' +
      "<p><b>Locker and crowbar.</b> The grey locker on the left wall is latched. The small box to the right of the start is a toolbox with a crowbar in it. Stand at the locker and press Pry: 2 points. The bar is a lever. The push on the handle is what Rook's feet can hold, scaled by Brawn; how well the tip seats is Mechanics. The label shows the chance and the force against what the latch takes. A pull that fails still wears the bar and makes noise.</p>" +
      '<p><b>Shelves.</b> A steel shelf unit stands on the right; a shove tips it over. Another lies across a crate on the left and pins it. Stand beside it and press Lift: 2 points. Both hands go under the near edge with a force set by Brawn, and the unit goes over or comes back down. The label shows the chance, counted from trial lifts on a copy of the yard.</p>' +
      '<p><b>First aid cabinet.</b> A white cabinet hangs on the right wall behind a glass front. A shove or a thrown brick breaks the glass if it loads it past what the pane holds; a round breaks it if it arrives with enough energy. Breaking glass is loud. Inside are three bandages and one medicine. The bandages have no use yet.</p>' +
      '<p><b>Search.</b> Stand next to a cache (a green box with a yellow band, squares on the map) and press Search: 1 point and a little noise. The pack holds ' +
      Gm.PACK.cap +
      ' supplies and spare weapons together. The first ' +
      Gm.PACK.free +
      ' are free; each one more takes a tenth off the dash and makes steps louder. <b>Medicine</b> (1 point) cleans a bite or mends one hit point.</p>' +
      '<p><b>Thrown.</b> A bottle makes noise where it breaks. A brick hits. A petrol bomb burns a patch for 3 turns and its light draws the dead into it. A flare calls the dead for 4 turns. A pipe bomb is a pipe bomb.</p>' +
      '<p><b>Leave.</b> Stand in a green zone and a Leave button appears. It ends the mission with what you carry.</p>' +
      '<p><b>Aim.</b> Pick an action at the bottom, then tap the ground. A marker and a ghost show exactly what will happen, and a word over the target says how it ends: DROPS, CRAWLS, STAGGERS, KNOCKED DOWN. Nothing happens until you press Confirm. <b>Aim at a part.</b> With any weapon aimed at a figure, the AIM AT panel opens: head, torso, each arm, each leg. Under every part is what that hit would do. A called part costs 1 more point. Left and right are its own sides; the right arm is the gun arm. A limb behind the body, seen from where you stand, may be out of reach of a swing. <b>Then</b> adds the action as a step; <b>Go</b> runs all the steps.</p>' +
      "<p><b>Cover.</b> The word by Rook's name and the dots on the stance buttons say whether that spot is seen. Red lines run from whoever sees it; green shields mark what hides it.</p>" +
      '<p><b>Turns.</b> Rook has 3 action points and 3 hit points. Press End turn and the station moves. Arrows and red lines show what each enemy will do next. <b>Overwatch</b> (2 points) fires the ready gun once after the enemy moves, at the nearest hunting dead or alerted holdout in a clear line.</p>' +
      '<p><b>Stance.</b> Stand or crouch. Crouched is harder to see and slower. An upright dash is heard 5 m away; crouched movement is silent. If you catch fire, the stance button drops you flat to roll it out; press it again to get up. The first change each turn is free.</p>' +
      '<p><b>Box.</b> Rook carries a cardboard box. Box puts it on for 1 point. A still box is ignored unless a holdout comes within 2.5 m. Any knock takes it off, and the dead are not fooled.</p>' +
      '<p><b>Holdouts.</b> They speak when they notice, search or give up. Every 4 turns their posts check in by radio. From behind (the wedge at their back) a shove is silent. <b>Grab</b>, <b>Hold up</b>, <b>Choke</b> and <b>Question</b> still work, and a held holdout can be looted.</p>' +
      '<p><b>Look.</b> Drag the ground to pan. Pinch to zoom, twist to rotate. Tap the map to jump.</p>' +
      (A.g.s.yard
        ? "<p><b>This yard.</b> One of the dead, 8.5 m off, on bare ground. It walks by placing its feet. Shot down, it works out by trial inside the engine how to move with what it has left. The line at the top says what it is doing. Everything plays at real speed. Rook moves at a person's pace: his longest Move for his stance takes one point, 2.3 s (6 m standing, a jog).</p><p><b>Rounds.</b> A round is worked out at its real weight and speed along its line through each part it meets. Flesh slows it, bone stops it or breaks, a shallow hit on the skull glances off, and what is left flies on. The radio says what each round did. The top line shows health for head, body, each arm and each leg (left/right).</p>"
        : '<p>Also worth something: three tapes, Dr. Varga (held in the station; free her and drag her to a green zone), the radio mast, the Walker (a torn leg joint ends it).</p>') +
      (Gm.canMode(A.g)
        ? '<label class="chk"><input type="checkbox" id="pc"' +
          (A.g.s.peace ? ' checked' : '') +
          '> <b>Peaceful mode.</b> Enemies patrol and notice you, and never attack your characters.</label>'
        : '<p class="sub">Peaceful mode is ' +
          (A.g.s.peace ? 'on' : 'off') +
          ' for this mission. It can be switched before the first action of a mission.</p>') +
      (A.g.s.yard && !A.g.s.res && !A.g.s.over
        ? '<label class="chk"><input type="checkbox" id="lv"' +
          (A.g.s.live || A.g.s.log.length === 0 ? ' checked' : '') +
          '> <b>Auto-pause.</b> No turns. Time runs from Play to Pause, and every action takes its own time (one point is ' +
          (Gm.LIVE.ap / 60).toFixed(1) +
          ' s) while the zombie moves in that same time. Time also stops by itself when it comes within reach, falls, gets up or is hit. Off: the turns as before.</label>'
        : '') +
      '<button class="big" id="go">' +
      (A.g.s.log.length ? 'Done' : 'Begin') +
      '</button>',
  );
  m.querySelector('#go').onclick = () => {
    const pc = m.querySelector('#pc');
    hideModal();
    au();
    if (s0intro()) startIntro();
    if (pc && (pc.checked ? 1 : 0) !== (A.g.s.peace | 0)) {
      doCmd(['m', pc.checked ? 1 : 0]);
      refreshHUD();
    }
    const lv = m.querySelector('#lv');
    if (lv && (lv.checked ? 1 : 0) !== (A.g.s.live | 0)) {
      doCmd(['l', lv.checked ? 1 : 0]);
      refreshHUD();
    }
  };
}
