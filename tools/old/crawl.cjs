for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js']) require('../../src/' + f);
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
B.place(cr, v3(1, 0, 0), o.pose === 'supine' ? -Math.PI / 2 : Math.PI / 2, 0, 0.14, 0);
for (const n of o.torn || []) cr.J[n].torn = true;
cr.mode = 'limp';
for (const j of cr.joints) j.hMul = 0;
for (let i = 0; i < 360; i++) Mx.stepWorld(w, null);
for (const j of cr.joints) j.hMul = 1;
for (const n of o.weak || []) cr.J[n].hMul = 0.3;
const f = B.frame(cr),
  c = cr.P.pelvis.pos,
  hl = Math.hypot(f.ux, f.uz) || 1;
const ahead = o.ahead == null ? 8 : o.ahead,
  side = o.side || 0;
cr.goal = {
  x: c.x / 4 + (f.ux / hl) * ahead + (f.uz / hl) * side,
  z: c.z / 4 + (f.uz / hl) * ahead - (f.ux / hl) * side,
};
const d = () => Math.hypot(cr.goal.x - cr.P.pelvis.pos.x / 4, cr.goal.z - cr.P.pelvis.pos.z / 4);
const out = [d().toFixed(2)];
let d0 = null,
  n = 0,
  ms = 0;
const L = (sd, tag) => {
  const t0 = Date.now();
  const f = B.learn(w, cr, sd);
  ms += Date.now() - t0;
  n++;
  out.push('(' + tag + ' ' + f.pace.toFixed(2) + (f.wide ? ' wide' : '') + ')');
};
for (let t = 0; t < (o.turns || 5); t++) {
  const dn = d();
  if (!cr.fp || (d0 != null && d0 - dn < 0.6)) L((o.seed || 9001) + t * 7919, 'search');
  d0 = dn;
  cr.mode = 'found';
  let dc = d();
  for (let i = 0; i < 1680; i++) {
    Mx.stepWorld(w, null);
    if (i % 240 === 239) {
      const x = d();
      if (x - dc > 0.1) L((o.seed || 9001) + t * 7919 + i, 'mid');
      dc = x;
    }
  }
  out.push(d().toFixed(2) + (cr.P.chest.R[7] > 0 ? 'u' : 'd'));
}
console.log(JSON.stringify(o), '|', out.join(' '), '| searches', n, 'ms each', (ms / Math.max(1, n)).toFixed(0));
