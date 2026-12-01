// game.js, part: rounds followed through flesh, bone and brain; nerves. The parts are joined in the order src/sources.json lists and share one scope.
// a round or a swing that strikes it: the blow lands on the struck part and its joints carry it or not. A hard blow on the
// head ends it; blows near a joint weaken that joint's muscle, and a joint worn through lets the limb come away. It keeps coming with what is left.
// =============================== ROUNDS AS REAL MATERIAL =================================
// A round that reaches the zombie is worked out at its real weight and speed along its real line through each body part it meets.
// In flesh and in bone it is slowed by the material's own strength and by pushing the material aside (density x speed squared):
//   v(x)^2 = (v0^2 + b/a) e^(-2 a x) - b/a,   a = density x Cd x area / (2 x mass),   b = strength x area / mass.
// It stops where v reaches 0, or leaves the far side with what speed is left and carries on. Every number below is a design choice, not a measured table.
const RND = {
  // m kg, v m/s at the muzzle, d m across, cd: drag in the body with its yaw or spread counted in, wr: radius of crushed tissue as a multiple of the round's own
  r22: { n: '.22 round', m: 0.0026, v: 330, d: 0.0056, cd: 1.0, wr: 1.5 },
  rev: { n: '.38 round', m: 0.0102, v: 260, d: 0.009, cd: 0.8, wr: 1.2 },
  shot: { n: 'buckshot pellet', m: 0.0035, v: 370, d: 0.0084, cd: 0.47, wr: 1.0 },
  hunt: { n: 'rifle round', m: 0.0097, v: 820, d: 0.0123, cd: 0.9, wr: 3.0 }, // a soft point, counted at its opened width
  frag: { n: 'grenade fragment', m: 0.0006, v: 1400, d: 0.0055, cd: 1.6, wr: 1.5 }, // a notched-wire or cast-body fragment: weight and speed are my numbers in the published range
  p45: { n: '.45 round', m: 0.0149, v: 290, d: 0.01148, cd: 0.8, wr: 1.2 }, // 230 grain at about 950 ft/s, the published +P load, about 630 J (version 147; it was the standard 830 ft/s, about 480 J); drag in flesh and crush width as the .38's (my numbers)
  ar: { n: '5.56 round', m: 0.0036, v: 990, d: 0.0057, cd: 1.1, wr: 2.5 }, // 55 grain at 990 m/s, as the published load; its drag in flesh (it yaws and breaks up) is my number
  snp: { n: '.458 subsonic round', m: 0.0324, v: 320, d: 0.01163, df: 0.019, cd: 0.9, wr: 2.5 }, // (version 117) a 500 grain .458 SOCOM subsonic hollow point at about 1050 ft/s (published loads, from memory; about 1,660 J). It opens to about 19 mm in flesh (df, my number from the 0.7 to 0.8 inch such bullets are sold as reaching); its drag and crush width are the hunting round's and the 5.56's
  xbow: { n: 'bolt', m: 0.026, v: 100, d: 0.0124, db: 0.006, cd: 0.5, wr: 1.3 }, // db: the width of its point, which is all that meets bone
};
// (version 77) DEATH FROM WOUNDS: when the rounds have left ZDIE.J joules in it (head, chest and belly counted in full, arms and legs at ZDIE.limb) it dies, still,
// as from a brain shot. About two 5.56 rounds or four .45 rounds through the body (each counted by what it leaves in it, so grazes count for little). My numbers.
const ZDIE = { J: 2000, limb: 0.5, full: { head: 1, chest: 1, pelvis: 1 } };
const MAT = { flesh: { rho: 1040, s: 1.0e6 }, bone: { rho: 1900, s: 150e6 }, brain: { rho: 1040, s: 0.3e6 } };
const ZBONE = { thigh: 0.014, shank: 0.012, uarm: 0.011, farm: 0.009, hand: 0.008, foot: 0.012 }; // radius of the bone down the middle of each limb part, m
const ZBREAK = { thigh: 80, shank: 60, uarm: 50, farm: 30, hand: 15, foot: 25, spine: 40 }; // energy into the bone that breaks it, joules
const ZMUS = {
  uarm: ['elbow', 'shF', 'shA'],
  farm: ['wrist', 'elbow'],
  hand: ['wrist'],
  thigh: ['knee', 'hipF', 'hipA', 'hipY'],
  shank: ['ankle', 'ankR', 'knee'],
  foot: ['ankle', 'ankR'],
}; // the joints each limb part's muscle works
// (version 105) one plain line for a hit: where it struck and the worst it did. The measured account goes along as the radio line's hidden detail.
function hitWords(lead, out, e) {
  const all = out.join(' '),
    part = (out.find((q) => q.indexOf(':') > 0) || '').split(':')[0].trim();
  if (!part) return /glanced/.test(all) ? 'It glanced off its skull.' : lead.replace(/ its $/, ' it.');
  const res = /brain destroyed/.test(all)
    ? 'Through the brain. It is dead.'
    : /a headshot/.test(all)
      ? 'A headshot. It is dead.'
    : /finished it/.test(all)
      ? 'That finished it.'
      : /cut off/.test(all)
        ? 'It came clean off.'
        : /spine cut/.test(all)
          ? 'Its spine is cut. Its legs are useless.'
          : /skull broken/.test(all)
            ? 'The skull cracked.'
            : /bone broken|rib broken/.test(all)
              ? 'The bone broke.'
              : /cracked/.test(all)
                ? 'The bone is cracked.'
                : e.st === ST.DOWN
                  ? 'It was already dead.'
                  : 'It keeps coming.';
  return lead + part + '. ' + res;
}
const ZPARTN = {
  head: 'head',
  chest: 'chest',
  pelvis: 'belly',
  uarm: 'upper arm',
  farm: 'forearm',
  hand: 'hand',
  thigh: 'thigh',
  shank: 'shin',
  foot: 'foot',
};
// NERVES. Each runs down a limb part as a cord at a set place in its cross-section (x toward the outside of the limb, z to its front, metres from the
// bone's line; y the stretch of the part it runs through). A wound channel or an edge that passes through the cord cuts it, and the muscles it drives
// go silent. Each muscle group turns its joint one way only, so a cut nerve takes away the joint's strength in that one direction (P: toward a larger
// joint angle, N: toward a smaller one; knee P bends it, N straightens it; ankle P points the toes, N lifts them; hip P swings the thigh back, N forward;
// elbow P straightens it, N bends it). Places, widths and shares are my reading of the human limb, not measured; they are guesses.
const NERVE = {
  thigh: [
    {
      n: 'sciatic',
      x: 0,
      z: -0.03,
      r: 0.007,
      y0: -1,
      y1: 1,
      cut: { knee: [1, 0], ankle: [1, 1], ankR: [1, 1], hipF: [0.4, 0] },
      say: 'the big nerve at the back of the thigh cut: the knee cannot bend and the foot hangs',
    },
    {
      n: 'femoral',
      x: -0.02,
      z: 0.03,
      r: 0.006,
      y0: 0.07,
      y1: 1,
      cut: { knee: [0, 1], hipF: [0, 0.3] },
      say: 'the nerve at the front of the thigh cut: the knee cannot straighten',
    },
  ],
  shank: [
    {
      n: 'tibial',
      x: 0,
      z: -0.022,
      r: 0.004,
      y0: -1,
      y1: 1,
      cut: { ankle: [1, 0], ankR: [0.5, 0.5] },
      say: 'the nerve at the back of the shin cut: the toes cannot push off',
    },
    {
      n: 'peroneal',
      x: 0.035,
      z: -0.01,
      r: 0.004,
      y0: 0.15,
      y1: 1,
      cut: { ankle: [0, 1], ankR: [0.5, 0.5] },
      say: 'the nerve below the knee cut: the foot cannot lift',
    },
    {
      n: 'deep peroneal',
      x: 0.015,
      z: 0.02,
      r: 0.003,
      y0: -1,
      y1: 0.15,
      cut: { ankle: [0, 1] },
      say: 'the nerve at the front of the shin cut: the foot cannot lift',
    },
  ],
  uarm: [
    {
      n: 'radial',
      x: 0.01,
      z: -0.02,
      r: 0.004,
      y0: -0.08,
      y1: 0.05,
      cut: { elbow: [0.5, 0], wrist: [0.5, 0.5] },
      say: 'the nerve behind the upper arm cut: the elbow is weak to straighten and the hand droops',
    },
    {
      n: 'arm bundle',
      x: -0.022,
      z: 0,
      r: 0.006,
      y0: -1,
      y1: 1,
      cut: { elbow: [0, 0.8], wrist: [0.5, 0.5] },
      say: 'the nerves inside the upper arm cut: the elbow cannot bend and the grip is weak',
    },
  ],
  farm: [
    {
      n: 'median',
      x: 0,
      z: 0.015,
      r: 0.003,
      y0: -1,
      y1: 1,
      cut: { wrist: [0.35, 0.35] },
      say: 'a nerve in the forearm cut: the wrist is weaker',
    },
    {
      n: 'ulnar',
      x: -0.02,
      z: 0.01,
      r: 0.003,
      y0: -1,
      y1: 1,
      cut: { wrist: [0.15, 0.15] },
      say: 'a nerve in the forearm cut: the wrist is weaker',
    },
    {
      n: 'forearm radial',
      x: 0.02,
      z: 0.005,
      r: 0.002,
      y0: -1,
      y1: 1,
      cut: { wrist: [0.4, 0.4] },
      say: 'a nerve in the forearm cut: the wrist is weaker',
    },
  ],
};
// does the wound at this point (part axes) of this part, rw wide either side, cut one of its nerves? Returns the words for any newly cut.
function zNerve(cr, b, c, rw) {
  const L = NERVE[b.seg];
  if (!L) return null;
  const S = b.nm[0],
    lat = S === 'L' ? 1 : -1,
    hy = b.hy / 4;
  cr.nv = cr.nv || {};
  let said = null;
  for (const N of L) {
    const k = S + N.n;
    if (cr.nv[k] || c[1] < N.y0 * hy || c[1] > N.y1 * hy) continue;
    const dx = c[0] - N.x * lat,
      dz = c[2] - N.z;
    if (dx * dx + dz * dz < (N.r + rw) * (N.r + rw)) {
      cr.nv[k] = 1;
      said = (said ? said + ', ' : '') + N.say;
    }
  }
  return said;
}
// each joint's strength left in each direction, from the nerves cut so far
function zNerveMul(cr) {
  for (const j of cr.joints) {
    j.hP = 1;
    j.hN = 1;
  }
  if (!cr.nv) return;
  for (const seg in NERVE)
    for (const N of NERVE[seg])
      for (const S of ['L', 'R']) {
        if (!cr.nv[S + N.n]) continue;
        for (const k in N.cut) {
          const j = cr.J[S + k];
          if (!j) continue;
          j.hP *= 1 - N.cut[k][0];
          j.hN *= 1 - N.cut[k][1];
        }
      }
}
// what the round is in at a point inside a part (the part's own axes, metres; +y is up the part, +z is its front)
function zMat(seg, x, y, z, hx, hy, hz) {
  const rb = ZBONE[seg];
  if (rb) return (seg === 'foot' ? x * x + y * y : x * x + z * z) < rb * rb ? 'bone' : 'flesh';
  if (seg === 'head') {
    const t = 0.006,
      inner = Math.abs(x) < hx - t && Math.abs(y) < hy - t && Math.abs(z) < hz - t,
      cran = y > -hy * 0.35;
    return inner ? (cran ? 'brain' : 'flesh') : cran || Math.abs(x) > hx - t ? 'bone' : 'flesh';
  }
  if (seg === 'chest' || seg === 'pelvis') {
    const sx = x,
      sz = z + hz - 0.035;
    if (sx * sx + sz * sz < 0.02 * 0.02 && (seg === 'chest' || y > 0)) return 'spine';
    if (seg === 'chest') {
      const wall = Math.abs(x) > hx - 0.01 || Math.abs(z) > hz - 0.01;
      if (wall) {
        if (z > hz - 0.012 && Math.abs(x) < 0.02) return 'bone';
        const f = (y + hy) / 0.035;
        if (f - Math.floor(f) < 0.4) return 'bone';
      }
      return 'flesh';
    }
    if (Math.abs(x) > hx - 0.012 || (z < -hz + 0.015 && Math.abs(x) < 0.05)) return 'bone';
  }
  return 'flesh';
}
function zHealth(cr) {
  // each part's health, 0 to 100, read off what has really been done to it
  const M = cr.mus || {},
    B = cr.broken || {},
    limb = (S, segs) =>
      segs.some((q) => B[S + q] || cr.lost[S + q])
        ? 0
        : Math.round(100 * segs.reduce((a, q) => a * (M[S + q] == null ? 1 : M[S + q]), 1));
  return {
    head: cr.brain ? 0 : Math.round(100 * (M.head == null ? 1 : M.head)),
    torso: cr.spine ? 0 : Math.round(100 * (M.chest == null ? 1 : M.chest) * (M.pelvis == null ? 1 : M.pelvis)),
    Larm: limb('L', ['uarm', 'farm', 'hand']),
    Rarm: limb('R', ['uarm', 'farm', 'hand']),
    Lleg: limb('L', ['thigh', 'shank', 'foot']),
    Rleg: limb('R', ['thigh', 'shank', 'foot']),
  };
}
function fxPush(g, f) {
  if (g.fx && g.fx.length < 300) g.fx.push(f);
} // what the page draws for a hit (blood, dust, sparks). Only the live game has g.fx; it never touches the simulation
function zRound(g, e, cr, pe, x, y, z) {
  const s = g.s,
    w = g.w,
    R = RND[pe.wid],
    d = pe.dir,
    A0 = (Math.PI * (R.df || R.d) * (R.df || R.d)) / 4, // (version 117) df: the width a round that opens has in flesh, where given; d stays its width in the air
    AB = R.db ? (Math.PI * R.db * R.db) / 4 : A0,
    rw = (R.wr * R.d) / 2;
  let A = A0;
  pe.zdone = 1;
  zWake(g);
  let v = pe.vr || R.v;
  if (pe.p0 && !pe.thru) {
    const dist = Math.hypot(x - pe.p0[0], y - pe.p0[1], z - pe.p0[2]);
    v = R.v * Math.exp(-dragK(pe.wid) * dist);
  } /* (version 85) its speed on its first strike is from how far it has really flown: v = v0 e^(-k x) for drag that goes with speed squared. The step-by-step drag
       (wind-scent.js airStep) takes a whole step's worth, 16 to 23 m of flight, before the round has moved: a fragment striking 1 m from the burst arrived at
       945 m/s instead of 1380, with less than half its energy. */
  const v0 = v,
    ox = x - d[0] * 0.6,
    oy = y - d[1] * 0.6,
    oz = z - d[2] * 0.6; // a point on its line, before the body
  // every part its straight line crosses, nearest first
  const hits = [];
  for (const b of cr.links) {
    if (!ZPARTN[b.seg] || cr.lost[b.nm]) continue;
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
    if (ok && t1 > t0 && t1 > 0) hits.push({ b, p, q, h, t0: Math.max(0, t0), t1, ax });
  }
  hits.sort((a, c) => a.t0 - c.t0);
  const ball = (px_, py_, pz_, dir, sp) => {
    w.setPose(pe.b, px_, py_, pz_, 1, 0, 0, 0);
    const k = (flyW(g, pe.wid).v * sp) / R.v;
    w.setVel(pe.b, dir[0] * k, dir[1] * k, dir[2] * k);
    pe.vr = sp;
    pe.thru = 1;
  };
  if (!hits.length) {
    radio(g, 'MOTH', 'Close, but it missed.');
    ball(x + d[0] * 0.4, y + d[1] * 0.4, z + d[2] * 0.4, d, v);
    return;
  } // its line clears every part: it flies on
  const out = [];
  let last = 0,
    stopped = false,
    glanced = false,
    headHit = 0;
  mscale(1);
  for (const H of hits) {
    if (stopped || glanced) break;
    const b = H.b,
      seg = b.seg,
      vin = v,
      side = b.nm[0] === 'L' ? 'left ' : b.nm[0] === 'R' ? 'right ' : '';
    fxPush(g, {
      k: 'zin',
      p: [ox + d[0] * H.t0, oy + d[1] * H.t0, oz + d[2] * H.t0],
      d: [d[0], d[1], d[2]],
      v: vin,
      m: R.m,
      seg,
    });
    const at = (t) => [H.p[0] + H.q[0] * t, H.p[1] + H.q[1] * t, H.p[2] + H.q[2] * t];
    if (seg === 'head' && pe.wid !== 'frag') headHit = 1; // (version 147) a round from a gun that reaches the head, as a headshot
    // a round meeting the skull at a shallow angle, without the speed across the bone to break in, glances off
    if (seg === 'head') {
      const c = at(H.t0 + 0.001),
        cs = Math.abs(H.q[H.ax]);
      if (
        zMat('head', c[0], c[1], c[2], H.h[0], H.h[1], H.h[2]) === 'bone' &&
        cs < 0.5 &&
        0.5 * R.m * v * v * cs * cs < MAT.bone.s * A * 0.006
      ) {
        const n = [0, 0, 0];
        n[H.ax] = H.q[H.ax] > 0 ? 1 : -1;
        const dn = H.q[0] * n[0] + H.q[1] * n[1] + H.q[2] * n[2],
          ql = [H.q[0] - 1.3 * dn * n[0], H.q[1] - 1.3 * dn * n[1], H.q[2] - 1.3 * dn * n[2]],
          ll = Math.hypot(ql[0], ql[1], ql[2]) || 1,
          Rm = b.R;
        const nd = [
          (ql[0] * Rm[0] + ql[1] * Rm[3] + ql[2] * Rm[6]) / ll,
          (ql[0] * Rm[1] + ql[1] * Rm[4] + ql[2] * Rm[7]) / ll,
          (ql[0] * Rm[2] + ql[1] * Rm[5] + ql[2] * Rm[8]) / ll,
        ];
        v *= 0.75;
        glanced = true;
        cr.mus = cr.mus || {};
        cr.mus.head = (cr.mus.head == null ? 1 : cr.mus.head) * 0.9;
        zPush(
          cr,
          b,
          ox + d[0] * H.t0,
          oy + d[1] * H.t0,
          oz + d[2] * H.t0,
          [d[0] * vin - nd[0] * v, d[1] * vin - nd[1] * v, d[2] * vin - nd[2] * v],
          R.m,
        );
        out.push('glanced off the skull at ' + Math.round(v) + ' m/s');
        ball(ox + d[0] * H.t0 + nd[0] * 0.3, oy + d[1] * H.t0 + nd[1] * 0.3, oz + d[2] * H.t0 + nd[2] * 0.3, nd, v);
        break;
      }
    }
    // through the part a millimetre at a time
    let len = { flesh: 0, bone: 0, brain: 0, spine: 0 },
      eb = 0,
      es = 0,
      t = H.t0,
      depth = 0;
    const nw = [];
    const sinA = Math.sqrt(Math.max(0, 1 - H.q[seg === 'foot' ? 2 : 1] * H.q[seg === 'foot' ? 2 : 1]));
    for (; t < H.t1; t += 0.001) {
      const c = at(t + 0.0005),
        mk = zMat(seg, c[0], c[1], c[2], H.h[0], H.h[1], H.h[2]);
      let M;
      M = mk === 'spine' ? MAT.bone : MAT[mk];
      A = M === MAT.bone ? AB : A0;
      const a = (M.rho * R.cd * A) / (2 * R.m),
        bb = (M.s * A) / R.m,
        v2 = (v * v + bb / a) * Math.exp(-2 * a * 0.001) - bb / a,
        e0 = 0.5 * R.m * v * v;
      len[mk] += 0.001;
      depth += 0.001;
      if (mk === 'flesh' && NERVE[seg]) {
        const q = zNerve(cr, b, c, rw);
        if (q) nw.push(q);
      }
      if (v2 <= 0) {
        if (mk === 'bone') eb += e0;
        if (mk === 'spine') es += e0;
        v = 0;
        stopped = true;
        break;
      }
      const nv = Math.sqrt(v2),
        de = e0 - 0.5 * R.m * nv * nv;
      if (mk === 'bone') eb += de;
      if (mk === 'spine') es += de;
      v = nv;
    }
    last = t;
    if (!stopped)
      fxPush(g, {
        k: 'zout',
        p: [ox + d[0] * H.t1, oy + d[1] * H.t1, oz + d[2] * H.t1],
        d: [d[0], d[1], d[2]],
        v,
        m: R.m,
        seg,
      });
    zPush(
      cr,
      b,
      ox + d[0] * H.t0,
      oy + d[1] * H.t0,
      oz + d[2] * H.t0,
      [d[0] * (vin - v), d[1] * (vin - v), d[2] * (vin - v)],
      R.m,
    ); // the part takes exactly the momentum the round lost in it
    // what that did there
    cr.mus = cr.mus || {};
    cr.broken = cr.broken || {};
    const S = b.nm[0] === 'L' || b.nm[0] === 'R' ? b.nm[0] : '',
      words = [];
    const cut = Math.min(
      0.9,
      (2 * rw * (len.flesh + len.brain) * (ZBONE[seg] ? sinA : 1)) /
        (4 * (seg === 'foot' ? H.h[0] * H.h[1] : H.h[0] * H.h[2])),
    ); // the share of the part's muscle the wound channel severs
    const dE = 0.5 * R.m * (vin * vin - v * v),
      cutE = ZE[seg]
        ? Math.min(0.9, dE / ZE[seg])
        : 0; /* the energy the round left in this part tears the flesh round its channel too (version 70) */
    cr.mus[b.nm] = (cr.mus[b.nm] == null ? 1 : cr.mus[b.nm]) * (1 - cut) * (1 - cutE);
    cr.dmgJ =
      (cr.dmgJ || 0) +
      dE *
        (ZDIE.full[seg]
          ? 1
          : ZDIE.limb); /* (version 77) the energy rounds have left in it, toward death from its wounds */
    const kinds = ZMUS[seg]
      ? ZMUS[seg].map((k) => S + k)
      : seg === 'chest'
        ? [
            'waist',
            'neck',
            (H.p[0] + H.q[0] * H.t0 > 0 ? 'L' : 'R') + 'shF',
            (H.p[0] + H.q[0] * H.t0 > 0 ? 'L' : 'R') + 'shA',
          ]
        : seg === 'pelvis'
          ? [
              'waist',
              (H.p[0] + H.q[0] * H.t0 > 0 ? 'L' : 'R') + 'hipF',
              (H.p[0] + H.q[0] * H.t0 > 0 ? 'L' : 'R') + 'hipA',
            ]
          : ['neck'];
    for (const j of new Set(kinds.map((k) => cr.J[k]))) {
      if (j && !j.torn) j.jHealth = Math.max(0.001, j.jHealth * (1 - cut));
    }
    words.push(Math.round((len.flesh + len.brain) * 100) + ' cm of ' + (len.brain > 0 ? 'skull and brain' : 'flesh'));
    if (len.bone > 0) {
      const tot = zBoneE(cr, b.nm, eb),
        brk = ZBREAK[seg] != null && tot > ZBREAK[seg];
      if (brk && !cr.broken[b.nm]) zBreak(cr, b, S);
      words.push(
        seg === 'head'
          ? 'through the skull'
          : seg === 'chest'
            ? 'a rib'
            : brk
              ? 'bone broken (' +
                Math.round(eb) +
                ' J' +
                (tot > eb + 0.5 ? ', ' + Math.round(tot) + ' J in all' : '') +
                ')'
              : ZBREAK[seg] == null
                ? 'bone struck (' + Math.round(eb) + ' J)'
                : 'bone cracked (' + Math.floor(tot) + ' of the ' + ZBREAK[seg] + ' J that breaks it)',
      );
    } else if (ZBONE[seg]) words.push('missed the bone');
    if (len.spine > 0 && es > ZBREAK.spine && !cr.spine) {
      cr.spine = 1;
      for (const n of ZLEG) cr.J[n].dead = 1;
      if (seg === 'chest') cr.J.waist.dead = 1;
      words.push('spine cut');
    }
    if (len.brain > 0.01 && !cr.brain) {
      cr.brain = 1;
      words.push('brain destroyed');
    }
    for (const q of nw) words.push(q);
    out.push(
      side +
        ZPARTN[seg] +
        ': ' +
        words.join(', ') +
        (stopped ? ', stopped ' + Math.round(depth * 100) + ' cm in' : ', out at ' + Math.round(v) + ' m/s'),
    );
    cr.wounds = cr.wounds || [];
    cr.wounds.push({
      part: b.nm,
      wid: pe.wid,
      vin: Math.round(vin),
      vout: Math.round(v),
      flesh: +(len.flesh + len.brain).toFixed(3),
      bone: +len.bone.toFixed(3),
      eb: Math.round(eb),
      stopped,
    });
  }
  mscale(0);
  if (headHit && !cr.brain) {
    cr.brain = 1;
    out.push('head: a headshot, which ends it');
  } /* (version 147) A HEADSHOT KILLS IN ONE: any round from a gun that strikes the head ends it, whether it went through the brain, the jaw, or glanced off the
       skull. The round's own path, its push on the body and how the body falls are worked out as before; only the ending is decided here. Before, only a round
       that went 1 cm into the brain ended it. */
  if (cr.brain && e.st !== ST.DOWN) {
    e.st = ST.DOWN;
    e.act = null;
    e.plan = null;
    e.cause = 'head';
  }
  if (e.st !== ST.DOWN && (cr.dmgJ || 0) >= ZDIE.J) {
    e.st = ST.DOWN;
    e.act = null;
    e.plan = null;
    e.cause = 'wounds';
    out.push('its wounds have finished it');
  } /* (version 77) dead from its wounds: enough of the rounds' energy left in its body ends it as a brain shot does */
  cr.hp = zHealth(cr);
  radio(g, 'MOTH', hitWords('The ' + R.n + ' hit its ', out, e), R.n + ' at ' + Math.round(v0) + ' m/s. ' + out.join('. ') + '.');
  if (glanced) return;
  if (stopped) {
    pe.st = ST.GONE;
    w.remove(pe.b);
    removeFromOrder(w, pe.b);
    return;
  } // it stays in the body
  const far = hits[hits.length - 1].t1 + 0.12;
  ball(ox + d[0] * far, oy + d[1] * far, oz + d[2] * far, d, v); // it went through: it carries on from the far side with the speed it has left
}
