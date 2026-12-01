// a grenade bursting on the log pile: node tools/gren-logs.cjs <seed> [held|loose] [metres down the slope from the top log, 0]. Prints the push each log takes and whether the rope parts.
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game, S = G.core.S;
const seed = +process.argv[2] || 3, mode = process.argv[3] || 'held', off = +(process.argv[4] || 0);
const g = Gm.newGame(seed, { yard: 1 }), w = g.w, F = w.F, e = Gm.rigList(g).find((r) => r.k === 'logs'), h = g.M.hill;
const uv = (x, z) => [(x - h.x) * h.ux + (z - h.z) * h.uz, (z - h.z) * h.ux - (x - h.x) * h.uz];
const step = (n) => { for (let i = 0; i < n; i++) { Gm.cmd(g, ['w', 1]); Gm.runToRest(g); } };
const pos = () => e.logs.map((r) => { const m = r[r.length >> 1]; return [F[m * S], F[m * S + 1], F[m * S + 2]]; });
Gm.cmd(g, ['l', 2]); Gm.runToRest(g); step(60);
if (mode === 'loose') { Gm._rigLoose(g, e, 'test'); step(900); }
console.log('logs', e.logs.length, 'x', e.logKg, 'kg, balls per log', e.logs[0].length, 'rope whole', e.st === Gm.ST.OK);
const p0 = pos();
// burst on top of the highest log
let top = p0.reduce((a, b) => (b[1] > a[1] ? b : a));
const bx = top[0] + off * h.ux, by = top[1] + 0.45 + 0.03, bz = top[2] + off * h.uz;
console.log('burst at', uv(bx, bz).map((v) => v.toFixed(2)).join('/'), 'y', by.toFixed(2), 'logs at', p0.map((p) => uv(p[0], p[2])[0].toFixed(2) + ' y' + p[1].toFixed(2)).join('  '));
const v0 = e.bods.map((b) => [F[b * S + 7], F[b * S + 8], F[b * S + 9]]);
Gm._grenBlast ? Gm._grenBlast(g, bx, by, bz, 0) : Gm.grenBlast(g, bx, by, bz, 0);
let mx = 0; e.bods.forEach((b, i) => { const d = Math.hypot(F[b * S + 7] - v0[i][0], F[b * S + 8] - v0[i][1], F[b * S + 9] - v0[i][2]); if (d > mx) mx = d; });
console.log('largest speed given to any ball', mx.toFixed(3), 'm/s');
for (const r of e.logs) { let px = 0, py = 0, pz = 0, m = 0; for (const b of r) { const k = F[b * S + G.core.O.MASS]; px += k * F[b * S + 7]; py += k * F[b * S + 8]; pz += k * F[b * S + 9]; m += k; } console.log('  log', m.toFixed(0), 'kg, speed given', (Math.hypot(px, py, pz) / m).toFixed(3), 'm/s, push', Math.hypot(px, py, pz).toFixed(0), 'N s'); }
for (const t of [1, 5]) { step(t === 1 ? 60 : 240); const p = pos(); console.log('after', t, 's moved', p.map((q, i) => Math.hypot(q[0] - p0[i][0], q[1] - p0[i][1], q[2] - p0[i][2]).toFixed(3)).join(' '), 'm; rope whole', e.st === Gm.ST.OK); }
