const fs = require('fs');
let s = fs.readFileSync('game.js', 'utf8');
function rep(a, b) {
  const i = s.indexOf(a);
  if (i < 0) throw new Error('no match: ' + a.slice(0, 70));
  if (s.indexOf(a, i + 1) >= 0) throw new Error('multi match: ' + a.slice(0, 70));
  s = s.slice(0, i) + b + s.slice(i + a.length);
}
rep(
  'function opBehind(g, e) {',
  `function shotClear(g, a, e) { // the first solid thing on the line from a's muzzle to e's torso is e itself (fences stop rounds, though not eyes)
  const w = g.w, ax = px(g, a.b), ay = py(g, a.b) + w.F[a.b * S + O.HY] * 0.55, az = pz(g, a.b);
  const dx = px(g, e.b) - ax, dy = py(g, e.b) - ay, dz = pz(g, e.b) - az, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d < 1e-6) return true;
  const h = w.raycastSolid(ax, ay, az, dx / d, dy / d, dz / d, d + 0.5, a.b); return h >= 0 && entOfBody(g, h) === e;
}
function opBehind(g, e) {`,
);
rep(
  'return s.ents.some((e) => e.tag && tagLive(e) && los(g, r[0], e)); }',
  'return s.ents.some((e) => e.tag && tagLive(e) && shotClear(g, r[0], e)); }',
);
rep(
  'if (d < bd && los(g, r[0], e)) { bd = d; t = e; } }\n  if (!t) return false;',
  'if (d < bd && shotClear(g, r[0], e)) { bd = d; t = e; } }\n  if (!t) return false;',
);
rep(
  'if (e === tgt || !e.tag || !tagLive(e) || !los(g, r[0], e)) continue;',
  'if (e === tgt || !e.tag || !tagLive(e) || !shotClear(g, r[0], e)) continue;',
);
rep(
  "    if (rr > 2) noise(g, EV[k * 6 + 3], EV[k * 6 + 5], Math.min(rr, 30), 'impact');",
  "    if (rr > 2 && !(r.hush >= 0 && (I[a * NI + IO.OW] === r.hush || I[b * NI + IO.OW] === r.hush))) noise(g, EV[k * 6 + 3], EV[k * 6 + 5], Math.min(rr, 30), 'impact'); // a guard taken from behind is let down without a sound",
);
rep(
  "      if (!quiet) noise(g, F[oo + O.PX] + dx, F[oo + O.PZ] + dz, 4, 'shove');",
  "      if (!quiet) noise(g, F[oo + O.PX] + dx, F[oo + O.PZ] + dz, 4, 'shove'); else s.res.hush = he.id;",
);
rep(
  "stunEnt(g, e, 'choke', ob); e.stun = CLOSE.chokeStun;",
  "stunEnt(g, e, 'choke', ob); e.stun = CLOSE.chokeStun; s.res.hush = e.id;",
);
rep('behind, los, grabT,', 'behind, los, shotClear, grabT,');
fs.writeFileSync('game.js', s);
