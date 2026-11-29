for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js']) require('../../src/' + f);
const Mx = G.mech,
  B = G.body,
  v3 = Mx.lib.v3,
  fs = require('fs');
const o = JSON.parse(process.argv[2] || '{}');
const w = Mx.makeWorld(500, 500);
Mx.bindField(w);
const cr0 = B.build(w);
for (const j of cr0.joints) {
  j.jHealth = 1;
  j.torn = false;
}
B.place(cr0, v3(1, 0, 0), Math.PI / 2, 0, 0.14, 0);
cr0.mode = 'limp';
for (const j of cr0.joints) j.hMul = 0;
for (let i = 0; i < 360; i++) Mx.stepWorld(w, null);
for (const j of cr0.joints) j.hMul = 1;
cr0.goal = { x: o.gx || 0, z: o.gz == null ? 8 : o.gz };
cr0.fp = B.LIB[o.lib || 'down'];
cr0.mode = 'found';
for (let i = 0; i < (o.crawl || 0); i++) Mx.stepWorld(w, null);
Mx.strip(w);
const base = structuredClone(w);
const v1 = JSON.parse(fs.readFileSync(o.set || 'v1.json')).p;
function run(p) {
  const x = structuredClone(base);
  Mx.bindField(x);
  const cr = x.creatures[0];
  if (o.pre) {
    cr.mode = 'hold';
    for (let i = 0; i < o.pre; i++) Mx.stepWorld(x, null);
    if (o.limp) {
      cr.mode = 'limp';
      for (const j of cr.joints) j.hMul = 0;
      for (let i = 0; i < o.limp; i++) Mx.stepWorld(x, null);
      for (const j of cr.joints) j.hMul = 1;
    }
  }
  cr.mode = 'keys';
  cr.kp = p;
  cr.ks = null;
  for (let i = 0; i < 4000; i++) {
    Mx.stepWorld(x, null);
    if (cr.ks.done) break;
    if (o.early && cr.P.pelvis.pos.y / 4 > (o.eh || 0.75) && cr.P.chest.R[4] > (o.ec || 0.6)) break;
  }
  cr.mode = o.walk ? 'walk' : 'stand';
  cr.wk = null;
  cr.halt = 1;
  let rk = 0;
  for (let i = 0; i < (o.walk ? 720 : 480); i++) {
    Mx.stepWorld(x, null);
    if (cr.rk) rk += Math.hypot(cr.rk.f, cr.rk.s);
  }
  return [cr.P.pelvis.pos.y / 4, cr.P.chest.R[4], rk / 480];
}
const rng = new G.core.RNG(o.seed || 77),
  rnd = () => (rng.f() + rng.f() + rng.f() + rng.f() - 2) * 1.7320508;
const t0 = Date.now();
let wins = 0,
  first = 0;
const N = o.n || 32;
for (let i = 0; i < N; i++) {
  const sg = i === 0 ? 0 : i % 3 === 1 ? 0.06 : i % 3 === 2 ? 0.12 : 0.2;
  const p = v1.map((m) => m + sg * rnd());
  const r = run(p);
  const ok = r[0] > 0.8 && r[1] > 0.8 && r[2] < 100;
  if (ok) {
    wins++;
    if (!first) first = i + 1;
  }
}
console.log(
  JSON.stringify(o),
  '| stood in',
  wins,
  'of',
  N,
  'tries; first at try',
  first,
  '|',
  ((Date.now() - t0) / N).toFixed(0),
  'ms a try',
);
