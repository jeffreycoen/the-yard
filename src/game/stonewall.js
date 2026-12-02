// game.js, part: coldsnap's field walls, for the jeep to push over onto the dead. The parts are joined in the order src/sources.json lists and share one scope.
// =============================== COLDSNAP'S FIELD WALLS =================================
// (version 131) Built as coldsnap builds its field walls (coldsnap src/depot/mapgen.js FIELD WALLS, src/depot/sim.js buildTown, src/depot/specs.js MASON):
// free-standing screens one stone thick, 3 to 8 stones long and 2 to 4 courses high. Every stone is a 0.8 m cube of 100 kg (MASON: hcs 0.40, mass 100),
// laid on a 0.83 m pitch (3 cm joints), friction 0.65, restitution 0.02, asleep until something disturbs it. Each stone is welded to its neighbour along
// each axis (+x, +y, +z) by one weld at the midpoint between them: a point lock with a spin lock that breaks past 80,000 N (MASON.breakF), the coldsnap
// engine's addWeld / solveWelds / weldBreakPass, which this yard's core.js joint already follows. The bottom course stands on the ground unwelded, a
// lift of 2 cm above it as coldsnap lays it. These replace the version 110 limestone field walls (500 x 300 x 250 mm, 86 kg, mortar locks).
// WHAT A FALLING STONE DOES TO A BODY is coldsnap's rule too (coldsnap src/engine/core.js classifyImpacts and stepStatus):
//  - A stone is falling from the moment one of its welds breaks, for 6 seconds.
//  - A falling stone that changes a body's speed by more than 2.2 m/s in one meeting kills it (coldsnap: 20 damage per m/s against a man's 30).
//    Coldsnap's bodies are single boxes. The dead here are jointed, so the speed change is the stone's push on all their parts together over their whole weight.
//  - Over 0.8 m/s it knocks them down.
//  - A stone that bears on a body (a push over 600 N, coldsnap's 5 N s in its 1/120 s step) from above the head zone of one standing (higher than
//    0.47 m above the body's middle, coldsnap's 0.55 of a man's half-height) or from above any part of one that is down buries it. Buried for 1.1 seconds,
//    it dies; the clock runs back at twice the speed while nothing bears on it.
//  - A stone that is asleep (settled rubble, a standing wall's face) harms nothing.
// The yard's own blows and crushing (masonry.js wallTouch, wallCrush) are not applied to these stones, so the harm is coldsnap's alone.
const MASON = { hcs: 0.4, pitch: 0.83, mass: 100, breakF: 8.0e4, mu: 0.65, re: 0.02 };
const CSHARM = { fallS: 6, killDv: 2.2, floorDv: 0.8, buryN: 600, headZ: 0.55, downZ: 0.2, buryS: 1.1 };
const STONEW = { n: [3, 8], courses: [2, 4], count: [2, 5] }; // coldsnap: 3 + floor(r * 6) long, 2 + floor(r * 3) high, 2 + floor(r * 4) walls
// x, z: the wall's middle; ax, az: the way it runs; n stones long, h courses high
function stoneWallBuild(g, ent, x, z, ax, az, n, h) {
  const w = g.w,
    s = g.s,
    P = MASON.pitch,
    hc = MASON.hcs,
    q0 = yawQ(-az, ax),
    Wd = { id: (s.stones || (s.stones = [])).length, x, z, ax, az, n, h, bs: [], js: [] },
    at = {};
  for (let iy = 0; iy < h; iy++)
    for (let i = 0; i < n; i++) {
      const lx = (i - (n - 1) / 2) * P,
        b = w.addBox(x + ax * lx, hc + 0.02 + iy * P, z + az * lx, hc, hc, hc, MASON.mass, {
          kind: K.CRATE,
          friction: MASON.mu,
          restitution: MASON.re,
          shun: ZGRP,
          q: q0,
        }),
        e = ent({ t: 'stone', b, st: ST.OK, sw: Wd.id });
      w.I[b * NI + IO.OW] = e.id;
      w.I[b * NI + IO.FL] |= FL.F_SLEEP;
      at[i + ',' + iy] = b;
      Wd.bs.push(b);
    }
  for (let iy = 0; iy < h; iy++)
    for (let i = 0; i < n; i++) {
      const b = at[i + ',' + iy];
      for (const nb of [at[i + 1 + ',' + iy], at[i + ',' + (iy + 1)]]) if (nb != null) Wd.js.push([w.weld(b, nb, MASON.breakF), b, nb]);
    }
  stoneCount(g, Wd);
  s.stones.push(Wd);
  return Wd;
}
// (version 136) COLDSNAP'S BUILDINGS: the shed, the kiosk and the garage are laid as coldsnap lays a building (coldsnap src/depot/sim.js buildTown, its standing
// form): a ring of stones round the room, every stone welded to its neighbour along x, y and z, the doorway left open the whole height (coldsnap leaves the
// door's stones out for its three lowest courses). The stones are coldsnap's resized to fit the buildings where they stand: (version 141) 0.36 m cubes in place of 0.8 m, on
// a 0.3735 m pitch (coldsnap's joint scaled with them; each building's joints opened a few centimetres so its outside is exactly the brick walls'), the same stone, so 0.091 of the weight (9.1 kg) and a weld 0.2025 as strong (16,200 N: what a
// joint holds goes with the face it joins). The ring stands where the brick walls stood, its outside on their outside; five courses, 1.85 m to the top, for
// the brick walls' 1.8 m (version 136 laid 0.4 m cubes, 2.07 m high). Coldsnap's pitched roof of stone gables, ridge beam and roof plates is not laid: the yard is seen from above
// and a roof would hide the room, so the bare rafters the brick shed had lie across the top. walls: the brick walls the layout set down (back, two sides, two
// fronts beside the doorway), read for where the building and its doorway are. Sizes beyond coldsnap's are my choice.
const SBLDG = { hcs: 0.18, pitch: 0.3735, mass: 9.1, breakF: 1.62e4, ny: 5, roofKg: 800 / 38.4, roofHy: 0.09 }; // roofKg: coldsnap's hangar roof, 800 kg over (2 x 2.9 m) x (2 x 3.31 m)
function stoneBldg(g, ent, walls, noRoof, courses) {
  const w = g.w,
    s = g.s,
    P = SBLDG.pitch,
    hc = SBLDG.hcs,
    ux = 2 * BRICK.hx + MORTAR.joint,
    t = BRICK.hz;
  // the brick walls' outer box
  let x0 = 1e9,
    z0 = 1e9,
    x1 = -1e9,
    z1 = -1e9;
  const ends = walls.map((q) => {
    const hl = (q.n * ux - MORTAR.joint) / 2;
    const ex = Math.abs(q.ax) * hl + Math.abs(q.az) * t,
      ez = Math.abs(q.az) * hl + Math.abs(q.ax) * t;
    x0 = Math.min(x0, q.x - ex);
    x1 = Math.max(x1, q.x + ex);
    z0 = Math.min(z0, q.z - ez);
    z1 = Math.max(z1, q.z + ez);
    return [q.x - ex, q.z - ez, q.x + ex, q.z + ez];
  });
  const cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2,
    nx = Math.max(3, Math.floor((x1 - x0 - 2 * hc) / (2 * hc)) + 1),
    nz = Math.max(3, Math.floor((z1 - z0 - 2 * hc) / (2 * hc)) + 1),
    Px = (x1 - x0 - 2 * hc) / (nx - 1), // the pitch each way, so the ring's outside is the brick walls' outside exactly: the joints open a little (0 to 6 cm) to fit
    Pz = (z1 - z0 - 2 * hc) / (nz - 1),
    Py = P,
    ny = courses || SBLDG.ny; // (version 185) courses: a taller building than the station's (places.js, the farm's barn)
  // the doorway: the gap between the two front walls (walls 3 and 4), on the face they stand on
  const fa = walls[3],
    alongX = Math.abs(fa.ax) > 0.5,
    fz = alongX ? fa.z : fa.x,
    lo = alongX ? Math.min(ends[3][2], ends[4][2]) : Math.min(ends[3][3], ends[4][3]),
    hi = alongX ? Math.max(ends[3][0], ends[4][0]) : Math.max(ends[3][1], ends[4][1]),
    side = fz < (alongX ? cz : cx) ? 0 : 1; // the low face or the high one
  const Wd = { id: (s.stones || (s.stones = [])).length, x: cx, z: cz, ax: 1, az: 0, n: nx, h: ny, bs: [], js: [], bldg: 1, nx, nz },
    at = {},
    sx = (i) => cx + (i - (nx - 1) / 2) * Px,
    sz = (k) => cz + (k - (nz - 1) / 2) * Pz;
  for (let i = 0; i < nx; i++)
    for (let k = 0; k < nz; k++) {
      const perim = i === 0 || i === nx - 1 || k === 0 || k === nz - 1;
      if (!perim) continue;
      const onDoor = alongX ? k === (side ? nz - 1 : 0) && i > 0 && i < nx - 1 : i === (side ? nx - 1 : 0) && k > 0 && k < nz - 1,
        u = alongX ? sx(i) : sz(k);
      if (onDoor && u > lo - hc && u < hi + hc) continue; // the doorway, open the whole height
      for (let iy = 0; iy < ny; iy++) {
        const b = w.addBox(sx(i), hc + 0.01 + iy * Py, sz(k), hc, hc, hc, SBLDG.mass, {
            kind: K.CRATE,
            friction: MASON.mu,
            restitution: MASON.re,
            shun: ZGRP,
          }),
          e = ent({ t: 'stone', b, st: ST.OK, sw: Wd.id });
        w.I[b * NI + IO.OW] = e.id;
        w.I[b * NI + IO.FL] |= FL.F_SLEEP;
        at[i + ',' + iy + ',' + k] = b;
        Wd.bs.push(b);
      }
    }
  for (const key in at) {
    const [i, iy, k] = key.split(',').map(Number),
      b = at[key];
    for (const nb of [at[i + 1 + ',' + iy + ',' + k], at[i + ',' + (iy + 1) + ',' + k], at[i + ',' + iy + ',' + (k + 1)]])
      if (nb != null) Wd.js.push([w.weld(b, nb, SBLDG.breakF), b, nb]);
  }
  // (version 144) THE ROOF, as coldsnap roofs a building (sim.js, T4 THE SLAB): one rigid plate sized inside the ring with a 2 cm joint, its top level with the
  // ring's, welded to every stone of the top two courses. Coldsnap's is 800 kg over its hangar's 38 m2, 0.4 m thick for its 0.8 m stones: here the same weight a
  // square metre (SBLDG.roofKg) and the thickness scaled with the stones. Each weld is made at the stone's inside face, where the plate bears on it. It counts
  // as one of the building's stones, so its welds break, it falls and it strikes as they do. (version 178) noRoof: a building whose roof has gone (places.js),
  // left open to the sky so the room can be seen from above; the bare rafters lie across it instead (masonry.js shedBuild).
  if (!noRoof) {
    const shx = ((nx - 1) / 2) * Px - hc - 0.02,
      shz = ((nz - 1) / 2) * Pz - hc - 0.02,
      rhy = SBLDG.roofHy,
      ry = hc + 0.01 + (ny - 1) * Py + hc - rhy,
      b = w.addBox(cx, ry, cz, shx, rhy, shz, SBLDG.roofKg * 4 * shx * shz, {
        kind: K.CRATE,
        friction: MASON.mu,
        restitution: MASON.re,
        shun: ZGRP,
      }),
      e = ent({ t: 'stone', b, st: ST.OK, sw: Wd.id, roof: 1 });
    w.I[b * NI + IO.OW] = e.id;
    w.I[b * NI + IO.FL] |= FL.F_SLEEP;
    Wd.bs.push(b);
    Wd.roof = b;
    const F = w.F;
    for (const key in at) {
      const iy = +key.split(',')[1];
      if (iy < ny - 2) continue;
      const sb = at[key],
        px = F[sb * S + O.PX],
        pz = F[sb * S + O.PZ],
        dx = cx - px,
        dz = cz - pz,
        ins = Math.abs(dx) / Math.max(1e-6, shx) > Math.abs(dz) / Math.max(1e-6, shz), // which inside face looks at the plate
        fx = ins ? px + Math.sign(dx) * hc : px,
        fz = ins ? pz : pz + Math.sign(dz) * hc;
      Wd.js.push([w.joint(sb, b, fx, F[sb * S + O.PY], fz, SBLDG.breakF, undefined, true), sb, b]);
    }
  }
  stoneCount(g, Wd);
  s.stones.push(Wd);
  // for the rafters: the top of the ring, and half the building across less a few centimetres, so each rafter's ends rest on the stones
  Wd.top = hc + 0.01 + (ny - 1) * Py + hc;
  Wd.span = [(x1 - x0) / 2 - 0.05, (z1 - z0) / 2 - 0.05];
  return Wd;
}
// (version 136) how many welds each stone has: while it has any, the dead's world holds it fixed and hands their push to it (zombie-body.js mechAfter)
function stoneCount(g, Wd) {
  const s = g.s,
    I = g.w.I;
  for (const q of Wd.js) g.w.jx.push(q[0]), g.w.jxs.add(q[0]); // and each weld gets coldsnap's passes, and holds the stones square (core.js)
  for (const q of Wd.js)
    for (const b of [q[1], q[2]]) {
      const e = s.ents[I[b * NI + IO.OW]];
      if (e) e.nw = (e.nw | 0) + 1;
    }
}
// (version 136) the free-standing brick wall, laid as a coldsnap field wall in its place: as many stones long as the brick wall was long, as many courses as
// its height holds, its far face where the brick wall's far face was, so the two of the dead behind it stand where they stood.
function stoneFree(g, ent, q) {
  const ux = 2 * BRICK.hx + MORTAR.joint,
    len = q.n * ux - MORTAR.joint,
    n = Math.max(1, Math.round(len / MASON.pitch)),
    h = Math.max(1, Math.round((q.courses * (2 * BRICK.hy + MORTAR.joint)) / MASON.pitch)),
    back = BRICK.hz - MASON.hcs; // its middle this far toward -z, so its +z face is the brick wall's
  return stoneWallBuild(g, ent, q.x, q.z + back, q.ax, q.az, n, h); // the free wall runs east to west (yard-layout.js) and the dead stand on its +z side
}
// where they stand: coldsnap's count of walls, each on open, level ground the layout has not kept for the road, the forecourt or the station, clear of everything
// already set down and of the dead, and not between him and his jeep. From their own seeded stream, so nothing else on the map moves.
function stonePlace(g, ent) {
  const w = g.w,
    s = g.s,
    M = g.M,
    I = w.I,
    R = YARD / 2,
    rk = new RNG((s.seed ^ 0x570e) >>> 0),
    res = (M.lay && M.lay.res) || [];
  const clear = (x0, z0, x1, z1) => {
    if (hillIn(M, (x0 + x1) / 2, (z0 + z1) / 2, Math.max(x1 - x0, z1 - z0) / 2 + 0.5)) return false;
    if (res.some((o) => x1 > o[0] && x0 < o[2] && z1 > o[1] && z0 < o[3])) return false;
    for (let i = 0; i < w.n; i++) {
      const fl = I[i * NI + IO.FL];
      if (!(fl & FL.F_ACTIVE) || isGnd(I[i * NI + IO.KD])) continue;
      const k = i * 6,
        A = w.AB;
      if (A[k] < x1 && A[k + 3] > x0 && A[k + 2] < z1 && A[k + 5] > z0 && A[k + 4] > 0.05) return false;
    }
    for (const q of M.lay.z || []) if (q[0] > x0 - 1 && q[0] < x1 + 1 && q[1] > z0 - 1 && q[1] < z1 + 1) return false;
    const S0 = M.start;
    if (S0 && S0[0] > x0 - 3 && S0[0] < x1 + 3 && S0[1] > z0 - 3 && S0[1] < z1 + 3) return false;
    if (M.gate && Math.abs(M.gate[0] - (x0 + x1) / 2) < 6 && M.gate[1] - (z0 + z1) / 2 < 8) return false; // the way out stays open
    return true;
  };
  const want = STONEW.count[0] + Math.floor(rk.range(0, 1) * (STONEW.count[1] - STONEW.count[0] + 1));
  let made = 0;
  for (let k = 0; k < 400 && made < want; k++) {
    const n = STONEW.n[0] + Math.floor(rk.range(0, 1) * (STONEW.n[1] - STONEW.n[0] + 1)),
      h = STONEW.courses[0] + Math.floor(rk.range(0, 1) * (STONEW.courses[1] - STONEW.courses[0] + 1)),
      len = n * MASON.pitch,
      along = rk.range(0, 1) < 0.5,
      ax = along ? 1 : 0,
      az = along ? 0 : 1,
      x = Math.round(rk.range(-R + 3, R - 3) * 10) / 10,
      z = Math.round(rk.range(-R + 3, R - 3) * 10) / 10,
      rad = len / 2 + 1; // coldsnap's footprint: a circle of half the length and a metre round the middle
    if (Math.abs(x) + rad > R - 0.5 || Math.abs(z) + rad > R - 0.5) continue;
    if (!clear(x - rad, z - rad, x + rad, z + rad)) continue;
    if ((s.stones || []).some((Wd) => Math.hypot(Wd.x - x, Wd.z - z) < rad + (Wd.n * MASON.pitch) / 2 + 2)) continue; // coldsnap: rad + the other's half size + 2
    stoneWallBuild(g, ent, x, z, ax, az, n, h);
    made++;
  }
}
// once a step, after the world's step: a stone whose weld has broken is falling (coldsnap: fallingSince, set by weldBreakPass), and what the stones bear on
// him or strike him with (coldsnap's rule above; he is one box, as coldsnap's men are)
// (version 141) the burst of a charge or a grenade at a stone wall: where its peak pressure passes MORTAR.shatter, as at a brick wall (masonry.js wallBlast),
// the push differs too much from one stone to the next for the welds to share it, and the weld of every stone that lies there is gone from the first
// instant. (Without it the burst pushed every stone of a building alike, the welds carried it, and a charge at the shed slid the shed a metre whole.)
function stoneBlast(g, x, y, z, kpa) {
  const s = g.s,
    w = g.w,
    F = w.F;
  if (!s.stones) return;
  const at = (b) => kpa(Math.hypot(F[b * S + O.PX] - x, F[b * S + O.PY] - y, F[b * S + O.PZ] - z)) >= MORTAR.shatter;
  for (const Wd of s.stones)
    for (const q of Wd.js) if (!q[3] && w.JI[q[0] * C.JNI + C.JALIVE] && (at(q[1]) || at(q[2]))) w.JI[q[0] * C.JNI + C.JALIVE] = 0;
}
function stoneStep(g) {
  const s = g.s,
    w = g.w;
  if (!s.stones) return;
  for (const Wd of s.stones)
    for (const q of Wd.js) {
      if (q[3] || w.JI[q[0] * C.JNI + C.JALIVE]) continue;
      q[3] = 1;
      for (const b of [q[1], q[2]]) {
        const e = s.ents[w.I[b * NI + IO.OW]];
        if (e) {
          e.fallAt = s.steps | 0;
          e.nw = Math.max(0, (e.nw | 0) - 1);
        }
      }
    }
  const o = op(g);
  if (!o || !alive(o)) return;
  const F = w.F,
    CI = w.CI,
    CF = w.CF,
    hy = F[o.b * S + O.HY],
    oy = F[o.b * S + O.PY],
    down = o.stance === STANCE.PRONE,
    agg = new Map();
  let bury = false;
  for (let c = 0; c < w.nc; c++) {
    let a = CI[c * 2],
      b = CI[c * 2 + 1];
    const aS = a < 0,
      bS = b < 0;
    if (aS) a = -1 - a;
    if (bS) b = -1 - b;
    if (a !== o.b && b !== o.b) continue;
    const ob = a === o.b ? b : a,
      e = s.ents[w.I[ob * NI + IO.OW]];
    if (!e || e.t !== 'stone' || (ob === a ? aS : bS)) continue; // a stone asleep harms nothing
    const jn = CF[c * C.CS + C.C_JN];
    if (!(jn > 0)) continue;
    agg.set(ob, (agg.get(ob) || 0) + jn);
    if (jn / DT > CSHARM.buryN && F[ob * S + O.PY] > oy + (down ? CSHARM.downZ : CSHARM.headZ * hy)) bury = true;
  }
  for (const [ob, jn] of agg) {
    const e = s.ents[w.I[ob * NI + IO.OW]],
      dv = jn * F[o.b * S + O.IM];
    if (e.fallAt == null || s.steps - e.fallAt > CSHARM.fallS * 60 || dv <= CSHARM.killDv) continue;
    opWound(g, opBody(o), 'torso', Math.round((100 * dv * 20) / 30), 0, 'collapse');
    if (!alive(o)) return;
  }
  o.buryT = bury ? (o.buryT || 0) + DT : Math.max(0, (o.buryT || 0) - 2 * DT);
  if (o.buryT > CSHARM.buryS) {
    radio(g, 'YOU', 'Buried under the stones.');
    killEnt(g, o, 'buried');
  }
}
// in the dead's own world, once for each of its steps (from masonry.js wallTouch): what each falling stone did to each of the dead, all their parts together
function stoneTouch(g, zw) {
  const s = g.s,
    w = g.w;
  if (!s.stones) return;
  const dts = (zw.dt * MS) / MRS,
    agg = new Map();
  for (const c of zw.contacts) {
    const pr = c.b,
      lk = c.a;
    if (!pr || pr.ext == null || !(c.pn > 0) || !lk || !lk._zm || c.fz || !pr.dyn) continue; // a stone asleep is fixed in the dead's world, and harms nothing
    const be = s.ents[w.I[pr.ext * NI + IO.OW]];
    if (!be || be.t !== 'stone') continue;
    const m = lk._zm,
      J = c.pn * MS3 * MRS,
      key = m.eid * 100000 + pr.ext;
    let A = agg.get(key);
    if (!A) agg.set(key, (A = { m, be, J: 0 }));
    A.J += J;
    if (J / dts > CSHARM.buryN) {
      const fallen = Mx.mechFallen(m),
        ref = fallen ? lk.pos.y * MS + CSHARM.downZ : m.hull.pos.y * MS + CSHARM.headZ * 0.86;
      if (w.F[pr.ext * S + O.PY] > ref) m._buryN = s.steps | 0;
    }
  }
  for (const A of agg.values()) {
    const m = A.m,
      ze = s.ents[m.eid];
    if (!ze || !alive(ze)) continue;
    if (!m._kg) m._kg = m.links.reduce((p, b) => p + b.mass * MS3, 0);
    const dv = A.J / m._kg;
    if (A.be.fallAt == null || s.steps - A.be.fallAt > CSHARM.fallS * 60) continue;
    if (dv > CSHARM.killDv) {
      stoneKill(g, ze, m, 'struck');
      continue;
    }
    if (dv > CSHARM.floorDv) knockDown(g, ze);
  }
}
// once a step: the burial clock of each of the dead
function stoneBury(g) {
  const s = g.s;
  if (!s.stones || !s.zw) return;
  for (const m of s.zw.mechs) {
    const ze = m.eid != null ? s.ents[m.eid] : null;
    if (!ze || !alive(ze)) continue;
    const on = m._buryN === (s.steps | 0) || m._buryN === (s.steps | 0) - 1;
    m._buryT = on ? (m._buryT || 0) + DT : Math.max(0, (m._buryT || 0) - 2 * DT);
    if (m._buryT > CSHARM.buryS) stoneKill(g, ze, m, 'buried');
  }
}
function stoneKill(g, ze, m, how) {
  if (m.frozen) zFreeze(g, ze, false);
  ze.st = ST.DOWN; // as a load that finishes one does (rigs.js)
  ze.act = null;
  ze.plan = null;
  ze.cause = 'wounds';
  ze.stoneKill = how;
  zAfter(g, ze, m, zCr(m));
  const T = ze.crush || (ze.crush = { n: 0, J: 0, at: 0 });
  T.n++;
  T.at = g.s.steps | 0;
}
