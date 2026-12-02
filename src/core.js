// ===== core.js : deterministic rigid-body engine (no DOM, no trig, no pow in the step) =====
(function (G) {
  'use strict';
  const S = 48,
    NI = 8;
  const PX = 0,
    PY = 1,
    PZ = 2,
    QW = 3,
    QX = 4,
    QY = 5,
    QZ = 6,
    VX = 7,
    VY = 8,
    VZ = 9,
    WX = 10,
    WY = 11,
    WZ = 12,
    IM = 13,
    IIX = 14,
    IIY = 15,
    IIZ = 16,
    HX = 17,
    HY = 18,
    HZ = 19,
    FR = 20,
    RE = 21,
    A00 = 22,
    A01 = 23,
    A02 = 24,
    A11 = 25,
    A12 = 26,
    A22 = 27,
    PVX = 28,
    PVY = 29,
    PVZ = 30,
    PWX = 31,
    PWY = 32,
    PWZ = 33,
    LD = 34,
    AD = 35,
    IMPACT = 36,
    MASS = 37,
    SPARE = 38,
    R0 = 39;
  const SH = 0,
    FL = 1,
    GR = 2,
    KD = 3,
    OW = 4,
    SC = 5,
    HIT = 6,
    I7 = 7;
  const F_ACTIVE = 1,
    F_STATIC = 2,
    F_SLEEP = 4,
    F_LOCK = 8,
    F_GHOST = 16,
    F_NOSLEEP = 32,
    F_BULLET = 64,
    F_NOSIGHT = 128,
    F_FAR = 256; // (the yard, version 187) outside the area around him where physics runs (W.setBand): asleep, out of the sweep, unseen by rays, and not to be woken
  const SPHERE = 0,
    BOX = 1;
  const JS = 12,
    JNI = 4; // joint floats: rA(3) rB(3) breakF acc(3) bornStep angLock // joint floats: lax,lay,laz,lbx,lby,lbz,brk,acc,  spare..
  const JA = 0,
    JB = 1,
    JALIVE = 2,
    JSET = 3;
  // hinges: a point lock, two axis-alignment rows, a motor on the free axis with end stops, tearing under sustained load
  const HS = 40,
    HN = 4,
    HKS = 28;
  const H_LA = 0,
    H_LB = 3,
    H_AA = 6,
    H_AB = 9,
    H_RA = 12,
    H_RB = 15,
    H_LO = 18,
    H_HI = 19,
    H_TG = 20,
    H_KP = 21,
    H_KD = 22,
    H_MAXT = 23,
    H_BRK = 24,
    H_HP = 25,
    H_ANG = 26,
    H_OVER = 27,
    H_ACC = 28,
    H_MACC = 31,
    H_LACC = 32,
    H_STOP = 33,
    H_W = 34,
    H_MODE = 35,
    H_BORN = 36,
    H_LOAD = 37,
    H_TORQ = 38,
    H_WEAR = 39;
  const CS = 32; // contact floats
  const C_NX = 0,
    C_NY = 1,
    C_NZ = 2,
    C_PX = 3,
    C_PY = 4,
    C_PZ = 5,
    C_D = 6,
    C_RAX = 7,
    C_RAY = 8,
    C_RAZ = 9,
    C_RBX = 10,
    C_RBY = 11,
    C_RBZ = 12,
    C_KN = 13,
    C_T1X = 14,
    C_T1Y = 15,
    C_T1Z = 16,
    C_T2X = 17,
    C_T2Y = 18,
    C_T2Z = 19,
    C_KT1 = 20,
    C_KT2 = 21,
    C_MU = 22,
    C_VB = 23,
    C_JN = 24,
    C_JT1 = 25,
    C_JT2 = 26,
    C_PJ = 27,
    C_PB = 28;
  const DT = 1 / 60,
    GRAV = 9.8,
    VEL_IT = 10,
    POS_IT = 6,
    SLOP = 0.004,
    BETA = 0.5,
    MAXPV = 4,
    MORTAR_MU = 0.6, // brick on mortar (a design choice, not measured)
    MORTAR_BETA = 0.8, // the share of a mortar joint's drift taken out each step
    MORTAR_GAP = 0.002; // m: a mortar joint whose faces have come this far apart has cracked through (mortar gives way at a strain of a few parts in ten thousand; 2 mm is far past that, and wide enough that the solver's own slack, a third of a millimetre, never reaches it). My number.
  // // the share of a mortar joint's drift taken out each step
  const SLEEP_V2 = 0.06,
    SLEEP_W2 = 0.09,
    SLEEP_STEPS = 33,
    WAKE_V2 = 0.6; // coldsnap stepSleep: v2<0.06, w2<0.09 for 0.55 s; contact wake at v2>0.6
  const WAKE_KG = 200; // (version 143) coldsnap's: a sleeping stone still welded to the rest ignores the touch of anything lighter (him, the dead); the jeep and blasts still wake it

  function World(cap, jcap) {
    this.cap = cap;
    this.jcap = jcap || 256;
    this.F = new Float64Array(cap * S);
    this.I = new Int32Array(cap * NI);
    this.n = 0;
    this.order = new Int32Array(cap);
    this.nOrder = 0;
    this.JF = new Float64Array(this.jcap * JS);
    this.JI = new Int32Array(this.jcap * JNI);
    this.nj = 0;
    this.hcap = 256;
    this.HF = new Float64Array(this.hcap * HS);
    this.HI = new Int32Array(this.hcap * HN);
    this.HK = new Float64Array(this.hcap * HKS);
    this.nh = 0;
    this.velIt = VEL_IT;
    this.jxs = new Set(); // the same, to look up
    this.jx = []; // (version 136) joints given extra passes each step: coldsnap's stone welds (stonewall.js), which coldsnap solves twelve times a 1/120 s step
    this.jxIt = 30;
    this.stepCount = 0;
    this.maxC = 4096;
    this.CF = new Float64Array(this.maxC * CS);
    this.CI = new Int32Array(this.maxC * 2);
    this.nc = 0;
    this.AB = new Float64Array(cap * 6);
    this.JK = new Float64Array(this.jcap * 16);
    this.maxEv = 2048;
    this.EV = new Float64Array(this.maxEv * 6);
    this.nev = 0; // a,b,impulse,x,y,z
    this.polyA = new Float64Array(16 * 3);
    this.polyB = new Float64Array(16 * 3);
    this.man = new Float64Array(8 * 4);
    this.nman = 0;
    this.stats = { pairs: 0, contacts: 0, awake: 0 };
    // warm-start cache (coldsnap prepContacts warm start; matched here by pair and nearest point)
    this.WT = new Int32Array(8192).fill(-1);
    this.PKEY = new Int32Array(this.maxC);
    this.PPOS = new Float64Array(this.maxC * 3);
    this.PIMP = new Float64Array(this.maxC * 3);
    this.nprev = 0;
  }
  const W = World.prototype;

  W.copyFrom = function (o) {
    this.F.set(o.F);
    this.I.set(o.I);
    this.n = o.n;
    this.order.set(o.order);
    this.nOrder = o.nOrder;
    this.JF.set(o.JF);
    this.JI.set(o.JI);
    this.nj = o.nj;
    this.stepCount = o.stepCount;
    this.AB.set(o.AB);
    this.WT.set(o.WT);
    this.nprev = o.nprev;
    this.PKEY.set(o.PKEY.subarray(0, o.nprev));
    this.PPOS.set(o.PPOS.subarray(0, o.nprev * 3));
    this.PIMP.set(o.PIMP.subarray(0, o.nprev * 3));
    this.HF.set(o.HF);
    this.HI.set(o.HI);
    this.nh = o.nh;
    this.velIt = o.velIt;
    this._isl = this._jxOf = null; // (version 143) the joints are another world's now: the maps of them are built again
    this.nev = 0;
  };

  function quatToR(F, o) {
    const w = F[o + QW],
      x = F[o + QX],
      y = F[o + QY],
      z = F[o + QZ];
    const r = o + R0;
    F[r] = 1 - 2 * (y * y + z * z);
    F[r + 1] = 2 * (x * y - w * z);
    F[r + 2] = 2 * (x * z + w * y);
    F[r + 3] = 2 * (x * y + w * z);
    F[r + 4] = 1 - 2 * (x * x + z * z);
    F[r + 5] = 2 * (y * z - w * x);
    F[r + 6] = 2 * (x * z - w * y);
    F[r + 7] = 2 * (y * z + w * x);
    F[r + 8] = 1 - 2 * (x * x + y * y);
  }
  function worldInertia(F, o) {
    const r = o + R0,
      a = F[o + IIX],
      b = F[o + IIY],
      c = F[o + IIZ];
    const r00 = F[r],
      r01 = F[r + 1],
      r02 = F[r + 2],
      r10 = F[r + 3],
      r11 = F[r + 4],
      r12 = F[r + 5],
      r20 = F[r + 6],
      r21 = F[r + 7],
      r22 = F[r + 8];
    F[o + A00] = r00 * r00 * a + r01 * r01 * b + r02 * r02 * c;
    F[o + A01] = r00 * r10 * a + r01 * r11 * b + r02 * r12 * c;
    F[o + A02] = r00 * r20 * a + r01 * r21 * b + r02 * r22 * c;
    F[o + A11] = r10 * r10 * a + r11 * r11 * b + r12 * r12 * c;
    F[o + A12] = r10 * r20 * a + r11 * r21 * b + r12 * r22 * c;
    F[o + A22] = r20 * r20 * a + r21 * r21 * b + r22 * r22 * c;
  }
  function computeAABB(w, i) {
    const F = w.F,
      o = i * S,
      ab = w.AB,
      k = i * 6;
    let ex, ey, ez;
    if (w.I[i * NI + SH] === SPHERE) {
      ex = ey = ez = F[o + HX];
    } else {
      const r = o + R0,
        hx = F[o + HX],
        hy = F[o + HY],
        hz = F[o + HZ];
      ex = Math.abs(F[r]) * hx + Math.abs(F[r + 1]) * hy + Math.abs(F[r + 2]) * hz;
      ey = Math.abs(F[r + 3]) * hx + Math.abs(F[r + 4]) * hy + Math.abs(F[r + 5]) * hz;
      ez = Math.abs(F[r + 6]) * hx + Math.abs(F[r + 7]) * hy + Math.abs(F[r + 8]) * hz;
    }
    const m = 0.02;
    ab[k] = F[o + PX] - ex - m;
    ab[k + 1] = F[o + PY] - ey - m;
    ab[k + 2] = F[o + PZ] - ez - m;
    ab[k + 3] = F[o + PX] + ex + m;
    ab[k + 4] = F[o + PY] + ey + m;
    ab[k + 5] = F[o + PZ] + ez + m;
  }

  W.add = function (shape, x, y, z, hx, hy, hz, mass, opt) {
    opt = opt || {};
    if (opt.slot === undefined && this.n >= this.cap) throw new Error('body capacity');
    const i = opt.slot !== undefined ? opt.slot : this.n++, // (the yard, version 84) opt.slot: the place of a body that was removed, taken again for a new one
      F = this.F,
      o = i * S,
      I = this.I,
      oi = i * NI;
    for (let k = 0; k < S; k++) F[o + k] = 0;
    for (let k = 0; k < NI; k++) I[oi + k] = 0;
    F[o + PX] = x;
    F[o + PY] = y;
    F[o + PZ] = z;
    F[o + QW] = 1;
    if (opt.q) {
      F[o + QW] = opt.q[0];
      F[o + QX] = opt.q[1];
      F[o + QY] = opt.q[2];
      F[o + QZ] = opt.q[3];
    }
    F[o + HX] = hx;
    F[o + HY] = hy;
    F[o + HZ] = hz;
    F[o + FR] = opt.friction !== undefined ? opt.friction : 0.5;
    F[o + RE] = opt.restitution !== undefined ? opt.restitution : 0.1;
    F[o + LD] = opt.linDamp !== undefined ? opt.linDamp : 0.02;
    F[o + AD] = opt.angDamp !== undefined ? opt.angDamp : 0.1;
    F[o + MASS] = mass;
    I[oi + SH] = shape;
    I[oi + GR] = opt.group || 0;
    I[oi + I7] = opt.shun || 0;
    I[oi + KD] = opt.kind || 0;
    I[oi + OW] = opt.owner === undefined ? -1 : opt.owner;
    I[oi + HIT] = -1;
    let fl = F_ACTIVE;
    if (mass <= 0) {
      fl |= F_STATIC;
    } else {
      F[o + IM] = 1 / mass;
      let ix, iy, iz;
      if (shape === SPHERE) {
        ix = iy = iz = 0.4 * mass * hx * hx;
      } else {
        ix = (mass / 3) * (hy * hy + hz * hz);
        iy = (mass / 3) * (hx * hx + hz * hz);
        iz = (mass / 3) * (hx * hx + hy * hy);
      }
      F[o + IIX] = 1 / ix;
      F[o + IIY] = 1 / iy;
      F[o + IIZ] = 1 / iz;
      if (opt.lockTilt) {
        fl |= F_LOCK;
        F[o + IIX] = 0;
        F[o + IIY] = 0;
        F[o + IIZ] = 0;
      } // upright lock: no physical rotation; the game sets facing
    }
    if (opt.noSleep) fl |= F_NOSLEEP;
    if (opt.bullet) fl |= F_BULLET | F_NOSIGHT;
    if (opt.noSight) fl |= F_NOSIGHT;
    I[oi + FL] = fl;
    quatToR(F, o);
    worldInertia(F, o);
    computeAABB(this, i);
    this.order[this.nOrder++] = i;
    return i;
  };
  W.addBox = function (x, y, z, hx, hy, hz, mass, opt) {
    return this.add(BOX, x, y, z, hx, hy, hz, mass, opt);
  };
  // (the yard, version 84) a box body given new half-sizes and mass where it is: the same sums as W.add makes for a new box
  W.reshape = function (i, hx, hy, hz, mass) {
    const F = this.F,
      o = i * S;
    F[o + HX] = hx;
    F[o + HY] = hy;
    F[o + HZ] = hz;
    F[o + MASS] = mass;
    F[o + IM] = 1 / mass;
    F[o + IIX] = 1 / ((mass / 3) * (hy * hy + hz * hz));
    F[o + IIY] = 1 / ((mass / 3) * (hx * hx + hz * hz));
    F[o + IIZ] = 1 / ((mass / 3) * (hx * hx + hy * hy));
    quatToR(F, o);
    worldInertia(F, o);
    computeAABB(this, i);
  };
  W.addSphere = function (x, y, z, r, mass, opt) {
    return this.add(SPHERE, x, y, z, r, r, r, mass, opt);
  };

  W.setLock = function (i, on) {
    const F = this.F,
      o = i * S,
      I = this.I,
      oi = i * NI;
    const m = F[o + MASS];
    if (m <= 0) return;
    if (on) {
      I[oi + FL] |= F_LOCK;
      F[o + IIX] = 0;
      F[o + IIY] = 0;
      F[o + IIZ] = 0;
      F[o + WX] = 0;
      F[o + WY] = 0;
      F[o + WZ] = 0;
    } else {
      I[oi + FL] &= ~F_LOCK;
      const hx = F[o + HX],
        hy = F[o + HY],
        hz = F[o + HZ];
      if (I[oi + SH] === SPHERE) {
        F[o + IIX] = F[o + IIY] = F[o + IIZ] = 1 / (0.4 * m * hx * hx);
      } else {
        F[o + IIX] = 1 / ((m / 3) * (hy * hy + hz * hz));
        F[o + IIY] = 1 / ((m / 3) * (hx * hx + hz * hz));
        F[o + IIZ] = 1 / ((m / 3) * (hx * hx + hy * hy));
      }
    }
    this.wake(i);
  };
  W.setMass = function (i, mass) {
    const F = this.F,
      o = i * S;
    const lock = this.I[i * NI + FL] & F_LOCK;
    const sc = F[o + MASS] / mass;
    F[o + MASS] = mass;
    F[o + IM] = 1 / mass;
    F[o + IIX] *= sc;
    F[o + IIY] *= sc;
    F[o + IIZ] *= sc;
    if (lock) {
      F[o + IIX] = 0;
      F[o + IIY] = 0;
      F[o + IIZ] = 0;
    }
  };
  W.wake = function (i) {
    const oi = i * NI;
    if (this.I[oi + FL] & F_FAR) return;
    if (this.I[oi + FL] & F_SLEEP) {
      this.I[oi + FL] &= ~F_SLEEP;
    }
    this.I[oi + SC] = 0;
  };
  W.wakeIsland = function (i) {
    // coldsnap wakeIsland: wake everything welded to i, transitively.
    // (the yard, version 143) Walked out from i through its own welds and hinges only. Before, every pass woke the far side of ANY weld anywhere with one side
    // awake, so one stone of a building woken by his touch, plus his own wakeIsland each step, woke all 165 stones of it; and each call went over every joint
    // in the world several times.
    let A = this._isl;
    if (!A || A.nj !== this.nj || A.nh !== this.nh) {
      const adj = new Map(),
        add = (a, b, k) => {
          let L = adj.get(a);
          if (!L) adj.set(a, (L = []));
          L.push(b, k);
        };
      for (let j = 0; j < this.nj; j++) {
        const a = this.JI[j * JNI + JA],
          b = this.JI[j * JNI + JB];
        add(a, b, j);
        add(b, a, j);
      }
      for (let j = 0; j < this.nh; j++) {
        const a = this.HI[j * HN + JA],
          b = this.HI[j * HN + JB];
        add(a, b, -1 - j);
        add(b, a, -1 - j);
      }
      A = this._isl = { nj: this.nj, nh: this.nh, adj };
    }
    this.wake(i);
    const seen = new Set([i]),
      todo = [i];
    while (todo.length) {
      const a = todo.pop(),
        L = A.adj.get(a);
      if (!L) continue;
      for (let k = 0; k < L.length; k += 2) {
        const b = L[k],
          j = L[k + 1];
        if (seen.has(b)) continue;
        if (!(j >= 0 ? this.JI[j * JNI + JALIVE] : this.HI[(-1 - j) * HN + JALIVE])) continue;
        if (this.I[a * NI + FL] & F_STATIC || this.I[b * NI + FL] & F_STATIC) continue;
        seen.add(b);
        this.wake(b);
        todo.push(b);
      }
    }
  };
  // (version 143) coldsnap's contact wake (coldsnap core.js wakeExempt, mk0.98): a touched stone of coldsnap's masonry (a body with a stone weld, this.jx) wakes
  // alone, never its whole building, and not at all while it still holds a live weld and the body touching it weighs under WAKE_KG: a man leans on a building
  // and it stands. Its neighbours wake only as it moves (the wake ripple at the end of step). Anything else wakes its whole welded island, as before.
  W.touchWake = function (sl, moverKg) {
    if (!this.jxs.size) return this.wakeIsland(sl);
    let A = this._jxOf;
    if (!A || A.n !== this.jx.length) {
      const m = new Map();
      for (const j of this.jx) {
        for (const b of [this.JI[j * JNI + JA], this.JI[j * JNI + JB]]) {
          let L = m.get(b);
          if (!L) m.set(b, (L = []));
          L.push(j);
        }
      }
      A = this._jxOf = { n: this.jx.length, m };
    }
    const L = A.m.get(sl);
    if (!L) return this.wakeIsland(sl);
    if (moverKg < WAKE_KG) for (const j of L) if (this.JI[j * JNI + JALIVE]) return;
    this.wake(sl);
  };
  W.remove = function (i) {
    // deactivate
    const oi = i * NI;
    this.I[oi + FL] &= ~F_ACTIVE;
    for (let j = 0; j < this.nj; j++) {
      const oj = j * JNI;
      if (this.JI[oj + JALIVE] && (this.JI[oj + JA] === i || this.JI[oj + JB] === i)) this.JI[oj + JALIVE] = 0;
    }
    for (let j = 0; j < this.nh; j++) {
      const oj = j * HN;
      if (this.HI[oj + JALIVE] && (this.HI[oj + JA] === i || this.HI[oj + JB] === i)) this.HI[oj + JALIVE] = 0;
    }
    // wake anything touching
    const ab = this.AB,
      k = i * 6;
    for (let b = 0; b < this.n; b++) {
      if (b === i) continue;
      const ob = b * NI;
      if (!(this.I[ob + FL] & F_ACTIVE)) continue;
      const kb = b * 6;
      if (
        ab[kb] <= ab[k + 3] + 0.1 &&
        ab[kb + 3] >= ab[k] - 0.1 &&
        ab[kb + 1] <= ab[k + 4] + 0.1 &&
        ab[kb + 4] >= ab[k + 1] - 0.1 &&
        ab[kb + 2] <= ab[k + 5] + 0.1 &&
        ab[kb + 5] >= ab[k + 2] - 0.1
      )
        this.wake(b);
    }
  };
  W.setPos = function (i, x, y, z) {
    const o = i * S;
    this.F[o + PX] = x;
    this.F[o + PY] = y;
    this.F[o + PZ] = z;
    computeAABB(this, i);
    this.wake(i);
  };
  W.setPose = function (i, x, y, z, qw, qx, qy, qz) {
    const o = i * S,
      F = this.F;
    F[o + PX] = x;
    F[o + PY] = y;
    F[o + PZ] = z;
    F[o + QW] = qw;
    F[o + QX] = qx;
    F[o + QY] = qy;
    F[o + QZ] = qz;
    quatToR(F, o);
    computeAABB(this, i);
  };
  // (the yard, version 187) THE WHOLE TOWN IN ONE WORLD. The town's places lie end to end along one road, and the game's own rules for a place are written about
  // its middle. So the world's middle is kept at the place he is in: when he goes on into the next, everything in the world is moved back by one place's
  // length, all at once and by the same amount, so nothing moves against anything else. shiftZ does that move.
  W.shiftZ = function (dz, dx) {
    const F = this.F,
      AB = this.AB;
    dx = dx || 0; // (version 188) the town is a square of places: east and west as well
    for (let i = 0; i < this.n; i++) {
      F[i * S + PZ] += dz;
      AB[i * 6 + 2] += dz;
      AB[i * 6 + 5] += dz;
      F[i * S + PX] += dx;
      AB[i * 6] += dx;
      AB[i * 6 + 3] += dx;
    }
    for (let k = 0; k < this.nprev; k++) (this.PPOS[k * 3 + 2] += dz), (this.PPOS[k * 3] += dx);
  };
  // PHYSICS ONLY IN AN AREA AROUND HIM (Jeff: "we only run physics in a known area around the player (unless otherwise influenced)"). Every body whose box
  // lies wholly outside z0..z1 is set aside: put to sleep as it is (its speed kept for when the area comes back to it), left out of the sweep for touching
  // pairs, not seen by rays, and not woken by anything. Bodies inside are as they were. The game moves the area with him and widens it to hold whatever
  // is awake and moving out of it (sectors.js), so a thing thrown, driven or blown out of the area takes the area with it.
  W.setBand = function (z0, z1, x0, x1) {
    if (x0 === undefined) (x0 = -1e9), (x1 = 1e9);
    const I = this.I,
      F = this.F,
      AB = this.AB;
    let no = 0;
    this.band = [z0, z1, x0, x1];
    for (let i = 0; i < this.n; i++) {
      const oi = i * NI,
        fl = I[oi + FL];
      if (!(fl & F_ACTIVE)) continue;
      const far = AB[i * 6 + 5] < z0 || AB[i * 6 + 2] > z1 || AB[i * 6 + 3] < x0 || AB[i * 6] > x1;
      if (far) {
        if (!(fl & F_FAR)) {
          if (!(fl & (F_STATIC | F_SLEEP))) I[oi + SC] = -7777; // it was awake: marked, to be woken as it was when the area comes back
          I[oi + FL] = fl | F_FAR | (fl & F_STATIC ? 0 : F_SLEEP);
        }
      } else {
        if (fl & F_FAR) {
          I[oi + FL] = fl & ~F_FAR;
          if (I[oi + SC] === -7777) {
            I[oi + FL] &= ~F_SLEEP;
            I[oi + SC] = 0;
          }
        }
        this.order[no++] = i;
      }
    }
    this.nOrder = no;
  };
  W.inertia = function (i) {
    const o = i * S,
      F = this.F;
    quatToR(F, o);
    worldInertia(F, o);
    return [F[o + A00], F[o + A01], F[o + A02], F[o + A11], F[o + A12], F[o + A22]];
  };
  W.setVel = function (i, x, y, z) {
    const o = i * S;
    this.F[o + VX] = x;
    this.F[o + VY] = y;
    this.F[o + VZ] = z;
    this.wake(i);
  };
  W.applyImpulse = function (i, x, y, z) {
    const o = i * S,
      F = this.F;
    if (F[o + MASS] <= 0) return;
    F[o + VX] += x * F[o + IM];
    F[o + VY] += y * F[o + IM];
    F[o + VZ] += z * F[o + IM];
    this.wake(i);
  };
  // Welds and pins (method from the coldsnap engine's solveWelds / addWeld / weldBreakPass):
  // a point lock solved axis by axis with a 6 mm dead zone and a clamped bias, an optional
  // spin lock (diagonal approximation), a break force (impulse per step / dt), and a
  // half-second grace after the weld is made.
  W.joint = function (a, b, wx, wy, wz, breakF, set, angLock) {
    if (this.nj >= this.jcap) throw new Error('joint capacity');
    const j = this.nj++,
      F = this.F,
      JF = this.JF,
      o = j * JS;
    for (let k = 0; k < JS; k++) JF[o + k] = 0;
    const loc = (bi, off) => {
      const ob = bi * S,
        r = ob + R0;
      const dx = wx - F[ob + PX],
        dy = wy - F[ob + PY],
        dz = wz - F[ob + PZ];
      JF[o + off] = F[r] * dx + F[r + 3] * dy + F[r + 6] * dz;
      JF[o + off + 1] = F[r + 1] * dx + F[r + 4] * dy + F[r + 7] * dz;
      JF[o + off + 2] = F[r + 2] * dx + F[r + 5] * dy + F[r + 8] * dz;
    };
    loc(a, 0);
    loc(b, 3);
    JF[o + 6] = breakF;
    JF[o + 10] = this.stepCount;
    JF[o + 11] = typeof angLock === 'number' ? angLock : angLock ? 1 : 0; // 0: a point lock. 1: with a spin lock. 2, 3, 4: a mortar joint whose face looks along body a's own x, y or z, toward body b (see MORTAR JOINTS); 5, 6, 7: the same along -x, -y or -z
    const oj = j * JNI;
    this.JI[oj + JA] = a;
    this.JI[oj + JB] = b;
    this.JI[oj + JALIVE] = 1;
    this.JI[oj + JSET] = set === undefined ? j : set;
    return j;
  };
  W.weld = function (a, b, breakF, set) {
    const F = this.F,
      oa = a * S,
      ob = b * S;
    return this.joint(
      a,
      b,
      (F[oa + PX] + F[ob + PX]) / 2,
      (F[oa + PY] + F[ob + PY]) / 2,
      (F[oa + PZ] + F[ob + PZ]) / 2,
      breakF,
      set,
      true,
    );
  };
  W.cutJoint = function (j) {
    const oj = j * JNI;
    if (this.JI[oj + JALIVE]) {
      this.JI[oj + JALIVE] = 0;
      this.wake(this.JI[oj + JA]);
      this.wake(this.JI[oj + JB]);
    }
  };
  W.breakSet = function (s) {
    for (let j = 0; j < this.nj; j++) {
      const oj = j * JNI;
      if (this.JI[oj + JSET] === s && this.JI[oj + JALIVE]) {
        this.JI[oj + JALIVE] = 0;
        this.wake(this.JI[oj + JA]);
        this.wake(this.JI[oj + JB]);
      }
    }
  };
  W.jointedTo = function (a, b) {
    for (let j = 0; j < this.nj; j++) {
      const oj = j * JNI;
      if (
        this.JI[oj + JALIVE] &&
        ((this.JI[oj + JA] === a && this.JI[oj + JB] === b) || (this.JI[oj + JA] === b && this.JI[oj + JB] === a))
      )
        return true;
    }
    return false;
  };

  // Hinge (method from the coldsnap walker's addHinge / prepHinge / iterHinge): three point-lock rows, two rows that keep
  // the two axes aligned, a soft servo on the free axis, hard end stops whose impulse is recorded, and a tear rule:
  // load above the rating for 5 steps in a row tears the joint.
  W.hinge = function (a, b, wx, wy, wz, ax, ay, az, opt) {
    opt = opt || {};
    if (this.nh >= this.hcap) throw new Error('hinge capacity');
    const h = this.nh++,
      F = this.F,
      HF = this.HF,
      o = h * HS;
    for (let k = 0; k < HS; k++) HF[o + k] = 0;
    const al = 1 / Math.sqrt(ax * ax + ay * ay + az * az);
    ax *= al;
    ay *= al;
    az *= al;
    let rx, ry, rz;
    if (ax < 0.9 && ax > -0.9) {
      rx = 0;
      ry = az;
      rz = -ay;
    } else {
      rx = -az;
      ry = 0;
      rz = ax;
    } // axis x X or axis x Y
    const rl = 1 / Math.sqrt(rx * rx + ry * ry + rz * rz);
    rx *= rl;
    ry *= rl;
    rz *= rl;
    const loc = (bi, off, x, y, z, pt) => {
      const ob = bi * S,
        r = ob + R0;
      const dx = pt ? x - F[ob + PX] : x,
        dy = pt ? y - F[ob + PY] : y,
        dz = pt ? z - F[ob + PZ] : z;
      HF[o + off] = F[r] * dx + F[r + 3] * dy + F[r + 6] * dz;
      HF[o + off + 1] = F[r + 1] * dx + F[r + 4] * dy + F[r + 7] * dz;
      HF[o + off + 2] = F[r + 2] * dx + F[r + 5] * dy + F[r + 8] * dz;
    };
    quatToR(F, a * S);
    quatToR(F, b * S);
    loc(a, H_LA, wx, wy, wz, true);
    loc(b, H_LB, wx, wy, wz, true);
    loc(a, H_AA, ax, ay, az, false);
    loc(b, H_AB, ax, ay, az, false);
    loc(a, H_RA, rx, ry, rz, false);
    loc(b, H_RB, rx, ry, rz, false);
    HF[o + H_LO] = opt.lo !== undefined ? opt.lo : -1e9;
    HF[o + H_HI] = opt.hi !== undefined ? opt.hi : 1e9;
    HF[o + H_TG] = opt.target || 0;
    HF[o + H_KP] = opt.kp || 0;
    HF[o + H_KD] = opt.kd || 0;
    HF[o + H_MAXT] = opt.maxT !== undefined ? opt.maxT : 1e12;
    HF[o + H_BRK] = opt.breakF !== undefined ? opt.breakF : 1e12;
    HF[o + H_HP] = 1;
    HF[o + H_MODE] = opt.kp || opt.kd ? 1 : 0;
    HF[o + H_BORN] = this.stepCount;
    const oh = h * HN;
    this.HI[oh + JA] = a;
    this.HI[oh + JB] = b;
    this.HI[oh + JALIVE] = 1;
    this.HI[oh + JSET] = opt.set === undefined ? -1 : opt.set;
    return h;
  };
  W.hingeAlive = function (h) {
    return this.HI[h * HN + JALIVE] === 1;
  };
  W.hingeAngle = function (h) {
    return this.HF[h * HS + H_ANG];
  };
  W.hingeTarget = function (h, t) {
    const o = h * HS;
    if (this.HF[o + H_TG] !== t) {
      this.HF[o + H_TG] = t;
      if (this.HI[h * HN + JALIVE]) {
        this.wake(this.HI[h * HN + JA]);
        this.wake(this.HI[h * HN + JB]);
      }
    }
  };
  W.hingeLimp = function (h, limp) {
    this.HF[h * HS + H_MODE] = limp ? 0 : 1;
  };
  W.hingeSlack = function (h) {
    this.HF[h * HS + H_MODE] = 2;
  };
  // (the yard, the jeep) a motor that drives the free axis toward a turning speed (rad/s) with no more than maxT newton metres: a wheel's drive and its brake.
  // Mode 3 is used by nothing else, so every other hinge steps as before.
  W.hingeDrive = function (h, wT, maxT) {
    const o = h * HS;
    this.HF[o + H_MODE] = 3;
    this.HF[o + H_W] = wT;
    this.HF[o + H_MAXT] = maxT;
  };
  // (the yard, the jeep) turn the hinge's axis in body A's own frame (a steered wheel); ref is any direction square to it, also in A's frame
  W.hingeAxisA = function (h, ax, ay, az, rx, ry, rz) {
    const o = h * HS,
      HF = this.HF;
    HF[o + H_AA] = ax;
    HF[o + H_AA + 1] = ay;
    HF[o + H_AA + 2] = az;
    HF[o + H_RA] = rx;
    HF[o + H_RA + 1] = ry;
    HF[o + H_RA + 2] = rz;
  };
  W.cutHinge = function (h) {
    const oh = h * HN;
    if (this.HI[oh + JALIVE]) {
      this.HI[oh + JALIVE] = 0;
      this.wakeIsland(this.HI[oh + JA]);
      this.wakeIsland(this.HI[oh + JB]);
    }
  };
  W.hingedTo = function (a, b) {
    for (let j = 0; j < this.nh; j++) {
      const oj = j * HN;
      if (
        this.HI[oj + JALIVE] &&
        ((this.HI[oj + JA] === a && this.HI[oj + JB] === b) || (this.HI[oj + JA] === b && this.HI[oj + JB] === a))
      )
        return j;
    }
    return -1;
  };

  // ---------------- narrowphase ----------------
  function manAdd(w, px, py, pz, d) {
    if (w.nman >= 8) return;
    const m = w.man,
      k = w.nman * 4;
    m[k] = px;
    m[k + 1] = py;
    m[k + 2] = pz;
    m[k + 3] = d;
    w.nman++;
  }
  function reduceMan(w, nx, ny, nz) {
    // keep at most 4 points: deepest, farthest, then maximise area
    if (w.nman <= 4) return;
    const m = w.man,
      n = w.nman;
    const keep = [0, 0, 0, 0];
    let best = 0;
    for (let i = 1; i < n; i++) if (m[i * 4 + 3] > m[best * 4 + 3]) best = i;
    keep[0] = best;
    let f = -1,
      fd = -1;
    for (let i = 0; i < n; i++) {
      const dx = m[i * 4] - m[best * 4],
        dy = m[i * 4 + 1] - m[best * 4 + 1],
        dz = m[i * 4 + 2] - m[best * 4 + 2];
      const d = dx * dx + dy * dy + dz * dz;
      if (d > fd) {
        fd = d;
        f = i;
      }
    }
    keep[1] = f;
    let g = -1,
      ga = -1,
      gs = 0;
    for (let i = 0; i < n; i++) {
      const ax = m[f * 4] - m[best * 4],
        ay = m[f * 4 + 1] - m[best * 4 + 1],
        az = m[f * 4 + 2] - m[best * 4 + 2];
      const bx = m[i * 4] - m[best * 4],
        by = m[i * 4 + 1] - m[best * 4 + 1],
        bz = m[i * 4 + 2] - m[best * 4 + 2];
      const s = (ay * bz - az * by) * nx + (az * bx - ax * bz) * ny + (ax * by - ay * bx) * nz;
      const a = s < 0 ? -s : s;
      if (a > ga) {
        ga = a;
        g = i;
        gs = s;
      }
    }
    keep[2] = g;
    let h = -1,
      ha = -1;
    for (let i = 0; i < n; i++) {
      if (i === best || i === f || i === g) continue;
      // area added on opposite side
      const ax = m[f * 4] - m[best * 4],
        ay = m[f * 4 + 1] - m[best * 4 + 1],
        az = m[f * 4 + 2] - m[best * 4 + 2];
      const bx = m[i * 4] - m[best * 4],
        by = m[i * 4 + 1] - m[best * 4 + 1],
        bz = m[i * 4 + 2] - m[best * 4 + 2];
      const s = (ay * bz - az * by) * nx + (az * bx - ax * bz) * ny + (ax * by - ay * bx) * nz;
      const a = gs > 0 ? -s : s;
      if (a > ha) {
        ha = a;
        h = i;
      }
    }
    const out = w.polyA;
    let c = 0;
    for (let q = 0; q < 4; q++) {
      const i = q === 3 ? h : keep[q];
      if (i < 0) continue;
      out[c * 4] = m[i * 4];
      out[c * 4 + 1] = m[i * 4 + 1];
      out[c * 4 + 2] = m[i * 4 + 2];
      out[c * 4 + 3] = m[i * 4 + 3];
      c++;
    }
    for (let k = 0; k < c * 4; k++) m[k] = out[k];
    w.nman = c;
  }
  function emit(w, a, b, nx, ny, nz) {
    for (let k = 0; k < w.nman; k++) {
      if (w.nc >= w.maxC) return;
      const c = w.nc++,
        o = c * CS,
        CF = w.CF,
        m = w.man;
      CF[o + C_NX] = nx;
      CF[o + C_NY] = ny;
      CF[o + C_NZ] = nz;
      CF[o + C_PX] = m[k * 4];
      CF[o + C_PY] = m[k * 4 + 1];
      CF[o + C_PZ] = m[k * 4 + 2];
      CF[o + C_D] = m[k * 4 + 3];
      w.CI[c * 2] = a;
      w.CI[c * 2 + 1] = b;
    }
  }
  function sphereSphere(w, a, b) {
    const F = w.F,
      oa = a * S,
      ob = b * S;
    const dx = F[ob + PX] - F[oa + PX],
      dy = F[ob + PY] - F[oa + PY],
      dz = F[ob + PZ] - F[oa + PZ];
    const r = F[oa + HX] + F[ob + HX];
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > r * r) return;
    let d = Math.sqrt(d2),
      nx,
      ny,
      nz;
    if (d < 1e-9) {
      nx = 0;
      ny = 1;
      nz = 0;
      d = 0;
    } else {
      nx = dx / d;
      ny = dy / d;
      nz = dz / d;
    }
    w.nman = 0;
    const ra = F[oa + HX];
    manAdd(
      w,
      F[oa + PX] + nx * (ra - (r - d) * 0.5),
      F[oa + PY] + ny * (ra - (r - d) * 0.5),
      F[oa + PZ] + nz * (ra - (r - d) * 0.5),
      r - d,
    );
    emit(w, a, b, nx, ny, nz);
  }
  function boxSphere(w, a, b, flip) {
    // a = box, b = sphere; normal from box to sphere unless flip
    const F = w.F,
      oa = a * S,
      ob = b * S,
      r = oa + R0;
    const dx = F[ob + PX] - F[oa + PX],
      dy = F[ob + PY] - F[oa + PY],
      dz = F[ob + PZ] - F[oa + PZ];
    const lx = F[r] * dx + F[r + 3] * dy + F[r + 6] * dz,
      ly = F[r + 1] * dx + F[r + 4] * dy + F[r + 7] * dz,
      lz = F[r + 2] * dx + F[r + 5] * dy + F[r + 8] * dz;
    const hx = F[oa + HX],
      hy = F[oa + HY],
      hz = F[oa + HZ],
      rad = F[ob + HX];
    const qx = lx < -hx ? -hx : lx > hx ? hx : lx,
      qy = ly < -hy ? -hy : ly > hy ? hy : ly,
      qz = lz < -hz ? -hz : lz > hz ? hz : lz;
    const ex = lx - qx,
      ey = ly - qy,
      ez = lz - qz;
    const d2 = ex * ex + ey * ey + ez * ez;
    if (d2 > rad * rad) return;
    let nlx, nly, nlz, depth, px, py, pz;
    if (d2 > 1e-12) {
      const d = Math.sqrt(d2);
      nlx = ex / d;
      nly = ey / d;
      nlz = ez / d;
      depth = rad - d;
      px = qx;
      py = qy;
      pz = qz;
    } else {
      const fx = hx - Math.abs(lx),
        fy = hy - Math.abs(ly),
        fz = hz - Math.abs(lz);
      nlx = 0;
      nly = 0;
      nlz = 0;
      if (fx <= fy && fx <= fz) {
        nlx = lx < 0 ? -1 : 1;
        depth = rad + fx;
      } else if (fy <= fz) {
        nly = ly < 0 ? -1 : 1;
        depth = rad + fy;
      } else {
        nlz = lz < 0 ? -1 : 1;
        depth = rad + fz;
      }
      px = lx;
      py = ly;
      pz = lz;
    }
    let nx = F[r] * nlx + F[r + 1] * nly + F[r + 2] * nlz,
      ny = F[r + 3] * nlx + F[r + 4] * nly + F[r + 5] * nlz,
      nz = F[r + 6] * nlx + F[r + 7] * nly + F[r + 8] * nlz;
    const wx = F[oa + PX] + F[r] * px + F[r + 1] * py + F[r + 2] * pz,
      wy = F[oa + PY] + F[r + 3] * px + F[r + 4] * py + F[r + 5] * pz,
      wz = F[oa + PZ] + F[r + 6] * px + F[r + 7] * py + F[r + 8] * pz;
    w.nman = 0;
    manAdd(w, wx + nx * depth * 0.5, wy + ny * depth * 0.5, wz + nz * depth * 0.5, depth);
    if (flip) emit(w, b, a, -nx, -ny, -nz);
    else emit(w, a, b, nx, ny, nz);
  }
  // box-box SAT + clipping
  const AX = new Float64Array(9),
    BX = new Float64Array(9),
    HA = new Float64Array(3),
    HB = new Float64Array(3),
    CM = new Float64Array(9),
    ACM = new Float64Array(9);
  function clipPoly(inp, n, out, ax, ay, az, off) {
    // keep points with dot(p,a) <= off
    let m = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const pix = inp[i * 3],
        piy = inp[i * 3 + 1],
        piz = inp[i * 3 + 2],
        pjx = inp[j * 3],
        pjy = inp[j * 3 + 1],
        pjz = inp[j * 3 + 2];
      const di = pix * ax + piy * ay + piz * az - off,
        dj = pjx * ax + pjy * ay + pjz * az - off;
      if (di <= 0) {
        out[m * 3] = pix;
        out[m * 3 + 1] = piy;
        out[m * 3 + 2] = piz;
        m++;
      }
      if (di <= 0 !== dj <= 0) {
        const t = di / (di - dj);
        out[m * 3] = pix + (pjx - pix) * t;
        out[m * 3 + 1] = piy + (pjy - piy) * t;
        out[m * 3 + 2] = piz + (pjz - piz) * t;
        m++;
      }
      if (m >= 15) break;
    }
    return m;
  }
  function faceContact(w, refAx, refH, refC, ri, incAx, incH, incC, nx, ny, nz) {
    // reference face normal n (pointing toward incident body). returns manifold in w.man (points & depths)
    let bj = 0,
      bd = -1;
    for (let j = 0; j < 3; j++) {
      const d = Math.abs(incAx[j * 3] * nx + incAx[j * 3 + 1] * ny + incAx[j * 3 + 2] * nz);
      if (d > bd) {
        bd = d;
        bj = j;
      }
    }
    const sgn = incAx[bj * 3] * nx + incAx[bj * 3 + 1] * ny + incAx[bj * 3 + 2] * nz > 0 ? -1 : 1;
    const fcx = incC[0] + incAx[bj * 3] * incH[bj] * sgn,
      fcy = incC[1] + incAx[bj * 3 + 1] * incH[bj] * sgn,
      fcz = incC[2] + incAx[bj * 3 + 2] * incH[bj] * sgn;
    const u = (bj + 1) % 3,
      v = (bj + 2) % 3;
    const ux = incAx[u * 3] * incH[u],
      uy = incAx[u * 3 + 1] * incH[u],
      uz = incAx[u * 3 + 2] * incH[u];
    const vx = incAx[v * 3] * incH[v],
      vy = incAx[v * 3 + 1] * incH[v],
      vz = incAx[v * 3 + 2] * incH[v];
    let P = w.polyA,
      Q = w.polyB;
    P[0] = fcx + ux + vx;
    P[1] = fcy + uy + vy;
    P[2] = fcz + uz + vz;
    P[3] = fcx - ux + vx;
    P[4] = fcy - uy + vy;
    P[5] = fcz - uz + vz;
    P[6] = fcx - ux - vx;
    P[7] = fcy - uy - vy;
    P[8] = fcz - uz - vz;
    P[9] = fcx + ux - vx;
    P[10] = fcy + uy - vy;
    P[11] = fcz + uz - vz;
    let n = 4;
    for (let s = 1; s <= 2 && n > 0; s++) {
      const k = (ri + s) % 3;
      const kx = refAx[k * 3],
        ky = refAx[k * 3 + 1],
        kz = refAx[k * 3 + 2];
      const c = refC[0] * kx + refC[1] * ky + refC[2] * kz;
      n = clipPoly(P, n, Q, kx, ky, kz, c + refH[k]);
      let t = P;
      P = Q;
      Q = t;
      n = clipPoly(P, n, Q, -kx, -ky, -kz, -c + refH[k]);
      t = P;
      P = Q;
      Q = t;
    }
    const refD = refC[0] * nx + refC[1] * ny + refC[2] * nz + refH[ri];
    w.nman = 0;
    for (let i = 0; i < n; i++) {
      const s = P[i * 3] * nx + P[i * 3 + 1] * ny + P[i * 3 + 2] * nz - refD;
      if (s <= 0.002) manAdd(w, P[i * 3] - nx * s * 0.5, P[i * 3 + 1] - ny * s * 0.5, P[i * 3 + 2] - nz * s * 0.5, -s);
    }
    // keep polyA safe: reduceMan uses polyA as scratch; P may be polyA -> copy done already into man
  }
  const CA = new Float64Array(3),
    CB = new Float64Array(3);
  function boxBox(w, a, b) {
    const F = w.F,
      oa = a * S,
      ob = b * S,
      ra = oa + R0,
      rb = ob + R0;
    for (let k = 0; k < 3; k++) {
      AX[k * 3] = F[ra + k];
      AX[k * 3 + 1] = F[ra + 3 + k];
      AX[k * 3 + 2] = F[ra + 6 + k];
      BX[k * 3] = F[rb + k];
      BX[k * 3 + 1] = F[rb + 3 + k];
      BX[k * 3 + 2] = F[rb + 6 + k];
    }
    HA[0] = F[oa + HX];
    HA[1] = F[oa + HY];
    HA[2] = F[oa + HZ];
    HB[0] = F[ob + HX];
    HB[1] = F[ob + HY];
    HB[2] = F[ob + HZ];
    CA[0] = F[oa + PX];
    CA[1] = F[oa + PY];
    CA[2] = F[oa + PZ];
    CB[0] = F[ob + PX];
    CB[1] = F[ob + PY];
    CB[2] = F[ob + PZ];
    const dx = CB[0] - CA[0],
      dy = CB[1] - CA[1],
      dz = CB[2] - CA[2];
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        const c = AX[i * 3] * BX[j * 3] + AX[i * 3 + 1] * BX[j * 3 + 1] + AX[i * 3 + 2] * BX[j * 3 + 2];
        CM[i * 3 + j] = c;
        ACM[i * 3 + j] = Math.abs(c) + 1e-9;
      }
    let sA = -1e30,
      iA = 0,
      sB = -1e30,
      jB = 0;
    for (let i = 0; i < 3; i++) {
      const s =
        Math.abs(dx * AX[i * 3] + dy * AX[i * 3 + 1] + dz * AX[i * 3 + 2]) -
        (HA[i] + HB[0] * ACM[i * 3] + HB[1] * ACM[i * 3 + 1] + HB[2] * ACM[i * 3 + 2]);
      if (s > 0) return;
      if (s > sA) {
        sA = s;
        iA = i;
      }
    }
    for (let j = 0; j < 3; j++) {
      const s =
        Math.abs(dx * BX[j * 3] + dy * BX[j * 3 + 1] + dz * BX[j * 3 + 2]) -
        (HB[j] + HA[0] * ACM[j] + HA[1] * ACM[3 + j] + HA[2] * ACM[6 + j]);
      if (s > 0) return;
      if (s > sB) {
        sB = s;
        jB = j;
      }
    }
    let sE = -1e30,
      eI = -1,
      eJ = -1,
      eLx = 0,
      eLy = 0,
      eLz = 0;
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        let lx = AX[i * 3 + 1] * BX[j * 3 + 2] - AX[i * 3 + 2] * BX[j * 3 + 1],
          ly = AX[i * 3 + 2] * BX[j * 3] - AX[i * 3] * BX[j * 3 + 2],
          lz = AX[i * 3] * BX[j * 3 + 1] - AX[i * 3 + 1] * BX[j * 3];
        const l2 = lx * lx + ly * ly + lz * lz;
        if (l2 < 1e-6) continue;
        const il = 1 / Math.sqrt(l2);
        lx *= il;
        ly *= il;
        lz *= il;
        let rA = 0,
          rB = 0;
        for (let k = 0; k < 3; k++) {
          rA += HA[k] * Math.abs(AX[k * 3] * lx + AX[k * 3 + 1] * ly + AX[k * 3 + 2] * lz);
          rB += HB[k] * Math.abs(BX[k * 3] * lx + BX[k * 3 + 1] * ly + BX[k * 3 + 2] * lz);
        }
        const s = Math.abs(dx * lx + dy * ly + dz * lz) - rA - rB;
        if (s > 0) return;
        if (s > sE) {
          sE = s;
          eI = i;
          eJ = j;
          eLx = lx;
          eLy = ly;
          eLz = lz;
        }
      }
    let useB = sB > 0.95 * sA + 0.002;
    const sF = useB ? sB : sA;
    if (eI >= 0 && sE > 0.95 * sF + 0.01) {
      // edge-edge
      let nx = eLx,
        ny = eLy,
        nz = eLz;
      if (dx * nx + dy * ny + dz * nz < 0) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
      }
      let pax = CA[0],
        pay = CA[1],
        paz = CA[2],
        pbx = CB[0],
        pby = CB[1],
        pbz = CB[2];
      for (let k = 0; k < 3; k++) {
        if (k !== eI) {
          const s = AX[k * 3] * nx + AX[k * 3 + 1] * ny + AX[k * 3 + 2] * nz > 0 ? HA[k] : -HA[k];
          pax += AX[k * 3] * s;
          pay += AX[k * 3 + 1] * s;
          paz += AX[k * 3 + 2] * s;
        }
        if (k !== eJ) {
          const s = BX[k * 3] * nx + BX[k * 3 + 1] * ny + BX[k * 3 + 2] * nz > 0 ? -HB[k] : HB[k];
          pbx += BX[k * 3] * s;
          pby += BX[k * 3 + 1] * s;
          pbz += BX[k * 3 + 2] * s;
        }
      }
      const ux = AX[eI * 3],
        uy = AX[eI * 3 + 1],
        uz = AX[eI * 3 + 2],
        vx = BX[eJ * 3],
        vy = BX[eJ * 3 + 1],
        vz = BX[eJ * 3 + 2];
      const w0x = pax - pbx,
        w0y = pay - pby,
        w0z = paz - pbz;
      const bb = ux * vx + uy * vy + uz * vz,
        d = ux * w0x + uy * w0y + uz * w0z,
        e = vx * w0x + vy * w0y + vz * w0z;
      const den = 1 - bb * bb;
      let s = 0,
        t = 0;
      if (den > 1e-9) {
        s = (bb * e - d) / den;
        t = (e - bb * d) / den;
      }
      if (s < -HA[eI]) s = -HA[eI];
      else if (s > HA[eI]) s = HA[eI];
      if (t < -HB[eJ]) t = -HB[eJ];
      else if (t > HB[eJ]) t = HB[eJ];
      const qx = (pax + ux * s + pbx + vx * t) * 0.5,
        qy = (pay + uy * s + pby + vy * t) * 0.5,
        qz = (paz + uz * s + pbz + vz * t) * 0.5;
      w.nman = 0;
      manAdd(w, qx, qy, qz, -sE);
      emit(w, a, b, nx, ny, nz);
      return;
    }
    if (!useB) {
      let nx = AX[iA * 3],
        ny = AX[iA * 3 + 1],
        nz = AX[iA * 3 + 2];
      if (dx * nx + dy * ny + dz * nz < 0) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
      }
      faceContact(w, AX, HA, CA, iA, BX, HB, CB, nx, ny, nz);
      reduceMan(w, nx, ny, nz);
      emit(w, a, b, nx, ny, nz);
    } else {
      let nx = BX[jB * 3],
        ny = BX[jB * 3 + 1],
        nz = BX[jB * 3 + 2];
      if (dx * nx + dy * ny + dz * nz > 0) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
      } // from B toward A
      faceContact(w, BX, HB, CB, jB, AX, HA, CA, nx, ny, nz);
      reduceMan(w, nx, ny, nz);
      emit(w, a, b, -nx, -ny, -nz);
    }
  }

  // ---------------- step ----------------
  W.collide = function (a, b) {
    const sa = this.I[a * NI + SH],
      sb = this.I[b * NI + SH];
    if (sa === BOX && sb === BOX) boxBox(this, a, b);
    else if (sa === SPHERE && sb === SPHERE) sphereSphere(this, a, b);
    else if (sa === BOX) boxSphere(this, a, b, false);
    else boxSphere(this, b, a, true);
  };

  W.step = function () {
    const F = this.F,
      I = this.I,
      n = this.n,
      dt = DT;
    this.nev = 0;
    this.nc = 0;
    // 1. orientation matrices, AABBs for awake dynamics
    let awake = 0;
    for (let i = 0; i < n; i++) {
      const fl = I[i * NI + FL];
      if ((fl & (F_ACTIVE | F_STATIC | F_SLEEP)) !== F_ACTIVE) continue;
      awake++;
      quatToR(F, i * S);
      computeAABB(this, i);
      F[i * S + IMPACT] = 0;
      I[i * NI + HIT] = -1;
    }
    this.stats.awake = awake;
    // 2. broadphase: insertion sort by minX then sweep
    const ord = this.order,
      no = this.nOrder,
      AB = this.AB;
    for (let k = 1; k < no; k++) {
      const v = ord[k],
        x = AB[v * 6];
      let j = k - 1;
      while (j >= 0 && AB[ord[j] * 6] > x) {
        ord[j + 1] = ord[j];
        j--;
      }
      ord[j + 1] = v;
    }
    let pairs = 0;
    for (let k = 0; k < no; k++) {
      const a = ord[k],
        fa = I[a * NI + FL];
      if (!(fa & F_ACTIVE) || fa & F_GHOST) continue;
      const aMaxX = AB[a * 6 + 3];
      const aDyn = (fa & (F_STATIC | F_SLEEP)) === 0;
      for (let m = k + 1; m < no; m++) {
        const b = ord[m];
        if (AB[b * 6] > aMaxX) break;
        const fb = I[b * NI + FL];
        if (!(fb & F_ACTIVE) || fb & F_GHOST) continue;
        const bDyn = (fb & (F_STATIC | F_SLEEP)) === 0;
        if (!aDyn && !bDyn) continue;
        if (
          AB[a * 6 + 1] > AB[b * 6 + 4] ||
          AB[b * 6 + 1] > AB[a * 6 + 4] ||
          AB[a * 6 + 2] > AB[b * 6 + 5] ||
          AB[b * 6 + 2] > AB[a * 6 + 5]
        )
          continue;
        const ga = I[a * NI + GR],
          gb = I[b * NI + GR];
        if (ga !== 0 && ga === gb) continue;
        if (ga >= 851 && gb >= 851 && ga < 900 && gb < 900 && (ga === 851 || gb === 851)) continue; // (the yard, version 94) groups 852 to 899 meet each other but not group 851, the zombies' parts: what is in them meets the zombies in the zombies' own world only
        if (
          (I[a * NI + I7] !== 0 && I[a * NI + I7] === I[b * NI + GR]) ||
          (I[b * NI + I7] !== 0 && I[b * NI + I7] === ga)
        )
          continue; // a body may name one group it leaves to another solver (opt.shun): masonry and the dead's parts, which meet in the zombies' world
        pairs++;
        const lo = a < b ? a : b,
          hi = a < b ? b : a;
        const c0 = this.nc;
        this.collide(lo, hi);
        if (this.nc > c0) {
          // wake sleeping partner if hit with speed
          const sl = fa & F_SLEEP ? a : fb & F_SLEEP ? b : -1;
          if (sl >= 0) {
            const other = sl === a ? b : a,
              oo = other * S;
            const v2 =
              F[oo + VX] * F[oo + VX] +
              F[oo + VY] * F[oo + VY] +
              F[oo + VZ] * F[oo + VZ] +
              0.25 * (F[oo + WX] * F[oo + WX] + F[oo + WY] * F[oo + WY] + F[oo + WZ] * F[oo + WZ]);
            if (v2 > WAKE_V2 && !(I[other * NI + FL] & F_STATIC)) {
              this.touchWake(sl, F[oo + IM] > 0 ? 1 / F[oo + IM] : 1e9);
            }
          }
        }
      }
    }
    this.stats.pairs = pairs;
    this.stats.contacts = this.nc;
    // 3. gravity, damping, world inertia for dynamic awake
    for (let i = 0; i < n; i++) {
      const fl = I[i * NI + FL];
      if ((fl & (F_ACTIVE | F_STATIC | F_SLEEP)) !== F_ACTIVE) continue;
      const o = i * S;
      F[o + VY] -= GRAV * dt;
      const ld = 1 - F[o + LD] * dt,
        ad = 1 - F[o + AD] * dt;
      F[o + VX] *= ld;
      F[o + VY] *= ld;
      F[o + VZ] *= ld;
      F[o + WX] *= ad;
      F[o + WY] *= ad;
      F[o + WZ] *= ad;
      if (fl & F_LOCK) {
        F[o + WX] = 0;
        F[o + WY] = 0;
        F[o + WZ] = 0;
      }
      worldInertia(F, o);
      F[o + PVX] = F[o + PVY] = F[o + PVZ] = F[o + PWX] = F[o + PWY] = F[o + PWZ] = 0;
    }
    // 4. contact prep
    const CF = this.CF,
      CI = this.CI,
      nc = this.nc;
    for (let c = 0; c < nc; c++) {
      const o = c * CS,
        a = CI[c * 2],
        b = CI[c * 2 + 1];
      const da = (I[a * NI + FL] & (F_STATIC | F_SLEEP)) === 0,
        db = (I[b * NI + FL] & (F_STATIC | F_SLEEP)) === 0;
      if (!da) CI[c * 2] = -1 - a;
      if (!db) CI[c * 2 + 1] = -1 - b; // negative => immovable
      const oa = a * S,
        ob = b * S;
      const nx = CF[o + C_NX],
        ny = CF[o + C_NY],
        nz = CF[o + C_NZ];
      const rax = CF[o + C_PX] - F[oa + PX],
        ray = CF[o + C_PY] - F[oa + PY],
        raz = CF[o + C_PZ] - F[oa + PZ];
      const rbx = CF[o + C_PX] - F[ob + PX],
        rby = CF[o + C_PY] - F[ob + PY],
        rbz = CF[o + C_PZ] - F[ob + PZ];
      CF[o + C_RAX] = rax;
      CF[o + C_RAY] = ray;
      CF[o + C_RAZ] = raz;
      CF[o + C_RBX] = rbx;
      CF[o + C_RBY] = rby;
      CF[o + C_RBZ] = rbz;
      let t1x, t1y, t1z;
      if (Math.abs(nx) > 0.57) {
        t1x = ny;
        t1y = -nx;
        t1z = 0;
      } else {
        t1x = 0;
        t1y = nz;
        t1z = -ny;
      }
      const tl = 1 / Math.sqrt(t1x * t1x + t1y * t1y + t1z * t1z);
      t1x *= tl;
      t1y *= tl;
      t1z *= tl;
      const t2x = ny * t1z - nz * t1y,
        t2y = nz * t1x - nx * t1z,
        t2z = nx * t1y - ny * t1x;
      CF[o + C_T1X] = t1x;
      CF[o + C_T1Y] = t1y;
      CF[o + C_T1Z] = t1z;
      CF[o + C_T2X] = t2x;
      CF[o + C_T2Y] = t2y;
      CF[o + C_T2Z] = t2z;
      CF[o + C_KN] = 1 / kEff(F, da ? oa : -1, db ? ob : -1, rax, ray, raz, rbx, rby, rbz, nx, ny, nz);
      CF[o + C_KT1] = 1 / kEff(F, da ? oa : -1, db ? ob : -1, rax, ray, raz, rbx, rby, rbz, t1x, t1y, t1z);
      CF[o + C_KT2] = 1 / kEff(F, da ? oa : -1, db ? ob : -1, rax, ray, raz, rbx, rby, rbz, t2x, t2y, t2z);
      CF[o + C_MU] = Math.sqrt(F[oa + FR] * F[ob + FR]);
      const vn = relVel(F, da ? oa : -1, db ? ob : -1, rax, ray, raz, rbx, rby, rbz, nx, ny, nz);
      const e = F[oa + RE] > F[ob + RE] ? F[oa + RE] : F[ob + RE];
      CF[o + C_VB] = vn < -1.0 ? -e * vn : 0;
      CF[o + C_JN] = 0;
      CF[o + C_JT1] = 0;
      CF[o + C_JT2] = 0;
      CF[o + C_PJ] = 0;
      const pen = CF[o + C_D] - SLOP;
      let pb = pen > 0 ? (BETA * pen) / dt : 0;
      if (pb > MAXPV) pb = MAXPV;
      CF[o + C_PB] = pb;
      // impact impulse estimate
      const imp = vn < -0.6 ? (-vn - 0.6) * CF[o + C_KN] : 0;
      if (imp > 0) {
        if (imp > F[oa + IMPACT]) {
          F[oa + IMPACT] = imp;
          I[a * NI + HIT] = b;
        }
        if (imp > F[ob + IMPACT]) {
          F[ob + IMPACT] = imp;
          I[b * NI + HIT] = a;
        }
        if (imp > 0.15 && this.nev < this.maxEv) {
          const e6 = this.nev++ * 6,
            EV = this.EV;
          EV[e6] = a;
          EV[e6 + 1] = b;
          EV[e6 + 2] = imp;
          EV[e6 + 3] = CF[o + C_PX];
          EV[e6 + 4] = CF[o + C_PY];
          EV[e6 + 5] = CF[o + C_PZ];
        }
      }
    }
    // 4b. warm start from last step's matching contact
    const WT = this.WT,
      PKEY = this.PKEY,
      PPOS = this.PPOS,
      PIMP = this.PIMP,
      cap = this.cap;
    for (let c = 0; c < nc; c++) {
      const o = c * CS;
      let a = CI[c * 2],
        b = CI[c * 2 + 1];
      if (a < 0) a = -1 - a;
      if (b < 0) b = -1 - b;
      const key = a * cap + b;
      let h = (Math.imul(key, 0x9e3779b1) >>> 19) & 8191,
        st = -1;
      for (let p = 0; p < 8192; p++) {
        const e = WT[h];
        if (e < 0) break;
        if (PKEY[e] === key) {
          st = e;
          break;
        }
        h = (h + 1) & 8191;
      }
      if (st < 0) continue;
      let best = -1,
        bd = 0.01;
      for (let e = st; e < this.nprev && PKEY[e] === key; e++) {
        const dx = PPOS[e * 3] - CF[o + C_PX],
          dy = PPOS[e * 3 + 1] - CF[o + C_PY],
          dz = PPOS[e * 3 + 2] - CF[o + C_PZ];
        const d = dx * dx + dy * dy + dz * dz;
        if (d < bd) {
          bd = d;
          best = e;
        }
      }
      if (best < 0) continue;
      const jn = PIMP[best * 3],
        j1 = PIMP[best * 3 + 1],
        j2 = PIMP[best * 3 + 2];
      CF[o + C_JN] = jn;
      CF[o + C_JT1] = j1;
      CF[o + C_JT2] = j2;
      const px = CF[o + C_NX] * jn + CF[o + C_T1X] * j1 + CF[o + C_T2X] * j2,
        py = CF[o + C_NY] * jn + CF[o + C_T1Y] * j1 + CF[o + C_T2Y] * j2,
        pz = CF[o + C_NZ] * jn + CF[o + C_T1Z] * j1 + CF[o + C_T2Z] * j2;
      if (CI[c * 2] >= 0) applyImp(F, a * S, CF[o + C_RAX], CF[o + C_RAY], CF[o + C_RAZ], px, py, pz, -1, VX, WX);
      if (CI[c * 2 + 1] >= 0) applyImp(F, b * S, CF[o + C_RBX], CF[o + C_RBY], CF[o + C_RBZ], px, py, pz, 1, VX, WX);
    }
    // 5. joint prep (a sleeping member is a static anchor, as in coldsnap's solveWelds)
    const JF = this.JF,
      JI = this.JI,
      JK = this.JK,
      nj = this.nj;
    // (version 141) a stone weld starts each step from nothing, as coldsnap's welds do (coldsnap zeroes each weld's sum after its break pass): carried over from
    // step to step, as the yard's other joints are, the sums round a closed ring of welds (a building) grew a little every step until they broke it
    for (let i = 0; i < this.jx.length; i++) {
      const o = this.jx[i] * JS;
      JF[o + 7] = JF[o + 8] = JF[o + 9] = 0;
      JK[this.jx[i] * 16 + 12] = JK[this.jx[i] * 16 + 13] = JK[this.jx[i] * 16 + 14] = 0;
    }
    // (the yard, version 187) the joints at work this step are listed once, in their own order, and every pass below goes over that list: with a whole town
    // of masonry in the one world, each pass went over thousands of joints asleep to find the few awake. The same joints are solved in the same order.
    const aj = this._aj || (this._aj = new Int32Array(this.jcap));
    let naj = 0;
    for (let j = 0; j < nj; j++) {
      const oj = j * JNI;
      JK[j * 16 + 15] = 0;
      if (!JI[oj + JALIVE]) continue;
      const a = JI[oj + JA],
        b = JI[oj + JB],
        fa = I[a * NI + FL],
        fb = I[b * NI + FL];
      if (!(fa & F_ACTIVE) || !(fb & F_ACTIVE)) {
        JI[oj + JALIVE] = 0;
        continue;
      }
      if (fa & (F_SLEEP | F_STATIC) && fb & (F_SLEEP | F_STATIC)) continue;
      prepJoint(this, j);
      if (JK[j * 16 + 15] === 1) aj[naj++] = j;
    }
    const HI = this.HI,
      HK = this.HK,
      HF = this.HF,
      nh = this.nh;
    for (let j = 0; j < nh; j++) {
      const oj = j * HN;
      HK[j * HKS + 22] = 0;
      if (!HI[oj + JALIVE]) continue;
      const a = HI[oj + JA],
        b = HI[oj + JB],
        fa = I[a * NI + FL],
        fb = I[b * NI + FL];
      if (!(fa & F_ACTIVE) || !(fb & F_ACTIVE)) {
        HI[oj + JALIVE] = 0;
        continue;
      }
      if (fa & (F_SLEEP | F_STATIC) && fb & (F_SLEEP | F_STATIC)) continue;
      prepHinge(this, j);
    }
    // 6. velocity iterations
    const vit = this.velIt;
    for (let it = 0; it < vit; it++) {
      for (let q = 0; q < naj; q++) if (JI[aj[q] * JNI + JALIVE] && JK[aj[q] * 16 + 15] === 1) solveJoint(this, aj[q]);
      for (let j = 0; j < nh; j++) if (HK[j * HKS + 22] === 1) solveHinge(this, j);
      for (let c = 0; c < nc; c++) solveContact(this, c);
    }
    // (version 136) and the stone welds again, with the contacts, till they have had what coldsnap gives them: twelve passes in each of its two steps to this one's
    if (this.jx.length) {
      const jx0 = this.jx,
        jx = this._ajx || (this._ajx = []);
      jx.length = 0;
      for (let i = 0; i < jx0.length; i++) if (JK[jx0[i] * 16 + 15] === 1) jx.push(jx0[i]); // the stone welds at work this step, in their own order
      let any = 0;
      for (let i = 0; i < jx.length; i++) if (JI[jx[i] * JNI + JALIVE] && JK[jx[i] * 16 + 15] === 1) any = 1;
      // (version 143) coldsnap's solver load (coldsnap core.js 2427-2434): its stone welds with an end awake, plus every contact, take 12 passes a 1/120 s step,
      // 7 above 450 and 4 above 900; one step here is two of its, so 24, 14 or 8 in all, of which VEL_IT are given above. Before, always 10 + 30.
      let load = nc;
      for (let i = 0; i < jx.length; i++) if (JI[jx[i] * JNI + JALIVE] && JK[jx[i] * 16 + 15] === 1) load++;
      const xIt = Math.max(0, 2 * (load > 900 ? 4 : load > 450 ? 7 : 12) - vit);
      for (let it = 0; any && it < xIt; it++) {
        for (let i = 0; i < jx.length; i++) {
          const j = jx[i];
          if (JI[j * JNI + JALIVE] && JK[j * 16 + 15] === 1) solveJoint(this, j);
        }
        for (let c = 0; c < nc; c++) solveContact(this, c);
      }
    }
    for (let it = 0; it < POS_IT; it++) {
      for (let q = 0; q < naj; q++) {
        const j = aj[q];
        if (JF[j * JS + 11] >= 2 && JI[j * JNI + JALIVE] && JK[j * 16 + 15] === 1) mortarPseudo(this, j);
      }
      // (version 141) the stone welds have their drift taken out the same way: each weld is made toward its +x, +y or +z neighbour, so b is the stone above
      // or beyond, and each course is set back on the one below it in turn. Without it a ring of stones kept awake crept apart and tore its welds in seconds.
      const jxa = this._ajx || this.jx;
      for (let i = 0; i < jxa.length; i++) {
        const j = jxa[i];
        if (JI[j * JNI + JALIVE] && JK[j * 16 + 15] === 1) mortarPseudo(this, j);
      }
      for (let c = 0; c < nc; c++) solvePseudo(this, c);
    }
    // 6b. store warm impulses
    if (this.nprev > 0) WT.fill(-1);
    for (let c = 0; c < nc; c++) {
      const o = c * CS;
      let a = CI[c * 2],
        b = CI[c * 2 + 1];
      if (a < 0) a = -1 - a;
      if (b < 0) b = -1 - b;
      const key = a * cap + b;
      PKEY[c] = key;
      PPOS[c * 3] = CF[o + C_PX];
      PPOS[c * 3 + 1] = CF[o + C_PY];
      PPOS[c * 3 + 2] = CF[o + C_PZ];
      PIMP[c * 3] = CF[o + C_JN];
      PIMP[c * 3 + 1] = CF[o + C_JT1];
      PIMP[c * 3 + 2] = CF[o + C_JT2];
      if (c === 0 || PKEY[c - 1] !== key) {
        let h = (Math.imul(key, 0x9e3779b1) >>> 19) & 8191;
        while (WT[h] >= 0) h = (h + 1) & 8191;
        WT[h] = c;
      }
    }
    this.nprev = nc;
    // 7. joint breaking
    for (let j = 0; j < nj; j++) {
      const oj = j * JNI;
      if (!JI[oj + JALIVE] || JK[j * 16 + 15] !== 1) continue;
      const o7 = j * JS;
      if (this.stepCount - JF[o7 + 10] < 30) continue; // half-second grace
      let f;
      if (JF[o7 + 11] >= 2) {
        // a mortar joint is pulled apart or sheared, never crushed: the push across its face counts only when it pulls, and a joint pressed together
        // resists sliding by that press times the friction of brick on mortar as well as by its bond
        const ra = JI[oj + JA] * S + R0,
          ax = (JF[o7 + 11] - 2) % 3,
          sg = JF[o7 + 11] >= 5 ? -1 : 1, // (version 98) 5, 6, 7: the face looks the other way along that axis
          nx = sg * F[ra + ax],
          ny = sg * F[ra + 3 + ax],
          nz = sg * F[ra + 6 + ax],
          pn = JF[o7 + 7] * nx + JF[o7 + 8] * ny + JF[o7 + 9] * nz, // along the face's line from a to b: more than nothing presses the two together
          sx = JF[o7 + 7] - pn * nx,
          sy = JF[o7 + 8] - pn * ny,
          sz = JF[o7 + 9] - pn * nz;
        let sh = Math.sqrt(sx * sx + sy * sy + sz * sz);
        if (pn > 0) sh = sh > MORTAR_MU * pn ? sh - MORTAR_MU * pn : 0;
        const tn = pn < 0 ? -pn : 0;
        f = Math.sqrt(tn * tn + sh * sh) / dt;
        // and mortar does not stretch: once the two faces it joined stand further apart than MORTAR_GAP it has cracked through, whatever push the solver is
        // finding there. (Without this a joint jammed open in a heap of rubble keeps hauling at its two bricks for good, and the heap never lies still.)
        const pa = JI[oj + JA] * S,
          pb = JI[oj + JB] * S,
          rb = pb + R0,
          gx =
            F[pb + PX] +
            F[rb] * JF[o7 + 3] +
            F[rb + 1] * JF[o7 + 4] +
            F[rb + 2] * JF[o7 + 5] -
            F[pa + PX] -
            F[ra] * JF[o7] -
            F[ra + 1] * JF[o7 + 1] -
            F[ra + 2] * JF[o7 + 2],
          gy =
            F[pb + PY] +
            F[rb + 3] * JF[o7 + 3] +
            F[rb + 4] * JF[o7 + 4] +
            F[rb + 5] * JF[o7 + 5] -
            F[pa + PY] -
            F[ra + 3] * JF[o7] -
            F[ra + 4] * JF[o7 + 1] -
            F[ra + 5] * JF[o7 + 2],
          gz =
            F[pb + PZ] +
            F[rb + 6] * JF[o7 + 3] +
            F[rb + 7] * JF[o7 + 4] +
            F[rb + 8] * JF[o7 + 5] -
            F[pa + PZ] -
            F[ra + 6] * JF[o7] -
            F[ra + 7] * JF[o7 + 1] -
            F[ra + 8] * JF[o7 + 2];
        if (gx * gx + gy * gy + gz * gz > MORTAR_GAP * MORTAR_GAP) f = Infinity;
      } else {
        f = Math.sqrt(JF[o7 + 7] * JF[o7 + 7] + JF[o7 + 8] * JF[o7 + 8] + JF[o7 + 9] * JF[o7 + 9]) / dt;
        // (version 141) a stone weld held against turning is also broken by bending: the turn it holds back (JK 12-14, its angular impulse this step) is a
        // moment M on a square face of side a, which pulls the face's far edge apart as hard as a straight pull of 6M/a (the face's section modulus a^3/6
        // over its area a^2). The weld sits at the face's middle, so a is twice its anchor's reach.
        if (this.jxs.has(j)) {
          const k = j * 16,
            m = Math.sqrt(JK[k + 12] * JK[k + 12] + JK[k + 13] * JK[k + 13] + JK[k + 14] * JK[k + 14]) / dt,
            ra = Math.sqrt(JF[o7] * JF[o7] + JF[o7 + 1] * JF[o7 + 1] + JF[o7 + 2] * JF[o7 + 2]);
          if (ra > 1e-6) f += (3 * m) / ra;
        }
      }
      if (f > JF[o7 + 6]) this.breakSet(JI[oj + JSET]);
    }
    // 7b. hinge load, end-stop record, tearing
    for (let j = 0; j < nh; j++) {
      if (HK[j * HKS + 22] !== 1) continue;
      const o7 = j * HS;
      const f =
        Math.sqrt(
          HF[o7 + H_ACC] * HF[o7 + H_ACC] +
            HF[o7 + H_ACC + 1] * HF[o7 + H_ACC + 1] +
            HF[o7 + H_ACC + 2] * HF[o7 + H_ACC + 2],
        ) / dt;
      HF[o7 + H_LOAD] = f;
      HF[o7 + H_TORQ] = HF[o7 + H_MACC] / dt;
      const li = HF[o7 + H_LACC] < 0 ? -HF[o7 + H_LACC] : HF[o7 + H_LACC];
      if (li > HF[o7 + H_STOP]) HF[o7 + H_STOP] = li;
      if (this.stepCount - HF[o7 + H_BORN] < 30) continue;
      if (f > HF[o7 + H_BRK] * HF[o7 + H_HP]) {
        if (++HF[o7 + H_OVER] >= 5) {
          HI[j * HN + JALIVE] = 0;
          this.wake(HI[j * HN + JA]);
          this.wake(HI[j * HN + JB]);
        }
      } else HF[o7 + H_OVER] = 0;
    }
    // 8. integrate
    awake = 0;
    for (let i = 0; i < n; i++) {
      const oi = i * NI,
        fl = I[oi + FL];
      if ((fl & (F_ACTIVE | F_STATIC | F_SLEEP)) !== F_ACTIVE) continue;
      const o = i * S;
      const vx = F[o + VX],
        vy = F[o + VY],
        vz = F[o + VZ];
      {
        // continuous collision for fast bodies (coldsnap traces projectiles as segments)
        const sp2 = vx * vx + vy * vy + vz * vz;
        let r = F[o + HX];
        if (F[o + HY] < r) r = F[o + HY];
        if (F[o + HZ] < r) r = F[o + HZ];
        if (I[oi + SH] === SPHERE && sp2 * dt * dt > 0.25 * r * r) {
          const sp = Math.sqrt(sp2),
            len = sp * dt;
          const hit = this.raycastSolid(F[o + PX], F[o + PY], F[o + PZ], vx / sp, vy / sp, vz / sp, len + r, i);
          if (hit >= 0 && this.rayT < len + r && this.rayT > r) {
            // not yet touching: stop just inside the surface so the next step makes the contact
            const t = this.rayT - r * 0.7;
            const tt = t > 0 ? t : 0;
            F[o + PX] += (vx / sp) * tt;
            F[o + PY] += (vy / sp) * tt;
            F[o + PZ] += (vz / sp) * tt;
            I[oi + SC] = 0;
            awake++;
            continue;
          }
        }
      }
      F[o + PX] += (vx + F[o + PVX]) * dt;
      F[o + PY] += (vy + F[o + PVY]) * dt;
      F[o + PZ] += (vz + F[o + PVZ]) * dt;
      const wx = F[o + WX] + F[o + PWX],
        wy = F[o + WY] + F[o + PWY],
        wz = F[o + WZ] + F[o + PWZ];
      let qw = F[o + QW],
        qx = F[o + QX],
        qy = F[o + QY],
        qz = F[o + QZ];
      const h = 0.5 * dt;
      const nw = qw + h * (-wx * qx - wy * qy - wz * qz),
        nx = qx + h * (wx * qw + wy * qz - wz * qy),
        ny = qy + h * (wy * qw + wz * qx - wx * qz),
        nz = qz + h * (wz * qw + wx * qy - wy * qx);
      const ql = 1 / Math.sqrt(nw * nw + nx * nx + ny * ny + nz * nz);
      F[o + QW] = nw * ql;
      F[o + QX] = nx * ql;
      F[o + QY] = ny * ql;
      F[o + QZ] = nz * ql;
      if (fl & F_LOCK) {
        // keep exactly upright: project quaternion to yaw only
        const yw = F[o + QW],
          yy = F[o + QY];
        const yl = 1 / Math.sqrt(yw * yw + yy * yy);
        F[o + QW] = yw * yl;
        F[o + QX] = 0;
        F[o + QY] = yy * yl;
        F[o + QZ] = 0;
      }
      // sleep
      const v2 = vx * vx + vy * vy + vz * vz,
        w2 = F[o + WX] * F[o + WX] + F[o + WY] * F[o + WY] + F[o + WZ] * F[o + WZ];
      if (v2 < SLEEP_V2 && w2 < SLEEP_W2 && !(fl & F_NOSLEEP)) {
        I[oi + SC]++;
        if (I[oi + SC] > SLEEP_STEPS) {
          I[oi + FL] |= F_SLEEP;
          F[o + VX] = F[o + VY] = F[o + VZ] = F[o + WX] = F[o + WY] = F[o + WZ] = 0;
          quatToR(F, o);
          computeAABB(this, i);
          continue;
        }
      } else I[oi + SC] = 0;
      awake++;
    }
    // weld wake ripple on motion (coldsnap stepSleep): a moving partner wakes a sleeping one
    for (let j = 0; j < nj; j++) {
      const oj = j * JNI;
      if (!JI[oj + JALIVE]) continue;
      const a = JI[oj + JA],
        b = JI[oj + JB];
      const fa = I[a * NI + FL],
        fb = I[b * NI + FL];
      const sa = (fa & F_SLEEP) !== 0,
        sb = (fb & F_SLEEP) !== 0;
      if (sa === sb) continue;
      const l = sa ? b : a,
        sl = sa ? a : b;
      if (I[l * NI + FL] & F_STATIC || I[sl * NI + FL] & F_FAR) continue;
      const ol = l * S;
      const v2 = F[ol + VX] * F[ol + VX] + F[ol + VY] * F[ol + VY] + F[ol + VZ] * F[ol + VZ],
        w2 = F[ol + WX] * F[ol + WX] + F[ol + WY] * F[ol + WY] + F[ol + WZ] * F[ol + WZ];
      if (v2 > 0.09 || w2 > 0.12) {
        I[sl * NI + FL] &= ~F_SLEEP;
        I[sl * NI + SC] = 0;
        awake++;
      }
    }
    for (let j = 0; j < nh; j++) {
      const oj = j * HN;
      if (!HI[oj + JALIVE]) continue;
      const a = HI[oj + JA],
        b = HI[oj + JB];
      const fa = I[a * NI + FL],
        fb = I[b * NI + FL];
      const sa = (fa & F_SLEEP) !== 0,
        sb = (fb & F_SLEEP) !== 0;
      if (sa === sb) continue;
      const l = sa ? b : a,
        sl = sa ? a : b;
      if (I[l * NI + FL] & F_STATIC || I[sl * NI + FL] & F_FAR) continue;
      const ol = l * S;
      const v2 = F[ol + VX] * F[ol + VX] + F[ol + VY] * F[ol + VY] + F[ol + VZ] * F[ol + VZ],
        w2 = F[ol + WX] * F[ol + WX] + F[ol + WY] * F[ol + WY] + F[ol + WZ] * F[ol + WZ];
      if (v2 > 0.09 || w2 > 0.12) {
        I[sl * NI + FL] &= ~F_SLEEP;
        I[sl * NI + SC] = 0;
        awake++;
      }
    }
    this.stats.awake = awake;
    this.stepCount++;
    return awake;
  };

  function kEff(F, oa, ob, rax, ray, raz, rbx, rby, rbz, nx, ny, nz) {
    let k = 0;
    if (oa >= 0) {
      k += F[oa + IM];
      const cx = ray * nz - raz * ny,
        cy = raz * nx - rax * nz,
        cz = rax * ny - ray * nx;
      const ix = F[oa + A00] * cx + F[oa + A01] * cy + F[oa + A02] * cz,
        iy = F[oa + A01] * cx + F[oa + A11] * cy + F[oa + A12] * cz,
        iz = F[oa + A02] * cx + F[oa + A12] * cy + F[oa + A22] * cz;
      k += cx * ix + cy * iy + cz * iz;
    }
    if (ob >= 0) {
      k += F[ob + IM];
      const cx = rby * nz - rbz * ny,
        cy = rbz * nx - rbx * nz,
        cz = rbx * ny - rby * nx;
      const ix = F[ob + A00] * cx + F[ob + A01] * cy + F[ob + A02] * cz,
        iy = F[ob + A01] * cx + F[ob + A11] * cy + F[ob + A12] * cz,
        iz = F[ob + A02] * cx + F[ob + A12] * cy + F[ob + A22] * cz;
      k += cx * ix + cy * iy + cz * iz;
    }
    return k > 1e-12 ? k : 1e-12;
  }
  function relVel(F, oa, ob, rax, ray, raz, rbx, rby, rbz, nx, ny, nz) {
    let vx = 0,
      vy = 0,
      vz = 0;
    if (ob >= 0) {
      vx += F[ob + VX] + F[ob + WY] * rbz - F[ob + WZ] * rby;
      vy += F[ob + VY] + F[ob + WZ] * rbx - F[ob + WX] * rbz;
      vz += F[ob + VZ] + F[ob + WX] * rby - F[ob + WY] * rbx;
    }
    if (oa >= 0) {
      vx -= F[oa + VX] + F[oa + WY] * raz - F[oa + WZ] * ray;
      vy -= F[oa + VY] + F[oa + WZ] * rax - F[oa + WX] * raz;
      vz -= F[oa + VZ] + F[oa + WX] * ray - F[oa + WY] * rax;
    }
    return vx * nx + vy * ny + vz * nz;
  }
  function applyImp(F, o, rx, ry, rz, px, py, pz, sgn, V, Wo) {
    const im = F[o + IM] * sgn;
    F[o + V] += px * im;
    F[o + V + 1] += py * im;
    F[o + V + 2] += pz * im;
    const cx = (ry * pz - rz * py) * sgn,
      cy = (rz * px - rx * pz) * sgn,
      cz = (rx * py - ry * px) * sgn;
    F[o + Wo] += F[o + A00] * cx + F[o + A01] * cy + F[o + A02] * cz;
    F[o + Wo + 1] += F[o + A01] * cx + F[o + A11] * cy + F[o + A12] * cz;
    F[o + Wo + 2] += F[o + A02] * cx + F[o + A12] * cy + F[o + A22] * cz;
  }
  function solveContact(w, c) {
    const F = w.F,
      CF = w.CF,
      o = c * CS;
    let a = w.CI[c * 2],
      b = w.CI[c * 2 + 1];
    const oa = a >= 0 ? a * S : -1,
      ob = b >= 0 ? b * S : -1;
    const rax = CF[o + C_RAX],
      ray = CF[o + C_RAY],
      raz = CF[o + C_RAZ],
      rbx = CF[o + C_RBX],
      rby = CF[o + C_RBY],
      rbz = CF[o + C_RBZ];
    // friction first
    const mu = CF[o + C_MU] * CF[o + C_JN];
    for (let t = 0; t < 2; t++) {
      const tx = CF[o + C_T1X + t * 3],
        ty = CF[o + C_T1Y + t * 3],
        tz = CF[o + C_T1Z + t * 3];
      const vt = relVel(F, oa, ob, rax, ray, raz, rbx, rby, rbz, tx, ty, tz);
      let dj = -vt * CF[o + C_KT1 + t];
      const old = CF[o + C_JT1 + t];
      let nj = old + dj;
      if (nj > mu) nj = mu;
      else if (nj < -mu) nj = -mu;
      dj = nj - old;
      CF[o + C_JT1 + t] = nj;
      if (dj !== 0) {
        if (oa >= 0) applyImp(F, oa, rax, ray, raz, tx * dj, ty * dj, tz * dj, -1, VX, WX);
        if (ob >= 0) applyImp(F, ob, rbx, rby, rbz, tx * dj, ty * dj, tz * dj, 1, VX, WX);
      }
    }
    const nx = CF[o + C_NX],
      ny = CF[o + C_NY],
      nz = CF[o + C_NZ];
    const vn = relVel(F, oa, ob, rax, ray, raz, rbx, rby, rbz, nx, ny, nz);
    let dj = (CF[o + C_VB] - vn) * CF[o + C_KN];
    const old = CF[o + C_JN];
    let nj = old + dj;
    if (nj < 0) nj = 0;
    dj = nj - old;
    CF[o + C_JN] = nj;
    if (dj !== 0) {
      if (oa >= 0) applyImp(F, oa, rax, ray, raz, nx * dj, ny * dj, nz * dj, -1, VX, WX);
      if (ob >= 0) applyImp(F, ob, rbx, rby, rbz, nx * dj, ny * dj, nz * dj, 1, VX, WX);
    }
  }
  // MORTAR JOINTS, the drift: what little the two sides of a lock have crept apart is taken out here, by moving only body b (the brick above, or to the right),
  // through the same position-only pass the contacts use. The locks are made from the ground up, so each course is set back on the one below it in turn. Without
  // this a wall kept awake leans a hair further each step and, being twenty-four courses of small levers, buckles under its own weight within a few seconds.
  function mortarPseudo(w, j) {
    const F = w.F,
      JK = w.JK,
      k = j * 16;
    if (!JK[k + 7]) return;
    const a = w.JI[j * JNI + JA],
      b = w.JI[j * JNI + JB],
      oa = a * S,
      ob = b * S,
      aS = JK[k + 6];
    const rax = JK[k],
      ray = JK[k + 1],
      raz = JK[k + 2],
      rbx = JK[k + 3],
      rby = JK[k + 4],
      rbz = JK[k + 5];
    for (let ax = 0; ax < 3; ax++) {
      const nx = ax === 0 ? 1 : 0,
        ny = ax === 1 ? 1 : 0,
        nz = ax === 2 ? 1 : 0;
      const c = F[ob + PX + ax] + JK[k + 3 + ax] - F[oa + PX + ax] - JK[k + ax];
      let v =
        ax === 0
          ? F[ob + PVX] + F[ob + PWY] * rbz - F[ob + PWZ] * rby
          : ax === 1
            ? F[ob + PVY] + F[ob + PWZ] * rbx - F[ob + PWX] * rbz
            : F[ob + PVZ] + F[ob + PWX] * rby - F[ob + PWY] * rbx;
      if (aS)
        v -=
          ax === 0
            ? F[oa + PVX] + F[oa + PWY] * raz - F[oa + PWZ] * ray
            : ax === 1
              ? F[oa + PVY] + F[oa + PWZ] * rax - F[oa + PWX] * raz
              : F[oa + PVZ] + F[oa + PWX] * ray - F[oa + PWY] * rax;
      let bias = (MORTAR_BETA * c) / DT;
      if (bias > MAXPV) bias = MAXPV;
      else if (bias < -MAXPV) bias = -MAXPV;
      const P = -(v + bias) / kEff(F, -1, ob, rax, ray, raz, rbx, rby, rbz, nx, ny, nz);
      applyImp(F, ob, rbx, rby, rbz, nx * P, ny * P, nz * P, 1, PVX, PWX);
    }
  }
  function solvePseudo(w, c) {
    const F = w.F,
      CF = w.CF,
      o = c * CS;
    const a = w.CI[c * 2],
      b = w.CI[c * 2 + 1];
    if (CF[o + C_PB] <= 0) return;
    const oa = a >= 0 ? a * S : -1,
      ob = b >= 0 ? b * S : -1;
    const rax = CF[o + C_RAX],
      ray = CF[o + C_RAY],
      raz = CF[o + C_RAZ],
      rbx = CF[o + C_RBX],
      rby = CF[o + C_RBY],
      rbz = CF[o + C_RBZ];
    const nx = CF[o + C_NX],
      ny = CF[o + C_NY],
      nz = CF[o + C_NZ];
    let vx = 0,
      vy = 0,
      vz = 0;
    if (ob >= 0) {
      vx += F[ob + PVX] + F[ob + PWY] * rbz - F[ob + PWZ] * rby;
      vy += F[ob + PVY] + F[ob + PWZ] * rbx - F[ob + PWX] * rbz;
      vz += F[ob + PVZ] + F[ob + PWX] * rby - F[ob + PWY] * rbx;
    }
    if (oa >= 0) {
      vx -= F[oa + PVX] + F[oa + PWY] * raz - F[oa + PWZ] * ray;
      vy -= F[oa + PVY] + F[oa + PWZ] * rax - F[oa + PWX] * raz;
      vz -= F[oa + PVZ] + F[oa + PWX] * ray - F[oa + PWY] * rax;
    }
    const vn = vx * nx + vy * ny + vz * nz;
    let dj = (CF[o + C_PB] - vn) * CF[o + C_KN];
    const old = CF[o + C_PJ];
    let nj = old + dj;
    if (nj < 0) nj = 0;
    dj = nj - old;
    CF[o + C_PJ] = nj;
    if (dj !== 0) {
      if (oa >= 0) applyImp(F, oa, rax, ray, raz, nx * dj, ny * dj, nz * dj, -1, PVX, PWX);
      if (ob >= 0) applyImp(F, ob, rbx, rby, rbz, nx * dj, ny * dj, nz * dj, 1, PVX, PWX);
    }
  }
  function prepJoint(w, j) {
    const F = w.F,
      I = w.I,
      JF = w.JF,
      JK = w.JK,
      o = j * JS,
      k = j * 16;
    const a = w.JI[j * JNI + JA],
      b = w.JI[j * JNI + JB];
    const oa = a * S,
      ob = b * S,
      ra = oa + R0,
      rb = ob + R0;
    const lax = JF[o],
      lay = JF[o + 1],
      laz = JF[o + 2],
      lbx = JF[o + 3],
      lby = JF[o + 4],
      lbz = JF[o + 5];
    JK[k] = F[ra] * lax + F[ra + 1] * lay + F[ra + 2] * laz;
    JK[k + 1] = F[ra + 3] * lax + F[ra + 4] * lay + F[ra + 5] * laz;
    JK[k + 2] = F[ra + 6] * lax + F[ra + 7] * lay + F[ra + 8] * laz;
    JK[k + 3] = F[rb] * lbx + F[rb + 1] * lby + F[rb + 2] * lbz;
    JK[k + 4] = F[rb + 3] * lbx + F[rb + 4] * lby + F[rb + 5] * lbz;
    JK[k + 5] = F[rb + 6] * lbx + F[rb + 7] * lby + F[rb + 8] * lbz;
    JK[k + 6] = I[a * NI + FL] & (F_STATIC | F_SLEEP) ? 0 : 1;
    JK[k + 7] = I[b * NI + FL] & (F_STATIC | F_SLEEP) ? 0 : 1;
    if (JF[o + 11] >= 2) {
      // MORTAR JOINTS: the push it carried last step is put on again before the solve (it is kept through sleep), so a tall wall that wakes is already holding
      // its own weight: without this the solver's ten passes cannot pass the weight down twenty-four courses and the top falls free for a tenth of a second
      const aS = JK[k + 6],
        bS = JK[k + 7];
      if (aS) applyImp(F, oa, JK[k], JK[k + 1], JK[k + 2], JF[o + 7], JF[o + 8], JF[o + 9], -1, VX, WX);
      if (bS) applyImp(F, ob, JK[k + 3], JK[k + 4], JK[k + 5], JF[o + 7], JF[o + 8], JF[o + 9], 1, VX, WX);
    } else {
      JF[o + 7] = 0;
      JF[o + 8] = 0;
      JF[o + 9] = 0;
    }
    JK[k + 15] = 1;
  }
  function solveJoint(w, j) {
    const F = w.F,
      JF = w.JF,
      JK = w.JK,
      o = j * JS,
      k = j * 16;
    const a = w.JI[j * JNI + JA],
      b = w.JI[j * JNI + JB];
    const aS = JK[k + 6],
      bS = JK[k + 7];
    if (!aS && !bS) return;
    const oa = a * S,
      ob = b * S;
    const rax = JK[k],
      ray = JK[k + 1],
      raz = JK[k + 2],
      rbx = JK[k + 3],
      rby = JK[k + 4],
      rbz = JK[k + 5];
    const cx0 = F[ob + PX] + rbx - F[oa + PX] - rax,
      cy0 = F[ob + PY] + rby - F[oa + PY] - ray,
      cz0 = F[ob + PZ] + rbz - F[oa + PZ] - raz;
    for (let ax = 0; ax < 3; ax++) {
      const nx = ax === 0 ? 1 : 0,
        ny = ax === 1 ? 1 : 0,
        nz = ax === 2 ? 1 : 0;
      const vRel = relVel(F, aS ? oa : -1, bS ? ob : -1, rax, ray, raz, rbx, rby, rbz, nx, ny, nz);
      const kk = kEff(F, aS ? oa : -1, bS ? ob : -1, rax, ray, raz, rbx, rby, rbz, nx, ny, nz);
      const cAx = ax === 0 ? cx0 : ax === 1 ? cy0 : cz0;
      const dz = JF[o + 11] >= 2 ? 0.0003 : 0.006; // mortar has no slack: two locks 34 mm apart with 6 mm of play each would let every course fold on the one below
      const cSl = cAx > dz ? cAx - dz : cAx < -dz ? cAx + dz : 0;
      let bias = (0.12 / DT) * cSl;
      if (bias > 1.5) bias = 1.5;
      else if (bias < -1.5) bias = -1.5;
      const P = -(vRel + bias) / kk;
      JF[o + 7 + ax] += P;
      if (aS) applyImp(F, oa, rax, ray, raz, nx * P, ny * P, nz * P, -1, VX, WX);
      if (bS) applyImp(F, ob, rbx, rby, rbz, nx * P, ny * P, nz * P, 1, VX, WX);
    }
    if (JF[o + 11] === 1) {
      // (version 141) a stone weld also holds the two stones' turn on each other, not only their spin: laid square (each wall's stones turned alike), any turn
      // between them is error and is taken back at the rate the point lock takes back its drift. Spin held alone let each small stone tip a little on its weld
      // and the tips added up course by course, so a ring of them leaned over and tore while it was kept awake (coldsnap's 0.8 m stones lean half as far).
      let ex = 0,
        ey = 0,
        ez = 0;
      const sx = w.jxs.has(j);
      if (sx) {
        const aw = F[oa + QW],
          ax0 = -F[oa + QX],
          ay0 = -F[oa + QX + 1],
          az0 = -F[oa + QX + 2],
          bw = F[ob + QW],
          bx = F[ob + QX],
          by = F[ob + QX + 1],
          bz = F[ob + QX + 2],
          qw = aw * bw - ax0 * bx - ay0 * by - az0 * bz,
          sg = qw < 0 ? -2 : 2,
          lx = sg * (aw * bx + ax0 * bw + ay0 * bz - az0 * by),
          ly = sg * (aw * by - ax0 * bz + ay0 * bw + az0 * bx),
          lz = sg * (aw * bz + ax0 * by - ay0 * bx + az0 * bw),
          r = oa + R0,
          k2 = 0.12 / DT;
        ex = k2 * (F[r] * lx + F[r + 1] * ly + F[r + 2] * lz);
        ey = k2 * (F[r + 3] * lx + F[r + 4] * ly + F[r + 5] * lz);
        ez = k2 * (F[r + 6] * lx + F[r + 7] * ly + F[r + 8] * lz);
      }
      for (let i = 0; i < 3; i++) {
        const di = i === 0 ? A00 : i === 1 ? A11 : A22;
        const ia = aS ? F[oa + di] : 0,
          ib = bS ? F[ob + di] : 0,
          ka = ia + ib;
        if (ka < 1e-9) continue;
        let eb = i === 0 ? ex : i === 1 ? ey : ez;
        if (eb > 1.5) eb = 1.5;
        else if (eb < -1.5) eb = -1.5;
        const L = -(F[ob + WX + i] * (bS ? 1 : 0) - F[oa + WX + i] * (aS ? 1 : 0) + eb) / ka;
        if (aS) F[oa + WX + i] -= L * ia;
        if (bS) F[ob + WX + i] += L * ib;
        if (sx) JK[k + 12 + i] += L;
      }
    }
  }

  function iDot(F, o, ux, uy, uz) {
    // u . Iinv . u
    const ix = F[o + A00] * ux + F[o + A01] * uy + F[o + A02] * uz,
      iy = F[o + A01] * ux + F[o + A11] * uy + F[o + A12] * uz,
      iz = F[o + A02] * ux + F[o + A12] * uy + F[o + A22] * uz;
    return ux * ix + uy * iy + uz * iz;
  }
  function angImp(F, o, ux, uy, uz, L) {
    // w += Iinv . u * L
    F[o + WX] += (F[o + A00] * ux + F[o + A01] * uy + F[o + A02] * uz) * L;
    F[o + WY] += (F[o + A01] * ux + F[o + A11] * uy + F[o + A12] * uz) * L;
    F[o + WZ] += (F[o + A02] * ux + F[o + A12] * uy + F[o + A22] * uz) * L;
  }
  function prepHinge(w, h) {
    const F = w.F,
      I = w.I,
      HF = w.HF,
      HK = w.HK,
      o = h * HS,
      k = h * HKS;
    const a = w.HI[h * HN + JA],
      b = w.HI[h * HN + JB],
      oa = a * S,
      ob = b * S,
      ra = oa + R0,
      rb = ob + R0;
    const rot = (r, off, out) => {
      const x = HF[o + off],
        y = HF[o + off + 1],
        z = HF[o + off + 2];
      HK[k + out] = F[r] * x + F[r + 1] * y + F[r + 2] * z;
      HK[k + out + 1] = F[r + 3] * x + F[r + 4] * y + F[r + 5] * z;
      HK[k + out + 2] = F[r + 6] * x + F[r + 7] * y + F[r + 8] * z;
    };
    rot(ra, H_LA, 0);
    rot(rb, H_LB, 3);
    rot(ra, H_AA, 6);
    rot(ra, H_RA, 9);
    const ax = HK[k + 6],
      ay = HK[k + 7],
      az = HK[k + 8],
      u1x = HK[k + 9],
      u1y = HK[k + 10],
      u1z = HK[k + 11];
    const u2x = ay * u1z - az * u1y,
      u2y = az * u1x - ax * u1z,
      u2z = ax * u1y - ay * u1x;
    HK[k + 12] = u2x;
    HK[k + 13] = u2y;
    HK[k + 14] = u2z;
    // B's axis and reference in the world
    let x = HF[o + H_AB],
      y = HF[o + H_AB + 1],
      z = HF[o + H_AB + 2];
    const bx = F[rb] * x + F[rb + 1] * y + F[rb + 2] * z,
      by = F[rb + 3] * x + F[rb + 4] * y + F[rb + 5] * z,
      bz = F[rb + 6] * x + F[rb + 7] * y + F[rb + 8] * z;
    x = HF[o + H_RB];
    y = HF[o + H_RB + 1];
    z = HF[o + H_RB + 2];
    const qx = F[rb] * x + F[rb + 1] * y + F[rb + 2] * z,
      qy = F[rb + 3] * x + F[rb + 4] * y + F[rb + 5] * z,
      qz = F[rb + 6] * x + F[rb + 7] * y + F[rb + 8] * z;
    const ex = ay * bz - az * by,
      ey = az * bx - ax * bz,
      ez = ax * by - ay * bx; // axisA x axisB
    HK[k + 15] = ex * u1x + ey * u1y + ez * u1z;
    HK[k + 16] = ex * u2x + ey * u2y + ez * u2z;
    const aS = I[a * NI + FL] & (F_STATIC | F_SLEEP) ? 0 : 1,
      bS = I[b * NI + FL] & (F_STATIC | F_SLEEP) ? 0 : 1;
    HK[k + 20] = aS;
    HK[k + 21] = bS;
    const kk = (uxx, uyy, uzz) => {
      const v = (aS ? iDot(F, oa, uxx, uyy, uzz) : 0) + (bS ? iDot(F, ob, uxx, uyy, uzz) : 0);
      return v > 1e-12 ? v : 0;
    };
    HK[k + 17] = kk(u1x, u1y, u1z);
    HK[k + 18] = kk(u2x, u2y, u2z);
    HK[k + 19] = kk(ax, ay, az);
    // angle of B about the axis, from the two reference directions
    const sn = (u1y * qz - u1z * qy) * ax + (u1z * qx - u1x * qz) * ay + (u1x * qy - u1y * qx) * az,
      cs = u1x * qx + u1y * qy + u1z * qz;
    const ang = datan2(sn, cs);
    HF[o + H_ANG] = ang;
    HK[k + 23] = ang - HF[o + H_TG];
    HK[k + 24] = ang < HF[o + H_LO] ? -1 : ang > HF[o + H_HI] ? 1 : 0;
    HK[k + 25] = ang < HF[o + H_LO] ? ang - HF[o + H_LO] : ang > HF[o + H_HI] ? ang - HF[o + H_HI] : 0;
    HF[o + H_ACC] = 0;
    HF[o + H_ACC + 1] = 0;
    HF[o + H_ACC + 2] = 0;
    HF[o + H_MACC] = 0;
    HF[o + H_LACC] = 0;
    HK[k + 22] = 1;
  }
  function solveHinge(w, h) {
    const F = w.F,
      HF = w.HF,
      HK = w.HK,
      o = h * HS,
      k = h * HKS;
    const a = w.HI[h * HN + JA],
      b = w.HI[h * HN + JB];
    const aS = HK[k + 20],
      bS = HK[k + 21];
    if (!aS && !bS) return;
    const oa = a * S,
      ob = b * S;
    const rax = HK[k],
      ray = HK[k + 1],
      raz = HK[k + 2],
      rbx = HK[k + 3],
      rby = HK[k + 4],
      rbz = HK[k + 5];
    const cx0 = F[ob + PX] + rbx - F[oa + PX] - rax,
      cy0 = F[ob + PY] + rby - F[oa + PY] - ray,
      cz0 = F[ob + PZ] + rbz - F[oa + PZ] - raz;
    for (let ax = 0; ax < 3; ax++) {
      const nx = ax === 0 ? 1 : 0,
        ny = ax === 1 ? 1 : 0,
        nz = ax === 2 ? 1 : 0;
      const vRel = relVel(F, aS ? oa : -1, bS ? ob : -1, rax, ray, raz, rbx, rby, rbz, nx, ny, nz);
      const kk = kEff(F, aS ? oa : -1, bS ? ob : -1, rax, ray, raz, rbx, rby, rbz, nx, ny, nz);
      const cAx = ax === 0 ? cx0 : ax === 1 ? cy0 : cz0;
      let bias = (0.2 / DT) * cAx;
      if (bias > 3) bias = 3;
      else if (bias < -3) bias = -3;
      const P = -(vRel + bias) / kk;
      HF[o + H_ACC + ax] += P;
      if (aS) applyImp(F, oa, rax, ray, raz, nx * P, ny * P, nz * P, -1, VX, WX);
      if (bS) applyImp(F, ob, rbx, rby, rbz, nx * P, ny * P, nz * P, 1, VX, WX);
    }
    if (HF[o + H_MODE] === 2) return; // slack: a ball joint. The point lock holds; nothing aligns, drives or stops the limb
    // keep the two axes aligned
    for (let r = 0; r < 2; r++) {
      const ux = HK[k + 9 + r * 3],
        uy = HK[k + 10 + r * 3],
        uz = HK[k + 11 + r * 3],
        kk = HK[k + 17 + r];
      if (kk === 0) continue;
      const wr =
        (bS ? F[ob + WX] * ux + F[ob + WY] * uy + F[ob + WZ] * uz : 0) -
        (aS ? F[oa + WX] * ux + F[oa + WY] * uy + F[oa + WZ] * uz : 0);
      let bias = (0.2 / DT) * HK[k + 15 + r];
      if (bias > 4) bias = 4;
      else if (bias < -4) bias = -4;
      const L = -(wr + bias) / kk;
      if (aS) angImp(F, oa, ux, uy, uz, -L);
      if (bS) angImp(F, ob, ux, uy, uz, L);
    }
    // the free axis: servo, then end stops
    const ux = HK[k + 6],
      uy = HK[k + 7],
      uz = HK[k + 8],
      kk = HK[k + 19];
    if (kk === 0) return;
    if (HF[o + H_MODE] === 3) {
      // a speed motor: the turning speed of B against A about the axis is brought to H_W, the impulse held within the motor's torque
      const wr =
        (bS ? F[ob + WX] * ux + F[ob + WY] * uy + F[ob + WZ] * uz : 0) -
        (aS ? F[oa + WX] * ux + F[oa + WY] * uy + F[oa + WZ] * uz : 0);
      let dL = -(wr - HF[o + H_W]) / kk;
      const old = HF[o + H_MACC],
        mx = HF[o + H_MAXT] * DT;
      let nw = old + dL;
      if (nw > mx) nw = mx;
      else if (nw < -mx) nw = -mx;
      dL = nw - old;
      HF[o + H_MACC] = nw;
      if (aS) angImp(F, oa, ux, uy, uz, -dL);
      if (bS) angImp(F, ob, ux, uy, uz, dL);
    } else if (HF[o + H_MODE] === 1) {
      const kp = HF[o + H_KP],
        kd = HF[o + H_KD],
        den = kd + DT * kp;
      if (den > 0) {
        const gamma = 1 / (DT * den),
          beta = kp / den; // soft constraint: an implicit spring and damper
        const wr =
          (bS ? F[ob + WX] * ux + F[ob + WY] * uy + F[ob + WZ] * uz : 0) -
          (aS ? F[oa + WX] * ux + F[oa + WY] * uy + F[oa + WZ] * uz : 0);
        let dL = -(wr + beta * HK[k + 23] + gamma * HF[o + H_MACC]) / (kk + gamma);
        const old = HF[o + H_MACC],
          mx = HF[o + H_MAXT] * DT;
        let nw = old + dL;
        if (nw > mx) nw = mx;
        else if (nw < -mx) nw = -mx;
        dL = nw - old;
        HF[o + H_MACC] = nw;
        if (aS) angImp(F, oa, ux, uy, uz, -dL);
        if (bS) angImp(F, ob, ux, uy, uz, dL);
      }
    }
    const lim = HK[k + 24];
    if (lim !== 0) {
      const wr =
        (bS ? F[ob + WX] * ux + F[ob + WY] * uy + F[ob + WZ] * uz : 0) -
        (aS ? F[oa + WX] * ux + F[oa + WY] * uy + F[oa + WZ] * uz : 0);
      let bias = (0.2 / DT) * HK[k + 25];
      if (bias > 4) bias = 4;
      else if (bias < -4) bias = -4;
      let dL = -(wr + bias) / kk;
      const old = HF[o + H_LACC];
      let nw = old + dL;
      if (lim < 0) {
        if (nw < 0) nw = 0;
      } else if (nw > 0) nw = 0;
      dL = nw - old;
      HF[o + H_LACC] = nw;
      if (aS) angImp(F, oa, ux, uy, uz, -dL);
      if (bS) angImp(F, ob, ux, uy, uz, dL);
    }
  }

  // ---------------- fixed math: built from + - * / and square root only, so every machine gives the same digits ----------------
  const PI = 3.141592653589793,
    TAU = 6.283185307179586,
    HPI = 1.5707963267948966;
  function dsin(x) {
    x = x - TAU * Math.floor(x / TAU + 0.5); // [-pi, pi)
    if (x > HPI) x = PI - x;
    else if (x < -HPI) x = -PI - x;
    const x2 = x * x;
    return (
      x *
      (1 +
        x2 *
          (-1 / 6 +
            x2 *
              (1 / 120 +
                x2 *
                  (-1 / 5040 +
                    x2 * (1 / 362880 + x2 * (-1 / 39916800 + x2 * (1 / 6227020800 + x2 * (-1 / 1307674368000))))))))
    );
  }
  function dcos(x) {
    return dsin(x + HPI);
  }
  function datan(z) {
    // |z| <= 1
    let s = 1;
    if (z < 0) {
      z = -z;
      s = -1;
    }
    z = z / (1 + Math.sqrt(1 + z * z));
    z = z / (1 + Math.sqrt(1 + z * z)); // two half-angle steps: |z| <= tan(pi/16)
    const z2 = z * z;
    const p =
      z *
      (1 +
        z2 *
          (-1 / 3 +
            z2 *
              (1 / 5 +
                z2 * (-1 / 7 + z2 * (1 / 9 + z2 * (-1 / 11 + z2 * (1 / 13 + z2 * (-1 / 15 + z2 * (1 / 17)))))))));
    return s * 4 * p;
  }
  function datan2(y, x) {
    if (x === 0 && y === 0) return 0;
    const ay = y < 0 ? -y : y,
      ax = x < 0 ? -x : x;
    let r;
    if (ax >= ay) {
      r = datan(ay / ax);
    } else {
      r = HPI - datan(ax / ay);
    }
    if (x < 0) r = PI - r;
    return y < 0 ? -r : r;
  }
  function dasin(x) {
    if (x >= 1) return HPI;
    if (x <= -1) return -HPI;
    return datan2(x, Math.sqrt(1 - x * x));
  }
  function dacos(x) {
    if (x >= 1) return 0;
    if (x <= -1) return PI;
    return datan2(Math.sqrt(1 - x * x), x);
  }
  function dtan(x) {
    return dsin(x) / dcos(x);
  }
  function dexp(x) {
    // range reduce by halving, series, then square back
    let n = 0;
    while (x > 0.125 || x < -0.125) {
      x *= 0.5;
      n++;
    }
    let r =
      1 +
      x *
        (1 +
          x * (1 / 2 + x * (1 / 6 + x * (1 / 24 + x * (1 / 120 + x * (1 / 720 + x * (1 / 5040 + x * (1 / 40320))))))));
    while (n-- > 0) r = r * r;
    return r;
  }
  function dhyp(x, y) {
    return Math.sqrt(x * x + y * y);
  }
  function dhyp3(x, y, z) {
    return Math.sqrt(x * x + y * y + (z === undefined ? 0 : z * z));
  }
  function dpow(x, n) {
    let r = 1;
    for (let i = 0; i < n; i++) r *= x;
    return r;
  } // whole powers only
  const fm = {
    PI,
    TAU,
    HPI,
    sin: dsin,
    cos: dcos,
    atan2: datan2,
    atan: (x) => datan2(x, 1),
    asin: dasin,
    acos: dacos,
    tan: dtan,
    exp: dexp,
    hyp: dhyp3,
    pow: dpow,
  };

  // ---------------- queries ----------------
  // ray cast against active bodies; returns hit distance or Infinity; skip bodies whose group equals skipGroup or index in skip set
  W.raycast = function (ox, oy, oz, dx, dy, dz, maxT, skipA, skipB, out) {
    const F = this.F,
      I = this.I;
    let best = maxT,
      hit = -1;
    for (let i = 0; i < this.n; i++) {
      const fl = I[i * NI + FL];
      if (!(fl & F_ACTIVE) || fl & (F_GHOST | F_NOSIGHT | F_FAR) || i === skipA || i === skipB) continue;
      if (skipA >= 0 && I[i * NI + GR] !== 0 && I[i * NI + GR] === I[skipA * NI + GR]) continue;
      if (skipB >= 0 && I[i * NI + GR] !== 0 && I[i * NI + GR] === I[skipB * NI + GR]) continue;
      if (I[i * NI + KD] === 1) continue; // ground never blocks horizontal sight above it; handled by y
      const t = rayBody(F, I, i, ox, oy, oz, dx, dy, dz, best);
      if (t < best) {
        best = t;
        hit = i;
      }
    }
    if (out) {
      out[0] = best;
      out[1] = hit;
    }
    return hit;
  };
  function rayBody(F, I, i, ox, oy, oz, dx, dy, dz, maxT) {
    const o = i * S;
    const cx = ox - F[o + PX],
      cy = oy - F[o + PY],
      cz = oz - F[o + PZ];
    if (I[i * NI + SH] === SPHERE) {
      const r = F[o + HX];
      const b = cx * dx + cy * dy + cz * dz,
        c = cx * cx + cy * cy + cz * cz - r * r;
      if (c > 0 && b > 0) return Infinity;
      const disc = b * b - c;
      if (disc < 0) return Infinity;
      let t = -b - Math.sqrt(disc);
      if (t < 0) t = 0;
      return t <= maxT ? t : Infinity;
    }
    const r = o + R0;
    const lox = F[r] * cx + F[r + 3] * cy + F[r + 6] * cz,
      loy = F[r + 1] * cx + F[r + 4] * cy + F[r + 7] * cz,
      loz = F[r + 2] * cx + F[r + 5] * cy + F[r + 8] * cz;
    const ldx = F[r] * dx + F[r + 3] * dy + F[r + 6] * dz,
      ldy = F[r + 1] * dx + F[r + 4] * dy + F[r + 7] * dz,
      ldz = F[r + 2] * dx + F[r + 5] * dy + F[r + 8] * dz;
    let t0 = 0,
      t1 = maxT;
    for (let k = 0; k < 3; k++) {
      const h = F[o + HX + k],
        lo = k === 0 ? lox : k === 1 ? loy : loz,
        ld = k === 0 ? ldx : k === 1 ? ldy : ldz;
      if (ld < 1e-12 && ld > -1e-12) {
        if (lo < -h || lo > h) return Infinity;
        continue;
      }
      const inv = 1 / ld;
      let ta = (-h - lo) * inv,
        tb = (h - lo) * inv;
      if (ta > tb) {
        const t = ta;
        ta = tb;
        tb = t;
      }
      if (ta > t0) t0 = ta;
      if (tb < t1) t1 = tb;
      if (t0 > t1) return Infinity;
    }
    return t0;
  }
  W.rayT = 0;
  W.raycastSolid = function (ox, oy, oz, dx, dy, dz, maxT, self) {
    // all colliding bodies except self/its group; sets this.rayT
    const F = this.F,
      I = this.I,
      AB = this.AB;
    let best = maxT,
      hit = -1;
    const g = I[self * NI + GR];
    const ex = ox + dx * maxT,
      ey = oy + dy * maxT,
      ez = oz + dz * maxT;
    const mnx = ox < ex ? ox : ex,
      mxx = ox < ex ? ex : ox,
      mny = oy < ey ? oy : ey,
      mxy = oy < ey ? ey : oy,
      mnz = oz < ez ? oz : ez,
      mxz = oz < ez ? ez : oz;
    for (let i = 0; i < this.n; i++) {
      const fl = I[i * NI + FL];
      if (!(fl & F_ACTIVE) || fl & (F_GHOST | F_BULLET | F_FAR) || i === self) continue;
      if (g !== 0 && I[i * NI + GR] === g) continue;
      const k = i * 6;
      if (AB[k] > mxx || AB[k + 3] < mnx || AB[k + 1] > mxy || AB[k + 4] < mny || AB[k + 2] > mxz || AB[k + 5] < mnz)
        continue;
      const t = rayBody(F, I, i, ox, oy, oz, dx, dy, dz, best);
      if (t < best) {
        best = t;
        hit = i;
      }
    }
    this.rayT = best;
    return hit;
  };
  W.rayBody = function (i, ox, oy, oz, dx, dy, dz, maxT) {
    return rayBody(this.F, this.I, i, ox, oy, oz, dx, dy, dz, maxT);
  };

  // hash of the simulation state (positions, orientations, velocities, flags, joints)
  const H64 = new Float64Array(1),
    H32 = new Uint32Array(H64.buffer);
  function hmix(h, x) {
    H64[0] = x;
    h = Math.imul(h ^ H32[0], 16777619);
    h = Math.imul(h ^ H32[1], 16777619);
    return h >>> 0;
  }
  W.hash = function (h) {
    h = h === undefined ? 2166136261 : h;
    const F = this.F,
      I = this.I;
    for (let i = 0; i < this.n; i++) {
      const fl = I[i * NI + FL];
      h = Math.imul(h ^ fl, 16777619) >>> 0;
      if (!(fl & F_ACTIVE)) continue;
      const o = i * S;
      for (let k = 0; k <= WZ; k++) h = hmix(h, F[o + k]);
    }
    for (let j = 0; j < this.nj; j++) h = Math.imul(h ^ this.JI[j * JNI + JALIVE], 16777619) >>> 0;
    for (let j = 0; j < this.nh; j++) {
      h = Math.imul(h ^ this.HI[j * HN + JALIVE], 16777619) >>> 0;
      const o = j * HS;
      h = hmix(h, this.HF[o + H_TG]);
      h = hmix(h, this.HF[o + H_HP]);
      h = hmix(h, this.HF[o + H_MODE]);
      h = hmix(h, this.HF[o + H_OVER]);
    }
    return h >>> 0;
  };
  function hstr(h) {
    return ('00000000' + (h >>> 0).toString(16)).slice(-8);
  }

  // seeded rng (integer ops only)
  function RNG(seed) {
    this.s = seed >>> 0 || 1;
    this.draws = 0;
  }
  RNG.prototype.u32 = function () {
    this.draws++;
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  };
  RNG.prototype.f = function () {
    return this.u32() / 4294967296;
  };
  RNG.prototype.int = function (n) {
    return this.u32() % n;
  };
  RNG.prototype.range = function (a, b) {
    return a + (b - a) * this.f();
  };
  RNG.prototype.pick = function (arr) {
    return arr[this.int(arr.length)];
  };

  G.core = {
    World,
    RNG,
    hstr,
    hmix,
    fm,
    HS,
    HN,
    HO: { H_LO, H_HI, H_TG, H_KP, H_KD, H_MAXT, H_BRK, H_HP, H_ANG, H_LOAD, H_TORQ, H_STOP, H_MODE, H_W, H_WEAR },
    S,
    NI,
    DT,
    GRAV,
    O: { PX, PY, PZ, QW, QX, QY, QZ, VX, VY, VZ, WX, WY, WZ, IM, HX, HY, HZ, FR, RE, IMPACT, MASS, R0, LD, AD },
    IO: { SH, FL, GR, KD, OW, SC, HIT },
    FLAG: { F_ACTIVE, F_STATIC, F_SLEEP, F_LOCK, F_GHOST, F_NOSLEEP, F_BULLET, F_NOSIGHT, F_FAR },
    SPHERE,
    BOX,
    JNI,
    JS,
    JALIVE,
    JA,
    JB,
    JSET,
    CS,
    C_NX,
    C_PX,
    C_D,
    C_T1X,
    C_T2X,
    C_JN,
    C_JT1,
    C_JT2, // (the yard, version 106) what each contact pushed in the last step, for masonry.js
  };
})(typeof globalThis !== 'undefined' ? (globalThis.G = globalThis.G || {}) : this);
