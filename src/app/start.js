// app.js, part: starting the page and a game, saving, resizing. The parts are joined in the order src/sources.json lists and share one scope.

// ---------------- setup ----------------
function boot() {
  if (/[?&]sounds=1/.test(location.search)) {
    loadCard(null);
    return soundBoard(); // the soundboard page instead of the game
  }
  try {
    boot1();
  } catch (e) {
    loadFail('The game failed to start: ' + (e && e.message), false);
  }
}
function boot1() {
  const cv = $('cv');
  A.cv = cv;
  try {
    A.r = new G.render.Renderer(cv);
  } catch (e) {
    $('fatal').textContent = 'This device cannot run the game: ' + e.message;
    $('fatal').style.display = 'block';
    loadCard(null);
    return;
  }
  A.cam = new G.cam.Camera();
  resize();
  window.addEventListener('resize', resize);
  setupInput();
  setupUI();
  let seed = 0,
    log = [],
    opts = {};
  try {
    const sv = JSON.parse(localStorage.getItem('silentthaw.save') || 'null');
    if (sv && sv.v === 2) {
      seed = sv.seed;
      log = sv.log;
      opts = sv.opts || {};
    }
    if (opts.town && !(opts.town.kinds && opts.town.cols)) {
      seed = 0;
      log = [];
      opts = {};
    } /* (version 187) a trip in a town saved before the town was one world: let go, with its town (townLoad) */
  } catch (e) {
    /* no storage */
  }
  const q = new URLSearchParams(location.search);
  A.r.models = q.get('models') === 'old' ? '' : 'real'; // (version 140) the sculpted models (models.js) are the normal look; ?models=old brings back the old block figures
  if (q.get('look') && A.r.setLook) A.r.setLook(parseInt(q.get('look'), 10) || 0); // TRIAL art styles (looks.js): 1 grey day, 2 ink, 3 pixel, 4 toy; none without it
  A.perf = q.get('perf') === '1'; // (version 129) the frame's costs shown on the screen (frame.js)
  // (version 156) the frame rate sits at the bottom of the screen beside the version label, in every interface (Jeff: "can we get the fps at the bottom?"); before, it was in the top bar, which the newer interfaces hide
  if (q.get('seed')) {
    seed = parseInt(q.get('seed'), 10) >>> 0;
    log = [];
    opts = {};
  }
  if (!seed) seed = freshSeed();
  requestAnimationFrame(frame);
  if (q.get('mission') && !log.length) opts = { mission: q.get('mission') }; // (version 176) ?mission=clear-road
  if (!log.length && !q.get('seed') && !Object.keys(opts || {}).length && townBoot())
    return; /* (version 176) a town under way with no visit begun goes on (town-ui.js) */
  if (!log.length) return startGame(seed, log, true, undefined, opts);
  loadCard('Restoring your game…', 0);
  snapGet().then(
    (rec) => startGame(seed, log, false, rec || { none: 1 }, opts),
    (e) => startGame(seed, log, false, { err: e }, opts),
  ); /* (version 124) the game as it stood is read first; without one that fits, the record is played again */
}
function freshSeed() {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return (a[0] % 900000) + 100000;
}
function defaultZoom() {
  return A.cam.h > A.cam.w ? 12.5 : 10.5;
}
function startGame(seed, log, brief, rec, opts) {
  let g = null,
    from = 0,
    why = '';
  if (log.length && rec) {
    // (version 124) THE QUICK RESTORE: the game as it stood at the last save, read back in a moment. It is used only when the same build made it, for
    // this game (same seed, and its inputs are the first ones of the record kept beside it); the inputs given after it are played on from there.
    // Anything else, or any failure, plays the whole record again as before, and the card says why.
    try {
      if (rec.none) why = 'There is no quick save yet, so the game is played again from the start.';
      else if (rec.err) throw rec.err;
      else if (rec.build !== snapBuild())
        why = 'The quick save was made by an older build, so the game is played again from the start.';
      else if (rec.seed !== seed || !rec.sn || rec.sn.n > log.length)
        why = 'The quick save is from another game, so this one is played again from the start.';
      else {
        const t0 = performance.now(),
          g1 = Gm.snapRestore(rec.sn);
        if (JSON.stringify(g1.s.log) !== JSON.stringify(log.slice(0, rec.sn.n)))
          why = 'The quick save is from another game, so this one is played again from the start.';
        else {
          g = g1;
          from = rec.sn.n;
          A.snapMs = performance.now() - t0;
          A.snapLeft = log.length - from; /* inputs given after the quick save, played on from it */
        }
      }
    } catch (e) {
      why = 'The quick save could not be read (' + (e && e.message) + '), so the game is played again from the start.';
    }
    if (why) console.warn('[restore] ' + why);
  }
  if (!g) g = Gm.newGame(seed, Object.assign({ yard: 1 }, opts || {}));
  A.opts =
    opts && opts.town
      ? opts
      : null; /* (version 176) a visit in the town: saved with what it was started with (gameOpts) */
  A.snapOff = null;
  A.restore = null; /* a restore still under way is given up */
  A.g = null; /* nothing is drawn, stepped or saved until the game is ready */
  A.focus = null;
  A.fq = [];
  A.slow = false;
  A.faceD = null;
  A.aimD = null;
  A.fire = 0;
  A.play = false;
  A.pend = [];
  A.pauseN = g.s.pauseN | 0;
  A.prev = null;
  A.run = null;
  A.replay = null;
  if (from >= log.length) return startReady(g, brief);
  // RESTORING A SAVED GAME: the save is the seed and every input given, so the game is played again from the start, which takes as long as the
  // physics took the first time. It runs in short pieces so the page keeps drawing the loading card and its bar, and a failure is shown on it.
  const R = (A.restore = { g, log, i: from, brief });
  loadCard('Restoring your game…', from / log.length, why);
  const piece = () => {
    if (A.restore !== R) return;
    const end = performance.now() + 40;
    try {
      if (R.i === from && from)
        Gm.runToRest(
          g,
        ); /* the quick save may stand partway through an input: it is finished first, as the record's play does */
      while (R.i < log.length && performance.now() < end) {
        if (!Gm.cmd(g, log[R.i])) {
          R.i = log.length;
          break;
        }
        Gm.runToRest(g);
        R.i++;
      }
    } catch (e) {
      A.restore = null;
      return loadFail(
        'The saved game could not be restored on this build. It stopped at input ' +
          R.i +
          ' of ' +
          log.length +
          ': ' +
          (e && e.message),
        true,
      );
    }
    if (R.i < log.length) {
      loadCard('Restoring your game…', R.i / log.length, why);
      setTimeout(piece, 0);
    } else {
      A.restore = null;
      startReady(g, R.brief);
    }
  };
  setTimeout(piece, 0);
}
function startReady(g, brief) {
  A.g = g;
  chainClear();
  clearAim();
  A.g.fx = [];
  /* from here on the game reports its hits for drawing */ A.sc = SCN.build(A.g);
  A.entSeen = A.g.s.ents.length;
  A.trails.length = 0;
  A.saveAt = 0;
  A.behind = 0;
  A.heldSent = null;
  A.prevF = new Float64Array(A.g.w.F.length);
  A.prevF.set(A.g.w.F);
  A.orgX = A.g.s.orgX || 0;
  A.org = A.g.s.org || 0; /* (version 187) the whole town: where the world's middle lies along the road (townShiftPage) */
  const p = opPos();
  A.cam.tx = p[0];
  A.cam.tz = p[1] + 5;
  A.cam.zoom = defaultZoom();
  A.cam.yaw = CAMYAW;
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
  A.snapAt = -1e9;
  save(true);
  loadCard(null);
}
// THE LOADING CARD (shell.html #load): covers the page until the game is ready. loadCard(text, share) shows the text and a bar filled to share
// (0 to 1); loadCard(null) hides it. loadFail(text, saved) shows what went wrong, with a button to start a new game; with saved, the save that
// failed is kept aside under silentthaw.save.failed, not lost, and Try again replays it once more. Giving up a restore keeps the save aside the same way.
function loadCard(text, share, why) {
  const el = $('load');
  if (!el) return;
  if (text === null) {
    el.style.display = 'none';
    el.dataset.k = '';
    return;
  }
  el.style.display = 'flex';
  const pc = Math.round((share || 0) * 100) + '%';
  if (el.dataset.k !== 'bar') {
    /* built once, then only the bar moves, so a tap on the button is never lost to a rebuild */
    el.dataset.k = 'bar';
    el.querySelector('.card').innerHTML =
      '<h1>THE YARD</h1><p id="loadmsg"></p><div class="bar"><i id="loadbar"></i></div><p id="loadpc"></p><p id="loadwhy"></p><button id="loadnew">Start a new game instead</button>';
    $('loadnew').onclick = () => loadNew(true);
  }
  $('loadmsg').textContent = text;
  $('loadbar').style.width = pc;
  $('loadpc').textContent = pc;
  $('loadwhy').textContent = why || '';
}
function loadFail(text, saved) {
  const el = $('load');
  if (!el) return;
  el.style.display = 'flex';
  el.dataset.k = 'fail';
  el.querySelector('.card').innerHTML =
    '<h1>THE YARD</h1><p id="loadmsg" class="err"></p>' +
    (saved ? '<button id="loadagain">Try again</button>' : '') +
    '<button id="loadnew">Start a new game</button>';
  $('loadmsg').textContent = text;
  $('loadnew').onclick = () => loadNew(saved);
  if (saved) $('loadagain').onclick = () => location.reload();
}
function loadNew(keepAside) {
  try {
    const sv = localStorage.getItem('silentthaw.save');
    if (keepAside && sv) localStorage.setItem('silentthaw.save.failed', sv);
    localStorage.removeItem('silentthaw.save');
  } catch (e) {
    /* no storage */
  }
  try {
    startGame(freshSeed(), [], true);
  } catch (e) {
    loadFail('The game failed to start: ' + (e && e.message), false);
  }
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
function save(force) {
  if (A.g && A.g.s.town && A.g.s.over)
    return; /* (version 176) a finished visit in the town is not saved: the town's own save holds what came of it */
  try {
    localStorage.setItem(
      'silentthaw.save',
      JSON.stringify({ v: 2, seed: A.g.s.seed, log: A.g.s.log, opts: gameOpts(A.g) }),
    );
  } catch (e) {
    /* ignore */
  }
  snapSave(force);
}
// (version 124) THE QUICK SAVE: beside the record of inputs, the game as it stands (Gm.snapTake) goes into the browser's IndexedDB, which holds far
// more than localStorage. One write at a time; a game the snapshot refuses is saved by its record only, and the console says why once.
function snapBuild() {
  const b = $('build');
  return b ? b.textContent : '';
}
function snapDb() {
  if (A.snapDbP) return A.snapDbP;
  A.snapDbP = new Promise((ok, no) => {
    if (typeof indexedDB === 'undefined') return no(new Error('no IndexedDB'));
    const q = indexedDB.open('theyard', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('snap');
    q.onsuccess = () => ok(q.result);
    q.onerror = () => no(q.error || new Error('IndexedDB would not open'));
    q.onblocked = () => no(new Error('IndexedDB blocked'));
  });
  A.snapDbP.catch(() => {});
  return A.snapDbP;
}
function snapGet() {
  return new Promise((ok, no) => {
    const timer = setTimeout(() => no(new Error('IndexedDB took over 3 s')), 3000);
    snapDb().then(
      (db) => {
        const q = db.transaction('snap', 'readonly').objectStore('snap').get('save');
        q.onsuccess = () => {
          clearTimeout(timer);
          ok(q.result || null);
        };
        q.onerror = () => {
          clearTimeout(timer);
          no(q.error || new Error('IndexedDB read failed'));
        };
      },
      (e) => {
        clearTimeout(timer);
        no(e);
      },
    );
  });
}
function snapSave(force) {
  const g = A.g;
  if (!g || !g.s || !g.s.yard || A.snapBusy || A.snapOff) return;
  if (!force && (g.s.steps | 0) - (A.snapAt | 0) < (g.s.secs ? 3600 : 900)) /* (version 187) the whole town is several times more to copy: once a minute */
    return; /* every 15 s of game time, and whenever the page is hidden or closed: taking it costs a phone a moment, so not at every 5 s save */
  if (!force && G.pf.nPhys > 0 && (g.s.steps | 0) - (A.snapAt | 0) < 3600)
    return; /* (version 168) not while any of the dead is in full physics (a fight), unless a minute has gone by: taking it and storing it held his phone's picture still for about a tenth of a second (frame report, version 165) */
  A.snapAt = g.s.steps | 0;
  let rec;
  try {
    const t0 = performance.now();
    rec = { build: snapBuild(), seed: g.s.seed, sn: Gm.snapTake(g) };
    A.snapTakeMs = performance.now() - t0;
  } catch (e) {
    A.snapOff = e.message;
    console.warn('[quick save] off for this game: ' + e.message);
    return;
  }
  A.snapBusy = true;
  snapDb().then(
    (db) => {
      try {
        const t0 = performance.now(),
          tx = db.transaction('snap', 'readwrite');
        tx.objectStore('snap').put(rec, 'save'); /* the copy into storage is made here, before the game steps on */
        A.snapPutMs = performance.now() - t0;
        tx.oncomplete = tx.onabort = tx.onerror = () => (A.snapBusy = false);
      } catch (e) {
        A.snapBusy = false;
        console.warn('[quick save] ' + e.message);
      }
    },
    () => (A.snapBusy = false),
  );
}
if (typeof document !== 'undefined')
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && A.g && A.g.s && A.g.s.yard) save(true);
  }); /* (version 83) the game is saved as the page is hidden or closed, so the longer gap between timed saves loses nothing */
// (version 168) PICTURE SHARPNESS, in the menu: the picture drawn at the screen's own sharpness (up to 2 points a pixel), or at three quarters or half of
// that, for the graphics chip to fill fewer points; the browser stretches it to the screen. Kept in this browser (yard.res).
const RESN = { 1: 'full', 0.75: 'three quarters', 0.5: 'half' };
function resScale() {
  let k = 1;
  try {
    k = +(new URLSearchParams(location.search).get('res') || localStorage.getItem('yard.res') || 1);
  } catch (e) {}
  return RESN[k] ? k : 1;
}
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1) * resScale();
  const w = window.innerWidth,
    h = window.innerHeight;
  A.cv.width = Math.round(w * dpr);
  A.cv.height = Math.round(h * dpr);
  A.cv.style.width = w + 'px';
  A.cv.style.height = h + 'px';
  A.cam.resize(w, h);
}
// (version 187) the picture's memory of where every body was a step ago. In the whole town only the bodies in the area where physics runs are copied (the
// rest have not moved), and of each only its place and its turn; elsewhere all of it, as before
function prevSet() {
  const w = A.g.w,
    F = w.F,
    P = A.prevF;
  if (!A.g.s.secs) return P.set(F);
  const ord = w.order,
    S1 = C.S;
  for (let k = 0; k < w.nOrder; k++) {
    const o = ord[k] * S1;
    P[o] = F[o];
    P[o + 1] = F[o + 1];
    P[o + 2] = F[o + 2];
    P[o + 3] = F[o + 3];
    P[o + 4] = F[o + 4];
    P[o + 5] = F[o + 5];
    P[o + 6] = F[o + 6];
  }
}
// the game has moved the whole world along the road, he having gone on into the next place (game/sectors.js): the view, the picture's memory and its marks go with it
function townShiftPage() {
  const g = A.g,
    dz = A.org - g.s.org,
    dx = (A.orgX || 0) - (g.s.orgX || 0);
  A.org = g.s.org;
  A.orgX = g.s.orgX || 0;
  A.cam.tz += dz;
  if (A.cam.fz != null) A.cam.fz += dz;
  A.cam.tx += dx;
  if (A.cam.fx != null) A.cam.fx += dx;
  A.prevF.set(g.w.F);
  SCN.shift(A.sc, g, dz, dx);
  A.trails.length = 0;
  A.routes = {};
  A.cam.update();
}
