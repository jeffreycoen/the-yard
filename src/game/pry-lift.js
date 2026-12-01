// game.js, part: glass, prying and lifting as real forces. The parts are joined in the order src/sources.json lists and share one scope.
const BRICK = { hx: 0.1075, hy: 0.0325, hz: 0.05125, kg: 2.3, mu: 0.6 }; // a common clay brick, 215 x 65 x 102.5 mm, 2.3 kg; 0.6: brick on brick friction (a design choice, not measured)
const WALLB = { x: -1.6, z: -3.2, courses: 8 }; // the wall's middle; it runs across the yard to the left of the line between Rook and where it starts
function shut(g, e) {
  return e.door !== undefined && g.w.jointedTo(e.door, e.b);
}
function glazed(g, e) {
  return !!e.cab && g.w.jointedTo(e.glass[0], e.b);
}
function glassCheck(g) {
  const s = g.s,
    w = g.w;
  for (const e of s.ents) {
    if (!e.cab || e.broke) continue;
    if (!glazed(g, e)) {
      e.broke = 1;
      noise(g, px(g, e.b), pz(g, e.b), GLASS.noise, 'glass');
      radio(g, 'MOTH', 'Breaking glass. The dead will have heard that.');
    }
  }
}
function glassRound(g, pane, pe) {
  const c = g.s.ents[g.s.ents[g.w.I[pane * NI + IO.OW]].of],
    R = RND[pe.wid],
    v = pe.vr || R.v,
    J = 0.5 * R.m * v * v;
  if (!c.broke && J > GLASS.joules) g.w.breakSet(c.gset);
}
function pryT(g) {
  return opNear(g, ['cache'], 1.8, (e) => e.st === ST.OK && shut(g, e));
}
function pryForce(g, o, u) {
  const w = g.w,
    m = w.F[o.b * S + O.MASS],
    sk = o.sk || {};
  const hand = PRY.mu * m * C.GRAV * (0.5 + (0.5 * (sk.brawn | 0)) / 100) * (PRY.lo + (PRY.hi - PRY.lo) * u),
    d = PRY.tip + (1 - (sk.mech | 0) / 100) * PRY.slop;
  return { hand, tip: (hand * TOOL.crowbar.L) / d, ratio: TOOL.crowbar.L / d };
}
function trialWorld(g) {
  if (!PREV || PREV.cap !== g.w.cap)
    PREV = { w: new World(g.w.cap, g.w.jcap), pw: new World(g.w.cap, g.w.jcap), cap: g.w.cap };
  PREV.w.copyFrom(g.w);
  return PREV.w;
}
// (version 145) the chances below are counted by running the pull on copies of the world (8 or 16 runs, 35-60 ms in all on a desktop, several times that on a
// phone). They are worked out only once he stands still (under CHANCE_STILL m/s), for where he stands to the nearest CHANCE_CELL m and where the load lies.
// While he moves, the last count is shown, or none. Before, the lift's was counted again every game step he stood in reach, and the pry's every 2 cm he moved:
// the frame rate fell to a few a second beside a pinned crate.
const CHANCE_STILL = 0.25,
  CHANCE_CELL = 0.25;
function chanceKey(g, o, c, extra) {
  const F = g.w.F,
    b = o.b * S,
    k = c.b != null ? c.b * S : -1;
  return [c.id, Math.round(F[b + O.PX] / CHANCE_CELL), Math.round(F[b + O.PZ] / CHANCE_CELL), extra, k >= 0 ? Math.round(F[k + O.PX] * 20) + ':' + Math.round(F[k + O.PY] * 20) + ':' + Math.round(F[k + O.PZ] * 20) : ''].join(',');
}
function chanceMoving(g, o) {
  const F = g.w.F,
    b = o.b * S;
  return Math.hypot(F[b + O.VX], F[b + O.VZ]) > CHANCE_STILL;
}
/* the chance is counted, not worked out: the same pull is run on a copy of the world for sixteen evenly spaced draws, and the share that opens is shown */
function pryChance(g) {
  const o = op(g),
    c = pryT(g);
  if (!c) return null;
  const w0 = g.w,
    key = chanceKey(g, o, c, o.sk.brawn + ':' + o.sk.mech);
  const f = pryForce(g, o, 0.5);
  const fresh = g._pry && g._pry.key === key;
  if (!fresh && chanceMoving(g, o)) {
    if (!g._pry || g._pry.c !== c.id) return null;
  } else if (!fresh) {
    let n = 0;
    const od = c.door * S;
    for (let i = 0; i < 16; i++) {
      const w = trialWorld(g),
        t = pryForce(g, o, (i + 0.5) / 16),
        p = { hand: t.hand, tip: t.tip, x0: w0.F[od + O.PX], z0: w0.F[od + O.PZ] };
      for (let k = 0; k < PRY.steps; k++) {
        pryPush(w, c, o, p);
        w.step();
      }
      if (!w.jointedTo(c.door, c.b)) n++;
    }
    g._pry = { key, c: c.id, p: Math.round((n / 16) * 100) };
  }
  return {
    p: g._pry.p,
    hand: Math.round(f.hand),
    tip: Math.round(f.tip),
    latch: PRY.latch,
    left: g.s.kit.tools.crowbar | 0,
  };
}
/* A shelf unit is a loose steel body. Standing, a shove tips it. Lying on a crate, it pins the crate shut until it is off.
   Lift: both hands under the near edge. The force is set by Brawn with a seeded draw; it points up at first and leans away as
   the edge rises, the same force goes back into Rook, and it ends when the edge passes his reach or his hold runs out. */
const LIFT = {
  base: 400,
  per: 5,
  lo: 0.8,
  hi: 1.0,
  steps: 90,
  rest: 120,
  rise: 0.9,
  shelf: 120,
  stand: 60,
  noise: 10,
};
function covering(g, e, w) {
  w = w || g.w;
  const F = w.F,
    I = w.I,
    o = e.b * S,
    top = F[o + O.PY] + F[o + O.HY];
  for (let b = 0; b < w.n; b++) {
    if (b === e.b) continue;
    const fl = I[b * NI + IO.FL];
    if (!(fl & FL.F_ACTIVE) || fl & FL.F_STATIC || I[b * NI + IO.KD] !== K.CRATE) continue;
    const q = b * S,
      dx = F[q + O.PX] - F[o + O.PX],
      dz = F[q + O.PZ] - F[o + O.PZ],
      dy = F[q + O.PY] - top;
    const A = w.AB,
      ka = b * 6,
      kc = e.b * 6,
      over = A[ka] < A[kc + 3] - 0.02 && A[ka + 3] > A[kc] + 0.02 && A[ka + 2] < A[kc + 5] - 0.02 && A[ka + 5] > A[kc + 2] + 0.02; // (version 157) over it: their footprints overlap
    if (over && dx * dx + dz * dz < 0.8 * 0.8 && dy > -0.2 && dy < 0.6 && A[ka + 1] > top - 0.15) return b; // (version 120) lying on it: its underside up at the top of it. A wall standing beside a can used to count, and the kiosk's petrol can read as a crate under a shelf
  }
  return -1;
}
function liftT(g) {
  return opNear(g, ['cache'], 2.0, (e) => e.st === ST.OK && e.door === undefined && !e.cab && covering(g, e) >= 0);
}
function liftForce(o, u) {
  return (LIFT.base + LIFT.per * ((o.sk || {}).brawn | 0)) * (LIFT.lo + (LIFT.hi - LIFT.lo) * u);
}
function liftStart(g, c, o, u) {
  const w = g.w,
    F = w.F,
    b = covering(g, c),
    q = b * S,
    r = q + O.R0;
  w.inertia(b);
  let dx = F[o.b * S + O.PX] - F[q + O.PX],
    dz = F[o.b * S + O.PZ] - F[q + O.PZ];
  const l = Math.sqrt(dx * dx + dz * dz) || 1;
  dx /= l;
  dz /= l;
  const hx = F[q + O.HX],
    hz = F[q + O.HZ];
  let lx = F[r] * dx + F[r + 6] * dz,
    lz = F[r + 2] * dx + F[r + 8] * dz;
  const k = Math.min(hx / (Math.abs(lx) || 1e-9), hz / (Math.abs(lz) || 1e-9));
  lx *= k;
  lz *= k;
  return { c: c.id, o: o.id, b, n: LIFT.steps, f: liftForce(o, u), lx, lz, ax: -dx, az: -dz, y0: F[q + O.PY] };
}
function liftPush(w, o, p) {
  const F = w.F,
    q = p.b * S,
    r = q + O.R0;
  w.inertia(p.b);
  const gx = F[q + O.PX] + F[r] * p.lx + F[r + 2] * p.lz,
    gy = F[q + O.PY] + F[r + 3] * p.lx + F[r + 5] * p.lz,
    gz = F[q + O.PZ] + F[r + 6] * p.lx + F[r + 8] * p.lz;
  let t = (gy - p.y0) / LIFT.rise;
  if (t > 1) return false;
  if (t < 0) t = 0;
  const up = Math.sqrt(1 - t * t * 0.64),
    j = p.f * DT;
  impAt(w, p.b, gx, gy, gz, p.ax * t * 0.8 * j, up * j, p.az * t * 0.8 * j);
  w.applyImpulse(o.b, -p.ax * t * 0.8 * j, -up * j, -p.az * t * 0.8 * j);
  return true;
}
function liftChance(g) {
  const o = op(g),
    c = liftT(g);
  if (!c) return null;
  const b0 = covering(g, c),
    key = chanceKey(g, o, { id: c.id, b: b0 >= 0 ? b0 : null }, o.sk.brawn);
  const fresh = g._lift && g._lift.key === key;
  if (!fresh && chanceMoving(g, o)) {
    if (!g._lift || g._lift.c !== c.id) return null;
  } else if (!fresh) {
    let n = 0;
    for (let i = 0; i < 8; i++) {
      const p = liftStart(g, c, o, (i + 0.5) / 8),
        w = trialWorld(g);
      for (let k = 0; k < LIFT.steps + LIFT.rest; k++) {
        if (k < LIFT.steps) liftPush(w, o, p);
        w.step();
      }
      if (covering(g, c, w) < 0) n++;
    }
    const b = covering(g, c);
    g._lift = {
      key,
      c: c.id,
      p: Math.round((n / 8) * 100),
      f: Math.round(liftForce(o, 0.5)),
      kg: Math.round(g.w.F[b * S + O.MASS]),
    };
  }
  return g._lift;
}
function liftStep(g) {
  const s = g.s,
    w = g.w,
    p = s.lift,
    c = s.ents[p.c],
    o = s.ents[p.o];
  if (p.n > 0) liftPush(w, o, p);
  if (--p.n > -LIFT.rest) return;
  const off = covering(g, c) < 0,
    nm = (o.name || 'Rook').toUpperCase();
  s.lift = null;
  noise(g, w.F[p.b * S + O.PX], w.F[p.b * S + O.PZ], LIFT.noise, 'lift');
  radio(g, nm, off ? 'It went over. The crate is clear.' : 'It came back down. I could not shift it far enough.');
}
function impAt(w, b, x, y, z, jx, jy, jz) {
  const o = b * S,
    F = w.F;
  if (!(F[o + O.MASS] > 0)) return;
  const A = w.inertia(b),
    rx = x - F[o + O.PX],
    ry = y - F[o + O.PY],
    rz = z - F[o + O.PZ],
    tx = ry * jz - rz * jy,
    ty = rz * jx - rx * jz,
    tz = rx * jy - ry * jx;
  w.applyImpulse(b, jx, jy, jz);
  F[o + O.WX] += A[0] * tx + A[1] * ty + A[2] * tz;
  F[o + O.WY] += A[1] * tx + A[3] * ty + A[4] * tz;
  F[o + O.WZ] += A[2] * tx + A[4] * ty + A[5] * tz;
}
function pryPush(w, c, o, p) {
  const F = w.F,
    od = c.door * S;
  const moved = 2 * ((F[od + O.PX] - p.x0) * c.nx + (F[od + O.PZ] - p.z0) * c.nz);
  if (moved < PRY.travel) {
    impAt(
      w,
      c.door,
      p.x0 + c.tx * 0.27 + c.nx * 0.015,
      F[od + O.PY],
      p.z0 + c.tz * 0.27 + c.nz * 0.015,
      c.nx * p.tip * DT,
      0,
      c.nz * p.tip * DT,
    );
    w.applyImpulse(o.b, c.nx * p.hand * DT, 0, c.nz * p.hand * DT);
  }
}
function pryStep(g) {
  const s = g.s,
    w = g.w,
    F = w.F,
    p = s.pry,
    c = s.ents[p.c],
    o = s.ents[p.o],
    od = c.door * S;
  pryPush(w, c, o, p);
  if (--p.n > 0) return;
  const open = !shut(g, c),
    nm = (o.name || 'Rook').toUpperCase();
  s.pry = null;
  noise(g, F[od + O.PX], F[od + O.PZ], open ? PRY.noiseOk : PRY.noiseNo, 'pry');
  radio(g, nm, open ? 'The latch gave. The door is open.' : 'The latch held. It needs more force.');
  if ((s.kit.tools.crowbar | 0) <= 0) {
    delete s.kit.tools.crowbar;
    radio(g, nm, 'The crowbar is bent past use.');
  }
}
