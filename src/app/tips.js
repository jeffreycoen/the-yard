// app.js, part: the goal line and the first-game tips (version 110). The parts are joined in the order src/sources.json lists and share one scope.
// THE GOAL LINE: the first line at the top while the jeep needs petrol, in plain words, with how much is in the tank and how much he carries.
function goalLine(g) {
  const s = g.s,
    e = Gm.jeepOf ? Gm.jeepOf(g) : null;
  if (!s.yard || !e || s.over) return '';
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
// THE TIPS: one short card at a time, the first game only. Each shows when its moment comes (when), and goes when he has done the thing (done), when he taps
// OK, or after its time is up. A tip seen once is not shown again in later games (kept in this browser). "No more tips" turns them all off; How to play
// turns them back on. Times and wording are my choices.
const TIPS = [
  { id: 'goal', when: () => true, txt: 'Your jeep is nearly out of petrol. Search the place for petrol, pour it into the jeep, and drive out through the gate in the north wall.' },
  {
    id: 'move',
    when: () => true,
    done: (g) => A.tipMoved > 3,
    txt: 'Move with the left stick. Push it all the way to run. On a computer, use WASD.',
  },
  {
    id: 'aim',
    when: (g) => A.tipMoved > 3,
    txt: 'The right stick moves your aim mark. ATTACK fires. Tap one of the dead to keep your aim on it. On a computer, aim with the mouse and click to fire.',
  },
  {
    id: 'search',
    when: (g) => A.uinfo && /SEARCH/.test(A.uinfo.act || ''),
    done: (g) => g.s.ents.some((e) => e.seen),
    txt: 'Purple outlines mark things you can search. Stand close and press USE.',
  },
  {
    id: 'petrol',
    when: (g) => (g.s.kit.mats.petrol | 0) > 0 && !g.s.drive,
    done: (g) => (g.s.kit.mats.petrol | 0) === 0,
    txt: 'You have petrol. Walk up to the jeep and press USE beside it to pour it in.',
  },
  {
    id: 'seen',
    when: (g) => A.zSeen && A.zSeen.size > 0,
    txt: 'The cone in front of each of the dead is what it can see. Crouch or lie down to be harder to spot: the button under SWAP changes how you stand.',
  },
  {
    id: 'hunted',
    when: (g) => Gm.zEnts(g).some((z) => z.st !== ST.DOWN && z.zst === 'hunting'),
    txt: 'One has noticed you. Break its line of sight, or fight. SWAP changes weapon. The silenced rifle is the quiet one: a head shot kills, and two to the body.',
  },
  {
    id: 'hide',
    when: (g) => A.uinfo && /HIDE|GET UNDER|PUT THE BOX ON/.test(A.uinfo.act || '') && !g.s.hide,
    txt: 'You can hide in bins, dumpsters, wardrobes and crates: press USE beside one. You also carry a folded box. With nothing else in reach, USE puts it over you. Keep still under it.',
  },
  {
    id: 'bleed',
    when: (g) => Gm.healInfo(g) != null,
    done: (g) => Gm.healInfo(g) == null,
    txt: 'You are hurt. Press the red button to treat it. The bar at the top is your life.',
  },
  {
    id: 'make',
    when: (g) => !!document.querySelector('#who .mk .nb'),
    txt: 'You have what you need to make something. Tap MAKE on the left for bandages, traps and petrol bombs.',
  },
  {
    id: 'wander',
    when: (g) => (g.s.steps | 0) > 120 * 60,
    txt: 'More of the dead wander in from the road as time goes on. The longer you stay, the more there are.',
  },
  {
    id: 'full',
    when: (g) => {
      const e = Gm.jeepOf(g);
      return e && e.fuel >= Gm.JEEP.need;
    },
    txt: 'The tank has enough. Get in and drive out through the gate in the north wall.',
  },
];
const TIPK = 'theyard.tips';
function tipStore() {
  try {
    return JSON.parse(localStorage.getItem(TIPK) || '{}') || {};
  } catch (e) {
    return A.tipMem || (A.tipMem = {});
  }
}
function tipSave(m) {
  A.tipMem = m;
  try {
    localStorage.setItem(TIPK, JSON.stringify(m));
  } catch (e) {}
}
function tipsReset() {
  tipSave({});
  A.tipCur = null;
}
function tipHide(seen) {
  const el = $('tip');
  if (el) el.style.display = 'none';
  if (A.tipCur && seen) {
    const m = tipStore();
    m[A.tipCur.id] = 1;
    tipSave(m);
  }
  A.tipCur = null;
  A.tipGap = performance.now() + 2500;
}
// called with the top line, four times a second
function tipTick(g) {
  const s = g.s,
    el = $('tip');
  if (!el) return;
  const o = Gm.op(g);
  if (o) {
    const x = g.w.F[o.b * G.core.S],
      z = g.w.F[o.b * G.core.S + 2];
    if (A.tipAt) A.tipMoved = (A.tipMoved || 0) + Math.hypot(x - A.tipAt[0], z - A.tipAt[1]);
    A.tipAt = [x, z];
  }
  const m = tipStore();
  if (!s.yard || s.live !== 2 || s.over || A.replay || A.modal || A.intro || m.off) {
    if (el.style.display !== 'none') el.style.display = 'none';
    return;
  }
  const now = performance.now();
  if (A.tipCur) {
    const T = A.tipCur;
    if ((T.done && T.done(g)) || now > A.tipEnd) tipHide(true);
    else if (el.style.display === 'none') el.style.display = 'block';
    return;
  }
  if (A.tipGap && now < A.tipGap) return;
  const T = TIPS.find((t) => !m[t.id] && t.when(g));
  if (!T) return;
  A.tipCur = T;
  A.tipEnd = now + Math.max(9000, T.txt.length * 110);
  el.innerHTML =
    '<p>' + T.txt + '</p><div><button data-t="ok">OK</button><button data-t="off">No more tips</button></div>';
  el.style.display = 'block';
  el.querySelector('[data-t=ok]').onpointerdown = (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    tipHide(true);
  };
  el.querySelector('[data-t=off]').onpointerdown = (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    const mm = tipStore();
    mm.off = 1;
    tipSave(mm);
    tipHide(false);
  };
}
