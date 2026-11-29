// bench search for a way of moving that also turns: each set of numbers is scored on three prey positions (ahead, 60 degrees left, 60 degrees right)
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js']) require('../../src/' + f);
const Mx = G.mech,
  B = G.body,
  v3 = Mx.lib.v3,
  NP = B.NP;
const o = JSON.parse(process.argv[2] || '{}');
const fs = require('fs');
const w = Mx.makeWorld(500, 500);
Mx.bindField(w);
const cr0 = B.build(w);
for (const j of cr0.joints) {
  j.jHealth = 1;
  j.torn = false;
}
B.place(cr0, v3(1, 0, 0), o.pose === 'supine' ? -Math.PI / 2 : Math.PI / 2, 0, 0.14, 0);
for (const n of o.torn || []) cr0.J[n].torn = true;
cr0.mode = 'limp';
for (const j of cr0.joints) j.hMul = 0;
for (let i = 0; i < 360; i++) Mx.stepWorld(w, null);
for (const j of cr0.joints) j.hMul = 1;
const f = B.frame(cr0),
  c = cr0.P.pelvis.pos,
  hl = Math.hypot(f.ux, f.uz) || 1,
  ux = f.ux / hl,
  uz = f.uz / hl;
const GOALS = (o.angs || [0, 60, -60]).map((a) => {
  const r = (a * Math.PI) / 180,
    cs = Math.cos(r),
    sn = Math.sin(r);
  return { x: c.x / 4 + 8 * (ux * cs - uz * sn), z: c.z / 4 + 8 * (uz * cs + ux * sn) };
});
Mx.strip(w);
const base = structuredClone(w);
const steps = o.steps || 1440;
const dist = (cr) => Math.hypot(cr.goal.x - cr.P.pelvis.pos.x / 4, cr.goal.z - cr.P.pelvis.pos.z / 4);
function one(p, goal) {
  const x = structuredClone(base);
  Mx.bindField(x);
  const cr = x.creatures[0];
  cr.goal = goal;
  cr.mode = 'found';
  cr.fp = p;
  cr.fs = null;
  const d0 = dist(cr);
  let dq = d0,
    dh = d0;
  for (let i = 0; i < steps; i++) {
    Mx.stepWorld(x, null);
    if (i === steps >> 2) dq = dist(cr);
    if (i === steps >> 1) dh = dist(cr);
    if (i % 8 === 0) for (const b of cr.links) if (b.v.x * b.v.x + b.v.y * b.v.y + b.v.z * b.v.z > 2500) return -9;
  }
  const d1 = dist(cr);
  return Math.min(d0 - d1, ((dq - d1) * 4) / 3, (dh - d1) * 2);
} // steady ground made: the first quarter and the first half do not carry the score
function roll(p) {
  const x = structuredClone(base);
  Mx.bindField(x);
  const cr = x.creatures[0];
  cr.goal = GOALS[0];
  cr.mode = 'found';
  cr.fp = p;
  cr.fs = null;
  let acc = 0;
  for (let i = 0; i < steps; i++) {
    Mx.stepWorld(x, null);
    if (i >= steps - 120) acc += -cr.P.chest.R[7] / 120;
    if (i % 8 === 0) for (const b of cr.links) if (b.v.x * b.v.x + b.v.y * b.v.y + b.v.z * b.v.z > 2500) return -9;
  }
  return acc;
}
const run = (p) => {
  const v = roll(p);
  return [v, [v]];
};
const rng = new G.core.RNG(o.seed || 1),
  rnd = () => (rng.f() + rng.f() + rng.f() + rng.f() - 2) * 1.7320508;
let mu = Array.from(o.start ? JSON.parse(fs.readFileSync(o.start)).p : B.LIB.down);
if (o.ks != null) mu[NP - 1] = o.ks;
let sg = new Array(NP).fill(o.sigma || 0.15);
let best = mu.slice(),
  [bestS, bestPer] = run(best);
console.log('start', bestS.toFixed(2), bestPer.map((v) => v.toFixed(2)).join(' '));
const pop = o.pop || 16,
  el = 4;
const t0 = Date.now();
for (let it = 0; it < (o.iters || 10); it++) {
  const P = [];
  for (let i = 0; i < pop; i++) {
    const p = mu.map((m, k) => m + sg[k] * rnd());
    for (let k = 2; k < NP - 4; k += 3) p[k] -= Math.floor(p[k]);
    const [s, per] = run(p);
    P.push([s, p, per]);
  }
  P.sort((a, b) => b[0] - a[0]);
  if (P[0][0] > bestS) {
    bestS = P[0][0];
    best = P[0][1];
    bestPer = P[0][2];
  }
  for (let k = 0; k < NP; k++) {
    let m = 0;
    for (let i = 0; i < el; i++) m += P[i][1][k];
    m /= el;
    let v = 0;
    for (let i = 0; i < el; i++) v += (P[i][1][k] - m) ** 2;
    mu[k] = m;
    sg[k] = Math.max(0.03, Math.sqrt(v / el) * 1.1);
  }
  console.log(
    'round',
    it + 1,
    'best',
    P[0][0].toFixed(2),
    'so far',
    bestS.toFixed(2),
    '| m in',
    steps / 240,
    's per prey position:',
    bestPer.map((v) => v.toFixed(2)).join(' '),
    '|',
    ((Date.now() - t0) / 1000).toFixed(0),
    's',
  );
  fs.writeFileSync(
    o.out,
    JSON.stringify({ o, score: bestS, per: bestPer, secs: steps / 240, p: best.map((v) => +v.toFixed(4)) }),
  );
}
