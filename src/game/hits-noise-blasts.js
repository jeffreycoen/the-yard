// game.js, part: hits on bodies, killing, noise, grenades and objectives. The parts are joined in the order src/sources.json lists and share one scope.
// =============================== DAMAGE, NOISE, BLAST =================================
function entOfBody(g, b) {
  const k = g.w.I[b * NI + IO.OW];
  return k >= 0 ? g.s.ents[k] : null;
}
function hitEntity(g, b, imp, src, cause) {
  const e = entOfBody(g, b);
  if (!e || !alive(e)) return;
  const w = g.w,
    kind = w.I[b * NI + IO.KD];
  if (e.t === 'box') {
    const o = wearer(g, e.id) || op(g);
    if (o.hidden === e.id && imp >= T.boxPop) {
      popBox(g, e);
      radio(g, 'HALDEN', 'The box is gone (' + cause + '). You are in the open.');
      hitEntity(g, o.b, imp, src, cause);
    }
    return;
  }
  let eff = imp;
  if (kind === K.PLATE) eff = imp * T.plateShare;
  const role = e.rig && kind !== K.PLATE ? e.rig.p.indexOf(b) : -1;
  if (role >= 0 && e.limp[role] === 2) return; // a limb already torn off is only debris
  const se = src >= 0 ? entOfBody(g, src) : null,
    W = se && se.t === 'proj' && se.wid ? WPN[se.wid] : null;
  if (W) {
    cause = W.n.toLowerCase();
    if (e.rig && (e.t === 'dead' || isG(e))) {
      weaponHit(g, e, kind === K.PLATE ? -1 : role, eff, eff * W.edge, se, cause);
      return;
    }
    if (e.t === 'op') {
      if (imp >= 3) hurtOp(g, e, W.dmg, cause);
      return;
    }
  }
  if (W) {
    eff = imp = imp * W.edge;
  }
  if (e.t === 'guard' || e.t === 'heavy') {
    const kill = e.t === 'heavy' ? T.heavyKill : T.guardKill;
    if (role === 0) {
      if (eff >= T.headKill) {
        if (eff >= T.limbTear * 2) tearLimb(g, e, 0, cause);
        else killEnt(g, e, cause);
      } else if (eff >= T.guardStun) stunEnt(g, e, cause, src);
    } else if (role > 0) {
      if (eff >= T.limbTear) tearLimb(g, e, role, cause);
      else if (eff >= T.guardStun) {
        if (cause === 'dart') limbHurt(g, e, role);
        else stunEnt(g, e, cause, src);
      }
    } else if (eff >= kill) killEnt(g, e, cause);
    else if (eff >= T.guardStun && kind !== K.HPLATE) stunEnt(g, e, cause, src);
  } else if (e.t === 'dead') {
    if (role === 0) {
      if (eff >= T.headKill) tearLimb(g, e, 0, cause);
    } else if (role > 0) {
      if (eff >= T.limbTear) tearLimb(g, e, role, cause);
    } else if (eff >= T.deadKill) killEnt(g, e, cause);
  } else if (e.t === 'op' && !g.s.yard) {
    /* in the yard Rook is not hurt by a bump: how a body striking him hurts him is not built yet */
    // three hit points: a rifle round takes one, a heavy round two, anything crushing takes all
    if (eff >= T.opStun && g.s.steps - (e.hurtAt | 0) > 30) {
      const dmg = eff >= T.opCrush ? 3 : eff >= T.opHard ? 2 : 1;
      e.hp -= dmg;
      e.hurtAt = g.s.steps;
      g.s.hits = (g.s.hits | 0) + 1;
      if (e.hp <= 0) {
        e.hp = 0;
        killEnt(g, e, cause);
      } else {
        radio(g, 'HALDEN', 'You are hit (' + cause + '). ' + e.hp + ' of 3 left. Get out of the line.');
        if (dmg >= 2) e.stun = 1;
      }
    }
  } else if (e.t === 'prisoner') {
    if (eff >= T.prisKill) killEnt(g, e, cause);
  } else if (e.t === 'drum') {
    if (imp >= T.drumTrig && e.fuse < 0) e.fuse = 4;
  } else if (e.t === 'hauler') {
    // only the room hurts the machine: impacts from props, the container, drums, falling
    const sk = src >= 0 ? w.I[src * NI + IO.KD] : 0;
    const room =
      sk === K.CONT ||
      sk === K.CRATE ||
      sk === K.HOLLOW ||
      sk === K.DRUM ||
      sk === K.MAST ||
      cause === 'blast-drum' ||
      cause === 'fall';
    if (room && kind === K.HAULER && e.plates.every((p) => !w.jointedTo(e.b, p)) && imp >= T.haulerCore)
      killEnt(g, e, cause);
  }
}
function stunEnt(g, e, cause, src) {
  const s = g.s,
    w = g.w;
  if (e.st === ST.STUN) {
    e.stun = 3;
    return;
  }
  e.st = ST.STUN;
  e.stun = 3;
  e.plan = null;
  s.stuns++;
  rigLimp(w, e, true);
  // the body falls however the blow sent it. Only a choke, which strikes nothing, gets a small push from the one letting it down.
  if (cause === 'choke' && src >= 0) {
    let dx = px(g, e.b) - px(g, src),
      dz = pz(g, e.b) - pz(g, src);
    const l = Math.sqrt(dx * dx + dz * dz) || 1;
    w.applyImpulse(e.b, (dx / l) * 25, 0, (dz / l) * 25);
  } else if (s.old) {
    let dx = 0,
      dz = 1;
    if (src >= 0) {
      dx = px(g, e.b) - px(g, src);
      dz = pz(g, e.b) - pz(g, src);
      const l = Math.sqrt(dx * dx + dz * dz) || 1;
      dx /= l;
      dz /= l;
    }
    const o = e.b * S;
    w.F[o + O.WX] += dz * 2.2;
    w.F[o + O.WZ] -= dx * 2.2;
  }
  w.wakeIsland(e.b);
}
function killEnt(g, e, cause) {
  const s = g.s,
    w = g.w;
  if (!alive(e)) return;
  if (e.t === 'op' && G.game && G.game._noDie) return; // measurement harnesses only: he cannot be killed, so a crowd on him can be timed
  const prev = e.st;
  e.st = ST.DOWN;
  e.plan = null;
  e.cause = cause;
  if (e.t === 'guard' || e.t === 'heavy' || e.t === 'dead') {
    s.kills++;
  }
  if (e.t === 'guard' || e.t === 'heavy') {
    for (let j = 0; j < w.nj; j++)
      if (w.JI[j * C.JNI + C.JALIVE] && e.plates.indexOf(w.JI[j * C.JNI + C.JB]) >= 0) w.cutJoint(j);
  }
  if ((e.b >= 0 && e.t !== 'op') || (e.t === 'op' && e.hidden < 0)) {
    rigLimp(w, e, true);
    w.wakeIsland(e.b);
  }
  if (e.t === 'op') {
    const slot = s.ops.indexOf(e.id),
      nm = e.name || 'Moth',
      other = opsOf(g).find((x) => x !== e && alive(x));
    if (s.reserve > 0) {
      s.reserve--;
      radio(g, 'HALDEN', nm + ' is down. Sending in a recruit from the landing zone.');
      const l = g.M.lz[0];
      const n = spawnOp(g, l[0] + 1, l[1] + 1);
      n.cls = e.cls;
      n.name = nm;
      s.ops[slot] = n.id;
      if (slot === s.sel) s.opIdx = n.id;
      e.t = 'opdead';
    } else if (other) {
      radio(
        g,
        'HALDEN',
        nm + (cause === 'turned' ? ' has turned. ' : ' is down (' + cause + '). ') + other.name + ' carries on alone.',
      );
      s.aps[slot] = 0;
      if (slot === s.sel) {
        s.ap = 0;
        selectOp(g, s.ops.indexOf(other.id));
      }
    } else {
      s.over = { win: false, reason: cause === 'turned' ? nm + ' turned.' : nm + ' was killed (' + cause + ').' };
    }
  }
  if (e.t === 'prisoner' && s.objectives.varga === 0) {
    radio(g, 'HALDEN', 'Varga is dead.');
    s.objectives.varga = -1;
  }
  if (e.t === 'hauler') {
    radio(g, 'HALDEN', 'The Hauler is scrap. Good work.');
    objectiveDone(g, 'hauler');
  }
}
function noise(g, x, z, r, why) {
  const s = g.s;
  if (r < 1.2) return;
  if (s.noise.length < 64)
    s.noise.push([
      Math.round(x * 100) / 100,
      Math.round(z * 100) / 100,
      Math.round(r * 100) / 100,
      s.res ? s.res.steps : 0,
    ]);
  for (const e of s.ents) {
    if (!canAct(e) && e.st !== ST.DORMANT) continue;
    const dx = px(g, e.b) - x,
      dz = pz(g, e.b) - z,
      d2 = dx * dx + dz * dz;
    if (e.t === 'zdead') {
      if (s.yard && d2 < r * r * 1.96) {
        e.know = [x, z];
        const o = op(g);
        if (why !== 'impact' || (o && Math.hypot(px(g, o.b) - x, pz(g, o.b) - z) < 3)) {
          e.heardHim = 1;
          e.heardAt = (s.steps | 0) + 1;
        }
      }
      continue;
    } /* heardHim: a sound he made (version 65); a crash elsewhere turns its head but does not wake it */ // the yard's zombie turns to what it hears
    if (e.t === 'guard' || e.t === 'heavy') {
      if (d2 > r * r) continue;
      if (e.st === ST.CALM || e.st === ST.SUSP) {
        if (r >= 20 && d2 < r * 0.6 * (r * 0.6)) {
          e.st = ST.SEARCH;
          e.lk = [x, z];
          e.lost = 0;
        } else {
          e.st = ST.SUSP;
          e.inv = [x, z];
          e.susT = 3;
          e.sus = Math.max(e.sus, 40);
        }
      } else if (e.st === ST.SEARCH) {
        e.lk = [x, z];
        e.lost = 0;
      }
    } else if (e.t === 'dead') {
      const rr = r * 1.4;
      if (d2 > rr * rr) continue;
      if (e.st === ST.DORMANT) {
        e.st = ST.HUNT;
        if (!s.deadAwake) {
          s.deadAwake = 1;
          radio(g, 'HALDEN', 'The cold store is open. More of them are coming out.');
        }
      }
      if (!e.goal || d2 < (e.goal[0] - px(g, e.b)) ** 2 + (e.goal[1] - pz(g, e.b)) ** 2) e.goal = [x, z];
    }
  }
}
// A HAND GRENADE (the yard). Thrown at the speed its 45-degree arc needs (his arm is not simulated), off by his Throwing skill; it bounces and rolls as a real
// 0.4 kg ball and goes off GREN.fuse steps after it leaves his hand. Two things then happen, both physical: GREN.n fragments fly out in every direction as real rounds,
// each worked out through flesh and bone like any other round; and the blast wave pushes on everything near by its specific impulse (pascal seconds) times the area it
// shows, falling off with distance. The charge, fragment count, impulse at 1 m and its fall-off are my numbers, not measured (a real grenade throws far more fragments).
const GREN = { crr: 0.3, fuse: 225, arm: 78, n: 1200, i1: 60, fall: 1.6, far: 8, err: 0.08, reach: 20, cap: 300 };
// (version 78) GREN.n 1200 fragments (was 300; my number). Only the fragments whose straight line passes near a moving body within GREN.reach m (a zombie's part,
// Rook, a loose prop) are made as real rounds and flown; the rest would only strike the ground or a wall, where nothing is drawn for them, so they are counted
// and dropped. At most GREN.cap are made per blast, so the blast frame costs what 300 did.
// where a line from (x, y, z) along (ux, uy, uz) first meets a zombie's part (its box, 2 cm larger all round for the step it moves while the fragment flies), in
// metres along the line; 1e9 if it does not. The part is in the yard's machine scale (0.25), its turn matrix column by column.
function fragBox(lb, x, y, z, ux, uy, uz) {
  const R = lb.R,
    cx = x - lb.pos.x * 0.25,
    cy = y - lb.pos.y * 0.25,
    cz = z - lb.pos.z * 0.25,
    H = [lb.hx * 0.25 + 0.02, lb.hy * 0.25 + 0.02, lb.hz * 0.25 + 0.02];
  let t0 = 0,
    t1 = 1e9;
  for (let k = 0; k < 3; k++) {
    const o = cx * R[3 * k] + cy * R[3 * k + 1] + cz * R[3 * k + 2],
      d = ux * R[3 * k] + uy * R[3 * k + 1] + uz * R[3 * k + 2];
    if (Math.abs(d) < 1e-9) {
      if (Math.abs(o) > H[k]) return 1e9;
      continue;
    }
    let a = (-H[k] - o) / d,
      b = (H[k] - o) / d;
    if (a > b) [a, b] = [b, a];
    if (a > t0) t0 = a;
    if (b < t1) t1 = b;
    if (t0 > t1) return 1e9;
  }
  return t0;
}
// big: left out for a grenade. For a bare charge it is how many times a grenade's filling it holds: no fragments fly, and everything the burst does by distance
// (its push, its pressure, how far it reaches) is the grenade's at that distance divided by the cube root of big, the push then multiplied by that root.
function grenBlast(g, x, y, z, by, big) {
  const cb = big ? Math.cbrt(big) : 1,
    far = GREN.far * cb,
    tnt0 = BW.tnt;
  const s = g.s,
    w = g.w,
    F = w.F,
    I = w.I;
  s.blasts = (s.blasts || 0) + 1;
  if (!s.fx) s.fx = [];
  if (s.fx.length < 16) s.fx.push([Math.round(x * 100) / 100, Math.round(z * 100) / 100, 3]);
  const rng = new RNG(s.rngFx);
  s.rngFx = (rng.u32() ^ 0x6a09) >>> 0;
  const R = RND.frag;
  const near = [],
    what = [];
  for (let b = 0; b < w.n; b++) {
    const fl = I[b * NI + IO.FL];
    if (!(fl & FL.F_ACTIVE) || fl & FL.F_STATIC || I[b * NI + IO.KD] === K.SHOT) continue;
    const o = b * S,
      cx = F[o + O.PX] - x,
      cy = F[o + O.PY] - y,
      cz = F[o + O.PZ] - z,
      rr = 1.2 * Math.hypot(F[o + O.HX], F[o + O.HY], F[o + O.HZ]) + 0.05;
    if (cx * cx + cy * cy + cz * cz < (GREN.reach + rr) ** 2) (near.push(cx, cy, cz, rr), what.push(b));
  }
  for (const zm of s.zw ? s.zw.mechs : [])
    for (const lb of zm.links) {
      const cx = lb.pos.x * 0.25 - x,
        cy = lb.pos.y * 0.25 - y,
        cz = lb.pos.z * 0.25 - z,
        rr = 1.2 * 0.25 * Math.hypot(lb.hx, lb.hy, lb.hz) + 0.05;
      if (cx * cx + cy * cy + cz * cz < (GREN.reach + rr) ** 2) (near.push(cx, cy, cz, rr), what.push(lb));
    } /* what a fragment could strike: every moving body near enough, and every part of every zombie (0.25: the yard's machine scale), first as a sphere round it */
  /* (version 85) every fragment's line is drawn first, with how far along it the nearest thing it could strike lies; then the GREN.cap nearest are made. Before, the
     first GREN.cap in the order drawn were made, so with twelve zombies in the yard the fragments bound for far ones used up the places and a zombie 1 m from the burst
     got 21 of the 80 or so on their way to it.
     (version 92) and a line counts only if it meets the thing itself, not the sphere round it. A burst inside the sphere round something big (a car, the wall, a
     container, whose spheres reach metres past them) had every line "bound" for that thing a few centimetres out, those filled the GREN.cap places, and a zombie 2 m
     from the burst got 4 fragments of the 14 on their way to it, or none. */
  const rays = [];
  /* (version 153) a rope that still holds a load is something a fragment can strike too. Ropes are not bodies, so no line was ever bound for one and no fragment was
     flown at one: a grenade going off beside the log pile's rope could not cut it. A line that passes within the fragment's and the rope's half widths of a held
     rope is flown now, ahead of those bound for things; what it does to the rope is rigRounds' (rigs.js), as for any round. */
  const ropes = [];
  if (s.rigs && !big)
    for (const e of rigList(g)) if (e.st === ST.OK && Math.hypot(e.P[0] - x, e.P[2] - z) < GREN.reach) for (const sg of rigRope(g, e)) ropes.push(sg);
  const ropeR = RND.frag.d / 2 + RIGC.rope.d / 2;
  for (let i = 0; i < (big ? 0 : GREN.n); i++) {
    const u = 2 * rng.f() - 1,
      a = 2 * Math.PI * rng.f(),
      r = Math.sqrt(1 - u * u),
      ux = r * Math.cos(a),
      uy = u,
      uz = r * Math.sin(a);
    let best = 1e9,
      flesh = 1;
    for (let k = 0; k < near.length; k += 4) {
      const t = near[k] * ux + near[k + 1] * uy + near[k + 2] * uz,
        q = near[k] * near[k] + near[k + 1] * near[k + 1] + near[k + 2] * near[k + 2] - t * t,
        r2 = near[k + 3] * near[k + 3];
      if (q >= r2 || (t <= 0 && q + t * t >= r2) || t - near[k + 3] >= best) continue;
      const wt = what[k >> 2],
        d = typeof wt === 'number' ? w.rayBody(wt, x, y, z, ux, uy, uz, GREN.reach) : fragBox(wt, x, y, z, ux, uy, uz);
      if (d >= 0 && d < best) {
        best = d;
        flesh = typeof wt !== 'number' || (entOfBody(g, wt) || {}).t === 'op' ? 0 : 1;
      }
    }
    for (const sg of ropes) {
      const hit = rigSegs([x, y, z, x + ux * GREN.reach, y + uy * GREN.reach, z + uz * GREN.reach], sg);
      if (hit[0] >= ropeR) continue;
      const t = hit[1],
        d = (sg[0] + (sg[3] - sg[0]) * t - x) * ux + (sg[1] + (sg[4] - sg[1]) * t - y) * uy + (sg[2] + (sg[5] - sg[2]) * t - z) * uz;
      if (d > 0 && d < best + 0.02) {
        best = Math.min(best, d);
        flesh = 0;
      }
    }
    if (best < 1e9) rays.push([best, i, ux, uy, uz, flesh]);
  }
  /* (version 92) the ones that first meet a zombie or him are made before the ones that first meet a thing, so a burst beside a car or the wall, which truly takes
     hundreds of them, does not use up the places of the few on their way to a zombie 4 m off */
  rays.sort((p, q) => p[5] - q[5] || p[0] - q[0] || p[1] - q[1]);
  rays.length = Math.min(rays.length, GREN.cap);
  rays.sort((p, q) => p[1] - q[1]);
  for (const [, , ux, uy, uz] of rays) {
    const rs = projSlot(g);
    const b = w.addSphere(x + ux * 0.05, y + uy * 0.05, z + uz * 0.05, 0.003, R.m, {
      slot: rs ? rs.b : undefined,
      kind: K.SHOT,
      bullet: true,
      group: 77,
      friction: 0.4,
      restitution: 0.1,
      linDamp: 0,
      angDamp: 3,
    });
    w.setVel(b, ux * R.v, uy * R.v, uz * R.v);
    const e = {
      t: 'proj',
      b,
      st: ST.OK,
      k: 'rifle',
      wid: 'frag',
      by,
      life: 0,
      hit: 0,
      id: rs ? rs.id : s.ents.length,
      dir: [ux, uy, uz],
      vr: R.v,
      p0: [x, y, z],
    };
    if (rs) ((e.re = s.steps), (s.ents[rs.id] = e));
    else s.ents.push(e);
    w.I[b * NI + IO.OW] = e.id;
  }
  const imp = (d) => cb * GREN.i1 * Math.pow(Math.max(0.3, d / cb), -GREN.fall); // pascal seconds at distance d
  const slabs = s.walls
    ? wallBlast(g, x, y, z, imp, far, (d) => blastKPa(d / cb))
    : null; /* a wall in one piece takes the burst over its whole face, patch by patch (masonry.js) */
  if (s.stones) stoneBlast(g, x, y, z, (d) => blastKPa(d / cb)); /* (version 141) coldsnap's stones (stonewall.js) */
  if (s.yard) stationBlast(g, x, y, z, imp, far); /* (version 115) the gas station's bolts, torn by the push the burst gives (station.js) */
  for (let b = 0; b < w.n; b++) {
    const fl = I[b * NI + IO.FL];
    if (!(fl & FL.F_ACTIVE) || fl & FL.F_STATIC || I[b * NI + IO.KD] === K.SHOT) continue;
    if (slabs && slabs.indexOf(b) >= 0) continue;
    const o = b * S,
      dx = F[o + O.PX] - x,
      dy = F[o + O.PY] - y,
      dz = F[o + O.PZ] - z,
      d = Math.hypot(dx, dy, dz) || 0.01;
    if (d > far) continue;
    const hb = w.raycastSolid(x, y + 0.05, z, dx / d, dy / d, dz / d, d, b);
    if (hb >= 0 && I[hb * NI + IO.FL] & FL.F_STATIC) continue; // a wall between: it takes nothing (no wrap-round counted)
    const A = 4 * Math.max(F[o + O.HX] * F[o + O.HY], F[o + O.HY] * F[o + O.HZ], F[o + O.HX] * F[o + O.HZ]) * 0.6,
      J = imp(d) * A;
    w.wakeIsland(b);
    w.applyImpulse(b, (dx / d) * J, (dy / d) * J, (dz / d) * J);
  }
  for (const zm of s.zw ? s.zw.mechs : []) {
    mscale(1);
    zWake(g);
    if (zm.frozen && zm.eid != null && s.ents[zm.eid] && s.ents[zm.eid].st === ST.DOWN) {
      const dm = Math.hypot(zm.hull.pos.x * MS - x, zm.hull.pos.z * MS - z);
      if (dm < far) zFreeze(g, s.ents[zm.eid], false);
    } /* (version 77) a dead body at rest is woken by the blast that reaches it */
    const X = x / MS,
      Y = y / MS,
      Z = z / MS,
      kg = ZBODY.kg / ZBODY.machineKg;
    for (const b of zm.links) {
      const dx = b.pos.x - X,
        dy = b.pos.y - Y,
        dz = b.pos.z - Z,
        dm = Math.hypot(dx, dy, dz) || 0.01,
        d = dm * MS;
      if (d > far) continue;
      const A = 4 * Math.max(b.hx * b.hy, b.hy * b.hz, b.hx * b.hz) * MS * MS * 0.6,
        J = imp(d) * A,
        dv = J / (b.mass * kg) / MS;
      b.v.x += (dx / dm) * dv;
      b.v.y += (dy / dm) * dv;
      b.v.z += (dz / dm) * dv;
    }
    mscale(0);
  }
  BW.tnt = tnt0 * (big || 1);
  blastTear(g, x, y, z);
  blastWave(g, x, y, z, rng);
  BW.tnt = tnt0;
  noise(g, x, z, big ? 70 : 45, 'blast');
  vehFlash(g, x, z); // (version 81) its flash lights spilled fuel within reach
}
// THE BLAST WAVE ON HIM (version 83). The peak pressure of the wave at d metres from W kg of TNT is Brode's formula for a burst in open air, with the charge counted
// 1.8 times for a burst on the ground (the ground throws its half of the wave back up). A wall between him and the burst stops it, as it stops the push.
// What the pressure does to a man is from the Bowen curves for a wave lasting a millisecond or two: eardrums begin to burst near 35 kPa and nearly all have by 200;
// the lungs begin to tear near 300 kPa and about half die near 1000. The charge weight (0.24 kg: 180 g of Composition B), the formula's constants and these four
// pressures are from memory, not from a source checked here. The dead have no use for lungs or ears: the wave only throws them (above); fragments do the harm.
const BW = { tnt: 0.24, ground: 1.8, ear0: 35, ear1: 200, lung0: 300, lung1: 1000, bleed: 0.02, tear: 2500 };
function blastKPa(d) {
  const Z = Math.max(0.05, d) / Math.cbrt(BW.tnt * BW.ground),
    far = 0.975 / Z + 1.455 / (Z * Z) + 5.85 / (Z * Z * Z) - 0.019; // bar
  return 100 * (far > 10 ? 6.7 / (Z * Z * Z) + 1 : Math.max(0, far));
}
// THE BLAST ON THE DEAD, CLOSE IN (version 85). Past a metre the wave only throws a body: its pressure harms lungs and ears, which the dead do not need. Within about
// half a metre it is several thousand kPa and takes limbs off: a limb joint whose far part lies where the peak pressure is BW.tear or more is torn through, and a
// head there is destroyed. BW.tear is my number (2500 kPa, 0.5 m from this charge), not from a source checked here.
function blastTear(g, x, y, z) {
  const s = g.s;
  if (!s.yard || !s.zw) return;
  for (const zm of s.zw.mechs) {
    const e = zm.eid != null ? s.ents[zm.eid] : null;
    if (!e) continue;
    const at = (b) => Math.hypot(b.pos.x * 0.25 - x, b.pos.y * 0.25 - y, b.pos.z * 0.25 - z);
    if (at(zm.hull) > 2) continue;
    let cr = null,
      n = 0;
    for (const j of zm.joints) {
      if (j.torn || !/hip|knee|ankle|armSwing|elbow/.test(j.name) || blastKPa(at(j.b)) < BW.tear) continue;
      cr = cr || zCr(zm);
      j.torn = true;
      j.jHealth = 0;
      n++;
    }
    const hd = zm.links[16];
    if (hd && blastKPa(at(hd)) >= BW.tear) {
      cr = cr || zCr(zm);
      if (!cr.brain) {
        cr.brain = 1;
        if (e.st !== ST.DOWN) {
          e.st = ST.DOWN;
          e.act = null;
          e.plan = null;
          e.cause = 'head';
        }
        n++;
      }
    }
    if (!cr) continue;
    if (zm.zwA) zwOff(g, e, zm, 'hit');
    zAfter(
      g,
      e,
      zm,
      cr,
    ); /* the torn parts are not marked lost: the fragments of the same burst arrive with the wave and strike the body whole */
    radio(g, 'MOTH', 'The blast tore it apart.');
  }
}
function blastWave(g, x, y, z, rng) {
  const o = op(g),
    s = g.s,
    w = g.w,
    F = w.F,
    I = w.I;
  if (!s.yard || !o || !alive(o) || s.peace) return;
  const ob = o.b * S,
    dx = F[ob + O.PX] - x,
    dz = F[ob + O.PZ] - z,
    foot = F[ob + O.PY] - F[ob + O.HY],
    at = (h) => Math.hypot(dx, foot + h - y, dz), // metres from the burst to a point h metres up his body
    dc = at(1.2),
    hb = w.raycastSolid(x, y + 0.05, z, dx / dc, (foot + 1.2 - y) / dc, dz / dc, dc, o.b);
  if (hb >= 0 && I[hb * NI + IO.FL] & FL.F_STATIC) return;
  const pc = blastKPa(dc),
    ph = blastKPa(at(1.6)),
    roll = rng.f();
  if (pc >= BW.lung0) {
    const k = Math.min(1, Math.log(pc / BW.lung0) / Math.log(BW.lung1 / BW.lung0));
    opWound(g, opBody(o), 'torso', Math.max(5, Math.round(100 * k)), BW.bleed * k, 'blast');
  }
  if (alive(o) && opBody(o).ph.head > 5 && ph >= BW.ear0 && roll < Math.log(ph / BW.ear0) / Math.log(BW.ear1 / BW.ear0))
    opWound(g, opBody(o), 'head', 5, 0, 'ears');
}
function explode(g, x, y, z, r, kv, cause) {
  // method from the coldsnap engine's explode(): linear falloff, lifted direction, mass temper,
  // cover lets 40% of the push through, welds snap on shock
  const s = g.s,
    w = g.w,
    F = w.F,
    I = w.I;
  s.blasts = (s.blasts || 0) + 1;
  if (!s.fx) s.fx = [];
  if (s.fx.length < 16) s.fx.push([Math.round(x * 100) / 100, Math.round(z * 100) / 100, r]);
  const rng = new RNG(s.rngFx);
  s.rngFx = (rng.u32() ^ 0x9e37) >>> 0;
  const out = [0, 0];
  for (let b = 0; b < w.n; b++) {
    const fl = I[b * NI + IO.FL];
    if (!(fl & FL.F_ACTIVE) || fl & FL.F_STATIC) continue;
    const o = b * S;
    const ddx = F[o + O.PX] - x,
      ddy = F[o + O.PY] - y,
      ddz = F[o + O.PZ] - z;
    let dist = Math.sqrt(ddx * ddx + ddy * ddy + ddz * ddz);
    if (dist < 0.4) dist = 0.4;
    const hmax = Math.max(F[o + O.HX], F[o + O.HY], F[o + O.HZ]);
    const reach = r + hmax;
    if (dist > reach) continue;
    const f = 1 - dist / reach;
    let dxn = ddx / dist,
      dyn = ddy / dist + 0.5,
      dzn = ddz / dist;
    const dl = Math.sqrt(dxn * dxn + dyn * dyn + dzn * dzn);
    dxn /= dl;
    dyn /= dl;
    dzn /= dl;
    // cover: any static body between burst and target
    const hit = w.raycast(x, y + 0.3, z, ddx / dist, ddy / dist, ddz / dist, dist - hmax, b, -1, out);
    const occ = hit >= 0 && I[hit * NI + IO.FL] & FL.F_STATIC ? 0 : 1;
    const m = F[o + O.MASS];
    const temper = Math.min(1, Math.sqrt(220 / Math.max(80, m)));
    const dvT = m <= 600 ? temper : Math.sqrt(220 / 600) * (600 / m);
    const dv = kv * f * dvT * (0.4 + 0.6 * occ);
    w.wakeIsland(b);
    F[o + O.VX] += dxn * dv;
    F[o + O.VY] += dyn * dv;
    F[o + O.VZ] += dzn * dv;
    const jx = rng.f() - 0.5,
      jz = rng.f() - 0.5;
    if (!(fl & FL.F_LOCK)) {
      F[o + O.WX] += jz * dv * 0.8;
      F[o + O.WZ] -= jx * dv * 0.8;
    }
    // weld shock
    const jmag = m * dv * 0.7;
    for (let j = 0; j < w.nj; j++) {
      const oj = j * C.JNI;
      if (!w.JI[oj + C.JALIVE]) continue;
      if (w.JI[oj + C.JA] !== b && w.JI[oj + C.JB] !== b) continue;
      if (jmag / DT > w.JF[j * C.JS + 6]) w.cutJoint(j);
    }
    const e = entOfBody(g, b),
      kd = I[b * NI + IO.KD];
    if (e && e.rig && (kd === K.GHEAD || kd === K.GARM || kd === K.GLEG)) {
      if (dv >= T.blastTear) tearLimb(g, e, e.rig.p.indexOf(b), cause);
      continue;
    } // a near blast tears limbs; the torso takes the blast damage
    hitEntity(g, b, (e && e.rig && b === e.b ? (e.t === 'heavy' ? 95 : e.t === 'dead' ? 70 : 80) : m) * dv, -1, cause);
    if (e && e.t === 'drum' && e.fuse < 0) e.fuse = 6;
  }
  if (s.mw && cause !== 'shell') {
    // a burst wounds the machine's joints (coldsnap's rule) and shoves its links
    const mech = mechOf(g);
    s.mw.events.push({ type: 'boom', x: x / MS, y: y / MS, z: z / MS, r: r / MS });
    let near = false;
    for (const b of mech.links) {
      const ddx = b.pos.x * MS - x,
        ddy = b.pos.y * MS - y,
        ddz = b.pos.z * MS - z;
      let d = Math.sqrt(ddx * ddx + ddy * ddy + ddz * ddz);
      if (d < 0.4) d = 0.4;
      if (d > r + 1) continue;
      near = true;
      const f = 1 - d / (r + 1),
        dv = (kv * f * Math.sqrt(220 / 600) * (600 / (mech.mass * MS3))) / MRS;
      b.v.x += (ddx / d) * dv;
      b.v.y += (ddy / d + 0.5) * dv * 0.5;
      b.v.z += (ddz / d) * dv;
    }
    if (near) mechWake(g);
  }
  noise(g, x, z, 35, 'blast');
}
function objectiveDone(g, key) {
  const s = g.s;
  if (s.objectives[key] === 1 && key !== 'recruits') return;
  if (key === 'recruits') s.objectives.recruits++;
  else s.objectives[key] = 1;
  if (key !== 'recruits' && key !== 'varga') offerPick(g);
  if (key === 'varga') offerPick(g);
}
function offerPick(g) {
  const s = g.s;
  const rng = new RNG(s.rngUp);
  const tier = s.cleanSince ? 1 : 0;
  const idx = [];
  while (idx.length < 3) {
    const k = rng.int(UPG.length);
    if (idx.indexOf(k) < 0) idx.push(k);
  }
  s.rngUp = rng.u32();
  s.pick = { tier, opts: idx.map((k) => [k, UPG[k].d[tier]]) };
  s.cleanSince = true;
}
function applyPick(g, i) {
  const s = g.s;
  if (!s.pick || i < 0 || i > 2) return false;
  const [k, v] = s.pick.opts[i];
  const u = UPG[k];
  if (u.id === 'darts') s.ammo.dart += v;
  else if (u.id === 'charges') s.ammo.charge += v;
  else if (u.id === 'heavies') s.ammo.heavy += v;
  else s.up[u.id] += v;
  if (u.id === 'mass') for (const o of opsOf(g)) if (alive(o)) g.w.setMass(o.b, 75 + s.up.mass);
  if (u.id === 'grip') for (const o of opsOf(g)) if (alive(o)) g.w.F[o.b * S + O.FR] = 0.8 + s.up.grip;
  s.pick = null;
  return true;
}
