// app.js, part: the readouts at the top and the action strip. The parts are joined in the order src/sources.json lists and share one scope.
const VICON = [
  '➜',
  '•',
  '✋',
  '◎',
  '◉',
  '✸',
  '⇢',
  '▣',
  '⛓',
  '⬚',
  '⌖',
  '✊',
  '☝',
  '✖',
  '?',
  '◈',
  '◬',
  '⇶',
  '▤',
  '✚',
  '⇪',
  '⌖',
  '⌖',
  '◎',
  '▪',
  '♨',
  '✹',
  '✸',
  '⇩',
  '⚒',
  '⤒',
];
VICON[VERB.W3] = '⌖'; // (version 108) the third ready weapon
const VHINT = [
  'Tap where Moth should dash.',
  'Tap a guard to dart. Armor stops darts.',
  'Tap next to Moth to shove what is there.',
  'Tap where the decoy should land. Its noise pulls enemies.',
  'Tap a target for the heavy shot. Loud.',
  'Tap where the charge should land. Stand clear.',
  'Tap where to drag the body.',
  '',
  '',
  '',
  'Tap a target for the rifle. Quiet, and louder with every shot.',
  '',
  '',
  '',
  '',
  'Tap an enemy Moth can see to tag it. Free, once a turn. Rook calls shots on tagged enemies for no extra point.',
  '',
  'Tap a tagged enemy. Moth darts its head; Rook shoots another tagged enemy he can hit, or the same one.',
  '',
  '',
  '',
  'Tap a target. Pick a body part for 1 more point.',
  'Tap a target. Pick a body part for 1 more point.',
  'Tap where the bottle should break. Its noise pulls enemies.',
  'Tap where to throw the brick. It hits hard and makes noise.',
  'Tap where the petrol bomb should land. Fire burns 3 turns and draws the dead in.',
  'Tap where the flare should land. It calls the dead for 4 turns.',
  'Tap where the pipe bomb should land. Stand clear.',
  '',
];
function yardMood() {
  const zs = Gm.zEnts(A.g)
      .filter((e) => e.st !== ST.DOWN)
      .map((e) => e.zst || 'unaware'),
    m = zs.includes('hunting')
      ? ['HUNTED', 'red', 3]
      : zs.includes('searching')
        ? ['SEARCHED FOR', 'amber', 2]
        : ['UNSEEN', 'calm', 0],
    md = $('mood');
  if (md) {
    md.textContent = m[0];
    md.className = 'mood ' + m[1];
  }
  A.mood = m[2];
} /* the badge in the yard: what the dead know of him (version 68) */
function yardLine(s, o) {
  yardMood();
  /* the zombie's line: kept fresh four times a second while time runs; with several, the nearest he can see (else the nearest) */ const ZS =
      Gm.zEnts(A.g),
    vis = ZS.filter((z) => !(A.zHidS && A.zHidS.has(z.id))),
    near = (L) => {
      let b = null,
        bd = 1e9;
      for (const z of L) {
        const m = Gm.zOf(A.g, z),
          d =
            Math.hypot(m.hull.pos.x * 0.25 - A.g.w.F[o.b * S], m.hull.pos.z * 0.25 - A.g.w.F[o.b * S + 2]) +
            (z.st === ST.DOWN ? 100 : 0);
        if (d < bd) {
          bd = d;
          b = z;
        }
      }
      return b;
    },
    ze = near(vis.length ? vis : ZS) || s.ents[s.zIdx],
    zm = ze ? Gm.zOf(A.g, ze) : null, /* (version 187) none of the dead in the place he is in: none to tell of */
    dz = zm
      ? Math.hypot(zm.hull.pos.x * 0.25 - A.g.w.F[o.b * G.core.S], zm.hull.pos.z * 0.25 - A.g.w.F[o.b * G.core.S + 2])
      : 0,
    fallen = zm && G.mech.mechFallen(zm);
  const ZK =
      A.zFirst && A.zSeen
        ? ZS.filter((z) => A.zSeen.has(z.id))
        : ZS /* (version 97) while unseen ones are hidden, the counts are of those he has seen */,
    many = ZS.length > 1,
    up = ZK.filter((z) => z.st !== ST.DOWN).length,
    nH = ZK.filter((z) => z.st !== ST.DOWN && z.zst === 'hunting').length;
  // (version 105) said in plain sentences: no joules, no part scores, no tenths of a metre
  const m0 = Math.round(dz),
    far = m0 <= 1 ? 'right beside you' : m0 + ' metres away',
    mind = (z) => (z.zst === 'hunting' ? 'coming for you' : z.zst === 'searching' ? 'looking for you' : 'has not noticed you'),
    cnt = !many
      ? ''
      : (ZK.length < ZS.length ? ' You have seen ' + ZK.length + '.' : '') +
        (!ZK.length
          ? ''
          : up === 0
            ? ' None are on their feet.'
            : up === ZK.length
              ? ZK.length > 1
                ? up === 2
                  ? ' Both are on their feet.'
                  : ' All ' + up + ' are on their feet.'
                : ''
              : ' ' + up + (up > 1 ? ' are' : ' is') + ' on ' + (up > 1 ? 'their' : 'its') + ' feet.') +
        (nH > 1 ? ' <b class="sick">' + nH + ' are coming for you.</b>' : ''),
    hurtW = (v) => (v <= 0 ? 'useless' : v < 50 ? 'badly hurt' : 'hurt'),
    parts = (hp, N, own) => {
      const by = {};
      for (const k of Object.keys(N)) if (hp[k] < 100) (by[hurtW(hp[k])] || (by[hurtW(hp[k])] = [])).push(N[k]);
      return Object.keys(by)
        .map((w) => {
          const L = by[w],
            list = L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0];
          return own + list + (L.length > 1 ? ' are ' : ' is ') + w + '.';
        })
        .join(' ');
    },
    ZN = { head: 'head', torso: 'body', Larm: 'left arm', Rarm: 'right arm', Lleg: 'left leg', Rleg: 'right leg' };
  let zl;
  if (A.zHid && zm && !(ze && ze.st === ST.DOWN)) zl = (many ? 'None in sight.' : 'It is not in sight.') + cnt;
  else if (!zm) zl = 'None about.' + cnt;
  else {
    const who = many ? 'The nearest' : 'It';
    zl =
      ze.st === ST.DOWN
        ? who + ' is lying dead, ' + far + '.'
        : who + (fallen ? ' is down, ' : ' is ') + far + (fallen ? ', and ' : ' and ') + mind(ze) + '.';
    zl += cnt;
    if (zm.hp) {
      if (ze.st === ST.DOWN)
        zl += ze.cause === 'head' ? '<br>Killed by a blow to the head.' : ze.cause === 'wounds' ? '<br>Its wounds killed it.' : '';
      else {
        const hp = parts(zm.hp, ZN, 'Its ');
        if (hp || ze.noRise) zl += '<br>' + (hp || '') + (ze.noRise ? (hp ? ' ' : '') + 'It cannot stand: ' + ze.noRise + '.' : '');
        if (s.know && s.know.dead >= 1) {
          const f = (Gm.zCr(zm).dmgJ || 0) / Gm.ZDIE.J;
          zl +=
            ' <b>' +
            (f > 0.85 ? 'One more good hit should drop it.' : f > 0.55 ? 'It is close to dropping.' : f > 0.2 ? 'It has taken a beating.' : 'It can take a lot more.') +
            '</b>';
        } /* (version 105) what cutting one open taught him, said as a judgement rather than joules */
      }
    }
  }
  let you = '';
  if (o.ph) {
    const bl = o.wounds.reduce((a, w) => a + w.bl, 0),
      hp = parts(o.ph, { head: 'head', torso: 'chest', Larm: 'left arm', Rarm: 'right arm', Lleg: 'left leg', Rleg: 'right leg' }, 'Your '),
      lost = Gm.OPB.L - o.blood,
      bw = lost < 0.3 ? '' : lost < 1 ? 'You have lost some blood.' : lost < 1.6 ? 'You have lost a lot of blood.' : 'You are close to bleeding out.';
    const L = [hp, bl > 0 ? '<b class="sick">You are bleeding.</b>' : '', bw].filter(Boolean);
    if (L.length) you = '<br>' + L.join(' ');
  }
  const gl = goalLine(A.g);
  $('obj').innerHTML =
    (gl ? gl + '<br>' : '') +
    zl +
    (s.peace ? ' &nbsp;<b class="peace">peaceful</b>' : '') +
    (o.sickT != null ? '' /* the red countdown shows it now */ : o.sick >= 0 ? ' &nbsp;<b class="sick">You are infected.</b>' : '') +
    you;
}
function refreshHUD() {
  requestAnimationFrame(() => {
    const t = $('top'),
      mb = $('menu');
    if (t && mb) mb.style.top = Math.max(86, Math.round(t.getBoundingClientRect().bottom) + 4) + 'px';
  }); /* the menu button sits below however many lines the top bar has, so the lines never cover it */
  const g = A.g,
    s = g.s,
    o = Gm.op(g);
  let av = Gm.availableVerbs(g);
  const sn = o.cls === 'sniper';
  if (av.length && av.indexOf(A.verb) < 0 && !RB(s) && !A.focus) {
    A.verb = 0;
    clearAim();
  }
  const ammo = {},
    K2 = s.kit,
    quietV = {};
  for (let i = 0; i < 3; i++) {
    const wp = K2.ready[i];
    if (!wp) continue;
    const W = Gm.WPN[wp.id];
    ammo[Gm.wVerb(i)] =
      W.c === 'gun' ? K2.ammo[W.a] + (wp.id === 'r22' ? ' · ' + Gm.wpnNoise(wp) + ' m' : '') : wp.dur + ' left';
    quietV[Gm.wVerb(i)] = Gm.wpnNoise(wp) < 14;
  }
  Gm.THRV.forEach((k, i) => {
    ammo[23 + i] = K2.thr[k];
  });
  const bar = $('verbs');
  bar.innerHTML = '';
  for (const v of [20, 18, 29, 30, 28, 19, 11, 12, 13, 14, 0, 21, 22, 33, 16, 2, 23, 24, 25, 26, 27, 6, 7, 8, 9]) {
    if (
      av.indexOf(v) < 0 &&
      !((v === 0 || v === 2 || (Gm.wSlot(v) >= 0 && K2.ready[Gm.wSlot(v)])) && s.phase === 'player' && !RB(s))
    )
      continue;
    const b = document.createElement('button');
    b.className =
      'vb' +
      (A.verb === v ? ' on' : '') +
      (av.indexOf(v) < 0 ? ' off' : '') +
      (v === 2 || v === 23 || v === 26 || (v >= 11 && v <= 14) || quietV[v] === true
        ? ' quiet'
        : quietV[v] === false || v === 27 || v === 25
          ? ' loud'
          : '');
    b.innerHTML =
      '<span class="cost">' +
      '◆'.repeat(Math.min(3, Gm.vcost(g, v))) +
      '</span><span class="ic">' +
      (Gm.wSlot(v) >= 0 && K2.ready[Gm.wSlot(v)] && Gm.WPN[K2.ready[Gm.wSlot(v)].id].c === 'melee' ? '†' : VICON[v]) +
      '</span><span class="nm">' +
      (v === VERB.HIDE && o.hidden >= 0 ? (s.ents[o.hidden].t === 'box' ? 'Box off' : 'Leave') : vname(g, v)) +
      (ammo[v] !== undefined ? ' <i>' + ammo[v] + '</i>' : '') +
      '</span>';
    b.onclick = () => pickVerb(v);
    bar.appendChild(b);
    if (A.verb === v && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  const alertAny = s.ents.some((e) => (e.t === 'guard' || e.t === 'heavy') && e.st === ST.ALERT),
    search = s.ents.some((e) => (e.t === 'guard' || e.t === 'heavy') && e.st === ST.SEARCH),
    sus = s.ents.some((e) => (e.t === 'guard' || e.t === 'heavy') && e.st === ST.SUSP);
  const zs = s.yard
    ? Gm.zEnts(g)
        .filter((e) => e.st !== ST.DOWN)
        .map((e) => e.zst || 'unaware')
    : []; /* the yard: what the dead know of him (version 68) */
  const mood = zs.includes('hunting')
    ? ['HUNTED', 'red']
    : zs.includes('searching')
      ? ['SEARCHED FOR', 'amber']
      : alertAny
        ? ['ALERT', 'red']
        : search
          ? ['SEARCH', 'amber']
          : sus
            ? ['CAUTION', 'amber']
            : ['UNSEEN', 'calm'];
  $('turn').textContent =
    s.live === 2
      ? (() => {
          const sec = Math.floor((s.steps | 0) / 60);
          return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
        })()
      : 'TURN ' + s.turn;
  /* two-stick play has no turns: the clock shows time gone by */ $('ap').textContent =
    s.live === 2
      ? A.focus
        ? 'FOCUS · TIME STOPPED'
        : A.slow
          ? 'SLOWED'
          : 'LIVE'
      : s.live
        ? A.play
          ? 'TIME RUNNING'
          : 'PAUSED'
        : s.phase === 'player'
          ? '◆'.repeat(Math.max(0, s.ap)) + '◇'.repeat(Math.max(0, Gm.AP_MAX - s.ap)) + ' ' + s.ap + ' AP'
          : 'ENEMY TURN';
  const hp = Math.max(0, o.hp | 0);
  const L = s.yard ? Gm.lifeInfo(g) : null;
  if (L) {
    // the yard: a life bar in place of the hearts. Its length is what he has left; while he bleeds it pulses and shows the time that leaves him
    const pc = Math.round(L.frac * 100),
      h =
        '<span class="lifeb' +
        (L.bl > 0 ? ' bl' : '') +
        (pc < 34 ? ' low' : '') +
        '"><i style="width:' +
        pc +
        '%"></i></span><b>' +
        pc +
        '%</b>' +
        (L.bl > 0
          ? '<em>▼ ' + Math.floor(L.secs / 60) + ':' + ('0' + Math.floor(L.secs % 60)).slice(-2) + '</em>'
          : '');
    if (A.lifeH !== h) $('hp').innerHTML = A.lifeH = h;
  } else $('hp').innerHTML = '♥'.repeat(hp) + '<s>' + '♥'.repeat(Math.max(0, 3 - hp)) + '</s>';
  const md = $('mood');
  md.textContent = mood[0];
  md.className = 'mood ' + mood[1];
  A.mood = alertAny ? 3 : search ? 2 : sus ? 1 : 0;
  if (s.yard) yardMood();
  const ob = s.objectives;
  if (s.yard) yardLine(s, o);
  else
    $('obj').innerHTML =
      'Supplies ' +
      Gm.supplies(s) +
      '/' +
      Gm.PACK.want +
      ' &nbsp;Info ' +
      (s.loot.info + s.objectives.tapes) +
      (s.loot.med ? ' &nbsp;Med ' + s.loot.med : '') +
      ' &nbsp;' +
      (ob.varga === 1 ? '✔' : ob.varga < 0 ? '✖' : '○') +
      ' Varga &nbsp;' +
      (ob.mast ? '✔' : '○') +
      ' mast &nbsp;' +
      (ob.hauler ? '✔' : '○') +
      ' Walker' +
      ' &nbsp;radio ' +
      s.checkIn +
      (s.codeIns ? ' <b class="peace">code ' + s.codeIns + '</b>' : '') +
      (s.peace ? ' &nbsp;<b class="peace">peaceful</b>' : '') +
      (s.reserve ? ' &nbsp;reserve ' + s.reserve : '') +
      (o.sick >= 0 ? ' &nbsp;<b class="sick">sick ' + o.sick + '</b>' : '');
  $('endturn').disabled = s.live ? !!(s.over || A.replay) : !!(s.res || s.over || s.pick || s.phase !== 'player');
  $('endturn').textContent = s.live ? (A.play ? '❚❚  PAUSE' : '▶  PLAY') : 'END TURN';
  const who = $('who');
  who.innerHTML = '';
  for (let i = 0; i < s.ops.length; i++) {
    const c = s.ents[s.ops[i]],
      up = Gm.alive(c),
      ap = i === s.sel ? s.ap : s.aps[i],
      h = Math.max(0, c.hp | 0);
    const b = document.createElement('button');
    b.className = (i === s.sel ? 'on' : '') + (up ? '' : ' dead');
    b.disabled = !up || RB(s) || s.phase !== 'player';
    b.innerHTML =
      '<b>' +
      unname(c.name || 'Moth') +
      '</b>' +
      (s.yard && s.live === 2 && up ? '' : '<span class="h">' + (up ? '♥'.repeat(h) : 'down') + '</span>') /* (version 105) the yard has its life bar; hearts and points belong to the turns */ +
      (up && s.watch && c.cls === 'sniper' ? '<span class="w">WATCH</span>' : '') +
      '<span class="a">' +
      (up && s.phase === 'player' && !(s.yard && s.live === 2) ? '◆'.repeat(Math.max(0, ap)) + '◇'.repeat(Math.max(0, Gm.AP_MAX - ap)) : '') +
      '</span>' +
      (up
        ? '<span class="pk' + (c.load > Gm.PACK.free ? ' hv' : '') + '">pack ' + c.load + ' of ' + Gm.PACK.cap + '</span>'
        : '') +
      (up && c.sick >= 0 ? '<span class="pk hv">infected</span>' : '');
    b.onclick = () => {
      if (i === s.sel) showKit();
      else selectChar(i);
    };
    if (up) b.innerHTML += '<span class="pk">KIT ▸</span>';
    who.appendChild(b);
  }
  // (version 124) the gold MAKE button is gone: things are made at the jeep's trunk only
  document.querySelectorAll('#stance button').forEach((b) => {
    const n = +b.dataset.s;
    b.className = (o.stance | 0) === n ? 'on' : '';
    b.disabled = (o.stance | 0) !== n && !Gm.canStance(g, n);
    b.hidden = n === 2 && !PRONE_PICK && (o.stance | 0) !== 2 && !o.lit; // (version 125) lying flat only to roll out a fire, or while he is down
  });
  $('stcost').textContent = s.phase === 'player' && !s.over ? (Gm.stanceCost(g) ? 'next: 1 AP' : 'next: free') : '';
  if (s.radio.length > A.lastRadio) {
    const m = s.radio[s.radio.length - 1];
    showRadio(m.who, m.txt);
    A.lastRadio = s.radio.length;
    SFX.radio();
  }
  if (s.pick && !A.modal) showPick();
  if (s.over && !A.modal) showOver();
  A.uiKey = '';
  if (!A.boxUp && !A.modal && !A.replay && Gm.openBox(g)) showBox(); // a search has opened a container: show both sides
}
function refreshAct() {
  // confirm bar and hint line; cheap, runs when its key changes
  const g = A.g,
    s = g.s;
  const aiming = !!(A.aim && A.sticky && canAim()),
    nch = A.chain.length,
    planning = aiming || !!A.focus || (nch > 0 && !RB(s) && !A.run),
    pg = PG();
  const canPart = A.focus
    ? !!A.aim
    : aiming &&
      isShot(A.verb) &&
      Gm.aimExtra(pg, A.verb, A.aim[0], A.aim[1], 1) >= 0; /* in focus the parts and FIRE / cancel always show */
  const key =
    (aiming ? 1 : 0) +
    ':' +
    A.verb +
    ':' +
    s.phase +
    ':' +
    (RB(s) ? 1 : 0) +
    ':' +
    (A.play ? 1 : 0) +
    ':' +
    s.ap +
    ':' +
    (A.replay ? 1 : 0) +
    ':' +
    (canPart ? 1 + A.part : 0) +
    ':' +
    nch +
    ':' +
    pg.s.ap +
    ':' +
    (A.run ? 1 : 0) +
    ':' +
    (A.focus ? 1 + A.focus.q.length : 0) +
    ':' +
    s.live;
  if (key === A.uiKey) return;
  A.uiKey = key;
  const tw = s.live === 2 && !s.over && !A.replay;
  $('stick').style.display = s.live && !s.over && !A.replay && !A.focus ? 'block' : 'none';
  $('astick').style.display = tw && !A.focus ? 'block' : 'none';
  $('twin').style.display = tw ? 'block' : 'none';
  document.body.classList.toggle('tw', tw);
  document.body.classList.toggle('foc', !!A.focus);
  if (tw) {
    const v = twinVerb(g),
      wp = v && !isThr(v) ? s.kit.ready[Gm.wSlot(v)] : null,
      W2 = wp ? Gm.WPN[wp.id] : null;
    $('tatk').innerHTML =
      (isThr(v) ? 'THROW' : 'ATTACK') +
      '<small>' +
      (v === VERB.PETROL
        ? 'petrol bomb · ' + s.kit.thr.petrol
        : v === VERB.GREN
          ? 'grenade · ' + s.kit.thr.gren
          : W2
            ? W2.n + (W2.c === 'gun' ? ' · ' + s.kit.ammo[W2.a] : '')
            : 'empty') +
      '</small>';
    const fl = Math.floor(s.focus == null ? Gm.FOCUS.max : s.focus);
    $('tfoc').innerHTML = (A.focus ? 'BACK' : 'FOCUS') + '<small>' + fl + '%</small>';
    $('tstn').textContent =
      s.hide && !s.hide.worn
        ? s.hide.crack
          ? 'SHUT IT'
          : 'LOOK OUT'
        : ['STAND', 'CROUCH', 'PRONE'][Gm.op(g).stance | 0]; /* (version 120) shut in a place to hide, this button holds the door or lid open a crack to see out */
    const US = useSel(g),
      ui = US.u,
      hi = Gm.healInfo(g);
    { // (version 160) NEXT shows while more than one thing is in reach, with which of them USE does
      const nx = $('tnext'), many = US.L.length > 1 && !(ui && ui.busy);
      nx.style.display = many ? '' : 'none';
      if (many) nx.innerHTML = 'NEXT ▸ ' + (US.i + 1) + '/' + US.L.length;
      $('tuse').classList.toggle('two', many);
    }
    $('tuse').disabled = !ui || ui.busy || (ui.verb == null && !ui.cmd);
    // (version 137) while he is busy the button itself says so, with the seconds left and a bar filling across it: the looks that hide the card (Quiet,
    // Between) showed nothing at all, so pouring the petrol looked like the button had done nothing, and walking off then stopped it
    const tu = $('tuse');
    tu.classList.toggle('busyb', !!(ui && ui.busy));
    tu.style.background = ui && ui.busy ? 'linear-gradient(90deg,rgba(120,190,110,.75) ' + Math.round(ui.frac * 100) + '%,rgba(40,48,40,.85) ' + Math.round(ui.frac * 100) + '%)' : '';
    if (ui && ui.busy) {
      tu.innerHTML = ui.name.split(' ')[0].toUpperCase() + ' ' + ui.left + 's';
    } else
    $('tuse').innerHTML =
      ui && !ui.busy && ui.act
        ? (ui.cmd && ui.cmd[0] === 'X' ? 'CUT' : ui.act.replace(' AGAIN', '').replace(' IT', '')) +
          (ui.p != null && ui.verb !== VERB.SEARCH && ui.verb !== VERB.BAND ? ' ' + ui.p + '%' : '') +
          (US.L.length > 1 ? '<small>' + useWhat(ui) + '</small>' : '')
        : 'USE';
    // (version 90) treating himself has its own button, shown while there is something to treat
    const he = $('theal');
    he.style.display = hi && !A.focus ? 'block' : 'none';
    if (hi) {
      const L = Gm.lifeInfo(g),
        hh =
          '✚ ' +
          hi.act +
          '<small>' +
          (L && L.bl > 0
            ? '▼ ' + Math.floor(L.secs / 60) + ':' + ('0' + Math.floor(L.secs % 60)).slice(-2)
            : hi.tool.split(' · ')[1] || '') +
          '</small>';
      if (he.innerHTML !== hh) he.innerHTML = hh;
    }
  }
  $('confirm').style.display = planning ? 'block' : 'none';
  if (A.focus) $('confirm').textContent = 'FIRE ' + A.focus.q.length + ' · ' + focusLeft(g) + ' LEFT';
  $('cancel').style.display = planning ? 'block' : 'none';
  $('endturn').style.display = planning ? 'none' : 'block';
  const more = aiming && pg.s.ap - aimCost() > 0;
  $('then').style.display = aiming ? 'block' : 'none';
  $('then').disabled = !more;
  if (nch) {
    const n = nch + (aiming ? 1 : 0),
      k = chainCost() + (aiming ? aimCost() : 0);
    $('confirm').textContent = 'GO · ' + n + (n === 1 ? ' STEP · ' : ' STEPS · ') + k + ' AP';
  } else if (A.focus) $('confirm').textContent = 'FIRE ' + A.focus.q.length + ' · ' + focusLeft(g) + ' MORE';
  else if (aiming)
    $('confirm').textContent =
      'CONFIRM ' +
      vname(pg, A.verb).toUpperCase() +
      (aimPart() ? ' · ' + Gm.PARTN[aimPart()].toUpperCase() : '') +
      ' · ' +
      aimCost() +
      ' AP';
  $('parts').style.display = canPart ? 'flex' : 'none';
  if (canPart) {
    const ex = Gm.aimExtra(pg, A.verb, A.aim[0], A.aim[1], 1);
    document.querySelectorAll('#parts button').forEach((b) => {
      const p = +b.dataset.p;
      b.className = p === A.part ? 'on' : '';
      b.disabled = p > 0 && Gm.vcost(pg, A.verb) + ex > pg.s.ap;
    });
    $('partcost').textContent = '+1 AP';
    document.querySelectorAll('#parts button').forEach((b) => {
      const p = +b.dataset.p,
        wd = A.pw && A.pw.w[p];
      const u = b.querySelector('u');
      u.textContent = wd ? wd[0] : '…';
      u.className = wd ? wd[1] : 'dim';
      if (!b.dataset.n) b.dataset.n = b.firstChild.textContent;
      b.firstChild.textContent = b.dataset.n + (wd && wd[2] >= 0 ? ' ' + wd[2] + '%' : '');
    });
  }
  let h = '';
  if (A.replay) h = 'Replay.';
  else if (RB(s)) h = s.phase === 'enemy' ? 'Enemy turn. Tap to speed up.' : '';
  else if (A.run) h = 'Running the chain. Tap to speed up.';
  else if (aiming && (nch || more))
    h = nch
      ? 'GO runs all the steps. THEN adds this one and plans the next.'
      : 'Confirm, or THEN to add this step and plan the next.';
  else if (nch)
    h = chainFull()
      ? 'No points left to plan. GO runs the steps. ✕ takes one back.'
      : 'Tap the next target, or GO. ✕ takes one step back.';
  else if (aiming)
    h = canPart
      ? 'AIM AT: pick a part (+1 point). The word under each says what that hit does. CONFIRM fires.'
      : 'Tap or drag the target to fine-tune. Only CONFIRM fires.';
  else if (canAim())
    h =
      (Gm.op(g).hidden >= 0 && s.ents[Gm.op(g).hidden].t === 'box'
        ? 'In the box. Still is safe. Moving in sight is not. '
        : '') + (VHINT[A.verb] || '').replace(/Moth/g, Gm.op(g).name || 'Moth');
  $('hint').textContent = h;
}
// (version 160) the thing USE acts on, in a word or two under the action, while NEXT can change it
function useWhat(u) {
  const w = (u.name || '').replace(/, .*$/, '').trim().split(/\s+/);
  return w[w.length - 1] || ''; // the last word: body, can, drum, cupboard, wall
}
