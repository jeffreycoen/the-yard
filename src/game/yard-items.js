// game.js, part: the yard's tools, glass and things to pry. The parts are joined in the order src/sources.json lists and share one scope.
const TOOL = {
  crowbar: { n: 'Crowbar', dur: 20, L: 0.6, unit: 'pulls left' },
  bandage: { n: 'Bandages', dur: 3, unit: 'left' },
};
/* The first aid cabinet has a front of 3 mm glass in four pieces, each welded to the cabinet. A push or a thrown thing breaks it when the
   solver's load on a weld passes the pane's strength. A round breaks it when it arrives with more energy than the glass can take. */
const GLASS = { hold: 2000, joules: 3, kg: 0.45, noise: 14 };
const PRY = {
  tip: 0.025,
  slop: 0.05,
  lo: 0.8,
  hi: 1.0,
  travel: 0.02,
  steps: 30,
  latch: 4500,
  noiseOk: 12,
  noiseNo: 6,
  mu: 0.8,
  door: 6,
};
function yardItems(g, ent) {
  const w = g.w,
    R = YARD / 2;
  const L = g.M.lay;
  if (L.open) return; /* (version 188) open ground: nothing is set down */
  if (L.home) return homeItems(g, ent); /* (version 176) the Yard, his home: shelves, a bench and the jeep (home.js) */
  {
    const b = w.addBox(L.tool[0], 0.15, L.tool[1], 0.3, 0.15, 0.16, 9, {
      kind: K.CACHE,
      friction: 0.7,
      restitution: 0,
    });
    ent({ t: 'cache', b, st: ST.OK, loot: 'tool', tool: 'crowbar', wpn: 'hatchet', n: 1 });
  } // the toolbox: a crowbar and a hatchet
  {
    const lx = R - 0.26,
      lz = L.locker,
      b = w.addBox(lx, 0.9, lz, 0.3, 0.9, 0.25, 0, { kind: K.CACHE, friction: 0.7, q: yawQ(-1, 0) });
    w.inertia(b);
    const r = b * S + O.R0,
      F = w.F,
      tx = Math.round(F[r]),
      tz = Math.round(F[r + 6]),
      nx = Math.round(F[r + 2]),
      nz = Math.round(F[r + 8]);
    const d = w.addBox(lx + nx * 0.27, 0.9, lz + nz * 0.27, 0.28, 0.85, 0.015, PRY.door, {
      kind: K.CACHE,
      friction: 0.5,
      restitution: 0.05,
      angDamp: 0.6,
      q: yawQ(-1, 0),
    });
    const h = w.hinge(b, d, lx + nx * 0.27 - tx * 0.29, 0.9, lz + nz * 0.27 - tz * 0.29, 0, 1, 0, {
      lo: -2.4,
      hi: 2.4,
    });
    const j = w.joint(d, b, lx + nx * 0.27 + tx * 0.27, 0.9, lz + nz * 0.27 + tz * 0.27, PRY.latch, undefined, false);
    ent({ t: 'cache', b, st: ST.OK, loot: 'med', n: 2, door: d, hinge: h, latch: j, nx, nz, tx, tz });
  }
  {
    const cx = -R + 0.12,
      cz = L.cab,
      b = w.addBox(cx, 1.3, cz, 0.12, 0.3, 0.26, 0, { kind: K.CACHE, friction: 0.7 }),
      c = ent({ t: 'cache', b, st: ST.OK, loot: 'aid', n: 1, cab: 1, glass: [] });
    let j0;
    for (const sy of [-1, 1])
      for (const sz of [-1, 1]) {
        const p = w.addBox(cx + 0.128, 1.3 + sy * 0.145, cz + sz * 0.125, 0.006, 0.14, 0.12, GLASS.kg, {
            kind: K.CRATE,
            friction: 0.4,
            restitution: 0.1,
          }),
          ge = ent({ t: 'glass', b: p, st: ST.OK, of: c.id });
        w.I[p * NI + IO.OW] = ge.id;
        const j = w.weld(p, b, GLASS.hold, j0);
        if (j0 === undefined) j0 = j;
        c.glass.push(p);
      }
    c.gset = j0;
  }
  const shelf = (x, y, z, hx, hy, hz, m) => {
    const b = w.addBox(x, y, z, hx, hy, hz, m, { kind: K.CRATE, friction: 0.55, restitution: 0.02 });
    const e = ent({ t: 'shelf', b, st: ST.OK });
    w.I[b * NI + IO.OW] = e.id;
    return b;
  };
  shelf(L.shelf[0], 0.9, L.shelf[1], 0.45, 0.9, 0.2, LIFT.stand);
  {
    const [fx, fz] = L.food,
      b = w.addBox(fx, 0.36, fz, 0.42, 0.36, 0.3, 45, { kind: K.CACHE, friction: 0.7, restitution: 0 });
    ent({ t: 'cache', b, st: ST.OK, loot: 'food', n: 2 });
    shelf(fx, 0.925, fz, 0.9, 0.2, 0.45, LIFT.shelf);
  }
  // THE BRICK WALL (masonry.js): mortared, head high, asleep until something disturbs it. Two of the dead stand behind it (yard-layout.js).
  {
    // (version 136) all of it laid as coldsnap lays its masonry (stonewall.js): the free wall as a field wall of its stones, the shed, the kiosk and the
    // garage as rings of its stones resized to fit them. The layout's brick walls are read for where each goes; no brick is laid.
    const Ws = L.walls || [],
      Bs = [L.shed].concat(L.bldgs || []).filter(Boolean),
      own = new Set();
    for (const Bo of Bs) for (let i = 0; i < 5; i++) own.add(Bo.w0 + i);
    Ws.forEach((q, i) => {
      if (!own.has(i)) stoneFree(g, ent, q);
    });
    for (const Bo of Bs) shedBuild(g, ent, Bo, Ws, stoneBldg(g, ent, Ws.slice(Bo.w0, Bo.w0 + 5), Bo.noRoof, Bo.ny));
  }
  stationPlace(g, ent); /* (version 104) the pumps and the canopy (station.js) */
  // CONTAINERS AND VEHICLES (version 65): solid bodies with real mass that stop sight, rounds and bodies, so some of the dead start out of his view.
  // A 20-foot steel container is 6.06 x 2.44 x 2.59 m and 2,200 kg empty; a car 4.5 x 1.8 x 1.45 m, 1,400 kg; a van 5.0 x 2.0 x 2.1 m, 2,000 kg (published sizes and typical weights). They rest on the ground by their weight and friction (the cars as if braked: 0.8, a guess); where they stand is my choice.
  for (const c of L.cov) {
    const yw = c.rot
      ? yawQ(1, 0)
      : undefined; /* turned a quarter: its length runs along z (the route map was marked when the layout was made) */
    if (c.t === 'cont') {
      const b = w.addBox(c.x, YC.cont.hy, c.z, YC.cont.hx, YC.cont.hy, YC.cont.hz, YC.cont.kg, {
        kind: K.CONT,
        friction: 0.6,
        restitution: 0,
        q: yw,
      });
      const e = ent({ t: 'cont', b, st: ST.OK, col: c.col });
      w.I[b * NI + IO.OW] = e.id;
    } else if (c.t === 'van') {
      const V = YC.van,
        b = w.addBox(c.x, V.hy, c.z, V.hx, V.hy, V.hz, V.kg, { kind: K.PLATE, friction: 0.8, restitution: 0, q: yw });
      const e = ent({ t: 'car', van: 1, b, st: ST.OK, col: c.col });
      w.I[b * NI + IO.OW] = e.id;
    } else {
      const V = YC.car,
        lo = w.addBox(c.x, V.hy, c.z, V.hx, V.hy, V.hz, V.kg * 0.8, {
          kind: K.PLATE,
          friction: 0.8,
          restitution: 0,
          q: yw,
        }),
        up = w.addBox(
          c.x - (c.rot ? 0 : 0.15),
          2 * V.hy + V.cy,
          c.z + (c.rot ? 0.15 : 0),
          V.cx,
          V.cy,
          V.hz * 0.9,
          V.kg * 0.2,
          { kind: K.PLATE, friction: 0.8, restitution: 0, q: yw },
        );
      const e = ent({ t: 'car', b: lo, st: ST.OK, col: c.col }),
        e2 = ent({ t: 'cartop', b: up, st: ST.OK, col: c.col });
      w.I[lo * NI + IO.OW] = e.id;
      w.I[up * NI + IO.OW] = e2.id;
      w.weld(lo, up, 1e7);
    }
  }
  placeItems(g, ent); // (version 176) what a place of the town lays beyond the station's (places.js)
  zsPlace(
    g,
    ent,
  ); /* (version 158) the dead given something to do, and what they use (zombie-scenes.js); (version 175) after the containers, one of which it paws at */
  yardExtras(g, ent, g.s.seed);
  rigsPlace(g, ent, g.s.seed); // what was left rigged in the yard (rigs.js), from its own seeded stream, after everything else
  hillPlace(g, ent); // the mound and its log pile (hills.js), where the layout put them
  jeepPlace(g, ent); // (version 103) the gate in the north wall and his jeep (jeep.js)
  stonePlace(g, ent); // (version 110) field walls of big stones for the jeep to push over (stonewall.js)
  hidePlace(g, ent, g.s.seed); // (version 109) places to hide and the carton he carries (hide.js)
}
