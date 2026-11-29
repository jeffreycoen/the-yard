require('../../src/core.js');
const { World, O, S, IO, NI } = G.core;
function base() {
  const w = new World(600);
  w.addBox(0, -1, 0, 30, 1, 30, 0, { kind: 1, friction: 0.6 });
  return w;
}
// stack
let w = base();
for (let i = 0; i < 6; i++) w.addBox(0, 0.5 + i * 1.0, 0, 0.5, 0.5, 0.5, 10, {});
let maxPen = 0;
for (let s = 0; s < 900; s++) {
  w.step();
  for (let c = 0; c < w.nc; c++) maxPen = Math.max(maxPen, w.CF[c * G.core.CS + G.core.C_D]);
}
let drift = 0;
for (let i = 1; i < 7; i++) {
  const o = i * S;
  drift = Math.max(drift, Math.hypot(w.F[o], w.F[o + 2]), Math.abs(w.F[o + 1] - (0.5 + (i - 1))));
}
console.log('stack drift', drift.toFixed(4), 'pen', maxPen.toFixed(4), 'awake', w.stats.awake, 'steps', w.stepCount);
// sleep timing
w = base();
for (let i = 0; i < 6; i++) w.addBox(0, 0.5 + i * 1.0, 0, 0.5, 0.5, 0.5, 10, {});
let s = 0;
while (s < 2000) {
  if (w.step() === 0) break;
  s++;
}
console.log('stack sleeps after', s);
// launch
w = base();
for (let i = 0; i < 4; i++) w.addBox(0, 0.5 + i * 1.0, 0, 0.5, 0.5, 0.5, 10, {});
const b = w.addBox(-6, 0.9, 0, 0.3, 0.9, 0.3, 80, { lockTilt: true, friction: 0.6 });
w.setVel(b, 10, 0, 0);
s = 0;
while (s < 2000) {
  if (w.step() === 0) break;
  s++;
}
console.log('launch steps', s);
for (let i = 1; i < 6; i++) {
  const o = i * S;
  console.log(i, w.F[o].toFixed(2), w.F[o + 1].toFixed(2), w.F[o + 2].toFixed(2), 'q', w.F[o + 3].toFixed(2));
}
// sphere roll and bounce energy
w = base();
const sp = w.addSphere(0, 3, 0, 0.3, 1, { restitution: 0.6 });
let e0 = 9.8 * 3,
  emax = 0;
for (let k = 0; k < 600; k++) {
  w.step();
  const o = sp * S;
  const e = 9.8 * (w.F[o + 1] - 0.3 + 0.3) + 0.5 * (w.F[o + 7] ** 2 + w.F[o + 8] ** 2 + w.F[o + 9] ** 2);
  emax = Math.max(emax, e);
}
console.log('energy start', e0.toFixed(3), 'max', emax.toFixed(3), 'y', w.F[sp * S + 1].toFixed(3));
// tilted box falling on edge
w = base();
const tb = w.addBox(0, 2, 0, 0.5, 0.25, 0.8, 5, { q: [0.9238795, 0.3826834, 0, 0] });
s = 0;
while (s < 3000) {
  if (w.step() === 0) break;
  s++;
}
console.log('tilted box rest', s, w.F[tb * S + 1].toFixed(3));
// edge of map
w = base();
const eb = w.addBox(29.5, 0.5, 0, 0.5, 0.5, 0.5, 10, {});
w.setVel(eb, 3, 0, 0);
for (let k = 0; k < 300; k++) w.step();
console.log('off edge y', w.F[eb * S + 1].toFixed(2));
// joint
w = base();
const t = w.addBox(0, 0.9, 0, 0.3, 0.9, 0.2, 80, { lockTilt: true, group: 5 });
const p = w.addBox(0, 1.0, 0.25, 0.3, 0.4, 0.04, 4, { group: 5 });
w.weld(t, p, 3000);
for (let k = 0; k < 300; k++) w.step();
console.log(
  'plate rel',
  (w.F[p * S + 2] - w.F[t * S + 2]).toFixed(3),
  (w.F[p * S + 1] - w.F[t * S + 1]).toFixed(3),
  'alive',
  w.JI[2],
);
const dart = w.addSphere(0, 1.0, 3, 0.05, 0.1, {});
w.setVel(dart, 0, 0, -40);
for (let k = 0; k < 60; k++) w.step();
console.log('after dart alive', w.JI[2], 'impact', w.F[p * S + O.IMPACT]);
const hv = w.addSphere(0, 1.0, 3, 0.1, 2, {});
w.setVel(hv, 0, 0, -40);
for (let k = 0; k < 60; k++) w.step();
console.log('after heavy alive', w.JI[2], w.JI[6], w.JI[10]);
