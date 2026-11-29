require('../../src/core.js');
const C = G.core;
const w = new C.World(64);
const base = w.addBox(0, 2, 0, 0.2, 0.2, 0.2, 0, { group: 3 });
const arm = w.addBox(0.5, 2, 0, 0.5, 0.05, 0.05, 5, { group: 3, noSleep: true, angDamp: 0 });
const h = w.hinge(base, arm, 0, 2, 0, 0, 0, 1, {});
let maxErr = 0;
for (let i = 0; i < 600; i++) {
  w.step();
  const F = w.F,
    o = arm * C.S;
  maxErr = Math.max(maxErr, Math.abs(Math.hypot(F[o], F[o + 1] - 2) - 0.5), Math.abs(F[o + 2]));
}
console.log('pendulum max anchor err', maxErr.toFixed(4), 'ang', w.hingeAngle(h).toFixed(3));
const w2 = new C.World(64);
const b2 = w2.addBox(0, 2, 0, 0.2, 0.2, 0.2, 0, { group: 3 });
const a2 = w2.addBox(0.5, 2, 0, 0.5, 0.05, 0.05, 5, { group: 3, noSleep: true });
const h2 = w2.hinge(b2, a2, 0, 2, 0, 0, 0, 1, { kp: 2000, kd: 120, lo: -0.5, hi: 0.8, target: 0.6 });
for (let i = 0; i < 300; i++) w2.step();
console.log(
  'servo ang',
  w2.hingeAngle(h2).toFixed(3),
  'load',
  w2.HF[h2 * C.HS + C.HO.H_LOAD].toFixed(1),
  'torq',
  w2.HF[h2 * C.HS + C.HO.H_TORQ].toFixed(1),
);
w2.hingeTarget(h2, 2);
for (let i = 0; i < 300; i++) w2.step();
console.log('stop ang', w2.hingeAngle(h2).toFixed(3));
// chain of 4 links hanging, tear test
const w3 = new C.World(64);
let prev = w3.addBox(0, 5, 0, 0.1, 0.1, 0.1, 0, { group: 4 });
const hs = [];
for (let i = 0; i < 4; i++) {
  const b = w3.addBox(0.25 + i * 0.5, 5, 0, 0.25, 0.05, 0.05, i == 3 ? 400 : 4, { group: 4, noSleep: true });
  hs.push(w3.hinge(prev, b, i * 0.5, 5, 0, 0, 0, 1, { breakF: i == 1 ? 1500 : 1e9 }));
  prev = b;
}
for (let i = 0; i < 200; i++) w3.step();
console.log(
  'chain alive',
  hs.map((x) => w3.hingeAlive(x)).join(','),
  'load0',
  w3.HF[hs[0] * C.HS + C.HO.H_LOAD].toFixed(0),
);
