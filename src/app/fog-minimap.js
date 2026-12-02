// app.js, part: darkening what he cannot see, the minimap, and what app.js offers. The parts are joined in the order src/sources.json lists and share one scope.
// SIGHT (the yard): what lies outside his view is darkened on the screen and the zombie is not drawn while he cannot see it. Sounds still reach you.
function fogDraw(g) {
  let cv = $('fog');
  if (!cv) {
    cv = document.createElement('canvas');
    cv.id = 'fog';
    cv.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none';
    /* sized in screen points: without this a phone showed it at 2x size from the top-left corner */ $('cv').after(cv);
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
    f = Gm.sightFwd(g, o),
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
  c.save();
  {
    const r = A.cam.yaw - Math.PI,
      k = 1 / (Math.abs(Math.cos(r)) + Math.abs(Math.sin(r)));
    c.translate(W / 2, H / 2);
    c.rotate(r);
    c.scale(k, k);
    c.translate(-W / 2, -H / 2);
  } /* (version 101) turned as the view is turned, and shrunk to fit, so up on the map is up on the screen */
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
        dot(e.b, e.st === ST.ALERT ? '#ff3b2f' : e.st === ST.CALM ? '#ffc552' : '#ff8a3a', e.t === 'heavy' ? 5.5 : 4.5);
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
  {
    // (version 116) petrol still to be found, marked in red while the jeep needs it: a can-shaped mark with a slow pulse
    const je = Gm.jeepOf ? Gm.jeepOf(g) : null;
    if (s.yard && je && je.fuel < Gm.jeepNeed(g))
      for (const e of petrolSpots(g)) {
        const x = X(F[e.b * S]),
          z = Z(F[e.b * S + 2]);
        c.fillStyle = '#e0412c';
        c.fillRect(x - 4, z - 5, 8, 10);
        c.fillStyle = '#5a1209';
        c.fillRect(x - 2.5, z - 3, 5, 1.5);
        c.strokeStyle = 'rgba(255,110,80,.75)';
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(x, z, 9 + 2.5 * Math.sin(performance.now() / 350), 0, 7);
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
  c.restore();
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
  mgPartAt,
  stickVec,
  twinSlice0,
  chaseSet,
  showRec,
  recText,
  showHelp,
  tagEnt,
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
  invScreen,
  makeScreen,
  svgI,
};
