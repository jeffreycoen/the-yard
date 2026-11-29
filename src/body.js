// ===== body.js : a person's body made of jointed parts, moved only by its own joints against the ground =====
// Sizes and weights are a 75 kg, 1.77 m adult (segment shares after Winter's tables). It is simulated at four times
// size with times doubled and masses x 64, which is the same motion as real size; BK and BM convert.
// Nothing here pushes the body from outside: every motion is a joint motor with a real limit pressing a part on the ground.
(function (G) {
  'use strict';
  const Mx = G.mech,
    Lb = Mx.lib,
    fm = G.core.fm,
    v3 = Lb.v3;
  const BK = 4,
    BM = 64,
    BT = BK * BM; // length, mass and torque factors (gravity is the same in both)
  // full sizes in metres (wide, tall, deep), mass in kg, grip (friction number) of the surface
  const SEG = {
    pelvis: [0.3, 0.18, 0.18, 11.0, 0.45],
    chest: [0.34, 0.44, 0.2, 26.3, 0.45],
    head: [0.16, 0.22, 0.19, 6.1, 0.4],
    uarm: [0.09, 0.3, 0.09, 1.8, 0.5],
    farm: [0.075, 0.26, 0.075, 1.2, 0.8],
    hand: [0.09, 0.17, 0.04, 0.45, 1.1],
    thigh: [0.14, 0.42, 0.14, 6.5, 0.45],
    shank: [0.1, 0.42, 0.1, 3.4, 0.45],
    foot: [0.1, 0.07, 0.26, 1.0, 1.0],
    shb: [0.08, 0.08, 0.08, 0.3, 0.45],
    hpb: [0.1, 0.1, 0.1, 0.5, 0.45],
    hyb: [0.1, 0.1, 0.1, 0.5, 0.45],
    akb: [0.06, 0.06, 0.06, 0.2, 0.45], // the small blocks inside shoulder and hip that give them two directions
  };
  // strongest turning force of each joint, newton metres, for an adult (design choices inside the measured human range)
  const TAU = {
    neck: 30,
    waist: 250,
    shA: 70,
    shF: 90,
    elbow: 70,
    wrist: 18,
    hipF: 200,
    hipA: 130,
    hipY: 60,
    knee: 220,
    ankle: 150,
    ankR: 40,
  };
  // how far each joint can turn, radians
  const LIM = {
    neck: [-0.6, 0.6],
    waist: [-0.5, 1.0],
    shA: [-0.3, 2.9],
    shF: [-3.0, 0.9],
    elbow: [-2.5, 0.02],
    wrist: [-1.2, 1.2],
    hipF: [-2.0, 0.4],
    hipA: [-0.3, 0.8],
    hipY: [-0.7, 0.7],
    ankR: [-0.45, 0.45],
    knee: [-0.02, 2.4],
    ankle: [-0.8, 0.6],
  };
  const AXX = v3(1, 0, 0),
    AXZ = v3(0, 0, 1),
    AXY = v3(0, 1, 0),
    REFY = v3(0, 1, 0),
    REFZ = v3(0, 0, 1);
  function boxI(m, hx, hy, hz) {
    return [(m / 3) * (hy * hy + hz * hz), (m / 3) * (hx * hx + hz * hz), (m / 3) * (hx * hx + hy * hy)];
  }
  function chainI(bodies, p, ax) {
    let I = 0;
    for (const b of bodies) {
      const c = boxI(b.mass, b.hx, b.hy, b.hz);
      I += c[0] * ax.x * ax.x + c[1] * ax.y * ax.y + c[2] * ax.z * ax.z;
      const dx = b.pos.x - p.x,
        dy = b.pos.y - p.y,
        dz = b.pos.z - p.z,
        d = dx * ax.x + dy * ax.y + dz * ax.z;
      I += b.mass * (dx * dx + dy * dy + dz * dz - d * d);
    }
    return I;
  }
  let CID = 1,
    KPD = 3,
    VM = 16,
    WMAX = 4; // WMAX: a joint's top turning speed, 8 radians a second real time (a design choice, on the slow side of a living person)
  function build(world, opt) {
    opt = opt || {};
    const cr = {
      id: CID++,
      zc: 1,
      joints: [],
      links: [],
      P: {},
      J: {},
      mode: 'limp',
      ph: 0,
      goal: null,
      load: {},
      t: 0,
      lost: {},
    };
    const part = (nm, seg, x, y, z) => {
      const s = SEG[seg];
      const b = Mx.addBody(world, {
        x: x * BK,
        y: y * BK,
        z: z * BK,
        hx: (s[0] * BK) / 2,
        hy: (s[1] * BK) / 2,
        hz: (s[2] * BK) / 2,
        mass: s[3] * BM,
        kind: 'zpart',
        friction: s[4],
        restitution: 0,
      });
      b.cr = cr.id;
      b.nm = nm;
      b.seg = seg;
      cr.links.push(b);
      cr.P[nm] = b;
      return b;
    };
    const hinge = (nm, kind, a, b, ax, x, y, z, distal, sgn) => {
      const p = v3(x * BK, y * BK, z * BK),
        tm = TAU[kind] * BT,
        I = chainI(
          distal.map((n) => cr.P[n]),
          p,
          ax,
        );
      const kp = (0.5 * tm) / ((KPD * Math.PI) / 180),
        kd = Math.min((kp * 6) / 120, 0.9 * I * 120);
      let lo = LIM[kind][0],
        hi = LIM[kind][1];
      if (sgn < 0) {
        const t = lo;
        lo = -hi;
        hi = -t;
      }
      const j = Mx.addHinge(
        cr,
        cr.P[a],
        cr.P[b],
        p,
        ax,
        ax === AXY ? REFZ : REFY,
        { kp, kd, kv: 0.02 * kd, tauMax: tm, Ichain: I },
        lo,
        hi,
        nm,
      );
      j.kind = kind;
      j.sgn = sgn || 1;
      j.tau0 = tm;
      j.vm = VM;
      j.wMax = WMAX;
      cr.J[nm] = j;
      return j;
    };
    part('pelvis', 'pelvis', 0, 0.99, 0);
    part('chest', 'chest', 0, 1.3, 0);
    part('head', 'head', 0, 1.65, 0.01);
    for (const [S, sx] of [
      ['L', 1],
      ['R', -1],
    ]) {
      const ax = sx * 0.215,
        hx = sx * 0.09;
      part(S + 'shb', 'shb', ax, 1.46, 0);
      part(S + 'uarm', 'uarm', ax, 1.31, 0);
      part(S + 'farm', 'farm', ax, 1.03, 0);
      part(S + 'hand', 'hand', ax, 0.815, 0);
      part(S + 'hyb', 'hyb', hx, 0.92, 0);
      part(S + 'hpb', 'hpb', hx, 0.92, 0);
      part(S + 'thigh', 'thigh', hx, 0.71, 0);
      part(S + 'shank', 'shank', hx, 0.29, 0);
      part(S + 'akb', 'akb', hx, 0.08, 0);
      part(S + 'foot', 'foot', hx, 0.035, 0.05);
    }
    hinge(
      'waist',
      'waist',
      'pelvis',
      'chest',
      AXX,
      0,
      1.08,
      0,
      ['chest', 'head', 'Luarm', 'Lfarm', 'Lhand', 'Ruarm', 'Rfarm', 'Rhand'],
      1,
    );
    hinge('neck', 'neck', 'chest', 'head', AXX, 0, 1.53, 0, ['head'], 1);
    for (const [S, sx] of [
      ['L', 1],
      ['R', -1],
    ]) {
      const ax = sx * 0.215,
        hx = sx * 0.09,
        arm = [S + 'uarm', S + 'farm', S + 'hand'],
        leg = [S + 'thigh', S + 'shank', S + 'foot'];
      hinge(S + 'shA', 'shA', 'chest', S + 'shb', AXZ, ax, 1.46, 0, arm, sx); // arm out sideways and up overhead
      hinge(S + 'shF', 'shF', S + 'shb', S + 'uarm', AXX, ax, 1.46, 0, arm, 1); // arm forward (minus) and back
      hinge(S + 'elbow', 'elbow', S + 'uarm', S + 'farm', AXX, ax, 1.16, 0, [S + 'farm', S + 'hand'], 1);
      hinge(S + 'wrist', 'wrist', S + 'farm', S + 'hand', AXX, ax, 0.9, 0, [S + 'hand'], 1);
      hinge(S + 'hipY', 'hipY', 'pelvis', S + 'hyb', AXY, hx, 0.92, 0, leg, sx); // leg turned out (plus for the left) or in
      hinge(S + 'hipA', 'hipA', S + 'hyb', S + 'hpb', AXZ, hx, 0.92, 0, leg, sx);
      hinge(S + 'hipF', 'hipF', S + 'hpb', S + 'thigh', AXX, hx, 0.92, 0, leg, 1);
      hinge(S + 'knee', 'knee', S + 'thigh', S + 'shank', AXX, hx, 0.5, 0, [S + 'shank', S + 'foot'], 1);
      hinge(S + 'ankle', 'ankle', S + 'shank', S + 'akb', AXX, hx, 0.08, 0, [S + 'foot'], 1);
      hinge(S + 'ankR', 'ankR', S + 'akb', S + 'foot', AXZ, hx, 0.08, 0, [S + 'foot'], sx); // sole rolled in or out
    }
    for (const S of ['L', 'R']) {
      // muscles span the real segments
      for (const n of ['hipY', 'hipA', 'hipF']) {
        cr.J[S + n].ma = cr.P.pelvis;
        cr.J[S + n].mb = cr.P[S + 'thigh'];
      }
      for (const n of ['ankle', 'ankR']) {
        cr.J[S + n].ma = cr.P[S + 'shank'];
        cr.J[S + n].mb = cr.P[S + 'foot'];
      }
      for (const n of ['shA', 'shF']) {
        cr.J[S + n].ma = cr.P.chest;
        cr.J[S + n].mb = cr.P[S + 'uarm'];
      }
    }
    // its own parts collide: balls along each part's length, radius its thinnest half-width. Parts that share a joint (or a joint's small block) do not test each other.
    for (const b of cr.links) {
      if (b.seg === 'shb' || b.seg === 'hyb' || b.seg === 'hpb' || b.seg === 'akb') continue;
      const h = [b.hx, b.hy, b.hz],
        r = Math.min(b.hx, b.hy, b.hz),
        ax = h.indexOf(Math.max(b.hx, b.hy, b.hz)),
        nA = Math.max(1, Math.min(b.seg === 'chest' ? 3 : 4, Math.round(h[ax] / r))),
        ax2 = b.seg === 'chest' || b.seg === 'pelvis' ? 0 : -1;
      b.sr = r;
      b.sph = [];
      b.sx = Math.hypot(b.hx, b.hy, b.hz);
      for (let i = 0; i < nA; i++)
        for (let k = 0; k < (ax2 >= 0 && ax2 !== ax ? 2 : 1); k++) {
          const q = [0, 0, 0];
          q[ax] = nA === 1 ? 0 : -(h[ax] - r) + (2 * (h[ax] - r) * i) / (nA - 1);
          if (ax2 >= 0 && ax2 !== ax) q[ax2] = (k ? 1 : -1) * (h[ax2] - r);
          b.sph.push(q);
        }
    }
    cr.noHit = {};
    {
      const nh = (a, b) => {
        const x = cr.P[a],
          y = cr.P[b];
        cr.noHit[x.id * 1000 + y.id] = 1;
        cr.noHit[y.id * 1000 + x.id] = 1;
      };
      nh('pelvis', 'chest');
      nh('chest', 'head');
      for (const S of ['L', 'R']) {
        nh('chest', S + 'uarm');
        nh(S + 'uarm', S + 'farm');
        nh(S + 'farm', S + 'hand');
        nh('pelvis', S + 'thigh');
        nh(S + 'thigh', S + 'shank');
        nh(S + 'shank', S + 'foot');
        nh('head', S + 'uarm');
      }
      nh('Lthigh', 'Rthigh');
    }
    cr.mass = cr.links.reduce((a, b) => a + b.mass, 0);
    (world.creatures || (world.creatures = [])).push(cr);
    return cr;
  }
  // move the whole body as one piece: turn it about an axis through the origin, then shift it (used once, to lay it down or stand it at its start)
  function place(cr, axis, ang, px, py, pz) {
    const q = Lb.qFromAxis(axis, ang),
      R = new Float64Array(9),
      t = v3();
    Lb.qToR(q, R);
    for (const b of cr.links) {
      Lb.rMulVec(R, b.pos, t);
      b.pos.x = t.x + px * BK;
      b.pos.y = t.y + py * BK;
      b.pos.z = t.z + pz * BK;
      const nq = { x: 0, y: 0, z: 0, w: 1 };
      Lb.qMul(nq, q, b.q);
      b.q = Lb.qNorm(nq);
      Lb.qToR(b.q, b.R);
      Lb.invInertiaWorld(b.R, b.invIb, b.invIw);
      b.v.x = b.v.y = b.v.z = 0;
      b.w.x = b.w.y = b.w.z = 0;
    }
  }
  function com(cr) {
    let x = 0,
      y = 0,
      z = 0,
      m = 0;
    for (const b of cr.links) {
      x += b.pos.x * b.mass;
      y += b.pos.y * b.mass;
      z += b.pos.z * b.mass;
      m += b.mass;
    }
    return [x / m / BK, y / m / BK, z / m / BK];
  }
  // which way the chest's head end points on the ground, and which way its front faces
  function frame(cr) {
    const R = cr.P.chest.R;
    return { ux: R[3], uy: R[4], uz: R[5], fx: R[6], fy: R[7], fz: R[8], sx: R[0], sy: R[1], sz: R[2] };
  }
  const set = (cr, nm, a) => {
    const j = cr.J[nm];
    if (j && !j.torn) j.target = a * (j.kind === 'shA' || j.kind === 'hipA' ? j.sgn : 1);
  };
  const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  // THE MOVER. Each step it sets where every joint should turn to: by the walk when it is up, by the found numbers when it is on the ground.
  function control(world, cr) {
    cr.t += world.dt;
    if (cr.mode === 'limp') return;
    if (cr.mode === 'hold') {
      for (const j of cr.joints) j.target = 0;
      return;
    }
    if (cr.mode === 'stand') {
      for (const j of cr.joints) j.target = 0;
      const y = fm.atan2(cr.P.pelvis.R[6], cr.P.pelvis.R[8]);
      const c = comV(cr),
        om = Math.sqrt(world.gravity / Math.max(1, c[1])),
        mx = (cr.P.Lfoot.pos.x + cr.P.Rfoot.pos.x) / 2,
        mz = (cr.P.Lfoot.pos.z + cr.P.Rfoot.pos.z) / 2,
        f = [fm.sin(y), fm.cos(y)],
        s = [fm.cos(y), -fm.sin(y)],
        ex = c[0] + c[3] / om - mx,
        ez = c[2] + c[4] / om - mz;
      rockets(world, cr, f, s, ((ex * f[0] + ez * f[1]) / BK) * 0.2, ((ex * s[0] + ez * s[1]) / BK) * 0.2);
      return;
    }
    if (cr.mode === 'walk') {
      walk(world, cr);
      return;
    }
    if (cr.mode === 'found') {
      if (cr.fp) found(world, cr);
      return;
    }
    if (cr.mode === 'keys') {
      if (cr.kp) keys(world, cr);
      return;
    }
  }
  // ---- one-off movements found by the engine (getting up) ----
  // Nothing here says how to get up. A movement is NK poses, each a target for every joint kind, with a time to reach it, both sides alike.
  // The numbers come from a search that rolls this body forward and keeps the set that ends with it highest and upright (rise.cjs).
  const NK = 5,
    KW = 13;
  function keys(world, cr) {
    const p = cr.kp,
      K = cr.ks || (cr.ks = { t: 0 });
    K.t += world.dt;
    let t = K.t,
      i = 0,
      d = 0;
    for (; i < NK; i++) {
      d = 0.3 + 2.2 * Math.max(0, Math.min(1, p[i * KW + 12]));
      if (t < d) break;
      t -= d;
    }
    const u = i >= NK ? 1 : t / d,
      a = Math.min(NK - 1, i),
      z = Math.max(0, a - 1);
    K.done = i >= NK;
    for (const j of cr.joints) {
      if (j.torn) continue;
      const k = KINDS.indexOf(j.kind),
        L = LIM[j.kind],
        mid = (L[0] + L[1]) / 2,
        half = (L[1] - L[0]) / 2;
      const v1 = Math.max(-1, Math.min(1, p[a * KW + k])),
        v0 = a === 0 ? v1 : Math.max(-1, Math.min(1, p[z * KW + k])),
        v = mid + half * (v0 + (v1 - v0) * u);
      j.target = MIRR[j.kind] ? v * j.sgn : v;
    }
  }

  // ---- upright walking ----
  // It walks as a falling body catches itself: each step the swing foot is sent to where the body's weight is about to be
  // (weight position plus its speed times the body's own tipping time), set back a little so that it keeps tipping forward at
  // the pace wanted. The standing hip holds the trunk upright, the standing knee holds the weight. All of it is joint motors.
  const WK = {
    lead: 0.4,
    T: 0.7,
    vdes: 0.7,
    width: 0.2,
    clear: 0.07,
    lean: 0,
    turn: 0.3,
    slow: 0.1,
    yawMax: 0.35,
    yawK: 0.2,
    yawS: 1,
    stk: 0.12,
    strike: 0.05,
    armSw: 0.35,
    l1: 0.42,
    l2: 0.42,
    ankH: 0.08,
    ankT: 0.3,
  };
  function tilt(b, f, s) {
    const ux = b.R[3],
      uy = b.R[4],
      uz = b.R[5];
    return [fm.atan2(ux * f[0] + uz * f[1], uy), fm.atan2(-(ux * s[0] + uz * s[1]), uy)];
  }
  function comV(cr) {
    let x = 0,
      y = 0,
      z = 0,
      vx = 0,
      vz = 0,
      m = 0;
    for (const b of cr.links) {
      if (cr.lost[b.nm]) continue;
      x += b.pos.x * b.mass;
      y += b.pos.y * b.mass;
      z += b.pos.z * b.mass;
      vx += b.v.x * b.mass;
      vz += b.v.z * b.mass;
      m += b.mass;
    }
    return [x / m, y / m, z / m, vx / m, vz / m];
  }
  // STEADYING ROCKETS on the chest, used only while it is upright. They push the chest level again, sideways and fore and aft; they never lift
  // and never push it along. Force grows with how far and how fast the chest tips, up to RK.max newtons each way. They are drawn when they fire.
  const RK = { on: 1, K: 1500, max: 150, h: 0.18, reach: 0.3, side: 0.22 };
  function rockets(world, cr, f, s, ef, es) {
    const b = cr.P.chest,
      dt = world.dt;
    cr.rk = cr.rk || { f: 0, s: 0, sum: 0, n: 0, pk: 0 };
    if (!RK.on) {
      cr.rk.f = 0;
      cr.rk.s = 0;
      return;
    }
    const cl = (v) => Math.max(-RK.max, Math.min(RK.max, v));
    const Ff = cl(-RK.K * (ef || 0)),
      Fs = cl(-RK.K * (es || 0)); // ef, es: metres the weight has run past what the legs can catch
    cr.rk.f = Ff;
    cr.rk.s = Fs;
    const mag = Math.hypot(Ff, Fs);
    cr.rk.sum += mag;
    cr.rk.n++;
    if (mag > cr.rk.pk) cr.rk.pk = mag;
    const fx = (Ff * f[0] + Fs * s[0]) * BM,
      fz = (Ff * f[1] + Fs * s[1]) * BM;
    b.v.x += fx * b.invM * dt;
    b.v.z += fz * b.invM * dt;
    const r = RK.h * BK,
      rx = b.R[3] * r,
      ry = b.R[4] * r,
      rz = b.R[5] * r; // they sit at shoulder height on the chest
    const tx = ry * fz,
      ty = rz * fx - rx * fz,
      tz = -ry * fx,
      I = b.invIw;
    b.w.x += (I[0] * tx + I[3] * ty + I[6] * tz) * dt;
    b.w.y += (I[1] * tx + I[4] * ty + I[7] * tz) * dt;
    b.w.z += (I[2] * tx + I[5] * ty + I[8] * tz) * dt;
  }
  function legIK(cr, S, tx, ty, tz, f, s, tp) {
    // turn hip and knee so the ankle goes to a point in the world (solver units)
    const J = cr.J,
      h = J[S + 'hipF'],
      a = h.a,
      hx = a.pos.x + a.R[0] * h.rA.x + a.R[3] * h.rA.y + a.R[6] * h.rA.z,
      hy = a.pos.y + a.R[1] * h.rA.x + a.R[4] * h.rA.y + a.R[7] * h.rA.z,
      hz = a.pos.z + a.R[2] * h.rA.x + a.R[5] * h.rA.y + a.R[8] * h.rA.z;
    const dx = tx - hx,
      dy = ty - hy,
      dz = tz - hz,
      df = (dx * f[0] + dz * f[1]) / BK,
      ds = (dx * s[0] + dz * s[1]) / BK,
      dn = Math.max(0.05, -dy / BK);
    const g = fm.atan2(ds, dn),
      dp = Math.sqrt(dn * dn + ds * ds),
      l1 = WK.l1,
      l2 = WK.l2;
    let r = Math.sqrt(df * df + dp * dp);
    r = Math.max(0.25, Math.min(l1 + l2 - 0.004, r));
    const kn = Math.PI - Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - r * r) / (2 * l1 * l2))));
    const al = fm.atan2(df, dp) + Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + r * r - l2 * l2) / (2 * l1 * r))));
    J[S + 'hipA'].target = g - tp[1];
    h.target = -al - tp[0];
    J[S + 'knee'].target = kn;
    J[S + 'ankle'].target = al - kn;
    J[S + 'ankR'].target = -g; // the ankle keeps the sole level
  }
  function walk(world, cr) {
    const dt = world.dt,
      P = cr.P,
      J = cr.J;
    const wrap = (a) => {
      while (a > Math.PI) a -= 2 * Math.PI;
      while (a < -Math.PI) a += 2 * Math.PI;
      return a;
    };
    if (!cr.wk) {
      const y0 = fm.atan2(P.pelvis.R[6], P.pelvis.R[8]),
        lf =
          cr.goal &&
          !cr.halt &&
          wrap(fm.atan2(cr.goal.x * BK - P.pelvis.pos.x, cr.goal.z * BK - P.pelvis.pos.z) - y0) < 0,
        st0 = lf ? 'R' : 'L',
        sw0 = lf ? 'L' : 'R'; // its first step is taken with the foot on the side it has to turn to
      cr.wk = { st: st0, t: 0, yaw: y0, steps: 0, p0: [P[sw0 + 'foot'].pos.x, P[sw0 + 'foot'].pos.z] };
    }
    const W = cr.wk;
    if (cr.halt) W.v0 = 0;
    else if (cr.goal) {
      const want = fm.atan2(cr.goal.x * BK - P.pelvis.pos.x, cr.goal.z * BK - P.pelvis.pos.z),
        dy = wrap(want - W.yaw),
        mx = WK.turn * dt;
      W.yaw = wrap(W.yaw + Math.max(-mx, Math.min(mx, dy)));
      {
        const py = fm.atan2(P.pelvis.R[6], P.pelvis.R[8]),
          ld = wrap(W.yaw - py);
        if (Math.abs(ld) > WK.lead) W.yaw = wrap(py + (ld > 0 ? WK.lead : -WK.lead));
      }
      /* the wanted heading never runs more than `lead` ahead of where the hips really point */ const off = Math.abs(
        wrap(want - fm.atan2(P.pelvis.R[6], P.pelvis.R[8])),
      );
      W.v0 = WK.vdes * Math.max(WK.slow, Math.min(1, 1.3 - off / 0.9));
    } // the heading it wants swings toward its prey
    const f = [fm.sin(W.yaw), fm.cos(W.yaw)],
      s = [fm.cos(W.yaw), -fm.sin(W.yaw)];
    const st = W.st,
      sw = st === 'L' ? 'R' : 'L',
      sxw = sw === 'L' ? 1 : -1;
    W.t += dt;
    const u = Math.min(1, W.t / WK.T);
    const c = comV(cr),
      om = Math.sqrt(world.gravity / Math.max(1, c[1])); // tipping rate of this body at this height, solver units
    const tp = tilt(P.pelvis, f, s),
      tst = tilt(P[st + 'thigh'], f, s);
    // where the weight is about to be, and the set-back that keeps it walking at the wanted pace and width
    const eT = Math.exp(om * WK.T),
      bf = (((W.v0 != null ? W.v0 : WK.vdes) * (WK.T / 2) * (BK / 1)) / (eT - 1)) * 1,
      bl = (WK.width * BK) / (eT + 1);
    const xiX = c[0] + c[3] / om,
      xiZ = c[2] + c[4] / om;
    const tx = xiX - bf * f[0] + sxw * bl * s[0],
      tz = xiZ - bf * f[1] + sxw * bl * s[1];
    const e = smooth(u),
      px = W.p0[0] + (tx - W.p0[0]) * e,
      pz = W.p0[1] + (tz - W.p0[1]) * e,
      py = (WK.ankH + WK.clear * fm.sin(Math.PI * u)) * BK;
    legIK(cr, sw, px, py, pz, f, s, tp);
    J[st + 'hipF'].target = tst[0] - WK.lean;
    J[st + 'hipA'].target = tst[1]; // the standing hip turns until the trunk sits upright
    J[st + 'knee'].target = WK.stk;
    {
      const ey = Math.max(-WK.yawMax, Math.min(WK.yawMax, wrap(W.yaw - fm.atan2(P.pelvis.R[6], P.pelvis.R[8])))); // the standing hip turns the pelvis toward the heading; the swing foot is set down pointing along it
      J[st + 'hipY'].target = Math.max(-0.6, Math.min(0.6, J[st + 'hipY'].angle - WK.yawK * ey));
      J[sw + 'hipY'].target = WK.yawS * ey;
    }
    {
      const sh = tilt(P[st + 'shank'], f, s);
      J[st + 'ankle'].target = J[st + 'ankle'].angle - tilt(P[st + 'foot'], f, s)[0];
      J[st + 'ankR'].target = J[st + 'ankR'].angle - tilt(P[st + 'foot'], f, s)[1]; // the standing ankle only keeps the sole flat on the ground, weakly: the leg pivots over it
      J[st + 'ankle'].tauMul = WK.ankT;
      J[st + 'ankR'].tauMul = WK.ankT;
      J[sw + 'ankle'].tauMul = 1;
      J[sw + 'ankR'].tauMul = 1;
    }
    J.waist.target = 0;
    J.neck.target = 0;
    for (const [S, q] of [
      ['L', 1],
      ['R', -1],
    ]) {
      const fw = (S === sw ? 1 : -1) * WK.armSw * fm.sin(Math.PI * u);
      J[S + 'shA'].target = q * 0.1;
      J[S + 'shF'].target = -0.5 + fw * 0.3;
      J[S + 'elbow'].target = -0.5;
      J[S + 'wrist'].target = 0;
    } // arms held out in front, as the dead do
    W.d = ((c[0] - P[st + 'foot'].pos.x) * f[0] + (c[2] - P[st + 'foot'].pos.z) * f[1]) / BK;
    W.v = (c[3] * f[0] + c[4] * f[1]) / (BK / 2);
    W.dl = ((c[0] - P[st + 'foot'].pos.x) * s[0] + (c[2] - P[st + 'foot'].pos.z) * s[1]) / BK;
    {
      const dead = (x, r) => (x > r ? x - r : x < -r ? x + r : 0),
        xf = ((xiX - P[st + 'foot'].pos.x) * f[0] + (xiZ - P[st + 'foot'].pos.z) * f[1]) / BK,
        xs = ((xiX - P[st + 'foot'].pos.x) * s[0] + (xiZ - P[st + 'foot'].pos.z) * s[1]) / BK;
      rockets(world, cr, f, s, dead(xf - 0.1, RK.reach), dead(xs, RK.side));
    }
    if (u >= 1 || (u > 0.55 && (cr.load[sw + 'foot'] || 0) > WK.strike * cr.mass * world.gravity)) {
      W.st = sw;
      W.t = 0;
      W.steps++;
      W.p0 = [P[st + 'foot'].pos.x, P[st + 'foot'].pos.z];
    }
  }
  // ---- movement found by the engine ----
  // Nothing here says how to crawl. Every joint kind gets a resting angle, a swing and a timing; the right side runs the left's
  // numbers at an offset; one more number turns it toward its prey. The numbers themselves come from search(): the engine rolls
  // this very body forward from its real state with many sets of numbers and keeps the set that gets it closest to its prey.
  const KINDS = ['neck', 'waist', 'shA', 'shF', 'elbow', 'wrist', 'hipY', 'hipA', 'hipF', 'knee', 'ankle', 'ankR'],
    NP = KINDS.length * 3 + 4,
    MIRR = { shA: 1, hipA: 1, hipY: 1, ankR: 1 },
    ARMK = { shA: 1, shF: 1, elbow: 1, wrist: 1 };
  function found(world, cr) {
    const p = cr.fp,
      F = cr.fs || (cr.fs = { t: 0 });
    F.t += world.dt;
    const T = 1.0 + 3.0 * Math.max(0, Math.min(1, p[NP - 4])),
      w = (2 * Math.PI * F.t) / T,
      dA = 2 * Math.PI * p[NP - 3],
      dL = 2 * Math.PI * p[NP - 2],
      ks = 1.5 * Math.max(-1, Math.min(1, p[NP - 1])); // below zero it turns the other way, for a body that travels feet first
    let steer = 0;
    if (cr.goal) {
      const f = frame(cr),
        c = cr.P.chest.pos,
        dx = cr.goal.x * BK - c.x,
        dz = cr.goal.z * BK - c.z,
        l = Math.hypot(dx, dz) || 1,
        hl = Math.hypot(f.ux, f.uz) || 1;
      steer = Math.max(-1, Math.min(1, (2 * (f.ux * dz - f.uz * dx)) / (l * hl))) * (f.fy < 0 ? 1 : -1);
    }
    for (const j of cr.joints) {
      if (j.torn) continue;
      const k = KINDS.indexOf(j.kind),
        side = j.name[0] === 'L' ? 1 : j.name[0] === 'R' ? -1 : 0,
        L = LIM[j.kind],
        mid = (L[0] + L[1]) / 2,
        half = (L[1] - L[0]) / 2;
      const c = Math.max(-1, Math.min(1, p[k * 3])),
        a =
          Math.max(0, Math.min(1, p[k * 3 + 1])) *
          (side ? Math.max(0.2, 1 - Math.abs(ks) * Math.max(0, steer * side * (ks < 0 ? -1 : 1))) : 1),
        ph = 2 * Math.PI * p[k * 3 + 2] + (side < 0 ? (ARMK[j.kind] ? dA : dL) : 0);
      let v = mid + half * Math.max(-1, Math.min(1, c + a * fm.sin(w + ph)));
      j.target = MIRR[j.kind] ? v * j.sgn : v;
    }
  }
  // the same movement run backwards in time, written in the same numbers
  function reversed(p) {
    const q = Array.from(p);
    for (let k = 2; k < NP - 4; k += 3) {
      q[k] = 0.5 - q[k];
      q[k] -= Math.floor(q[k]);
    }
    q[NP - 3] = -q[NP - 3];
    q[NP - 2] = -q[NP - 2];
    q[NP - 1] = -q[NP - 1];
    return q;
  }
  function steered(p, k) {
    const q = Array.from(p);
    q[NP - 1] = k;
    return q;
  }
  function rnd(rng) {
    return (rng.f() + rng.f() + rng.f() + rng.f() - 2) * 1.7320508;
  } // bell-shaped draw from the seeded stream, no table functions
  function distGoal(cr) {
    const b = cr.P.pelvis.pos;
    return Math.hypot(cr.goal.x - b.x / BK, cr.goal.z - b.z / BK);
  }
  // SEARCH: from the world as it is, try `pop` sets of numbers for `steps` solver steps each, keep the best few, draw the next sets around them, `iters` times.
  function* searchG(world, o) {
    const rng = new G.core.RNG(o.seed),
      pop = o.pop || 16,
      el = o.elite || 4,
      iters = o.iters || 10,
      steps = o.steps || 480;
    const mu = o.start ? Array.from(o.start) : KINDS.flatMap(() => [0, 0.3, 0]).concat([0.4, 0.5, 0.5, 0.4]),
      sg = new Array(NP).fill(o.sigma || 0.35);
    Mx.strip(world);
    const base = structuredClone(world);
    Mx.bindField(world);
    const run = function* (p) {
      const w = structuredClone(base);
      Mx.bindField(w);
      const cr = w.creatures[0];
      cr.mode = 'found';
      cr.fp = p;
      cr.fs = null;
      const d0 = distGoal(cr),
        f0 = cr.P.chest.R[7];
      let dq = d0;
      for (let i = 0; i < steps; i++) {
        Mx.stepWorld(w, null);
        if (i % 96 === 95) yield;
        if (i === steps >> 2) dq = distGoal(cr);
        if (i === steps >> 1 && bestS > 0.2) {
          const cur = d0 - distGoal(cr) + (o.faceW ? (o.faceW * (f0 - cr.P.chest.R[7])) / 2 : 0);
          if (cur < 0.2 * bestS) return cur - 0.01;
        }
        if (i % 8 === 0) for (const b of cr.links) if (b.v.x * b.v.x + b.v.y * b.v.y + b.v.z * b.v.z > 2500) return -9;
      } // a set that throws any part faster than 25 m/s is the solver misbehaving, not a body moving: thrown out
      return (
        Math.min(d0 - distGoal(cr), ((dq - distGoal(cr)) * 4) / 3) +
        (o.faceW ? (o.faceW * (f0 - cr.P.chest.R[7])) / 2 : 0)
      );
    }; // scored on ground made toward the prey, and a first lunge that is not kept up does not count
    let bestS = -1e9;
    let best = mu.slice(),
      runs = 1;
    bestS = yield* run(best); // a set far behind the best at half time is dropped there
    if (o.cands)
      for (const c of o.cands) {
        const sc = yield* run(c);
        runs++;
        if (sc > bestS) {
          bestS = sc;
          best = Array.from(c);
        }
      } // every known way of moving is tried from here first, forwards and run backwards
    if (o.cands) for (let k = 0; k < NP; k++) mu[k] = best[k];
    for (let it = 0; it < iters; it++) {
      const P = [];
      for (let i = 0; i < pop; i++) {
        const p = mu.map((m, k) => m + sg[k] * rnd(rng));
        for (let k = 2; k < NP - 4; k += 3) p[k] -= Math.floor(p[k]);
        P.push([yield* run(p), p]);
        runs++;
      }
      P.sort((a, b) => b[0] - a[0]);
      if (P[0][0] > bestS) {
        bestS = P[0][0];
        best = P[0][1];
      }
      for (let k = 0; k < NP; k++) {
        let m = 0;
        for (let i = 0; i < el; i++) m += P[i][1][k];
        m /= el;
        let v = 0;
        for (let i = 0; i < el; i++) v += (P[i][1][k] - m) * (P[i][1][k] - m);
        mu[k] = m;
        sg[k] = Math.max(0.03, Math.sqrt(v / el) * 1.1);
      }
      if (o.log) o.log(it, P[0][0], bestS);
    }
    return { p: best, gain: bestS, runs, secs: steps / 240 };
  }
  // LEARN: how the body in `world` finds its way of moving right now. Every known way is tried from where it lies, forwards and backwards, then fresh
  // variations of the best. If none of that closes real ground, it searches far wider before settling.
  // faceW: what lying face down is worth over lying face up, in metres. Measured, not chosen: the found face-down pace less the found face-up pace (0.37 - 0.19 m/s) over one 7 s order.
  const LIVE = { pop: 5, iters: 1, steps: 480, rsteps: 720, stuck: 0.25, wpop: 6, witers: 2, wsigma: 0.3, faceW: 1.26 };
  function drain(it) {
    for (;;) {
      const r = it.next();
      if (r.done) return r.value;
    }
  }
  function search(world, o) {
    return drain(searchG(world, o));
  }
  // learnG does the same work as learn in slices of 96 solver steps, so a page can draw between slices; the result is identical.
  function learn(world, cr, seed) {
    return drain(learnG(world, cr, seed));
  }
  function* learnG(world, cr, seed) {
    const lib = G.body.LIB || {},
      cands = [];
    for (const k in lib) {
      const q = lib[k];
      cands.push(q);
      cands.push(reversed(q));
    }
    const up = cr.P.chest.R[7] > 0.4,
      fw = up ? LIVE.faceW : 0,
      steps = up ? LIVE.rsteps : LIVE.steps; // on its back it is given the time a roll takes, and a roll counts for what it is worth
    let r = yield* searchG(world, {
        seed,
        pop: LIVE.pop,
        elite: 2,
        iters: LIVE.iters,
        steps,
        start: cr.fp || lib.down || null,
        cands,
        sigma: 0.08,
        faceW: fw,
      }),
      runs = r.runs,
      wide = 0;
    if (r.gain < LIVE.stuck) {
      const r2 = yield* searchG(world, {
        seed: (seed ^ 0x5bd1e995) >>> 0 || 1,
        pop: LIVE.wpop,
        elite: 3,
        iters: LIVE.witers,
        steps,
        start: r.p,
        sigma: LIVE.wsigma,
        faceW: fw,
      });
      runs += r2.runs;
      wide = 1;
      if (r2.gain > r.gain) r = r2;
    }
    cr.fp = r.p;
    cr.fs = null;
    cr.searches = (cr.searches | 0) + 1;
    cr.found = { pace: r.gain / r.secs, runs, wide };
    return cr.found;
  }
  // RISE: can it get up from exactly how it lies, and how fast would it then walk? Each try is rolled forward in a copy of the world: the get-up, a pause on its
  // feet, then 2.5 s of walking at its prey. The first try that is still on its feet at the end is returned with the walking pace it showed. No try that fell is ever used.
  const RISE = { tries: 6, pause: 120, walk: 1200 }; // walk: 5 s, long enough to include turning round to face its prey
  function isUp(cr) {
    return cr.P.chest.R[4] > 0.7 && cr.P.pelvis.pos.y / BK > 0.75;
  }
  function* riseG(world, cr0, seed) {
    const lib = G.body.LIB || {};
    if (!lib.rise) return null;
    const rng = new G.core.RNG(seed);
    Mx.strip(world);
    const base = structuredClone(world);
    Mx.bindField(world);
    for (let n = 0; n < RISE.tries; n++) {
      const sg = n === 0 ? 0 : n % 2 ? 0.06 : 0.12,
        p = lib.rise.map((m) => m + sg * rnd(rng));
      const w = structuredClone(base);
      Mx.bindField(w);
      const cr = w.creatures[0];
      cr.mode = 'keys';
      cr.kp = p;
      cr.ks = null;
      let i = 0;
      for (; i < 4000; i++) {
        Mx.stepWorld(w, null);
        if (i % 96 === 95) yield;
        if (cr.ks.done && i % 4 === 3) break;
      } /* the game looks every 4 solver steps, so the trial does too */
      cr.mode = 'stand';
      for (let k = 0; k < RISE.pause; k++) {
        Mx.stepWorld(w, null);
        if (k % 96 === 95) yield;
      }
      if (!isUp(cr)) continue;
      cr.mode = 'walk';
      cr.wk = null;
      cr.halt = 0;
      const d0 = distGoal(cr);
      let ok = true;
      for (let k = 0; k < RISE.walk; k++) {
        Mx.stepWorld(w, null);
        if (k % 96 === 95) yield;
        if (cr.P.pelvis.pos.y / BK < 0.55) {
          ok = false;
          break;
        }
      }
      if (ok) return { p, tries: n + 1, secs: (i + RISE.pause) / 240, pace: (d0 - distGoal(cr)) / (RISE.walk / 240) };
    }
    return { p: null, tries: RISE.tries };
  }
  // WALKS: for a body on its feet with hurt legs, 2.5 s of walking rolled forward from where it stands: does it stay up, and at what pace
  function* refineG(world, cr, seed) {
    // a smaller search from the set it already has: no library tries, one round of variations
    const up = cr.P.chest.R[7] > 0.4;
    const r = yield* searchG(world, {
      seed,
      pop: LIVE.pop,
      elite: 2,
      iters: 1,
      steps: up ? LIVE.rsteps : LIVE.steps,
      start: cr.fp,
      sigma: 0.06,
      faceW: up ? LIVE.faceW : 0,
    });
    if (r.gain > (cr.found ? cr.found.pace * r.secs : -1e9)) {
      cr.fp = r.p;
      cr.found = { pace: r.gain / r.secs, runs: r.runs, wide: 0 };
    }
    cr.searches = (cr.searches | 0) + 1;
    return cr.found;
  }
  function* walksG(world) {
    Mx.strip(world);
    const w = structuredClone(world);
    Mx.bindField(world);
    Mx.bindField(w);
    const cr = w.creatures[0];
    cr.mode = 'walk';
    cr.halt = 0;
    const d0 = distGoal(cr);
    for (let k = 0; k < RISE.walk; k++) {
      Mx.stepWorld(w, null);
      if (k % 96 === 95) yield;
      if (cr.P.pelvis.pos.y / BK < 0.55) return { fell: 1, pace: 0 };
    }
    return { fell: 0, pace: (d0 - distGoal(cr)) / (RISE.walk / 240) };
  }
  G.body = {
    refineG,
    riseG,
    walksG,
    RISE,
    isUp,
    keys,
    NK,
    KW,
    learn,
    learnG,
    LIVE,
    found,
    search,
    reversed,
    steered,
    KINDS,
    NP,
    LIB: null,
    setKpd: (v) => {
      KPD = v;
    },
    setVm: (v) => {
      VM = v;
    },
    walk,
    WK,
    RK,
    rockets,
    comV,
    tilt,
    build,
    place,
    control,
    com,
    frame,
    SEG,
    TAU,
    LIM,
    BK,
    BM,
    BT,
  };
})(typeof globalThis !== 'undefined' ? (globalThis.G = globalThis.G || {}) : this);
