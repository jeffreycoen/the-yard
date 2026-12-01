// coldsnap's field wall onto the dead: node tools/stone-crush.cjs <seed> [speed m/s 4] [wall 0] [secs 10]
// three of the dead are stood behind the wall (BEHIND m from its face, 1.2 when left out), facing it; the jeep is put 5.5 m off the other face and driven
// square into the wall's middle. It prints the wall, what fell, and what became of each of the dead.
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2] || 7,
  vmax = +process.argv[3] || 4,
  k = +process.argv[4] || 0,
  secs = +process.argv[5] || 10,
  behind = +(process.env.BEHIND || 1.2);
let g = Gm.newGame(seed, { yard: 1 });
// BLDG=1: the jeep drives into the stone shed's back wall instead, with the two of the dead who stand inside it
const BL = !!process.env.BLDG,
  fw = (G2) =>
    BL
      ? (G2.s.stones || []).filter((q) => q.bldg && G2.M.lay.shed && Math.hypot(q.x - G2.M.lay.shed.x, q.z - G2.M.lay.shed.z) < 1)
      : (G2.s.stones || []).filter((q) => !q.bldg), // the field walls, not the buildings
  W0 = fw(g)[BL ? 0 : k];
if (!W0) {
  console.log('seed', seed, 'no field wall', k);
  process.exit(0);
}
// out of one face; the jeep comes from the other, from whichever side leaves it inside the yard
let nx = -W0.az,
  nz = W0.ax;
let off = 5.5;
if (BL) {
  const Sh = g.M.lay.shed;
  // into the shed through its back wall (its back is +z before it was turned), else a side wall, whichever leaves the jeep's start inside the yard
  for (const d of [[Sh.along[1], -Sh.along[0]], [Sh.along[0], Sh.along[1]], [-Sh.along[0], -Sh.along[1]]]) {
    const o2 = 5.1 + Math.abs(d[0]) * W0.span[0] + Math.abs(d[1]) * W0.span[1];
    if (Math.max(Math.abs(W0.x - d[0] * o2), Math.abs(W0.z - d[1] * o2)) < 17) {
      nx = d[0];
      nz = d[1];
      off = o2;
      break;
    }
  }
}
if (!BL && Math.max(Math.abs(W0.x - nx * 5.5), Math.abs(W0.z - nz * 5.5)) > Math.max(Math.abs(W0.x + nx * 5.5), Math.abs(W0.z + nz * 5.5))) (nx = -nx), (nz = -nz);
G._jeepAt = [W0.x - nx * off, W0.z - nz * off, Math.atan2(nx, nz)];
g = Gm.newGame(seed, { yard: 1 });
const s = g.s,
  w = g.w,
  F = w.F,
  e = Gm.jeepOf(g),
  o = Gm.op(g),
  hb = e.b * S,
  W = fw(g)[BL ? 0 : k];
e.fuel = 5;
Gm.cmd(g, ['l', 2]);
Gm.runToRest(g);
const inside = BL ? Gm.zEnts(g).filter((z) => Math.hypot(F[z.b * S] - W.x, F[z.b * S + 2] - W.z) < 2.6) : [];
for (const z of Gm.zEnts(g)) if (inside.indexOf(z) < 0) z.st = 5;
const L = W.n * 0.83,
  zs = inside.slice();
for (const f of BL ? [] : [-0.3, 0, 0.3]) {
  const x = W.x + W.ax * f * L + nx * (0.4 + behind),
    z = W.z + W.az * f * L + nz * (0.4 + behind);
  zs.push(Gm.spawnZ(g, x, z, Math.atan2(-nx, -nz)));
}
{
  const r = hb + 39;
  w.setPos(o.b, F[hb] + F[r] * 1.3 - F[r + 2] * 0.4, 0.86, F[hb + 2] + F[r + 6] * 1.3 - F[r + 8] * 0.4);
}
if (o.gun) w.setPos(o.gun.b, F[hb] + 1.3, 1.2, F[hb + 2] - 0.1);
Gm.cmd(g, ['w', 1]);
Gm.runToRest(g);
Gm.cmd(g, ['J']);
Gm.runToRest(g);
Gm.JEEP.vmax = vmax;
let top = 0, near = 1e9;
const B0 = W.bs.map((b) => [F[b * S], F[b * S + 1], F[b * S + 2]]);
for (let i = 0; i < 60 * secs; i++) {
  const px = F[hb],
    pz = F[hb + 2],
    dn = (px - W.x) * nx + (pz - W.z) * nz,
    tx = W.x + nx * (dn + 3),
    tz = W.z + nz * (dn + 3),
    ddx = tx - px,
    ddz = tz - pz,
    dl = Math.hypot(ddx, ddz) || 1;
  Gm.cmd(g, ['w', 1, Math.round((ddx / dl) * 100), Math.round((ddz / dl) * 100)]);
  Gm.runToRest(g);
  top = Math.max(top, Math.abs(Gm.jeepSpeed(g, e)));
  near = Math.min(near, Math.abs((F[hb] - W.x) * nx + (F[hb + 2] - W.z) * nz));
}
const down = W.bs.filter((b) => F[b * S + 1] < 0.6).length,
  broken = W.js.filter((q) => !w.JI[q[0] * G.core.JNI + G.core.JALIVE]).length;
console.log(
  JSON.stringify({
    seed,
    wall: k,
    long: W.n,
    high: W.h,
    speed: vmax,
    top: +top.toFixed(2),
    jeepNearest: +near.toFixed(2),
    stoneMovedMost: +Math.max(...W.bs.map((b, i) => Math.hypot(F[b * S] - B0[i][0], F[b * S + 1] - B0[i][1], F[b * S + 2] - B0[i][2]))).toFixed(2),
    stonesOnGround: down + '/' + W.bs.length,
    weldsBroken: broken + '/' + W.js.length,
    dead: zs.map((z) => (z.st === 5 ? 'killed ' + (z.stoneKill || z.cause) : 'up ' + z.st)),
    him: o.st,
  }),
);
