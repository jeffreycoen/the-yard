// zombie walk bench (version 37 work). node zbench.cjs seed mode [key=val ...]; mode still | side.
// still: Rook stands; prints seconds to come within 1.6 m (cap 120 s). side: Rook runs sideways at full stick 3 s in every 10 (as side36.cjs), 150 s;
// prints falls, rule rises, and seconds to first come within 1.6 m. key=val set ZD fields (feed, side, pace, ...) before the game is made.
for (const f of ['core.js', 'mech.gen.js', 'body.js', 'lib.js', 'game.js']) require('/home/user/st/' + f);
const Gm = G.game;
const [seed, mode, ...kv] = process.argv.slice(2);
for (const p of kv) {
  const [k, v] = p.split('=');
  if (k.startsWith('U.')) {
    if (!Gm.ZBODY._u) {
      Gm.ZBODY._u = 1;
      Gm.ZBODY.upper = {};
      delete Gm.ZBODY.hullHz;
      Gm.ZD.slim = 1;
    }
    Gm.ZBODY.upper[k.slice(2)] = +v;
  } else if (k.startsWith('B.')) Gm.ZBODY[k.slice(2)] = +v;
  else Gm.ZD[k] = isNaN(+v) ? v : +v;
}
const g = Gm.newGame(+seed, { yard: 1 }),
  s = g.s,
  e = s.ents[s.zIdx];
Gm.cmd(g, ['l', 2]);
function run(c) {
  Gm.cmd(g, c);
  while (s.res) Gm.tick(g);
}
let r0 = +seed >>> 0;
const rnd = () => {
  r0 = (Math.imul(r0, 1664525) + 1013904223) >>> 0;
  return r0 / 4294967296;
};
const SP = 16 + ((rnd() * 9) | 0),
  SO = (rnd() * SP) | 0,
  SA = 40 + ((rnd() * 41) | 0); // step: the seed sets how often (4 to 6 s), when, and how far (1 to 2 m) Rook steps aside
let tReach = null,
  minD = 99;
const ev = [];
let lf = 0,
  lr = 0;
const T = mode === 'still' ? 120 : 150; // step: Rook steps 1.5 m to one side, then the other, every 5 s, and holds his ground
for (let i = 0; i < 4 * T; i++) {
  const side = mode === 'side' && i % 40 < 12,
    stp = mode === 'step' && (i + SO) % SP < 2;
  run([
    'w',
    15,
    side ? (((i / 40) | 0) % 2 ? 100 : -100) : stp ? ((((i + SO) / SP) | 0) % 2 ? SA : -SA) : 0,
    mode === 'back' ? -5 : 0,
    0,
    100,
  ]); // back: Rook backs away at 0.25 m/s the whole time, so it walks one straight line
  const d = Gm.liveDist(g);
  minD = Math.min(minD, d);
  if (d < 1.6 && tReach == null) {
    tReach = s.steps / 60;
    if (mode !== 'side') break;
  }
  if ((e.falls | 0) > lf) {
    lf = e.falls;
    ev.push('F' + (s.steps / 60).toFixed(0));
  }
  if ((e.rises | 0) > lr) {
    lr = e.rises;
    ev.push('R' + (s.steps / 60).toFixed(0));
  }
}
const m = Gm.zOf(g);
console.log(
  '[' +
    seed +
    ' ' +
    mode +
    ' ' +
    kv.join(' ') +
    '] reach ' +
    (tReach == null ? 'never' : tReach.toFixed(1) + ' s') +
    ' | closest ' +
    minD.toFixed(2) +
    ' | falls ' +
    (e.falls | 0) +
    ' rises ' +
    (e.rises | 0) +
    ' | ' +
    ev.join(' ') +
    ' | rockets mean ' +
    ((e.thrSum || 0) / (e.thrN || 1)).toFixed(3) +
    ' peak ' +
    (e.thrPeak || 0).toFixed(2),
);
