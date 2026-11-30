// game.js, part: firing rounds and swinging hand weapons. The parts are joined in the order src/sources.json lists and share one scope.
// one shot from o with weapon wid: level along dx,dz with rise dy, or, when tb is a body, solved to arrive at its centre.
// Every pellet is its own object. Returns the first.
function fireRound(g, o, wid, dx, dz, dy, tb) {
  const s = g.s,
    w = g.w,
    F = w.F,
    oo = o.b * S,
    W = flyW(g, wid),
    isOp = o.t === 'op';
  if (isOp && s.yard && gunOk(g, o)) return gunFire(g, o, wid);
  let lx = 0,
    lz = 0,
    ly = 0; // the lead: where the target will be when the round gets there, from its velocity now and the round's time of flight (two passes, as coldsnap's shooters do)
  if (tb >= 0 && s.yard && isOp && g.noLead !== 1)
    for (let li = 0; li < 2; li++) {
      const hx = F[tb * S + O.PX] + lx - F[oo + O.PX],
        hz = F[tb * S + O.PZ] + lz - F[oo + O.PZ],
        tof = flightT(g, wid, Math.sqrt(hx * hx + hz * hz));
      lx = F[tb * S + O.VX] * tof;
      lz = F[tb * S + O.VZ] * tof;
      ly = F[tb * S + O.VY] * tof;
    }
  if (tb >= 0) {
    dx = F[tb * S + O.PX] + lx - F[oo + O.PX];
    dz = F[tb * S + O.PZ] + lz - F[oo + O.PZ];
    const l = Math.sqrt(dx * dx + dz * dz) || 1;
    dx /= l;
    dz /= l;
  }
  const off = 0.45 + (isOp && o.stance === STANCE.PRONE ? 0.35 : 0);
  const sx = F[oo + O.PX] + dx * off,
    sz = F[oo + O.PZ] + dz * off,
    sy = isOp ? F[oo + O.PY] + F[oo + O.HY] * 0.55 : 1.35;
  if (isOp) faceBody(w, o.b, dx, dz);
  let vy = (dy || 0) * W.v;
  if (tb >= 0) {
    const hx = F[tb * S + O.PX] + lx - sx,
      hz = F[tb * S + O.PZ] + lz - sz,
      hd = Math.sqrt(hx * hx + hz * hz) || 0.01,
      t = hd / W.v;
    vy = (F[tb * S + O.PY] + ly - sy) / t + 0.5 * C.GRAV * t;
  }
  {
    const sp = spreadOf(g, o, wid);
    if (sp > 0) {
      const ea = bell(s) * sp,
        eb = bell(s) * sp,
        nx = dx - dz * ea,
        nz = dz + dx * ea;
      dx = nx;
      dz = nz;
      vy += eb * W.v;
    }
  } // the error of this shot: sideways and up or down
  {
    const wd = windAt(g);
    if (wd && RND[wid]) {
      // the wind: the round is carried sideways by its drag against moving air. For drag of any law the drift is the crosswind times the lag (time of flight less range over muzzle speed). Rook reads it at the target's range and aims into the wind for part of it (WINDH.k times his skill); the drift itself is the air acting on the round in flight, in airStep.
      let X = 15;
      if (tb >= 0) {
        const hx = F[tb * S + O.PX] - sx,
          hz = F[tb * S + O.PZ] - sz;
        X = Math.sqrt(hx * hx + hz * hz) || 1;
      }
      const lag = flightT(g, wid, X) - X / RND[wid].v,
        cw = wd[0] * dz - wd[1] * dx,
        hold = isOp ? (WINDH.k * skillOf(o, wid)) / 100 : WINDH.k * 0.5,
        turn =
          (-cw * lag * hold) /
          X; /* aimed into the wind by what he reads; the drift itself happens in flight (airStep) */
      const nx = dx + dz * turn,
        nz = dz - dx * turn,
        l = Math.sqrt(nx * nx + nz * nz) || 1;
      dx = nx / l;
      dz = nz / l;
    }
  }
  const n = W.pel || 1;
  let first = -1;
  for (let i = 0; i < n; i++) {
    const a = n > 1 ? (i - (n - 1) / 2) * W.spread : 0,
      ux = dx - dz * a,
      uz = dz + dx * a,
      up = n > 1 && a !== 0 ? (i & 1 ? 0.5 : -0.5) * W.spread * W.v : 0;
    const rs = projSlot(g);
    const b = w.addSphere(sx, sy, sz, W.r, W.m, {
      slot: rs ? rs.b : undefined,
      kind: isOp ? K.SHOT : K.ESHOT,
      bullet: true,
      group: isOp ? 1 : o.grp,
      friction: 0.4,
      restitution: 0.1,
      linDamp: 0,
      angDamp: 3,
    });
    w.setVel(b, ux * W.v, vy + up, uz * W.v);
    const e = { t: 'proj', b, st: ST.OK, k: 'rifle', wid, by: o.id, life: 0, hit: 0, id: rs ? rs.id : s.ents.length };
    {
      const vx = ux * W.v,
        vyy = vy + up,
        vz = uz * W.v,
        l = Math.sqrt(vx * vx + vyy * vyy + vz * vz) || 1;
      e.dir = [vx / l, vyy / l, vz / l];
      e.vr = RND[wid] ? RND[wid].v : 0;
    }
    /* the way it flies, and its real speed */ if (rs) (e.re = s.steps), (s.ents[rs.id] = e);
    else s.ents.push(e);
    w.I[b * NI + IO.OW] = e.id;
    if (first < 0) first = b;
  }
  if (s.res) s.res.shooter = o.id;
  return first;
}

// SPENT ROUNDS GIVE THEIR PLACES BACK (version 84). Every round and fragment took a new place in the world's list of bodies and in the list of things, and never
// gave it back: seven grenades near the dead filled the world (2400 places) and the game stopped with an error, and every step went through thousands of spent
// entries. Now a round that has been gone for PREUSE steps hands its two places to the next round made. tick.js lists them as they go.
const PREUSE = 120;
function projSlot(g) {
  const s = g.s,
    q = s.pfree;
  if (!s.yard || !q || !q.length) return null;
  const e = s.ents[q[0]];
  if (!e || e.st !== ST.GONE || s.steps - e.goneAt < PREUSE) return null;
  q.shift();
  return e;
}
// a shot from the rifle he holds: from the muzzle, along the bore as it points this step, with the rifle's own velocity added; the round's momentum kicks the rifle back
function gunFire(g, o, wid) {
  const s = g.s,
    w = g.w,
    F = w.F,
    W = flyW(g, wid),
    m = gunMuzzle(g, o, wid),
    gb = o.gun.b * S,
    n = W.pel || 1;
  let first = -1;
  for (let i = 0; i < n; i++) {
    const a = n > 1 ? (i - (n - 1) / 2) * W.spread : 0,
      up = n > 1 && a !== 0 ? (i & 1 ? 0.5 : -0.5) * W.spread : 0;
    let ux = m[3] - m[5] * a,
      uy = m[4] + up,
      uz = m[5] + m[3] * a;
    const l = Math.hypot(ux, uy, uz);
    ux /= l;
    uy /= l;
    uz /= l;
    const rs = projSlot(g);
    const b = w.addSphere(m[0] + ux * 0.02, m[1] + uy * 0.02, m[2] + uz * 0.02, W.r, W.m, {
      slot: rs ? rs.b : undefined,
      kind: K.SHOT,
      bullet: true,
      group: 1,
      friction: 0.4,
      restitution: 0.1,
      linDamp: 0,
      angDamp: 3,
    });
    const vx = ux * W.v + F[gb + O.VX],
      vy = uy * W.v + F[gb + O.VY],
      vz = uz * W.v + F[gb + O.VZ];
    w.setVel(b, vx, vy, vz);
    const e = { t: 'proj', b, st: ST.OK, k: 'rifle', wid, by: o.id, life: 0, hit: 0, id: rs ? rs.id : s.ents.length };
    {
      const vl = Math.hypot(vx, vy, vz) || 1;
      e.dir = [vx / vl, vy / vl, vz / vl];
      e.vr = RND[wid] ? RND[wid].v : 0;
      e.p0 = [m[0], m[1], m[2]];
    }
    if (rs) (e.re = s.steps), (s.ents[rs.id] = e);
    else s.ents.push(e);
    w.I[b * NI + IO.OW] = e.id;
    w.applyImpulse(o.gun.b, -ux * W.m * W.v, -uy * W.m * W.v, -uz * W.m * W.v); // the recoil: what the round carries forward, the rifle takes back
    if (first < 0) first = b;
  }
  w.wakeIsland(o.gun.b);
  if (s.res) s.res.shooter = o.id;
  return first;
}
// a swing: its head is a real object. It starts beside the body (to the side for a pipe, above for a hatchet, straight for a
// knife) and travels to the struck part, so the push comes from the side the swing came from.
function swingLine(g, o, wid, dx, dz, tb) {
  // start and end of a swing, and the way it faces: [sx, sy, sz, tx, ty, tz, dx, dz]
  const s = g.s,
    w = g.w,
    F = w.F,
    oo = o.b * S,
    W = WPN[wid];
  const ox = F[oo + O.PX],
    oz = F[oo + O.PZ];
  let tx = ox + dx * W.reach,
    ty = 1.2,
    tz = oz + dz * W.reach;
  if (tb >= 0) {
    tx = F[tb * S + O.PX];
    ty = F[tb * S + O.PY];
    tz = F[tb * S + O.PZ];
    const hx = tx - ox,
      hz = tz - oz,
      hd = Math.sqrt(hx * hx + hz * hz) || 1;
    if (hd > W.reach + 0.35) {
      tx = ox + (hx / hd) * W.reach;
      tz = oz + (hz / hd) * W.reach;
    }
    dx = hx / hd;
    dz = hz / hd;
  }
  let sd = W.side; // a swing called on an arm or a leg comes in from that limb's side, so the body is not in its way
  if (tb >= 0 && sd) {
    const te = s.ents[w.I[tb * NI + IO.OW]];
    if (te && te.rig && te.b !== tb) {
      const lat = (tx - F[te.b * S + O.PX]) * -dz + (tz - F[te.b * S + O.PZ]) * dx;
      if (Math.abs(lat) > 0.08) sd = Math.abs(sd) * (lat > 0 ? 1 : -1);
    }
  }
  return [ox + dx * 0.3 - dz * sd * 0.7, ty + W.up, oz + dz * 0.3 + dx * sd * 0.7, tx, ty, tz, dx, dz];
}
function swing(g, o, wid, dx, dz, tb) {
  const s = g.s,
    w = g.w,
    F = w.F,
    oo = o.b * S,
    W = WPN[wid],
    isOp = o.t === 'op';
  const ox = F[oo + O.PX],
    oz = F[oo + O.PZ],
    q = swingLine(g, o, wid, dx, dz, tb),
    sx = q[0],
    sy = q[1],
    sz = q[2];
  let tx = q[3],
    ty = q[4],
    tz = q[5];
  dx = q[6];
  dz = q[7];
  if (isOp) faceBody(w, o.b, dx, dz);
  {
    const sp = spreadOf(g, o, wid);
    if (sp > 0) {
      const ea = bell(s) * sp,
        eb = bell(s) * sp;
      tx -= dz * ea;
      tz += dx * ea;
      ty += eb;
    }
  } // the error of this swing: sideways and up or down
  let ux = tx - sx,
    uy = ty - sy,
    uz = tz - sz;
  const l = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1;
  ux /= l;
  uy /= l;
  uz /= l;
  const b = w.addSphere(sx, sy, sz, 0.07, W.m, {
    kind: isOp ? K.SHOT : K.ESHOT,
    bullet: true,
    group: isOp ? 1 : o.grp,
    friction: 0.4,
    restitution: 0,
    linDamp: 0,
    angDamp: 3,
  });
  w.setVel(b, ux * W.v, uy * W.v + 0.5 * C.GRAV * (l / W.v), uz * W.v);
  const e = {
    t: 'proj',
    b,
    st: ST.OK,
    k: 'swing',
    wid,
    by: o.id,
    life: 0,
    ml: Math.ceil((l + 0.5) / (W.v * DT)),
    hit: 0,
    id: s.ents.length,
    dir: [ux, uy, uz],
  };
  s.ents.push(e);
  w.I[b * NI + IO.OW] = e.id;
  if (W.noise > 0) noise(g, ox, oz, W.noise, 'swing');
  if (s.res) s.res.shooter = o.id;
  return b;
}
