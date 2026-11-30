// game.js, part: carrying out each action. The parts are joined in the order src/sources.json lists and share one scope.
// apply a player action (aim in quantized millimetres). Returns false if invalid.
function applyAction(g, verb, qx, qz, part) {
  const s = g.s,
    w = g.w,
    o = op(g);
  if (availableVerbs(g).indexOf(verb) < 0) return false;
  const ax = qx / Q,
    az = qz / Q;
  const len = Math.sqrt(ax * ax + az * az);
  const wslot = verb === VERB.W1 || verb === VERB.W2 ? verb - VERB.W1 : -1,
    thr = verb >= VERB.BOTTLE && verb <= VERB.PIPEB ? THRV[verb - VERB.BOTTLE] : verb === VERB.GREN ? 'gren' : null;
  const needAim =
    verb !== VERB.LOOT &&
    verb !== VERB.HIDE &&
    verb !== VERB.FREE &&
    verb !== VERB.BOX &&
    verb !== VERB.GRAB &&
    verb !== VERB.HOLDUP &&
    verb !== VERB.CHOKE &&
    verb !== VERB.TALK &&
    verb !== VERB.WATCH &&
    verb !== VERB.SEARCH &&
    verb !== VERB.MED &&
    verb !== VERB.BAND &&
    verb !== VERB.LEAVE &&
    verb !== VERB.PRY &&
    verb !== VERB.LIFT;
  if (needAim && len < 0.05) return false;
  const dx = ax / (len || 1),
    dz = az / (len || 1);
  const ob = o.b,
    oo = ob * S,
    F = w.F;
  if (o.stk) {
    F[oo + O.FR] = o.fr0;
    o.stk = 0;
    s.stick = null;
  } // any action takes him off the stick: his feet plant and the ground's friction is his again
  const mu = Math.sqrt((0.8 + s.up.grip) * 0.8);
  part = part | 0;
  let extra = 0,
    tgt = null;
  const shotV = verb === VERB.DART || verb === VERB.HEAVY || verb === VERB.RIFLE || wslot >= 0,
    tx = F[oo + O.PX] + ax,
    tz = F[oo + O.PZ] + az;
  if (shotV && part >= 1 && part <= 6) {
    tgt = aimEnt(g, tx, tz, 1.0);
    if (tgt) {
      extra = s.old && o.cls === 'sniper' && tgt.tag ? 0 : 1;
      if (s.ap < vcost(g, verb) + extra) return false;
    }
  } // a called shot costs one more point; Rook calls shots on tagged targets for nothing
  if (verb === VERB.TAG) {
    tgt = aimEnt(g, tx, tz, 1.5, (e) => !e.tag && tagLive(e) && los(g, o, e));
    if (!tgt || (px(g, tgt.b) - F[oo + O.PX]) ** 2 + (pz(g, tgt.b) - F[oo + O.PZ]) ** 2 > CLOSE.tag * CLOSE.tag)
      return false;
  }
  if (verb === VERB.SYNC) {
    tgt = aimEnt(g, tx, tz, 1.5, (e) => e.tag && tagLive(e));
    if (!tgt) return false;
  }
  s.fired = 0;
  s.res = { steps: 0, verb, actor: ob, firstHit: -1, drag: -1, proj: -1, kind: 'player', movers: [] };
  if (verb === VERB.MOVE || verb === VERB.DRAG) {
    o.mvT = s.turn;
    let d = len;
    const mx = o.hidden >= 0 ? dashMax(g) * (s.ents[o.hidden].t === 'box' ? 0.5 : 0.6) : dashMax(g);
    if (d > mx) d = mx;
    if (d < 0.4) d = 0.4;
    let body = ob;
    if (o.hidden >= 0) body = s.ents[o.hidden].b;
    const v = Math.sqrt(2 * mu * C.GRAV * d) * (verb === VERB.DRAG ? 1.25 : 1);
    if (body === ob) faceBody(w, ob, dx, dz);
    // running upright is heard nearby; crouched and prone movement is silent; dragging is louder
    if (body === ob && (o.stance === STANCE.STAND || verb === VERB.DRAG))
      noise(g, F[oo + O.PX], F[oo + O.PZ], (verb === VERB.DRAG ? STEP_NOISE + 2 : STEP_NOISE) + packOver(o), 'steps');
    if (s.yard && verb === VERB.MOVE) {
      s.walk = {
        b: body,
        tx: F[body * S + O.PX] + dx * d,
        tz: F[body * S + O.PZ] + dz * d,
        v: paceFor(d, Math.min(PACE.acc, mu * C.GRAV)),
        a: Math.min(PACE.acc, mu * C.GRAV),
        fr: F[body * S + O.FR],
      };
      F[body * S + O.FR] = 0;
      walkStep(g);
    } // his feet do not slide, so while he walks the only push between him and the ground is the one walkStep gives, capped by the grip // the yard: a person's pace, not a shove
    else w.setVel(body, dx * v, 0, dz * v);
    w.wakeIsland(body);
    s.res.actor = body;
    s.res.movers.push(body);
    if (verb === VERB.DRAG) {
      const t = dragTarget(g);
      const tb = t.b;
      const jx = F[oo + O.PX] - dx * 0.35,
        jz = F[oo + O.PZ] - dz * 0.35;
      w.wakeIsland(tb);
      for (const p of t.parts) s.res.movers.push(p);
      s.res.drag = w.joint(ob, tb, jx, 0.5, jz, 1e9, 3000 + w.nj, false);
      s.res.dragEnt = t.id;
      // pull target toward the anchor
    }
  } else if (wslot >= 0) {
    const wp = s.kit.ready[wslot],
      W = WPN[wp.id];
    let b;
    if (W.c === 'melee') {
      // with no part called, a swing goes for the nearest figure in reach along the aim: its body, or its head with a knife
      const t2 = tgt || aimEnt(g, F[oo + O.PX] + dx, F[oo + O.PZ] + dz, 1.25);
      b = swing(g, o, wp.id, dx, dz, t2 ? partBody(g, t2, tgt ? part : wp.id === 'knife' ? 1 : 2) : -1);
      if (--wp.dur <= 0) {
        s.kit.ready[wslot] = null;
        radio(g, 'ROOK', 'The ' + W.n.toLowerCase() + ' broke.');
      }
    } else {
      b = fireRound(g, o, wp.id, dx, dz, 0, tgt ? partBody(g, tgt, part) : -1);
      s.kit.ammo[W.a]--;
      if (W.burst && s.yard && gunOk(g, o))
        s.burst = {
          wid: wp.id,
          slot: wslot,
          n: W.burst - 1,
          at: (s.steps | 0) + W.gap,
        }; /* the rest of the burst fires on its own as the rifle cycles: each round from wherever the recoil has put the muzzle */
      noise(g, F[oo + O.PX], F[oo + O.PZ], wpnNoise(wp), 'shot');
      if (wp.id === 'r22') wp.wear++;
    }
    s.res.actor = b;
    s.res.proj = b;
  } else if (thr) {
    const P = {
      bottle: [0.1, 0.3, K.DECOY, 'decoy', 14],
      brick: [0.09, 2.5, K.SHOT, 'proj', 10],
      petrol: [0.1, 0.8, K.CHARGE, 'petrol', 12],
      flare: [0.08, 0.3, K.DECOY, 'flare', 14],
      pipeb: [0.12, 1.2, K.CHARGE, 'charge', 14],
      gren: [0.035, 0.4, K.CHARGE, 'gren', 30],
    }[thr];
    let d = thr === 'gren' && s.yard && s.aimX > 0.5 ? s.aimX - 0.4 : len;
    if (d > P[4]) d = P[4];
    if (d < 1.5) d = 1.5; /* the grenade goes to the spot under the reticle */
    let gx = dx,
      gz = dz;
    if (thr === 'gren') {
      const sk = ((o.sk || {}).thr | 0) / 100,
        ea = bell(s) * GREN.err * (1.5 - sk),
        ed = 1 + bell(s) * GREN.err * (1.5 - sk);
      const nx = gx - gz * ea,
        nz = gz + gx * ea,
        nl = Math.hypot(nx, nz) || 1;
      gx = nx / nl;
      gz = nz / nl;
      d *= ed;
    } /* the throw is off by his Throwing skill: sideways and long or short (seeded) */
    const v =
      thr === 'gren' ? Math.sqrt((C.GRAV * d * d) / (d + F[oo + O.PY] + F[oo + O.HY])) : Math.sqrt(C.GRAV * d) * 0.96;
    faceBody(
      w,
      ob,
      gx,
      gz,
    ); /* the grenade: the 45-degree speed that lands it d away from his hand's height, with no air drag (a 0.4 kg ball at this speed loses under 1%) */
    const b = w.addSphere(
      F[oo + O.PX] + gx * 0.4,
      F[oo + O.PY] + F[oo + O.HY] + 0.05,
      F[oo + O.PZ] + gz * 0.4,
      P[0],
      P[1],
      {
        kind: P[2],
        group: 1,
        friction: 0.6,
        restitution: thr === 'petrol' ? 0 : 0.25,
        linDamp: thr === 'gren' ? 0 : 0.4,
        angDamp: thr === 'gren' ? 0.3 : 3,
      },
    );
    w.setVel(b, gx * v * INV_SQRT2, v * INV_SQRT2, gz * v * INV_SQRT2);
    const e = { t: P[3], b, st: ST.OK, fuse: -1, hits: 0, life: 0, id: s.ents.length };
    if (thr === 'brick') {
      e.k = 'brick';
      e.wid = 'brick';
      e.by = o.id;
    } else if (thr === 'bottle') {
      e.wid = 'bottle';
      e.by = o.id;
    }
    if (thr === 'flare') e.turns = FLARE.turns;
    if (thr === 'gren') {
      e.fuse = GREN.fuse;
      e.by = o.id;
    }
    s.ents.push(e);
    w.I[b * NI + IO.OW] = e.id;
    s.kit.thr[thr]--;
    s.res.actor = b;
    s.res.proj = b;
    s.res.shooter = o.id;
  } else if (verb === VERB.LOOT) {
    const e = lootT(g);
    lootEnt(g, o, e);
    if (e.st === ST.HELD) bark(g, e, 'Take it. Take it all.');
  } else if (shotV) {
    const b = fireShot(
      g,
      o,
      verb === VERB.DART ? 'dart' : verb === VERB.HEAVY ? 'heavy' : 'rifle',
      dx,
      dz,
      tgt ? partBody(g, tgt, part) : -1,
    );
    s.res.actor = b;
    s.res.proj = b;
  } else if (verb === VERB.DECOY || verb === VERB.CHARGE) {
    const ch = verb === VERB.CHARGE;
    let d = len;
    if (d > 14) d = 14;
    if (d < 1.5) d = 1.5;
    const v = Math.sqrt(C.GRAV * d) * 0.96;
    faceBody(w, ob, dx, dz);
    const b = w.addSphere(
      F[oo + O.PX] + dx * 0.4,
      F[oo + O.PY] + F[oo + O.HY] + 0.05,
      F[oo + O.PZ] + dz * 0.4,
      ch ? 0.12 : 0.1,
      ch ? 1.2 : 0.3,
      { kind: ch ? K.CHARGE : K.DECOY, group: 1, friction: 0.6, restitution: 0.25, linDamp: 0.4, angDamp: 3 },
    );
    w.setVel(b, dx * v * INV_SQRT2, v * INV_SQRT2, dz * v * INV_SQRT2);
    const e = { t: ch ? 'charge' : 'decoy', b, st: ST.OK, fuse: -1, hits: 0, life: 0, id: s.ents.length };
    s.ents.push(e);
    w.I[b * NI + IO.OW] = e.id;
    if (ch) s.ammo.charge--;
    else s.ammo.decoy--;
    s.res.actor = b;
    s.res.proj = b;
  } else if (verb === VERB.SHOVE) {
    faceBody(w, ob, dx, dz);
    const out = [0, 0];
    // the reach is felt along five lines, chest and waist high and a hand to either side, so a push cannot slip between a guard's legs
    let hb = -1,
      hbT = 1e9;
    for (const c of [
      [0.4, 0],
      [0, 0],
      [0.4, 0.15],
      [0.4, -0.15],
      [0, 0.15],
    ]) {
      w.raycast(
        F[oo + O.PX] - dz * c[1],
        F[oo + O.PY] + F[oo + O.HY] * c[0],
        F[oo + O.PZ] + dx * c[1],
        dx,
        0,
        dz,
        0.26 + 1.3,
        ob,
        -1,
        out,
      );
      if (out[1] >= 0 && out[0] < hbT) {
        hbT = out[0];
        hb = out[1];
      }
    }
    if (hb >= 0 && !(w.I[hb * NI + IO.FL] & FL.F_STATIC)) {
      const imp = 110 * (1 + s.up.shove);
      w.wakeIsland(hb);
      w.applyImpulse(hb, dx * imp, imp * 0.12, dz * imp);
      const he = entOfBody(g, hb),
        quiet = he && isG(he) && canAct(he) && behind(g, he, F[oo + O.PX], F[oo + O.PZ]); // a shove from behind makes no sound
      hitEntity(g, hb, imp, ob, 'shove');
      if (!quiet) noise(g, F[oo + O.PX] + dx, F[oo + O.PZ] + dz, 4, 'shove');
      else s.res.hush = he.id;
      s.res.firstHit = hb;
    }
    w.wake(ob);
  } else if (verb === VERB.HIDE) {
    if (o.hidden >= 0 && s.ents[o.hidden].t === 'box') {
      popBox(g, s.ents[o.hidden]);
    } else if (o.hidden >= 0) {
      // climb out
      const cb = s.ents[o.hidden].b;
      const cx = F[cb * S + O.PX],
        cz = F[cb * S + O.PZ];
      const ex = len > 0.05 ? dx : 0,
        ez = len > 0.05 ? dz : -1;
      w.I[ob * NI + IO.FL] |= FL.F_ACTIVE;
      w.setPos(ob, cx + ex * 1.15, 0.87, cz + ez * 1.15);
      w.setVel(ob, 0, 0, 0);
      o.hidden = -1;
      w.order[w.nOrder++] = ob; // re-enter broadphase
    } else {
      const h = opNear(g, ['hollow'], 1.7);
      if (o.stance) setStanceBody(g, o, 0);
      o.hidden = h.id;
      w.remove(ob);
      removeFromOrder(w, ob);
      w.wake(h.b);
    }
  } else if (verb === VERB.BOX) {
    // the carried cardboard box: Moth crouches under it. It is light, so any real knock takes it off.
    if (o.stance !== STANCE.CROUCH) setStanceBody(g, o, STANCE.CROUCH);
    const x = F[oo + O.PX],
      z = F[oo + O.PZ],
      q = [F[oo + O.QW], F[oo + O.QX], F[oo + O.QY], F[oo + O.QZ]];
    w.remove(ob);
    removeFromOrder(w, ob);
    const b = w.addBox(x, 0.425, z, 0.42, 0.42, 0.42, 45, {
      kind: K.BOX,
      lockTilt: true,
      friction: 0.6,
      restitution: 0,
      group: 1,
      angDamp: 4,
      q,
    });
    const e = { t: 'box', b, st: ST.OK, mv: 0, id: s.ents.length };
    s.ents.push(e);
    w.I[b * NI + IO.OW] = e.id;
    o.hidden = e.id;
    s.res.actor = b;
    if (!s.boxMsg) {
      s.boxMsg = 1;
      radio(g, 'HALDEN', 'A cardboard box. On an ice sheet. Fine. Hold still when they look your way.');
    }
  } else if (verb === VERB.SEARCH) {
    // open a cache: one point, a little noise, and what is inside goes in the pack
    const c = cacheNear(g),
      nm = (o.name || 'Moth').toUpperCase();
    noise(g, F[oo + O.PX], F[oo + O.PZ], PACK.searchNoise, 'search');
    if (s.yard) {
      const fnd = scavSearch(g, o, c),
        L = boxItems(c);
      s.open = c.id;
      c.seen = 1;
      radio(
        g,
        nm,
        (L.length
          ? (c.t === 'zdead' ? 'Its pockets: ' : 'Open. ') +
            L.map((it) => (it.n > 1 ? it.n + ' ' : '') + itemName(it).toLowerCase()).join(', ') +
            '.'
          : 'Empty.') + (fnd.length ? ' Tucked away: ' + fnd.map((it) => itemName(it).toLowerCase()).join(', ') + '.' : ''),
      );
    } // the yard: it opens, and what moves where is chosen on the screen
    else {
      c.st = ST.DOWN;
      if (c.loot === 'aid') {
        s.kit.tools.bandage = (s.kit.tools.bandage | 0) + TOOL.bandage.dur;
        const n = Math.min(1, PACK.cap - (o.load | 0));
        if (n > 0) {
          s.loot.med += n;
          o.load = (o.load | 0) + n;
        }
        radio(g, nm, 'Three bandages' + (n > 0 ? ' and one medicine.' : '. The medicine stays, my pack is full.'));
      } else if (c.loot === 'tool') {
        s.kit.tools[c.tool] = (s.kit.tools[c.tool] | 0) + TOOL[c.tool].dur;
        radio(g, nm, 'A ' + TOOL[c.tool].n.toLowerCase() + '. Good for ' + TOOL[c.tool].dur + ' pulls.');
        if (c.wpn) {
          const ok = takeWeapon(s, o, c.wpn);
          radio(
            g,
            nm,
            ok
              ? 'And a ' + WPN[c.wpn].n.toLowerCase() + '. In my kit.'
              : 'And a ' + WPN[c.wpn].n.toLowerCase() + ', but I have no room for it.',
          );
          if (ok) c.wpn = null;
        }
      } else if (c.loot === 'ammo' && !s.old) {
        const k = c.id % 3,
          A = s.kit.ammo;
        if (k === 0) {
          A.a22 += 4;
          radio(g, nm, 'Four .22 rounds.');
        } else if (k === 1) {
          A.shell += 2;
          A.a38 += 2;
          s.kit.thr.brick++;
          radio(g, nm, 'Two shells, two .38 rounds and a brick.');
        } else {
          A.bolt += 2;
          A.rf += 1;
          s.kit.thr.flare++;
          radio(g, nm, 'Two bolts, a rifle round and a flare.');
        }
      } else if (c.loot === 'ammo') {
        s.ammo.dart += 2;
        s.ammo.rifle += 2;
        radio(g, nm, 'Ammunition. Two darts, two rifle rounds.');
      } else if (c.loot === 'info') {
        s.loot.info++;
        radio(g, nm, 'Papers. A map with marks on it. Camp will want this.');
      } else {
        const n = Math.min(c.n, PACK.cap - (o.load | 0));
        if (n <= 0) {
          c.st = ST.OK;
          radio(g, nm, 'My pack is full. ' + LOOTN[c.loot] + ' stays here.');
        } else {
          s.loot[c.loot] += n;
          o.load = (o.load | 0) + n;
          if (n < c.n) {
            c.n -= n;
            c.st = ST.OK;
          }
          radio(
            g,
            nm,
            LOOTN[c.loot] +
              ', ' +
              n +
              '. Pack ' +
              o.load +
              ' of ' +
              PACK.cap +
              '.' +
              (o.load > PACK.free ? ' It slows me.' : ''),
          );
        }
      }
    }
  } else if (verb === VERB.MED) {
    const nm = (o.name || 'Moth').toUpperCase();
    s.loot.med--;
    if (o.load > 0) o.load--;
    else {
      const p = opsOf(g).find((c) => c !== o && c.load > 0);
      if (p) p.load--;
    }
    if (o.sick >= 0) {
      o.sick = -1;
      o.sickT = null;
      radio(g, nm, 'Medicine in. The bite is clean.');
    } else {
      o.hp = Math.min(3, (o.hp | 0) + 1);
      radio(g, nm, 'Patched up.');
    }
  } else if (verb === VERB.BAND) {
    /* a bandage on the worst bleeding: pressed and wrapped well enough to stop it, or only slowed, by his Medicine skill */
    s.kit.tools.bandage--;
    const wd = o.wounds.filter((x) => x.bl > 0).sort((a, b) => b.bl - a.bl)[0],
      ok = roll(s) < 0.5 + (o.sk.med | 0) / 200;
    if (wd) {
      wd.bl = ok ? 0 : wd.bl * 0.6;
      radio(
        g,
        'YOU',
        (ok ? 'Bandaged the ' : 'Bandage on the ') + OPPN[wd.part] + (ok ? '. Bleeding stopped.' : '. Still seeping.'),
      );
    }
  } else if (verb === VERB.PRY) {
    const c = pryT(g),
      f = pryForce(g, o, roll(s)),
      od = c.door * S;
    s.kit.tools.crowbar--;
    faceBody(w, ob, -c.nx, -c.nz);
    s.pry = { c: c.id, o: o.id, n: PRY.steps, hand: f.hand, tip: f.tip, x0: F[od + O.PX], z0: F[od + O.PZ] };
    w.wake(c.door);
  } else if (verb === VERB.LIFT) {
    const c = liftT(g);
    s.lift = liftStart(g, c, o, roll(s));
    faceBody(w, ob, s.lift.ax, s.lift.az);
    w.wake(s.lift.b);
  } else if (verb === VERB.LEAVE) {
    endMission(g, true);
  } else if (verb === VERB.FREE) {
    const p = opNear(g, ['prisoner'], 1.8, (e) => e.st === ST.BOUND);
    p.st = ST.FREE;
    radio(g, 'VARGA', 'You came. My legs are frozen — you will have to drag me.');
    radio(g, 'HALDEN', 'Drag her to a landing zone. Dragging is slow and loud. Mind the cones.');
  } else if (verb === VERB.GRAB) {
    holdEnt(g, grabT(g), o, 'grab');
  } else if (verb === VERB.HOLDUP) {
    const e = holdT(g);
    faceBody(w, ob, px(g, e.b) - F[oo + O.PX], pz(g, e.b) - F[oo + O.PZ]);
    holdEnt(g, e, o, 'hold');
  } else if (verb === VERB.CHOKE) {
    const e = chokeT(g);
    armsTo(w, e, 0);
    e.held = 0;
    stunEnt(g, e, 'choke', ob);
    e.stun = CLOSE.chokeStun;
    s.res.hush = e.id;
  } else if (verb === VERB.TALK) {
    question(g, talkT(g));
  } else if (verb === VERB.TAG) {
    tgt.tag = 1;
    s.tagged = 1;
  } else if (verb === VERB.WATCH) {
    s.watch = 1;
  } else if (verb === VERB.SYNC) {
    // Moth's dart goes for the head of the tagged enemy aimed at; Rook's round goes for the body of the nearest other tagged enemy he can see, or the same one
    const r = rookOf(g);
    let t2 = null,
      bd = 1e18;
    for (const e of s.ents) {
      if (e === tgt || !e.tag || !tagLive(e) || !shotClear(g, r[0], e)) continue;
      const ddx = px(g, e.b) - px(g, r[0].b),
        ddz = pz(g, e.b) - pz(g, r[0].b),
        d = ddx * ddx + ddz * ddz;
      if (d < bd) {
        bd = d;
        t2 = e;
      }
    }
    if (!t2) t2 = tgt;
    const b = fireShot(g, o, 'dart', dx, dz, partBody(g, tgt, 1));
    fireShot(g, r[0], 'rifle', 0, 1, partBody(g, t2, 2));
    s.aps[r[1]] -= 2;
    s.res.actor = b;
    s.res.proj = b;
  }
  s.ap -= vcost(g, verb) + extra;
  return true;
}
// take the box off: Moth reappears crouched where the box stood
function popBox(g, e) {
  const s = g.s,
    w = g.w,
    o = wearer(g, e.id) || op(g);
  if (e.st !== ST.OK) return;
  const x = px(g, e.b),
    z = pz(g, e.b);
  e.st = ST.GONE;
  w.remove(e.b);
  removeFromOrder(w, e.b);
  if (o.hidden === e.id) {
    w.I[o.b * NI + IO.FL] |= FL.F_ACTIVE;
    w.setPos(o.b, x, STN_H[o.stance | 0][1] + 0.002, z);
    w.setVel(o.b, 0, 0, 0);
    o.hidden = -1;
    w.order[w.nOrder++] = o.b;
  }
}
function removeFromOrder(w, b) {
  let k = 0;
  for (let i = 0; i < w.nOrder; i++) if (w.order[i] !== b) w.order[k++] = w.order[i];
  w.nOrder = k;
}
