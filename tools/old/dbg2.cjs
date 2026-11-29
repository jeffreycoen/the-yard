for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S,
  ST = Gm.ST;
const H = G.tests._h;
let x = H.hitOnce(12345, 'dead', 0, 'shot', 2);
console.log('shot', Gm.STN[x.e.st], x.e.stun, x.e.crawl, x.e.limp.join(''));
x = H.hitOnce(12345, 'guard', 0, 'r22', 2);
console.log('g22', Gm.STN[x.e.st], x.e.bleed, JSON.stringify(x.g.s.barks.slice(-3)), x.e.id);
x = H.hitOnce(12345, 'guard', 2, 'knife', 2);
console.log('knife', Gm.STN[x.e.st], JSON.stringify(x.g.s.noise), x.e.bleed);
const a = H.stageHit(12345, 'guard', 0, 'knife', 8),
  e = a.e,
  g = a.g;
g.s.peace = 0;
e.st = ST.ALERT;
e.lk = [a.ox, a.oz];
Gm.op(g).hp = 99;
for (let i = 0; i < 6; i++) {
  console.log(i, 'plan', e.plan && e.plan.ty, 'rounds', e.kit.rounds, Gm.STN[e.st], 'hp', Gm.op(g).hp);
  e.st = ST.ALERT;
  e.seen = 1;
  Gm.cmdSync(g, ['e']);
}
