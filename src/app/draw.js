// app.js, part: drawing the world each frame. The parts are joined in the order src/sources.json lists and share one scope.
const COL = {
  calm: [1.0, 0.92, 0.45, 0.3],
  susp: [1.0, 0.72, 0.2, 0.36],
  alert: [1.0, 0.22, 0.18, 0.42],
  search: [1.0, 0.5, 0.18, 0.36],
};
// WHERE A BODY IS DRAWN THIS FRAME, between the last two game steps (the same blend the figures are drawn with), so rings, the laser and the labels sit on
// the figures instead of a part-step ahead of them. k is 0, 1 or 2 for x, y, z.
function dpos(b, k) {
  const F = A.g.w.F,
    P = A.prevF,
    a = A.ipA,
    o = b * S + k;
  return a < 1 && P ? P[o] + (F[o] - P[o]) * a : F[o];
}
function dOp() {
  const b = opBody();
  return [dpos(b, 0), dpos(b, 2)];
}
function draw(alpha, t, dt) {
  const tdrS = performance.now(); /* (version 163) the frame recorder's clocks (frame-report.js) */
  A.ipA = alpha;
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
    shx = (Math.sin(t * 0.071) * 0.6 + Math.sin(t * 0.113 + 1.3) * 0.4) * 0.5 * k;
    shz =
      (Math.sin(t * 0.083 + 2.1) * 0.6 + Math.sin(t * 0.127 + 0.4) * 0.4) *
      0.5 *
      k; /* a shake that swings and dies away, in place of a new random jump every frame */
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
    const live = !!(s.yard && !A.replay && !A.debug && Gm.op(g) && Gm.alive(Gm.op(g))),
      on = !!((A.fog || (s.hide && !s.hide.worn)) && live), // (version 120) shut in a place to hide, he sees only what he sees out of it now
      first = !!(A.zFirst && live && !on);
    /* (version 97) LIKE A FOG OF WAR AT FIRST: a zombie is not drawn until he has seen it once, inside his own sight cone with a clear line (Gm.seesZ, the same
       sight the fog of war uses); once seen it stays shown, wherever it goes. Seen ones are kept for this game only (a game picked up from a save starts with none
       seen). The fog of war switch in the menu is the stricter one: the dark over what he cannot see, and a zombie hidden again whenever he loses sight of it. */
    if (A.zSeenG !== g) {
      A.zSeenG = g;
      A.zSeen = new Set();
    }
    if (live) for (const z of Gm.zEnts(g)) if (!A.zSeen.has(z.id) && Gm.seesZ(g, z)) A.zSeen.add(z.id);
    A.zHidS = on
      ? new Set(
          Gm.zEnts(g)
            .filter((z) => !Gm.seesZ(g, z))
            .map((z) => z.id),
        )
      : first
        ? new Set(
            Gm.zEnts(g)
              .filter((z) => !A.zSeen.has(z.id))
              .map((z) => z.id),
          )
        : null;
    A.zHid = !!((on || first) && A.zHidS.size === Gm.zEnts(g).length);
  }
  /* each zombie he cannot see is hidden on its own */ fogDraw(g);
  {
    const kv = twinVerb(g),
      kw = kv && !isThr(kv) ? s.kit.ready[Gm.wSlot(kv)] : s.kit.ready[0];
    const og = Gm.op(g) && Gm.op(g).gun;
    SCN.setGun(kw ? kw.id : 'r22', Gm.gunProf(og && og.wid), og && og.wid);
  }
  const tdr0 = performance.now();
  SCN.fill(r, A.sc, g, A.prevF, alpha, t, cam, {
    hideZ: A.zHidS,
    noLamps: A.lampsOff,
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
  const tdr1 = performance.now();
  recAdd(RF.fill, tdr1 - tdr0);
  if (A.prev && A.aim && s.live !== 2) SCN.ghosts(r, g, A.prev.gw, A.prev.ghosts, [0.45, 0.95, 1.0, 0.5], t);
  ov.clear();
  const top = A.ovTop || (A.ovTop = new G.render.Overlay(30000));
  top.clear();
  const Y = 0.035;
  // scorch marks
  for (const sc of A.sc.scorch)
    ov.disc(sc[0], sc[1], sc[2], Y - 0.005, [0.03, 0.03, 0.04, 0.75], 24, [0.03, 0.03, 0.04, 0]);
  {
    /* tracks in the snow (footprints and drag smears, fading over two minutes as snow fills them) and the soft shade under each body; only those in view are drawn */ const TR =
        A.sc.tracks || [],
      vr = Math.max(cam.halfW, cam.halfH / cam.back[1]) + 1;
    for (const k of TR) {
      if (Math.abs(k[0] - cam.tx) > vr || Math.abs(k[1] - cam.tz) > vr) continue;
      const a = (k[7] ? 0.2 : 0.62) * Math.max(0, 1 - (t - k[6]) / 120000);
      if (a > 0.01)
        ov.oval(
          k[0],
          k[1],
          Y - 0.008,
          k[4],
          k[5],
          k[2],
          k[3],
          [0.16, 0.22, 0.4, a],
          [0.22, 0.29, 0.48, k[7] ? 0 : a * 0.45],
          k[7] ? 12 : 8,
        );
    } /* a dragged body's smear is wide, faint and soft-edged; a footprint is small and crisp */
    for (const k of A.sc.blobs || [])
      ov.disc(k[0], k[1], k[2], Y - 0.007, [0.02, 0.04, 0.1, 0.5 * k[3]], 12, [0.02, 0.04, 0.1, 0]);
  }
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
  {
    /* green blood where its drops landed: a dark wet middle fading out to nothing at a round edge; only what is in view is drawn */ const vr2 =
      Math.max(cam.halfW, cam.halfH / cam.back[1]) + 1;
    for (const b of A.sc.splat || []) {
      if (Math.abs(b[0] - cam.tx) > vr2 || Math.abs(b[1] - cam.tz) > vr2) continue;
      ov.disc(b[0], b[1], b[2], Y - 0.003, [b[3] * 0.5, b[4] * 0.62, b[5] * 0.5, 0.9], 14, [
        b[3] * 0.55,
        b[4] * 0.6,
        b[5] * 0.5,
        0,
      ]);
      ov.disc(b[0], b[1], b[2] * 0.45, Y - 0.002, [b[3] * 0.3, b[4] * 0.42, b[5] * 0.3, 0.75], 8, [
        b[3] * 0.4,
        b[4] * 0.5,
        b[5] * 0.4,
        0,
      ]);
    }
  }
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
      const b0 = opBody(),
        ddx = dpos(b0, 0) - F[b0 * S],
        ddz = dpos(b0, 2) - F[b0 * S + 2];
      L[0] = [L[0][0] + ddx, L[0][1], L[0][2] + ddz];
      L[1] = [L[1][0] + ddx, L[1][1], L[1][2] + ddz]; /* the beam starts at the muzzle as drawn */
      top.wline(L[0], L[1], px(1.6), [1, 0.15, 0.1, 0.55], [1, 0.15, 0.1, 0.3]);
      const k2 = 0.8 + 0.2 * Math.sin(t / 90);
      top.ring(L[1][0], L[1][2], 0.05, L[1][1] + 0.01, [1, 0.25, 0.15, k2], 10, px(4));
      top.ring(L[1][0], L[1][2], 0.11, L[1][1] + 0.01, [1, 0.25, 0.15, 0.35 * k2], 12, px(2));
      if (L[2] * 2 > 0.12) top.ring(L[1][0], L[1][2], L[2] * 2, L[1][1] + 0.01, [1, 0.6, 0.4, 0.4], 28, px(1.2));
    }
  } /* and a faint ring: where nearly every shot would land at that distance (two widths of the shot's spread) */
  if (s.live === 2 && A.ret && !A.focus && !A.replay && Gm.alive(o)) {
    /* the carried reticle: a ring where it sits; locked on, a second ring closes round the figure */ const p = dOp(),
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
      const lx = dpos(lk.b, 0),
        lz = dpos(lk.b, 2);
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
  // (version 97) THE DEAD'S EYES: each zombie's sight on the ground, worked out by the same function it sees him with (Gm.zSight): a cone of 120 degrees the way
  // its body faces, 3 m while it is unaware and 9 m once it has noticed him (less for him crouched or prone, as it really is), cut short where something solid
  // stands, and the ring of 1.2 m in which it knows him whichever way it faces. Pale while unaware, orange searching, red hunting.
  const gy = (x, z) => (Gm.hillY ? Gm.hillY(g, x, z) : 0) + Y + 0.006; /* on the ground, the hill's too */
  if (s.yard && Gm.zSight && !A.replay)
    for (const e of Gm.zEnts(g)) {
      if (e.st === ST.DOWN || (A.zHidS && A.zHidS.has(e.id))) continue;
      if (e.id !== A.tag && !(A.mg && A.mg.t === e.id))
        continue; /* (version 134) drawn only for the one he has tagged, or the one in FOCUS: what each sees is unchanged */
      const V = Gm.zSight(g, e, o);
      if (V.blind) continue; /* (version 99) down or just up: blind, no cone */
      const col =
          e.zst === 'hunting'
            ? [1, 0.2, 0.12, 0.34]
            : e.zst === 'searching'
              ? [1, 0.58, 0.12, 0.3]
              : [1, 0.93, 0.55, 0.26],
        colE = [col[0], col[1], col[2], col[3] * 0.3],
        colL = [col[0], col[1], col[2], 0.85],
        ey = F[e.b * S + 1] + F[e.b * S + 4] * 0.6,
        o0 = [V.x, gy(V.x, V.z), V.z],
        N = 18;
      if (V.cone) {
        let prev = null;
        for (let i = 0; i <= N; i++) {
          const a = V.yaw - V.half + (2 * V.half * i) / N,
            dx = Math.sin(a),
            dz = Math.cos(a);
          const hit = w.raycast(V.x, ey, V.z, dx, 0, dz, V.R, e.b, o.b, out),
            d = hit >= 0 && out[0] < V.R ? Math.max(V.near, out[0]) : V.R,
            p = [V.x + dx * d, 0, V.z + dz * d];
          p[1] = gy(p[0], p[2]);
          if (prev) {
            ov.tri(o0, prev, p, col, colE);
            ov.wline(prev, p, px(2), colL);
          }
          if (i === 0 || i === N) ov.wline(o0, p, px(1.5), colL, colE);
          prev = p;
        }
      }
      let pr = null;
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * Math.PI * 2,
          q = [V.x + Math.sin(a) * V.near, 0, V.z + Math.cos(a) * V.near];
        q[1] = gy(q[0], q[2]);
        if (pr) ov.wline(pr, q, px(1.5), [col[0], col[1], col[2], 0.55]);
        pr = q;
      }
    }
  // (version 97) HIS OWN SIGHT, while unseen zombies are hidden: the two edges of his 120 degree cone (OSEE), each cut short where something solid stops his view,
  // and his 1.2 m ring. A zombie comes into view when it crosses into the cone with a clear line to him.
  if ((A.zFirst || A.fog) && s.yard && Gm.alive(o) && !A.replay && !A.debug) {
    const E = Gm.eyeOf(g, o),
      f = Gm.sightFwd(g, o),
      y0 = Math.atan2(f[0], f[2]),
      half = Gm.OSEE.cone / 2,
      cS = [0.4, 0.95, 1, 0.55];
    for (const a of [y0 - half, y0 + half]) {
      const dx = Math.sin(a),
        dz = Math.cos(a),
        rr = Gm.sightRay(g, o, E, dx, 0, dz, Gm.OSEE.far, 1),
        T = rr.hb >= 0 ? rr.t : Gm.OSEE.far,
        p0 = [
          E[0] + dx * Gm.OSEE.near,
          gy(E[0] + dx * Gm.OSEE.near, E[2] + dz * Gm.OSEE.near),
          E[2] + dz * Gm.OSEE.near,
        ],
        p1 = [E[0] + dx * T, gy(E[0] + dx * T, E[2] + dz * T), E[2] + dz * T];
      ov.wline(p0, p1, px(1.5), cS, [cS[0], cS[1], cS[2], 0.05]);
    }
  }
  // (version 97) HIS SCENT on the wind, drawn where a zombie standing there would smell him (the game's own scentAt above SCENT.thr), worked out on a 0.5 m grid
  // round him every sixth frame
  if (s.yard && Gm.scentAt && Gm.SCENT && Gm.alive(o) && !A.replay) {
    const SC = A.scentFx || (A.scentFx = { n: 0, pts: [] });
    if (SC.n++ % 6 === 0) {
      SC.pts = [];
      const cx = F[o.b * S],
        cz = F[o.b * S + 2];
      for (let i = -24; i <= 24; i++)
        for (let j = -24; j <= 24; j++) {
          const x = Math.round(cx * 2) / 2 + i * 0.5,
            z = Math.round(cz * 2) / 2 + j * 0.5,
            c = Gm.scentAt(g, x, z);
          if (c > Gm.SCENT.thr) SC.pts.push(x, z, Math.min(1, c / (Gm.SCENT.thr * 4)));
        }
    }
    for (let k = 0; k < SC.pts.length; k += 3)
      ov.disc(
        SC.pts[k],
        SC.pts[k + 1],
        0.36,
        Y + 0.002,
        [0.55, 0.85, 0.35, 0.05 + 0.1 * SC.pts[k + 2]],
        8,
        [0.55, 0.85, 0.35, 0],
      );
  }
  // the other character's ring
  // (version 81) spilled fuel: a dark wet patch; alight: flames over it, a glow on the ground and its sound
  for (const P of s.pools || []) {
    if (!(P.L > 0)) continue;
    const r = Math.sqrt((P.L * 0.001) / 0.002 / Math.PI);
    ov.disc(P.x, P.z, r, Y - 0.002, [0.1, 0.09, 0.06, 0.6], 20, [0.1, 0.09, 0.06, 0.25]);
    if (P.fire) {
      top.disc(P.x, P.z, r * 1.25, 0.05, [1, 0.5, 0.1, 0.22 + 0.06 * Math.sin(t / 70)], 24);
      SCN.fxFire(P.x, P.z, r, Math.min(0.05, dt));
      const op2 = Gm.op(g),
        d = op2 ? Math.hypot(F[op2.b * S] - P.x, F[op2.b * S + 2] - P.z) : 30;
      if (t - (A.fireSnd || 0) > 260) {
        A.fireSnd = t;
        SFX.fire(Math.max(0, 1 - d / 25) * Math.min(1, 0.4 + r * 0.5));
      }
    }
  }
  // bodies alight (a petrol bomb's splash): flames that go where the body goes
  for (const e of s.ents)
    if (e.lit && e.b != null) {
      const zm = e.t === 'zdead' ? Gm.zOf(g, e) : null,
        bx = zm ? zm.hull.pos.x / 4 : F[e.b * S],
        bz = zm ? zm.hull.pos.z / 4 : F[e.b * S + 2];
      top.disc(bx, bz, 0.5, 0.05, [1, 0.5, 0.1, 0.2 + 0.06 * Math.sin(t / 60)], 16);
      SCN.fxFire(bx, bz, 0.3, Math.min(0.05, dt));
    }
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
    const p = dOp();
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
  // noise rings, blast discs, tracers. (version 97) In the yard the ring reaches as far as the dead hear it: 1.4 times the noise (noise in hits-noise-blasts.js)
  for (const n of A.noiseFx) {
    n.t += dt;
    const k = Math.min(1, n.t / 0.6);
    top.ring(n.x, n.z, n.r * (s.yard ? 1.4 : 1) * (0.2 + 0.8 * k), 0.08, [0.9, 0.95, 1, 0.6 * (1 - k)], 48, px(2));
  }
  A.noiseFx = A.noiseFx.filter((n) => n.t < 0.6);
  for (const tr of A.trails) {
    tr.t += dt;
    const k = 1 - tr.t / 0.22;
    if (k > 0) top.wline(tr.a, tr.b, px(3), [tr.c[0], tr.c[1], tr.c[2], k]);
  }
  A.trails = A.trails.filter((tr) => tr.t < 0.22);
  // (version 74) a thrown grenade, drawn so it can be followed on a phone: a ring of the same size on screen whatever the zoom, a trail of where it has been,
  // and on the ground beneath it a red warning disc with the fuse left shown as a shrinking arc, pulsing faster as it runs down
  {
    const live = {};
    for (const e of s.ents) {
      if (e.t !== 'gren' || e.st !== ST.OK) continue;
      live[e.id] = 1;
      const o = e.b * S,
        x = F[o],
        y = F[o + 1],
        z = F[o + 2];
      const GT = A.grenTr || (A.grenTr = {}),
        tr = GT[e.id] || (GT[e.id] = []),
        last = tr[tr.length - 1];
      if (!last || Math.hypot(last[0] - x, last[1] - y, last[2] - z) > 0.08) {
        tr.push([x, y, z]);
        if (tr.length > 40) tr.shift();
      }
      for (let i = 1; i < tr.length; i++)
        top.wline(tr[i - 1], tr[i], px(3), [1, 0.85, 0.3, 0.1 + (0.6 * i) / tr.length]);
      const fl = Math.max(0, e.fuse) / Gm.GREN.fuse,
        pl = 0.5 + 0.5 * Math.sin(t * (0.008 + 0.03 * (1 - fl))),
        gr = 0.6;
      top.disc(x, z, gr, 0.03, [1, 0.12, 0.08, 0.15 + 0.25 * pl], 28);
      top.ring(x, z, gr, 0.03, [1, 0.2, 0.1, 0.95], 32, px(2.5));
      if (fl > 0) top.arc(x, z, gr + 0.14, 0.03, 0, Math.PI * 2 * fl, [1, 0.85, 0.2, 0.95], px(4), 32);
      top.disc(x, z, px(7), y, [1, 0.95, 0.4, 0.75], 14);
      top.ring(x, z, px(13), y, [1, 0.95, 0.3, 0.6 + 0.4 * pl], 20, px(3));
      if (y > 0.15) top.wline([x, y, z], [x, 0.03, z], px(1.5), [1, 0.9, 0.3, 0.45]);
    }
    if (A.grenTr) for (const id in A.grenTr) if (!live[id]) delete A.grenTr[id];
  }
  // (version 74) a blast: a shock ring racing out over the ground, a glow that fades, and the whole screen flashing (drawn only)
  if (A.blastFx && A.blastFx.length) {
    for (const b of A.blastFx) {
      b.t += dt;
      const k = Math.min(1, b.t / 0.45),
        e1 = 1 - (1 - k) * (1 - k);
      top.disc(b.x, b.z, 1.2 + 2.5 * e1, 0.04, [1, 0.6, 0.2, 0.45 * (1 - k)], 32, [1, 0.4, 0.1, 0]);
      top.ring(b.x, b.z, 0.6 + 8 * e1, 0.05, [1, 0.95, 0.85, 0.9 * (1 - k)], 48, px(5));
      top.ring(b.x, b.z, 0.4 + 5.5 * e1, 0.05, [1, 0.6, 0.25, 0.6 * (1 - k)], 40, px(3));
    }
    A.blastFx = A.blastFx.filter((b) => b.t < 0.45);
  }
  {
    let el = A.flashEl;
    if (!el && A.flashK > 0) {
      el = A.flashEl = document.createElement('div');
      el.style.cssText =
        'position:fixed;inset:0;pointer-events:none;z-index:5;background:radial-gradient(circle,rgba(255,244,214,1) 0%,rgba(255,170,70,0.75) 55%,rgba(255,110,30,0.4) 100%);opacity:0';
      document.body.appendChild(el);
    }
    if (el) {
      A.flashK = Math.max(0, (A.flashK || 0) - dt * 2.6);
      el.style.opacity = A.flashK.toFixed(3);
    }
  }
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
  const tdr2 = performance.now();
  recGpuBegin();
  r.draw(cam, ov, parts);
  recGpuEnd();
  const tdr3 = performance.now();
  recAdd(RF.submit, tdr3 - tdr2);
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
        (A.g.s.live === 2
          ? (extra ? ' <i>· ' + extra + '</i>' : '') + cv
          : ' · ' /* (version 105) in the yard time runs, so no action points are shown */ +
            '◆'.repeat(c) +
            ' ' +
            c +
            ' AP <i>· ' +
            left +
            ' left after' +
            (extra ? ' · ' + extra : '') +
            '</i>' +
            cv);
      if (h !== A.tagH) {
        A.tagH = h;
        tag.innerHTML = h;
      }
    }
  } else tag.style.display = 'none';
  const tdr4 = performance.now();
  labels();
  recAdd(RF.labels, performance.now() - tdr4);
  recAdd(RF.marks, tdr4 - tdr1 - (tdr3 - tdr2) + (tdr0 - tdrS));
  if (shx || shz) {
    cam.tx -= shx;
    cam.tz -= shz;
  }
}
