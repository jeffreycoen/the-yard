// game.js, part: what wounds do to the zombie's joints, its health, and whether it can stand. The parts are joined in the order src/sources.json lists and share one scope.
// a push on one part at a point: the part gains exactly momentum dp x mass (real units in, the solver's units applied)
function zPush(cr, b, px_, py_, pz_, dv, m) {
  const K9 = cr.mech ? 1 / MIMP : 128,
    J = { x: dv[0] * m * K9, y: dv[1] * m * K9, z: dv[2] * m * K9 },
    r = { x: px_ * 4 - b.pos.x, y: py_ * 4 - b.pos.y, z: pz_ * 4 - b.pos.z }; // lengths x 4, masses x 64, times x 2: momentum x 128
  b.v.x += J.x * b.invM;
  b.v.y += J.y * b.invM;
  b.v.z += J.z * b.invM;
  const tq = { x: r.y * J.z - r.z * J.y, y: r.z * J.x - r.x * J.z, z: r.x * J.y - r.y * J.x },
    I = b.invIw;
  b.w.x += I[0] * tq.x + I[3] * tq.y + I[6] * tq.z;
  b.w.y += I[1] * tq.x + I[4] * tq.y + I[7] * tq.z;
  b.w.z += I[2] * tq.x + I[5] * tq.y + I[8] * tq.z;
}
// THE MACHINE'S LINKS AS A PERSON'S PARTS (version 40). Each link of the zombie is named as the part of a person it stands for, so rounds and blows are
// followed through it in flesh, bone and brain exactly as they were through the version 16 body (zRound, zBlow). What that does to it is physical:
// muscle cut in a part takes the same share of strength from the joints that part works; a cut nerve silences its joint one way; a broken bone leaves
// the joints it levers with 8% of their strength (my guess at what the flesh round a broken bone still carries); every wound lowers the load its joints
// take before they tear, and a joint that tears lets its limb go as a loose body. A destroyed brain or a cut spine leaves the joints it drove limp.
// WOUNDS ADD UP (version 70). Besides the flesh its channel cuts, a round tears the flesh round the channel in proportion to the energy it leaves in
// the part: ZE joules leave a part with none of its muscle working. The trunk carries the body's weight over the legs, so the muscle left in chest and
// belly scales the hips, knees and waist; with too little left in the trunk or in a leg, it cannot stand and is not stood up. All ZE numbers and both
// thresholds are my guesses, set so three or four .45 rounds to the body put it down.
const ZE = { chest: 1200, pelvis: 1200, thigh: 900, shank: 900, uarm: 900, farm: 900, foot: 900 },
  ZDOWN = { trunk: 0.35, leg: 0.3 };
function zTrunk(cr) {
  const M = cr.mus || {};
  return (M.chest == null ? 1 : M.chest) * (M.pelvis == null ? 1 : M.pelvis);
}
const ZML = ['pelvis', 'thigh', 'thigh', 'thigh', 'shank', 'shank', 'foot']; // pelvis, then each leg's yaw block, hip block, thigh, shin, ankle block, foot
const ZLEG = [
  'LhipYaw',
  'LhipRoll',
  'LhipPitch',
  'Lknee',
  'LanklePitch',
  'LankleRoll',
  'RhipYaw',
  'RhipRoll',
  'RhipPitch',
  'Rknee',
  'RanklePitch',
  'RankleRoll',
];
const ZJA = {
  knee: 'knee',
  hipF: 'hipPitch',
  hipA: 'hipRoll',
  hipY: 'hipYaw',
  ankle: 'anklePitch',
  ankR: 'ankleRoll',
  elbow: 'elbow',
  shF: 'armSwing',
  shA: 'armSwing',
  wrist: 'elbow',
}; // a shoulder and an elbow; no wrist, its hand is the end of its forearm
function zCr(mech) {
  if (mech.cr) return mech.cr;
  mech.links.forEach((b, i) => {
    if (i === 0) {
      b.seg = 'pelvis';
      b.nm = 'pelvis';
    } else if (i <= 12) {
      const S = i <= 6 ? 'L' : 'R',
        k = i <= 6 ? i : i - 6;
      b.seg = ZML[k];
      b.nm = S + ZML[k];
    } else if (i === 13) {
      b.seg = 'chest';
      b.nm = 'chest';
    } else if (i === 14 || i === 15) {
      b.seg = 'uarm';
      b.nm = (i === 14 ? 'L' : 'R') + 'uarm';
    } else if (i === 16) {
      b.seg = 'head';
      b.nm = 'head';
    } else if (i >= 19) {
      b.seg = 'farm';
      b.nm = (i === 19 ? 'L' : 'R') + 'farm';
    } else {
      b.seg = 'pack';
      b.nm = 'pack' + i;
    }
  }); // 19, 20: the forearms
  const J = {};
  for (const j of mech.joints) J[j.name] = j;
  for (const S of ['L', 'R']) for (const k in ZJA) J[S + k] = J[S + ZJA[k]];
  return (mech.cr = { mech: 1, links: mech.links, joints: mech.joints, J, lost: {}, mus: {}, broken: {} });
}
function zMechMul(cr) {
  // each joint's strength each way: nerves, then the muscle left in the parts that work it, then broken bones
  zNerveMul(cr);
  const M = cr.mus || {},
    B = cr.broken || {},
    m = (k) => (M[k] == null ? 1 : M[k]);
  for (const S of ['L', 'R']) {
    const f = (segs) => segs.reduce((a, q) => a * m(S + q), 1) * (segs.some((q) => B[S + q]) ? 0.08 : 1),
      set = (n, segs) => {
        const j = cr.J[S + n],
          k = f(segs);
        j.hP *= k;
        j.hN *= k;
      };
    set('hipYaw', ['thigh']);
    set('hipRoll', ['thigh']);
    set('hipPitch', ['thigh']);
    set('knee', ['thigh', 'shank']);
    set('anklePitch', ['shank']);
    set('ankleRoll', ['shank']);
    set('armSwing', ['uarm']);
    if (cr.J[S + 'elbow'] && cr.J[S + 'elbow'].name) set('elbow', ['uarm']);
  }
  const wj = cr.J.waist,
    k = m('chest') * m('pelvis');
  wj.hP *= k;
  wj.hN *= k;
  for (const S of ['L', 'R'])
    for (const n of ['hipPitch', 'knee']) {
      const j = cr.J[S + n];
      j.hP *= k;
      j.hN *= k;
    } /* the trunk carries its weight over the legs */
  for (const j of cr.joints)
    if (j.dead) {
      j.hP = 0;
      j.hN = 0;
    }
}
function zAfter(g, e, mech, cr) {
  // after any wound: strengths, its health readout, and whether its legs can stand it up again
  if (e.st === ST.DOWN && (e.cause === 'head' || e.cause === 'wounds')) {
    for (const j of cr.joints) j.dead = 1;
    mech.thrustersOn = false;
  }
  zMechMul(cr);
  const h = zHealth(cr);
  for (const S of ['L', 'R']) {
    if (cr.J[S + 'armSwing'].torn || (cr.J[S + 'elbow'] && cr.J[S + 'elbow'].torn)) h[S + 'arm'] = 0;
    if (ZLEG.some((n) => n[0] === S && cr.J[n].torn)) h[S + 'leg'] = 0;
  }
  if (e.st === ST.DOWN && e.cause === 'head') h.head = 0;
  mech.hp = h;
  e.zwear = 600 - Object.values(h).reduce((p, v) => p + v, 0);
  const B = cr.broken;
  e.noRise =
    e.noRise ||
    (cr.spine
      ? 'its spine is cut'
      : B.Lthigh || B.Rthigh
        ? 'a thigh bone is broken'
        : B.Lshank || B.Rshank
          ? 'a shin bone is broken'
          : mechLegTorn(mech)
            ? 'a leg is torn off'
            : zTrunk(cr) < ZDOWN.trunk
              ? 'its body is too torn to carry it'
              : ['L', 'R'].some(
                    (S) =>
                      (cr.mus[S + 'thigh'] == null ? 1 : cr.mus[S + 'thigh']) *
                        (cr.mus[S + 'shank'] == null ? 1 : cr.mus[S + 'shank']) <
                      ZDOWN.leg,
                  )
                ? 'a leg is too torn to stand on'
                : null);
  e.tornN = mech.joints.filter((j) => j.torn).length;
}
// a round or a swing that strikes it (version 15's rule): the blow lands on the struck link and its joints carry it or not. A hard blow on the
// head ends it; blows near a joint wear that joint, and a leg joint worn through ends its walking. A gun round counts with version 15's
// game-sized weight times speed (WPN m x v), not the real round's, so hits do what they did in version 15.
function zStruck(g, e, sb, imp, x, y, z, ob) {
  const mech = zOf(g, e);
  if (!mech) return;
  if (e.st === ST.DOWN) {
    if (mech.frozen) zFreeze(g, e, false);
    const pd = ob != null && ob >= 0 ? entOfBody(g, ob) : null;
    if (!(pd && pd.t === 'proj' && pd.wid && RND[pd.wid] && pd.dir)) return;
  } /* (version 77) dead: a round still goes through it and pushes it (it wakes from rest for that), nothing else is worked out */
  if (mech.zwA) zwOff(g, e, mech, 'hit');
  if (mech.frozen) zAlert(g, e, 'hit');
  const pe = ob != null && ob >= 0 ? entOfBody(g, ob) : null;
  if (pe && (pe.t === 'wallb' || pe.t === 'wslab' || pe.t === 'stone')) return; /* a brick of the mortared wall: its push is the solver's contact and its wound is worked out as a blunt blow (masonry.js wallTouch) */
  if (pe && pe.wid && BLOW[pe.wid] && (pe.k === 'swing' || pe.t === 'decoy' || pe.k === 'brick')) {
    if (!pe.zdone) {
      const cr = zCr(mech);
      zBlow(g, e, cr, pe, x, y, z, pe.lv || [0, 0, 0]);
      zAfter(g, e, mech, cr);
    }
    return;
  } // a swing or a thrown thing: followed into flesh and bone
  if (pe && pe.t === 'proj' && pe.wid && RND[pe.wid] && pe.dir) {
    if (!pe.zdone) {
      const cr = zCr(mech);
      zRound(g, e, cr, pe, x, y, z);
      zAfter(g, e, mech, cr);
    }
    return;
  } // a round: followed through flesh and bone, and on out if it gets through
  if (pe && pe.t === 'proj' && pe.wid && WPN[pe.wid] && WPN[pe.wid].c === 'gun') {
    if (pe.zdone) return;
    pe.zdone = 1;
    imp = WPN[pe.wid].m * WPN[pe.wid].v;
  }
  if (imp < 1) return;
  mscale(1);
  zWake(g);
  const X = x / MS,
    Y = y / MS,
    Z = z / MS;
  for (const b of mech.links)
    if (b.si === sb) {
      const dv = Math.min(ZD.shove, (imp / MIMP) * b.invM);
      const p = b.pos;
      let nx = p.x - X,
        ny = p.y - Y,
        nz = p.z - Z;
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      b.v.x += (nx / l) * dv;
      b.v.y += (ny / l) * dv;
      b.v.z += (nz / l) * dv;
    }
  let best = null,
    bd = 1e9;
  for (const j of mech.joints) {
    if (j.torn) continue;
    const p = j.b.pos;
    const d = (p.x - X) * (p.x - X) + (p.y - Y) * (p.y - Y) + (p.z - Z) * (p.z - Z);
    if (d < bd) {
      bd = d;
      best = j;
    }
  }
  if (best && bd < 1.6 * 1.6) best.jHealth = Math.max(0, best.jHealth - Math.min(0.5, imp / ZD.jointHurt));
  {
    const li = mech.links.findIndex((b) => b.si === sb),
      pt = ZPRT[li];
    if (pt) {
      if (!e.zDam) e.zDam = {};
      e.zDam[pt] = Math.min(1, (e.zDam[pt] || 0) + imp / (pt === 'head' ? 2 * ZD.headKill : ZD.jointHurt));
      e.zHitT = { p: pt, t: g.s.steps | 0 };
    }
  } /* what each part has taken in all, for the readout: the struck part itself, not only the joint nearest the blow */
  if (mech.head && sb === mech.head.si && imp >= ZD.headKill) {
    e.st = ST.DOWN;
    e.act = null;
    e.plan = null;
    e.cause = 'head';
    for (const j of mech.joints) j.jHealth = 0;
  }
  mech.hp = zHealthM(mech, e);
  e.zwear = 600 - Object.values(mech.hp).reduce((p, v) => p + v, 0);
  mscale(0); // zwear: how much its joints are worn in all, for the preview words
}
