// app.js, part: the town on the page: its save, the map he picks where to go from, the card at the start of each visit, and what happens when he leaves a place or dies. The parts are joined in the order src/sources.json lists and share one scope.
// (version 176) THE TOWN'S SAVE (localStorage yard.town): the town as rolled (town.js), which places are done, where he is, what he carries between
// places and what the Yard's shelves hold. The visit itself is saved as any game is (silentthaw.save: its seed, its inputs and the opts it was started
// with). Between visits, with the map open, there is no visit: the town's save says so (T.map) and a refresh opens the map again.
const TOWNK = 'yard.town';
function townLoad() {
  try {
    const T = JSON.parse(localStorage.getItem(TOWNK) || 'null');
    return T && T.v === 1 && T.places ? T : null;
  } catch (e) {
    return null;
  }
}
function townStore(T) {
  try {
    if (T) localStorage.setItem(TOWNK, JSON.stringify(T));
    else localStorage.removeItem(TOWNK);
  } catch (e) {
    /* no storage */
  }
}
// a new town: rolled from a fresh seed, he starts at the Yard with the kit a game gives him, a little petrol in the jeep and a can's worth on the shelves
function townNew() {
  const T = Gm.townRoll(freshSeed());
  T.carry = { fuel: Gm.TOWN.fuel0 };
  T.shelves = [[{ k: 'mat', m: 'petrol', n: Gm.TOWN.petrol0 }]];
  T.log = ['A new town. You start at the Yard.'];
  townStore(T);
  townVisit(T, 0);
}
// the seed of a visit: from the town's and how many visits there have been, so each trip somewhere is a fresh place
function townVisitSeed(T) {
  let h = (Math.imul(T.seed | 0, 0x9e3779b1) ^ Math.imul((T.visits | 0) + 1, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h % 900000) + 100000;
}
// going somewhere: a new game made of that place, with what he carries
function townVisit(T, i) {
  const P = T.places[i],
    m = Gm.townMission(T, i);
  T.at = i;
  T.visits = (T.visits | 0) + 1;
  T.map = 0;
  const opts = {
    town: {
      k: P.k,
      at: i,
      homeL: Gm.townCost(T, i, 0),
      carry: T.carry || null,
      shelves: P.k === 'yard' ? T.shelves || [] : null,
    },
  };
  if (m) opts.mission = m.id;
  townStore(T);
  hideModal();
  try {
    localStorage.removeItem('silentthaw.save');
  } catch (e) {}
  startGame(townVisitSeed(T), [], true, null, opts);
}
// on boot, with no visit under way: a town whose map was open opens it again
function townBoot() {
  const T = townLoad();
  if (!T) return false;
  loadCard(null);
  if (T.map) townMap(T, null);
  else townVisit(T, T.at | 0); /* the visit's own save is gone: he goes back to where he was, a fresh visit there */
  return true;
}
// words for a mission's parts, whatever shape the missions' table gives them in
const TWISTW = {
  dry: 'the jeep comes in on its last drops',
  more: 'more of the dead than usual',
  parked: 'no drive in: the jeep is parked at the south end',
  bell: 'a bell in the barn calls the dead to it',
  unaware: 'the dead have not noticed you yet',
  bitten: 'you arrive bitten',
  onlyChem: "the only medicine is in the chemist's",
};
function townWords(x) {
  if (x == null) return '';
  if (Array.isArray(x))
    return (
      x
        .map((k) => TWISTW[k] || k)
        .join('; ')
        .replace(/^./, (c) => c.toUpperCase()) + (x.length ? '.' : '')
    );
  if (typeof x === 'string') return x;
  if (typeof x === 'number') return String(x);
  return x.text || x.name || x.nm || x.id || '';
}
function townReward(r) {
  if (!r) return '';
  if (typeof r === 'string') return r;
  if (r.text) return r.text;
  const out = [];
  if (r.petrol) out.push(r.petrol + ' litres of petrol');
  if (r.med) out.push(r.med + ' doses of medicine');
  if (r.food) out.push(r.food + ' food');
  if (r.kit) out.push('the ' + r.kit + "'s kit, brought home");
  if (r.opens) out.push('the way to ' + (Gm.PLACEN[r.opens] || r.opens).toLowerCase() + ' opens');
  return out.join(', ');
}
function townCss() {
  if ($('towncss')) return;
  const st = document.createElement('style');
  st.id = 'towncss';
  st.textContent =
    '.tmap h1{margin-bottom:2px}.tmap .tstat{color:var(--dim);font-size:13px;margin:0 0 10px}.tmap .trd{position:relative;margin:6px 0 4px;padding-left:22px}' +
    '.tmap .trd:before{content:"";position:absolute;left:8px;top:10px;bottom:10px;width:4px;border-radius:2px;background:#3a4148}' +
    '.tmap button.tpl{position:relative;display:block;width:100%;margin:5px 0;padding:7px 10px;border-radius:10px;border:1px solid var(--line);background:#132232;color:var(--ink);text-align:left;font-size:15px;min-height:46px}' +
    '.tmap button.tpl:before{content:"";position:absolute;left:-19px;top:50%;margin-top:-6px;width:12px;height:12px;border-radius:50%;background:#55606a;border:2px solid #0c141d}' +
    '.tmap button.tpl.here:before{background:var(--acc)}.tmap button.tpl.done:before{background:#6fae6a}.tmap button.tpl.shut{opacity:.55}' +
    '.tmap button.tpl.sel{border-color:var(--acc)}.tmap .tnm{font-weight:700}.tmap .tms{display:block;font-size:13px;color:var(--dim);margin-top:2px}' +
    '.tmap .tr{float:right;font-size:12px;color:var(--dim);margin-left:8px;text-align:right}.tmap .tdet{border-top:1px solid var(--line);margin-top:8px;padding-top:8px;font-size:14px}' +
    '.tmap .tdet p{margin:4px 0}.tmap .tdet b{color:var(--acc)}.tmap .tnote{color:var(--warn);font-size:13px;margin:6px 0}';
  document.head.appendChild(st);
}
// THE MAP: the town's places along its road, north at the top, the Yard at the bottom. Tap a place to see what is asked there, then drive there.
// From is where he is (the place he has just driven out of); with view set it only shows the town (from the menu) and goes nowhere.
function townMap(T, note, view) {
  townCss();
  A.townSel = A.townSel != null && A.townSel !== T.at ? A.townSel : null;
  const fuel = (T.carry && T.carry.fuel) || 0,
    rows = T.places
      .map((P, i) => {
        const m = Gm.townMission(T, i),
          can = Gm.townCan(T, T.at, i, fuel),
          here = i === T.at,
          blk = Gm.townBlock(T, i) >= 0,
          cls = [
            'tpl',
            here ? 'here' : '',
            P.done ? 'done' : '',
            !here && !can.ok ? 'shut' : '',
            A.townSel === i ? 'sel' : '',
          ]
            .join(' ')
            .trim(),
          right = here
            ? 'you are here'
            : !Gm.townBuilt(P.k)
              ? 'not built yet'
              : blk
                ? 'past the road'
                : (can.cost || Gm.townCost(T, T.at, i)).toFixed(1) + ' L',
          sub = m
            ? m.name || m.nm || m.id
            : P.done
              ? 'Done'
              : P.k === 'yard'
                ? 'Home: your shelves'
                : 'Nothing asked here: look around';
        return (
          '<button class="' +
          cls +
          '" data-i="' +
          i +
          '"><span class="tr">' +
          right +
          '</span><span class="tnm">' +
          (Gm.PLACEN[P.k] || P.k) +
          (P.done ? ' ✓' : '') +
          '</span><span class="tms">' +
          sub +
          '</span></button>'
        );
      })
      .reverse()
      .join('');
  let det = '';
  if (A.townSel != null) {
    const i = A.townSel,
      P = T.places[i],
      m = Gm.townMission(T, i),
      can = Gm.townCan(T, T.at, i, fuel);
    det =
      '<div class="tdet"><p>' +
      (Gm.PLACEW[P.k] || '') +
      '</p>' +
      (m
        ? '<p><b>' +
          (m.name || m.nm || m.id) +
          '.</b> ' +
          (m.blurb || townWords(m.goal)) +
          '</p>' +
          (townWords(m.twist) ? '<p>Twist: ' + townWords(m.twist) + '</p>' : '') +
          (townReward(m.reward) ? '<p>Reward: ' + townReward(m.reward) + '</p>' : '')
        : '') +
      (can.ok
        ? '<p>The trip takes ' +
          can.cost.toFixed(1) +
          ' litres; getting home from there takes ' +
          can.home.toFixed(1) +
          '.</p>'
        : '<p class="tnote">' + can.why + '</p>') +
      (view ? '' : '<button class="big" id="tgo"' + (can.ok ? '' : ' disabled') + '>Drive there</button>') +
      '</div>';
  }
  const o = T.carry && T.carry.body,
    stat =
      'Petrol in the tank: ' +
      fuel.toFixed(1) +
      ' L' +
      (o
        ? ' · blood ' +
          o.blood.toFixed(1) +
          ' of 5 L' +
          (o.sickT != null ? ' · bitten: ' + Math.ceil(o.sickT) + ' s to turn' : '')
        : '');
  // what rides in the trunk, in a few words
  const tr = (T.carry && T.carry.trunk) || [],
    pet = tr.reduce((a, it) => a + (it.k === 'mat' && it.m === 'petrol' ? it.n : 0), 0),
    med = tr.reduce((a, it) => a + (it.k === 'med' ? it.n : 0), 0),
    food = tr.reduce((a, it) => a + (it.k === 'food' ? it.n : 0), 0),
    trw = [pet ? pet + ' L of petrol' : '', med ? med + ' medicine' : '', food ? food + ' food' : '']
      .filter(Boolean)
      .join(', ');
  const m = modal(
    '<div class="tmap"><h1>THE TOWN</h1><p class="tstat">' +
      stat +
      (trw ? '<br>In the trunk: ' + trw : '') +
      '</p>' +
      (note ? '<p class="tnote">' + note + '</p>' : '') +
      '<p class="sub">North is at the top. Tap a place.</p><div class="trd">' +
      rows +
      '</div>' +
      det +
      (view ? '<button class="opt" id="tx">Close</button>' : '') +
      '</div>',
  );
  m.querySelector('.card').classList.add('tmapc');
  m.querySelectorAll('button.tpl').forEach((b) => {
    b.onclick = () => {
      const i = +b.dataset.i;
      A.townSel = i === T.at ? null : i;
      townMap(T, note, view);
    };
  });
  const dt = m.querySelector('.tdet');
  if (dt && dt.scrollIntoView)
    dt.scrollIntoView({
      block: 'end',
    }); /* on a phone the list fills the card: the picked place's card and its button are brought into view */
  if (m.querySelector('#tgo'))
    m.querySelector('#tgo').onclick = () => {
      const i = A.townSel,
        can = Gm.townCan(T, T.at, i, fuel);
      if (!can.ok) return;
      T.carry.fuel = Math.max(0, fuel - can.cost);
      A.townSel = null;
      T.log.push('Drove to ' + (Gm.PLACEN[T.places[i].k] || '').toLowerCase() + '.');
      townVisit(T, i);
    };
  if (m.querySelector('#tx')) m.querySelector('#tx').onclick = hideModal;
}
// THE END OF A VISIT: out by the road (the map opens, with what he did paid for) or dead (the town is lost, and a new one begins at the Yard)
function townOver() {
  const g = A.g,
    s = g.s,
    ov = s.over,
    T = townLoad();
  if (!T) return false;
  if (!ov.left) {
    T.deaths = (T.deaths | 0) + 1;
    const done = T.places.filter((P) => P.done).length;
    townStore(null);
    try {
      localStorage.removeItem('silentthaw.save');
    } catch (e) {}
    const m = modal(
      '<h1>THE TOWN IS LOST</h1><p>' +
        (ov.reason || 'He is dead.') +
        '</p><p>' +
        T.visits +
        (T.visits === 1 ? ' trip' : ' trips') +
        ', ' +
        done +
        ' of ' +
        T.places.length +
        ' places done. Everything resets: a new town is made and you start again at the Yard.</p><button class="big" id="tnew">Start a new town</button>',
    );
    m.querySelector('#tnew').onclick = () => {
      hideModal();
      townNew();
    };
    return true;
  }
  // out by the road: what he carries goes on with him, the shelves keep what is on them, a mission done pays
  T.carry = Gm.carryTake(g);
  if (s.town.home) T.shelves = Gm.homeShelves(g);
  let note = 'Out by the ' + ov.left + ' end of the road.';
  const P = T.places[T.at],
    m = Gm.townMission(T, T.at);
  if (m && s.goal && s.goal.done) {
    P.done = 1;
    const r = m.reward || {};
    T.carry.trunk = T.carry.trunk || [];
    if (r.petrol) T.carry.trunk.push({ k: 'mat', m: 'petrol', n: r.petrol });
    if (r.med) T.carry.trunk.push({ k: 'med', n: r.med });
    if (r.food) T.carry.trunk.push({ k: 'food', n: r.food });
    note =
      (m.name || m.nm || m.id) +
      ' done.' +
      (townReward(r)
        ? ' ' + townReward(r).replace(/^./, (c) => c.toUpperCase()) + (r.opens ? '.' : ', in the trunk.')
        : '');
    T.log.push(note);
  } else if (m) note += ' ' + (m.name || m.nm || m.id) + ' is not done; it is still there to do.';
  T.map = 1;
  townStore(T);
  try {
    localStorage.removeItem('silentthaw.save');
  } catch (e) {}
  townMap(T, note);
  return true;
}
// THE CARD AT THE START OF A VISIT: where he is, what is asked here, what he has with him
function townBriefCard() {
  const g = A.g,
    s = g.s,
    T = townLoad(),
    k = s.town.k,
    m = T ? Gm.townMission(T, s.town.at) : null,
    e = Gm.jeepOf(g),
    o = Gm.op(g);
  let body = '<p>' + (Gm.PLACEW[k] || '') + '</p>';
  if (m)
    body +=
      '<p><b>' +
      (m.name || m.nm || m.id) +
      '.</b> ' +
      (m.blurb || townWords(m.goal)) +
      '</p>' +
      (townWords(m.twist) ? '<p>Twist: ' + townWords(m.twist) + '</p>' : '') +
      (townReward(m.reward) ? '<p>Reward: ' + townReward(m.reward) + '</p>' : '');
  else if (!s.town.home) body += '<p>Nothing is asked of you here. Look around, take what you can use, and go.</p>';
  if (!s.town.home)
    body +=
      '<p>Leave by driving out either end of the road. Keep ' +
      s.town.homeL.toFixed(1) +
      ' litres in the tank to get home.</p>';
  else body += '<p>Leave what you want to keep on the shelves. To go out, drive out by the road and the map opens.</p>';
  body +=
    '<p class="sub">In the tank: ' +
    (e ? e.fuel.toFixed(1) : '0') +
    ' L' +
    (o && o.blood != null ? ' · blood ' + o.blood.toFixed(1) + ' of 5 L' : '') +
    (o && o.sickT != null ? ' · bitten: ' + Math.ceil(o.sickT) + ' s to turn' : '') +
    '</p>';
  const md = modal(
    '<h1>' +
      (Gm.PLACEN[k] || 'THE TOWN').toUpperCase() +
      '</h1>' +
      body +
      '<button class="big" id="go">Begin</button><button class="opt" id="tmv">The town map</button><button class="opt" id="hp">How to play</button>',
  );
  md.querySelector('#go').onclick = () => {
    const fr = s0intro();
    hideModal();
    au();
    if (A.g.s.log.length === 0 && !A.g.s.live) {
      doCmd(['l', 2]);
      refreshHUD();
      if (fr && !startArrive()) startIntro();
    }
  };
  md.querySelector('#tmv').onclick = () => {
    if (!T) return;
    townMap(T, null, true);
    $('modal').querySelector('#tx').onclick = townBriefCard;
  };
  md.querySelector('#hp').onclick = showHelp;
}
// THE GOAL LINE in the town: at home, how to go out; elsewhere what is asked here, then the petrol for the trip home, then the way out
function townGoal(g, short) {
  const s = g.s,
    e = Gm.jeepOf(g),
    need = Gm.jeepNeed(g),
    fuel = e ? e.fuel : 0;
  if (s.town.home) return short ? 'Home · drive out to go' : 'Home. Drive out by the road to go somewhere.';
  if (s.goal && !s.goal.done && s.goal.text) return s.goal.text;
  if (fuel + 1e-9 < need)
    return short
      ? 'Petrol home: ' + fuel.toFixed(1) + ' of ' + need.toFixed(1) + ' L'
      : 'Petrol for the trip home: ' + fuel.toFixed(1) + ' of ' + need.toFixed(1) + ' litres in the tank.';
  return short
    ? 'Drive out by the road'
    : (s.goal && s.goal.done ? 'Done here. ' : '') + 'Drive out by either end of the road.';
}
