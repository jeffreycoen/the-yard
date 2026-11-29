for (const f of ['core.js', 'walker.js', 'body.js']) require('../../src/' + f);
const Mx = G.mech,
  B = G.body;
const seed = +process.argv[2] || 7701,
  rng = new G.core.RNG(seed);
const KEYS = [
  ['T', 0.5, 1.2],
  ['vdes', 0.3, 1.6],
  ['width', 0.1, 0.34],
  ['clear', 0.03, 0.14],
  ['lean', -0.05, 0.25],
  ['stk', 0.02, 0.35],
  ['ankT', 0.05, 1],
  ['armSw', 0, 0.8],
];
const base = Object.assign({}, B.WK);
function run(p) {
  Object.assign(B.WK, base);
  KEYS.forEach((k, i) => {
    B.WK[k[0]] = k[1] + (k[2] - k[1]) * Math.max(0, Math.min(1, p[i]));
  });
  let tot = 0;
  for (const goal of [
    [0, 40],
    [5, 7],
  ]) {
    const w = Mx.makeWorld(500, 500);
    Mx.bindField(w);
    const cr = B.build(w);
    cr.mode = 'hold';
    for (let i = 0; i < 60; i++) Mx.stepWorld(w, null);
    cr.mode = 'walk';
    cr.goal = { x: goal[0], z: goal[1] };
    const d = () => Math.hypot(goal[0] - cr.P.pelvis.pos.x / 4, goal[1] - cr.P.pelvis.pos.z / 4),
      d0 = d();
    let fell = 0,
      rk = 0;
    for (let i = 0; i < 2400; i++) {
      Mx.stepWorld(w, null);
      rk += Math.hypot(cr.rk.f, cr.rk.s);
      if (cr.P.pelvis.pos.y / 4 < 0.6) {
        fell = 1;
        break;
      }
      if (d() < 0.5) break;
    }
    tot += d0 - d() - (fell ? 4 : 0) - (0.02 * rk) / 2400;
  }
  return tot;
}
const rnd = () => (rng.f() + rng.f() + rng.f() + rng.f() - 2) * 1.7320508;
let mu = KEYS.map((k) => (base[k[0]] - k[1]) / (k[2] - k[1])),
  sg = KEYS.map(() => 0.2),
  best = mu.slice(),
  bestS = run(mu);
console.log('start score', bestS.toFixed(2));
for (let it = 0; it < 8; it++) {
  const P = [];
  for (let i = 0; i < 12; i++) {
    const p = mu.map((m, k) => m + sg[k] * rnd());
    P.push([run(p), p]);
  }
  P.sort((a, b) => b[0] - a[0]);
  if (P[0][0] > bestS) {
    bestS = P[0][0];
    best = P[0][1];
  }
  for (let k = 0; k < mu.length; k++) {
    let m = 0;
    for (let i = 0; i < 3; i++) m += P[i][1][k];
    m /= 3;
    let v = 0;
    for (let i = 0; i < 3; i++) v += (P[i][1][k] - m) ** 2;
    mu[k] = m;
    sg[k] = Math.max(0.03, Math.sqrt(v / 3) * 1.2);
  }
  console.log('round', it + 1, 'best', P[0][0].toFixed(2), 'so far', bestS.toFixed(2));
}
const out = {};
KEYS.forEach((k, i) => {
  out[k[0]] = +(k[1] + (k[2] - k[1]) * Math.max(0, Math.min(1, best[i]))).toFixed(3);
});
console.log('FOUND', JSON.stringify(out), 'score', bestS.toFixed(2), 'seed', seed);
