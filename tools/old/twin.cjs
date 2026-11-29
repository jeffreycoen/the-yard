// two-stick play in node: 'l' 2, run toward it, attack along the aim (rifle), then a called head shot with focus; cooldown, meter, replay
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S;
const [seed] = JSON.parse(process.argv[2]);
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  w = g.w,
  o = Gm.op(g),
  e = s.ents[s.zIdx];
Gm.cmd(g, ['l', 2]);
const aim = () => {
  const dx = w.F[e.b * S] - w.F[o.b * S],
    dz = w.F[e.b * S + 2] - w.F[o.b * S + 2],
    l = Math.hypot(dx, dz);
  return [Math.round((dx / l) * 100), Math.round((dz / l) * 100), Gm.quantAim(dx, dz)];
};
for (let i = 0; i < 10; i++) {
  const a = aim();
  Gm.cmdSync(g, ['w', 6, 0, 0, a[0], a[1]]);
}
let r0 = s.radio.length;
{
  const a = aim();
  console.log(
    'attack',
    Gm.cmdSync(g, ['w', 6, 0, 0, a[0], a[1], Gm.VERB.W1, a[2][0], a[2][1], 0]),
    'cool',
    s.cool,
    'ammo',
    s.kit.ammo.a22,
  );
}
{
  const a = aim();
  Gm.cmdSync(g, ['w', 6, 0, 0, a[0], a[1], Gm.VERB.W1, a[2][0], a[2][1], 0]);
  console.log('second press during cooldown: ammo', s.kit.ammo.a22);
}
for (let i = 0; i < 12; i++) {
  const a = aim();
  Gm.cmdSync(g, ['w', 6, 0, 0, a[0], a[1]]);
}
console.log(
  'radio after attack:',
  s.radio
    .slice(r0)
    .map((r) => r.txt)
    .join(' / ')
    .slice(0, 250),
);
r0 = s.radio.length;
{
  const a = aim();
  console.log(
    'called head shot',
    Gm.cmdSync(g, ['w', 6, 0, 0, a[0], a[1], Gm.VERB.W1, a[2][0], a[2][1], 1]),
    'focus',
    s.focus && s.focus.toFixed(0),
  );
}
for (let i = 0; i < 12; i++) {
  const a = aim();
  Gm.cmdSync(g, ['w', 6, 0, 0, a[0], a[1]]);
}
console.log(
  'radio:',
  s.radio
    .slice(r0)
    .map((r) => r.txt)
    .join(' / ')
    .slice(0, 250),
  '| zombie down',
  e.st === Gm.ST.DOWN,
  'focus',
  s.focus.toFixed(0),
);
const h = Gm.hashGame(g),
  rp = Gm.replay(seed, s.log, { yard: 1 });
console.log('replay', rp.ok, h === Gm.hashGame(rp.g));
