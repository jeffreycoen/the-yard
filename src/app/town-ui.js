// app.js, part: the town on the page: its save, the map he picks where to go from, the card at the start of each visit, and what happens when he leaves a place or dies. The parts are joined in the order src/sources.json lists and share one scope.
// (version 187) THE WHOLE TOWN IS ONE GAME (game/sectors.js): every place built into one world at the start, and he walks or drives from one into the next.
// THE TOWN'S SAVE (localStorage yard.town) holds the town as rolled (town.js): that there is one, and its seed. The game itself is saved as any game is
// (silentthaw.save: its seed, its inputs and the opts it was started with), and holds everything else, since nothing is made again while the town lasts.
const TOWNK = 'yard.town';
function townLoad() {
  try {
    const T = JSON.parse(localStorage.getItem(TOWNK) || 'null');
    return T && T.v === 3 && T.places && T.cols ? T : null; /* a town saved before version 188 was a row of places or a set of separate trips: it is let go */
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
// what a town's one game is started with
function townOpts(T) {
  return {
    town: {
      kinds: T.places.map((P) => P.k),
      cols: T.cols,
      places: T.places,
      rx: T.rx,
      carry: { fuel: Gm.TOWN.fuel0 },
      shelves: [[{ k: 'mat', m: 'petrol', n: Gm.TOWN.petrol0 }]],
    },
  };
}
// a new town: rolled from a fresh seed. He starts at the Yard with the kit a game gives him, a little petrol in the jeep and a can's worth on the shelves
function townNew() {
  const T = Gm.townRoll(freshSeed());
  townStore(T);
  townStart(T);
}
function townStart(T) {
  hideModal();
  try {
    localStorage.removeItem('silentthaw.save');
  } catch (e) {}
  const el = $('load');
  if (el) {
    el.style.display = 'flex';
    el.dataset.k = 'town';
    el.querySelector('.card').innerHTML =
      '<h1>THE YARD</h1><p>Building the town: ' + T.places.length + ' places in a square. This takes a few seconds, once.</p>';
  }
  /* the card is on the screen before the building begins */
  setTimeout(() => {
    try {
      startGame(T.seed, [], true, null, townOpts(T));
      loadCard(null);
    } catch (e) {
      loadFail('The town could not be built: ' + (e && e.message), false);
      throw e;
    }
  }, 60);
}
// on boot, with no game saved: a town under way begins again from its start (the same town)
function townBoot() {
  const T = townLoad();
  if (!T) return false;
  townStart(T);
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
// THE MAP (version 188): the town's nine places in their square, north at the top, home in the middle of the bottom row. It only shows: he goes on foot or
// in the jeep. Tap a place to read what is asked there.
function townMap(T, note) {
  townCss();
  if (!$('towncss2')) {
    const st = document.createElement('style');
    st.id = 'towncss2';
    st.textContent =
      '.tmap .tgr{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin:8px 0}' +
      '.tmap button.tsq{display:block;min-height:74px;padding:6px 5px;border-radius:10px;border:1px solid var(--line);background:#132232;color:var(--ink);text-align:left;font-size:13px;line-height:1.2;overflow:hidden}' +
      '.tmap button.tsq.here{border-color:var(--acc);background:#1b3147}.tmap button.tsq.done{border-color:#6fae6a}.tmap button.tsq.open{opacity:.6}' +
      '.tmap button.tsq.sel{outline:2px solid var(--acc)}.tmap button.tsq b{display:block;font-size:13px}.tmap button.tsq span{display:block;font-size:11px;color:var(--dim);margin-top:3px}';
    document.head.appendChild(st);
  }
  const g = A.g,
    s = g && g.s,
    at = s && s.town ? s.town.at : T.at || 0,
    cN = T.cols || 1,
    rN = Math.ceil(T.places.length / cN),
    done = (i) => !!(s && s.secs && s.secs[i] && s.secs[i].paid),
    cell = (P, i) => {
      const m = Gm.townMission(T, i),
        here = i === at,
        cls = ['tsq', here ? 'here' : '', done(i) ? 'done' : '', P.k === 'open' ? 'open' : '', A.townSel === i ? 'sel' : ''].filter(Boolean).join(' '),
        sub = here ? 'you are here' : m ? (m.name || m.id) + (done(i) ? ': done' : '') : P.k === 'yard' ? 'home' : '';
      return '<button class="' + cls + '" data-i="' + i + '"><b>' + (Gm.PLACEN[P.k] || P.k) + (done(i) ? ' ✓' : '') + '</b><span>' + sub + '</span></button>';
    };
  let rows = '';
  for (let r = rN - 1; r >= 0; r--) for (let c = 0; c < cN; c++) rows += cell(T.places[r * cN + c], r * cN + c);
  let det = '';
  if (A.townSel != null) {
    const i = A.townSel,
      P = T.places[i],
      m = Gm.townMission(T, i),
      dc = (i % cN) - (at % cN),
      dr = ((i / cN) | 0) - ((at / cN) | 0),
      way = [dr ? Math.abs(dr) + (dr > 0 ? ' north' : ' south') : '', dc ? Math.abs(dc) + (dc > 0 ? ' east' : ' west') : ''].filter(Boolean).join(', ');
    det =
      '<div class="tdet"><p>' +
      (Gm.PLACEW[P.k] || '') +
      (way ? ' From where you are: ' + way + '.' : '') +
      '</p>' +
      (m
        ? '<p><b>' +
          (m.name || m.id) +
          '.</b> ' +
          (m.blurb || townWords(m.goal)) +
          '</p>' +
          (townReward(m.reward) ? '<p>Reward: ' + townReward(m.reward) + '</p>' : '')
        : '') +
      '</div>';
  }
  const e = g ? Gm.jeepOf(g) : null,
    m = modal(
      '<div class="tmap"><h1>THE TOWN</h1><p class="tstat">Nine places in a square, all one map. The road runs south to north through each; gaps in the side walls lead east and west.' +
        (e ? '<br>Petrol in the tank: ' + e.fuel.toFixed(1) + ' L' : '') +
        '</p>' +
        (note ? '<p class="tnote">' + note + '</p>' : '') +
        '<p class="sub">North is at the top. Tap a place to read about it.</p><div class="tgr">' +
        rows +
        '</div>' +
        det +
        '<button class="opt" id="tx">Close</button></div>',
    );
  m.querySelector('.card').classList.add('tmapc');
  m.querySelectorAll('button.tsq').forEach((b) => {
    b.onclick = () => {
      const i = +b.dataset.i;
      A.townSel = A.townSel === i ? null : i;
      const back = $('modal').querySelector('#tx').onclick;
      townMap(T, note);
      $('modal').querySelector('#tx').onclick = back;
    };
  });
  const dt = m.querySelector('.tdet');
  if (dt && dt.scrollIntoView) dt.scrollIntoView({ block: 'end' });
  m.querySelector('#tx').onclick = hideModal;
}
// THE END: dead. The town is lost, and a new one begins at the Yard
function townOver() {
  const g = A.g,
    s = g.s,
    ov = s.over,
    T = townLoad();
  if (!T || !ov) return false;
  const n = (s.secs || []).filter((q) => q.mis).length,
    done = (s.secs || []).filter((q) => q.paid).length;
  townStore(null);
  try {
    localStorage.removeItem('silentthaw.save');
  } catch (e) {}
  const m = modal(
    '<h1>THE TOWN IS LOST</h1><p>' +
      (ov.reason || 'He is dead.') +
      '</p><p>' +
      done +
      ' of ' +
      n +
      ' missions done. Everything resets: a new town is made and you start again at the Yard.</p><button class="big" id="tnew">Start a new town</button>',
  );
  m.querySelector('#tnew').onclick = () => {
    hideModal();
    townNew();
  };
  return true;
}
// THE CARD AT THE START: the town, and how it is played
function townBriefCard() {
  const g = A.g,
    s = g.s,
    T = townLoad(),
    e = Gm.jeepOf(g),
    names = (T ? T.places : []).filter((P) => P.k !== 'yard' && P.k !== 'open').map((P) => (Gm.PLACEN[P.k] || P.k).toLowerCase());
  const body =
    '<p>' +
    (Gm.PLACEW.yard || '') +
    '</p><p>The town is nine places in a square, and home is the middle of its south side. Round you: ' +
    names.join(', ') +
    ', and open ground between. It is all one map. The road runs north out of each place into the next, and a gap in a side wall leads east or west; nothing is loaded and nothing is made again. What you break stays broken and who you kill stays dead.</p>' +
    '<p>Each place asks one thing of you, in any order. The place north of home is barricaded and thick with the dead: the jeep cannot pass it until it is cleared, though you can on foot.</p>' +
    '<p>If you die the town is lost and a new one is made.</p>' +
    '<p class="sub">In the tank: ' +
    (e ? e.fuel.toFixed(1) : '0') +
    ' L. A can of petrol is on the first shelf.</p>';
  const md = modal(
    '<h1>THE YARD</h1>' +
      body +
      '<button class="big" id="go">Begin</button><button class="opt" id="tmv">The town map</button><button class="opt" id="hp">How to play</button>',
  );
  md.querySelector('#go').onclick = () => {
    hideModal();
    au();
    if (A.g.s.log.length === 0 && !A.g.s.live) {
      doCmd(['l', 2]);
      refreshHUD();
    }
  };
  md.querySelector('#tmv').onclick = () => {
    if (!T) return;
    townMap(T, null);
    $('modal').querySelector('#tx').onclick = townBriefCard;
  };
  md.querySelector('#hp').onclick = showHelp;
}
// THE GOAL LINE in the town: what is asked where he stands, or where the town is from home
function townGoal(g, short) {
  const s = g.s,
    Sc = s.secs && s.secs[s.sec];
  if (s.goal && !s.goal.done && s.goal.text) return s.goal.text;
  if (s.town.home) return short ? 'Home · the town is all round' : 'Home. The town lies north, east and west.';
  if (Sc && Sc.paid) return short ? 'Done here' : 'Done here.';
  return short ? (Gm.PLACEN[s.town.k] || 'The town') : (Gm.PLACEN[s.town.k] || 'The town') + '. Nothing is asked of you here.';
}
