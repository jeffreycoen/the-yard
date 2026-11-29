for (const f of ['core.js', 'walker.js', 'body.js']) require('../../src/' + f);
const Mx = G.mech,
  B = G.body,
  v3 = Mx.lib.v3;
const o = JSON.parse(process.argv[2] || '{}');
const w = Mx.makeWorld(500, 500);
Mx.bindField(w);
const cr = B.build(w);
for (const j of cr.joints) {
  j.jHealth = 1;
  j.torn = false;
}
if (o.noself) cr.noHit = null;
B.place(cr, v3(1, 0, 0), Math.PI / 2, 0, 0.14, 0);
cr.mode = 'limp';
for (const j of cr.joints) j.hMul = 0;
for (let i = 0; i < 360; i++) Mx.stepWorld(w, null);
for (const j of cr.joints) j.hMul = 1;
cr.goal = { x: 0, z: 20 };
cr.mode = 'found';
cr.fp = B.KINDS.flatMap(() => [0, 0.3, 0]).concat([0.4, 0.5, 0.5, 0.4]);
const top = {};
let ev = [];
for (let i = 0; i < 1440; i++) {
  Mx.stepWorld(w, null);
  for (const b of cr.links) {
    const v = Math.hypot(b.v.x, b.v.y, b.v.z) * 2;
    if (v > (top[b.nm] || 0)) top[b.nm] = v;
    if (v > 12 && ev.length < 6)
      ev.push(
        i +
          ' ' +
          b.nm +
          ' ' +
          v.toFixed(0) +
          ' self-contacts ' +
          w.contacts.filter((c) => c.b && (c.a === b || c.b === b)).length +
          ' depth ' +
          Math.max(0, ...w.contacts.filter((c) => c.b && (c.a === b || c.b === b)).map((c) => c.depth / 4)).toFixed(3),
      );
  }
}
console.log(
  JSON.stringify(o),
  'fastest (m/s):',
  Object.entries(top)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map((e) => e[0] + ' ' + e[1].toFixed(1))
    .join(', '),
);
console.log(ev.join(' | '));
{
  const w = Mx.makeWorld(500, 500);
  Mx.bindField(w);
  const cr = B.build(w);
  for (const j of cr.joints) {
    j.jHealth = 1;
    j.torn = false;
  }
  B.place(cr, v3(1, 0, 0), Math.PI / 2, 0, 0.14, 0);
  cr.mode = 'limp';
  for (const j of cr.joints) j.hMul = 0;
  for (let i = 0; i < 360; i++) Mx.stepWorld(w, null);
  for (const j of cr.joints) j.hMul = 1;
  cr.goal = { x: 0, z: 20 };
  cr.mode = 'found';
  cr.fp = B.KINDS.flatMap(() => [0, 0.3, 0]).concat([0.4, 0.5, 0.5, 0.4]);
  const mx = {};
  for (let i = 0; i < 60; i++) {
    Mx.stepWorld(w, null);
    for (const j of cr.joints) {
      const v = Math.abs(j.wPre) * 2;
      if (v > (mx[j.name] || 0)) mx[j.name] = v;
    }
    if (i === 20)
      console.log(
        'at step 20: Lfoot v',
        ['x', 'y', 'z'].map((a) => (cr.P.Lfoot.v[a] / 2).toFixed(1)).join(','),
        'w',
        ['x', 'y', 'z'].map((a) => (cr.P.Lfoot.w[a] * 2).toFixed(0)).join(','),
        'Lshank w',
        ['x', 'y', 'z'].map((a) => (cr.P.Lshank.w[a] * 2).toFixed(0)).join(','),
        'thigh w',
        ['x', 'y', 'z'].map((a) => (cr.P.Lthigh.w[a] * 2).toFixed(0)).join(','),
        'pelvis w',
        ['x', 'y', 'z'].map((a) => (cr.P.pelvis.w[a] * 2).toFixed(0)).join(','),
      );
  }
  console.log(
    'peak joint speeds rad/s:',
    Object.entries(mx)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map((e) => e[0] + ' ' + e[1].toFixed(0))
      .join(', '),
  );
}
