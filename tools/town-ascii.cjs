// the whole town drawn in letters from the game's own world: node tools/town-ascii.cjs <seed> [metres a row, default 4] [metres a column, default 2]
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game, C = G.core, S = C.S, NI = C.NI;
const seed = +process.argv[2] || 4242, RZ = +process.argv[3] || 4, RX = +process.argv[4] || 2;
const T = Gm.townRoll(seed);
const g = Gm.newGame(seed, { yard: 1, town: { kinds: T.places.map((p) => p.k), places: T.places, rx: T.rx, carry: { fuel: 5 } } });
const s = g.s, w = g.w, F = w.F, I = w.I, P = Gm.SEC.P, n = s.secs.length;
const z0 = -P / 2, z1 = (n - 1) * P + P / 2, x0 = -22, x1 = 22;
const rows = Math.round((z1 - z0) / RZ), cols = Math.round((x1 - x0) / RX);
const grid = [], pr = [];
for (let r = 0; r < rows; r++) { grid.push(new Array(cols).fill(' ')); pr.push(new Array(cols).fill(0)); }
const put = (x, z, ch, p) => { const c = Math.floor((x - x0) / RX), r = Math.floor((z - z0) / RZ); if (c < 0 || r < 0 || c >= cols || r >= rows) return; if (p >= pr[r][c]) { grid[r][c] = ch; pr[r][c] = p; } };
const rx = g.M.road.x;
for (let z = z0 + RZ / 2; z < z1; z += RZ) put(rx, z, ':', 1);
const KD = { stone: ['B', 5], cont: ['C', 4], car: ['c', 4], cache: ['s', 3], zdead: ['z', 8], op: ['@', 9] };
for (let b = 0; b < w.n; b++) {
  if (!(I[b * NI + C.IO.FL] & 1)) continue;
  const kd = I[b * NI + C.IO.KD], e = s.ents[I[b * NI + C.IO.OW]], o = b * S, x = F[o], z = F[o + 2], hx = F[o + C.O.HX], hz = F[o + C.O.HZ];
  if (kd === 1) continue;
  let ch = null, p = 0;
  if (e) { const t = e.t.replace('~', ''); if (KD[t]) [ch, p] = KD[t]; if (e === Gm.jeepOf(g)) [ch, p] = ['J', 9]; if (t === 'zdead' && b !== e.b) continue; }
  else if (kd === Gm.K.WALL && (I[b * NI + C.IO.FL] & 2)) [ch, p] = ['#', 6];
  else if (kd === Gm.K.HILL) [ch, p] = ['^', 2];
  if (!ch) continue;
  if (ch === '#' || ch === '^' || ch === 'C') { for (let xx = x - hx; xx <= x + hx + 0.01; xx += RX / 2) for (let zz = z - hz; zz <= z + hz + 0.01; zz += RZ / 2) put(xx, zz, ch, p); }
  else put(x, z, ch, p);
}
const band = w.band;
const out = [];
for (let r = rows - 1; r >= 0; r--) {
  const zc = z0 + (r + 0.5) * RZ, j = Math.floor((zc + P / 2) / P), mid = Math.abs(zc - j * P) < RZ / 2;
  out.push((zc >= band[0] && zc <= band[1] ? '|' : ' ') + grid[r].join('') + (mid ? ' ' + (j + 1) + ' ' + (Gm.PLACEN[s.secs[j].k] || s.secs[j].k) + (s.secs[j].mis ? ': ' + Gm.MISSIONS[s.secs[j].mis].name : '') : ''));
}
console.log(out.join('\n'));
console.log('dead in each place:', s.secs.map((q) => s.ents.slice(q.e0, q.e1).filter((e) => e.t === 'zdead').length).join(' '), 'bodies', w.n);
