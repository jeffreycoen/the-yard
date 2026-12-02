// game.js, part: the jeep he came in, its wheels, engine, fuel and trunk, the north gate and the first mission. The parts are joined in the order src/sources.json lists and share one scope.
// =============================== THE JEEP =================================
// Taken from coldsnap's jeep (its Willys: 1,100 kg, the hull 1.7 x 0.6 x 3.2 m, the hood, windscreen and seat as coldsnap draws them). Coldsnap drives its
// jeep by setting the hull's speed and turn straight; here nothing is set by rule. The hull is one solid box and each wheel is a solid ball on its own axle
// (a hinge). The engine turns the wheels through the hinges' motors, up to the torque the engine and gears give and never more than its power, and the
// wheels move the jeep only through their grip on the ground. The front wheels are steered by turning their axles. Brakes are the same motors held at
// standstill with the brakes' torque. Whatever the jeep meets, it meets as one body meets another: in the zombies' own world for their parts, both ways,
// with its real weight (rigs.js, rigTouch, works out what each meeting did to them, as for a falling load).
// Fuel: the engine burns petrol at idle and in proportion to the work it does. He starts with almost none. Petrol he finds is poured into the tank.
// THE FIRST MISSION: put enough petrol in the tank for the run home and drive out through the gate in the north wall.
// WHAT I LEFT SIMPLE, all my choice: no springs (coldsnap's jeep has them; here the axles are fixed to the hull and only the tyres' contact gives); a wheel is a
// ball, so it is wider than a tyre and sticks out from the body; the hood, windscreen and seat are drawn only, the box is what is hit; the coldsnap jeep's
// mounted gun is left off; all four wheels are always driven; one gear whose torque is first gear's, capped by the engine's power; rounds do not hole it.
// Sizes and weights are the Willys MB's published ones (track 1.25 m, wheelbase 2.03 m, 60 hp, 142 N m, first gear 2.665, axle 4.88, a 57 litre tank).
// Fuel use (1.2 litres an hour at idle, 22% of petrol's energy reaching the wheels), the speeds, the steering limits, the brakes, the start fuel and the
// petrol needed to get home are my numbers.
const JEEP = {
  kg: 1100,
  hull: { hx: 0.85, hy: 0.3, hz: 1.6, y: 0.78 }, // the box, its middle this high off the ground
  wheel: { r: 0.36, kg: 30, x: 0.62, z: 1.015, mu: 0.9 },
  screen: { hx: 0.75, hy: 0.28, hz: 0.03, y: 0.58, z: 0.5, kg: 15 }, // the windscreen and its frame: drawn tilted, solid upright
  grp: 860, // its own group: the hull and wheels never meet each other; the dead's parts (group 851) meet it in their own world only
  T1: 142 * 2.665 * 4.88 * 0.85, // N m at the wheels, all four together: the engine's torque through first gear and the axle, 85% of it arriving
  P: 44700 * 0.85, // W at the wheels: 60 hp, 85% of it arriving
  vmax: 12, // m/s the driver goes at, stick full forward
  vrev: 3, // m/s backing
  brake: 900, // N m on each wheel braking
  park: 2500, // N m on each back wheel, the hand brake, when no one is in it
  roll: 12, // N m on each wheel coasting: what bearings and tyres take
  steer: 0.45, // rad: the front wheels' full lock (the Willys turns in about 5.3 m)
  steerRate: 1.6, // rad/s: how fast the driver turns the wheel
  aLat: 6, // m/s/s: the sideways pull the driver steers no harder than
  tankL: 57,
  fuel0: 0.04, // (version 121) litres in the tank when he finds it: a few swallows, the needle on E, enough for half a minute's driving
  need: 8, // litres to get home: the mission
  idle: 1.2 / 3600, // litres a second at idle
  eff: 0.22,
  JL: 34.2e6, // J in a litre of petrol
  noise: [14, 26], // m it is heard: idling, and working hard
  seat: [0.36, 0.62, -0.42], // where he sits, the hull's own frame (x to its left)
  hold: 6000, // N: what he can hold on against in his seat (feet, hands on the wheel), on average over holdN steps, before a crash throws him out
  holdN: 6,
  // (version 126) THE SEATBELT: a lap and shoulder belt, buckled when he sits down and undone when he gets out. It holds him to the seat as a spring holds:
  // the webbing stretches, so a crash stops him over a hand's breadth instead of all at once, and what it pulls with is what it pulls on the jeep, back the
  // other way. Its strength is the US seat belt standard's (FMVSS 209) for a belt's loop, 22,240 N, for each of its two parts, the lap and the shoulder, which
  // share the pull, so it tears past 44,480 N (the figure from memory, not from a source checked here; it is the least a belt must hold). Its stiffness is my number from the same standard's stretch limits (the lap webbing may stretch a fifth
  // and the shoulder webbing three tenths of its length at 11,120 N; with 1.2 m and 1.5 m of webbing, the two together come to about 60,000 N a metre).
  // How fast it buckles and undoes, how much the webbing damps (a fifth of critical), and what the load does to his chest are my numbers: under 20 g it
  // does nothing; past that each crash bruises his chest, 50 at 60 g (the 3 ms chest limit of the US crash standard FMVSS 208, from memory) and 100 at 100 g.
  belt: 44480,
  beltK: 60000,
  beltZ: 0.2,
  buckle: 1.5, // s to buckle up once he sits down
  unbuckle: 1.0, // s to undo it before he can get out
  chestG: [20, 60, 50], // g where it starts to hurt; g that does chestG[2] to his chest
  getIn: 1.0, // m from its side he must be
  outV: 2.0, // m/s: he gets out only when it is going slower than this
  pour: 2, // s to pour a litre
};
// (version 121) THE TANK: a flat box under the seat, its floor 0.8 m long and 0.6 m across (57 litres stand 11.9 cm deep in it). The fuel is drawn from a
// small well let into the middle of the floor, which holds 0.02 litres; the petrol on the floor runs into the well (0.02 litres a second) wherever the floor
// round its mouth is wet. The petrol's surface lies square to what the jeep's weight and its speeding up, slowing and turning add up to, so with a quarter of
// a litre (half a millimetre over the floor) it runs to one end the moment the jeep moves off, brakes or turns, and leaves the well's mouth dry: the engine
// then runs on what is in the well, falters as that goes, and dies. A dead engine is cranked (0.8 s) while he holds the move stick, and catches only when
// there is petrol in the well. The surface follows the jeep's motion a little late, as fuel sloshing in a tank does (0.3 s): a stand-in for the slosh
// itself, which is not simulated. All these sizes, rates and times are my numbers.
const JTANK = { L: 0.8, W: 0.6, at: 0, well: 0.02, fill: 0.02, low: 0.006, crank: 0.8, lag: 0.3 };
// how deep the petrol on the floor stands at the well's mouth (m; less than nothing when it is dry there), with the floor tipped to the weight and
// speeding-up ge (m/s/s, in the jeep's own frame: x across, y up, z forward)
function jeepPickup(floorL, ge) {
  const V = Math.max(0, floorL) / 1000,
    T = JTANK,
    gy = Math.max(0.5, -ge[1]),
    sx = ge[0] / gy, // the surface rises this much a metre toward the side its weight is thrown to
    sz = ge[2] / gy,
    nx = 8,
    nz = 10,
    dA = (T.W / nx) * (T.L / nz),
    vol = (c) => {
      let v = 0;
      for (let i = 0; i < nx; i++)
        for (let k = 0; k < nz; k++) {
          const h = c + sx * ((i + 0.5) * (T.W / nx) - T.W / 2) + sz * ((k + 0.5) * (T.L / nz) - T.L / 2);
          if (h > 0) v += h * dA;
        }
      return v;
    };
  if (V <= 0) return -1;
  let lo = -2,
    hi = 2;
  for (let n = 0; n < 30; n++) {
    const m = (lo + hi) / 2;
    if (vol(m) > V) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2 + sz * T.at;
}
const JEEPN = 'Jeep';
function jeepOf(g) {
  const s = g.s;
  return s.jeep != null ? s.ents[s.jeep] : null;
}
// the gate in the north wall, then the jeep near where he starts, pointing into the yard
function jeepPlace(g, ent) {
  const s = g.s,
    w = g.w,
    F = w.F,
    I = w.I,
    M = g.M,
    R = YARD / 2,
    rk = new RNG((s.seed ^ 0x1eeb) >>> 0),
    H = JEEP.hull,
    Wd = JEEP.wheel;
  const clear = (x0, z0, x1, z1) => {
    if (hillIn(M, (x0 + x1) / 2, (z0 + z1) / 2, Math.max(x1 - x0, z1 - z0) / 2 + 0.5)) return false;
    for (let i = 0; i < w.n; i++) {
      const fl = I[i * NI + IO.FL];
      if (!(fl & FL.F_ACTIVE) || isGnd(I[i * NI + IO.KD])) continue;
      const k = i * 6,
        A = w.AB;
      if (A[k] < x1 && A[k + 3] > x0 && A[k + 2] < z1 && A[k + 5] > z0 && A[k + 4] > 0.05) return false;
    }
    for (const q of M.lay.z) if (q[0] > x0 - 1 && q[0] < x1 + 1 && q[1] > z0 - 1 && q[1] < z1 + 1) return false;
    return true;
  };
  // THE GATE: a 4 m gap in the north wall, where the ground inside it is clear enough to drive up to it
  let gx = null;
  if (M.lay.exit) {
    // the map's own way out (the road's gap in the north wall), when the layout has one: no gate of my own
    M.gate = [M.lay.exit[0], M.lay.exit[1], 3];
    gx = 'map';
  }
  for (let k = 0; k < 60 && gx == null; k++) {
    const x = Math.round(rk.range(-R + 4, R - 4));
    if (clear(x - 2.4, R - 8, x + 2.4, R - 0.6)) gx = x;
  }
  if (gx == null) gx = 0;
  if (gx !== 'map') {
    for (let i = 0; i < w.n; i++) {
      const o = i * S;
      if (I[i * NI + IO.KD] === K.WALL && Math.abs(F[o + O.PZ] - (R + 0.25)) < 0.01 && Math.abs(F[o + O.PX]) < 0.01) {
        w.remove(i);
        break;
      }
    }
    M.statics = M.statics.filter(
      (q) => !(q[5] === K.WALL && Math.abs(q[1] - (R + 0.25)) < 0.01 && Math.abs(q[0]) < 0.01),
    );
    const half = 2,
      seg = (a, b) => {
        w.addBox((a + b) / 2, 1.1, R + 0.25, (b - a) / 2, 1.1, 0.25, 0, { kind: K.WALL, friction: 0.6 });
        M.statics.push([(a + b) / 2, R + 0.25, (b - a) / 2, 0.25, 1.1, K.WALL]);
      };
    seg(-R - 0.5, gx - half);
    seg(gx + half, R + 0.5);
    M.gate = [gx, R, half];
  }
  if (M.noJeep) return; /* (version 187) a place of the whole town that is not his home: the one jeep is at home (sectors.js) */
  // THE JEEP: a few metres from where he starts, clear ground under it, facing north into the yard
  const S0 = M.start;
  const LJ = G._jeepAt || M.lay.jeep; // G._jeepAt [x, z, yaw]: for testing, a jeep put where the test wants it
  let at = LJ ? [LJ[0], LJ[1]] : null;
  const yaw = LJ ? LJ[2] || 0 : G._jeepYaw || 0, // G._jeepYaw: for testing a turned jeep
    cy = Math.cos(yaw),
    sy = Math.sin(yaw);
  for (let k = 0; k < 200 && !at; k++) {
    const x = Math.round((S0[0] + rk.range(-7, 7)) * 100) / 100,
      z = Math.round((S0[1] + rk.range(0.5, 6)) * 100) / 100;
    if (Math.hypot(x - S0[0], z - S0[1]) < 2.8 || Math.abs(x) > R - 1.6 || Math.abs(z) > R - 2.2) continue;
    if (clear(x - 1.4, z - 2.2, x + 1.4, z + 2.2)) at = [x, z];
  }
  if (!at) at = [S0[0] + 3.5, S0[1] + 2];
  const yq = yawQ(sy, cy),
    hull = w.addBox(at[0], H.y, at[1], H.hx, H.hy, H.hz, JEEP.kg - 4 * Wd.kg - JEEP.screen.kg, {
      kind: K.PLATE,
      group: JEEP.grp,
      friction: 0.5,
      restitution: 0.05,
      q: yq,
      angDamp: 0.05,
      linDamp: 0.01,
    });
  const e = ent({
    t: 'jeep',
    b: hull,
    st: ST.OK,
    lk: 'jeep',
    nm: 'Jeep trunk',
    col: [0.29, 0.365, 0.227],
    fuel: JEEP.fuel0,
    wh: [],
    hg: [],
    steer: 0,
    on: 0,
    rev: 0,
  });
  w.I[hull * NI + IO.OW] = e.id;
  // the windscreen in its frame, welded to the hull: it is what stands between him and what goes over the hood
  {
    const Sc = JEEP.screen,
      sb = w.addBox(at[0] + Sc.z * sy, H.y + Sc.y, at[1] + Sc.z * cy, Sc.hx, Sc.hy, Sc.hz, Sc.kg, {
        kind: K.PLATE,
        group: JEEP.grp,
        friction: 0.4,
        restitution: 0.05,
        q: yq,
      });
    w.I[sb * NI + IO.OW] = e.id;
    w.weld(hull, sb, 1e6);
    e.scr = sb;
  }
  // the wheels: front left, front right, back left, back right. Each ball's own z is its axle (so it is drawn as a tyre)
  const wq = yawQ(cy, -sy); // the ball's z along the hull's x
  for (const [sx, sz] of [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ]) {
    const x = at[0] + sx * Wd.x * cy + sz * Wd.z * sy,
      z = at[1] - sx * Wd.x * sy + sz * Wd.z * cy,
      b = w.addSphere(x, Wd.r, z, Wd.r, Wd.kg, {
        kind: K.PLATE,
        group: JEEP.grp,
        friction: Wd.mu,
        restitution: 0.05,
        q: wq,
        angDamp: 0.02,
        linDamp: 0.01,
      });
    w.I[b * NI + IO.OW] = e.id;
    const h = w.hinge(hull, b, x, Wd.r, z, cy, 0, -sy, { breakF: 2e5 });
    w.hingeDrive(h, 0, sz < 0 ? JEEP.park : JEEP.roll);
    if (sz > 0) w.hingeAxisA(h, 1, 0, 0, 0, 1, 0); // a steered axle: square to the upright, so it can be turned about it
    e.wh.push(b);
    e.hg.push(h);
  }
  // what is in its trunk: the things the car and the van used to hold, no petrol
  e.items = [];
  lootFill(e, 'trunk', rk);
  s.jeep = e.id;
}
function jeepBrief(g) {
  radio(
    g,
    'MOTH',
    'Your jeep is almost out of petrol. You need ' +
      JEEP.need +
      ' litres to get home. Find petrol in the yard, pour it into the tank, and drive out through the gate in the north wall.',
  );
}
// (version 128) THE DRIVE IN: each game opens with the jeep coming up the road from the south end, Rook at the wheel, on the last of its petrol. The page
// sends ['A'] once, before any time has passed. The jeep is moved, as it stands, onto the road outside the south gap, facing north, and he is put in the
// driver's seat as GET IN puts him. Until the engine has died and the jeep stands still, the driver is not the player: he holds the road's middle at
// part throttle (ARRIVE.mag of the stick) on ARRIVE.fuel litres, and when the engine dies he lets it roll and brakes only once it is slow. The engine, the tank and the wheels
// are the real ones: where it stops is wherever its petrol runs out. The player's sticks and buttons do nothing meanwhile. The engine makes no noise the
// dead hear while it drives in: heard, it set nearly every one of them hunting him before he had his hands on anything. Every number here is my choice.
const ARRIVE = { z: 3.5, fuel: 0.003, stop: 4, mag: 0.5, look: 8, coast: 0.6, brake: 0.25, cap: 60 * 40 };
function applyArrive(g) {
  const s = g.s,
    e = jeepOf(g),
    o = op(g),
    M = g.M,
    w = g.w,
    F = w.F;
  if (!s.yard || !e || !o || !alive(o) || s.drive || s.arrive || s.arrived || !M.road || (s.steps | 0) > 0 || G._jeepAt) return false; // a test that puts the jeep (G._jeepAt) has no drive-in
  const x = M.road.x + ROAD.jeep[0],
    z = -HH + ARRIVE.z,
    h = e.b * S,
    dx = x - F[h + O.PX],
    dz = z - F[h + O.PZ];
  for (const b of [e.b, e.scr].concat(e.wh)) {
    const ob = b * S;
    w.setPos(b, F[ob + O.PX] + dx, F[ob + O.PY], F[ob + O.PZ] + dz);
    w.setVel(b, 0, 0, 0);
    F[ob + O.WX] = F[ob + O.WY] = F[ob + O.WZ] = 0;
    w.wake(b);
  }
  // beside the driver's door, then in, as GET IN puts him
  const q = vehWorld(w, e.b, JEEP.hull.hx + 0.45, 0, JEEP.seat[2]),
    ob = o.b * S,
    mx = q[0] - F[ob + O.PX],
    mz = q[2] - F[ob + O.PZ];
  w.setPos(o.b, q[0], F[ob + O.PY], q[2]);
  if (o.gun) {
    const gb = o.gun.b * S;
    w.setPos(o.gun.b, F[gb + O.PX] + mx, F[gb + O.PY], F[gb + O.PZ] + mz);
  }
  if (o.stance) return false;
  jeepSeatNow(g, e); // (version 146) he starts in the seat: no climb in before the game begins
  o.sitK = 1;
  // (version 176) in the town he arrives with the petrol he left with, and switches off a few metres inside; only a mission that says the jeep is
  // nearly dry (s.dry) brings him in on the last of it, as the first mission always did
  const keep = !!(s.town && !(s.mission && missionOf(g).twist.indexOf('dry') >= 0));
  if (!keep) e.fuel = ARRIVE.fuel; // the last of it: enough to come up the road and in through the gap at a crawl, the engine starved and faltering
  e.well = null;
  s.arrive = { t0: s.steps | 0, x, die: 0, still: 0, stop: keep ? -YARD / 2 + ARRIVE.stop : null };
  return true;
}
// the driver's stick while he drives in: up the road's middle; after the engine dies, nothing (so it does not crank) and the wheels left to roll
function arriveStick(g, e, v) {
  const s = g.s,
    A = s.arrive,
    F = g.w.F,
    h = e.b * S;
  if (!A.die && A.stop != null && F[h + O.PZ] > A.stop) {
    e.on = 0; /* (version 176) far enough in: he switches off and lets it roll to a stop */
    e.crank = 0;
    A.die = s.steps | 0;
  }
  if (!A.die && !e.on && !(e.crank > 0) && (s.steps | 0) - A.t0 > 30) A.die = s.steps | 0;
  if (A.die) return null;
  const dx = A.x - F[h + O.PX],
    l = Math.hypot(dx, ARRIVE.look);
  return [(dx / l) * ARRIVE.mag, (ARRIVE.look / l) * ARRIVE.mag];
}
// after each step: it has come to rest with the engine dead (or the time has run out), and the player takes over
function arriveAfter(g, e, v) {
  const s = g.s,
    A = s.arrive;
  A.still = A.die && Math.abs(v) < 0.05 ? A.still + 1 : 0;
  if (A.still > 20 || (s.steps | 0) - A.t0 > ARRIVE.cap) {
    s.arrive = null;
    s.arrived = 1;
  }
}
function jeepFwd(g, e) {
  const F = g.w.F,
    r = e.b * S + O.R0;
  g.w.inertia(e.b);
  return [F[r + 2], F[r + 5], F[r + 8], F[r], F[r + 3], F[r + 6]]; // forward (its z) and left (its x), in the world
}
function jeepSpeed(g, e) {
  const F = g.w.F,
    o = e.b * S,
    f = jeepFwd(g, e);
  return F[o + O.VX] * f[0] + F[o + O.VY] * f[1] + F[o + O.VZ] * f[2];
}
// how each of its bodies is moving into this step, for rigTouch (what it does to the dead it meets)
function jeepV(g) {
  const e = jeepOf(g);
  if (!e) return;
  const w = g.w,
    F = w.F,
    I = w.I;
  let any = false;
  const V = {};
  for (const b of [e.b, e.scr].concat(e.wh)) {
    if (I[b * NI + IO.FL] & FL.F_SLEEP) continue;
    const o = b * S;
    V[b] = [F[o + O.VX], F[o + O.VY], F[o + O.VZ], F[o + O.WX], F[o + O.WY], F[o + O.WZ]];
    any = true;
  }
  e.V = any ? V : null;
}
// once a step, before the world's step: the driver's hands and feet, the engine, the fuel, the noise
function jeepStep(g) {
  const s = g.s,
    e = jeepOf(g);
  if (!e) return;
  const w = g.w,
    F = w.F,
    o = op(g),
    D = s.drive,
    Wd = JEEP.wheel;
  // thrown out: what held him in the seat, averaged over the last JEEP.holdN steps, was more than he can hold on against (no belt on: he holds on himself)
  let thrown = false,
    torn = false;
  if (D && D.belt && o && alive(o)) {
    // (version 126) belted: the belt and seat pull him toward the seat with the webbing's spring and damping, and pull the jeep back the other way
    const p = jeepSeatW(g, e),
      h = e.b * S,
      ob = o.b * S,
      rx = p[0] - F[h + O.PX],
      ry = p[1] - F[h + O.PY],
      rz = p[2] - F[h + O.PZ],
      svx = F[h + O.VX] + F[h + O.WY] * rz - F[h + O.WZ] * ry,
      svy = F[h + O.VY] + F[h + O.WZ] * rx - F[h + O.WX] * rz,
      svz = F[h + O.VZ] + F[h + O.WX] * ry - F[h + O.WY] * rx,
      m = F[ob + O.MASS],
      c = 2 * JEEP.beltZ * Math.sqrt(JEEP.beltK * m),
      fx = JEEP.beltK * (p[0] - F[ob + O.PX]) + c * (svx - F[ob + O.VX]),
      fy = JEEP.beltK * (p[1] - F[ob + O.PY]) + c * (svy - F[ob + O.VY]),
      fz = JEEP.beltK * (p[2] - F[ob + O.PZ]) + c * (svz - F[ob + O.VZ]),
      fN = Math.hypot(fx, fy, fz),
      gL = fN / (m * C.GRAV);
    D.bf = fN;
    if (fN > JEEP.belt) torn = true;
    else {
      w.applyImpulse(o.b, fx * DT, fy * DT, fz * DT);
      impAt(w, e.b, p[0], p[1], p[2], -fx * DT, -fy * DT, -fz * DT);
    }
    // a crash: the hardest the belt pulled while it pulled past JEEP.chestG[0] g; when it eases off, that is what his chest took
    if (gL > JEEP.chestG[0]) D.pk = Math.max(D.pk || 0, gL);
    if (D.pk && (gL <= JEEP.chestG[0] || torn)) {
      const G0 = JEEP.chestG,
        dmg = Math.round((G0[2] * (D.pk - G0[0])) / (G0[1] - G0[0]));
      D.pk = 0;
      if (dmg > 0) opWound(g, opBody(o), 'torso', dmg, 0, 'belt');
    }
    if (torn) e.beltTorn = 1;
  } else if (D && w.JI[D.j * C.JNI + C.JALIVE]) {
    const oj = D.j * C.JS,
      fN = Math.hypot(w.JF[oj + 7], w.JF[oj + 8], w.JF[oj + 9]) / DT,
      H = D.f || (D.f = []);
    H.push(fN);
    if (H.length > JEEP.holdN) H.shift();
    thrown = H.length === JEEP.holdN && s.steps - D.t0 > 20 && H.reduce((a, b) => a + b, 0) / JEEP.holdN > JEEP.hold;
  }
  if (D && (thrown || torn || !o || !alive(o) || (!D.belt && !w.JI[D.j * C.JNI + C.JALIVE]))) {
    jeepLeave(g, e, 1);
    if (o && alive(o))
      radio(
        g,
        'YOU',
        torn
          ? 'The belt tore. Thrown out of the seat.'
          : Math.abs(jeepSpeed(g, e)) > 3
            ? 'Thrown out of the seat.'
            : 'Dragged out of the seat.',
      );
  }
  // (version 126) the belt goes on JEEP.buckle seconds after he sits down, and comes off JEEP.unbuckle seconds after he asks to get out
  if (s.drive && o && alive(o)) {
    const D2 = s.drive;
    if (!D2.belt && D2.bk != null && s.steps >= D2.bk && !e.beltTorn) {
      D2.bk = null;
      D2.belt = 1;
      D2.pk = 0;
      D2.f = [];
      if (w.JI[D2.j * C.JNI + C.JALIVE]) w.cutJoint(D2.j);
    }
    if (D2.ub != null && s.steps >= D2.ub) {
      D2.ub = null;
      if (Math.abs(jeepSpeed(g, e)) <= JEEP.outV) {
        jeepLeave(g, e, 0);
        radio(g, 'YOU', 'Out of the jeep.');
      } else if (!e.beltTorn) D2.bk = s.steps + Math.round(JEEP.buckle / DT); // too fast to get out: he buckles up again
    }
  }
  const f = jeepFwd(g, e),
    v = jeepSpeed(g, e),
    inIt = !!s.drive;
  let thr = 0,
    stT = 0;
  const AR = inIt && s.arrive ? s.arrive : null,
    stk = AR ? arriveStick(g, e, v) : s.stick; // (version 128) driving in, the driver is not the player
  if (inIt && stk && e.on) {
    // the stick says where he wants to go, on the ground as he sees it: he steers toward it, or backs toward it when it lies well behind
    const st = stk,
      mag = Math.min(1, Math.hypot(st[0], st[1]));
    if (mag > 0.12) {
      const ux = st[0] / mag,
        uz = st[1] / mag,
        fl = Math.hypot(f[0], f[2]) || 1,
        fx = f[0] / fl,
        fz = f[2] / fl,
        lx = ux * f[3] + uz * f[5],
        lz = ux * fx + uz * fz,
        err = Math.atan2(lx, lz);
      if (e.rev ? Math.abs(err) < 1.2 : Math.abs(err) > 2.2) e.rev = e.rev ? 0 : 1;
      if (e.rev) {
        const eb = Math.atan2(-lx, -lz);
        stT = -Math.max(-1, Math.min(1, eb * 1.8)) * JEEP.steer;
        thr = -mag;
      } else {
        stT = Math.max(-1, Math.min(1, err * 1.8)) * JEEP.steer;
        thr = mag * (Math.abs(err) > 1.2 ? 0.35 : 1);
      }
    }
  }
  if (!inIt) e.rev = 0;
  e.thr = thr;
  // the driver steers no harder than the sideways pull he will take at this speed
  const lim = Math.min(JEEP.steer, Math.atan((2 * Wd.z * JEEP.aLat) / Math.max(1, v * v)));
  stT = Math.max(-lim, Math.min(lim, stT));
  const ds = JEEP.steerRate * DT;
  e.steer += Math.max(-ds, Math.min(ds, stT - e.steer));
  const c = Math.cos(e.steer),
    sn = Math.sin(e.steer);
  for (let i = 0; i < 2; i++) w.hingeAxisA(e.hg[i], c, 0, -sn, 0, 1, 0);
  // (version 121) the engine: it runs on what the pickup draws (JTANK). What the petrol feels: the jeep's weight and how its speed changes, in its own frame
  {
    const o0 = e.b * S,
      r = o0 + O.R0,
      pv = e.pvel || [F[o0 + O.VX], F[o0 + O.VY], F[o0 + O.VZ]],
      a = [(F[o0 + O.VX] - pv[0]) / DT, (F[o0 + O.VY] - pv[1]) / DT, (F[o0 + O.VZ] - pv[2]) / DT],
      gw = [-a[0], -C.GRAV - a[1], -a[2]],
      gl = [
        F[r] * gw[0] + F[r + 3] * gw[1] + F[r + 6] * gw[2],
        F[r + 1] * gw[0] + F[r + 4] * gw[1] + F[r + 7] * gw[2],
        F[r + 2] * gw[0] + F[r + 5] * gw[1] + F[r + 8] * gw[2],
      ],
      k = Math.min(1, DT / JTANK.lag),
      ge = e.ge || (e.ge = gl.slice());
    for (let i = 0; i < 3; i++) ge[i] += (gl[i] - ge[i]) * k;
    e.pvel = [F[o0 + O.VX], F[o0 + O.VY], F[o0 + O.VZ]];
    if (e.well == null) e.well = Math.min(JTANK.well, e.fuel);
    e.wet = jeepPickup(e.fuel - e.well, ge) > 0 ? 1 : 0; // petrol on the floor at the well's mouth
    if (e.wet) e.well = Math.min(JTANK.well, e.fuel, e.well + JTANK.fill * DT);
  }
  if (!inIt) {
    e.on = 0;
    e.crank = 0;
  } else if (e.on) {
    if (e.well <= 0) {
      e.on = 0;
      e.crank = 0;
      if ((s.steps | 0) - (e.saidDie | 0) > 600) {
        e.saidDie = s.steps | 0; // said once in ten seconds, however often it happens
        radio(g, 'YOU', 'The engine coughs and dies. The tank is all but dry.');
      }
    }
  } else if (e.crank > 0 || (stk && Math.hypot(stk[0], stk[1]) > 0.12)) {
    // cranking: it catches if petrol reaches the pickup by the time the starter has turned it over
    e.crank = (e.crank || 0) + DT;
    if (e.crank >= JTANK.crank) {
      e.crank = 0;
      if (e.well > JTANK.low / 3) {
        e.on = 1;
        if (e.noCatch && (s.steps | 0) - e.noCatch < 600) radio(g, 'YOU', 'It catches.');
      } else if ((s.steps | 0) - (e.noCatch | 0) > 900) {
        e.noCatch = s.steps | 0;
        radio(g, 'YOU', 'It turns over but will not catch. No petrol is reaching it.');
      }
    }
  }
  const om = Math.abs(v) / Wd.r,
    Tw = (Math.min(JEEP.T1, JEEP.P / Math.max(om, 1)) / 4) * (e.on ? Math.min(1, e.well / JTANK.low) : 0); // torque each wheel can be given now: less as the well runs dry
  let work = 0;
  for (let i = 0; i < 4; i++) {
    const h = e.hg[i],
      back = i >= 2;
    // what the motor did last step, for the fuel: torque times the wheel's turning against the hull
    const tq = w.HF[h * C.HS + C.HO.H_TORQ];
    if (e.on && tq * (e.lastW ? e.lastW[i] : 0) > 0) work += tq * e.lastW[i] * DT;
    if (!inIt) w.hingeDrive(h, 0, back ? JEEP.park : JEEP.roll);
    else if (thr !== 0 && e.on) {
      const vt = thr > 0 ? thr * JEEP.vmax : thr * JEEP.vrev,
        same = vt * v >= 0 && Math.abs(vt) >= Math.abs(v) - 0.3;
      w.hingeDrive(h, vt / Wd.r, same ? Tw * Math.max(0.25, Math.abs(thr)) : Math.max(Tw, JEEP.brake)); // (version 121) the stick part way is the pedal part way down
    } else if (thr !== 0) w.hingeDrive(h, 0, JEEP.roll);
    else if (AR && AR.die) w.hingeDrive(h, 0, (s.steps | 0) - AR.die < ARRIVE.coast * 60 ? JEEP.roll : JEEP.brake * ARRIVE.brake); // (version 128) it rolls a moment, then he brakes gently
    else w.hingeDrive(h, 0, JEEP.brake);
  }
  // how fast each wheel turns on its axle now (for the next step's fuel)
  {
    const lw = e.lastW || (e.lastW = [0, 0, 0, 0]),
      oh = e.b * S;
    for (let i = 0; i < 4; i++) {
      const ob = e.wh[i] * S,
        ax = i < 2 ? [f[3] * c - f[0] * sn, f[4] * c - f[1] * sn, f[5] * c - f[2] * sn] : [f[3], f[4], f[5]];
      lw[i] =
        (F[ob + O.WX] - F[oh + O.WX]) * ax[0] +
        (F[ob + O.WY] - F[oh + O.WY]) * ax[1] +
        (F[ob + O.WZ] - F[oh + O.WZ]) * ax[2];
    }
  }
  if (e.on) {
    const burn = Math.min(e.well, JEEP.idle * DT + work / (JEEP.eff * JEEP.JL)); // (version 121) all of it from the well
    e.fuel = Math.max(0, e.fuel - burn);
    e.well -= burn;
    if (s.steps % 30 === 0 && !s.arrive) {
      // (version 128) not while it drives in: the dead do not hear the drive in (ARRIVE)
      const load = Math.min(1, Math.abs(thr));
      noise(g, F[e.b * S + O.PX], F[e.b * S + O.PZ], JEEP.noise[0] + (JEEP.noise[1] - JEEP.noise[0]) * load, 'engine');
    }
  }
  if (inIt || Math.abs(v) > 0.05) for (const b of [e.b, e.scr].concat(e.wh)) w.wake(b);
  if (inIt) {
    /* (version 106) what the jeep leans on wakes. A sleeping body is a fixed one to the solver, and the world wakes one only when it is struck at more than
       0.77 m/s: a wall the jeep crept up to stood against its whole engine as if it were part of the ground */
    const CI = w.CI,
      mine = [e.b, e.scr].concat(e.wh);
    for (let c = 0; c < w.nc; c++) {
      const a = CI[c * 2] < 0 ? -1 - CI[c * 2] : CI[c * 2],
        b = CI[c * 2 + 1] < 0 ? -1 - CI[c * 2 + 1] : CI[c * 2 + 1],
        other = mine.includes(a) ? b : mine.includes(b) ? a : -1;
      if (other >= 0 && (w.I[other * NI + IO.FL] & (FL.F_SLEEP | FL.F_STATIC)) === FL.F_SLEEP) w.wake(other);
    }
  }
  if (inIt && o) {
    w.wake(o.b); // he and his gun never sleep in the seat: a sleeping body is a fixed one to the seat's lock
    if (o.gun) w.wake(o.gun.b);
  }
  // he sits facing the way it goes, unless he is aiming
  if (inIt && o && !s.aimd) {
    turnBody(w, o.b, f[0], f[2], STICK.turnAim);
    F[o.b * S + O.WX] = 0;
    F[o.b * S + O.WY] = 0;
    F[o.b * S + O.WZ] = 0;
  }
  if (inIt) s.walk = null;
  if (s.arrive) arriveAfter(g, e, v);
}
// after the world's step: out through the gate with enough to get home ends the mission
function jeepAfter(g) {
  const s = g.s,
    e = jeepOf(g),
    M = g.M;
  if (s.town && s.town.whole) return; /* (version 187) the whole town is one world: the road runs on into the next place (sectors.js) */
  if (s.town) return townLeave(g); /* (version 176) in the town, out by either end of the road ends the visit (town.js) */
  if (!e || !s.drive || s.over || !M.gate) return;
  const F = g.w.F,
    o = e.b * S,
    out = F[o + O.PZ] > M.gate[1] + 2.2;
  if (!out) {
    e.outSaid = 0;
    return;
  }
  if (missionMet(g, e)) endMission(g, true, missionWin(g, e)); // (version 176) the mission's goal (missions.js)
  else if (!e.outSaid) {
    e.outSaid = 1;
    radio(
      g,
      'MOTH',
      'There is not enough petrol to get home. You need ' + jeepNeed(g) + ' litres. Go back and find more.',
    );
  }
}
// where he stands against it: its own frame (x to its left, z forward), and how far he is from its nearest side
function jeepRel(g, e) {
  const o = op(g),
    F = g.w.F,
    h = e.b * S,
    f = jeepFwd(g, e),
    dx = F[o.b * S + O.PX] - F[h + O.PX],
    dz = F[o.b * S + O.PZ] - F[h + O.PZ],
    lx = dx * f[3] + dz * f[5],
    lz = dx * f[0] + dz * f[2],
    H = JEEP.hull;
  return { lx, lz, d: Math.hypot(Math.max(0, Math.abs(lx) - H.hx), Math.max(0, Math.abs(lz) - H.hz)) };
}
// the trunk: at its back, within reach
function jeepTrunk(g) {
  const e = jeepOf(g),
    o = op(g);
  if (!e || !o || g.s.drive) return null;
  const r = jeepRel(g, e);
  return r.d < 1.0 && r.lz < -JEEP.hull.hz + 0.5 ? e : null;
}
function jeepSeatW(g, e) {
  const P = JEEP.seat;
  return vehWorld(g.w, e.b, P[0], P[1], P[2]);
}
// GET IN: he climbs into the driver's seat. Until his belt is on he is held there by one point lock with the seat, which gives way past JEEP.hold; belted, the belt holds him (jeepStep).
function applyJeepSeat(g) {
  const s = g.s,
    e = jeepOf(g),
    o = op(g);
  if (!s.yard || !e || !o || !alive(o) || s.over || s.busy || s.hide || s.board || s.phase !== 'player' || o.st === ST.DOWN)
    return false;
  if (s.drive) {
    const D = s.drive;
    if (Math.abs(jeepSpeed(g, e)) > JEEP.outV || D.ub != null) return false;
    if (D.belt) {
      // (version 126) he undoes the belt first: the seat holds him as it does unbelted while he does, and he gets out when it is undone (jeepStep)
      const w = g.w,
        F = w.F,
        b = o.b * S;
      D.belt = 0;
      D.f = [];
      D.t0 = s.steps | 0;
      D.j = w.joint(e.b, o.b, F[b + O.PX], F[b + O.PY], F[b + O.PZ], 1e9, undefined, false);
      D.ub = s.steps + Math.round(JEEP.unbuckle / DT);
      radio(g, 'YOU', 'Undoing the belt.');
      return true;
    }
    jeepLeave(g, e, 0);
    radio(g, 'YOU', 'Out of the jeep.');
    return true;
  }
  const r = jeepRel(g, e);
  if (r.d > JEEP.getIn || Math.abs(jeepSpeed(g, e)) > JEEP.outV || o.stance === STANCE.PRONE) return false;
  // (version 146) he walks to the door and climbs in (boardStep); he is seated when he is in
  if (o.stk) {
    g.w.F[o.b * S + O.FR] = o.fr0;
    o.stk = 0;
  }
  s.stick = null;
  if (o.stance) setStanceBody(g, o, 0);
  o.stance = 0;
  boardStart(g, e, 'in', r.lx >= 0 ? 1 : -1);
  return true;
}
// he is in the seat: what GET IN did at once before version 146, now done when the climb in ends
function jeepSeatNow(g, e) {
  const s = g.s,
    o = op(g);
  const w = g.w,
    F = w.F,
    I = w.I,
    b = o.b * S,
    p = jeepSeatW(g, e),
    f = jeepFwd(g, e),
    h = e.b * S;
  if (o.stk) {
    F[b + O.FR] = o.fr0;
    o.stk = 0;
  }
  s.stick = null;
  if (o.stance) setStanceBody(g, o, 0);
  o.stance = 0;
  w.setPos(o.b, p[0], p[1], p[2]);
  faceBody(w, o.b, f[0], f[2]);
  w.setVel(o.b, F[h + O.VX], F[h + O.VY], F[h + O.VZ]);
  I[o.b * NI + IO.GR] = JEEP.grp;
  if (o.gun) {
    // his gun goes with him, laid where its shoulder joint holds it with him turned to face the way the jeep faces
    const P = GUNB.piv[o.stance | 0],
      pw = qrotB(F, o.b, P[0], P[1], P[2]),
      fz = qrotB(F, o.b, 0, 0, 1),
      Pr = gunProf(o.gun.wid),
      d = Pr.cz - Pr.pz;
    w.setPose(
      o.gun.b,
      p[0] + pw[0] + fz[0] * d,
      p[1] + pw[1] + fz[1] * d,
      p[2] + pw[2] + fz[2] * d,
      F[b + O.QW],
      F[b + O.QX],
      F[b + O.QY],
      F[b + O.QZ],
    );
    w.setVel(o.gun.b, F[h + O.VX], F[h + O.VY], F[h + O.VZ]);
    F[o.gun.b * S + O.WX] = F[o.gun.b * S + O.WY] = F[o.gun.b * S + O.WZ] = 0;
    I[o.gun.b * NI + IO.GR] = JEEP.grp;
    w.wake(o.gun.b);
  }
  s.drive = {
    j: w.joint(e.b, o.b, p[0], p[1], p[2], 1e9, undefined, false),
    id: e.id,
    t0: s.steps | 0,
    bk: e.beltTorn ? null : (s.steps | 0) + Math.round(JEEP.buckle / DT), // (version 126) he buckles up
  };
  w.wake(o.b);
  w.wake(e.b);
  radio(
    g,
    'YOU',
    'In.' +
      (e.beltTorn ? ' The belt is torn.' : ' Buckling up.') +
      (e.fuel < jeepNeed(g) ? ' The needle sits on empty.' : ' Enough petrol to get home.'),
  );
  e.on = 0;
  e.crank = DT; // (version 121) he turns the key: it cranks, and catches if petrol reaches the pickup (jeepStep)
  return true;
}
function jeepLeave(g, e, thrown) {
  const s = g.s,
    w = g.w,
    F = w.F,
    I = w.I,
    o = op(g),
    D = s.drive;
  s.drive = null;
  if (D && !D.belt && w.JI[D.j * C.JNI + C.JALIVE]) w.cutJoint(D.j);
  e.on = 0;
  if (!o) return;
  I[o.b * NI + IO.GR] = 1;
  if (o.gun) I[o.gun.b * NI + IO.GR] = 1;
  if (o.stk) {
    F[o.b * S + O.FR] = o.fr0;
    o.stk = 0;
  }
  if (thrown) return; // where the crash left him
  // (version 146) he climbs out over the sill on the driver's side, or the other if that side is blocked (boardStep), and stands on the ground beside it
  {
    const b = o.b * S,
      gy = F[e.b * S + O.PY] - JEEP.hull.y;
    let sx = 0;
    for (const k of [1, -1]) {
      // looked along from the side of the hull, not from the seat: from the seat the line starts inside the hull and meets it, and before version 146 he
      // was always put out behind the jeep for that
      const q = vehWorld(w, e.b, k * (JEEP.hull.hx + BOARD.out), 0, JEEP.seat[2]),
        q0 = vehWorld(w, e.b, k * (JEEP.hull.hx + 0.03), 0, JEEP.seat[2]),
        x0 = q0[0],
        z0 = q0[2],
        ddx = q[0] - x0,
        ddz = q[2] - z0,
        L = Math.hypot(ddx, ddz) || 1;
      if (w.raycastSolid(x0, gy + 0.9, z0, ddx / L, 0, ddz / L, L + 0.3, o.b) < 0) {
        sx = k;
        break;
      }
    }
    if (sx) {
      I[o.b * NI + IO.GR] = JEEP.grp; // he passes over the sill: until he is out he does not meet the hull (as in the seat)
      if (o.gun) I[o.gun.b * NI + IO.GR] = JEEP.grp;
      boardStart(g, e, 'out', sx);
      return;
    }
  }
  // out on the driver's side, or the other if that side is blocked, standing on the ground beside it
  const h = e.b * S,
    gy = F[h + O.PY] - JEEP.hull.y,
    b = o.b * S;
  let p = null;
  for (const sx of [1, -1]) {
    const q = vehWorld(w, e.b, sx * (JEEP.hull.hx + 0.45), 0, JEEP.seat[2]),
      x0 = F[b + O.PX],
      z0 = F[b + O.PZ],
      ddx = q[0] - x0,
      ddz = q[2] - z0,
      L = Math.hypot(ddx, ddz) || 1;
    if (w.raycastSolid(x0, gy + 0.9, z0, ddx / L, 0, ddz / L, L + 0.3, o.b) < 0) {
      p = q;
      break;
    }
  }
  if (!p) p = vehWorld(w, e.b, 0, 0, -JEEP.hull.hz - 0.5);
  const dx = p[0] - F[b + O.PX],
    dy = gy + 0.86 - F[b + O.PY],
    dz = p[2] - F[b + O.PZ];
  w.setPos(o.b, p[0], gy + 0.86, p[2]);
  w.setVel(o.b, F[h + O.VX], 0, F[h + O.VZ]);
  if (o.gun) {
    const gb = o.gun.b * S;
    w.setPos(o.gun.b, F[gb + O.PX] + dx, F[gb + O.PY] + dy, F[gb + O.PZ] + dz);
    w.setVel(o.gun.b, F[h + O.VX], 0, F[h + O.VZ]);
  }
  w.wake(o.b);
}
// FILL THE TANK: all the petrol he carries, as much as the tank takes, JEEP.pour seconds a litre
function jeepCanFill(g) {
  const s = g.s,
    e = jeepOf(g);
  if (!e || s.drive || !((s.kit.mats.petrol | 0) > 0) || e.fuel >= JEEP.tankL - 0.05) return false;
  return jeepRel(g, e).d < JEEP.getIn;
}
function applyJeepFill(g) {
  const s = g.s,
    e = jeepOf(g);
  if (!jeepCanFill(g) || !busyOk(g)) return false;
  const L = Math.min(s.kit.mats.petrol | 0, Math.floor(JEEP.tankL - e.fuel));
  if (L <= 0) return false;
  busyStart(g, { k: 'fill', c: e.id, L, n: Math.round(L * JEEP.pour * 60), txt: 'Pouring petrol into the jeep' });
  return true;
}
// (version 137) the petrol goes in a litre at a time as he pours, so the needle climbs while he works and what went in stays in if he stops
function jeepFillTick(g, j) {
  const s = g.s,
    e = s.ents[j.c];
  if (!e) return;
  const want = Math.min(j.L, Math.floor((j.n0 - j.n + 1) / (JEEP.pour * 60))),
    L = Math.min(want - (j.done | 0), s.kit.mats.petrol | 0);
  if (L <= 0) return;
  s.kit.mats.petrol -= L;
  if (s.kit.mats.petrol <= 0) delete s.kit.mats.petrol;
  e.fuel = Math.min(JEEP.tankL, e.fuel + L);
  j.done = (j.done | 0) + L;
}
function jeepFillDone(g, j) {
  const s = g.s,
    e = s.ents[j.c];
  if (!e) return;
  j.n = 0;
  jeepFillTick(g, j);
  const L = j.done | 0;
  radio(
    g,
    'YOU',
    'Poured in ' +
      L +
      (L === 1 ? ' litre.' : ' litres.') +
      (e.fuel >= jeepNeed(g)
        ? g.s.town
          ? ' That is enough to get home.'
          : ' That is enough to get home. The gate is in the north wall.'
        : ' I need about ' + Math.ceil(jeepNeed(g) - e.fuel) + ' more to get home.'),
  );
}
// the USE card for the jeep: get out when in it; beside it, pour petrol if he has some, else get in
function jeepUse(g, alt) {
  const s = g.s,
    e = jeepOf(g),
    o = op(g);
  if (!e || !o) return null;
  const fl = Math.floor(e.fuel + 0.05),
    note =
      (e.fuel < 0.6 ? 'The needle is on empty.' : 'About ' + fl + (fl > 1 ? ' litres' : ' litre') + ' in the tank.') +
      (e.fuel >= jeepNeed(g) ? ' Enough to get home.' : ' He needs ' + jeepNeed(g).toFixed(1).replace(/\.0$/, '') + ' to get home.');
  if (s.board)
    return {
      eid: e.id,
      cmd: null,
      name: JEEPN,
      act: s.board.k === 'in' ? 'GETTING IN' : 'GETTING OUT',
      tool: s.board.k === 'in' ? 'Climbing in over the side.' : 'Climbing out over the side.',
      skill: '',
      note,
      noise: null,
      why: '',
    }; // (version 146)
  if (s.drive) {
    const fast = Math.abs(jeepSpeed(g, e)) > JEEP.outV,
      D = s.drive;
    return {
      eid: e.id,
      cmd: fast || s.arrive || D.ub != null ? null : ['J'],
      name: JEEPN,
      act: 'GET OUT',
      tool: s.arrive ? 'Driving in on the last of the petrol.' : (D.ub != null ? 'Undoing the belt. ' : D.belt ? 'Belted in. Undoing it takes ' + JEEP.unbuckle + ' s. ' : e.beltTorn ? 'The belt is torn. ' : 'Buckling up. ') + (e.on
        ? 'The engine is running.'
        : e.crank > 0
          ? 'Cranking the engine.'
          : 'The engine has stopped. Hold the move stick to start it.'),
      skill: '',
      note,
      noise: null,
      why: s.arrive ? '' : fast ? 'Slow down first.' : D.ub != null ? 'Undoing the belt.' : '',
    };
  }
  if (jeepTrunk(g)) return null; // the trunk is searched like a place (cacheNear)
  const r = jeepRel(g, e);
  if (r.d > JEEP.getIn) return null;
  if (!alt && jeepCanFill(g)) { // (version 160) alt: GET IN, for NEXT, while he could pour
    const L = Math.min(s.kit.mats.petrol | 0, Math.floor(JEEP.tankL - e.fuel));
    return {
      eid: e.id,
      cmd: ['G'],
      name: JEEPN,
      act: 'FILL TANK',
      tool: 'Pours in ' + L + (L > 1 ? ' litres' : ' litre') + ' of petrol. Takes ' + L * JEEP.pour + ' seconds.',
      skill: '',
      note,
      noise: null,
    };
  }
  const prone = o.stance === STANCE.PRONE;
  return {
    eid: e.id,
    cmd: prone ? null : ['J'],
    name: JEEPN,
    act: 'GET IN',
    tool: 'Drive with the move stick.',
    skill: '',
    note,
    noise: null,
    why: prone ? 'He has to get up first.' : '',
  };
}

// GETTING IN AND OUT (version 146, Jeff 18:54 UTC 2026-12-01: "one thing we need is smooth animations for entering and exiting vehicles"). A scripted motion,
// as his scripted walk is: in, he walks to the door on his side and climbs over the sill into the seat; out, he climbs over the sill and steps down beside
// the door. The path is in the jeep's own frame, so it goes with the jeep if the jeep moves. Each step he is given the speed that takes him to the path's
// next point. Physics takes over the moment anything else has a say: a hand of the dead on him, or anything that pushes him off the path or holds him back
// (BOARD.off), and the jeep going faster than he can get in or out of it. Then he is left where he is, out of the jeep, as the world has him.
// walk: his pace to the door, m/s. climb: seconds over the sill. out: how far from the side he stands at the door. off: m off the path that hands him over.
const BOARD = { walk: 1.4, climb: 0.9, out: 0.4, off: 0.18, lift: 0.28 };
function vehLocal(w, b, x, y, z) {
  const o = b * S,
    F = w.F,
    r = o + O.R0,
    dx = x - F[o + O.PX],
    dy = y - F[o + O.PY],
    dz = z - F[o + O.PZ];
  w.inertia(b);
  return [F[r] * dx + F[r + 3] * dy + F[r + 6] * dz, F[r + 1] * dx + F[r + 4] * dy + F[r + 7] * dz, F[r + 2] * dx + F[r + 5] * dy + F[r + 8] * dz];
}
function boardStart(g, e, k, sx) {
  const s = g.s,
    w = g.w,
    F = w.F,
    o = op(g),
    H = JEEP.hull,
    st = -H.y + 0.86, // his middle standing on the ground, in the jeep's frame
    seat = JEEP.seat,
    door = [sx * (H.hx + BOARD.out), st, seat[2]],
    sill = [sx * (H.hx + 0.02), Math.max(st, seat[1]) + BOARD.lift, seat[2]],
    inS = [seat[0], seat[1], seat[2]],
    me = vehLocal(w, e.b, F[o.b * S + O.PX], F[o.b * S + O.PY], F[o.b * S + O.PZ]);
  // the points of the path and the seconds to each: in from where he stands, to the door, over the sill, down into the seat; out the other way
  const P =
    k === 'in'
      ? [
          [me[0], st, me[2]],
          door,
          sill,
          inS,
        ]
      : [me, sill, door];
  const T = [];
  for (let i = 1; i < P.length; i++) {
    const L = Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2]);
    T.push(k === 'in' && i === 1 ? Math.max(0.15, L / BOARD.walk) : BOARD.climb / 2);
  }
  s.board = { k, id: e.id, sx, P, T, t: 0, n: T.reduce((a, b) => a + b, 0) };
  o.sitK = k === 'in' ? 0 : 1;
  w.wake(o.b);
}
// where on the path he should be at time t: each leg eased in and out, and which leg
function boardAt(B, t) {
  let a = 0;
  for (let i = 0; i < B.T.length; i++) {
    if (t <= a + B.T[i] || i === B.T.length - 1) {
      const q = Math.max(0, Math.min(1, (t - a) / B.T[i])),
        f = q * q * (3 - 2 * q),
        p0 = B.P[i],
        p1 = B.P[i + 1];
      return { i, f, p: [p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f, p0[2] + (p1[2] - p0[2]) * f] };
    }
    a += B.T[i];
  }
}
function boardEnd(g, ok, why) {
  g.s.boardWhy = why || (ok ? 'done' : '?'); // what ended the last climb, for the tools
  const s = g.s,
    w = g.w,
    o = op(g),
    B = s.board,
    e = s.ents[B.id];
  s.board = null;
  if (!o) return;
  o.sitK = 0;
  if (ok && B.k === 'in' && alive(o)) {
    o.sitK = 1;
    jeepSeatNow(g, e);
    return;
  }
  w.I[o.b * NI + IO.GR] = 1;
  if (o.gun) w.I[o.gun.b * NI + IO.GR] = 1;
  if (!ok) radio(g, 'YOU', B.k === 'in' ? 'Pulled off the jeep.' : 'Pulled out of the jeep.');
}
function boardStep(g) {
  const s = g.s,
    w = g.w,
    F = w.F,
    o = op(g),
    B = s.board,
    e = s.ents[B.id];
  if (!o || !alive(o) || !e || o.st === ST.DOWN) return boardEnd(g, false, 'down');
  const b = o.b * S,
    h = e.b * S;
  // where he should have got to by now: if the world has him elsewhere, it has taken him
  if (B.want) {
    const d = Math.hypot(F[b + O.PX] - B.want[0], F[b + O.PY] - B.want[1], F[b + O.PZ] - B.want[2]);
    if (d > BOARD.off) {
      const w2 = g.w,
        tch = [];
      for (let c = 0; c < w2.nc; c++) {
        let a = w2.CI[c * 2],
          bb = w2.CI[c * 2 + 1];
        if (a < 0) a = -1 - a;
        if (bb < 0) bb = -1 - bb;
        if (a === o.b || bb === o.b) {
          const ob = a === o.b ? bb : a,
            te = s.ents[w2.I[ob * NI + IO.OW]];
          tch.push(te ? te.t : 'body ' + ob);
        }
      }
      return boardEnd(g, false, 'off ' + d.toFixed(2) + ' by ' + [F[b + O.PX] - B.want[0], F[b + O.PY] - B.want[1], F[b + O.PZ] - B.want[2]].map((v) => v.toFixed(2)).join(',') + ' touching ' + tch.join(' '));
    }
  }
  if (Math.abs(jeepSpeed(g, e)) > JEEP.outV) return boardEnd(g, false, 'jeep moving');
  for (const m of s.zw ? s.zw.mechs : []) if (m.hold) for (const sd in m.hold) if (m.hold[sd] && m.hold[sd].part) return boardEnd(g, false, 'held');
  if (!(G._boardHold != null && B.t >= G._boardHold)) B.t += DT; // G._boardHold: tools/boardshot.cjs holds him at a stage of the climb for its picture
  if (B.t >= B.n) {
    const A = boardAt(B, B.n),
      p = vehWorld(w, e.b, A.p[0], A.p[1], A.p[2]);
    w.setPos(o.b, p[0], p[1], p[2]);
    w.setVel(o.b, F[h + O.VX], B.k === 'in' ? F[h + O.VY] : 0, F[h + O.VZ]);
    return boardEnd(g, true);
  }
  const A = boardAt(B, B.t),
    p = vehWorld(w, e.b, A.p[0], A.p[1], A.p[2]);
  // the climb: up to the sill he is not yet sitting, over it he sits down (in); out, the other way round
  const climb = B.k === 'in' ? A.i >= 1 : true,
    u = B.k === 'in' ? (A.i < 1 ? 0 : A.i === 1 ? 0.35 * A.f : 0.35 + 0.65 * A.f) : A.i === 0 ? 1 - 0.65 * A.f : 0.35 * (1 - A.f);
  o.sitK = u;
  o.climb = climb && u > 0.02 && u < 0.98 ? 1 : 0;
  if (B.k === 'in' && A.i >= 1 && w.I[o.b * NI + IO.GR] !== JEEP.grp) {
    w.I[o.b * NI + IO.GR] = JEEP.grp; // at the door: from here he passes over the sill
    if (o.gun) w.I[o.gun.b * NI + IO.GR] = JEEP.grp;
  }
  w.setVel(o.b, (p[0] - F[b + O.PX]) / DT, (p[1] - F[b + O.PY]) / DT, (p[2] - F[b + O.PZ]) / DT);
  F[b + O.WX] = F[b + O.WY] = F[b + O.WZ] = 0;
  B.want = p;
  // facing: the way he walks on the ground, the way the jeep faces in the seat
  const f = jeepFwd(g, e);
  let fx = f[0],
    fz = f[2];
  if (B.k === 'in' && A.i === 0) {
    const nx = B.P[1][0] - B.P[0][0],
      nz = B.P[1][2] - B.P[0][2];
    if (Math.hypot(nx, nz) > 0.05) {
      const wv = vehWorld(w, e.b, nx, 0, nz),
        c = vehWorld(w, e.b, 0, 0, 0);
      fx = wv[0] - c[0];
      fz = wv[2] - c[2];
    }
  }
  turnBody(w, o.b, fx, fz, 6);
  w.wake(o.b);
  if (o.gun) w.wake(o.gun.b); // his gun hangs on him by its joint: asleep, it would be a fixed thing holding him where he is
}
