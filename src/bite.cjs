for (const f of ['core.js', 'mech.gen.js', 'body.js', 'lib.js', 'game.js']) require('/home/user/st/' + f);
const Gm = G.game;
const [seed, T, mode] = process.argv.slice(2);
const g = Gm.newGame(+seed, { yard: 1 }),
  s = g.s,
  e = s.ents[s.zIdx];
Gm.cmd(g, ['l', 2]);
const o = Gm.op(g);
let nr = s.radio.length;
for (let i = 0; i < 4 * +T; i++) {
  const fl = mode === 'flee' && (o.wounds || []).length > 0;
  Gm.cmd(g, ['w', 15, fl ? 100 : 0, 0, 0, 100]);
  while (s.res) Gm.tick(g);
  while (nr < s.radio.length) {
    const r = s.radio[nr++];
    console.log(
      (s.steps / 60).toFixed(1),
      JSON.stringify(r).slice(0, 140),
      'w',
      (o.wounds || []).length,
      (o.blood || 5).toFixed(2),
    );
  }
  if (!Gm.alive ? 0 : 0);
  if (o.st === 4 || s.over) {
    console.log('over', s.over, o.st);
    break;
  }
}
const m = Gm.zOf(g);
console.log(
  'end d',
  Gm.liveDist(g).toFixed(2),
  'blood',
  o.blood,
  'sickT',
  o.sickT,
  'ph',
  JSON.stringify(o.ph),
  'hold',
  JSON.stringify(Object.keys(m.hold || {}).filter((k) => m.hold[k])),
);
