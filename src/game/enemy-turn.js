// game.js, part: the enemies' turn and their plans. The parts are joined in the order src/sources.json lists and share one scope.
function enemyPhase(g) {
  const s = g.s,
    w = g.w;
  s.phase = 'enemy';
  s.noise = [];
  s.fx = [];
  // timers
  for (const e of s.ents) {
    if (e.st === ST.STUN && e.t !== 'op') {
      if (--e.stun <= 0) {
        // stand up
        if (e.t === 'dead') {
          if (!e.crawl) {
            const x = px(g, e.b),
              z = pz(g, e.b);
            rigLimp(w, e, false);
            poseEnt(w, e, x, z, 1, 0);
          }
          w.wakeIsland(e.b);
          e.st = ST.HUNT;
          continue;
        }
        const x = px(g, e.b),
          z = pz(g, e.b);
        rigLimp(w, e, false);
        poseEnt(w, e, x, z, 1, 0);
        w.wakeIsland(e.b);
        e.st = ST.SUSP;
        e.inv = [x, z];
        e.susT = 3;
        e.sus = 60;
        e.foundBy = 0;
        e.miss = 0;
        armsTo(w, e, 0);
      }
    }
    if (e.sick >= 0 && alive(e) && e.t !== 'op') {
      if (e.sick-- === 0) {
        turnDead(g, e);
      }
    }
  }
  if (s.reinf >= 0) {
    if (s.reinf-- === 0) {
      const gt = g.M.gates[1];
      for (let i = 0; i < 2; i++) {
        const c = cellXZ(nearestFree(g.M, cellOf(gt[0] + i * 1.5 - 0.75, gt[1] - 2)));
        const e = spawnGuard(g, c[0], c[1], i === 1, 300 + s.ents.length);
        const ol = s.ents.find((x) => x.st === ST.ALERT);
        e.st = ST.SEARCH;
        e.lk = ol ? ol.lk : [0, 0];
      }
      radio(g, 'HALDEN', 'Reinforcements at the north gate.');
      s.reinf = -1;
    }
  }
  // fires burn and call the dead; flares call them too
  if (s.fires && s.fires.length) {
    burnTick(g);
    for (const f of s.fires) {
      noise(g, f[0], f[1], FIRE.noise, 'fire');
      f[3]--;
    }
    s.fires = s.fires.filter((f) => f[3] > 0);
  }
  for (const e of s.ents)
    if (e.t === 'flare' && e.st === ST.OK) {
      noise(g, px(g, e.b), pz(g, e.b), FLARE.noise, 'flare');
      if (--e.turns <= 0) {
        e.st = ST.GONE;
        w.remove(e.b);
        removeFromOrder(w, e.b);
      }
    }
  for (const e of s.ents) if (e.stag) e.stag = 0;
  // execute plans
  s.res = { steps: 0, verb: -1, actor: -1, firstHit: -1, drag: -1, proj: -1, kind: 'enemy', movers: [] };
  for (const e of s.ents) {
    const p = e.plan;
    if (!p || !canAct(e)) continue;
    if (e.t === 'zdead') {
      if (p.ty === 'zrise') {
        if (++e.fell >= ZD.rise) zRiseNow(g, e);
      } else if (p.ty === 'zgo' && !s.peace) {
        e.act = { ty: 'zgo', t: 0, dur: ZD.dur, tx: p.tx, tz: p.tz };
        e.park = 0;
        e.still = 0;
        e.run = 0;
      }
      continue;
    }
    if (e.t === 'mech') {
      const mech = mechOf(g);
      if (p.ty === 'mwalk') {
        let near = false;
        for (const o of opsOf(g)) {
          const dx = px(g, o.b) - px(g, e.b),
            dz = pz(g, o.b) - pz(g, e.b);
          if (dx * dx + dz * dz < T.mechNear * T.mechNear) near = true;
        }
        if (!near) continue;
      } // it patrols only while a character is within reach; far away it stands frozen and the turn is short
      if (p.ty === 'mrise') {
        if (++e.fell >= 2) {
          e.fell = 0;
          e.downMsg = 0;
          const t = mech.waist.b;
          Mx.respawnMech(s.mw, mech, mech.hull.pos.x, mech.hull.pos.z, e.yaw);
          mechSync(g);
          radio(g, 'HALDEN', 'The Walker is back on its feet.');
          e.act = { ty: 'mstand', t: 0, dur: 170 };
          e.park = 0;
          e.still = 0;
          e.run = 0;
        }
      } else {
        e.act =
          p.ty === 'mwalk'
            ? { ty: 'mwalk', t: 0, dur: 230, tx: p.tx, tz: p.tz }
            : { ty: 'mfire', t: 0, shots: 0, end: 0, tx: p.tx, tz: p.tz };
        e.park = 0;
        e.still = 0;
        e.run = 0;
      }
      continue;
    }
    if (p.ty === 'move' || p.ty === 'ram' || p.ty === 'lunge') {
      if (e.crawl) {
        w.wakeIsland(e.b);
        w.setVel(e.b, p.vx, 0, p.vz);
      } // a crawler drags its slack body along; nothing stands it up
      else {
        faceEnt(w, e, p.vx, p.vz);
        launchEnt(w, e, p.vx, 0, p.vz, p.ty === 'move' ? s.res.movers : null);
      }
    } else if (p.ty === 'swing') {
      faceEnt(w, e, p.dx, p.dz);
      swing(g, e, e.kit.melee, p.dx, p.dz, p.tb);
    } else if (p.ty === 'shoot') {
      faceEnt(w, e, p.dx, p.dz);
      fireEnemy(g, e, p.dx, p.dz, p.dy);
    }
  }
}
function fireEnemy(g, e, dx, dz, dy) {
  const s = g.s,
    w = g.w;
  const heavy = e.t === 'heavy';
  if (e.kit && e.kit.gun) {
    e.kit.rounds--;
    noise(g, px(g, e.b), pz(g, e.b), WPN[e.kit.gun].noise, 'shot');
    return fireRound(g, e, e.kit.gun, dx, dz, dy, -1);
  } // its own gun, and one round fewer
  const b = w.addSphere(px(g, e.b) + dx * 0.45, 1.35, pz(g, e.b) + dz * 0.45, 0.05, heavy ? 2.0 : 1.4, {
    kind: K.ESHOT,
    bullet: true,
    group: e.grp,
    restitution: 0.1,
    linDamp: 0,
    angDamp: 3,
  });
  w.setVel(b, dx * 60, (dy || 0) * 60, dz * 60);
  const pe = { t: 'proj', b, st: ST.OK, k: 'rifle', life: 0, id: s.ents.length };
  s.ents.push(pe);
  w.I[b * NI + IO.OW] = pe.id;
  noise(g, px(g, e.b), pz(g, e.b), 24, 'shot');
  return b;
}
function turnDead(g, e) {
  const w = g.w;
  if (e.t === 'op') return;
  e.t = 'dead';
  e.st = ST.HUNT;
  e.sick = -1;
  e.plan = null;
  w.I[e.b * NI + IO.KD] = K.DEAD;
  rigLimp(w, e, false);
  const x = px(g, e.b),
    z = pz(g, e.b);
  poseEnt(w, e, x, z, 0, 1);
  radio(g, 'HALDEN', 'A bitten guard has turned.');
}
function afterEnemy(g) {
  const s = g.s,
    o = op(g);
  // holds run down; a guard whose captor has gone, or whose time is up, breaks free and shouts
  for (const e of s.ents)
    if (e.st === ST.HELD) {
      const c = s.ents[e.hby],
        keep = e.hk === 'grab' ? CLOSE.grabKeep : CLOSE.holdKeep,
        dx = px(g, c.b) - px(g, e.b),
        dz = pz(g, c.b) - pz(g, e.b);
      if (e.hk === 'yield') continue; // it has given up for good
      if (--e.held <= 0 || !alive(c) || c.hidden >= 0 || dx * dx + dz * dz > keep * keep) releaseHeld(g, e, c);
    }
  // state upkeep
  for (const e of s.ents) {
    if (e.t !== 'guard' && e.t !== 'heavy') continue;
    if (!canAct(e)) continue;
    e.sus = Math.max(0, e.sus - 15);
    if (e.st === ST.ALERT) {
      if (!e.seen) {
        if (++e.lost >= 2) {
          e.st = ST.SEARCH;
          e.lost = 0;
        }
      }
    } else if (e.st === ST.SEARCH) {
      if (!e.seen && ++e.lost >= 4) {
        e.st = ST.SUSP;
        e.susT = 2;
        e.inv = e.lk;
      }
    } else if (e.st === ST.SUSP) {
      if (--e.susT <= 0 && e.sus < 35) e.st = ST.CALM;
    }
    e.seen = 0;
  }
  if (--s.checkIn <= 0) {
    s.checkIn = CLOSE.checkEvery;
    checkIn(g);
  }
  barkScan(g);
  s.tagged = 0;
  s.watch = 0;
  for (const e of s.ents)
    if (isG(e) && e.bleed > 0 && alive(e)) {
      if (--e.bleed === 0) {
        killEnt(g, e, 'bled out');
      }
    }
  burnTick(g);
  for (const o of opsOf(g))
    if (o && o.sick >= 0 && alive(o)) {
      if (o.sick-- === 0) killEnt(g, o, 'turned');
    }
  if (s.over) return;
  s.turn++;
  s.phase = 'player';
  for (let i = 0; i < s.ops.length; i++) {
    const o = s.ents[s.ops[i]];
    s.sfree[i] = true;
    s.aps[i] = alive(o) ? AP_MAX : 0;
    if (alive(o) && o.stun > 0) {
      o.stun--;
      s.aps[i] = 0;
      radio(g, 'HALDEN', (o.name || 'Moth') + ' is stunned and loses this turn.');
    }
  }
  s.ap = s.aps[s.sel];
  s.stanceFree = true;
  if (s.ap <= 0) {
    const k = nextOp(g);
    if (k >= 0) selectOp(g, k);
  }
  planEnemies(g);
  if (s.ap <= 0) enemyPhase(g, true);
}
// forward simulation helper: copy world, apply velocity, run until the body sleeps or a contact; returns end pos
function getPW(g) {
  if (!g.pw) g.pw = new World(g.w.cap, g.w.jcap);
  g.pw.copyFrom(g.w);
  return g.pw;
}
function simMove(g, e, vx, vz, maxSteps) {
  const w = getPW(g),
    b = e.b;
  faceEnt(w, e, vx, vz);
  launchEnt(w, e, vx, 0, vz, null);
  let n = 0;
  for (; n < maxSteps; n++) {
    w.step();
    if (w.I[b * NI + IO.FL] & FL.F_SLEEP) break;
  }
  return [w.F[b * S + O.PX], w.F[b * S + O.PY], w.F[b * S + O.PZ], n];
}
function simShot(g, e, dx, dz, dy) {
  const w = getPW(g);
  const heavy = e.t === 'heavy',
    W = e.kit && e.kit.gun ? WPN[e.kit.gun] : null,
    sp = W ? W.v : 60;
  const ex = w.F[e.b * S + O.PX],
    ez = w.F[e.b * S + O.PZ];
  const b = w.addSphere(ex + dx * 0.45, 1.35, ez + dz * 0.45, W ? W.r : 0.05, W ? W.m : heavy ? 2.0 : 1.4, {
    kind: K.ESHOT,
    bullet: true,
    group: e.grp,
    restitution: 0.1,
    linDamp: 0,
  });
  w.setVel(b, dx * sp, (dy || 0) * sp, dz * sp);
  for (let n = 0; n < 60; n++) {
    w.step();
    const h = w.I[b * NI + IO.HIT];
    if (h >= 0) return [h, w.F[b * S + O.PX], w.F[b * S + O.PZ]];
    if (w.F[b * S + O.PY] < 0.1) break;
  }
  return [-1, w.F[b * S + O.PX], w.F[b * S + O.PZ]];
}
function planMoveTo(g, e, tx, tz, maxD, stopShort) {
  const M = g.M,
    x = px(g, e.b),
    z = pz(g, e.b);
  if (e.crawl) {
    // a crawler: straight at it, a short drag, no forward look
    let dx = tx - x,
      dz = tz - z;
    const l = Math.sqrt(dx * dx + dz * dz) || 1,
      d = Math.min(l, maxD * (e.crawl > 1 ? 0.3 : 0.45));
    if (d < 0.2) return null;
    const v = Math.sqrt(2 * 0.8 * C.GRAV * d) * 1.6;
    return {
      ty: 'move',
      vx: Math.round((dx / l) * v * 1000) / 1000,
      vz: Math.round((dz / l) * v * 1000) / 1000,
      ex: Math.round((x + (dx / l) * d) * 100) / 100,
      ez: Math.round((z + (dz / l) * d) * 100) / 100,
    };
  }
  const st = stepToward(M, x, z, tx, tz, maxD * legFactor(e));
  if (!st) return null;
  let [gx, gz, d] = st;
  if (stopShort) {
    const rem = Math.sqrt((tx - x) ** 2 + (tz - z) ** 2);
    if (rem - d < stopShort) d = Math.max(0, rem - stopShort);
  }
  if (d < 0.3) return null;
  const dx = gx - x,
    dz = gz - z;
  const l = Math.sqrt(dx * dx + dz * dz) || 1;
  const mu = Math.sqrt(g.w.F[e.b * S + O.FR] * 0.8);
  for (let tries = 0; tries < 3; tries++) {
    const v = Math.sqrt(2 * mu * C.GRAV * d);
    const vx = Math.round((dx / l) * v * 1000) / 1000,
      vz = Math.round((dz / l) * v * 1000) / 1000;
    const end = simMove(g, e, vx, vz, 150);
    if (end[1] > -0.5)
      return { ty: 'move', vx, vz, ex: Math.round(end[0] * 100) / 100, ez: Math.round(end[2] * 100) / 100 };
    d *= 0.5;
  }
  return null;
}
function planEnemies(g) {
  const s = g.s,
    w = g.w,
    M = g.M;
  let o = null,
    ox = 0,
    oz = 0;
  for (const e of s.ents) {
    e.plan = null;
    if (!canAct(e)) continue;
    if (e.t === 'guard' || e.t === 'heavy') {
      // its quarry: the living, unhidden character nearest to where it last saw one, or nearest to itself
      {
        o = null;
        let bd = 1e18;
        const rx = e.lk ? e.lk[0] : px(g, e.b),
          rz = e.lk ? e.lk[1] : pz(g, e.b);
        for (const c of opsOf(g)) {
          if (!c || !alive(c) || c.hidden >= 0) continue;
          const dx = px(g, c.b) - rx,
            dz = pz(g, c.b) - rz,
            d = dx * dx + dz * dz;
          if (d < bd) {
            bd = d;
            o = c;
          }
        }
        ox = o ? px(g, o.b) : 0;
        oz = o ? pz(g, o.b) : 0;
      }
      if (e.rig && !e.limp[1]) w.hingeTarget(e.rig.h[1], 0);
      if (e.rig && !e.limp[2]) w.hingeTarget(e.rig.h[2], e.st === ST.ALERT ? -1.35 : e.st === ST.SEARCH ? -0.7 : 0); // the rifle arm comes up with the alarm
      if (e.st === ST.ALERT && o && alive(o) && o.hidden < 0) {
        // see now? then choose a shot by forward simulation
        const vis =
          sees(g, Object.assign({}, e, { st: ST.ALERT }), o.b, ox, py(g, o.b), oz) ||
          sees(g, Object.assign({}, e, { st: ST.ALERT }), o.b, ox, py(g, o.b) + w.F[o.b * S + O.HY] * 0.7, oz);
        const dry = e.kit && e.kit.rounds <= 0;
        if (vis && dry && e.kit.melee && !s.peace) {
          const bx = px(g, e.b),
            bz = pz(g, e.b),
            dx = ox - bx,
            dz = oz - bz,
            l = Math.sqrt(dx * dx + dz * dz) || 1;
          if (l < WPN[e.kit.melee].reach + 0.2) {
            e.plan = {
              ty: 'swing',
              dx: Math.round((dx / l) * 1000) / 1000,
              dz: Math.round((dz / l) * 1000) / 1000,
              tb: o.b,
              ex: ox,
              ez: oz,
            };
            continue;
          }
          e.plan = planMoveTo(g, e, ox, oz, 5, 1.1);
          continue;
        }
        if (vis && !e.noGun && !dry && !s.peace) {
          const bx = px(g, e.b),
            bz = pz(g, e.b);
          const dx = ox - bx,
            dz = oz - bz,
            l = Math.sqrt(dx * dx + dz * dz) || 1;
          const cands = [
            [0, 0],
            [0.25, 0],
            [-0.25, 0],
          ];
          let chosen = null;
          for (const c of cands) {
            const tx = ox + (-dz / l) * c[0],
              tz = oz + (dx / l) * c[0];
            const ddx = tx - bx,
              ddz = tz - bz,
              ll = Math.sqrt(ddx * ddx + ddz * ddz) || 1;
            const ux = Math.round((ddx / ll) * 1000) / 1000,
              uz = Math.round((ddz / ll) * 1000) / 1000,
              uy = Math.round(((py(g, o.b) - 1.35) / ll) * 1000) / 1000;
            const r = simShot(g, e, ux, uz, uy);
            if (r[0] === o.b) {
              chosen = {
                ty: 'shoot',
                dy: uy,
                dx: ux,
                dz: uz,
                hx: Math.round(r[1] * 100) / 100,
                hz: Math.round(r[2] * 100) / 100,
                hit: 1,
              };
              break;
            }
            if (!chosen)
              chosen = {
                ty: 'shoot',
                dy: uy,
                dx: ux,
                dz: uz,
                hx: Math.round(r[1] * 100) / 100,
                hz: Math.round(r[2] * 100) / 100,
                hit: 0,
              };
          }
          if (chosen && chosen.hit) {
            e.plan = chosen;
            continue;
          }
        }
        if (e.lk) e.plan = planMoveTo(g, e, e.lk[0], e.lk[1], 5, 3);
      } else if (e.st === ST.ALERT || e.st === ST.SEARCH) {
        if (e.lk) {
          const k = (s.turn + e.id) % 4;
          const off = [
            [0, 0],
            [3, 0],
            [0, 3],
            [-3, -3],
          ][k];
          e.plan = planMoveTo(g, e, e.lk[0] + off[0], e.lk[1] + off[1], 5, 0.5);
        }
      } else if (e.st === ST.SUSP) {
        if (e.inv) e.plan = planMoveTo(g, e, e.inv[0], e.inv[1], 4, 1.5);
      } else if (e.st === ST.CALM && e.route) {
        let wp = e.route[e.wi];
        const dx = wp[0] - px(g, e.b),
          dz = wp[1] - pz(g, e.b);
        if (dx * dx + dz * dz < 1.2 * 1.2) {
          e.wi = (e.wi + 1) % e.route.length;
          wp = e.route[e.wi];
        }
        e.plan = planMoveTo(g, e, wp[0], wp[1], 4, 0);
      } else if (e.st === ST.CALM && !e.route) {
        // posted: turn to face the next quarter every other turn
        if ((s.turn + e.id) % 2 === 0) {
          const k = ((s.turn >> 1) + e.id) % 4;
          const d = [
            [0, 1],
            [1, 0],
            [0, -1],
            [-1, 0],
          ][k];
          faceEnt(w, e, d[0], d[1]);
        }
      }
    } else if (e.t === 'dead') {
      if (e.st !== ST.HUNT) continue;
      // prey: the one it already follows while within 14 m; else the nearest living it smells (4 m) or sees (10 m, less for a low stance)
      let best = null,
        bd = 14 * 14;
      const prey = (v) =>
        alive(v) &&
        ((v.t === 'op' && !s.peace && (v.hidden < 0 || s.ents[v.hidden].t === 'box')) ||
          v.t === 'guard' ||
          v.t === 'heavy' ||
          v.t === 'prisoner');
      const cur = e.tgt >= 0 ? s.ents[e.tgt] : null;
      if (cur && prey(cur)) {
        const dx = px(g, cur.b) - px(g, e.b),
          dz = pz(g, cur.b) - pz(g, e.b);
        if (dx * dx + dz * dz < bd) best = cur;
      }
      if (!best)
        for (const v of s.ents) {
          if (!prey(v)) continue;
          const dx = px(g, v.b) - px(g, e.b),
            dz = pz(g, v.b) - pz(g, e.b),
            d = dx * dx + dz * dz;
          if (d >= bd) continue;
          if (deadSense(g, e, px(g, v.b), py(g, v.b), pz(g, v.b), v.t === 'op' ? v.stance | 0 : 0, v.b, null) === 2) {
            bd = d;
            best = v;
          }
        }
      e.tgt = best ? best.id : -1;
      if (best) {
        const dx = px(g, best.b) - px(g, e.b),
          dz = pz(g, best.b) - pz(g, e.b),
          d = Math.sqrt(dx * dx + dz * dz) || 1;
        const lv = e.crawl ? 2.5 : 5 - (e.limp ? 1.5 * ((e.limp[1] ? 1 : 0) + (e.limp[2] ? 1 : 0)) : 0); // a broken or missing arm cannot grab: the lunge is weaker
        if (d < (e.crawl ? 1.2 : 1.9)) {
          e.plan = {
            ty: 'lunge',
            vx: Math.round((dx / d) * lv * 1000) / 1000,
            vz: Math.round((dz / d) * lv * 1000) / 1000,
            ex: px(g, best.b),
            ez: pz(g, best.b),
          };
          continue;
        }
        e.plan = planMoveTo(g, e, px(g, best.b), pz(g, best.b), 2.5, 0.9);
        e.goal = null;
      } else if (e.goal) {
        const dx = e.goal[0] - px(g, e.b),
          dz = e.goal[1] - pz(g, e.b);
        if (dx * dx + dz * dz < 1.5 * 1.5) e.goal = null;
        else e.plan = planMoveTo(g, e, e.goal[0], e.goal[1], 2.5, 0);
      } else if (e.home && (s.turn + e.id) % 2 === 0) {
        // nothing to hunt: drift about its patch
        const k = ((s.turn >> 1) + e.id) % 4,
          d = [
            [2.5, 0],
            [0, 2.5],
            [-2.5, 0],
            [0, -2.5],
          ][k];
        e.plan = planMoveTo(g, e, e.home[0] + d[0], e.home[1] + d[1], 1.4, 0);
      }
    } else if (e.t === 'zdead') {
      e.plan = planZ(g, e);
    } else if (e.t === 'mech') {
      e.plan = planMech(g, e);
    } else if (e.t === 'hauler') {
      const vis =
        o &&
        o.hidden < 0 &&
        alive(o) &&
        sees(g, Object.assign({}, e, { st: ST.ALERT }), o.b, ox, py(g, o.b), oz) &&
        (ox - px(g, e.b)) ** 2 + (oz - pz(g, e.b)) ** 2 < 18 * 18;
      if (vis) {
        const dx = ox - px(g, e.b),
          dz = oz - pz(g, e.b),
          d = Math.sqrt(dx * dx + dz * dz) || 1;
        const v = Math.sqrt(2 * 0.85 * C.GRAV * 9);
        const vx = Math.round((dx / d) * v * 1000) / 1000,
          vz = Math.round((dz / d) * v * 1000) / 1000;
        const end = simMove(g, e, vx, vz, 200);
        e.plan = { ty: 'ram', vx, vz, ex: Math.round(end[0] * 100) / 100, ez: Math.round(end[2] * 100) / 100 };
        if (e.st !== ST.ALERT) {
          e.st = ST.ALERT;
          radio(g, 'HALDEN', 'The Hauler has seen you. Nothing you carry can hurt it. Use the yard.');
        }
      } else {
        const loop = g.M.spawns.haulerLoop;
        let wp = loop[e.wi];
        const dx = wp[0] - px(g, e.b),
          dz = wp[1] - pz(g, e.b);
        if (dx * dx + dz * dz < 1.5 * 1.5) {
          e.wi = (e.wi + 1) % loop.length;
          wp = loop[e.wi];
        }
        const dd = Math.sqrt((wp[0] - px(g, e.b)) ** 2 + (wp[1] - pz(g, e.b)) ** 2) || 1;
        const d = Math.min(3, dd);
        const v = Math.sqrt(2 * Math.sqrt(0.9 * 0.8) * C.GRAV * d);
        const vx = Math.round(((wp[0] - px(g, e.b)) / dd) * v * 1000) / 1000,
          vz = Math.round(((wp[1] - pz(g, e.b)) / dd) * v * 1000) / 1000;
        const end = simMove(g, e, vx, vz, 150);
        e.plan = { ty: 'move', vx, vz, ex: Math.round(end[0] * 100) / 100, ez: Math.round(end[2] * 100) / 100 };
      }
    }
  }
}
