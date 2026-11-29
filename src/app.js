// ===== app.js : page wiring, HUD, input, audio, main loop =====
(function (G) {
  'use strict';
  const C = G.core,
    Gm = G.game,
    S = C.S,
    NI = C.NI,
    O = C.O,
    IO = C.IO,
    FL = C.FLAG,
    ST = Gm.ST,
    VERB = Gm.VERB;
  const $ = (id) => document.getElementById(id);
  const SCN = G.scene;
  const A = {
    pauseN: 0,
    play: false,
    pend: [],
    slices: 0,
    pendGo: 0,
    chain: [],
    vg: null,
    run: null,
    g: null,
    cam: null,
    r: null,
    sc: null,
    ov: new G.render.Overlay(60000),
    verb: 0,
    aim: null,
    aimW: null,
    sticky: false,
    follow: true,
    ff: false,
    entSeen: 0,
    trails: [],
    frameN: 0,
    prev: null,
    prevAt: 0,
    prevKey: '',
    prevF: null,
    acc: 0,
    last: 0,
    stepMs: 0,
    debug: false,
    labels: [],
    replay: null,
    speed: 1,
    rot: 0,
    zoomHold: 0,
    noiseFx: [],
    blastFx: [],
    lastRadio: 0,
    toast: null,
    part: 0,
    routes: {},
    bubbles: [],
    barkSeen: 0,
    freeze: 0,
    kx: 0,
    kz: 0,
    mood: 0,
    lastThud: 0,
    nOut: 0,
  };

  // ---------------- audio (synthesized) ----------------
  const AU = { ctx: null, on: true, music: true, mg: null, step: 0, next: 0, lvl: 0, hold: 0 };
  function au() {
    if (!AU.ctx) {
      try {
        AU.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
        AU.on = false;
      }
    }
    return AU.ctx;
  }
  /* slowed playback slows the world's sounds like a slowed recording: each lasts 1/rate as long and every pitch drops by the same factor; interface sounds (blip, radio, pick, tag) keep normal speed */
  function tone(f0, f1, dur, type, vol, delay) {
    const c = au();
    if (!c || !AU.on) return;
    const r = AU.ui ? 1 : AU.rate || 1;
    f0 *= r;
    f1 *= r;
    dur /= r;
    delay = (delay || 0) / r;
    const t = c.currentTime + delay;
    const o = c.createOscillator(),
      g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  function noiseBurst(dur, vol, lp) {
    const c = au();
    if (!c || !AU.on) return;
    const n = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, n, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) * (1 - i / n);
    const s = c.createBufferSource();
    s.buffer = buf;
    const r = AU.ui ? 1 : AU.rate || 1;
    s.playbackRate.value = r;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = (lp || 900) * r;
    const g = c.createGain();
    g.gain.value = vol || 0.4;
    s.connect(f);
    f.connect(g);
    g.connect(c.destination);
    s.start();
  }
  const SFX = {
    blip: () => tone(1320, 990, 0.08, 'square', 0.05),
    radio: () => {
      tone(880, 880, 0.05, 'square', 0.04);
      tone(1175, 1175, 0.05, 'square', 0.04, 0.07);
    },
    noise: (r) => tone(220 + 900 / (1 + r), 120, 0.18, 'triangle', Math.min(0.12, 0.02 + r * 0.004)),
    sus: () => {
      tone(520, 780, 0.25, 'sine', 0.08);
    },
    alert: () => {
      tone(300, 1200, 0.18, 'sawtooth', 0.12);
      tone(1200, 1200, 0.3, 'square', 0.07, 0.18);
    },
    dart: () => tone(2400, 900, 0.07, 'sine', 0.05),
    shot: () => {
      noiseBurst(0.25, 0.5, 2200);
      tone(140, 50, 0.25, 'sine', 0.25);
    },
    blast: () => {
      noiseBurst(0.9, 0.8, 500);
      tone(70, 30, 0.8, 'sine', 0.35);
    },
    dash: () => tone(160, 90, 0.12, 'triangle', 0.06),
    pick: () => {
      tone(660, 660, 0.08, 'sine', 0.08);
      tone(990, 990, 0.12, 'sine', 0.08, 0.09);
    },
    pfft: () => {
      noiseBurst(0.09, 0.22, 3200);
      tone(900, 300, 0.06, 'sine', 0.05);
    },
    thud: (imp) => {
      const v = Math.min(0.3, 0.04 + imp * 0.004);
      tone(Math.max(55, 150 - imp), 38, 0.13, 'sine', v);
      if (imp > 25) noiseBurst(0.07, Math.min(0.35, imp * 0.006), 700);
    },
    down: () => {
      tone(220, 70, 0.22, 'triangle', 0.16);
      tone(110, 45, 0.3, 'sine', 0.2, 0.03);
    },
    grab: () => {
      noiseBurst(0.06, 0.2, 500);
      tone(180, 120, 0.09, 'triangle', 0.08);
    },
    bark: () => {
      tone(310, 260, 0.06, 'square', 0.035);
      tone(360, 300, 0.07, 'square', 0.035, 0.07);
    },
    tag: () => {
      tone(1500, 1500, 0.05, 'sine', 0.06);
      tone(2000, 2000, 0.08, 'sine', 0.06, 0.06);
    },
  };
  for (const k of ['blip', 'radio', 'pick', 'tag']) {
    const f = SFX[k];
    SFX[k] = (...a) => {
      AU.ui = true;
      try {
        f(...a);
      } finally {
        AU.ui = false;
      }
    };
  }
  // ---------------- music: a low drone and a pulse that climbs with the station's mood (0 unseen, 1 caution, 2 search, 3 alert) ----------------
  function mnote(f, dur, type, vol, at, lp) {
    const c = AU.ctx,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, at);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    let n = o;
    if (lp) {
      const fl = c.createBiquadFilter();
      fl.type = 'lowpass';
      fl.frequency.value = lp;
      o.connect(fl);
      n = fl;
    }
    n.connect(g);
    g.connect(AU.mg);
    o.start(at);
    o.stop(at + dur + 0.05);
  }
  const SCALE = [110, 130.81, 146.83, 164.81, 196, 220, 261.63]; // A minor pentatonic
  function musicTick() {
    const c = AU.ctx;
    if (!c || c.state !== 'running') return;
    if (!AU.mg) {
      AU.mg = c.createGain();
      AU.mg.gain.value = 0;
      AU.mg.connect(c.destination);
      AU.next = c.currentTime + 0.1;
    }
    AU.mg.gain.setTargetAtTime(AU.on && AU.music ? 0.55 : 0, c.currentTime, 0.3);
    if (A.mood > AU.lvl) {
      AU.lvl = A.mood;
      AU.hold = c.currentTime + 4;
    } else if (A.mood < AU.lvl && c.currentTime > AU.hold) {
      AU.lvl--;
      AU.hold = c.currentTime + 3;
    } // tension rises at once and falls slowly
    const L = AU.lvl,
      spb = 60 / [66, 84, 104, 132][L] / 4; // one sixteenth
    while (AU.next < c.currentTime + 0.25) {
      const t = AU.next,
        i = AU.step++,
        bar = i >> 4,
        k = i & 15;
      if (k === 0) {
        const r = [55, 55, 49, 51.91][bar & 3];
        mnote(r, spb * 16.5, 'sine', 0.2, t);
        mnote(r * 1.5, spb * 16.5, 'triangle', 0.035, t, 500);
      } // drone
      if (L === 0) {
        if (k === 0 || k === 10) mnote(SCALE[(bar * 3 + k) % 7] * 2, 1.8, 'sine', 0.035, t);
      }
      if (L >= 1) {
        if (k % 8 === 0) mnote(62, 0.16, 'sine', 0.28, t);
        if (k % 8 === 2) mnote(58, 0.14, 'sine', 0.16, t);
        if (k === 4 || k === 12) mnote(SCALE[(bar + k) % 5] * 2, 0.5, 'triangle', 0.04, t, 1200);
      } // heartbeat
      if (L >= 2) {
        if (k % 2 === 0) mnote(SCALE[[0, 0, 3, 0, 2, 0, 4, 3][k >> 1]], spb * 1.6, 'sawtooth', 0.07, t, 420);
        if (k % 4 === 2) mnote(7000, 0.03, 'square', 0.012, t);
      } // bass line and a tick
      if (L >= 3) {
        if (k % 4 === 0) mnote(48, 0.12, 'sine', 0.4, t);
        mnote(SCALE[[0, 5, 0, 4, 0, 5, 0, 6][k & 7]] * 2, spb * 0.9, 'square', 0.03, t, 1800);
        if (k === 0 && (bar & 1) === 0) mnote(880, 0.5, 'sawtooth', 0.03, t, 1500);
      } // drive
      AU.next += spb;
    }
  }
  setInterval(musicTick, 80);

  // ---------------- setup ----------------
  function boot() {
    const cv = $('cv');
    A.cv = cv;
    try {
      A.r = new G.render.Renderer(cv);
    } catch (e) {
      $('fatal').textContent = 'This device cannot run the game: ' + e.message;
      $('fatal').style.display = 'block';
      return;
    }
    A.cam = new G.cam.Camera();
    resize();
    window.addEventListener('resize', resize);
    setupInput();
    setupUI();
    let seed = 0,
      log = [];
    try {
      const sv = JSON.parse(localStorage.getItem('silentthaw.save') || 'null');
      if (sv && sv.v === 2) {
        seed = sv.seed;
        log = sv.log;
      }
    } catch (e) {
      /* no storage */
    }
    const q = new URLSearchParams(location.search);
    if (q.get('seed')) {
      seed = parseInt(q.get('seed'), 10) >>> 0;
      log = [];
    }
    if (!seed) seed = freshSeed();
    startGame(seed, log, !log.length);
    requestAnimationFrame(frame);
  }
  function freshSeed() {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return (a[0] % 900000) + 100000;
  }
  function defaultZoom() {
    return A.cam.h > A.cam.w ? 12.5 : 10.5;
  }
  function startGame(seed, log, brief) {
    A.g = Gm.newGame(seed, { yard: 1 });
    A.focus = null;
    A.fq = [];
    A.slow = false;
    A.faceD = null;
    A.aimD = null;
    A.fire = 0;
    A.play = false;
    A.pend = [];
    A.pauseN = A.g.s.pauseN | 0;
    A.prev = null;
    chainClear();
    A.run = null;
    clearAim();
    A.replay = null;
    for (const c of log) {
      if (!Gm.cmd(A.g, c)) break;
      Gm.runToRest(A.g);
    }
    A.g.fx = [];
    /* from here on the game reports its hits for drawing */ A.sc = SCN.build(A.g);
    A.entSeen = A.g.s.ents.length;
    A.trails.length = 0;
    A.prevF = new Float64Array(A.g.w.F.length);
    A.prevF.set(A.g.w.F);
    const p = opPos();
    A.cam.tx = p[0];
    A.cam.tz = p[1] + 5;
    A.cam.zoom = defaultZoom();
    A.cam.yaw = Math.PI;
    A.cam.update();
    A.cam.clamp();
    A.lastRadio = A.g.s.radio.length;
    A.verb = 0;
    A.follow = true;
    A.routes = {};
    A.bubbles = [];
    A.barkSeen = A.g.s.barkN;
    A.part = 0;
    A.nOut = -1;
    A.lastHp = undefined;
    if (brief) showBrief();
    else hideModal();
    refreshHUD();
    save();
  }
  // HITS MADE VISIBLE: a round into one of the dead throws green blood from where it went in (a splash back toward the shooter) and, if it came out, a
  // spray on along its line from the exit; the drops fly and land as SCN.fxBlood works out. A round into the ground kicks up dust and leaves a hole; into
  // metal it throws sparks; into anything else, dust. Drawn only.
  function fxDrain(g) {
    if (!g.fx || !g.fx.length) return;
    for (const f of g.fx) {
      const p = f.p,
        d = f.d,
        E = 0.5 * (f.m || 0.003) * (f.v || 0) * (f.v || 0);
      if (f.k === 'zin') {
        SCN.fxBlood(
          p[0],
          p[1],
          p[2],
          -d[0],
          -d[1] + 0.3,
          -d[2],
          Math.min(14, 3 + Math.round(E / 60)),
          1.2 + Math.min(2.5, E / 400),
          A.sc,
          true,
        );
      } else if (f.k === 'zout') {
        SCN.fxBlood(
          p[0],
          p[1],
          p[2],
          d[0],
          d[1] + 0.15,
          d[2],
          Math.min(40, 8 + Math.round(f.v / 12)),
          Math.min(14, 2.5 + f.v * 0.025),
          A.sc,
          false,
        );
        SCN.fxPuff(p[0], p[1] - 0.05, p[2], 2, 0.35, 0.3, 0.5, 0.12);
      } else if (f.k === 'hit') {
        const l = Math.hypot(d[0], d[1], d[2]) || 1;
        if (f.ground) {
          SCN.fxPuff(p[0], 0.02, p[2], 4, 0.45, 0.82, 0.86, 0.9);
          (A.sc.marks || (A.sc.marks = [])).push([p[0], p[2], 0.035]);
          if (A.sc.marks.length > 200) A.sc.marks.shift();
        } else if (f.metal) SCN.fxSpark(p[0] - (d[0] / l) * 0.02, p[1], p[2] - (d[2] / l) * 0.02, 10, 1, 0.8, 0.4);
        else {
          SCN.fxPuff(p[0], p[1] - 0.1, p[2], 3, 0.4, 0.7, 0.68, 0.62);
          SCN.fxSpark(p[0], p[1], p[2], 3, 0.9, 0.85, 0.7);
        }
      }
    }
    g.fx.length = 0;
  }
  function save() {
    try {
      localStorage.setItem('silentthaw.save', JSON.stringify({ v: 2, seed: A.g.s.seed, log: A.g.s.log }));
    } catch (e) {
      /* ignore */
    }
  }
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth,
      h = window.innerHeight;
    A.cv.width = Math.round(w * dpr);
    A.cv.height = Math.round(h * dpr);
    A.cv.style.width = w + 'px';
    A.cv.style.height = h + 'px';
    A.cam.resize(w, h);
  }

  // ---------------- aiming ----------------
  function opBody() {
    const g = A.g,
      o = Gm.op(g);
    return o.hidden >= 0 ? g.s.ents[o.hidden].b : o.b;
  }
  function opPos() {
    const b = opBody(),
      F = A.g.w.F;
    return [F[b * S], F[b * S + 2]];
  }
  function PG() {
    return A.vg || A.g;
  } // the game the next aim is planned on: the copy at the end of the chain, or the real one
  function aimPos() {
    const g = PG(),
      o = Gm.op(g),
      b = o.hidden >= 0 ? g.s.ents[o.hidden].b : o.b;
    return [g.w.F[b * S], g.w.F[b * S + 2]];
  }
  function opScreen() {
    const p = aimPos();
    return A.cam.project(p[0], 0.9, p[1]);
  }
  // ---------------- chain: several actions planned one after another, then run in one go ----------------
  function chainClear() {
    if (A.chain && A.chain.length) A.uiKey = '';
    A.chain = [];
    A.vg = null;
  }
  function chainStep(c, verb, pv) {
    // run one step on the copy and note where it ends
    if (!A.vg) A.vg = Gm.forkGame(A.g);
    const v = A.vg,
      ap0 = v.s.ap,
      sel0 = v.s.sel,
      from = aimPos();
    if (!Gm.cmdSync(v, c)) return false;
    const o = v.s.ents[v.s.ops[sel0]],
      b = o.hidden >= 0 ? v.s.ents[o.hidden].b : o.b,
      end = [v.w.F[b * S], v.w.F[b * S + 2]];
    let nz = 0;
    if (pv) for (const n of pv.noise) if (n[2] > nz) nz = n[2];
    A.chain.push({
      c,
      verb,
      cost: v.s.sel === sel0 ? ap0 - v.s.ap : ap0,
      from,
      end,
      path: pv ? Array.from(pv.path) : [],
      noise: nz,
      dead: !Gm.alive(o),
      cov: Gm.alive(o) && o.hidden < 0 ? Gm.coverWorst(Gm.coverAt(v, end[0], end[1], o.stance | 0, o.b)) : -2,
    });
    return true;
  }
  function chainAdd() {
    // put the aimed action in the chain; the next aim starts where it ends
    if (!A.aim || !canAim()) return false;
    const p = aimPart();
    if (aimCost() > PG().s.ap) {
      showRadio('HALDEN', 'Not enough points left for that step.');
      return false;
    }
    const c = p ? ['a', A.verb, A.aim[0], A.aim[1], p] : ['a', A.verb, A.aim[0], A.aim[1]],
      pv = Gm.preview(PG(), A.verb, A.aim[0], A.aim[1], p);
    const ok = chainStep(c, A.verb, pv);
    if (!ok) chainRebuild();
    clearAim();
    A.uiKey = '';
    SFX.blip();
    return ok;
  }
  function chainRebuild() {
    const old = A.chain || [];
    A.chain = [];
    A.vg = null;
    for (const st of old) {
      const pv = Gm.preview(PG(), st.verb, st.c[2], st.c[3], st.c[4] || 0);
      if (!chainStep(st.c, st.verb, pv)) break;
    }
    A.uiKey = '';
  }
  function chainUndo() {
    if (A.aim) {
      clearAim();
      return;
    }
    if (A.chain.length) {
      A.chain.pop();
      chainRebuild();
    }
  }
  function chainFull() {
    const v = A.vg;
    return !!v && (v.s.sel !== A.g.s.sel || v.s.over || v.s.pick || v.s.phase !== 'player' || v.s.ap <= 0);
  }
  function chainCost() {
    let n = 0;
    for (const st of A.chain) n += st.cost;
    return n;
  }
  function alarmCount(g) {
    let n = 0;
    for (const e of g.s.ents) {
      if (
        (Gm.isG(e) && (e.st === ST.SUSP || e.st === ST.SEARCH || e.st === ST.ALERT)) ||
        (e.t === 'dead' && e.st === ST.HUNT)
      )
        n++;
    }
    return n;
  }
  function hpSum(g) {
    let n = 0;
    for (const c of Gm.opsOf(g)) n += Math.max(0, c.hp | 0);
    return n;
  }
  function chainGo() {
    // run every planned step in order. It stops by itself when an enemy notices or a character is hit
    if (A.aim && A.sticky && canAim() && !chainAdd()) return false;
    if (!A.chain.length) return false;
    const cmds = A.chain.map((st) => st.c);
    chainClear();
    clearAim();
    A.run = { cmds, alarm: alarmCount(A.g), hp: hpSum(A.g), n: cmds.length };
    return true;
  }
  function chainTick() {
    const R = A.run,
      g = A.g,
      s = g.s;
    if (!R || s.res) return;
    const done = R.n - R.cmds.length;
    let why = '';
    if (s.over || s.pick || s.phase !== 'player') why = 'x';
    else if (done && alarmCount(g) > R.alarm) why = 'An enemy noticed.';
    else if (done && hpSum(g) < R.hp) why = 'Someone is hit.';
    if (!why && R.cmds.length) {
      A.inRun = true;
      const ok = doCmd(R.cmds.shift());
      A.inRun = false;
      if (!ok) why = 'A step was refused.';
      else if (R.cmds.length) return;
    }
    if (why && why !== 'x' && R.cmds.length + (why === 'A step was refused.' ? 1 : 0) > 0)
      showRadio('HALDEN', 'Chain stopped after ' + done + ' of ' + R.n + '. ' + why);
    A.run = null;
    A.uiKey = '';
  }
  // with time running, the slices of running time do not count as something going on: aiming and orders stay open through them
  function RB(s) {
    return !!(s.res && !(s.live && s.res.slice));
  }
  function canAim() {
    const g = A.g;
    return (
      !RB(g.s) &&
      !g.s.over &&
      !g.s.pick &&
      !A.modal &&
      g.s.phase === 'player' &&
      !A.run &&
      !chainFull() &&
      PG().s.ap > 0 &&
      !A.replay &&
      Gm.availableVerbs(PG()).indexOf(A.verb) >= 0 &&
      !NOAIM[A.verb]
    );
  }
  const NOAIM = {
    [VERB.HIDE]: 1,
    [VERB.FREE]: 1,
    [VERB.BOX]: 1,
    [VERB.GRAB]: 1,
    [VERB.HOLDUP]: 1,
    [VERB.CHOKE]: 1,
    [VERB.TALK]: 1,
    [VERB.WATCH]: 1,
    [VERB.SEARCH]: 1,
    [VERB.MED]: 1,
    [VERB.LEAVE]: 1,
    [VERB.LOOT]: 1,
    [VERB.PRY]: 1,
    [VERB.LIFT]: 1,
  };
  const isShot = (v) => v === VERB.DART || v === VERB.HEAVY || v === VERB.RIFLE || v === VERB.W1 || v === VERB.W2;
  const isGunV = (g, v) => {
    if (v !== VERB.W1 && v !== VERB.W2) return false;
    const wp = g.s.kit.ready[v - VERB.W1];
    return !!wp && Gm.WPN[wp.id].c === 'gun';
  };
  function vname(g, v) {
    if (v === VERB.LIFT) {
      const c = Gm.liftChance(g);
      return 'Lift' + (c ? ' ' + c.p + '%' : '');
    }
    if (v === VERB.PRY) {
      const c = Gm.pryChance(g);
      return 'Pry' + (c ? ' ' + c.p + '%' : '');
    }
    if (v === VERB.W1 || v === VERB.W2) {
      const wp = g.s.kit.ready[v - VERB.W1];
      return wp ? Gm.WPN[wp.id].n : 'Empty';
    }
    return Gm.VERBN[v];
  }
  // the body part called for the shot in hand, or 0 when the aim is not on a jointed enemy
  function aimPart() {
    return A.part && A.aim && isShot(A.verb) && Gm.aimExtra(PG(), A.verb, A.aim[0], A.aim[1], A.part) >= 0 ? A.part : 0;
  }
  function aimCost() {
    const p = aimPart();
    return Gm.vcost(PG(), A.verb) + (p ? Gm.aimExtra(PG(), A.verb, A.aim[0], A.aim[1], p) : 0);
  }
  function verbRange(v) {
    const g = PG(),
      o = Gm.op(g);
    if (v === VERB.MOVE || v === VERB.DRAG) return Gm.dashMax(g) * (o.hidden >= 0 ? 0.6 : 1);
    if (v === VERB.DECOY || v === VERB.CHARGE) return 14;
    if (v === VERB.SHOVE) return 1.56;
    return 0;
  }
  function setAimWorld(wx, wz, sticky) {
    const p = aimPos();
    let ax = wx - p[0],
      az = wz - p[1];
    const l = Math.hypot(ax, az);
    if (l < 0.3) return;
    const mx = verbRange(A.verb) || (A.verb === VERB.TAG ? 30 : 26),
      mn = A.verb === VERB.SHOVE ? 1.56 : 0;
    let d = Math.min(l, mx);
    if (mn) d = mn;
    ax = (ax / l) * d;
    az = (az / l) * d;
    A.aim = Gm.quantAim(ax, az);
    A.aimW = [p[0] + ax, p[1] + az];
    if (sticky) A.sticky = true;
    A.uiKey = '';
  }
  function setAimScreen(x, y, sticky) {
    // a tap on a figure's drawn body aims at that figure: a point on its chest or head lies over ground well behind it
    if (isShot(A.verb)) {
      const g = A.g,
        w = g.w,
        F = w.F,
        I = w.I,
        NI = G.core.NI,
        IO = G.core.IO,
        SS = G.core.S;
      let best = null,
        bd = 48 * 48;
      for (const e of g.s.ents) {
        if (!(e.rig || e.t === 'zdead') || !Gm.alive(e) || e.t === 'op' || !e.parts || !(I[e.b * NI + IO.FL] & 1))
          continue;
        for (const b of e.parts) {
          const q = A.cam.project(F[b * SS], F[b * SS + 1], F[b * SS + 2]);
          const d = (q[0] - x) * (q[0] - x) + (q[1] - y) * (q[1] - y);
          if (d < bd) {
            bd = d;
            best = e;
          }
        }
      }
      if (best) {
        setAimWorld(F[best.b * SS], F[best.b * SS + 2], sticky);
        return;
      }
    }
    const wpt = A.cam.unproject(x, y, 0);
    setAimWorld(wpt[0], wpt[2], sticky);
  }
  function clearAim() {
    A.aim = null;
    A.aimW = null;
    A.sticky = false;
    A.prev = null;
    A.prevKey = '';
    A.uiKey = '';
  }
  function reAim() {
    if (A.aimW && canAim()) {
      const w = A.aimW,
        st = A.sticky;
      A.prevKey = '';
      setAimWorld(w[0], w[1], st);
    } else clearAim();
  }
  function confirmAim() {
    if (!A.aim || !canAim()) return false;
    if (A.chain.length) return chainGo();
    const p = aimPart();
    if (p && aimCost() > A.g.s.ap) {
      showRadio('HALDEN', 'A called shot costs one more point than is left.');
      return false;
    }
    const ok = doCmd(p ? ['a', A.verb, A.aim[0], A.aim[1], p] : ['a', A.verb, A.aim[0], A.aim[1]]);
    clearAim();
    return ok;
  }
  function retScreen() {
    // where the reticle sits on screen
    if (!A.aimW) return null;
    let x = A.aimW[0],
      z = A.aimW[1];
    if (A.prev && A.prev.path.length >= 3 && A.verb !== VERB.SHOVE) {
      const P = A.prev.path;
      x = P[P.length - 3];
      z = P[P.length - 1];
    }
    return A.cam.project(x, 0.1, z);
  }
  // THE MOVEMENT STICK (time running): a thumb stick at the bottom left. Its push, in screen directions, is turned into the world's directions
  // through the camera each slice, so up on the stick is up the screen however the view is turned. WASD or the arrows do the same on a keyboard
  // (a jog; with Shift a sprint). Pushing it while paused presses Play.
  const KEYS = {};
  function stickVec() {
    // the stick's push as the slice command wants it: world x and z, -100 to 100, or null
    let dx = 0,
      dy = 0,
      r = 0;
    if (A.stickS) {
      dx = A.stickS[0];
      dy = A.stickS[1];
      r = A.stickS[2];
    } else {
      dx = (KEYS.d || KEYS.arrowright ? 1 : 0) - (KEYS.a || KEYS.arrowleft ? 1 : 0);
      dy = (KEYS.s || KEYS.arrowdown ? 1 : 0) - (KEYS.w || KEYS.arrowup ? 1 : 0);
      if (dx || dy) r = KEYS.shift ? 1 : 0.5;
    }
    if (!r || (!dx && !dy)) return null;
    const c = A.cam,
      a = c.unproject(c.w / 2, c.h / 2, 0),
      l = Math.hypot(dx, dy),
      b = c.unproject(c.w / 2 + (dx / l) * 60, c.h / 2 + (dy / l) * 60, 0),
      wx = b[0] - a[0],
      wz = b[2] - a[2],
      wl = Math.hypot(wx, wz) || 1;
    return [Math.round((wx / wl) * r * 100), Math.round((wz / wl) * r * 100)];
  }
  function setupStick(sid, slot) {
    const el = $(sid),
      kn = el.firstChild;
    let id = null;
    const at = (e) => {
      const R = el.getBoundingClientRect(),
        cx = R.left + R.width / 2,
        cy = R.top + R.height / 2,
        mx = R.width * 0.38;
      let dx = e.clientX - cx,
        dy = e.clientY - cy;
      const l = Math.hypot(dx, dy);
      if (l > mx) {
        dx *= mx / l;
        dy *= mx / l;
      }
      kn.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      const r = Math.min(1, l / mx);
      A[slot] = r < 0.12 ? null : [dx, dy, r];
      if (A[slot] && !A.play && A.g.s.live === 1 && !A.g.s.over) togglePlay();
    };
    el.addEventListener('pointerdown', (e) => {
      id = e.pointerId;
      el.setPointerCapture(id);
      at(e);
      e.preventDefault();
      e.stopPropagation();
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerId === id) {
        at(e);
        e.preventDefault();
      }
    });
    const up = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      A[slot] = null;
      kn.style.transform = '';
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
    /* leaving the page (switching apps, the screen locking) can swallow the finger's lift: the stick lets go then, so it is never left held */
    const free = () => {
      id = null;
      A[slot] = null;
      kn.style.transform = '';
    };
    window.addEventListener('blur', free);
    window.addEventListener('pagehide', free);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) free();
    });
  }
  // TWO-STICK PLAY. Left stick moves Rook, right stick turns him and points the ready weapon; a line on the ground shows the aim and its chance.
  // ATTACK fires or swings along it at once. FOCUS stops time on the target: tap parts to call shots (each spends focus), FIRE plays them out slowed.
  function twinTarget(g, dir) {
    // the figure nearest the aim line, within 25 degrees and 25 m
    const s = g.s,
      w = g.w,
      o = Gm.op(g),
      ox = w.F[o.b * S],
      oz = w.F[o.b * S + 2];
    let best = null,
      bs = 1e9;
    for (const e of s.ents) {
      if (e.t !== 'zdead' || !Gm.alive(e) || e.st === ST.DOWN) continue;
      const dx = w.F[e.b * S] - ox,
        dz = w.F[e.b * S + 2] - oz,
        l = Math.hypot(dx, dz);
      if (l > 25 || l < 0.1) continue;
      const c = dir ? (dx * dir[0] + dz * dir[1]) / l : 1;
      if (c < 0.9) continue;
      const sc = l * (2 - c);
      if (sc < bs) {
        bs = sc;
        best = e;
      }
    }
    return best;
  }
  // THE CARRIED RETICLE, after coldsnap's direct control of a unit: the aim is a point held as an offset from Rook. The right stick steers it at up to 14 m/s and it stays put when let go, so walking carries it along;
  // the mouse sets it where it points. It keeps within 25 m. Within 4 m of one of the dead it locks on, and the lock holds until the raw point moves more than 4 m off it.
  const RET = { speed: 14, r: 25, snap: 4 };
  function retDead(g, x, z) {
    const s = g.s,
      w = g.w;
    let best = null,
      bd = RET.snap;
    const tg = A.tag != null ? s.ents[A.tag] : null;
    if (tg && Gm.alive(tg) && tg.st !== ST.DOWN && Math.hypot(w.F[tg.b * S] - x, w.F[tg.b * S + 2] - z) < RET.snap)
      return tg;
    /* the tagged one wins */ for (const e of s.ents) {
      if (e.t !== 'zdead' || !Gm.alive(e) || e.st === ST.DOWN) continue;
      const d = Math.hypot(w.F[e.b * S] - x, w.F[e.b * S + 2] - z);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    return best;
  }
  function retStep(g, dt) {
    // moves the reticle for this frame and works out the lock
    const w = g.w,
      o = Gm.op(g);
    if (!o) return;
    const ox = w.F[o.b * S],
      oz = w.F[o.b * S + 2],
      c = A.cam;
    if (!A.ret) {
      const t = twinTarget(g, null);
      A.ret = t ? [w.F[t.b * S] - ox, w.F[t.b * S + 2] - oz] : [0, 6];
    }
    if (A.aimS) {
      const a = c.unproject(c.w / 2, c.h / 2, 0),
        l = Math.hypot(A.aimS[0], A.aimS[1]) || 1,
        b = c.unproject(c.w / 2 + (A.aimS[0] / l) * 60, c.h / 2 + (A.aimS[1] / l) * 60, 0),
        wx = b[0] - a[0],
        wz = b[2] - a[2],
        wl = Math.hypot(wx, wz) || 1,
        v = RET.speed * A.aimS[2] * dt;
      A.ret[0] += (wx / wl) * v;
      A.ret[1] += (wz / wl) * v;
      A.mouseAim = null;
    } else if (A.mouseAim) {
      const m = c.unproject(A.mouseAim[0], A.mouseAim[1], 0);
      A.ret = [m[0] - ox, m[2] - oz];
    }
    const l = Math.hypot(A.ret[0], A.ret[1]);
    if (l > RET.r) {
      A.ret[0] *= RET.r / l;
      A.ret[1] *= RET.r / l;
    }
    for (let i = 0; i < 40; i++) {
      const q = c.project(ox + A.ret[0], 0, oz + A.ret[1]);
      if (q[0] > 24 && q[0] < c.w - 24 && q[1] > 96 && q[1] < c.h * 0.7) break;
      A.ret[0] *= 0.93;
      A.ret[1] *= 0.93;
    } /* and it stays on the screen, so it is always seen */
    {
      const tg = A.tag != null ? g.s.ents[A.tag] : null;
      if (!tg || !Gm.alive(tg) || tg.st === ST.DOWN) {
        if (A.tag != null && tg && !Gm.alive(tg)) A.tag = null;
        A.tagHold = false;
      } else if (A.tagHold) {
        const tx = w.F[tg.b * S] - ox,
          tz = w.F[tg.b * S + 2] - oz;
        if (Math.hypot(A.ret[0] - tx, A.ret[1] - tz) > RET.snap) A.tagHold = false;
        else A.ret = [tx, tz];
      }
    } /* a tag holds the aim on it while Rook moves, until the stick or mouse pulls it more than 4 m away */
    A.lock =
      A.tagHold && A.tag != null
        ? A.tag
        : null; /* no snap: the reticle never jumps onto a figure near it, and the shot goes to the spot under it. Only a tag (a deliberate choice) holds the aim on its figure's middle */
  }
  function tagAt(g, x, y) {
    // a tap on one of the dead tags it, if Rook can see it; a tap on the tagged one clears the tag. Returns true when the tap was used.
    const s = g.s,
      w = g.w,
      o = Gm.op(g);
    let best = null,
      bd = 46;
    for (const e of s.ents) {
      if (e.t !== 'zdead' || !Gm.alive(e)) continue;
      const q = A.cam.project(w.F[e.b * S], w.F[e.b * S + 1], w.F[e.b * S + 2]),
        d = Math.hypot(q[0] - x, q[1] - y);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    if (!best) return false;
    return tagEnt(g, best);
  }
  function tagEnt(g, e) {
    const o = Gm.op(g);
    if (A.tag === e.id) {
      A.tag = null;
      A.tagHold = false;
      SFX.blip();
      showRadio('ROOK', 'Tag off.');
      return true;
    }
    if (!Gm.los(g, o, e)) {
      showRadio('ROOK', "I can't see it from here.");
      return true;
    }
    A.tag = e.id;
    A.tagHold = true;
    const w = g.w;
    A.ret = [w.F[e.b * S] - w.F[o.b * S], w.F[e.b * S + 2] - w.F[o.b * S + 2]];
    A.mouseAim = null;
    SFX.blip();
    showRadio('ROOK', "Tagged. I'll keep my eyes on it.");
    return true;
  }
  function laserLine(g, t) {
    // [muzzle, end] of the laser in world space, or null when no gun is ready
    const o = Gm.op(g),
      v = twinVerb(g),
      dir = twinAimDir(g);
    if (!o || !v || !dir || v === VERB.GREN) return null;
    const wp = g.s.kit.ready[v - VERB.W1],
      W = Gm.WPN[wp.id];
    if (W.c !== 'gun') return null;
    const w = g.w,
      F = w.F;
    if (Gm.gunOk(g, o)) {
      const m = Gm.gunMuzzle(g, o, heldId(g));
      let T = 40;
      w.raycastSolid(m[0], m[1], m[2], m[3], m[4], m[5], T, o.b);
      if (w.rayT < T) T = w.rayT;
      if (m[4] < -1e-4) T = Math.min(T, -m[1] / m[4]);
      const cr = Gm.zOf(g);
      if (cr) {
        const hs = Gm.zLine(cr, m[0], m[1], m[2], [m[3], m[4], m[5]]);
        if (hs.length && hs[0].t0 < T) T = hs[0].t0;
      }
      return [[m[0], m[1], m[2]], [m[0] + m[3] * T, m[1] + m[4] * T, m[2] + m[5] * T], 0];
    } /* the yard: the beam leaves the real rifle's muzzle along its bore, wherever his hold has it */
    const oo = o.b * S,
      off = 0.45 + (o.stance === Gm.STANCE.PRONE ? 0.35 : 0),
      sx = F[oo] + dir[0] * off,
      sz = F[oo + 2] + dir[1] * off,
      sy = F[oo + 1] + F[oo + O.HY] * 0.55;
    const lk = A.lock != null ? g.s.ents[A.lock] : null;
    let rise = 0;
    if (lk) {
      const hd = Math.hypot(F[lk.b * S] - sx, F[lk.b * S + 2] - sz) || 0.01;
      rise = (F[lk.b * S + 1] - sy) / hd;
    } /* at the figure's middle, as the shot is solved to arrive there; else level, as a shot at bare ground is fired */
    const sp = Gm.spreadOf(g, o, wp.id),
      ea = sp * (0.6 * Math.sin(t / 650) + 0.4 * Math.sin(t / 270 + 1.7)),
      eb =
        sp *
        (0.6 * Math.sin(t / 540 + 0.9) +
          0.4 *
            Math.sin(
              t / 230 + 2.6,
            )); /* the beam wanders over the same spread the shot's error is drawn from (shown, not drawn from the game's dice) */
    let dx = dir[0] - dir[1] * ea,
      dz = dir[1] + dir[0] * ea,
      dy = rise + eb;
    const l = Math.hypot(dx, dy, dz);
    dx /= l;
    dy /= l;
    dz /= l;
    let T = 40;
    w.raycastSolid(sx, sy, sz, dx, dy, dz, T, o.b);
    if (w.rayT < T) T = w.rayT;
    if (dy < -1e-4) T = Math.min(T, -sy / dy);
    for (const ze of Gm.zEnts(g)) {
      const cr = Gm.zOf(g, ze);
      const hs = Gm.zLine(cr, sx, sy, sz, [dx, dy, dz]);
      if (hs.length && hs[0].t0 < T) T = hs[0].t0;
    }
    return [[sx, sy, sz], [sx + dx * T, sy + dy * T, sz + dz * T], sp * T];
  }
  function twinAimDir(g) {
    // world direction of the aim: toward the locked figure, else toward the reticle
    const w = g.w,
      o = Gm.op(g);
    if (!o || !A.ret) return A.aimD || null;
    const lk = A.lock != null ? g.s.ents[A.lock] : null;
    const dx = lk ? w.F[lk.b * S] - w.F[o.b * S] : A.ret[0],
      dz = lk ? w.F[lk.b * S + 2] - w.F[o.b * S + 2] : A.ret[1],
      l = Math.hypot(dx, dz);
    if (l > 0.05) A.aimD = [dx / l, dz / l];
    return A.aimD || null;
  }
  function twinAimQ(g, dir) {
    // the quantised aim the game takes: at the locked figure, else at the reticle point itself
    const w = g.w,
      o = Gm.op(g),
      lk = A.lock != null ? g.s.ents[A.lock] : null;
    let dx, dz;
    if (lk) {
      dx = w.F[lk.b * S] - w.F[o.b * S];
      dz = w.F[lk.b * S + 2] - w.F[o.b * S + 2];
    } else if (A.ret && Math.hypot(A.ret[0], A.ret[1]) > 0.5) {
      dx = A.ret[0];
      dz = A.ret[1];
    } else {
      dx = dir[0] * 12;
      dz = dir[1] * 12;
    }
    return Gm.quantAim(dx, dz);
  }
  function heldId(g) {
    const v = twinVerb(g),
      wp = v && v !== VERB.GREN ? g.s.kit.ready[v - VERB.W1] : null;
    return wp ? wp.id : null;
  } // the weapon in his hands
  function twinVerb(g) {
    const k = g.s.kit,
      i = A.wsel | 0;
    if (i === 2) {
      if (k.thr.gren > 0) return VERB.GREN;
      A.wsel = 0;
      return twinVerb(g);
    }
    return k.ready[i] ? VERB.W1 + i : k.ready[1 - i] ? VERB.W1 + 1 - i : 0;
  }
  // the spot aimed at, in the world: the locked figure's middle, else the ground under the reticle (the top of whatever is there). Returned as the line from the
  // rifle's muzzle: [up or down (hundred-thousandths of a radian), range (cm), direction across the ground x and z (ten-thousandths)], or null without a held rifle
  function aimSpot(g, dir) {
    const o = Gm.op(g);
    if (!o || !Gm.gunOk(g, o)) return null;
    const w = g.w,
      F = w.F,
      lk = A.lock != null ? g.s.ents[A.lock] : null,
      ob = o.b * S;
    let tx, ty, tz;
    if (lk) {
      tx = F[lk.b * S];
      ty = F[lk.b * S + 1];
      tz = F[lk.b * S + 2];
    } else {
      const R = A.ret && Math.hypot(A.ret[0], A.ret[1]) > 0.5 ? A.ret : [dir[0] * 12, dir[1] * 12];
      tx = F[ob] + R[0];
      tz = F[ob + 2] + R[1];
      const hb = w.raycastSolid(tx, 6, tz, 0, -1, 0, 6, o.b);
      ty = hb >= 0 ? 6 - w.rayT : 0;
    }
    const m0 = Gm.gunMuzzle(g, o, heldId(g)),
      m = [m0[0] - m0[3] * 1.2, m0[1] - m0[4] * 1.2, m0[2] - m0[5] * 1.2],
      hx = tx - m[0],
      hz = tz - m[2],
      hl = Math.hypot(hx, hz);
    if (hl < 0.3)
      return null; /* from the shoulder pocket the bore turns about, so the line holds however the rifle is tipped */
    return [
      Math.round(Math.atan2(ty - m[1], hl) * 1e5),
      Math.round(hl * 100),
      Math.round((hx / hl) * 10000),
      Math.round((hz / hl) * 10000),
    ];
  }
  function twinSlice(g, sv) {
    const dir = twinAimDir(g),
      fast = true || (Gm.op(g) && Gm.op(g).stk) || A.aimS || A.slow || A.fire || A.fireHeld;
    const rdy =
      A.aimS ||
      A.fire ||
      A.fireHeld ||
      A.focus ||
      A.slow ||
      (A.fq && A.fq.length) ||
      performance.now() - (A.readyT || -1e9) < 1200 ||
      (A.lastPT === 'mouse' && !sv);
    /* he faces the aim only while readying to fire (or on desktop, standing with the mouse); otherwise he faces where he walks */ const c =
      [
        'w',
        fast ? 6 : Gm.LIVE.slice,
        sv ? sv[0] : 0,
        sv ? sv[1] : 0,
        dir && rdy ? Math.round(dir[0] * 100) : 0,
        dir && rdy ? Math.round(dir[1] * 100) : 0,
      ];
    {
      const T = dir && rdy ? aimSpot(g, dir) : null;
      if (T) {
        c.push(0, 0, 0, 0, T[0], T[1]);
        c[4] = T[2];
        c[5] = T[3];
      }
    } /* the rifle goes onto the very spot aimed at: from its muzzle, up or down as well as round */
    let part = 0,
      fire = A.fire || A.fireHeld;
    if (A.fq && A.fq.length && !(g.s.cool > 0)) {
      part = A.fq[0].p;
      fire = 1;
    }
    if (A.mgShot && !(g.s.cool > 0)) {
      const v = twinVerb(g);
      if (v) {
        const M2 = A.mgShot;
        c.length = 6;
        c[4] = Math.round(M2.q[0] / 100);
        c[5] = Math.round(M2.q[1] / 100);
        c.push(v, M2.q[0], M2.q[1], M2.p, M2.fy, M2.fr);
        A.mgShot = null;
        A.fire = 0;
        return c;
      }
      A.mgShot = null;
    } /* a FOCUS shot: along the line picked in the panel */
    if (A.mg) {
      const t2 = g.s.ents[A.mg.t],
        o2 = Gm.op(g);
      if (t2 && o2) {
        const dx = g.w.F[t2.b * S] - g.w.F[o2.b * S],
          dz = g.w.F[t2.b * S + 2] - g.w.F[o2.b * S + 2],
          l = Math.hypot(dx, dz) || 1;
        c[4] = Math.round((dx / l) * 100);
        c[5] = Math.round((dz / l) * 100);
      }
    } /* in FOCUS he brings the rifle onto the target */
    if (fire && dir && !(g.s.cool > 0)) {
      const v = twinVerb(g);
      if (v) {
        const q = A.fq && A.fq.length ? A.fq[0].q : twinAimQ(g, dir);
        if (c.length > 6) {
          c[6] = v;
          c[7] = q[0];
          c[8] = q[1];
          c[9] = part;
        } else c.push(v, q[0], q[1], part);
        if (A.fq && A.fq.length) A.fq.shift();
        A.fire = 0;
        A.kx -= dir[0] * 0.3;
        A.kz -= dir[1] * 0.3;
      }
    }
    if (A.slow) {
      const o3 = Gm.op(g),
        fly = !!o3 && g.s.ents.some((e) => e.t === 'proj' && e.k === 'rifle' && e.st === ST.OK && e.by === o3.id);
      if ((!A.fq || !A.fq.length) && !A.mgShot && !g.s.pf && !g.s.burst && !fly) {
        A.slowT = (A.slowT | 0) + 1;
        if (A.slowT > 1) {
          A.slow = false;
          A.slowT = 0;
          AU.rate = 1;
        }
      } else A.slowT = 0;
    } /* slowed until the shot is off and every round of it has struck or is spent (version 65) */
    {
      const o3 = Gm.op(g);
      if (c[4] || c[5]) A.faceD = [c[4], c[5]];
    } /* no strafe: walking with the left stick turns him the way he walks (version 65's strafe taken out; it was the else branch here that sent his last facing with each slice) */
    return c;
  }
  function twinAimShow(g) {
    // the aim line on the ground: the game's own preview and chance, drawn as for a tapped aim
    if (A.g.s.live !== 2 || A.focus) return;
    const dir = twinAimDir(g),
      v = twinVerb(g);
    if (!dir || !v) {
      if (A.aim) clearAim();
      return;
    }
    A.verb = v;
    const q = twinAimQ(g, dir);
    A.aim = [q[0], q[1]];
    A.aimW = null;
    A.sticky = false;
    A.part = 0;
  }
  function focusOpen() {
    const g = A.g,
      dir = twinAimDir(g),
      t =
        (A.tag != null && Gm.alive(g.s.ents[A.tag]) ? g.s.ents[A.tag] : null) ||
        (A.lock != null ? g.s.ents[A.lock] : null) ||
        twinTarget(g, dir) ||
        twinTarget(g, null),
      v = twinVerb(g);
    if (!t || !v || Gm.WPN[g.s.kit.ready[v - VERB.W1].id].c !== 'gun') {
      showRadio('ROOK', !v ? 'Nothing in my hands.' : !t ? 'Nothing to focus on.' : 'Focus is for guns.');
      return;
    }
    const w = g.w,
      o = Gm.op(g),
      q = Gm.quantAim(w.F[t.b * S] - w.F[o.b * S], w.F[t.b * S + 2] - w.F[o.b * S + 2]);
    A.focus = { t: t.id, q: [] };
    A.fq = [];
    A.verb = v;
    A.aim = [q[0], q[1]];
    A.sticky = true;
    A.part = 0;
    A.prevKey = '';
    A.pw = null;
    A.cam.tx += (w.F[t.b * S] - A.cam.tx) * 0.5;
    A.cam.tz += (w.F[t.b * S + 2] + 2 - A.cam.tz) * 0.5;
    SFX.blip();
    refreshHUD();
  }

  // FOCUS (two-stick play) is a small aiming game. Pressing it slows time to a quarter and opens a panel: the target as Rook sees it from his eye, worked out by
  // casting lines from his eye through every point of the panel onto its real body (so parts hidden behind its own body or behind cover show as hidden), each part
  // with its chance to hit and its health. A reticle starts at a random point; the aim stick (or the mouse) steers it and it sways as his hold does; FIRE shoots
  // along the line under it. The panel's size, grid and reticle speed are my choices.
  const MG = { rate: 0.12, gw: 48, gh: 72, cw: 160, ch: 240, sp: 200, upd: 200 };
  const FSLOW = 0.12; // shots fired from FOCUS play at this rate until their rounds land: the same as the panel itself (0.2 before version 65)
  const MGP = [
    null,
    ['head', 'head'],
    ['body', 'torso'],
    ['right arm', 'Rarm'],
    ['right leg', 'Rleg'],
    ['left arm', 'Larm'],
    ['left leg', 'Lleg'],
  ];
  const MGL = (i) =>
    i === 16
      ? 1
      : i === 0 || i === 13 || i === 17 || i === 18
        ? 2
        : i === 15 || i === 20
          ? 3
          : i >= 7 && i <= 12
            ? 4
            : i === 14 || i === 19
              ? 5
              : i >= 1 && i <= 6
                ? 6
                : 0;
  function mgTarget(g) {
    const dir = twinAimDir(g);
    return (
      (A.tag != null && Gm.alive(g.s.ents[A.tag]) ? g.s.ents[A.tag] : null) ||
      (A.lock != null ? g.s.ents[A.lock] : null) ||
      twinTarget(g, dir) ||
      twinTarget(g, null)
    );
  }
  function mgOpen() {
    const g = A.g,
      s = g.s,
      v = twinVerb(g),
      t = mgTarget(g);
    if (!v || v === VERB.GREN || Gm.WPN[s.kit.ready[v - VERB.W1].id].c !== 'gun') {
      showRadio('ROOK', !v ? 'Nothing in my hands.' : 'Focus is for guns.');
      return;
    }
    if (!t || t.t !== 'zdead' || !Gm.zOf(g, t)) {
      showRadio('ROOK', 'Nothing to focus on.');
      return;
    }
    if ((s.focus == null ? Gm.FOCUS.max : s.focus) < Gm.FOCUS.cost) {
      showRadio('ROOK', 'Focus spent. It comes back with time.');
      return;
    }
    let el = $('mgp');
    if (!el) {
      el = document.createElement('div');
      el.id = 'mgp';
      el.innerHTML =
        '<div class="mgh">FOCUS <span></span></div><canvas width="' +
        MG.cw * 2 +
        '" height="' +
        MG.ch * 2 +
        '"></canvas><button id="mgfire">FIRE</button>';
      document.body.appendChild(el);
      const st = document.createElement('style');
      st.textContent =
        '#mgp{position:fixed;top:60px;left:50%;transform:translateX(-50%);width:' +
        (MG.cw + 16) +
        'px;padding:8px;background:rgba(10,14,20,.86);border:1px solid #e8b64c;border-radius:12px;z-index:30;text-align:center;touch-action:none}#mgp canvas{width:' +
        MG.cw +
        'px;height:' +
        MG.ch +
        'px;display:block;margin:4px auto;background:rgba(255,255,255,.04);border-radius:6px}#mgp .mgh{font:600 11px system-ui;letter-spacing:.12em;color:#f6d98a}#mgp .mgh span{color:#cfd6df;letter-spacing:0;font-weight:400}#mgfire{width:100%;height:44px;border-radius:10px;border:2px solid #ff6a4a;background:#5a1a12;color:#fff;font:700 15px system-ui;letter-spacing:.1em}';
      document.head.appendChild(st);
      const cv = el.querySelector('canvas');
      cv.addEventListener('pointermove', (e) => {
        if (A.mg && e.pointerType === 'mouse') {
          const R = cv.getBoundingClientRect();
          A.mg.mx = [e.clientX - R.left, e.clientY - R.top];
        }
      });
      $('mgfire').addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        mgFire();
      });
    }
    el.style.display = 'block';
    A.mg = {
      t: t.id,
      x: 12 + Math.random() * (MG.cw - 24),
      y: 12 + Math.random() * (MG.ch - 24),
      view: null,
      vt: -1e9,
      chT: -1e9,
      ch: {},
      mx: null,
    };
    A.readyT = performance.now();
    SFX.blip();
    refreshHUD();
  }
  function mgClose() {
    A.mg = null;
    const el = $('mgp');
    if (el) el.style.display = 'none';
    AU.rate = 1;
    refreshHUD();
  }
  // the view from Rook's eye: a frame round the target's body, and for each point of the panel the part its line meets first, or cover, or nothing
  function mgView(g) {
    const s = g.s,
      w = g.w,
      F = w.F,
      o = Gm.op(g),
      t = s.ents[A.mg.t],
      zm = Gm.zOf(g, t),
      cr = Gm.zCr(zm),
      ob = o.b * S;
    const m0 = Gm.gunOk(g, o) ? Gm.gunMuzzle(g, o, heldId(g)) : null,
      eye = m0
        ? [m0[0] - m0[3] * 1.2, m0[1] - m0[4] * 1.2 + 0.075, m0[2] - m0[5] * 1.2]
        : [F[ob], F[ob + 1] + F[ob + O.HY] * 0.65, F[ob + 2]];
    /* his eye at the scope, just above the bore's shoulder pocket */ let cx = 0,
      cy = 0,
      cz = 0,
      n = 0;
    const L = cr.links;
    for (const b of L) {
      if (cr.lost && cr.lost[b.nm]) continue;
      cx += b.pos.x / 4;
      cy += b.pos.y / 4;
      cz += b.pos.z / 4;
      n++;
    }
    cx /= n;
    cy /= n;
    cz /= n;
    let c = [cx - eye[0], cy - eye[1], cz - eye[2]];
    const d0 = Math.hypot(c[0], c[1], c[2]) || 1;
    c = c.map((v) => v / d0);
    let r = [c[1] * 0 - c[2] * 1, c[2] * 0 - c[0] * 0, c[0] * 1 - c[1] * 0];
    const rl = Math.hypot(r[0], r[1], r[2]) || 1;
    r = r.map((v) => v / rl);
    const u = [r[1] * c[2] - r[2] * c[1], r[2] * c[0] - r[0] * c[2], r[0] * c[1] - r[1] * c[0]];
    let ex = 0,
      ey = 0;
    for (const b of L) {
      if (cr.lost && cr.lost[b.nm]) continue;
      const v = [b.pos.x / 4 - eye[0], b.pos.y / 4 - eye[1], b.pos.z / 4 - eye[2]],
        dc = Math.max(0.3, v[0] * c[0] + v[1] * c[1] + v[2] * c[2]),
        rad = Math.max(b.hx, b.hy, b.hz) / 4 / dc;
      ex = Math.max(ex, Math.abs((v[0] * r[0] + v[1] * r[1] + v[2] * r[2]) / dc) + rad);
      ey = Math.max(ey, Math.abs((v[0] * u[0] + v[1] * u[1] + v[2] * u[2]) / dc) + rad);
    }
    ex *= 1.12;
    ey *= 1.12;
    if (ex * MG.ch > ey * MG.cw) ey = (ex * MG.ch) / MG.cw;
    else ex = (ey * MG.cw) / MG.ch; // the panel's own shape, the body filling it
    const idx = new Map();
    L.forEach((b, i) => idx.set(b, i));
    const grid = new Int8Array(MG.gw * MG.gh);
    for (let j = 0; j < MG.gh; j++)
      for (let i = 0; i < MG.gw; i++) {
        const tx = (((i + 0.5) / MG.gw) * 2 - 1) * ex,
          ty = (1 - ((j + 0.5) / MG.gh) * 2) * ey;
        let d = [c[0] + r[0] * tx + u[0] * ty, c[1] + r[1] * tx + u[1] * ty, c[2] + r[2] * tx + u[2] * ty];
        const dl = Math.hypot(d[0], d[1], d[2]);
        d = d.map((v) => v / dl);
        const hs = Gm.zLine(cr, eye[0], eye[1], eye[2], d);
        if (!hs.length) continue;
        const pt = MGL(idx.get(hs[0].b));
        if (!pt) continue;
        const hb = w.raycastSolid(eye[0], eye[1], eye[2], d[0], d[1], d[2], hs[0].t0, o.b);
        const cov = hb >= 0 && w.rayT < hs[0].t0 - 0.02 && w.I[hb * NI + IO.OW] !== t.id;
        grid[j * MG.gw + i] = cov ? -pt : pt;
      }
    return { eye, c, r, u, ex, ey, grid };
  }
  function mgDir(V, x, y) {
    const tx = ((x / MG.cw) * 2 - 1) * V.ex,
      ty = (1 - (y / MG.ch) * 2) * V.ey;
    const d = [
        V.c[0] + V.r[0] * tx + V.u[0] * ty,
        V.c[1] + V.r[1] * tx + V.u[1] * ty,
        V.c[2] + V.r[2] * tx + V.u[2] * ty,
      ],
      l = Math.hypot(d[0], d[1], d[2]);
    return d.map((v) => v / l);
  }
  function mgSway(g) {
    const o = Gm.op(g),
      V = A.mg.view;
    if (!o || !o.gun || !V) return [0, 0];
    const v = twinVerb(g),
      wp = v && v !== VERB.GREN ? g.s.kit.ready[v - VERB.W1] : null,
      sp = wp ? Gm.spreadOf(g, o, wp.id) : 0;
    return [((((o.gun.e[0] * sp) / V.ex) * MG.cw) / 2) * -1, (((-o.gun.e[1] * sp) / V.ey) * MG.ch) / 2];
  } // where his hold has the line this moment, in the panel
  function mgStep(g, dt) {
    const M = A.mg,
      s = g.s,
      t = s.ents[M.t],
      now = performance.now();
    if (!t || !Gm.alive(t) || t.st === ST.DOWN || s.over || !Gm.alive(Gm.op(g))) {
      mgClose();
      return;
    }
    if (now - M.vt > MG.upd) {
      M.view = mgView(g);
      M.vt = now;
    }
    if (now - M.chT > 500) {
      M.chT = now;
      const o = Gm.op(g),
        q = Gm.quantAim(g.w.F[t.b * S] - g.w.F[o.b * S], g.w.F[t.b * S + 2] - g.w.F[o.b * S + 2]),
        v = twinVerb(g);
      for (let p = 1; p <= 6; p++) {
        const h = v ? Gm.hitChance(g, v, q[0], q[1], p) : null;
        M.ch[p] = h ? h.p : null;
      }
    }
    if (A.aimS) {
      const l = Math.hypot(A.aimS[0], A.aimS[1]) || 1;
      M.x += (A.aimS[0] / l) * A.aimS[2] * MG.sp * dt;
      M.y += (A.aimS[1] / l) * A.aimS[2] * MG.sp * dt;
    } else if (M.mx) {
      const dx = M.mx[0] - M.x,
        dy = M.mx[1] - M.y,
        l = Math.hypot(dx, dy),
        m = MG.sp * 1.3 * dt;
      if (l > m) {
        M.x += (dx / l) * m;
        M.y += (dy / l) * m;
      } else {
        M.x = M.mx[0];
        M.y = M.mx[1];
      }
    }
    const k = A.keysMG;
    if (k) {
      M.x += ((k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0)) * MG.sp * dt;
      M.y += ((k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0)) * MG.sp * dt;
    }
    M.x = Math.max(0, Math.min(MG.cw, M.x));
    M.y = Math.max(0, Math.min(MG.ch, M.y));
    A.readyT = now;
    mgDraw(g);
  }
  function mgPartAt(V, x, y) {
    const i = Math.floor((x / MG.cw) * MG.gw),
      j = Math.floor((y / MG.ch) * MG.gh);
    if (i < 0 || j < 0 || i >= MG.gw || j >= MG.gh) return 0;
    return V.grid[j * MG.gw + i];
  }
  function mgDraw(g) {
    const M = A.mg,
      V = M.view,
      cv = $('mgp').querySelector('canvas'),
      x = cv.getContext('2d'),
      zm = Gm.zOf(g, g.s.ents[A.mg.t]),
      hp = (zm && zm.hp) || {};
    x.setTransform(2, 0, 0, 2, 0, 0);
    x.clearRect(0, 0, MG.cw, MG.ch);
    if (!V) return;
    if (!A.mgOff) {
      A.mgOff = document.createElement('canvas');
      A.mgOff.width = MG.gw;
      A.mgOff.height = MG.gh;
    }
    const ox = A.mgOff.getContext('2d'),
      im = ox.createImageData(MG.gw, MG.gh),
      cnt = {},
      sx = {},
      sy = {};
    for (let k = 0; k < V.grid.length; k++) {
      const p = V.grid[k];
      if (!p) continue;
      const a = Math.abs(p),
        h = hp[MGP[a][1]] == null ? 100 : hp[MGP[a][1]],
        f = h / 100;
      const zh = g.s.ents[A.mg.t] && g.s.ents[g.s.zIdx].zHitT,
        fl = zh && MGP[a][1] === zh.p && g.s.steps - zh.t < 40 && ((performance.now() / 120) | 0) % 2 ? 1 : 0,
        col =
          p < 0
            ? [70, 76, 88]
            : fl
              ? [255, 235, 235]
              : f >= 1
                ? [96, 205, 110]
                : [Math.round(250 - 60 * f), Math.round(30 + 160 * f * f), Math.round(40 + 40 * f * f)];
      /* whole: green; any damage turns it orange, then deeper red as it takes more; the part just struck flashes */ im.data.set(
        [col[0], col[1], col[2], p < 0 ? 150 : 200],
        k * 4,
      );
      if (p > 0) {
        cnt[a] = (cnt[a] | 0) + 1;
        sx[a] = (sx[a] || 0) + (k % MG.gw);
        sy[a] = (sy[a] || 0) + Math.floor(k / MG.gw);
      }
    }
    ox.putImageData(im, 0, 0);
    x.imageSmoothingEnabled = true;
    x.drawImage(A.mgOff, 0, 0, MG.cw, MG.ch);
    x.strokeStyle = 'rgba(255,255,255,.55)';
    x.lineWidth = 1;
    x.beginPath();
    const cwx = MG.cw / MG.gw,
      chy = MG.ch / MG.gh; // the outline: where one part meets another, or meets nothing
    for (let j = 0; j < MG.gh; j++)
      for (let i = 0; i < MG.gw; i++) {
        const p = Math.abs(V.grid[j * MG.gw + i]);
        if (i + 1 < MG.gw && p !== Math.abs(V.grid[j * MG.gw + i + 1])) {
          x.moveTo((i + 1) * cwx, j * chy);
          x.lineTo((i + 1) * cwx, (j + 1) * chy);
        }
        if (j + 1 < MG.gh && p !== Math.abs(V.grid[(j + 1) * MG.gw + i])) {
          x.moveTo(i * cwx, (j + 1) * chy);
          x.lineTo((i + 1) * cwx, (j + 1) * chy);
        }
      }
    x.stroke();
    x.font = '600 10px system-ui';
    x.textAlign = 'center';
    x.lineWidth = 3;
    x.strokeStyle = 'rgba(0,0,0,.8)';
    let all = 0,
      ax0 = 0;
    for (let a = 1; a <= 6; a++)
      if (cnt[a]) {
        all += cnt[a];
        ax0 += sx[a];
      }
    const mid = all ? (ax0 / all + 0.5) * cwx : MG.cw / 2;
    for (let a = 1; a <= 6; a++) {
      if (!cnt[a]) continue;
      let tx = (sx[a] / cnt[a] + 0.5) * cwx,
        ty = (sy[a] / cnt[a] + 0.5) * chy;
      const sd = tx < mid ? -1 : 1;
      if (a === 3 || a === 5) tx += sd * 22;
      if (a === 4 || a === 6) {
        tx += sd * 16;
        ty += 22;
      }
      /* labels pushed out so they do not overlap */ const h = hp[MGP[a][1]] == null ? 100 : hp[MGP[a][1]],
        tl = (M.ch[a] == null ? '–' : M.ch[a] + '%') + ' · ' + h;
      x.strokeText(tl, tx, ty + 3);
      x.fillStyle = '#fff';
      x.fillText(tl, tx, ty + 3);
    }
    const sw = mgSway(g),
      rx = M.x + sw[0],
      ry = M.y + sw[1],
      pt = mgPartAt(V, rx, ry);
    x.strokeStyle = pt > 0 ? '#ff5a3c' : '#e8eef5';
    x.lineWidth = 1.6;
    x.beginPath();
    x.arc(rx, ry, 7, 0, 2 * Math.PI);
    x.moveTo(rx - 12, ry);
    x.lineTo(rx - 3, ry);
    x.moveTo(rx + 3, ry);
    x.lineTo(rx + 12, ry);
    x.moveTo(rx, ry - 12);
    x.lineTo(rx, ry - 3);
    x.moveTo(rx, ry + 3);
    x.lineTo(rx, ry + 12);
    x.stroke();
    const fs = g.s.focus == null ? Gm.FOCUS.max : g.s.focus;
    $('mgp').querySelector('.mgh span').textContent =
      (pt > 0 ? MGP[pt][0] : pt < 0 ? MGP[-pt][0] + ', covered' : 'off its body') + ' · focus ' + Math.floor(fs);
  }
  // FIRE: the shot goes along the line under the reticle (where he means it; his hold adds its own wander as the rifle comes onto it), calling the part there
  function mgFire() {
    const g = A.g,
      M = A.mg;
    if (!M || !M.view) return;
    const V = M.view,
      d = mgDir(V, M.x, M.y),
      sw = mgSway(g),
      pt = mgPartAt(V, M.x + sw[0], M.y + sw[1]);
    const h = Math.hypot(d[0], d[2]) || 1,
      q = Gm.quantAim((d[0] / h) * 12, (d[2] / h) * 12);
    const ob = Gm.op(g).b * S,
      tt = g.s.ents[M.t],
      rg = Math.hypot(g.w.F[tt.b * S] - g.w.F[ob], g.w.F[tt.b * S + 2] - g.w.F[ob + 2]);
    A.mgShot = { q, fy: Math.round(Math.atan2(d[1], h) * 1e5), fr: Math.round(rg * 100), p: pt > 0 ? pt : 0 };
    SFX.blip();
    mgClose();
    A.slow = true;
    A.slowT = 0;
    AU.rate = FSLOW;
    A.readyT = performance.now();
  } /* time stays slowed through the shot until its rounds have struck (version 65) */
  function focusClose(fire) {
    if (!A.focus) return;
    const q = A.focus.q;
    A.focus = null;
    A.sticky = false;
    A.part = 0;
    if (fire && q.length) {
      A.fq = q.map((p) => ({ p, q: [A.aim[0], A.aim[1]] }));
      A.slow = true;
      A.slowT = 0;
    } else A.fq = [];
    clearAim();
    refreshHUD();
  }
  function focusLeft(g) {
    const F2 = Gm.FOCUS,
      f = g.s.focus == null ? F2.max : g.s.focus;
    return Math.floor((f - (A.focus ? A.focus.q.length : 0) * F2.cost) / F2.cost);
  }
  function setupTwin() {
    const fireDown = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (A.mg) {
          mgFire();
          return;
        }
        if (A.g.s.live === 2 && !A.focus && !A.modal) {
          A.fire = 1;
          A.fireHeld = true;
          SFX.blip();
        }
      },
      fireUp = () => {
        A.fireHeld = false;
      }; /* held, it keeps firing as fast as the weapon allows */
    $('tatk').addEventListener('pointerdown', fireDown);
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('tatk').addEventListener(ev, fireUp);
    window.addEventListener('pointerup', (e) => {
      if (e.pointerType === 'mouse') A.fireHeld = false;
    });
    window.addEventListener('blur', fireUp);
    /* these buttons act on the finger landing, not on a click: a phone sends no click for a tap made while another thumb holds a stick */
    const press = (id, fn) => {
      const el = $(id);
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.button === 0) fn();
      });
    };
    press('tfoc', () => {
      if (A.g.s.live === 2) {
        if (A.mg) mgClose();
        else mgOpen();
        return;
      }
      if (A.focus) focusClose(false);
      else focusOpen();
    });
    press('tuse', () => {
      const av = Gm.availableVerbs(A.g);
      const v = [VERB.BAND, VERB.MED, VERB.SEARCH, VERB.PRY, VERB.LIFT].find((x) => av.indexOf(x) >= 0);
      /* bleeding first, then the bite, then the yard */ if (v != null) doCmd(['a', v, 0, 0]);
      else showRadio('ROOK', 'Nothing here to use.');
    });
    press('tswp', () => {
      const k = A.g.s.kit,
        n = (A.wsel | 0) + 1;
      A.wsel = n === 2 && !(k.thr.gren > 0) ? 0 : n % 3;
      A.prevKey = '';
      SFX.blip();
      refreshHUD();
    });
    press('tstn', () => {
      const o = Gm.op(A.g);
      setStance(((o.stance | 0) + 1) % 3);
    });
    A.cv.addEventListener(
      'pointerdown',
      (e) => {
        A.lastPT = e.pointerType;
      },
      true,
    );
    A.cv.addEventListener('pointermove', (e) => {
      if (A.g.s.live === 2 && e.pointerType === 'mouse') A.mouseAim = [e.offsetX, e.offsetY];
    });
    A.cv.addEventListener('pointerdown', (e) => {
      if (A.g.s.live === 2 && e.pointerType === 'mouse' && e.button === 0 && !A.focus) {
        A.mouseAim = [e.offsetX, e.offsetY];
        A.fire = 1;
        A.fireHeld = true;
      }
    });
  }
  function setupInput() {
    setupTwin();
    setupStick('stick', 'stickS');
    setupStick('astick', 'aimS');
    window.addEventListener('keyup', (e) => {
      KEYS[e.key.toLowerCase()] = 0;
      if (A.keysMG) A.keysMG[e.key] = 0;
    });
    window.addEventListener('blur', () => {
      for (const k in KEYS) KEYS[k] = 0;
    });
    // desktop: the mouse points the aim when two-stick play is on, a left click attacks (see twinMouse)
    const cv = A.cv;
    const tap = (x, y) => {
      if (A.g.s.live === 2 && !A.focus && !A.replay && A.lastPT !== 'mouse') {
        tagAt(A.g, x, y);
        return;
      } /* two-stick play: a tap on the map tags, it never fires */
      if (RB(A.g.s)) {
        A.ff = true;
        return;
      }
      {
        const g = A.g,
          st = g.s;
        if (!st.over && !st.pick && !A.modal && st.phase === 'player' && !A.replay && !(A.aim && A.sticky))
          for (let i = 0; i < st.ops.length; i++) {
            if (i === st.sel) continue;
            const o = st.ents[st.ops[i]];
            if (!Gm.alive(o)) continue;
            const b = o.hidden >= 0 ? st.ents[o.hidden].b : o.b,
              q = A.cam.project(g.w.F[b * S], g.w.F[b * S + 1], g.w.F[b * S + 2]);
            if (Math.hypot(q[0] - x, q[1] - y) < 30) {
              selectChar(i);
              return;
            }
          }
      }
      if (A.g.s.live === 2) return;
      if (!canAim()) return;
      // a tap on the map only ever moves the target. Firing is the CONFIRM or GO button alone
      setAimScreen(x, y, true);
      SFX.blip();
    };
    A.ges = new G.cam.Gestures({
      isUnit: (x, y) => {
        if (!canAim()) return false;
        const p = opScreen();
        A.downOn = null;
        if (A.aim && A.sticky) {
          const r = retScreen();
          const a = A.cam.project(A.aimW[0], 0.1, A.aimW[1]);
          if ((r && Math.hypot(r[0] - x, r[1] - y) < 44) || Math.hypot(a[0] - x, a[1] - y) < 44) {
            A.downOn = 'ret';
            A.fine = [x, y, a[0], a[1]];
            return true;
          }
        }
        if (Math.hypot(p[0] - x, p[1] - y) < Math.max(36, (1.0 / A.cam.zoom) * A.cam.h * 0.5)) {
          A.downOn = 'op';
          return true;
        }
        return false;
      },
      aim: (x, y) => {
        if (!A.ges.moved) return;
        const f = A.fine;
        if (A.downOn === 'ret' && f) setAimScreen(f[2] + (x - f[0]) * 0.5, f[3] + (y - f[1]) * 0.5, true);
        else setAimScreen(x, y, true);
      }, // dragging the target marker moves it at half the finger's speed, from where it was
      aimEnd: (commit) => {
        const f = A.fine;
        A.fine = null;
        if (!commit) {
          clearAim();
          return;
        }
        if (f && !A.ges.moved && A.downOn === 'ret') {
          setAimScreen(f[0], f[1], true);
          SFX.blip();
        }
      }, // a still touch on the marker moves the target to the finger; it never fires
      pan: (dx, dy) => {
        A.cam.panPixels(dx, dy);
        A.follow = false;
      },
      pinch: (f, da, cx, cy) => {
        A.cam.zoomAt(f, cx, cy);
        A.cam.rotateAt(-da, cx, cy);
      },
      reset: () => {},
      tap,
    });
    // a tap that ends a still one-finger pan is a tap on the map
    A.ges.cb.reset = () => {};
    const origUp = A.ges.up.bind(A.ges);
    A.ges.up = function (id, x, y, t) {
      const was = this.mode,
        n = this.p.size,
        mv = this.moved;
      origUp(id, x, y, t);
      if (was === 'pan' && n === 1 && !mv && this.lastTap === -1e9) tap(x, y);
    };
    const pos = (e) => {
      const r = cv.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    cv.addEventListener('pointerdown', (e) => {
      au();
      cv.setPointerCapture(e.pointerId);
      const [x, y] = pos(e);
      if (e.button === 2) {
        A.rdrag = [x, y];
        return;
      }
      A.ges.down(e.pointerId, x, y, e.timeStamp);
      e.preventDefault();
    });
    cv.addEventListener('pointermove', (e) => {
      const [x, y] = pos(e);
      if (A.rdrag) {
        A.cam.rotateAt((x - A.rdrag[0]) * 0.008, A.cam.w / 2, A.cam.h / 2);
        A.rdrag = [x, y];
        return;
      }
      if (e.pointerType === 'mouse' && e.buttons === 0) {
        if (!A.sticky && canAim()) setAimScreen(x, y, false);
        return;
      }
      A.ges.move(e.pointerId, x, y);
    });
    const up = (e) => {
      const [x, y] = pos(e);
      if (A.rdrag) {
        A.rdrag = null;
        return;
      }
      A.ges.up(e.pointerId, x, y, e.timeStamp);
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', () => {
      A.ges.cancel();
      A.rdrag = null;
    });
    cv.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse' && !A.sticky) clearAim();
    });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener(
      'wheel',
      (e) => {
        const [x, y] = pos(e);
        A.cam.zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, x, y);
        e.preventDefault();
      },
      { passive: false },
    );
    window.addEventListener('keydown', (e) => {
      if (A.mg && /^Arrow/.test(e.key)) {
        (A.keysMG = A.keysMG || {})[e.key] = 1;
        e.preventDefault();
        return;
      }
      if (A.mg && e.key === 'Enter') {
        mgFire();
        e.preventDefault();
        return;
      }
      if (A.g && A.g.s.live === 2 && (e.key === 'f' || e.key === 'F') && !e.repeat) {
        if (A.mg) mgClose();
        else mgOpen();
        return;
      } /* FOCUS on desktop: F opens and closes, the mouse or the arrow keys steer, a click on FIRE or Enter shoots */
      if (A.modal) return;
      {
        const k = e.key.toLowerCase();
        if (
          A.g.s.live &&
          (k === 'w' || k === 'a' || k === 's' || k === 'd' || k.startsWith('arrow') || k === 'shift')
        ) {
          KEYS[k] = 1;
          if (k !== 'shift' && !A.play && !A.g.s.over) togglePlay();
          e.preventDefault();
          return;
        }
      }
      if (e.key === 'q') A.cam.rotateAt(-0.12, A.cam.w / 2, A.cam.h / 2);
      if (e.key === 'e') A.cam.rotateAt(0.12, A.cam.w / 2, A.cam.h / 2);
      if (e.key === 'Enter') {
        if (e.shiftKey) chainAdd();
        else if (A.aim) confirmAim();
        else chainGo();
        e.preventDefault();
      }
      if (e.key === 'Escape') {
        clearAim();
        chainClear();
      }
      if (e.key === 'Backspace') chainUndo();
      if ((e.key === 't' || e.key === 'T') && A.g.s.live === 2 && !A.focus) {
        const g = A.g,
          lk = A.lock != null ? g.s.ents[A.lock] : null;
        if (lk) tagEnt(g, lk);
        else if (A.tag != null) tagEnt(g, g.s.ents[A.tag]);
        else showRadio('ROOK', 'Put the reticle on one first.');
        e.preventDefault();
        return;
      } /* desktop: T tags what the reticle is locked on */
      if (e.key === ' ') {
        if (A.g.s.live) togglePlay();
        else if (A.g.s.res) A.ff = true;
        else if (A.aim && A.sticky) confirmAim();
        else doCmd(['e']);
        e.preventDefault();
      }
      if (e.key === 'x') setStance(0);
      if (e.key === 'c') setStance(1);
      if (e.key === 'z') setStance(2);
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= 9) pickVerb(n - 1);
    });
    const mini = $('mini');
    const jump = (e) => {
      const r = mini.getBoundingClientRect();
      const u = (e.clientX - r.left) / r.width,
        v = (e.clientY - r.top) / r.height;
      A.cam.tx = Gm.MAPW / 2 - u * Gm.MAPW;
      A.cam.tz = Gm.MAPH / 2 - v * Gm.MAPH;
      A.cam.clamp();
      A.follow = false;
      e.preventDefault();
    };
    mini.addEventListener('pointerdown', (e) => {
      mini.setPointerCapture(e.pointerId);
      A.miniDrag = true;
      jump(e);
    });
    mini.addEventListener('pointermove', (e) => {
      if (A.miniDrag) jump(e);
    });
    mini.addEventListener('pointerup', () => {
      A.miniDrag = false;
    });
    mini.addEventListener('pointercancel', () => {
      A.miniDrag = false;
    });
  }
  // the ground point the camera must look at for a point at height 0.9 m (his chest) above p to sit at the middle of the screen, for any turn of the camera
  // THE OPENING SHOT: the camera swings round and in toward the dead one, then back to Rook, turning as it goes, so the player sees the view can be turned. Time waits until it ends; a touch or a key ends it at once.
  try {
    A.jets = localStorage.getItem('yard.jets') === '1';
  } catch (e) {
    A.jets = false;
  }
  try {
    A.fog = localStorage.getItem('yard.fog') === '1';
  } catch (e) {
    A.fog = false;
  } /* fog of war: off by default (version 64); the zombie's own stand-up rule still uses his real sight */
  function s0intro() {
    return !!(A.g && A.g.s.yard && A.g.s.log.length === 0 && !A.intro);
  }
  function startIntro() {
    A.intro = { t0: performance.now(), dur: 3200 };
    const end = () => {
      endIntro();
      window.removeEventListener('pointerdown', end, true);
      window.removeEventListener('keydown', end, true);
    };
    A.intro.end = end;
    window.addEventListener('pointerdown', end, true);
    window.addEventListener('keydown', end, true);
  }
  function endIntro() {
    if (!A.intro) return;
    A.intro = null;
    A.cam.zoom = defaultZoom();
    A.cam.yaw = Math.PI;
    A.cam.update();
    camOnRook();
    A.cam.update();
  }
  function introCam() {
    const I = A.intro,
      u = Math.min(1, (performance.now() - I.t0) / I.dur),
      zm = Gm.zOf(A.g),
      c = A.cam,
      z0 = defaultZoom(),
      ez = (x) => x * x * (3 - 2 * x);
    if (u >= 1 || !zm) {
      const e = I.end;
      endIntro();
      if (e) e();
      return;
    }
    const zp = [zm.links[13].pos.x * 0.25, zm.links[13].pos.z * 0.25],
      rp = opPos();
    let tg, zoom, yaw;
    if (u < 0.55) {
      const k = ez(u / 0.55);
      tg = [rp[0] + (zp[0] - rp[0]) * (0.5 + 0.5 * k), rp[1] + (zp[1] - rp[1]) * (0.5 + 0.5 * k)];
      zoom = z0 * (2.0 - 1.45 * k);
      yaw = Math.PI + 1.7 - 1.0 * k;
    } else {
      const k = ez((u - 0.55) / 0.45);
      tg = [zp[0] + (rp[0] - zp[0]) * k, zp[1] + (rp[1] - zp[1]) * k];
      zoom = z0 * (0.55 + 0.45 * k);
      yaw = Math.PI + 0.7 * (1 - k);
    }
    c.zoom = zoom * (A.introK || 1);
    c.yaw = yaw;
    c.update();
    const ca = camAt(tg);
    c.tx = ca[0];
    c.tz = ca[1];
    c.update();
  }
  function camAt(p) {
    const b = A.cam.back,
      t = 0.9 / b[1];
    return [p[0] - b[0] * t, p[1] - b[2] * t];
  }
  function camOnRook(al) {
    const b = opBody(),
      F = A.g.w.F,
      P = A.prevF,
      k = al == null ? 1 : al,
      o = b * S,
      p = P && k < 1 ? [P[o] + (F[o] - P[o]) * k, P[o + 2] + (F[o + 2] - P[o + 2]) * k] : [F[o], F[o + 2]];
    const c = camAt(p);
    /* where he is drawn this frame, between steps */ A.cam.tx = c[0];
    A.cam.tz = c[1];
  }
  function resetView() {
    const p = opPos();
    A.cam.yaw = Math.PI;
    A.cam.update();
    const c0 = camAt(p);
    A.cam.tx = c0[0];
    A.cam.tz = c0[1];
    A.cam.zoom = defaultZoom();
    A.cam.yaw = Math.PI;
    A.cam.update();
    A.cam.clamp();
    A.follow = true;
  }
  function togglePlay() {
    A.play = !A.play;
    if (A.play) A.pendGo = 1;
    SFX.blip();
    refreshHUD();
  }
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
    for (let i = A.entSeen; i < s.ents.length; i++) {
      const e = s.ents[i];
      if (e.t === 'proj' && e.k === 'rifle') {
        const o = e.b * S;
        const v = Math.hypot(F[o + O.VX], F[o + O.VZ]) || 1,
          foe = A.g.w.I[e.b * NI + IO.KD] === 23;
        SCN.fxMuzzle(F[o], 1.35, F[o + 2], F[o + O.VX] / v, F[o + O.VZ] / v, foe);
        if (foe) SFX.shot();
        else SFX.pfft();
      }
    }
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
    if (!Gm.canStance(A.g, n) || A.replay) return;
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
      zm = Gm.zOf(A.g, ze),
      dz = zm
        ? Math.hypot(zm.hull.pos.x * 0.25 - A.g.w.F[o.b * G.core.S], zm.hull.pos.z * 0.25 - A.g.w.F[o.b * G.core.S + 2])
        : 0,
      fallen = zm && G.mech.mechFallen(zm);
    const many = ZS.length > 1,
      up = ZS.filter((z) => z.st !== ST.DOWN).length,
      nH = ZS.filter((z) => z.st !== ST.DOWN && z.zst === 'hunting').length,
      nS = ZS.filter((z) => z.st !== ST.DOWN && z.zst === 'searching').length,
      cnt =
        (many ? ' &nbsp;· ' + up + ' of ' + ZS.length + ' up' : '') +
        (nH ? ' &nbsp;· <b class="sick">' + nH + ' hunting</b>' : '') +
        (nS ? ' &nbsp;· ' + nS + ' searching' : '');
    $('obj').innerHTML =
      A.zHid && !(ze && ze.st === ST.DOWN)
        ? many
          ? 'None in sight' + cnt
          : 'It: not in sight'
        : (many ? 'Nearest: ' : 'It: ') +
          (!zm ? 'none' : ze.st === ST.DOWN ? 'still' : fallen ? 'down' : 'on its feet') +
          (zm && ze.st !== ST.DOWN ? ', ' + (ze.zst || 'unaware') : '') +
          (zm ? ' &nbsp;' + dz.toFixed(1) + ' m' : '') +
          cnt +
          (zm && zm.hp
            ? (() => {
                const N = {
                    head: 'head',
                    torso: 'body',
                    Larm: 'left arm',
                    Rarm: 'right arm',
                    Lleg: 'left leg',
                    Rleg: 'right leg',
                  },
                  h = Object.keys(N).filter((k) => zm.hp[k] < 100);
                if (ze.st === ST.DOWN)
                  return '<br>' + (ze.cause === 'head' ? 'ended by a blow to the head' : 'a leg joint worn through');
                return (
                  '<br>' +
                  (h.length ? h.map((k) => N[k] + ' ' + zm.hp[k]).join(' &nbsp;') : 'unhurt') +
                  (ze.noRise ? '<br>cannot stand: ' + ze.noRise : '')
                );
              })()
            : '') /* only what is hurt, so the line fits a phone */ +
          (s.peace ? ' &nbsp;<b class="peace">peaceful</b>' : '') +
          (o.sickT != null
            ? '' /* the red countdown shows it now */
            : o.sick >= 0
              ? ' &nbsp;<b class="sick">sick ' + o.sick + '</b>'
              : '') +
          (o.ph
            ? (() => {
                const bl = o.wounds.reduce((a, w) => a + w.bl, 0),
                  N = {
                    head: 'head',
                    torso: 'chest',
                    Larm: 'left arm',
                    Rarm: 'right arm',
                    Lleg: 'left leg',
                    Rleg: 'right leg',
                  },
                  h = Object.keys(N).filter((k) => o.ph[k] < 100);
                return h.length || bl > 0
                  ? '<br>You: ' +
                      h.map((k) => N[k] + ' ' + o.ph[k]).join(' &nbsp;') +
                      ' &nbsp;blood ' +
                      o.blood.toFixed(1) +
                      ' L' +
                      (bl > 0 ? ' <b class="sick">bleeding</b>' : '')
                  : '';
              })()
            : '');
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
    for (let i = 0; i < 2; i++) {
      const wp = K2.ready[i];
      if (!wp) continue;
      const W = Gm.WPN[wp.id];
      ammo[21 + i] =
        W.c === 'gun' ? K2.ammo[W.a] + (wp.id === 'r22' ? ' · ' + Gm.wpnNoise(wp) + ' m' : '') : wp.dur + ' left';
      quietV[21 + i] = Gm.wpnNoise(wp) < 14;
    }
    Gm.THRV.forEach((k, i) => {
      ammo[23 + i] = K2.thr[k];
    });
    const bar = $('verbs');
    bar.innerHTML = '';
    for (const v of [20, 18, 29, 30, 28, 19, 11, 12, 13, 14, 0, 21, 22, 16, 2, 23, 24, 25, 26, 27, 6, 7, 8, 9]) {
      if (
        av.indexOf(v) < 0 &&
        !((v === 0 || v === 2 || ((v === 21 || v === 22) && K2.ready[v - 21])) && s.phase === 'player' && !RB(s))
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
        ((v === 21 || v === 22) && K2.ready[v - 21] && Gm.WPN[K2.ready[v - 21].id].c === 'melee' ? '†' : VICON[v]) +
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
    $('hp').innerHTML = '♥'.repeat(hp) + '<s>' + '♥'.repeat(Math.max(0, 3 - hp)) + '</s>';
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
        '</b><span class="h">' +
        (up ? '♥'.repeat(h) : 'down') +
        '</span>' +
        (up && s.watch && c.cls === 'sniper' ? '<span class="w">WATCH</span>' : '') +
        '<span class="a">' +
        (up && s.phase === 'player' ? '◆'.repeat(Math.max(0, ap)) + '◇'.repeat(Math.max(0, Gm.AP_MAX - ap)) : '') +
        '</span>' +
        (up
          ? '<span class="pk' +
            (c.load > Gm.PACK.free ? ' hv' : '') +
            '">pack ' +
            c.load +
            '/' +
            Gm.PACK.cap +
            '</span>'
          : '') +
        (up && c.sick >= 0 ? '<span class="pk hv">bite ' + c.sick + '</span>' : '');
      b.onclick = () => {
        if (i === s.sel) showKit();
        else selectChar(i);
      };
      if (up) b.innerHTML += '<span class="pk">KIT ▸</span>';
      who.appendChild(b);
    }
    document.querySelectorAll('#stance button').forEach((b) => {
      const n = +b.dataset.s;
      b.className = (o.stance | 0) === n ? 'on' : '';
      b.disabled = (o.stance | 0) !== n && !Gm.canStance(g, n);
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
        wp = v && v !== VERB.GREN ? s.kit.ready[v - VERB.W1] : null,
        W2 = wp ? Gm.WPN[wp.id] : null;
      $('tatk').innerHTML =
        (v === VERB.GREN ? 'THROW' : 'ATTACK') +
        '<small>' +
        (v === VERB.GREN
          ? 'grenade · ' + s.kit.thr.gren
          : W2
            ? W2.n + (W2.c === 'gun' ? ' · ' + s.kit.ammo[W2.a] : '')
            : 'empty') +
        '</small>';
      const fl = Math.floor(s.focus == null ? Gm.FOCUS.max : s.focus);
      $('tfoc').innerHTML = (A.focus ? 'BACK' : 'FOCUS') + '<small>' + fl + '%</small>';
      $('tstn').textContent = ['STAND', 'CROUCH', 'PRONE'][Gm.op(g).stance | 0];
      const av = Gm.availableVerbs(g);
      const uv = [VERB.BAND, VERB.MED, VERB.SEARCH, VERB.PRY, VERB.LIFT].find((x) => av.indexOf(x) >= 0);
      $('tuse').disabled = uv == null;
      $('tuse').innerHTML = uv === VERB.BAND ? 'BANDAGE' : uv === VERB.MED ? 'MEDICINE' : 'USE';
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
  function showBrief() {
    // the opening popup: a few lines; the rest is under Menu, How to play
    if (!A.g.s.yard) return showHelp();
    const live = Gm.LIVE.ap / 60,
      m = modal(
        '<h1>SILENT THAW</h1><p>Rook, alone in a small yard at Kestrel Station. Search it for food, medicine and fuel. One of the dead stands 8.5 m away.</p>' +
          '<p><b>Left stick</b> moves Rook: push a little to walk, all the way to sprint. <b>Right stick</b> steers the reticle on the ground; let go and it stays where it is, carried along as he walks. Near one of the dead it locks on. <b>ATTACK</b> fires or swings at it, and keeps firing while held. On a computer the mouse places the reticle and the left button fires.</p>' +
          '<p><b>FOCUS</b> stops time on the target. Tap parts to call shots (each spends focus, which refills), then FIRE: they play out slowed. <b>USE</b> searches, pries or lifts what is next to him. <b>SWAP</b> changes weapon, the stance button cycles stand, crouch, prone. Time never stops otherwise. On a keyboard: WASD moves, the mouse aims, a click attacks.</p>' +
          '<p class="sub">Everything else, and the switches: Menu, How to play.</p><button class="big" id="go">Begin</button><button class="opt" id="hp">How to play</button>',
      );
    m.querySelector('#go').onclick = () => {
      const fr = s0intro();
      hideModal();
      au();
      if (A.g.s.log.length === 0 && !A.g.s.live) {
        doCmd(['l', 2]);
        refreshHUD();
        if (fr) startIntro();
      }
    };
    m.querySelector('#hp').onclick = showHelp;
  }
  function showHelp() {
    const m = modal(
      '<h1>SILENT THAW</h1><p class="sub">Kestrel Station, the far north, long after the fall. Seed ' +
        A.g.s.seed +
        '.</p>' +
        '<p><b>MOTH, at camp:</b> Rook, we are short of everything. Kestrel Station still has stores. Search it, fill your pack with food, medicine and fuel, bring back any papers that say where more is, and walk out alive. Camp asked for ' +
        Gm.PACK.want +
        ' supplies. You go alone. I am on the radio.</p>' +
        '<p><b>The dead.</b> They walk the yard in small groups and more lie in the cold store. They smell the living within 4 m and see them within 10 m, less if you crouch or lie down. They follow sound. A bite turns you in eight turns unless medicine is used.</p>' +
        "<p><b>Chance to hit.</b> No shot or swing goes exactly where it is pointed. How far it strays depends on the weapon, on Rook's skill with it (see his kit), and on how he stands: crouched and prone are steadier, a shot after moving or while hurt is looser. The percentage is the share of such shots that strike the target, or the called part, from where he stands now, with cover and other bodies in the way counted. A small or half-hidden part is a low number. The word beside it is what the hit does if it lands. The holdouts shoot by the same rule with their own skills.</p>" +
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
        '<p><b>Stance.</b> Stand, crouch or prone, on the left. Lower is harder to see and slower. An upright dash is heard 5 m away; crouched and prone movement is silent. Prone cannot swing, shove, throw or drag. The first change each turn is free.</p>' +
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
  // ---- INVENTORY SCREENS: drawn item icons in slots, counts and wear on the icon, a detail bar for the picked thing.
  // One layout for Rook's own inventory and for an opened container (its slots above his), built so a trader can be the other side later.
  const ICO = {
    // painted item pictures, 64 x 64; gradients in ICODEFS. One dark outline round every shape.
    rifle:
      '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-wood)" d="M3 31L22 28H27V36L20 37L9 44H4Z"/><rect fill="url(#st-dark)" x="26" y="26" width="15" height="8" rx="1"/><rect fill="url(#st-steel)" x="40" y="27.5" width="22" height="3.2"/><path fill="url(#st-wood)" d="M39 31H54L52 35H39Z"/><path fill="none" d="M30 34q1 5 5 4l1-4"/><rect fill="url(#st-dark)" x="33" y="34" width="4" height="4"/></g><path d="M41 28.3h20" stroke="#fff" stroke-opacity=".4" stroke-width=".8"/><path d="M6 31.5l15-2.8" stroke="#fff" stroke-opacity=".25" stroke-width="1"/>',
    hunt: '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-wood)" d="M3 32L22 29H27V37L20 38L9 45H4Z"/><rect fill="url(#st-dark)" x="26" y="27" width="16" height="8" rx="1"/><rect fill="url(#st-steel)" x="41" y="28.5" width="21" height="3.4"/><path fill="url(#st-wood)" d="M40 32H55L53 36H40Z"/><rect fill="url(#st-dark)" x="25" y="19" width="19" height="5.5" rx="2.5"/><rect fill="url(#st-dark)" x="29" y="24" width="3" height="3"/><rect fill="url(#st-dark)" x="37" y="24" width="3" height="3"/><path fill="none" d="M30 35q1 5 5 4l1-4"/></g><path d="M42 29.3h19M27 20.4h15" stroke="#fff" stroke-opacity=".4" stroke-width=".8"/><circle cx="43.5" cy="21.7" r="1.3" fill="#7fc7d9" opacity=".8"/>',
    pistol:
      '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-wood)" d="M12 31L24 29L26 33L22 51H12L15 37Z"/><path fill="url(#st-dark)" d="M14 22L10 16L13 15L19 22H30V33H24L22 29L14 31Z"/><rect fill="url(#st-steel)" x="24" y="20" width="12" height="13" rx="2"/><rect fill="url(#st-dark)" x="35" y="19" width="25" height="3"/><rect fill="url(#st-steel)" x="35" y="22" width="25" height="6"/><rect fill="url(#st-dark)" x="57" y="16.5" width="2.5" height="3"/><path fill="none" d="M22 33q0 7 7 6v-6"/></g><path d="M24.5 25h11M24.5 29h11" stroke="#000" stroke-opacity=".35"/><path d="M36 23.2h23" stroke="#fff" stroke-opacity=".45" stroke-width=".8"/><circle cx="17" cy="41" r="1" fill="#d9c79a"/>',
    shotgun:
      '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-wood)" d="M3 32L24 29H28V37L21 38L10 45H4Z"/><rect fill="url(#st-dark)" x="27" y="26" width="12" height="10" rx="1"/><rect fill="url(#st-steel)" x="38" y="25.5" width="24" height="3.2"/><rect fill="url(#st-steel)" x="38" y="28.7" width="24" height="3.2"/><path fill="url(#st-wood)" d="M40 32H54L52 36.5H40Z"/><path fill="none" d="M30 36q1 5 5 4l1-4"/></g><path d="M39 26.3h22" stroke="#fff" stroke-opacity=".45" stroke-width=".8"/><path d="M6 32.5l16-2.6" stroke="#fff" stroke-opacity=".25"/>',
    xbow: '<path d="M44 9Q59 32 44 55" fill="none" stroke="#0a0c0e" stroke-width="5.5" stroke-linecap="round"/><path d="M44 9Q59 32 44 55" fill="none" stroke="url(#st-dark)" stroke-width="3" stroke-linecap="round"/><path d="M44 9L31 31.5L44 55" fill="none" stroke="#e8e2d0" stroke-width="1"/><g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-wood)" d="M4 35L14 31H52V36H22L12 43H5Z"/><path fill="none" d="M24 36q0 5 4 5"/></g><path d="M27 30H58" stroke="url(#st-steel)" stroke-width="1.8"/><path d="M61 30l-4.5-2.4v4.8z" fill="url(#st-brass)" stroke="#0a0c0e" stroke-width=".8"/><path d="M27 30l-3-3M27 30l-3 3" stroke="#c33a2e" stroke-width="1.6"/>',
    knife:
      '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-dark)" d="M5 52L19 38L26 45L12 59Z"/><path fill="url(#st-steel)" d="M16 35L29 48L32 45L19 32Z"/><path fill="url(#st-steel)" d="M23 38L51 9Q57 4 59 5Q57 13 29 44Z"/></g><path d="M29 44Q49 25 58.5 6" stroke="#fff" stroke-opacity=".7" stroke-width="1" fill="none"/><path d="M26 40L50 15" stroke="#000" stroke-opacity=".25" stroke-width="1.2"/><circle cx="13" cy="48" r="1.4" fill="#c9ced2"/><circle cx="18" cy="43" r="1.4" fill="#c9ced2"/>',
    hatchet:
      '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-wood)" d="M9 58L14 61L41 15L36 12Z"/><path fill="url(#st-steel)" d="M29 9L44 17L50 12Q59 23 52 36L44 27L37 23Z"/></g><path d="M51 13Q57.5 23 52 35" stroke="#fff" stroke-opacity=".65" stroke-width="1.1" fill="none"/><path d="M14 55L36 17" stroke="#fff" stroke-opacity=".2" stroke-width="1.2"/>',
    pipe: '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-steel)" d="M8 51L46 13L54 21L16 59Z"/><ellipse cx="50" cy="17" rx="5.7" ry="2.8" transform="rotate(-45 50 17)" fill="url(#st-dark)"/><path fill="none" d="M13 46l8 8M40 19l8 8M42 17l8 8"/></g><path d="M11 50L47 14" stroke="#fff" stroke-opacity=".45" stroke-width="1.1"/>',
    crowbar:
      '<path d="M10 56L44 14Q49 8 54 11Q57 14 53 18" fill="none" stroke="#0a0c0e" stroke-width="7" stroke-linecap="round"/><path d="M10 56L44 14Q49 8 54 11Q57 14 53 18" fill="none" stroke="url(#st-red)" stroke-width="4.4" stroke-linecap="round"/><path d="M11 56l-5.5 2" stroke="#0a0c0e" stroke-width="5" stroke-linecap="round"/><path d="M11 56l-5.5 2" stroke="url(#st-steel)" stroke-width="2.6" stroke-linecap="round"/><path d="M12 52L42 15" stroke="#fff" stroke-opacity=".35" stroke-width="1"/>',
    bandage:
      '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-cloth)" d="M14 44Q24 54 44 50L57 52L55 59L41 57Q22 61 11 48Z"/><rect fill="url(#st-cloth)" x="12" y="16" width="27" height="30" rx="4"/><ellipse cx="39" cy="31" rx="7" ry="15" fill="#f1ebdc"/></g><ellipse cx="39" cy="31" rx="4" ry="9.5" fill="none" stroke="#bfb59c"/><ellipse cx="39" cy="31" rx="1.6" ry="4" fill="#9c927a"/><path d="M15 24h20M15 30h20M15 36h20" stroke="#bfb59c" stroke-opacity=".7"/>',
    med: '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><rect fill="url(#st-orange)" x="18" y="20" width="28" height="37" rx="3"/><rect fill="url(#st-cloth)" x="16" y="9" width="32" height="12" rx="2"/><rect fill="#f4efe2" x="18" y="30" width="28" height="17"/></g><path d="M20 11v8M24 11v8M28 11v8M32 11v8M36 11v8M40 11v8M44 11v8" stroke="#9c927a"/><path d="M30 32.5h4v4.5h4.5v4H34v4.5h-4V41h-4.5v-4H30z" fill="#c33a2e"/><path d="M21 22v32" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/>',
    food: '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-tin)" d="M14 16V54Q32 60 50 54V16Z"/><path fill="url(#st-red)" d="M14 24V46Q32 51 50 46V24Q32 29 14 24Z"/><ellipse cx="32" cy="16" rx="18" ry="5" fill="url(#st-tin)"/></g><path d="M14 31Q32 36 50 31V38Q32 43 14 38Z" fill="#e8d9a8"/><ellipse cx="32" cy="16" rx="14" ry="3.4" fill="none" stroke="#7b848b"/><path d="M18 20V52" stroke="#fff" stroke-opacity=".4" stroke-width="1.5"/>',
    fuel: '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-red)" d="M13 19H43L51 27V57H13Z"/><path fill="url(#st-dark)" d="M45 21L52 14L56 18L49 25Z"/></g><path d="M18 19V11H36V19" fill="none" stroke="#0a0c0e" stroke-width="5"/><path d="M18 19V11H36V19" fill="none" stroke="url(#st-red)" stroke-width="2.6"/><path d="M19 27L45 51M45 27L19 51" stroke="#000" stroke-opacity=".3" stroke-width="3"/><path d="M16 22V54" stroke="#fff" stroke-opacity=".3" stroke-width="1.5"/>',
    info: '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="#bfb393" d="M9 15L35 10L42 52L16 58Z"/><path fill="url(#st-paper)" d="M15 9H41L51 19V57H15Z"/><path fill="#a89c78" d="M41 9V19H51Z"/></g><path d="M20 26h24M20 32h24M20 38h19M20 44h22" stroke="#6a5f45" stroke-width="1.5"/><circle cx="42" cy="49" r="5" fill="none" stroke="#c33a2e" stroke-width="1.5" opacity=".8"/><path d="M23 6v11q0 3 3 3t3-3V9" fill="none" stroke="#a9b0b4" stroke-width="1.5"/>',
    ammo: '<g stroke="#0a0c0e" stroke-width="1.2" stroke-linejoin="round"><path fill="url(#st-copper)" d="M12 30V22Q16.5 11 21 22V30Z"/><rect fill="url(#st-brass)" x="12" y="29" width="9" height="25"/><path fill="url(#st-copper)" d="M27.5 30V22Q32 11 36.5 22V30Z"/><rect fill="url(#st-brass)" x="27.5" y="29" width="9" height="25"/><path fill="url(#st-copper)" d="M43 30V22Q47.5 11 52 22V30Z"/><rect fill="url(#st-brass)" x="43" y="29" width="9" height="25"/></g><path d="M14 31v21M29.5 31v21M45 31v21" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/><path d="M12 51h9M27.5 51h9M43 51h9" stroke="#000" stroke-opacity=".3"/>',
    bottle:
      '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-glass)" d="M27 7H37V19Q46 24 46 33V56Q46 59 43 59H21Q18 59 18 56V33Q18 24 27 19Z"/><rect fill="url(#st-dark)" x="26" y="4" width="12" height="4.5" rx="1"/></g><rect x="18.7" y="37" width="26.6" height="10" fill="#d9d2bc" opacity=".75"/><path d="M23 30V55" stroke="#fff" stroke-opacity=".5" stroke-width="2.2" stroke-linecap="round"/>',
    brick:
      '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="#c4704f" d="M5 27L21 17H59L43 27Z"/><path fill="url(#st-brick)" d="M5 27H43V47H5Z"/><path fill="#7a3522" d="M43 27L59 17V37L43 47Z"/></g><ellipse cx="20" cy="22" rx="3.5" ry="1.6" fill="#5a2516"/><ellipse cx="32" cy="22" rx="3.5" ry="1.6" fill="#5a2516"/><ellipse cx="44" cy="22" rx="3.5" ry="1.6" fill="#5a2516"/><path d="M9 33h3M17 40h2M28 31h3M35 42h3" stroke="#e2a184" stroke-opacity=".6"/>',
    flare:
      '<circle cx="51" cy="13" r="10" fill="url(#st-glow)"/><g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-red)" d="M8 55L41 22L48 29L15 62Z"/><path fill="url(#st-dark)" d="M41 22L45 18L52 25L48 29Z"/></g><path d="M20 43l7 7" stroke="#e8d9a8" stroke-width="2.5"/><path d="M51 13l7-5M51 13l8 2M51 13l1-9M51 13l-6-5" stroke="#ffd27a" stroke-width="1.5" stroke-linecap="round"/><path d="M11 53L42 22" stroke="#fff" stroke-opacity=".3"/>',
    petrol:
      '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="#bcd6cf" fill-opacity=".35" d="M27 15H37V23Q46 28 46 36V57Q46 60 43 60H21Q18 60 18 57V36Q18 28 27 23Z"/><path fill="url(#st-orange)" fill-opacity=".85" d="M18.7 38H45.3V57Q45.3 59.3 43 59.3H21Q18.7 59.3 18.7 57Z"/><path fill="url(#st-cloth)" d="M28 2Q35 7 31 11Q37 15 34 18H26Q23 10 28 2Z"/></g><path d="M23 33V56" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>',
    pipeb:
      '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><rect fill="url(#st-steel)" x="11" y="22" width="38" height="20"/><rect fill="url(#st-dark)" x="6" y="20" width="7" height="24" rx="1.5"/><rect fill="url(#st-dark)" x="47" y="20" width="7" height="24" rx="1.5"/><rect fill="#3a3a2c" x="25" y="22" width="9" height="20"/></g><path d="M54 31Q61 27 58 19Q56 12 61 9" fill="none" stroke="#d9c79a" stroke-width="1.6"/><path d="M12 25.5h12M35 25.5h12" stroke="#fff" stroke-opacity=".45"/>',
    ar: '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-dark)" d="M3 27H14L17 30V38H10L5 41H3Z"/><rect fill="url(#st-dark)" x="16" y="25" width="24" height="10" rx="1.5"/><rect fill="url(#st-dark)" x="20" y="20" width="14" height="5" rx="1"/><path fill="url(#st-dark)" d="M24 35H31L33 50L27 51Z"/><path fill="url(#st-dark)" d="M35 35H39L40 45H36Z"/><rect fill="url(#st-steel)" x="40" y="27" width="12" height="6"/><rect fill="url(#st-dark)" x="51" y="28.5" width="10" height="3"/><rect fill="url(#st-dark)" x="56" y="24" width="2" height="5"/></g>',
    gren: '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><ellipse fill="url(#st-glass)" cx="30" cy="40" rx="15" ry="17"/><path fill="none" stroke="#1f4a33" stroke-width="1" d="M16 34H44M15 42H45M18 50H42"/><rect fill="url(#st-steel)" x="24" y="17" width="12" height="9" rx="1"/><path fill="url(#st-steel)" d="M36 19L50 24L50 40L46 41L45 27L36 25Z"/><circle fill="none" stroke="url(#st-brass)" stroke-width="2.4" cx="20" cy="16" r="5.5"/></g>',
    empty: '',
  };
  const ICODEFS =
    '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
    [
      ['st-steel', '#c3ccd3', '#6b757e', '#3d454c'],
      ['st-dark', '#555e66', '#2a3035', '#16191c'],
      ['st-wood', '#b67b46', '#83532c', '#5a3920'],
      ['st-brass', '#f6d98a', '#c99a3e', '#8a6224'],
      ['st-copper', '#e9a06c', '#b86a3c', '#6e3a1e'],
      ['st-red', '#e0584a', '#b0342c', '#6e1d17'],
      ['st-cloth', '#fbf7ec', '#e4dccb', '#bdb39b'],
      ['st-glass', '#8fd6a8', '#3f8a5c', '#1f4a33'],
      ['st-paper', '#f1ead4', '#dcd2b4', '#b4a985'],
      ['st-brick', '#c9694a', '#a24e33', '#6e2f1e'],
      ['st-tin', '#eef1f3', '#b3bac0', '#7b848b'],
      ['st-orange', '#f7ad55', '#e07b28', '#9a4b14'],
    ]
      .map(
        (c) =>
          '<linearGradient id="' +
          c[0] +
          '" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="' +
          c[1] +
          '"/><stop offset=".5" stop-color="' +
          c[2] +
          '"/><stop offset="1" stop-color="' +
          c[3] +
          '"/></linearGradient>',
      )
      .join('') +
    '<radialGradient id="st-glow"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".95"/><stop offset=".5" stop-color="#ff8a3a" stop-opacity=".45"/><stop offset="1" stop-color="#ff5a1a" stop-opacity="0"/></radialGradient></defs></svg>';
  const ICOW = {
    p45: 'pistol',
    ar: 'ar',
    r22: 'rifle',
    hunt: 'hunt',
    rev: 'pistol',
    shot: 'shotgun',
    xbow: 'xbow',
    knife: 'knife',
    pipe: 'pipe',
    hatchet: 'hatchet',
  };
  function icoOf(it) {
    return it.k === 'wpn'
      ? ICOW[it.id]
      : it.k === 'tool'
        ? it.t
        : it.k === 'ammo'
          ? 'ammo'
          : it.k === 'thr'
            ? it.t
            : it.k;
  }
  function svgI(n) {
    if (!document.getElementById('st-steel')) document.body.insertAdjacentHTML('beforeend', ICODEFS);
    return '<svg viewBox="0 0 64 64" class="ic">' + (ICO[n] || '') + '</svg>';
  }
  function catOf(it) {
    return it.k === 'wpn'
      ? 'cw'
      : it.k === 'tool'
        ? it.t === 'bandage'
          ? 'cm'
          : 'ct'
        : it.k === 'med'
          ? 'cm'
          : it.k === 'ammo'
            ? 'ca'
            : it.k === 'thr'
              ? 'cx'
              : 'cg';
  }
  // wear: 0 to 1 left, or -1 for things that do not wear
  function wearOf(it) {
    if (it.k === 'wpn') {
      const W = Gm.WPN[it.id];
      return W.c === 'gun' ? -1 : it.dur / Math.max(1, W.dur | 0);
    }
    if (it.k === 'tool') return it.u / Gm.TOOL[it.t].dur;
    return -1;
  }
  function slot(it, key, sel, cls) {
    if (!it) return '<div class="sl e' + (cls ? ' ' + cls : '') + '"></div>';
    const w = wearOf(it),
      bar =
        w >= 0
          ? '<u style="width:' +
            Math.round(Math.max(0.04, Math.min(1, w)) * 100) +
            '%;background:' +
            (w > 0.5 ? '#7fd36a' : w > 0.25 ? '#e8b64c' : '#e2553f') +
            '"></u>'
          : '';
    return (
      '<button class="sl ' +
      catOf(it) +
      (sel === key ? ' on' : '') +
      (cls ? ' ' + cls : '') +
      '" data-s="' +
      key +
      '">' +
      svgI(icoOf(it)) +
      (cls && cls.indexOf('wide') >= 0 ? '<s>' + Gm.itemName(it) + '</s>' : '') +
      (it.n > 1 ? '<b>' + it.n + '</b>' : '') +
      bar +
      '</button>'
    );
  }
  function itemInfo(it) {
    const W = it.k === 'wpn' ? Gm.WPN[it.id] : null,
      K2 = A.g.s.kit;
    if (W)
      return W.c === 'gun'
        ? K2.ammo[W.a] +
            ' ' +
            Gm.AMMON[W.a] +
            ' carried · ' +
            W.ap +
            ' AP a shot · heard ' +
            (it.id === 'r22' ? Gm.wpnNoise(it) : W.noise) +
            ' m'
        : it.dur +
            ' of ' +
            W.dur +
            ' swings left · ' +
            W.ap +
            ' AP · ' +
            (W.noise ? 'heard ' + W.noise + ' m' : 'silent');
    if (it.k === 'tool')
      return it.u + ' ' + Gm.TOOL[it.t].unit + (it.t === 'crowbar' ? ' · opens latched things (Pry)' : ' · no use yet');
    if (it.k === 'ammo') return it.n + ' rounds · weighs nothing';
    if (it.k === 'thr') return it.n + ' to throw · weighs nothing';
    return it.n + ' · one pack slot each' + (it.k === 'med' ? ' · stops the sickness' : '');
  }
  // Rook's side: two ready slots, six pack slots (one per thing carried in the pack), a belt of things that take no slot
  function rookSide(g, sel) {
    const s = g.s,
      o = Gm.op(g),
      K2 = s.kit,
      C = Gm.carried(g),
      cells = [],
      belt = [];
    C.forEach((it, i) => {
      if (it.k === 'wpn') cells.push([it, 'c' + i]);
      else if (it.k === 'tool' || it.k === 'ammo' || it.k === 'thr') belt.push([it, 'c' + i]);
      else for (let u = 0; u < it.n; u++) cells.push([Object.assign({}, it, { n: 1 }), 'c' + i]);
    });
    let h =
      '<div class="ih"><span>' +
      unname((o.name || 'Rook').toUpperCase()) +
      '</span><em>PACK ' +
      (o.load | 0) +
      '/' +
      Gm.PACK.cap +
      (o.load > Gm.PACK.free ? ' · SLOWED' : '') +
      '</em></div>';
    h +=
      '<div class="rdy">' +
      [0, 1]
        .map((i) => {
          const wp = K2.ready[i];
          return (
            '<div class="rs"><i>' +
            (i + 1) +
            '</i>' +
            slot(
              wp
                ? {
                    k: 'wpn',
                    id: wp.id,
                    dur: wp.dur,
                    wear: wp.wear,
                    n: Gm.WPN[wp.id].c === 'gun' ? K2.ammo[Gm.WPN[wp.id].a] : 1,
                  }
                : null,
              'r' + i,
              sel,
              'wide',
            ) +
            '</div>'
          );
        })
        .join('') +
      '</div>';
    h += '<div class="grid g6">';
    for (let i = 0; i < Gm.PACK.cap; i++)
      h += cells[i]
        ? slot(cells[i][0], cells[i][1], sel, i >= Gm.PACK.free ? 'hv' : '')
        : '<div class="sl e' + (i >= Gm.PACK.free ? ' hv' : '') + '"></div>';
    h += '</div>';
    h += '<div class="lab">BELT · NO SLOT</div><div class="grid g6">';
    for (let i = 0; i < Math.max(6, belt.length); i++)
      h += belt[i] ? slot(belt[i][0], belt[i][1], sel) : '<div class="sl e"></div>';
    h += '</div>';
    return h;
  }
  function pickedOf(g, key, c) {
    // the thing a slot key names, and where it is
    if (!key) return null;
    const s = g.s,
      n = +key.slice(1);
    if (key[0] === 'r') {
      const wp = s.kit.ready[n];
      return wp ? { it: { k: 'wpn', id: wp.id, dur: wp.dur, wear: wp.wear, n: 1 }, where: 'ready', i: n } : null;
    }
    if (key[0] === 'c') {
      const it = Gm.carried(g)[n];
      return it ? { it, where: 'rook', i: n } : null;
    }
    if (key[0] === 'b' && c) {
      const it = Gm.boxItems(c)[n];
      return it ? { it, where: 'box', i: n } : null;
    }
    return null;
  }
  function invScreen(mode) {
    // mode: 'kit' or 'box'
    const g = A.g,
      s = g.s,
      o = Gm.op(g),
      ok = Gm.kitOk(g) && !A.replay,
      c = mode === 'box' ? Gm.openBox(g) : null;
    if (mode === 'box' && !c) {
      A.boxUp = false;
      return;
    }
    if (mode === 'box') A.boxUp = true;
    clearAim();
    chainClear();
    let p = pickedOf(g, A.isel, c);
    if (!p) A.isel = null;
    let h = '<div class="inv">';
    if (c) {
      const L = Gm.boxItems(c);
      h +=
        '<div class="ih"><span>' +
        boxName(c).toUpperCase() +
        '</span><em>' +
        (L.length ? L.length + (L.length === 1 ? ' THING' : ' THINGS') : 'EMPTY') +
        '</em></div><div class="grid g6">';
      for (let i = 0; i < Math.max(6, L.length); i++)
        h += L[i] ? slot(L[i], 'b' + i, A.isel) : '<div class="sl e"></div>';
      h += '</div><div class="xf">▲ TAKE · PUT ▼</div>';
    }
    h += rookSide(g, A.isel);
    // the picked thing: its name, what it is, and what can be done with it
    h += '<div class="det">';
    const acts = [];
    if (p) {
      h +=
        '<div class="dt">' +
        svgI(icoOf(p.it)) +
        '<div><b>' +
        Gm.itemName(p.it) +
        (p.it.n > 1 ? ' × ' + p.it.n : '') +
        '</b><i>' +
        itemInfo(p.it) +
        '</i></div></div>';
      if (p.where === 'box')
        acts.push([
          'T',
          p.i,
          p.it.k === 'wpn' || p.it.k === 'tool' || p.it.k === 'ammo' || p.it.k === 'thr' || p.it.n === 1
            ? 'TAKE'
            : 'TAKE ONE',
        ]);
      if (p.where === 'rook' && c)
        acts.push([
          'P',
          p.i,
          p.it.k === 'thr' || (p.it.k !== 'wpn' && p.it.k !== 'tool' && p.it.k !== 'ammo' && p.it.n > 1)
            ? 'PUT ONE'
            : 'PUT',
        ]);
      if (p.where === 'rook' && p.it.k === 'wpn' && ok) {
        acts.push(['k', 0, p.it.pi, 'TO 1 · 1 AP']);
        acts.push(['k', 1, p.it.pi, 'TO 2 · 1 AP']);
        acts.push(['x', 1, p.it.pi, 'DROP']);
      }
      if (p.where === 'ready' && ok) acts.push(['x', 0, p.i, 'DROP']);
    } else
      h +=
        '<div class="dt"><div><b>' +
        (c ? 'Tap a thing' : 'Inventory') +
        '</b><i>' +
        (c
          ? 'Pick it, then Take or Put. Free while it is open.'
          : 'Tap a thing to see it. Pack slots past the third slow him.') +
        '</i></div></div>';
    h +=
      '<div class="da">' +
      acts
        .map(
          (a, i) =>
            '<button data-a="' +
            i +
            '"' +
            (a[0] === 'k' && s.ap < 1 ? ' disabled' : '') +
            '>' +
            a[a.length - 1] +
            '</button>',
        )
        .join('') +
      (c ? '<button data-ta="1"' + (Gm.boxItems(c).length ? '' : ' disabled') + '>TAKE ALL</button>' : '') +
      '<button data-cl="1" class="cl">CLOSE</button></div></div>';
    if (!c)
      h +=
        '<div class="sk">' +
        Object.keys(Gm.SKN)
          .map((k) => Gm.SKN[k] + ' <b>' + o.sk[k] + '</b>')
          .join(' · ') +
        '<br>' +
        Object.keys(Gm.SKW)
          .map((k) => Gm.SKW[k] + ' <b>' + o.sk[k] + '</b>')
          .join(' · ') +
        '</div>';
    h += '</div>';
    const m = modal(h);
    m.firstChild.classList.add('invc');
    const again = () => invScreen(mode);
    m.querySelectorAll('[data-s]').forEach(
      (b) =>
        (b.onclick = () => {
          A.isel = A.isel === b.dataset.s ? null : b.dataset.s;
          again();
        }),
    );
    m.querySelectorAll('[data-a]').forEach(
      (b) =>
        (b.onclick = () => {
          const a = acts[+b.dataset.a],
            cm = a.slice(0, a.length - 1);
          const swap = a[0] === 'k';
          if (swap) hideModal();
          if (doCmd(cm)) {
            refreshHUD();
            if (a[0] !== 'T' || !Gm.boxItems(c)[a[1]] || Gm.boxItems(c)[a[1]].k !== p.it.k) A.isel = null;
            if (a[0] === 'P') A.isel = Gm.carried(g)[a[1]] && Gm.carried(g)[a[1]].k === p.it.k ? A.isel : null;
          }
          if (!swap) again();
        }),
    );
    const ta = m.querySelector('[data-ta]');
    if (ta)
      ta.onclick = () => {
        let i = 0,
          n = 0;
        while (i < Gm.boxItems(c).length && n < 40) {
          n++;
          if (!doCmd(['T', i])) i++;
        }
        A.isel = null;
        refreshHUD();
        again();
      };
    m.querySelector('[data-cl]').onclick = () => {
      A.isel = null;
      if (c) {
        doCmd(['C']);
        A.boxUp = false;
      }
      hideModal();
      refreshHUD();
    };
  }
  function showKit() {
    A.isel = null;
    invScreen('kit');
  }
  function boxName(c) {
    return c.t === 'zdead'
      ? 'The body'
      : c.cab
        ? 'First aid cabinet'
        : c.door != null
          ? 'Locker'
          : c.tool
            ? 'Toolbox'
            : 'Crate';
  }
  function showBox() {
    A.isel = null;
    invScreen('box');
  }
  function showPick() {
    const s = A.g.s;
    const p = s.pick;
    let h = '<h2>' + (p.tier ? 'Clean work. Better kit.' : 'Objective done. Pick one.') + '</h2>';
    p.opts.forEach(([k, v], i) => {
      const u = Gm.UPG[k];
      h += '<button class="opt" data-i="' + i + '"><b>' + u.name + '</b><br>' + u.txt(v) + '</button>';
    });
    const m = modal(h);
    m.querySelectorAll('.opt').forEach(
      (b) =>
        (b.onclick = () => {
          hideModal();
          doCmd(['p', +b.dataset.i]);
        }),
    );
  }
  function showOver() {
    const s = A.g.s,
      ov = s.over;
    const H = Gm.hashGame(A.g).toString(16).padStart(8, '0');
    const m = modal(
      '<h1>' +
        (ov.win ? 'BACK AT CAMP' : 'THE RUN FAILED') +
        '</h1><p>' +
        ov.reason +
        '</p>' +
        (ov.rank ? '<p class="rank">Rank ' + ov.rank + ' &nbsp; score ' + ov.score + '</p>' : '') +
        '<p>Turns ' +
        s.turn +
        ' · alerts ' +
        s.alerts +
        ' · kills ' +
        s.kills +
        ' · stuns ' +
        s.stuns +
        ' · food ' +
        s.loot.food +
        ' · medicine ' +
        s.loot.med +
        ' · fuel ' +
        s.loot.fuel +
        ' · papers ' +
        s.loot.info +
        ' · tapes ' +
        s.objectives.tapes +
        '/3</p>' +
        '<p class="mono">seed ' +
        s.seed +
        ' · ' +
        s.log.length +
        ' inputs · final hash ' +
        H +
        '</p>' +
        '<button class="big" id="rs">Retry this map</button><button class="big" id="nm">New mission</button><button class="opt" id="rp">Watch the replay</button><div id="rpres" class="mono"></div>',
    );
    m.querySelector('#nm').onclick = () => {
      hideModal();
      try {
        localStorage.removeItem('silentthaw.save');
      } catch (e) {}
      startGame(freshSeed(), [], true);
    };
    m.querySelector('#rs').onclick = () => {
      hideModal();
      startGame(s.seed, [], false);
    };
    m.querySelector('#rp').onclick = () => {
      startReplay(s.seed, s.log.slice(), Gm.hashGame(A.g));
    };
  }
  function startReplay(seed, log, want) {
    hideModal();
    clearAim();
    A.g = Gm.newGame(seed, { yard: 1 });
    A.g.fx = [];
    A.sc = SCN.build(A.g);
    A.entSeen = A.g.s.ents.length;
    A.prevF.set(A.g.w.F);
    A.replay = { log, i: 0, want, t: 0 };
    A.lastRadio = A.g.s.radio.length;
    A.routes = {};
    A.bubbles = [];
    A.barkSeen = 0;
    A.nOut = -1;
    refreshHUD();
  }
  function showMenu() {
    const m = modal(
      '<h2>Menu</h2><button class="opt" id="mb">How to play</button><button class="opt" id="mr">Restart this map</button><button class="opt" id="mn">New mission (new map)</button><button class="opt" id="ms">Sound: ' +
        (AU.on ? 'on' : 'off') +
        '</button><button class="opt" id="mj">Rocket flames: ' +
        (A.jets ? 'shown' : 'hidden') +
        '</button><button class="opt" id="mf">Fog of war: ' +
        (A.fog ? 'on' : 'off') +
        '</button><button class="opt" id="mm">Music: ' +
        (AU.music ? 'on' : 'off') +
        '</button>' +
        '<button class="opt" id="mt">Run the test suite on this device</button><button class="opt" id="mp">Prove: compare this device\'s hash with mine</button><button class="opt" id="md">Engine view: ' +
        (A.debug ? 'on' : 'off') +
        '</button><button class="opt" id="mx">Close</button><div id="mout" class="mono"></div>',
    );
    m.querySelector('#mx').onclick = hideModal;
    m.querySelector('#mb').onclick = showHelp;
    m.querySelector('#md').onclick = () => {
      A.debug = !A.debug;
      $('stats').style.display = A.debug ? 'block' : 'none';
      hideModal();
    };
    m.querySelector('#ms').onclick = () => {
      AU.on = !AU.on;
      hideModal();
    };
    m.querySelector('#mj').onclick = () => {
      A.jets = !A.jets;
      try {
        localStorage.setItem('yard.jets', A.jets ? '1' : '0');
      } catch (e) {}
      hideModal();
    }; /* its rockets fire the same either way; this only shows them */
    m.querySelector('#mf').onclick = () => {
      A.fog = !A.fog;
      try {
        localStorage.setItem('yard.fog', A.fog ? '1' : '0');
      } catch (e) {}
      hideModal();
    };
    m.querySelector('#mm').onclick = () => {
      AU.music = !AU.music;
      hideModal();
    };
    m.querySelector('#mn').onclick = () => {
      hideModal();
      try {
        localStorage.removeItem('silentthaw.save');
      } catch (e) {}
      startGame(freshSeed(), [], true);
    };
    m.querySelector('#mr').onclick = () => {
      hideModal();
      startGame(A.g.s.seed, [], false);
    };
    m.querySelector('#mp').onclick = () => {
      const out = m.querySelector('#mout');
      out.textContent = 'Running…';
      setTimeout(() => {
        out.innerHTML = G.tests.prove();
      }, 30);
    };
    m.querySelector('#mt').onclick = () => {
      const out = m.querySelector('#mout');
      out.textContent = 'Running…';
      setTimeout(async () => {
        const res = await G.tests.runAll({
          quick: true,
          log: (t) => {
            out.innerHTML = t;
          },
        });
        out.innerHTML = G.tests.format(res);
      }, 30);
    };
  }

  // ---------------- frame ----------------
  // THE SIGNS THAT IT HURT HIM (version 60): read from the game's own record of each wound (s.hurt), never deciding anything. A bite or a scratch that broke the skin
  // flashes the screen's edges red, snaps a jaw or rakes claw marks across the middle, names the part in large letters and sounds a sting; cloth that held shows
  // small. While he is infected a red countdown sits under the top bar, and it jumps when a bite or a scratch takes time off it.
  function hurtArt(k) {
    const el = $('hurtart');
    if (!el) return;
    let h = '';
    if (k === 'bite') {
      const teeth = (y, d) => {
        let p = '';
        for (let i = 0; i < 7; i++) {
          const x = 40 + i * 20;
          p += 'M' + (x - 8) + ' ' + y + 'L' + x + ' ' + (y + d) + 'L' + (x + 8) + ' ' + y + 'Z';
        }
        return p;
      };
      h =
        '<svg viewBox="0 0 200 200"><g class="jt"><path d="M20 70Q100 30 180 70L180 92Q100 60 20 92Z" fill="#5a0b0b"/><path d="' +
        teeth(88, 22) +
        '" fill="#f1e9d2" stroke="#3a0505" stroke-width="1.5"/></g><g class="jb"><path d="M20 130Q100 170 180 130L180 108Q100 140 20 108Z" fill="#5a0b0b"/><path d="' +
        teeth(112, -22) +
        '" fill="#f1e9d2" stroke="#3a0505" stroke-width="1.5"/></g></svg>';
    } else {
      h = '<svg viewBox="0 0 200 200">';
      for (let i = 0; i < 4; i++)
        h +=
          '<path class="cl" d="M' +
          (40 + i * 30) +
          ' 20Q' +
          (70 + i * 30) +
          ' 100 ' +
          (60 + i * 30) +
          ' 185" fill="none" stroke="' +
          (k === 'held' ? '#d8d2c4' : '#d10f0f') +
          '" stroke-width="' +
          (k === 'held' ? 4 : 9) +
          '" stroke-linecap="round"/>';
      h += '</svg>';
    }
    el.innerHTML = h;
  }
  function hurtShow(g) {
    const s = g.s,
      H = s.hurt;
    if (!H || !H.length) return;
    for (const h of H) {
      if (h.shown) continue;
      h.shown = 1;
      if (s.steps - h.at > 120) continue; /* old ones from a loaded game stay quiet */
      const fx = $('hurtfx'),
        lb = $('hurtlbl'),
        big = h.k === 'bite' || h.k === 'scratch' || h.k === 'infected' || h.k === 'faster';
      const txt =
        h.k === 'bite'
          ? 'BITTEN<small>' + h.part + '</small>'
          : h.k === 'scratch'
            ? 'SCRATCHED<small>' + h.part + ' · skin broken</small>'
            : h.k === 'held'
              ? 'SCRATCH<small>' + h.part + ' · the cloth held</small>'
              : h.k === 'infected'
                ? 'INFECTED<small>you turn in ' + Math.round(h.T / 60) + ' minutes · medicine stops it</small>'
                : h.k === 'faster'
                  ? '−' + h.dt + ' s<small>the infection is faster</small>'
                  : null;
      if (!txt) continue;
      const later =
        h.k === 'infected' || h.k === 'faster' ? 900 : 0; /* the infection's own label follows the wound's */
      setTimeout(() => {
        lb.innerHTML = txt;
        lb.className = '';
        void lb.offsetWidth;
        lb.className = big ? 'on' : 'on soft';
        if (h.k === 'faster') {
          const c = $('sickc');
          c.className = '';
          void c.offsetWidth;
          c.className = 'bump';
        }
      }, later);
      if (h.k === 'bite' || h.k === 'scratch' || h.k === 'held') {
        hurtArt(h.k);
      }
      if (big && h.k !== 'faster') {
        fx.className = '';
        void fx.offsetWidth;
        fx.className = 'on';
        try {
          tone(h.k === 'bite' ? 180 : 420, h.k === 'bite' ? 60 : 160, 0.35, 'sawtooth', 0.12);
          tone(90, 45, 0.5, 'sine', 0.2, 0.05);
        } catch (e) {}
      }
    }
  }
  function sickShow(g) {
    const c = $('sickc');
    if (!c) return;
    const o = Gm.op(g);
    const T = o && Gm.alive(o) && o.sickT != null ? o.sickT : null;
    if (T == null) {
      c.style.display = 'none';
      return;
    }
    c.style.display = 'block';
    const mb = $('menu');
    if (mb && mb.style.top) c.style.top = mb.style.top;
    /* level with the Menu button, between it and the map */ const t = Math.max(0, Math.ceil(T)),
      txt = '<small>INFECTED · TURNS IN</small>' + Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
    if (c._t !== txt) {
      c.innerHTML = txt;
      c._t = txt;
    }
  }
  function frame(t) {
    requestAnimationFrame(frame);
    {
      const F = A.fps || (A.fps = { n: 0, t0: t });
      F.n++;
      if (t - F.t0 >= 500) {
        const el = document.getElementById('fps');
        if (el) el.textContent = Math.round((F.n * 1000) / (t - F.t0)) + ' fps';
        F.n = 0;
        F.t0 = t;
      }
    } /* frames drawn per second, counted over each half second */
    const g = A.g;
    if (!g) return;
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
        A.prevF.set(F);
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
    // TIME RUNNING (auto-pause on): when nothing else is under way, an order given during the last slice starts, else the next quarter second of time is let pass.
    // Paused, or while a screen is open, no new slice starts. The game starts paused. An order given while paused starts and holds until Play.
    if (s.live && !s.res && !A.replay && !s.over && s.phase === 'player') {
      if (A.pend.length) doCmd(A.pend.shift());
      else if ((A.play || s.live === 2) && !A.modal && !A.intro && !A.run && !A.focus) {
        A.prevF.set(F);
        const sv = stickVec(),
          o = Gm.op(g),
          moving = sv || (o && o.stk);
        if (
          Gm.cmd(g, s.live === 2 ? twinSlice(g, sv) : sv ? ['w', 6, sv[0], sv[1]] : ['w', moving ? 6 : Gm.LIVE.slice])
        ) {
          /* with the stick in use, slices of a tenth of a second so he answers it quickly */ if (++A.slices % 8 === 0)
            save();
        } else A.play = false;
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
      while (A.acc >= C.DT && g.s.res && n < 40) {
        A.prevF.set(F);
        const nb = s.noise.length,
          nf = (s.fx || []).length;
        const busy = Gm.tick(g);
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
      }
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
        A.acc = 0;
        A.ff = false;
        A.quiet = false;
        refreshHUD();
        if (g.s.phase === 'player') A.follow = true;
      }
    } else {
      A.acc = 0;
      A.quiet = false;
    }
    if (g.zbg && !A.replay)
      Gm.zWork(
        g,
        s.res && !A.focus ? 8 : 20,
      ); /* the zombie's search is worked on a few ms each frame while time runs, more while it stands still */
    const alpha = s.res ? Math.min(1, A.acc / C.DT) : 1;
    if (s.yard) {
      hurtShow(g);
      sickShow(g);
    }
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
      if (key !== A.prevKey && t - A.prevAt > 45) {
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
        A.prevKey = key;
        A.prevAt = t;
      }
    } else if (A.aim && !RB(s) && !A.focus) clearAim();
    if (A.focus) {
      const tf = s.ents[A.focus.t],
        o2 = Gm.op(g);
      if (
        s.over ||
        !tf ||
        !Gm.alive(tf) ||
        tf.st === ST.DOWN ||
        !o2 ||
        !Gm.alive(o2) ||
        !s.kit.ready[A.verb - VERB.W1]
      ) {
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
    if (s.live === 2 && s.yard && A.frameN % 15 === 0 && Gm.op(g)) yardLine(s, Gm.op(g));
    if (s.live === 2 && A.frameN % 15 === 0) {
      const sec = Math.floor((s.steps | 0) / 60),
        tx = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
      if ($('turn').textContent !== tx) $('turn').textContent = tx;
    }
    draw(alpha, t, dt);
    hud(t);
  }
  function fxScan(g, nb, nf) {
    const s = g.s,
      F = g.w.F,
      I = g.w.I;
    for (let i = nb; i < s.noise.length; i++) {
      const n = s.noise[i];
      A.noiseFx.push({ x: n[0], z: n[1], r: n[2], t: 0 });
      if (n[2] > 3) {
        SFX.noise(n[2]);
        if (n[2] < 20) SCN.fxPuff(n[0], 0.2, n[1], 4, 0.7);
      }
    }
    const fx = s.fx || [];
    for (let i = nf; i < fx.length; i++) {
      SCN.fxBlast(fx[i][0], fx[i][1], fx[i][2], A.sc);
      A.shake = 0.5;
      SFX.blast();
    }
    scanEnts();
    // tracers
    for (let b = 1; b < g.w.n; b++) {
      const k = I[b * NI + IO.KD];
      if ((k !== 12 && k !== 13 && k !== 23) || !(I[b * NI + IO.FL] & FL.F_ACTIVE)) continue;
      const o = b * S;
      if (F[o + O.VX] ** 2 + F[o + O.VZ] ** 2 < 100) continue;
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
  const COL = {
    calm: [1.0, 0.92, 0.45, 0.3],
    susp: [1.0, 0.72, 0.2, 0.36],
    alert: [1.0, 0.22, 0.18, 0.42],
    search: [1.0, 0.5, 0.18, 0.36],
  };
  function draw(alpha, t, dt) {
    const g = A.g,
      w = g.w,
      s = g.s,
      r = A.r,
      ov = A.ov,
      F = w.F;
    const o = Gm.op(g),
      cam = A.cam;
    const mpp = (2 * cam.zoom) / cam.h,
      px = (n) => n * mpp;
    // screen shake (render only)
    let shx = 0,
      shz = 0;
    if (A.shake > 0) {
      A.shake -= dt;
      const k = Math.max(0, A.shake) * 0.5;
      shx = (Math.random() - 0.5) * k;
      shz = (Math.random() - 0.5) * k;
      cam.tx += shx;
      cam.tz += shz;
    }
    {
      const kd = Math.exp(-dt * 12);
      A.kx *= kd;
      A.kz *= kd;
      shx += A.kx;
      shz += A.kz;
      cam.tx += A.kx;
      cam.tz += A.kz;
    }
    {
      const on = !!(A.fog && s.yard && !A.replay && !A.debug && Gm.op(g) && Gm.alive(Gm.op(g)));
      A.zHidS = on
        ? new Set(
            Gm.zEnts(g)
              .filter((z) => !Gm.seesZ(g, z))
              .map((z) => z.id),
          )
        : null;
      A.zHid = !!(on && A.zHidS.size === Gm.zEnts(g).length);
    }
    /* each zombie he cannot see is hidden on its own */ fogDraw(g);
    {
      const kv = twinVerb(g),
        kw = kv && kv !== VERB.GREN ? s.kit.ready[kv - VERB.W1] : s.kit.ready[0];
      SCN.setGun(kw ? kw.id : 'r22');
    }
    SCN.fill(r, A.sc, g, A.prevF, alpha, t, cam, {
      hideZ: A.zHidS,
      debug: A.debug,
      hidden: o.hidden,
      opAim:
        isGunV(g, A.verb) &&
        (s.live === 2
          ? (() => {
              const now = performance.now();
              if (A.aimS || A.fireHeld || A.fire || A.focus || A.slow || (A.fq && A.fq.length)) A.readyT = now;
              return now - (A.readyT || -1e9) < 1200;
            })()
          : !!A.aim),
    }); /* two-stick play: the rifle comes up while the aim stick is held, a shot is fired or called, and stays up 1.2 s after; otherwise Rook walks with it slung */
    if (A.prev && A.aim && s.live !== 2) SCN.ghosts(r, g, A.prev.gw, A.prev.ghosts, [0.45, 0.95, 1.0, 0.5], t);
    ov.clear();
    const top = A.ovTop || (A.ovTop = new G.render.Overlay(30000));
    top.clear();
    const Y = 0.035;
    // scorch marks
    for (const sc of A.sc.scorch)
      ov.disc(sc[0], sc[1], sc[2], Y - 0.005, [0.03, 0.03, 0.04, 0.75], 24, [0.03, 0.03, 0.04, 0]);
    fxDrain(g); /* blood and impacts the game reported since the last frame */
    for (const m of A.sc.marks || [])
      ov.disc(
        m[0],
        m[1],
        m[2],
        Y - 0.004,
        [0.05, 0.05, 0.06, 0.8],
        8,
        [0.05, 0.05, 0.06, 0.3],
      ); /* where rounds went into the ground */
    for (const b of A.sc.splat || [])
      ov.disc(b[0], b[1], b[2], Y - 0.003, [b[3] * 0.7, b[4] * 0.7, b[5] * 0.7, 0.85], 8, [
        b[3] * 0.6,
        b[4] * 0.6,
        b[5] * 0.6,
        0.35,
      ]); /* green blood where its drops landed */
    // landing zones
    if (A.aim && aimPart()) {
      const pg = PG(),
        o2 = Gm.op(pg),
        tg = Gm.aimEnt(pg, pg.w.F[o2.b * S] + A.aim[0] / Gm.Q, pg.w.F[o2.b * S + 2] + A.aim[1] / Gm.Q, 1.0),
        te = tg && g.s.ents[tg.id]; // a ring round the part that is called
      if (te && te.rig) {
        const pb = Gm.partBody(g, te, aimPart()),
          k = 0.75 + 0.25 * Math.sin(t / 160);
        ov.ring(F[pb * S], F[pb * S + 2], 0.24, F[pb * S + 1], [1, 0.85, 0.2, k], 16, px(2.5));
        ov.ring(F[pb * S], F[pb * S + 2], 0.34, F[pb * S + 1], [1, 0.85, 0.2, 0.35 * k], 16, px(1.5));
      }
    }
    for (const zm of A.g.s.zw ? A.g.s.zw.mechs : []) {
      if (zm && zm.thrusters && A.jets) {
        /* drawn only when the Menu switch is on; they fire the same either way */ const tb = zm.waist
            ? zm.waist.b
            : zm.hull,
          R = tb.R,
          k = 0.25; // its six steadying rockets, drawn whenever they fire: a flame along each exhaust, longer the harder it burns
        for (const th of zm.thrusters) {
          if (th.cur < 0.03) continue;
          const eU = th.eC || th.e,
            p = th.p;
          const mx = (tb.pos.x + R[0] * p.x + R[3] * p.y + R[6] * p.z) * k,
            my = (tb.pos.y + R[1] * p.x + R[4] * p.y + R[7] * p.z) * k,
            mz = (tb.pos.z + R[2] * p.x + R[5] * p.y + R[8] * p.z) * k;
          const ex = R[0] * eU.x + R[3] * eU.y + R[6] * eU.z,
            ey = R[1] * eU.x + R[4] * eU.y + R[7] * eU.z,
            ez = R[2] * eU.x + R[5] * eU.y + R[8] * eU.z,
            L = 0.2 + 0.8 * th.cur; // on the top layer, so the body never hides them
          top.wline(
            [mx, my, mz],
            [mx + ex * L, my + ey * L, mz + ez * L],
            px(9),
            [1, 0.85, 0.4, 0.95],
            [1, 0.3, 0.05, 0],
          );
          top.wline(
            [mx, my, mz],
            [mx + ex * L * 0.5, my + ey * L * 0.5, mz + ez * L * 0.5],
            px(4),
            [1, 1, 0.9, 1],
            [1, 0.8, 0.3, 0.2],
          );
        }
      }
    }
    if (s.live === 2 && !A.replay && Gm.alive(o)) {
      /* the tag: a marker over the tagged one while Rook can see it, a hollow one where it was last seen when he can't */ const tg =
        A.tag != null ? s.ents[A.tag] : null;
      if (tg && Gm.alive(tg)) {
        const seen = Gm.los(g, o, tg);
        if (seen) A.tagSeen = [F[tg.b * S], F[tg.b * S + 1], F[tg.b * S + 2]];
        const P = A.tagSeen;
        if (P) {
          const y = 2.15,
            c = seen ? [1, 0.82, 0.25, 0.95] : [1, 0.82, 0.25, 0.4],
            h = 0.16;
          top.wline([P[0] - h, y + h, P[2]], [P[0], y, P[2]], px(3), c);
          top.wline([P[0], y, P[2]], [P[0] + h, y + h, P[2]], px(3), c);
          top.wline([P[0] - h, y + h, P[2]], [P[0] + h, y + h, P[2]], px(seen ? 3 : 1.5), c);
          top.ring(P[0], P[2], 0.5, Y + 0.02, [c[0], c[1], c[2], c[3] * 0.6], 28, px(seen ? 2 : 1));
        }
      }
    }
    if (s.live === 2 && !A.replay && Gm.alive(o)) {
      /* the laser: a straight beam from the muzzle along the bore, wavering by the spread a shot would have now, stopped by the first thing it meets */ const L =
        laserLine(g, t);
      if (L) {
        top.wline(L[0], L[1], px(1.6), [1, 0.15, 0.1, 0.55], [1, 0.15, 0.1, 0.3]);
        const k2 = 0.8 + 0.2 * Math.sin(t / 90);
        top.ring(L[1][0], L[1][2], 0.05, L[1][1] + 0.01, [1, 0.25, 0.15, k2], 10, px(4));
        top.ring(L[1][0], L[1][2], 0.11, L[1][1] + 0.01, [1, 0.25, 0.15, 0.35 * k2], 12, px(2));
        if (L[2] * 2 > 0.12) top.ring(L[1][0], L[1][2], L[2] * 2, L[1][1] + 0.01, [1, 0.6, 0.4, 0.4], 28, px(1.2));
      }
    } /* and a faint ring: where nearly every shot would land at that distance (two widths of the shot's spread) */
    if (s.live === 2 && A.ret && !A.focus && !A.replay && Gm.alive(o)) {
      /* the carried reticle: a ring where it sits; locked on, a second ring closes round the figure */ const p =
          opPos(),
        rx = p[0] + A.ret[0],
        rz = p[1] + A.ret[1],
        lk = A.lock != null ? s.ents[A.lock] : null,
        kp = 0.75 + 0.25 * Math.sin(t / 140);
      top.ring(rx, rz, 0.32, Y + 0.02, lk ? [1, 0.55, 0.3, 0.6] : [0.45, 0.95, 1, 0.9], 24, px(2));
      top.wline([rx - 0.45, Y + 0.02, rz], [rx - 0.2, Y + 0.02, rz], px(2), [0.45, 0.95, 1, 0.9]);
      top.wline([rx + 0.2, Y + 0.02, rz], [rx + 0.45, Y + 0.02, rz], px(2), [0.45, 0.95, 1, 0.9]);
      top.wline([rx, Y + 0.02, rz - 0.45], [rx, Y + 0.02, rz - 0.2], px(2), [0.45, 0.95, 1, 0.9]);
      top.wline([rx, Y + 0.02, rz + 0.2], [rx, Y + 0.02, rz + 0.45], px(2), [0.45, 0.95, 1, 0.9]);
      if (lk) {
        const lx = F[lk.b * S],
          lz = F[lk.b * S + 2];
        top.ring(lx, lz, 0.55, Y + 0.02, [1, 0.35, 0.2, kp], 28, px(3));
        top.ring(lx, lz, 0.7, Y + 0.02, [1, 0.35, 0.2, 0.35 * kp], 28, px(1.5));
      }
    }
    for (const l of g.M.lz) {
      ov.disc(l[0], l[1], 2.8, Y, [0.3, 1.0, 0.6, 0.1]);
      ov.ring(l[0], l[1], 2.8, Y + 0.01, [0.3, 1.0, 0.6, 0.8], 40, px(2));
    }
    // patrol routes: the whole loop of every guard that walks one
    for (const e of s.ents) {
      if ((e.t !== 'guard' && e.t !== 'heavy') || !e.route || !Gm.canAct(e) || e.st !== ST.CALM) continue;
      let R = A.routes[e.id];
      if (!R) {
        R = A.routes[e.id] = [];
        for (let k = 0; k < e.route.length; k++) {
          const a = e.route[k],
            b = e.route[(k + 1) % e.route.length],
            pth = Gm.bfs(g.M, Gm.cellOf(a[0], a[1]), Gm.cellOf(b[0], b[1]));
          if (pth)
            for (const c of pth) R.push((c % Gm.MAPW) - Gm.MAPW / 2 + 0.5, Math.floor(c / Gm.MAPW) - Gm.MAPH / 2 + 0.5);
        }
      }
      for (let i = 2; i < R.length; i += 2)
        if ((i >> 1) % 2 === 0)
          ov.wline([R[i - 2], Y + 0.002, R[i - 1]], [R[i], Y + 0.002, R[i + 1]], px(2), [1, 0.92, 0.6, 0.5]);
      for (const wp of e.route) ov.ring(wp[0], wp[1], 0.22, Y + 0.002, [1, 0.92, 0.6, 0.4], 10, px(1.5));
    }
    // the blind wedge at each guard's back, near Moth: green when Moth stands in it
    if (Gm.alive(o) && o.hidden < 0) {
      const p = opPos(),
        half = Math.acos(-Gm.CLOSE.behind);
      for (const e of s.ents) {
        if ((e.t !== 'guard' && e.t !== 'heavy') || !Gm.canAct(e)) continue;
        const ex = F[e.b * S],
          ez = F[e.b * S + 2];
        if ((ex - p[0]) ** 2 + (ez - p[1]) ** 2 > 81) continue;
        const f = Gm.fwdOf(w, e.b),
          base = Math.atan2(-f[0], -f[2]),
          inIt = Gm.behind(g, e, p[0], p[1]),
          c = inIt ? [0.4, 1, 0.55, 0.3] : [0.35, 0.75, 1, 0.16],
          N = 10;
        let pr = null;
        for (let i = 0; i <= N; i++) {
          const a = base - half + (2 * half * i) / N,
            q = [ex + Math.sin(a) * 1.7, Y + 0.004, ez + Math.cos(a) * 1.7];
          if (pr) {
            ov.tri([ex, Y + 0.004, ez], pr, q, c);
            ov.wline(pr, q, px(1.5), [c[0], c[1], c[2], 0.8]);
          }
          pr = q;
        }
      }
    }
    // sight cones (ray cast against the world)
    const out = [0, 0];
    for (const e of s.ents) {
      if ((e.t !== 'guard' && e.t !== 'heavy') || !Gm.canAct(e)) continue;
      const eb = e.b,
        ex = F[eb * S],
        ez = F[eb * S + 2],
        ey = F[eb * S + 1] + 0.7;
      const f = Gm.fwdOf(w, eb);
      const al = e.st === ST.ALERT || e.st === ST.SEARCH;
      const R = al ? Gm.SIGHT.alertR : Gm.SIGHT.calmR,
        ca = al ? Gm.SIGHT.alertCos : Gm.SIGHT.calmCos;
      const half = Math.acos(ca),
        base = Math.atan2(f[0], f[2]);
      const N = 20;
      let prev = null,
        prevF = null;
      const Rs = R * Gm.STN_SEE[o.stance | 0];
      const col =
        e.st === ST.ALERT ? COL.alert : e.st === ST.SEARCH ? COL.search : e.st === ST.SUSP ? COL.susp : COL.calm;
      const colE = [col[0], col[1], col[2], col[3] * 0.25],
        colL = [col[0], col[1], col[2], 0.85];
      const o0 = [ex, Y + 0.006, ez];
      for (let i = 0; i <= N; i++) {
        const a = base - half + (2 * half * i) / N;
        const dx = Math.sin(a),
          dz = Math.cos(a);
        w.raycast(ex, ey, ez, dx, 0, dz, R, eb, -1, out);
        const d = Math.min(R, out[0]);
        const ds = Math.min(d, Rs);
        const p = [ex + dx * ds, Y + 0.005, ez + dz * ds],
          pf = [ex + dx * d, Y + 0.005, ez + dz * d];
        if (prev) {
          ov.tri([ex, Y + 0.005, ez], prev, p, col, colE);
          ov.wline(prev, p, px(1.5), colL);
          if (Rs < R) {
            ov.tri(prev, prevF, pf, [col[0], col[1], col[2], 0.07]);
            ov.tri(prev, pf, p, [col[0], col[1], col[2], 0.07]);
            ov.wline(prevF, pf, px(1), [col[0], col[1], col[2], 0.35]);
          }
        }
        prevF = pf;
        if (i === 0 || i === N) ov.wline(o0, p, px(1.5), colL, colE);
        prev = p;
      }
      // detection arc: fills as the guard notices
      const sus = Math.min(100, e.sus | 0);
      if (sus > 0 || e.st !== ST.CALM) {
        const fr = e.st === ST.ALERT ? 1 : sus / 100;
        const c = e.st === ST.ALERT ? [1, 0.2, 0.15, 1] : [1, 0.85 - 0.5 * fr, 0.2, 1];
        top.arc(ex, ez, 0.34, 2.2, 0, Math.PI * 2, [0, 0, 0, 0.55], px(6), 20);
        top.arc(ex, ez, 0.34, 2.21, 0, Math.PI * 2 * fr, c, px(4), 20);
      }
    }
    // the other character's ring
    for (const f of s.fires || []) {
      top.disc(f[0], f[1], f[2], 0.07, [1, 0.45, 0.1, 0.28], 36);
      top.ring(f[0], f[1], f[2], 0.08, [1, 0.6, 0.15, 0.95], 36, px(2));
    }
    for (let i = 0; i < s.ops.length; i++) {
      if (i === s.sel) continue;
      const c = s.ents[s.ops[i]];
      if (!Gm.alive(c)) continue;
      const cb = c.hidden >= 0 ? s.ents[c.hidden].b : c.b;
      ov.ring(F[cb * S], F[cb * S + 2], 0.5, Y + 0.01, [0.35, 0.95, 1, 0.4], 24, px(1.5));
    }
    // the selected character's ring and action range
    if (Gm.alive(o)) {
      const p = opPos();
      const pulse = 0.85 + 0.15 * Math.sin(t * 0.005);
      ov.ring(p[0], p[1], 0.55, Y + 0.01, [0.35, 0.95, 1, 0.9 * pulse], 28, px(2.5));
      if (A.hurt > 0) {
        A.hurt -= dt * 2;
        top.ring(p[0], p[1], 0.55 + (1 - A.hurt) * 1.5, 0.1, [1, 0.2, 0.15, Math.max(0, A.hurt)], 28, px(4));
      }
      if (canAim() && s.live !== 2) {
        const R = verbRange(A.verb);
        if (R > 0) {
          const seg = 64;
          for (let i = 0; i < seg; i += 2) {
            const a0 = (i / seg) * Math.PI * 2,
              a1 = ((i + 1) / seg) * Math.PI * 2;
            ov.wline(
              [p[0] + Math.cos(a0) * R, Y, p[1] + Math.sin(a0) * R],
              [p[0] + Math.cos(a1) * R, Y, p[1] + Math.sin(a1) * R],
              px(1.5),
              [0.4, 0.95, 1, 0.5],
            );
          }
        }
      }
    }
    // telegraphs: enemy next actions
    if (s.phase === 'player' && !RB(s))
      for (const e of s.ents) {
        const p = e.plan;
        if (!p || !Gm.canAct(e)) continue;
        const ex = F[e.b * S],
          ez = F[e.b * S + 2];
        if (p.ty === 'move') {
          const c = e.t === 'hauler' ? [1, 0.7, 0.3, 0.85] : e.t === 'dead' ? [0.7, 1, 0.5, 0.85] : [1, 0.92, 0.6, 0.6];
          arrow(top, ex, ez, p.ex, p.ez, 0.08, c, px(2));
        } else if (p.ty === 'mwalk') arrow(top, ex, ez, p.ex, p.ez, 0.1, [1, 0.7, 0.3, 0.9], px(4));
        else if (p.ty === 'mrise') {
          const pl = 0.6 + 0.4 * Math.sin(t * 0.006);
          top.ring(ex, ez, 1.3, 0.12, [1, 0.7, 0.3, pl], 24, px(2.5));
        } else if (p.ty === 'mfire') {
          const pl = 0.65 + 0.35 * Math.sin(t * 0.012);
          top.wline([ex, 0.14, ez], [p.tx, 0.14, p.tz], px(3.5), [1, 0.15, 0.1, pl]);
          top.disc(p.tx, p.tz, 1.6, 0.13, [1, 0.15, 0.1, 0.3 * pl], 24);
          top.ring(p.tx, p.tz, 1.6, 0.13, [1, 0.15, 0.1, pl], 28, px(2.5));
        } else if (p.ty === 'ram' || p.ty === 'lunge') arrow(top, ex, ez, p.ex, p.ez, 0.1, [1, 0.3, 0.2, 0.95], px(4));
        else if (p.ty === 'shoot') {
          const pl = 0.65 + 0.35 * Math.sin(t * 0.012);
          top.wline([ex + p.dx * 0.45, 0.12, ez + p.dz * 0.45], [p.hx, 0.12, p.hz], px(3.5), [1, 0.15, 0.1, pl]);
          top.disc(p.hx, p.hz, 0.4, 0.13, [1, 0.15, 0.1, 0.55 * pl], 14);
          top.ring(p.hx, p.hz, 0.55, 0.13, [1, 0.15, 0.1, pl], 16, px(2));
        }
      }
    // prisoner and tape beacons
    for (const e of s.ents) {
      if (e.t === 'tape' && e.st === ST.OK) {
        const x = F[e.b * S],
          z = F[e.b * S + 2];
        ov.ring(x, z, 0.6 + 0.1 * Math.sin(t / 300), Y, [1, 0.9, 0.2, 0.9], 16, px(2));
      }
      if (e.t === 'prisoner' && Gm.alive(e) && e.st !== ST.GONE) {
        const x = F[e.b * S],
          z = F[e.b * S + 2];
        ov.ring(x, z, 0.9, Y, [1, 1, 1, 0.85], 20, px(2));
      }
    }
    // noise rings, blast discs, tracers
    for (const n of A.noiseFx) {
      n.t += dt;
      const k = Math.min(1, n.t / 0.6);
      top.ring(n.x, n.z, n.r * (0.2 + 0.8 * k), 0.08, [0.9, 0.95, 1, 0.6 * (1 - k)], 48, px(2));
    }
    A.noiseFx = A.noiseFx.filter((n) => n.t < 0.6);
    for (const tr of A.trails) {
      tr.t += dt;
      const k = 1 - tr.t / 0.22;
      if (k > 0) top.wline(tr.a, tr.b, px(3), [tr.c[0], tr.c[1], tr.c[2], k]);
    }
    A.trails = A.trails.filter((tr) => tr.t < 0.22);
    // aim: reticle, trajectory, predicted noise and blast
    if (A.aim && A.aimW && canAim()) {
      const p0 = aimPos(),
        aw = A.aimW;
      const cy = [0.4, 1, 1, 0.95];
      top.wline([p0[0], 0.07, p0[1]], [aw[0], 0.07, aw[1]], px(1.2), [0.4, 1, 1, 0.3]);
      let rx = aw[0],
        rz = aw[1];
      if (A.prev) {
        const P = A.prev.path;
        for (let i = 3; i < P.length; i += 3)
          top.wline([P[i - 3], P[i - 2], P[i - 1]], [P[i], P[i + 1], P[i + 2]], px(3), cy);
        if (P.length >= 3 && A.verb !== VERB.SHOVE) {
          rx = P[P.length - 3];
          rz = P[P.length - 1];
        }
        for (let i = 0; i < A.prev.hitPts.length; i += 3) {
          top.disc(A.prev.hitPts[i], A.prev.hitPts[i + 2], 0.22, 0.1, [1, 1, 1, 0.95], 12);
        }
        let big = null;
        for (const n of A.prev.noise) if (!big || n[2] > big[2]) big = n;
        if (big) {
          top.ring(big[0], big[1], big[2], 0.06, [0.85, 0.95, 1, 0.6], 64, px(2));
          top.disc(big[0], big[1], big[2], 0.05, [0.85, 0.95, 1, 0.05], 48);
        }
        for (const b of A.prev.fx) {
          top.disc(b[0], b[1], b[2], 0.07, [1, 0.5, 0.15, 0.22], 36);
          top.ring(b[0], b[1], b[2], 0.08, [1, 0.5, 0.15, 0.9], 36, px(2));
        }
      }
      const rr = 0.42 + 0.05 * Math.sin(t * 0.008),
        rc = A.sticky ? [1, 0.82, 0.3, 1] : cy;
      top.ring(rx, rz, rr, 0.11, rc, 24, px(2.5));
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + cam.yaw;
        const cx = Math.cos(a),
          cz = Math.sin(a);
        top.wline(
          [rx + cx * rr * 0.55, 0.11, rz + cz * rr * 0.55],
          [rx + cx * rr * 1.5, 0.11, rz + cz * rr * 1.5],
          px(2.5),
          rc,
        );
      }
      top.disc(rx, rz, 0.07, 0.11, rc, 8);
    }
    // the chain so far: each step's path, and a ring where it ends in the colour of the cover there
    if (A.chain.length && !RB(s)) {
      const CC = [
        [0.49, 1, 0.6],
        [1, 0.77, 0.32],
        [1, 0.3, 0.24],
      ];
      for (const stp of A.chain) {
        const P = stp.path,
          mv = stp.verb === VERB.MOVE || stp.verb === VERB.DRAG;
        if (mv) {
          let lx = stp.from[0],
            lz = stp.from[1];
          for (let i = 0; i + 2 < P.length; i += 9) {
            top.wline([lx, 0.09, lz], [P[i], 0.09, P[i + 2]], px(3), [0.4, 1, 1, 0.75]);
            lx = P[i];
            lz = P[i + 2];
          }
          top.wline([lx, 0.09, lz], [stp.end[0], 0.09, stp.end[1]], px(3), [0.4, 1, 1, 0.75]);
        } else {
          const l = Math.hypot(stp.c[2], stp.c[3]) || 1;
          arrow(
            top,
            stp.from[0],
            stp.from[1],
            stp.from[0] + (stp.c[2] / l) * 1.6,
            stp.from[1] + (stp.c[3] / l) * 1.6,
            0.09,
            [1, 0.82, 0.3, 0.9],
            px(3),
          );
        }
        const c = stp.cov < -1 ? [0.6, 0.7, 0.8] : CC[Math.max(0, stp.cov)];
        top.ring(stp.end[0], stp.end[1], 0.5, 0.1, [c[0], c[1], c[2], 0.95], 24, px(3));
        top.disc(stp.end[0], stp.end[1], 0.5, 0.09, [c[0], c[1], c[2], 0.18], 20);
      }
    }
    // cover: where the character stands now, or where the move being aimed would end. Lines run to whoever sees the spot; shields sit where a line of sight is stopped
    A.cov = null;
    let covCur = null;
    if (s.phase === 'player' && !RB(s) && !s.over && !A.replay && o && Gm.alive(o) && o.hidden < 0) {
      const p0 = opPos(),
        st = o.stance | 0;
      covCur = [0, 1, 2].map((n) => Gm.coverWorst(Gm.coverAt(g, p0[0], p0[1], n, o.b)));
      const moving = !!(A.aim && A.aimW && canAim() && A.verb === VERB.MOVE);
      if (moving || !A.aim) {
        let cx = p0[0],
          cz = p0[1];
        if (moving) {
          cx = A.aimW[0];
          cz = A.aimW[1];
          const P = A.prev && A.prev.path;
          if (P && P.length >= 3) {
            cx = P[P.length - 3];
            cz = P[P.length - 1];
          }
        }
        const cg = moving ? PG() : g,
          rows = Gm.coverAt(cg, cx, cz, st, o.b),
          wst = moving ? [0, 1, 2].map((n) => Gm.coverWorst(Gm.coverAt(cg, cx, cz, n, o.b))) : covCur,
          open = rows.filter((q) => q[1] > 0);
        A.cov = {
          x: cx,
          z: cz,
          moving,
          rows,
          w: wst,
          st,
          shields: [],
          stopped: open.length > 0 && open.every((q) => q[2] === 0),
        };
        const CC = [
          [0.49, 1, 0.6],
          [1, 0.77, 0.32],
          [1, 0.3, 0.24],
        ];
        for (const q of rows) {
          const e = cg.s.ents[q[0]],
            ex = cg.w.F[e.b * S],
            ez = cg.w.F[e.b * S + 2],
            c = CC[q[1]];
          if (q[1] === 2) top.wline([ex, 0.1, ez], [cx, 0.1, cz], px(2.5), [c[0], c[1], c[2], 0.9]);
          else if (q[1] === 1) {
            const dx = cx - ex,
              dz = cz - ez,
              l = Math.hypot(dx, dz) || 1,
              n = Math.max(1, Math.round(l / 0.9));
            for (let i = 0; i < n; i++) {
              const a0 = i / n,
                a1 = (i + 0.55) / n;
              top.wline([ex + dx * a0, 0.1, ez + dz * a0], [ex + dx * a1, 0.1, ez + dz * a1], px(2), [
                c[0],
                c[1],
                c[2],
                0.8,
              ]);
            }
          } else {
            A.cov.shields.push([q[3], q[4], q[5]]);
            top.wline([q[3], 0.1, q[5]], [cx, 0.1, cz], px(1.2), [c[0], c[1], c[2], 0.45]);
          }
        }
        if (moving) {
          const m = wst[st],
            c = CC[Math.max(0, m)];
          top.ring(cx, cz, 0.68, 0.11, [c[0], c[1], c[2], 0.95], 28, px(3));
        }
      }
    }
    {
      const key = covCur ? covCur.join() : '';
      if (key !== A.covKey) {
        A.covKey = key;
        document.querySelectorAll('#stance button').forEach((b) => {
          if (covCur) b.dataset.c = covCur[+b.dataset.s];
          else delete b.dataset.c;
        });
      }
    }
    // debug: contacts, AABBs
    if (A.debug) {
      for (let c = 0; c < w.nc; c++) {
        const k = c * C.CS;
        top.pt([w.CF[k + 3], w.CF[k + 4], w.CF[k + 5]], [1, 0.2, 0.8, 1]);
      }
      for (let b = 1; b < w.n; b++) {
        const fl = w.I[b * NI + IO.FL];
        if (!(fl & FL.F_ACTIVE) || fl & FL.F_STATIC) continue;
        top.box(Array.from(w.AB.subarray(b * 6, b * 6 + 6)), fl & FL.F_SLEEP ? [0.3, 0.5, 1, 0.5] : [0.3, 1, 0.4, 0.8]);
      }
    }
    ov.top = top;
    const parts = SCN.updateParticles(dt, cam);
    r.draw(cam, ov, parts);
    const tag = $('aimtag');
    if (A.aim && canAim()) {
      const c = aimCost(),
        left = PG().s.ap - c;
      const rs = retScreen() || [cam.w / 2, cam.h / 2];
      let extra = '';
      if (A.prev) {
        const nz = A.prev.noise.length
          ? 'noise ' + Math.max(...A.prev.noise.map((n) => n[2])).toFixed(0) + ' m'
          : 'silent';
        extra = nz;
        if (A.verb === VERB.TAG) extra = 'marks it';
        if (A.prev.over && !A.prev.over.win) extra = '<b style="color:#ff5a48">this kills Moth</b>';
      }
      tag.style.display = 'block';
      if (!A.prev && (A.verb === VERB.TAG || A.verb === VERB.SYNC))
        extra = A.verb === VERB.TAG ? 'no enemy in sight here' : 'no tagged enemy here';
      let cv = '';
      if (A.cov && A.cov.moving) {
        const C2 = A.cov;
        cv =
          '<br><b class="cv' +
          C2.w[C2.st] +
          '">' +
          COVW[C2.w[C2.st] + 1] +
          (C2.stopped ? ' · shots stopped' : '') +
          '</b> &nbsp; <span class="cvs">' +
          [0, 1, 2]
            .map((n) => '<u class="cv' + C2.w[n] + (n === C2.st ? ' on' : '') + '">' + Gm.STANCEN[n] + '</u>')
            .join(' ') +
          '</span>';
      }
      {
        const ch = A.prev && A.ch && isShot(A.verb) ? A.ch : null;
        if (ch)
          extra =
            Gm.SKN[ch.kind].toLowerCase() +
            ' skill ' +
            ch.skill +
            ch.fac.map((f) => ', ' + f[0]).join('') +
            (extra ? ' · ' + extra : '');
        const h =
          vname(PG(), A.verb) +
          (aimPart() ? ' · ' + Gm.PARTN[aimPart()] : '') +
          (ch ? ' · <b class="pct">' + ch.p + '% to hit</b>' : '') +
          ' · ' +
          '◆'.repeat(c) +
          ' ' +
          c +
          ' AP <i>· ' +
          left +
          ' left after' +
          (extra ? ' · ' + extra : '') +
          '</i>' +
          cv;
        if (h !== A.tagH) {
          A.tagH = h;
          tag.innerHTML = h;
        }
      }
    } else tag.style.display = 'none';
    labels();
    if (shx || shz) {
      cam.tx -= shx;
      cam.tz -= shz;
    }
  }
  const COVW = ['CLEAR', 'IN COVER', 'IN THE OPEN', 'SEEN'];
  function arrow(ov, x0, z0, x1, z1, y, c, wd) {
    const dx = x1 - x0,
      dz = z1 - z0,
      l = Math.hypot(dx, dz);
    if (l < 0.2) return;
    const ux = dx / l,
      uz = dz / l;
    ov.wline([x0, y, z0], [x1 - ux * 0.3, y, z1 - uz * 0.3], wd, [c[0], c[1], c[2], c[3] * 0.3], c);
    ov.tri(
      [x1, y, z1],
      [x1 - ux * 0.55 - uz * 0.28, y, z1 - uz * 0.55 + ux * 0.28],
      [x1 - ux * 0.55 + uz * 0.28, y, z1 - uz * 0.55 - ux * 0.28],
      c,
    );
  }
  // what a hit will have done to a jointed figure: e as it is now, q as the preview left it
  function predOf(e, q) {
    if (!e.limp)
      return q.st === ST.DOWN && e.st !== ST.DOWN
        ? ['DROPS', 'good']
        : (q.falls | 0) > (e.falls | 0)
          ? ['FALLS', 'good']
          : (q.zwear | 0) > (e.zwear | 0)
            ? ['WOUNDS', '']
            : null; // the dead on machine legs
    const torn = (r) => q.limp[r] === 2 && e.limp[r] !== 2,
      broke = (r) => q.limp[r] === 1 && !e.limp[r];
    if (e.t === 'dead')
      return q.st === ST.DOWN && e.st !== ST.DOWN
        ? [q.limp[0] === 2 ? 'HEAD OFF' : 'DROPS', 'good']
        : (q.crawl | 0) > (e.crawl | 0)
          ? [torn(3) || torn(4) ? 'LEG OFF · CRAWLS' : 'CRAWLS', 'good']
          : q.st === ST.STUN && e.st !== ST.STUN
            ? ['KNOCKED DOWN', 'good']
            : torn(1) || torn(2)
              ? ['ARM OFF', 'good']
              : broke(1) || broke(2)
                ? ['ARM BROKEN', '']
                : q.stag && !e.stag
                  ? ['STAGGERS', '']
                  : q.st === ST.HUNT && e.st === ST.DORMANT
                    ? ['WAKES', 'bad']
                    : null;
    if (q.st === ST.DOWN && e.st !== ST.DOWN) return ['KILLED', 'good'];
    if (q.st === ST.HELD && q.hk === 'yield' && e.st !== ST.HELD) return ['GIVES UP', 'good'];
    if (q.st === ST.STUN && e.st !== ST.STUN)
      return [torn(3) || torn(4) ? 'LEG OFF' : broke(3) || broke(4) ? 'LEG BROKEN' : 'FALLS', 'good'];
    if (torn(1) || torn(2)) return ['ARM OFF', 'good'];
    if (broke(1) || broke(2)) return ['ARM BROKEN', ''];
    if ((q.bleed | 0) > (e.bleed | 0)) return ['BLEEDS', 'good'];
    return q.st === e.st
      ? null
      : q.st === ST.ALERT
        ? ['SPOTS YOU', 'bad']
        : q.st === ST.SEARCH
          ? ['SEARCHES', 'bad']
          : q.st === ST.SUSP
            ? ['NOTICES', '']
            : null;
  }
  // the part picker's words: one preview per part, one a frame, once the aim has settled
  function partWords(t) {
    const pg = PG(),
      o = Gm.op(pg),
      tg = Gm.aimEnt(pg, pg.w.F[o.b * S] + A.aim[0] / Gm.Q, pg.w.F[o.b * S + 2] + A.aim[1] / Gm.Q, 1.0);
    if (!tg) return;
    const key =
      A.verb + ':' + A.aim[0] + ':' + A.aim[1] + ':' + A.chain.length + ':' + pg.s.ap + ':' + pg.s.turn + ':' + tg.id;
    if (!A.pw || A.pw.key !== key) {
      A.pw = { key, w: [], at: t, id: tg.id };
      A.uiKey = '';
      return;
    }
    if (t - A.pw.at < 60 || A.pw.w.length > 6) return;
    A.pw.at = t;
    const p = A.pw.w.length;
    let wd = ['', ''];
    if (Gm.vcost(pg, A.verb) + (p ? 1 : 0) <= pg.s.ap) {
      const pv = Gm.preview(pg, A.verb, A.aim[0], A.aim[1], p),
        e = pg.s.ents[tg.id];
      const r = pv ? predOf(e, pv.ents[tg.id]) : null;
      wd = r || ['no effect', 'dim'];
      if (pv && pv.over && !pv.over.win) wd = ['YOU DIE', 'bad'];
    }
    {
      const ch = Gm.hitChance(pg, A.verb, A.aim[0], A.aim[1], p);
      wd = [wd[0], wd[1], ch ? ch.p : -1];
    }
    A.pw.w.push(wd);
    A.uiKey = '';
    A.prevKey = ''; // the main preview is taken again, since previews share one scratch world
  }
  function labels() {
    const g = A.g,
      s = g.s,
      F = g.w.F;
    const box = $('labels');
    let k = 0;
    const put = (x, y, z, txt, cls) => {
      let el = A.labels[k];
      if (!el) {
        el = document.createElement('div');
        el.className = 'lb';
        box.appendChild(el);
        A.labels[k] = el;
      }
      const p = A.cam.project(x, y, z);
      el.style.transform = 'translate(' + (p[0] | 0) + 'px,' + (p[1] | 0) + 'px)';
      if (el.textContent !== txt) el.textContent = txt;
      el.className = 'lb ' + cls;
      el.style.display = 'block';
      k++;
    };
    const pv = A.prev && A.aim ? A.prev.ents : null;
    for (const e of s.ents) {
      if (!e.b && e.b !== 0) continue;
      if (!(g.w.I[e.b * NI + IO.FL] & FL.F_ACTIVE)) continue;
      const x = F[e.b * S],
        y = F[e.b * S + 1],
        z = F[e.b * S + 2];
      let pred = null;
      if (pv && pv[e.id] && e.t === 'zdead' && !(A.zHidS && A.zHidS.has(e.id))) pred = predOf(e, pv[e.id]);
      else if (pv && pv[e.id] && e.rig && (e.t === 'dead' || pv[e.id].st === e.st)) pred = predOf(e, pv[e.id]);
      else if (pv && pv[e.id] && pv[e.id].st !== e.st) {
        const n = pv[e.id].st;
        if (e.t === 'guard' || e.t === 'heavy')
          pred =
            n === ST.HELD && pv[e.id].hk === 'yield'
              ? ['GIVES UP', 'good']
              : n === ST.STUN
                ? ['FALLS', 'good']
                : n === ST.DOWN
                  ? ['KILLED', 'good']
                  : n === ST.ALERT
                    ? ['SPOTS YOU', 'bad']
                    : n === ST.SEARCH
                      ? ['SEARCHES', 'bad']
                      : n === ST.SUSP
                        ? ['NOTICES', '']
                        : null;
        else if (e.t === 'dead') pred = n === ST.HUNT ? ['WAKES', 'bad'] : n === ST.DOWN ? ['DESTROYED', 'good'] : null;
        else if (e.t === 'prisoner' && n === ST.DOWN) pred = ['VARGA DIES', 'bad'];
        else if ((e.t === 'hauler' || e.t === 'mech') && n === ST.DOWN) pred = ['WRECKED', 'good'];
      }
      if (pv && e.t === 'op' && pv[e.id] && (pv[e.id].hp | 0) < (e.hp | 0)) pred = ['YOU ARE HIT', 'bad'];
      if (pred) {
        put(x, y + 1.7, z, pred[0], 'pred ' + pred[1]);
        continue;
      }
      if (e.t === 'guard' || e.t === 'heavy') {
        const tx =
          e.st === ST.ALERT
            ? '!'
            : e.st === ST.SUSP
              ? '?'
              : e.st === ST.SEARCH
                ? '!?'
                : e.st === ST.STUN
                  ? 'z' + e.stun
                  : e.st === ST.HELD
                    ? e.hk === 'yield'
                      ? 'GAVE UP'
                      : (e.hk === 'grab' ? 'HELD ' : 'HANDS UP ') + e.held
                    : '';
        if (!tx && e.bleed > 0 && Gm.alive(e)) put(x, y + 1.4, z, 'bleeding ' + e.bleed, 'st1');
        if (tx) put(x, y + 1.4, z, tx, 'st' + e.st);
      }
      if (e.tag && Gm.alive(e)) put(x, y + 1.95, z, '◈', 'tag');
      if (e.t === 'box' && e.st === ST.OK && Gm.op(g).hidden === e.id && !A.aim)
        put(x, y + 0.95, z, 'ROOK · BOX', 'op');
      if (e.t === 'dead' && e.st === ST.HUNT) put(x, y + 1.4, z, '☠', 'dead');
      if (e.t === 'zdead' && e.st === ST.HUNT && !(A.zHidS && A.zHidS.has(e.id))) put(x, y + 1.5, z, '☠', 'dead');
      if (e.rig && !A.aim && (e.st === ST.DOWN || e.st === ST.STUN || e.st === ST.HELD) && Gm.kitHas(e)) {
        const p = opPos();
        if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < 1.9 * 1.9) put(x, y + 0.9, z, 'LOOT', 'pred good');
      }
      if (e.t === 'flare' && e.st === ST.OK) put(x, y + 0.5, z, '✹ ' + e.turns, 'st3');
      if (e.t === 'cache' && e.st === ST.OK && !A.aim) {
        const p = opPos();
        if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < 1.8 * 1.8) {
          if (Gm.glazed(g, e)) put(x + 1.2, y + 0.9, z, 'GLASS · ' + Gm.GLASS.hold + ' N', 'pred bad');
          else if (e.door === undefined && !e.cab && Gm.covering(g, e) >= 0) {
            const c = Gm.liftChance(g);
            put(
              x,
              y + 1.3,
              z,
              c ? 'PINNED · LIFT ' + c.p + '% · ' + c.f + ' N UNDER ' + c.kg + ' KG' : 'PINNED',
              c && c.p >= 50 ? 'pred good' : 'pred bad',
            );
          } else if (Gm.shut(g, e)) {
            const c = s.kit.tools.crowbar > 0 ? Gm.pryChance(g) : null;
            put(
              x,
              y + 1.1,
              z,
              c ? 'PRY ' + c.p + '% · ' + c.tip + ' N OF ' + c.latch : 'LATCHED · NEEDS A CROWBAR',
              c && c.p >= 50 ? 'pred good' : 'pred bad',
            );
          } else put(x, y + 0.9, z, 'SEARCH', 'pred good');
        }
      }
      if (e.t === 'prisoner' && Gm.alive(e)) put(x, y + 1.3, z, e.st === ST.BOUND ? 'VARGA' : 'VARGA ⇢ LZ', 'pris');
      if (e.t === 'op' && Gm.alive(e) && e === Gm.op(g) && e.hidden < 0 && !A.aim) {
        const nm = unname((e.name || 'Moth').toUpperCase());
        const cw = A.cov && !A.cov.moving ? A.cov.w[A.cov.st] : null;
        put(
          x,
          y + F[e.b * S + O.HY] + 0.45,
          z,
          (e.stance ? nm + ' · ' + Gm.STANCEN[e.stance].toUpperCase() : nm) +
            (cw === null ? '' : ' · ' + COVW[cw + 1] + (A.cov.stopped ? ' · SHOTS STOPPED' : '')),
          'op' + (cw === null ? '' : ' cv' + cw),
        );
      }
    }
    if (A.cov) for (const q of A.cov.shields) put(q[0], q[1], q[2], '', 'cov');
    if (A.chain.length && !RB(s))
      A.chain.forEach((stp, i) =>
        put(
          stp.end[0],
          0.1,
          stp.end[1],
          i +
            1 +
            (stp.dead
              ? ' · DOWN'
              : stp.verb === VERB.MOVE || stp.verb === VERB.DRAG
                ? ''
                : ' · ' + Gm.VERBN[stp.verb].toUpperCase()),
          'pred wp' +
            (!stp.dead && (stp.verb === VERB.MOVE || stp.verb === VERB.DRAG) ? ' wpn' : '') +
            (stp.cov === 2 || stp.dead ? ' bad' : stp.cov === 1 ? ' mid' : ' good'),
        ),
      );
    // speech: new lines from the guards, shown above the speaker for a few seconds
    const now = performance.now();
    if (s.barkN < A.barkSeen) A.barkSeen = 0;
    for (const b of s.barks)
      if (b[0] > A.barkSeen) {
        A.barkSeen = b[0];
        A.bubbles = A.bubbles.filter((q) => q.id !== b[1]);
        A.bubbles.push({ id: b[1], txt: b[2], t: now });
        if (!A.ff && !A.replay) SFX.bark();
      }
    A.bubbles = A.bubbles.filter((q) => now - q.t < 2600 + q.txt.length * 45);
    for (const q of A.bubbles) {
      const e = s.ents[q.id];
      if (!e || !(g.w.I[e.b * NI + IO.FL] & FL.F_ACTIVE)) continue;
      put(F[e.b * S], F[e.b * S + 1] + 2.45, F[e.b * S + 2], q.txt, 'say');
    }
    for (let i = k; i < A.labels.length; i++) A.labels[i].style.display = 'none';
  }
  // SIGHT (the yard): what lies outside his view is darkened on the screen and the zombie is not drawn while he cannot see it. Sounds still reach you.
  function fogDraw(g) {
    let cv = $('fog');
    if (!cv) {
      cv = document.createElement('canvas');
      cv.id = 'fog';
      cv.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none';
      /* sized in screen points: without this a phone showed it at 2x size from the top-left corner */ $('cv').after(
        cv,
      );
    }
    const s = g.s,
      o = Gm.op(g),
      on = A.fog && s.yard && !A.replay && !A.debug && o && Gm.alive(o);
    const dpr = Math.min(2, window.devicePixelRatio || 1),
      W = Math.round(innerWidth * dpr),
      H = Math.round(innerHeight * dpr);
    if (cv.width !== W || cv.height !== H) {
      cv.width = W;
      cv.height = H;
      cv.style.width = innerWidth + 'px';
      cv.style.height = innerHeight + 'px';
    }
    const x = cv.getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, W, H);
    if (!on) return;
    const w = g.w,
      F = w.F,
      E = Gm.eyeOf(g, o),
      f = Gm.fwdOf(w, o.b),
      y0 = Math.atan2(f[0], f[2]),
      half = Gm.OSEE.cone / 2,
      n = 72,
      c = A.cam,
      k = (dpr * c.w) / innerWidth,
      sx = (p) => [p[0] * k, p[1] * k];
    x.fillStyle = 'rgba(3,6,12,0.8)';
    x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'destination-out';
    x.fillStyle = x.strokeStyle = '#000';
    x.beginPath();
    const P0 = sx(c.project(E[0], 0, E[2]));
    x.moveTo(P0[0], P0[1]);
    const hits = [];
    for (let i = 0; i <= n; i++) {
      const a = y0 - half + (2 * half * i) / n,
        dx = Math.sin(a),
        dz = Math.cos(a);
      let T = Gm.OSEE.far;
      const rr = Gm.sightRay(g, o, E, dx, 0, dz, T, 1);
      if (rr.hb >= 0) T = rr.t + 0.15;
      /* his own rifle does not block the view */ const q = sx(c.project(E[0] + dx * T, 0, E[2] + dz * T));
      x.lineTo(q[0], q[1]);
      hits.push(
        rr.hb >= 0 ? { x: E[0] + dx * (rr.t + 0.03), z: E[2] + dz * (rr.t + 0.03), top: w.AB[rr.hb * 6 + 4] } : null,
      );
    }
    x.closePath();
    x.fill();
    /* WHAT STOPS HIS VIEW IS SEEN (version 61): the ground he sees is cut out of the dark above, but a wall or a drum standing where a line of sight ends stands up off that ground, so the face it turns to him is cut out too, from its foot to its top; only what lies behind it stays dark */
    for (let i = 0; i < n; i++) {
      const h0 = hits[i],
        h1 = hits[i + 1];
      if (!h0 || !h1 || Math.hypot(h1.x - h0.x, h1.z - h0.z) > 1.5) continue;
      const a0 = sx(c.project(h0.x, 0, h0.z)),
        a1 = sx(c.project(h1.x, 0, h1.z)),
        b1 = sx(c.project(h1.x, h1.top, h1.z)),
        b0 = sx(c.project(h0.x, h0.top, h0.z));
      x.beginPath();
      x.moveTo(a0[0], a0[1]);
      x.lineTo(a1[0], a1[1]);
      x.lineTo(b1[0], b1[1]);
      x.lineTo(b0[0], b0[1]);
      x.closePath();
      x.fill();
      x.lineWidth = 1.5 * dpr;
      x.stroke();
    }
    const r = Gm.OSEE.near,
      pc = sx(c.project(E[0], 0, E[2])),
      pr = sx(c.project(E[0] + c.right[0] * r, 0, E[2] + c.right[2] * r));
    x.beginPath();
    x.ellipse(
      pc[0],
      pc[1],
      Math.hypot(pr[0] - pc[0], pr[1] - pc[1]),
      Math.hypot(pr[0] - pc[0], pr[1] - pc[1]) * Math.sin(0.72),
      0,
      0,
      2 * Math.PI,
    );
    x.fill();
    {
      const ob = o.b * S,
        a = sx(c.project(F[ob], 0, F[ob + 2])),
        b2 = sx(c.project(F[ob], 1.95, F[ob + 2])),
        rw = (Math.hypot(pr[0] - pc[0], pr[1] - pc[1]) / Gm.OSEE.near) * 0.3;
      x.lineCap = 'round';
      x.lineWidth = rw * 2;
      x.beginPath();
      x.moveTo(a[0], a[1]);
      x.lineTo(b2[0], b2[1]);
      x.stroke();
    }
    /* he himself is always seen */ x.globalCompositeOperation = 'source-over';
  }
  function minimap() {
    const cv = $('mini'),
      c = cv.getContext('2d'),
      W = cv.width,
      H = cv.height,
      g = A.g,
      s = g.s,
      F = g.w.F,
      M = g.M;
    const yd = M.yard ? M.yard + 1 : 0,
      mw = yd ? yd * 2 : Gm.MAPW,
      mh = yd ? yd * 2 : Gm.MAPH;
    const kx = W / mw,
      kz = H / mh;
    const X = (x) => (mw / 2 - x) * kx,
      Z = (z) => (mh / 2 - z) * kz;
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#1a2534';
    c.fillRect(0, 0, W, H);
    if (!yd) {
      c.strokeStyle = '#4b5d73';
      c.lineWidth = 2;
      c.strokeRect(X(20), Z(22), 40 * kx, 36 * kz);
    }
    for (const st of M.statics) {
      if (st[5] === -1 || st[5] === 21) continue;
      c.fillStyle = st[5] === 20 ? '#3b485a' : '#8fa3bb';
      c.fillRect(X(st[0] + st[2]), Z(st[1] + st[3]), Math.max(2, st[2] * 2 * kx), Math.max(2, st[3] * 2 * kz));
    }
    for (const l of M.lz) {
      c.fillStyle = 'rgba(80,255,150,.85)';
      c.beginPath();
      c.arc(X(l[0]), Z(l[1]), 2.8 * kx, 0, 7);
      c.fill();
    }
    const dot = (b, col, r) => {
      c.fillStyle = col;
      c.beginPath();
      c.arc(X(F[b * S]), Z(F[b * S + 2]), r, 0, 7);
      c.fill();
    };
    for (const e of s.ents) {
      if (e.b === undefined || !(g.w.I[e.b * NI + IO.FL] & FL.F_ACTIVE)) continue;
      if (e.t === 'guard' || e.t === 'heavy') {
        if (Gm.canAct(e))
          dot(
            e.b,
            e.st === ST.ALERT ? '#ff3b2f' : e.st === ST.CALM ? '#ffc552' : '#ff8a3a',
            e.t === 'heavy' ? 5.5 : 4.5,
          );
        else dot(e.b, e.st === ST.HELD ? '#7be08a' : '#667', 3.5);
        if (e.tag && Gm.alive(e)) {
          c.strokeStyle = '#5fe0f5';
          c.lineWidth = 2;
          c.strokeRect(X(F[e.b * S]) - 7, Z(F[e.b * S + 2]) - 7, 14, 14);
        }
      } else if (
        (e.t === 'dead' || e.t === 'zdead') &&
        e.st === ST.HUNT &&
        !(e.t === 'zdead' && A.zHidS && A.zHidS.has(e.id))
      )
        dot(e.b, '#9dff6a', e.t === 'zdead' ? 6.5 : 4.5); /* the yard: only while he sees it */
      else if (e.t === 'cache' && e.st === ST.OK) {
        c.fillStyle = '#ffd95a';
        c.fillRect(X(F[e.b * S]) - 3, Z(F[e.b * S + 2]) - 3, 6, 6);
      } else if ((e.t === 'hauler' || e.t === 'mech') && Gm.alive(e)) {
        c.fillStyle = '#ff9d2e';
        c.fillRect(X(F[e.b * S]) - 5, Z(F[e.b * S + 2]) - 6, 10, 12);
      } else if (e.t === 'tape' && e.st === ST.OK) dot(e.b, '#ffe14a', 3.5);
      else if (e.t === 'prisoner' && Gm.alive(e) && e.st !== ST.GONE) {
        dot(e.b, '#fff', 5.5);
        c.strokeStyle = '#fff';
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(X(F[e.b * S]), Z(F[e.b * S + 2]), 9 + 2 * Math.sin(performance.now() / 300), 0, 7);
        c.stroke();
      }
    }
    if (Gm.alive(Gm.op(g))) {
      const p = opPos();
      c.fillStyle = '#5fe0f5';
      c.beginPath();
      c.arc(X(p[0]), Z(p[1]), 5.5, 0, 7);
      c.fill();
      c.strokeStyle = '#04121a';
      c.lineWidth = 1.5;
      c.stroke();
    }
    // the camera's view
    const cam = A.cam,
      q = [
        [0, 0],
        [cam.w, 0],
        [cam.w, cam.h],
        [0, cam.h],
      ].map((p) => cam.unproject(p[0], p[1], 0));
    c.strokeStyle = 'rgba(255,255,255,.7)';
    c.lineWidth = 1.5;
    c.beginPath();
    q.forEach((p, i) => {
      if (i) c.lineTo(X(p[0]), Z(p[2]));
      else c.moveTo(X(p[0]), Z(p[2]));
    });
    c.closePath();
    c.stroke();
  }
  function hud(t) {
    if (t - (A.miniT || 0) > 90) {
      A.miniT = t;
      minimap();
    }
    if (!A.debug || t - (A.hudT || 0) < 250) return;
    A.hudT = t;
    const g = A.g;
    const h = Gm.hashGame(g);
    $('stats').textContent =
      'step ' +
      A.stepMs.toFixed(3) +
      ' ms · bodies ' +
      g.w.n +
      ' · awake ' +
      g.w.stats.awake +
      (A.prevMs ? ' · preview ' + A.prevMs.toFixed(1) + ' ms' : '') +
      ' · draws ' +
      A.r.draws +
      ' · instances ' +
      A.r.n +
      ' · hash ' +
      h.toString(16).padStart(8, '0');
  }
  function statsText() {
    const g = A.g;
    return (
      'step ' +
      A.stepMs.toFixed(3) +
      ' ms · bodies ' +
      g.w.n +
      ' · preview ' +
      (A.prevMs || 0).toFixed(1) +
      ' ms · draws ' +
      A.r.draws +
      ' · instances ' +
      A.r.n
    );
  }
  G.app = {
    showHelp,
    showBrief,
    refreshHUD,
    retScreen,
    chainAdd,
    chainGo,
    chainUndo,
    aimPos,
    AU,
    boot,
    A,
    doCmd,
    pickVerb,
    startGame,
    resetView,
    setAimWorld,
    confirmAim,
    clearAim,
    statsText,
    selectChar,
    opPos,
    mgOpen,
    mgFire,
  };
})(typeof globalThis !== 'undefined' ? (globalThis.G = globalThis.G || {}) : this);
