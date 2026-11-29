// containers as inventories: open the toolbox, cabinet (after the shove) and locker by the game's commands; take and put; replay check
for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js']) require('../../src/' + f);
const Gm = G.game,
  S = G.core.S;
const seed = +process.argv[2] || 12345;
const g = Gm.newGame(seed, { yard: 1 }),
  s = g.s,
  w = g.w,
  o = Gm.op(g);
Gm.cmd(g, ['m', 1]);
const tb = s.ents.find((e) => e.tool === 'crowbar');
w.setPos(o.b, w.F[tb.b * S], w.F[o.b * S + 1], w.F[tb.b * S + 2] + 0.8);
console.log('search', Gm.cmdSync(g, ['a', Gm.VERB.SEARCH, 0, 0, 0]), s.radio.slice(-1)[0].txt, 'open', s.open);
const show = () =>
  console.log(
    '  box:',
    Gm.boxItems(Gm.openBox(g) || tb)
      .map(Gm.itemName)
      .join(', ') || '-',
    '| rook:',
    Gm.carried(g)
      .map((i) => i.n + ' ' + Gm.itemName(i) + (i.u ? ' (' + i.u + ')' : ''))
      .join(', '),
    '| ready',
    s.kit.ready.map((r) => r && r.id).join(','),
    'load',
    o.load | 0,
  );
show();
console.log('take 1', Gm.cmd(g, ['T', 1]));
show();
console.log('take 0', Gm.cmd(g, ['T', 0]));
show();
const ci = Gm.carried(g).findIndex((i) => i.k === 'thr' && i.t === 'bottle');
console.log('put a bottle', Gm.cmd(g, ['P', ci]));
show();
console.log('close', Gm.cmd(g, ['C']));
console.log('take after close', Gm.cmd(g, ['T', 0]));
const h = Gm.hashGame(g),
  rp = Gm.replay(seed, s.log, { yard: 1 });
console.log('replay', rp.ok, h === Gm.hashGame(rp.g), JSON.stringify(s.log));
