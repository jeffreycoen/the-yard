// game.js, part: the gas station's pumps and canopy (versions 104, 115). The parts are joined in the order src/sources.json lists and share one scope.
// THE PUMPS AND THE CANOPY (version 115: they can be knocked down). Where they stand is the layout's (yard-layout.js, L.sta). Each is a real body with its weight:
// a pump is bolted to the ground at its foot, each canopy post likewise, and the roof is bolted to the head of each post. A bolt is a lock that gives way when the
// push it must hold passes its strength, so a jeep driven into a pump, a post or a falling wall tears it loose, a charge or a grenade near enough throws it, and a
// roof that loses its posts comes down. Everything starts asleep and costs nothing until something disturbs it. The islands are drawn only (a kerb 12 cm high
// nobody trips on). A pump torn off its footing spills what petrol was standing in its hose and pipe; the tank under the ground is not reached. Every weight,
// strength and amount below is my number: a dispenser 280 kg; four M16 anchor bolts about 40 kN each in shear; a canopy post a 240 mm square steel tube, 4.4 m,
// about 160 kg; the roof a steel deck with its fascia, about 25 kg a square metre; each post's foot and head plate about 120 kN.
const PUMP = { hx: 0.35, hy: 0.9, hz: 0.22, post: 0.12, roofY: 0.15, kg: 280, bolt: 160e3, postKg: 160, roofKgm2: 25, postBolt: 120e3, roofBolt: 120e3, spill: 6, give: 0.003 };
function stationPlace(g, ent) {
  const w = g.w,
    T = g.M.lay && g.M.lay.sta;
  if (!T) return;
  const own = (b, e) => (w.I[b * NI + IO.OW] = e.id),
    gnd = wallGround(w),
    sleep = (b) => (w.I[b * NI + IO.FL] |= FL.F_SLEEP),
    opt = { kind: K.CRATE, friction: 0.6, restitution: 0.05, shun: ZGRP };
  for (const [x, z] of T.pumps) {
    const b = w.addBox(x, PUMP.hy, z, PUMP.hz, PUMP.hy, PUMP.hx, PUMP.kg, opt),
      e = ent({ t: 'pump', b, st: ST.OK, nm: 'Pump' });
    own(b, e);
    e.bolt = w.joint(gnd, b, x, 0, z, PUMP.bolt, undefined, 1);
    w.JF[e.bolt * C.JS + 8] = PUMP.kg * C.GRAV * DT; /* it starts out carrying its own weight */
    sleep(b);
  }
  const top = T.roof[4],
    rk = 4 * T.roof[2] * T.roof[3] * PUMP.roofKgm2;
  const roof = w.addBox(T.roof[0], top + PUMP.roofY, T.roof[1], T.roof[2], PUMP.roofY, T.roof[3], rk, opt),
    ce = ent({ t: 'canopy', b: roof, st: ST.OK, posts: [], roof, bolts: [] });
  own(roof, ce);
  sleep(roof);
  for (const [x, z] of T.posts) {
    const b = w.addBox(x, top / 2, z, PUMP.post, top / 2, PUMP.post, PUMP.postKg, opt);
    own(b, ce);
    ce.posts.push(b);
    sleep(b);
    const j0 = w.joint(gnd, b, x, 0, z, PUMP.postBolt, undefined, 1),
      j1 = w.joint(b, roof, x, top, z, PUMP.roofBolt, undefined, 0); /* a point lock: the four together hold the roof square; spin locks as well over-held it and the solver fought itself */
    w.JF[j0 * C.JS + 8] = (PUMP.postKg + rk / T.posts.length) * C.GRAV * DT;
    w.JF[j1 * C.JS + 8] = (rk / T.posts.length) * C.GRAV * DT;
    ce.bolts.push(j0, j1);
  }
}
// each step: a pump torn from its footing spills the petrol standing in its hose and pipe where it lies (vehicles.js pools: it spreads, and fire lights it)
function stationStep(g) {
  const s = g.s,
    w = g.w;
  for (const e of s.ents) {
    if (e.t !== 'pump' || e.spilt || e.bolt == null || w.JI[e.bolt * C.JNI + C.JALIVE]) continue;
    e.spilt = 1;
    if (!s.pools) s.pools = [];
    s.pools.push({ x: Math.round(px(g, e.b) * 100) / 100, z: Math.round(pz(g, e.b) * 100) / 100, L: PUMP.spill, fire: 0, of: e.id, t: 0 });
    radio(g, 'MOTH', 'A pump has been torn off its island. Petrol is running out of its hose.');
  }
}
// A BURST NEAR THEM. The wave passes in a millisecond or two, far quicker than a pump or the roof can move, so what it leaves is a push (the impulse) and the speed
// that gives the body. The bolts must then stop that body within the little they give before they fail (PUMP.give, my number: 3 mm). Where the body's energy
// from the push is more than the bolts' strength times that give, the bolts go before the push is given. The push itself is reckoned as grenBlast reckons it for
// every body (hits-noise-blasts.js), and given there. The solver alone would spread the push over a step and ask the bolts to hold a sixtieth of it, which lets a
// bolt stand a burst that would shear it. A static wall between shields it, as for the push.
function stationBlast(g, x, y, z, imp, far) {
  const s = g.s,
    w = g.w,
    F = w.F;
  for (const e of s.ents) {
    if (e.t !== 'pump' && e.t !== 'canopy') continue;
    const parts =
      e.t === 'pump'
        ? [[e.b, [e.bolt]]]
        : [[e.roof, e.bolts.filter((j, i) => i & 1)]].concat(e.posts.map((b, i) => [b, [e.bolts[2 * i]]]));
    for (const [b, js] of parts) {
      const live = js.filter((j) => w.JI[j * C.JNI + C.JALIVE]);
      if (!live.length) continue;
      const o = b * S,
        dx = F[o + O.PX] - x,
        dy = F[o + O.PY] - y,
        dz = F[o + O.PZ] - z,
        d = Math.hypot(dx, dy, dz) || 0.01;
      if (d > far) continue;
      const hb = w.raycastSolid(x, y + 0.05, z, dx / d, dy / d, dz / d, d, b);
      if (hb >= 0 && w.I[hb * NI + IO.FL] & FL.F_STATIC) continue;
      /* (a post is 4.4 m long: a charge at its foot is a few centimetres from the steel, not 2.2 m from its middle. The push is reckoned from the nearest point of
         the body, and what that gives beyond grenBlast's push from its middle is given here.) */
      const r = o + O.R0,
        lx = F[r] * -dx + F[r + 3] * -dy + F[r + 6] * -dz,
        ly = F[r + 1] * -dx + F[r + 4] * -dy + F[r + 7] * -dz,
        lz = F[r + 2] * -dx + F[r + 5] * -dy + F[r + 8] * -dz,
        cl = (v, h) => Math.max(-h, Math.min(h, v)),
        dn = Math.max(0.05, Math.hypot(lx - cl(lx, F[o + O.HX]), ly - cl(ly, F[o + O.HY]), lz - cl(lz, F[o + O.HZ]))),
        A = 4 * Math.max(F[o + O.HX] * F[o + O.HY], F[o + O.HY] * F[o + O.HZ], F[o + O.HX] * F[o + O.HZ]) * 0.6, // as grenBlast
        J = imp(dn) * A,
        m = 1 / F[o + 13], /* the body's inverse mass (core.js IM) */
        hold = live.length * (e.t === 'pump' ? PUMP.bolt : b === e.roof ? PUMP.roofBolt : PUMP.postBolt);
      if ((J * J) / (2 * m) > hold * PUMP.give) for (const j of live) w.cutJoint(j);
      const more = J - imp(d) * A;
      if (more > 0) {
        w.wakeIsland(b);
        w.applyImpulse(b, (dx / d) * more, (dy / d) * more, (dz / d) * more);
      }
    }
  }
}
// (version 115) a pump or a canopy post still standing within his reach (SHOVE.reach of its side): where the demolition charge goes, at its foot on his side
function stationNear(g) {
  const s = g.s,
    w = g.w,
    F = w.F,
    o = op(g);
  if (!o || !s.yard) return null;
  const x = px(g, o.b),
    z = pz(g, o.b);
  let best = null;
  for (const e of s.ents) {
    if (e.t !== 'pump' && e.t !== 'canopy' && e.t !== 'stone') continue; // (version 136) and at the foot of coldsnap's stone walls and buildings (stonewall.js)
    const bs = e.t === 'canopy' ? e.posts : [e.b];
    for (const b of bs) {
      const q = b * S;
      if (F[q + 1] < F[q + O.HY] * 0.8) continue; /* lying down: not standing */
      if (e.t === 'stone' && F[q + 1] > F[q + O.HY] + 0.1) continue; /* a stone: only one in the course on the ground */
      const dx = x - F[q],
        dz = z - F[q + 2],
        d = Math.hypot(dx, dz) || 0.01,
        r = Math.max(F[q + O.HX], F[q + O.HZ]);
      if (d - r > SHOVE.reach || (best && d >= best.d)) continue;
      const k = r + CHARGE.hz + 0.03;
      best = {
        d,
        eid: e.id,
        nm: e.t === 'pump' ? 'Pump' : e.t === 'stone' ? 'Stone wall' : 'Canopy post',
        at: [Math.round((F[q] + (dx / d) * k) * 100) / 100, Math.round((F[q + 2] + (dz / d) * k) * 100) / 100],
        yaw: Math.round(Math.atan2(dx, dz) * 1000) / 1000,
      };
    }
  }
  return best;
}
