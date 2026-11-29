// grab bench: node grab.cjs seed T mode [k=v]  mode: still | step (1.5 m aside every 5 s) | strafe (walks sideways 2 s each way) | circle (keeps walking round it at 1.5 m)
for (const f of ['core.js', 'mech.gen.js', 'body.js', 'lib.js', 'game.js']) require('/home/user/st/' + f);
const Gm = G.game,
  S = G.core.S;
const [seed, T, mode, ...kv] = process.argv.slice(2);
for (const p of kv) {
  const [k, v] = p.split('=');
  if (k.startsWith('C.')) Gm.ZC[k.slice(2)] = +v;
  else if (k.startsWith('B.')) Gm.OPB[k.slice(2)] = +v;
  else if (k.startsWith('Z.')) Gm.ZB[k.slice(2)] = +v;
  else if (k.startsWith('L.')) Gm.ZL[k.slice(2)] = +v;
  else Gm.ZD[k] = +v;
}
const g = Gm.newGame(+seed, { yard: 1 }),
  s = g.s,
  e = s.ents[s.zIdx];
Gm.cmd(g, ['l', 2]);
const o = Gm.op(g),
  m = Gm.zOf(g),
  F = g.w.F;
let near = 0,
  first = null,
  firstBite = null,
  heldT = 0;
for (let i = 0; i < 4 * +T; i++) {
  const d = Gm.liveDist(g);
  let sx = 0,
    sz = 0;
  if (mode === 'step' && d < 3 && i % 20 < 3) {
    sx = ((i / 20) | 0) % 2 ? 100 : -100;
  }
  if (mode === 'strafe' && d < 3) {
    sx = ((i / 8) | 0) % 2 ? 100 : -100;
  }
  if (mode === 'circle' && d < 2.5) {
    const zx = m.links[13].pos.x * 0.25,
      zz = m.links[13].pos.z * 0.25,
      rx = F[o.b * S] - zx,
      rz = F[o.b * S + 2] - zz,
      l = Math.hypot(rx, rz) || 1;
    sx = Math.round((-rz / l) * 60);
    sz = Math.round((rx / l) * 60);
  }
  Gm.cmd(g, ['w', 15, sx, sz, 0, 100]);
  while (s.res) Gm.tick(g);
  if (d < 1.3) {
    near += 0.25;
    if (first == null) first = s.steps / 60;
  }
  if (m.hold && (m.hold.L || m.hold.R)) heldT += 0.25;
  if (firstBite == null && (m.nBite | 0) > 0) firstBite = s.steps / 60;
  if (s.over) break;
}
console.log(
  '[' +
    seed +
    ' ' +
    mode +
    ' ' +
    kv.join(' ') +
    '] first near ' +
    (first == null ? '-' : first.toFixed(0)) +
    ' s, near ' +
    near.toFixed(0) +
    ' s, grabs ' +
    (m.nGrab | 0) +
    ', held ' +
    heldT.toFixed(1) +
    ' s, bites ' +
    (m.nBite | 0) +
    ', lunges ' +
    (e.nLunge | 0) +
    (firstBite != null ? ' (first ' + firstBite.toFixed(0) + ' s)' : '') +
    ', blood ' +
    (o.blood || 5).toFixed(2) +
    (s.over ? ' OVER ' + s.over.reason : ''),
);
