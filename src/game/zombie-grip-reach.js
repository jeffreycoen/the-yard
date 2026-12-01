// game.js, part: the zombie's hands taking hold, reaching, the lunge and leaning in to bite. The parts are joined in the order src/sources.json lists and share one scope.
// its hands and teeth on him, read from the contacts its world just solved, then the holds pulling both bodies
function zHold(g, cw, m) {
  const s = g.s,
    o = op(g),
    e = s.ents[m.eid != null ? m.eid : s.zIdx];
  if (!o || !alive(o) || !e || e.st === ST.DOWN || s.peace) return;
  opBody(o);
  const F = g.w.F,
    ob = o.b * S,
    hand = { 19: 'L', 20: 'R' };
  m.hold = m.hold || {};
  const inP = zAtHide(g, e); // (version 120) the place he is shut in, if it knows he is in there: its hands take hold of that too (hide.js)
  for (const c of cw.contacts) {
    const b = c.b;
    if (!b) continue;
    const onHim = b.ext === o.b,
      tb = onHim ? o.b : inP && b.ext != null && inP.parts.indexOf(b.ext) >= 0 ? b.ext : -1;
    if (tb < 0) continue;
    const li = m.links.indexOf(c.a);
    if (!onHim) {
      if (hand[li] && !m.hold[hand[li]] && !(s.steps < (m['free' + hand[li]] | 0))) {
        const sd = hand[li],
          j = zJ(m, sd + 'elbow'),
          sh = zJ(m, sd + 'armSwing');
        if (!j || j.torn || sh.torn) continue;
        const str = Math.min(sh.hP != null ? sh.hP : 1, j.hP != null ? j.hP : 1, j.jHealth != null ? j.jHealth : 1);
        if (str <= 0.05) continue;
        const G0 = hideGripAt(g, inP, tb, c.p.x * MS, c.p.y * MS, c.p.z * MS);
        if (!G0) continue; // a flat face: nothing to close its hand on
        m.hold[sd] = { li, lp: zLocal(c.a, c.p), tb: G0.tb, pl: G0.pl, str, part: null };
        if (inP.k === 'carton') inP.wear = Math.min(0.999, (inP.wear || 0) + BOXW.grab); // (version 132) a hand closing on the board tears it; worn through, it comes off him (hideStep)
        if (!inP.heldSaid || s.steps - inP.heldSaid > 1200) {
          inP.heldSaid = s.steps;
          radio(g, 'YOU', 'One of them has hold of the ' + hidePartName(inP, G0.tb) + '!');
        }
      }
      continue;
    }
    if (hand[li] && !m.hold[hand[li]] && !(s.steps < (m['free' + hand[li]] | 0))) {
      const sd = hand[li],
        j = zJ(m, sd + 'elbow'),
        sh = zJ(m, sd + 'armSwing');
      if (!j || j.torn || sh.torn) continue; // a torn arm takes no hold
      const str = Math.min(sh.hP != null ? sh.hP : 1, j.hP != null ? j.hP : 1, j.jHealth != null ? j.jHealth : 1);
      if (str <= 0.05) continue;
      const hx = c.p.x * MS,
        hy = c.p.y * MS,
        hz = c.p.z * MS;
      m.nGrab = (m.nGrab | 0) + 1;
      m.hold[sd] = {
        li,
        lp: zLocal(c.a, c.p),
        off: [hx - F[ob + O.PX], hy - F[ob + O.PY], hz - F[ob + O.PZ]],
        str,
        part: opPart(g, o, hx, hy, hz),
      };
      if (!m['said' + sd] || s.steps - m['said' + sd] > 120)
        radio(g, 'YOU', 'It has my ' + OPPN[m.hold[sd].part] + '!');
      m['said' + sd] = s.steps;
    }
    if (li === 16 && s.steps - (e.biteAt | 0) > OPB.biteCd) {
      e.biteAt = s.steps;
      m.nBite = (m.nBite | 0) + 1;
      const part = opPart(g, o, c.p.x * MS, c.p.y * MS, c.p.z * MS);
      opWound(g, o, part, 25, OPB.bBite, 'bite');
      opInfect(g, o);
      s.hits = (s.hits | 0) + 1;
    }
  }
  const dts = DT / MSUB;
  for (const sd in m.hold) {
    const h = m.hold[sd];
    if (!h) continue;
    if (h.tb != null && h.tb !== o.b) {
      // (version 120) a hand on a panel of the place he is in: the same grip, pulling hand and panel together (hide.js)
      if (!inP || inP.parts.indexOf(h.tb) < 0 || !zHoldPanel(g, m, h, dts)) {
        m.hold[sd] = null;
        m['free' + sd] = s.steps + 30;
      }
      continue;
    }
    const L = m.links[h.li],
      pw = zWorld(L, h.lp),
      px = pw.x * MS,
      py = pw.y * MS,
      pz = pw.z * MS;
    const tx = F[ob + O.PX] + h.off[0],
      ty = F[ob + O.PY] + h.off[1],
      tz = F[ob + O.PZ] + h.off[2],
      dx = tx - px,
      dy = ty - py,
      dz = tz - pz;
    const rx = pw.x - L.pos.x,
      ry = pw.y - L.pos.y,
      rz = pw.z - L.pos.z,
      vhx = (L.v.x + L.w.y * rz - L.w.z * ry) * MRS,
      vhy = (L.v.y + L.w.z * rx - L.w.x * rz) * MRS,
      vhz = (L.v.z + L.w.x * ry - L.w.y * rx) * MRS;
    const mo = 1 / Math.max(1e-6, F[ob + O.IM]),
      cD = 2 * Math.sqrt(OPB.k * Math.min(mo, 4));
    let fx = OPB.k * dx + cD * (F[ob + O.VX] - vhx),
      fy = OPB.k * dy + cD * (F[ob + O.VY] - vhy),
      fz = OPB.k * dz + cD * (F[ob + O.VZ] - vhz);
    const fm = Math.hypot(fx, fy, fz),
      cap = OPB.gripN * h.str;
    if (fm > cap) {
      fx *= cap / fm;
      fy *= cap / fm;
      fz *= cap / fm;
      const st = Math.hypot(dx, dy, dz),
        keep = cap / OPB.k;
      if (st > keep) {
        h.slide = (h.slide || 0) + (st - keep);
        if (h.slide > OPS.slide) {
          h.slide = 0;
          opScratch(g, o, h.part, sd, m);
        }
        const q = keep / st;
        h.off[0] = px + dx * q - F[ob + O.PX];
        h.off[1] = py + dy * q - F[ob + O.PY];
        h.off[2] = pz + dz * q - F[ob + O.PZ];
      }
      h.strain = (h.strain || 0) + dts;
    } /* pulled past its grip, the hand slides along him rather than letting go at once */ else
      h.strain = Math.max(0, (h.strain || 0) - dts * 0.5);
    {
      const hb = o.b * S,
        ax = Math.abs(px - F[hb + O.PX]) - F[hb + O.HX],
        ay = Math.abs(py - F[hb + O.PY]) - F[hb + O.HY],
        az = Math.abs(pz - F[hb + O.PZ]) - F[hb + O.HZ],
        gap = Math.hypot(Math.max(0, ax), Math.max(0, ay), Math.max(0, az));
      if (gap > OPB.tearGap || h.strain > OPB.tire) {
        opScratch(g, o, h.part, sd, m);
        if (!alive(o)) return;
        m.hold[sd] = null;
        m['free' + sd] = s.steps + 45;
        radio(g, 'YOU', 'Tore free of its ' + (sd === 'L' ? 'left' : 'right') + ' hand.');
        continue;
      }
    } /* it loses the hold only when its hand is torn off him, or after straining at the limit of its grip for OPB.tire seconds */
    const jx = fx * dts,
      jy = fy * dts,
      jz = fz * dts; // the impulse this step: onto the hand toward him, and the same back onto him
    F[ob + O.VX] -= jx * F[ob + O.IM];
    F[ob + O.VY] -= jy * F[ob + O.IM];
    F[ob + O.VZ] -= jz * F[ob + O.IM];
    g.w.wake(o.b);
    const Jx = jx / MIMP,
      Jy = jy / MIMP,
      Jz = jz / MIMP;
    L.v.x += Jx * L.invM;
    L.v.y += Jy * L.invM;
    L.v.z += Jz * L.invM;
    const tqx = ry * Jz - rz * Jy,
      tqy = rz * Jx - rx * Jz,
      tqz = rx * Jy - ry * Jx,
      I = L.invIw;
    L.w.x += I[0] * tqx + I[1] * tqy + I[2] * tqz;
    L.w.y += I[3] * tqx + I[4] * tqy + I[5] * tqz;
    L.w.z += I[6] * tqx + I[7] * tqy + I[8] * tqz;
  }
}
function zLocal(L, p) {
  const R = L.R,
    dx = p.x - L.pos.x,
    dy = p.y - L.pos.y,
    dz = p.z - L.pos.z;
  return {
    x: R[0] * dx + R[1] * dy + R[2] * dz,
    y: R[3] * dx + R[4] * dy + R[5] * dz,
    z: R[6] * dx + R[7] * dy + R[8] * dz,
  };
}
function zWorld(L, q) {
  const R = L.R;
  return {
    x: L.pos.x + R[0] * q.x + R[3] * q.y + R[6] * q.z,
    y: L.pos.y + R[1] * q.x + R[4] * q.y + R[7] * q.z,
    z: L.pos.z + R[2] * q.x + R[5] * q.y + R[8] * q.z,
  };
}
// reaching: close to him and on its feet, its arms come up and forward at him with muscle in them, elbows a little bent; the hands find him by touch
function zReach(g, e, m) {
  const o = op(g);
  if (!o) return;
  const F = g.w.F,
    d = Math.hypot(F[o.b * S] / MS - m.links[13].pos.x, F[o.b * S + 2] / MS - m.links[13].pos.z) * MS,
    near = d < OPB.reach && Mx.mechFallen(m) === false && !g.s.peace;
  for (const sd of ['L', 'R']) {
    const j = zJ(m, sd + 'armSwing'),
      el = zJ(m, sd + 'elbow');
    if (!j || j.torn) continue;
    if (near) {
      if (!j._kp0) j._kp0 = [j.kp, j.kd, j.tauMax];
      j.kp = (ZC.sh * 0.5) / 0.3;
      j.kd = 0.1 * j.kp;
      j.tauMax = ZC.sh * 0.5;
      j.target = -1.35 + (m.bow ? Math.max(0, m.bow.angle) : 0);
      const hp = m.hold && m.hold[sd],
        pe = hp && hp.tb != null && hp.tb !== o.b ? zAtHide(g, e) : null;
      if (pe) {
        // (version 120) its hand on the place he is in: it heaves a lid (or the box's top) up, and pulls a door or a wall back toward itself, with all
        // the arm has (hide.js). The arm angles are my choice; what comes of them is the joints' strength against what holds the panel
        const up = hp.tb === pe.door ? HIDEK[pe.k].hg === 'lid' : hp.tb === pe.parts[0] && pe.k === 'carton';
        j.tauMax = ZC.sh;
        j.target = up ? -2.4 : -0.5;
        if (el && !el.torn) el.target = up ? -0.2 : -1.6;
      } else {
        // (version 120) knowing he is under a lid, it reaches over the top for it rather than at the front (my angle)
        const pl = zAtHide(g, e);
        if (pl && HIDEK[pl.k].hg === 'lid') j.target -= 0.45;
        if (el && !el.torn) el.target = -0.35;
      }
      j.ovr = j.target;
    } /* reaching level at him: the bow already carries the shoulder forward by its angle */ else if (j._kp0) {
      [j.kp, j.kd, j.tauMax] = j._kp0;
      j._kp0 = null;
      j.target = 0;
      j.ovr = null;
      if (el) el.target = ZD.elbowT;
    }
  }
}
// THE LUNGE (version 59): coldsnap's leap, the machine's own crouch, piston drive from its gas store, flight and cushioned landing, aimed at where its prey
// will be when it lands (his speed times the time a leap takes). It lunges when he is between ZL.min and ZL.max metres away and the store can pay; to leap it
// must first come to a stand, as coldsnap's machine must. While it crouches it keeps re-aiming. The window, lead time and wait between lunges are my numbers.
const ZL = { on: 1, min: 1.5, max: 3.2, lead: 1.1, cd: 150, stopMax: 90 };
function zLunge(g, e, m) {
  const s = g.s,
    o = op(g);
  if (!ZL.on || e.noRise || (s.yard && !e.noticed) || !o || !alive(o) || s.peace || !s.yard) {
    e.lunge = 0;
    return false;
  }
  const zw = s.zw,
    F = g.w.F,
    ob = o.b * S;
  const aim = () => {
    const T = ZL.lead,
      tx = (F[ob] + F[ob + O.VX] * T) / MS,
      tz = (F[ob + 2] + F[ob + O.VZ] * T) / MS,
      hx = m.hull.pos.x,
      hz = m.hull.pos.z,
      dx = tx - hx,
      dz = tz - hz,
      d = Math.hypot(dx, dz),
      mx = ZL.max / MS;
    return d > mx ? [hx + (dx * mx) / d, hz + (dz * mx) / d] : [tx, tz];
  };
  if (m.leap) {
    if (m.leap.phase === 'crouch') {
      const [tx, tz] = aim(),
        sv = Mx.mechLeapSolve(zw, m, tx, tz);
      if (sv.ok) {
        m.leap.tgt = { x: tx, z: tz };
        m.leap.d = sv.d;
        m.leap.rho = sv.rho;
        m.leap.v0S = sv.v0;
        m.leap.tgtY = sv.tgtY;
      }
    }
    return true;
  }
  const d = Math.hypot(F[ob] / MS - m.hull.pos.x, F[ob + 2] / MS - m.hull.pos.z) * MS;
  if (e.lunge) {
    e.lunge++;
    if (d > ZL.max + 0.5 || d < ZL.min * 0.7 || e.lunge > ZL.stopMax) {
      e.lunge = 0;
      e.lungeAt = s.steps;
      return false;
    }
    if (m.state.mode === 'STAND') {
      const [tx, tz] = aim();
      if (Mx.mechLeap(zw, m, tx, tz)) {
        e.lunge = 0;
        e.lungeAt = s.steps;
        e.nLunge = (e.nLunge | 0) + 1;
        return true;
      }
    }
    Mx.mechCommand(m, { travel: 0, lateral: 0 });
    return true;
  }
  if (d < ZL.min || d > ZL.max || s.steps - (e.lungeAt == null ? -1e9 : e.lungeAt) < ZL.cd || m.state.aboutFace)
    return false;
  const [tx, tz] = aim();
  if (!Mx.mechLeapSolve(zw, m, tx, tz).ok) return false;
  e.lunge = 1;
  Mx.mechCommand(m, { travel: 0, lateral: 0 });
  return true;
}
// LEANING IN TO BITE (version 59): close to its prey it bows forward from the waist's bend, the head first, pointing its upper body at his neck and shoulders,
// so the head can reach him without its hands holding him first. The bite lands when the head touches him, as before. ZB.dist and the aim height are my numbers.
const ZB = { dist: 1.7, top: 0.25, max: 1.5, more: 0.35, bal: 0.05, balH: 0.3, ease: 2.0, out: 0.5 }; // bal, balH, ease, out (version 82): the weight ahead of its feet it allows free and while holding him (m), and how fast the bow eases back and lets out (rad/s); my numbers
function zLean(g, e, m) {
  const j = m.bow;
  if (!j) return;
  const o = op(g);
  let tg = 0;
  if (o && alive(o) && !g.s.peace && !Mx.mechFallen(m) && !m.leap) {
    const F = g.w.F,
      ob = o.b * S,
      pv = m.bowB.pos,
      hx = F[ob] / MS - pv.x,
      hz = F[ob + 2] / MS - pv.z,
      D = Math.hypot(hx, hz),
      dm = D * MS;
    if (dm < ZB.dist) {
      const ty = (F[ob + O.PY] + F[ob + O.HY] - ZB.top) / MS - pv.y,
        hd = m.links[16].pos,
        L = Math.hypot(hd.x - pv.x, hd.y - pv.y, hd.z - pv.z);
      /* the bow that puts the head over the point: the head swings on a circle of radius L about the bend; it bows until the head is as far out as he is, or as low as his neck */
      const want = Math.atan2(Math.min(D, L), Math.max(0.05, ty)),
        fw = Math.cos(zYaw(m)) * hz + Math.sin(zYaw(m)) * hx;
      const late = g.s.steps - (e.biteAt | 0) > OPB.biteCd;
      e.bowX =
        fw > 0 && late
          ? Math.min(ZB.max, (e.bowX || 0) + ZB.more / 60)
          : Math.max(
              0,
              (e.bowX || 0) - 2 / 60,
            ); /* its head has not met him: it bows on further, a little more each moment, until its teeth find something or it can bow no more */
      tg = fw > 0 ? Math.max(0, Math.min(ZB.max, want + e.bowX)) : 0;
      const balTol =
        m.hold && Object.values(m.hold).some(Boolean) ? ZB.balH : ZB.bal; /* holding him it may lean on him further */
      if (balTol) {
        // (version 82) it bows only as far as its feet can carry: when its weight is further ahead of the middle of its feet than ZB.bal metres it eases the bow
        // back, and lets it out again as its weight comes back. Bowed to 1.5 rad with its arms out its weight ran 0.3 m and more ahead of its feet and it fell.
        let M = 0,
          cx = 0,
          cz = 0;
        for (const b of m.links) {
          M += b.mass;
          cx += b.mass * b.pos.x;
          cz += b.mass * b.pos.z;
        }
        const fL = m.links[6].pos,
          fR = m.links[12].pos,
          yw = zYaw(m),
          ahead = ((cx / M - (fL.x + fR.x) / 2) * Math.sin(yw) + (cz / M - (fL.z + fR.z) / 2) * Math.cos(yw)) * MS;
        e.bowCap =
          ahead > balTol
            ? Math.max(0.15, (e.bowCap == null ? tg : e.bowCap) - ZB.ease / 60)
            : Math.min(ZB.max, (e.bowCap == null ? ZB.max : e.bowCap) + ZB.out / 60);
        tg = Math.min(tg, e.bowCap);
      }
    } else e.bowX = 0;
  }
  j.target = tg * (ZB.sgn || 1);
  e.bow = tg;
}
function zJit(s, n) {
  /* a stroke's wobble, from the game's seed and the stroke's count: no draw from the game's own stream */ const out =
    [];
  let h = ((s.seed | 0) ^ Math.imul(n + 1, 0x9e3779b1)) >>> 0;
  for (let i = 0; i < 3; i++) {
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
    h = (h ^ (h >>> 12)) >>> 0;
    out.push(1 + ZC.jit * ((h / 4294967296) * 2 - 1));
  }
  return out;
}
function zJ(m, n) {
  if (!m._jn) {
    m._jn = {};
    for (const j of m.joints) m._jn[j.name] = j;
  }
  return m._jn[n];
}
