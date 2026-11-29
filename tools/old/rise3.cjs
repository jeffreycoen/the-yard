// bench search for getting up: from lying face down (or up) to standing, then handed to the standing balance
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js']) require('../../src/' + f);
const Mx = G.mech,
  B = G.body,
  v3 = Mx.lib.v3,
  fs = require('fs');
const o = JSON.parse(process.argv[2] || '{}');
const N = B.NK * B.KW;
const w = Mx.makeWorld(500, 500);
Mx.bindField(w);
const cr0 = B.build(w);
for (const j of cr0.joints) {
  j.jHealth = 1;
  j.torn = false;
}
B.place(cr0, v3(1, 0, 0), o.pose === 'supine' ? -Math.PI / 2 : Math.PI / 2, 0, 0.14, 0);
cr0.mode = 'limp';
for (const j of cr0.joints) j.hMul = 0;
for (let i = 0; i < 360; i++) Mx.stepWorld(w, null);
for (const j of cr0.joints) j.hMul = 1;
Mx.strip(w);
const base = structuredClone(w);
Mx.bindField(w);
const hold = o.hold || 720;
// three lying poses: as it fell, and after 1 s and 2.5 s of its own found crawl
const bases = [base];
{
  cr0.goal = { x: 0, z: 8 };
  cr0.fp = B.LIB.down;
  cr0.mode = 'found';
  for (let i = 0; i < 1300; i++) {
    Mx.stepWorld(w, null);
    if (i === 239 || i === 599 || i === 1299) {
      Mx.strip(w);
      bases.push(structuredClone(w));
      Mx.bindField(w);
    }
  }
}
const RKW = o.rkw == null ? 0.004 : o.rkw;
function run1(p, info, base) {
  const x = structuredClone(base);
  Mx.bindField(x);
  const cr = x.creatures[0];
  cr.mode = 'keys';
  cr.kp = p;
  cr.ks = null;
  let top = 0,
    n = 0;
  for (let i = 0; i < 4000; i++) {
    Mx.stepWorld(x, null);
    const y = cr.P.pelvis.pos.y / 4;
    if (y > top) top = y;
    if (i % 8 === 0) for (const b of cr.links) if (b.v.x * b.v.x + b.v.y * b.v.y + b.v.z * b.v.z > 2500) return -9;
    if (cr.ks.done) {
      n = i;
      break;
    }
  }
  cr.mode = 'stand';
  let acc = 0,
    rk = 0;
  for (let i = 0; i < hold; i++) {
    Mx.stepWorld(x, null);
    acc +=
      2 * Math.min(1, cr.P.pelvis.pos.y / 4 / 0.9) +
      Math.max(0, cr.P.chest.R[4]) +
      Math.min(1, cr.P.head.pos.y / 4 / 1.6);
    if (cr.rk && cr.P.pelvis.pos.y / 4 > 0.6) rk += Math.hypot(cr.rk.f, cr.rk.s);
  }
  if (info)
    info.push(
      'rise ' +
        (n / 240).toFixed(1) +
        ' s, top pelvis ' +
        top.toFixed(2) +
        ' m, end pelvis ' +
        (cr.P.pelvis.pos.y / 4).toFixed(2) +
        ' head ' +
        (cr.P.head.pos.y / 4).toFixed(2) +
        ' chest up ' +
        cr.P.chest.R[4].toFixed(2) +
        ' rockets mean N ' +
        (rk / hold).toFixed(0),
    );
  return acc / hold + 0.5 * top - (RKW * rk) / hold;
}
function run(p, info) {
  let s = 0,
    mn = 99;
  for (const b of o.one ? [base] : bases) {
    const v = run1(p, info, b);
    s += v;
    if (v < mn) mn = v;
  }
  return s / (o.one ? 1 : bases.length);
} // 4.0 is standing still at full height; time on the way up counts for nothing
const rng = new G.core.RNG(o.seed || 1),
  rnd = () => (rng.f() + rng.f() + rng.f() + rng.f() - 2) * 1.7320508;
let mu = o.start
    ? JSON.parse(fs.readFileSync(o.start)).p
    : new Array(N).fill(0).map((_, i) => (i % B.KW === 12 ? 0.3 : 0)),
  sg = new Array(N).fill(o.sigma || 0.5);
let best = mu.slice(),
  bestS = run(best);
const pop = o.pop || 24,
  el = 5,
  t0 = Date.now();
for (let it = 0; it < (o.iters || 40); it++) {
  const P = [];
  for (let i = 0; i < pop; i++) {
    const p = mu.map((m, k) => Math.max(-1.2, Math.min(1.2, m + sg[k] * rnd())));
    P.push([run(p), p]);
  }
  P.sort((a, b) => b[0] - a[0]);
  if (P[0][0] > bestS) {
    bestS = P[0][0];
    best = P[0][1];
  }
  for (let k = 0; k < N; k++) {
    let m = 0;
    for (let i = 0; i < el; i++) m += P[i][1][k];
    m /= el;
    let v = 0;
    for (let i = 0; i < el; i++) v += (P[i][1][k] - m) ** 2;
    mu[k] = m;
    sg[k] = Math.max(0.04, Math.sqrt(v / el) * 1.15);
  }
  const info = [];
  run(best, info);
  console.log(
    'round',
    it + 1,
    'best',
    P[0][0].toFixed(2),
    'so far',
    bestS.toFixed(2),
    '|',
    info.join(' || '),
    '|',
    ((Date.now() - t0) / 1000).toFixed(0),
    's',
  );
  fs.writeFileSync(o.out, JSON.stringify({ o, score: bestS, info, p: best.map((v) => +v.toFixed(4)) }));
  fs.copyFileSync(o.out, '/mnt/project-files/silent-thaw/src/found/' + o.out);
}
