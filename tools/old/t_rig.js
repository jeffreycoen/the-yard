require('../../src/core.js');
const C = G.core,
  S = C.S,
  NI = C.NI;
function rig(w, x, z, grp, o) {
  o = o || {};
  const fr = 0.75;
  const torso = w.addBox(x, 1.19, z, 0.26, 0.31, 0.16, o.tm || 36, {
    group: grp,
    lockTilt: true,
    friction: fr,
    restitution: 0,
    angDamp: 4,
  });
  const head = w.addBox(x, 1.65, z, 0.12, 0.13, 0.13, 5, { group: grp, friction: 0.6, restitution: 0, angDamp: 2 });
  const mk = (lx, cy, hx, hy, hz, m) =>
    w.addBox(x + lx, cy, z, hx, hy, hz, m, { group: grp, friction: fr, restitution: 0, angDamp: 2 });
  const armL = mk(0.34, 1.18, 0.07, 0.3, 0.08, 4),
    armR = mk(-0.34, 1.18, 0.07, 0.3, 0.08, 4);
  const legL = mk(0.14, 0.445, 0.11, 0.44, 0.12, 11),
    legR = mk(-0.14, 0.445, 0.11, 0.44, 0.12, 11);
  const H = {};
  H.neck = w.hinge(torso, head, x, 1.51, z, 1, 0, 0, { kp: 300, kd: 30, lo: -0.6, hi: 0.6, breakF: o.brk || 4000 });
  H.shL = w.hinge(torso, armL, x + 0.34, 1.44, z, 1, 0, 0, { kp: 60, kd: 8, lo: -2.6, hi: 1.0, breakF: o.brk || 3000 });
  H.shR = w.hinge(torso, armR, x - 0.34, 1.44, z, 1, 0, 0, { kp: 60, kd: 8, lo: -2.6, hi: 1.0, breakF: o.brk || 3000 });
  H.hipL = w.hinge(torso, legL, x + 0.14, 0.88, z, 1, 0, 0, {
    kp: o.hkp || 6000,
    kd: o.hkd || 500,
    lo: -1.4,
    hi: 1.0,
    breakF: o.brk || 9000,
  });
  H.hipR = w.hinge(torso, legR, x - 0.14, 0.88, z, 1, 0, 0, {
    kp: o.hkp || 6000,
    kd: o.hkd || 500,
    lo: -1.4,
    hi: 1.0,
    breakF: o.brk || 9000,
  });
  return { torso, head, armL, armR, legL, legR, H, parts: [torso, head, armL, armR, legL, legR] };
}
const w = new C.World(256);
w.addBox(0, -0.5, 0, 40, 0.5, 40, 0, { kind: 1, friction: 0.8 });
const r = rig(w, 0, 0, 10);
let n = 0;
for (; n < 400; n++) {
  if (w.step() === 0 && n > 5) break;
}
const P = (b) => [w.F[b * S], w.F[b * S + 1], w.F[b * S + 2]].map((v) => v.toFixed(3)).join(',');
console.log('settle steps', n, 'torso', P(r.torso), 'leg', P(r.legL), 'head', P(r.head));
// launch 4 m
const mu = Math.sqrt(0.75 * 0.8),
  v = Math.sqrt(2 * mu * C.GRAV * 4);
for (const b of r.parts) w.setVel(b, 0, 0, v);
w.wakeIsland(r.torso);
let m = 0,
  maxLoad = 0;
for (; m < 400; m++) {
  const a = w.step();
  for (const k in r.H) maxLoad = Math.max(maxLoad, w.HF[r.H[k] * C.HS + C.HO.H_LOAD]);
  if (a === 0) break;
}
console.log(
  'slide steps',
  m,
  'torso',
  P(r.torso),
  'legL',
  P(r.legL),
  'hipAng',
  w.hingeAngle(r.H.hipL).toFixed(3),
  'maxLoad',
  maxLoad.toFixed(0),
  'alive',
  Object.values(r.H)
    .map((h) => w.hingeAlive(h))
    .join(''),
);
// ragdoll
w.setLock(r.torso, false);
for (const k in r.H) w.hingeLimp(r.H[k], true);
w.F[r.torso * S + C.O.WX] += 2.2;
w.wakeIsland(r.torso);
let q = 0;
for (; q < 600; q++) {
  if (w.step() === 0) break;
}
console.log(
  'ragdoll steps',
  q,
  'torso',
  P(r.torso),
  'head',
  P(r.head),
  'legL',
  P(r.legL),
  'alive',
  Object.values(r.H)
    .map((h) => w.hingeAlive(h))
    .join(''),
);
let t0 = Date.now();
const w2 = new C.World(512);
w2.addBox(0, -0.5, 0, 40, 0.5, 40, 0, { kind: 1, friction: 0.8 });
for (let i = 0; i < 15; i++) rig(w2, (i % 5) * 2 - 4, Math.floor(i / 5) * 2, 10 + i);
for (let i = 0; i < 300; i++) {
  if (i == 50) for (let b = 1; b < w2.n; b++) w2.setVel(b, 0, 0, 3);
  w2.step();
}
console.log('15 rigs 300 steps ms', Date.now() - t0);
