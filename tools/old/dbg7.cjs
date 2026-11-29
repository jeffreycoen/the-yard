for (const f of ['core.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const C = G.core,
  Gm = G.game,
  S = C.S,
  NI = C.NI;
const g = Gm.newGame(31337);
const w = g.w;
const rng = new C.RNG(99);
const out = [0, 0];
function inside(x, y, z) {
  const F = w.F,
    I = w.I;
  for (let b = 0; b < w.n; b++) {
    const fl = I[b * NI + 1];
    if (!(fl & 1) || fl & (16 | 128) || I[b * NI + 3] === 1) continue;
    const o = b * S,
      r = o + 39;
    const cx = x - F[o],
      cy = y - F[o + 1],
      cz = z - F[o + 2];
    if (I[b * NI] === 0) {
      if (cx * cx + cy * cy + cz * cz <= F[o + 17] ** 2) return b;
      continue;
    }
    const lx = F[r] * cx + F[r + 3] * cy + F[r + 6] * cz,
      ly = F[r + 1] * cx + F[r + 4] * cy + F[r + 7] * cz,
      lz = F[r + 2] * cx + F[r + 5] * cy + F[r + 8] * cz;
    if (Math.abs(lx) <= F[o + 17] && Math.abs(ly) <= F[o + 18] && Math.abs(lz) <= F[o + 19]) return b;
  }
  return -1;
}
for (let i = 0; i < 600; i++) {
  const ox = rng.range(-24, 24),
    oz = rng.range(-30, 30),
    oy = rng.range(0.3, 2),
    a = rng.range(-1, 1),
    c = rng.range(-1, 1),
    l = Math.sqrt(a * a + c * c) || 1;
  const dx = a / l,
    dz = c / l,
    R = 15;
  const hit = w.raycast(ox, oy, oz, dx, 0, dz, R, -1, -1, out);
  const t1 = Math.min(R, out[0]);
  let t2 = R,
    hb = -1;
  const ib = inside(ox, oy, oz);
  if (ib >= 0) {
    t2 = 0;
    hb = ib;
  } else
    for (let t = 0; t <= R; t += 0.01) {
      const b = inside(ox + dx * t, oy, oz + dz * t);
      if (b >= 0) {
        t2 = t;
        hb = b;
        break;
      }
    }
  if (Math.abs(t1 - t2) > 0.02) {
    console.log(
      'ray',
      i,
      'o',
      ox.toFixed(2),
      oy.toFixed(2),
      oz.toFixed(2),
      'd',
      dx.toFixed(3),
      dz.toFixed(3),
      'cast',
      t1.toFixed(3),
      hit,
      'brute',
      t2.toFixed(3),
      hb,
      'kinds',
      hit >= 0 ? w.I[hit * NI + 3] : '-',
      hb >= 0 ? w.I[hb * NI + 3] : '-',
      'shape',
      hb >= 0 ? w.I[hb * NI] : '-',
    );
    if (hb >= 0) {
      const o = hb * S;
      console.log(' body', [0, 1, 2, 3, 4, 5, 6, 17, 18, 19].map((k) => w.F[o + k].toFixed(3)).join(' '));
    }
    if (hit >= 0) {
      const o = hit * S;
      console.log(' castbody', [0, 1, 2, 3, 4, 5, 6, 17, 18, 19].map((k) => w.F[o + k].toFixed(3)).join(' '));
    }
  }
}
