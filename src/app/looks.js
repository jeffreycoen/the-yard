// app.js, part: (version 131) INTERFACE LOOKS. Two other ways of laying out the screen while time runs, picked under Menu, "Interface", beside today's:
// QUIET puts almost nothing on screen: the goal in one line, life as a red arc on the ground round him, USE and treating himself as labels that appear
// beside him only when there is something to do, an arrow at the screen's edge to the petrol, faint sticks, and the weapon's name under ATTACK as SWAP.
// FIELD KIT draws the readouts as things he would carry: a wristwatch whose rim is his life, the goal on a taped scrap of paper, the map taped up,
// the jeep's fuel needle, a dog tag for the kit, and stencilled metal plates for buttons. Both change only how the page looks and where its buttons sit;
// every button is the same button, acting on the finger landing as before. The parts are joined in the order src/sources.json lists and share one scope.
const LOOKN = { today: 'Today', quiet: 'Quiet', field: 'Field kit', mid: 'Between' };
let LOOK = 'today';
try {
  const q = new URLSearchParams(location.search).get('look'),
    v = q || localStorage.getItem('yard.look');
  if (v && LOOKN[v]) LOOK = v;
} catch (e) {}
function setLook(k) {
  LOOK = LOOKN[k] ? k : 'today';
  try {
    localStorage.setItem('yard.look', LOOK);
  } catch (e) {}
  lookApply();
}
function lookApply() {
  document.body.dataset.look = LOOK;
  if (!$('lookcss')) {
    const st = document.createElement('style');
    st.id = 'lookcss';
    st.textContent = LOOKCSS;
    document.head.appendChild(st);
  }
  if (!$('lookfx')) {
    const d = document.createElement('div');
    d.id = 'lookfx';
    d.innerHTML =
      '<div id="lkvig"></div>' +
      '<svg id="lkarc" width="96" height="52" viewBox="0 0 96 52"><ellipse cx="48" cy="26" rx="42" ry="21" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="4"/><path fill="none" stroke="#ff5a4a" stroke-width="4" stroke-linecap="round"/></svg>' +
      '<div id="lkgoal"><b></b><span></span></div>' +
      '<div id="lkptr"><i></i><span></span></div>' +
      '<div id="lkwatch"><svg width="84" height="84" viewBox="0 0 84 84"><circle cx="42" cy="42" r="36" fill="none" stroke="#d8cfb3" stroke-width="6"/><path class="lf" fill="none" stroke="#b3261e" stroke-width="6"/>' +
      Array.from({ length: 12 }, (_, i) => '<line x1="42" y1="11" x2="42" y2="16" stroke="#333" stroke-width="2" transform="rotate(' + i * 30 + ' 42 42)"/>').join('') +
      '<line class="hh" x1="42" y1="42" x2="42" y2="24" stroke="#222" stroke-width="3"/><line class="mh" x1="42" y1="42" x2="42" y2="16" stroke="#222" stroke-width="2"/><circle cx="42" cy="42" r="2.5" fill="#222"/>' +
      '<text class="pc" x="42" y="62" text-anchor="middle" font-size="10" font-weight="700" fill="#b3261e" font-family="ui-monospace,Menlo,monospace"></text></svg></div>' +
      '<div id="lkbleed"></div>' +
      '<div id="lkstat"></div>' +
      '<div id="lkfuel"><svg width="86" height="50" viewBox="0 0 86 50"><path d="M10 44 A33 33 0 0 1 76 44" fill="none" stroke="#ddd" stroke-width="1.5"/><text x="7" y="40" fill="#e55" font-size="9" font-family="ui-monospace,Menlo,monospace">E</text><text x="72" y="40" fill="#ddd" font-size="9" font-family="ui-monospace,Menlo,monospace">F</text><text x="43" y="28" fill="#aaa" font-size="7" text-anchor="middle" font-family="ui-monospace,Menlo,monospace">FUEL</text><line class="nd" x1="43" y1="44" x2="13" y2="44" stroke="#f05a3a" stroke-width="2.5"/><circle cx="43" cy="44" r="3" fill="#aaa"/></svg><span></span></div>';
    document.body.appendChild(d);
  }
  $('tswp').textContent = 'SWAP';
  // (version 140) Quiet moves USE and the treat button beside him by an inline shift; a look picked after it must drop that shift, or USE sits off the screen
  $('tuse').style.transform = '';
  $('tnext').style.transform = '';
  $('theal').style.transform = '';
  A.lookK = '';
}
// each frame while time runs: the arc and the labels follow him, the words follow the game
function lookFrame(g) {
  if (document.body.dataset.look !== LOOK) lookApply();
  if (LOOK === 'today') return;
  const s = g.s,
    o = Gm.op(g),
    on = s.live === 2 && !s.over && !A.replay && !!o;
  document.body.classList.toggle('lkon', on);
  if (!on) return;
  const p0 = dOp(),
    P = A.cam.project(p0[0], 0, p0[1]),
    L = s.yard ? Gm.lifeInfo(g) : null,
    fr = L ? Math.max(0, Math.min(1, L.frac)) : 1,
    bl = !!(L && L.bl > 0);
  // life as an arc on the ground round him (quiet)
  const Q = LOOK === 'quiet',
    M = LOOK === 'mid';
  if (Q) {
    const a = $('lkarc');
    a.style.transform = 'translate(' + ((P[0] - 48) | 0) + 'px,' + ((P[1] - 22) | 0) + 'px)';
    const k = (fr * 100) | 0;
    if (a._k !== k) {
      a._k = k;
      const t = Math.PI * (1 - 2 * fr),
        x = 48 + 42 * Math.cos(t),
        y = 26 - 21 * Math.sin(t);
      a.lastChild.setAttribute('d', fr >= 0.999 ? 'M6 26 A42 21 0 1 1 6 26.01' : fr <= 0.001 ? '' : 'M6 26 A42 21 0 ' + (fr > 0.5 ? 1 : 0) + ' 1 ' + x.toFixed(1) + ' ' + y.toFixed(1));
    }
  }
  if (Q || M) {
    // USE (quiet only) and treating himself sit beside him, shown only when there is something to do
    const u = $('tuse'),
      h = $('theal');
    // beside him, on whichever side has room, and never off the screen
    const W = innerWidth,
      side = (el, dy, pref) => {
        const w = el.offsetWidth || 100;
        let x = pref > 0 ? P[0] + 44 : P[0] - 44 - w;
        if (x + w > W - 8) x = P[0] - 44 - w;
        if (x < 8) x = Math.min(W - 8 - w, P[0] + 44);
        el.style.transform = 'translate(' + (Math.max(8, x) | 0) + 'px,' + ((P[1] + dy) | 0) + 'px)';
      };
    if (Q) {
      side(u, -20, 1);
      side($('tnext'), -52, 1); // (version 160) NEXT just above USE
    }
    side(h, 26, -1);
  }
  if (Q) {
    // the weapon's name under ATTACK is the SWAP button
    const sm = $('tatk').querySelector('small'),
      wn = (sm ? sm.textContent : '') + ' ▸';
    if ($('tswp').textContent !== wn) $('tswp').textContent = wn;
  }
  document.body.classList.toggle('lkbl', bl);
  $('lkvig').style.opacity = bl ? (LOOK === 'quiet' ? 1 : 0.6) : 0;
  if (A.frameN % 6) return;
  // the words: the goal, what the dead know, his bleeding
  const e = Gm.jeepOf(g),
    need = Gm.JEEP.need,
    inT = e ? Math.floor(e.fuel + 0.05) : 0,
    carry = s.kit && s.kit.mats ? s.kit.mats.petrol | 0 : 0,
    done = e && e.fuel >= need,
    md = ($('mood') && $('mood').textContent) || '',
    mood = md.charAt(0) + md.slice(1).toLowerCase();
  const wd0 = $('wind') && $('wind').style.display !== 'none' ? $('wind').lastChild.textContent.replace('WIND', 'wind').replace(' m/s', '') : '';
  const gl = s.town
    ? townGoal(g, true) /* (version 176) town-ui.js */
    : s.mission && s.goal
      ? Q || M
        ? s.goal.text
        : s.goal.text.toUpperCase() + '<br><u>→ north gap</u>' /* (version 176) the mission's own goal (missions.js) */
      : Q || M
      ? done
        ? 'Drive out the north gate'
        : 'Petrol: ' + inT + ' of ' + need + ' litres'
      : done
        ? 'TANK FULL ENOUGH<br>→ north gate'
        : 'PETROL<br>' + inT + ' of ' + need + ' L in the tank' + (carry ? '<br>carrying ' + carry + ' L' : '') + '<br><u>→ north gate</u>';
  const sub = Q || M ? [bl ? 'Bleeding' + (M && L.secs < 600 ? ' ' + Math.floor(L.secs / 60) + ':' + ('0' + Math.floor(L.secs % 60)).slice(-2) : '') : '', mood, carry && !done ? 'carrying ' + carry + ' L' : ''].filter(Boolean).join(' · ') : '';
  const key = gl + '|' + sub;
  if (A.lookK !== key) {
    A.lookK = key;
    $('lkgoal').firstChild.innerHTML = gl;
    $('lkgoal').lastChild.textContent = sub;
  }
  // field kit: the watch, the bleeding tag, the status line, the fuel needle
  if (LOOK === 'field' || M) {
    const w = $('lkwatch'),
      t = Math.max(0, fr * 0.9999),
      ang = t * 2 * Math.PI,
      x = 42 + 36 * Math.sin(ang),
      y = 42 - 36 * Math.cos(ang);
    w.querySelector('.lf').setAttribute('d', t <= 0.001 ? '' : 'M42 6 A36 36 0 ' + (t > 0.5 ? 1 : 0) + ' 1 ' + x.toFixed(1) + ' ' + y.toFixed(1));
    w.querySelector('.pc').textContent = Math.round(fr * 100) + '%';
    const sec = Math.floor((s.steps | 0) / 60);
    w.querySelector('.mh').setAttribute('transform', 'rotate(' + (sec % 60) * 6 + ' 42 42)');
    w.querySelector('.hh').setAttribute('transform', 'rotate(' + (Math.floor(sec / 60) % 12) * 30 + ' 42 42)');
    const bt = bl ? '● BLEEDING' + (L.secs < 600 ? ' ' + Math.floor(L.secs / 60) + ':' + ('0' + Math.floor(L.secs % 60)).slice(-2) : '') : '';
    $('lkbleed').textContent = bt;
    $('lkbleed').style.display = bt && !M ? 'block' : 'none';
    const wd = $('wind') && $('wind').style.display !== 'none' ? $('wind').lastChild.textContent : '';
    $('lkstat').textContent = md + (wd ? ' · ' + wd : '');
    const fg = $('fuelg'),
      fs = !!(fg && fg.style.display !== 'none' && e),
      fd = $('lkfuel');
    fd.style.display = fs ? 'block' : 'none';
    if (fs) {
      const f = Math.max(0, Math.min(1, e.fuel / Gm.JEEP.tankL)),
        a2 = Math.PI * (1 - f);
      fd.querySelector('.nd').setAttribute('x2', (43 + 30 * Math.cos(a2)).toFixed(1));
      fd.querySelector('.nd').setAttribute('y2', (44 - 30 * Math.sin(a2)).toFixed(1));
      fd.lastChild.textContent = (e.fuel < 10 ? e.fuel.toFixed(1) : e.fuel.toFixed(0)) + ' L';
    }
  }
  // quiet: the arrow at the edge of the screen to the petrol, or to the jeep while he carries some or the tank is full enough
  if (Q || M) {
    const pt = $('lkptr'),
      F = g.w.F,
      op = opPos();
    let tx = null,
      tz = null,
      wd = '';
    if (e && (carry || done) && !s.drive) {
      tx = F[e.b * S];
      tz = F[e.b * S + 2];
      wd = 'jeep';
    } else if (!done) {
      let bd = 1e9;
      for (const c of petrolSpots(g)) {
        const d = Math.hypot(F[c.b * S] - op[0], F[c.b * S + 2] - op[1]);
        if (d < bd) {
          bd = d;
          tx = F[c.b * S];
          tz = F[c.b * S + 2];
        }
      }
      wd = 'petrol';
    }
    if (tx == null) {
      pt.style.display = 'none';
      return;
    }
    const d = Math.round(Math.hypot(tx - op[0], tz - op[1])),
      q = A.cam.project(tx, 0, tz),
      W = innerWidth,
      H = innerHeight,
      m = 26,
      inside = q[0] > m && q[0] < W - m && q[1] > 90 && q[1] < H - 200;
    pt.style.display = d < 3 ? 'none' : 'block';
    let x = q[0],
      y = q[1],
      ang = -90;
    if (!inside) {
      const cx = W / 2,
        cy = H / 2 - 40,
        dx = q[0] - cx,
        dy = q[1] - cy,
        k = Math.min(Math.abs((W / 2 - m) / (dx || 1e-6)), Math.abs((dy < 0 ? cy - 90 : H - 200 - cy) / (dy || 1e-6)));
      x = cx + dx * k;
      y = cy + dy * k;
      ang = (Math.atan2(dy, dx) * 180) / Math.PI;
    } else y -= 34;
    pt.style.transform = 'translate(' + (x | 0) + 'px,' + (y | 0) + 'px)';
    pt.firstChild.style.transform = 'rotate(' + ang.toFixed(0) + 'deg)';
    const tl = wd + ' ' + d + ' m';
    if (pt.lastChild.textContent !== tl) pt.lastChild.textContent = tl;
    pt.lastChild.style.transform = x > W / 2 ? 'translate(calc(-100% - 14px),-50%)' : 'translate(14px,-50%)';
  }
}
const LOOKCSS =
  // shared: the looks' own pieces are hidden unless a look is on and time runs
  '#lookfx>*{display:none;position:fixed;pointer-events:none}' +
  'body[data-look=quiet].lkon #lkvig,body[data-look=field].lkon #lkvig{display:block}' +
  '#lkvig{inset:0;z-index:4;box-shadow:inset 0 0 70px 12px rgba(176,16,16,.45);opacity:0;transition:opacity .6s}' +
  'body.mo #lookfx{display:none}' +
  // ===== QUIET =====
  'body[data-look=quiet].lkon #top,body[data-look=quiet].lkon #mini,body[data-look=quiet].lkon #side,body[data-look=quiet].lkon #fuelg,body[data-look=quiet].lkon #ucard,body[data-look=quiet].lkon #wind{display:none!important}' +
  'body[data-look=quiet].lkon #lkarc,body[data-look=quiet].lkon #lkgoal,body[data-look=quiet].lkon #lkptr{display:block}' +
  'body[data-look=quiet] #lkarc{left:0;top:0;z-index:3}' +
  'body[data-look=quiet] #lkgoal{left:16px;right:120px;top:calc(env(safe-area-inset-top) + 14px);z-index:8;color:#fff;text-shadow:0 1px 3px #000,0 0 8px rgba(0,0,0,.5);font:600 15px/1.3 system-ui,sans-serif}' +
  'body[data-look=quiet] #lkgoal span{display:block;font-weight:400;font-size:13px;opacity:.85;margin-top:2px}' +
  'body[data-look=quiet] #lkptr{left:0;top:0;z-index:5}' +
  'body[data-look=quiet] #lkptr i{position:absolute;left:-7px;top:-9px;width:0;height:0;border:9px solid transparent;border-left:14px solid #ffb84a;border-right:0;filter:drop-shadow(0 0 3px #000);transform-origin:7px 9px}' +
  'body[data-look=quiet] #lkptr span{position:absolute;left:0;top:0;white-space:nowrap;font:600 12px system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px #000}' +
  'body[data-look=quiet].lkon #menu{left:auto!important;right:12px;top:calc(env(safe-area-inset-top) + 10px)!important;width:42px;height:42px;border-radius:21px;background:rgba(0,0,0,.4);border:0}' +
  'body[data-look=quiet].lkon #who{display:flex!important;left:auto;right:62px;top:calc(env(safe-area-inset-top) + 10px);width:auto}' +
  'body[data-look=quiet].lkon #who button{min-height:42px;height:42px;padding:0 14px;border-radius:21px;background:rgba(0,0,0,.4);border:0}' +
  'body[data-look=quiet].lkon #who button>*{display:none}body[data-look=quiet].lkon #who button .pk:last-child{display:block;font-size:12px;font-weight:700;color:#fff;letter-spacing:.06em}' +
  'body[data-look=quiet].lkon #stick,body[data-look=quiet].lkon #astick{background:rgba(255,255,255,.05);border:1.5px solid rgba(255,255,255,.3)}' +
  'body[data-look=quiet].lkon #stick i,body[data-look=quiet].lkon #astick i{background:rgba(255,255,255,.2)!important;border:1.5px solid rgba(255,255,255,.45)!important;box-shadow:none!important}' +
  'body[data-look=quiet].lkon #tatk{background:rgba(255,75,58,.2);border:3px solid #ff6b57;box-shadow:none;text-shadow:0 1px 2px #000;color:#fff}' +
  'body[data-look=quiet].lkon #tatk small{display:none}' +
  'body[data-look=quiet].lkon #tfoc{width:58px;height:58px;right:130px;bottom:236px;background:rgba(242,201,76,.14);border:2px solid #f2c94c;color:#fff;text-shadow:0 1px 2px #000;font-size:10px}' +
  'body[data-look=quiet].lkon #twin .tsm{position:static;transform:none}' +
  'body[data-look=quiet].lkon #tuse{position:fixed;left:0;top:0;height:auto!important;padding:9px 16px;border-radius:22px;background:rgba(0,0,0,.66);border:1.5px solid rgba(255,255,255,.55);font-size:14px;color:#fff;white-space:nowrap;z-index:9}' +
  'body[data-look=quiet].lkon #tuse:disabled{display:none}' +
  'body[data-look=quiet].lkon #twin .tsm #tnext{position:fixed;left:0;top:0;right:auto;bottom:auto;width:auto;margin:0;padding:0 12px;border-radius:14px;background:rgba(0,0,0,.66);border:1.5px solid rgba(255,255,255,.55);color:#fff;z-index:9}' +
  // (version 137) busy, the USE button shows the job and the seconds left in every look, never hidden or greyed (hud.js)
  'body #tuse.busyb,body #tuse.busyb:disabled{display:block!important;opacity:1!important;color:#fff!important}' +
  'body[data-look=quiet].lkon #theal{position:fixed;left:0;top:0;right:auto;bottom:auto;width:auto;height:auto;padding:8px 16px;border-radius:22px;background:rgba(0,0,0,.66);border:1.5px solid #ff6b57;color:#ffb3a8;animation:none;box-shadow:none;z-index:9;white-space:nowrap}' +
  'body[data-look=quiet].lkon #theal small{display:inline;margin-left:6px}' +
  'body[data-look=quiet].lkon #tswp{position:fixed;right:10px;bottom:150px;width:120px;height:30px!important;background:none!important;border:0!important;color:#fff;text-shadow:0 1px 3px #000;font-weight:600;letter-spacing:0;font-size:12px;white-space:nowrap}' +
  'body[data-look=quiet].lkon #tstn{position:fixed;left:30px;bottom:160px;width:96px;height:30px!important;background:none!important;border:0!important;color:#fff;text-shadow:0 1px 3px #000;font-weight:600;font-size:12px;opacity:.9}' +
  'body[data-look=quiet].lkon #tstn::after{content:" ▾"}' +
  'body.tw[data-look=quiet].lkon:not(.foc) #aimtag{position:fixed;left:16px;right:auto;top:calc(env(safe-area-inset-top) + 62px);bottom:auto;transform:none;background:none;border:0;text-align:left;color:#fff;text-shadow:0 1px 3px #000;font-weight:600;padding:0}' +
  // ===== FIELD KIT =====
  'body[data-look=field].lkon #top,body[data-look=field].lkon #fuelg,body[data-look=field].lkon #wind{display:none!important}' +
  'body[data-look=field].lkon #lkwatch,body[data-look=field].lkon #lkgoal,body[data-look=field].lkon #lkstat{display:block}' +
  'body[data-look=field] #lkwatch{left:10px;top:calc(env(safe-area-inset-top) + 10px);width:96px;height:96px;border-radius:50%;background:radial-gradient(#f3eedc 55%,#cfc6aa);border:6px solid #6d6a60;box-shadow:0 3px 10px rgba(0,0,0,.65);z-index:8}' +
  'body[data-look=field] #lkbleed{left:16px;top:calc(env(safe-area-inset-top) + 110px);z-index:8;color:#ffdcd6;font:700 11px ui-monospace,Menlo,monospace;background:rgba(94,33,23,.85);padding:3px 7px;border-radius:3px;letter-spacing:.04em}' +
  'body[data-look=field] #lkgoal{left:116px;right:122px;max-width:240px;top:calc(env(safe-area-inset-top) + 16px);z-index:8;background:#e9e1cc;color:#2a241a;box-shadow:0 3px 10px rgba(0,0,0,.6);font:13px/1.3 "Courier New",ui-monospace,monospace;padding:10px 10px 8px;transform:rotate(-2deg)}' +
  'body[data-look=field] #lkgoal::before{content:"";position:absolute;left:38%;top:-8px;width:56px;height:16px;background:rgba(217,207,160,.85);transform:rotate(-6deg)}' +
  'body[data-look=field] #lkgoal b{font-weight:400}body[data-look=field] #lkgoal u{text-decoration:none;color:#a33}body[data-look=field] #lkgoal span{display:none}' +
  'body[data-look=field] #lkstat{left:12px;top:calc(env(safe-area-inset-top) + 210px);z-index:8;font:700 11px ui-monospace,Menlo,monospace;color:#fff;text-shadow:0 1px 2px #000;letter-spacing:.04em}' +
  'body[data-look=field] #lkfuel{right:12px;top:calc(env(safe-area-inset-top) + 152px);width:96px;height:60px;background:#1b1b18;border-radius:46px 46px 8px 8px;border:3px solid #55524a;box-shadow:0 3px 8px rgba(0,0,0,.65);z-index:8;padding:2px 2px 0 2px}' +
  'body[data-look=field] #lkfuel span{position:absolute;left:0;right:0;bottom:-16px;text-align:center;font:700 10px ui-monospace,Menlo,monospace;color:#fff;text-shadow:0 1px 2px #000}' +
  'body[data-look=field].lkon #mini{top:calc(env(safe-area-inset-top) + 14px)!important;right:12px;width:100px;height:122px;border:5px solid #e9e1cc;border-bottom-width:14px;border-radius:2px;transform:rotate(2deg);box-shadow:0 3px 10px rgba(0,0,0,.6)}' +
  'body[data-look=field].lkon #menu{top:calc(env(safe-area-inset-top) + 146px)!important;left:112px}' +
  'body[data-look=field].lkon #side{top:calc(env(safe-area-inset-top) + 236px)}' +
  'body[data-look=field].lkon #side button,body[data-look=field].lkon #menu{background:linear-gradient(#5b5f3e,#40432b);border:2px solid #2a2c1c;border-radius:6px;color:#ecebd8;box-shadow:inset 0 1px 0 rgba(255,255,255,.2),0 3px 6px rgba(0,0,0,.6)}' +
  'body[data-look=field].lkon #who{top:calc(env(safe-area-inset-top) + 140px)!important;width:96px}' +
  'body[data-look=field].lkon #who button{border-radius:14px;background:linear-gradient(135deg,#d6d9dc,#8e9499);border:0;color:#222;box-shadow:0 3px 8px rgba(0,0,0,.65);font:700 10px/1.3 ui-monospace,Menlo,monospace;align-items:flex-start;padding:6px 8px 6px 22px;position:relative}' +
  'body[data-look=field].lkon #who button::before{content:"";position:absolute;left:8px;top:50%;margin-top:-4px;width:8px;height:8px;border-radius:50%;background:#555}' +
  'body[data-look=field].lkon #who button .pk{color:#333;font-size:9px}' +
  'body[data-look=field].lkon #ucard{background:#e9e1cc;border:0;border-radius:0;color:#2a241a;box-shadow:0 3px 10px rgba(0,0,0,.6);transform:rotate(-1deg);font-family:"Courier New",ui-monospace,monospace}' +
  'body[data-look=field].lkon #ucard em{color:#6b5f45}body[data-look=field].lkon #ucard b{color:#2a6a2a}' +
  'body[data-look=field].lkon #stick,body[data-look=field].lkon #astick{background:radial-gradient(circle at 50% 40%,#3a3a3a,#161616);border:0;box-shadow:0 4px 10px rgba(0,0,0,.65),inset 0 0 0 6px #232323,inset 0 0 0 7px #444}' +
  'body[data-look=field].lkon #stick i{background:radial-gradient(circle at 40% 35%,#666,#2b2b2b)!important;border:0!important;box-shadow:0 3px 6px rgba(0,0,0,.8)!important}' +
  'body[data-look=field].lkon #astick i{background:radial-gradient(circle at 40% 35%,#8a6a4a,#3d2a18)!important;border:0!important;box-shadow:0 3px 6px rgba(0,0,0,.8)!important}' +
  'body[data-look=field].lkon #twin button{font-family:ui-monospace,Menlo,monospace;letter-spacing:.14em;text-shadow:0 1px 0 rgba(0,0,0,.5);box-shadow:inset 0 1px 0 rgba(255,255,255,.2),0 3px 6px rgba(0,0,0,.6)}' +
  'body[data-look=field].lkon #tatk{width:124px;height:62px;border-radius:6px;background:linear-gradient(#8a3528,#5e2117);border:2px solid #3a140d;color:#ecebd8;font-size:16px}' +
  'body[data-look=field].lkon #tfoc{width:76px;height:46px;border-radius:6px;background:linear-gradient(#b08a45,#7c5d26);border:2px solid #4a3713;color:#211603;text-shadow:0 1px 0 rgba(255,255,255,.3);right:22px;bottom:236px;width:124px;height:40px}' +
  'body[data-look=field].lkon #theal{border-radius:6px;background:linear-gradient(#8a3528,#5e2117);border:2px solid #3a140d;color:#ecebd8;animation:none}' +
  'body[data-look=field].lkon #twin .tsm button{background:linear-gradient(#5b5f3e,#40432b);border:2px solid #2a2c1c;border-radius:6px;color:#ecebd8;font-weight:700}' +
  'body[data-look=field].lkon #aimtag{background:#e9e1cc;color:#2a241a;border:0;border-radius:0;font-family:"Courier New",ui-monospace,monospace;transform:translateX(-50%) rotate(1.5deg)}' +
  // ===== BETWEEN: Quiet's few words and things that show only when they apply, with Field kit's watch, taped map, fuel needle and plates, smaller =====
  'body[data-look=mid].lkon #top,body[data-look=mid].lkon #fuelg,body[data-look=mid].lkon #wind,body[data-look=mid].lkon #ucard,body[data-look=mid].lkon #side{display:none!important}' +
  'body[data-look=mid].lkon #lkwatch,body[data-look=mid].lkon #lkgoal,body[data-look=mid].lkon #lkptr{display:block}' +
  'body[data-look=mid] #lkwatch{left:10px;top:calc(env(safe-area-inset-top) + 10px);width:68px;height:68px;border-radius:50%;background:radial-gradient(#f3eedc 55%,#cfc6aa);border:4px solid #6d6a60;box-shadow:0 3px 8px rgba(0,0,0,.6);z-index:8;overflow:hidden}' +
  'body[data-look=mid] #lkwatch svg{width:60px;height:60px}' +
  'body[data-look=mid] #lkgoal{left:88px;right:108px;top:calc(env(safe-area-inset-top) + 14px);z-index:8;color:#fff;text-shadow:0 1px 3px #000,0 0 8px rgba(0,0,0,.5);font:600 15px/1.3 system-ui,sans-serif}' +
  'body[data-look=mid] #lkgoal span{display:block;font-weight:400;font-size:12.5px;opacity:.9;margin-top:3px}' +
  'body[data-look=mid] #lkptr{left:0;top:0;z-index:5}' +
  'body[data-look=mid] #lkptr i{position:absolute;left:-7px;top:-9px;width:0;height:0;border:9px solid transparent;border-left:14px solid #ffb84a;border-right:0;filter:drop-shadow(0 0 3px #000);transform-origin:7px 9px}' +
  'body[data-look=mid] #lkptr span{position:absolute;left:0;top:0;white-space:nowrap;font:600 12px system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px #000}' +
  'body[data-look=mid] #lkfuel{right:10px;top:calc(env(safe-area-inset-top) + 178px);width:92px;height:58px;background:#1b1b18;border-radius:44px 44px 8px 8px;border:3px solid #55524a;box-shadow:0 3px 8px rgba(0,0,0,.6);z-index:8;padding:1px}' +
  'body[data-look=mid] #lkfuel span{position:absolute;left:0;right:0;bottom:-15px;text-align:center;font:700 10px ui-monospace,Menlo,monospace;color:#fff;text-shadow:0 1px 2px #000}' +
  'body[data-look=mid].lkon #mini{top:calc(env(safe-area-inset-top) + 12px)!important;right:10px;width:84px;height:104px;border:4px solid #e9e1cc;border-bottom-width:10px;border-radius:2px;transform:rotate(2deg);box-shadow:0 3px 8px rgba(0,0,0,.55)}' +
  'body[data-look=mid].lkon #menu{left:auto!important;right:10px;top:calc(env(safe-area-inset-top) + 134px)!important;width:42px;height:38px}' +
  'body[data-look=mid].lkon #who{display:flex!important;left:auto;right:58px;top:calc(env(safe-area-inset-top) + 134px)!important;width:auto}' +
  'body[data-look=mid].lkon #who button{min-height:38px;height:38px;padding:0 12px}' +
  'body[data-look=mid].lkon #who button>*{display:none}body[data-look=mid].lkon #who button .pk:last-child{display:block;font-size:11px;font-weight:700;letter-spacing:.1em;color:#ecebd8}' +
  'body[data-look=mid].lkon #menu,body[data-look=mid].lkon #who button{background:linear-gradient(#5b5f3e,#40432b);border:2px solid #2a2c1c;border-radius:6px;color:#ecebd8;box-shadow:inset 0 1px 0 rgba(255,255,255,.2),0 3px 6px rgba(0,0,0,.6);font-family:ui-monospace,Menlo,monospace}' +
  'body[data-look=mid].lkon #stick,body[data-look=mid].lkon #astick{background:radial-gradient(circle at 50% 40%,rgba(58,58,58,.55),rgba(22,22,22,.55));border:0;box-shadow:inset 0 0 0 5px rgba(35,35,35,.6),inset 0 0 0 6px rgba(90,90,90,.6)}' +
  'body[data-look=mid].lkon #stick i{background:radial-gradient(circle at 40% 35%,#666,#2b2b2b)!important;border:0!important;box-shadow:0 3px 6px rgba(0,0,0,.7)!important}' +
  'body[data-look=mid].lkon #astick i{background:radial-gradient(circle at 40% 35%,#8a6a4a,#3d2a18)!important;border:0!important;box-shadow:0 3px 6px rgba(0,0,0,.7)!important}' +
  'body[data-look=mid].lkon #twin button{font-family:ui-monospace,Menlo,monospace;letter-spacing:.12em;text-shadow:0 1px 0 rgba(0,0,0,.5);box-shadow:inset 0 1px 0 rgba(255,255,255,.2),0 3px 6px rgba(0,0,0,.55)}' +
  'body[data-look=mid].lkon #tatk{width:108px;height:56px;border-radius:6px;background:linear-gradient(#8a3528,#5e2117);border:2px solid #3a140d;color:#ecebd8;font-size:15px}' +
  'body[data-look=mid].lkon #tfoc{width:108px;height:36px;border-radius:6px;background:linear-gradient(#b08a45,#7c5d26);border:2px solid #4a3713;color:#211603;text-shadow:0 1px 0 rgba(255,255,255,.3);right:22px;bottom:228px;font-size:11px}' +
  'body[data-look=mid].lkon #tfoc small{display:none}' +
  'body[data-look=mid].lkon #twin .tsm{width:84px;gap:5px}' +
  'body[data-look=mid].lkon #twin .tsm button{height:32px;background:linear-gradient(#5b5f3e,#40432b);border:2px solid #2a2c1c;border-radius:6px;color:#ecebd8;font-weight:700;font-size:10px}' +
  'body[data-look=mid].lkon #twin .tsm button:disabled{opacity:.45}' +
  'body[data-look=mid].lkon #theal{position:fixed;left:0;top:0;right:auto;bottom:auto;width:auto;height:auto;padding:7px 14px;border-radius:6px;background:linear-gradient(#8a3528,#5e2117);border:2px solid #3a140d;color:#ecebd8;animation:none;z-index:9;white-space:nowrap}' +
  'body[data-look=mid].lkon #theal small{display:inline;margin-left:6px}' +
  'body.tw[data-look=mid].lkon:not(.foc) #aimtag{position:fixed;left:88px;right:auto;top:calc(env(safe-area-inset-top) + 76px);bottom:auto;transform:none;background:none;border:0;text-align:left;color:#fff;text-shadow:0 1px 3px #000;font-weight:600;padding:0}' +
  'body[data-look=mid].lkon #lkvig{display:block}' +
  'body[data-look=mid].lkon #radio,body[data-look=quiet].lkon #radio{top:calc(env(safe-area-inset-top) + 100px);left:12px;right:112px}' +
  // (version 135) closer to Quiet: fewer and fainter pieces; the watch, map and plates shrink, and come up full only when they matter
  'body[data-look=mid] #lkwatch{width:50px;height:50px;border-width:3px;opacity:.6;transition:opacity .4s}body[data-look=mid].lkbl #lkwatch{opacity:1}' +
  'body[data-look=mid] #lkwatch svg{width:44px;height:44px}' +
  'body[data-look=mid] #lkgoal{left:70px;right:84px;top:calc(env(safe-area-inset-top) + 12px)}' +
  'body[data-look=mid].lkon #mini{width:64px;height:80px;border-width:3px;border-bottom-width:7px;opacity:.55}' +
  'body[data-look=mid] #lkfuel{transform:scale(.75);transform-origin:top right;top:calc(env(safe-area-inset-top) + 148px);opacity:.85}' +
  'body[data-look=mid].lkon #menu{top:calc(env(safe-area-inset-top) + 110px)!important;width:34px;height:30px;font-size:15px;opacity:.7;background:rgba(0,0,0,.35)!important;border:0!important;box-shadow:none!important;right:12px}' +
  'body[data-look=mid].lkon #who{top:calc(env(safe-area-inset-top) + 110px)!important;right:52px}' +
  'body[data-look=mid].lkon #who button{min-height:30px;height:30px;padding:0 10px;opacity:.7;background:rgba(0,0,0,.35)!important;border:0!important;box-shadow:none!important}' +
  'body[data-look=mid].lkon #stick,body[data-look=mid].lkon #astick{background:rgba(255,255,255,.04);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.22)}' +
  'body[data-look=mid].lkon #stick i,body[data-look=mid].lkon #astick i{opacity:.65}' +
  'body[data-look=mid].lkon #tatk{width:96px;height:46px;opacity:.85;font-size:13px}' +
  'body[data-look=mid].lkon #tatk small{font-size:8.5px}' +
  'body[data-look=mid].lkon #tfoc{width:96px;height:28px;bottom:218px;opacity:.6;font-size:10px}' +
  'body[data-look=mid].lkon #twin .tsm{width:72px;gap:4px}' +
  'body[data-look=mid].lkon #twin .tsm button{height:28px;font-size:9px;opacity:.7}' +
  'body[data-look=mid].lkon #twin .tsm button:disabled{opacity:.4}' +
  'body[data-look=mid].lkon #twin .tsm button.hot{opacity:1}' +
  'body.tw[data-look=mid].lkon:not(.foc) #aimtag{left:70px;top:calc(env(safe-area-inset-top) + 62px);font-size:11px;opacity:.8}' +
  'body[data-look=mid] .card.invc{background:#14171b;border:1px solid #2a2f36;border-radius:10px}' +
  'body[data-look=mid] .inv .tabs button{background:linear-gradient(#5b5f3e,#40432b);border:2px solid #2a2c1c;border-radius:6px;color:#ecebd8}body[data-look=mid] .inv .tabs button.on{background:linear-gradient(#b08a45,#7c5d26);color:#211603;border-color:#4a3713}' +
  'body[data-look=mid] .inv .da button{background:linear-gradient(#5b5f3e,#40432b);border:2px solid #2a2c1c;border-radius:6px;color:#ecebd8}' +
  // ===== THE KIT AND TRUNK SCREENS =====
  'body[data-look=quiet] .card.invc{background:#0b0e12;border:0;border-radius:14px;box-shadow:none}' +
  'body[data-look=quiet] .inv{font-family:system-ui,sans-serif;color:#e6eaee}body[data-look=quiet] .inv .ih{color:#fff;font-size:16px;letter-spacing:0}' +
  'body[data-look=quiet] .inv .sl{background:#161b21;border-color:#232a32;box-shadow:none}body[data-look=quiet] .inv .sl::before{display:none}' +
  'body[data-look=quiet] .inv .tabs button{background:none;border:0;border-bottom:2px solid transparent;border-radius:0;color:#7f8b96;font-family:system-ui,sans-serif;letter-spacing:.04em}body[data-look=quiet] .inv .tabs button.on{color:#fff;border-bottom-color:#fff;background:none}' +
  'body[data-look=quiet] .inv .rc{background:none;border:0;border-bottom:1px solid #1c2229;border-radius:0}body[data-look=quiet] .inv .da button{border-radius:22px;border-color:#7fd1a8;color:#bff0d6;background:none}' +
  'body[data-look=field] .card.invc{background:#e9e1cc repeating-linear-gradient(transparent 0 27px,rgba(122,156,192,.4) 27px 28px);color:#2a241a;border:0;border-radius:3px;box-shadow:0 6px 30px #000}' +
  'body[data-look=field] .inv{font-family:"Courier New",ui-monospace,monospace;color:#2a241a}body[data-look=field] .inv .ih{color:#2a241a;border-bottom:2px solid #a33;padding-bottom:4px}body[data-look=field] .inv .ih em{color:#5a4a30}' +
  'body[data-look=field] .inv .sl{background:rgba(255,255,255,.35);border:1.5px solid #6b5f45;box-shadow:none;color:#2a241a}body[data-look=field] .inv .sl.e{background:none;border-style:dashed;opacity:.5}body[data-look=field] .inv .sl s{color:#2a241a}' +
  'body[data-look=field] .inv .sl b,body[data-look=field] .inv .sl em,body[data-look=field] .inv .sl u,body[data-look=field] .inv .sl span{color:#2a241a!important;text-shadow:none!important}' +
  'body[data-look=field] .inv .tabs button{background:#c9b98d;border:0;color:#3a2f1c}body[data-look=field] .inv .tabs button.on{background:#a33;color:#fff}' +
  'body[data-look=field] .inv .rc{background:none;border:0;border-bottom:1px dashed #8a7a5a;border-radius:0}body[data-look=field] .inv .rc b{color:#2a241a}body[data-look=field] .inv .mats b{color:#2a241a}' +
  'body[data-look=field] .inv .lab,body[data-look=field] .inv .dim,body[data-look=field] .inv .sk{color:#5a4a30}body[data-look=field] .inv .sk b{color:#2a241a}body[data-look=field] .inv .det{border-color:#8a7a5a}' +
  'body[data-look=field] .inv .da button{background:linear-gradient(#5b5f3e,#40432b);border:2px solid #2a2c1c;border-radius:6px;color:#ecebd8}body[data-look=field] .inv .da button.cl{background:#c9b98d;color:#3a2f1c;border-color:#8a7a5a}' +
  '';
