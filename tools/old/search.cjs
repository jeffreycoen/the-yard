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
if (o.pose === 'supine') B.place(cr, v3(1, 0, 0), -Math.PI / 2, 0, 0.14, 0);
else if (o.pose !== 'stand') B.place(cr, v3(1, 0, 0), Math.PI / 2, 0, 0.14, 0);
for (const n of o.torn || []) cr.J[n].torn = true;
for (const n of o.weak || []) cr.J[n].hMul = 0.3;
cr.mode = 'limp';
for (const j of cr.joints) j.hMul = j.hMul == null ? 0 : j.hMul;
for (let i = 0; i < 360; i++) Mx.stepWorld(w, null);
for (const j of cr.joints) if (!(o.weak || []).includes(j.name)) j.hMul = 1;
const f = B.frame(cr),
  c = cr.P.pelvis.pos,
  hl = Math.hypot(f.ux, f.uz) || 1;
const ahead = o.ahead || 8,
  side = o.side || 0;
cr.goal = {
  x: c.x / 4 + (f.ux / hl) * ahead + (f.uz / hl) * side,
  z: c.z / 4 + (f.uz / hl) * ahead - (f.ux / hl) * side,
};
const t0 = Date.now();
const r = B.search(w, {
  seed: o.seed || ((Date.now() >>> 0) % 100000) + 1,
  pop: o.pop || 16,
  elite: o.elite || 4,
  iters: o.iters || 12,
  steps: o.steps || 720,
  start: o.start,
  sigma: o.sigma,
  log: (it, b, bs) => {
    if (it % 3 === 2)
      console.log(
        '  round',
        it + 1,
        'best this round',
        b.toFixed(2),
        'best so far',
        bs.toFixed(2),
        'm in',
        (o.steps || 720) / 240,
        's',
      );
  },
});
console.log(
  JSON.stringify(o),
  '| runs',
  r.runs,
  '| found pace',
  (r.gain / r.secs).toFixed(3),
  'm/s toward the goal | search took',
  ((Date.now() - t0) / 1000).toFixed(0),
  's',
);
require('fs').writeFileSync(
  o.out || 'found.json',
  JSON.stringify({ o, pace: r.gain / r.secs, p: r.p.map((v) => +v.toFixed(4)) }),
);
