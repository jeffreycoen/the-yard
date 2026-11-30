// app.js, part: the card that says what USE would do, and the making, traps and notes screens. The parts are joined in the order src/sources.json lists and share one scope.
// ---- pictures for materials, books, the new tools and traps (64 x 64, same paint as the others) ----
Object.assign(ICO, {
  m_cloth:
    '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-cloth)" d="M8 22Q20 12 34 18Q46 23 56 16L58 42Q46 50 33 44Q20 39 10 48Z"/><path fill="#cfc6b0" d="M10 48Q20 39 33 44Q46 50 58 42L55 52Q44 58 32 52Q21 48 13 56Z"/></g><path d="M14 28Q24 22 34 26Q44 30 52 25M13 36Q23 30 33 34Q44 38 54 33" fill="none" stroke="#a89c80" stroke-width="1"/>',
  m_tape:
    '<g stroke="#0a0c0e" stroke-width="1.3"><ellipse cx="30" cy="34" rx="21" ry="20" fill="url(#st-steel)"/><ellipse cx="30" cy="34" rx="9" ry="8.5" fill="#161b20"/><path fill="url(#st-steel)" d="M46 20L60 24L58 33L48 30Z"/></g><ellipse cx="30" cy="34" rx="15" ry="14" fill="none" stroke="#fff" stroke-opacity=".25"/>',
  m_wire:
    '<g fill="none" stroke-linecap="round"><ellipse cx="32" cy="34" rx="20" ry="18" stroke="#0a0c0e" stroke-width="7"/><ellipse cx="32" cy="34" rx="20" ry="18" stroke="url(#st-steel)" stroke-width="4"/><ellipse cx="32" cy="34" rx="14" ry="12" stroke="#0a0c0e" stroke-width="5"/><ellipse cx="32" cy="34" rx="14" ry="12" stroke="url(#st-steel)" stroke-width="2.5"/><path d="M50 26L60 12" stroke="#0a0c0e" stroke-width="4"/><path d="M50 26L60 12" stroke="#c3ccd3" stroke-width="2"/></g>',
  m_nails:
    '<g stroke="#0a0c0e" stroke-width="1.2" stroke-linejoin="round" fill="url(#st-steel)"><path d="M12 12H24V16H20L19 54L17 54L16 16H12Z"/><path d="M27 18H39V22H35L34 58L32 58L31 22H27Z"/><path d="M42 10H54V14H50L49 52L47 52L46 14H42Z"/></g>',
  m_plank:
    '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-wood)" d="M6 40L46 10L58 20L18 52Z"/><path fill="#5a3920" d="M18 52L58 20V26L18 58Z"/></g><path d="M14 40L48 15M20 44L52 20" stroke="#000" stroke-opacity=".25"/>',
  m_cans:
    '<g stroke="#0a0c0e" stroke-width="1.3"><path fill="url(#st-tin)" d="M8 22V52Q19 57 30 52V22Z"/><ellipse cx="19" cy="22" rx="11" ry="4" fill="url(#st-tin)"/><path fill="url(#st-tin)" d="M34 14V44Q45 49 56 44V14Z"/><ellipse cx="45" cy="14" rx="11" ry="4" fill="#3a4148"/></g><path d="M11 30Q19 34 27 30M37 24Q45 28 53 24" fill="none" stroke="#7b848b"/>',
  m_cord:
    '<g fill="none" stroke-linecap="round"><path d="M14 18Q32 8 50 18Q58 30 50 44Q32 56 14 44Q6 30 14 18" stroke="#0a0c0e" stroke-width="8"/><path d="M14 18Q32 8 50 18Q58 30 50 44Q32 56 14 44Q6 30 14 18" stroke="url(#st-wood)" stroke-width="5"/><path d="M22 26Q32 20 42 26Q46 32 42 38Q32 44 22 38Q18 32 22 26" stroke="#0a0c0e" stroke-width="6"/><path d="M22 26Q32 20 42 26Q46 32 42 38Q32 44 22 38Q18 32 22 26" stroke="#b67b46" stroke-width="3.5"/></g>',
  m_spirits:
    '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="#cfe3ea" fill-opacity=".5" d="M26 6H38V20L46 28V56Q46 59 43 59H21Q18 59 18 56V28L26 20Z"/><rect fill="url(#st-steel)" x="25" y="3" width="14" height="5" rx="1"/><rect fill="url(#st-cloth)" x="18.7" y="34" width="26.6" height="14"/></g><path d="M27 41h10M32 36v10" stroke="#c33a2e" stroke-width="2.4"/>',
  m_scrap:
    '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-dark)" d="M6 44L22 20L40 30L30 52Z"/><path fill="url(#st-steel)" d="M28 18L52 10L58 34L40 40Z"/><path fill="url(#st-brick)" d="M30 44L54 40L50 56L28 58Z"/></g>',
  book: '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-red)" d="M12 10H46Q52 10 52 16V56H18Q12 56 12 50Z"/><path fill="url(#st-paper)" d="M16 50H52V56H18Q15 56 16 50Z"/></g><path d="M20 20H44M20 27H44M20 34H36" stroke="#f1ead4" stroke-opacity=".8" stroke-width="2"/>',
  hammer:
    '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-wood)" d="M8 56L13 60L40 26L35 22Z"/><path fill="url(#st-steel)" d="M26 16L40 6L58 22L52 30L44 22L36 28Z"/></g>',
  pliers:
    '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-red)" d="M10 58L28 34L33 38L16 61Z"/><path fill="url(#st-red)" d="M54 58L36 34L31 38L48 61Z"/><path fill="url(#st-steel)" d="M26 36L24 10L30 6L33 30Z"/><path fill="url(#st-steel)" d="M38 36L40 10L34 6L31 30Z"/><circle cx="32" cy="35" r="3.5" fill="url(#st-dark)"/></g>',
  t_wire:
    '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round" fill="url(#st-wood)"><path d="M8 22H16L14 54L12 58L10 54Z"/><path d="M48 22H56L54 54L52 58L50 54Z"/></g><path d="M12 30H52" stroke="#0a0c0e" stroke-width="3.5"/><path d="M12 30H52" stroke="#c3ccd3" stroke-width="1.6"/>',
  t_spikes:
    '<g stroke="#0a0c0e" stroke-width="1.2" stroke-linejoin="round"><path fill="url(#st-wood)" d="M4 44H60V54H4Z"/><g fill="url(#st-steel)"><path d="M10 44L12 20L14 44Z"/><path d="M22 44L24 16L26 44Z"/><path d="M34 44L36 20L38 44Z"/><path d="M46 44L48 16L50 44Z"/></g></g>',
  t_rattle:
    '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-wood)" d="M28 6H36L34 58H30Z"/><path fill="url(#st-wood)" d="M10 10H54V16H10Z"/><path fill="url(#st-tin)" d="M10 28H22V46H10Z"/><path fill="url(#st-tin)" d="M42 32H54V50H42Z"/></g><path d="M16 16V28M48 16V32" stroke="#d9c79a" stroke-width="1.4"/>',
});
ICO.t_cordwire = ICO.t_wire;
// ---- THE USE CARD: what is in reach, what USE does to it, the tool and the skill behind it, the chance, how far it is heard. It sits above the left stick,
// clear of the middle of the screen, and is hidden with the sticks when a screen is open. Work in hand shows there as a bar.
function useCard() {
  const el = $('ucard');
  if (!el) return;
  const g = A.g,
    s = g.s;
  if (s.live !== 2 || s.over || A.replay || A.modal || A.focus || A.intro) {
    if (el.style.display !== 'none') el.style.display = 'none';
    A.uinfo = null;
    return;
  }
  const u = Gm.useInfo(g);
  A.uinfo = u;
  const key = u ? JSON.stringify(u) + (u.busy ? '' : '') : '';
  if (key === A.ukey) return;
  A.ukey = key;
  A.uiKey = '';
  refreshHUD(); /* the USE button's own label follows the card */
  if (!u) {
    el.style.display = 'none';
    $('tuse').classList.remove('hot');
    return;
  }
  let h;
  if (u.busy)
    h =
      '<b>' +
      u.name.toUpperCase() +
      '</b><div class="ub"><i style="width:' +
      Math.round(u.frac * 100) +
      '%"></i></div><span>' +
      u.left +
      ' s left · move to stop</span>';
  else
    h =
      '<em>' +
      u.name.toUpperCase() +
      '</em><b class="' +
      (u.verb == null ? 'no' : u.p != null && u.p < 50 ? 'mid' : 'ok') +
      '">' +
      u.act +
      (u.p != null ? ' · ' + u.p + '%' : '') +
      '</b>' +
      (u.why ? '<span class="no">' + u.why + '</span>' : '') +
      '<span' +
      (u.lack ? ' class="no"' : '') +
      '>' +
      u.tool +
      (u.skill ? ' · ' + u.skill : '') +
      '</span><span>' +
      u.note +
      ' · heard ' +
      u.noise +
      ' m' +
      (u.study ? ' · can be cut open' : '') +
      '</span>';
  el.innerHTML = h;
  el.style.display = 'block';
  $('tuse').classList.toggle('hot', !u.busy && u.verb != null);
}
// ---- THE MAKE AND NOTES SCREENS ----
function kitTabs(on) {
  return (
    '<div class="tabs">' +
    [
      ['kit', 'KIT'],
      ['make', 'MAKE'],
      ['notes', 'NOTES'],
    ]
      .map((t) => '<button data-tab="' + t[0] + '"' + (t[0] === on ? ' class="on"' : '') + '>' + t[1] + '</button>')
      .join('') +
    '</div>'
  );
}
function tabWire(m) {
  m.querySelectorAll('[data-tab]').forEach(
    (b) =>
      (b.onclick = () => {
        A.isel = null;
        if (b.dataset.tab === 'kit') invScreen('kit');
        else if (b.dataset.tab === 'make') makeScreen();
        else notesScreen();
      }),
  );
  const cl = m.querySelector('[data-cl]');
  if (cl)
    cl.onclick = () => {
      hideModal();
      refreshHUD();
    };
}
function startWork(c) {
  // work is done in the yard, with time running: the screen closes and the card by the stick shows it
  hideModal();
  if (!doCmd(c)) showRadio('YOU', 'Cannot start that now.');
  A.ukey = '';
  refreshHUD();
}
function makeScreen() {
  const g = A.g,
    s = g.s,
    o = Gm.op(g),
    K2 = s.kit;
  clearAim();
  chainClear();
  let h = '<div class="inv">' + kitTabs('make');
  const mats = Object.keys(Gm.MATN).filter((m) => K2.mats[m] > 0);
  h +=
    '<div class="mats">' +
    (mats.length
      ? mats.map((m) => '<span>' + svgI('m_' + m) + Gm.MATN[m] + ' <b>' + K2.mats[m] + '</b></span>').join('')
      : '<span class="dim">No materials yet. Search the bench, the pallet, the bin, bags, cars and the dead.</span>') +
    '</div>';
  const traps = Gm.TRAPV.filter((t) => K2.traps[t] > 0);
  if (traps.length) {
    h += '<div class="lab">TRAPS CARRIED · SET JUST AHEAD OF HIM, ACROSS HIS WAY</div>';
    for (const t of traps) {
      const T = Gm.TRAP[t],
        lk = Gm.trapLacks(g, t);
      h +=
        '<div class="rc"><div class="rt">' +
        svgI('t_' + t) +
        '<div><b>' +
        T.n +
        ' × ' +
        K2.traps[t] +
        '</b><i>' +
        T.secs +
        ' s to set' +
        (T.noise ? ' · heard ' + T.noise + ' m' : ' · silent') +
        (T.need ? ' · driven in with a hammer or a brick' : '') +
        (lk.length ? '<br><u>Needs ' + lk.join(', ') + '</u>' : '') +
        '</i></div></div><button data-set="' +
        Gm.TRAPV.indexOf(t) +
        '"' +
        (lk.length ? ' disabled' : '') +
        '>SET</button></div>';
    }
  }
  h += '<div class="lab">WHAT HE CAN MAKE</div>';
  Gm.RCPV.forEach((id, i) => {
    const R = Gm.RCP[id],
      known = s.know.rcp[id];
    if (!known) {
      h +=
        '<div class="rc un"><div class="rt"><div><b>' +
        R.n +
        '</b><i>Not known. Written up in the ' +
        Gm.BOOKN[R.from].toLowerCase() +
        '.</i></div></div></div>';
      return;
    }
    const lk = Gm.craftLacks(g, id),
      need = Object.keys(R.need)
        .map(
          (m) =>
            '<q class="' +
            ((K2.mats[m] | 0) >= R.need[m] ? 'ok' : 'no') +
            '">' +
            R.need[m] +
            ' ' +
            Gm.MATN[m].toLowerCase() +
            '</q>',
        )
        .concat(R.blade ? ['<q class="' + (Gm.hasBlade(s) ? 'ok' : 'no') + '">a blade</q>'] : [])
        .concat(
          R.tool
            ? ['<q class="' + (K2.tools[R.tool] > 0 ? 'ok' : 'no') + '">' + Gm.TOOL[R.tool].n.toLowerCase() + '</q>']
            : [],
        )
        .concat(R.bench ? ['<q class="' + (Gm.benchNear(g) ? 'ok' : 'no') + '">at the workbench</q>'] : []);
    const other = lk.filter((x) => /worn/.test(x));
    h +=
      '<div class="rc"><div class="rt">' +
      svgI(R.trap ? 't_' + R.trap : id === 'fixbar' ? 'crowbar' : id === 'grip' ? 'm_tape' : 'bandage') +
      '<div><b>' +
      R.n +
      '</b><i>' +
      R.txt +
      '<br>' +
      need.join(' ') +
      (other.length ? ' <q class="no">' + other.join(', ') + '</q>' : '') +
      '<br>' +
      Gm.SKW[R.sk] +
      ' ' +
      o.sk[R.sk] +
      ' · ' +
      Gm.craftSecs(o, R) +
      ' s' +
      (R.noise ? ' · heard ' + R.noise + ' m' : ' · quiet') +
      '</i></div></div><button data-mk="' +
      i +
      '"' +
      (lk.length || s.busy ? ' disabled' : '') +
      '>MAKE</button></div>';
  });
  h += '<div class="da"><button data-cl="1" class="cl">CLOSE</button></div></div>';
  const m = modal(h);
  m.firstChild.classList.add('invc');
  tabWire(m);
  m.querySelectorAll('[data-mk]').forEach((b) => (b.onclick = () => startWork(['K', +b.dataset.mk])));
  m.querySelectorAll('[data-set]').forEach((b) => (b.onclick = () => startWork(['R', +b.dataset.set])));
}
function notesScreen() {
  const g = A.g,
    s = g.s,
    K2 = s.kit;
  clearAim();
  chainClear();
  let h = '<div class="inv">' + kitTabs('notes');
  h += '<div class="lab">TO READ · HE STANDS STILL AND TIME RUNS</div>';
  const books = Gm.BOOKV.filter((b) => K2.books[b] > 0);
  if (!books.length)
    h +=
      '<div class="mats"><span class="dim">Nothing to read yet. Manuals and notebooks turn up in bags, vehicles, the bench and on the dead.</span></div>';
  for (const b of books) {
    const B = Gm.BOOK[b],
      done = s.know.read[b];
    h +=
      '<div class="rc"><div class="rt">' +
      svgI('book') +
      '<div><b>' +
      Gm.BOOKN[b] +
      '</b><i>' +
      B.txt +
      '<br>' +
      (done
        ? 'Read.'
        : B.secs +
          ' s to read · teaches ' +
          B.rcp.map((r) => Gm.RCP[r].n.toLowerCase()).join(', ') +
          (B.sk ? ' · ' + Gm.SKW[B.sk[0]] + ' +' + B.sk[1] : '')) +
      '</i></div></div><button data-rd="' +
      Gm.BOOKV.indexOf(b) +
      '"' +
      (done || s.busy ? ' disabled' : '') +
      '>' +
      (done ? 'READ ✓' : 'READ') +
      '</button></div>';
  }
  h += '<div class="lab">THE DEAD</div>';
  const st = Gm.studyT(g);
  h +=
    '<div class="rc"><div class="rt">' +
    svgI('knife') +
    '<div><b>Bodies cut open: ' +
    s.know.dead +
    ' of 2</b><i>' +
    (s.know.dead >= 1
      ? 'Known: how much more damage finishes the nearest one (shown at the top).'
      : 'The first shows him what it takes to finish one.') +
    '<br>' +
    (s.know.dead >= 2 ? 'Known: where the muscle runs. Medicine +10.' : 'The second teaches his hands: Medicine +10.') +
    '<br>Stand at a dead one with a knife or hatchet. Medicine sets how long it takes.</i></div></div><button data-st="1"' +
    (st && !s.busy ? '' : ' disabled') +
    '>CUT</button></div>';
  h +=
    '<div class="lab">KNOWN RECIPES</div><div class="mats"><span class="dim">' +
    Gm.RCPV.filter((r) => s.know.rcp[r])
      .map((r) => Gm.RCP[r].n)
      .join(' · ') +
    '</span></div>';
  h += '<div class="da"><button data-cl="1" class="cl">CLOSE</button></div></div>';
  const m = modal(h);
  m.firstChild.classList.add('invc');
  tabWire(m);
  m.querySelectorAll('[data-rd]').forEach((b) => (b.onclick = () => startWork(['B', +b.dataset.rd])));
  const sb = m.querySelector('[data-st]');
  if (sb) sb.onclick = () => startWork(['D']);
}
