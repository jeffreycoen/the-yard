// app.js, part: the attack along the aim, and time slices while sticks are held. The parts are joined in the order src/sources.json lists and share one scope.
function twinAimDir(g) {
  // world direction of the aim: toward the locked figure, else toward the reticle
  const w = g.w,
    o = Gm.op(g);
  if (!o || !A.ret) return A.aimD || null;
  const lk = A.lock != null ? g.s.ents[A.lock] : null;
  const dx = lk ? w.F[lk.b * S] - w.F[o.b * S] : A.ret[0],
    dz = lk ? w.F[lk.b * S + 2] - w.F[o.b * S + 2] : A.ret[1],
    l = Math.hypot(dx, dz);
  if (l > 0.05) A.aimD = [dx / l, dz / l];
  return A.aimD || null;
}
function twinAimQ(g, dir) {
  // the quantised aim the game takes: at the locked figure, else at the reticle point itself
  const w = g.w,
    o = Gm.op(g),
    lk = A.lock != null ? g.s.ents[A.lock] : null;
  let dx, dz;
  if (lk) {
    dx = w.F[lk.b * S] - w.F[o.b * S];
    dz = w.F[lk.b * S + 2] - w.F[o.b * S + 2];
  } else if (A.ret && Math.hypot(A.ret[0], A.ret[1]) > 0.5) {
    dx = A.ret[0];
    dz = A.ret[1];
  } else {
    dx = dir[0] * 12;
    dz = dir[1] * 12;
  }
  return Gm.quantAim(dx, dz);
}
function heldId(g) {
  const v = twinVerb(g),
    wp = v && !isThr(v) ? g.s.kit.ready[Gm.wSlot(v)] : null;
  return wp ? wp.id : null;
} // the weapon in his hands
function isThr(v) {
  return v === VERB.GREN || v === VERB.PETROL;
} // a thing in hand to throw, not a weapon
function twinVerb(g) {
  const k = g.s.kit,
    i = A.wsel | 0;
  if (i === 2 || i === 3) {
    if (i === 2 ? k.thr.gren > 0 : k.thr.petrol > 0) return i === 2 ? VERB.GREN : VERB.PETROL;
    A.wsel = 0;
    return twinVerb(g);
  }
  if (i === 4) {
    if (k.ready[2]) return VERB.W3;
    A.wsel = 0;
    return twinVerb(g);
  } /* (version 108) 4: the third ready weapon, the silenced rifle */
  return k.ready[i] ? VERB.W1 + i : k.ready[1 - i] ? VERB.W1 + 1 - i : 0;
}
// the spot aimed at, in the world: the locked figure's head, else a standing zombie's chest under the reticle, else the top of whatever is there. Returned as the line from the
// rifle's muzzle: [up or down (hundred-thousandths of a radian), range (cm), direction across the ground x and z (ten-thousandths)], or null without a held rifle
// (version 174) a tagged zombie beyond this many metres is aimed at its chest, not its head, with these guns (Jeff picked "Head when close" for the .45). The .45's
// hold wanders about 0.023 rad either way for his skill: at 4 m that is about 9 cm, and about 45% of rounds land on a head (about 0.16 by 0.2 m); at 6 m 25%,
// at 10 m 10%. Within 4 m the head is a fair try. My number from that; the rifles always aim at the head
const TAGHEAD = { p45: 4 };
function aimSpot(g, dir) {
  const o = Gm.op(g);
  if (!o || !Gm.gunOk(g, o)) return null;
  const w = g.w,
    F = w.F,
    lk = A.lock != null ? g.s.ents[A.lock] : null,
    ob = o.b * S;
  let tx, ty, tz;
  // (version 173) a tagged zombie: its head, where its head is now. An untagged zombie under the reticle: its chest, at the spot under the reticle. Anything
  // else: the top of what is there. No snap either way: the reticle stays where it is put, and the round flies by its own line, sway and wind
  // (Jeff picked "Head when tagged"; before, a tag aimed at the middle of the body and a zombie under the reticle at the crown of its head, so rounds went over)
  const part = (e, seg) => {
    const zm = e && e.t === 'zdead' ? Gm.zOf(g, e) : null,
      cr = zm ? Gm.zCr(zm) : null,
      L = cr ? cr.links.find((b) => b.seg === seg && !(cr.lost && cr.lost[b.nm])) : null;
    return L ? [L.pos.x / 4, L.pos.y / 4, L.pos.z / 4] : null;
  };
  if (lk) {
    const near = TAGHEAD[heldId(g)],
      hp = part(lk, near != null && Math.hypot(F[lk.b * S] - F[ob], F[lk.b * S + 2] - F[ob + 2]) > near ? 'chest' : 'head');
    tx = hp ? hp[0] : F[lk.b * S];
    ty = hp ? hp[1] : F[lk.b * S + 1];
    tz = hp ? hp[2] : F[lk.b * S + 2];
  } else {
    const R = A.ret && Math.hypot(A.ret[0], A.ret[1]) > 0.5 ? A.ret : [dir[0] * 12, dir[1] * 12];
    tx = F[ob] + R[0];
    tz = F[ob + 2] + R[1];
    const hb = w.raycastSolid(tx, 6, tz, 0, -1, 0, 6, o.b);
    ty = hb >= 0 ? 6 - w.rayT : 0;
    const ze = hb >= 0 ? g.s.ents[w.I[hb * NI + IO.OW]] : null,
      cp = ze && Gm.alive(ze) && ze.st !== ST.DOWN ? part(ze, 'chest') : null;
    if (cp) ty = cp[1];
  }
  // (version 173) the line is taken from his eye at the scope (Gm.GUNB.eyeH above the bore's shoulder pocket), as FOCUS takes it: the game tips the bore up to
  // cross it at the range. Before, it was taken from the pocket and, since version 162, landed 7.5 cm high
  const m0 = Gm.gunMuzzle(g, o, heldId(g)),
    m = [m0[0] - m0[3] * 1.2, m0[1] - m0[4] * 1.2 + Gm.GUNB.eyeH, m0[2] - m0[5] * 1.2],
    hx = tx - m[0],
    hz = tz - m[2],
    hl = Math.hypot(hx, hz);
  if (hl < 0.3)
    return null; /* from the shoulder pocket the bore turns about, so the line holds however the rifle is tipped */
  return [
    Math.round(Math.atan2(ty - m[1], hl) * 1e5),
    Math.round(hl * 100),
    Math.round((hx / hl) * 10000),
    Math.round((hz / hl) * 10000),
  ];
}
function twinSlice(g, sv) {
  {
    const o = Gm.op(g);
    if (PRONE_PICK && o && (o.stance | 0) === 2 && sv && Math.hypot(sv[0], sv[1]) >= 90) {
      if (A.upPush == null) A.upPush = performance.now();
      else if (performance.now() - A.upPush > 250) {
        A.upPush = null;
        setStance(0);
      }
    } else A.upPush = null;
  } /* (version 119) lying down, the move stick pushed all the way for a quarter of a second gets him up and off: a push part way crawls. (version 125) Only with PRONE_PICK */
  const c = twinSlice0(g, sv),
    ws = A.wsel | 0,
    slot = ws === 4 ? 2 : ws >= 2 ? A.heldSent : ws; /* a thing to throw selected: the gun in his hands stays */
  if (c && slot != null && slot !== A.heldSent && g.s.kit.ready[slot]) {
    while (c.length < 14) c.push(0);
    c[14] = slot + 1;
    A.heldSent = slot;
  } /* (version 84) the weapon he holds goes to the game with the slice in which it changes, so the body in his hands is that weapon's */
  return c;
}
function twinSlice0(g, sv) {
  const dir = twinAimDir(g),
    fast = true || (Gm.op(g) && Gm.op(g).stk) || A.aimS || A.slow || A.fire || A.fireHeld;
  const rdy =
    A.aimS ||
    A.fire ||
    A.fireHeld ||
    A.focus ||
    chaseOn() /* (version 158) with the chase camera he always faces the aim, so the left stick steps him sideways */ ||
    A.slow ||
    (A.fq && A.fq.length) ||
    performance.now() - (A.readyT || -1e9) < 1200 ||
    (A.lastPT === 'mouse' && !sv) ||
    (A.tagHold &&
      A.lock != null); /* (version 97) a tagged zombie: he keeps facing it while the left stick moves him any way */
  /* he faces the aim only while readying to fire (or on desktop, standing with the mouse); otherwise he faces where he walks */ const c =
    [
      'w',
      fast
        ? 2
        : Gm.LIVE
            .slice /* (version 83) always 2 steps, a thirtieth of a second, so the sticks and buttons are read at least every other step; it was 6, cut to 2 only when the page fell behind */,
      sv ? sv[0] : 0,
      sv ? sv[1] : 0,
      dir && rdy ? Math.round(dir[0] * 100) : 0,
      dir && rdy ? Math.round(dir[1] * 100) : 0,
    ];
  {
    const T = dir && rdy ? aimSpot(g, dir) : null;
    if (T) {
      c.push(0, 0, 0, 0, T[0], T[1]);
      c[4] = T[2];
      c[5] = T[3];
    }
  } /* the rifle goes onto the very spot aimed at: from its muzzle, up or down as well as round */
  let part = 0,
    fire = A.fire || A.fireHeld;
  if (A.fq && A.fq.length && !(g.s.cool > 0)) {
    part = A.fq[0].p;
    fire = 1;
  }
  if (A.mgShot && !(g.s.cool > 0)) {
    const v = twinVerb(g);
    if (v) {
      const M2 = A.mgShot;
      c.length = 6;
      c[4] = Math.round(M2.q[0] / 100);
      c[5] = Math.round(M2.q[1] / 100);
      c.push(v, M2.q[0], M2.q[1], M2.p, M2.fy, M2.fr);
      A.mgShot = null;
      A.fire = 0;
      return c;
    }
    A.mgShot = null;
  } /* a FOCUS shot: along the line picked in the panel */
  if (A.mg) {
    const t2 = g.s.ents[A.mg.t],
      o2 = Gm.op(g);
    if (t2 && o2) {
      const dx = g.w.F[t2.b * S] - g.w.F[o2.b * S],
        dz = g.w.F[t2.b * S + 2] - g.w.F[o2.b * S + 2],
        l = Math.hypot(dx, dz) || 1;
      c[4] = Math.round((dx / l) * 100);
      c[5] = Math.round((dz / l) * 100);
    }
  } /* in FOCUS he brings the rifle onto the target */
  if (fire && dir && !(g.s.cool > 0)) {
    const v = twinVerb(g);
    if (v) {
      const q = A.fq && A.fq.length ? A.fq[0].q : twinAimQ(g, dir);
      if (c.length > 6) {
        c[6] = v;
        c[7] = q[0];
        c[8] = q[1];
        c[9] = part;
      } else c.push(v, q[0], q[1], part);
      if (A.fq && A.fq.length) A.fq.shift();
      A.fire = 0;
      A.kx -= dir[0] * 0.3;
      A.kz -= dir[1] * 0.3;
    }
  }
  if (A.slow) {
    const o3 = Gm.op(g),
      fly = !!o3 && g.s.ents.some((e) => e.t === 'proj' && e.k === 'rifle' && e.st === ST.OK && e.by === o3.id);
    if ((!A.fq || !A.fq.length) && !A.mgShot && !g.s.pf && !g.s.burst && !fly) {
      A.slowT = (A.slowT | 0) + 1;
      if (A.slowT > 1) {
        A.slow = false;
        A.slowT = 0;
        AU.rate = 1;
      }
    } else A.slowT = 0;
  } /* slowed until the shot is off and every round of it has struck or is spent (version 65) */
  {
    const o3 = Gm.op(g);
    if (c[4] || c[5]) A.faceD = [c[4], c[5]];
  } /* no strafe: walking with the left stick turns him the way he walks (version 65's strafe taken out; it was the else branch here that sent his last facing with each slice) */
  return c;
}
function twinAimShow(g) {
  // the aim line on the ground: the game's own preview and chance, drawn as for a tapped aim
  if (A.g.s.live !== 2 || A.focus) return;
  const dir = twinAimDir(g),
    v = twinVerb(g);
  if (!dir || !v) {
    if (A.aim) clearAim();
    return;
  }
  A.verb = v;
  const q = twinAimQ(g, dir);
  A.aim = [q[0], q[1]];
  A.aimW = null;
  A.sticky = false;
  A.part = 0;
}
