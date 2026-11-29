// game.js, part: sight and the cover readout. The parts are joined in the order src/sources.json lists and share one scope.
// =============================== SIGHT =================================
const SIGHT = { calmR: 13, alertR: 22, calmCos: 0.6, alertCos: 0.42 };
function sees(g, e, tb, tx, ty, tz) {
  const w = g.w,
    eb = e.b;
  const ex = px(g, eb),
    ez = pz(g, eb),
    ey = py(g, eb) + (e.rig ? RIG_EYE : 0.7);
  const dx = tx - ex,
    dy = ty - ey,
    dz = tz - ez;
  const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (d < 1e-6) return 0;
  const alertish = e.st === ST.ALERT || e.st === ST.SEARCH;
  const R = alertish ? SIGHT.alertR : SIGHT.calmR;
  if (d > R) return 0;
  const f = fwdOf(w, eb);
  const hd = Math.sqrt(dx * dx + dz * dz) || 1;
  const c = (f[0] * dx + f[2] * dz) / hd;
  if (c < (alertish ? SIGHT.alertCos : SIGHT.calmCos) && d > 1.6) return 0;
  const out = [0, 0];
  const hit = w.raycast(ex, ey, ez, dx / d, dy / d, dz / d, d, eb, tb, out);
  if (hit >= 0) return 0;
  return d;
}
// what one of the dead makes of a living thing at x,y,z: 2 it knows it is there (smell within 4 m, or a clear line within 10 m, less for a low stance); 0 a solid thing hides it; -1 too far
const DEADS = { smell: 4, see: 10 };
function deadSense(g, e, x, y, z, stn, skipB, hit) {
  const w = g.w,
    hb = e.rig ? e.rig.p[0] : e.b,
    ex = px(g, e.b),
    ez = pz(g, e.b),
    ey = py(g, hb),
    dx = x - ex,
    dy = y - ey,
    dz = z - ez,
    hd2 = dx * dx + dz * dz;
  if (hd2 < DEADS.smell * DEADS.smell) return 2;
  const R = DEADS.see * STN_SEE[stn];
  if (hd2 > R * R) return -1;
  const d = Math.sqrt(hd2 + dy * dy) || 1,
    out = [0, 0];
  if (w.raycast(ex, ey, ez, dx / d, dy / d, dz / d, d, e.b, skipB, out) < 0) return 2;
  if (hit) {
    hit[0] = ex + (dx / d) * out[0];
    hit[1] = ey + (dy / d) * out[0];
    hit[2] = ez + (dz / d) * out[0];
  }
  return 0;
}
// COVER: what every guard and the Walker would make of a figure standing at x,z in stance stn. It reads the world and changes nothing.
// One row per watcher in reach: [id, see, shot, bx, by, bz]. see 0: something solid hides the spot from it; 1: it would see the spot if it turned that way; 2: it sees the spot now.
// shot 1: a straight round from it reaches the spot; 0: something stops it; -1: not judged. bx,by,bz: where its line of sight is stopped.
function coverAt(g, x, z, stn, skipB) {
  const w = g.w,
    s = g.s,
    rows = [],
    out = [0, 0],
    hy = STN_H[stn][1],
    cy = hy + 0.002;
  for (const e of s.ents) {
    if (isG(e) && canAct(e)) {
      const eb = e.b,
        ex = px(g, eb),
        ez = pz(g, eb),
        ey = py(g, eb) + (e.rig ? RIG_EYE : 0.7);
      const al = e.st === ST.ALERT || e.st === ST.SEARCH,
        R = al ? SIGHT.alertR : SIGHT.calmR;
      let see = -1,
        bx = 0,
        by = 0,
        bz = 0;
      for (let k = 0; k < 2 && see < 1; k++) {
        // the same two points the guards' own sight uses: near the head, then the middle
        const ty = k ? cy : cy + hy * 0.7,
          dx = x - ex,
          dy = ty - ey,
          dz = z - ez,
          d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d < 1e-6 || d > R || d > R * STN_SEE[stn]) continue;
        if (w.raycast(ex, ey, ez, dx / d, dy / d, dz / d, d, eb, skipB, out) >= 0) {
          if (see < 0) {
            see = 0;
            bx = ex + (dx / d) * out[0];
            by = ey + (dy / d) * out[0];
            bz = ez + (dz / d) * out[0];
          }
          continue;
        }
        const f = fwdOf(w, eb),
          hd = Math.sqrt(dx * dx + dz * dz) || 1,
          c = (f[0] * dx + f[2] * dz) / hd;
        see = c < (al ? SIGHT.alertCos : SIGHT.calmCos) && d > 1.6 ? 1 : 2;
      }
      if (see < 0) continue;
      let shot = 0;
      if (see > 0 && !e.noGun) {
        const dx = x - ex,
          dz = z - ez,
          l = Math.sqrt(dx * dx + dz * dz) || 1; // the three lines a guard tries: at the figure and a quarter metre to each side
        for (const c of [0, 0.25, -0.25]) {
          const tx = x + (-dz / l) * c - ex,
            tz = z + (dx / l) * c - ez,
            ty = cy - 1.35,
            d = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
          const h = w.raycastSolid(ex, 1.35, ez, tx / d, ty / d, tz / d, d, eb);
          if (h < 0 || h === skipB) {
            shot = 1;
            break;
          }
        }
      }
      rows.push([e.id, see, shot, bx, by, bz]);
    } else if (e.t === 'dead' && e.st === ST.HUNT) {
      const hp = [0, 0, 0],
        k = deadSense(g, e, x, cy, z, stn, skipB, hp);
      if (k >= 0) rows.push([e.id, k, -1, hp[0], hp[1], hp[2]]);
    } else if (e.t === 'mech' && e.st !== ST.DOWN) {
      const mech = mechOf(g);
      if (!mech || Mx.mechFallen(mech)) continue;
      const hb = mech.head.si,
        hx = px(g, hb),
        hyy = py(g, hb),
        hz = pz(g, hb),
        dx = x - hx,
        dy = cy - hyy,
        dz = z - hz;
      if (dx * dx + dz * dz > T.mechSee * T.mechSee) continue;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      if (w.raycast(hx, hyy, hz, dx / d, dy / d, dz / d, d, hb, skipB, out) >= 0) {
        rows.push([e.id, 0, -1, hx + (dx / d) * out[0], hyy + (dy / d) * out[0], hz + (dz / d) * out[0]]);
        continue;
      }
      let br = C.fm.atan2(dx, dz) - C.fm.atan2(mech.hull.R[6], mech.hull.R[8]);
      while (br > C.fm.PI) br -= C.fm.TAU;
      while (br < -C.fm.PI) br += C.fm.TAU;
      rows.push([e.id, br > T.mechArc || br < -T.mechArc ? 1 : 2, -1, 0, 0, 0]);
    }
  }
  return rows;
}
function coverWorst(rows) {
  let m = -1;
  for (const r of rows) if (r[1] > m) m = r[1];
  return m;
} // -1 nothing in reach, 0 in cover, 1 seen if one turns, 2 seen now
function sightSample(g) {
  const keep = OPX;
  for (const o of opsOf(g)) {
    OPX = o;
    sightSample1(g);
  }
  OPX = keep;
}
function sightSample1(g) {
  const s = g.s,
    w = g.w,
    o = op(g);
  if (!o || !alive(o)) return;
  for (const e of s.ents) {
    if ((e.t !== 'guard' && e.t !== 'heavy') || !canAct(e)) continue;
    if (o.hidden >= 0) {
      const cb = s.ents[o.hidden].b;
      const v2 = w.F[cb * S + O.VX] ** 2 + w.F[cb * S + O.VZ] ** 2;
      const isBox = s.ents[o.hidden].t === 'box',
        hunting = e.st === ST.ALERT || e.st === ST.SEARCH;
      const d = sees(g, e, cb, px(g, cb), py(g, cb), pz(g, cb));
      // a moving box or crate draws the eye; a still cardboard box only fails up close, or to a guard already hunting
      let add = 0;
      if (d > 0) {
        if (v2 > 0.25) add = isBox ? 25 : 15;
        else if (isBox && (d < 2.5 || (hunting && d < 6))) add = hunting ? 35 : 12;
      }
      if (add) {
        e.sus += add;
        e.inv = [px(g, cb), pz(g, cb)];
        if (e.st === ST.CALM) {
          e.st = ST.SUSP;
          e.susT = 3;
        }
        if (isBox && e.sus >= 100) {
          const bx = px(g, cb),
            bz = pz(g, cb);
          popBox(g, s.ents[o.hidden]);
          radio(g, 'HALDEN', 'A guard lifted the box.');
          e.lk = [Math.round(bx * 100) / 100, Math.round(bz * 100) / 100];
          e.seen = 1;
          setAlert(g, e);
        }
      }
    } else {
      const ob = o.b;
      const tx = px(g, ob),
        tz = pz(g, ob);
      let d = sees(g, e, ob, tx, py(g, ob) + w.F[ob * S + O.HY] * 0.7, tz);
      if (!d) d = sees(g, e, ob, tx, py(g, ob), tz);
      const stn = o.stance | 0,
        R = e.st === ST.ALERT || e.st === ST.SEARCH ? SIGHT.alertR : SIGHT.calmR;
      if (d > R * STN_SEE[stn]) d = 0; // a low profile is seen from less far
      if (d > 0) {
        s.exposure++;
        const v2 = w.F[ob * S + O.VX] ** 2 + w.F[ob * S + O.VZ] ** 2;
        let gain = (12 + 40 * (1 - d / R)) * (v2 > 1 ? 1.5 : 1) * STN_GAIN[stn];
        if (d < STN_NEAR[stn]) gain = 100;
        e.sus += gain;
        e.lk = [Math.round(tx * 100) / 100, Math.round(tz * 100) / 100];
        e.seen = 1;
        if (e.st === ST.ALERT) {
          e.lost = 0;
        } else if (e.sus >= 100) setAlert(g, e);
        else if (e.sus >= 35 && e.st === ST.CALM) {
          e.st = ST.SUSP;
          e.inv = e.lk;
          e.susT = 3;
        } else if (e.st === ST.SEARCH) setAlert(g, e);
      }
    }
    // found bodies
    for (const f of s.ents) {
      if (
        (f.t !== 'guard' && f.t !== 'heavy') ||
        f === e ||
        (f.st !== ST.STUN && f.st !== ST.DOWN && f.st !== ST.HELD) ||
        f.foundBy
      )
        continue;
      if (!(w.I[f.b * NI + IO.FL] & FL.F_ACTIVE)) continue;
      const d = sees(g, e, f.b, px(g, f.b), py(g, f.b), pz(g, f.b));
      if (d > 0 && f.st === ST.HELD) {
        if (e.st !== ST.ALERT) {
          e.lk = [Math.round(px(g, f.b) * 100) / 100, Math.round(pz(g, f.b) * 100) / 100];
          e.seen = 1;
          setAlert(g, e);
        }
        continue;
      } // a comrade with its hands up gives the game away
      if (d > 0) {
        f.foundBy = e.id + 1;
        bark(g, e, 'Man down!');
        if (e.st === ST.CALM || e.st === ST.SUSP) {
          e.st = ST.SEARCH;
          e.lk = [px(g, f.b), pz(g, f.b)];
          e.lost = 0;
        }
        if (s.foundMsg !== s.turn) {
          s.foundMsg = s.turn;
          radio(g, 'HALDEN', 'They found a body. That guard is searching.');
        }
      }
    }
  }
}
function setAlert(g, e) {
  const s = g.s;
  if (e.st === ST.ALERT) return;
  const wasAny = s.ents.some((x) => (x.t === 'guard' || x.t === 'heavy') && x.st === ST.ALERT);
  e.st = ST.ALERT;
  e.sus = 100;
  e.lost = 0;
  if (!wasAny) {
    s.alerts++;
    s.cleanSince = false;
    radio(g, 'HALDEN', 'You are spotted! Break their line of sight.');
    const mast = s.ents.find((x) => x.t === 'mast');
    if (mast && mast.st === ST.OK && s.reinf < 0) {
      s.reinf = 2;
      radio(g, 'HALDEN', 'They are radioing for reinforcements. Two turns.');
    }
  }
  for (const x of s.ents)
    if ((x.t === 'guard' || x.t === 'heavy') && canAct(x) && x !== e && (x.st === ST.CALM || x.st === ST.SUSP)) {
      const dx = px(g, x.b) - px(g, e.b),
        dz = pz(g, x.b) - pz(g, e.b);
      if (dx * dx + dz * dz < 18 * 18) {
        x.st = ST.SEARCH;
        x.lk = e.lk;
        x.lost = 0;
      }
    }
}
