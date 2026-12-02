// game.js, part: the physics step, resolving actions, bites, and ending turns and missions. The parts are joined in the order src/sources.json lists and share one scope.
// =============================== RESOLUTION =================================
const MAX_RES = 900;
function tick(g) {
  const s = g.s,
    w = g.w,
    F = w.F,
    I = w.I,
    r = s.res;
  if (g.zbg && (s.steps | 0) >= g.zbg.due) {
    const J = g.zbg;
    if (!J.done) {
      zJobStep(J);
      if (!J.done) return 'wait';
    }
    g.zbg = null;
    mscale(1);
    J.apply(J.val);
    mscale(0);
  } // its answer is due: used now, or, if not yet worked out, time waits for it
  if (s.yard)
    rigStep(g); /* ropes shot or parted, and how each loose load is moving, before the dead are stepped (rigs.js) */
  if (s.yard) jeepV(g); /* (version 103) how the jeep is moving, for what it does to the dead (jeep.js, rigs.js) */
  zTick(g);
  if (s.yard) {
    airStep(g);
    scentStep(g);
    opBodyStep(g);
  }
  if (s.live && r.kind === 'player') livePause(g);
  mechTick(g);
  if (s.yard) glassCheck(g);
  if (s.yard) {
    mscale(1); // the dead's own scale: the fire reads where their bodies are (it ran at the other machine's scale and placed them 1.8 times too far out)
    vehStep(g);
    mscale(0);
  }
  if (s.board) boardStep(g); // (version 146) getting in or out of the jeep (jeep.js)
  if (s.pry) pryStep(g);
  if (s.busy) busyStep(g);
  if (s.yard) {
    mscale(1);
    trapStep(g);
    mscale(0);
  }
  if (s.lift) liftStep(g);
  if (s.shove) shoveStep(g);
  if (s.walls) wallTell(g);
  if (s.charges) chargeStep(g);
  if (s.walk) walkStep(g);
  else if (s.live && r.slice) stickStep(g);
  if (s.yard) jeepStep(g); /* (version 103) the driver, the engine and the fuel (jeep.js) */
  if (s.hide) hideStep(g); /* (version 109) in a place to hide, or under the box (hide.js) */
  if (s.yard) hideDoors(g); /* (version 120) doors and lids moved at a hand's pace (hide.js) */
  if (s.yard) gunStep(g);
  if (s.burst && (s.steps | 0) >= s.burst.at) {
    const B = s.burst,
      o = op(g),
      wp = s.kit.ready[B.slot];
    if (!o || !alive(o) || !wp || wp.id !== B.wid || !(s.kit.ammo[WPN[B.wid].a] > 0) || !gunOk(g, o)) s.burst = null;
    else {
      gunFire(g, o, B.wid);
      s.kit.ammo[WPN[B.wid].a]--;
      noise(g, px(g, o.b), pz(g, o.b), wpnNoise(wp), 'shot');
      if (--B.n <= 0) s.burst = null;
      else B.at += WPN[B.wid].gap;
    }
  }
  if (s.live && r.slice && s.cool > 0) s.cool--;
  for (const e of s.ents)
    if (e.st === ST.OK && (e.k === 'swing' || e.k === 'brick' || e.wid === 'bottle')) {
      const o = e.b * S;
      e.lv = [F[o + O.VX], F[o + O.VY], F[o + O.VZ]];
    } // what a blow or a thrown thing is doing just before it may strike
  if (s.walls) wallPre(g); /* (version 106) how each piece of wall moves before the step (masonry.js) */
  if (PF.on) {
    const t0 = pfNow();
    w.step();
    PF.yard += pfNow() - t0;
  } else w.step(); /* (version 163) the yard's own world, timed for the frame recorder */
  if (s.walls) wallStep(g); /* (version 106) and what the step did to its mortar */
  if (s.walls || s.stones) wallOnHim(g); /* (version 130) masonry lying on him crushes what it lies on (masonry.js) */
  if (s.stones) {
    stoneStep(g); /* (version 131) coldsnap's field walls: falling stones and burial (stonewall.js) */
    stoneBury(g);
  }
  if (s.yard) stationStep(g); /* (version 115) a pump torn loose spills its petrol */
  r.steps++;
  s.steps++;
  if (s.yard) rigRounds(g); /* a round across a rig's rope (rigs.js) */
  if (s.yard) jeepAfter(g); /* (version 103) out through the gate (jeep.js) */
  if (s.secs) secStep(g); /* (version 187) the whole town: which place he is in, and the area where physics runs (sectors.js) */
  if (s.bellT > 0) bellSwing(g); /* (version 185) the barn's bell ringing on (places.js) */
  if (s.mission) missionAfter(g); /* (version 176) the mission's goal (missions.js) */
  // impacts: noise from contact events, damage from the per-body peak impact this step
  const EV = w.EV;
  for (let k = 0; k < w.nev; k++) {
    const a = EV[k * 6],
      b = EV[k * 6 + 1],
      imp = EV[k * 6 + 2];
    if (g.fx) {
      const ea = entOfBody(g, a),
        eb = entOfBody(g, b),
        pr =
          ea && ea.t === 'proj' && ea.wid && RND[ea.wid]
            ? ea
            : eb && eb.t === 'proj' && eb.wid && RND[eb.wid]
              ? eb
              : null,
        ot = pr === ea ? eb : ea,
        ob = pr === ea ? b : a;
      if (pr && (!ot || (ot.t !== 'zdead' && ot !== op(g))) && (pr.fxn | 0) < 2) {
        pr.fxn = (pr.fxn | 0) + 1;
        const pb = pr.b * S;
        fxPush(g, {
          k: 'hit',
          p: [EV[k * 6 + 3], EV[k * 6 + 4], EV[k * 6 + 5]],
          d: [F[pb + O.VX], F[pb + O.VY], F[pb + O.VZ]],
          ground: isGnd(I[ob * NI + IO.KD]),
          metal: !!(ot && (ot.t === 'car' || ot.t === 'cont' || ot.t === 'locker')),
        });
      }
    } /* a round striking anything but the dead or him: for the page's dust and sparks */
    {
      const ea = entOfBody(g, a),
        eb = entOfBody(g, b);
      if (ea && eb) {
        if (VEHT[ea.t] && eb.t === 'proj' && eb.wid && RND[eb.wid])
          vehHit(g, ea, a, eb, EV[k * 6 + 3], EV[k * 6 + 4], EV[k * 6 + 5]);
        else if (VEHT[eb.t] && ea.t === 'proj' && ea.wid && RND[ea.wid])
          vehHit(g, eb, b, ea, EV[k * 6 + 3], EV[k * 6 + 4], EV[k * 6 + 5]);
      }
    } /* (version 81) a round or fragment on a vehicle: a hole, and what lies behind it (vehicles.js) */
    {
      const ea = entOfBody(g, a),
        eb = entOfBody(g, b),
        fr = ea && ea.t === 'proj' && ea.wid === 'frag' ? ea : eb && eb.t === 'proj' && eb.wid === 'frag' ? eb : null,
        ot = fr === ea ? eb : ea;
      if (fr && ot && ot.t === 'op' && !fr.at) fr.at = [EV[k * 6 + 3], EV[k * 6 + 4], EV[k * 6 + 5]];
    } /* (version 83) where a fragment struck him, from the contact itself. By the time the wound is counted the fragment has bounced a metre or more away, and its place
         then put most wounds on his head and none on his chest */
    {
      const ea = entOfBody(g, a),
        eb = entOfBody(g, b);
      if (ea && eb) {
        if (ea.t === 'glass' && eb.t === 'proj' && eb.wid && RND[eb.wid]) glassRound(g, a, eb);
        else if (eb.t === 'glass' && ea.t === 'proj' && ea.wid && RND[ea.wid]) glassRound(g, b, ea);
      }
    }
    {
      const ea = entOfBody(g, a),
        eb = entOfBody(g, b),
        za = ea && ea.t === 'zdead',
        zb = eb && eb.t === 'zdead',
        pt = za ? eb : zb ? ea : null;
      if (
        pt &&
        pt.wid &&
        !pt.zdone &&
        ((pt.t === 'proj' && ((WPN[pt.wid] && WPN[pt.wid].c === 'gun') || pt.wid === 'frag')) || BLOW[pt.wid])
      )
        zStruck(g, za ? ea : eb, za ? a : b, imp, EV[k * 6 + 3], EV[k * 6 + 4], EV[k * 6 + 5], za ? b : a);
    } // a blow or a thrown thing is worked out however lightly it lands
    if (imp < 1.5) continue;
    let mult = 1;
    const ka = I[a * NI + IO.KD],
      kb = I[b * NI + IO.KD];
    if (ka >= K.MECH && ka <= K.MFOOT && kb !== K.SHELL)
      mechStruck(g, a, imp, EV[k * 6 + 3], EV[k * 6 + 4], EV[k * 6 + 5], b);
    else if (kb >= K.MECH && kb <= K.MFOOT && ka !== K.SHELL)
      mechStruck(g, b, imp, EV[k * 6 + 3], EV[k * 6 + 4], EV[k * 6 + 5], a);
    if ((isGnd(ka) && r.movers.indexOf(b) >= 0) || (isGnd(kb) && r.movers.indexOf(a) >= 0)) continue; // footfalls are covered by the step noise rule
    if (ka === K.DECOY || kb === K.DECOY) mult = 8 * (1 + s.up.decoy);
    if (ka === K.DART || kb === K.DART) mult = 0.6;
    {
      const pa =
        ka === K.SHOT || ka === K.ESHOT ? entOfBody(g, a) : kb === K.SHOT || kb === K.ESHOT ? entOfBody(g, b) : null;
      if (pa && pa.k === 'swing' && WPN[pa.wid].noise === 0) continue;
    } // a knife makes no sound going in
    const rr = Math.min(T.noiseMax, T.noiseK * Math.sqrt(imp)) * mult;
    if (r.kind === 'enemy' && r.verb === -1) continue; // what the station's own people bump into on their rounds alarms nobody
    if (rr > 2 && !(r.hush >= 0 && (I[a * NI + IO.OW] === r.hush || I[b * NI + IO.OW] === r.hush)))
      noise(g, EV[k * 6 + 3], EV[k * 6 + 5], Math.min(rr, 30), 'impact'); // a guard taken from behind is let down without a sound
    if (r.firstHit < 0 && (a === r.actor || b === r.actor) && !isGnd(ka) && !isGnd(kb))
      r.firstHit = a === r.actor ? b : a;
  }
  for (let b = 0; b < w.n; b++) {
    const fl = I[b * NI + IO.FL];
    if (!(fl & FL.F_ACTIVE) || fl & (FL.F_STATIC | FL.F_SLEEP)) continue;
    const o = b * S;
    const imp = F[o + O.IMPACT];
    if (imp > 1) {
      const src = I[b * NI + IO.HIT];
      const sk = src >= 0 ? I[src * NI + IO.KD] : 0;
      // a body moving under its own power is not hurt by what it walks into; only projectiles,
      // the container and the machine can hurt it mid-move. Ground contact hurts only hard falls.
      const mover = r.movers.indexOf(b) >= 0;
      const hurts = mover
        ? sk === K.DART || sk === K.SHOT || sk === K.ESHOT || sk === K.CONT || sk === K.HAULER
        : !isGnd(sk) || imp > 40;
      if (hurts) hitEntity(g, b, imp, src, src >= 0 ? kindName(sk) : 'impact');
    }
    // bites: the dead touching the living
    if (imp > 0.2 && I[b * NI + IO.OW] >= 0) {
      const e = s.ents[I[b * NI + IO.OW]];
      if (e && e.t === 'dead' && e.st === ST.HUNT && I[b * NI + IO.HIT] >= 0) {
        const v = entOfBody(g, I[b * NI + IO.HIT]);
        if (v && v !== e) bite(g, e, v);
      }
    }
    if (F[o + O.PY] < -3) {
      const e = entOfBody(g, b);
      if (e && alive(e) && e.b === b) {
        if (e.t === 'hauler') hitEntity(g, b, 1e9, -1, 'fall');
        killEnt(g, e, 'fall');
      }
    }
    if (F[o + O.PY] < -12) {
      w.remove(b);
      removeFromOrder(w, b);
    }
  }
  if (s.yard)
    for (const e of s.ents)
      if (e.t === 'proj' && e.st === ST.GONE && e.goneAt == null && e.wid && !(I[e.b * NI + IO.FL] & FL.F_ACTIVE)) {
        e.goneAt = s.steps;
        (s.pfree || (s.pfree = [])).push(e.id);
      } /* (version 84) a spent round's places are listed, to be taken again by a later round (firing.js projSlot) */
  // slack joints rub: a rag-doll limb does not spin for ever
  for (const e of s.ents)
    if (e.slack && e.rig)
      for (const p of e.parts) {
        const fl = I[p * NI + IO.FL];
        if (!(fl & FL.F_ACTIVE) || fl & FL.F_SLEEP) continue;
        const o = p * S;
        F[o + O.WX] *= 0.96;
        F[o + O.WY] *= 0.96;
        F[o + O.WZ] *= 0.96;
      }
  // joints torn by sustained load (crushed, pulled apart)
  for (const e of s.ents)
    if (e.rig)
      for (let i = 0; i < 5; i++)
        if (e.limp[i] !== 2 && !w.hingeAlive(e.rig.h[i]) && I[e.b * NI + IO.FL] & FL.F_ACTIVE)
          tearLimb(g, e, i, 'torn');
  // fuses
  for (const e of s.ents) {
    if (e.t === 'drum' && e.fuse >= 0 && e.st === ST.OK) {
      if (e.fuse-- === 0) {
        e.st = ST.GONE;
        const x = px(g, e.b),
          y = py(g, e.b),
          z = pz(g, e.b);
        w.remove(e.b);
        removeFromOrder(w, e.b);
        explode(g, x, y, z, 7 * 1, 16, 'blast-drum');
      }
    } else if (e.t === 'shell' && e.st === ST.OK) {
      e.life++;
      const hb = I[e.b * NI + IO.HIT];
      if (hb >= 0 || F[e.b * S + O.PY] < 0.12 || e.life > 240) {
        e.st = ST.GONE;
        const x = px(g, e.b),
          y = Math.max(0.2, py(g, e.b)),
          z = pz(g, e.b);
        w.remove(e.b);
        removeFromOrder(w, e.b);
        explode(g, x, y, z, e.r, e.kv, 'shell');
      }
    } else if (e.t === 'proj' && e.st === ST.OK && e.ml) {
      if (++e.life > e.ml || I[e.b * NI + IO.HIT] >= 0) {
        e.st = ST.GONE;
        w.remove(e.b);
        removeFromOrder(w, e.b);
      }
    } // a swing ends at what it strikes, or at the end of its reach
    else if (
      e.t === 'proj' &&
      e.st === ST.OK &&
      e.wid === 'frag' &&
      s.yard &&
      I[e.b * NI + IO.HIT] >= 0 &&
      (entOfBody(g, I[e.b * NI + IO.HIT]) || {}).t === 'op'
    ) {
      const ov = entOfBody(g, I[e.b * NI + IO.HIT]),
        fo = e.b * S;
      if (alive(ov) && !s.peace)
        opWound(
          g,
          opBody(ov),
          e.at ? opPart(g, ov, e.at[0], e.at[1], e.at[2]) : opPart(g, ov, F[fo + O.PX], F[fo + O.PY], F[fo + O.PZ]),
          12,
          OPB.bFrag,
          'fragment',
        );
      e.st = ST.GONE;
      w.remove(e.b);
      removeFromOrder(w, e.b);
    } /* a fragment in him: a wound where it struck, and it stays in him */ else if (
      e.t === 'proj' &&
      e.st === ST.OK &&
      e.wid === 'frag' &&
      I[e.b * NI + IO.HIT] >= 0 &&
      !(entOfBody(g, I[e.b * NI + IO.HIT]) || {}).t
    ) {
      e.st = ST.GONE;
      w.remove(e.b);
      removeFromOrder(w, e.b);
    } // a fragment that strikes the ground or a wall stays in it
    else if (e.t === 'proj' && e.st === ST.OK && e.wid && !s.old) {
      if (++e.life > 150 || (e.wid === 'frag' && F[e.b * S + O.PY] < -0.3)) {
        /* (version 92) a fragment that has gone down through the ground is gone: they were still falling, 11 m under the yard, seconds after a burst */
        if (s.zw && RND[e.wid] && !e.zdone && e.wid !== 'frag' && e.by === op(g).id) radio(g, 'MOTH', 'Missed.');
        e.st = ST.GONE;
        w.remove(e.b);
        removeFromOrder(w, e.b);
      }
    } // a spent round is gone after two and a half seconds
    else if (e.t === 'gren' && e.st === ST.OK) {
      {
        const o = e.b * S;
        if (F[o + O.PY] < 0.05) {
          const vh = Math.hypot(F[o + O.VX], F[o + O.VZ]),
            dv = GREN.crr * C.GRAV * DT;
          if (vh > 1e-4) {
            const k = Math.max(0, vh - dv) / vh;
            F[o + O.VX] *= k;
            F[o + O.VZ] *= k;
            F[o + O.WX] *= k;
            F[o + O.WZ] *= k;
            F[o + O.WY] *= k;
          }
        }
      }
      /* (version 85) its fuze is the kind that bursts on impact once armed: GREN.arm steps after it leaves his hand, the first knock it takes sets it off. One that
         has come to rest before it armed lies there and bursts when its time runs out, as before. */
      const knock = GREN.arm > 0 && GREN.fuse - e.fuse >= GREN.arm && F[e.b * S + O.IMPACT] > 0;
      /* on the ground it ploughs the snow: rolling resistance, Crr x weight */ if (e.fuse-- <= 0 || knock) {
        e.st = ST.GONE;
        const x = px(g, e.b),
          y = Math.max(0.05, py(g, e.b)),
          z = pz(g, e.b);
        w.remove(e.b);
        removeFromOrder(w, e.b);
        grenBlast(g, x, y, z, e.by);
      }
    } else if (e.t === 'petrol' && e.st === ST.OK) {
      e.life++;
      if (F[e.b * S + O.IMPACT] > 0 || e.life > 150) {
        e.st = ST.GONE;
        const x = px(g, e.b),
          z = pz(g, e.b);
        w.remove(e.b);
        removeFromOrder(w, e.b);
        if (s.yard) fireBottle(g, x, z);
        else burn(g, x, z);
      }
    } else if (e.t === 'charge' && e.st === ST.OK) {
      e.life++;
      if (e.fuse < 0 && (F[e.b * S + O.IMPACT] > 0 || e.life > 150)) e.fuse = 40;
      if (e.fuse >= 0 && e.fuse-- === 0) {
        e.st = ST.GONE;
        const x = px(g, e.b),
          y = py(g, e.b),
          z = pz(g, e.b);
        w.remove(e.b);
        removeFromOrder(w, e.b);
        explode(g, x, y, z, 5.5 * (1 + s.up.blast), 13, 'blast');
      }
    }
  }
  // hidden operative rides the crate
  for (const o of opsOf(g))
    if (o && o.hidden >= 0) {
      const cb = s.ents[o.hidden].b;
      F[o.b * S + O.PX] = F[cb * S + O.PX];
      F[o.b * S + O.PZ] = F[cb * S + O.PZ];
    }
  if (r.steps % 10 === 0) {
    sightSample(g);
    barkScan(g);
  }
  if (r.steps > 480) {
    // settle: anything left barely moving is put to sleep (welded jitter, slow rolls)
    for (let b = 0; b < w.n; b++) {
      const fl = I[b * NI + IO.FL];
      if (!(fl & FL.F_ACTIVE) || fl & (FL.F_STATIC | FL.F_SLEEP)) continue;
      const o = b * S;
      if (
        F[o + O.VX] ** 2 + F[o + O.VY] ** 2 + F[o + O.VZ] ** 2 < 0.25 &&
        F[o + O.WX] ** 2 + F[o + O.WY] ** 2 + F[o + O.WZ] ** 2 < 4.0
      ) {
        I[b * NI + IO.FL] |= FL.F_SLEEP;
        for (let k = 7; k <= 12; k++) F[o + k] = 0;
      }
    }
  }
  const pending =
    s.ents.some((e) => (e.t === 'drum' || e.t === 'charge' || e.t === 'gren') && e.st === ST.OK && e.fuse >= 0) ||
    s.ents.some((e) => (e.t === 'charge' || e.t === 'shell' || e.t === 'petrol') && e.st === ST.OK);
  const me = mechEnt(g),
    mechBusy = (me && !me.park) || zEnts(g).some((z) => !z.park);
  const done =
    (w.stats.awake === 0 && !pending && !s.pry && !s.lift && !s.shove && !s.board && !s.walk && !mechBusy && r.steps > 2) ||
    (r.slice &&
      r.steps >= r.slice &&
      !s.pry &&
      !s.lift &&
      !s.shove && !s.board &&
      !s.walk &&
      zEnts(g).every((z) => z.park || z.st === ST.DOWN)) || // (version 80) a dead one's body never holds the slice open: it carries on settling in the next slice. Waiting for it to lie still held a slice open up to 800 steps after a kill, with the stick he held then still driving him and the stick he held now ignored
    r.steps >= MAX_RES ||
    s.over; // a slice of running time ends on time: whatever still moves carries on in the next
  if (done) finishResolution(g);
  return done;
}
function kindName(k) {
  return (
    {
      [K.DART]: 'dart',
      [K.SHOT]: 'heavy round',
      [K.ESHOT]: 'rifle',
      [K.CRATE]: 'crate',
      [K.HOLLOW]: 'crate',
      [K.CONT]: 'container',
      [K.OP]: 'slam',
      [K.GUARD]: 'body',
      [K.DEAD]: 'the thawed',
      [K.HAULER]: 'the Hauler',
      [K.WALL]: 'wall',
      [K.DRUM]: 'drum',
      [K.MAST]: 'mast',
      [K.PLATE]: 'armor',
      [K.SHELL]: 'shell',
      [K.MECH]: 'the Walker',
      [K.MLINK]: 'the Walker',
      [K.MFOOT]: 'the Walker',
      [K.GHEAD]: 'body',
      [K.GARM]: 'body',
      [K.GLEG]: 'body',
    }[k] || 'impact'
  );
}
function bite(g, d, v) {
  if (v.t === 'box') {
    const o = wearer(g, v.id);
    if (!o) return;
    popBox(g, v);
    v = o;
  }
  if (v.t === 'op' && g.s.peace) return; // the thawed smell through cardboard
  if (
    !alive(v) ||
    v.t === 'dead' ||
    v.t === 'drum' ||
    v.t === 'proj' ||
    v.t === 'hollow' ||
    v.t === 'tape' ||
    v.t === 'mast' ||
    v.t === 'cont' ||
    v.t === 'hauler' ||
    v.t === 'charge' ||
    v.t === 'decoy' ||
    v.t === 'cache'
  )
    return;
  if (v.sick >= 0 && v.sick !== undefined) return;
  v.sick = v.t === 'op' ? 8 : 3;
  if (v.t === 'op') radio(g, 'HALDEN', 'You were bitten. The sickness turns you in eight turns. Medicine stops it.');
}
function finishResolution(g) {
  walkEnd(g);
  const s = g.s,
    w = g.w,
    r = s.res;
  if (r.steps > s.maxResSteps) s.maxResSteps = r.steps;
  if (r.steps >= MAX_RES) {
    s.capHits++;
    if (g.dbg) {
      const aw = {};
      for (let b = 0; b < w.n; b++) {
        const fl = w.I[b * NI + IO.FL];
        if (fl & FL.F_ACTIVE && !(fl & (FL.F_STATIC | FL.F_SLEEP))) {
          const k = w.I[b * NI + IO.KD];
          aw[k] = (aw[k] | 0) + 1;
        }
      }
      g.dbg.push([
        s.turn,
        r.kind,
        r.verb,
        JSON.stringify(aw),
        s.ents
          .filter(
            (e) =>
              (e.t === 'charge' || e.t === 'shell' || e.t === 'petrol' || (e.t === 'drum' && e.fuse >= 0)) &&
              e.st === ST.OK,
          )
          .map((e) => e.t)
          .join(),
        mechEnt(g) ? mechEnt(g).park : '-',
      ]);
    }
  }
  if (r.drag >= 0) w.cutJoint(r.drag);
  sightSample(g);
  barkScan(g);
  // projectiles are removed once the action ends
  /* (version 85) but not in running time, where an "action" is a slice a thirtieth of a second long: a round or fragment still in flight when the slice ends flies on
     into the next, and is gone when it strikes or after its two and a half seconds. Before, every one in flight was removed at the end of the slice, so a grenade's
     fragments lived one or two steps and were gone before any strike was counted: a thrown grenade did nothing to a zombie beside it. */
  const flyOn = s.yard && s.live && r.slice;
  for (const e of s.ents)
    if ((e.t === 'proj' || e.t === 'decoy') && e.st === ST.OK && !(flyOn && e.t === 'proj' && e.wid)) {
      e.st = ST.GONE;
      w.remove(e.b);
      removeFromOrder(w, e.b);
    }
  // tapes, freeing, extraction
  for (const o of opsOf(g))
    if (o && alive(o)) {
      const ox = px(g, o.b),
        oz = pz(g, o.b);
      for (const e of s.ents)
        if (e.t === 'tape' && e.st === ST.OK) {
          const dx = px(g, e.b) - ox,
            dz = pz(g, e.b) - oz;
          if (dx * dx + dz * dz < 1.6 * 1.6) {
            e.st = ST.GONE;
            w.remove(e.b);
            removeFromOrder(w, e.b);
            s.objectives.tapes++;
            radio(g, 'HALDEN', 'Tape ' + s.objectives.tapes + ' of 3 recovered.');
            if (s.objectives.tapes === 3) objectiveDone(g, 'tapesAll');
          }
        }
    }
  for (const l of g.M.lz) {
    const inLZ = (b) => {
      const dx = px(g, b) - l[0],
        dz = pz(g, b) - l[1];
      return dx * dx + dz * dz < 2.8 * 2.8;
    };
    for (const e of s.ents) {
      if (e.t === 'prisoner' && e.st === ST.FREE && inLZ(e.b)) {
        e.st = ST.GONE;
        w.remove(e.b);
        removeFromOrder(w, e.b);
        s.objectives.varga = 1;
        radio(g, 'HALDEN', 'Varga is with us. She knows this place. Good.');
        objectiveDone(g, 'varga');
      }
      if ((e.t === 'guard' || e.t === 'heavy') && e.st === ST.STUN && inLZ(e.b)) {
        e.st = ST.GONE;
        for (const p of e.parts) {
          if (e.rig && e.rig.p.indexOf(p) >= 0 && e.limp[e.rig.p.indexOf(p)] === 2) continue;
          w.remove(p);
          removeFromOrder(w, p);
        }
        s.reserve++;
        s.objectives.recruits++;
        radio(g, 'HALDEN', 'Recruit aboard. They will wait in reserve.');
      }
    }
  }
  // leaving is the player's own action now (Leave), offered when every living character stands in a green zone
  // mast down?
  const mast = s.ents.find((e) => e.t === 'mast');
  if (mast && mast.st === ST.OK) {
    const top = mast.segs[mast.segs.length - 1];
    if (py(g, top) < 4) {
      mast.st = ST.DOWN;
      s.reinf = -1;
      radio(g, 'HALDEN', 'The radio mast is down. They cannot call for help.');
      objectiveDone(g, 'mast');
    }
  }
  s.res = null;
  if (s.over) return;
  if (s.live && s.phase === 'player') {
    s.lw = null;
    if (s.watch && overwatchFire(g)) return;
    s.ap = AP_MAX;
    s.aps[s.sel] = AP_MAX;
    if (!alive(op(g))) endMission(g, false, 'Rook is dead.');
    return;
  } // with time running there are no turns: the overwatch shot goes as soon as the action's time is up
  if (s.phase === 'player') {
    s.aps[s.sel] = s.ap;
    if (s.ap <= 0 || !alive(op(g))) {
      const k = nextOp(g);
      if (k >= 0) selectOp(g, k);
      else enemyPhase(g, true);
    }
  } else if (s.phase === 'enemy') {
    if (s.watch && overwatchFire(g)) return;
    afterEnemy(g);
  }
}
function nextOp(g) {
  const s = g.s;
  for (let i = 0; i < s.ops.length; i++) if (i !== s.sel && s.aps[i] > 0 && alive(s.ents[s.ops[i]])) return i;
  return -1;
} // another character who can still act
function endMission(g, win, reason) {
  const s = g.s;
  if (s.over) return;
  const sup = supplies(s),
    inf = s.loot.info + s.objectives.tapes,
    side = s.objectives.mast + s.objectives.hauler + (s.objectives.recruits > 0 ? 1 : 0);
  const score =
    300 * sup + 400 * inf + (s.objectives.varga === 1 ? 1000 : 0) + 400 * side - 250 * s.alerts - 10 * s.turn;
  const rank =
    sup + inf === 0 ? 'E' : score >= 4000 ? 'S' : score >= 3000 ? 'A' : score >= 2000 ? 'B' : score >= 1000 ? 'C' : 'D';
  if (!reason)
    reason =
      'Out with ' +
      sup +
      (sup === 1 ? ' supply' : ' supplies') +
      ' and ' +
      inf +
      (inf === 1 ? ' piece' : ' pieces') +
      ' of information' +
      (s.objectives.varga === 1 ? ', and Varga.' : '.');
  s.over = { win, reason, score, rank, side };
}

// =============================== ENEMY PHASE =================================
function endTurn(g) {
  const s = g.s;
  if (s.over || s.pick || s.phase !== 'player' || s.res) return false;
  enemyPhase(g, false);
  return true;
}
