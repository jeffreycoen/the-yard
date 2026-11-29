for (const f of ['core.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const C = G.core,
  Gm = G.game,
  S = C.S,
  NI = C.NI;
const r = new C.RNG(9);
const w = new C.World(400);
w.addBox(0, -1, 0, 20, 1, 20, 0, { kind: 1, friction: 0.7 });
for (let i = 0; i < 40; i++) {
  const x = -2 + (i % 4) * 1.3 + r.range(-0.1, 0.1),
    z = -2 + ((i >> 2) % 4) * 1.3 + r.range(-0.1, 0.1),
    y = 0.7 + (i >> 4) * 1.3;
  if (r.f() < 0.6)
    w.addBox(x, y, z, r.range(0.2, 0.6), r.range(0.2, 0.6), r.range(0.2, 0.6), r.range(2, 30), {
      q: Gm.yawQ(r.range(-1, 1), r.range(-1, 1)),
    });
  else w.addSphere(x, y, z, r.range(0.15, 0.5), r.range(1, 20), { restitution: 0.3 });
}
const hist = {};
let worst = [0];
for (let i = 0; i < 900; i++) {
  w.step();
  if (i <= 120) continue;
  for (let c = 0; c < w.nc; c++) {
    const d = w.CF[c * C.CS + 6];
    let a = w.CI[c * 2],
      b = w.CI[c * 2 + 1];
    a = a < 0 ? -1 - a : a;
    b = b < 0 ? -1 - b : b;
    const key = w.I[a * NI] + '-' + w.I[b * NI] + (a === 0 ? 'g' : '');
    if (d > 0.02) hist[key] = (hist[key] || 0) + 1;
    if (d > worst[0]) worst = [d, i, a, b, key, w.CF[c * C.CS + 1].toFixed(2)];
  }
}
console.log(JSON.stringify(hist), worst.join(' '));
