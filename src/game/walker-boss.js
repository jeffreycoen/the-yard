// game.js, part: the Walker on the old map. The parts are joined in the order src/sources.json lists and share one scope.
function mechYawTo(g, e, tx, tz) {
  return C.fm.atan2(tx - px(g, e.b), tz - pz(g, e.b));
}
function mechLegTorn(mech) {
  for (const j of mech.joints)
    if (j.torn && j.name.indexOf('arm') < 0 && j.name.indexOf('elbow') < 0 && j.name !== 'waist') return true;
  return false;
}
// one game step of the machine: its orders, three of its own steps, then parking when it stands still
function mechTick(g) {
  const s = g.s,
    mw = s.mw;
  if (!mw) return;
  const e = s.ents[s.mechIdx],
    mech = mw.mechs[0],
    w = g.w;
  if (e.park) return;
  const a = e.act;
  if (e.st !== ST.DOWN && !Mx.mechFallen(mech)) {
    if (a && a.ty === 'mwalk') {
      // it keeps one heading and walks its line forward or backward: coldsnap's machine is steady both ways and falls in long turns
      a.t++;
      const dx = a.tx - px(g, e.b),
        dz = a.tz - pz(g, e.b),
        along = dx * C.fm.sin(e.yaw) + dz * C.fm.cos(e.yaw);
      let want = along > 0.45 ? 0.55 : along < -0.45 ? -0.55 : 0;
      if (want * mech.state.cmdT.f < 0 || (a.hold && mech.state.mode !== 'STAND')) {
        want = 0;
        a.hold = 1;
      } else a.hold = 0; // it halts before it reverses
      Mx.mechCommand(mech, { travel: want, lateral: 0, heading: e.yaw });
      if (a.t >= a.dur) e.act = null;
    } else if (a && a.ty === 'mstand') {
      Mx.mechCommand(mech, { travel: 0, lateral: 0 });
      if (++a.t >= a.dur) e.act = null;
    } else if (a && a.ty === 'mfire') {
      a.t++;
      const yaw = mechYawTo(g, e, a.tx, a.tz);
      mech.aimYaw = yaw;
      const dx = a.tx - px(g, e.b),
        dz = a.tz - pz(g, e.b);
      mech.aimRange = Math.sqrt(dx * dx + dz * dz) / MS;
      Mx.mechCommand(mech, { travel: 0, lateral: 0, heading: e.yaw }); // the legs stay put; the waist ring swings the cannon, 0.87 rad to either side
      const torso = mech.waist.b;
      let bear = yaw - C.fm.atan2(torso.R[6], torso.R[8]);
      while (bear > C.fm.PI) bear -= C.fm.TAU;
      while (bear < -C.fm.PI) bear += C.fm.TAU;
      if (bear < 0.12 && bear > -0.12 && a.shots < 1 && !s.peace) {
        if (Mx.mechFire(mw, mech)) a.shots++;
      }
      if (a.shots >= 1 || a.t > 300) {
        if (!a.end) a.end = a.t;
        if (a.t > a.end + 20) {
          e.act = null;
          mech.aimYaw = null;
        }
      }
    }
  } else e.act = null;
  e.run = (e.run | 0) + 1;
  for (let k = 0; k < MSUB; k++) {
    Mx.stepWorld(mw, (cw) => mechContacts(g, cw, mech));
    mechAfter(g, mw, mech);
    mechSync(g);
  }
  mw.events.length = 0;
  if (e.st !== ST.DOWN && mechLegTorn(mech)) {
    // a torn leg joint ends it
    e.st = ST.DOWN;
    e.act = null;
    e.plan = null;
    radio(g, 'HALDEN', 'The Walker has lost a leg. It is finished.');
    objectiveDone(g, 'hauler');
  }
  if (Mx.mechFallen(mech) && !e.downMsg && e.st !== ST.DOWN) {
    e.downMsg = 1;
    radio(g, 'HALDEN', 'The Walker is down. It will get up again. Hit it now.');
  }
  // freeze: its order has run out. Time stops for it between turns, in mid stride if need be. A machine that is tipping over is left to finish the fall.
  let v2 = 0;
  for (const b of mech.links) {
    const q = b.v.x * b.v.x + b.v.y * b.v.y + b.v.z * b.v.z;
    if (q > v2) v2 = q;
  }
  const fallen = Mx.mechFallen(mech),
    tipping = !fallen && mech.hull.R[4] < 0.9,
    late = s.res && s.res.steps > 800;
  e.still = fallen && v2 < 0.02 ? e.still + 1 : 0;
  if (late || (fallen ? e.still > 12 : !e.act && !tipping && e.run >= 45)) {
    e.park = 1;
    e.still = 0;
    e.run = 0;
  }
}
function mechWake(g) {
  const e = mechEnt(g);
  if (e && e.park) {
    e.park = 0;
    e.still = 0;
    e.run = 0;
  }
}
// something struck the machine: the nearest joint is wounded, by coldsnap's wound rule scaled to the hit
function mechStruck(g, sb, imp, x, y, z, ob) {
  {
    const oe = g.s.ents[g.w.I[sb * NI + IO.OW]];
    if (oe && oe.t === 'zdead') {
      zStruck(g, oe, sb, imp, x, y, z, ob);
      return;
    }
  }
  const mech = mechOf(g),
    e = mechEnt(g);
  if (!mech || imp < 20) return;
  mechWake(g);
  let best = null,
    bd = 1e9;
  const X = x / MS,
    Y = y / MS,
    Z = z / MS;
  for (const j of mech.joints) {
    if (j.torn) continue;
    const p = j.b.pos;
    const d = (p.x - X) * (p.x - X) + (p.y - Y) * (p.y - Y) + (p.z - Z) * (p.z - Z);
    if (d < bd) {
      bd = d;
      best = j;
    }
  }
  if (best && bd < 2.2 * 2.2) best.jHealth = Math.max(0, best.jHealth - Math.min(0.3, imp / 900));
  // and the blow itself lands on the struck link
  for (const b of mech.links)
    if (b.si === sb) {
      const dv = Math.min(1.5, (imp / MIMP) * b.invM);
      const p = b.pos;
      let nx = p.x - X,
        ny = p.y - Y,
        nz = p.z - Z;
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      b.v.x += (nx / l) * dv;
      b.v.y += (ny / l) * dv;
      b.v.z += (nz / l) * dv;
    }
}
function planMech(g, e) {
  const s = g.s,
    mech = mechOf(g);
  if (e.st === ST.DOWN) return null;
  if (Mx.mechFallen(mech)) return { ty: 'mrise', ex: px(g, e.b), ez: pz(g, e.b) };
  // does it see an operative? eye at the head, 18 m, any direction the torso can swing to
  let tgt = null,
    bd = T.mechSee * T.mechSee;
  const hb = mech.head.si,
    hx = px(g, hb),
    hy = py(g, hb),
    hz = pz(g, hb),
    out = [0, 0];
  for (const o of opsOf(g)) {
    if (!alive(o) || o.hidden >= 0) continue;
    const dx = px(g, o.b) - hx,
      dy = py(g, o.b) - hy,
      dz = pz(g, o.b) - hz,
      d2 = dx * dx + dz * dz;
    if (d2 > bd) continue;
    let br = C.fm.atan2(dx, dz) - C.fm.atan2(mech.hull.R[6], mech.hull.R[8]);
    while (br > C.fm.PI) br -= C.fm.TAU;
    while (br < -C.fm.PI) br += C.fm.TAU;
    if (br > T.mechArc || br < -T.mechArc) continue; // outside the swing of its waist it neither sees nor fires
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (g.w.raycast(hx, hy, hz, dx / d, dy / d, dz / d, d, hb, o.b, out) >= 0) continue;
    bd = d2;
    tgt = o;
  }
  if (tgt) {
    if (!e.seenOp) {
      e.seenOp = 1;
      e.st = ST.ALERT;
      radio(
        g,
        'HALDEN',
        s.peace
          ? 'The Walker has seen you. In peaceful mode it only watches.'
          : 'The Walker has seen you. Its cannon fires where you stand now. Move.',
      );
    }
    if (!s.peace)
      return {
        ty: 'mfire',
        tx: Math.round(px(g, tgt.b) * 100) / 100,
        tz: Math.round(pz(g, tgt.b) * 100) / 100,
        ex: Math.round(px(g, tgt.b) * 100) / 100,
        ez: Math.round(pz(g, tgt.b) * 100) / 100,
      };
  } else if (e.st === ST.ALERT) e.st = ST.CALM;
  const loop = g.M.spawns.haulerLoop;
  let wp = loop[e.wi];
  const al = (wp[0] - px(g, e.b)) * C.fm.sin(e.yaw) + (wp[1] - pz(g, e.b)) * C.fm.cos(e.yaw);
  if (al < 0.7 && al > -0.7 && mech.state.mode === 'STAND') {
    e.wi = e.wi ? 0 : 1;
    wp = loop[e.wi];
  }
  const ddx = wp[0] - px(g, e.b),
    ddz = wp[1] - pz(g, e.b),
    dd = Math.sqrt(ddx * ddx + ddz * ddz) || 1,
    stp = Math.min(dd, 1.5);
  return {
    ty: 'mwalk',
    tx: wp[0],
    tz: wp[1],
    ex: Math.round((px(g, e.b) + (ddx / dd) * stp) * 100) / 100,
    ez: Math.round((pz(g, e.b) + (ddz / dd) * stp) * 100) / 100,
  };
}
