// game.js, part: knives, hatchets, clubs and thrown things through flesh and bone. The parts are joined in the order src/sources.json lists and share one scope.
// =============================== BLADES, BLOWS AND THROWN THINGS AS REAL MATERIAL =================================
// A swing or a thrown thing that reaches the zombie is worked out at the real weight and speed of what strikes, along its real line.
// A blade (knife point, hatchet edge) is followed into the body a millimetre at a time across the width of its edge: at each step every
// slice of the edge is in flesh, bone or brain, and each pushes back with that material's strength times the slice's area, so a knife
// slides through flesh and is stopped by bone, a hatchet edge splits bone if it still has the energy. A blunt thing (pipe, brick, bottle)
// does not go in: the blow is a collision between what strikes and the part it strikes; the energy that collision loses is taken first by
// the flesh over the bone, crushing it, and the rest goes into the bone. Every number below is a design choice, not a measured table.
// m: the moving mass behind the point of contact (the tool and the share of the arm that drives it), kg. v: its speed at contact, m/s.
const BLOW = {
  knife: { n: 'knife', ty: 'blade', m: 1.6, v: 7, len: 0.12, w: 0.025, t: 0.002, tip: 0.02, e0: 0, cols: 5 }, // a thrust: the point widens to full width over its first 2 cm
  hatchet: { n: 'hatchet', ty: 'blade', m: 1.3, v: 14, len: 0.08, w: 0.09, t: 0.012, tip: 0.04, e0: 0.0005, cols: 9 }, // a chop: a 9 cm edge, 8 cm from edge to eye,, a wedge 0.5 mm at the edge and 12 mm at 4 cm back
  pipe: { n: 'pipe', ty: 'blunt', m: 1.4, v: 13, d: 0.033, cl: 0.08 },
  brick: { n: 'brick', ty: 'blunt', m: 2.5, d: 0.065, cl: 0.1 },
  bottle: { n: 'bottle', ty: 'blunt', m: 0.35, d: 0.07, cl: 0.06 },
  wbrick: { n: 'falling masonry', ty: 'blunt', m: 2.8, d: 0.075, cl: 0.1 }, // a piece of wall: the energy of each blow is given with it (masonry.js wallTouch)
};
const CUTB = { s: 60e6, tc: 0.002 }; // bone meeting an edge: its shear strength, Pa, over the edge's own thickness, m (past that the bone splits ahead of the wedge)
const BLUNT = { e: 0.2, squash: 0.4, crush: 60, skull: 50, brain: 15, rib: 25 }; // e: how much a blow bounces; squash: the share of the flesh's depth a blow can crush; crush: joules that take half a part's muscle; skull, brain, rib: joules to break the skull, then destroy the brain past it, and to break a rib
const ZSEVER = { uarm: 'shF', farm: 'elbow', hand: 'wrist', thigh: 'hipF', shank: 'knee', foot: 'ankR' }; // a limb part cut through comes away at the joint above it: each part is one rigid piece
function zLine(cr, ox, oy, oz, d) {
  // every part the straight line from o along d crosses, nearest first, in each part's own axes
  const hits = [];
  for (const b of cr.links) {
    if ((b.seg && !ZPARTN[b.seg]) || (cr.lost && cr.lost[b.nm])) continue;
    const Rm = b.R,
      hx = b.hx / 4,
      hy = b.hy / 4,
      hz = b.hz / 4,
      rx = ox - b.pos.x / 4,
      ry = oy - b.pos.y / 4,
      rz = oz - b.pos.z / 4;
    const p = [
        rx * Rm[0] + ry * Rm[1] + rz * Rm[2],
        rx * Rm[3] + ry * Rm[4] + rz * Rm[5],
        rx * Rm[6] + ry * Rm[7] + rz * Rm[8],
      ],
      q = [
        d[0] * Rm[0] + d[1] * Rm[1] + d[2] * Rm[2],
        d[0] * Rm[3] + d[1] * Rm[4] + d[2] * Rm[5],
        d[0] * Rm[6] + d[1] * Rm[7] + d[2] * Rm[8],
      ],
      h = [hx, hy, hz];
    let t0 = -1e9,
      t1 = 1e9,
      ax = 0,
      ok = true;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(q[i]) < 1e-9) {
        if (Math.abs(p[i]) > h[i]) {
          ok = false;
          break;
        }
        continue;
      }
      let a = (-h[i] - p[i]) / q[i],
        c = (h[i] - p[i]) / q[i];
      if (a > c) {
        const t = a;
        a = c;
        c = t;
      }
      if (a > t0) {
        t0 = a;
        ax = i;
      }
      if (c < t1) t1 = c;
    }
    if (ok && t1 > t0 && t1 > 0) hits.push({ b, p, q, h, t0: Math.max(0, t0), t1, ax, R: Rm });
  }
  return hits.sort((a, c) => a.t0 - c.t0);
}
function zHurtJoints(cr, b, H, t, cut) {
  // a part's muscle loses this share: the joints it works are weakened by the same share
  const seg = b.seg,
    S = b.nm[0] === 'L' || b.nm[0] === 'R' ? b.nm[0] : '',
    xs = H.p[0] + H.q[0] * t > 0 ? 'L' : 'R';
  cr.mus = cr.mus || {};
  cr.mus[b.nm] = (cr.mus[b.nm] == null ? 1 : cr.mus[b.nm]) * (1 - cut);
  const kinds = ZMUS[seg]
    ? ZMUS[seg].map((k) => S + k)
    : seg === 'chest'
      ? ['waist', 'neck', xs + 'shF', xs + 'shA']
      : seg === 'pelvis'
        ? ['waist', xs + 'hipF', xs + 'hipA']
        : ['neck'];
  for (const k of kinds) {
    const j = cr.J[k];
    if (j && !j.torn) j.jHealth = Math.max(0.001, j.jHealth * (1 - cut));
  }
}
function zBoneE(cr, nm, eb) {
  cr.boneE = cr.boneE || {};
  cr.boneE[nm] = (cr.boneE[nm] || 0) + eb;
  return cr.boneE[nm];
} // energy a bone has taken so far: each hit leaves it cracked, and the cracks add up (a guess at how bone fails)
// the parts beyond a torn joint are no longer part of it: rounds and blows on them count for nothing (version 85: this was called where a blade cuts a limb off
// but had never been written, so a clean cut stopped the game with an error)
function zLost(cr) {
  cr.lost = cr.lost || {};
  let more = true;
  while (more) {
    more = false;
    for (const j of cr.joints) {
      if (!j.b || !j.b.nm || cr.lost[j.b.nm]) continue;
      if (j.torn || (j.a && j.a.nm && cr.lost[j.a.nm])) {
        cr.lost[j.b.nm] = 1;
        more = true;
      }
    }
  }
}
function zBreak(cr, b, S) {
  if (cr.broken[b.nm]) return;
  cr.broken[b.nm] = 1;
  if (cr.mech) return;
  for (const k of ZMUS[b.seg] || []) {
    const j = cr.J[S + k];
    if (j && !j.torn) {
      j.cut = 1;
      j.jHealth = Math.min(j.jHealth, 0.02);
    }
  }
}
// pe: the swing or the thrown thing; x, y, z: where it met the body (metres); vel: its velocity just before
function zBlow(g, e, cr, pe, x, y, z, vel) {
  const s = g.s,
    w = g.w,
    B = BLOW[pe.wid];
  pe.zdone = 1;
  zWake(g);
  let sp = Math.hypot(vel[0], vel[1], vel[2]);
  if (pe.k === 'swing') sp = B.v;
  if (sp < 0.5) return; // a swing strikes at the speed the arm drives it; a thrown thing at the speed it flies
  const d = pe.k === 'swing' && pe.dir ? pe.dir : [vel[0] / sp, vel[1] / sp, vel[2] / sp];
  const ox = x - d[0] * 0.3,
    oy = y - d[1] * 0.3,
    oz = z - d[2] * 0.3,
    hits = zLine(cr, ox, oy, oz, d);
  if (!hits.length) return;
  cr.mus = cr.mus || {};
  cr.broken = cr.broken || {};
  cr.wounds = cr.wounds || [];
  const E0 =
      pe.lostJ != null
        ? pe.lostJ
        : 0.5 *
          B.m *
          sp *
          sp /* (rigs.js) a load the solver itself is pressing on the part hands over the energy that contact lost */,
    out = [];
  let E = E0;
  mscale(1);
  if (B.ty === 'blunt') {
    const H = hits[0],
      b = H.b,
      seg = b.seg,
      S = b.nm[0] === 'L' || b.nm[0] === 'R' ? b.nm[0] : '',
      side = S === 'L' ? 'left ' : S === 'R' ? 'right ' : '',
      m2 = cr.mech ? b.mass * MS3 : b.mass / 64;
    const mu = (B.m * m2) / (B.m + m2),
      J = (1 + BLUNT.e) * mu * sp,
      lost = pe.E != null ? pe.E : pe.lostJ != null ? pe.lostJ : 0.5 * mu * sp * sp * (1 - BLUNT.e * BLUNT.e); // a collision of what strikes with the part it strikes (falling masonry and a let-go load bring the work the solver found they did)
    if (!pe.noPush && !pe.solved)
      /* a load in the zombies' world has already pushed the part through the solver */
      zPush(
        cr,
        b,
        ox + d[0] * H.t0,
        oy + d[1] * H.t0,
        oz + d[2] * H.t0,
        [(d[0] * J) / B.m, (d[1] * J) / B.m, (d[2] * J) / B.m],
        B.m,
      );
    if (pe.k === 'fall')
      cr.dmgJ =
        (cr.dmgJ || 0) +
        lost *
          (ZDIE.full[seg]
            ? 1
            : ZDIE.limb); /* what falling masonry leaves in it counts toward death from its wounds, as a round's energy does */
    let tf = 0;
    for (let t = H.t0; t < H.t1; t += 0.001) {
      const c = [H.p[0] + H.q[0] * (t + 0.0005), H.p[1] + H.q[1] * (t + 0.0005), H.p[2] + H.q[2] * (t + 0.0005)];
      if (zMat(seg, c[0], c[1], c[2], H.h[0], H.h[1], H.h[2]) !== 'flesh') break;
      tf += 0.001;
    } // flesh over the bone, along the line of the blow
    const hasBone = !!ZBONE[seg] || seg === 'head' || seg === 'chest',
      ef = hasBone && tf < H.t1 - H.t0 - 0.001 ? Math.min(lost, MAT.flesh.s * B.d * B.cl * tf * BLUNT.squash) : lost,
      eb = lost - ef,
      words = [];
    const crush = (0.5 * ef) / (ef + BLUNT.crush);
    zHurtJoints(cr, b, H, H.t0, crush);
    if (tf > 0) words.push(Math.round(ef) + ' J into ' + Math.round(tf * 100) + ' cm of flesh');
    if (eb > 0.5) {
      if (seg === 'head') {
        if (eb > BLUNT.skull) {
          words.push('skull broken (' + Math.round(eb) + ' J)');
          cr.skull = 1;
          if (eb - BLUNT.skull > BLUNT.brain && !cr.brain) {
            cr.brain = 1;
            words.push('brain destroyed');
          }
        } else words.push('skull struck (' + Math.round(eb) + ' J)');
      } else if (seg === 'chest')
        words.push(
          eb > BLUNT.rib ? 'a rib broken (' + Math.round(eb) + ' J)' : 'a rib struck (' + Math.round(eb) + ' J)',
        );
      else {
        const tot = zBoneE(cr, b.nm, eb),
          brk = tot > ZBREAK[seg];
        if (brk) zBreak(cr, b, S);
        words.push(
          brk
            ? 'bone broken (' + Math.round(eb) + ' J)'
            : 'bone cracked (' + Math.floor(tot) + ' of the ' + ZBREAK[seg] + ' J that breaks it)',
        );
      }
    }
    out.push(side + ZPARTN[seg] + ': ' + words.join(', '));
    cr.wounds.push({
      part: b.nm,
      wid: pe.wid,
      blunt: 1,
      E: Math.round(E0),
      lost: Math.round(lost),
      flesh: Math.round(ef),
      bone: Math.round(eb),
    });
    const vb = sp - J / B.m;
    if (pe.b >= 0 && w.I[pe.b * NI + IO.FL] & FL.F_ACTIVE) w.setVel(pe.b, d[0] * vb, d[1] * vb, d[2] * vb); // what struck carries on with the speed the collision left it
  } else {
    // across the edge: a line of slices; the edge lies square to the blow, level for a thrust, in the plane of the swing for a chop
    let ex, ey, ez;
    if (pe.wid === 'hatchet') {
      const u = d[1];
      ex = -u * d[0];
      ey = 1 - u * d[1];
      ez = -u * d[2];
    } else {
      ex = -d[2];
      ey = 0;
      ez = d[0];
    }
    {
      const l = Math.hypot(ex, ey, ez);
      if (l < 0.2) {
        ex = -d[2];
        ey = 0;
        ez = d[0];
      }
      const l2 = Math.hypot(ex, ey, ez) || 1;
      ex /= l2;
      ey /= l2;
      ez /= l2;
    }
    let dep = 0,
      last = hits[0].t0,
      stopped = false,
      bottomed = false;
    const N = B.cols;
    for (const H of hits) {
      if (stopped || bottomed) break;
      const b = H.b,
        seg = b.seg,
        S = b.nm[0] === 'L' || b.nm[0] === 'R' ? b.nm[0] : '',
        side = S === 'L' ? 'left ' : S === 'R' ? 'right ' : '',
        Rm = H.R;
      dep += Math.max(0, H.t0 - last);
      if (dep >= B.len) {
        bottomed = true;
        break;
      }
      const el = [
          ex * Rm[0] + ey * Rm[1] + ez * Rm[2],
          ex * Rm[3] + ey * Rm[4] + ez * Rm[5],
          ex * Rm[6] + ey * Rm[7] + ez * Rm[8],
        ],
        Ein = E,
        vin = Math.sqrt((2 * E) / B.m);
      let cutA = 0,
        len = { flesh: 0, bone: 0, brain: 0, spine: 0 },
        eb = 0,
        es = 0,
        t = H.t0,
        out1 = false,
        boneA = 0;
      const nw = [];
      for (; t < H.t1; t += 0.001) {
        if (dep >= B.len) {
          bottomed = true;
          break;
        }
        const f = B.tip ? Math.min(1, dep / B.tip) : 1,
          cw = (B.w / N) * (pe.wid === 'knife' ? Math.max(0.1, f) : 1),
          th = pe.wid === 'knife' ? B.t * Math.max(0.1, f) : Math.min(B.t, B.e0 + (B.t - B.e0) * f);
        let F = 0,
          fb = 0,
          fs = 0;
        for (let k = 0; k < N; k++) {
          const o = ((k - (N - 1) / 2) / N) * B.w * (pe.wid === 'knife' ? Math.max(0.1, f) : 1),
            c = [
              H.p[0] + H.q[0] * (t + 0.0005) + el[0] * o,
              H.p[1] + H.q[1] * (t + 0.0005) + el[1] * o,
              H.p[2] + H.q[2] * (t + 0.0005) + el[2] * o,
            ];
          if (Math.abs(c[0]) > H.h[0] || Math.abs(c[1]) > H.h[1] || Math.abs(c[2]) > H.h[2]) continue; // this slice of the edge is past the part's side, in air
          const mk = zMat(seg, c[0], c[1], c[2], H.h[0], H.h[1], H.h[2]),
            M = mk === 'spine' ? MAT.bone : MAT[mk],
            bn = M === MAT.bone,
            A = cw * (bn ? Math.min(th, CUTB.tc) : th),
            f1 = (bn ? CUTB.s : M.s) * A + (0.5 * M.rho * A * 2 * E) / B.m;
          if (mk === 'bone') boneA += cw * 0.001; // the area of bone the edge has cut through, in the plane of the cut
          F += f1;
          if (mk === 'flesh' && NERVE[seg]) {
            const q = zNerve(cr, b, c, 0.0005);
            if (q) nw.push(q);
          }
          if (M === MAT.bone) {
            if (mk === 'spine') fs += f1;
            else fb += f1;
          }
          len[mk] += 0.001 / N;
          if (mk === 'flesh' || mk === 'brain') cutA += cw * 0.001;
        }
        const dE = F * 0.001;
        if (dE >= E) {
          const sh = E / (dE || 1);
          eb += fb * 0.001 * sh;
          es += fs * 0.001 * sh;
          E = 0;
          stopped = true;
          break;
        }
        E -= dE;
        eb += fb * 0.001;
        es += fs * 0.001;
        dep += 0.001;
      }
      if (!stopped && !bottomed && t >= H.t1) out1 = true;
      last = t;
      const vout = Math.sqrt((2 * E) / B.m);
      zPush(
        cr,
        b,
        ox + d[0] * H.t0,
        oy + d[1] * H.t0,
        oz + d[2] * H.t0,
        [d[0] * (vin - vout), d[1] * (vin - vout), d[2] * (vin - vout)],
        B.m,
      ); // the part takes the momentum the blade lost in it
      const words = [],
        area = seg === 'foot' ? 4 * H.h[0] * H.h[1] : 4 * H.h[0] * H.h[2],
        cut = Math.min(
          0.9,
          (cutA *
            (ZBONE[seg] ? Math.sqrt(Math.max(0, 1 - H.q[seg === 'foot' ? 2 : 1] * H.q[seg === 'foot' ? 2 : 1])) : 1)) /
            area,
        );
      zHurtJoints(cr, b, H, H.t0, cut);
      words.push(
        (pe.wid === 'knife' ? 'in ' : 'cut ') +
          Math.round((t - H.t0) * 100) +
          ' cm' +
          (len.brain > 0 ? ' through skull into brain' : ''),
      );
      let brk = false;
      if (len.bone > 0) {
        const tot = ZBREAK[seg] != null ? zBoneE(cr, b.nm, eb) : eb;
        brk = ZBREAK[seg] != null && (tot > ZBREAK[seg] || boneA > 0.6 * Math.PI * ZBONE[seg] * ZBONE[seg]);
        /* broken by the energy put into it, or cut through most of its width */ if (brk) zBreak(cr, b, S);
        words.push(
          seg === 'head'
            ? len.brain > 0
              ? 'skull split'
              : 'skull struck (' + Math.round(eb) + ' J)'
            : seg === 'chest'
              ? 'a rib'
              : brk
                ? 'bone split (' + Math.round(eb) + ' J)'
                : 'bone struck (' + Math.round(eb) + ' J)',
        );
      } else if (ZBONE[seg]) words.push('missed the bone');
      if (len.spine > 0 && es > ZBREAK.spine && !cr.spine) {
        cr.spine = 1;
        for (const n of ZLEG) cr.J[n].dead = 1;
        if (seg === 'chest') cr.J.waist.dead = 1;
        words.push('spine cut');
      }
      if (len.brain > 0.005 && !cr.brain) {
        cr.brain = 1;
        words.push('brain destroyed');
      }
      for (const q of nw) words.push(q);
      // cut clean through: out the far side, the bone split (or none), and the edge as wide as the limb across the cut
      if (out1 && ZSEVER[seg] && (brk || !ZBONE[seg]) && Math.abs(el[1]) < 0.6) {
        const span = Math.abs(el[0]) * 2 * H.h[0] + Math.abs(el[2]) * 2 * H.h[2];
        if (B.w * Math.sqrt(1 - el[1] * el[1]) >= span * 0.95) {
          const j = cr.J[S + ZSEVER[seg]];
          if (j && !j.torn) {
            j.torn = true;
            j.jHealth = 0;
            zLost(cr);
            words.push('cut off');
          }
        }
      }
      out.push(
        side + ZPARTN[seg] + ': ' + words.join(', ') + (stopped ? ', stopped' : bottomed ? ', in to the hilt' : ''),
      );
      cr.wounds.push({
        part: b.nm,
        wid: pe.wid,
        Ein: Math.round(Ein),
        Eout: Math.round(E),
        cm: Math.round((t - H.t0) * 100),
        bone: +len.bone.toFixed(3),
        eb: Math.round(eb),
        stopped,
        out: out1,
      });
    }
    if (bottomed && E > 0) {
      const H = hits.find((h) => !cr.lost[h.b.nm]) || hits[0],
        v = Math.sqrt((2 * E) / B.m);
      zPush(cr, H.b, ox + d[0] * H.t0, oy + d[1] * H.t0, oz + d[2] * H.t0, [d[0] * v, d[1] * v, d[2] * v], B.m);
    } // in to the hilt: the hand behind it pushes on
  }
  mscale(0);
  if (cr.brain && e.st !== ST.DOWN) {
    e.st = ST.DOWN;
    e.act = null;
    e.plan = null;
    e.cause = 'head';
  }
  if (pe.k === 'fall' && e.st !== ST.DOWN && (cr.dmgJ || 0) >= ZDIE.J) {
    e.st = ST.DOWN;
    e.act = null;
    e.plan = null;
    e.cause = 'wounds';
  }
  cr.hp = zHealth(cr);
  if (pe.quiet) return;
  radio(
    g,
    'MOTH',
    hitWords(
      B.ty === 'blade'
        ? pe.wid === 'knife'
          ? 'Stabbed its '
          : pe.wid === 'hatchet'
            ? 'Chopped into its '
            : 'The ' + B.n + ' cut its '
        : pe.k === 'swing'
          ? 'Struck its '
          : 'The ' + B.n + ' struck its ',
      out,
      e,
    ),
    (B.ty === 'blade'
      ? pe.wid === 'knife'
        ? 'Knife thrust'
        : pe.wid === 'hatchet'
          ? 'Hatchet chop'
          : B.n[0].toUpperCase() + B.n.slice(1)
      : pe.k === 'swing'
        ? 'Pipe swing'
        : B.n[0].toUpperCase() + B.n.slice(1)) +
      ', ' +
      Math.round(E0) +
      ' J. ' +
      out.join('. ') +
      '.',
  );
}
