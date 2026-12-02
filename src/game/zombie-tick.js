// game.js, part: the zombie's step each moment, freezing, and its body's health readout. The parts are joined in the order src/sources.json lists and share one scope.
function zYaw(mech) {
  return C.fm.atan2(mech.hull.R[6], mech.hull.R[8]);
}
// what the readout shows: each joint's wear (version 15's wound rule), 0 to 100. Head is 0 once a hard blow has ended it.
const ZPRT = {
  21: 'Larm',
  22: 'Rarm',
  16: 'head',
  13: 'torso',
  0: 'torso',
  17: 'torso',
  18: 'torso',
  14: 'Larm',
  19: 'Larm',
  15: 'Rarm',
  20: 'Rarm',
  1: 'Lleg',
  2: 'Lleg',
  3: 'Lleg',
  4: 'Lleg',
  5: 'Lleg',
  6: 'Lleg',
  7: 'Rleg',
  8: 'Rleg',
  9: 'Rleg',
  10: 'Rleg',
  11: 'Rleg',
  12: 'Rleg',
};
function zHealthM(m, e) {
  const D = (e && e.zDam) || {},
    J0 = (n) => {
      let v = 1;
      for (const j of m.joints) if (n.indexOf(j.name) >= 0) v = Math.min(v, j.torn ? 0 : j.jHealth);
      return Math.round(v * 100);
    },
    J = (n, pt) => Math.min(J0(n), Math.round(100 * (1 - (D[pt] || 0)))),
    leg = (S) => ['hipYaw', 'hipRoll', 'hipPitch', 'knee', 'anklePitch', 'ankleRoll'].map((q) => S + q);
  return {
    head: e && e.st === ST.DOWN && e.cause === 'head' ? 0 : Math.max(5, Math.round(100 * (1 - (D.head || 0)))),
    torso: J(['waist'], 'torso'),
    Larm: J(['LarmSwing'], 'Larm'),
    Rarm: J(['RarmSwing'], 'Rarm'),
    Lleg: J(leg('L'), 'Lleg'),
    Rleg: J(leg('R'), 'Rleg'),
  };
}
const ZJOB = {};
function zWork() {} // no searches any more: kept so the page's frame loop needs no change
// one game step of it: its orders, four of its own steps, then time stops for it when its order has run out
function zTick(g) {
  // every zombie gets its orders, then their one world steps, then each takes stock (version 62)
  const s = g.s,
    zw = s.zw;
  if (!zw) return;
  const Z = zEnts(g);
  if (!Z.length || Z.every((e) => e.park)) return;
  mscale(1);
  const pt0 = PF.on ? pfNow() : 0;
  for (const e of Z) if (e.riseLeft) zRiseStep(g, e); /* (version 74) one stood up by rule settles a part at a time */
  for (const e of Z) {
    const m = zOf(g, e);
    if (
      m &&
      !m.half &&
      (e.riseLeft || (m._zwA && (m._zwA.rise || m._zwA.crawl)) || (!m.zwA && (Mx.mechFallen(m) || m._crawl)))
    )
      e.downT = s.steps | 0;
  } /* (version 99) the last step it was on the ground or getting up: it is blind until ZSEE.blind seconds after (wind-scent.js zSight). (version 172) Not the top half
       of a body torn in two: the ground is where it lives now, and it looks out from there once the fall is ZSEE.blind seconds behind it */
  for (const e of Z)
    zCut(g, e, zOf(g, e)); /* (version 169) a zombie torn in pieces: what is cut from its head goes limp */
  for (const e of Z) {
    if (e.riseLeft) continue;
    const m = zOf(g, e);
    if (m.zwA) zwStep(g, e, m);
    else zPre(g, e, m);
  } /* (version 73) a zombie in the scripted walk is posed by its cycle, not ordered */
  if (ZD.farIT) {
    const o = op(g);
    for (const e of Z) {
      const m = zOf(g, e);
      if (!o || m.frozen) continue;
      const d = Math.hypot(g.w.F[o.b * S] / MS - m.hull.pos.x, g.w.F[o.b * S + 2] / MS - m.hull.pos.z) * MS,
        far = d > (m.solveIT ? ZD.farD - 0.5 : ZD.farD);
      m.solveIT = far ? ZD.farIT : ZD.nearIT || 0;
      if (ZD.downIT && Mx.mechFallen(m)) m.solveIT = Math.min(m.solveIT || 20, ZD.downIT);
    }
  } /* (version 71) far from him its body is solved with fewer passes: cheaper, a little softer in the joints; within ZD.farD metres it gets the full 20 */
  if (PF.on) {
    PF.nPhys = PF.nNear = PF.nDown = PF.nScript = PF.nHeld = 0;
    for (const e of Z) {
      const m = zOf(g, e);
      if (!m) continue;
      if (m.frozen || e.park) PF.nHeld++;
      else if (m.zwA) PF.nScript++;
      else {
        PF.nPhys++;
        if (!m.solveIT || m.solveIT === ZD.downIT) {
          const o = op(g),
            d = o ? Math.hypot(g.w.F[o.b * S] / MS - m.hull.pos.x, g.w.F[o.b * S + 2] / MS - m.hull.pos.z) * MS : 99;
          if (d <= ZD.farD) {
            PF.nNear++;
            if (m.solveIT === ZD.downIT) PF.nDown++;
          }
        }
      }
    }
  } /* (version 163) the frame recorder's count of the dead: held still, walking by script, in full physics, and of those within ZD.farD of him, lying down */
  const all = { links: [] };
  for (const m of zw.mechs) for (const b of m.links) all.links.push(b);
  const rising = [];
  for (const e of Z)
    if (e.riseLeft) {
      const m = zOf(g, e);
      rising.push([m, m.frozen, m.links.map((b) => [b.frozen, b.v.x, b.v.y, b.v.z, b.w.x, b.w.y, b.w.z])]);
      m.frozen = 1;
      for (const b of m.links) b.frozen = 1;
    } /* still settling: held where it is while the others take their steps */
  let pt1 = PF.on ? pfNow() : 0;
  if (PF.on) PF.zThink += pt1 - pt0;
  for (let k = 0; k < MSUB; k++) {
    Mx.stepWorld(zw, (cw) => mechContacts(g, cw, all));
    if (PF.on) {
      const t2 = pfNow();
      PF.zPhys += t2 - pt1;
      pt1 = t2;
    }
    mechAfter(
      g,
      zw,
      zw.mechs[0],
    ); /* (version 130) always: it hands every body the dead touched its new speed. Before, it ran only while the first of them was not held still, so once that one lay dead and frozen, walls, crates and loads went through the rest in the yard's world while the dead's world stopped them again at every one of its steps */
    for (let i = 1; i < zw.mechs.length; i++)
      if (zw.mechs[i].zd && s.yard && !zw.mechs[i].frozen) zHold(g, zw, zw.mechs[i]);
    zTouch(g, zw);
    zwTouch(g, zw);
    trapTouch(g, zw, (zw.dt * MS) / MRS);
    wallTouch(g, zw);
    rigTouch(g, zw, (zw.dt * MS) / MRS); /* a load let go from a rig (rigs.js) */
    for (const m of zw.mechs) if (!m.zfar) mechSync(g, m); /* (version 187) the dead held in other places of the town have not moved */
    if (PF.on) {
      const t2 = pfNow();
      PF.zTouch += t2 - pt1;
      pt1 = t2;
    }
  }
  for (const [m, f, L] of rising) {
    m.frozen = f;
    m.links.forEach((b, i) => {
      b.frozen = L[i][0];
      b.v.x = L[i][1];
      b.v.y = L[i][2];
      b.v.z = L[i][3];
      b.w.x = L[i][4];
      b.w.y = L[i][5];
      b.w.z = L[i][6];
    });
  }
  zw.events.length = 0;
  for (const e of Z) if (!e.riseLeft) zPost(g, e, zOf(g, e));
  for (const e of Z) if (!e.riseLeft) zwCheck(g, e, zOf(g, e));
  for (const e of Z) if (!e.riseLeft) zDeadRest(g, e, zOf(g, e));
  mscale(0);
  if (PF.on) PF.zThink += pfNow() - pt1;
}
// (version 169) A ZOMBIE IN PIECES (Jeff: "part of this is the zombie bodies becoming dismembered and bouncing all around"; "should dismembered parts become
// their own entities?"). A joint torn through or a weld broken can cut its body in two. The part still joined to the head keeps its muscles; every joint in a
// part cut from the head goes limp, so a loose leg or arm falls and lies as meat. The six steadying rockets sit on its chest and steady the walk: once the chest
// is cut from the legs or from the head nothing aims them, and they go off. Before, a body torn through at the waist by a grenade went on walking on its legs
// with no head, and its rockets went on firing on the loose chest, throwing chest, head and arms about 4 to 7 m from the legs for as long as it lived.
// A body whose legs (its middle) are cut from its head is down: nothing of it can carry it toward him for now.
function zCut(g, e, m) {
  if (!m || !m.links[16]) return;
  const zw = g.s.zw;
  if (!m._cutW) {
    const own = new Set(m.links);
    m._cutW = zw.welds.filter((w) => own.has(w.a) && own.has(w.b));
  }
  let sig = 0;
  for (const j of m.joints) if (j.torn) sig++;
  for (const w of m._cutW) if (w.broken) sig += 1000;
  if (sig === (m._cutSig | 0)) return;
  m._cutSig = sig;
  const adj = new Map(),
    tie = (a, b) => {
      if (!adj.has(a)) adj.set(a, []);
      if (!adj.has(b)) adj.set(b, []);
      adj.get(a).push(b);
      adj.get(b).push(a);
    };
  for (const j of m.joints) if (!j.torn) tie(j.a, j.b);
  for (const w of m._cutW) if (!w.broken) tie(w.a, w.b);
  const reach = (b0) => {
      const R = new Set([b0]),
        q = [b0];
      while (q.length) for (const n of adj.get(q.pop()) || []) if (!R.has(n)) R.add(n), q.push(n);
      return R;
    },
    on = reach(m.links[16]);
  m.headSide = on;
  if (m._zwA && (!on.has(m.hull) || !on.has(m.links[13])))
    zwOff(g, e, m, 'cut'); /* (version 172) torn in two: no walk or crawl cycle poses it, its physics body takes over */
  m.chestSide = reach(
    m.links[13],
  ); /* the parts still joined to its chest, where its pockets are: the page outlines these, not a limb lying metres off */
  for (const j of m.joints)
    if (!on.has(j.a) || !on.has(j.b)) {
      j.dead = 1;
      j.hP = 0;
      j.hN = 0;
    }
  const chest = m.waist ? m.waist.b : null;
  if (!on.has(m.hull) || (chest && !on.has(chest))) {
    m.thrustersOn = false;
    for (const th of m.thrusters || []) th.cmd = th.cur = 0;
  }
  if (!on.has(m.hull) && e.st !== ST.DOWN) {
    const J = (n) => m.joints.find((j) => j.name === n),
      arm = (S) => {
        const a = J(S + 'armAb'),
          b = J(S + 'armSwing');
        return a && b && !a.torn && !b.torn && on.has(b.b);
      };
    /* (version 172) the half with its head, its chest and an arm still joined crawls toward him on that arm (zombie-crawl.js), its legs left behind; it
       never tries to stand. With no arm left on the head's side, nothing of it can carry it, and it is down */
    if (on.has(m.links[13]) && (arm('L') || arm('R'))) {
      m.half = 1;
      e.noRise = e.noRise || 'cut';
    } else {
      e.st = ST.DOWN;
      e.act = null;
      e.plan = null;
      e.cause = 'cut';
    }
  }
}
// FROZEN (version 65): a zombie that has not yet seen, heard or smelt him is held by rule where it stands: its body is not stepped, its joints not solved,
// its controller not run. Its links stay solid, so rounds, blows and bodies still meet it. It wakes into full physics when its senses pick him up,
// when it is struck, or when something moving touches it (Rook, another zombie, a thrown or falling thing).
function zFreeze(g, e, on) {
  const m = zOf(g, e);
  if (!m || m.zwA)
    return; /* in the scripted walk: the walk holds it, and only a hit, a touch or coming near him lets it go */
  if (!on && m.frozen && zwCan(g, e, m, 1)) {
    zwOn(g, e, m);
    return;
  } /* held and now aware, standing: it walks off in the cycle */
  if (!!m.frozen === !!on) return;
  m.frozen = on ? 1 : 0;
  for (const b of m.links) {
    b.frozen = on ? 1 : 0;
    b._zm = m;
    {
      b.v.x = b.v.y = b.v.z = 0;
      b.w.x = b.w.y = b.w.z = 0;
    }
  }
}
// a held zombie turned on the spot by rule to face its first leg (version 65): every part of it turned together about its middle, as it stands
function zTurnHeld(g, m, want) {
  let d = want - zYaw(m);
  while (d > C.fm.PI) d -= C.fm.TAU;
  while (d < -C.fm.PI) d += C.fm.TAU;
  if (Math.abs(d) < 0.03) return;
  const c = C.fm.cos(d),
    sn = C.fm.sin(d),
    cw = C.fm.cos(d / 2),
    sy = C.fm.sin(d / 2),
    hx = m.hull.pos.x,
    hz = m.hull.pos.z,
    rp = (P) => {
      const rx = P.x - hx,
        rz = P.z - hz;
      P.x = hx + rx * c + rz * sn;
      P.z = hz - rx * sn + rz * c;
    };
  for (const b of m.links) {
    rp(b.pos);
    const q = b.q,
      x = q.x,
      y = q.y,
      z = q.z,
      w = q.w;
    q.x = cw * x + sy * z;
    q.y = cw * y + sy * w;
    q.z = cw * z - sy * x;
    q.w = cw * w - sy * y;
    zqR(q, b.R);
  }
  const st = m.state;
  st.heading += d;
  st.headingT += d;
  if (st.pelvis) rp(st.pelvis);
  for (const k of ['L', 'R'])
    if (st.prints && st.prints[k]) {
      rp(st.prints[k]);
      st.prints[k].yaw += d;
    }
  st.stopPlan = null;
  mechSync(g, m);
}
function zqR(q, R) {
  const x = q.x,
    y = q.y,
    z = q.z,
    w = q.w,
    x2 = x + x,
    y2 = y + y,
    z2 = z + z,
    xx = x * x2,
    xy = x * y2,
    xz = x * z2,
    yy = y * y2,
    yz = y * z2,
    zz = z * z2,
    wx = w * x2,
    wy = w * y2,
    wz = w * z2;
  R[0] = 1 - (yy + zz);
  R[1] = xy + wz;
  R[2] = xz - wy;
  R[3] = xy - wz;
  R[4] = 1 - (xx + zz);
  R[5] = yz + wx;
  R[6] = xz + wy;
  R[7] = yz - wx;
  R[8] = 1 - (xx + yy);
} /* the machine's own quaternion to matrix, column by column */
const ZG = { hunt: 2, give: 25 }; // seconds: 'hunting' while it has sensed him within the last 2 s; it gives up after 25 s with no sight, sound or smell of him (both my guesses)
// (version 77) a dead body, once every part of it has lain still for a second, is held where it lies, as an unaware one is: solid to rounds and
// bodies but not stepped or solved, so it costs nothing. A hit or a touch lets it go into full physics again, and it is held again once still.
function zDeadRest(g, e, m) {
  if (e.st !== ST.DOWN || !m || m.zwA) return;
  if (!e.deadOff) {
    e.deadOff = 1;
    const cr = zCr(m);
    for (const j of m.joints) {
      j.dead = 1;
      j.hP = 0;
      j.hN = 0;
    }
    if (cr) for (const j of cr.joints) j.dead = 1;
    m.thrustersOn = false;
    for (const th of m.thrusters || []) th.cmd = th.cur = 0;
  } /* dead: every muscle and every jet off for good, so nothing of its own moves it */
  if (m.frozen) {
    e.deadStill = 0;
    e.deadT = 0;
    return;
  }
  e.deadT = (e.deadT | 0) + 1;
  let v2 = 0;
  for (const b of m.links)
    v2 = Math.max(v2, b.v.x * b.v.x + b.v.y * b.v.y + b.v.z * b.v.z, b.w.x * b.w.x + b.w.y * b.w.y + b.w.z * b.w.z);
  e.deadStill = v2 / 4 < ZDR.v * ZDR.v ? (e.deadStill | 0) + 1 : 0;
  let vt = 0;
  for (const b of m.links)
    if (b === m.hull || b.nm === 'pelvis' || b.nm === 'chest' || b.nm === 'head')
      vt = Math.max(vt, b.v.x * b.v.x + b.v.y * b.v.y + b.v.z * b.v.z, b.w.x * b.w.x + b.w.y * b.w.y + b.w.z * b.w.z);
  /* (version 92) a body with limbs torn off never came to rest: a loose foot caught between the ground and the body's other leg, or a loose shank, kept being
     squeezed out and thrown about by the contact solver, faster and faster (a shank turning at 29 rad/s 5 s after death). That is the solver's fault, not anything
     real. So once ZDR.late steps have passed the trunk alone is asked (pelvis, chest, head), and at ZDR.max steps it is held unless the trunk is still being thrown. */
  if (
    e.deadStill >= ZDR.n ||
    (e.deadT >= ZDR.late && (v2 / 4 < ZDR.lateV * ZDR.lateV || vt / 4 < ZDR.v * ZDR.v)) ||
    (e.deadT >= ZDR.max && vt / 4 < ZDR.maxV * ZDR.maxV)
  )
    zFreeze(g, e, true);
}
/* (version 86) at rest sooner. Measured in play, a body fell in about a second and a half and then crept for seconds more, a thigh or a forearm turning at 0.2 rad/s
   against its dead joints, so most bodies ran the whole five seconds, and again for five each time a passing foot brushed one. Now: every part under ZDR.v (m/s, or
   rad/s) for ZDR.n steps, or under ZDR.lateV once ZDR.late steps have passed. The four numbers are mine. */
const ZDR = { v: 0.4, n: 20, late: 150, lateV: 0.8, max: 300, maxV: 2 };
function zStirs(m) {
  const v = m.hull.v;
  return (v.x * v.x + v.y * v.y + v.z * v.z) / 4 > 0.04;
} // its middle moving faster than 0.2 m/s (solver speeds are twice real ones); standing, its balance keeps the limbs stirring a little, so the middle is what is asked
function zAlert(g, e, why) {
  e.senseT = g.s.steps | 0;
  e.zst = 'hunting';
  if (!e.noticed) {
    e.noticed = 1;
    e.noticedBy = why;
  }
  zFreeze(g, e, false);
}
function zTouch(g, zw) {
  if (!zw.mechs.some((m) => m.frozen)) return;
  for (const c of zw.contacts) {
    for (const [p, q] of [
      [c.a, c.b],
      [c.b, c.a],
    ]) {
      if (!p || !p.frozen || !q) continue;
      const m = p._zm;
      if (m._zwA && m._zwA.scene && q.ext != null && m._zwA.scene.own.includes(q.ext))
        continue; /* (version 175) what its scene has its hands on (the doors it paws at, the counter) settling against it */
      const mover = q._zm
        ? q._zm !== m && !q._zm.frozen
        : q.kind === 'prop' && q.dyn && q.v.x * q.v.x + q.v.y * q.v.y + q.v.z * q.v.z > 0.01;
      if (mover) {
        const e = g.s.ents[m.eid];
        if (e) zAlert(g, e, 'touch');
      }
    }
  }
}
function zPre(g, e, mech) {
  const s = g.s,
    zw = s.zw;
  const a = e.act,
    fallen =
      Mx.mechFallen(mech) || !!mech.half; /* (version 172) the top half of a body torn in two is always on the ground */
  if (a) a.t++;
  zLegGain(mech);
  if (e.st !== ST.DOWN && !fallen) {
    if (e.settle > 0) {
      e.settle--;
      Mx.mechCommand(mech, { travel: 0, lateral: 0 });
    } else if (s.yard && zLunge(g, e, mech)) {
      /* lunging: the leap owns the body */
    } else if (a && a.ty === 'zgo') {
      const hx = mech.hull.pos.x * MS,
        hz = mech.hull.pos.z * MS,
        dx = a.tx - hx,
        dz = a.tz - hz,
        d = Math.sqrt(dx * dx + dz * dz),
        want = C.fm.atan2(dx, dz);
      let err = want - zYaw(mech);
      while (err > C.fm.PI) err -= C.fm.TAU;
      while (err < -C.fm.PI) err += C.fm.TAU;
      const standing = mech.state.mode === 'STAND',
        over = a.until == null && a.t >= a.dur; // with time running (until set) its order runs on until time stops
      if (
        over ||
        d < (a.corner ? ZCORNER : s.yard && ZW.on && ZW.stand ? Math.max(ZD.reach, ZW.stopD + ZW.standD) : ZD.reach)
      ) {
        // (version 82) in the yard its physics body does not walk the last steps to him: the cycle brings it within ZW.stopD and there it stands, bows and reaches. The physics walk fell within 1 to 7 s of every handover.
        Mx.mechCommand(mech, { travel: 0, lateral: 0 });
        if (mech.state.aboutFace && mech.state.afLive) zEndPivot(mech);
      } // there, or out of time: it stops
      else if (ZD.feed)
        zFeed(zw, mech, e, dx / (d || 1), dz / (d || 1), err); // steered the way coldsnap's own game steers its machine from a stick
      else if (Math.abs(err) > ZD.turnTol) {
        if (standing) Mx.mechCommand(mech, { travel: 0, lateral: 0, heading: want });
        else Mx.mechCommand(mech, { travel: 0, lateral: 0 });
      } // far off its line: it halts, then turns on the spot
      else Mx.mechCommand(mech, { travel: ZD.pace, lateral: 0, heading: want }); // on its line: it walks, steering a little as it goes
      if (a.until == null && a.t >= a.dur + ZD.halt) e.act = null;
    } else {
      Mx.mechCommand(mech, { travel: 0, lateral: 0 });
      if (a && a.until == null) e.act = null;
    }
  } else if (a && a.until == null) e.act = null;
  if (fallen && e.st !== ST.DOWN && s.yard && !ZD.noCrawl) zCrawl(g, e, mech);
  else if (mech._crawl) zCrawlEnd(mech);
  if (e.noRise && mech.state) {
    mech.state._downT2 = 0;
    if (mech.right) {
      mech.right = null;
      for (const th of mech.thrusters) th.cmd = 0;
    }
  } /* too hurt to stand: its jets do not right it */
  if (s.yard && e.st !== ST.DOWN) {
    zReach(g, e, mech);
    zLean(g, e, mech);
  }
  if (e.st === ST.DOWN && mech.hold) mech.hold = {}; /* ended, its hands let go */
  e.run = (e.run | 0) + 1;
  if (mech.elbows && !mech._crawl)
    for (const sd in mech.elbows)
      mech.elbows[sd].target =
        ZD.elbowT; /* its elbows held a little bent, forearms forward: a held pose, not a played motion */
}
function zPost(g, e, mech) {
  const s = g.s,
    zw = s.zw;
  {
    let q = 0;
    for (const th of mech.thrusters) q += th.cur;
    e.thrSum = (e.thrSum || 0) + q;
    e.thrN = (e.thrN | 0) + 1;
    if (q > (e.thrPeak || 0)) e.thrPeak = q;
  } // how hard its rockets work, for the record
  if (Mx.mechFallen(mech) && !e.downMsg && e.st !== ST.DOWN) {
    e.downMsg = 1;
    e.falls = (e.falls | 0) + 1;
  }
  {
    let n = 0;
    for (const j of mech.joints) if (j.torn) n++;
    if (n !== (e.tornN | 0)) zAfter(g, e, mech, zCr(mech));
  } // a joint torn under load: its limb is a loose body now
  let v2 = 0;
  for (const b of mech.links) {
    const q = b.v.x * b.v.x + b.v.y * b.v.y + b.v.z * b.v.z;
    if (q > v2) v2 = q;
  }
  const fl = Mx.mechFallen(mech),
    tipping = !fl && mech.hull.R[4] < 0.9,
    late = s.res && s.res.steps > 800,
    live = e.act && e.act.until != null;
  e.still = (fl || e.st === ST.DOWN) && v2 < 0.02 ? e.still + 1 : 0;
  if (
    late ||
    (live ? e.act.t >= e.act.until : fl || e.st === ST.DOWN ? e.still > 12 : !e.act && !tipping && e.run >= 45)
  ) {
    e.park = 1;
    e.still = 0;
    e.run = 0;
  }
}
function zWake(g) {
  if (g.s.still) return;
  for (const e of zEnts(g))
    if (e.park) {
      e.park = 0;
      e.still = 0;
      e.run = 0;
    }
}
