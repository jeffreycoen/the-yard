// app.js, part: each frame: the game step and effects. The parts are joined in the order src/sources.json lists and share one scope.
function frame(t) {
  requestAnimationFrame(frame);
  if (A.g && A.g.s.town && A.g.s.over && !A.modal && !A.replay)
    showOver(); /* (version 181) a visit in the town that has ended always shows what comes next (town-ui.js), however it ended */
  const pf0 = performance.now();
  recStart(t, A.pfLast != null ? t - A.pfLast : 16.7); /* (version 163) the frame recorder (frame-report.js) */
  {
    const F = A.fps || (A.fps = { n: 0, t0: t, st: 0, dr: 0, gap: 0, wSt: 0, wDr: 0 });
    F.n++;
    if (A.pfLast != null) F.gap = Math.max(F.gap, t - A.pfLast);
    A.pfLast = t;
    if (t - F.t0 >= (A.perf ? 1000 : 500)) {
      const el = document.getElementById('fps');
      if (el)
        el.textContent =
          Math.round((F.n * 1000) / (t - F.t0)) +
          ' fps' +
          (A.perf
            ? ' · game ' +
              (F.st / F.n).toFixed(1) +
              '/' +
              F.wSt.toFixed(0) +
              ' · draw ' +
              (F.dr / F.n).toFixed(1) +
              '/' +
              F.wDr.toFixed(0) +
              ' · gap ' +
              F.gap.toFixed(0)
            : '');
      F.n = F.st = F.dr = F.gap = F.wSt = F.wDr = 0;
      F.t0 = t;
    }
  } /* frames drawn per second, counted over each half second. (version 129) With ?perf=1 in the address, over each second: the game's steps this frame and the
       drawing (mean / worst, ms of the page's own work), and the longest gap between frames, which also holds what the graphics chip took */
  const g = A.g;
  if (!g) {
    REC.cur = null;
    return;
  }
  const dt = Math.min(0.1, (t - (A.last || t)) / 1000);
  A.last = t;
  A.frameN++;
  const s = g.s,
    F = g.w.F,
    I = g.w.I;
  // replay driver
  if (A.replay && !s.res) {
    const R = A.replay;
    R.t += dt;
    if (R.i < R.log.length && R.t > 0.25) {
      prevSet();
      Gm.cmd(g, R.log[R.i++]);
      R.t = 0;
      scanEnts();
    } else if (R.i >= R.log.length && !R.done) {
      R.done = true;
      const h = Gm.hashGame(g);
      showRadio(
        'REPLAY',
        'Final hash ' +
          h.toString(16).padStart(8, '0') +
          (h === R.want ? ' matches the run.' : ' does NOT match the run (' + R.want.toString(16) + ').'),
      );
      A.replayOk = h === R.want;
    }
  }
  chainTick();
  if ((A.ucN = (A.ucN | 0) + 1) % 6 === 0) {
    const tu = performance.now();
    useCard();
    recAdd(RF.use, performance.now() - tu);
  }
  const runsOn = () =>
    s.live === 2 &&
    !s.over &&
    !A.replay &&
    !A.modal &&
    !A.intro &&
    !A.run &&
    !A.focus &&
    s.phase === 'player'; /* two-stick play with nothing holding time: one slice follows another without a gap */
  // TIME RUNNING (auto-pause on): when nothing else is under way, an order given during the last slice starts, else the next quarter second of time is let pass.
  // Paused, or while a screen is open, no new slice starts. The game starts paused. An order given while paused starts and holds until Play.
  if (s.live && !s.res && !A.replay && !s.over && s.phase === 'player') {
    if (A.pend.length) doCmd(A.pend.shift());
    else if ((A.play || s.live === 2) && !A.modal && !A.intro && !A.run && !A.focus) {
      if (!A.carry)
        prevSet(); /* while slices follow one another the last step's start is kept, so the picture goes on gliding between steps on screens faster than the game's 60 steps a second */
      const sv = stickVec(),
        o = Gm.op(g),
        moving = sv || (o && o.stk),
        tsl = performance.now();
      if (
        Gm.cmd(g, s.live === 2 ? twinSlice(g, sv) : sv ? ['w', 6, sv[0], sv[1]] : ['w', moving ? 6 : Gm.LIVE.slice])
      ) {
        /* with the stick in use, slices of a tenth of a second so he answers it quickly */ if (
          (s.steps | 0) - (A.saveAt | 0) >=
          (s.live === 2
            ? s.log.length < 4000
              ? 300
              : 900
            : 48) /* (version 84) every 15 s once the record is long: writing it out takes longer as it grows */
        ) {
          A.saveAt = s.steps | 0;
          save();
        } /* (version 80) saved every 48 steps of game time, however long the slices are; (version 83) every 300 steps (5 s) in the two-stick game, whose record is three times longer now, and whenever the page is hidden (start.js) */
      } else A.play = false;
      recAdd(RF.slice, performance.now() - tsl);
    }
  }
  // fixed-step resolution; the quiet tail of an action (everything nearly still) runs fast
  if (s.res) {
    const zm = zMoving(g);
    let rate = A.replay ? 3 : s.yard ? 1 : s.phase === 'enemy' ? 1.5 : 1.15;
    if (A.ff && !zm) rate *= 4;
    if (A.quiet && !zm) rate *= 6; // the yard plays at real speed; nothing is hurried while the zombie moves
    if (s.live === 1 && !A.play && !s.res.slice && !A.replay) rate = 0; // paused mid-action: the action holds where it is; a slice of plain running time is let finish (a quarter second at most)
    if (s.live && s.res.slice) rate = Math.min(rate, 1);
    if (s.live === 2 && A.slow) rate = FSLOW; // called shots play out slowed (0.4 before version 59)
    if (s.live === 2 && A.mg) rate = MG.rate; // FOCUS: time at 0.12 (a quarter before version 59) while the panel is open
    AU.rate =
      s.live === 2 && A.mg ? MG.rate : s.live === 2 && A.slow ? FSLOW : 1; /* world sounds follow the same slowing */
    if (A.freeze > 0) {
      A.freeze -= dt;
      rate = 0;
    } // a hard hit holds the picture for a moment
    A.acc += dt * rate;
    let n = 0;
    const t0 = performance.now();
    G.pf.on = 1;
    while (A.acc >= C.DT && g.s.res && n < 40 && performance.now() - t0 < FRAMEB) {
      prevSet();
      const nb = s.noise.length,
        nf = (s.fx || []).length;
      let busy;
      try {
        busy = Gm.tick(g);
      } catch (err) {
        gameErr(err);
        A.acc = 0;
        break;
      } /* (version 74) an error in a game step is shown on screen, not left as a silent freeze */
      A.acc -= C.DT;
      n++;
      fxScan(g, nb, nf);
      if (busy === 'wait') {
        const tw = performance.now();
        while (g.s.res && Gm.tick(g) === 'wait' && performance.now() - tw < 45);
        A.acc = 0;
        break;
      }
      /* while it works out how to move no game time passes; the page spends up to 45 ms of each frame on that search */ if (
        A.freeze > 0
      ) {
        A.acc = 0;
        break;
      }
      if (
        !g.s.res &&
        A.acc >= C.DT &&
        runsOn() &&
        g.s.open == null /* a search has just opened something: its screen comes up first */ &&
        !A.pend.length &&
        !Gm.cmd(g, twinSlice(g, stickVec()))
      )
        break; /* a slice that ends with steps still owed this frame: the next slice starts at once, so the picture never waits a frame at a slice's end */
    }
    G.pf.on = 0;
    recAdd(RF.game, performance.now() - t0);
    recAdd(RF.steps, n);
    if (A.acc >= C.DT && performance.now() - t0 >= FRAMEB) A.behind = 60;
    else if (A.behind)
      A.behind--; /* (version 80) while the page is behind, slices are cut to 2 steps so the sticks and buttons are read every couple of steps (attack.js twinSlice) */
    if (A.acc >= C.DT && performance.now() - t0 >= FRAMEB)
      A.acc = Math.min(
        A.acc,
        C.DT,
      ); /* (version 71) fallen behind: the steps this frame had no time for are let go, so time runs slower for a while instead of the page piling up catch-up steps and freezing */
    if (s.live === 1 && (s.pauseN | 0) !== A.pauseN) {
      A.pauseN = s.pauseN | 0;
      if (A.play) {
        A.play = false;
        SFX.blip();
        refreshHUD();
      }
    } // stopped by itself: from this very step
    if (n) A.stepMs = A.stepMs * 0.9 + ((performance.now() - t0) / n) * 0.1;
    let mv = 0;
    for (let b = 1; b < g.w.n; b++) {
      const fl = I[b * NI + IO.FL];
      if (!(fl & FL.F_ACTIVE) || fl & (FL.F_STATIC | FL.F_SLEEP)) continue;
      const o = b * S;
      const v2 = F[o + O.VX] ** 2 + F[o + O.VY] ** 2 + F[o + O.VZ] ** 2;
      if (v2 > mv) mv = v2;
      if (v2 > 6 && A.frameN % 3 === 0 && F[o + 1] < 1.2) {
        const k = I[b * NI + IO.KD];
        if (k === 6 || k === 7 || k === 9 || k === 10 || k === 3 || k === 4)
          SCN.fxPuff(F[o], 0, F[o + 2], 1, k === 10 ? 1.4 : 0.55);
      }
    }
    A.quiet = mv < 0.05 && !s.ents.some((e) => (e.t === 'charge' || e.t === 'drum') && e.st === ST.OK && e.fuse >= 0);
    if (!g.s.res) {
      A.acc = runsOn()
        ? Math.min(A.acc, 2 * C.DT)
        : 0; /* two-stick play, where the next slice of time starts on the very next frame: the part of a step already waited is carried over. Dropping it at the end of every slice (ten times a second) drew one frame a step ahead and the next frame not moved at all: a stutter of the whole picture, and game time about a twelfth slow */
      A.ff = false;
      A.quiet = false;
      refreshHUD();
      if (g.s.phase === 'player') A.follow = true;
    }
  } else {
    A.acc = 0;
    A.quiet = false;
  }
  if (g.zbg && !A.replay) {
    const tz = performance.now();
    Gm.zWork(
      g,
      s.res && !A.focus ? 8 : 20,
    ); /* the zombie's search is worked on a few ms each frame while time runs, more while it stands still */
    recAdd(RF.zWork, performance.now() - tz);
  }
  A.carry = !s.res && runsOn();
  const alpha = s.res || A.carry ? Math.min(1, A.acc / C.DT) : 1;
  if (s.yard) {
    hurtShow(g);
    sickShow(g);
  }
  if (!A.replay && (A.arr || s.arrive)) {
    const ta = performance.now();
    G.pf.on = 1;
    arriveFrame(g);
    G.pf.on = 0; // (version 128) the jeep driving in (tips.js)
    recAdd(RF.game, performance.now() - ta); /* its game steps are counted with the game's */
  }
  if (A.cam.persp && !chaseOn()) {
    A.cam.persp = 0;
    A.cam.update();
  } /* (version 158) the chase camera's lens only in play: the opening shots, replays and the overhead view are flat */
  if (A.intro) introCam();
  else if (s.live === 2 && !A.replay && Gm.alive(Gm.op(g))) {
    if (!A.focus && !A.mg) retStep(g, dt);
    if (A.mg) mgStep(g, dt);
    camOnRook(alpha);
    A.follow = false;
  } /* two-stick play: the camera is held on Rook, his chest at the middle of the screen, whichever way it is turned, in Focus too */
  if (s.live === 2) twinAimShow(g);
  // camera follows Moth when it nears the screen edge
  if (A.follow && !A.intro && !A.replay && Gm.alive(Gm.op(g))) {
    const p = opPos(),
      sp = A.cam.project(p[0], 0.9, p[1]);
    const mx = A.cam.w * 0.22,
      top = A.cam.h * 0.34,
      bot = A.cam.h * 0.66;
    if (sp[0] < mx || sp[0] > A.cam.w - mx || sp[1] < top || sp[1] > bot) {
      const k = Math.min(1, dt * 3.5),
        c = camAt(p);
      A.cam.tx += (c[0] - A.cam.tx) * k;
      A.cam.tz += (c[1] - A.cam.tz) * k;
      A.cam.clamp();
    }
  }
  // preview
  if (A.aim && canAim()) {
    const key = A.verb + ':' + A.aim[0] + ':' + A.aim[1] + ':' + aimPart() + ':' + (s.live ? s.steps >> 4 : 0); // with time running it is taken again about four times a second, as things move
    if (A.sticky && isShot(A.verb) && Gm.aimExtra(PG(), A.verb, A.aim[0], A.aim[1], 1) >= 0 && t - A.prevAt > 100)
      partWords(t);
    const idle2 =
      s.live === 2 &&
      A.lastPT !== 'mouse' &&
      !(
        A.aimS ||
        A.fire ||
        A.fireHeld ||
        A.focus ||
        A.slow ||
        A.sticky ||
        (A.fq && A.fq.length) ||
        performance.now() - (A.readyT || -1e9) < 1200
      );
    /* (version 84) in the two-stick game on a touch screen the shot is worked out ahead only while he is readying one (aim stick held, firing, focus, or within 1.2 s of
       those). Worked out about four times a second all the time, it cost as much as every game step put together, in hitches of several steps' worth each. */
    if (idle2) {
      if (A.prev || A.ch) {
        A.prev = null;
        A.ch = null;
        A.prevKey = '';
      }
    } else if (key !== A.prevKey && t - A.prevAt > 45) {
      const t0 = performance.now();
      try {
        A.prev = Gm.preview(PG(), A.verb, A.aim[0], A.aim[1], aimPart());
        A.ch = Gm.hitChance(PG(), A.verb, A.aim[0], A.aim[1], aimPart());
      } catch (err) {
        A.prev = null;
        A.ch = null;
        if (!A.prevErr) {
          A.prevErr = 1;
          console.warn('preview', err);
        }
      }
      /* a failed preview never stops the rest of the frame (the explosion was not drawn while one failed, version 65 fix) */ A.prevMs =
        performance.now() - t0;
      recAdd(RF.prev, A.prevMs);
      A.prevKey = key;
      A.prevAt = t;
    }
  } else if (A.aim && !RB(s) && !A.focus) clearAim();
  if (A.focus) {
    const tf = s.ents[A.focus.t],
      o2 = Gm.op(g);
    if (s.over || !tf || !Gm.alive(tf) || tf.st === ST.DOWN || !o2 || !Gm.alive(o2) || !s.kit.ready[Gm.wSlot(A.verb)]) {
      focusClose(false);
      showRadio('ROOK', 'Lost the shot.');
    }
  } /* focus never strands him: it closes itself when the shot is gone */
  refreshAct();
  if (A.frameN % 15 === 0) {
    const wd = Gm.windAt(g),
      el = $('wind');
    if (wd && !s.over) {
      const o3 = Gm.op(g),
        p3 = o3 ? opPos() : [A.cam.tx, A.cam.tz],
        a3 = A.cam.project(p3[0], 0, p3[1]),
        b3 = A.cam.project(p3[0] + wd[0], 0, p3[1] + wd[1]),
        ang = (Math.atan2(b3[1] - a3[1], b3[0] - a3[0]) * 180) / Math.PI;
      el.style.display = 'flex';
      el.firstChild.style.transform = 'rotate(' + ang.toFixed(0) + 'deg)';
      el.lastChild.textContent = 'WIND ' + Math.hypot(wd[0], wd[1]).toFixed(1) + ' m/s';
    } else el.style.display = 'none';
  } /* which way the wind blows, turned to the screen */
  if (A.frameN % 6 === 0) fuelGauge(g); /* (version 121) the jeep's fuel gauge (fuel-gauge.js) */
  lookFrame(g); /* (version 131) the Quiet and Field kit looks (looks.js) */
  if (s.live === 2 && s.yard && A.frameN % 15 === 0 && Gm.op(g)) yardLine(s, Gm.op(g));
  if (s.live === 2 && A.frameN % 15 === 0) {
    const sec = Math.floor((s.steps | 0) / 60),
      tx = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
    if ($('turn').textContent !== tx) $('turn').textContent = tx;
  }
  {
    const tv = performance.now();
    zVoices(g); // the zombies' voices, read from the game's state
    recAdd(RF.voice, performance.now() - tv);
  }
  const pf1 = performance.now();
  if (s.secs && (A.org !== s.org || (A.orgX || 0) !== (s.orgX || 0))) townShiftPage(); /* (version 187) the whole town: the world moved on by a place (start.js) */
  if (s.secs) Gm.secView(g, 1); /* every thing of every place under its own kind while the frame is drawn (game/sectors.js) */
  try {
    draw(alpha, t, dt);
  } finally {
    if (s.secs) Gm.secView(g, 0);
  }
  const pfh = performance.now();
  hud(t);
  recAdd(RF.hud, performance.now() - pfh);
  if (A.fps) {
    const pf2 = performance.now();
    A.fps.st += pf1 - pf0;
    A.fps.dr += pf2 - pf1;
    A.fps.wSt = Math.max(A.fps.wSt, pf1 - pf0);
    A.fps.wDr = Math.max(A.fps.wDr, pf2 - pf1);
  }
  recEnd();
}
function fxScan(g, nb, nf) {
  const s = g.s,
    F = g.w.F,
    I = g.w.I;
  for (let i = nb; i < s.noise.length; i++) {
    const n = s.noise[i];
    A.noiseFx.push({ x: n[0], z: n[1], r: n[2], t: 0 });
    const bl = s.bell != null && s.ents[s.bell] ? s.ents[s.bell] : null;
    if (bl && Math.abs(n[0] - F[bl.b * S]) < 0.02 && Math.abs(n[1] - F[bl.b * S + 2]) < 0.02) {
      SFX.bell(); // (version 185) the barn's bell (places.js): its ring, not the plain noise tick
      continue;
    }
    if (n[2] > 3) {
      SFX.noise(n[2]);
      if (n[2] < 20) SCN.fxPuff(n[0], 0.2, n[1], 4, 0.7);
    }
  }
  const fx = s.fx || [];
  for (let i = nf; i < fx.length; i++) {
    SCN.fxBlast(fx[i][0], fx[i][1], fx[i][2], A.sc);
    const p = opPos(),
      d = p ? Math.hypot(p[0] - fx[i][0], p[1] - fx[i][1]) : 20,
      near = Math.max(0, 1 - d / 18);
    A.shake = Math.max(A.shake || 0, 0.5 + 0.8 * near);
    A.blastFx = (A.blastFx || []).concat([{ x: fx[i][0], z: fx[i][1], t: 0 }]);
    A.flashK = Math.max(A.flashK || 0, 0.35 + 0.5 * near);
    SFX.blast(near);
  }
  scanEnts();
  // tracers
  for (let b = 1; b < g.w.n; b++) {
    const k = I[b * NI + IO.KD];
    if ((k !== 12 && k !== 13 && k !== 23) || !(I[b * NI + IO.FL] & FL.F_ACTIVE)) continue;
    const o = b * S;
    if (F[o + O.VX] ** 2 + F[o + O.VZ] ** 2 < 100) continue;
    if (Math.hypot(F[o] - A.prevF[o], F[o + 2] - A.prevF[o + 2]) > 1 + 0.12 * Math.hypot(F[o + O.VX], F[o + O.VZ]))
      continue; /* (version 84) a round in a spent round's place: no streak from where the old one ended */
    A.trails.push({
      a: [A.prevF[o], A.prevF[o + 1], A.prevF[o + 2]],
      b: [F[o], F[o + 1], F[o + 2]],
      c: k === 12 ? [0.4, 1, 1] : k === 13 ? [1, 0.9, 0.5] : [1, 0.45, 0.3],
      t: 0,
    });
  }
  // impacts: a thud for the hardest contact of the step, and a kick of the camera for the big ones
  {
    const w = g.w,
      EV = w.EV;
    let mx = 0,
      ex = 0,
      ez = 0;
    for (let k = 0; k < w.nev; k++) {
      const imp = EV[k * 6 + 2];
      if (imp > mx) {
        const ka = I[EV[k * 6] * NI + IO.KD],
          kb = I[EV[k * 6 + 1] * NI + IO.KD];
        if ((ka === 1 || kb === 1) && imp < 25) continue;
        mx = imp;
        ex = EV[k * 6 + 3];
        ez = EV[k * 6 + 5];
      }
    }
    const now = performance.now();
    if (mx > 3 && now - A.lastThud > 70 && !A.ff) {
      A.lastThud = now;
      SFX.thud(mx);
      if (mx > 30) {
        const p = opPos(),
          dx = ex - p[0],
          dz = ez - p[1],
          l = Math.hypot(dx, dz) || 1,
          kk = Math.min(0.35, mx * 0.003);
        A.kx += (dx / l) * kk;
        A.kz += (dz / l) * kk;
      }
    }
  }
  // an enemy put out of the fight: the picture holds for a beat
  {
    let out = 0;
    for (const e of s.ents)
      if ((e.t === 'guard' || e.t === 'heavy' || e.t === 'dead') && (e.st === ST.STUN || e.st === ST.DOWN)) out++;
    if (A.nOut >= 0 && out > A.nOut && !A.ff && !A.replay) {
      A.freeze = 0.09;
      SFX.down();
      A.shake = Math.max(A.shake || 0, 0.12);
    }
    A.nOut = out;
  }
  let al = 0,
    su = 0,
    hp = 0;
  for (const e of s.ents) {
    if (e.st === ST.ALERT) al++;
    if (e.st === ST.SUSP) su++;
  }
  if (al > (A.nAl || 0)) SFX.alert();
  else if (su > (A.nSu || 0)) SFX.sus();
  A.nAl = al;
  A.nSu = su;
  hp = 0;
  for (const c of Gm.opsOf(g)) hp += Math.max(0, c.hp | 0);
  if (A.lastHp !== undefined && hp < A.lastHp) {
    A.shake = 0.35;
    A.hurt = 1;
    A.freeze = 0.12;
    const p = opPos();
    SCN.fxSpark(p[0], 1.1, p[1], 14, 1, 0.3, 0.2);
    refreshHUD();
  }
  A.lastHp = hp;
  if (s.radio.length > A.lastRadio) refreshHUD();
}

// (version 74) a game step that throws: the game stops where it is and says so on screen, with the message to pass on
function gameErr(err) {
  if (A.errShown) return;
  A.errShown = 1;
  console.error('game step', err);
  const d = document.createElement('div');
  d.style.cssText =
    'position:fixed;left:12px;right:12px;top:30%;z-index:99;background:#2a0d0d;color:#ffd6d6;border:2px solid #ff5a5a;border-radius:10px;padding:14px;font:14px/1.4 system-ui,sans-serif;white-space:pre-wrap';
  d.textContent =
    'The game hit an error and stopped here.\nPlease send this to Claude:\n\n' +
    String((err && err.stack) || err).slice(0, 600) +
    '\n\nseed ' +
    (A.g && A.g.s ? A.g.s.seed : '?') +
    ', step ' +
    (A.g && A.g.s ? A.g.s.steps : '?') +
    '\n(tap to close)';
  d.onclick = () => d.remove();
  document.body.appendChild(d);
}
