// game.js, part: the gas station's pumps and canopy (version 104). The parts are joined in the order src/sources.json lists and share one scope.
// THE PUMPS AND THE CANOPY. Where they stand is the layout's (yard-layout.js, L.sta). A fuel dispenser is about 0.7 x 1.8 x 0.5 m and is bolted to its island; the
// canopy is a steel roof on four steel posts. For now all of them are fixed in place: nothing knocks them over or brings the roof down. The islands themselves are drawn
// only (a kerb 12 cm high that nobody trips on). The roof is a real body four metres and more up: thrown things and blasts meet it; it is drawn see-through so the
// forecourt under it can be seen. Sizes are my numbers.
const PUMP = { hx: 0.35, hy: 0.9, hz: 0.22, post: 0.12, roofY: 0.15 };
function stationPlace(g, ent) {
  const w = g.w,
    T = g.M.lay && g.M.lay.sta;
  if (!T) return;
  const own = (b, e) => (w.I[b * NI + IO.OW] = e.id);
  for (const [x, z] of T.pumps) {
    const b = w.addBox(x, PUMP.hy, z, PUMP.hz, PUMP.hy, PUMP.hx, 0, { kind: K.CRATE, friction: 0.6 }),
      e = ent({ t: 'pump', b, st: ST.OK, nm: 'Pump' });
    own(b, e);
  }
  const top = T.roof[4];
  const roof = w.addBox(T.roof[0], top + PUMP.roofY, T.roof[1], T.roof[2], PUMP.roofY, T.roof[3], 0, {
      kind: K.CRATE,
      friction: 0.6,
    }),
    ce = ent({ t: 'canopy', b: roof, st: ST.OK, posts: [], roof });
  own(roof, ce);
  for (const [x, z] of T.posts) {
    const b = w.addBox(x, top / 2, z, PUMP.post, top / 2, PUMP.post, 0, { kind: K.CRATE, friction: 0.6 });
    own(b, ce);
    ce.posts.push(b);
  }
}
