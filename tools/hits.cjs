// how many rounds it takes: Rook stands RANGE m from the nearest zombie and fires one weapon at one part until it falls, is down for good, or the shots run out.
// node src/hits.cjs <seed> <weapon r22|ar|hunt|rev|shot> <part 0 none|1 head|2 torso|4 R leg> [range 8] [shots 20]
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game,
  S = G.core.S,
  O = G.core.O;
const [seed, wid, part, range, maxN] = [
  +process.argv[2] || 12345,
  process.argv[3] || 'r22',
  +process.argv[4] || 0,
  +process.argv[5] || 8,
  +process.argv[6] || 20,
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
const zx = w.F[e.b * S],
  zz = w.F[e.b * S + 2];
w.setPos(o.b, zx, w.F[o.b * S + 1], zz - range);
w.setVel(o.b, 0, 0, 0);
s.kit.ready[0] = { id: wid, dur: 99, wear: 0 };
for (const a in s.kit.ammo) s.kit.ammo[a] = 999;
s.wsel = 0;
const mech = Gm.zOf(g, e);
const t0 = Date.now();
let shots = 0,
  fellAt = 0,
  downAt = 0,
  steps0 = s.steps | 0,
  msgs = [];
const status = () => {
  const M = Gm.zOf(g, e);
  return {
    st: e.st,
    cause: e.cause || null,
    fallen: !!(M && M.state && M.state.mode === 'FALLEN') || !!(M && M.hull && M.hull.R[4] < 0.5),
    noRise: e.noRise || null,
    hp: M && M.hp ? JSON.stringify(M.hp) : '',
  };
};
for (let k = 0; k < maxN * 6 && shots < maxN; k++) {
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
  const fired = a0 - s.kit.ammo[Gm.WPN[wid].a];
  shots += fired;
  for (const r of s.radio.slice(r0))
    if (/round|pellet|went past|missed/.test(r.d || r.txt)) msgs.push('#' + shots + ' ' + (r.d || r.txt).slice(0, 260));
  const st = status();
  if (!fellAt && (st.fallen || st.st === Gm.ST.DOWN)) fellAt = shots;
  if (!downAt && (st.st === Gm.ST.DOWN || st.noRise)) {
    downAt = shots;
    break;
  }
}
const st = status();
console.log(
  JSON.stringify({
    seed,
    wid,
    part,
    range,
    shots,
    firstFallAfter: fellAt || null,
    downForGoodAfter: downAt || null,
    end: st,
    wounds: (mech.wounds || (Gm.zCr(mech) || {}).wounds || []).length,
    secs: ((Date.now() - t0) / 1000).toFixed(0),
  }),
);
for (const m of msgs.slice(0, 40)) console.log('  ' + m);
