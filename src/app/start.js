// app.js, part: starting the page and a game, saving, resizing. The parts are joined in the order src/sources.json lists and share one scope.

// ---------------- setup ----------------
function boot() {
  if (/[?&]sounds=1/.test(location.search)) return soundBoard(); // the soundboard page instead of the game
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
  A.saveAt = 0;
  A.behind = 0;
  A.heldSent = null;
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
    if (f.k === 'zin' || f.k === 'zout')
      SCN.wound(A.sc, g, p, f.k === 'zout'); /* the hole stays on the body where the round went in or came out */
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
    } else if (f.k === 'glass') {
      SCN.fxSpark(p[0], p[1], p[2], 16, 0.8, 0.95, 1);
      SCN.fxPuff(p[0], p[1], p[2], 3, 0.3, 0.8, 0.9, 1);
      SFX.glass();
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
if (typeof document !== 'undefined')
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && A.g && A.g.s && A.g.s.yard) save();
  }); /* (version 83) the game is saved as the page is hidden or closed, so the longer gap between timed saves loses nothing */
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
