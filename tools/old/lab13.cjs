// one calibration and fall bench: each weapon at each part of a dead and a holdout, from front, side and back
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js']) require('../../src/' + f);
const Gm = G.game,
  C = G.core,
  S = C.S,
  O = C.O;
const seed = +process.argv[2] || 12345;
function stage(kind, side, wid, part, dist) {
  const g = Gm.newGame(seed, { groups: 0 });
  const s = g.s,
    w = g.w,
    o = Gm.op(g);
  const ox = w.F[o.b * S],
    oz = w.F[o.b * S + 2];
  // pick a target of the kind and stand it dist m north of Rook, facing by side: 0 faces Rook, 1 side on, 2 back turned
  const e = s.ents.find((x) => (kind === 'dead' ? x.t === 'dead' : x.t === 'guard'));
  for (const x of s.ents)
    if (x !== e && x.rig) {
      for (const p of x.parts) {
        w.remove(p);
      }
      x.st = Gm.ST.GONE;
    }
  e.st = kind === 'dead' ? Gm.ST.HUNT : Gm.ST.CALM;
  const f = [
    [0, -1],
    [1, 0],
    [0, 1],
  ][side];
  // use internal poser through a tiny hack: move every part
  const dx = ox - w.F[e.b * S],
    dz = oz + dist - w.F[e.b * S + 2];
  for (const p of e.parts) w.setPos(p, w.F[p * S] + dx, w.F[p * S + 1], w.F[p * S + 2] + dz);
  G.game._pose(w, e, ox, oz + dist, f[0], f[1]);
  for (let i = 0; i < 200; i++) if (w.step() === 0 && i > 5) break;
  s.kit.ready[0] = { id: wid, dur: 99, wear: 0 };
  for (const a in s.kit.ammo) s.kit.ammo[a] = 9;
  s.peace = 1;
  const ok = Gm.cmd(g, ['a', Gm.VERB.W1, 0, Math.round(dist * 1000), part]);
  let maxImp = 0;
  let n = 0;
  while (g.s.res && n < 3000) {
    Gm.tick(g);
    n++;
  }
  const hx = w.F[e.rig.p[0] * S] - ox,
    hz = w.F[e.rig.p[0] * S + 2] - (oz + dist),
    tx = w.F[e.b * S] - ox,
    tz = w.F[e.b * S + 2] - (oz + dist);
  return {
    ok,
    st: Gm.STN[e.st],
    crawl: e.crawl | 0,
    limp: e.limp.join(''),
    bleed: e.bleed | 0,
    torsoY: +w.F[e.b * S + 1].toFixed(2),
    head: [+hx.toFixed(2), +hz.toFixed(2)],
    torso: [+tx.toFixed(2), +tz.toFixed(2)],
    n,
    held: e.hk || '',
  };
}
const sides = ['front', 'side', 'back'],
  parts = ['', 'head', 'body', 'arm', 'leg'];
const which = process.argv[3] || 'all';
for (const kind of ['dead', 'guard'])
  for (const wid of ['r22', 'rev', 'shot', 'hunt', 'xbow', 'knife', 'pipe', 'hatchet']) {
    if (which !== 'all' && which !== wid) continue;
    const d = Gm.WPN[wid].c === 'melee' ? 1.2 : 6;
    for (const part of process.argv[4] ? [+process.argv[4]] : [1, 2, 3, 4]) {
      const r = [0, 1, 2].map((sd) => stage(kind, sd, wid, part, d));
      console.log(
        kind,
        wid,
        parts[part],
        r
          .map(
            (x, i) =>
              sides[i] +
              ':' +
              x.st +
              (x.crawl ? '/crawl' + x.crawl : '') +
              (x.bleed ? '/bleed' : '') +
              (x.held ? '/' + x.held : '') +
              ' limp' +
              x.limp +
              ' y' +
              x.torsoY +
              ' head' +
              JSON.stringify(x.head),
          )
          .join(' | '),
      );
    }
  }
