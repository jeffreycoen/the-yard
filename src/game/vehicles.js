// game.js, part: what rounds, fragments and fire do to the car, the van and the containers. The parts are joined in the order src/sources.json lists and share one scope.
// (version 81) VEHICLE DAMAGE. Each round or fragment that strikes a vehicle leaves a hole where it struck, kept in the vehicle's own frame so it moves with it.
// A strike on a window with more energy than breaks the cabinet's glass (GLASS.joules) puts that window out; a strike on a tyre lets it down.
// A strike that goes through the panel into the fuel tank below the fuel's level lets fuel run out by its own head (Torricelli: speed = sqrt(2 g h) through
// the hole's area, 0.6 for a ragged hole). The fuel spreads as a film on the ground. A grenade's flash reaching the film or the leak lights it; a round does
// not (rounds seldom light petrol). A burning film burns away at petrol's pool rate, 0.055 kg per m2 per second, giving 44 MJ per kg, three tenths of it as
// radiant heat. Heat reaches a body as kW per m2: about 90 inside the flames, and by distance outside them, nothing through a wall or a vehicle. Burns add up
// as thermal dose, (kW/m2)^(4/3) x seconds, the measure burn tables use: about 2000 kills a person. A tank with fire under it fails after VEH.cook seconds
// and throws out what fuel it still holds as a fireball.
// SIMPLIFIED, said plainly: windows and tyres are not bodies of their own (the vehicle is one box, so a flat tyre does not make it sink); a strike's energy
// is the round's energy at the muzzle, not at the panel; the panel and tank wall are one threshold (VEH.pierce, my number); the film is one round patch
// 2 mm deep under the tank (my number), it does not run downhill; the flames' flash distance (VEH.flash), the time a tank lasts over fire (real tanks take
// minutes, VEH.cook is shortened), the fireball's size and the dose that destroys a zombie (VEH.zDose, twice a person's) are my numbers.
const VEH = {
  pierce: 60, // J to go through a body panel and the tank wall
  holes: 120, // holes kept per vehicle
  film: 0.002, // m: depth of spilled fuel on the ground
  rate: 0.055, // kg per m2 per second a petrol pool burns
  rho: 0.74, // kg per litre
  heat: 44e6, // J per kg
  rad: 0.3, // share of the heat given off as radiation
  flame: 90, // kW per m2 inside the flames
  flash: 2.0, // m: how far a grenade's flash lights fuel
  opDose: 2000, // thermal dose that kills a person
  zDose: 4000, // thermal dose that destroys one of the dead
  cook: 20, // s of fire under a tank before it fails
  noise: 20, // m a fuel fire is heard
  // where the tank sits in the vehicle's own frame (x forward, y up, z across), and what it holds
  tank: {
    car: { x0: -1.9, x1: -1.1, y0: -0.25, y1: 0.0, L: 50 }, // its floor 20 cm off the ground, 25 cm deep
    van: { x0: -2.1, x1: -1.2, y0: -0.8, y1: -0.5, L: 70 }, // its floor 25 cm off the ground, 30 cm deep
  },
};
const VEHT = { car: 1, cartop: 1, cont: 1 };
function vehKind(e) {
  return e.t === 'cont' ? 'cont' : e.t === 'cartop' ? 'top' : e.van ? 'van' : 'car';
}
// a world point in a body's own frame
function vehLocal(w, b, x, y, z) {
  const o = b * S,
    F = w.F,
    qw = F[o + 3],
    qx = -F[o + 4],
    qy = -F[o + 5],
    qz = -F[o + 6],
    vx = x - F[o],
    vy = y - F[o + 1],
    vz = z - F[o + 2];
  // v' = v + 2 q x (q x v + w v), with the inverse rotation
  const tx = 2 * (qy * vz - qz * vy),
    ty = 2 * (qz * vx - qx * vz),
    tz = 2 * (qx * vy - qy * vx);
  return [vx + qw * tx + (qy * tz - qz * ty), vy + qw * ty + (qz * tx - qx * tz), vz + qw * tz + (qx * ty - qy * tx)];
}
function vehWorld(w, b, lx, ly, lz) {
  const o = b * S,
    F = w.F,
    qw = F[o + 3],
    qx = F[o + 4],
    qy = F[o + 5],
    qz = F[o + 6];
  const tx = 2 * (qy * lz - qz * ly),
    ty = 2 * (qz * lx - qx * lz),
    tz = 2 * (qx * ly - qy * lx);
  return [
    F[o] + lx + qw * tx + (qy * tz - qz * ty),
    F[o + 1] + ly + qw * ty + (qz * tx - qx * tz),
    F[o + 2] + lz + qw * tz + (qx * ty - qy * tx),
  ];
}
function vehFuel(g, e) {
  // what its tank holds: drawn once from the seed and the vehicle, three tenths to eight tenths full
  if (e.fuel == null) {
    const T = VEH.tank[vehKind(e)];
    e.fuel = T ? Math.round(T.L * (0.3 + 0.5 * new RNG((g.s.seed ^ (e.id * 2654435761)) >>> 0).f()) * 10) / 10 : 0;
  }
  return e.fuel;
}
// a round or fragment has struck a vehicle at this point
function vehHit(g, e, b, pe, x, y, z) {
  if (pe.vh === e.id) return; // one hole a round, however it rattles after
  pe.vh = e.id;
  const s = g.s,
    w = g.w,
    R = RND[pe.wid],
    v = pe.vr || R.v,
    J = 0.5 * R.m * v * v,
    o = b * S,
    hx = w.F[o + O.HX],
    hy = w.F[o + O.HY],
    hz = w.F[o + O.HZ],
    p = vehLocal(w, b, x, y, z),
    r3 = (q) => Math.round(q * 1000) / 1000,
    kind = vehKind(e);
  // onto the face it struck: the face it is nearest
  const dx = hx - Math.abs(p[0]),
    dy = hy - Math.abs(p[1]),
    dz = hz - Math.abs(p[2]),
    face = dx <= dy && dx <= dz ? 0 : dz <= dy ? 2 : 1;
  if (!e.holes) e.holes = [];
  if (e.holes.length < VEH.holes) e.holes.push([r3(p[0]), r3(p[1]), r3(p[2]), face]);
  if (kind === 'cont') return;
  // windows: the car's cabin is glass on all four sides; the van has a windscreen and two front side windows
  if (J > GLASS.joules && face !== 1) {
    let pane = -1;
    if (kind === 'top') pane = face === 2 ? (p[2] > 0 ? 0 : 1) : p[0] > 0 ? 2 : 3;
    else if (kind === 'van' && p[1] > hy * 0.15 && p[1] < hy * 0.75) {
      if (face === 0 && p[0] > 0) pane = 2;
      else if (face === 2 && p[0] > hx - 1.15 && p[0] < hx - 0.25) pane = p[2] > 0 ? 0 : 1;
    }
    if (pane >= 0 && !((e.gout | 0) & (1 << pane))) {
      e.gout = (e.gout | 0) | (1 << pane);
      noise(g, x, z, GLASS.noise, 'glass');
      fxPush(g, { k: 'glass', p: [x, y, z] });
    }
  }
  if (kind === 'top') return;
  // tyres: the four wheels at its corners, struck from the side or the end
  {
    const wr = e.van ? 0.36 : 0.32,
      wx = hx - (e.van ? 0.85 : 0.75);
    if (face !== 1 && p[1] < -hy + 2 * wr && Math.abs(Math.abs(p[0]) - wx) < wr + (face === 0 ? 0.5 : 0) && Math.abs(p[2]) > hz - 0.35) {
      const bit = 1 << ((p[0] > 0 ? 0 : 2) + (p[2] > 0 ? 0 : 1));
      if (!((e.flat | 0) & bit)) {
        e.flat = (e.flat | 0) | bit;
        radio(g, 'MOTH', 'A tyre on the ' + (e.van ? 'van' : 'car') + ' is holed and going down.');
      }
    }
  }
  // the tank: through the panel beside or behind it, with energy enough to go through panel and tank wall
  const T = VEH.tank[kind];
  if (T && J > VEH.pierce && face !== 1 && p[0] > T.x0 - 0.05 && p[0] < T.x1 + 0.05 && p[1] > T.y0 && p[1] < T.y1) {
    if (face === 0 && p[0] > 0) return; // struck on the nose: the tank is at the back
    vehFuel(g, e);
    if (!e.tankH) e.tankH = [];
    if (e.tankH.length < 12) {
      e.tankH.push([r3(p[1]), R.d]);
      if (e.tankH.length === 1 && e.fuel > 0)
        radio(g, 'MOTH', 'The ' + (e.van ? 'van' : 'car') + "'s tank is holed. Fuel is running out under it.");
    }
  }
}
function vehPool(g, e) {
  const s = g.s;
  if (!s.pools) s.pools = [];
  let P = s.pools.find((q) => q.of === e.id && q.L > 0);
  if (!P) {
    const T = VEH.tank[vehKind(e)],
      c = vehWorld(g.w, e.b, (T.x0 + T.x1) / 2, 0, 0);
    P = { x: Math.round(c[0] * 100) / 100, z: Math.round(c[2] * 100) / 100, L: 0, fire: 0, of: e.id, t: 0 };
    s.pools.push(P);
  }
  return P;
}
function poolR(P) {
  return Math.sqrt((P.L * 0.001) / VEH.film / Math.PI);
}
function vehLight(g, P, why) {
  if (P.fire || P.L < 0.05) return;
  P.fire = 1;
  P.t = 0;
  noise(g, P.x, P.z, VEH.noise, 'fire');
  radio(g, 'MOTH', 'The fuel is alight' + (why ? ' (' + why + ')' : '') + '.');
}
// a grenade has gone off here: its flash lights any fuel it reaches
function vehFlash(g, x, z) {
  for (const P of g.s.pools || []) if (Math.hypot(P.x - x, P.z - z) < poolR(P) + VEH.flash) vehLight(g, P, 'the blast lit it');
}
// heat from a fire onto one body this tenth of a second: kW per m2
function vehHeat(g, P, r, Q, bx, by, bz) {
  const d = Math.hypot(bx - P.x, bz - P.z);
  if (d < r) return VEH.flame;
  const q = Math.min(VEH.flame, (VEH.rad * Q) / (4 * Math.PI * d * d) / 1000);
  if (q < 1) return 0;
  // the flames stand round and over the vehicle the fuel came from: the line is taken from 1.2 m up at the fire's middle, that vehicle itself not counted
  const ve = g.s.ents[P.of],
    top = ve && g.s.ents[ve.id + 1] && g.s.ents[ve.id + 1].t === 'cartop' ? g.s.ents[ve.id + 1].b : ve ? ve.b : -1,
    l = Math.hypot(bx - P.x, by - 1.2, bz - P.z) || 0.01,
    hb = g.w.raycastSolid(P.x, 1.2, P.z, (bx - P.x) / l, (by - 1.2) / l, (bz - P.z) / l, l, top);
  if (hb >= 0) {
    const he = entOfBody(g, hb);
    if (g.w.I[hb * NI + IO.FL] & FL.F_STATIC || (he && VEHT[he.t] && he.id !== P.of)) return 0; // a wall or another vehicle between: its shadow
  }
  return q;
}
function vehStep(g) {
  const s = g.s,
    w = g.w;
  // fuel out of holed tanks
  for (const e of s.ents) {
    if (!e.tankH || !(e.fuel > 0)) continue;
    const T = VEH.tank[vehKind(e)],
      lvl = T.y0 + (e.fuel / T.L) * (T.y1 - T.y0);
    let out = 0;
    for (const h of e.tankH) {
      const head = lvl - h[0];
      if (head > 0) out += 0.6 * Math.PI * (h[1] / 2) * (h[1] / 2) * Math.sqrt(2 * C.GRAV * head) * 1000 * DT;
    }
    if (out > 0) {
      out = Math.min(out, e.fuel);
      e.fuel -= out;
      const P = vehPool(g, e);
      P.L += out;
      if (!P.fire) for (const Q2 of s.pools) if (Q2 !== P && Q2.fire && Math.hypot(Q2.x - P.x, Q2.z - P.z) < poolR(Q2) + poolR(P)) vehLight(g, P, 'fire reached it');
    }
  }
  if (!s.pools) return;
  const tenth = s.steps % 6 === 0;
  for (const P of s.pools) {
    if (!P.fire || P.L <= 0) continue;
    P.t += DT;
    const r = poolR(P),
      area = Math.PI * r * r,
      kgs = VEH.rate * area; // kg burning each second
    P.L = Math.max(0, P.L - (kgs / VEH.rho) * DT);
    if (s.steps % 120 === 0) noise(g, P.x, P.z, VEH.noise, 'fire');
    // the tank above the fire
    const ve = s.ents[P.of];
    if (ve && ve.fuel > 0) {
      ve.cook = (ve.cook || 0) + DT;
      if (ve.cook >= VEH.cook) vehBurst(g, ve, P);
    }
    if (P.L <= 0.01) {
      P.L = 0;
      P.fire = 0;
      if (ve && !(ve.fuel > 0)) ve.burnt = 1;
      continue;
    }
    if (!tenth) continue;
    const Q = kgs * VEH.heat;
    // him
    const o = op(g);
    if (o && alive(o)) {
      const q = vehHeat(g, P, r, Q, px(g, o.b), 1.0, pz(g, o.b));
      if (q > 0) vehBurnOp(g, o, Math.pow(q, 4 / 3) * 0.1, Math.hypot(px(g, o.b) - P.x, pz(g, o.b) - P.z) < r);
    }
    // the dead
    for (const z of zEnts(g)) {
      if (z.st === ST.DOWN) continue;
      const m = zOf(g, z);
      if (!m) continue;
      const q = vehHeat(g, P, r, Q, m.hull.pos.x * MS, m.hull.pos.y * MS, m.hull.pos.z * MS);
      if (q > 0) vehBurnZ(g, z, m, Math.pow(q, 4 / 3) * 0.1);
    }
  }
}
function vehBurnOp(g, o, dose, inFlames) {
  o.burnD = (o.burnD || 0) + dose;
  // a tenth of what kills him each time: ten points off the part the heat is on
  while (o.burnD >= VEH.opDose / 10 && alive(o)) {
    o.burnD -= VEH.opDose / 10;
    if (!o.ph) {
      hurtOp(g, o, 1, 'fire');
      continue;
    }
    if (inFlames) opWound(g, o, g.s.steps & 1 ? 'Lleg' : 'Rleg', 10, 0, 'burn'); // standing in it: his legs as well
    if (alive(o)) opWound(g, o, 'torso', 10, 0, 'burn');
  }
}
function vehBurnZ(g, e, m, dose) {
  e.burnD = (e.burnD || 0) + dose;
  if (e.burnD >= VEH.zDose && e.st !== ST.DOWN) {
    e.st = ST.DOWN;
    e.act = null;
    e.plan = null;
    e.cause = 'wounds';
    radio(g, 'MOTH', 'The fire has finished one of them.');
    zAfter(g, e, m, zCr(m));
  }
}
// the tank fails over the fire: what fuel it still holds comes out at once as a fireball
function vehBurst(g, e, P) {
  const s = g.s,
    w = g.w,
    kg = e.fuel * VEH.rho,
    Rb = 1.5 + 0.6 * Math.cbrt(kg); // m: the fireball's reach (my number)
  P.L += e.fuel * 0.5; // half burns in the ball, half falls back onto the fire
  e.fuel = 0;
  e.burnt = 1;
  if (!s.fx) s.fx = [];
  if (s.fx.length < 16) s.fx.push([P.x, P.z, Math.round(Rb * 10) / 10]);
  s.blasts = (s.blasts || 0) + 1;
  noise(g, P.x, P.z, 45, 'blast');
  radio(g, 'MOTH', 'The ' + (e.van ? 'van' : 'car') + "'s tank has gone up.");
  const dose = (d) => 3000 * Math.max(0, 1 - d / Rb); // through the ball in about a second at well over 100 kW per m2
  const o = op(g);
  if (o && alive(o)) {
    const d = Math.hypot(px(g, o.b) - P.x, pz(g, o.b) - P.z);
    if (d < Rb && vehHeat(g, P, 0, 1e12, px(g, o.b), 1.0, pz(g, o.b)) > 0) vehBurnOp(g, o, dose(d), d < Rb * 0.5);
  }
  for (const z of zEnts(g)) {
    const m = zOf(g, z);
    if (!m || z.st === ST.DOWN) continue;
    const d = Math.hypot(m.hull.pos.x * MS - P.x, m.hull.pos.z * MS - P.z);
    if (d < Rb && vehHeat(g, P, 0, 1e12, m.hull.pos.x * MS, m.hull.pos.y * MS, m.hull.pos.z * MS) > 0) vehBurnZ(g, z, m, dose(d));
  }
  // its push: a fuel fireball is a fast burn, not a detonation: a tenth of the grenade's impulse at the same distance
  for (let b = 0; b < w.n; b++) {
    const fl = w.I[b * NI + IO.FL];
    if (!(fl & FL.F_ACTIVE) || fl & FL.F_STATIC || w.I[b * NI + IO.KD] === K.SHOT) continue;
    const ob = b * S,
      dx = w.F[ob] - P.x,
      dy = w.F[ob + 1] - 0.4,
      dz = w.F[ob + 2] - P.z,
      d = Math.hypot(dx, dy, dz) || 0.01;
    if (d > Rb) continue;
    const A = 4 * Math.max(w.F[ob + O.HX] * w.F[ob + O.HY], w.F[ob + O.HY] * w.F[ob + O.HZ], w.F[ob + O.HX] * w.F[ob + O.HZ]) * 0.6,
      J = 0.1 * GREN.i1 * Math.pow(Math.max(0.3, d), -GREN.fall) * A;
    w.wakeIsland(b);
    w.applyImpulse(b, (dx / d) * J, (dy / d) * J, (dz / d) * J);
  }
}
