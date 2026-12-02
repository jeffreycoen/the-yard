// app.js, part: FOCUS: stopping time to call parts, and the slowed shots. The parts are joined in the order src/sources.json lists and share one scope.
function focusOpen() {
  const g = A.g,
    dir = twinAimDir(g),
    t =
      (A.tag != null && Gm.alive(g.s.ents[A.tag]) ? g.s.ents[A.tag] : null) ||
      (A.lock != null ? g.s.ents[A.lock] : null) ||
      twinTarget(g, dir) ||
      twinTarget(g, null),
    v = twinVerb(g);
  if (!t || !v || Gm.WPN[g.s.kit.ready[Gm.wSlot(v)].id].c !== 'gun') {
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
const FSLOW = 1; // shots fired from FOCUS play at normal speed (version 71: the slow motion looked laggy; it was 0.12 from version 65, 0.2 before)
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
  if (!v || isThr(v) || Gm.WPN[s.kit.ready[Gm.wSlot(v)].id].c !== 'gun') {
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
    // (version 159) the panel opens under the right thumb, in place of the FOCUS and ATTACK buttons, just above the aim stick that steers its reticle, so the
    // target stays in view and FIRE is where ATTACK was; the buttons come back when it closes
    const st2 = document.createElement('style');
    st2.textContent =
      'body.mgo #mgp{top:auto;left:auto;right:8px;bottom:calc(env(safe-area-inset-bottom) + 160px);transform:none}' +
      'body.mgo #tatk,body.mgo #tfoc,body.mgo #theal{display:none!important}' +
      '@media (min-width:900px){body.mgo #mgp{right:24px}}';
    document.head.appendChild(st2);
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
  document.body.classList.add('mgo');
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
  document.body.classList.remove('mgo');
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
      ? [m0[0] - m0[3] * 1.2, m0[1] - m0[4] * 1.2 + Gm.GUNB.eyeH, m0[2] - m0[5] * 1.2]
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
    wp = v && !isThr(v) ? g.s.kit.ready[Gm.wSlot(v)] : null,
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
  const LB = [];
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
    LB.push({ tl, tx, ty, w: x.measureText(tl).width + 6 });
  }
  // (version 159) each label kept inside the panel, and any two that would overlap pushed apart up and down, so a body lying on its side still reads
  for (let k = 0; k < 6; k++)
    for (let i = 0; i < LB.length; i++)
      for (let j = i + 1; j < LB.length; j++) {
        const A1 = LB[i],
          B1 = LB[j];
        if (Math.abs(A1.tx - B1.tx) < (A1.w + B1.w) / 2 && Math.abs(A1.ty - B1.ty) < 12) {
          const d = (12 - Math.abs(A1.ty - B1.ty)) / 2 + 0.5,
            up = A1.ty <= B1.ty ? -1 : 1;
          A1.ty += up * d;
          B1.ty -= up * d;
        }
      }
  for (const L of LB) {
    const tx = Math.max(L.w / 2, Math.min(MG.cw - L.w / 2, L.tx)),
      ty = Math.max(8, Math.min(MG.ch - 6, L.ty));
    x.strokeText(L.tl, tx, ty + 3);
    x.fillStyle = '#fff';
    x.fillText(L.tl, tx, ty + 3);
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
