require('../../src/core.js');
const { World, O, S } = G.core;
function scene() {
  const w = new World(600);
  w.addBox(0, -1, 0, 30, 1, 30, 0, { kind: 1, friction: 0.6 });
  for (let i = 0; i < 5; i++) w.addBox(0, 0.5 + i * 1.0, 0, 0.5, 0.5, 0.5, 10, {});
  for (let i = 0; i < 5; i++) w.addSphere(3 + i * 0.3, 2 + i * 1.2, 0, 0.3, 2, { restitution: 0.5 });
  for (let k = 0; k < 40; k++) w.addBox(-10 + (k % 8) * 2.5, 0.5, -10 + Math.floor(k / 8) * 2.5, 0.5, 0.5, 0.5, 10, {});
  return w;
}
let w = scene();
let t = performance.now();
let maxPen = 0;
for (let s = 0; s < 600; s++) {
  w.step();
  for (let c = 0; c < w.nc; c++) maxPen = Math.max(maxPen, w.CF[c * G.core.CS + G.core.C_D]);
}
console.log('ms/step', (performance.now() - t) / 600, 'awake', w.stats.awake, 'maxPen', maxPen.toFixed(4));
for (let i = 1; i < 6; i++) {
  const o = i * S;
  console.log(i, w.F[o].toFixed(3), w.F[o + 1].toFixed(3), w.F[o + 2].toFixed(3));
}
console.log('hash', G.core.hstr(w.hash()), G.core.hstr(scene().hash()));
let w2 = scene();
for (let s = 0; s < 600; s++) w2.step();
console.log('det', w2.hash() === w.hash());
// launched box hitting stack
const b = w.addBox(-6, 0.6, 0, 0.3, 0.6, 0.3, 80, { lockTilt: true, friction: 0.6 });
w.setVel(b, 12, 0, 0);
for (let s = 0; s < 600; s++) w.step();
for (let i = 1; i < 6; i++) {
  const o = i * S;
  console.log(i, w.F[o].toFixed(3), w.F[o + 1].toFixed(3), w.F[o + 2].toFixed(3));
}
console.log('b', w.F[b * S].toFixed(2), w.F[b * S + 1].toFixed(2), 'awake', w.stats.awake);
