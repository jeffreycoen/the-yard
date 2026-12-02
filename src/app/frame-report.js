// app.js, part: the frame recorder and its report. The parts are joined in the order src/sources.json lists and share one scope.
// (version 163) THE FRAME RECORDER (Jeff: "how can we improve frame rates more?"). While he plays it notes, for every frame, where the time went: the game's
// steps (the dead's physics, their touches, their thinking, the yard's own world), the page's work, building the scene, handing it to the graphics chip, the
// ground marks and labels, and the wait until the next frame (the graphics chip and the screen). It keeps the last minute of play. Menu > Frame report shows it
// as a page he can screenshot or copy. The game's own clocks (G.pf, game/base.js) only read the time; nothing the game decides reads them.
const REC = { N: 3600, NF: 30, buf: null, i: 0, n: 0, cur: null, t0: 0, worst: [], gpu: null };
// the fields of one frame's record
const RF = {
  gap: 0,
  game: 1,
  zPhys: 2,
  zTouch: 3,
  zThink: 4,
  yard: 5,
  zWork: 6,
  page: 7,
  fill: 8,
  submit: 9,
  marks: 10,
  labels: 11,
  hud: 12,
  gpu: 13,
  steps: 14,
  nPhys: 15,
  nNear: 16,
  nDown: 17,
  nScript: 18,
  nHeld: 19,
  inst: 20,
  mesh: 21,
  tris: 22,
  draws: 23,
  cpu: 24,
  frame: 25,
  prev: 26, // (version 169) parts of the page's work: working out the shot ahead and its chance
  use: 27, // what USE offers
  slice: 28, // starting the next slice of time, and the 5 s save
  voice: 29, // the dead's voices
};
function recOn() {
  const g = A.g;
  return !!(g && g.s.live === 2 && !A.modal && !A.intro && !A.replay && !g.s.over && !document.hidden);
}
// at the start of each frame: a fresh record, and the game's clocks set going
function recStart(t, gapMs) {
  if (!REC.buf) REC.buf = new Float32Array(REC.N * REC.NF);
  const P = G.pf;
  P.on = 0; /* set only while the frame's own game steps run (frame.js), so the game copies that work out previews and chances are not counted in */
  P.zPhys = P.zTouch = P.zThink = P.yard = 0;
  const c = REC.cur || (REC.cur = new Float32Array(REC.NF));
  c.fill(0);
  c[RF.gap] = gapMs;
  c[RF.gpu] = -1;
  c[RF.frame] = A.frameN;
  REC.t0 = performance.now();
}
// a part of the frame timed by the page: added to the record
function recAdd(k, ms) {
  if (REC.cur) REC.cur[k] += ms;
}
// at the end of the frame: the game's clocks and counts copied in, the record kept if he was playing
function recEnd() {
  const c = REC.cur;
  if (!c) return;
  const P = G.pf,
    r = A.r;
  c[RF.cpu] = performance.now() - REC.t0;
  c[RF.zPhys] = P.zPhys;
  c[RF.zTouch] = P.zTouch;
  c[RF.zThink] = P.zThink;
  c[RF.yard] = P.yard;
  c[RF.page] = Math.max(
    0,
    c[RF.cpu] - c[RF.game] - c[RF.zWork] - c[RF.fill] - c[RF.submit] - c[RF.marks] - c[RF.labels] - c[RF.hud],
  );
  c[RF.nPhys] = P.nPhys;
  c[RF.nNear] = P.nNear;
  c[RF.nDown] = P.nDown;
  c[RF.nScript] = P.nScript;
  c[RF.nHeld] = P.nHeld;
  if (r) {
    c[RF.inst] = r.n;
    c[RF.mesh] = r.mn | 0;
    c[RF.tris] = ((r.mTris | 0) + r.n * (r.nIdx / 3)) / 1000;
    c[RF.draws] = r.draws;
  }
  recGpuPoll();
  if (!recOn() || A.recSkip || c[RF.gap] > 1000) {
    A.recSkip = 0;
    return;
  } /* paused, a screen open, the opening shots: not counted. The first frame after such a gap is not counted either (its gap holds the pause) */
  const i = REC.i;
  REC.buf.set(c, i * REC.NF);
  if (REC.gpu) REC.gpu.slot = i;
  REC.i = (i + 1) % REC.N;
  REC.n = Math.min(REC.N, REC.n + 1);
}
// THE GRAPHICS CHIP'S OWN TIME, where the browser reports it (EXT_disjoint_timer_query_webgl2: most Android phones with Chrome; not Safari on an iPhone)
function recGpuBegin() {
  const r = A.r;
  if (!r) return;
  let Q = REC.gpu;
  if (Q === null) {
    const ext = r.gl.getExtension('EXT_disjoint_timer_query_webgl2');
    Q = REC.gpu = ext ? { ext, free: [], wait: [], slot: -1 } : false;
  }
  if (!Q) return;
  const gl = r.gl,
    q = Q.free.pop() || gl.createQuery();
  gl.beginQuery(Q.ext.TIME_ELAPSED_EXT, q);
  Q.cur = q;
}
function recGpuEnd() {
  const Q = REC.gpu;
  if (!Q || !Q.cur) return;
  A.r.gl.endQuery(Q.ext.TIME_ELAPSED_EXT);
  Q.wait.push([Q.cur, REC.i]); /* its answer comes a few frames later, and is put in the record of the frame it timed */
  Q.cur = null;
}
function recGpuPoll() {
  const Q = REC.gpu;
  if (!Q || !Q.wait.length) return;
  const gl = A.r.gl,
    dis = gl.getParameter(Q.ext.GPU_DISJOINT_EXT);
  while (Q.wait.length) {
    const [q, slot] = Q.wait[0];
    if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
    Q.wait.shift();
    const ns = gl.getQueryParameter(q, gl.QUERY_RESULT);
    if (!dis && REC.buf) REC.buf[slot * REC.NF + RF.gpu] = ns / 1e6;
    Q.free.push(q);
  }
  if (Q.wait.length > 8) {
    for (const [q] of Q.wait) gl.deleteQuery(q);
    Q.wait.length = 0;
  }
}
function recClear() {
  REC.i = REC.n = 0;
}
// THE REPORT: averages over the frames kept, the slowest frames, and what was drawn. Plain text, so it can be copied whole.
function recText() {
  const n = REC.n,
    B = REC.buf,
    NF = REC.NF;
  const lines = [];
  const ver = ($('verlbl') && $('verlbl').textContent) || '';
  lines.push('FRAME REPORT ' + ver);
  const gl = A.r && A.r.gl;
  let gpuName = '';
  try {
    const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
    gpuName = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl ? gl.getParameter(gl.RENDERER) : '';
  } catch (e) {}
  const dpr = window.devicePixelRatio || 1;
  lines.push('Chip: ' + String(gpuName).slice(0, 48));
  lines.push(
    'Screen ' +
      innerWidth +
      'x' +
      innerHeight +
      ' x' +
      dpr.toFixed(dpr % 1 ? 2 : 0) +
      ', drawn at ' +
      (A.cv ? A.cv.width + 'x' + A.cv.height : '?'),
  );
  lines.push(
    'Camera ' +
      (A.chase ? 'behind him' : 'overhead') +
      ' · models ' +
      (A.r && A.r.models === 'real' ? 'realistic' : 'old') +
      ' · interface ' +
      (typeof LOOKN !== 'undefined' ? LOOKN[LOOK] : '?') +
      (A.fog ? ' · fog of war' : '') +
      (A.lampsOff ? ' · lamps off' : '') +
      ' · sharpness ' +
      RESN[resScale()],
  );
  if (n < 30) {
    lines.push('');
    lines.push('Too little play recorded yet (' + n + ' frames). Play for a minute, then open this again.');
    return lines.join('\n');
  }
  const at = (j, k) => B[j * NF + k];
  const mean = (k) => {
    let s = 0;
    for (let j = 0; j < n; j++) s += at(j, k);
    return s / n;
  };
  const most = (k) => {
    let m = 0;
    for (let j = 0; j < n; j++) m = Math.max(m, at(j, k));
    return m;
  };
  let sec = 0;
  for (let j = 0; j < n; j++) sec += at(j, RF.gap);
  sec /= 1000;
  const gaps = [];
  for (let j = 0; j < n; j++) gaps.push(at(j, RF.gap));
  gaps.sort((a, b) => a - b);
  const p90 = gaps[Math.floor(n * 0.9)],
    slow = gaps.filter((x) => x > 1000 / 30 + 1).length;
  lines.push('Last ' + sec.toFixed(0) + ' s of play, ' + n + ' frames');
  lines.push('');
  lines.push(
    'Frames a second: ' + (n / sec).toFixed(0) + ' average, ' + (1000 / p90).toFixed(0) + ' in the slowest tenth',
  );
  lines.push('Frames slower than 30 a second: ' + ((100 * slow) / n).toFixed(0) + '%');
  {
    let st = 0;
    for (let j = 0; j < n; j++) st += at(j, RF.steps);
    lines.push(
      'Game time ran at ' +
        Math.min(100, (100 * st) / (sec * 60)).toFixed(0) +
        '% of real time (version 171: it slows when physics is heavy)',
    );
  }
  lines.push('');
  const f = (x) => (x < 10 ? x.toFixed(1) : x.toFixed(0)).padStart(5);
  const row = (name, k, worst) =>
    lines.push(' ' + name.padEnd(24) + f(mean(k)) + (worst ? '  (' + most(k).toFixed(0) + ')' : ''));
  lines.push('Each frame, ms on average (worst):');
  row('Game steps', RF.game, 1);
  const zp = mean(RF.zPhys),
    zt = mean(RF.zTouch),
    zk = mean(RF.zThink),
    yd = mean(RF.yard),
    gm = mean(RF.game);
  lines.push('   ' + 'the dead, physics'.padEnd(22) + f(zp));
  lines.push('   ' + 'the dead, touches'.padEnd(22) + f(zt));
  lines.push('   ' + 'the dead, thinking'.padEnd(22) + f(zk));
  lines.push('   ' + "the yard's own world".padEnd(22) + f(yd));
  lines.push('   ' + 'the rest of the game'.padEnd(22) + f(Math.max(0, gm - zp - zt - zk - yd)));
  lines.push('   ' + 'game steps per frame'.padEnd(22) + f(mean(RF.steps)));
  row('Zombie route search', RF.zWork, 1);
  row('Page work', RF.page, 1);
  for (const [nm, k] of [
    ['the shot worked out ahead', RF.prev],
    ['what USE offers', RF.use],
    ['next slice, 5 s save', RF.slice],
    ["the dead's voices", RF.voice],
  ])
    lines.push('   ' + nm.padEnd(22) + f(mean(k)) + '  (' + most(k).toFixed(0) + ')');
  row('Building the scene', RF.fill, 1);
  row('Handing it to the chip', RF.submit, 1);
  row('Fog, ground marks, cones', RF.marks, 0);
  {
    let s = 0;
    for (let j = 0; j < n; j++) s += at(j, RF.labels) + at(j, RF.hud);
    lines.push(' ' + 'Name labels, map'.padEnd(24) + f(s / n));
  }
  row("All the page's own work", RF.cpu, 1);
  {
    let s = 0,
      m = 0;
    for (let j = 0; j < n; j++) {
      const x = Math.max(0, at(j, RF.gap) - at(j, RF.cpu));
      s += x;
      m = Math.max(m, x);
    }
    lines.push(' ' + 'Waiting (chip, screen)'.padEnd(24) + f(s / n) + '  (' + m.toFixed(0) + ')');
  }
  {
    let s = 0,
      c = 0,
      m = 0;
    for (let j = 0; j < n; j++) {
      const x = at(j, RF.gpu);
      if (x >= 0) {
        s += x;
        c++;
        m = Math.max(m, x);
      }
    }
    lines.push(
      ' ' +
        "Graphics chip's own time".padEnd(24) +
        (c ? f(s / c) + '  (' + m.toFixed(0) + ')' : '  not told by this browser'),
    );
  }
  row('Whole frame', RF.gap, 1);
  lines.push('');
  lines.push('The dead, on average (most):');
  const cnt = (name, k) => name + ' ' + mean(k).toFixed(1) + ' (' + most(k).toFixed(0) + ')';
  lines.push(' ' + cnt('in full physics', RF.nPhys));
  lines.push('   ' + cnt('of those within 6 m', RF.nNear));
  lines.push('   ' + cnt('of those down within 6 m', RF.nDown));
  lines.push(' ' + cnt('walking by script', RF.nScript) + ' · ' + cnt('held still', RF.nHeld));
  lines.push(
    'Drawn: ' +
      mean(RF.inst).toFixed(0) +
      ' plain shapes, ' +
      mean(RF.mesh).toFixed(0) +
      ' sculpted, ' +
      (mean(RF.tris) / 1000).toFixed(2) +
      ' M triangles, ' +
      mean(RF.draws).toFixed(0) +
      ' draw calls',
  );
  lines.push('');
  // the slowest frames, each with where its time went
  const idx = [];
  for (let j = 0; j < n; j++) idx.push(j);
  idx.sort((a, b) => at(b, RF.gap) - at(a, RF.gap));
  lines.push("Slowest frames, ms: whole = game (the dead's physics) + scene + wait; dead near");
  for (const j of idx.slice(0, 6))
    lines.push(
      ' ' +
        at(j, RF.gap).toFixed(0).padStart(4) +
        ' · ' +
        at(j, RF.game).toFixed(0) +
        ' (' +
        at(j, RF.zPhys).toFixed(0) +
        ') · ' +
        (at(j, RF.fill) + at(j, RF.submit) + at(j, RF.marks)).toFixed(0) +
        ' · ' +
        Math.max(0, at(j, RF.gap) - at(j, RF.cpu)).toFixed(0) +
        ' · ' +
        at(j, RF.nNear).toFixed(0) +
        (at(j, RF.zWork) > 4 ? ' · route search ' + at(j, RF.zWork).toFixed(0) : '') +
        (at(j, RF.page) > 4
          ? ' · page ' +
            at(j, RF.page).toFixed(0) +
            ' (shot ' +
            at(j, RF.prev).toFixed(0) +
            ', use ' +
            at(j, RF.use).toFixed(0) +
            ', slice ' +
            at(j, RF.slice).toFixed(0) +
            ', voices ' +
            at(j, RF.voice).toFixed(0) +
            ')'
          : ''),
    );
  return lines.join('\n');
}
function showRec() {
  const m = modal(
    '<h2>Frame report</h2><div class="mono" id="rect" style="white-space:pre-wrap;word-break:normal;overflow-wrap:break-word;font-size:10.5px;line-height:1.35;overflow-x:auto;text-align:left"></div>' +
      '<button class="opt" id="recc">Copy the report</button><button class="opt" id="recz">Start a new recording</button><button class="opt" id="recx">Close</button>',
  );
  const tx = recText();
  m.querySelector('#rect').textContent = tx;
  m.querySelector('#recc').onclick = () => {
    const b = m.querySelector('#recc');
    const done = (ok) =>
      (b.textContent = ok ? 'Copied. Paste it into the chat.' : 'Could not copy here: a screenshot works too.');
    try {
      navigator.clipboard.writeText(tx).then(
        () => done(1),
        () => done(0),
      );
    } catch (e) {
      done(0);
    }
  };
  m.querySelector('#recz').onclick = () => {
    recClear();
    hideModal();
    A.recSkip = 1;
  };
  m.querySelector('#recx').onclick = () => {
    hideModal();
    A.recSkip = 1;
  };
}
