// game.js, part: the zombie's settings, placing it, and steering it like coldsnap's stick. The parts are joined in the order src/sources.json lists and share one scope.
// ---- the dead that walks on machine legs (version 15's zombie, back in version 36) ----
// Its body is coldsnap's walking machine, built by coldsnap's own code in a second machine world, redrawn to a person's
// build (ZBODY). Twelve leg joints and the machine's own foot placement carry it. With narrow feet and half strength that is
// not enough, so it keeps the machine's six steadying rockets on its torso; they are drawn whenever they fire. Everything
// else that is not legs is off: no hull damper, no foot latch, no height rail, no sway shaper, no touchdown ease, no runaway brake.
// The version 16 body that moved by search (crawl, getting up, rounds through flesh and bone, part health, nerves) is kept in src/pre-mech/.
const ZPART = [0, 16, 13, 15, 9, 14, 3]; // its links for the picker: hull, head, torso, right arm, right thigh, left arm, left thigh
const ZD = {
  farIT: 8, // (version 166) 12 before; Jeff's card "Use fewer physics passes for zombies more than 6 m away?": about 40% less physics time for the dead
  farD: 6,
  nearIT: 0, // solver passes for a body standing within farD of him (0: the full 20)
  downIT: 6, // (version 166) 10 before, with farIT. (version 99) solver passes for a body on the ground, near or far: its joints carry little weight lying down, so ten passes hold it as twenty did (my number; about a fifth cheaper per body measured)
  more: 11,
  right: 1,
  retry: 8,
  gasTry: 4e6,
  walkV: 0.9,
  crawlV: 0.45,
  noCrawl: 0,
  pace: 0.55,
  turnTol: 0.35,
  reach: 1.0,
  legGain: 5,
  legRamp: 1.5,
  dur: 420,
  halt: 40,
  rise: 2,
  headKill: 3,
  jointHurt: 60,
  shove: 3,
  feed: 1,
  armK: 3,
  slim: 1,
  elbowT: -1.1,
}; // feed: steer the way coldsnap's game steers from a stick (zFeed); armK: its shoulders take 3 times the machine's rated load before an arm tears off (my guess for a person's)
function zOf(g, e) {
  const zw = g.s.zw;
  if (!zw) return null;
  return e && e.mi != null ? zw.mechs[e.mi] : zw.mechs[0];
} // a zombie's own body; with no zombie named, the first one
function zEnts(g) {
  const s = g.s;
  return s.zw ? s.ents.filter((e) => e.t === 'zdead' && e.mi != null && !e.zfar) : [];
} // every zombie in the yard (version 62: three)
function zNear(g) {
  const o = op(g);
  let best = null,
    bd = 1e9;
  if (!o) return null;
  for (const e of zEnts(g)) {
    if (e.st === ST.DOWN) continue;
    const m = zOf(g, e),
      d = Math.hypot(m.hull.pos.x * MS - px(g, o.b), m.hull.pos.z * MS - pz(g, o.b));
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  return best;
} // the nearest one still up
function spawnZ(g, x, z, yaw, later) {
  // later: the settle waits until all are placed, so each settles once, together
  const s = g.s,
    w = g.w;
  mscale(1);
  const first = !s.zw,
    zw = s.zw || Mx.makeWorld(HW / MS, HH / MS);
  if (first)
    Mx.bindField(zw); /* every zombie stands in the one machine world, so their bodies meet each other for real */
  const R = Mx.RIG,
    keep = JSON.stringify(R);
  R.hipX = ZBODY.hipX;
  R.foot.hx = ZBODY.footHx;
  R.foot.hz = ZBODY.footHz;
  R.hull.hx = ZBODY.hullHx;
  if (ZD.slim) {
    if (ZBODY.hullHz) R.hull.hz = ZBODY.hullHz;
    R.upper = ZBODY.upper;
  }
  for (const k in R.wlFrac) R.wlFrac[k] *= ZBODY.strength; // the machine's plan redrawn to a person's build, for this one build only
  const mech = Mx.buildMech(zw, { x: x / MS, z: z / MS, yaw: yaw || 0, team: 2 });
  Mx.bindField(zw);
  Object.assign(R, JSON.parse(keep));
  delete R.upper;
  mech.thrustersOn = true;
  mech.thrustAssist = true;
  mech.magicRide = 0;
  mech.magicAnchor = 0;
  mech.magicRail = 0;
  mech.magicSway = 0;
  mech.magicTd = 0;
  mech.noArrest = 1;
  mech.zd = 1;
  if (ZD.gov) mech._govCap = ZD.gov;
  if (ZD.armKp)
    for (const sd of ['L', 'R']) {
      const j = mech.arms[sd];
      j.kp *= ZD.armKp;
      j.kd *= Math.sqrt(ZD.armKp);
    }
  if (ZD.armK)
    for (const j of mech.joints) if (j.name.indexOf('armSwing') >= 0 || j.name.indexOf('armAb') >= 0) j.env *= ZD.armK;
  /* the shoulder's second axis is rated as its first */ if (ZD.legK)
    for (const j of mech.joints) if (j.name.indexOf('arm') < 0 && j.name !== 'waist') j.env *= ZD.legK;
  mech.gasJ = ZD.right ? mech.gasMax : 0;
  mech.gasPwr = ZD.right ? 500e3 : 0; // gas: the compressor charges the store while it is down, and a charged store buys a try at getting up (coldsnap's self-righting), full at the start
  const e = {
    t: 'zdead',
    b: -1,
    st: ST.HUNT,
    parts: [],
    plan: null,
    id: s.ents.length,
    grp: 851,
    park: 0,
    act: null,
    fell: 0,
    falls: 0,
    still: 0,
    run: 0,
    near: 1,
  };
  s.ents.push(e);
  for (const b of mech.links) {
    const kind = b.kind === 'mech' ? K.MECH : b.kind === 'mechfoot' ? K.MFOOT : K.MLINK;
    const si = w.addBox(b.pos.x * MS, b.pos.y * MS, b.pos.z * MS, b.hx * MS, b.hy * MS, b.hz * MS, 0, {
      kind,
      group: 851,
      friction: b.friction,
      restitution: 0,
    });
    b.si = si;
    w.I[si * NI + IO.OW] = e.id;
    e.parts.push(si);
  }
  e.b = mech.hull.si;
  s.zw = zw;
  if (first) s.zIdx = e.id;
  e.mi = zw.mechs.indexOf(mech);
  mech.eid = e.id;
  e.park = 1;
  mech.hp = zHealthM(mech, e);
  mscale(0);
  if (!later) zSettle(g);
  return e;
}
function zLegGain(mech) {
  if (!ZD.legGain || mech.frozen || !mech.state.spawnDone || (mech._legGain || 0) >= 1) return;
  const was = 1 + (ZD.legGain - 1) * (mech._legGain || 0);
  mech._legGain = Math.min(1, (mech._legGain || 0) + (ZD.legRamp ? ((1 / 120) * MSUB) / ZD.legRamp : 1));
  const k = (1 + (ZD.legGain - 1) * mech._legGain) / was;
  for (const j of mech.joints)
    if (/^[LR](hipRoll|hipPitch|knee)$/.test(j.name)) {
      if (j._kd0 == null) j._kd0 = j.kd / was;
      j.kp *= k;
      j.kd = Math.min(j._kd0 * was * k, 0.9 * j.Ichain * 120);
    }
} /* once it stands settled: its hips and knees held ZD.legGain times as firmly as the machine's own gain law gives for joints of its strength (the gain law ties firmness to strength; a person's legs are weaker than the machine's but held as firmly). Strength itself is unchanged. */
function zSettle(g) {
  const zw = g.s.zw;
  mscale(1);
  for (let i = 0; i < 480; i++) Mx.stepWorld(zw, null);
  /* the machines' own spawn settle */ for (const m of zw.mechs) mechSync(g, m);
  mscale(0);
}
// COLDSNAP'S STICK FEED (DepotGame feedMechCommands), with the way to its prey as the stick: forward share as travel (up to ZD.pace), sideways share as a
// side step (up to 0.22), the heading target led at most 0.5 rad past where it faces, and a held hard turn (over 0.5 rad for 0.6 s) while walking
// sent through coldsnap's march-in-place pivot, which it ends when the turn is in, as coldsnap does when the stick is let go.
function zEndPivot(mech) {
  const st = mech.state;
  st.aboutFace = null;
  st.headingT = st.heading;
  st.recoverT = Math.max(st.recoverT || 0, 0.5);
}
function zFeed(zw, mech, e, ux, uz, err) {
  const st = mech.state,
    h = st.heading;
  err = C.fm.atan2(ux, uz) - h;
  while (err > C.fm.PI) err -= C.fm.TAU;
  while (err < -C.fm.PI) err += C.fm.TAU;
  const fS = ux * C.fm.sin(h) + uz * C.fm.cos(h),
    lS = ux * C.fm.cos(h) - uz * C.fm.sin(h),
    dt = (1 / 120) * MSUB;
  const tf = fS >= 0 ? Math.min(ZD.pace, fS * ZD.pace) : Math.max(-0.42, fS * 0.42),
    tl = Math.max(-0.22, Math.min(0.22, lS * 0.26));
  e.hardT = Math.abs(err) > (ZD.pe || 0.5) ? (e.hardT || 0) + dt : 0;
  if (e.hardT > (ZD.pt == null ? 0.6 : ZD.pt) && st.mode === 'WALK' && !st.aboutFace) {
    Mx.mechPivot(zw, mech);
    e.hardT = 0;
  }
  if (st.aboutFace && st.afLive && Math.abs(err) < 0.1) zEndPivot(mech);
  Mx.mechCommand(mech, {
    travel: tf,
    lateral: ZD.side ? tl : 0,
    heading: h + Math.max(-(ZD.lead || 0.5), Math.min(ZD.lead || 0.5, err)),
  });
}
// CRAWLING (version 49). Down, it drags itself at its prey with what it has. Each arm reaches and pulls in turn, the chest twisted onto the pulling side
// so the reaching shoulder rides clear of the ground; the knee on the reaching side draws up and the other leg pushes off. Ground grip does all the moving:
// the forearm on the ground (skin and fingers, friction 0.95, as the soles) holds while the shoulder and elbow drag the body across it (cloth, 0.6).
// Each limb works with what its joints have left (hP, hN), and a torn limb is simply not there. Phases change on what the body has done, not on a clock.
// Shoulder and elbow strength (80 and 60 newton metres, a grown man's) and the shoulder's reach (170 degrees up, 50 back) are my numbers, not measured.
const ZC = {
  sh: 85000,
  el: 64000,
  kpS: 1.2,
  kdS: 0.1,
  lo: -3.0,
  hi: 0.9,
  grip: 0.95,
  hlo: -2.0,
  reach: -2.207,
  pull: -0.066,
  elR: -1.724,
  elP: -1.888,
  roll: 0.652,
  hipF: -0.832,
  kneeF: 2.142,
  hipP: 0.626,
  kneeP: 0.648,
  hRr: 0.243,
  hRp: 0.354,
  anR: 0.495,
  anP: 0.389,
  T: 1.277,
  kT: 0.124,
  kRe: 0.948,
  kW: -0.406,
  kAR: -0.151,
  kY: -0.367,
  rHip: -1.215,
  rKnee: 1.6,
  rRoll: -0.141,
  rYaw: 0.105,
  rHip2: 0.296,
  rKnee2: 0.358,
  rArm: -2.331,
  rArm2: -2.275,
  rEl: -0.764,
  rWaist: -0.43,
  rSd: -0.073,
  flip: 0.493,
  pvOn: 9,
  pvA: -0.056,
  pvE: -1.792,
  pvR: -0.406,
  pvY: 0.456,
  pvH: -0.12,
  pvH2: 0.711,
  pvK: 2.178,
  pvB: 0.468,
  pvW: 0.007,
  pvT: 1.233,
  back: 2,
  cA: 1.3,
  cAA: 0.8,
  cE: -0.306,
  cES: -1.316,
  cH: -0.684,
  cHA: 0.59,
  cK: 1.528,
  cKL: 0.635,
  cAn: -0.055,
  cT: 1.254,
  cS: -0.352,
  cW: -0.301,
  gReach: 2.2,
  gNear: 1.0,
  army: 1,
  aMin: 0.35,
  aT: 0.6,
  abR: 2.387,
  abP: 0.795,
  swR: 0.4,
  swP: -0.706,
  elA: -1.055,
  elB: -0.536,
  lgR: 0.152,
  lgH: 0.125,
  lgK: 1.663,
  lgA: -0.253,
  lpR: -0.103,
  lpH: 0.572,
  lpK: 0.765,
  lpA: 0.143,
  lgY: 0.036,
  aW: -0.066,
  kSt: 0.8,
  jit: 0.12,
  quad: 0,
  aC: -1.5,
  aA: 0.4,
  hC: -1.4,
  hA: 0.3,
  kQ: 1.6,
  kL: 0.4,
  eQ: -0.1,
  eS: -0.8,
  qT: 0.7,
  anQ: 0,
  qS: 0,
  qW: 0,
}; // the crawl's settings: found by a cross-entropy search on the bench (cem2.py, seed 3982538672), scored on ground closed head first from five starts
const ZCV = [{}]; // one way of crawling for now (trying several and keeping the best measured did worse on the bench)
const ZCW = { win: 4, min: 0.1 }; // it judges each way over 3 s of its own time and keeps the best while it closes at least 5 cm a second, else it tries the next
