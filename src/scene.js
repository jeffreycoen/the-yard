// ===== scene.js : how the world is dressed for drawing. Figures, lamps, floors, particles. =====
// Render-only. Nothing here touches the simulation or its hash; Math.random is allowed here.
(function (G) {
  'use strict';
  const C = G.core,
    S = C.S,
    NI = C.NI,
    O = C.O,
    IO = C.IO,
    FL = C.FLAG,
    Gm = G.game,
    K = Gm.K,
    ST = Gm.ST,
    MAT = G.render.MAT,
    MAXL = G.render.MAXL;
  let RR = null,
    bx = 0,
    by = 0,
    bz = 0,
    bqw = 1,
    bqx = 0,
    bqy = 0,
    bqz = 0,
    tint = 1,
    ghost = null,
    tr = 1,
    tg = 1,
    tb = 1;
  const T = [0, 0, 0];
  function rot(lx, ly, lz) {
    const cx = bqy * lz - bqz * ly + bqw * lx,
      cy = bqz * lx - bqx * lz + bqw * ly,
      cz = bqx * ly - bqy * lx + bqw * lz;
    T[0] = lx + 2 * (bqy * cz - bqz * cy);
    T[1] = ly + 2 * (bqz * cx - bqx * cz);
    T[2] = lz + 2 * (bqx * cy - bqy * cx);
  }
  // a straight round bar between two points of the world, r thick (ropes and chains)
  function segW(x0, y0, z0, x1, y1, z1, r, col, mat) {
    const dx = x1 - x0,
      dy = y1 - y0,
      dz = z1 - z0,
      l = Math.hypot(dx, dy, dz);
    if (l < 1e-6) return;
    // the turn that takes the bar's own length (its y) onto the line
    let qx = dz / l,
      qy = 0,
      qz = -dx / l,
      qw = 1 + dy / l;
    const n = Math.hypot(qx, qz, qw);
    if (n < 1e-6) {
      qx = 1;
      qz = 0;
      qw = 0;
    } else {
      qx /= n;
      qz /= n;
      qw /= n;
    }
    RR.push(
      (x0 + x1) / 2,
      (y0 + y1) / 2,
      (z0 + z1) / 2,
      qx,
      qy,
      qz,
      qw,
      r,
      l / 2,
      r,
      3,
      col[0] * tint * tr,
      col[1] * tint * tg,
      col[2] * tint * tb,
      mat,
      1,
    );
  }
  // a part in the body's local frame; ax = extra rotation about local x
  function part(lx, ly, lz, sx, sy, sz, shape, col, mat, ax) {
    rot(lx, ly, lz);
    let qx = bqx,
      qy = bqy,
      qz = bqz,
      qw = bqw;
    if (ax) {
      const h = ax * 0.5,
        s = Math.sin(h),
        c = Math.cos(h);
      qw = bqw * c - bqx * s;
      qx = bqw * s + bqx * c;
      qy = bqy * c + bqz * s;
      qz = bqz * c - bqy * s;
    }
    if (ghost)
      RR.push(
        bx + T[0],
        by + T[1],
        bz + T[2],
        qx,
        qy,
        qz,
        qw,
        sx * 1.02,
        sy * 1.02,
        sz * 1.02,
        shape,
        ghost[0],
        ghost[1],
        ghost[2],
        MAT.GHOST,
        ghost[3],
      );
    else if (mat === MAT.EMIS)
      RR.push(bx + T[0], by + T[1], bz + T[2], qx, qy, qz, qw, sx, sy, sz, shape, col[0], col[1], col[2], mat, 1);
    else
      RR.push(
        bx + T[0],
        by + T[1],
        bz + T[2],
        qx,
        qy,
        qz,
        qw,
        sx,
        sy,
        sz,
        shape,
        col[0] * tint * tr,
        col[1] * tint * tg,
        col[2] * tint * tb,
        mat,
        1,
      );
  }
  // (trial models) a sculpted mesh at a point of the current body, turned ax about its x axis, scaled s (models.js; only with ?models=real)
  function meshPart(id, lx, ly, lz, ax, sx, sy, sz) {
    rot(lx, ly, lz);
    let qx = bqx,
      qy = bqy,
      qz = bqz,
      qw = bqw;
    if (ax) {
      const h = ax * 0.5,
        sn = Math.sin(h),
        c = Math.cos(h);
      qw = bqw * c - bqx * sn;
      qx = bqw * sn + bqx * c;
      qy = bqy * c + bqz * sn;
      qz = bqz * c - bqy * sn;
    }
    RR.pushMesh(id, bx + T[0], by + T[1], bz + T[2], qx, qy, qz, qw, sx || 1, sy || 1, sz || 1, tint * tr, tint * tg, tint * tb, MAT.CLOTH, 1);
  }
  // the same with a colour and a scale (a brick: one unit mesh scaled to each brick)
  function meshC(id, lx, ly, lz, sx, sy, sz, col) {
    rot(lx, ly, lz);
    RR.pushMesh(id, bx + T[0], by + T[1], bz + T[2], bqx, bqy, bqz, bqw, sx, sy, sz, col[0] * tint * tr, col[1] * tint * tg, col[2] * tint * tb, MAT.GEAR, 1);
  }
  function pm(id, lx, ly, lz, ax) {
    meshPart(id, fx + (lx || 0), fy + (ly || 0) * fcs - (lz || 0) * fsn, fz + (ly || 0) * fsn + (lz || 0) * fcs, fa + (ax || 0));
  }
  // a mesh whose -y runs from point a toward point b (body coordinates), its z kept as near the pole p as it can be
  function pmSeg(id, a, b2, p) {
    let dx = b2[0] - a[0],
      dy = b2[1] - a[1],
      dz = b2[2] - a[2];
    const l = Math.hypot(dx, dy, dz) || 1e-6;
    const yx = -dx / l,
      yy = -dy / l,
      yz = -dz / l; // local +y points back up the limb
    let zx = p[0],
      zy = p[1],
      zz = p[2];
    const d = zx * yx + zy * yy + zz * yz;
    zx -= d * yx;
    zy -= d * yy;
    zz -= d * yz;
    const zl = Math.hypot(zx, zy, zz) || 1;
    zx /= zl;
    zy /= zl;
    zz /= zl;
    const xx = yy * zz - yz * zy,
      xy = yz * zx - yx * zz,
      xz = yx * zy - yy * zx;
    // rotation matrix columns x, y, z -> quaternion
    const tr0 = xx + yy + zz;
    let w, x, y, z;
    if (tr0 > 0) {
      const S2 = Math.sqrt(tr0 + 1) * 2;
      w = 0.25 * S2;
      x = (zy - yz) / S2;
      y = (xz - zx) / S2;
      z = (yx - xy) / S2;
    } else if (xx > yy && xx > zz) {
      const S2 = Math.sqrt(1 + xx - yy - zz) * 2;
      w = (zy - yz) / S2;
      x = 0.25 * S2;
      y = (xy + yx) / S2;
      z = (xz + zx) / S2;
    } else if (yy > zz) {
      const S2 = Math.sqrt(1 + yy - xx - zz) * 2;
      w = (xz - zx) / S2;
      x = (xy + yx) / S2;
      y = 0.25 * S2;
      z = (yz + zy) / S2;
    } else {
      const S2 = Math.sqrt(1 + zz - xx - yy) * 2;
      w = (yx - xy) / S2;
      x = (xz + zx) / S2;
      y = (yz + zy) / S2;
      z = 0.25 * S2;
    }
    w = -w; // the formulas above give the inverse turn (the matrix read across instead of down); flipping w gives the turn itself, so a crouching thigh points forward, not back
    const q = quatMul(bqw, bqx, bqy, bqz, w, x, y, z);
    rot(a[0], a[1], a[2]);
    RR.pushMesh(id, bx + T[0], by + T[1], bz + T[2], q[1], q[2], q[3], q[0], 1, 1, 1, tint * tr, tint * tg, tint * tb, MAT.CLOTH, 1);
  }
  const REAL = () => RR && RR.models === 'real' && !ghost && G.models;
  // ---- figures: built from rounded boxes, balls and tapering round limbs, in sub-frames that turn about the body's x axis ----
  const BOXS = 0,
    ELL = 1,
    SOFT = 2,
    CYL = 3,
    HPI = Math.PI / 2;
  let fx = 0,
    fy = 0,
    fz = 0,
    fa = 0,
    fcs = 1,
    fsn = 0;
  function fr(x, y, z, a) {
    fx = x;
    fy = y;
    fz = z;
    fa = a;
    fcs = Math.cos(a);
    fsn = Math.sin(a);
  }
  function sub(lx, ly, lz, a) {
    fr(fx + lx, fy + ly * fcs - lz * fsn, fz + ly * fsn + lz * fcs, fa + a);
  }
  function p2(lx, ly, lz, sx, sy, sz, shape, col, mat, ax) {
    part(fx + lx, fy + ly * fcs - lz * fsn, fz + ly * fsn + lz * fcs, sx, sy, sz, shape, col, mat, fa + (ax || 0));
  }
  // a round limb from point a to point b of the current body (body coordinates), radius r: for poses the pitch-only frames can't reach
  function seg(ax, ay, az, bx2, by2, bz2, r, col, mat, shape) {
    let dx = bx2 - ax,
      dy = by2 - ay,
      dz = bz2 - az;
    const l = Math.hypot(dx, dy, dz) || 1e-6;
    dx /= l;
    dy /= l;
    dz /= l;
    let w = 1 + dy,
      x = dz,
      z = -dx;
    if (w < 1e-6) {
      w = 0;
      x = 1;
      z = 0;
    }
    const n = Math.hypot(w, x, z);
    w /= n;
    x /= n;
    z /= n; // turns local y onto the limb
    push4(
      (ax + bx2) / 2,
      (ay + by2) / 2,
      (az + bz2) / 2,
      quatMul(bqw, bqx, bqy, bqz, w, x, 0, z),
      r,
      l / 2,
      r,
      shape == null ? CYL : shape,
      col,
      mat,
    );
  }
  const _q = [0, 0, 0, 0];
  const mix2 = (a, b, k) => a + (b - a) * k;
  function quatMul(aw, ax, ay, az, cw, cx, cy, cz) {
    _q[0] = aw * cw - ax * cx - ay * cy - az * cz;
    _q[1] = aw * cx + ax * cw + ay * cz - az * cy;
    _q[2] = aw * cy - ax * cz + ay * cw + az * cx;
    _q[3] = aw * cz + ax * cy - ay * cx + az * cw;
    return _q;
  }
  // (version 152) a body's turn q followed by a turn of yaw about its own up and then roll about its own forward: the chest's turn on the hips
  function chestQ(qw, qx, qy, qz, yaw, roll) {
    const cy = Math.cos(yaw / 2),
      sy = Math.sin(yaw / 2),
      cr = Math.cos(roll / 2),
      sr = Math.sin(roll / 2),
      l = [cy * cr, -sy * sr, sy * cr, cy * sr]; // yaw about y, then roll about the turned z
    const a = quatMul(qw, qx, qy, qz, l[0], l[1], l[2], l[3]);
    return [a[0], a[1], a[2], a[3]];
  }
  // (version 152) the rifle in Rook's hands drawn where his chest carries it: turned about his middle as his chest turns on his hips, and moved up and
  // down as his hips rise and fall. Drawing only: the rifle the game shoots with is where it was. Acts on the body now set (bx.. bqz); e: Rook.
  function chestMove(e) {
    const S0 = e && GSTATE.get(e.b),
      gp = S0 && S0.out;
    if (!gp || !gp.chest || !(Math.abs(DRAWT - gp.at) < 150)) return; // only while the placed feet are drawing him (not seated, lying flat or in the jeep)
    const yaw = gp.chest[0],
      roll = gp.chest[1] + (gp.bank || 0),
      dy = gp.bob || 0;
    const sv = [bx, by, bz, bqw, bqx, bqy, bqz];
    setBody(CF, CP, CA, e.b, false);
    const R = [bqw, bqx, bqy, bqz],
      c = [bx, by, bz];
    [bx, by, bz, bqw, bqx, bqy, bqz] = sv;
    // qD = R l R^-1, the same turn put in the world
    const RL = chestQ(R[0], R[1], R[2], R[3], yaw, roll),
      a = quatMul(RL[0], RL[1], RL[2], RL[3], R[0], -R[1], -R[2], -R[3]),
      D = [a[0], a[1], a[2], a[3]],
      vx = bx - c[0],
      vy = by - c[1],
      vz = bz - c[2],
      tx = D[2] * vz - D[3] * vy + D[0] * vx,
      ty = D[3] * vx - D[1] * vz + D[0] * vy,
      tz = D[1] * vy - D[2] * vx + D[0] * vz;
    bx = c[0] + vx + 2 * (D[2] * tz - D[3] * ty);
    by = c[1] + vy + 2 * (D[3] * tx - D[1] * tz) + dy;
    bz = c[2] + vz + 2 * (D[1] * ty - D[2] * tx);
    const n = quatMul(D[0], D[1], D[2], D[3], bqw, bqx, bqy, bqz);
    bqw = n[0];
    bqx = n[1];
    bqy = n[2];
    bqz = n[3];
  }
  function push4(lx, ly, lz, q, sx, sy, sz, shape, col, mat) {
    rot(lx, ly, lz);
    if (ghost)
      RR.push(
        bx + T[0],
        by + T[1],
        bz + T[2],
        q[1],
        q[2],
        q[3],
        q[0],
        sx * 1.02,
        sy * 1.02,
        sz * 1.02,
        shape,
        ghost[0],
        ghost[1],
        ghost[2],
        MAT.GHOST,
        ghost[3],
      );
    else
      RR.push(
        bx + T[0],
        by + T[1],
        bz + T[2],
        q[1],
        q[2],
        q[3],
        q[0],
        sx,
        sy,
        sz,
        shape,
        col[0] * tint * tr,
        col[1] * tint * tg,
        col[2] * tint * tb,
        mat,
        1,
      );
  }
  // the elbow of a two-part limb from shoulder s to hand h (lengths a, b), bent toward the pole direction p
  function elbow(s, h, a, b, p) {
    let ux = h[0] - s[0],
      uy = h[1] - s[1],
      uz = h[2] - s[2];
    let d = Math.hypot(ux, uy, uz) || 1e-6;
    ux /= d;
    uy /= d;
    uz /= d;
    d = Math.min(d, (a + b) * 0.999);
    const x = (a * a - b * b + d * d) / (2 * d),
      hh = Math.sqrt(Math.max(0, a * a - x * x)),
      pd = p[0] * ux + p[1] * uy + p[2] * uz;
    let vx = p[0] - pd * ux,
      vy = p[1] - pd * uy,
      vz = p[2] - pd * uz;
    const vl = Math.hypot(vx, vy, vz) || 1;
    vx /= vl;
    vy /= vl;
    vz /= vl;
    return [s[0] + ux * x + vx * hh, s[1] + uy * x + vy * hh, s[2] + uz * x + vz * hh];
  }
  // Rook shouldering the long rifle: body bladed left side forward, butt in the right shoulder, cheek down on the stock, the right hand on the grip with the elbow out, the left hand under the fore-end with the elbow under the rifle
  // both arms from the shoulders to the hands (body coordinates), each bent at the elbow toward its pole
  function armsTo(L, k, R0, L0, gR, gL, pR, pL) {
    const a = 0.26 * k,
      b = 0.27 * k,
      eR = elbow(R0, gR, a, b, pR),
      eL = elbow(L0, gL, a, b, pL);
    if (REAL() && L === LOOK.rook) {
      for (const [S0, E, Hd, P, sd] of [
        [R0, eR, gR, pR, 1],
        [L0, eL, gL, pL, -1],
      ]) {
        pmSeg(G.models.rook(RR, 'upper', L, sd), S0, E, [0, 0, 1]);
        pmSeg(G.models.rook(RR, 'fore', L, sd), E, Hd, [0, 0, 1]);
      }
      return;
    }
    for (const [S0, E, Hd] of [
      [R0, eR, gR],
      [L0, eL, gL],
    ]) {
      part(S0[0], S0[1], S0[2], 0.074 * k, 0.076 * k, 0.08 * k, ELL, L.suit, L.m);
      seg(S0[0], S0[1], S0[2], E[0], E[1], E[2], 0.068 * k, L.suit, L.m);
      part(E[0], E[1], E[2], 0.057 * k, 0.057 * k, 0.06 * k, ELL, L.suit, L.m);
      const fx2 = E[0] + (Hd[0] - E[0]) * 0.8,
        fy2 = E[1] + (Hd[1] - E[1]) * 0.8,
        fz2 = E[2] + (Hd[2] - E[2]) * 0.8;
      seg(E[0], E[1], E[2], fx2, fy2, fz2, 0.056 * k, L.suit, L.m);
      seg(fx2, fy2, fz2, Hd[0], Hd[1], Hd[2], 0.05 * k, L.gloves, MAT.GEAR);
      part(Hd[0], Hd[1], Hd[2], 0.045 * k, 0.05 * k, 0.05 * k, SOFT, L.gloves, MAT.GEAR);
    }
  }
  // (version 119) PLANTED LEGS, any way he goes: crouched, each foot set down and kept still on the ground while he passes over it, along whatever way he
  // is going (forward, sideways, backward), then lifted and carried on; lying flat, each knee drawn up beside him, set on the ground and kept there while
  // it pushes him along, then drawn up again (the belly drags on the ground, as it does in a low crawl). Thigh and shin reach the planted point through
  // the hip and knee in three dimensions, drawn as limbs from point to point. The cycle is the gait's own count of ground covered, so nothing planted slides.
  function legs3(L, k, H, hipY, hipZ, ph, pose, st) {
    const cw = bqw,
      cx = -bqx,
      cy = -bqy,
      cz2 = -bqz,
      vx = pose.vw[0],
      vz = pose.vw[1];
    // his speed in the frame being drawn: the body's turn undone (q* v q)
    const tx = 2 * (cy * vz - cz2 * 0),
      ty = 2 * (cz2 * vx - cx * vz),
      tz = 2 * (cx * 0 - cy * vx),
      lx = vx + cw * tx + (cy * tz - cz2 * ty),
      lz = vz + cw * tz + (cx * ty - cy * tx),
      lsp = Math.hypot(lx, lz),
      ux = lsp > 1e-3 ? lx / lsp : 0,
      uz = lsp > 1e-3 ? lz / lsp : 1,
      go = Math.min(1, (pose.sp || 0) / 0.2),
      sL = pose.sL || 1.0,
      T1 = 0.384,
      S1 = 0.344,
      gy = -H;
    const prone = pose.stance === 2,
      share = prone ? 0.6 : 0.62,
      cyc = prone ? 0.5 : sL, // ground covered per cycle: a knee's push is shorter than a step
      d = ((share * cyc) / 2) * go,
      phc = ph * (sL / cyc);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1,
        hx = side * 0.095 * k;
      let u = (phc / (2 * Math.PI) + (i ? 0.5 : 0)) % 1;
      if (u < 0) u += 1;
      let s0, lift;
      if (u < share) {
        s0 = d - (2 * d * u) / share;
        lift = 0;
      } else {
        const q = (u - share) / (1 - share);
        s0 = -d + 2 * d * (q * q * (3 - 2 * q));
        lift = (prone ? 0.05 : 0.09) * go * Math.sin(Math.PI * q);
      }
      if (!prone) {
        const ax = side * 0.11 + ux * s0,
          ay = gy + 0.085 + lift,
          az = hipZ + 0.1 + uz * s0; // the ankle, over the sole set down
        let dx = ax - hx,
          dy = ay - hipY,
          dz = az - hipZ;
        let r = Math.hypot(dx, dy, dz);
        const rm = T1 + S1 - 1e-3;
        if (r > rm) {
          dx *= rm / r;
          dy *= rm / r;
          dz *= rm / r;
          r = rm;
        }
        dx /= r;
        dy /= r;
        dz /= r;
        // the knee bends forward: the part of "forward" across the hip-to-ankle line
        let px = 0 - dz * 0 - dx * dz,
          py = -dy * dz,
          pz = 1 - dz * dz;
        const pl = Math.hypot(px, py, pz) || 1;
        px /= pl;
        py /= pl;
        pz /= pl;
        const a = (T1 * T1 - S1 * S1 + r * r) / (2 * r),
          h = Math.sqrt(Math.max(0, T1 * T1 - a * a)),
          kx = hx + dx * a + px * h,
          ky = hipY + dy * a + py * h,
          kz = hipZ + dz * a + pz * h,
          Ax = hx + dx * r,
          Ay = hipY + dy * r,
          Az = hipZ + dz * r;
        if (REAL() && st === 'rook') {
          pmSeg(G.models.rook(RR, 'thigh', L, side), [hx, hipY, hipZ], [kx, ky, kz], [0, 0, 1]);
          pmSeg(G.models.rook(RR, 'shin', L, side), [kx, ky, kz], [Ax, Ay, Az], [0, 0, 1]);
        } else {
        seg(hx, hipY, hipZ, kx, ky, kz, 0.1 * k, L.suit2, L.m2, CYL + 0.24);
        part(kx, ky, kz, 0.08 * k, 0.08 * k, 0.085 * k, ELL, L.suit2, L.m2, 0);
        seg(kx, ky, kz, Ax, Ay, Az, 0.084 * k, L.suit2, L.m2, CYL + 0.3);
        part(Ax, Ay - 0.04, Az + 0.04, 0.076 * k, 0.05, 0.13 * k, SOFT, L.boots, MAT.GEAR, 0);
        }
      } else {
        // the knee: set on the ground beside him and pushed back, as far out to the side as the thigh's length leaves it
        const kz = hipZ - 0.2 + uz * s0,
          ky = gy + 0.06 + lift,
          dzk = kz - hipZ,
          dyk = ky - hipY,
          out = Math.sqrt(Math.max(0.0025, T1 * T1 - dzk * dzk - dyk * dyk)),
          kx = hx + side * out + ux * s0 * 0.5;
        const Ax = hx + side * out * 0.55,
          Ay = gy + 0.06,
          Az = kz - Math.sqrt(Math.max(0, S1 * S1 - (kx - Ax) * (kx - Ax))); // the shin trailing back along the ground
        if (REAL() && st === 'rook') {
          pmSeg(G.models.rook(RR, 'thigh', L, side), [hx, hipY, hipZ], [kx, ky, kz], [0, -1, 0]);
          pmSeg(G.models.rook(RR, 'shin', L, side), [kx, ky, kz], [Ax, Ay, Az], [0, -1, 0]);
        } else {
        seg(hx, hipY, hipZ, kx, ky, kz, 0.1 * k, L.suit2, L.m2, CYL + 0.24);
        part(kx, ky, kz, 0.08 * k, 0.08 * k, 0.085 * k, ELL, L.suit2, L.m2, 0);
        seg(kx, ky, kz, Ax, Ay, Az, 0.084 * k, L.suit2, L.m2, CYL + 0.3);
        part(Ax, Ay, Az - 0.06, 0.076 * k, 0.05, 0.13 * k, SOFT, L.boots, MAT.GEAR, HPI); // the boot, toes down, heel up
        }
      }
    }
  }
  // (gait) HIS LEGS FROM FEET SET ON THE GROUND (gait.js): hips, knees and ankles come as points of the world and are drawn as limbs between them, the boot
  // tipped heel to toe as the foot rolls. A world point is turned into the body's own frame (the body's turn undone) before it is drawn.
  function toLoc(p) {
    const dx = p[0] - bx,
      dy = p[1] - by,
      dz = p[2] - bz,
      qx = -bqx,
      qy = -bqy,
      qz = -bqz,
      cx = qy * dz - qz * dy + bqw * dx,
      cy = qz * dx - qx * dz + bqw * dy,
      cz = qx * dy - qy * dx + bqw * dz;
    return [dx + 2 * (qy * cz - qz * cy), dy + 2 * (qz * cx - qx * cz), dz + 2 * (qx * cy - qy * cx)];
  }
  function dirLoc(d) {
    const o = toLoc([bx + d[0], by + d[1], bz + d[2]]);
    return o;
  }
  function legsGP(L, k, gp, st) {
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1,
        H = toLoc(gp.hip[i]),
        Kn = toLoc(gp.knee[i]),
        A = toLoc(gp.ank[i]),
        yw = gp.yaw[i],
        pt = gp.pitch[i],
        toe = dirLoc([Math.sin(yw) * Math.cos(pt), Math.sin(pt), Math.cos(yw) * Math.cos(pt)]),
        up = dirLoc([-Math.sin(yw) * Math.sin(pt), Math.cos(pt), -Math.cos(yw) * Math.sin(pt)]),
        kd = dirLoc([Math.sin(yw), 0, Math.cos(yw)]);
      if (REAL() && st === 'rook') {
        pmSeg(G.models.rook(RR, 'thigh', L, side), H, Kn, kd);
        pmSeg(G.models.rook(RR, 'shinb', L, side), Kn, A, kd);
        pmSeg(G.models.rook(RR, 'boot', L, side), A, [A[0] - up[0], A[1] - up[1], A[2] - up[2]], toe);
      } else {
        seg(H[0], H[1], H[2], Kn[0], Kn[1], Kn[2], 0.1 * k, L.suit2, L.m2, CYL + 0.24);
        part(Kn[0], Kn[1], Kn[2], 0.08 * k, 0.08 * k, 0.085 * k, ELL, L.suit2, L.m2, 0);
        seg(Kn[0], Kn[1], Kn[2], A[0], A[1], A[2], 0.084 * k, L.suit2, L.m2, CYL + 0.3);
        const hx = A[0] - toe[0] * 0.07 - up[0] * 0.05,
          hy = A[1] - toe[1] * 0.07 - up[1] * 0.05,
          hz = A[2] - toe[2] * 0.07 - up[2] * 0.05;
        seg(hx, hy, hz, hx + toe[0] * 0.25, hy + toe[1] * 0.25, hz + toe[2] * 0.25, 0.05, L.boots, MAT.GEAR, CYL + 0.3); // the boot, heel to toe
      }
    }
  }
  // his head turned by a (radians, about the body's up) for what draw() does, then the body's own turn put back
  function withYaw(a, draw) {
    if (!a) return draw();
    const sw = bqw,
      sx = bqx,
      sy = bqy,
      sz = bqz,
      yq = quatMul(sw, sx, sy, sz, Math.cos(a / 2), 0, Math.sin(a / 2), 0);
    bqw = yq[0];
    bqx = yq[1];
    bqy = yq[2];
    bqz = yq[3];
    draw();
    bqw = sw;
    bqx = sx;
    bqy = sy;
    bqz = sz;
  }
  function rookAim(L, k, hipY, hipZ, lean, la, lb, st, pose) {
    const TH = 0.6,
      c = Math.cos(TH),
      sn = Math.sin(TH),
      h = TH * 0.5,
      sw = bqw,
      sx = bqx,
      sy = bqy,
      sz = bqz;
    if (pose.gp) legsGP(L, k, pose.gp, st); // (gait) his feet where they stand, drawn before the upper body turns side on
    const yq = quatMul(sw, sx, sy, sz, Math.cos(h), 0, Math.sin(h), 0);
    bqw = yq[0];
    bqx = yq[1];
    bqy = yq[2];
    bqz = yq[3]; // the bladed frame
    if (pose.gp);
    else if (pose.legs3) legs3(L, k, pose.H, hipY, hipZ, pose.ph, pose, st);
    else
      for (let i = 0; i < 2; i++) {
        const side = i ? 1 : -1;
        fr(side * 0.095 * k, hipY, hipZ, 0);
        leg(L, k, 0.8, la[i], lb[i], side, st);
      }
    fr(pose.gp ? pose.gp.sway0 : 0, hipY, hipZ, lean);
    torso(L, k, 1, st, pose);
    bqw = sw;
    bqx = sx;
    bqy = sy;
    bqz = sz; // back to the body's own frame, which faces the target
    const sh = (side) => {
      const x = side * 0.275 * k,
        y = hipY + 0.455 * Math.cos(lean),
        z = hipZ + 0.455 * Math.sin(lean);
      return [x * c + z * sn, y, -x * sn + z * c];
    };
    const R0 = sh(1),
      L0 = sh(-1),
      ry = R0[1] + 0.075,
      rx = 0.115,
      rz = R0[2] + 0.05 + 0.44; // the rifle's frame: the butt pad against the right shoulder
    const gR = pose.gun ? pose.gun.gR : [rx, ry - 0.075, rz - 0.09],
      gL = pose.gun ? pose.gun.gL : [rx - 0.01, ry - 0.045, rz + 0.2];
    armsTo(L, k, R0, L0, gR, gL, [1, -0.9, -0.2], [-0.25, -1, 0.1]);
    if (!pose.gun) {
      fr(rx, ry, rz, 0);
      longRifle();
    } // in the yard the rifle is a body of its own, drawn where it really is
    fr(0.05, hipY, hipZ, lean);
    sub(0, 0.66, 0.03, 0.3 - lean * 0.6);
    head(L, st, pose); // the head down on the stock, a little to the right, eye behind the scope
  }
  const GUN = [0.08, 0.09, 0.1],
    WOOD = [0.3, 0.19, 0.1],
    STEEL = [0.55, 0.57, 0.6],
    BELTC = [0.17, 0.18, 0.16], // (version 126) seatbelt webbing
    BLOOD = [0.5, 0.08, 0.08],
    EYE = [0.05, 0.05, 0.06];
  // what each kind of figure wears. suit: upper body; suit2: legs; rig: vest and pads; m and m2: the cloth of each
  const LOOK = {
    moth: {
      suit: [0.14, 0.27, 0.42],
      suit2: [0.1, 0.18, 0.29],
      rig: [0.2, 0.5, 0.64],
      gear: [0.06, 0.08, 0.12],
      boots: [0.05, 0.06, 0.08],
      gloves: [0.06, 0.08, 0.11],
      skin: [0.84, 0.68, 0.56],
      hood: [0.08, 0.13, 0.21],
      glow: [0.3, 0.95, 1.0],
      m: MAT.CLOTH,
      m2: MAT.CLOTH,
    },
    rook: {
      suit: [0.33, 0.39, 0.27],
      suit2: [0.3, 0.26, 0.2],
      rig: [0.4, 0.36, 0.23],
      gear: [0.13, 0.13, 0.1],
      boots: [0.1, 0.09, 0.07],
      gloves: [0.17, 0.16, 0.12],
      skin: [0.8, 0.64, 0.52],
      hood: [0.36, 0.4, 0.27],
      glow: [1.0, 0.85, 0.3],
      pack: [0.44, 0.37, 0.24],
      roll: [0.2, 0.27, 0.33],
      m: MAT.CAMO,
      m2: MAT.CLOTH,
    },
    guard: {
      suit: [0.47, 0.51, 0.37],
      suit2: [0.24, 0.26, 0.25],
      rig: [0.28, 0.31, 0.23],
      gear: [0.13, 0.12, 0.1],
      boots: [0.07, 0.07, 0.08],
      gloves: [0.16, 0.15, 0.13],
      skin: [0.9, 0.71, 0.58],
      hat: [0.36, 0.39, 0.3],
      fur: [0.66, 0.58, 0.44],
      m: MAT.CAMO,
      m2: MAT.CLOTH,
    },
    heavy: {
      suit: [0.24, 0.24, 0.28],
      suit2: [0.16, 0.16, 0.19],
      rig: [0.44, 0.13, 0.11],
      gear: [0.09, 0.09, 0.1],
      boots: [0.05, 0.05, 0.06],
      gloves: [0.08, 0.08, 0.09],
      skin: [0.84, 0.66, 0.55],
      hat: [0.14, 0.14, 0.17],
      glow: [1.0, 0.22, 0.15],
      m: MAT.CLOTH,
      m2: MAT.CLOTH,
    },
    dead: {
      suit: [0.34, 0.41, 0.45],
      suit2: [0.26, 0.29, 0.33],
      rig: [0.22, 0.26, 0.29],
      gear: [0.18, 0.2, 0.22],
      boots: [0.13, 0.14, 0.16],
      gloves: [0.58, 0.76, 0.63],
      skin: [0.62, 0.8, 0.66],
      glow: [0.65, 1.0, 0.4],
      frost: [0.86, 0.94, 1.0],
      m: MAT.CLOTH,
      m2: MAT.CLOTH,
    },
    varga: {
      suit: [0.98, 0.52, 0.14],
      suit2: [0.8, 0.8, 0.84],
      rig: [0.86, 0.42, 0.1],
      gear: [0.3, 0.2, 0.1],
      boots: [0.26, 0.2, 0.15],
      gloves: [0.22, 0.22, 0.26],
      skin: [0.92, 0.76, 0.64],
      hair: [0.34, 0.21, 0.11],
      fur: [0.92, 0.9, 0.82],
      m: MAT.CLOTH,
      m2: MAT.CLOTH,
    },
  };
  // a leg from the hip (the current frame): thigh, knee, shin, boot. len is hip to sole; a swings it, bend folds the knee
  function leg(L, k, len, a, bend, side, st) {
    const ox = fx,
      oy = fy,
      oz = fz,
      oa = fa,
      th = len * 0.24,
      sh = len * 0.215;
    sub(0, 0, 0, a);
    if (st === 'rook' && REAL()) {
      pm(G.models.rook(RR, 'thigh', L, side));
      sub(0, -2 * th, 0, bend);
      pm(G.models.rook(RR, 'shin', L, side));
      fr(ox, oy, oz, oa);
      return;
    }
    p2(0, -th, 0, 0.098 * k, th + 0.03, 0.106 * k, CYL + 0.24, L.suit2, L.m2);
    if (st === 'moth' && side > 0) {
      p2(0.085, -th * 0.9, 0.01, 0.022, 0.075, 0.05, SOFT, L.gear, MAT.GEAR);
      p2(0, -th * 0.55, 0, 0.1, 0.014, 0.108, CYL, L.gear, MAT.GEAR);
    } // thigh holster
    if (st === 'rook' || st === 'guard')
      p2(side * 0.085 * k, -th * 1.05, 0, 0.03, 0.07, 0.065, SOFT, st === 'rook' ? L.rig : L.suit2, L.m2); // cargo pocket
    if (st === 'heavy') p2(0, -th, 0.05 * k, 0.085 * k, th * 0.8, 0.07 * k, SOFT, L.rig, MAT.METAL); // thigh plate
    sub(0, -2 * th, 0, bend);
    p2(0, 0, 0.008, 0.076 * k, 0.078 * k, 0.082 * k, ELL, L.suit2, L.m2);
    if (st !== 'varga' && st !== 'dead')
      p2(
        0,
        -0.005,
        0.062 * k,
        0.056 * k,
        0.062,
        0.034,
        SOFT,
        st === 'heavy' ? L.rig : L.gear,
        st === 'heavy' ? MAT.METAL : MAT.GEAR,
      ); // knee pad
    p2(0, -sh, 0, 0.08 * k, sh + 0.02, 0.088 * k, CYL + 0.3, L.suit2, L.m2);
    if (st === 'heavy') p2(0, -sh * 1.05, 0.045 * k, 0.062 * k, sh * 0.75, 0.05 * k, SOFT, L.rig, MAT.METAL); // greave
    if (st === 'dead') p2(0.02, -sh * 1.3, 0.02, 0.07, 0.08, 0.075, CYL + 0.1, L.skin, MAT.SKIN); // a torn trouser leg
    p2(0, -2 * sh + 0.05, 0, 0.074 * k, 0.075, 0.082 * k, CYL + 0.08, L.boots, MAT.GEAR);
    p2(0, -2 * sh - 0.03, 0.042, 0.074 * k, 0.045, 0.125 * k, SOFT, L.boots, MAT.GEAR);
    p2(0, -2 * sh - 0.066, 0.042, 0.078 * k, 0.012, 0.13 * k, SOFT, [0.03, 0.03, 0.035], MAT.GEAR); // sole
    fr(ox, oy, oz, oa);
  }
  // an arm from the shoulder (the current frame). The frame is left at the forearm, so a caller can put something in the hand
  function arm(L, k, a, bend, side, st) {
    sub(0, 0, 0, a);
    if (st === 'rook' && REAL()) {
      pm(G.models.rook(RR, 'upper', L, side));
      sub(0, -0.26, 0, bend);
      pm(G.models.rook(RR, 'fore', L, side));
      return;
    }
    p2(0, 0, 0, 0.074 * k, 0.076 * k, 0.08 * k, ELL, L.suit, L.m);
    if (st === 'heavy') p2(side * 0.012, 0.03, 0, 0.1 * k, 0.07, 0.105 * k, SOFT, L.rig, MAT.METAL); // pauldron
    if (st === 'moth') p2(side * 0.03, -0.02, 0, 0.062, 0.05, 0.075, SOFT, L.rig, MAT.GEAR); // shoulder pad
    if (st === 'dead') p2(side * 0.02, 0.055, -0.01, 0.05, 0.02, 0.06, ELL, L.frost, MAT.CLOTH);
    p2(0, -0.13, 0, 0.068 * k, 0.14, 0.072 * k, CYL + 0.2, L.suit, L.m);
    sub(0, -0.26, 0, bend);
    p2(0, 0, 0, 0.057 * k, 0.057 * k, 0.06 * k, ELL, L.suit, L.m);
    if (st === 'moth' || st === 'heavy')
      p2(
        0,
        0,
        -0.04 * k,
        0.045 * k,
        0.05,
        0.03,
        SOFT,
        st === 'heavy' ? L.rig : L.gear,
        st === 'heavy' ? MAT.METAL : MAT.GEAR,
      ); // elbow pad
    const bare = st === 'dead' && side > 0;
    p2(0, -0.115, 0, 0.056 * k, 0.125, 0.06 * k, CYL + 0.24, bare ? L.skin : L.suit, bare ? MAT.SKIN : L.m);
    if (st === 'moth') p2(side * 0.0, -0.13, 0.048, 0.03, 0.04, 0.012, SOFT, L.glow, MAT.EMIS); // wrist screen
    if (!bare)
      p2(
        0,
        -0.205,
        0,
        0.052 * k,
        0.03,
        0.056 * k,
        CYL,
        st === 'varga' ? L.fur : L.gloves,
        st === 'varga' ? MAT.CLOTH : MAT.GEAR,
      );
    const hm = st === 'dead' ? MAT.SKIN : MAT.GEAR;
    p2(0, -0.268, 0.006, 0.044 * k, 0.05, 0.05 * k, SOFT, L.gloves, hm);
    p2(0, -0.318, 0.022, 0.04 * k, 0.026, 0.034 * k, SOFT, L.gloves, hm, 0.5); // fingers, curled
    p2(-side * 0.04 * k, -0.275, 0.03, 0.014, 0.03, 0.016, ELL, L.gloves, hm, 0.4); // thumb
    if (st === 'rook') p2(0, -0.215, 0, 0.058 * k, 0.014, 0.062 * k, CYL, L.gear, MAT.GEAR); // cuff
  }
  // the trunk from the hip line (the current frame) up to the neck; u stretches it for taller figures
  function torso(L, k, u, st, pose) {
    if (st === 'rook' && REAL()) {
      pm(G.models.rook(RR, 'torso', L, 1));
      return;
    }
    p2(0, 0.035, 0, 0.176 * k, 0.1, 0.118 * k, SOFT, L.suit2, L.m2);
    p2(0, 0.215 * u, 0.0, 0.166 * k, 0.13 * u, 0.108 * k, SOFT, L.suit, L.m);
    p2(0, 0.375 * u, 0.004, 0.205 * k, 0.15 * u, 0.126 * k, SOFT, L.suit, L.m);
    p2(0, 0.475 * u, -0.004, 0.238 * k, 0.062, 0.108 * k, SOFT, L.suit, L.m); // shoulders
    p2(
      0,
      0.56 * u,
      0.0,
      0.052,
      0.055,
      0.055,
      CYL,
      st === 'moth' || st === 'rook' ? L.hood : st === 'heavy' ? L.gear : L.skin,
      st === 'guard' || st === 'varga' || st === 'dead' ? MAT.SKIN : MAT.CLOTH,
    );
    const by = 0.125; // belt height
    if (st !== 'dead') {
      p2(0, by, 0, 0.184 * k, 0.026, 0.124 * k, SOFT, L.gear, MAT.GEAR);
      p2(0, by, 0.122 * k, 0.03, 0.02, 0.008, BOXS, STEEL, MAT.METAL);
    }
    if (st === 'moth') {
      p2(0, 0.385 * u, 0.1, 0.165, 0.115, 0.045, SOFT, L.rig, MAT.GEAR); // chest rig
      for (const sx of [-0.09, 0, 0.09]) p2(sx, 0.3 * u, 0.135, 0.036, 0.05, 0.022, SOFT, L.gear, MAT.GEAR); // pouches
      for (const sx of [-0.12, 0.12]) {
        p2(sx, 0.43 * u, 0.0, 0.02, 0.112, 0.134, SOFT, L.gear, MAT.GEAR);
        p2(sx * 1.1, by, 0.1, 0.04, 0.045, 0.03, SOFT, L.gear, MAT.GEAR);
      }
      p2(0, 0.36 * u, -0.155, 0.135, 0.17, 0.06, SOFT, L.gear, MAT.GEAR);
      p2(0, 0.36 * u, -0.218, 0.02, 0.09, 0.006, BOXS, pose.off ? L.gear : L.glow, pose.off ? MAT.GEAR : MAT.EMIS); // slim pack with a light strip
      p2(0, 0.55 * u, 0.0, 0.085, 0.035, 0.085, CYL, L.hood, MAT.CLOTH); // collar
    } else if (st === 'rook') {
      p2(0, 0.37 * u, 0.1, 0.17, 0.12, 0.04, SOFT, L.rig, L.m);
      for (const sx of [-0.1, 0.1]) p2(sx, 0.26 * u, 0.13, 0.05, 0.06, 0.028, SOFT, L.rig, L.m);
      p2(0, 0.535 * u, 0.01, 0.13, 0.05, 0.135, ELL, L.hood, L.m); // scarf
      p2(0, 0.06, 0, 0.19 * k, 0.07, 0.13 * k, SOFT, L.suit, L.m); // the jacket's hem over his trousers
      p2(0, 0.3 * u, 0.128, 0.006, 0.19, 0.004, BOXS, L.gear, MAT.GEAR); // its zip
      // HIS PACK (drawn only, inside his own box): a canvas rucksack with a lid, a side pocket each side, a rolled blanket strapped on top, and its two straps over his shoulders
      p2(0, 0.32 * u, -0.155, 0.15, 0.17, 0.062, SOFT, L.pack, MAT.CLOTH);
      p2(
        0,
        0.46 * u,
        -0.158,
        0.155,
        0.045,
        0.068,
        SOFT,
        [L.pack[0] * 0.8, L.pack[1] * 0.8, L.pack[2] * 0.8],
        MAT.CLOTH,
      ); // lid
      p2(
        0,
        0.23 * u,
        -0.222,
        0.09,
        0.07,
        0.02,
        SOFT,
        [L.pack[0] * 0.86, L.pack[1] * 0.86, L.pack[2] * 0.86],
        MAT.CLOTH,
      ); // back pocket
      for (const sx of [-1, 1]) {
        p2(
          sx * 0.16,
          0.26 * u,
          -0.15,
          0.03,
          0.085,
          0.045,
          SOFT,
          [L.pack[0] * 0.86, L.pack[1] * 0.86, L.pack[2] * 0.86],
          MAT.CLOTH,
        ); // side pocket
        p2(sx * 0.07, 0.46 * u, -0.228, 0.012, 0.05, 0.004, BOXS, L.gear, MAT.GEAR); // lid strap and buckle
        p2(sx * 0.07, 0.42 * u, -0.232, 0.016, 0.012, 0.004, BOXS, STEEL, MAT.METAL);
        p2(sx * 0.115, 0.4 * u, 0.128, 0.022, 0.13, 0.008, SOFT, L.gear, MAT.GEAR, -0.05); // shoulder strap down his chest
        p2(sx * 0.115, 0.535 * u, 0.0, 0.024, 0.012, 0.13, SOFT, L.gear, MAT.GEAR); // and over the shoulder
        p2(sx * 0.1, 0.545 * u, -0.158, 0.012, 0.062, 0.012, BOXS, L.gear, MAT.GEAR); // the roll's ties
      }
      p2(0, 0.545 * u, -0.158, 0.2, 0.05, 0.05, ELL, L.roll, MAT.CLOTH); // rolled blanket
      p2(0, 0.24 * u, 0.126, 0.14, 0.012, 0.006, BOXS, L.gear, MAT.GEAR); // chest strap
      if (pose.belt) {
        // (version 126) the jeep's seatbelt, drawn only: the shoulder strap from his left shoulder across to his right hip, and the lap strap across his hips
        const bp = (lx, ly, lz) => [fx + lx, fy + ly * fcs - lz * fsn, fz + ly * fsn + lz * fcs],
          A = bp(-0.15, 0.5 * u, 0.12),
          Bq = bp(0.14, by - 0.02, 0.145);
        seg(A[0], A[1], A[2], Bq[0], Bq[1], Bq[2], 0.02, BELTC, MAT.CLOTH);
        const Cq = bp(-0.16, 0.58 * u, -0.02),
          Dq = bp(-0.2, 0.66 * u, -0.32); // over his shoulder and back to where it is anchored behind the seat
        seg(A[0], A[1], A[2], Cq[0], Cq[1], Cq[2], 0.02, BELTC, MAT.CLOTH);
        seg(Cq[0], Cq[1], Cq[2], Dq[0], Dq[1], Dq[2], 0.02, BELTC, MAT.CLOTH);
        p2(0, by - 0.03, 0.14, 0.2, 0.026, 0.006, BOXS, BELTC, MAT.CLOTH);
        p2(0.12, by - 0.03, 0.148, 0.026, 0.02, 0.006, BOXS, STEEL, MAT.METAL); // the buckle
      }
      p2(-0.15, by - 0.05, -0.04, 0.035, 0.07, 0.035, CYL, [0.2, 0.26, 0.2], MAT.METAL); // water bottle on his belt
      p2(-0.15, by + 0.03, -0.04, 0.016, 0.018, 0.016, CYL, L.gear, MAT.GEAR);
    } else if (st === 'guard') {
      p2(0, -0.02, 0, 0.196 * k, 0.07, 0.132 * k, SOFT, L.suit, L.m); // the skirt of the parka
      p2(0, 0.535 * u, 0.0, 0.135 * k, 0.05, 0.13 * k, ELL, L.fur, MAT.CLOTH); // fur collar
      for (const sx of [-0.115, 0.115]) p2(sx * k, by + 0.005, 0.105 * k, 0.045, 0.05, 0.03, SOFT, L.rig, MAT.CLOTH);
      p2(-0.13 * k, 0.44 * u, 0.115 * k, 0.03, 0.05, 0.022, SOFT, GUN, MAT.GEAR);
      p2(-0.13 * k, 0.56 * u, 0.115 * k, 0.005, 0.07, 0.005, CYL, GUN, MAT.GEAR); // radio and aerial
      p2(0, 0.34 * u, -0.15 * k, 0.12, 0.13, 0.05, SOFT, L.rig, MAT.CLOTH); // small pack
    } else if (st === 'heavy') {
      p2(0, 0.39 * u, 0.0, 0.215 * k, 0.16 * u, 0.14 * k, SOFT, L.suit2, MAT.GEAR);
      for (let i = 0; i < 3; i++)
        p2(0, (0.24 - i * 0.07) * u, 0.1 * k, 0.13 * k - i * 0.012, 0.03, 0.03, SOFT, L.rig, MAT.METAL); // belly plates
      p2(0, 0.54 * u, 0.0, 0.1, 0.05, 0.1, CYL, L.gear, MAT.GEAR); // gorget
      p2(0, 0.36 * u, -0.17 * k, 0.11, 0.13, 0.06, SOFT, L.gear, MAT.METAL);
      for (const sx of [-0.05, 0.05])
        p2(
          sx,
          0.46 * u,
          -0.235 * k,
          0.022,
          0.022,
          0.008,
          ELL,
          pose.off ? L.gear : L.glow,
          pose.off ? MAT.GEAR : MAT.EMIS,
        ); // power unit
    } else if (st === 'dead') {
      p2(0, -0.02, 0, 0.19, 0.06, 0.128, SOFT, L.suit, L.m);
      p2(0.07, 0.4 * u, 0.115, 0.07, 0.09, 0.02, ELL, L.rig, MAT.CLOTH);
      p2(-0.06, 0.24 * u, 0.105, 0.05, 0.06, 0.012, ELL, L.skin, MAT.SKIN); // a torn patch, bare ribs
      p2(-0.1, 0.5 * u, 0.02, 0.1, 0.035, 0.1, ELL, L.frost, MAT.CLOTH);
      p2(0.03, 0.43 * u, -0.11, 0.12, 0.08, 0.03, ELL, L.frost, MAT.CLOTH); // frost
    } else if (st === 'varga') {
      p2(0, -0.04, 0, 0.196, 0.09, 0.132, SOFT, L.suit, L.m);
      p2(0, 0.52 * u, -0.05, 0.15, 0.07, 0.12, ELL, L.fur, MAT.CLOTH); // the hood, down
      p2(0, 0.3 * u, 0.128, 0.008, 0.2, 0.004, BOXS, L.gear, MAT.GEAR);
      p2(0.1, 0.42 * u, 0.128, 0.035, 0.025, 0.004, BOXS, [0.95, 0.95, 0.98], MAT.CLOTH); // zip and a badge
    }
  }
  // the head, about its own centre (the current frame)
  function head(L, st, pose) {
    const lit = !pose.off;
    if (st === 'rook' && REAL()) {
      pm(G.models.rook(RR, 'head', L, 1));
      return;
    }
    if (st === 'moth') {
      p2(0, 0, 0, 0.112, 0.13, 0.118, ELL, L.hood, MAT.CLOTH);
      p2(0, 0.012, 0.062, 0.1, 0.034, 0.062, SOFT, L.gear, MAT.GEAR); // goggle band
      for (const sx of [-0.043, 0.043])
        p2(sx, 0.012, 0.118, 0.034, 0.024, 0.012, ELL, lit ? L.glow : L.gear, lit ? MAT.EMIS : MAT.GEAR);
      for (const sx of [-0.108, 0.108]) p2(sx, -0.005, 0.0, 0.022, 0.042, 0.042, ELL, L.gear, MAT.GEAR); // headset
      p2(0.085, -0.055, 0.07, 0.006, 0.006, 0.05, BOXS, L.gear, MAT.GEAR);
      p2(-0.108, 0.09, -0.01, 0.004, 0.07, 0.004, CYL, L.gear, MAT.GEAR);
    } else if (st === 'rook') {
      p2(0, 0, 0, 0.105, 0.125, 0.112, ELL, L.skin, MAT.SKIN);
      p2(0, -0.065, 0.012, 0.105, 0.065, 0.108, SOFT, L.hood, L.m); // scarf over the mouth
      p2(0, 0.065, 0, 0.158, 0.008, 0.158, CYL, L.hood, L.m);
      p2(0, 0.105, 0, 0.112, 0.045, 0.116, CYL + 0.12, L.hood, L.m, Math.PI); // brimmed hat
      p2(0, -0.012, 0.108, 0.017, 0.03, 0.02, ELL, L.skin, MAT.SKIN); // nose, above the scarf
      for (const sx of [-0.04, 0.04]) {
        p2(sx, 0.02, 0.098, 0.018, 0.012, 0.008, ELL, [0.9, 0.88, 0.82], MAT.GEAR); // eyes
        p2(sx, 0.02, 0.105, 0.008, 0.009, 0.004, ELL, EYE, MAT.GEAR);
        p2(sx, 0.042, 0.097, 0.024, 0.007, 0.009, SOFT, [0.22, 0.16, 0.11], MAT.CLOTH); // brows
        p2(sx * 2.62, 0, 0, 0.012, 0.03, 0.02, ELL, L.skin, MAT.SKIN); // ears
      }
      p2(0, 0.01, -0.06, 0.1, 0.07, 0.07, ELL, [0.2, 0.15, 0.1], MAT.CLOTH); // hair under the hat at the back
    } else if (st === 'heavy') {
      p2(0, 0.012, 0, 0.134, 0.142, 0.14, ELL, L.hat, MAT.METAL);
      p2(0, 0.012, 0.118, 0.092, 0.03, 0.022, SOFT, lit ? L.glow : L.gear, lit ? MAT.EMIS : MAT.GEAR); // visor slit
      p2(0, -0.07, 0.105, 0.045, 0.045, 0.04, CYL, L.gear, MAT.GEAR, HPI);
      for (const sx of [-0.07, 0.07]) p2(sx, -0.08, 0.075, 0.032, 0.032, 0.03, CYL, L.rig, MAT.METAL, HPI); // mask and filters
      p2(0, 0.11, -0.01, 0.02, 0.04, 0.11, SOFT, L.rig, MAT.METAL); // crest
    } else {
      p2(0, 0, 0, 0.105, 0.125, 0.112, ELL, L.skin, MAT.SKIN);
      p2(0, st === 'dead' ? -0.085 : -0.06, 0.022, 0.08, 0.055, 0.082, ELL, L.skin, MAT.SKIN); // jaw
      p2(0, -0.012, 0.106, 0.017, 0.028, 0.02, ELL, L.skin, MAT.SKIN); // nose
      if (st === 'dead') {
        if (lit) for (const sx of [-0.042, 0.042]) p2(sx, 0.02, 0.1, 0.02, 0.018, 0.01, ELL, L.glow, MAT.EMIS);
        p2(0, -0.075, 0.09, 0.04, 0.02, 0.012, ELL, EYE, MAT.GEAR); // open mouth
        p2(0.03, 0.1, -0.02, 0.07, 0.03, 0.075, ELL, L.frost, MAT.CLOTH);
      } else {
        for (const sx of [-0.04, 0.04]) {
          p2(sx, 0.018, 0.1, 0.015, 0.011, 0.008, ELL, EYE, MAT.GEAR);
          p2(sx, 0.04, 0.098, 0.022, 0.006, 0.008, SOFT, st === 'varga' ? L.hair : [0.25, 0.18, 0.12], MAT.CLOTH);
        }
        for (const sx of [-0.105, 0.105]) p2(sx, 0, 0, 0.012, 0.03, 0.02, ELL, L.skin, MAT.SKIN); // ears
      }
      if (st === 'guard') {
        p2(0, 0.075, -0.005, 0.124, 0.07, 0.13, SOFT, L.hat, MAT.CLOTH);
        p2(0, 0.062, 0.118, 0.085, 0.034, 0.02, SOFT, L.fur, MAT.CLOTH); // fur hat, front flap
        for (const sx of [-0.118, 0.118]) p2(sx, 0.0, -0.01, 0.022, 0.075, 0.065, SOFT, L.fur, MAT.CLOTH);
        p2(0, 0.068, 0.14, 0.014, 0.014, 0.004, ELL, [0.85, 0.2, 0.15], MAT.GEAR); // ear flaps, badge
      } else if (st === 'varga') {
        p2(0, 0.04, -0.02, 0.114, 0.11, 0.118, ELL, L.hair, MAT.CLOTH);
        p2(0, 0.06, -0.12, 0.05, 0.05, 0.05, ELL, L.hair, MAT.CLOTH); // hair and a bun
        p2(0, 0.018, 0.108, 0.09, 0.006, 0.004, BOXS, EYE, MAT.GEAR);
        for (const sx of [-0.04, 0.04]) p2(sx, 0.014, 0.11, 0.028, 0.02, 0.003, SOFT, [0.55, 0.75, 0.85], MAT.GEAR); // glasses
      }
    }
  }
  // weapons, laid along the forearm they are held in (the frame arm() leaves)
  function rifle(long) {
    p2(0.0, -0.3, 0.075, 0.022, 0.13, 0.04, SOFT, GUN, MAT.METAL);
    p2(0, -0.14, 0.085, 0.02, 0.09, 0.045, SOFT, WOOD, MAT.GEAR); // receiver, stock
    p2(0, -0.31, 0.135, 0.016, 0.05, 0.028, SOFT, GUN, MAT.METAL, -0.3);
    p2(0, -0.5, 0.07, 0.013, 0.13, 0.013, CYL, GUN, MAT.METAL);
    p2(0, -0.44, 0.075, 0.02, 0.06, 0.024, SOFT, WOOD, MAT.GEAR); // magazine, barrel, handguard
    p2(0, -0.6, 0.048, 0.004, 0.012, 0.012, BOXS, GUN, MAT.METAL);
  }
  function longRifle() {
    // Rook's: along +z of the current frame
    if (REAL()) {
      pm(G.models.longRifle(RR));
      return;
    }
    p2(0, 0, -0.3, 0.02, 0.045, 0.14, SOFT, [0.2, 0.22, 0.15], MAT.GEAR);
    p2(0, 0.01, -0.02, 0.022, 0.035, 0.16, SOFT, GUN, MAT.METAL);
    p2(0, 0.012, 0.36, 0.011, 0.24, 0.011, CYL, GUN, MAT.METAL, HPI);
    p2(0, 0.012, 0.66, 0.019, 0.1, 0.019, CYL, [0.13, 0.14, 0.15], MAT.METAL, HPI); // barrel, suppressor
    p2(0, 0.065, 0.0, 0.02, 0.1, 0.02, CYL, GUN, MAT.METAL, HPI);
    p2(0, 0.065, 0.104, 0.016, 0.016, 0.004, ELL, [0.4, 0.75, 0.9], MAT.GEAR);
    p2(0, -0.05, 0.02, 0.014, 0.035, 0.03, SOFT, GUN, MAT.METAL); // scope, magazine
  }
  let GUNID = 'r22',
    GUNPR = null; // (version 84) the held body's own sizes (game.js gunProf): where its middle and its grips are
  function setGun(id, prof, wid) {
    GUNPR = prof || Gm.GUNB;
    GUNID =
      wid === 'p45'
        ? 'p45'
        : id === 'p45'
          ? 'r22'
          : id; /* the pistol is drawn when the body in his hands is the pistol's */
  }
  function pistol45() {
    // the .45: a dark steel slide and frame, the grip under his front hand, the muzzle at z 0.36 where its rounds leave (game.js MUZ)
    p2(0, 0.03, 0.27, 0.0135, 0.016, 0.09, BOXS, GUN, MAT.METAL);
    p2(0, 0.008, 0.265, 0.012, 0.009, 0.08, BOXS, [0.1, 0.1, 0.11], MAT.METAL); // slide, frame
    p2(0, -0.03, 0.205, 0.0125, 0.045, 0.02, BOXS, [0.16, 0.12, 0.09], MAT.GEAR, -0.25);
    p2(0, -0.012, 0.25, 0.004, 0.014, 0.016, BOXS, GUN, MAT.METAL); // grip, trigger guard
    p2(0, 0.048, 0.35, 0.003, 0.004, 0.004, BOXS, GUN, MAT.METAL);
    p2(0, 0.03, 0.362, 0.006, 0.006, 0.003, CYL, [0.05, 0.05, 0.05], MAT.METAL, HPI); // front sight, bore
  }
  function assaultRifle() {
    // the assault rifle: black, with a pistol grip, a curved magazine and a carry handle; muzzle where the .22's is
    const BK = [0.07, 0.075, 0.08],
      DK = [0.12, 0.125, 0.13];
    p2(0, -0.005, -0.3, 0.022, 0.04, 0.13, SOFT, BK, MAT.GEAR);
    p2(0, 0.012, -0.13, 0.012, 0.06, 0.012, CYL, DK, MAT.METAL, HPI); // stock and buffer tube
    p2(0, 0.012, 0.02, 0.026, 0.04, 0.14, SOFT, DK, MAT.METAL);
    p2(0, 0.068, 0.0, 0.012, 0.018, 0.09, SOFT, BK, MAT.METAL); // receiver, carry handle
    p2(0, -0.055, -0.07, 0.014, 0.045, 0.02, SOFT, BK, MAT.GEAR);
    p2(0, -0.065, 0.06, 0.016, 0.06, 0.028, SOFT, BK, MAT.METAL);
    p2(0, -0.12, 0.08, 0.016, 0.03, 0.026, SOFT, BK, MAT.METAL); // grip, magazine (two pieces, curved forward)
    p2(0, 0.012, 0.3, 0.028, 0.13, 0.028, CYL, BK, MAT.GEAR, HPI);
    p2(0, 0.012, 0.56, 0.009, 0.15, 0.009, CYL, DK, MAT.METAL, HPI); // handguard, barrel
    p2(0, 0.05, 0.44, 0.006, 0.03, 0.006, SOFT, BK, MAT.METAL);
    p2(0, 0.012, 0.73, 0.013, 0.03, 0.013, CYL, BK, MAT.METAL, HPI); // front sight post, flash hider
  }
  function pistol() {
    p2(0, -0.31, 0.06, 0.016, 0.03, 0.085, SOFT, GUN, MAT.METAL);
    p2(0, -0.31, 0.17, 0.02, 0.02, 0.045, CYL, [0.13, 0.14, 0.16], MAT.METAL, HPI);
  }
  let SNIPER = false;
  const GAIT = new Map(); // each walking figure's place in its stride
  const GSTATE = new Map(); // (gait) each figure whose feet gait.js places: where its feet stand
  // a whole figure drawn inside one body (the characters, Varga): pose and gait are worked out here
  function figure(style, H, amp, ph, pose) {
    const st = style === 'op' ? (SNIPER ? 'rook' : 'moth') : style,
      L = LOOK[st],
      k = st === 'heavy' ? 1.12 : st === 'varga' ? 0.94 : 1;
    const sw = Math.sin(ph) * 0.7 * amp,
      kn = (d) => Math.max(0, Math.sin(ph * 1 + (d > 0 ? Math.PI : 0) + 1.0)) * 1.0 * amp;
    let hipY = -H + 0.803 - 0.03 * amp * Math.abs(Math.sin(ph)),
      hipZ = 0,
      lean = 0.05 + 0.2 * amp + (pose.leanA || 0),
      la = [sw, -sw],
      lb = [kn(-1), kn(1)],
      aa = [-sw * 0.8, sw * 0.8],
      ab = [-0.2 - 0.35 * amp, -0.2 - 0.35 * amp],
      ht = 0;
    if (pose.stance === 1) {
      hipY = -H + 0.47;
      hipZ = -0.12;
      lean = 0.55;
      // (version 110) WALKING CROUCHED, feet planted. Each foot is set down ahead of the hip and stays where it was set down while the body passes over it
      // (it moves back under the hip exactly as fast as he goes forward), then is lifted and carried forward for the next step; the thigh and shin reach
      // it through the hip and knee (two-link reach). The cycle is the stride the walk already counts by the ground covered, so the planted foot does not
      // slide. Before, the crouch held both legs bent and only rocked them 0.25 rad, and the body slid along over feet that did not step.
      const sL = pose.sL || 1.0,
        go = Math.min(1, (pose.sp || 0) / 0.3),
        share = 0.62, // of each stride a foot is on the ground (a crouched walk keeps its feet down longer than an upright one)
        d = ((share * sL) / 2) * go,
        T1 = 0.384,
        S2 = 0.422, // thigh, and knee to the sole (leg() at len 0.8)
        ay = -H + 0.004,
        cz = hipZ + 0.1; // under the middle of the crouch
      for (let i = 0; i < 2; i++) {
        let u = (ph / (2 * Math.PI) + (i ? 0.5 : 0)) % 1;
        if (u < 0) u += 1;
        let fz, fy;
        if (u < share) {
          fz = cz + d - (2 * d * u) / share;
          fy = ay;
        } else {
          const q = (u - share) / (1 - share);
          fz = cz - d + 2 * d * (q * q * (3 - 2 * q));
          fy = ay + 0.09 * go * Math.sin(Math.PI * q);
        } /* down and still, or lifted and carried forward */
        const dy = fy - hipY,
          dz = fz - hipZ,
          r = Math.min(T1 + S2 - 1e-3, Math.max(Math.abs(T1 - S2) + 1e-3, Math.hypot(dy, dz))),
          kneeIn = Math.acos(Math.max(-1, Math.min(1, (T1 * T1 + S2 * S2 - r * r) / (2 * T1 * S2)))),
          toF = Math.atan2(-dz, -dy), // the frame's angle of the line hip to foot (0 straight down, negative ahead)
          off = Math.acos(Math.max(-1, Math.min(1, (T1 * T1 + r * r - S2 * S2) / (2 * T1 * r))));
        la[i] = toF - off; // the thigh turned ahead of that line, so the knee bends forward
        lb[i] = Math.PI - kneeIn;
      }
      aa = [-0.5, -0.7];
      ab = [-0.9, -0.8];
      ht = -0.35;
    } else if (pose.sit) {
      // (version 106) in the driver's seat: thighs along the cushion, shins down into the footwell, hands forward on the wheel. (version 146) Getting in or
      // out, pose.sit is how far he has sat: up to the sill (a third of the way) the leg nearest the door is lifted over it and the hands reach for the frame,
      // then he lowers into the seat; out, the same run backward
      const k = Math.max(0, Math.min(1, pose.sit)),
        up = Math.sin(Math.min(1, k / 0.35) * HPI) * (k < 1 ? 1 : 0) * (1 - Math.max(0, (k - 0.35) / 0.65)),
        f = k * k * (3 - 2 * k),
        mx = (a0, a1) => a0 + (a1 - a0) * f;
      lean = mx(lean, 0.02) + 0.25 * up;
      la = [mx(la[0], -1.45) - 0.9 * up, mx(la[1], -1.4)];
      lb = [mx(lb[0], 1.4) + 1.1 * up, mx(lb[1], 1.5)];
      aa = [mx(aa[0], -0.95) - 0.4 * up, mx(aa[1], -0.95) - 0.4 * up];
      ab = [mx(ab[0], -0.55), mx(ab[1], -0.55)];
    } else if (pose.stance === 2) {
      const cr = Math.sin(ph) * 0.12 * amp;
      hipY = -H + 0.13;
      hipZ = -0.25;
      lean = HPI - 0.1;
      la = [HPI + cr - 0.02, HPI - cr - 0.02];
      lb = [0.05 + cr, 0.05 - cr];
      aa = [-1.3 - cr, -1.3 + cr];
      ab = [-0.4, -0.4];
      ht = -1.05;
    }
    // (gait) feet set on the ground: the hips at the height the planted legs allow, the crouch and the change of stance eased by gait.js's crouch amount
    if (pose.gp && st === 'rook') {
      const gp = pose.gp,
        c = gp.c;
      hipY = gp.hipY - by;
      hipZ = -0.12 * gp.hb;
      // leaning forward with speed and into a start; crouched, well forward over the knees; standing up from a crouch the chest goes forward first
      lean = (0.04 + 0.08 * Math.min(1, Math.max(0, gp.vf) / 1.5) + 0.14 * gp.run) * (1 - c) + 0.55 * c + gp.rise + (pose.leanA || 0);
      if (c > 0.01) {
        aa = [mix2(aa[0], -0.5, c), mix2(aa[1], -0.7, c)];
        ab = [mix2(ab[0], -0.9, c), mix2(ab[1], -0.8, c)];
        ht = -0.35 * c;
      }
    }
    // (version 119) going from one stance to another takes its time (game.js STN_T): the figure is eased from the stance it left into this one
    pose.legs3 = st === 'rook' && pose.vw && (pose.stance === 1 || pose.stance === 2) && !pose.trans && !pose.off;
    pose.H = H;
    pose.ph = ph;
    if (pose.trans && st === 'rook' && !pose.gp) {
      const f0 = pose.trans.from,
        B = [
          { y: 0.803, z: 0, le: 0.05, la: [0, 0], lb: [0, 0], aa: [0, 0], ab: [-0.2, -0.2], ht: 0 },
          { y: 0.47, z: -0.12, le: 0.55, la: [-1.25, -1.05], lb: [1.9, 1.75], aa: [-0.5, -0.7], ab: [-0.9, -0.8], ht: -0.35 },
          { y: 0.13, z: -0.25, le: HPI - 0.1, la: [HPI - 0.02, HPI - 0.02], lb: [0.05, 0.05], aa: [-1.3, -1.3], ab: [-0.4, -0.4], ht: -1.05 },
        ][f0],
        q = Math.max(0, Math.min(1, pose.trans.k)),
        f = q * q * (3 - 2 * q),
        mix = (a0, a1) => a0 + (a1 - a0) * f;
      hipY = mix(-H + B.y, hipY);
      hipZ = mix(B.z, hipZ);
      lean = mix(B.le, lean);
      ht = mix(B.ht, ht);
      for (let i = 0; i < 2; i++) {
        la[i] = mix(B.la[i], la[i]);
        lb[i] = mix(B.lb[i], lb[i]);
        aa[i] = mix(B.aa[i], aa[i]);
        ab[i] = mix(B.ab[i], ab[i]);
      }
    }
    if (st === 'dead') {
      aa = [-1.35 + 0.14 * Math.sin(ph * 0.5), -1.15 - 0.14 * Math.sin(ph * 0.5)];
      ab = [-0.2, -0.3];
      lean = pose.dormant ? 0.12 : 0.34;
      ht = 0.25;
      if (pose.dormant) {
        aa = [0.05, -0.05];
      }
    }
    if (st === 'guard' || st === 'heavy') {
      aa = pose.aim ? [-1.25, -1.4] : [-0.3 - sw * 0.3, -0.5];
      ab = pose.aim ? [-0.4, -0.1] : [-0.3, -0.5];
    }
    if (st === 'varga' && pose.bound) {
      aa = [0.3, 0.3];
      ab = [0.2, 0.2];
      lean = 0.16;
      ht = 0.25;
    }
    if (pose.aim && (st === 'moth' || st === 'rook') && pose.stance !== 2) {
      aa = [-1.15, -1.4];
      ab = [-0.6, -0.08];
    }
    const u = 1;
    if (pose.gun) pose.aim = pose.gun.up; // the yard: the pose follows the real rifle: shouldered once it is raised
    if (st === 'rook' && pose.aim && pose.stance !== 2 && !pose.off) {
      if (pose.gp) {
        const c = pose.gp.c;
        lean = 0.1 * (1 - c) + 0.3 * c + 0.06 * pose.gp.run + pose.gp.rise;
      } else if (pose.stance === 1) {
        lean = 0.3;
      } else {
        if (amp < 0.15) {
          la = [-0.22, 0.14];
          lb = [0.14, 0.2];
          hipY -= 0.02;
        }
        lean = 0.1;
      }
      /* moving, the legs keep their stride under the shouldered rifle */ rookAim(
        L,
        k,
        hipY,
        hipZ,
        lean,
        la,
        lb,
        st,
        pose,
      );
      return;
    }
    const hipX = pose.gp && st === 'rook' ? pose.gp.sway0 : 0;
    if (pose.gp && st === 'rook') legsGP(L, k, pose.gp, st);
    else if (pose.legs3) legs3(L, k, H, hipY, hipZ, ph, pose, st);
    else
      for (let i = 0; i < 2; i++) {
        const side = i ? 1 : -1;
        fr(side * 0.095 * k, hipY, hipZ, 0);
        leg(L, k, 0.8, la[i], lb[i], side, st);
      }
    fr(hipX, hipY, hipZ, lean);
    torso(L, k, u, st, pose);
    if (pose.gun && !pose.off) {
      const sh = (side) => [hipX + side * 0.275 * k, hipY + 0.455 * Math.cos(lean), hipZ + 0.455 * Math.sin(lean)];
      armsTo(L, k, sh(1), sh(-1), pose.gun.gR, pose.gun.gL, [1, -1, -0.4], [-0.6, -1, -0.2]);
    } /* both hands on the rifle where it really is */ else
      for (let i = 0; i < 2; i++) {
        const side = i ? 1 : -1;
        fr(hipX, hipY, hipZ, lean);
        sub(side * 0.275 * k, 0.455 * u, 0, aa[i] - lean);
        arm(L, k, 0, ab[i], side, st);
        if (side > 0 && (st === 'guard' || st === 'heavy')) rifle();
        if (side > 0 && pose.aim && st === 'moth') pistol();
        if (side > 0 && st === 'rook' && pose.aim && pose.stance !== 2) {
          sub(-0.13, -0.2, 0.07, HPI + 0.08);
          longRifle();
        }
      }
    fr(hipX, hipY, hipZ, lean);
    sub(0, 0.69 * u, 0.012, ht - lean * 0.6);
    withYaw(pose.gp && st === 'rook' ? pose.gp.head : 0, () => head(L, st, pose)); // (gait) in a turn his head goes round first
    if (st === 'rook' && !pose.off && !pose.gun) {
      // the long rifle: slung across the back, laid ahead when prone, shouldered when aiming
      if (pose.stance === 2) {
        fr(0.17, -H + 0.09, 0.45, 0);
        longRifle();
      } else if (!pose.aim) {
        fr(0, hipY, hipZ, lean);
        sub(-0.13, 0.1, -0.2, -HPI - 0.1);
        longRifle();
      }
    }
  }
  // one body of a jointed figure (guards, armored guards, the thawed): each call draws the part that body is
  function rigPart(e, b, role, kind, sp, t, hx, hy, hz) {
    const st = e.t === 'dead' ? 'dead' : e.t === 'heavy' ? 'heavy' : 'guard',
      L = LOOK[st],
      k = st === 'heavy' ? 1.22 : 1.1,
      pose = { off: e.st === ST.DOWN, dormant: e.st === ST.DORMANT };
    const walking = Gm.canAct(e) && sp > 0.25,
      amp = walking ? Math.min(1, sp / 2.2) : 0,
      ph = t * 0.013 + e.b * 1.7,
      sw = Math.sin(ph) * 0.6 * amp; // the stride is drawn only; the bodies themselves slide
    const off = role >= 0 && e.limp[role] === 2,
      loose = role >= 0 && e.limp[role] > 0;
    if (kind === K.PLATE) {
      const P = e.pl.find((q) => q[0] === b),
        pm = st === 'heavy' ? MAT.METAL : MAT.CLOTH;
      if (P && P[1] === 0) {
        part(0, -0.085, 0, hx * 1.04, 0.115, hz * 1.0, ELL, L.rig, pm);
        part(0, 0.02, -0.01, 0.022, 0.03, hz * 0.8, SOFT, L.gear, MAT.METAL);
        return;
      } // a skull cap over the helmet, with a crest
      if (hx < 0.05) {
        part(0, 0, 0, hx, hy * 0.96, hz, SOFT, L.rig, pm);
        return;
      } // leg plates
      const sg = P && P[4] < 0 ? -1 : 1;
      part(0, 0, -0.012 * sg, hx * 0.94, hy * 0.96, hz + 0.012, SOFT, L.rig, pm);
      if (st === 'guard')
        for (const sx of [-0.12, 0, 0.12]) part(sx, -0.06, hz + 0.02, 0.045, 0.07, 0.022, SOFT, L.gear, MAT.GEAR);
      else if (sg > 0) {
        for (const sx of [-0.115, 0.115]) part(sx, 0.11, hz + 0.014, 0.1, 0.085, 0.018, SOFT, L.rig, pm);
        part(0, -0.1, hz + 0.014, 0.012, 0.13, 0.012, SOFT, L.gear, MAT.METAL);
        part(0, 0.21, hz + 0.02, 0.05, 0.012, 0.006, BOXS, pose.off ? L.gear : L.glow, pose.off ? MAT.GEAR : MAT.EMIS);
      }
      return;
    }
    if (b === e.b) {
      fr(0, -0.31, 0, 0);
      torso(L, k, 1.1, st, pose);
    } else if (role === 0) {
      fr(0, 0, 0, st === 'dead' && !pose.dormant ? 0.2 : 0);
      head(L, st, pose);
      if (off) part(0, -0.14, 0, 0.05, 0.03, 0.05, ELL, BLOOD, MAT.CLOTH);
    } else if (role === 1 || role === 2) {
      const side = role === 2 ? -1 : 1;
      fr(0, 0.26, 0, role === 1 && !loose ? -sw * 0.7 : 0);
      arm(L, k, 0, loose ? -0.1 : role === 2 ? -0.3 : -0.25 - 0.3 * amp, side, st);
      if (role === 2 && st !== 'dead' && !e.noGun) rifle();
      if (off) part(0, 0.3, 0, 0.05, 0.025, 0.05, ELL, BLOOD, MAT.CLOTH);
    } else if (role >= 3) {
      const side = role === 3 ? 1 : -1,
        d = role === 3 ? 1 : -1,
        a = loose ? 0 : d * sw,
        bend = loose ? 0 : Math.max(0, Math.sin(ph + (d > 0 ? Math.PI : 0) + 1.0)) * 0.9 * amp;
      fr(0, 0.42, 0, a);
      leg(L, k, 0.86, 0, bend, side, st);
      if (off) part(0, 0.44, 0, 0.07, 0.025, 0.07, ELL, BLOOD, MAT.CLOTH);
    }
  }
  const KM = {};
  KM[K.GROUND] = [MAT.GROUND, [0.7, 0.75, 0.85]];
  KM[K.WALL] = [MAT.WALL, [0.56, 0.6, 0.68]];
  KM[K.CRATE] = [MAT.CRATE, [0.66, 0.5, 0.31]];
  KM[K.HOLLOW] = [MAT.HOLLOW, [0.6, 0.52, 0.38]];
  KM[K.DRUM] = [MAT.DRUM, [0.84, 0.18, 0.12]];
  KM[K.PLATE] = [MAT.METAL, [0.27, 0.31, 0.27]];
  KM[K.DART] = [MAT.EMIS, [0.5, 1, 1]];
  KM[K.SHOT] = [MAT.EMIS, [1, 0.85, 0.4]];
  KM[K.DECOY] = [MAT.METAL, [0.65, 0.8, 0.9]];
  KM[K.CHARGE] = [MAT.EMIS, [1, 0.45, 0.15]];
  KM[K.TAPE] = [MAT.EMIS, [1, 0.85, 0.2]];
  KM[K.MAST] = [MAT.MAST, [1, 1, 1]];
  KM[K.CONT] = [MAT.CONT, [0.18, 0.46, 0.52]];
  KM[K.GANTRY] = [MAT.METAL, [0.26, 0.29, 0.36]];
  KM[K.ROCK] = [MAT.ROCK, [0.36, 0.41, 0.49]];
  KM[K.HILL] = [MAT.ROCK, [0.42, 0.34, 0.27]]; // the mound: bare earth, darker than the snow round it so its faces read from above
  KM[K.FENCE] = [MAT.FENCE, [0.4, 0.46, 0.55]];
  KM[K.SHELL] = [MAT.EMIS, [1, 0.7, 0.25]];
  const WALK = { arm: [0.36, 0.42, 0.4], dark: [0.16, 0.17, 0.19], joint: [0.09, 0.09, 0.1], haz: [0.92, 0.7, 0.1] };
  KM[K.BOX] = [MAT.CARD, [1.0, 0.74, 0.42]];
  KM[K.HPLATE] = [MAT.HAZARD, [0.92, 0.7, 0.1]];
  KM[K.ESHOT] = [MAT.EMIS, [1, 0.4, 0.25]];
  const HAUL = { body: [0.86, 0.64, 0.12], cab: [0.16, 0.18, 0.22], track: [0.07, 0.07, 0.08], glass: [1, 0.75, 0.3] };

  function setBody(F, prevF, alpha, b, isStatic) {
    const o = b * S;
    bx = F[o];
    by = F[o + 1];
    bz = F[o + 2];
    bqw = F[o + 3];
    bqx = F[o + 4];
    bqy = F[o + 5];
    bqz = F[o + 6];
    if (prevF && alpha < 1 && !isStatic) {
      const a = alpha,
        ia = 1 - a;
      bx = prevF[o] * ia + bx * a;
      by = prevF[o + 1] * ia + by * a;
      bz = prevF[o + 2] * ia + bz * a;
      let pw = prevF[o + 3],
        px = prevF[o + 4],
        py = prevF[o + 5],
        pz = prevF[o + 6];
      if (pw * bqw + px * bqx + py * bqy + pz * bqz < 0) {
        pw = -pw;
        px = -px;
        py = -py;
        pz = -pz;
      }
      bqw = pw * ia + bqw * a;
      bqx = px * ia + bqx * a;
      bqy = py * ia + bqy * a;
      bqz = pz * ia + bqz * a;
      const l = Math.hypot(bqw, bqx, bqy, bqz) || 1;
      bqw /= l;
      bqx /= l;
      bqy /= l;
      bqz /= l;
    }
  }
  // where Rook's rifle really is, in his body's own frame: the rifle frame's hands and whether it is raised
  function gunPose(e) {
    const rb = [bx, by, bz, bqw, bqx, bqy, bqz];
    setBody(CF, CP, CA, e.gun.b, false);
    chestMove(e); // (version 152) where it is drawn, carried by his chest
    const gb = [bx, by, bz, bqw, bqx, bqy, bqz];
    [bx, by, bz, bqw, bqx, bqy, bqz] = rb;
    const qm = (aw, ax, ay, az, v) => {
      const cx = ay * v[2] - az * v[1] + aw * v[0],
        cy = az * v[0] - ax * v[2] + aw * v[1],
        cz = ax * v[1] - ay * v[0] + aw * v[2];
      return [v[0] + 2 * (ay * cz - az * cy), v[1] + 2 * (az * cx - ax * cz), v[2] + 2 * (ax * cy - ay * cx)];
    };
    const loc = (lx, ly, lz) => {
      const wv = qm(gb[3], gb[4], gb[5], gb[6], [lx, ly, lz - (GUNPR || Gm.GUNB).cz]);
      return qm(bqw, -bqx, -bqy, -bqz, [gb[0] + wv[0] - bx, gb[1] + wv[1] - by, gb[2] + wv[2] - bz]);
    };
    const G0 = (GUNPR || Gm.GUNB).grip,
      f = qm(bqw, -bqx, -bqy, -bqz, qm(gb[3], gb[4], gb[5], gb[6], [0, 0, 1]));
    return { gR: loc(G0[0][0], G0[0][1], G0[0][2]), gL: loc(G0[1][0], G0[1][1], G0[1][2]), up: f[1] > -0.35 };
  }
  let CF = null,
    CP = null,
    CA = 1;
  // ITS LOOK EACH GAME (version 59): skin, coat, shirt, trousers and hair picked from the game's seed by a hash of its own, so nothing in play changes and no draw
  // is taken from the game's stream. Drawing only: the body the physics uses is the same every game.
  const _zLook = {};
  function zLook(seed) {
    if (_zLook[seed]) return _zLook[seed];
    let h = (seed | 0) ^ 0x5bd1e995;
    const r = () => {
        h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
        h ^= h >>> 12;
        h = Math.imul(h ^ (h >>> 13), 0x297a2d39);
        return ((h ^= h >>> 15) >>> 0) / 4294967296;
      },
      pick = (a) => a[Math.floor(r() * a.length)],
      sc = (c, k) => c.map((x) => Math.min(1, x * k));
    const skin = pick([
        [0.5, 0.49, 0.4],
        [0.56, 0.55, 0.5],
        [0.4, 0.36, 0.29],
        [0.3, 0.25, 0.2],
        [0.52, 0.5, 0.36],
        [0.46, 0.47, 0.44],
      ]),
      rot = 0.9 + 0.2 * r(),
      SK = sc(skin, rot);
    const coat = pick([
      [0.31, 0.26, 0.19],
      [0.14, 0.17, 0.26],
      [0.26, 0.28, 0.18],
      [0.42, 0.13, 0.11],
      [0.3, 0.3, 0.31],
      [0.4, 0.33, 0.2],
      [0.1, 0.1, 0.11],
    ]);
    const shirt = pick([
      [0.5, 0.47, 0.4],
      [0.38, 0.42, 0.5],
      [0.48, 0.2, 0.17],
      [0.34, 0.36, 0.28],
      [0.6, 0.58, 0.52],
    ]);
    const trou = pick([
      [0.19, 0.21, 0.25],
      [0.18, 0.25, 0.38],
      [0.36, 0.32, 0.23],
      [0.1, 0.1, 0.11],
      [0.27, 0.27, 0.27],
      [0.22, 0.24, 0.16],
    ]);
    const hair = pick([
      [0.09, 0.08, 0.07],
      [0.2, 0.13, 0.08],
      [0.45, 0.44, 0.42],
      [0.52, 0.42, 0.24],
      [0.3, 0.12, 0.06],
      null,
    ]);
    const cap = pick([
      [0.36, 0.1, 0.09],
      [0.12, 0.16, 0.26],
      [0.2, 0.2, 0.2],
      [0.3, 0.26, 0.12],
    ]);
    return (_zLook[seed] = {
      hs: Math.floor(r() * 4) /* hair: 0 short, 1 nearly bald, 2 long, 3 a knitted cap */,
      cl: Math.floor(
        r() * 4,
      ) /* clothes: 0 an open coat, 1 a hooded top, 2 a yard worker's bright vest over the shirt, 3 shirt and braces */,
      ls: r() < 0.5 /* long sleeves, torn at the wrist, or torn off at the elbow */,
      SHD: sc(shirt, 0.72),
      CAP: cap,
      CAPD: sc(cap, 0.7),
      SK,
      SKD: sc(SK, 0.76),
      CT: coat,
      CTD: sc(coat, 0.72),
      SH: shirt,
      TR: trou,
      TRD: sc(trou, 0.7),
      HR: hair || sc(SK, 0.85),
    });
  }
  // TRACKS IN THE SNOW AND THE SHADE UNDER A BODY (drawn only; the game never sees them). A print is left where a foot is really set down: for a zombie, where one
  // of its real feet rests on the ground; for Rook, at each footfall of his drawn stride. A body dragging itself leaves a wider smear. Each is [x, z, cos, sin, half-length, half-width, time].
  const WALL_NEAR = 9;
  let CAMT = null; // (version 104) the camera this frame is drawn for: walls far from its middle are drawn by the course, not the brick
  let CSC = null,
    CT = 0;
  const LASTP = new Map();
  function track(key, x, z, minD, hl, hw) {
    if (!CSC || ghost) return;
    const L = LASTP.get(key);
    if (L && (x - L[0]) ** 2 + (z - L[1]) ** 2 < minD * minD) return;
    rot(0, 0, 1);
    const l = Math.hypot(T[0], T[2]);
    let cs = 1,
      sn = 0;
    if (l > 0.3) {
      cs = T[2] / l;
      sn = T[0] / l;
    } else if (L) {
      const d = Math.hypot(x - L[0], z - L[1]) || 1;
      cs = (z - L[1]) / d;
      sn = (x - L[0]) / d;
    }
    if (L) {
      L[0] = x;
      L[1] = z;
    } else LASTP.set(key, [x, z]);
    const TR = CSC.tracks || (CSC.tracks = []);
    TR.push([x, z, cs, sn, hl, hw, CT, hw > 0.1 ? 1 : 0]);
    if (TR.length > 260) TR.shift();
  }
  function blob(x, z, y, r) {
    if (!CSC || ghost) return;
    (CSC.blobs || (CSC.blobs = [])).push([x, z, r, Math.max(0.12, Math.min(1, 1.25 - y))]);
  }
  // WOUNDS THAT SHOW (drawn only): where a round really went into or came out of one of the dead, a dark wet hole is kept on that very body part, at that very spot,
  // with a run of blood below it. The spot is stored in the part's own frame, so it stays put as the part moves. The newest 6 on each part are kept.
  function wound(SC, g, p, big) {
    const F = g.w.F,
      I = g.w.I;
    let best = -1,
      bd = 0.12,
      bl = null;
    for (const e of Gm.zEnts(g))
      for (const b of e.parts || []) {
        if (!(I[b * NI + IO.FL] & FL.F_ACTIVE)) continue;
        const o = b * S,
          dx = p[0] - F[o],
          dy = p[1] - F[o + 1],
          dz = p[2] - F[o + 2];
        if (dx * dx + dy * dy + dz * dz > 0.36) continue;
        const qw = F[o + 3],
          qx = -F[o + 4],
          qy = -F[o + 5],
          qz = -F[o + 6],
          cx = qy * dz - qz * dy + qw * dx,
          cy = qz * dx - qx * dz + qw * dy,
          cz = qx * dy - qy * dx + qw * dz,
          lx = dx + 2 * (qy * cz - qz * cy),
          ly = dy + 2 * (qz * cx - qx * cz),
          lz = dz + 2 * (qx * cy - qy * cx),
          hx = F[o + O.HX],
          hy = F[o + O.HY],
          hz = F[o + O.HZ],
          d = Math.hypot(
            Math.max(Math.abs(lx) - hx, 0),
            Math.max(Math.abs(ly) - hy, 0),
            Math.max(Math.abs(lz) - hz, 0),
          );
        if (d < bd) {
          bd = d;
          best = b;
          bl = [
            Math.max(-hx, Math.min(hx, lx)) * 0.92,
            Math.max(-hy, Math.min(hy, ly)) * 0.96,
            Math.max(-hz, Math.min(hz, lz)) * 0.92,
            big ? 0.046 : 0.03,
          ];
        }
      }
    if (best < 0) return;
    const M = SC.wounds || (SC.wounds = new Map());
    let L = M.get(best);
    if (!L) M.set(best, (L = []));
    L.push(bl);
    if (L.length > 6) L.shift();
  }
  // which of a zombie's parts end in a stump: read from its real joints each time one more has torn. Part number -> list of joint places in that part's own frame.
  const STUMP = new WeakMap();
  function stumps(g, e) {
    const m = Gm.zOf ? Gm.zOf(g, e) : null;
    if (!m || !m.joints) return null;
    let n = 0;
    for (const j of m.joints) if (j.torn) n++;
    if (!n) return null;
    let c = STUMP.get(e);
    if (c && c.n === n) return c.by;
    const by = {},
      k = 0.25;
    for (const j of m.joints) {
      if (!j.torn) continue;
      const ia = m.links.indexOf(j.a),
        ib = m.links.indexOf(j.b);
      if (ia >= 0 && j.rA) (by[ia] || (by[ia] = [])).push([j.rA.x * k, j.rA.y * k, j.rA.z * k]);
      if (ib >= 0 && j.rB) (by[ib] || (by[ib] = [])).push([j.rB.x * k, j.rB.y * k, j.rB.z * k]);
    }
    STUMP.set(e, { n, by });
    return by;
  }
  let DRAWT = 0; // (version 152) the time of the picture being drawn
  // THE HILL'S SURFACE (realistic look): its height at every point from the same profile the earth is laid on (hills.js, hillProf): the level top, the slopes, and on
  // the four corner pieces where two slopes meet, the curved surface that joins them. The earth under it is flat pieces: whole faces for the slopes, metre squares on
  // the corners, each laid on that surface where it touches the middle of its square, so this drawn surface stands at most about 2 cm off the ground he walks on.
  let hillDrawnT = -1;
  function hillMesh(h) {
    const key = [h.x, h.z, h.ux, h.uz, h.H, h.top, h.back, h.run, h.half, h.side].join(',');
    if (RR._hill && RR._hill.key === key) return RR._hill.id;
    const prof = (u, v) => {
      const a = u < -h.top ? (h.H * (u + h.top + h.back)) / h.back : u < 0 ? h.H : h.H * (1 - u / h.run),
        av = Math.abs(v),
        tt = av < h.half ? 1 : 1 - (av - h.half) / h.side;
      return Math.max(0, a * tt);
    };
    const uB = -h.top - h.back,
      vS = h.half + h.side,
      st = 0.25,
      nu = Math.round((h.run - uB) / st),
      nv = Math.round((2 * vS) / st),
      pos = [],
      nrm = [],
      col = [],
      idx = [];
    // grid lines fall on every edge between faces (they are whole metres from the top edge), so each face stays flat between its lines and the creases stay sharp
    for (let i = 0; i <= nu; i++)
      for (let j = 0; j <= nv; j++) {
        const u = uB + i * st,
          v = -vS + j * st,
          y = prof(u, v),
          e = 0.01,
          gu = (prof(u + e, v) - prof(u - e, v)) / (2 * e),
          gv = (prof(u, v + e) - prof(u, v - e)) / (2 * e),
          // normal: -grad in (u, v), turned into the world's x and z
          nx = -gu * h.ux + gv * h.uz,
          nz = -gu * h.uz - gv * h.ux,
          l = Math.hypot(nx, 1, nz);
        pos.push(h.x + u * h.ux - v * h.uz, y + 0.004, h.z + u * h.uz + v * h.ux);
        nrm.push(nx / l, 1 / l, nz / l);
        col.push(1, 1, 1, MAT.ROCK);
      }
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const k = i * (nv + 1) + j;
        idx.push(k, k + 1, k + nv + 2, k, k + nv + 2, k + nv + 1);
      }
    const id = RR.addMesh(new Float32Array(pos), new Float32Array(nrm), new Float32Array(col), new Uint32Array(idx));
    RR._hill = { key, id };
    return id;
  }
  function drawBody(g, w, b, t, opt) {
    DRAWT = t;
    const F = w.F,
      I = w.I,
      o = b * S,
      kind = I[b * NI + IO.KD],
      s = g.s;
    const e = s.ents[I[b * NI + IO.OW]];
    if (opt && opt.hideZ && e && e.t === 'zdead' && (opt.hideZ.has ? opt.hideZ.has(e.id) : true)) return; // out of his sight: not drawn (each zombie on its own)
    tint = 1;
    tr = tg = tb = 1;
    const hx = F[o + O.HX],
      hy = F[o + O.HY],
      hz = F[o + O.HZ];
    if (e && e.rig) {
      // jointed figure: every part drawn is a real body
      const role = e.rig.p.indexOf(b);
      if (kind !== K.PLATE) {
        tint = e.st === ST.DOWN ? 0.6 : 1;
        if (e.sick >= 0) {
          tr = 0.8;
          tg = 1.05;
          tb = 0.75;
        }
        if (e.st === ST.DORMANT) {
          tr = 0.8;
          tg = 0.95;
          tb = 1.15;
        }
      }
      if (
        kind !== K.PLATE ||
        (e.plates &&
          e.plates.indexOf(b) >= 0 &&
          w.jointedTo &&
          e.pl.some((P) => P[0] === b && w.jointedTo(P[1] < 0 ? e.b : e.rig.p[P[1]], b)))
      ) {
        rigPart(e, b, role, kind, Math.hypot(F[e.b * S + O.VX], F[e.b * S + O.VZ]), t, hx, hy, hz);
        return;
      }
    }
    if (kind === K.GUN) {
      if (e && e.gun && e.gun.b === b) chestMove(e); // (version 152) drawn where his chest carries it
      fr(0, 0, -(GUNPR || Gm.GUNB).cz, 0);
      if (GUNID === 'ar') assaultRifle();
      else if (GUNID === 'p45') pistol45();
      else longRifle();
      return;
    } // Rook's rifle, a body of its own
    if (kind === K.OP || kind === K.GUARD || kind === K.DEAD || kind === K.PRISONER) {
      let style =
        kind === K.OP
          ? 'op'
          : kind === K.DEAD
            ? 'dead'
            : kind === K.PRISONER
              ? 'varga'
              : e && e.t === 'heavy'
                ? 'heavy'
                : 'guard';
      const sp = Math.hypot(F[o + O.VX], F[o + O.VZ]);
      const still = e && (e.st === ST.STUN || e.st === ST.DOWN);
      rot(0, 0, 1);
      const vf = F[o + O.VX] * T[0] + F[o + O.VZ] * T[2],
        sideK = sp > 0.1 ? Math.max(0.35, Math.abs(vf) / sp) : 1; // walking sideways the stride shortens to a shuffle; walking backward it runs backward
      const seated = kind === K.OP && e && g && g.s.drive && e === Gm.op(g); // (version 106) at the wheel of the jeep: he sits, and his legs keep still whatever it does
      const boardK = kind === K.OP && e && g && g.s.board && e === Gm.op(g) ? e.sitK || 0 : -1; // (version 146) getting in or out: how far he has sat down (jeep.js boardStep)
      const amp = still || seated || boardK > 0.01 ? 0 : Math.min(1, sp / 2.2) * sideK;
      let P = GAIT.get(b);
      if (!P) {
        P = { ph: b * 1.7, t };
        GAIT.set(b, P);
      }
      const gdt = Math.min(0.1, Math.max(0, (t - P.t) / 1000));
      P.t = t;
      const sL = Math.min(2.8, Math.max(1.0, 0.65 + 0.48 * sp));
      P.ph += (((vf < -0.05 ? -1 : 1) * sp * gdt) / sL) * 2 * Math.PI;
      if (sp < 0.5 && gdt > 0) {
        const nr = Math.round(P.ph / Math.PI) * Math.PI,
          dd = nr - P.ph;
        P.ph += Math.max(-4 * gdt, Math.min(4 * gdt, dd));
      }
      /* slowing to a stop, the stride finishes with the feet together */ if (gdt > 0) {
        const af = (vf - (P.vf || 0)) / gdt;
        P.vf = vf;
        P.af = (P.af || 0) * 0.85 + af * 0.15;
      } // the stride follows the ground covered: one cycle per stride, 1.25 m walking, 2.3 m running (a person's), so the feet do not slide
      const pose = {
        sp,
        sL,
        vw: [F[o + O.VX], F[o + O.VZ]],
        trans:
          kind === K.OP && e && e.stDur > 0 && g && (g.s.steps | 0) - (e.stT0 | 0) < e.stDur
            ? { from: e.stFrom | 0, k: ((g.s.steps | 0) - (e.stT0 | 0)) / e.stDur }
            : null,
        aim: (e && e.st === ST.ALERT) || (kind === K.OP && opt && opt.opAim && e === Gm.op(g)),
        stance: kind === K.OP && e ? e.stance | 0 : 0,
        bound: e && e.st === ST.BOUND,
        dormant: e && e.st === ST.DORMANT,
        off: e && e.st === ST.DOWN,
      };
      if (kind === K.OP) pose.leanA = Math.max(-0.22, Math.min(0.3, (P.af || 0) * 0.06)); // leaning into a start, back against a stop
      if (seated) {
        pose.sit = 1;
        pose.belt = !!g.s.drive.belt;
        pose.leanA = 0;
      }
      if (boardK > 0.01) {
        pose.sit = boardK;
        pose.leanA = 0;
      }
      if (kind === K.OP && e && e.gun && Gm.gunOk(g, e)) pose.gun = gunPose(e);
      if (kind === K.OP && e && e.cls === 'sniper' && !ghost && !seated && !(boardK > 0.01) && !pose.off && G.gait) {
        // (gait) HIS FEET SET ON THE GROUND (gait.js): told each frame where his body is, which way it faces, how fast it goes and how low he is, in the
        // game's own time (so a pause holds the legs still and slow time slows them). Lying flat keeps the old drawing.
        const tr = pose.trans,
          from = tr ? tr.from : pose.stance,
          to = pose.stance;
        if (from !== 2 && to !== 2) {
          const kk = tr ? Math.max(0, Math.min(1, tr.k)) : 1;
          // (version 150) GOING DOWN INTO A CROUCH AND UP AGAIN, as a person does it. Down: the hips go back first, then sink, the chest tipping forward over
          // the knees to keep the weight over the feet. Up: the chest goes forward over the feet first, then the legs push, and the hips come forward last.
          // Before, the whole figure was one even blend from one pose to the other. The time it takes is still the game's (0.3 s down, 0.4 s up).
          const s5 = (q) => q * q * q * (q * (q * 6 - 15) + 10),
            span = (a, z) => s5(Math.max(0, Math.min(1, (kk - a) / (z - a))));
          let c = from === 1 && to === 1 ? 1 : to === 1 ? 1 : 0,
            hb = c,
            lx = 0;
          if (tr && from !== to) {
            if (to === 1) {
              hb = span(0, 0.55);
              c = span(0.1, 1);
              lx = 0.2 * Math.sin(Math.PI * kk);
            } else {
              c = 1 - span(0.2, 1);
              hb = 1 - span(0.45, 1);
              lx = 0.3 * Math.sin(Math.PI * Math.min(1, kk / 0.75));
            }
          }
          let S0 = GSTATE.get(b);
          if (!S0) GSTATE.set(b, (S0 = G.gait.make()));
          rot(0, 0, 1);
          const yaw = Math.atan2(T[0], T[2]),
            gy0 = by - hy,
            h0 = Gm.hillY ? Gm.hillY(g, bx, bz) : 0,
            gp = G.gait.update(S0, {
              t: ((g.s.steps | 0) - 1 + (CA == null ? 1 : CA)) / 60,
              x: bx,
              z: bz,
              y: gy0,
              yaw,
              vx: F[o + O.VX],
              vz: F[o + O.VZ],
              c,
              aim: pose.gun ? (pose.gun.up ? 1 : 0) : pose.aim ? 1 : 0,
              gy: (x, z) => gy0 + (Gm.hillY ? Gm.hillY(g, x, z) - h0 : 0),
              hipZ: -0.12 * hb,
            });
          gp.c = c;
          gp.hb = hb;
          gp.sway0 = gp.sway;
          gp.rise = lx; // the extra forward tip of the chest while going down or coming up
          pose.gp = gp;
          gp.at = DRAWT;
        }
      }
      if (e && e.st === ST.DOWN) tint = 0.6;
      if (e && e.sick >= 0 && kind !== K.OP) {
        tr = 0.8;
        tg = 1.05;
        tb = 0.75;
      }
      if (pose.dormant) {
        tr = 0.8;
        tg = 0.95;
        tb = 1.15;
      }
      SNIPER = kind === K.OP && !!e && e.cls === 'sniper';
      if (kind === K.OP && !ghost && !seated) {
        blob(bx, bz, pose.stance === 2 ? 0.9 : 0.55, pose.stance === 2 ? 0.55 : 0.36);
        if (pose.stance === 2) {
          if (sp > 0.15) track(b, bx, bz, 0.22, 0.3, 0.24);
        } else if (pose.gp) {
          for (const ev of pose.gp.ev) track(b * 4 + (ev.sd > 0 ? 1 : 0), ev.x, ev.z, 0.05, 0.14, 0.055); // (gait) a print where each boot came down
        } else {
          const n = Math.floor((P.ph - HPI) / Math.PI);
          if (P.n !== undefined && n !== P.n && sp > 0.3) {
            const sd = (n & 1 ? -1 : 1) * 0.1;
            rot(sd, 0, 0.18);
            track(b * 4 + (n & 1), bx + T[0], bz + T[2], 0.05, 0.14, 0.055);
          }
          P.n = n;
        }
      }
      const bank = pose.gp ? pose.gp.bank : 0,
        ch = pose.gp && pose.gp.chest ? pose.gp.chest : null;
      if (ch && (ch[0] || ch[1] || bank)) {
        // (version 152) the whole figure turned with the chest (its twist against the hips, and its tip over the foot that carries him) as well as
        // tipped into a curve. The legs are drawn from where the feet stand, so they stay; the rifle is drawn turned the same way (chestMove).
        const sw = bqw,
          sx = bqx,
          sy = bqy,
          sz = bqz,
          q = chestQ(bqw, bqx, bqy, bqz, ch[0], ch[1] + bank);
        bqw = q[0];
        bqx = q[1];
        bqy = q[2];
        bqz = q[3];
        if (pose.gun) pose.gun = gunPose(e);
        figure(style, hy, amp, kind === K.OP ? P.ph : t * 0.013 + b * 1.7, pose);
        bqw = sw;
        bqx = sx;
        bqy = sy;
        bqz = sz;
      } else if (bank) {
        // (version 150) LEANING INTO A CURVE: the whole figure tipped toward the inside of the turn about the way he goes, as a person leans to make the
        // ground push them round. His feet stay where they stand (they are drawn from the ground), and his hands go to the rifle where it really is
        const sw = bqw,
          sx = bqx,
          sy = bqy,
          sz = bqz,
          q = quatMul(sw, sx, sy, sz, Math.cos(bank / 2), 0, 0, Math.sin(bank / 2));
        bqw = q[0];
        bqx = q[1];
        bqy = q[2];
        bqz = q[3];
        if (pose.gun) pose.gun = gunPose(e);
        figure(style, hy, amp, kind === K.OP ? P.ph : t * 0.013 + b * 1.7, pose);
        bqw = sw;
        bqx = sx;
        bqy = sy;
        bqz = sz;
      } else figure(style, hy, amp, kind === K.OP ? P.ph : t * 0.013 + b * 1.7, pose);
      SNIPER = false;
      return;
    }
    if (kind === K.MECH || kind === K.MLINK || kind === K.MFOOT) {
      // the Walker: every part drawn is one of its real links
      const i = e ? e.parts.indexOf(b) : -1,
        dead = e && e.st === ST.DOWN,
        hot = e && e.st === ST.ALERT;
      tint = dead ? 0.45 : 1;
      if (e && e.t === 'zdead') {
        // the yard's dead, drawn as a dead person on the real links of coldsnap's machine; every piece sits inside its own link's box, so what is seen is what is struck
        const LKS = ((g.s.seed | 0) + Math.imul(e.id + 1, 0x9e3779b1)) | 0,
          LK = zLook(LKS),
          /* each zombie its own look */ li2 = i > 6 && i < 13 ? i - 6 : i,
          left = i >= 1 && i <= 6,
          SK = LK.SK,
          SKD = LK.SKD,
          LV = [0.36, 0.27, 0.34],
          VN = [0.27, 0.3, 0.38],
          BR = [0.12, 0.22, 0.04],
          BRF = [0.3, 0.5, 0.08],
          SH = LK.SH,
          CT = LK.CT,
          CTD = LK.CTD,
          TR = LK.TR,
          TRD = LK.TRD,
          BN = [0.72, 0.68, 0.58],
          HR = LK.HR,
          PK = [0.24, 0.27, 0.2],
          DK = [0.04, 0.03, 0.03],
          TH = [0.62, 0.57, 0.42];
        // WHAT IT WEARS (drawn only, picked with its look): BC the body's outer layer, AC its sleeves
        const cl = LK.cl | 0,
          VEST = [0.86, 0.42, 0.06],
          BC = cl === 2 ? VEST : cl === 3 ? SH : CT,
          BCD = cl === 2 ? [0.62, 0.3, 0.05] : cl === 3 ? LK.SHD : CTD,
          AC = cl >= 2 ? SH : CT,
          ACD = cl >= 2 ? LK.SHD : CTD;
        tint = dead ? 0.6 : 1;
        if (!ghost) {
          // STUMPS (drawn only): where one of its joints has really torn, both ends show raw flesh with the bone standing out, at the joint's own place on each part
          const SM = stumps(g, e);
          if (SM && SM[i])
            for (const q of SM[i]) {
              const rr = Math.min(hx, hz) * 0.95,
                ax = Math.max(-hx, Math.min(hx, q[0])),
                ay = Math.max(-hy, Math.min(hy, q[1])),
                az = Math.max(-hz, Math.min(hz, q[2]));
              part(ax, ay, az, rr * 0.92, rr * 0.5, rr * 0.92, ELL, [0.16, 0.03, 0.025], MAT.GEAR);
              part(
                ax,
                ay + Math.sign(ay || 1) * rr * 0.3,
                az,
                rr * 0.6,
                rr * 0.35,
                rr * 0.6,
                ELL,
                [0.07, 0.14, 0.02],
                MAT.GEAR,
              );
              part(ax, ay + Math.sign(ay || 1) * rr * 0.55, az, rr * 0.3, rr * 0.5, rr * 0.3, 3, BN, MAT.SKIN);
            }
          const WL = CSC && CSC.wounds && CSC.wounds.get(b);
          if (WL)
            for (const q of WL) {
              part(
                q[0] * 0.88,
                q[1],
                q[2] * 0.88,
                q[3] * 1.5,
                q[3] * 1.5,
                q[3] * 1.5,
                ELL,
                [0.12, 0.25, 0.04],
                MAT.GEAR,
              );
              part(q[0], q[1], q[2], q[3] * 0.75, q[3] * 0.75, q[3] * 0.75, ELL, [0.03, 0.06, 0.02], MAT.GEAR);
              part(
                q[0] * 0.9,
                q[1] - q[3] * 1.5,
                q[2] * 0.9,
                q[3] * 0.55,
                q[3] * 1.6,
                q[3] * 0.55,
                ELL,
                [0.1, 0.21, 0.03],
                MAT.GEAR,
              );
            }
          if (i === 6 || i === 12) {
            if (by < hy + 0.09 && CP && (CF[o] - CP[o]) ** 2 + (CF[o + 2] - CP[o + 2]) ** 2 < 0.00002)
              track(b, bx, bz, 0.22, 0.135, 0.055);
          } else if (i === 0 || i === 13) {
            blob(bx, bz, by - hy * 0.5, i === 0 ? 0.3 : 0.34);
            if (i === 13 && by < 0.42) track(b, bx, bz, 0.3, 0.3, 0.2);
          }
        }
        if (REAL()) {
          if (i !== 23 && i !== 17 && i !== 18) meshPart(G.models.zombie(RR, i, LK, LKS >>> 0, hx, hy, hz), 0, 0, 0, 0);
          return;
        }
        if (i === 0) {
          // hips: trousers, a belt with its buckle, the shirt tail hanging out behind, a dark stain
          part(0, -hy * 0.05, 0, hx * 0.92, hy * 0.95, hz * 0.88, SOFT, TR, MAT.CLOTH);
          part(0, hy * 0.72, 0, hx * 0.96, hy * 0.14, hz * 0.92, SOFT, [0.11, 0.09, 0.07], MAT.GEAR);
          part(0, hy * 0.72, hz * 0.93, hx * 0.14, hy * 0.11, hz * 0.04, BOXS, [0.45, 0.42, 0.35], MAT.GEAR);
          part(0, hy * 0.35, -hz * 0.9, hx * 0.8, hy * 0.35, hz * 0.06, SOFT, SH, MAT.CLOTH);
          part(0, -hy * 0.1, hz * 0.88, hx * 0.06, hy * 0.6, hz * 0.04, BOXS, TRD, MAT.CLOTH);
          part(hx * 0.35, -hy * 0.15, hz * 0.89, hx * 0.3, hy * 0.45, 0.01, ELL, BR, MAT.SKIN);
        } else if (i >= 1 && i <= 12) {
          if (li2 === 1 || li2 === 2)
            part(0, 0, 0, hx * 0.9, hy, hz * 0.9, ELL, TR, MAT.CLOTH); // hip joint, in the trousers
          else if (li2 === 3) {
            part(0, 0, 0, hx * 0.82, hy, hz * 0.86, 3.2, TR, MAT.CLOTH);
            part(0, -hy * 0.86, hz * 0.2, hx * 0.72, hy * 0.13, hz * 0.7, ELL, TRD, MAT.CLOTH);
            part(hx * 0.5, hy * 0.1, 0, hx * 0.05, hy * 0.8, hz * 0.6, BOXS, TRD, MAT.CLOTH);
            if (left) {
              part(hx * 0.2, -hy * 0.35, hz * 0.84, hx * 0.42, hy * 0.3, 0.012, ELL, SKD, MAT.SKIN);
              part(hx * 0.25, -hy * 0.42, hz * 0.85, hx * 0.2, hy * 0.12, 0.012, ELL, BR, MAT.SKIN);
            }
          } // thigh: trouser seam, a knee; a tear on the left showing a bite
          else if (li2 === 4) {
            if (left) {
              part(0, -hy * 0.05, 0, hx * 0.6, hy * 0.95, hz * 0.62, 3.3, SK, MAT.SKIN);
              part(0, hy * 0.2, -hz * 0.25, hx * 0.62, hy * 0.45, hz * 0.45, 3.3, SK, MAT.SKIN);
              part(0, hy * 0.8, 0, hx * 0.84, hy * 0.2, hz * 0.84, SOFT, TRD, MAT.CLOTH);
              part(0, -hy * 0.1, hz * 0.6, hx * 0.32, hy * 0.25, 0.012, ELL, BR, MAT.SKIN);
              part(-hx * 0.2, -hy * 0.45, hz * 0.55, hx * 0.15, hy * 0.35, 0.01, ELL, LV, MAT.SKIN);
              part(hx * 0.15, -hy * 0.15, hz * 0.64, hx * 0.08, hy * 0.1, 0.01, ELL, BN, MAT.SKIN);
            } else {
              part(0, 0, 0, hx * 0.78, hy, hz * 0.78, 3.25, TR, MAT.CLOTH);
              part(0, -hy * 0.85, 0, hx * 0.84, hy * 0.15, hz * 0.84, SOFT, TRD, MAT.CLOTH);
            }
          } // shins: the left trouser leg torn away, bare and bitten to the bone; the right in its trouser, hem frayed
          else if (li2 === 5)
            part(0, 0, 0, hx * 0.7, hy, hz * 0.7, ELL, left ? SKD : [0.08, 0.07, 0.06], left ? MAT.SKIN : MAT.GEAR); // ankle
          else {
            if (left) {
              part(0, -hy * 0.25, -hz * 0.1, hx * 0.75, hy * 0.7, hz * 0.85, SOFT, SKD, MAT.SKIN);
              for (let t = 0; t < 4; t++)
                part(
                  hx * (-0.5 + t * 0.33),
                  -hy * 0.6,
                  hz * 0.85,
                  hx * 0.13,
                  hy * 0.25,
                  hz * 0.12,
                  ELL,
                  t === 1 ? LV : SKD,
                  MAT.SKIN,
                );
              part(0, -hy * 0.2, hz * 0.2, hx * 0.5, hy * 0.5, 0.01, ELL, LV, MAT.SKIN);
            } else {
              part(0, -hy * 0.15, hz * 0.03, hx * 0.95, hy * 0.85, hz * 0.97, SOFT, [0.08, 0.07, 0.06], MAT.GEAR);
              part(0, -hy * 0.84, hz * 0.02, hx * 0.98, hy * 0.16, hz * 0.99, SOFT, [0.03, 0.03, 0.03], MAT.GEAR);
              for (let t = 0; t < 3; t++)
                part(
                  0,
                  hy * 0.62,
                  hz * (0.05 + t * 0.18),
                  hx * 0.6,
                  hy * 0.05,
                  hz * 0.03,
                  BOXS,
                  [0.3, 0.27, 0.22],
                  MAT.CLOTH,
                );
            }
          } // feet: the left bare with its toes and dark pooled blood, the right in a laced shoe
        } else if (i === 13) {
          // torso: a stained shirt under an open coat, a bite torn into the shoulder, ribs showing through, the neck
          part(0, -hy * 0.05, hz * 0.05, hx * 0.86, hy * 0.92, hz * 0.85, SOFT, SH, MAT.CLOTH);
          for (const sd of [-1, 1]) {
            part(sd * hx * 0.7, 0, hz * 0.05, hx * 0.28, hy * 0.98, hz * 0.94, SOFT, sd < 0 ? BC : BCD, MAT.CLOTH);
            if (cl < 2)
              part(sd * hx * 0.42, hy * 0.2, hz * 0.95, hx * 0.06, hy * 0.75, hz * 0.03, BOXS, BCD, MAT.CLOTH);
            else if (cl === 3) {
              part(
                sd * hx * 0.45,
                hy * 0.1,
                hz * 0.93,
                hx * 0.07,
                hy * 0.85,
                hz * 0.03,
                BOXS,
                [0.13, 0.1, 0.08],
                MAT.GEAR,
              ); // braces, front and back
              part(
                sd * hx * 0.45,
                hy * 0.1,
                -hz * 0.97,
                hx * 0.07,
                hy * 0.85,
                hz * 0.03,
                BOXS,
                [0.13, 0.1, 0.08],
                MAT.GEAR,
              );
            } else
              for (const fb of [-1, 1])
                part(
                  sd * hx * 0.7,
                  hy * 0.25,
                  fb * hz * 0.98 + (fb > 0 ? hz * 0.03 : 0),
                  hx * 0.09,
                  hy * 0.7,
                  hz * 0.03,
                  BOXS,
                  [0.8, 0.8, 0.72],
                  MAT.GEAR,
                ); // the vest's pale bands
          }
          part(0, 0, -hz * 0.35, hx * 0.97, hy * 0.98, hz * 0.62, SOFT, BC, MAT.CLOTH);
          if (cl !== 3) part(0, hy * 0.82, -hz * 0.15, hx * 0.62, hy * 0.18, hz * 0.62, SOFT, BCD, MAT.CLOTH);
          if (cl === 2)
            part(0, -hy * 0.45, -hz * 0.98, hx * 0.9, hy * 0.09, hz * 0.03, BOXS, [0.8, 0.8, 0.72], MAT.GEAR); // a band across the back
          if (cl === 1) {
            part(0, hy * 0.78, -hz * 0.75, hx * 0.6, hy * 0.3, hz * 0.5, ELL, CTD, MAT.CLOTH); // the hood, down on its back
            part(0, -hy * 0.5, hz * 0.9, hx * 0.5, hy * 0.2, hz * 0.06, SOFT, CTD, MAT.CLOTH); // front pocket
            for (const sd of [-1, 1])
              part(
                sd * hx * 0.14,
                hy * 0.45,
                hz * 0.95,
                hx * 0.02,
                hy * 0.3,
                hz * 0.02,
                BOXS,
                [0.7, 0.68, 0.6],
                MAT.CLOTH,
              ); // hood cords
          }
          part(hx * 0.15, hy * 0.1, hz * 0.9, hx * 0.16, hy * 0.6, hz * 0.04, ELL, SKD, MAT.SKIN);
          for (let r = 0; r < 3; r++)
            part(hx * 0.15, hy * (0.42 - r * 0.25), hz * 0.93, hx * 0.13, hy * 0.035, hz * 0.03, ELL, BN, MAT.SKIN);
          part(-hx * 0.25, -hy * 0.55, hz * 0.9, hx * 0.15, hy * 0.25, hz * 0.03, BOXS, [0.33, 0.3, 0.22], MAT.CLOTH);
          part(-hx * 0.12, -hy * 0.3, hz * 0.91, hx * 0.1, hy * 0.6, hz * 0.03, ELL, BR, MAT.SKIN);
          part(-hx * 0.02, hy * 0.55, hz * 0.9, hx * 0.14, hy * 0.3, hz * 0.04, ELL, BRF, MAT.SKIN);
          part(hx * 0.62, hy * 0.62, hz * 0.3, hx * 0.24, hy * 0.3, hz * 0.4, ELL, BR, MAT.SKIN);
          part(hx * 0.62, hy * 0.66, hz * 0.35, hx * 0.14, hy * 0.18, hz * 0.3, ELL, BRF, MAT.SKIN);
          part(0, hy * 0.86, hz * 0.12, hx * 0.2, hy * 0.14, hz * 0.2, 3, SK, MAT.SKIN);
          part(hx * 0.1, hy * 0.86, hz * 0.3, hx * 0.04, hy * 0.12, hz * 0.03, ELL, VN, MAT.SKIN);
        } else if ((i === 14 || i === 15) && e.parts.length > 19) {
          const cs = i === 14 ? AC : ACD;
          part(0, hy * 0.8, 0, hx, hy * 0.2, hz * 0.96, ELL, cs, MAT.CLOTH);
          part(0, 0, 0, hx * 0.95, hy * 0.95, hz * 0.9, 3.15, cs, MAT.CLOTH);
          part(0, -hy * 0.85, 0, hx * 0.98, hy * 0.14, hz * 0.94, SOFT, ACD, MAT.CLOTH);
          if (i === 15) part(0, -hy * 0.2, hz * 0.9, hx * 0.42, hy * 0.3, hz * 0.04, ELL, BR, MAT.CLOTH);
        } // upper arm: a coat sleeve torn off at the elbow
        else if (i === 19 || i === 20) {
          // forearm: grey skin with dark veins from the elbow to an open hand, fingers curled
          part(0, hy * 0.82, 0, hx * 0.82, hy * 0.18, hz * 0.82, ELL, SKD, MAT.SKIN);
          part(0, hy * 0.05, 0, hx * 0.78, hy * 0.72, hz * 0.76, 3.3, SK, MAT.SKIN);
          part(0, hy * 0.05, hz * 0.74, hx * 0.14, hy * 0.55, hz * 0.04, ELL, VN, MAT.SKIN);
          part(hx * 0.7, -hy * 0.15, 0, hx * 0.1, hy * 0.35, hz * 0.4, ELL, LV, MAT.SKIN);
          part(0, -hy * 0.78, hz * 0.05, hx * 0.62, hy * 0.12, hz * 0.88, SOFT, SKD, MAT.SKIN);
          for (let f = 0; f < 4; f++)
            part(
              -hx * 0.1,
              -hy * 0.94,
              hz * (-0.6 + f * 0.38),
              hx * 0.36,
              hy * 0.06,
              hz * 0.14,
              3,
              f === 3 ? LV : SKD,
              MAT.SKIN,
              0.3,
            );
          part(hx * 0.55, -hy * 0.8, hz * 0.62, hx * 0.3, hy * 0.08, hz * 0.14, 3, SKD, MAT.SKIN);
          if (i === 20) part(0, hy * 0.3, hz * 0.76, hx * 0.42, hy * 0.25, hz * 0.04, ELL, BR, MAT.SKIN);
          if (LK.ls) {
            // a long sleeve: down to a ragged cuff on one arm, torn half away on the other
            const sl = i === 19 ? 0.62 : 0.34;
            part(0, hy * (1 - sl), 0, hx * 0.9, hy * sl, hz * 0.88, 3.25, i === 19 ? AC : ACD, MAT.CLOTH);
            part(0, hy * (1 - 2 * sl), 0, hx * 0.95, hy * 0.07, hz * 0.92, SOFT, ACD, MAT.CLOTH);
          }
        } else if (i === 14 || i === 15) {
          // arms: a coat sleeve torn off at the elbow, then grey skin with dark veins; the hand hangs open, fingers curled
          const cs = i === 14 ? CT : CTD;
          part(0, hy * 0.86, 0, hx, hy * 0.14, hz * 0.96, ELL, cs, MAT.CLOTH);
          part(0, hy * 0.5, 0, hx * 0.95, hy * 0.42, hz * 0.9, 3.15, cs, MAT.CLOTH);
          part(0, hy * 0.08, 0, hx * 0.98, hy * 0.06, hz * 0.94, SOFT, CTD, MAT.CLOTH);
          part(0, -hy * 0.38, 0, hx * 0.7, hy * 0.42, hz * 0.68, 3.3, SK, MAT.SKIN);
          part(0, -hy * 0.4, hz * 0.66, hx * 0.12, hy * 0.32, hz * 0.03, ELL, VN, MAT.SKIN);
          part(hx * 0.6, -hy * 0.55, 0, hx * 0.1, hy * 0.22, hz * 0.4, ELL, LV, MAT.SKIN);
          part(0, -hy * 0.85, hz * 0.05, hx * 0.62, hy * 0.07, hz * 0.85, SOFT, SKD, MAT.SKIN);
          for (let f = 0; f < 4; f++)
            part(
              -hx * 0.1,
              -hy * 0.95,
              hz * (-0.6 + f * 0.38),
              hx * 0.36,
              hy * 0.05,
              hz * 0.14,
              3,
              f === 3 ? LV : SKD,
              MAT.SKIN,
              0.3,
            );
          part(hx * 0.55, -hy * 0.86, hz * 0.62, hx * 0.3, hy * 0.06, hz * 0.14, 3, SKD, MAT.SKIN);
          if (i === 15) part(0, -hy * 0.25, hz * 0.68, hx * 0.42, hy * 0.18, hz * 0.03, ELL, BR, MAT.SKIN);
        } else if (i === 23) {
          /* the waist's bend: hidden inside the coat at the hips */
        } else if (i === 21 || i === 22)
          part(0, 0, 0, hx * 0.95, hy * 0.95, hz * 0.95, ELL, i === 21 ? AC : ACD, MAT.CLOTH); // the shoulder's second joint: a round shoulder in the coat
        else if (i === 16) {
          // head: a grey skull under thin skin, milky eyes in dark sockets, the jaw hanging open on broken teeth, patchy hair, blood down the chin
          part(0, hy * 0.18, -hz * 0.05, hx * 0.9, hy * 0.8, hz * 0.9, ELL, SK, MAT.SKIN);
          part(0, -hy * 0.3, hz * 0.12, hx * 0.68, hy * 0.45, hz * 0.75, SOFT, SK, MAT.SKIN);
          part(0, hy * 0.1, hz * 0.8, hx * 0.72, hy * 0.08, hz * 0.14, SOFT, SKD, MAT.SKIN);
          for (const sd of [-1, 1]) {
            part(sd * hx * 0.33, -hy * 0.02, hz * 0.8, hx * 0.2, hy * 0.11, hz * 0.1, ELL, DK, MAT.GEAR);
            part(
              sd * hx * 0.33,
              -hy * 0.03,
              hz * 0.88,
              hx * 0.08,
              hy * 0.05,
              hz * 0.03,
              ELL,
              [0.7, 0.72, 0.64],
              MAT.SKIN,
            );
            part(sd * hx * 0.5, -hy * 0.18, hz * 0.6, hx * 0.18, hy * 0.1, hz * 0.25, ELL, SKD, MAT.SKIN);
            part(sd * hx * 0.9, -hy * 0.02, -hz * 0.05, hx * 0.07, hy * 0.18, hz * 0.13, ELL, SKD, MAT.SKIN);
          }
          part(0, -hy * 0.16, hz * 0.9, hx * 0.1, hy * 0.13, hz * 0.09, SOFT, SKD, MAT.SKIN);
          part(0, -hy * 0.55, hz * 0.78, hx * 0.3, hy * 0.15, hz * 0.14, ELL, [0.08, 0.02, 0.02], MAT.GEAR);
          part(0, -hy * 0.44, hz * 0.85, hx * 0.25, hy * 0.04, hz * 0.05, BOXS, TH, MAT.SKIN);
          part(0, -hy * 0.7, hz * 0.6, hx * 0.5, hy * 0.14, hz * 0.42, SOFT, SK, MAT.SKIN, 0.35);
          part(0, -hy * 0.63, hz * 0.8, hx * 0.22, hy * 0.035, hz * 0.04, BOXS, TH, MAT.SKIN, 0.35);
          part(hx * 0.12, -hy * 0.86, hz * 0.72, hx * 0.16, hy * 0.12, hz * 0.03, ELL, BR, MAT.SKIN);
          part(-hx * 0.62, hy * 0.3, hz * 0.45, hx * 0.2, hy * 0.2, hz * 0.2, ELL, LV, MAT.SKIN); // a livid bruise on the temple
          if (LK.hs === 3) {
            // a knitted cap pulled down, its turned-up band
            part(0, hy * 0.5, -hz * 0.06, hx * 0.97, hy * 0.52, hz * 0.97, ELL, LK.CAP, MAT.CLOTH);
            part(0, hy * 0.3, -hz * 0.05, hx * 0.99, hy * 0.12, hz * 0.99, 3, LK.CAPD, MAT.CLOTH);
          } else if (LK.hs === 2) {
            // long lank hair down the back and sides
            part(0, hy * 0.45, -hz * 0.2, hx * 0.94, hy * 0.56, hz * 0.84, ELL, HR, MAT.CLOTH);
            part(0, -hy * 0.2, -hz * 0.62, hx * 0.8, hy * 0.75, hz * 0.36, SOFT, HR, MAT.CLOTH);
            for (const sd of [-1, 1])
              part(sd * hx * 0.8, -hy * 0.1, -hz * 0.1, hx * 0.18, hy * 0.6, hz * 0.4, ELL, HR, MAT.CLOTH);
          } else if (LK.hs === 1) {
            // nearly bald: thin tufts over the ears and at the back
            for (const sd of [-1, 1])
              part(sd * hx * 0.8, hy * 0.2, -hz * 0.25, hx * 0.2, hy * 0.26, hz * 0.5, ELL, HR, MAT.CLOTH);
            part(0, hy * 0.15, -hz * 0.72, hx * 0.7, hy * 0.3, hz * 0.26, ELL, HR, MAT.CLOTH);
          } else {
            // short matted hair, back from the brow
            part(0, hy * 0.46, -hz * 0.2, hx * 0.93, hy * 0.56, hz * 0.82, ELL, HR, MAT.CLOTH);
            part(hx * 0.3, hy * 0.8, hz * 0.2, hx * 0.4, hy * 0.2, hz * 0.4, ELL, HR, MAT.CLOTH);
          }
        } else {
          part(0, 0, 0, hx * 0.97, hy * 0.96, hz * 0.97, ELL, BCD, MAT.CLOTH);
          part(0, -hy * 0.2, -hz * 0.2, hx * 0.8, hy * 0.7, hz * 0.8, SOFT, BC, MAT.CLOTH);
        } // the two tanks on its back: rounded into the back of the coat, so they read as hunched shoulders and not as armour
        return;
      }
      const A = WALK.arm,
        Dk = WALK.dark,
        Jn = WALK.joint,
        li = i > 6 && i < 13 ? i - 6 : i;
      if (i === 0) {
        part(0, 0, 0, hx, hy, hz, 2, Dk, MAT.METAL);
        part(0, 0.02, hz + 0.01, hx * 0.8, hy * 0.5, 0.02, 0, WALK.haz, MAT.HAZARD);
        part(0, -hy - 0.05, 0, hx * 0.5, 0.06, hz * 0.6, 0, Jn, MAT.METAL);
      } else if (i >= 1 && i <= 12) {
        if (li === 1 || li === 2 || li === 5) part(0, 0, 0, hx * 1.15, hx * 1.15, hx * 1.15, 1, Jn, MAT.METAL);
        else if (li === 3) {
          part(0, 0, 0, hx * 0.8, hy, hz * 0.8, 3, Dk, MAT.METAL);
          part(0, 0.04, 0.05, hx, hy * 0.72, hz, 2, A, MAT.METAL);
          part(0, -hy, 0, hx * 0.9, 0.09, hx * 0.9, 1, Jn, MAT.METAL);
        } else if (li === 4) {
          part(0, 0, 0, hx * 0.75, hy, hz * 0.75, 3, Dk, MAT.METAL);
          part(0, -0.05, 0.05, hx, hy * 0.6, hz, 2, A, MAT.METAL);
        } else {
          part(0, 0, 0, hx, hy, hz, 2, Dk, MAT.METAL);
          part(0, 0.03, hz * 0.45, hx * 0.8, hy * 0.9, hz * 0.5, 2, A, MAT.METAL);
        }
      } else if (i === 13) {
        part(0, 0, -0.04, hx * 0.62, hy, hz, 2, A, MAT.METAL);
        part(-hx * 0.8, 0.02, 0, hx * 0.2, hy * 0.85, hz * 0.85, 2, Dk, MAT.METAL);
        part(hx * 0.8, 0.02, 0, hx * 0.2, hy * 0.85, hz * 0.85, 2, Dk, MAT.METAL);
        part(
          0,
          0.04,
          hz - 0.02,
          hx * 0.36,
          hy * 0.5,
          0.03,
          0,
          hot && !dead ? [1, 0.25, 0.15] : [0.55, 0.85, 1.0],
          dead ? MAT.METAL : MAT.EMIS,
        );
        part(0.3, 0.06, hz + 0.32, 0.075, 0.42, 0.075, 3, Dk, MAT.METAL, Math.PI / 2);
        part(0.3, 0.06, hz + 0.72, 0.1, 0.07, 0.1, 3, Jn, MAT.METAL, Math.PI / 2);
        part(0.3, 0.06, hz + 0.08, 0.11, 0.1, 0.11, 3, Jn, MAT.METAL, Math.PI / 2);
        part(-0.32, 0.1, hz + 0.02, 0.07, 0.07, 0.03, 1, [0.9, 0.3, 0.2], dead ? MAT.METAL : MAT.EMIS); // its cannon
        part(0, -hy + 0.03, hz + 0.005, hx * 0.6, 0.03, 0.01, 0, WALK.haz, MAT.HAZARD);
      } else if (i === 14 || i === 15) {
        part(0, 0, 0, hx, hy, hz, 2, A, MAT.METAL);
        part(0, hy, 0, hx * 1.4, hx * 1.4, hx * 1.4, 1, Jn, MAT.METAL);
        part(0, -hy, 0.03, hx * 1.2, 0.08, hz * 1.3, 2, Dk, MAT.METAL);
      } else if (i === 16) {
        part(0, 0, 0, hx, hy, hz, 2, Dk, MAT.METAL);
        if (!dead) {
          part(0, 0, hz + 0.005, hx * 0.7, hy * 0.35, 0.01, 0, hot ? [1, 0.2, 0.12] : [1, 0.75, 0.25], MAT.EMIS);
          if (!ghost) {
            rot(0, -0.3, 2.6);
            addLight(bx + T[0], by + T[1], bz + T[2], 7.5, hot ? 1.2 : 1.0, hot ? 0.35 : 0.8, hot ? 0.25 : 0.5, 2);
          }
        }
      } else {
        part(0, 0, 0, hx, hy, hz, 2, Dk, MAT.METAL);
        if (!dead && !ghost) part(0, -hy - 0.02, 0, hx * 0.6, 0.02, hz * 0.6, 0, [1, 0.6, 0.2], MAT.EMIS);
      }
      return;
    }
    if (kind === K.CRATE && e && e.t === 'glass') {
      part(0, 0, 0, hx, hy, hz, 0, [0.62, 0.82, 0.9], MAT.EMIS);
      return;
    }
    if (kind === K.CRATE && e && e.t === 'wslab') {
      // the wall in one piece: every brick drawn where it lies in the slab, each a little different, over one block of mortar set back from the face
      part(0, 0, 0, hx, hy, hz * 0.93, BOXS, [0.62, 0.58, 0.52], REAL() ? 30 : MAT.GEAR, 0);
      const len = 2 * hx;
      if (CAMT && Math.hypot(bx - CAMT.tx, bz - CAMT.tz) > WALL_NEAR + hx) {
        /* (version 104) further than WALL_NEAR m from the middle of the view each course is drawn as one row, a little different from the next: a brick there is a few
           pixels long, and drawing each one cost more than the whole rest of the picture once the station's buildings stood in view (my number) */
        for (let c = 0; c < e.courses; c++) {
          const v = (((b * 31 + c * 37) * 2654435761) >>> 0) / 4294967296;
          part(
            0,
            -hy + e.J + e.bhy + c * e.uy,
            0,
            hx,
            e.bhy,
            hz,
            SOFT,
            [0.5 + v * 0.12, 0.22 + v * 0.05, 0.15 + v * 0.04],
            MAT.GEAR,
          );
        }
        return;
      }
      for (let c = 0; c < e.courses; c++) {
        const odd = (c + (e.c0 | 0)) & 1, // (version 106) a piece above a crack keeps the bond its courses were laid in
          y = -hy + e.J + e.bhy + c * e.uy;
        for (let i = 0; i < e.n + odd; i++) {
          let xa = i * e.ux - (odd ? e.ux / 2 : 0),
            xb = xa + e.ux - e.J;
          if (xa < 0) xa = 0;
          if (xb > len) xb = len;
          const v = (((b * 31 + c * 37 + i) * 2654435761) >>> 0) / 4294967296;
          if (REAL()) {
            meshC(G.models.brick(RR, 'brick', (v * 4) | 0), -hx + (xa + xb) / 2, y, 0, (xb - xa) / 2, e.bhy, hz, [0.46 + v * 0.14, 0.2 + v * 0.06, 0.14 + v * 0.05]);
            continue;
          }
          part(
            -hx + (xa + xb) / 2,
            y,
            0,
            (xb - xa) / 2,
            e.bhy,
            hz,
            SOFT,
            [0.5 + v * 0.12, 0.22 + v * 0.05, 0.15 + v * 0.04],
            MAT.GEAR,
          );
        }
      }
      return;
    }
    if (kind === K.CRATE && e && e.t === 'bell') {
      // (version 185) the barn's bell on its timber stand (places.js): two posts and a beam across their tops, the dark iron bell hung under it, a cord down
      const wd = [0.42, 0.3, 0.18];
      part(-hx * 0.8, 0, 0, hx * 0.16, hy, hz * 0.16, BOXS, wd, MAT.GEAR);
      part(hx * 0.8, 0, 0, hx * 0.16, hy, hz * 0.16, BOXS, wd, MAT.GEAR);
      part(0, hy * 0.93, 0, hx, hy * 0.07, hz * 0.2, BOXS, wd, MAT.GEAR);
      part(-hx * 0.8, -hy * 0.95, 0, hx * 0.2, hy * 0.05, hz, BOXS, wd, MAT.GEAR);
      part(hx * 0.8, -hy * 0.95, 0, hx * 0.2, hy * 0.05, hz, BOXS, wd, MAT.GEAR);
      part(0, hy * 0.62, 0, hx * 0.52, hy * 0.24, hz * 0.52, ELL, [0.2, 0.17, 0.13], MAT.GEAR);
      part(0, hy * 0.05, 0, 0.012, hy * 0.4, 0.012, BOXS, [0.6, 0.55, 0.45], MAT.GEAR);
      return;
    }
    if (kind === K.CRATE && e && e.t === 'stone' && e.roof) {
      if (G._noRoof) return; // (version 158) tools/sceneshot.cjs: the roof left off to see the room
      // (version 144) a stone building's roof plate (stonewall.js): tarred boards, dark against the pale stone, a lighter lip round its edge
      part(0, 0, 0, hx, hy, hz, SOFT, [0.24, 0.22, 0.21], MAT.GEAR);
      part(0, 0, 0, hx + 0.01, hy * 0.6, hz + 0.01, BOXS, [0.36, 0.33, 0.3], MAT.GEAR, 0);
      return;
    }
    if (kind === K.CRATE && e && e.t === 'stone') {
      // (version 110) a block of the stone field wall: pale weathered limestone, each a little different, with the mortar that clings to it set back from its faces
      const v = ((b * 2654435761) >>> 0) / 4294967296;
      if (REAL()) {
        // each block its own weathered shade, chipped at the arrises; the mortar sits back in the joints, darker, so the courses read from the game camera
        const w2 = ((b * 40503) % 997) / 997;
        meshC(G.models.brick(RR, 'stone', (v * 4) | 0), 0, 0, 0, hx, hy, hz, [0.5 + v * 0.2 - w2 * 0.06, 0.48 + v * 0.17 - w2 * 0.04, 0.42 + v * 0.13]);
        part(0, 0, 0, hx * 0.93, hy * 0.93, hz * 0.93, BOXS, [0.3, 0.29, 0.27], MAT.GEAR, 0);
        return;
      }
      part(0, 0, 0, hx - 0.006, hy - 0.006, hz, SOFT, [0.6 + v * 0.1, 0.57 + v * 0.08, 0.5 + v * 0.06], MAT.GEAR);
      part(0, 0, 0, hx + 0.004, hy + 0.004, hz * 0.9, BOXS, [0.66, 0.63, 0.57], MAT.GEAR, 0);
      return;
    }
    if (kind === K.CRATE && e && e.t === 'wallb') {
      const v = ((b * 2654435761) >>> 0) / 4294967296;
      if (REAL()) meshC(G.models.brick(RR, 'brick', (v * 4) | 0), 0, 0, 0, hx, hy, hz, [0.46 + v * 0.14, 0.2 + v * 0.06, 0.14 + v * 0.05]);
      else part(0, 0, 0, hx, hy, hz, SOFT, [0.5 + v * 0.12, 0.22 + v * 0.05, 0.15 + v * 0.04], MAT.GEAR);
      part(0, 0, 0, hx + 0.004, hy + 0.004, hz * 0.9, BOXS, [0.62, 0.58, 0.52], MAT.GEAR, 0);
      return;
    } // a brick, each a little different, with the mortar that clings to it: a pale rim set back from its faces
    if (kind === K.CRATE && e && e.t === 'trap') {
      // traps he has set: a spiked board, a rattle on its stake, a wire between two stakes
      const WOOD = [0.5, 0.36, 0.2],
        STEEL = [0.72, 0.75, 0.78];
      const RAG = [0.85, 0.16, 0.12]; // a strip of red rag on each, so he can find them again
      if (e.k === 'spikes') {
        part(0, 0, 0, hx, hy, hz, 2, WOOD, MAT.GEAR);
        part(0, hy + 0.001, 0, 0.004, 0.002, hz, 2, [0.25, 0.18, 0.1], MAT.GEAR); // the join between the two planks
        for (let i = 0; i < 16; i++)
          part(
            hx * (-0.86 + ((i >> 1) * 1.72) / 7),
            hy + 0.04,
            hz * (i & 1 ? 0.5 : -0.5) + ((i >> 1) & 1 ? 0.02 : -0.02),
            0.006,
            0.04,
            0.006,
            2,
            STEEL,
            MAT.METAL,
          );
        part(hx + 0.03, hy + 0.01, 0, 0.03, 0.006, 0.05, 2, RAG, MAT.GEAR);
      } else if (e.k === 'jaw') {
        const DARK = [0.3, 0.31, 0.33];
        part(0, -hy * 0.6, 0, hx, hy * 0.35, hz * 0.35, 2, DARK, MAT.METAL); // the base bar and the leaf spring along it
        part(hx * 0.75, -hy * 0.1, 0, hx * 0.3, hy * 0.25, hz * 0.3, 2, STEEL, MAT.METAL);
        if (e.sprung) {
          // shut: the two jaws stand together over the pan
          part(0, hy * 1.6, 0, hx * 0.8, hy * 1.8, 0.012, 2, STEEL, MAT.METAL);
          for (let i = 0; i < 7; i++)
            part(hx * (-0.66 + i * 0.22), hy * 3.6, 0, 0.012, 0.016, 0.016, 2, STEEL, MAT.METAL);
        } else {
          // open: a jaw lying out to each side, teeth up, the pan between
          for (const sg of [-1, 1]) {
            part(0, 0, sg * hz * 0.85, hx * 0.8, 0.012, 0.014, 2, STEEL, MAT.METAL);
            for (let i = 0; i < 7; i++)
              part(hx * (-0.66 + i * 0.22), 0.03, sg * hz * 0.85, 0.01, 0.02, 0.01, 2, STEEL, MAT.METAL);
          }
          part(0, 0, 0, hx * 0.4, 0.008, hz * 0.4, 2, [0.55, 0.42, 0.2], MAT.METAL);
        }
        part(-hx - 0.03, 0, 0, 0.03, 0.006, 0.05, 2, RAG, MAT.GEAR);
      } else if (e.k === 'rattle') {
        part(0, 0, 0, hx, hy, hz, 2, WOOD, MAT.GEAR);
        part(0, hy - 0.04, 0, 0.16, 0.015, 0.015, 2, WOOD, MAT.GEAR);
        const sw = Math.sin(t * 0.006) * 0.02;
        part(-0.13 + sw, hy - 0.2, 0, 0.04, 0.055, 0.04, 2, STEEL, MAT.METAL);
        part(0.13 + sw, hy - 0.24, 0, 0.04, 0.055, 0.04, 2, [0.7, 0.3, 0.25], MAT.METAL);
      } else if (b === e.b) {
        // the line, drawn 2 cm thick where the real one is a few millimetres, with a rag knotted on every 60 cm
        part(0, 0, 0, hx, 0.01, 0.01, 2, e.k === 'cordwire' ? [0.75, 0.6, 0.36] : [0.86, 0.89, 0.92], MAT.METAL);
        for (let q = -hx + 0.3; q < hx - 0.1; q += 0.6) part(q, -0.035, 0, 0.012, 0.04, 0.02, 2, RAG, MAT.GEAR);
      } else {
        part(0, 0, 0, hx * 1.3, hy, hz * 1.3, 2, WOOD, MAT.GEAR);
        part(0, hy + 0.02, 0, hx * 1.8, 0.03, hz * 1.8, 2, RAG, MAT.GEAR);
      }
      return;
    }
    if (e && e.t === 'jeep') {
      // (version 103) coldsnap's jeep: the hull, hood, windscreen and seat as coldsnap builds them, olive drab; the wheels as tyres on their axles
      const OD = [0.29, 0.365, 0.227],
        ODK = [0.2, 0.25, 0.16],
        TYRE = [0.07, 0.07, 0.08],
        SEAT = [0.165, 0.184, 0.153];
      if (REAL()) {
        if (b === e.b) {
          const id = G.models.jeepBody(RR, hx, hy, hz);
          rot(0, 0, 0);
          RR.pushMesh(id, bx + T[0], by + T[1], bz + T[2], bqx, bqy, bqz, bqw, 1, 1, 1, OD[0] * 1.1, OD[1] * 1.1, OD[2] * 1.1, MAT.PAINT, 1);
          return;
        }
        if (b !== e.scr) {
          meshPart(G.models.wheel(RR, hx, 0.11), 0, 0, 0, 0);
          return;
        }
      }
      if (b === e.b) {
        part(0, 0, 0, hx, hy, hz, 2, OD, MAT.PAINT); // the hull
        part(0, hy - 0.02, 0.15, hx * 0.92, 0.03, hz * 0.55, 0, ODK, MAT.PAINT); // the well he sits in
        part(0, hy + 0.12, 1.0, 0.8, 0.125, 0.5, 2, OD, MAT.PAINT); // the hood
        part(0, hy + 0.05, -0.5, 0.7, 0.2, 0.55, 2, SEAT, MAT.GEAR); // the seats
        for (const sx of [-1, 1]) {
          part(
            sx * 0.45,
            hy + 0.12,
            hz + 0.01,
            0.08,
            0.025,
            0.08,
            3,
            [1, 0.95, 0.75],
            e.on ? MAT.EMIS : MAT.METAL,
            Math.PI / 2,
          ); // a headlamp
          part(sx * (hx + 0.02), 0, 1.03, 0.04, 0.1, 0.42, 2, ODK, MAT.PAINT); // a wheel arch
          part(sx * (hx + 0.02), 0, -1.03, 0.04, 0.1, 0.42, 2, ODK, MAT.PAINT);
        }
        for (let i = -4; i <= 4; i++) part(i * 0.08, hy - 0.02, hz + 0.012, 0.025, 0.14, 0.01, 0, ODK, MAT.METAL); // the grille's slots
        part(0.36, hy + 0.32, 0.12, 0.17, 0.015, 0.17, 3, [0.08, 0.08, 0.09], MAT.GEAR, -1.1); // the steering wheel
        part(0, -hy + 0.04, -hz - 0.03, hx * 0.5, 0.04, 0.04, 0, [0.25, 0.25, 0.27], MAT.METAL); // the rear bumper
        part(-hx * 0.55, 0.05, -hz - 0.05, 0.2, 0.24, 0.06, 2, ODK, MAT.PAINT); // the spare can on the back
        part(hx * 0.55, 0.05, -hz - 0.09, 0.32, 0.08, 0.32, 4, TYRE, MAT.GEAR, Math.PI / 2); // the spare wheel on the back
        return;
      }
      if (b === e.scr) {
        part(0, 0, 0, hx, hy, 0.02, 0, [0.28, 0.34, 0.4], MAT.METAL, -0.15); // the glass
        part(0, hy, 0, hx, 0.025, 0.03, 0, ODK, MAT.PAINT, -0.15); // its frame
        for (const sx of [-1, 1]) part(sx * hx, 0, 0, 0.025, hy, 0.03, 0, ODK, MAT.PAINT, -0.15);
        return;
      }
      // a wheel: the ball's own z is its axle
      part(0, 0, 0, hx, 0.1, hx, 4, TYRE, MAT.GEAR, Math.PI / 2);
      for (const sz of [-1, 1])
        part(0, 0, sz * 0.1, hx * 0.58, 0.012, hx * 0.58, 4, [0.27, 0.33, 0.21], MAT.METAL, Math.PI / 2);
      part(hx * 0.35, 0, 0.115, 0.04, 0.04, 0.012, 0, [0.12, 0.12, 0.12], MAT.METAL); // a lug, so it is seen to turn
      return;
    }
    if (kind === K.CRATE && e && e.t === 'rig') {
      // a rig left in the yard (game/rigs.js): steel frame, what hangs from it, and the rope that holds it, drawn 4 cm thick where the real one is 14 mm
      const STEEL = [0.3, 0.33, 0.38],
        RUST = [0.42, 0.27, 0.18],
        ROPE = [0.86, 0.72, 0.4],
        CHAIN = [0.16, 0.17, 0.19],
        held = e.st === ST.OK,
        P = e.P,
        C = e.C;
      if (e.k === 'logs') {
        // the log pile on the hill (game/hills.js): each log drawn once, as one trunk through its row of balls; the stake and the rope
        const BARK = [0.3, 0.19, 0.1],
          CUTW = [0.74, 0.6, 0.4],
          Fw = g.w.F;
        for (const row of e.logs) {
          if (b !== row[0]) continue;
          const a = row[0] * S,
            z = row[row.length - 1] * S,
            dx = Fw[z + O.PX] - Fw[a + O.PX],
            dy = Fw[z + O.PY] - Fw[a + O.PY],
            dz = Fw[z + O.PZ] - Fw[a + O.PZ],
            l = Math.hypot(dx, dy, dz) || 1,
            k = hx / l;
          segW(
            Fw[a + O.PX] - dx * k,
            Fw[a + O.PY] - dy * k,
            Fw[a + O.PZ] - dz * k,
            Fw[z + O.PX] + dx * k,
            Fw[z + O.PY] + dy * k,
            Fw[z + O.PZ] + dz * k,
            hx,
            BARK,
            MAT.GEAR,
          );
          for (const sg of [-1, 1]) {
            const o2 = sg < 0 ? a : z,
              q = sg * (k + 0.004);
            segW(
              Fw[o2 + O.PX] + dx * (q - sg * 0.002),
              Fw[o2 + O.PY] + dy * (q - sg * 0.002),
              Fw[o2 + O.PZ] + dz * (q - sg * 0.002),
              Fw[o2 + O.PX] + dx * q,
              Fw[o2 + O.PY] + dy * q,
              Fw[o2 + O.PZ] + dz * q,
              hx * 0.92,
              CUTW,
              MAT.GEAR,
            ); // the sawn end
          }
        }
        if (b === e.load && held) {
          segW(bx, by - hx * 0.8, bz, P[0], P[1], P[2], 0.02, ROPE, MAT.GEAR);
          segW(P[0], P[1], P[2], C[0], C[1], C[2], 0.02, ROPE, MAT.GEAR);
          segW(bx, by - hx, bz, bx, by + hx, bz, 0.03, ROPE, MAT.GEAR); // the hitch round the log (drawn upright; it does not turn with the log)
        }
        if (I[b * NI + IO.SH] === 0) return;
        if (b === e.b) {
          if (held) {
            part(0, -0.05, 0, hx * 1.6, hy * 0.7, hz * 1.6, 2, ROPE, MAT.GEAR); // the rope made fast round the stake's head
            part(0.07, -0.16, 0, 0.012, 0.1, 0.012, 0, [0.85, 0.16, 0.12], MAT.GEAR); // a red rag on the tail
          }
        } else part(0, 0, 0, hx, hy, hz, 0, [0.4, 0.31, 0.2], MAT.GEAR); // the stake
        return;
      }
      if (b === e.load) {
        if (e.lk === 'bricks') {
          part(0, -hy + 0.07, 0, hx, 0.07, hz, 0, [0.5, 0.36, 0.2], MAT.GEAR); // the pallet
          part(0, 0.07, 0, hx * 0.94, hy - 0.07, hz * 0.94, 0, [0.56, 0.24, 0.16], MAT.GEAR);
          for (const k of [-0.5, 0, 0.5])
            part(0, 0.07 + (hy - 0.07) * k, 0, hx * 0.95, 0.012, hz * 0.95, 0, [0.36, 0.15, 0.1], MAT.GEAR); // courses
          for (const k of [-0.55, 0.55])
            part(hx * k, 0.02, 0, 0.025, hy + 0.012, hz + 0.012, 0, [0.1, 0.1, 0.11], MAT.METAL); // straps
        } else if (e.lk === 'engine') {
          const IRON = [0.2, 0.21, 0.23],
            OIL = [0.1, 0.1, 0.11],
            PAINT = [0.5, 0.16, 0.1];
          part(0, -hy * 0.25, 0, hx * 0.82, hy * 0.6, hz * 0.8, 2, PAINT, MAT.METAL); // the block
          part(0, hy * 0.5, 0, hx * 0.8, hy * 0.2, hz * 0.62, 2, IRON, MAT.METAL); // the head
          part(0, hy * 0.82, 0, hx * 0.76, hy * 0.14, hz * 0.45, 2, PAINT, MAT.METAL); // the rocker cover
          part(0, -hy * 0.9, 0, hx * 0.74, hy * 0.1, hz * 0.6, 2, OIL, MAT.METAL); // the sump
          part(-hx * 0.9, -hy * 0.1, 0, hx * 0.1, hy * 0.85, hz, 3, IRON, MAT.METAL, Math.PI / 2); // the flywheel housing
          part(hx * 0.9, -hy * 0.3, 0, hx * 0.06, hy * 0.5, hz * 0.6, 3, OIL, MAT.METAL, Math.PI / 2); // the front pulley
          for (let i = 0; i < 6; i++)
            part(hx * (-0.62 + i * 0.25), hy * 0.45, hz * 0.78, 0.04, 0.05, hz * 0.2, 3, IRON, MAT.METAL); // the exhaust ports
          part(0, hy * 0.2, -hz * 0.85, hx * 0.6, hy * 0.12, hz * 0.14, 3, OIL, MAT.METAL); // the inlet
        } else if (e.lk === 'drum') {
          part(0, 0, 0, hx, hy, hz, 3, [0.2, 0.32, 0.42], MAT.METAL);
          for (const k of [-0.4, 0.4]) part(0, hy * k, 0, hx * 1.04, 0.02, hz * 1.04, 3, [0.14, 0.22, 0.3], MAT.METAL);
          part(0, hy - 0.01, 0, hx * 0.9, 0.02, hz * 0.9, 3, [0.62, 0.62, 0.6], MAT.GEAR); // the concrete it is filled with
        } else {
          part(0, 0, 0, hx, hy, hz, 0, [0.6, 0.6, 0.58], MAT.GEAR);
          part(0, -hy * 0.2, 0, hx * 1.005, hy * 0.04, hz * 1.005, 0, [0.48, 0.48, 0.47], MAT.GEAR); // a pour line
        }
        part(0, hy + 0.04, 0, 0.05, 0.05, 0.02, 0, CHAIN, MAT.METAL); // the lifting eye
        rot(0, hy + 0.06, 0);
        const tx = bx + T[0],
          ty = by + T[1],
          tz = bz + T[2];
        if (e.k === 'swing') {
          segW(tx, ty, tz, e.A[0], e.A[1], e.A[2], 0.03, CHAIN, MAT.METAL); // its chain
          if (held) {
            const dx = P[0] - bx,
              dy = P[1] - by,
              dz = P[2] - bz,
              dl = Math.hypot(dx, dy, dz) || 1,
              k = Math.min(1, (hx * 1.1) / dl);
            segW(bx + dx * k, by + dy * k, bz + dz * k, P[0], P[1], P[2], 0.02, ROPE, MAT.GEAR);
          }
        } else if (held) segW(tx, ty, tz, P[0], P[1], P[2], 0.02, ROPE, MAT.GEAR);
        return;
      }
      if (b === e.b) {
        part(0, 0, 0, hx, hy * 0.4, hz * 2.2, 0, CHAIN, MAT.METAL); // the cleat
        if (held) {
          part(0, 0, 0, hx * 1.5, hy * 0.9, hz * 1.5, 2, ROPE, MAT.GEAR); // the rope made fast round it
          part(0, -hy - 0.1, 0, 0.012, 0.1, 0.012, 0, [0.85, 0.16, 0.12], MAT.GEAR); // a red rag on the tail, so the place to cut is easy to find
          if (e.k === 'hoist') {
            segW(P[0], P[1], P[2], e.T[0], e.T[1], e.T[2], 0.02, ROPE, MAT.GEAR);
            segW(e.T[0], e.T[1], e.T[2], C[0], C[1], C[2], 0.02, ROPE, MAT.GEAR);
            segW(P[0], P[1] - 0.06, P[2], P[0], P[1] + 0.02, P[2], 0.07, CHAIN, MAT.METAL); // the block on the beam
          } else {
            segW(P[0], P[1], P[2], C[0], C[1], C[2], 0.02, ROPE, MAT.GEAR);
            segW(P[0], P[1] - 0.04, P[2], P[0], P[1] + 0.04, P[2], 0.05, CHAIN, MAT.METAL); // the ring
          }
        }
        return;
      }
      part(0, 0, 0, hx, hy, hz, 0, b === e.beam ? RUST : STEEL, MAT.METAL);
      if (b !== e.beam) part(0, -hy + 0.015, 0, hx * 2.6, 0.015, hz * 2.6, 0, CHAIN, MAT.METAL); // a post's foot plate
      return;
    }
    if (kind === K.CRATE && e && e.t === 'pump' && REAL()) {
      meshPart(G.models.pump(RR, hx, hy, hz), 0, 0, 0, 0);
      return;
    }
    if (kind === K.CRATE && e && e.t === 'pump') {
      // a fuel pump (version 104): a white cabinet with a red band, a dead display and a hose on its hook either side
      part(0, 0, 0, hx, hy, hz, 2, [0.78, 0.78, 0.74], MAT.PAINT);
      part(0, hy * 0.55, 0, hx * 1.02, hy * 0.12, hz * 1.02, 2, [0.62, 0.1, 0.08], MAT.PAINT);
      for (const sx of [-1, 1]) {
        part(sx * (hx + 0.004), hy * 0.25, 0, 0.004, 0.12, hz * 0.6, 0, [0.08, 0.1, 0.1], MAT.METAL);
        part(sx * (hx + 0.03), -hy * 0.05, hz * 0.55, 0.03, 0.08, 0.03, 0, [0.15, 0.15, 0.16], MAT.METAL);
        part(sx * (hx + 0.05), -hy * 0.45, hz * 0.55, 0.02, hy * 0.42, 0.02, 0, [0.06, 0.06, 0.06], MAT.GEAR);
      }
      return;
    }
    if (kind === K.CRATE && e && e.t === 'canopy') {
      if (b === e.roof) {
        // the canopy's roof: only its white fascia round the edge and two cross beams are drawn, so the forecourt under it can be seen (the body is the whole roof)
        for (const k of [-0.33, 0.33])
          part(0, hy * 0.5, k * 2 * hz, hx, hy * 0.4, 0.06, 0, [0.55, 0.56, 0.58], MAT.METAL);
        for (const sx of [-1, 1]) {
          part(sx * hx, 0, 0, 0.04, hy, hz, 0, [0.85, 0.85, 0.82], MAT.PAINT);
          part(0, 0, sx * hz, hx, hy, 0.04, 0, [0.85, 0.85, 0.82], MAT.PAINT);
          part(0, -hy * 0.4, sx * (hz + 0.045), hx * 0.98, hy * 0.35, 0.005, 0, [0.62, 0.1, 0.08], MAT.PAINT);
        }
        return;
      }
      part(0, 0, 0, hx, hy, hz, 2, [0.72, 0.72, 0.7], MAT.METAL);
      return;
    }
    if (kind === K.CRATE && e && e.t === 'shelf') {
      part(0, 0, 0, hx, hy, hz, 2, [0.4, 0.43, 0.47], MAT.METAL);
      for (const k of [-0.66, -0.33, 0, 0.33, 0.66]) {
        if (hy >= hx) part(0, hy * k, 0, hx * 1.03, 0.015, hz * 1.03, 2, [0.2, 0.22, 0.25], MAT.METAL);
        else part(hx * k, 0, 0, 0.015, hy * 1.03, hz * 1.03, 2, [0.2, 0.22, 0.25], MAT.METAL);
      }
      return;
    }
    if (kind === K.CACHE) {
      // a cache to search: a green box with a yellow band; dull once it has been emptied
      let ce = null,
        dr = null;
      for (const q of g.s.ents)
        if (q.t === 'cache') {
          if (q.b === b) {
            ce = q;
            break;
          }
          if (q.door === b) {
            dr = q;
            break;
          }
        }
      const done = !ce || ce.st !== ST.OK;
      tint = done && !dr ? 0.5 : 1;
      if (dr) {
        part(0, 0, 0, hx, hy, hz, 2, [0.5, 0.54, 0.58], MAT.METAL);
        part(hx * 0.8, 0, hz + 0.012, 0.02, 0.08, 0.012, 2, [0.12, 0.13, 0.14], MAT.METAL);
        for (const sy of [0.6, 0.72, 0.84])
          part(0, hy * sy, hz + 0.004, hx * 0.6, 0.008, 0.004, 2, [0.2, 0.22, 0.25], MAT.METAL);
        return;
      }
      if (ce && ce.look) {
        // the yard's other places to search, each its own shape (version 84)
        const WOOD = [0.5, 0.36, 0.2];
        if (ce.look === 'bench') {
          part(0, hy - 0.03, 0, hx, 0.03, hz, 2, WOOD, MAT.GEAR);
          for (const sx of [-1, 1])
            for (const sz of [-1, 1])
              part(sx * (hx - 0.04), -0.03, sz * (hz - 0.04), 0.03, hy - 0.03, 0.03, 2, [0.3, 0.33, 0.36], MAT.METAL);
          part(0, -hy * 0.35, 0, hx - 0.06, 0.012, hz - 0.05, 2, [0.36, 0.26, 0.15], MAT.GEAR);
          part(hx * 0.55, hy + 0.05, -hz * 0.3, 0.07, 0.05, 0.09, 2, [0.25, 0.3, 0.4], MAT.METAL);
          part(-hx * 0.4, hy + 0.02, hz * 0.2, 0.12, 0.02, 0.05, 2, [0.7, 0.2, 0.15], MAT.METAL);
        } else if (ce.look === 'shelf') {
          // (version 176) the Yard's steel shelving: four uprights, five shelves, and a box on a shelf for each kind of thing kept on it
          const ST2 = [0.4, 0.43, 0.47];
          for (const sx of [-1, 1])
            for (const sz of [-1, 1]) part(sx * (hx - 0.02), 0, sz * (hz - 0.02), 0.02, hy, 0.02, 2, ST2, MAT.METAL);
          for (const k of [-0.92, -0.45, 0, 0.45, 0.92]) part(0, hy * k, 0, hx, 0.012, hz, 2, [0.3, 0.32, 0.35], MAT.METAL);
          const n = Math.min(12, (ce.items || []).length);
          for (let i = 0; i < n; i++) {
            const row = i % 4,
              col = (i / 4) | 0;
            part(0, hy * (-0.92 + 0.45 * row) + 0.1, -hz + 0.16 + col * 0.3, hx * 0.7, 0.09, 0.12, 2, i % 2 ? [0.55, 0.12, 0.08] : [0.36, 0.3, 0.2], MAT.GEAR);
          }
        } else if (ce.look === 'duffel') {
          part(0, -0.01, 0, hx, hy * 0.9, hz, SOFT, [0.33, 0.36, 0.24], MAT.GEAR);
          part(0, hy * 0.85, 0, hx * 0.7, 0.012, 0.02, 2, [0.16, 0.17, 0.14], MAT.GEAR);
          for (const sx of [-0.5, 0.5]) part(hx * sx, 0, 0, 0.02, hy * 0.95, hz * 1.03, 2, [0.2, 0.22, 0.16], MAT.GEAR);
        } else if (ce.look === 'pallet') {
          for (const sz of [-0.8, 0, 0.8])
            part(0, -hy * 0.45, hz * sz, hx, hy * 0.5, 0.05, 2, [0.42, 0.3, 0.17], MAT.GEAR);
          for (const sx of [-0.8, -0.4, 0, 0.4, 0.8])
            part(hx * sx, hy * 0.55, 0, 0.07, hy * 0.42, hz, 2, WOOD, MAT.GEAR);
        } else if (ce.look === 'jerry') {
          // (version 103) a 20 litre jerry can, red, its three handles on top and the cross pressed into its sides
          const RED = [0.55, 0.12, 0.08];
          if (REAL()) {
            meshPart(G.models.jerry(RR, hx, hy, hz, RED), 0, 0, 0, 0);
            return;
          }
          part(0, 0, 0, hx, hy, hz, 2, RED, MAT.METAL);
          for (const sx of [-0.55, 0, 0.55]) part(hx * sx, hy + 0.03, 0, 0.025, 0.03, hz * 0.5, 2, RED, MAT.METAL);
          part(hx * 0.7, hy + 0.035, 0, 0.03, 0.035, 0.03, 3, [0.2, 0.2, 0.2], MAT.METAL); // the spout
          for (const sz of [-1, 1])
            part(0, 0, sz * (hz + 0.004), hx * 0.7, 0.012, 0.004, 0, [0.4, 0.08, 0.05], MAT.METAL);
        } else if (ce.look === 'drum') {
          part(0, 0, 0, hx * 0.82, hy, hz, 2, [0.16, 0.3, 0.5], MAT.METAL);
          part(0, 0, 0, hx, hy, hz * 0.82, 2, [0.16, 0.3, 0.5], MAT.METAL);
          for (const sy of [-0.35, 0.35])
            part(0, hy * sy, 0, hx * 1.02, 0.02, hz * 1.02, 2, [0.1, 0.2, 0.36], MAT.METAL);
          part(hx * 0.4, hy + 0.01, 0, 0.04, 0.012, 0.04, 2, [0.75, 0.75, 0.7], MAT.METAL);
        } else {
          part(0, -0.02, 0, hx, hy * 0.96, hz, 2, [0.24, 0.27, 0.25], MAT.METAL);
          part(0, hy * 0.96, 0, hx * 1.05, 0.02, hz * 1.05, 2, [0.14, 0.16, 0.15], MAT.METAL);
        }
        return;
      }
      if (ce && ce.cab) {
        part(-0.01, 0, 0, hx - 0.01, hy, hz, 2, [0.86, 0.87, 0.85], MAT.METAL);
        part(hx, 0, 0, 0.004, hy * 0.5, hz * 0.14, 0, [0.85, 0.12, 0.1], MAT.EMIS);
        part(hx, 0, 0, 0.004, hy * 0.16, hz * 0.45, 0, [0.85, 0.12, 0.1], MAT.EMIS);
        return;
      }
      if (ce && ce.door !== undefined) {
        part(0, 0, -hz + 0.01, hx, hy, 0.01, 2, [0.38, 0.42, 0.46], MAT.METAL);
        for (const sx of [-1, 1]) part(sx * (hx - 0.01), 0, 0, 0.01, hy, hz, 2, [0.42, 0.46, 0.5], MAT.METAL);
        part(0, hy - 0.01, 0, hx, 0.01, hz, 2, [0.42, 0.46, 0.5], MAT.METAL);
        part(0, -hy + 0.02, 0, hx, 0.02, hz, 2, [0.3, 0.33, 0.36], MAT.METAL);
        part(0, 0, 0, hx * 0.96, 0.01, hz * 0.96, 2, [0.36, 0.4, 0.44], MAT.METAL);
        if (!done) part(0, 0.12, 0, hx * 0.5, 0.1, hz * 0.5, 2, [0.85, 0.85, 0.8], MAT.METAL);
        return;
      }
      part(0, -0.02, 0, hx, hy * 0.95, hz, 2, [0.2, 0.36, 0.27], MAT.METAL);
      part(
        0,
        hy * 0.5,
        0,
        hx * 1.04,
        hy * 0.13,
        hz * 1.04,
        2,
        done ? [0.35, 0.33, 0.25] : [0.95, 0.78, 0.22],
        MAT.METAL,
      );
      part(0, hy * 0.92, 0, hx * 0.96, hy * 0.1, hz * 0.96, 2, [0.16, 0.3, 0.22], MAT.METAL);
      for (const sx of [-0.6, 0.6])
        part(hx * sx, 0.02, hz + 0.012, 0.035, 0.07, 0.012, 2, [0.1, 0.11, 0.12], MAT.METAL);
      if (!done) part(0, hy * 0.1, hz + 0.008, hx * 0.22, hy * 0.2, 0.008, 0, [1, 0.9, 0.4], MAT.EMIS);
      return;
    }
    if (kind === K.HAULER) {
      const dead = e && e.st === ST.DOWN;
      tint = dead ? 0.4 : 1;
      part(0, -0.2, 0, 1.08, 0.42, 1.48, 0, HAUL.body, MAT.METAL);
      part(0, 0.45, -0.55, 0.72, 0.3, 0.62, 0, HAUL.cab, MAT.METAL);
      part(0, 0.3, 0.75, 0.8, 0.12, 0.6, 0, HAUL.body, MAT.HAZARD);
      part(-0.98, -0.42, 0, 0.16, 0.28, 1.46, 0, HAUL.track, MAT.METAL);
      part(0.98, -0.42, 0, 0.16, 0.28, 1.46, 0, HAUL.track, MAT.METAL);
      if (!dead && !ghost) {
        part(0, 0.5, 0.08, 0.6, 0.14, 0.02, 0, HAUL.glass, MAT.EMIS);
        const bl = Math.sin(t * 0.012) > 0 ? [1, 0.6, 0.1] : [0.3, 0.15, 0.02];
        part(0, 0.82, -0.55, 0.12, 0.07, 0.12, 1, bl, MAT.EMIS);
        rot(0, 0.4, 3.2);
        addLight(bx + T[0], by + T[1], bz + T[2], 7.5, 1.1, 0.85, 0.5, 2);
      }
      return;
    }
    if (kind === K.HILL && REAL() && g.s.secs) {
      // (version 187) in the whole town a mound belongs to the place it stands in, drawn where that place lies along the road
      const cN = g.s.town.cols || 1,
        jc = (g.s.sec % cN) + (cN > 1 ? Math.round(CF[b * S] / Gm.SEC.P) : 0),
        j = jc < 0 || jc >= cN ? -1 : (((g.s.sec / cN) | 0) + Math.round(CF[b * S + 2] / Gm.SEC.P)) * cN + jc,
        Mj = g.s.secs[j] && g.s.secs[j].M;
      if (Mj && Mj.hill) {
        if (!(hillDrawnT & (1 << j))) {
          hillDrawnT = (hillDrawnT < 0 ? 0 : hillDrawnT) | (1 << j);
          RR.pushMesh(hillMesh(Mj.hill), Gm.secOff(g.s, j, g.s.sec)[0], 0, Gm.secOff(g.s, j, g.s.sec)[1], 0, 0, 0, 1, 1, 1, 1, 0.42, 0.34, 0.27, MAT.ROCK, 1);
        }
        return;
      }
    } else if (kind === K.HILL && REAL() && g.M && g.M.hill) {
      // the mound as one continuous surface instead of its boxes, each drawn tilted on its own (gaps and steps showed between them from the low camera)
      if (hillDrawnT < 0) {
        hillDrawnT = 1;
        RR.pushMesh(hillMesh(g.M.hill), 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0.42, 0.34, 0.27, MAT.ROCK, 1);
      }
      return;
    }
    const km = KM[kind] || [MAT.PLAIN, [0.7, 0.7, 0.7]];
    let mat = km[0],
      col = km[1];
    const sph = I[b * NI + IO.SH] === 0;
    if (kind === K.CRATE && !sph && REAL() && !(e && e.t)) {
      meshPart(G.models.crate(RR, hx, hy, hz, [0.62, 0.46, 0.28]), 0, 0, 0, 0);
      return;
    }
    if (ghost) {
      RR.push(
        bx,
        by,
        bz,
        bqx,
        bqy,
        bqz,
        bqw,
        hx * 1.02,
        (sph ? hx : hy) * 1.02,
        (sph ? hx : hz) * 1.02,
        sph ? 1 : 0,
        ghost[0],
        ghost[1],
        ghost[2],
        MAT.GHOST,
        ghost[3],
      );
      return;
    }
    let cr = col[0],
      cg = col[1],
      cb = col[2];
    if (kind === K.HOLLOW && opt && e && opt.hidden === e.id) {
      cr = 0.35;
      cg = 0.75;
      cb = 0.85;
    }
    if (opt && opt.debug && I[b * NI + IO.FL] & FL.F_SLEEP && kind !== K.GROUND) {
      cr = cr * 0.5 + 0.15;
      cg = cg * 0.5 + 0.25;
      cb = cb * 0.5 + 0.5;
    }
    if (e && e.col) {
      cr = e.col[0];
      cg = e.col[1];
      cb = e.col[2];
      {
        const E2 = g.s.ents,
          lo = e.t === 'cartop' && E2[e.id - 1] && E2[e.id - 1].t === 'car' ? E2[e.id - 1] : e;
        if (lo.burnt) {
          cr = 0.09 + cr * 0.08;
          cg = 0.085 + cg * 0.08;
          cb = 0.08 + cb * 0.08;
        } /* (version 81) burnt out: its paint gone to soot */
      }
      if (e.t === 'car' || e.t === 'cartop') mat = MAT.PAINT;
    } /* containers and vehicles: their own paint (version 65) */
    let k = 1;
    if (kind === K.DART || kind === K.SHOT || kind === K.ESHOT) k = 2.2;
    if (kind === K.SHELL) k = 1.6;
    if (sph) RR.push(bx, by, bz, bqx, bqy, bqz, bqw, hx * k, hx * k, hx * k, 1, cr, cg, cb, mat, 1);
    else RR.push(bx, by, bz, bqx, bqy, bqz, bqw, hx, hy, hz, 0, cr, cg, cb, mat, 1);
    if (kind === K.TAPE) {
      const yb = 1.0 + 0.12 * Math.sin(t * 0.004 + b);
      RR.push(
        bx,
        yb,
        bz,
        0,
        Math.sin(t * 0.001),
        0,
        Math.cos(t * 0.001),
        0.11,
        0.11,
        0.11,
        0,
        1,
        0.85,
        0.2,
        MAT.EMIS,
        1,
      );
      RR.push(bx, yb * 0.5, bz, 0, 0, 0, 1, 0.012, yb * 0.5, 0.012, 0, 1, 0.85, 0.2, MAT.EMIS, 1);
      addLight(bx, 0.8, bz, 3.2, 0.8, 0.65, 0.15, 1);
    }
    if (kind === K.BOX && e && e.st === ST.OK) {
      part(-0.1, 0.08, hz + 0.004, 0.035, 0.02, 0.004, 0, [0.3, 0.95, 1.0], MAT.EMIS);
      part(0.1, 0.08, hz + 0.004, 0.035, 0.02, 0.004, 0, [0.3, 0.95, 1.0], MAT.EMIS);
    }
    if (kind === K.CHARGE) addLight(bx, by + 0.3, bz, 3, 1, 0.4, 0.1, 3);
    if (e && (e.t === 'car' || e.t === 'cartop' || e.t === 'cont')) vehDress(e, hx, hy, hz);
    if (e && e.t === 'hide' && e.parts) hideDress(e, b, hx, hy, hz);
  }
  // (version 109) what makes a place to hide read as what it is: drawn only, the bodies are its panels (hide.js)
  function hideDress(e, b, hx, hy, hz) {
    const P = e.parts,
      door = P[P.length - 1],
      lid = e.k === 'carton' ? P[0] : P[1],
      dk = [e.col[0] * 0.5, e.col[1] * 0.5, e.col[2] * 0.5];
    if (b === door && e.k !== 'carton') {
      // the door's (or the front's) handle, and a seam round it
      const steel = [0.62, 0.64, 0.66];
      if (e.k === 'wardrobe' || e.k === 'cabinet' || e.k === 'cupboard') {
        part(hx * 0.62, 0.05, hz + 0.012, 0.012, 0.09, 0.012, 0, steel, MAT.METAL);
        part(0, 0, hz + 0.003, 0.006, hy * 0.97, 0.003, 0, dk, MAT.METAL);
      } else if (e.k === 'crate') {
        for (const sy of [-0.6, 0, 0.6]) part(0, hy * sy, hz + 0.008, hx * 0.98, 0.045, 0.008, 0, dk, MAT.GEAR);
        part(0, 0, hz + 0.01, 0.045, hy * 0.95, 0.008, 0, dk, MAT.GEAR);
      } else {
        part(0, hy * 0.55, hz + 0.02, hx * 0.5, 0.02, 0.02, 0, steel, MAT.METAL);
        part(0, -hy * 0.82, hz + 0.004, hx * 0.98, hy * 0.12, 0.004, 0, dk, MAT.METAL);
      }
    } else if (b === lid) {
      if (e.k === 'carton') {
        part(0, hy + 0.002, 0, 0.03, 0.002, hz * 0.98, 0, [0.78, 0.7, 0.52], MAT.GEAR); // the tape down the middle of the top
        part(0, hy + 0.002, 0, hx * 0.98, 0.0015, 0.004, 0, dk, MAT.GEAR); // where the flaps meet
      } else if (e.k === 'dumpster' || e.k === 'bin') {
        part(0, hy + 0.01, 0, hx * 1.03, 0.012, hz * 1.03, 0, dk, MAT.METAL); // its lid, a little over the walls
        part(0, hy + 0.025, hz * 0.85, hx * 0.4, 0.012, 0.03, 0, [0.62, 0.64, 0.66], MAT.METAL);
      } else if (e.k === 'crate') {
        for (const sx of [-0.66, 0, 0.66]) part(hx * sx, hy + 0.006, 0, 0.05, 0.006, hz, 0, dk, MAT.GEAR);
      }
    }
  }
  // what makes a box read as a container, a car or a van: drawn only, the body is the box (version 65)
  function vehDress(e, hx, hy, hz) {
    const tyre = [0.07, 0.07, 0.08],
      glass = [0.16, 0.22, 0.28],
      dk = [e.col[0] * 0.55, e.col[1] * 0.55, e.col[2] * 0.55];
    // (version 81) every hole a round or fragment has made, where it struck, in the vehicle's own frame (so it moves with it): a dark pit just proud of the panel
    for (const h of e.holes || []) {
      const f = h[3],
        o = 0.004;
      part(
        f === 0 ? Math.sign(h[0]) * (hx + o) : h[0],
        f === 1 ? Math.sign(h[1]) * (hy + o) : h[1],
        f === 2 ? Math.sign(h[2]) * (hz + o) : h[2],
        f === 0 ? 0.004 : 0.022,
        f === 1 ? 0.004 : 0.022,
        f === 2 ? 0.004 : 0.022,
        BOXS,
        [0.015, 0.015, 0.02],
        MAT.PLAIN,
      );
    }
    const gone = [0.03, 0.035, 0.04],
      gl = (bit) => ((e.gout | 0) & (1 << bit) ? gone : glass); /* a window put out shows the dark inside */
    if (e.t === 'cont') {
      for (let i = -7; i <= 7; i++) {
        part((i * hx) / 7.6, 0, hz + 0.01, 0.03, hy * 0.92, 0.012, BOXS, dk, MAT.METAL);
        part((i * hx) / 7.6, 0, -hz - 0.01, 0.03, hy * 0.92, 0.012, BOXS, dk, MAT.METAL);
      }
      part(hx + 0.012, 0, 0, 0.012, hy * 0.95, 0.02, BOXS, dk, MAT.METAL);
      part(-hx - 0.012, 0, -hz * 0.5, 0.02, hy * 0.9, 0.03, BOXS, [0.5, 0.5, 0.5], MAT.METAL);
      part(-hx - 0.012, 0, hz * 0.5, 0.02, hy * 0.9, 0.03, BOXS, [0.5, 0.5, 0.5], MAT.METAL);
      return;
    }
    if (e.t === 'cartop') {
      part(0, 0, hz + 0.005, hx * 0.86, hy * 0.7, 0.006, BOXS, gl(0), (e.gout | 0) & 1 ? MAT.PLAIN : MAT.METAL);
      part(0, 0, -hz - 0.005, hx * 0.86, hy * 0.7, 0.006, BOXS, gl(1), (e.gout | 0) & 2 ? MAT.PLAIN : MAT.METAL);
      part(hx + 0.005, 0, 0, 0.006, hy * 0.7, hz * 0.86, BOXS, gl(2), (e.gout | 0) & 4 ? MAT.PLAIN : MAT.METAL);
      part(-hx - 0.005, 0, 0, 0.006, hy * 0.7, hz * 0.86, BOXS, gl(3), (e.gout | 0) & 8 ? MAT.PLAIN : MAT.METAL);
      return;
    }
    const bt = (c) => (e.burnt ? [c[0] * 0.2 + 0.03, c[1] * 0.2 + 0.03, c[2] * 0.2 + 0.03] : c); // burnt out: its trim gone to soot with the paint
    const wr = e.van ? 0.36 : 0.32,
      wx = hx - (e.van ? 0.85 : 0.75),
      wy = -hy + wr - 0.02;
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const fl =
          (e.flat | 0) &
          (1 <<
            ((sx > 0 ? 0 : 2) +
              (sz > 0
                ? 0
                : 1))); /* (version 81) a holed tyre sits flat on its rim: drawn only, the vehicle is one box and does not sink */
        part(
          sx * wx,
          fl ? -hy + wr * 0.62 : wy,
          sz * (hz - 0.08),
          fl ? wr * 1.08 : wr,
          fl ? 0.12 : 0.1,
          fl ? wr * 0.62 : wr,
          4 /* a disc with nearly flat ends: a tyre, where the round limb bulged out like a ball */,
          tyre,
          MAT.GEAR,
          HPI,
        );
        // (drawn only) the wheel's steel rim and hub on its outer face, and the dark of the arch it sits in
        const wyc = fl ? -hy + wr * 0.62 : wy;
        part(
          sx * wx,
          wyc,
          sz * (hz + 0.05),
          wr * 0.6,
          0.014,
          wr * (fl ? 0.5 : 0.6),
          4,
          bt([0.6, 0.61, 0.64]),
          MAT.GEAR,
          HPI,
        );
        part(sx * wx, wyc, sz * (hz + 0.075), wr * 0.2, 0.012, wr * 0.2, 4, bt([0.14, 0.14, 0.15]), MAT.GEAR, HPI);
        part(
          sx * wx,
          wy + wr * 0.35,
          sz * (hz + 0.003),
          wr * 1.2,
          wr * 0.95,
          0.004,
          ELL,
          [0.02, 0.02, 0.025],
          MAT.PLAIN,
        );
      }
    part(hx + 0.01, -hy + 0.25, 0, 0.02, 0.08, hz * 0.9, BOXS, [0.2, 0.2, 0.2], MAT.METAL);
    part(-hx - 0.01, -hy + 0.25, 0, 0.02, 0.08, hz * 0.9, BOXS, [0.2, 0.2, 0.2], MAT.METAL);
    if (e.van) {
      part(hx + 0.006, hy * 0.45, 0, 0.006, hy * 0.3, hz * 0.85, BOXS, gl(2), MAT.METAL);
      part(hx - 0.7, hy * 0.45, hz + 0.006, 0.45, hy * 0.3, 0.006, BOXS, gl(0), MAT.METAL);
      part(hx - 0.7, hy * 0.45, -hz - 0.006, 0.45, hy * 0.3, 0.006, BOXS, gl(1), MAT.METAL);
    }
    for (const sz of [-1, 1])
      part(
        hx + 0.012,
        e.van ? -hy + 0.75 : hy * 0.3,
        sz * (hz - 0.2),
        0.01,
        0.06,
        0.12,
        BOXS,
        [0.95, 0.92, 0.75],
        MAT.METAL,
      );
    // (drawn only) what a vehicle carries on its skin: tail lamps, a grille, number plates, door handles, mirrors, and a van's wipers and rear door
    const ly = e.van ? -hy + 0.75 : hy * 0.3,
      chrome = bt([0.5, 0.51, 0.53]),
      blk = [0.04, 0.04, 0.045];
    for (const sz of [-1, 1]) {
      part(-hx - 0.012, ly, sz * (hz - 0.16), 0.01, 0.07, 0.09, BOXS, bt([0.5, 0.05, 0.04]), MAT.METAL); // tail lamp
      part(-hx - 0.013, ly - 0.1, sz * (hz - 0.16), 0.01, 0.025, 0.09, BOXS, bt([0.75, 0.4, 0.08]), MAT.METAL);
      const dx = e.van ? hx - 1.3 : -hx * 0.05,
        dy = e.van ? hy * 0.12 : hy * 0.62;
      part(dx, dy, sz * (hz + 0.012), 0.07, 0.016, 0.012, SOFT, chrome, MAT.METAL); // door handle
      if (!e.van) part(dx - hx * 0.42, dy, sz * (hz + 0.012), 0.07, 0.016, 0.012, SOFT, chrome, MAT.METAL);
      const mx = e.van ? hx - 0.22 : hx * 0.32,
        my = e.van ? hy * 0.3 : hy - 0.02;
      part(mx, my, sz * (hz + 0.07), 0.025, 0.07, 0.05, SOFT, e.van ? blk : bt(dk), MAT.METAL); // mirror on its stalk
      part(mx, my - 0.03, sz * (hz + 0.02), 0.015, 0.015, 0.03, BOXS, blk, MAT.METAL);
    }
    part(hx + 0.012, ly, 0, 0.008, 0.075, hz - 0.42, BOXS, blk, MAT.METAL); // grille
    for (let i = -1; i <= 1; i++) part(hx + 0.02, ly + i * 0.045, 0, 0.004, 0.008, hz - 0.44, BOXS, chrome, MAT.METAL);
    for (const sx of [-1, 1])
      part(sx * (hx + 0.032), -hy + 0.25, 0, 0.004, 0.055, 0.2, BOXS, bt([0.78, 0.77, 0.68]), MAT.PLAIN); // number plate on the bumper
    if (e.van) {
      for (const sz of [-1, 1])
        part(hx + 0.014, hy * 0.24, sz * hz * 0.38, 0.004, 0.012, hz * 0.3, BOXS, blk, MAT.METAL, 0); // wipers
      part(-hx - 0.006, 0, 0, 0.004, hy * 0.86, 0.012, BOXS, [0.02, 0.02, 0.025], MAT.PLAIN); // the rear doors' split
      for (const sz of [-1, 1]) part(-hx - 0.014, -hy * 0.05, sz * 0.09, 0.01, 0.09, 0.016, SOFT, chrome, MAT.METAL); // and their handles
    }
  }
  // ---- lights: dynamic ones first, then the nearest lamps ----
  const LQ = [];
  function addLight(x, y, z, r, cr, cg, cb, prio) {
    LQ.push([x, y, z, r, cr, cg, cb, prio || 0]);
  }

  // ---- static dressing built once per map ----
  // (version 187) THE WHOLE TOWN (game/sectors.js): the dressing of the place he is in and of the place either side of it, each laid along the road where it
  // stands, and made again each time he goes on into the next place
  function build(g) {
    if (g.s.secs && !build.sub) {
      const D = [],
        L = [],
        M0 = g.M,
        cur = g.s.sec;
      build.sub = 1;
      try {
        for (let j = 0; j < g.s.secs.length; j++) {
          const off = Gm.secOff(g.s, j, cur),
            oz = off[1],
            ox = off[0];
          if (Math.abs(oz) > Gm.SEC.P + 1 || Math.abs(ox) > Gm.SEC.P + 1) continue; /* (version 188) the places round him, up to eight of them */
          g.M = g.s.secs[j].M;
          build.lamps = j === cur;
          const B = build(g);
          for (const d of B.decor) (d[2] += oz), (d[0] += ox), D.push(d);
          for (const l of B.lamps) (j === cur || ((l[2] += oz), (l[0] += ox)), L.push(l));
        }
      } finally {
        g.M = M0;
        build.sub = 0;
      }
      return { decor: D, lamps: L, scorch: [], seed: g.s.seed };
    }
    const M = g.M,
      D = [],
      L = [];
    const box = (x, y, z, sx, sy, sz, col, mat, alpha, shape) =>
      D.push([x, y, z, sx, sy, sz, shape || 0, col[0], col[1], col[2], mat, alpha === undefined ? 1 : alpha]);
    const FLOOR = {
      prison: [0.33, 0.33, 0.38],
      barracks: [0.4, 0.36, 0.32],
      office: [0.32, 0.37, 0.45],
      freezer: [0.3, 0.45, 0.5],
    };
    const LAMP = {
      prison: [0.95, 0.97, 1.0],
      barracks: [1.0, 0.68, 0.36],
      office: [1.0, 0.78, 0.5],
      freezer: [0.35, 0.95, 0.85],
    };
    for (const r of M.rooms) {
      box(
        (r.x0 + r.x1) / 2,
        0.004,
        (r.z0 + r.z1) / 2,
        (r.x1 - r.x0) / 2,
        0.012,
        (r.z1 - r.z0) / 2,
        FLOOR[r.role] || [0.35, 0.35, 0.4],
        MAT.FLOOR,
      );
      const c = LAMP[r.role] || [1, 0.7, 0.4];
      for (const [cx, cz, ox, oz] of [
        [r.x0, r.z0, -1, -1],
        [r.x1, r.z1, 1, 1],
      ]) {
        box(cx, 3.3, cz, 0.06, 0.32, 0.06, [0.15, 0.17, 0.2], MAT.METAL);
        box(cx + ox * 0.25, 3.6, cz + oz * 0.25, 0.3, 0.035, 0.035, [0.15, 0.17, 0.2], MAT.METAL);
        box(cx + ox * 0.5, 3.52, cz + oz * 0.5, 0.13, 0.1, 0.13, c, MAT.EMIS, 1, 1);
        L.push([cx + ox * 0.9, 3.3, cz + oz * 0.9, 9, c[0] * 0.95, c[1] * 0.95, c[2] * 0.95]);
      }
      L.push([r.cx, 2.4, r.cz, 6, c[0] * 0.45, c[1] * 0.45, c[2] * 0.45]);
    }
    for (const b of M.blocks) {
      if (b.role === 'yard')
        box(
          (b.x0 + b.x1) / 2,
          0.004,
          (b.z0 + b.z1) / 2,
          (b.x1 - b.x0) / 2 - 0.9,
          0.012,
          (b.z1 - b.z0) / 2 - 0.9,
          [0.3, 0.32, 0.37],
          MAT.FLOOR,
          2,
        );
      if (b.role === 'depot')
        box(
          (b.x0 + b.x1) / 2,
          0.004,
          (b.z0 + b.z1) / 2,
          (b.x1 - b.x0) / 2 - 1.2,
          0.012,
          (b.z1 - b.z0) / 2 - 1.2,
          [0.37, 0.39, 0.44],
          MAT.FLOOR,
        );
      if (b.role === 'yard' || b.role === 'depot')
        L.push([(b.x0 + b.x1) / 2, 5.5, (b.z0 + b.z1) / 2, 11, 0.75, 0.6, 0.38]);
    }
    M.gates.forEach((gt, i) => {
      const alongX = i < 2;
      for (const sgn of [-1, 1]) {
        const x = gt[0] + (alongX ? sgn * 1.66 : 0),
          z = gt[1] + (alongX ? 0 : sgn * 1.66);
        box(x, 1.55, z, 0.07, 1.55, 0.07, [0.2, 0.22, 0.26], MAT.METAL);
        box(x, 3.18, z, 0.12, 0.09, 0.12, [1, 0.82, 0.5], MAT.EMIS, 1, 1);
      }
      L.push([gt[0], 3.0, gt[1], 8, 1.0, 0.8, 0.5]);
    });
    for (const l of M.lz) {
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        box(l[0] + Math.cos(a) * 2.8, 0.1, l[1] + Math.sin(a) * 2.8, 0.07, 0.1, 0.07, [0.3, 1, 0.55], MAT.EMIS, 1, 1);
      }
      L.push([l[0], 1.6, l[1], 6.5, 0.2, 0.85, 0.45]);
    }
    if (g.s.yard && M.lay && M.lay.road) {
      // THE ROAD AND THE FORECOURT (version 104; drawn only, the ground under them is the same ground): old asphalt the length of the map with a broken middle line and
      // worn edge lines, the forecourt's concrete, and the two pump islands' kerbs
      const rd = M.lay.road,
        HHm = g.s.secs ? Gm.SEC.P / 2 : Gm.MAPH / 2,
        ASPH = [0.17, 0.18, 0.2],
        PAINTW = [0.78, 0.76, 0.66];
      box(rd.x, 0.006, 0, rd.hw, 0.012, HHm, ASPH, MAT.FLOOR);
      for (const sg of [-1, 1]) box(rd.x + sg * (rd.hw - 0.25), 0.018, 0, 0.06, 0.004, HHm, PAINTW, MAT.FLOOR, 0.8);
      for (let z = -HHm + 1.5; z < HHm; z += 9)
        box(rd.x, 0.018, z, 0.07, 0.004, 1.5, [0.85, 0.7, 0.25], MAT.FLOOR, 0.85);
      const T = M.lay.sta;
      if (T) {
        const fc = M.lay.res[1];
        if (fc)
          box(
            (fc[0] + fc[2]) / 2,
            0.006,
            (fc[1] + fc[3]) / 2,
            (fc[2] - fc[0]) / 2,
            0.012,
            (fc[3] - fc[1]) / 2,
            [0.42, 0.42, 0.42],
            MAT.FLOOR,
          );
        for (const q of T.islands) {
          box(q[0], 0.06, q[1], q[2] + 0.08, 0.06, q[3] + 0.08, [0.6, 0.58, 0.5], MAT.WALL);
          box(q[0], 0.121, q[1], q[2] + 0.081, 0.003, 0.12, [0.85, 0.7, 0.2], MAT.FLOOR);
        }
      }
    }
    if (g.s.yard) {
      // THE YARD'S WALL LAMPS (drawn only; nothing in the game sees or hides by them): two old sodium lamps on the inner face of each long wall, each a small
      // bracket and bulb fixed to the real wall, throwing a warm pool on the snow. Only the lamps near the view are lit each frame.
      const F = g.w.F,
        I = g.w.I;
      for (let b = 0; b < g.w.n; b++) {
        if (I[b * NI + IO.KD] !== K.WALL || !(I[b * NI + IO.FL] & FL.F_STATIC)) continue;
        if (g.s.secs && (!build.lamps || Math.abs(F[b * S + 2]) > 1.5 * Gm.SEC.P || ((g.s.town.cols || 1) > 1 && Math.abs(F[b * S]) > 1.5 * Gm.SEC.P))) continue; /* in the town: the walls of the three places round him, once */
        const o = b * S,
          hx = F[o + O.HX],
          hy = F[o + O.HY],
          hz = F[o + O.HZ],
          alongX = hx > hz,
          len = alongX ? hx : hz;
        if (len < 8) continue;
        const top = F[o + 1] + hy;
        for (const k of [-0.5, 0.5]) {
          const ix = alongX ? 0 : -Math.sign(F[o]) || 1,
            iz = alongX ? -Math.sign(F[o + 2]) || 1 : 0,
            th = alongX ? hz : hx,
            x = F[o] + (alongX ? k * len : ix * (th + 0.09)),
            z = F[o + 2] + (alongX ? iz * (th + 0.09) : k * len);
          box(x, top - 0.16, z, alongX ? 0.11 : 0.09, 0.05, alongX ? 0.09 : 0.11, [0.13, 0.14, 0.16], MAT.METAL);
          box(x + ix * 0.02, top - 0.25, z + iz * 0.02, 0.07, 0.045, 0.07, [1, 0.74, 0.38], MAT.EMIS, 1, 1);
          L.push([x + ix * 1.6, top + 0.3, z + iz * 1.6, 10.5, 2.3, 1.25, 0.5]);
        }
      }
    }
    return { decor: D, lamps: L, scorch: [], seed: g.s.seed };
  }

  // ---- particles ----
  const PN = 2600;
  const P = { buf: new Float32Array(PN * 8), n: 0, nAlpha: 0 };
  const parts = [];
  const flakes = [];
  for (let i = 0; i < 300; i++) flakes.push([Math.random(), Math.random(), Math.random(), 0.6 + Math.random() * 0.8]);
  const flashes = [];
  function spawn(x, y, z, vx, vy, vz, life, size, r, g, b, a, add, grav, grow) {
    if (parts.length < 1800)
      parts.push({ x, y, z, vx, vy, vz, life, t: 0, size, r, g, b, a, add: !!add, grav: grav || 0, grow: grow || 0 });
  }
  function fxPuff(x, y, z, n, sc, r, g, b) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283,
        v = (0.4 + Math.random() * 1.4) * sc;
      spawn(
        x,
        y + 0.05,
        z,
        Math.cos(a) * v,
        0.4 + Math.random() * 1.2 * sc,
        Math.sin(a) * v,
        0.5 + Math.random() * 0.5,
        0.25 * sc + Math.random() * 0.2,
        r || 0.9,
        g || 0.94,
        b || 1,
        0.5,
        false,
        -1.5,
        0.8,
      );
    }
  }
  // (version 81) a fuel fire r metres across: flames rising from all over it, sparks, and smoke above; called each frame with the frame's length
  function fxFire(x, z, r, dt) {
    const n = Math.min(14, 2 + r * 5) * dt * 30;
    for (let i = Math.random() < n - Math.floor(n) ? -1 : 0; i < Math.floor(n); i++) {
      const a = Math.random() * 6.283,
        d = Math.sqrt(Math.random()) * r,
        px = x + Math.cos(a) * d,
        pz = z + Math.sin(a) * d,
        hot = Math.random();
      spawn(
        px,
        0.08,
        pz,
        (Math.random() - 0.5) * 0.4,
        1.2 + Math.random() * (1.4 + r),
        (Math.random() - 0.5) * 0.4,
        0.45 + Math.random() * 0.5,
        0.22 + r * 0.16 + Math.random() * 0.2,
        1,
        0.45 + hot * 0.4,
        0.08 + hot * 0.15,
        0.85,
        true,
        1.2,
        0.5,
      );
      if (Math.random() < 0.25)
        spawn(
          px,
          0.9 + r,
          pz,
          (Math.random() - 0.5) * 0.5,
          1.4 + Math.random(),
          (Math.random() - 0.5) * 0.5,
          1.6 + Math.random() * 1.2,
          0.5 + r * 0.3,
          0.1,
          0.1,
          0.11,
          0.5,
          false,
          0.5,
          1.4,
        );
      if (Math.random() < 0.06)
        spawn(
          px,
          0.3,
          pz,
          (Math.random() - 0.5) * 2,
          2 + Math.random() * 3,
          (Math.random() - 0.5) * 2,
          0.6,
          0.04,
          1,
          0.8,
          0.3,
          1,
          true,
          -6,
          0,
        );
    }
  }
  function fxSpark(x, y, z, n, r, g, b) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283,
        v = 2 + Math.random() * 5;
      spawn(
        x,
        y,
        z,
        Math.cos(a) * v,
        1 + Math.random() * 4,
        Math.sin(a) * v,
        0.25 + Math.random() * 0.35,
        0.09,
        r,
        g,
        b,
        1,
        true,
        -12,
        0,
      );
    }
  }
  // GREEN BLOOD (drawn only; the simulation never sees it). Each drop is thrown from the wound and flies under real gravity (9.8 m/s/s) with a little air drag;
  // where one lands on the ground it leaves a stain. Out of an exit wound the spray goes on along the round's line; at an entry it is a smaller splash back
  // toward the shooter. How many drops and how fast scale with the energy the round lost in the part. Colours and counts are my choices.
  const ZBLOOD = [0.24, 0.42, 0.07];
  function fxBlood(x, y, z, dx, dy, dz, n, sp, SC, back) {
    for (let i = 0; i < n; i++) {
      const s = sp * (0.3 + Math.random() * 0.9),
        j = back ? 0.9 : 0.45,
        ex = dx + (Math.random() - 0.5) * 2 * j,
        ey = dy + (Math.random() - 0.3) * 2 * j,
        ez = dz + (Math.random() - 0.5) * 2 * j,
        l = Math.hypot(ex, ey, ez) || 1,
        k = Math.random() * 0.35;
      if (parts.length < 1800)
        parts.push({
          x,
          y,
          z,
          vx: (ex / l) * s,
          vy: (ey / l) * s,
          vz: (ez / l) * s,
          life: 2.5,
          t: 0,
          size: 0.035 + Math.random() * 0.05,
          r: ZBLOOD[0] * (0.8 + k),
          g: ZBLOOD[1] * (0.8 + k),
          b: ZBLOOD[2],
          a: 0.95,
          add: false,
          grav: -9.8,
          grow: 0,
          drop: 1,
          stain: SC || null,
        });
    }
  }
  // (version 74) a bigger-looking blast, drawn only: a white core flash, a fireball that rolls up, sparks, snow and earth thrown out and falling back
  // under gravity, and a dark smoke column that lingers several seconds. Counts, sizes and colours are my choices; the simulation never sees them.
  function fxBlast(x, z, r, SC) {
    for (let i = 0; i < 14; i++)
      spawn(
        x,
        0.5 + Math.random() * 0.6,
        z,
        (Math.random() - 0.5) * 2,
        1 + Math.random() * 2,
        (Math.random() - 0.5) * 2,
        0.12 + Math.random() * 0.1,
        1.6 + Math.random() * 1.2,
        1,
        0.97,
        0.85,
        0.9,
        true,
        0,
        1.6,
      );
    for (let i = 0; i < 90; i++) {
      const a = Math.random() * 6.283,
        v = Math.random() * r * 2.2,
        up = 1.5 + Math.random() * 6;
      spawn(
        x,
        0.3 + Math.random() * 0.6,
        z,
        Math.cos(a) * v,
        up,
        Math.sin(a) * v,
        0.35 + Math.random() * 0.55,
        0.8 + Math.random() * 1.2,
        1,
        0.35 + Math.random() * 0.4,
        0.06,
        0.45,
        true,
        -1.5,
        1.6,
      );
    }
    for (let i = 0; i < 30; i++) {
      /* the smoke: 30 puffs from dark at the heart to grey-brown at the edge, thin enough to see through (70 near-black ones made one solid black mass, and a lot of drawing over drawing for a phone) */ const a =
          Math.random() * 6.283,
        v = Math.random() * r * 0.9,
        dk = 0.13 + Math.random() * 0.2;
      spawn(
        x + Math.cos(a) * Math.random() * 0.8,
        0.4 + Math.random() * 1.2,
        z + Math.sin(a) * Math.random() * 0.8,
        Math.cos(a) * v,
        1.2 + Math.random() * 3,
        Math.sin(a) * v,
        2.2 + Math.random() * 2.6,
        1.0 + Math.random() * 1.2,
        dk * 1.08,
        dk,
        dk * 0.95,
        0.42,
        false,
        0.35,
        1.8,
      );
    }
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * 6.283,
        v = 3 + Math.random() * 9,
        snow = Math.random() < 0.55,
        c = snow ? 0.85 + Math.random() * 0.15 : 0.12 + Math.random() * 0.12;
      spawn(
        x,
        0.15,
        z,
        Math.cos(a) * v,
        3 + Math.random() * 7,
        Math.sin(a) * v,
        1.2 + Math.random() * 1.2,
        0.05 + Math.random() * 0.1,
        c,
        snow ? c : c * 0.8,
        snow ? Math.min(1, c * 1.05) : c * 0.6,
        1,
        false,
        -9.8,
        0,
      );
    } /* snow and earth thrown up by the blast */
    for (let i = 0; i < 90; i++) {
      const a = Math.random() * 6.283,
        v = 5 + Math.random() * 14;
      spawn(
        x,
        0.5,
        z,
        Math.cos(a) * v,
        1 + Math.random() * 6,
        Math.sin(a) * v,
        0.25 + Math.random() * 0.45,
        0.11,
        1,
        0.75,
        0.3,
        1,
        true,
        -9.8,
        0,
      );
    }
    fxPuff(x, 0, z, 40, 3.2);
    flashes.push({ x, y: 1.5, z, r: r * 6, c: [2.2, 1.5, 0.8], t: 0, life: 0.9 });
    flashes.push({ x, y: 0.6, z, r: r * 2.5, c: [3, 2.6, 2], t: 0, life: 0.18 });
    if (SC) {
      SC.scorch.push([x, z, r * 0.8]);
      if (SC.scorch.length > 12) SC.scorch.shift();
    }
  }
  function fxMuzzle(x, y, z, dx, dz, enemy) {
    for (let i = 0; i < 7; i++)
      spawn(
        x + dx * 0.3,
        y,
        z + dz * 0.3,
        dx * (3 + Math.random() * 6) + (Math.random() - 0.5) * 2,
        Math.random() * 1.5,
        dz * (3 + Math.random() * 6) + (Math.random() - 0.5) * 2,
        0.08 + Math.random() * 0.1,
        0.3,
        1,
        0.8,
        0.4,
        1,
        true,
        0,
        0,
      );
    flashes.push({
      x: x + dx * 0.5,
      y: y + 0.3,
      z: z + dz * 0.5,
      r: 7,
      c: enemy ? [1.4, 0.7, 0.35] : [1.2, 1.0, 0.6],
      t: 0,
      life: 0.12,
    });
  }
  const SNOW = { t: 0, x: 0, z: 0 };
  function updateParticles(dt, cam) {
    let n = 0;
    const B = P.buf;
    // pass 0: alpha-blended (snow, smoke, puffs); pass 1: additive
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.t += dt;
      if (p.t >= p.life) {
        parts[i] = parts[parts.length - 1];
        parts.pop();
        continue;
      }
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.drop) {
        const dr = 1 - 0.4 * dt;
        p.vx *= dr;
        p.vy *= dr;
        p.vz *= dr;
        if (p.y < 0.03) {
          if (p.stain) {
            const S2 = p.stain.splat || (p.stain.splat = []);
            S2.push([p.x, p.z, p.size * (1.2 + Math.random() * 1.6), p.r, p.g, p.b]);
            if (S2.length > 600) S2.shift();
          }
          parts[i] = parts[parts.length - 1];
          parts.pop();
        }
        continue;
      }
      if (p.y < 0.03) {
        p.y = 0.03;
        p.vy *= -0.3;
        p.vx *= 0.6;
        p.vz *= 0.6;
      }
      if (!p.add) {
        p.vx *= 1 - 2.5 * dt;
        p.vz *= 1 - 2.5 * dt;
      }
    }
    const put = (x, y, z, r, g, b, a, sz) => {
      if (n >= PN) return;
      const k = n * 8;
      B[k] = x;
      B[k + 1] = y;
      B[k + 2] = z;
      B[k + 3] = r;
      B[k + 4] = g;
      B[k + 5] = b;
      B[k + 6] = a;
      B[k + 7] = sz;
      n++;
    };
    // falling snow, wrapped in a box around the view
    const R = Math.min(34, cam.zoom * 1.6 + 6),
      now = performance.now() * 0.001;
    {
      const gg = G.app && G.app.A && G.app.A.g,
        wd = gg && G.game.windAt ? G.game.windAt(gg) : null,
        dts = Math.min(0.1, now - (SNOW.t || now));
      SNOW.t = now;
      SNOW.x += (wd ? wd[0] : 0.9) * dts;
      SNOW.z += (wd ? wd[1] : 0.35) * dts;
    } /* the snow rides the wind */
    for (const f of flakes) {
      const fall = (f[1] - now * 0.11 * f[3]) % 1,
        y = ((fall + 1) % 1) * 11;
      let x = (f[0] * 2 * R + SNOW.x + Math.sin(now * 0.7 + f[2] * 9) * 0.4 - cam.tx) % (2 * R);
      if (x < 0) x += 2 * R;
      let z = (f[2] * 2 * R + SNOW.z - cam.tz) % (2 * R);
      if (z < 0) z += 2 * R;
      put(cam.tx + x - R, y, cam.tz + z - R, 0.92, 0.96, 1, 0.55, 0.07 * f[3]);
    }
    for (const p of parts) if (!p.add && p.drop) put(p.x, p.y, p.z, p.r, p.g, p.b, p.a, p.size);
    for (const p of parts)
      if (!p.add && !p.drop) {
        const k = p.t / p.life;
        put(p.x, p.y, p.z, p.r, p.g, p.b, p.a * (1 - k) * Math.min(1, k * 8), p.size * (1 + p.grow * k));
      }
    P.nAlpha = n;
    for (const p of parts)
      if (p.add) {
        const k = p.t / p.life;
        put(p.x, p.y, p.z, p.r, p.g, p.b, p.a * (1 - k * k), p.size * (1 + p.grow * k));
      }
    P.n = n;
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i];
      f.t += dt;
      if (f.t >= f.life) flashes.splice(i, 1);
    }
    return P;
  }

  // (version 187) the whole town's world has been moved along the road by dz (game/sectors.js): what the page itself keeps of places goes with it
  const DRAWFAR = 70; // m along the road from the view: further than this nothing of the town is drawn (my number)
  function shift(SC, g, dz, dx) {
    dx = dx || 0;
    for (const p of parts) (p.z += dz), (p.x += dx);
    for (const f of flashes) if (f.z != null) (f.z += dz), (f.x += dx);
    for (const k of ['scorch', 'marks', 'splat', 'tracks']) for (const q of SC[k] || []) if (Array.isArray(q)) (q[1] += dz), (q[0] += dx);
    LASTP.clear();
    const B = build(g);
    SC.decor = B.decor;
    SC.lamps = B.lamps;
  }
  // ---- fill the renderer's instance list ----
  function fill(R, SC, g, prevF, alpha, t, cam, opt) {
    RR = R;
    R.begin();
    ghost = null;
    LQ.length = 0;
    for (const P of g.s.pools || [])
      if (P.fire && P.L > 0) {
        const r = Math.sqrt((P.L * 0.001) / 0.002 / Math.PI);
        addLight(P.x, 0.9 + r * 0.5, P.z, 5 + r * 5, 1.3, 0.62 + 0.1 * Math.sin(t / 60 + P.x), 0.2, 3);
      } /* (version 81) a fuel fire lights the yard round it, flickering */
    for (const e of g.s.ents)
      if (e.lit && e.b != null)
        addLight(g.w.F[e.b * S], 1.0, g.w.F[e.b * S + 2], 5, 1.3, 0.62 + 0.1 * Math.sin(t / 50 + e.id), 0.2, 3); // a body alight
    const w = g.w,
      F = w.F,
      I = w.I;
    CF = F;
    CP = prevF;
    CA = alpha;
    CSC = SC;
    CAMT = cam && cam.tx != null ? cam : null;
    CT = t;
    if (SC.blobs) SC.blobs.length = 0;
    R.map[0] = Gm.MAPW / 2;
    R.map[1] = Gm.MAPH / 2;
    const cull = !!(cam && cam.right && cam.up && cam.halfW > 0 && !(opt && opt.noCull)),
      cr = cull ? cam.right : null,
      cu = cull ? cam.up : null,
      pv = cull && cam.persp ? viewCone(cam) : null;
    hillDrawnT = -1; // the hill surface goes in once each time the scene is filled
    const far = g.s.secs && cam ? DRAWFAR : 0,
      farX = far && (g.s.town.cols || 1) > 1,
      camX = cam ? cam.tx : 0,
      camZ = cam ? cam.tz : 0;
    for (let pass = 0; pass < 2; pass++) {
      for (let b = 0; b < w.n; b++) {
        const fl = I[b * NI + IO.FL];
        if (!(fl & FL.F_ACTIVE)) continue;
        if (far && (F[b * S + 2] - camZ > far || camZ - F[b * S + 2] > far) && F[b * S + O.HZ] < 10) continue;
        if (farX && (F[b * S] - camX > far || camX - F[b * S] > far) && F[b * S + O.HX] < 10) continue; /* (version 187) the whole town: nothing further along the road than DRAWFAR is drawn */
        const isOp = I[b * NI + IO.KD] === K.OP;
        if ((pass === 0) !== isOp) continue;
        setBody(F, prevF, alpha, b, fl & FL.F_STATIC);
        if (cull && !isOp) {
          // OUT OF THE PICTURE (drawn only): a body further outside the view than its own size plus 6 m (room for its moon shadow and its light to reach in) is not drawn at all
          const ext = Math.hypot(F[b * S + O.HX], F[b * S + O.HY], F[b * S + O.HZ]) + 6,
            dx = bx - cam.tx,
            dz = bz - cam.tz;
          if (
            Math.abs(cr[0] * dx + cr[2] * dz) > cam.halfW + ext ||
            Math.abs(cu[0] * dx + cu[1] * by + cu[2] * dz) > cam.halfH + ext
          )
            continue;
          if (pv && !inCone(pv, bx, by, bz, ext)) continue; /* (version 163) the chase camera: nor is one behind the lens or off to its sides */
        }
        drawBody(g, w, b, t, opt);
      }
      if (pass === 0) {
        R.nOps = R.n;
        R.mOps = R.mn | 0;
        R.silA = g.s.hide ? 0.14 : 0.5; // (version 120) under the box or shut in, his see-through shape is faint, so the box or the place shows
      }
    }
    for (const d of SC.decor)
      R.push(d[0], d[1], d[2], 0, 0, 0, 1, d[3], d[4], d[5], d[6], d[7], d[8], d[9], d[10], d[11]);
    // mast beacon and container cable
    for (const e of g.s.ents) {
      if (e.t === 'mast') {
        const b = e.segs[e.segs.length - 1];
        if (I[b * NI + IO.FL] & FL.F_ACTIVE) {
          setBody(F, prevF, alpha, b, false);
          rot(0, F[b * S + O.HY] + 0.12, 0);
          const on = Math.sin(t * 0.004) > 0 && e.st === ST.OK;
          R.push(
            bx + T[0],
            by + T[1],
            bz + T[2],
            0,
            0,
            0,
            1,
            0.13,
            0.13,
            0.13,
            1,
            on ? 1 : 0.25,
            0.1,
            0.08,
            MAT.EMIS,
            1,
          );
          if (on) addLight(bx + T[0], by + T[1], bz + T[2], 7, 0.9, 0.12, 0.1, 1);
        }
      }
      if (e.t === 'cont' && I[e.b * NI + IO.FL] & FL.F_ACTIVE) {
        setBody(F, prevF, alpha, e.b, false);
        const top = by + F[e.b * S + O.HY];
        if (by > 3.6 && top < 6.4)
          R.push(bx, (top + 6.4) / 2, bz, 0, 0, 0, 1, 0.035, (6.4 - top) / 2, 0.035, 0, 0.1, 0.1, 0.12, MAT.METAL, 1);
      }
    }
    // lights
    for (const f of flashes) {
      const k = 1 - f.t / f.life;
      addLight(f.x, f.y, f.z, f.r, f.c[0] * k, f.c[1] * k, f.c[2] * k, 5);
    }
    const lamps = SC.lamps.map((l) => [l, (l[0] - cam.tx) ** 2 + (l[2] - cam.tz) ** 2]).sort((a, b) => a[1] - b[1]);
    LQ.sort((a, b) => b[7] - a[7]);
    const nd = Math.min(LQ.length, 6);
    for (let i = 0; i < nd; i++) {
      const l = LQ[i];
      R.light(l[0], l[1], l[2], l[3], l[4], l[5], l[6]);
    }
    const fl = Math.hypot(cam.back[0], cam.back[2]) || 1,
      vd = cam.halfH / cam.back[1];
    for (let i = 0; i < lamps.length && R.nLights < MAXL && !(opt && opt.noLamps); i++) {
      const l = lamps[i][0],
        dx = l[0] - cam.tx,
        dz = l[2] - cam.tz;
      if (Math.abs(dx * cam.right[0] + dz * cam.right[2]) > cam.halfW + l[3] * 0.9) continue;
      if (pv && !inCone(pv, l[0], l[1], l[2], l[3] * 0.9)) continue; /* (version 163) the chase camera: a lamp whose light cannot reach what the lens sees is left unlit */
      if (Math.abs(dx * cam.back[0] + dz * cam.back[2]) / fl > vd + l[3] * 0.9)
        continue; /* a lamp whose light cannot reach the view is left unlit, so it costs nothing */
      R.light(l[0], l[1], l[2], l[3], l[4], l[5], l[6]);
    }
  }
  // (version 163) THE CHASE CAMERA'S VIEW, for leaving out what it cannot see (drawn only): the lens's eye, its axes, and how wide it sees each way.
  // A body is drawn when a ball round it of radius r reaches into the view; r is the body's size plus room for its moon shadow, as in the flat view.
  function viewCone(cam) {
    const e = cam.eyeAt(),
      tv = cam.ten,
      th = cam.ten * (cam.w / cam.h);
    return { e, r: cam.right, u: cam.up, b: cam.back, tv, th, kv: Math.sqrt(1 + tv * tv), kh: Math.sqrt(1 + th * th) };
  }
  function inCone(V, x, y, z, r) {
    const dx = x - V.e[0],
      dy = y - V.e[1],
      dz = z - V.e[2],
      zv = -(V.b[0] * dx + V.b[1] * dy + V.b[2] * dz);
    if (zv < -r) return false;
    const xv = V.r[0] * dx + V.r[1] * dy + V.r[2] * dz,
      yv = V.u[0] * dx + V.u[1] * dy + V.u[2] * dz;
    return Math.abs(xv) <= zv * V.th + r * V.kh && Math.abs(yv) <= zv * V.tv + r * V.kv;
  }
  // ghosts of the previewed result, appended after the solid instances
  function ghosts(R, g, gw, list, color, t) {
    RR = R;
    R.ghostStart = R.n;
    ghost = color;
    const I = gw.I;
    CF = gw.F;
    CP = null;
    CA = 1;
    for (const b of list) {
      if (!(I[b * NI + IO.FL] & FL.F_ACTIVE)) continue;
      setBody(gw.F, null, 1, b, true);
      drawBody(g, gw, b, t, null);
    }
    R.nGhost = R.n - R.ghostStart;
    ghost = null;
  }
  G.scene = {
    setGun,
    build,
    shift,
    fill,
    ghosts,
    updateParticles,
    fxPuff,
    fxSpark,
    fxFire,
    addLight,
    fxBlast,
    fxBlood,
    wound,
    fxMuzzle,
    spawn,
    flashes,
  };
})(typeof globalThis !== 'undefined' ? (globalThis.G = globalThis.G || {}) : this);
