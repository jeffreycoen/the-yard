// ---- figures: built from rounded boxes, balls and tapering round limbs, in sub-frames that turn about the body's x axis ----
const BOXS = 0,
  ELL = 1,
  SOFT = 2,
  CYL = 3,
  HPI = Math.PI / 2;
let fx = 0,
  fy = 0,
  fz = 0,
  fa = 0,
  fcs = 1,
  fsn = 0;
function fr(x, y, z, a) {
  fx = x;
  fy = y;
  fz = z;
  fa = a;
  fcs = Math.cos(a);
  fsn = Math.sin(a);
}
function sub(lx, ly, lz, a) {
  fr(fx + lx, fy + ly * fcs - lz * fsn, fz + ly * fsn + lz * fcs, fa + a);
}
function p2(lx, ly, lz, sx, sy, sz, shape, col, mat, ax) {
  part(fx + lx, fy + ly * fcs - lz * fsn, fz + ly * fsn + lz * fcs, sx, sy, sz, shape, col, mat, fa + (ax || 0));
}
const GUN = [0.08, 0.09, 0.1],
  WOOD = [0.3, 0.19, 0.1],
  STEEL = [0.55, 0.57, 0.6],
  BLOOD = [0.5, 0.08, 0.08],
  EYE = [0.05, 0.05, 0.06];
// what each kind of figure wears. suit: upper body; suit2: legs; rig: vest and pads; m and m2: the cloth of each
const LOOK = {
  moth: {
    suit: [0.14, 0.27, 0.42],
    suit2: [0.1, 0.18, 0.29],
    rig: [0.2, 0.5, 0.64],
    gear: [0.06, 0.08, 0.12],
    boots: [0.05, 0.06, 0.08],
    gloves: [0.06, 0.08, 0.11],
    skin: [0.84, 0.68, 0.56],
    hood: [0.08, 0.13, 0.21],
    glow: [0.3, 0.95, 1.0],
    m: MAT.CLOTH,
    m2: MAT.CLOTH,
  },
  rook: {
    suit: [0.33, 0.39, 0.27],
    suit2: [0.25, 0.29, 0.21],
    rig: [0.4, 0.36, 0.23],
    gear: [0.13, 0.13, 0.1],
    boots: [0.1, 0.09, 0.07],
    gloves: [0.17, 0.16, 0.12],
    skin: [0.8, 0.64, 0.52],
    hood: [0.36, 0.4, 0.27],
    glow: [1.0, 0.85, 0.3],
    m: MAT.CAMO,
    m2: MAT.CAMO,
  },
  guard: {
    suit: [0.47, 0.51, 0.37],
    suit2: [0.24, 0.26, 0.25],
    rig: [0.28, 0.31, 0.23],
    gear: [0.13, 0.12, 0.1],
    boots: [0.07, 0.07, 0.08],
    gloves: [0.16, 0.15, 0.13],
    skin: [0.9, 0.71, 0.58],
    hat: [0.36, 0.39, 0.3],
    fur: [0.66, 0.58, 0.44],
    m: MAT.CAMO,
    m2: MAT.CLOTH,
  },
  heavy: {
    suit: [0.24, 0.24, 0.28],
    suit2: [0.16, 0.16, 0.19],
    rig: [0.44, 0.13, 0.11],
    gear: [0.09, 0.09, 0.1],
    boots: [0.05, 0.05, 0.06],
    gloves: [0.08, 0.08, 0.09],
    skin: [0.84, 0.66, 0.55],
    hat: [0.14, 0.14, 0.17],
    glow: [1.0, 0.22, 0.15],
    m: MAT.CLOTH,
    m2: MAT.CLOTH,
  },
  dead: {
    suit: [0.34, 0.41, 0.45],
    suit2: [0.26, 0.29, 0.33],
    rig: [0.22, 0.26, 0.29],
    gear: [0.18, 0.2, 0.22],
    boots: [0.13, 0.14, 0.16],
    gloves: [0.58, 0.76, 0.63],
    skin: [0.62, 0.8, 0.66],
    glow: [0.65, 1.0, 0.4],
    frost: [0.86, 0.94, 1.0],
    m: MAT.CLOTH,
    m2: MAT.CLOTH,
  },
  varga: {
    suit: [0.98, 0.52, 0.14],
    suit2: [0.8, 0.8, 0.84],
    rig: [0.86, 0.42, 0.1],
    gear: [0.3, 0.2, 0.1],
    boots: [0.26, 0.2, 0.15],
    gloves: [0.22, 0.22, 0.26],
    skin: [0.92, 0.76, 0.64],
    hair: [0.34, 0.21, 0.11],
    fur: [0.92, 0.9, 0.82],
    m: MAT.CLOTH,
    m2: MAT.CLOTH,
  },
};
// a leg from the hip (the current frame): thigh, knee, shin, boot. len is hip to sole; a swings it, bend folds the knee
function leg(L, k, len, a, bend, side, st) {
  const ox = fx,
    oy = fy,
    oz = fz,
    oa = fa,
    th = len * 0.24,
    sh = len * 0.215;
  sub(0, 0, 0, a);
  p2(0, -th, 0, 0.098 * k, th + 0.03, 0.106 * k, CYL + 0.24, L.suit2, L.m2);
  if (st === 'moth' && side > 0) {
    p2(0.085, -th * 0.9, 0.01, 0.022, 0.075, 0.05, SOFT, L.gear, MAT.GEAR);
    p2(0, -th * 0.55, 0, 0.1, 0.014, 0.108, CYL, L.gear, MAT.GEAR);
  } // thigh holster
  if (st === 'rook' || st === 'guard')
    p2(side * 0.085 * k, -th * 1.05, 0, 0.03, 0.07, 0.065, SOFT, st === 'rook' ? L.rig : L.suit2, L.m2); // cargo pocket
  if (st === 'heavy') p2(0, -th, 0.05 * k, 0.085 * k, th * 0.8, 0.07 * k, SOFT, L.rig, MAT.METAL); // thigh plate
  sub(0, -2 * th, 0, bend);
  p2(0, 0, 0.008, 0.076 * k, 0.078 * k, 0.082 * k, ELL, L.suit2, L.m2);
  if (st !== 'varga' && st !== 'dead')
    p2(
      0,
      -0.005,
      0.062 * k,
      0.056 * k,
      0.062,
      0.034,
      SOFT,
      st === 'heavy' ? L.rig : L.gear,
      st === 'heavy' ? MAT.METAL : MAT.GEAR,
    ); // knee pad
  p2(0, -sh, 0, 0.08 * k, sh + 0.02, 0.088 * k, CYL + 0.3, L.suit2, L.m2);
  if (st === 'heavy') p2(0, -sh * 1.05, 0.045 * k, 0.062 * k, sh * 0.75, 0.05 * k, SOFT, L.rig, MAT.METAL); // greave
  if (st === 'dead') p2(0.02, -sh * 1.3, 0.02, 0.07, 0.08, 0.075, CYL + 0.1, L.skin, MAT.SKIN); // a torn trouser leg
  p2(0, -2 * sh + 0.05, 0, 0.074 * k, 0.075, 0.082 * k, CYL + 0.08, L.boots, MAT.GEAR);
  p2(0, -2 * sh - 0.03, 0.042, 0.074 * k, 0.045, 0.125 * k, SOFT, L.boots, MAT.GEAR);
  p2(0, -2 * sh - 0.066, 0.042, 0.078 * k, 0.012, 0.13 * k, SOFT, [0.03, 0.03, 0.035], MAT.GEAR); // sole
  fr(ox, oy, oz, oa);
}
// an arm from the shoulder (the current frame). The frame is left at the forearm, so a caller can put something in the hand
function arm(L, k, a, bend, side, st) {
  sub(0, 0, 0, a);
  p2(0, 0, 0, 0.074 * k, 0.076 * k, 0.08 * k, ELL, L.suit, L.m);
  if (st === 'heavy') p2(side * 0.012, 0.03, 0, 0.1 * k, 0.07, 0.105 * k, SOFT, L.rig, MAT.METAL); // pauldron
  if (st === 'moth') p2(side * 0.03, -0.02, 0, 0.062, 0.05, 0.075, SOFT, L.rig, MAT.GEAR); // shoulder pad
  if (st === 'dead') p2(side * 0.02, 0.055, -0.01, 0.05, 0.02, 0.06, ELL, L.frost, MAT.CLOTH);
  p2(0, -0.13, 0, 0.068 * k, 0.14, 0.072 * k, CYL + 0.2, L.suit, L.m);
  sub(0, -0.26, 0, bend);
  p2(0, 0, 0, 0.057 * k, 0.057 * k, 0.06 * k, ELL, L.suit, L.m);
  if (st === 'moth' || st === 'heavy')
    p2(
      0,
      0,
      -0.04 * k,
      0.045 * k,
      0.05,
      0.03,
      SOFT,
      st === 'heavy' ? L.rig : L.gear,
      st === 'heavy' ? MAT.METAL : MAT.GEAR,
    ); // elbow pad
  const bare = st === 'dead' && side > 0;
  p2(0, -0.115, 0, 0.056 * k, 0.125, 0.06 * k, CYL + 0.24, bare ? L.skin : L.suit, bare ? MAT.SKIN : L.m);
  if (st === 'moth') p2(side * 0.0, -0.13, 0.048, 0.03, 0.04, 0.012, SOFT, L.glow, MAT.EMIS); // wrist screen
  if (!bare)
    p2(
      0,
      -0.205,
      0,
      0.052 * k,
      0.03,
      0.056 * k,
      CYL,
      st === 'varga' ? L.fur : L.gloves,
      st === 'varga' ? MAT.CLOTH : MAT.GEAR,
    );
  p2(0, -0.268, 0.006, 0.044 * k, 0.05, 0.05 * k, SOFT, L.gloves, st === 'dead' ? MAT.SKIN : MAT.GEAR);
}
// the trunk from the hip line (the current frame) up to the neck; u stretches it for taller figures
function torso(L, k, u, st, pose) {
  p2(0, 0.035, 0, 0.176 * k, 0.1, 0.118 * k, SOFT, L.suit2, L.m2);
  p2(0, 0.215 * u, 0.0, 0.166 * k, 0.13 * u, 0.108 * k, SOFT, L.suit, L.m);
  p2(0, 0.375 * u, 0.004, 0.205 * k, 0.15 * u, 0.126 * k, SOFT, L.suit, L.m);
  p2(0, 0.475 * u, -0.004, 0.238 * k, 0.062, 0.108 * k, SOFT, L.suit, L.m); // shoulders
  p2(
    0,
    0.56 * u,
    0.0,
    0.052,
    0.055,
    0.055,
    CYL,
    st === 'moth' || st === 'rook' ? L.hood : st === 'heavy' ? L.gear : L.skin,
    st === 'guard' || st === 'varga' || st === 'dead' ? MAT.SKIN : MAT.CLOTH,
  );
  const by = 0.125; // belt height
  if (st !== 'dead') {
    p2(0, by, 0, 0.184 * k, 0.026, 0.124 * k, SOFT, L.gear, MAT.GEAR);
    p2(0, by, 0.122 * k, 0.03, 0.02, 0.008, BOXS, STEEL, MAT.METAL);
  }
  if (st === 'moth') {
    p2(0, 0.385 * u, 0.1, 0.165, 0.115, 0.045, SOFT, L.rig, MAT.GEAR); // chest rig
    for (const sx of [-0.09, 0, 0.09]) p2(sx, 0.3 * u, 0.135, 0.036, 0.05, 0.022, SOFT, L.gear, MAT.GEAR); // pouches
    for (const sx of [-0.12, 0.12]) {
      p2(sx, 0.43 * u, 0.0, 0.02, 0.112, 0.134, SOFT, L.gear, MAT.GEAR);
      p2(sx * 1.1, by, 0.1, 0.04, 0.045, 0.03, SOFT, L.gear, MAT.GEAR);
    }
    p2(0, 0.36 * u, -0.155, 0.135, 0.17, 0.06, SOFT, L.gear, MAT.GEAR);
    p2(0, 0.36 * u, -0.218, 0.02, 0.09, 0.006, BOXS, pose.off ? L.gear : L.glow, pose.off ? MAT.GEAR : MAT.EMIS); // slim pack with a light strip
    p2(0, 0.55 * u, 0.0, 0.085, 0.035, 0.085, CYL, L.hood, MAT.CLOTH); // collar
  } else if (st === 'rook') {
    p2(0, 0.37 * u, 0.1, 0.17, 0.12, 0.04, SOFT, L.rig, L.m);
    for (const sx of [-0.1, 0.1]) p2(sx, 0.26 * u, 0.13, 0.05, 0.06, 0.028, SOFT, L.rig, L.m);
    p2(0, 0.535 * u, 0.01, 0.13, 0.05, 0.135, ELL, L.hood, L.m); // scarf
    p2(0, 0.25 * u, -0.14, 0.2, 0.3, 0.035, SOFT, L.hood, L.m, 0.1); // cape
    p2(0.0, by, -0.13, 0.08, 0.05, 0.04, SOFT, L.gear, MAT.GEAR);
  } else if (st === 'guard') {
    p2(0, -0.02, 0, 0.196 * k, 0.07, 0.132 * k, SOFT, L.suit, L.m); // the skirt of the parka
    p2(0, 0.535 * u, 0.0, 0.135 * k, 0.05, 0.13 * k, ELL, L.fur, MAT.CLOTH); // fur collar
    for (const sx of [-0.115, 0.115]) p2(sx * k, by + 0.005, 0.105 * k, 0.045, 0.05, 0.03, SOFT, L.rig, MAT.CLOTH);
    p2(-0.13 * k, 0.44 * u, 0.115 * k, 0.03, 0.05, 0.022, SOFT, GUN, MAT.GEAR);
    p2(-0.13 * k, 0.56 * u, 0.115 * k, 0.005, 0.07, 0.005, CYL, GUN, MAT.GEAR); // radio and aerial
    p2(0, 0.34 * u, -0.15 * k, 0.12, 0.13, 0.05, SOFT, L.rig, MAT.CLOTH); // small pack
  } else if (st === 'heavy') {
    p2(0, 0.39 * u, 0.0, 0.215 * k, 0.16 * u, 0.14 * k, SOFT, L.suit2, MAT.GEAR);
    for (let i = 0; i < 3; i++)
      p2(0, (0.24 - i * 0.07) * u, 0.1 * k, 0.13 * k - i * 0.012, 0.03, 0.03, SOFT, L.rig, MAT.METAL); // belly plates
    p2(0, 0.54 * u, 0.0, 0.1, 0.05, 0.1, CYL, L.gear, MAT.GEAR); // gorget
    p2(0, 0.36 * u, -0.17 * k, 0.11, 0.13, 0.06, SOFT, L.gear, MAT.METAL);
    for (const sx of [-0.05, 0.05])
      p2(
        sx,
        0.46 * u,
        -0.235 * k,
        0.022,
        0.022,
        0.008,
        ELL,
        pose.off ? L.gear : L.glow,
        pose.off ? MAT.GEAR : MAT.EMIS,
      ); // power unit
  } else if (st === 'dead') {
    p2(0, -0.02, 0, 0.19, 0.06, 0.128, SOFT, L.suit, L.m);
    p2(0.07, 0.4 * u, 0.115, 0.07, 0.09, 0.02, ELL, L.rig, MAT.CLOTH);
    p2(-0.06, 0.24 * u, 0.105, 0.05, 0.06, 0.012, ELL, L.skin, MAT.SKIN); // a torn patch, bare ribs
    p2(-0.1, 0.5 * u, 0.02, 0.1, 0.035, 0.1, ELL, L.frost, MAT.CLOTH);
    p2(0.03, 0.43 * u, -0.11, 0.12, 0.08, 0.03, ELL, L.frost, MAT.CLOTH); // frost
  } else if (st === 'varga') {
    p2(0, -0.04, 0, 0.196, 0.09, 0.132, SOFT, L.suit, L.m);
    p2(0, 0.52 * u, -0.05, 0.15, 0.07, 0.12, ELL, L.fur, MAT.CLOTH); // the hood, down
    p2(0, 0.3 * u, 0.128, 0.008, 0.2, 0.004, BOXS, L.gear, MAT.GEAR);
    p2(0.1, 0.42 * u, 0.128, 0.035, 0.025, 0.004, BOXS, [0.95, 0.95, 0.98], MAT.CLOTH); // zip and a badge
  }
}
// the head, about its own centre (the current frame)
function head(L, st, pose) {
  const lit = !pose.off;
  if (st === 'moth') {
    p2(0, 0, 0, 0.112, 0.13, 0.118, ELL, L.hood, MAT.CLOTH);
    p2(0, 0.012, 0.062, 0.1, 0.034, 0.062, SOFT, L.gear, MAT.GEAR); // goggle band
    for (const sx of [-0.043, 0.043])
      p2(sx, 0.012, 0.118, 0.034, 0.024, 0.012, ELL, lit ? L.glow : L.gear, lit ? MAT.EMIS : MAT.GEAR);
    for (const sx of [-0.108, 0.108]) p2(sx, -0.005, 0.0, 0.022, 0.042, 0.042, ELL, L.gear, MAT.GEAR); // headset
    p2(0.085, -0.055, 0.07, 0.006, 0.006, 0.05, BOXS, L.gear, MAT.GEAR);
    p2(-0.108, 0.09, -0.01, 0.004, 0.07, 0.004, CYL, L.gear, MAT.GEAR);
  } else if (st === 'rook') {
    p2(0, 0, 0, 0.105, 0.125, 0.112, ELL, L.skin, MAT.SKIN);
    p2(0, -0.065, 0.012, 0.105, 0.065, 0.108, SOFT, L.hood, L.m); // scarf over the mouth
    p2(0, 0.065, 0, 0.158, 0.008, 0.158, CYL, L.hood, L.m);
    p2(0, 0.105, 0, 0.112, 0.045, 0.116, CYL + 0.12, L.hood, L.m, Math.PI); // brimmed hat
    p2(-0.04, 0.012, 0.1, 0.014, 0.01, 0.008, ELL, EYE, MAT.GEAR);
    p2(0.042, 0.012, 0.115, 0.026, 0.026, 0.03, CYL, L.gear, MAT.GEAR, HPI);
    p2(0.042, 0.012, 0.147, 0.02, 0.02, 0.004, ELL, lit ? L.glow : L.gear, lit ? MAT.EMIS : MAT.GEAR); // eyepiece
  } else if (st === 'heavy') {
    p2(0, 0.012, 0, 0.134, 0.142, 0.14, ELL, L.hat, MAT.METAL);
    p2(0, 0.012, 0.118, 0.092, 0.03, 0.022, SOFT, lit ? L.glow : L.gear, lit ? MAT.EMIS : MAT.GEAR); // visor slit
    p2(0, -0.07, 0.105, 0.045, 0.045, 0.04, CYL, L.gear, MAT.GEAR, HPI);
    for (const sx of [-0.07, 0.07]) p2(sx, -0.08, 0.075, 0.032, 0.032, 0.03, CYL, L.rig, MAT.METAL, HPI); // mask and filters
    p2(0, 0.11, -0.01, 0.02, 0.04, 0.11, SOFT, L.rig, MAT.METAL); // crest
  } else {
    p2(0, 0, 0, 0.105, 0.125, 0.112, ELL, L.skin, MAT.SKIN);
    p2(0, st === 'dead' ? -0.085 : -0.06, 0.022, 0.08, 0.055, 0.082, ELL, L.skin, MAT.SKIN); // jaw
    p2(0, -0.012, 0.106, 0.017, 0.028, 0.02, ELL, L.skin, MAT.SKIN); // nose
    if (st === 'dead') {
      if (lit) for (const sx of [-0.042, 0.042]) p2(sx, 0.02, 0.1, 0.02, 0.018, 0.01, ELL, L.glow, MAT.EMIS);
      p2(0, -0.075, 0.09, 0.04, 0.02, 0.012, ELL, EYE, MAT.GEAR); // open mouth
      p2(0.03, 0.1, -0.02, 0.07, 0.03, 0.075, ELL, L.frost, MAT.CLOTH);
    } else {
      for (const sx of [-0.04, 0.04]) {
        p2(sx, 0.018, 0.1, 0.015, 0.011, 0.008, ELL, EYE, MAT.GEAR);
        p2(sx, 0.04, 0.098, 0.022, 0.006, 0.008, SOFT, st === 'varga' ? L.hair : [0.25, 0.18, 0.12], MAT.CLOTH);
      }
      for (const sx of [-0.105, 0.105]) p2(sx, 0, 0, 0.012, 0.03, 0.02, ELL, L.skin, MAT.SKIN); // ears
    }
    if (st === 'guard') {
      p2(0, 0.075, -0.005, 0.124, 0.07, 0.13, SOFT, L.hat, MAT.CLOTH);
      p2(0, 0.062, 0.118, 0.085, 0.034, 0.02, SOFT, L.fur, MAT.CLOTH); // fur hat, front flap
      for (const sx of [-0.118, 0.118]) p2(sx, 0.0, -0.01, 0.022, 0.075, 0.065, SOFT, L.fur, MAT.CLOTH);
      p2(0, 0.068, 0.14, 0.014, 0.014, 0.004, ELL, [0.85, 0.2, 0.15], MAT.GEAR); // ear flaps, badge
    } else if (st === 'varga') {
      p2(0, 0.04, -0.02, 0.114, 0.11, 0.118, ELL, L.hair, MAT.CLOTH);
      p2(0, 0.06, -0.12, 0.05, 0.05, 0.05, ELL, L.hair, MAT.CLOTH); // hair and a bun
      p2(0, 0.018, 0.108, 0.09, 0.006, 0.004, BOXS, EYE, MAT.GEAR);
      for (const sx of [-0.04, 0.04]) p2(sx, 0.014, 0.11, 0.028, 0.02, 0.003, SOFT, [0.55, 0.75, 0.85], MAT.GEAR); // glasses
    }
  }
}
// weapons, laid along the forearm they are held in (the frame arm() leaves)
function rifle(long) {
  p2(0.0, -0.3, 0.075, 0.022, 0.13, 0.04, SOFT, GUN, MAT.METAL);
  p2(0, -0.14, 0.085, 0.02, 0.09, 0.045, SOFT, WOOD, MAT.GEAR); // receiver, stock
  p2(0, -0.31, 0.135, 0.016, 0.05, 0.028, SOFT, GUN, MAT.METAL, -0.3);
  p2(0, -0.5, 0.07, 0.013, 0.13, 0.013, CYL, GUN, MAT.METAL);
  p2(0, -0.44, 0.075, 0.02, 0.06, 0.024, SOFT, WOOD, MAT.GEAR); // magazine, barrel, handguard
  p2(0, -0.6, 0.048, 0.004, 0.012, 0.012, BOXS, GUN, MAT.METAL);
}
function longRifle() {
  // Rook's: along +z of the current frame
  p2(0, 0, -0.3, 0.02, 0.045, 0.14, SOFT, [0.2, 0.22, 0.15], MAT.GEAR);
  p2(0, 0.01, -0.02, 0.022, 0.035, 0.16, SOFT, GUN, MAT.METAL);
  p2(0, 0.012, 0.36, 0.011, 0.24, 0.011, CYL, GUN, MAT.METAL, HPI);
  p2(0, 0.012, 0.66, 0.019, 0.1, 0.019, CYL, [0.13, 0.14, 0.15], MAT.METAL, HPI); // barrel, suppressor
  p2(0, 0.065, 0.0, 0.02, 0.1, 0.02, CYL, GUN, MAT.METAL, HPI);
  p2(0, 0.065, 0.104, 0.016, 0.016, 0.004, ELL, [0.4, 0.75, 0.9], MAT.GEAR);
  p2(0, -0.05, 0.02, 0.014, 0.035, 0.03, SOFT, GUN, MAT.METAL); // scope, magazine
}
function pistol() {
  p2(0, -0.31, 0.06, 0.016, 0.03, 0.085, SOFT, GUN, MAT.METAL);
  p2(0, -0.31, 0.17, 0.02, 0.02, 0.045, CYL, [0.13, 0.14, 0.16], MAT.METAL, HPI);
}
let SNIPER = false;
// a whole figure drawn inside one body (the characters, Varga): pose and gait are worked out here
function figure(style, H, amp, ph, pose) {
  const st = style === 'op' ? (SNIPER ? 'rook' : 'moth') : style,
    L = LOOK[st],
    k = st === 'heavy' ? 1.12 : st === 'varga' ? 0.94 : 1;
  const sw = Math.sin(ph) * 0.7 * amp,
    kn = (d) => Math.max(0, Math.sin(ph * 1 + (d > 0 ? Math.PI : 0) + 1.0)) * 1.0 * amp;
  let hipY = -H + 0.803,
    hipZ = 0,
    lean = 0.05 + 0.2 * amp,
    la = [sw, -sw],
    lb = [kn(-1), kn(1)],
    aa = [-sw * 0.8, sw * 0.8],
    ab = [-0.2 - 0.35 * amp, -0.2 - 0.35 * amp],
    ht = 0;
  if (pose.stance === 1) {
    const s2 = Math.sin(ph) * 0.25 * amp;
    hipY = -H + 0.47;
    hipZ = -0.12;
    lean = 0.55;
    la = [-1.25 + s2, -1.05 - s2];
    lb = [1.9 - s2, 1.75 + s2];
    aa = [-0.5, -0.7];
    ab = [-0.9, -0.8];
    ht = -0.35;
  } else if (pose.stance === 2) {
    const cr = Math.sin(ph) * 0.12 * amp;
    hipY = -H + 0.13;
    hipZ = -0.25;
    lean = HPI - 0.1;
    la = [HPI + cr - 0.02, HPI - cr - 0.02];
    lb = [0.05 + cr, 0.05 - cr];
    aa = [-1.3 - cr, -1.3 + cr];
    ab = [-0.4, -0.4];
    ht = -1.05;
  }
  if (st === 'dead') {
    aa = [-1.35 + 0.14 * Math.sin(ph * 0.5), -1.15 - 0.14 * Math.sin(ph * 0.5)];
    ab = [-0.2, -0.3];
    lean = pose.dormant ? 0.12 : 0.34;
    ht = 0.25;
    if (pose.dormant) {
      aa = [0.05, -0.05];
    }
  }
  if (st === 'guard' || st === 'heavy') {
    aa = pose.aim ? [-1.25, -1.4] : [-0.3 - sw * 0.3, -0.5];
    ab = pose.aim ? [-0.4, -0.1] : [-0.3, -0.5];
  }
  if (st === 'varga' && pose.bound) {
    aa = [0.3, 0.3];
    ab = [0.2, 0.2];
    lean = 0.16;
    ht = 0.25;
  }
  if (pose.aim && (st === 'moth' || st === 'rook') && pose.stance !== 2) {
    aa = [-1.15, -1.4];
    ab = [-0.6, -0.08];
  }
  const u = 1;
  for (let i = 0; i < 2; i++) {
    const side = i ? 1 : -1;
    fr(side * 0.095 * k, hipY, hipZ, 0);
    leg(L, k, 0.8, la[i], lb[i], side, st);
  }
  fr(0, hipY, hipZ, lean);
  torso(L, k, u, st, pose);
  for (let i = 0; i < 2; i++) {
    const side = i ? 1 : -1;
    fr(0, hipY, hipZ, lean);
    sub(side * 0.275 * k, 0.455 * u, 0, aa[i] - lean);
    arm(L, k, 0, ab[i], side, st);
    if (side > 0 && (st === 'guard' || st === 'heavy')) rifle();
    if (side > 0 && pose.aim && st === 'moth') pistol();
    if (side > 0 && st === 'rook' && pose.aim && pose.stance !== 2) {
      sub(-0.13, -0.2, 0.07, HPI + 0.08);
      longRifle();
    }
  }
  fr(0, hipY, hipZ, lean);
  sub(0, 0.69 * u, 0.012, ht - lean * 0.6);
  head(L, st, pose);
  if (st === 'rook' && !pose.off) {
    // the long rifle: slung across the back, laid ahead when prone, shouldered when aiming
    if (pose.stance === 2) {
      fr(0.17, -H + 0.09, 0.45, 0);
      longRifle();
    } else if (!pose.aim) {
      fr(0, hipY, hipZ, lean);
      sub(-0.13, 0.1, -0.2, -HPI - 0.1);
      longRifle();
    }
  }
}
// one body of a jointed figure (guards, armored guards, the thawed): each call draws the part that body is
function rigPart(e, b, role, kind, sp, t, hx, hy, hz) {
  const st = e.t === 'dead' ? 'dead' : e.t === 'heavy' ? 'heavy' : 'guard',
    L = LOOK[st],
    k = st === 'heavy' ? 1.22 : 1.1,
    pose = { off: e.st === ST.DOWN, dormant: e.st === ST.DORMANT };
  const walking = Gm.canAct(e) && sp > 0.25,
    amp = walking ? Math.min(1, sp / 2.2) : 0,
    ph = t * 0.013 + e.b * 1.7,
    sw = Math.sin(ph) * 0.6 * amp; // the stride is drawn only; the bodies themselves slide
  const off = role >= 0 && e.limp[role] === 2,
    loose = role >= 0 && e.limp[role] > 0;
  if (kind === K.PLATE) {
    const P = e.pl.find((q) => q[0] === b),
      pm = st === 'heavy' ? MAT.METAL : MAT.CLOTH;
    if (P && P[1] === 0) {
      part(0, -0.085, 0, hx * 1.04, 0.115, hz * 1.0, ELL, L.rig, pm);
      part(0, 0.02, -0.01, 0.022, 0.03, hz * 0.8, SOFT, L.gear, MAT.METAL);
      return;
    } // a skull cap over the helmet, with a crest
    if (hx < 0.05) {
      part(0, 0, 0, hx, hy * 0.96, hz, SOFT, L.rig, pm);
      return;
    } // leg plates
    const sg = P && P[4] < 0 ? -1 : 1;
    part(0, 0, -0.012 * sg, hx * 0.94, hy * 0.96, hz + 0.012, SOFT, L.rig, pm);
    if (st === 'guard')
      for (const sx of [-0.12, 0, 0.12]) part(sx, -0.06, hz + 0.02, 0.045, 0.07, 0.022, SOFT, L.gear, MAT.GEAR);
    else if (sg > 0) {
      for (const sx of [-0.115, 0.115]) part(sx, 0.11, hz + 0.014, 0.1, 0.085, 0.018, SOFT, L.rig, pm);
      part(0, -0.1, hz + 0.014, 0.012, 0.13, 0.012, SOFT, L.gear, MAT.METAL);
      part(0, 0.21, hz + 0.02, 0.05, 0.012, 0.006, BOXS, pose.off ? L.gear : L.glow, pose.off ? MAT.GEAR : MAT.EMIS);
    }
    return;
  }
  if (b === e.b) {
    fr(0, -0.31, 0, 0);
    torso(L, k, 1.1, st, pose);
  } else if (role === 0) {
    fr(0, 0, 0, st === 'dead' && !pose.dormant ? 0.2 : 0);
    head(L, st, pose);
    if (off) part(0, -0.14, 0, 0.05, 0.03, 0.05, ELL, BLOOD, MAT.CLOTH);
  } else if (role === 1 || role === 2) {
    const side = role === 2 ? -1 : 1;
    fr(0, 0.26, 0, role === 1 && !loose ? -sw * 0.7 : 0);
    arm(L, k, 0, loose ? -0.1 : role === 2 ? -0.3 : -0.25 - 0.3 * amp, side, st);
    if (role === 2 && st !== 'dead' && !e.noGun) rifle();
    if (off) part(0, 0.3, 0, 0.05, 0.025, 0.05, ELL, BLOOD, MAT.CLOTH);
  } else if (role >= 3) {
    const side = role === 3 ? 1 : -1,
      d = role === 3 ? 1 : -1,
      a = loose ? 0 : d * sw,
      bend = loose ? 0 : Math.max(0, Math.sin(ph + (d > 0 ? Math.PI : 0) + 1.0)) * 0.9 * amp;
    fr(0, 0.42, 0, a);
    leg(L, k, 0.86, 0, bend, side, st);
    if (off) part(0, 0.44, 0, 0.07, 0.025, 0.07, ELL, BLOOD, MAT.CLOTH);
  }
}
