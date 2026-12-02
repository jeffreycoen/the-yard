// app.js, part: the movement stick, the carried reticle, tags and the laser sight. The parts are joined in the order src/sources.json lists and share one scope.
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
  if (chaseOn()) {
    const l0 = Math.hypot(dx, dy),
      v = chaseStick(dx / l0, dy / l0);
    return [Math.round(v[0] * r * 100), Math.round(v[1] * r * 100)];
  } /* (version 158) the chase camera: as seen from behind him */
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
  let id = null,
    R =
      null; /* (version 84) the stick's place on the page is read once as the finger lands, not on every move of the finger: each reading made the page lay itself out again */
  const at = (e) => {
    if (!R) R = el.getBoundingClientRect();
    const cx = R.left + R.width / 2,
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
    R = el.getBoundingClientRect();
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
const RET = { speed: 14, r: 25, snap: 4, scope: 45, untag: 0.3, untagPx: 40 }; // (version 108) scope: the reticle's reach with the silenced rifle in his hands (my number); it still stays on the screen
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
  if (chaseOn()) {
    chaseAim(dt, heldId(g) === 'snp' ? RET.scope : RET.r); /* (version 158) the chase camera: the right stick turns the view and the aim with it */
    if (A.mouseAim) {
      const m = c.unproject(A.mouseAim[0], A.mouseAim[1], 0);
      A.ret = [m[0] - ox, m[2] - oz];
    }
  } else if (A.aimS) {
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
  const l = Math.hypot(A.ret[0], A.ret[1]),
    rr = heldId(g) === 'snp' ? RET.scope : RET.r; /* (version 108) through the silenced rifle's scope the reticle reaches farther */
  if (l > rr) {
    A.ret[0] *= rr / l;
    A.ret[1] *= rr / l;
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
      const st = A.aimS ? A.aimS[2] : 0;
      if (st < RET.untag) A.tagArm = true; /* the aim stick let go, or resting under the push that counts: from now a push drops the tag */
      const mm = A.mxy && A.tagM ? Math.hypot(A.mxy[0] - A.tagM[0], A.mxy[1] - A.tagM[1]) : 0;
      if (A.mxy && !A.tagM) A.tagM = [A.mxy[0], A.mxy[1]];
      if ((A.tagArm && st >= RET.untag) || mm > RET.untagPx) {
        A.tagHold = false;
        A.tag = null;
        if (A.mouseAim) {
          const m = c.unproject(A.mouseAim[0], A.mouseAim[1], 0);
          A.ret = [m[0] - ox, m[2] - oz];
        }
      } else A.ret = [tx, tz];
    }
  } /* (version 122) a tag holds the aim on it, whatever Rook or it does, until the aim stick is pushed (past RET.untag of its throw) or the mouse is moved
       (more than RET.untagPx), it dies, or it is tapped again. Out of sight, behind a wall, fallen or far off, it holds. Before: the stick or mouse had to pull it more than 4 m away. */
  if (chaseOn() && A.tagHold && A.tag != null) chaseTag(dt); // (version 158) a held tag swings the chase camera round onto it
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
  A.tagArm = !(A.aimS && A.aimS[2] >= RET.untag); /* a thumb already pushing the aim stick as it is tagged does not drop it: the stick must come back first */
  A.tagM = A.mxy ? [A.mxy[0], A.mxy[1]] : null; /* where the mouse was as it was tagged */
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
  if (!o || !v || !dir || isThr(v)) return null;
  const wp = g.s.kit.ready[Gm.wSlot(v)],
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
