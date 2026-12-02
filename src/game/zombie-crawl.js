// game.js, part: the zombie moving on the ground: army crawl, crab walk, rolling over, turning. The parts are joined in the order src/sources.json lists and share one scope.
function zCrawlEnd(m) {
  const c = m._crawl;
  if (!c) return;
  for (const n in c.keep) Object.assign(zJ(m, n), c.keep[n]);
  for (const i of [19, 20]) if (m.links[i]) m.links[i].friction = c.fr;
  m._crawl = null;
}
function zCrawl(g, e, m) {
  const s = g.s,
    o = op(g);
  if (!o) return;
  let c = m._crawl;
  if (m.right) {
    if (c) {
      c.mode = 'getting up';
      c.tried = 1;
    }
    return;
  }
  if (c && e.noRise) c.wantUp = 0; /* too hurt to stand (zAfter): it does not try */
  if (c && c.tried) {
    c.tried = 0;
    c.waitT = ZD.retry;
  }
  if (c && c.waitT > 0) c.waitT -= (1 / 120) * MSUB;
  if (!c || !c.wantUp || c.waitT > 0 || m.gasJ < ZD.gasTry) m.state._downT2 = 0;
  else
    c.wantUp = 0; /* it chooses when to try to get up: when walking is the faster way it knows (ZD.walkV against ZD.crawlV, both measured on the bench), or when its crawl has gone too slow; never sooner than ZD.retry s after a failed try, and only with a well charged store (ZD.gasTry J) */ /* coldsnap's self-righting has the body: jets roll it upright and the legs tuck under */
  if (!c) {
    c = m._crawl = { keep: {}, ph: 'L', t: 0, fr: m.links[19].friction };
    c.wantUp = ZD.walkV > ZD.crawlV ? 1 : 0;
    c.back =
      ZC.back === 1
        ? 'crab'
        : ZC.back === 2 && zJit(s, 977 + (e.falls | 0))[0] > 1
          ? 'crab'
          : 'roll'; /* on its back: roll over or crab walk; ZC.back 2 lets each fall choose */
    for (const n of ['LarmSwing', 'RarmSwing', 'Lelbow', 'Relbow', 'LarmAb', 'RarmAb']) {
      const j = zJ(m, n);
      if (!j) continue;
      c.keep[n] = { tauMax: j.tauMax, kp: j.kp, kd: j.kd, lo: j.lo, hi: j.hi };
      const sh = n.indexOf('arm') > 0,
        T = sh ? ZC.sh : ZC.el;
      j.tauMax = T;
      j.kp = (T * ZC.kpS) / 0.3;
      j.kd = j.kp * ZC.kdS;
      if (sh && n.indexOf('Swing') > 0) {
        j.lo = ZC.lo;
        j.hi = ZC.hi;
      }
    }
    for (const n of ['LhipPitch', 'RhipPitch']) {
      const j = zJ(m, n);
      c.keep[n] = { lo: j.lo };
      j.lo = ZC.hlo;
    } /* a person's hip folds further than the machine's: 115 degrees */
    for (const i of [19, 20]) m.links[i].friction = ZC.grip;
  }
  const dt = (1 / 120) * MSUB,
    tor = m.links[13],
    R = tor.R,
    pel = m.half ? m.links[13] : m.links[0], // (version 172) the top half of a body torn in two goes by its chest: its legs are not with it
    up = R[7],
    frontY = R[7],
    hx = R[3],
    hz = R[5];
  const dx = g.w.F[o.b * S] / MS - pel.pos.x,
    dz = g.w.F[o.b * S + 2] / MS - pel.pos.z,
    dd = Math.hypot(dx, dz) || 1,
    hl = Math.hypot(hx, hz) || 1;
  let err = C.fm.atan2(dx / dd, dz / dd) - C.fm.atan2(hx / hl, hz / hl);
  while (err > C.fm.PI) err -= C.fm.TAU;
  while (err < -C.fm.PI) err += C.fm.TAU;
  c.err = err;
  {
    const d = Math.hypot(dx, dz) * MS;
    if (c.w0 == null) {
      c.w0 = d;
      c.wt = 0;
      c.vi = 0;
      c.rate = ZCV.map(() => null);
    }
    c.wt += dt;
    if (c.wt >= ZCW.win) {
      const r = (c.w0 - d) / c.wt,
        q = c.rate[c.vi];
      c.rate[c.vi] = q == null ? r : 0.5 * q + 0.5 * r;
      c.wt = 0;
      c.w0 = d; // TRY AND MEASURE: how fast this way of crawling closed on its prey in the last window
      c.lastRate = r;
      if (r < ZCW.min) {
        c.slow = (c.slow | 0) + 1;
        if (R[7] > ZC.flip)
          c.back = c.back === 'crab' ? 'roll' : 'crab'; /* too slow on its back: it tries the other way */
        else c.wantUp = 1; /* too slow on its front: it tries to get up now if it has the gas */
      }
    }
  }
  const P = c.P && c.P.vi === c.vi ? c.P : (c.P = Object.assign({ vi: c.vi }, ZC, ZCV[c.vi]));
  const tilt = R[1],
    sg = (x) => (x < 0 ? -1 : 1),
    ec = Math.max(-1, Math.min(1, err));
  c.t += dt;
  const set = (n, v) => {
    const j = zJ(m, n);
    if (j && !j.torn) {
      j.target = v;
      j.tauFF = 0;
    }
  };
  if (R[7] > P.flip && c.back === 'crab' && !m.half) {
    // THE CRAB WALK, belly up: hands planted behind the shoulders on straight arms, feet planted with the knees bent, hips held off the ground. A diagonal pair
    // (one hand, the other foot) lifts and steps toward the way it is going while the other pair pushes; it goes feet first or head first, whichever points nearer its prey. The pair changes when
    // the stepping arm has got there, or after P.cT. Every step has the same seeded wobble as the crawl.
    const fx = -hx,
      fz = -hz;
    let ef = C.fm.atan2(dx / dd, dz / dd) - C.fm.atan2(fx / hl, fz / hl);
    while (ef > C.fm.PI) ef -= C.fm.TAU;
    while (ef < -C.fm.PI) ef += C.fm.TAU;
    const feet = Math.abs(ef) < Math.abs(err),
      dir = feet ? 1 : -1,
      e2 = Math.max(-1, Math.min(1, feet ? ef : err));
    c.err = feet ? ef : err;
    if (!c.jit) c.jit = zJit(s, c.n | 0);
    const sw = c.ph,
      aS = zJ(m, sw + 'armSwing'),
      tgt = P.cA + dir * P.cAA * c.jit[0];
    if (c.t > P.cT * c.jit[2] || (aS && !aS.torn && Math.abs(aS.angle - tgt) < 0.12 && c.t > 0.3 * P.cT)) {
      c.ph = sw === 'L' ? 'R' : 'L';
      c.t = 0;
      c.n = (c.n | 0) + 1;
      c.jit = zJit(s, c.n);
    }
    const r = c.ph,
      q = r === 'L' ? 'R' : 'L',
      jt = c.jit,
      k2 = 1 + P.cS * e2 * (r === 'L' ? 1 : -1);
    set(r + 'armAb', 0);
    set(q + 'armAb', 0);
    set(r + 'armSwing', P.cA + dir * P.cAA * jt[0] * k2);
    set(r + 'elbow', P.cES);
    set(q + 'armSwing', P.cA - dir * P.cAA * k2);
    set(q + 'elbow', P.cE);
    set(q + 'hipPitch', P.cH - dir * P.cHA * jt[1] * k2);
    set(q + 'knee', P.cK + P.cKL);
    set(r + 'hipPitch', P.cH + dir * P.cHA * k2);
    set(r + 'knee', P.cK);
    for (const S2 of ['L', 'R']) {
      set(S2 + 'hipRoll', 0);
      set(S2 + 'hipYaw', 0);
      set(S2 + 'anklePitch', P.cAn);
      set(S2 + 'ankleRoll', 0);
    }
    set('waist', P.cW * e2);
    c.mode = 'crab';
    return;
  }
  if (R[7] > P.flip) {
    // on its back or its side: it rolls itself over onto its front, one knee drawn up and thrown across, the arm on that side flung over
    const sd = tilt * P.rSd > 0 ? 'L' : 'R',
      ot = sd === 'L' ? 'R' : 'L',
      k = sd === 'L' ? -1 : 1;
    c.roll = (c.roll | 0) + 1;
    set(sd + 'hipPitch', P.rHip);
    set(sd + 'knee', P.rKnee);
    set(sd + 'hipRoll', k * P.rRoll);
    set(sd + 'hipYaw', k * P.rYaw);
    set(ot + 'hipPitch', P.rHip2);
    set(ot + 'knee', P.rKnee2);
    set(ot + 'hipRoll', 0);
    set(ot + 'hipYaw', 0);
    set(sd + 'armSwing', P.rArm);
    set(sd + 'elbow', P.rEl);
    set(ot + 'armSwing', P.rArm2);
    set(ot + 'elbow', P.rEl);
    set('waist', k * P.rWaist);
    return;
  }
  if (Math.abs(err) > P.pvOn && R[7] < P.flip) {
    // far off its line: it turns on the spot first. Both forearms stay planted as the pivot, and the legs sweep the hips round:
    // pressed into the ground on the stroke toward the turn, lifted on the way back (Ph: which stroke)
    if (!c.pvS || (Math.abs(err) < 2.4 && !c.pvF)) c.pvS = err > 0 ? 1 : -1;
    c.pw = (c.pw || 0) + dt;
    if (c.pe == null) c.pe = Math.abs(err);
    if (c.pw > 4) {
      if (c.pe - Math.abs(err) < 0.2) {
        c.pvS = -c.pvS;
        c.pvF = 1;
      } else c.pvF = 0;
      c.pw = 0;
      c.pe = Math.abs(err);
    }
    /* it feels whether it is coming round: if 4 s of turning did not bring it 0.2 rad nearer its line, it turns the other way */ const sg2 =
      c.pvS;
    /* near straight behind it keeps the way it began to turn, so it does not dither */ c.pt = (c.pt || 0) + dt;
    if (c.pt > P.pvT) {
      c.pt = 0;
      c.pv = !c.pv;
    }
    const st = c.pv ? 1 : -P.pvB;
    for (const S2 of ['L', 'R']) {
      set(S2 + 'armSwing', P.pvA);
      set(S2 + 'elbow', P.pvE);
      set(S2 + 'hipRoll', (S2 === 'L' ? -1 : 1) * 0 + sg2 * st * P.pvR);
      set(S2 + 'hipYaw', sg2 * st * P.pvY);
      set(S2 + 'hipPitch', c.pv ? P.pvH : P.pvH2);
      set(S2 + 'knee', P.pvK);
      set(S2 + 'anklePitch', 0);
      set(S2 + 'ankleRoll', 0);
    }
    set('waist', sg2 * st * P.pvW);
    c.mode = 'pivot';
    return;
  }
  c.mode = 'crawl';
  if (P.quad) {
    // ON HANDS AND KNEES: chest held up on straight arms, hips over bent knees; a diagonal pair (one arm, the other leg) swings forward while the other pair pushes back.
    // The pair changes when the swinging arm has come through, or after P.qT. Steering: the swing on the side away from the turn is longer.
    c.t += 0;
    const sw = c.ph,
      ot = sw === 'L' ? 'R' : 'L',
      aS = zJ(m, sw + 'armSwing'),
      kS = 1 + P.qS * ec * (sw === 'L' ? -1 : 1);
    if (c.t > P.qT || (aS && !aS.torn && aS.angle < P.aC - P.aA * kS + 0.1 && c.t > 0.15)) {
      c.ph = ot;
      c.t = 0;
      c.n = (c.n | 0) + 1;
    }
    const r = c.ph,
      q = r === 'L' ? 'R' : 'L',
      k2 = 1 + P.qS * ec * (r === 'L' ? -1 : 1);
    set(r + 'armSwing', P.aC - P.aA * k2);
    set(r + 'elbow', P.eS);
    set(q + 'armSwing', P.aC + P.aA * k2);
    set(q + 'elbow', P.eQ);
    set(q + 'hipPitch', P.hC - P.hA * k2);
    set(q + 'knee', P.kQ + P.kL);
    set(r + 'hipPitch', P.hC + P.hA * k2);
    set(r + 'knee', P.kQ);
    for (const S2 of ['L', 'R']) {
      set(S2 + 'hipRoll', 0);
      set(S2 + 'hipYaw', 0);
      set(S2 + 'anklePitch', P.anQ);
      set(S2 + 'ankleRoll', 0);
    }
    set('waist', P.qW * ec);
    c.mode = 'quad';
    return;
  }
  if (P.army && zJ(m, 'LarmAb')) {
    // THE ARMY CRAWL, belly down. One arm reaches overhead along the ground, lifted a little clear, while the knee on the same side draws up and out along the ground;
    // then that forearm presses down and the shoulder sweeps it back to the side and the elbow bends, dragging the trunk up past the planted forearm, while that knee's leg straightens and shoves through
    // the inside of the foot. Then the other side. The stroke changes when the reaching arm has got there (or after P.aT if it cannot), and every stroke is a little different: a seeded wobble on
    // how far it reaches, how hard it presses and how long it takes. Steering: the hand on the side it must turn to plants further out, the other further across.
    const r = c.ph,
      q = r === 'L' ? 'R' : 'L',
      xr = r === 'L' ? 1 : -1,
      aR = zJ(m, r + 'armAb');
    if (!c.jit) c.jit = zJit(s, c.n | 0);
    if (c.t > P.aT * c.jit[2] || (aR && !aR.torn && Math.abs(aR.angle - aR.target) < 0.25 && c.t > P.aMin * P.aT)) {
      c.ph = q;
      c.t = 0;
      c.n = (c.n | 0) + 1;
      c.jit = zJit(s, c.n);
    }
    const R2 = c.ph,
      Q2 = R2 === 'L' ? 'R' : 'L',
      x2 = R2 === 'L' ? 1 : -1,
      jt = c.jit,
      st2 = P.kSt * ec * x2;
    set(R2 + 'armAb', x2 * (P.abR * jt[0] - st2));
    set(R2 + 'armSwing', P.swR);
    set(R2 + 'elbow', P.elA);
    set(Q2 + 'armAb', -x2 * P.abP);
    set(Q2 + 'armSwing', P.swP * jt[1]);
    set(Q2 + 'elbow', P.elB);
    set(R2 + 'hipRoll', x2 * P.lgR);
    set(R2 + 'hipPitch', P.lgH * jt[0]);
    set(R2 + 'knee', P.lgK);
    set(R2 + 'anklePitch', P.lgA);
    set(Q2 + 'hipRoll', -x2 * P.lpR);
    set(Q2 + 'hipPitch', P.lpH);
    set(Q2 + 'knee', P.lpK * jt[1]);
    set(Q2 + 'anklePitch', P.lpA);
    for (const S2 of ['L', 'R']) {
      set(S2 + 'hipYaw', x2 * (S2 === R2 ? 1 : -1) * P.lgY);
      set(S2 + 'ankleRoll', 0);
    }
    set('waist', -x2 * P.aW + P.kW * tilt);
    {
      const o2 = op(g);
      if (o2) {
        const F2 = g.w.F,
          rx = F2[o2.b * S] / MS - tor.pos.x,
          rz = F2[o2.b * S + 2] / MS - tor.pos.z,
          dm = Math.hypot(rx, rz) * MS;
        if (dm < P.gReach) {
          // REACHING FOR HIM from the ground: each hand goes out along the ground the way he is, arm straight; a hand that holds him hauls, sweeping back with the elbow bending, which drags its head to the hold
          const tx = rx * R[0] + rz * R[2],
            ty = rx * R[3] + rz * R[5],
            ab = C.fm.atan2(tx, -ty);
          for (const S2 of ['L', 'R']) {
            const held = m.hold && m.hold[S2];
            if (held) {
              set(S2 + 'armAb', (S2 === 'L' ? 1 : -1) * P.abP);
              set(S2 + 'armSwing', P.swP);
              set(S2 + 'elbow', -2.2);
            } else if (S2 === R2 || dm < P.gNear) {
              set(S2 + 'armAb', S2 === 'L' ? Math.max(-0.2, Math.min(2.9, ab)) : Math.max(-2.9, Math.min(0.2, ab)));
              set(S2 + 'armSwing', -0.25);
              set(S2 + 'elbow', -0.15);
            }
          }
          c.mode = 'reach';
        }
      }
    } /* the stroke goes on: the reaching hand goes for him instead of straight ahead; within arm's length both do */
    if (c.mode !== 'reach') c.mode = 'army';
    return;
  }
  const Ph = c.ph,
    Q = Ph === 'L' ? 'R' : 'L',
    aP = zJ(m, Ph + 'armSwing'),
    aQ = zJ(m, Q + 'armSwing'),
    tP = P.T * (1 + P.kT * ec * (Ph === 'L' ? 1 : -1)); // steering: the arm on the side it must turn to pulls longer
  if (c.t > tP || ((aP.torn || aP.angle < P.reach + 0.3) && (aQ.torn || aQ.angle > P.pull - 0.25))) {
    c.ph = Q;
    c.t = 0;
    c.n = (c.n | 0) + 1;
  }
  const r = c.ph,
    q = r === 'L' ? 'R' : 'L',
    sr = r === 'L' ? -1 : 1;
  set(r + 'armSwing', P.reach + P.kRe * ec * sr);
  set(r + 'elbow', P.elR);
  set(q + 'armSwing', P.pull);
  set(q + 'elbow', P.elP);
  set('waist', sr * P.roll + P.kW * tilt);
  set(r + 'hipPitch', P.hipF);
  set(r + 'knee', P.kneeF);
  set(q + 'hipPitch', P.hipP);
  set(q + 'knee', P.kneeP);
  set(r + 'anklePitch', P.anR);
  set(q + 'anklePitch', P.anP);
  set(r + 'hipRoll', sr * P.hRr + P.kAR * tilt);
  set(q + 'hipRoll', -sr * P.hRp + P.kAR * tilt);
  for (const S2 of ['L', 'R']) {
    set(S2 + 'hipYaw', P.kY * ec);
    set(S2 + 'ankleRoll', 0);
  }
}
