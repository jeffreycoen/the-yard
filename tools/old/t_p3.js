for (const f of ['core.js', 'walker.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  C = G.core,
  S = C.S,
  V = Gm.VERB,
  ST = Gm.ST,
  NI = C.NI,
  IO = C.IO;
function stage(dist, seed, side) {
  const g = Gm.newGame(seed || 12345),
    w = g.w,
    o = Gm.op(g),
    r = g.s.ents[g.s.ops[1]];
  for (const gd of g.s.ents.filter((e) => e.t === 'guard')) {
    const gx = w.F[gd.b * S],
      gz = w.F[gd.b * S + 2],
      f = Gm.fwdOf(w, gd.b),
      k = side || -1;
    const x = gx + k * f[0] * dist,
      z = gz + k * f[2] * dist;
    if (
      !(
        Gm.lineFree(g.M, gx, gz, x, z) &&
        Gm.lineFree(g.M, gx + 0.6, gz + 0.6, x + 0.6, z + 0.6) &&
        Gm.lineFree(g.M, gx - 0.6, gz - 0.6, x - 0.6, z - 0.6)
      )
    )
      continue;
    const ox = w.F[o.b * S],
      oz = w.F[o.b * S + 2],
      rx = w.F[r.b * S],
      rz = w.F[r.b * S + 2];
    w.setPos(o.b, x, 0.862, z);
    w.setPos(r.b, x + k * f[0] * 3 + 0.5, 0.862, z + k * f[2] * 3);
    if (Gm.shotClear(g, o, gd) && Gm.shotClear(g, r, gd)) return { g, w, gd, gx, gz, x, z, o, r };
    w.setPos(o.b, ox, 0.862, oz);
    w.setPos(r.b, rx, 0.862, rz);
  }
  return null;
}
module.exports = { stage, Gm, S, V, ST };
if (require.main === module) {
  let a;
  for (const side of [1, -1])
    for (const part of [0, 1, 2, 3, 4]) {
      a = stage(6, 12345, side);
      const q = Gm.quantAim(a.gx - a.x, a.gz - a.z);
      const c = part ? ['a', V.DART, q[0], q[1], part] : ['a', V.DART, q[0], q[1]];
      const ok = Gm.cmdSync(a.g, c);
      console.log(
        'dart',
        side > 0 ? 'front' : 'behind',
        'part',
        part,
        ok,
        'ap',
        a.g.s.ap,
        'st',
        Gm.STN[a.gd.st],
        'limp',
        a.gd.limp.join(''),
        'noGun',
        a.gd.noGun,
        'guard',
        a.gd.id,
      );
    }
  for (const v of [V.RIFLE, V.HEAVY])
    for (const part of [0, 1, 2, 3, 4]) {
      a = stage(6, 12345, 1);
      if (v === V.RIFLE) Gm.cmdSync(a.g, ['c', 1]);
      const r = Gm.op(a.g);
      const q = Gm.quantAim(a.gx - a.w.F[r.b * S], a.gz - a.w.F[r.b * S + 2]);
      const ok = Gm.cmdSync(a.g, part ? ['a', v, q[0], q[1], part] : ['a', v, q[0], q[1]]);
      console.log(
        Gm.VERBN[v],
        'front part',
        part,
        ok,
        'st',
        Gm.STN[a.gd.st],
        'limp',
        a.gd.limp.join(''),
        'ap',
        a.g.s.ap,
      );
    }
  a = stage(1.2);
  Gm.cmdSync(a.g, ['a', V.GRAB, 0, 0]);
  console.log('grab noise', a.g.s.noise.length);
  Gm.cmdSync(a.g, ['a', V.CHOKE, 0, 0]);
  console.log('choke noise', JSON.stringify(a.g.s.noise));
  a = stage(1.2);
  const q = Gm.quantAim(a.gx - a.x, a.gz - a.z);
  Gm.cmdSync(a.g, ['a', V.SHOVE, q[0], q[1]]);
  console.log('shove behind: st', Gm.STN[a.gd.st], 'noise', JSON.stringify(a.g.s.noise));
  a = stage(1.2, 12345, 1);
  const q2 = Gm.quantAim(a.gx - a.x, a.gz - a.z);
  Gm.cmdSync(a.g, ['a', V.SHOVE, q2[0], q2[1]]);
  console.log('shove front: st', Gm.STN[a.gd.st], 'noise', JSON.stringify(a.g.s.noise));
  a = stage(6, 12345, -1);
  let qq = Gm.quantAim(a.gx - a.x, a.gz - a.z);
  Gm.cmdSync(a.g, ['a', V.TAG, qq[0], qq[1]]);
  Gm.cmdSync(a.g, ['c', 1]);
  Gm.cmdSync(a.g, ['a', V.WATCH, 0, 0]);
  Gm.cmdSync(a.g, ['e']);
  console.log('watch: st', Gm.STN[a.gd.st], 'turn', a.g.s.turn, 'rifle', a.g.s.ammo.rifle);
  const rp = Gm.replay(12345, a.g.s.log);
  console.log('replay (staged, expected to differ)', rp.ok);
  const g = Gm.newGame(777);
  const o = Gm.op(g);
  Gm.cmdSync(g, ['a', 0, 0, 3000]);
  Gm.cmdSync(g, ['c', 1]);
  Gm.cmdSync(g, ['a', V.WATCH, 0, 0]);
  Gm.cmdSync(g, ['e']);
  Gm.cmdSync(g, ['a', V.DART, 0, 5000, 1]);
  Gm.cmdSync(g, ['e']);
  const r2 = Gm.replay(777, g.s.log);
  console.log('replay unstaged', r2.ok, Gm.hashGame(r2.g) === Gm.hashGame(g), g.s.log.length);
}
