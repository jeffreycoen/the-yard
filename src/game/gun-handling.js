// game.js, part: the gun in his hands, its muzzle and the shot line, the stick, pausing. The parts are joined in the order src/sources.json lists and share one scope.
// ---- ROOK'S RIFLE AS A REAL BODY (yard). It is held at his right shoulder on two joints, a turn about the upright and a lift about the side axis, that his arms drive
// (motors with a torque limit). Where he means to point it is worked out each step; how it really points is where the joints have got it to. Every round leaves the
// muzzle along the bore, with the rifle's own movement added, and kicks the rifle back. His unsteadiness is a wander of the point of aim, not a dice roll on the shot.
// Numbers: a .22 rifle with a suppressor and scope, about 2.6 kg and 1.2 m; motor stiffness, damping and the 60 N m limit are my guesses at a person's arms.
const GUNB = {
  kg: 2.6,
  eyeH: 0.075, // (version 162) his eye at the scope, this far above the bore's line through the shoulder pocket (the FOCUS panel looks from there)
  hx: 0.025,
  hy: 0.05,
  hz: 0.6,
  cz: 0.16,
  pz: -0.44,
  muz: [0, 0.012, 0.76],
  grip: [
    [0, -0.075, -0.09],
    [-0.01, -0.045, 0.2],
  ],
  blk: 1.0,
  kp: 320,
  kd: 38,
  kpY: 320,
  kdY: 30,
  maxT: 60,
  low: -0.75,
  tau: 0.5,
  wait: 90,
  tol: 0.012,
  tolF: 0.015, // (version 162) a FOCUS shot waits until the bore is within this many metres of the line at the target's range, and turning slower than wvF rad/s
  wvF: 0.15, // (my numbers: a head is about 0.2 m across; at tol alone the bore could be 0.12 m off at 10 m, 0.24 m at 20 m, and the round went under the head)
  sy: 1,
  sp: -1,
  piv: [
    [0.115, 0.48, -0.05],
    [0.115, 0.45, -0.02],
    [0.115, 0.03, 0.32],
  ],
}; // piv: the shoulder pocket in his body's own frame for each stance (standing, crouched, prone)
// THE PISTOL AS ITS OWN BODY (version 84). Until now the body in his hands was the 1.2 m, 2.6 kg rifle whatever he held, and the pistol was only drawn on it. GUNP holds
// what differs for a weapon: the .45 is a 1.25 kg box 22 cm long (a full-size .45 with a full magazine, from memory), its middle 0.69 m ahead of his shoulder, where
// it has always been drawn, with both hands on its grip. The one body is given the new size, mass and place when the weapon he holds changes; the joint, its motor
// and the arms' strength are the same. Which weapon he holds is s.held, the ready slot sent with a time slice when the player changes it; without it, his first gun.
const GUNP = {
  p45: {
    kg: 1.25,
    hx: 0.0135,
    hy: 0.065,
    hz: 0.11,
    cz: 0.25,
    muz: [0, 0.03, 0.36],
    grip: [
      [0, -0.04, 0.2],
      [-0.012, -0.05, 0.212],
    ],
  },
};
// (version 117) the silenced rifle: the long body's size (it is drawn as the scoped, suppressed rifle), at 4.7 kg: a short .458 rifle of about 3.6 kg, a scope
// and a suppressor (from memory)
GUNP.snp = { kg: 4.7 };
const _gunProf = {};
function gunProf(wid) {
  const k = wid && GUNP[wid] ? wid : '';
  return _gunProf[k] || (_gunProf[k] = Object.assign({}, GUNB, GUNP[k] || {}));
}
function heldGun(g) {
  const R = g.s.kit && g.s.kit.ready;
  if (!R) return null;
  const isG = (r) => r && WPN[r.id] && WPN[r.id].c === 'gun',
    h = R[g.s.held | 0];
  return isG(h) ? h : R.find(isG) || null;
}
function gunFit(g, o) {
  const hw = heldGun(g),
    k = hw && GUNP[hw.id] ? hw.id : '';
  if ((o.gun.wid || '') === k) return;
  const P0 = gunProf(o.gun.wid),
    P = gunProf(k),
    w = g.w,
    F = w.F,
    b = o.gun.b,
    ob = b * S,
    fz = qrotB(F, b, 0, 0, 1),
    dd = P.cz - P.pz - (P0.cz - P0.pz);
  F[ob + O.PX] += fz[0] * dd;
  F[ob + O.PY] += fz[1] * dd;
  F[ob + O.PZ] += fz[2] * dd;
  w.reshape(b, P.hx, P.hy, P.hz, P.kg);
  w.HF[o.gun.hp * C.HS + 5] = -(P.cz - P.pz); /* the joint's place in the gun's own frame: straight behind its middle */
  o.gun.wid = k;
  w.wake(o.b);
  w.wake(b);
}
function qrotB(F, b, lx, ly, lz) {
  const o = b * S,
    w = F[o + O.QW],
    x = F[o + O.QX],
    y = F[o + O.QY],
    z = F[o + O.QZ];
  const cx = y * lz - z * ly + w * lx,
    cy = z * lx - x * lz + w * ly,
    cz = x * ly - y * lx + w * lz;
  return [lx + 2 * (y * cz - z * cy), ly + 2 * (z * cx - x * cz), lz + 2 * (x * cy - y * cx)];
}
function qinvB(F, b, vx, vy, vz) {
  const o = b * S,
    w = F[o + O.QW],
    x = -F[o + O.QX],
    y = -F[o + O.QY],
    z = -F[o + O.QZ];
  const cx = y * vz - z * vy + w * vx,
    cy = z * vx - x * vz + w * vy,
    cz = x * vy - y * vx + w * vz;
  return [vx + 2 * (y * cz - z * cy), vy + 2 * (z * cx - x * cz), vz + 2 * (x * cy - y * cx)];
}
function buildGun(g, o) {
  const w = g.w,
    F = w.F,
    b = o.b,
    P = GUNB.piv[o.stance | 0],
    pw = qrotB(F, b, P[0], P[1], P[2]),
    px0 = F[b * S + O.PX] + pw[0],
    py0 = F[b * S + O.PY] + pw[1],
    pz0 = F[b * S + O.PZ] + pw[2];
  const ax = qrotB(F, b, 1, 0, 0),
    ay = qrotB(F, b, 0, 1, 0),
    fz = qrotB(F, b, 0, 0, 1),
    q = [F[b * S + O.QW], F[b * S + O.QX], F[b * S + O.QY], F[b * S + O.QZ]],
    d = GUNB.cz - GUNB.pz;
  const gun = w.addBox(px0 + fz[0] * d, py0 + fz[1] * d, pz0 + fz[2] * d, GUNB.hx, GUNB.hy, GUNB.hz, GUNB.kg, {
    kind: K.GUN,
    group: 1,
    friction: 0.5,
    restitution: 0.05,
    q,
  });
  w.I[gun * NI + IO.OW] = o.id;
  const hp = w.hinge(b, gun, px0, py0, pz0, ax[0], ax[1], ax[2], {
    kp: GUNB.kp,
    kd: GUNB.kd,
    lo: -1.45,
    hi: 1.2,
    maxT: GUNB.maxT,
  });
  o.gun = {
    b: gun,
    hy: hp,
    hp,
    e: [0, 0],
  }; /* one joint at the shoulder, the lift: he points it left and right by turning his body (a light second joint for the turn would not hold against the rifle's weight in this solver) */
}
function gunOk(g, o) {
  return !!(o && o.gun && g.w.hingeAlive(o.gun.hy) && g.w.hingeAlive(o.gun.hp));
}
function gunStance(g, o) {
  if (!gunOk(g, o)) return;
  const w = g.w,
    HF = w.HF,
    P = GUNB.piv[o.stance | 0],
    h = o.gun.hp * C.HS;
  HF[h] = P[0];
  HF[h + 1] = P[1];
  HF[h + 2] = P[2];
  w.wake(o.b);
  w.wake(o.gun.b);
} // the shoulder pocket moves with his stance
function gunMuzzle(g, o, wid) {
  const F = g.w.F,
    b = o.gun.b,
    P = gunProf(o.gun.wid),
    M = P.muz,
    m = qrotB(F, b, M[0], M[1], M[2] - P.cz),
    d = qrotB(F, b, 0, 0, 1);
  return [F[b * S + O.PX] + m[0], F[b * S + O.PY] + m[1], F[b * S + O.PZ] + m[2], d[0], d[1], d[2]];
}
// the line a shot must leave on to arrive: toward a called part with its lead and drop, or level along the aim; aimed into the wind for what he reads of it
function shotLine(g, o, wid, dx, dz, tb, sx, sy, sz) {
  const s = g.s,
    F = g.w.F,
    W = flyW(g, wid);
  let lx = 0,
    lz = 0,
    ly = 0;
  if (tb >= 0 && g.noLead !== 1)
    for (let li = 0; li < 2; li++) {
      const hx = F[tb * S + O.PX] + lx - sx,
        hz = F[tb * S + O.PZ] + lz - sz,
        tof = flightT(g, wid, Math.sqrt(hx * hx + hz * hz));
      lx = F[tb * S + O.VX] * tof;
      lz = F[tb * S + O.VZ] * tof;
      ly = F[tb * S + O.VY] * tof;
    }
  let vy = 0;
  if (tb >= 0) {
    dx = F[tb * S + O.PX] + lx - sx;
    dz = F[tb * S + O.PZ] + lz - sz;
    const hd = Math.sqrt(dx * dx + dz * dz) || 0.01;
    dx /= hd;
    dz /= hd;
    const t = hd / W.v;
    vy = (F[tb * S + O.PY] + ly - sy) / t + 0.5 * C.GRAV * t;
  }
  const wd = windAt(g);
  if (wd && RND[wid]) {
    let X = 15;
    if (tb >= 0) {
      const hx = F[tb * S + O.PX] - sx,
        hz = F[tb * S + O.PZ] - sz;
      X = Math.sqrt(hx * hx + hz * hz) || 1;
    }
    const lag = flightT(g, wid, X) - X / RND[wid].v,
      cw = wd[0] * dz - wd[1] * dx,
      turn = (-cw * lag * WINDH.k * skillOf(o, wid)) / 100 / X;
    const nx = dx + dz * turn,
      nz = dz - dx * turn,
      l = Math.sqrt(nx * nx + nz * nz) || 1;
    dx = nx / l;
    dz = nz / l;
  }
  const l = Math.sqrt(1 + (vy / W.v) ** 2);
  return [dx / l, vy / W.v / l, dz / l];
}
// each step: where he means the bore to point, then the joints are told. The point of aim wanders as a person's does (a drift with half a second's memory
// whose spread is the shot spread for his skill, stance, movement and the rifle's wear), so the laser and the shot both show it.
function gunOnLine(g, o, X) {
  const G2 = o.gun;
  if (!G2.D) return false;
  const m = gunMuzzle(g, o),
    F = g.w.F,
    b = G2.b * S,
    c = m[3] * G2.D[0] + m[4] * G2.D[1] + m[5] * G2.D[2],
    wv = Math.hypot(F[b + O.WX], F[b + O.WY], F[b + O.WZ]);
  if (X > 0) return c > Math.cos(Math.min(GUNB.tol, GUNB.tolF / X)) && wv < GUNB.wvF;
  return c > Math.cos(GUNB.tol) && wv < 0.6;
} // on the line he means, and steady
function gunStep(g) {
  const s = g.s,
    w = g.w,
    F = w.F,
    o = op(g);
  if (!gunOk(g, o)) return;
  gunFit(g, o);
  const G2 = o.gun,
    GP = gunProf(G2.wid);
  const v = heldGun(g),
    sp = v && !s.sure ? spreadOf(g, o, v.id) : 0,
    a = Math.exp(-DT / GUNB.tau),
    kq = Math.sqrt(1 - a * a);
  G2.e[0] = G2.e[0] * a + kq * bell(s);
  G2.e[1] = G2.e[1] * a + kq * bell(s);
  let D = null;
  const up = s.aimd && alive(o) && o.st !== ST.DOWN && v;
  if (up) {
    const l = Math.hypot(s.aimd[0], s.aimd[1]) || 1,
      m = gunMuzzle(g, o, v.id);
    D = shotLine(g, o, v.id, s.aimd[0] / l, s.aimd[1] / l, s.aimTb != null ? s.aimTb : -1, m[0], m[1], m[2]);
    if (s.aimFy != null) {
      const h = Math.hypot(D[0], D[2]) || 1,
        zi = s.ents[s.zIdx],
        X = s.aimX || (zi ? Math.hypot(F[zi.b * S + O.PX] - m[0], F[zi.b * S + O.PZ] - m[2]) : 10),
        W = flyW(g, v.id),
        p = Math.atan(Math.tan(s.aimFy) + GUNB.eyeH / X) + (0.5 * C.GRAV * X) / (W.v * W.v);
      D = [(D[0] / h) * Math.cos(p), Math.sin(p), (D[2] / h) * Math.cos(p)];
    } /* a FOCUS shot: the line picked, raised for the drop at the target's range as a sighted-in scope does. (version 162) And for the scope sitting GUNB.eyeH above
         the bore: the line is picked from his eye, so the bore is tipped up to cross it at the target's range. Before, it ran parallel 7.5 cm under it, so a
         round meant for the middle of a head struck the jaw, neck or chest (Jeff: "did you ever fix it so headshot with silent rifle kills?") */
    const ea = G2.e[0] * sp,
      eb = G2.e[1] * sp;
    D = [D[0] - D[2] * ea, D[1] + eb, D[2] + D[0] * ea];
    const dl = Math.hypot(D[0], D[1], D[2]) || 1;
    D = [D[0] / dl, D[1] / dl, D[2] / dl];
  } /* kept a unit line: unnormalised, a steep aim never read as on the line and the shot went at the time limit */
  let yT = 0,
    pT = GUNB.low;
  if (D) {
    const L = qinvB(F, o.b, D[0], D[1], D[2]);
    yT = Math.atan2(L[0], L[2]);
    pT = Math.atan2(L[1], Math.hypot(L[0], L[2]));
  }
  const ff = (GP.kg * C.GRAV * (GP.cz - GP.pz) * Math.cos(pT)) / GUNB.kp; // his arms carry the rifle's weight as well as turning it: what holding it level against gravity takes, added to the lift
  G2.D = D;
  const TD = D || (s.aimd && o.hidden < 0 ? [s.aimd[0], 0, s.aimd[1]] : null);
  if (TD) {
    turnBody(w, o.b, TD[0], TD[2], STICK.turnAim);
    F[o.b * S + O.WX] = 0;
    F[o.b * S + O.WY] = 0;
    F[o.b * S + O.WZ] = 0;
  }
  /* left and right: he turns his body onto the line */ w.hingeTarget(G2.hp, GUNB.sp * (pT + ff));
}
function stickStep(g) {
  const s = g.s,
    w = g.w,
    F = w.F,
    o = op(g);
  if (!o) return;
  if (s.hide && !s.hide.worn) return; /* (version 109) shut in a place to hide: he does not turn or move in there (hide.js) */
  if (s.aimd && o.hidden < 0 && !(s.yard && gunOk(g, o))) {
    const l = Math.hypot(s.aimd[0], s.aimd[1]) || 1;
    turnBody(w, o.b, s.aimd[0] / l, s.aimd[1] / l, STICK.turnAim);
    F[o.b * S + O.WX] = 0;
    F[o.b * S + O.WY] = 0;
    F[o.b * S + O.WZ] = 0;
  }
  if (s.drive) return; /* (version 103) in the jeep: the move stick drives it (jeep.js) */
  if (s.board) return; /* (version 146) getting in or out of the jeep: the climb moves him (jeep.js boardStep) */
  const onHill = hillFeet(g, o); // (version 96) on the hill his legs keep his feet on the ground under him
  if (!o.stk) {
    // (version 151) off the stick on the hill: his body is held just clear of the earth there, so the earth's own friction never touches him and he glided
    // on whatever push he last had. His planted feet grip instead: they take his speed off as hard as his grip allows, after holding him against the pull
    // down the slope, as when he pulls up on the stick.
    if (onHill) {
      const b = o.b * S,
        sl = hillSlope(g, o),
        vx = F[b + O.VX],
        vz = F[b + O.VZ],
        sp = Math.hypot(vx, vz),
        grip = Math.sqrt((0.8 + s.up.grip) * 0.8) * C.GRAV * (sl ? sl.cos : 1) - (sl ? C.GRAV * sl.sin : 0),
        k = sp > 1e-6 ? Math.max(0, sp - Math.max(0, grip) * DT) / sp : 0;
      F[b + O.VX] = vx * k;
      F[b + O.VZ] = vz * k;
    }
    return; /* he turns to the aim; no spin is left in him */
  }
  const b = o.b * S,
    st = s.stick,
    vm = stanceBusy(g, o) ? 0 : STICK.v[o.stance | 0], // (version 119) getting up or down: he does not set off until it is done
    rr = st ? Math.hypot(st[0], st[1]) : 0;
  const sl = hillSlope(g, o); // (version 94) the slope under his feet, where he stands on the hill (hills.js); null on level ground
  let tx = st ? st[0] * rr * vm : 0,
    tz = st ? st[1] * rr * vm : 0;
  if (st && s.aimd && s.yard) {
    // (version 97) facing one way and going another (a tagged zombie, or the aim stick held), he is slower: full pace forward, 0.8 of it sideways, 0.6 going
    // backwards (my numbers; people walk backwards at well under their forward pace)
    const al = Math.hypot(s.aimd[0], s.aimd[1]) || 1,
      c = (st[0] * s.aimd[0] + st[1] * s.aimd[1]) / al / (Math.hypot(st[0], st[1]) || 1),
      k = 0.8 + 0.2 * c;
    tx *= k;
    tz *= k;
  }
  const vx = F[b + O.VX],
    vz = F[b + O.VZ];
  let a = Math.min(
    tx * vx + tz * vz >= 0 && tx * tx + tz * tz >= vx * vx + vz * vz ? STICK.acc : STICK.brake,
    Math.sqrt((0.8 + s.up.grip) * 0.8) * C.GRAV,
  );
  if (sl) {
    // going uphill he is slower by the climb (my number: 0.6 of his speed where the ground rises one in 1.7 the way he is going), and what his grip has left over
    // after holding him against the pull down the slope is all he has to speed up with. His feet themselves are hillFeet's (hills.js).
    const rise = Math.max(0, (tx * sl.gx + tz * sl.gz) / (Math.hypot(tx, tz) || 1)),
      k = 1 / (1 + 1.2 * rise),
      grip = Math.sqrt((0.8 + s.up.grip) * 0.8) * C.GRAV * sl.cos,
      pull = C.GRAV * sl.sin;
    tx *= k;
    tz *= k;
    a = Math.min(a, Math.max(0, grip - pull));
  }
  let dx = tx - vx,
    dz = tz - vz;
  const dv = Math.hypot(dx, dz),
    lim = a * DT;
  if (dv > lim) {
    dx *= lim / dv;
    dz *= lim / dv;
  }
  const nx = vx + dx,
    nz = vz + dz,
    sp = Math.hypot(nx, nz);
  w.setVel(o.b, nx, F[b + O.VY], nz);
  w.wakeIsland(o.b);
  if (sp > 0.3 && !s.aimd && s.faceH) {
    const l = Math.hypot(s.faceH[0], s.faceH[1]) || 1;
    turnBody(w, o.b, s.faceH[0] / l, s.faceH[1] / l, STICK.turn);
    F[b + O.WX] = 0;
    F[b + O.WY] = 0;
    F[b + O.WZ] = 0;
  } /* strafing: he holds his facing and his feet carry him any way */ else if (sp > 0.3 && !s.aimd) {
    turnBody(w, o.b, nx / sp, nz / sp, STICK.turn);
    F[b + O.WX] = 0;
    F[b + O.WY] = 0;
    F[b + O.WZ] = 0;
  }
  if (sp > 0.3) o.mvT = s.turn;
  if (sp > STICK.noise && !o.stance && s.steps % 30 === 0)
    noise(g, F[b + O.PX], F[b + O.PZ], STEP_NOISE + packOver(o), 'steps'); // running upright is heard, as a Move is
  if (!st && sp < 0.02) {
    w.setVel(o.b, 0, F[b + O.VY], 0);
    F[b + O.FR] = o.fr0;
    o.stk = 0;
  }
}
function livePause(g) {
  // called each step while time runs: stop the zombie's time when something happens worth answering
  if (g.s.live === 2) return;
  const s = g.s;
  if (!s.lw) return;
  let why = null;
  for (const e of zEnts(g)) {
    const L = s.lw[e.id];
    if (!e.act || !L) continue;
    const cr = zOf(g, e),
      n = zEnts(g).length > 1 ? 'one of them ' : 'it ';
    if (e.st !== L.st && e.st === ST.DOWN) why = n + 'is down';
    else if (JSON.stringify(cr.hp || {}) !== L.hp) why = n + 'is hit';
    else if ((e.falls | 0) > L.falls) why = n + 'has fallen';
    else if ((e.rises | 0) > L.rising) why = n + 'is back on its feet';
    else if (!L.near && zDist(g, e) < LIVE.near) why = n + 'is within reach';
    if (why) break;
  }
  if (!why) return;
  for (const z of zEnts(g)) z.act = null;
  s.lw = null;
  s.paused = why;
  s.pauseN = (s.pauseN | 0) + 1;
  radio(g, 'MOTH', 'Paused: ' + why + '.');
}
