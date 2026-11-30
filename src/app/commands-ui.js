// app.js, part: sending orders to the game, the buttons and the action bar. The parts are joined in the order src/sources.json lists and share one scope.
function doCmd(c) {
  const g = A.g;
  if (A.replay) return false;
  if (g.s.res && g.s.live && g.s.res.slice && c[0] !== 'w') {
    A.pend.push(c);
    chainClear();
    refreshHUD();
    return true;
  } // a slice of running time is under way: the order starts the moment it ends (a quarter second at most)
  if (g.s.res) return false;
  if (!A.inRun) {
    chainClear();
    A.run = null;
  }
  A.prevF.set(g.w.F);
  const p0 = opPos();
  const ok = Gm.cmd(g, c);
  if (ok) {
    A.acc = 0;
    A.ff = false;
    A.follow = true;
    save();
    SFX.blip();
    if (c[0] === 'a') {
      const l = Math.hypot(c[2], c[3]) || 1,
        dx = c[2] / l,
        dz = c[3] / l;
      if (c[1] === VERB.DART) {
        SFX.dart();
        SCN.fxMuzzle(p0[0] + dx * 0.4, 1.3, p0[1] + dz * 0.4, dx, dz, false);
        SCN.flashes[SCN.flashes.length - 1].c = [0.3, 0.9, 1.0];
      } else if (c[1] === VERB.HEAVY) {
        SFX.shot();
        SCN.fxMuzzle(p0[0] + dx * 0.4, 1.3, p0[1] + dz * 0.4, dx, dz, false);
        A.kx -= dx * 0.45;
        A.kz -= dz * 0.45;
      } else if (c[1] === VERB.RIFLE || isGunV(A.g, c[1])) {
        A.kx -= dx * 0.3;
        A.kz -= dz * 0.3;
      } else if (c[1] === VERB.GRAB || c[1] === VERB.HOLDUP || c[1] === VERB.CHOKE) SFX.grab();
      else if (c[1] === VERB.TAG) SFX.tag();
      else if (c[1] === VERB.SYNC) SFX.dart();
      else if (c[1] === VERB.MOVE || c[1] === VERB.DRAG) {
        SFX.dash();
        SCN.fxPuff(p0[0], 0, p0[1], 8, 0.9);
      } else if (c[1] === VERB.SHOVE) {
        SFX.dash();
        SCN.fxPuff(p0[0] + dx, 0.8, p0[1] + dz, 5, 0.6);
      }
    }
    if (c[0] === 'p') SFX.pick();
    if (!A.focus) A.verb = Gm.availableVerbs(g).indexOf(A.verb) >= 0 ? A.verb : 0;
    scanEnts();
  }
  refreshHUD();
  return ok;
}
// new projectiles from the enemy: muzzle flash and a shot sound
function scanEnts() {
  const s = A.g.s,
    F = A.g.w.F;
  const seen = (i) => {
    const e = s.ents[i];
    if (e.t === 'proj' && e.k === 'rifle') {
      const o = e.b * S;
      const v = Math.hypot(F[o + O.VX], F[o + O.VZ]) || 1,
        foe = A.g.w.I[e.b * NI + IO.KD] === 23;
      SCN.fxMuzzle(F[o], 1.35, F[o + 2], F[o + O.VX] / v, F[o + O.VZ] / v, foe);
      if (foe || (Gm.WPN[e.wid] && Gm.WPN[e.wid].noise >= 14)) SFX.shot();
      else SFX.pfft(); /* (version 108) his loud guns crack as the others' do; only a quiet one (the silenced rifle) is the soft pfft */
    }
  };
  if (A.reSeen > s.steps) A.reSeen = -1; /* a new game */
  for (let i = 0; i < A.entSeen && i < s.ents.length; i++)
    if (s.ents[i].re != null && s.ents[i].re > (A.reSeen == null ? -1 : A.reSeen) && s.ents[i].st === ST.OK)
      seen(i); /* (version 84) a round made in the place of a spent one is new too */
  A.reSeen = s.steps;
  for (let i = A.entSeen; i < s.ents.length; i++) seen(i);
  A.entSeen = s.ents.length;
}

// ---------------- UI ----------------
function setupUI() {
  $('endturn').onclick = () => {
    if (A.g.s.live) {
      togglePlay();
      return;
    }
    clearAim();
    doCmd(['e']);
  };
  $('confirm').onclick = () => {
    if (A.focus) {
      focusClose(true);
      return;
    }
    if (A.aim && A.sticky) confirmAim();
    else chainGo();
  };
  $('cancel').onclick = () => {
    if (A.focus) {
      focusClose(false);
      return;
    }
    chainUndo();
  };
  $('then').onclick = () => chainAdd();
  const hold = (id, fn) => {
    const el = $(id);
    let t = null;
    const go = () => {
      fn();
      t = setTimeout(go, 33);
    };
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      go();
    });
    const stop = () => {
      clearTimeout(t);
      t = null;
    };
    el.addEventListener('pointerup', stop);
    el.addEventListener('pointerleave', stop);
    el.addEventListener('pointercancel', stop);
  };
  hold('rotl', () => A.cam.rotateAt(-0.045, A.cam.w / 2, A.cam.h / 2));
  hold('rotr', () => A.cam.rotateAt(0.045, A.cam.w / 2, A.cam.h / 2));
  hold('zin', () => A.cam.zoomAt(1.035, A.cam.w / 2, A.cam.h / 2));
  hold('zout', () => A.cam.zoomAt(1 / 1.035, A.cam.w / 2, A.cam.h / 2));
  $('center').onclick = resetView;
  document.querySelectorAll('#stance button').forEach((b) => {
    b.onclick = () => setStance(+b.dataset.s);
  });
  {
    /* Menu acts on the finger landing, like the other buttons: a phone sends no click for a tap made while another finger is down (a stick held, or a touch the phone still thinks is down after switching apps). The click that may follow is ignored so it does not open twice. */
    let tDown = -1e9;
    const mb = $('menu');
    mb.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      tDown = performance.now();
      showMenu();
    });
    mb.onclick = () => {
      if (performance.now() - tDown > 700) showMenu();
    };
  }
  document.querySelectorAll('#parts button').forEach((b) => {
    b.onclick = () => {
      if (A.focus) {
        const p = +b.dataset.p;
        if (p && focusLeft(A.g) > 0) {
          A.focus.q.push(p);
          A.part = p;
          SFX.blip();
        } else if (!p) {
          A.focus.q = [];
          A.part = 0;
        }
        A.prevKey = '';
        A.uiKey = '';
        refreshHUD();
        return;
      }
      A.part = +b.dataset.p;
      A.prevKey = '';
      A.uiKey = '';
      SFX.blip();
    };
  });
}
function setStance(n) {
  if (!Gm.canStance(A.g, n, true) || A.replay) return; /* (version 119) while a slice of time runs the press is queued (doCmd), not lost: before, it was dropped unless it landed in the moment between two slices */
  if (A.pend.some((c) => c[0] === 's')) return;
  if (A.g.s.res && A.g.s.live) {
    A.pend.push(['s', n]);
    return;
  } /* something under way (a slice, or the last change of stance itself): it starts the moment that ends */
  clearAim();
  if (doCmd(['s', n])) SCN.fxPuff(opPos()[0], 0, opPos()[1], 5, 0.5);
}
function selectChar(i) {
  clearAim();
  chainClear();
  if (doCmd(['c', i])) {
    A.verb = 0;
    refreshHUD();
  }
}
function pickVerb(v) {
  const g = A.g;
  const av = Gm.availableVerbs(g);
  if (av.indexOf(v) < 0) return;
  if (v === VERB.LEAVE) {
    clearAim();
    chainClear();
    const s = g.s,
      sup = Gm.supplies(s),
      inf = s.loot.info + s.objectives.tapes; // leaving ends the mission, so it asks first
    const m = modal(
      '<h2>Leave now?</h2><p>You carry ' +
        sup +
        (sup === 1 ? ' supply' : ' supplies') +
        ' and ' +
        inf +
        (inf === 1 ? ' piece' : ' pieces') +
        ' of information. Camp asked for ' +
        Gm.PACK.want +
        ' supplies.</p><button class="big" id="lv">Leave</button><button class="opt" id="st">Stay</button>',
    );
    m.querySelector('#lv').onclick = () => {
      hideModal();
      doCmd(['a', v, 0, 0]);
    };
    m.querySelector('#st').onclick = () => hideModal();
    return;
  }
  if (NOAIM[v]) {
    clearAim();
    chainClear();
    doCmd(['a', v, 0, 0]);
    return;
  }
  A.verb = v;
  reAim();
  refreshHUD();
}
