// combat as a player meets it: yard, auto-pause on, real aim spread; shoot one called part, Wait, shoot again..., printing what each shot did and how it then moves
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S;
const [wid, part, shots, seed] = JSON.parse(process.argv[2]);
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  w = g.w,
  o = Gm.op(g),
  e = s.ents[s.zIdx],
  m = Gm.zOf(g);
Gm.cmd(g, ['l', 1]);
s.kit.ready[0] = { id: wid, dur: 99, wear: 0 };
for (const a in s.kit.ammo) s.kit.ammo[a] = 20;
const L = (t) => console.log('[' + seed + '] ' + t);
for (let i = 0; i < shots && !s.over && e.st !== Gm.ST.DOWN; i++) {
  const q = Gm.quantAim(w.F[e.b * S] - w.F[o.b * S], w.F[e.b * S + 2] - w.F[o.b * S + 2]);
  const hc = Gm.hitChance(g, Gm.VERB.W1, q[0], q[1], part);
  let r0 = s.radio.length;
  const d0 = Gm.liveDist(g);
  const ok = Gm.cmdSync(g, ['a', Gm.VERB.W1, q[0], q[1], part]);
  L(
    'shot ' +
      (i + 1) +
      ' chance ' +
      (hc && hc.p) +
      ' ok ' +
      ok +
      ' | ' +
      s.radio
        .slice(r0)
        .map((r) => r.txt)
        .join(' | '),
  );
  L(
    '   health ' +
      JSON.stringify(m.hp || {}) +
      ' nerves ' +
      Object.keys(m.nv || {}).join(',') +
      ' broken ' +
      Object.keys(m.broken || {}).join(','),
  );
  if (s.ap <= 0 || i % 2 == 1) {
    r0 = s.radio.length;
    const d1 = Gm.liveDist(g);
    if (!s.live || 1) Gm.cmdSync(g, ['w']);
    L(
      '   wait: dist ' +
        d1.toFixed(2) +
        ' -> ' +
        Gm.liveDist(g).toFixed(2) +
        ' mode ' +
        m.mode +
        ' falls ' +
        (e.falls | 0) +
        ' pelvis ' +
        (m.P.pelvis.pos.y / 4).toFixed(2) +
        ' | ' +
        s.radio
          .slice(r0)
          .map((r) => r.txt)
          .join(' | ')
          .slice(0, 200),
    );
  }
  if (Gm.liveDist(g) < 1.7) break;
}
