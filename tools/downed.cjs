// what a downed zombie does next: Rook shoots one part from RANGE m until it is down for good (as hits.cjs), then stops shooting, lets it attack
// him, and stands still for SECS game seconds while its distance to him, its grabs and its bites are logged every 5 s.
// node src/downed.cjs <seed> <weapon> <part 0 none|4 R leg> [range 4] [secs 90]
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game,
  S = G.core.S;
const [seed, wid, part, range, secs] = [
  +process.argv[2] || 12345,
  process.argv[3] || 'p45',
  +process.argv[4] || 0,
  +process.argv[5] || 4,
  +process.argv[6] || 90,
];
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  w = g.w;
Gm.cmd(g, ['l', 2]);
Gm.runToRest(g);
s.peace = 1;
const o = Gm.op(g);
let e = null,
  bd = 1e9;
for (const z of Gm.zEnts(g)) {
  const d = Math.hypot(w.F[z.b * S] - w.F[o.b * S], w.F[z.b * S + 2] - w.F[o.b * S + 2]);
  if (d < bd) {
    bd = d;
    e = z;
  }
}
w.setPos(o.b, w.F[e.b * S], w.F[o.b * S + 1], w.F[e.b * S + 2] - range);
w.setVel(o.b, 0, 0, 0);
s.kit.ready[0] = { id: wid, dur: 99, wear: 0 };
for (const a in s.kit.ammo) s.kit.ammo[a] = 999;
s.wsel = 0;
const mech = Gm.zOf(g, e);
let shots = 0,
  struck = 0;
const dist = () => {
  const M = Gm.zOf(g, e);
  return Math.hypot(M.links[0].pos.x / 4 - w.F[o.b * S], M.links[0].pos.z / 4 - w.F[o.b * S + 2]);
};
for (let k = 0; k < 120 && !(e.noRise || e.st === Gm.ST.DOWN); k++) {
  const dx = w.F[e.b * S] - w.F[o.b * S],
    dz = w.F[e.b * S + 2] - w.F[o.b * S + 2],
    l = Math.hypot(dx, dz),
    q = Gm.quantAim(dx, dz);
  if (part) s.focus = 100;
  const r0 = s.radio.length,
    a0 = s.kit.ammo[Gm.WPN[wid].a];
  Gm.cmd(g, ['w', 6, 0, 0, Math.round((dx / l) * 100), Math.round((dz / l) * 100), Gm.VERB.W1, q[0], q[1], part]);
  Gm.runToRest(g);
  for (let j = 0; j < 4; j++) {
    Gm.cmd(g, ['w', 6, 0, 0, Math.round((dx / l) * 100), Math.round((dz / l) * 100)]);
    Gm.runToRest(g);
  }
  shots += a0 - s.kit.ammo[Gm.WPN[wid].a];
  for (const r of s.radio.slice(r0)) if (/ round at /.test(r.d || r.txt)) struck++;
}
const M = Gm.zOf(g, e);
console.log(
  seed +
    ' ' +
    wid +
    ' part ' +
    part +
    ' at ' +
    range +
    ' m: down for good after ' +
    shots +
    ' shots, ' +
    struck +
    ' struck. ' +
    (e.st === Gm.ST.DOWN ? 'destroyed (' + e.cause + ')' : 'reason: ' + e.noRise),
);
if (e.st === Gm.ST.DOWN) process.exit(0);
s.peace = 0;
const sp = Gm.LIVE ? 0 : 0;
let t = 0,
  minD = 1e9;
const step = 15; // quarter-second slices of game time
for (let i = 0; i < secs * 4; i++) {
  Gm.cmd(g, ['w', step]);
  Gm.runToRest(g);
  const d = dist();
  minD = Math.min(minD, d);
  {
    const hd = M.links[16].pos,
      hx = hd.x / 4 - w.F[o.b * S],
      hy = hd.y / 4 - w.F[o.b * S + 1],
      hz = hd.z / 4 - w.F[o.b * S + 2];
    const hdd = Math.hypot(hx, hz);
    if (hdd < (global.mh || 9)) {
      global.mh = hdd;
      global.mhy = hy;
    }
  }
  if (process.env.V && i >= 40 && i <= 90 && i % 2 === 0) {
    const L = M.links[0];
    console.log(
      '  ' +
        i / 4 +
        ' s pelvis ' +
        [L.pos.x / 4, L.pos.y / 4, L.pos.z / 4].map((x) => x.toFixed(2)).join(',') +
        ' v ' +
        Math.hypot(L.v.x, L.v.y, L.v.z).toFixed(2) +
        ' mode ' +
        ((M._crawl && M._crawl.mode) || M.state.mode) +
        ' right ' +
        !!M.right +
        ' rises ' +
        (e.rises | 0) +
        ' st ' +
        e.st +
        ' fell ' +
        e.fell +
        ' fellT ' +
        e.fellT +
        ' torn ' +
        M.joints
          .filter((j) => j.torn)
          .map((j) => j.name)
          .join('/'),
    );
  }
  if (i % 20 === 19)
    console.log(
      seed +
        ' t ' +
        (i + 1) / 4 +
        ' s: ' +
        d.toFixed(2) +
        ' m from him, mode ' +
        ((M._crawl && M._crawl.mode) || (M.state && M.state.mode)) +
        ', grabs ' +
        (M.nGrab | 0) +
        ', bites ' +
        (M.nBite | 0) +
        ', standing again ' +
        !!(M.hull && M.hull.R[4] > 0.8),
    );
}
console.log(
  seed +
    ' closest ' +
    minD.toFixed(2) +
    ' m, grabs ' +
    (M.nGrab | 0) +
    ', bites ' +
    (M.nBite | 0) +
    ', rises by rule ' +
    (e.rises | 0) +
    ', head nearest ' +
    (global.mh || 0).toFixed(2) +
    ' m across at height ' +
    (global.mhy || 0).toFixed(2) +
    ' from his centre, his half-height ' +
    w.F[o.b * S + 1 + 0].toFixed(2),
);
