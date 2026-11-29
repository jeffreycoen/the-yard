for (const f of ['core.js', 'mech.gen.js', 'body.js', 'lib.js', 'game.js']) require('/home/user/st/' + f);
const Gm = G.game,
  S = G.core.S,
  O = G.core.O;
const [seed, T, mode] = process.argv.slice(2);
const g = Gm.newGame(+seed, { yard: 1 }),
  s = g.s,
  e = s.ents[s.zIdx];
Gm.cmd(g, ['l', 2]);
const o = Gm.op(g),
  m = Gm.zOf(g),
  F = g.w.F;
for (let i = 0; i < 4 * +T; i++) {
  const d = Gm.liveDist(g);
  let sx = 0;
  if (mode === 'strafe' && d < 3) {
    sx = ((i / 8) | 0) % 2 ? 100 : -100;
  }
  Gm.cmd(g, ['w', 15, sx, 0, 0, 100]);
  while (s.res) Gm.tick(g);
  if (i % 4 === 0 && s.steps / 60 > 40) {
    const h = m.links[16].pos,
      hb = o.b * S;
    const hd = Math.hypot(h.x * 0.25 - F[hb], h.y * 0.25 - F[hb + 1], h.z * 0.25 - F[hb + 2]);
    console.log(
      (s.steps / 60).toFixed(0),
      'd',
      d.toFixed(2),
      'mode',
      m.state.mode,
      'lunge',
      e.lunge | 0,
      'leap',
      m.leap ? m.leap.phase : '-',
      'gas',
      (m.gasJ / 1e6).toFixed(1),
      'bow',
      (e.bow || 0).toFixed(2),
      'ang',
      m.bow.angle.toFixed(2),
      'head-chest',
      hd.toFixed(2),
      'headY',
      (h.y * 0.25).toFixed(2),
      'rookTop',
      (F[hb + 1] + F[hb + O.HY]).toFixed(2),
      'act',
      e.act ? e.act.ty : '-',
      s.over ? JSON.stringify(s.over) : '',
      'rook',
      Gm.alive(o),
      (o.blood || 5).toFixed(2),
      'nl',
      e.nLunge | 0,
      'falls',
      e.falls | 0,
    );
  }
}
