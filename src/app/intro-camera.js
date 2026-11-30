// app.js, part: the opening shot and the camera. The parts are joined in the order src/sources.json lists and share one scope.
// (version 101) the view a game starts in, and that a reset returns to: turned 45 degrees from square-on, so the yard shows as a diamond (Jeff: "start the game it the map turned 45 degrees")
const CAMYAW = Math.PI + Math.PI / 4;
function s0intro() {
  return !!(A.g && A.g.s.yard && A.g.s.log.length === 0 && !A.intro);
}
function startIntro() {
  A.intro = { t0: performance.now(), dur: 3200 };
  const tour = typeof tourStops === 'function' ? tourStops(A.g) : [];
  if (tour.length) {
    A.intro.tour = tour;
    A.intro.dur = tour.reduce((a, q) => a + q.dur, 0) + 1300; // (version 116) the jeep dying, the petrol, then back to him
  }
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
  if (typeof tourCap === 'function') tourCap(null);
  A.cam.zoom = defaultZoom();
  A.cam.yaw = CAMYAW;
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
  if (u >= 1 || (!zm && !I.tour)) {
    const e = I.end;
    endIntro();
    if (e) e();
    return;
  }
  if (I.tour) {
    // (version 116) from stop to stop: each move takes the first 40% of a stop, then the view holds while the caption is read
    const el = performance.now() - I.t0,
      rp = opPos();
    let acc = 0,
      i = 0;
    while (i < I.tour.length && el > acc + I.tour[i].dur) acc += I.tour[i++].dur;
    const cur = I.tour[i] || { p: rp, zoom: 1, dur: 1300, txt: '' },
      prev = i ? I.tour[i - 1] : { p: rp, zoom: 1 },
      k = ez(Math.min(1, (el - acc) / (cur.dur * 0.4))),
      tg = [prev.p[0] + (cur.p[0] - prev.p[0]) * k, prev.p[1] + (cur.p[1] - prev.p[1]) * k];
    c.zoom = z0 * (prev.zoom + (cur.zoom - prev.zoom) * k) * (A.introK || 1);
    c.yaw = CAMYAW;
    c.update();
    const ca = camAt(tg);
    c.tx = ca[0];
    c.tz = ca[1];
    c.update();
    tourCap(cur.txt);
    return;
  }
  const zp = [zm.links[13].pos.x * 0.25, zm.links[13].pos.z * 0.25],
    rp = opPos();
  let tg, zoom, yaw;
  if (u < 0.55) {
    const k = ez(u / 0.55);
    tg = [rp[0] + (zp[0] - rp[0]) * (0.5 + 0.5 * k), rp[1] + (zp[1] - rp[1]) * (0.5 + 0.5 * k)];
    zoom = z0 * (2.0 - 1.45 * k);
    yaw = CAMYAW + 1.7 - 1.0 * k;
  } else {
    const k = ez((u - 0.55) / 0.45);
    tg = [zp[0] + (rp[0] - zp[0]) * k, zp[1] + (rp[1] - zp[1]) * k];
    zoom = z0 * (0.55 + 0.45 * k);
    yaw = CAMYAW + 0.7 * (1 - k);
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
  {
    // (version 108) THE SCOPE'S VIEW: with the silenced rifle in his hands the view slides toward the reticle (RET.look of the way), so a far target is on the
    // screen, but never so far that Rook leaves it. Without it the view eases back onto him.
    const cm = A.cam,
      t = [0, 0];
    if (A.g.s.live === 2 && A.ret && heldId(A.g) === 'snp') {
      const r0 = cm.project(p[0], 0, p[1]),
        q = cm.project(p[0] + A.ret[0], 0, p[1] + A.ret[1]),
        sx = Math.max(-(cm.w * 0.5 - 56), Math.min(cm.w * 0.5 - 56, (q[0] - r0[0]) * RET.look)),
        sy = Math.max(-(cm.h * 0.5 - 130), Math.min(cm.h * 0.5 - 130, (q[1] - r0[1]) * RET.look)),
        a = cm.unproject(cm.w / 2, cm.h / 2, 0),
        b2 = cm.unproject(cm.w / 2 + sx, cm.h / 2 + sy, 0);
      t[0] = b2[0] - a[0];
      t[1] = b2[2] - a[2];
    }
    const so = A.scopeOff || (A.scopeOff = [0, 0]);
    so[0] += (t[0] - so[0]) * 0.12;
    so[1] += (t[1] - so[1]) * 0.12;
    p[0] += so[0];
    p[1] += so[1];
  }
  const c = camAt(p);
  /* where he is drawn this frame, between steps */ A.cam.tx = c[0];
  A.cam.tz = c[1];
}
function resetView() {
  const p = opPos();
  A.cam.yaw = CAMYAW;
  A.cam.update();
  const c0 = camAt(p);
  A.cam.tx = c0[0];
  A.cam.tz = c0[1];
  A.cam.zoom = defaultZoom();
  A.cam.yaw = CAMYAW;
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
