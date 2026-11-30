// game.js, part: what the survivor and the zombie see and sense, getting up, and its plan. The parts are joined in the order src/sources.json lists and share one scope.
// coldsnap's machine has no way to climb up by itself, so this one step is a rule, not physics: set back on its feet facing Rook

// WHAT THE CHARACTER SEES (the yard): a cone of SIGHT.cone from his eyes, the way his body faces (where he aims, or where he walks), out to SIGHT.far, blocked by
// anything solid at eye height; and anything within SIGHT.near of him, which he senses without looking. The cone's width and the near ring are my choices.
const OSEE = { cone: (120 * Math.PI) / 180, far: 40, near: 1.2, eye: 0.65 };
function eyeOf(g, o) {
  const F = g.w.F,
    b = o.b * S,
    he = o === op(g) && hideEye(g); // (version 120) in a place held open a crack, he looks out from the gap (hide.js)
  if (he) return he;
  return [F[b + O.PX], F[b + O.PY] + F[b + O.HY] * OSEE.eye, F[b + O.PZ]];
}
// the way he looks: the way his body faces, or, his face at the gap of a place held open a crack, out of its front (version 120, hide.js)
function sightFwd(g, o) {
  if (o === op(g) && hideEye(g)) {
    const A = hideAt(g, g.s.ents[g.s.hide.id]);
    return [A.fx, 0, A.fz];
  }
  return fwdOf(g.w, o.b);
}
function sightRay(g, o, E, dx, dy, dz, far, stat) {
  // stat: for the drawn view: the zombie's own body (and rounds in flight) do not cast a shadow, so it never hides itself // how far his eyes see along a line: his own body and the rifle in his hands do not block his view
  const w = g.w,
    gb = o.gun && o.gun.b != null ? o.gun.b : -1;
  let t0 = 0;
  for (let k = 0; k < 12; k++) {
    const hb = w.raycastSolid(E[0] + dx * t0, E[1] + dy * t0, E[2] + dz * t0, dx, dy, dz, far - t0, o.b);
    if (hb < 0) return { t: far, hb: -1 };
    const t = t0 + w.rayT;
    if (
      hb !== gb &&
      !(stat && (w.I[hb * NI + IO.KD] === K.SHOT || (g.s.ents[w.I[hb * NI + IO.OW]] || {}).t === 'zdead'))
    )
      return { t, hb };
    t0 = t + 0.02;
  }
  return { t: far, hb: -1 };
}
function seesPt(g, o, x, y, z, own) {
  // can he see the point x,y,z? own: an entity whose own bodies do not block the view of it
  const w = g.w,
    E = eyeOf(g, o);
  let dx = x - E[0],
    dy = y - E[1],
    dz = z - E[2];
  const d = Math.hypot(dx, dy, dz) || 1e-6;
  if (Math.hypot(dx, dz) < OSEE.near && !(o === op(g) && g.s.hide && !g.s.hide.worn)) return true; // (version 120) shut in, nothing is sensed through the walls
  if (d > OSEE.far) return false;
  const f = sightFwd(g, o),
    c = (dx * f[0] + dz * f[2]) / (Math.hypot(dx, dz) || 1e-6);
  if (c < Math.cos(OSEE.cone / 2)) return false;
  dx /= d;
  dy /= d;
  dz /= d;
  const hb = sightRay(g, o, E, dx, dy, dz, d - 0.05).hb;
  if (hb < 0) return true;
  const oe = w.I[hb * NI + IO.OW];
  return own != null && oe === own;
}
function seesZ(g, ze) {
  if (ze === undefined) return zEnts(g).some((z) => seesZ(g, z)); // does he see any part of the yard's zombie: its head, its chest, its hips, or a hand or foot
  const s = g.s,
    o = op(g),
    e = ze,
    zm = zOf(g, ze);
  if (!o || !zm || !e || !alive(o)) return false;
  for (const i of [16, 13, 0, 6, 12, 19, 20]) {
    const b = zm.links[i];
    if (b && seesPt(g, o, b.pos.x / 4, b.pos.y / 4, b.pos.z / 4, e.id)) return true;
  }
  return false;
}
function zRiseNow(g, e) {
  if (e.riseLeft) return; // already settling on its feet
  if (e.noRise) {
    e.fellT = 0;
    return;
  } // a broken leg bone, a cut spine or a leg torn off: no rule stands it up
  const s = g.s,
    w = g.w,
    zm = zOf(g, e),
    ro = op(g);
  e.fell = 0;
  e.fellT = 0;
  e.downMsg = 0;
  e.rises = (e.rises | 0) + 1;
  mscale(1);
  zCrawlEnd(zm);
  {
    const RG = Mx.RIG,
      keep = JSON.stringify(RG);
    RG.hipX = ZBODY.hipX;
    RG.foot.hx = ZBODY.footHx;
    RG.foot.hz = ZBODY.footHz;
    RG.hull.hx = ZBODY.hullHx;
    if (ZD.slim) {
      if (ZBODY.hullHz) RG.hull.hz = ZBODY.hullHz;
      RG.upper = ZBODY.upper;
    }
    Mx.respawnMech(
      s.zw,
      zm,
      zm.hull.pos.x,
      zm.hull.pos.z,
      C.fm.atan2(w.F[ro.b * S] - zm.hull.pos.x * MS, w.F[ro.b * S + 2] - zm.hull.pos.z * MS),
    );
    Object.assign(RG, JSON.parse(keep));
    delete RG.upper;
  }
  if (ZD.fresh) {
    s.zw.warm.clear();
    const yw = zm.state.heading;
    zm.state = {
      mode: 'STAND',
      phase: 'DS',
      t: 0,
      swing: null,
      lastSwing: 'R',
      ramp: 1,
      cmd: { f: 0, l: 0 },
      cmdT: { f: 0, l: 0 },
      heading: yw,
      headingT: yw,
      pelvis: { x: 0, z: 0 },
      prints: {},
      hold: {},
      holdCop: {},
      stopping: false,
      stopPlan: null,
      settled: 0,
    };
    Mx.placeMech(s.zw, zm, zm.hull.pos.x, zm.hull.pos.z, yw);
    for (const th of zm.thrusters) {
      th.cur = 0;
      th.cmd = 0;
      th.eC = { x: th.e.x, y: th.e.y, z: th.e.z };
      th.eT = { x: th.e.x, y: th.e.y, z: th.e.z };
    }
  } // its controller starts afresh, as when it was first built
  e.riseLeft = ZRISE.n;
  mscale(0);
  e.park = 0;
  e.still = 0;
  e.run = 0;
} /* it then settles on its feet over the next game steps, ZRISE.per of its own steps in each (zRiseStep), out of his sight */
// (version 74) the settling of a zombie stood up by rule is spread over a dozen game steps: done all at once it took 60 to 95 ms in one step on a desktop, a visible freeze on a phone.
// While it settles, the others are held still during its own steps, and it is held still during theirs (the same as before, only spread out).
const ZRISE = { n: 480, per: 8 }; // (version 80) 8 of its steps in each game step, not 40: 40 cost about 45 ms a step here, several times that on a phone, for 12 steps running, which left the sticks dead for seconds
function zRiseStep(g, e) {
  const s = g.s,
    zm = zOf(g, e);
  const held = [];
  for (const m of s.zw.mechs)
    if (m !== zm) {
      held.push([m, m.frozen, m.links.map((b) => b.frozen)]);
      m.frozen = 1;
      for (const b of m.links) b.frozen = 1;
    }
  const n = Math.min(ZRISE.per, e.riseLeft);
  for (let i = 0; i < n; i++) Mx.stepWorld(s.zw, null);
  for (const [m, f, lf] of held) {
    m.frozen = f;
    m.links.forEach((b, i) => (b.frozen = lf[i]));
  }
  e.riseLeft -= n;
  if (e.riseLeft > 0) return;
  e.riseLeft = 0;
  e.fellT = 0;
  mechSync(g, zm);
  e.park = 0;
  e.still = 0;
  e.run = 0;
  e.settle = ZD.settle | 0; // stood up, it stands still a moment and lets its legs take the crouch before it sets off
}
// it goes for Rook, by what it senses of him in the yard (sight, hearing, smell on the wind). Fallen, it lies ZD.rise turns and is then set back on its feet.
// (version 104) a corner of its route (the place it goes is not the place it is making for): it walks right up to it, not to ZD.reach short of it as it stops short of
// him. Stopping a metre short of a doorway, from where the next corner could not be seen, left the dead inside the gas station's kiosk standing there for good.
const ZCORNER = 0.2;
function zCorner(p) {
  return p && p.ex != null && (p.tx !== p.ex || p.tz !== p.ez) ? 1 : 0;
}
function planZ(g, e) {
  const s = g.s,
    mech = zOf(g, e);
  if (e.st === ST.DOWN) return null;
  const o = op(g);
  if (s.yard && s.wind0 && !s.old && o && alive(o)) {
    // WHAT IT KNOWS OF HIM (versions 65 and 68): sight, a sound he made, his smell; it notices, hunts, searches, and gives up
    const now = s.steps | 0;
    e.knowBy = null;
    const t = zSense(g, e, o) || [px(g, o.b), pz(g, o.b)],
      x = mech.hull.pos.x * 0.25,
      z =
        mech.hull.pos.z * 0.25; /* 0.25: the yard's machine scale (MS is not set to it outside the zombie's own step) */
    const heard = e.heardAt != null && e.heardAt > (e.heardChk == null ? -1 : e.heardChk);
    e.heardChk = now;
    const fresh = e.knowBy === 'sight' || e.knowBy === 'smell' || heard;
    if (!e.knowBy) e.knowBy = 'know';
    if (fresh) {
      e.senseT = now;
      if (!e.noticed) {
        e.noticed = 1;
        e.noticedBy = heard ? 'hearing' : e.knowBy;
        const by = e.noticedBy;
        if (!s.noticeT || now - s.noticeT[by] > 120 || s.noticeT[by] == null) {
          s.noticeT = s.noticeT || {};
          s.noticeT[by] = now;
          radio(
            g,
            'MOTH',
            by === 'sight'
              ? 'One has seen you.'
              : by === 'hearing'
                ? 'One heard you.'
                : 'One has your scent on the wind.',
          );
        }
      } /* (version 97) how it noticed him, said once each way in two seconds, so he knows what gave him away */
    }
    if (e.noticed && now - (e.senseT | 0) > ZG.give * 60) {
      e.noticed = 0;
      e.know = null;
      e.wp = null;
      e.calmT = now;
    } /* nothing of him for ZG.give seconds: it gives up where it is (version 68) */
    e.zst = !e.noticed ? 'unaware' : now - (e.senseT | 0) < ZG.hunt * 60 ? 'hunting' : 'searching';
    const fallen = Mx.mechFallen(mech);
    if (!e.noticed && e.wander && !fallen) {
      const Wt = e.wander;
      if (e.wanderAt != null && (s.steps | 0) < e.wanderAt)
        return { ty: 'zgo', tx: x, tz: z, ex: x, ez: z }; /* waiting its turn in the column */
      if (Math.hypot(Wt[0] - x, Wt[1] - z) > 1.2) {
        let W = Wt;
        const Ry = g.M.yard,
          rd = g.M.road;
        if (rd && Ry && Math.abs(z) > Ry - 1.5 && Math.sign(z) !== Math.sign(Wt[1] - z)) {
          let lo = rd.x - rd.hw + 0.9,
            hi = rd.x + rd.hw - 0.9;
          const gz = Math.sign(z) * (Ry - 3),
            jp = s.ents.find((q) => q.t === 'jeep' && q.b != null);
          if (jp && Math.hypot(px(g, jp.b) - rd.x, pz(g, jp.b) - gz) < 6) {
            if (px(g, jp.b) > rd.x) hi = Math.min(hi, rd.x - 0.6);
            else lo = Math.max(lo, rd.x + 0.6);
          } /* the jeep standing in the road near the gap: in by the other half of the road */
          W = [Math.max(lo, Math.min(hi, x)), gz];
        } /* still at or beyond the wall: first in through the gap, along the road */ else if (
          !lineFree(g.M, x, z, Wt[0], Wt[1])
        ) {
          const wp = stepToward(g.M, x, z, Wt[0], Wt[1], 40);
          if (wp) W = [wp[0], wp[1]];
        }
        if (mech.frozen && !mech.zwA) zFreeze(g, e, false);
        return { ty: 'zgo', tx: W[0], tz: W[1], ex: Wt[0], ez: Wt[1] };
      }
      e.wander = null;
    } /* (version 106) one come in from outside, still unaware: it walks on to the spot it makes for, round what stands between, then stands there */
    if (!e.noticed) {
      if (!mech.frozen && !zStirs(mech) && (fallen || mech.state.mode !== 'FALLEN') && (fallen || !zwIdle(g, e, mech)))
        zFreeze(g, e, true);
      return fallen ? null : { ty: 'zgo', tx: x, tz: z, ex: x, ez: z };
    } /* unaware: it stands, or lies, where it is, and once at rest it is held there by rule, as at the start */
    if (mech.frozen && !mech.zwA) {
      if (!fallen) {
        let W = t;
        if (!lineFree(g.M, x, z, t[0], t[1])) {
          const wp = stepToward(g.M, x, z, t[0], t[1], 40);
          if (wp) W = [wp[0], wp[1]];
        }
        if (!G.game._noTurn) zTurnHeld(g, mech, C.fm.atan2(W[0] - x, W[1] - z));
      }
      zFreeze(g, e, false);
    } /* held and now aware: turned to its first leg while still held, then let go */
    if (fallen) return { ty: 'zrise', ex: px(g, e.b), ez: pz(g, e.b) };
    let W = t;
    if (!lineFree(g.M, x, z, t[0], t[1])) {
      const P = e.wp;
      if (
        P &&
        Math.hypot(P[0] - x, P[1] - z) > 1.5 &&
        Math.hypot(P[2] - t[0], P[3] - t[1]) < 2 &&
        lineFree(g.M, x, z, P[0], P[1])
      )
        W = [P[0], P[1]];
      else {
        const wp = stepToward(g.M, x, z, t[0], t[1], 40);
        if (wp) W = [wp[0], wp[1]];
      }
      e.wp = [W[0], W[1], t[0], t[1]];
    } else e.wp = null; /* the route round the containers and vehicles; a corner is kept until it is within 1.5 m */
    return { ty: 'zgo', tx: W[0], tz: W[1], ex: t[0], ez: t[1] };
  }
  if (Mx.mechFallen(mech)) return { ty: 'zrise', ex: px(g, e.b), ez: pz(g, e.b) };
  if (!o || !alive(o)) return null;
  return { ty: 'zgo', tx: px(g, o.b), tz: pz(g, o.b), ex: px(g, o.b), ez: pz(g, o.b) };
}
