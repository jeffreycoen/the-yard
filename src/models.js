// ===== models.js : (trial models, ?models=real) sculpted meshes for the dead, the survivor and the jeep, each riding on the physics body it belongs to. =====
// Drawing only: every mesh sits inside the frame of one real body and follows it; nothing here is seen by the game.
(function (G) {
  'use strict';
  const SC = G.sculpt;
  if (!SC) return;
  const { Geo, noise3, fbm, curve, sm, rotFn } = SC;
  const PI = Math.PI;
  // materials the trial shader knows (render.js): 18 skin, 10 cloth, 17 gear, 9 metal, 21 dead skin, 22 worn cloth, 23 leather and rubber, 24 wet blood, 25 bone and teeth, 26 eye, 27 hair
  const M = { SKIN: 18, CLOTH: 10, GEAR: 17, METAL: 9, DSKIN: 21, WCLOTH: 22, LEATH: 23, BLOOD: 24, BONE: 25, EYE: 26, HAIR: 27, GLASS: 28, PAINT: 20, TYRE: 29 };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const C = (c, m) => [c[0], c[1], c[2], m];
  const cache = new Map();
  function get(R, key, build) {
    let id = cache.get(key);
    if (id === undefined) {
      const g = build();
      id = g.upload(R);
      cache.set(key, id);
      G.models.tris[key] = g.tris();
    }
    return id;
  }
  // worn cloth: grime rising from the hem, darker in the folds, stains
  function grime(col, P, seed, k) {
    const n = fbm(P[0] * 18 + seed, P[1] * 18, P[2] * 18 + seed * 0.7, 3),
      d = fbm(P[0] * 6 - seed, P[1] * 5, P[2] * 6, 2);
    let c = mul(col, 0.82 + 0.3 * n);
    c = mix(c, [0.16, 0.14, 0.11], sm(0.55, 0.75, d) * 0.45 * (k == null ? 1 : k));
    return c;
  }
  // folds: soft creases running round a limb, broken up along it
  const folds = (x, y, z, a, v, amp, f) =>
    amp * (Math.sin(y * (f || 55) + 2.3 * noise3(x * 9, y * 4, z * 9)) * 0.6 + (noise3(x * 30, y * 22, z * 30) - 0.5) * 0.8);
  // dead skin: grey-green, mottled with livid patches and darker veins
  function dskin(SK, P, seed) {
    const m = fbm(P[0] * 25 + seed, P[1] * 25, P[2] * 25, 3),
      lv = fbm(P[0] * 7 + 3 + seed, P[1] * 7, P[2] * 7, 2),
      vn = Math.abs(noise3(P[0] * 40 + seed, P[1] * 14, P[2] * 40) - 0.5);
    let c = mul(SK, 0.55 + 0.45 * m);
    c = mix(c, [0.3, 0.33, 0.24], sm(0.45, 0.7, fbm(P[0] * 11 - seed, P[1] * 11, P[2] * 11, 2)) * 0.45); // greenish rot in patches
    c = mix(c, [0.36, 0.25, 0.32], sm(0.58, 0.72, lv) * 0.6);
    c = mix(c, [0.2, 0.24, 0.3], sm(0.04, 0.0, vn) * 0.55);
    return c;
  }
  const BLOOD = [0.2, 0.32, 0.05], // its blood is green in this game
    BLOODD = [0.08, 0.13, 0.02],
    BONE = [0.8, 0.76, 0.64],
    DARK = [0.05, 0.04, 0.035];

  // ================= THE DEAD =================
  // i is the part's place in its body (zombie-body.js): 0 hips, 1-6 left leg (hip ball, hip ball, thigh, shin, ankle, foot), 7-12 the right,
  // 13 chest, 14/15 upper arms, 16 head, 17/18 the hunched back, 19/20 forearms with hands, 21/22 shoulder balls, 23 waist
  function zombie(R, i, LK, key, hx, hy, hz) {
    const left = i >= 1 && i <= 6,
      li = i > 6 && i < 13 ? i - 6 : i,
      sd = left ? -1 : 1, // which side the part is on, for mirroring the decoration
      seed = (key % 97) * 1.37,
      SK = LK.SK,
      TR = LK.TR,
      cl = LK.cl | 0,
      VEST = [0.86, 0.42, 0.06],
      CT = cl === 2 ? VEST : cl === 3 ? LK.SH : LK.CT,
      SL = cl >= 2 ? LK.SH : LK.CT;
    return get(R, 'z' + key + ':' + i, () => {
      const g = new Geo();
      if (i === 0) {
        // PELVIS IN TROUSERS: belt, fly, back pockets, the shirt tail hanging out at the back, a dark stain down the front
        const pf = curve([
          [0, 0.11, 0.09, 0, 0.0],
          [0.3, 0.15, 0.105, 0, 0.0],
          [0.7, 0.152, 0.1, 0, 0.0],
          [1, 0.148, 0.098, 0, 0.0],
        ]);
        g.loft({
          y0: -hy * 0.62,
          y1: hy * 1.12,
          nu: 28,
          nv: 14,
          prof: (v) => pf(v),
          shape: (a) => 1 - 0.04 * Math.max(0, Math.sin(a)),
          disp: (x, y, z, a, v) => folds(x, y, z, a, v, 0.0025, 70),
          col: (u, v, P) => {
            if (v > 0.74 && v < 0.84) return C([0.1, 0.08, 0.06], M.LEATH);
            if (P[2] > 0.06 && Math.abs(P[0]) < 0.03 && v > 0.45 && v < 0.8) return C(mul(TR, 0.7), M.WCLOTH);
            let c = grime(TR, P, seed);
            if (P[2] > 0 && P[0] > 0 && fbm(P[0] * 9, P[1] * 9, 2, 2) > 0.52) c = mix(c, BLOODD, 0.6);
            return C(c, M.WCLOTH);
          },
        });
        g.rbox([0, hy * 0.72, 0.1], [0.022, 0.016, 0.006], () => C([0.5, 0.47, 0.4], M.METAL), 4); // buckle
        // shirt tail behind
        g.surf(
          10,
          4,
          (u, v) => {
            const x = (u - 0.5) * 0.28,
              y = hy * (0.55 - v * 0.9);
            return [x, y, -0.118 - 0.012 * v - 0.004 * Math.sin(u * 17)];
          },
          (u, v, P) => C(grime(LK.SH, P, seed + 3), M.WCLOTH),
          false,
          false,
        );
      } else if (li === 3) {
        // THIGH: a full thigh in the trouser leg, folds bunching at the knee; on the left a tear shows the bitten skin beneath
        const pf = curve([
          [0, 0.05, 0.056, 0.003, 0.004],
          [0.2, 0.056, 0.062, 0.0, 0.01],
          [0.55, 0.07, 0.074, 0.0, 0.008],
          [0.82, 0.08, 0.082, -0.004 * sd, 0.0],
          [1, 0.082, 0.082, -0.01 * sd, -0.004],
        ]);
        g.loft({
          y0: -hy * 1.15,
          y1: hy * 1.38,
          nu: 22,
          nv: 18,
          prof: pf,
          shape: (a, v) => 1 + 0.07 * Math.max(0, Math.sin(a)) * sm(0.2, 0.7, v),
          disp: (x, y, z, a, v) => folds(x, y, z, a, v, 0.0035 * (1.2 - v), 60),
          col: (u, v, P) => {
            const tear = left && P[2] > 0.02 && Math.abs(P[1] + hy * 0.35) < 0.07 && Math.abs(P[0] - 0.02) < 0.05 + 0.02 * noise3(P[0] * 60, P[1] * 60, 1);
            if (tear) {
              const w = Math.hypot(P[0] - 0.02, (P[1] + hy * 0.38) * 1.5) < 0.03;
              return w ? C(mix(BLOOD, [0.35, 0.08, 0.06], 0.4), M.BLOOD) : C(dskin(SK, P, seed), M.DSKIN);
            }
            return C(grime(TR, P, seed, 0.6), M.WCLOTH);
          },
        });
      } else if (li === 4) {
        // SHIN: a calf behind, a shinbone edge in front; the left trouser leg torn away to the knee, the leg bare and bitten to the bone
        const pf = curve([
          [0, 0.034, 0.04, 0, 0.004],
          [0.25, 0.038, 0.044, 0, -0.002],
          [0.65, 0.048, 0.058, 0, -0.012],
          [0.88, 0.048, 0.054, 0, -0.006],
          [1, 0.05, 0.054, 0, 0.002],
        ]);
        const bare = left;
        g.loft({
          y0: -hy * 1.05,
          y1: hy * 1.3,
          nu: 22,
          nv: 18,
          prof: pf,
          shape: (a) => 1 + 0.1 * Math.max(0, -Math.sin(a)) - 0.06 * Math.pow(Math.max(0, Math.sin(a)), 4),
          disp: bare
            ? (x, y, z) => (noise3(x * 50, y * 50, z * 50) - 0.5) * 0.002
            : (x, y, z, a, v) => folds(x, y, z, a, v, 0.003, 50) + 0.008 * sm(0.0, -0.2, -v + 0.1),
          col: (u, v, P) => {
            if (!bare) return C(grime(mul(TR, 0.95), P, seed + 1, 1.2), M.WCLOTH);
            if (v > 0.86) {
              // the ragged edge of the torn trouser leg
              return v > 0.9 + 0.05 * noise3(u * 30, 1, 2) ? C(grime(TR, P, seed), M.WCLOTH) : C(mul(TR, 0.55), M.WCLOTH);
            }
            const bite = Math.hypot(P[0] - 0.01, (P[1] - 0.02) * 0.7, Math.max(0, 0.05 - P[2])) < 0.035;
            if (bite && P[2] > 0.02) {
              const bone = Math.abs(P[0] - 0.01) < 0.008 && P[2] > 0.035;
              return bone ? C(BONE, M.BONE) : C(mix(BLOOD, [0.35, 0.07, 0.06], 0.5), M.BLOOD);
            }
            return C(dskin(SK, P, seed), M.DSKIN);
          },
        });
      } else if (li === 6) {
        // FOOT: the right in a worn laced shoe; the left bare, swollen and dark at the toes
        if (!left) {
          const pf = curve([
            [0, 0.034, 0.03, 0, -0.012],
            [0.25, 0.046, 0.04, 0, -0.008],
            [0.6, 0.05, 0.042, 0, -0.004],
            [0.85, 0.046, 0.032, 0, -0.008],
            [1, 0.03, 0.018, 0, -0.016],
          ]);
          // along z: built as a loft along y then turned so y runs heel to toe
          const m0 = g.mark();
          g.loft({
            y0: -hz * 1.02,
            y1: hz * 1.04,
            nu: 22,
            nv: 16,
            prof: (v) => {
              const q = pf(v);
              return [q[0], q[1], q[2], q[3]];
            },
            shape: (a) => 1 - 0.25 * Math.max(0, -Math.sin(a)) * 0.6,
            col: (u, v, P) => {
              const sole = P[2] < -0.022;
              if (sole) return C([0.05, 0.045, 0.04], M.TYRE);
              const lace = Math.abs(P[0]) < 0.015 && P[2] > 0.015 && v > 0.35 && v < 0.7 && Math.sin(v * 90) > 0.2;
              return lace ? C([0.38, 0.34, 0.27], M.WCLOTH) : C(mul([0.12, 0.09, 0.07], 0.8 + 0.4 * fbm(P[0] * 30, P[1] * 30, P[2] * 30, 2)), M.LEATH);
            },
          });
          g.xform(m0, (P) => [P[0], P[2] + hy * 0.15, P[1]]); // y (heel to toe) onto z, the sole down
        } else {
          const pf = curve([
            [0, 0.028, 0.026, 0, -0.01],
            [0.3, 0.04, 0.032, 0, -0.008],
            [0.7, 0.046, 0.022, 0, -0.016],
            [1, 0.042, 0.012, 0, -0.02],
          ]);
          const m0 = g.mark();
          g.loft({
            y0: -hz * 0.95,
            y1: hz * 0.7,
            nu: 18,
            nv: 12,
            prof: pf,
            col: (u, v, P) => C(mix(dskin(mul(SK, 0.85), P, seed), [0.22, 0.14, 0.2], sm(0.5, 1, v) * 0.6), M.DSKIN),
          });
          g.xform(m0, (P) => [P[0], P[2] + hy * 0.1, P[1]]);
          for (let t = 0; t < 5; t++) {
            const x = -0.032 + t * 0.016,
              r = t === 0 ? 0.012 : 0.009 - t * 0.0006;
            g.ell([x * sd, -hy * 0.55, hz * 0.78 - Math.abs(t - 1) * 0.008], [r, r * 0.8, r * 1.4], (u, v, P) => C([0.25, 0.16, 0.22], M.DSKIN), { nu: 8, nv: 6 });
          }
        }
      } else if (li === 1 || li === 2 || li === 5) {
        // the hip and ankle balls: hidden in the trousers or the ankle
        const bare = left && li === 5;
        g.ell([0, 0, 0], [hx * 0.92, hy * 0.92, hz * 0.92], (u, v, P) => (bare ? C(dskin(SK, P, seed), M.DSKIN) : li === 5 ? C([0.12, 0.09, 0.07], M.LEATH) : C(grime(TR, P, seed), M.WCLOTH)), { nu: 12, nv: 8 });
      } else if (i === 13) {
        // CHEST: a lean ribcage under a stained shirt, collarbones and a stringy neck; the coat (or vest, or braces) open over it; a bite torn into the right shoulder
        const pf = curve([
          [0, 0.145, 0.1, 0, 0.0],
          [0.3, 0.155, 0.108, 0, 0.004],
          [0.6, 0.18, 0.118, 0, 0.006],
          [0.8, 0.215, 0.112, 0, -0.002],
          [0.9, 0.2, 0.095, 0, -0.008],
          [0.97, 0.12, 0.07, 0, -0.012],
          [1, 0.06, 0.05, 0, -0.012],
        ]);
        const y0 = -hy * 1.25,
          y1 = hy * 1.2;
        g.loft({
          y0,
          y1,
          nu: 30,
          nv: 20,
          prof: pf,
          shape: (a, v) => 1 - 0.1 * Math.max(0, -Math.sin(a)) * (1 - v) + 0.05 * Math.pow(Math.abs(Math.cos(a)), 6) * sm(0.6, 0.9, v),
          disp: (x, y, z, a, v) => folds(x, y, z, a, v, 0.0025, 45) + (z > 0 ? 0.002 * Math.sin(y * 140) * sm(0.2, 0.6, v) * (1 - sm(0.7, 0.85, v)) : 0),
          col: (u, v, P) => {
            const rib = P[2] > 0.06 && P[0] > 0.0 && P[0] < 0.1 && P[1] > -0.06 && P[1] < 0.07; // the shirt torn over the ribs
            if (rib) {
              const r = Math.sin(P[1] * 150) > 0.35;
              return r ? C(mix(BONE, SK, 0.4), M.BONE) : C(mix(BLOODD, [0.18, 0.06, 0.06], 0.4), M.BLOOD);
            }
            if (cl !== 3 && v > 0.72 && Math.abs(P[0]) > 0.085) return C(grime(CT, P, seed + 5, 1.2), M.WCLOTH); // the shoulders, under the coat's yoke
            const sh = Math.hypot(P[0] - 0.13, P[1] - hy * 0.85, P[2] - 0.04) < 0.055;
            if (sh) return C(mix(BLOOD, [0.3, 0.06, 0.05], 0.5 * noise3(P[0] * 80, P[1] * 80, 1)), M.BLOOD);
            let c = grime(LK.SH, P, seed + 2);
            if (P[2] > 0 && fbm(P[0] * 7 + 1, P[1] * 7, P[2] * 7, 2) > 0.55) c = mix(c, BLOOD, 0.55); // green stains run down the front
            return C(c, M.WCLOTH);
          },
        });
        // neck
        g.loft({
          y0: hy * 0.9,
          y1: hy * 1.75,
          nu: 14,
          nv: 6,
          capped: false,
          prof: () => [0.045, 0.048, 0, 0.012],
          shape: (a) => 1 + 0.12 * Math.pow(Math.max(0, Math.sin(a)), 8),
          col: (u, v, P) => C(dskin(SK, P, seed), M.DSKIN),
        });
        // the outer layer, open at the front
        if (cl !== 3) {
          // an open coat hanging from the shoulders past the hips: wider apart at the hem, closing to a collar at the neck, the edges turned back as lapels
          const cf = curve([
            [0, 0.19, 0.15, 0, 0.004],
            [0.3, 0.172, 0.128, 0, 0.0],
            [0.55, 0.188, 0.138, 0, 0.004],
            [0.75, 0.214, 0.135, 0, 0.0],
            [0.87, 0.205, 0.118, 0, -0.006],
            [0.95, 0.165, 0.105, 0, -0.012],
            [1, 0.1, 0.075, 0, -0.014],
          ]);
          const yc0 = -0.33,
            yc1 = y1 + 0.012,
            gapAt = (v) => (cl === 2 ? 0.55 : 0.85) - 0.55 * sm(0.4, 1, v) + 0.12 * sm(0.3, 0, v);
          g.surf(
            34,
            22,
            (u, v) => {
              const gp = gapAt(v),
                a = PI / 2 + gp / 2 + u * (2 * PI - gp),
                q = cf(v),
                y = yc0 + (yc1 - yc0) * v + (v < 0.05 ? 0.012 * (noise3(u * 40, 1, seed) - 0.5) : 0) - 0.025 * Math.cos(a) ** 2 * sm(0.8, 1, v), // the shoulders slope a little from the collar
                edge = Math.min(u, 1 - u),
                lap = v > 0.5 && v < 0.97 && edge < 0.05 ? 0.008 : 0,
                fl = folds(Math.cos(a), y, Math.sin(a), a, v, 0.005 * (1.4 - v), 30) + lap;
              return [Math.cos(a) * (q[0] + fl), y, Math.sin(a) * (q[1] + fl) + q[3]];
            },
            (u, v, P) => {
              if (cl === 2 && Math.abs(P[1] + 0.01) < 0.016) return C([0.82, 0.82, 0.74], M.GEAR); // the vest's pale band
              const edge = Math.min(u, 1 - u);
              let c = grime(CT, P, seed + 5, 1.2);
              if (v > 0.5 && edge < 0.05) c = mul(c, 0.78); // the lapel's underside
              if (v < 0.25) c = mix(c, [0.2, 0.17, 0.12], (0.25 - v) * 2.2 * fbm(P[0] * 14, P[1] * 14, P[2] * 14, 2)); // mud on the hem
              return C(c, M.WCLOTH);
            },
            false,
            false,
            true,
          );
          if (cl === 1)
            g.ell([0, hy * 1.15, -0.1], [0.12, 0.05, 0.065], (u, v, P) => C(grime(mul(CT, 0.8), P, seed + 9), M.WCLOTH), {
              deform: (P) => [P[0], P[1] + folds(P[0], P[1], P[2], 0, 0, 0.006, 80), P[2]],
            }); // the hood, down on its back
        } else
          for (const s of [-1, 1])
            for (const fb of [-1, 1])
              g.surf(
                2,
                10,
                (u, v) => {
                  const x = s * (0.07 + u * 0.03),
                    y = y0 + (y1 - y0) * v,
                    q = pf(v);
                  return [x, y, fb * (q[1] * Math.sqrt(Math.max(0.05, 1 - (x / q[0]) ** 2)) + 0.004)];
                },
                () => C([0.13, 0.1, 0.08], M.LEATH),
                false,
                false,
                fb < 0 ? s > 0 : s < 0,
              ); // braces
      } else if (i === 14 || i === 15) {
        // UPPER ARM: a wasted arm in its sleeve, the sleeve torn ragged at the elbow, grey skin below
        const pf = curve([
          [0, 0.03, 0.033, 0, 0],
          [0.3, 0.036, 0.04, 0, 0.003],
          [0.7, 0.044, 0.05, 0, 0.0],
          [0.92, 0.05, 0.054, 0, -0.004],
          [1, 0.045, 0.048, 0, -0.005],
        ]);
        g.loft({
          y0: -hy * 1.08,
          y1: hy * 1.2,
          nu: 16,
          nv: 14,
          prof: pf,
          col: (u, v, P) => (v > 0.88 ? C(grime(SL, P, seed + i, 1.1), M.WCLOTH) : C(dskin(SK, P, seed + i), M.DSKIN)), // the top, where it meets the shoulder, is under the sleeve
        });
        const hem = (u) => (LK.ls ? 0.0 : 0.32 + 0.08 * noise3(u * 9, 3, i));
        g.surf(
          18,
          10,
          (u, v) => {
            const a = -u * 2 * PI,
              vv = hem(u) + (1 - hem(u)) * v,
              q = pf(vv),
              y = -hy * 1.05 + 2.1 * hy * vv,
              fl = folds(Math.cos(a), y, Math.sin(a), a, vv, 0.004, 60) + 0.007;
            return [Math.cos(a) * (q[0] + fl), y, Math.sin(a) * (q[1] + fl)];
          },
          (u, v, P) => C(grime(SL, P, seed + i, 1.1), M.WCLOTH),
          true,
          false,
        );
        // the shoulder cap: a rounded deltoid under the sleeve, so the arm meets the coat without a flat cut top
        g.ell([0, hy * 0.92, -0.004], [0.052, hy * 0.3, 0.055], (u, v, P) => C(grime(SL, P, seed + i, 1.1), M.WCLOTH), {
          nu: 14,
          nv: 10,
          deform: (P) => [P[0], P[1], P[2] + folds(P[0], P[1], P[2], 0, 0, 0.003, 60)],
        });
      } else if (i === 19 || i === 20) {
        // FOREARM AND HAND: bony forearm, dark veins, broken nails; the hand hangs open with the fingers curled. Long sleeves come down to a frayed cuff on one arm
        const fa = -hy + 0.1; // the wrist
        const pf = curve([
          [0, 0.022, 0.03, 0, 0],
          [0.2, 0.026, 0.034, 0, 0],
          [0.7, 0.036, 0.042, 0, 0],
          [1, 0.04, 0.044, 0, 0],
        ]);
        g.loft({
          y0: fa,
          y1: hy * 1.02,
          nu: 16,
          nv: 12,
          prof: pf,
          col: (u, v, P) => C(dskin(SK, P, seed + i), M.DSKIN),
        });
        // palm and back of the hand
        g.rbox([0, fa - 0.035, 0.002], [0.016, 0.042, 0.038], (u, v, P) => C(dskin(SK, P, seed + i), M.DSKIN), 2.4, { nu: 14, nv: 10 });
        // four fingers, each in three joints, curling forward
        for (let f = 0; f < 4; f++) {
          const z0 = -0.027 + f * 0.018,
            len = [0.038, 0.044, 0.042, 0.034][f],
            pts = [];
          let y = fa - 0.075,
            zz = z0,
            ang = 0;
          for (let s = 0; s <= 3; s++) {
            pts.push([0.004, y, zz, 0.0075 - s * 0.0009]);
            ang += 0.45;
            y -= (len / 3) * Math.cos(ang);
            zz += (len / 3) * 0.15;
            const xo = (len / 3) * Math.sin(ang);
            pts[pts.length - 1][0] += 0;
            if (s < 3) pts[pts.length - 1][0] += 0;
            if (s > 0) pts[s][0] = 0.004 + xo * s * 0.6;
          }
          g.tube(pts, (u, v, P) => (v > 0.9 ? C([0.3, 0.25, 0.18], M.BONE) : C(dskin(SK, P, seed + f), M.DSKIN)), { nu: 8 });
        }
        g.tube(
          [
            [0.012, fa - 0.02, 0.03, 0.009],
            [0.02, fa - 0.045, 0.045, 0.008],
            [0.022, fa - 0.07, 0.05, 0.007],
          ],
          (u, v, P) => C(dskin(SK, P, seed + 7), M.DSKIN),
          { nu: 8 },
        ); // thumb
        if (LK.ls) {
          const sl = i === 19 ? 0.55 : 0.25;
          g.loft({
            y0: hy * (1 - 2 * sl),
            y1: hy * 1.03,
            nu: 16,
            nv: 8,
            capped: false,
            prof: (v) => {
              const q = pf(0.4 + 0.6 * v);
              return [q[0] + 0.008, q[1] + 0.008, 0, 0];
            },
            disp: (x, y, z, a, v) => folds(x, y, z, a, v, 0.003, 70) + (v < 0.1 ? 0.003 * noise3(a * 3, 1, 2) : 0),
            col: (u, v, P) => C(grime(SL, P, seed + i), M.WCLOTH),
          });
        }
      } else if (i === 16) {
        // HEAD: a gaunt face over the skull: brow ridge, deep sockets with milky eyes, a broken nose, hollow cheeks, the jaw hanging open on broken teeth, ears, patchy hair
        const pf = curve([
          [0, 0.03, 0.04, 0, 0.022],
          [0.12, 0.052, 0.06, 0, 0.012],
          [0.3, 0.066, 0.078, 0, 0.0],
          [0.5, 0.074, 0.092, 0, -0.006],
          [0.72, 0.077, 0.098, 0, -0.012],
          [0.88, 0.068, 0.088, 0, -0.016],
          [1, 0.02, 0.03, 0, -0.018],
        ]);
        const y0 = -hy * 1.0,
          y1 = hy * 0.98,
          mH = g.mark();
        const face = (a, v) => {
          const fr = Math.max(0, Math.sin(a)), // 1 at the front
            ca = Math.cos(a);
          let k = 1;
          // brow ridge
          k += 0.09 * Math.exp(-(((v - 0.66) / 0.04) ** 2)) * fr ** 3;
          // eye sockets, either side of the middle
          k -= 0.15 * Math.exp(-(((v - 0.58) / 0.05) ** 2)) * Math.exp(-(((Math.abs(ca) - 0.38) / 0.16) ** 2)) * fr;
          // nose (a little to one side: broken)
          k += 0.36 * Math.exp(-(((v - 0.47) / 0.07) ** 2)) * Math.exp(-(((ca - 0.04) / 0.09) ** 2)) * fr ** 4;
          // cheekbones and the hollow under them
          k += 0.05 * Math.exp(-(((v - 0.5) / 0.05) ** 2)) * Math.exp(-(((Math.abs(ca) - 0.6) / 0.15) ** 2));
          k -= 0.12 * Math.exp(-(((v - 0.34) / 0.07) ** 2)) * Math.exp(-(((Math.abs(ca) - 0.55) / 0.18) ** 2));
          // the open mouth
          k -= 0.2 * Math.exp(-(((v - 0.25) / 0.05) ** 2)) * Math.exp(-((ca / 0.3) ** 2)) * fr ** 2;
          // chin
          k += 0.06 * Math.exp(-(((v - 0.1) / 0.05) ** 2)) * fr ** 4;
          return k;
        };
        g.loft({
          y0,
          y1,
          nu: 36,
          nv: 30,
          prof: pf,
          shape: face,
          disp: (x, y, z) => (noise3(x * 90, y * 90, z * 90) - 0.5) * 0.0015,
          col: (u, v, P) => {
            const a = -u * 2 * PI,
              fr = Math.max(0, Math.sin(a)),
              ca = Math.cos(a);
            if (fr > 0.8 && Math.abs(v - 0.25) < 0.035 && Math.abs(ca) < 0.25) return C(DARK, M.GEAR); // the mouth's dark
            let c = dskin(SK, P, seed);
            if (fr > 0.5 && Math.abs(v - 0.58) < 0.05 && Math.abs(Math.abs(ca) - 0.38) < 0.13) c = mix(c, [0.12, 0.08, 0.1], 0.7); // dark sockets
            if (fr > 0.3 && v < 0.24 && Math.abs(ca) < 0.35 + 0.1 * noise3(P[0] * 70, P[1] * 40, 2)) c = mix(c, BLOOD, 0.75); // blood down the chin
            return C(c, M.DSKIN);
          },
        });
        // eyes: milky, with a faint grey pupil
        for (const s of [-1, 1])
          g.ell([s * 0.03, y0 + (y1 - y0) * 0.58, 0.07], [0.0095, 0.0065, 0.004], (u, v, P) => (Math.hypot(P[0] - s * 0.03, P[1] - (y0 + (y1 - y0) * 0.58)) < 0.003 ? C([0.3, 0.3, 0.28], M.EYE) : C([0.46, 0.47, 0.4], M.EYE)), { nu: 10, nv: 6 });
        // teeth, broken, on the upper and lower jaw
        for (let t = 0; t < 7; t++) {
          if (t === 2 || t === 5) continue;
          const x = (t - 3) * 0.008;
          for (const up of [1, -1])
            g.rbox([x, y0 + (y1 - y0) * (0.25 + up * 0.03), 0.07 - Math.abs(x) * 0.4], [0.0036, 0.006, 0.003], () => C([0.62, 0.58, 0.42], M.BONE), 3, { nu: 6, nv: 4 });
        }
        // ears
        for (const s of [-1, 1])
          g.ell([s * 0.074, y0 + (y1 - y0) * 0.55, -0.01], [0.008, 0.026, 0.017], (u, v, P) => C(dskin(mul(SK, 0.9), P, seed), M.DSKIN), {
            nu: 10,
            nv: 6,
          });
        // hair (by its look): short and matted, nearly bald tufts, long and lank, or a knitted cap
        const hs = LK.hs | 0,
          HR = LK.HR;
        if (hs === 3) {
          g.loft({
            y0: y0 + (y1 - y0) * 0.66,
            y1: y1 + 0.012,
            nu: 28,
            nv: 8,
            prof: (v) => {
              const q = pf(0.66 + 0.34 * v);
              return [q[0] + 0.01, q[1] + 0.01, 0, q[3]];
            },
            disp: (x, y, z, a) => 0.0025 * Math.sin(a * 40) + 0.004 * Math.sin(y * 200),
            col: (u, v, P) => C(mul(LK.CAP, 0.85 + 0.25 * noise3(P[0] * 200, P[1] * 60, P[2] * 200)), M.WCLOTH),
          });
        } else if (hs !== 1 || true) {
          const lo = hs === 2 ? 0.2 : hs === 1 ? 0.5 : 0.55;
          g.surf(
            30,
            12,
            (u, v) => {
              const a = -u * 2 * PI,
                vv = lo + (1 - lo) * v,
                q = pf(vv),
                fr = Math.max(0, Math.sin(a)),
                front = fr > 0.55 && vv < 0.8,
                th = front ? -0.004 : 0.006 * (1 - v * 0.3),
                tf = 0.003 * (noise3(a * 12, vv * 30, 3) - 0.5) * 2,
                y = y0 + (y1 - y0) * vv + (hs === 2 && fr < 0.3 ? -0.04 * (1 - v) : 0);
              return [Math.cos(a) * (q[0] * face(a, vv) + th + tf), y + (q[4] || 0), q[3] + Math.sin(a) * (q[1] * face(a, vv) + th + tf)];
            },
            (u, v, P) => {
              const a = -u * 2 * PI,
                fr = Math.max(0, Math.sin(a)),
                bald = hs === 1 ? noise3(P[0] * 60, P[1] * 60, P[2] * 60) > 0.35 || v > 0.4 : noise3(P[0] * 40, P[1] * 40, P[2] * 40) > 0.8;
              if (fr > 0.6 && v < 0.5) return C(dskin(SK, P, seed), M.DSKIN);
              return bald ? C(dskin(SK, P, seed), M.DSKIN) : C(mul(HR, 0.8 + 0.4 * noise3(P[0] * 300, P[1] * 40, P[2] * 300)), M.HAIR);
            },
            true,
            false,
          );
        }
        g.xform(mH, rotFn('x', 0.3, [0, y0, -0.02])); // the head hangs forward off the neck instead of sitting upright like a dummy's
      } else if (i === 17 || i === 18) {
        // the hunched back: the coat stretched over a bent spine and a shoulder blade
        g.ell([0, -hy * 0.1, -0.01], [hx * 0.8, hy * 0.75, hz * 0.7], (u, v, P) => C(grime(cl === 3 ? LK.SH : CT, P, seed + i), M.WCLOTH), {
          nu: 14,
          nv: 10,
          deform: (P) => {
            const f = folds(P[0], P[1], P[2], 0, 0, 0.004, 60);
            return [P[0] * (1 + f * 8), P[1], P[2] * (1 + f * 8)];
          },
        });
      } else if (i === 21 || i === 22) {
        g.ell([0, 0, 0], [hx * 1.0, hy * 1.0, hz * 0.95], (u, v, P) => C(grime(SL, P, seed + i), M.WCLOTH), { nu: 12, nv: 8 });
      }
      return g;
    });
  }

  // ================= THE SURVIVOR =================
  // Each piece is built about the frame scene.js already uses for him (y along the limb, z forward, x to his left or right); L is his look (colours)
  function rook(R, part, L, side) {
    return get(R, 'rook:' + part + ':' + (side || 0), () => {
      const g = new Geo(),
        sd = side || 1,
        SUIT = L.suit,
        SUIT2 = L.suit2,
        GEAR = L.gear,
        BOOT = L.boots,
        SKIN = L.skin,
        HOOD = L.hood,
        PACK = L.pack,
        seed = 11;
      const wear = (c, P, k) => grime(c, P, seed, k == null ? 0.5 : k);
      if (part === 'thigh') {
        // from the hip (y 0) down to the knee (y -0.384): a man's thigh in work trousers, a cargo pocket with its flap on the outside
        const pf = curve([
          [0, 0.062, 0.068, 0, 0.012],
          [0.35, 0.074, 0.08, 0, 0.006],
          [0.75, 0.088, 0.09, 0, 0.0],
          [1, 0.098, 0.1, 0, -0.004],
        ]);
        g.loft({
          y0: -0.4,
          y1: 0.02,
          nu: 22,
          nv: 16,
          prof: pf,
          shape: (a, v) => 1 + 0.06 * Math.max(0, Math.sin(a)) * sm(0.2, 0.8, v),
          disp: (x, y, z, a, v) => folds(x, y, z, a, v, 0.003, 55),
          col: (u, v, P) => C(wear(SUIT2, P), M.WCLOTH),
        });
        g.rbox([sd * 0.088, -0.2, 0.0], [0.018, 0.068, 0.058], (u, v, P) => C(wear(mul(SUIT2, 0.92), P), M.WCLOTH), 3.5);
        g.rbox([sd * 0.098, -0.142, 0.0], [0.012, 0.016, 0.06], (u, v, P) => C(wear(mul(SUIT2, 0.8), P), M.WCLOTH), 3.5);
      } else if (part === 'shin' || part === 'shinb' || part === 'boot') {
        if (part !== 'boot') {
        // from the knee (y 0) to the ankle, with the boot: the trouser bunched into a laced leather boot, a thick rubber sole and a heel
        const pf = curve([
          [0, 0.044, 0.05, 0, -0.004],
          [0.35, 0.05, 0.058, 0, -0.012],
          [0.7, 0.064, 0.07, 0, -0.008],
          [1, 0.07, 0.074, 0, 0.004],
        ]);
        g.loft({
          y0: -0.3,
          y1: 0.03,
          nu: 22,
          nv: 14,
          prof: pf,
          shape: (a) => 1 + 0.08 * Math.max(0, -Math.sin(a)),
          disp: (x, y, z, a, v) => folds(x, y, z, a, v, 0.0035, 60) + 0.006 * sm(0.25, 0.0, v),
          col: (u, v, P) => C(wear(SUIT2, P, 0.9), M.WCLOTH),
        });
        // boot shaft
        g.loft({
          y0: -0.41,
          y1: -0.25,
          nu: 22,
          nv: 6,
          prof: () => [0.05, 0.056, 0, 0.004],
          disp: (x, y, z, a) => 0.0015 * Math.sin(y * 300) * Math.max(0, Math.sin(a)),
          col: (u, v, P) => {
            const lace = Math.abs(P[0]) < 0.012 && P[2] > 0.03 && Math.sin(P[1] * 300) > 0;
            return lace ? C([0.2, 0.16, 0.1], M.WCLOTH) : C(mul(BOOT, 0.8 + 0.4 * fbm(P[0] * 40, P[1] * 40, P[2] * 40, 2)), M.LEATH);
          },
        });
        }
        // foot of the boot, toe forward
        const ff = curve([
          [0, 0.044, 0.042, 0, 0.0],
          [0.3, 0.05, 0.048, 0, 0.004],
          [0.75, 0.052, 0.04, 0, 0.0],
          [1, 0.034, 0.024, 0, -0.008],
        ]);
        const m0 = part === 'shinb' ? -1 : g.mark();
        if (m0 >= 0) g.loft({
          y0: -0.07,
          y1: 0.17,
          nu: 20,
          nv: 14,
          prof: ff,
          col: (u, v, P) => (P[2] < -0.024 ? C([0.05, 0.05, 0.05], M.TYRE) : C(mul(BOOT, 0.85 + 0.3 * fbm(P[0] * 40, P[1] * 40, P[2] * 40, 2)), M.LEATH)),
        });
        // (gait) 'shinb' is the shin and boot shaft without the foot, and 'boot' the foot alone with the ankle at its origin, so the foot can tip heel to toe
        if (m0 >= 0) g.xform(m0, (P) => [P[0], (part === 'boot' ? -0.086 : -0.43) + P[2] + 0.012, P[1] + 0.01]);
      } else if (part === 'upper') {
        // shoulder (y 0) to elbow (y -0.26): the jacket sleeve over the deltoid and arm, a seam down the outside
        const pf = curve([
          [0, 0.052, 0.056, 0, 0],
          [0.5, 0.06, 0.064, 0, 0],
          [0.85, 0.074, 0.078, 0, 0],
          [1, 0.07, 0.074, 0, 0],
        ]);
        g.loft({
          y0: -0.28,
          y1: 0.06,
          nu: 18,
          nv: 14,
          prof: pf,
          disp: (x, y, z, a, v) => folds(x, y, z, a, v, 0.0035, 50) + 0.008 * Math.exp(-(((v - 0.88) / 0.1) ** 2)) * Math.max(0, Math.cos(a) * sd),
          col: (u, v, P) => C(wear(SUIT, P), M.WCLOTH),
        });
      } else if (part === 'fore') {
        // elbow (y 0) to the wrist and the gloved hand: sleeve rucked at the elbow, a cuff, leather glove, fingers half curled, the thumb
        const pf = curve([
          [0, 0.042, 0.046, 0, 0],
          [0.6, 0.054, 0.058, 0, 0],
          [1, 0.06, 0.062, 0, 0],
        ]);
        g.loft({
          y0: -0.22,
          y1: 0.03,
          nu: 18,
          nv: 12,
          prof: pf,
          disp: (x, y, z, a, v) => folds(x, y, z, a, v, 0.004, 70),
          col: (u, v, P) => (v < 0.12 ? C(mul(GEAR, 0.9), M.WCLOTH) : C(wear(SUIT, P), M.WCLOTH)),
        });
        g.rbox([0, -0.265, 0.006], [0.03, 0.048, 0.045], (u, v, P) => C(mul([0.16, 0.12, 0.08], 0.85 + 0.3 * fbm(P[0] * 60, P[1] * 60, P[2] * 60, 2)), M.LEATH), 2.6, { nu: 14, nv: 10 });
        for (let f = 0; f < 4; f++) {
          const z0 = -0.024 + f * 0.016;
          g.tube(
            [
              [0, -0.305, z0, 0.009],
              [0.006, -0.325, z0 + 0.003, 0.0085],
              [0.018, -0.338, z0 + 0.004, 0.008],
              [0.03, -0.34, z0 + 0.004, 0.0075],
            ],
            (u, v, P) => C([0.15, 0.11, 0.075], M.LEATH),
            { nu: 8 },
          );
        }
        g.tube(
          [
            [-sd * 0.02, -0.25, 0.03, 0.01],
            [-sd * 0.012, -0.28, 0.045, 0.009],
            [-sd * 0.0, -0.3, 0.05, 0.008],
          ],
          () => C([0.15, 0.11, 0.075], M.LEATH),
          { nu: 8 },
        );
      } else if (part === 'torso') {
        // hips (y 0) to the neck: a waxed work jacket over a man's back and chest, collar up, zip and two chest pockets, belt below; the rucksack and its straps
        const pf = curve([
          [0, 0.17, 0.12, 0, 0.0],
          [0.2, 0.165, 0.115, 0, 0.004],
          [0.45, 0.18, 0.12, 0, 0.008],
          [0.7, 0.205, 0.13, 0, 0.006],
          [0.88, 0.225, 0.118, 0, -0.004],
          [0.96, 0.17, 0.1, 0, -0.008],
          [1, 0.07, 0.07, 0, -0.004],
        ]);
        g.loft({
          y0: -0.02,
          y1: 0.56,
          nu: 32,
          nv: 22,
          prof: pf,
          shape: (a, v) => 1 + 0.06 * Math.pow(Math.abs(Math.cos(a)), 4) * sm(0.75, 0.9, v) - 0.05 * Math.max(0, -Math.sin(a)) * (1 - v),
          disp: (x, y, z, a, v) => folds(x, y, z, a, v, 0.003, 40) + 0.004 * sm(0.0, 0.08, 0.08 - v),
          col: (u, v, P) => {
            if (Math.abs(P[0]) < 0.006 && P[2] > 0.05 && v < 0.95) return C([0.12, 0.12, 0.12], M.METAL); // zip
            if (v > 0.1 && v < 0.16) return C(mul([0.1, 0.08, 0.06], 1), M.LEATH); // belt
            return C(wear(SUIT, P, 0.4), M.WCLOTH);
          },
        });
        for (const s of [-1, 1]) {
          g.rbox([s * 0.085, 0.37, 0.125], [0.055, 0.06, 0.016], (u, v, P) => C(wear(mul(SUIT, 0.92), P), M.WCLOTH), 3); // chest pockets
          g.rbox([s * 0.085, 0.42, 0.135], [0.058, 0.014, 0.012], (u, v, P) => C(wear(mul(SUIT, 0.82), P), M.WCLOTH), 3);
        }
        // collar, turned up
        g.loft({
          y0: 0.5,
          y1: 0.6,
          nu: 22,
          nv: 4,
          capped: false,
          prof: (v) => [0.09 + 0.01 * v, 0.085 + 0.012 * v, 0, -0.004],
          col: (u, v, P) => C(mul(wear(HOOD, P), 0.95), M.WCLOTH),
        });
        // rucksack: canvas body, lid, side pockets, a rolled blanket on top, straps over the shoulders
        g.rbox([0, 0.32, -0.17], [0.15, 0.17, 0.07], (u, v, P) => C(wear(PACK, P, 0.8), M.WCLOTH), 3.2, {
          nu: 26,
          nv: 16,
          deform: (P) => [P[0], P[1], P[2] - 0.01 * Math.sin((P[1] - 0.15) * 10) * (P[2] < -0.17 ? 1 : 0)],
        });
        g.rbox([0, 0.46, -0.172], [0.155, 0.045, 0.075], (u, v, P) => C(wear(mul(PACK, 0.8), P), M.WCLOTH), 3);
        for (const s of [-1, 1]) {
          g.rbox([s * 0.16, 0.26, -0.165], [0.03, 0.085, 0.048], (u, v, P) => C(wear(mul(PACK, 0.86), P), M.WCLOTH), 3);
          g.tube(
            [
              [s * 0.11, 0.2, 0.125, 0.012, 0.004],
              [s * 0.115, 0.42, 0.135, 0.012, 0.004],
              [s * 0.115, 0.53, 0.05, 0.012, 0.004],
              [s * 0.11, 0.53, -0.1, 0.012, 0.004],
            ],
            () => C(GEAR, M.WCLOTH),
            { nu: 6 },
          );
        }
        g.tube(
          [
            [-0.2, 0.555, -0.16, 0.048],
            [-0.1, 0.56, -0.16, 0.052],
            [0.1, 0.56, -0.16, 0.052],
            [0.2, 0.555, -0.16, 0.048],
          ],
          (u, v, P) => C(mul(L.roll, 0.85 + 0.3 * Math.abs(Math.sin(Math.atan2(P[2] + 0.16, P[1] - 0.56) * 3))), M.WCLOTH),
          { nu: 14 },
        );
        // water bottle on the belt
        g.rbox([-0.16, 0.08, -0.04], [0.035, 0.07, 0.035], () => C([0.2, 0.26, 0.2], M.METAL), 2.2);
      } else if (part === 'head') {
        // a man's head about its centre: a weathered face, three days of stubble, the scarf pulled up over the mouth, a wide-brimmed hat
        const pf = curve([
          [0, 0.04, 0.05, 0, 0.02],
          [0.15, 0.06, 0.07, 0, 0.012],
          [0.35, 0.072, 0.086, 0, 0.0],
          [0.6, 0.078, 0.096, 0, -0.006],
          [0.8, 0.076, 0.094, 0, -0.012],
          [1, 0.02, 0.03, 0, -0.016],
        ]);
        const y0 = -0.12,
          y1 = 0.12;
        const face = (a, v) => {
          const fr = Math.max(0, Math.sin(a)),
            ca = Math.cos(a);
          let k = 1;
          k += 0.05 * Math.exp(-(((v - 0.64) / 0.04) ** 2)) * fr ** 3;
          k -= 0.06 * Math.exp(-(((v - 0.57) / 0.045) ** 2)) * Math.exp(-(((Math.abs(ca) - 0.38) / 0.15) ** 2)) * fr;
          k += 0.24 * Math.exp(-(((v - 0.47) / 0.065) ** 2)) * Math.exp(-((ca / 0.09) ** 2)) * fr ** 4;
          k += 0.04 * Math.exp(-(((v - 0.48) / 0.06) ** 2)) * Math.exp(-(((Math.abs(ca) - 0.6) / 0.15) ** 2));
          return k;
        };
        g.loft({
          y0,
          y1,
          nu: 34,
          nv: 26,
          prof: pf,
          shape: face,
          col: (u, v, P) => {
            const a = -u * 2 * PI,
              fr = Math.max(0, Math.sin(a));
            let c = mul(SKIN, 0.9 + 0.2 * fbm(P[0] * 40, P[1] * 40, P[2] * 40, 2));
            if (v < 0.5 && v > 0.36 && fr > 0.2) c = mix(c, [0.2, 0.16, 0.13], 0.35 * noise3(P[0] * 400, P[1] * 400, P[2] * 400)); // stubble
            if (fr > 0.5 && Math.abs(v - 0.57) < 0.04 && Math.abs(Math.abs(Math.cos(a)) - 0.38) < 0.12) c = mul(c, 0.7);
            return C(c, M.SKIN);
          },
        });
        for (const s of [-1, 1]) {
          const ey = y0 + (y1 - y0) * 0.57;
          g.ell([s * 0.03, ey, 0.083], [0.012, 0.008, 0.006], (u, v, P) => (Math.hypot(P[0] - s * 0.03, P[1] - ey) < 0.0045 ? C([0.18, 0.14, 0.1], M.EYE) : C([0.86, 0.84, 0.8], M.EYE)), { nu: 10, nv: 6 });
          g.rbox([s * 0.03, ey + 0.017, 0.085], [0.017, 0.004, 0.006], () => C([0.2, 0.15, 0.1], M.HAIR), 2.5, { nu: 8, nv: 4 }); // brows
          g.ell([s * 0.078, ey - 0.008, -0.008], [0.008, 0.025, 0.016], () => C(SKIN, M.SKIN), { nu: 10, nv: 6 });
        }
        // scarf over mouth and chin, wound round the neck
        g.loft({
          y0: -0.16,
          y1: -0.02,
          nu: 28,
          nv: 8,
          prof: (v) => [0.084 + 0.006 * (1 - v), 0.1 + 0.004 * (1 - v), 0, 0.012],
          disp: (x, y, z, a) => 0.004 * Math.sin(y * 160 + a * 2) + (noise3(x * 50, y * 50, z * 50) - 0.5) * 0.006,
          col: (u, v, P) => C(mul(HOOD, 0.85 + 0.3 * noise3(P[0] * 120, P[1] * 300, P[2] * 120)), M.WCLOTH),
        });
        // hat: crown with a pinch and a band, a wide soft brim
        g.loft({
          y0: 0.06,
          y1: 0.15,
          nu: 30,
          nv: 8,
          prof: (v) => [0.086 - 0.012 * v * v, 0.1 - 0.014 * v * v, 0, -0.004],
          shape: (a, v) => 1 - 0.07 * sm(0.6, 1, v) * Math.pow(Math.abs(Math.cos(a)), 3),
          col: (u, v, P) => (v < 0.22 ? C([0.12, 0.1, 0.08], M.LEATH) : C(mul(HOOD, 0.75 + 0.3 * fbm(P[0] * 30, P[1] * 30, P[2] * 30, 2)), M.WCLOTH)),
        });
        g.surf(
          34,
          4,
          (u, v) => {
            const a = -u * 2 * PI,
              r0x = 0.09,
              r0z = 0.104,
              r = 0.06 * v,
              droop = -0.012 * v * v * (1 + 0.6 * Math.sin(a));
            return [Math.cos(a) * (r0x + r), 0.068 + droop, Math.sin(a) * (r0z + r) - 0.004];
          },
          (u, v, P) => C(mul(HOOD, 0.7 + 0.25 * fbm(P[0] * 30, 1, P[2] * 30, 2)), M.WCLOTH),
          true,
          false,
        );
        g.surf(
          34,
          4,
          (u, v) => {
            const a = -u * 2 * PI,
              r = 0.06 * v,
              droop = -0.012 * v * v * (1 + 0.6 * Math.sin(a));
            return [Math.cos(a) * (0.09 + r), 0.064 + droop, Math.sin(a) * (0.104 + r) - 0.004];
          },
          (u, v, P) => C(mul(HOOD, 0.55), M.WCLOTH),
          true,
          false,
          true,
        );
        g.ell([0, -0.005, -0.065], [0.075, 0.06, 0.04], (u, v, P) => C(mul([0.2, 0.15, 0.1], 0.8 + 0.4 * noise3(P[0] * 300, P[1] * 60, 1)), M.HAIR), { nu: 14, nv: 8 }); // hair at the back
      }
      return g;
    });
  }

  // ================= THE JEEP =================
  // One mesh for the body on the chassis (half extents hx, hy, hz: 0.85, 0.3, 1.6; front +z), one for a wheel. Paint colour comes from the instance.
  function jeepBody(R, hx, hy, hz) {
    return get(R, 'jeep:' + hx + ':' + hy + ':' + hz, () => {
      const g = new Geo(),
        P0 = [1, 1, 1],
        pnt = (P, k) => C(mul(P0, (k || 1) * (0.9 + 0.15 * fbm(P[0] * 6, P[1] * 6, P[2] * 6, 2))), M.PAINT);
      const W = hx,
        Z = hz,
        yb = -hy, // bottom of the hull
        fl = hy, // the floor he sits on (the hull's top)
        st = hy + 0.3, // top of the tub's sides
        bt = hy + 0.26, // top of the bonnet
        fw = Z * 0.22; // the firewall
      // under the floor: the hull itself, rounded at its edges
      g.rbox([0, (yb + fl) / 2 + 0.02, 0], [W * 0.94, (fl - yb) / 2 - 0.02, Z * 0.98], (u, v, P) => pnt(P, 0.9), 8, { nu: 40, nv: 18 });
      // the tub's sides and back, with rolled top edges
      for (const sx of [-1, 1])
        g.rbox([sx * (W - 0.05), (fl + st) / 2, (fw - Z * 0.97) / 2], [0.05, (st - fl) / 2 + 0.02, (fw + Z * 0.97) / 2], (u, v, P) => pnt(P), 6, { nu: 24, nv: 12 });
      g.rbox([0, (fl + st) / 2, -Z * 0.95], [W - 0.02, (st - fl) / 2 + 0.02, 0.05], (u, v, P) => pnt(P), 6, { nu: 24, nv: 12 });
      g.rbox([0, fl + 0.01, (fw - Z * 0.95) / 2], [W - 0.1, 0.012, (fw + Z * 0.95) / 2], (u, v, P) => C([0.1, 0.1, 0.09], M.TYRE), 8); // ribbed floor mat
      // bonnet, sloping a little to the grille, a raised middle
      g.rbox([0, (fl + bt) / 2 - 0.05, (fw + Z) / 2], [W * 0.82, (bt - fl) / 2 + 0.05, (Z - fw) / 2], (u, v, P) => pnt(P, 1.03), 7, {
        nu: 30,
        nv: 14,
        deform: (P) => [P[0], P[1] - 0.06 * sm(fw, Z, P[2]) * sm(fl, bt, P[1]) + (Math.abs(P[0]) < 0.03 && P[1] > fl + 0.1 ? 0.006 : 0), P[2]],
      });
      // fenders over the four wheels: a flared arc, black inside
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const cz = sz * 1.03;
          for (const inner of [0, 1])
            g.surf(
              18,
              6,
              (u, v) => {
                const a = PI * (0.1 + 0.8 * u),
                  r = 0.44 + 0.03 * v - inner * 0.004;
                return [sx * (W * 0.8 + v * W * 0.26), yb + 0.12 + Math.sin(a) * r * 0.75, cz + Math.cos(a) * r];
              },
              inner ? () => C([0.06, 0.06, 0.06], M.TYRE) : (u, v, P) => pnt(P, 0.95),
              false,
              false,
              inner ? sx * sz > 0 : sx * sz < 0,
            );
        }
      // grille: slots, two round headlamps either side
      g.rbox([0, (yb + bt) / 2 + 0.05, Z * 0.99], [W * 0.66, (bt - yb) / 2 - 0.08, 0.03], (u, v, P) => (Math.sin(P[0] * 80) > 0.2 && Math.abs(P[0]) < W * 0.34 && P[1] > yb + 0.15 && P[1] < bt - 0.08 ? C([0.03, 0.03, 0.03], M.GEAR) : pnt(P, 0.95)), 6, { nu: 30, nv: 12 });
      for (const sx of [-1, 1])
        g.ell([sx * W * 0.5, bt - 0.12, Z * 1.02], [0.075, 0.075, 0.035], (u, v, P) => (P[2] > Z * 1.02 + 0.015 ? C([0.9, 0.9, 0.8], M.GLASS) : C([0.5, 0.5, 0.5], M.METAL)), { nu: 16, nv: 8 });
      // bumpers
      g.rbox([0, yb + 0.1, Z * 1.06], [W * 1.0, 0.05, 0.05], () => C([0.12, 0.12, 0.12], M.METAL), 5);
      g.rbox([0, yb + 0.1, -Z * 1.03], [W * 1.0, 0.05, 0.05], () => C([0.12, 0.12, 0.12], M.METAL), 5);
      // seats: two front buckets, a bench behind; the dash and the steering wheel
      const LT = (P) => C(mul([0.17, 0.15, 0.12], 0.8 + 0.35 * noise3(P[0] * 40, P[1] * 40, P[2] * 40)), M.LEATH);
      for (const sx of [-1, 1]) {
        g.rbox([sx * W * 0.45, fl + 0.09, -0.45], [0.21, 0.07, 0.22], (u, v, P) => LT(P), 3.5, { nu: 20, nv: 10 });
        g.rbox([sx * W * 0.45, fl + 0.36, -0.68], [0.2, 0.24, 0.05], (u, v, P) => LT(P), 3.5, { nu: 20, nv: 10, deform: (P) => [P[0], P[1], P[2] - 0.08 * (P[1] - fl - 0.36)] });
      }
      g.rbox([0, fl + 0.09, -1.2], [W * 0.82, 0.07, 0.24], (u, v, P) => LT(P), 3.5);
      g.rbox([0, bt - 0.02, fw - 0.02], [W * 0.86, 0.07, 0.06], () => C([0.1, 0.1, 0.1], M.GEAR), 4); // dash
      const sw = [];
      for (let k = 0; k <= 20; k++) {
        const a = (k / 20) * 2 * PI;
        sw.push([0.36 + Math.cos(a) * 0.16, bt + 0.06 + Math.sin(a) * 0.16 * 0.45, 0.12 - Math.sin(a) * 0.16 * 0.89, 0.013]);
      }
      g.tube(sw, () => C([0.05, 0.05, 0.05], M.TYRE), { nu: 6, capped: false }); // steering wheel
      g.tube([[0.36, bt + 0.06, 0.12, 0.018], [0.36, bt - 0.05, 0.3, 0.018]], () => C([0.08, 0.08, 0.08], M.METAL), { nu: 6 }); // its column
      // the rollbar behind the front seats
      g.tube(
        [
          [-W * 0.9, st - 0.02, -0.82, 0.03],
          [-W * 0.88, st + 0.6, -0.82, 0.03],
          [-W * 0.66, st + 0.72, -0.82, 0.03],
          [W * 0.66, st + 0.72, -0.82, 0.03],
          [W * 0.88, st + 0.6, -0.82, 0.03],
          [W * 0.9, st - 0.02, -0.82, 0.03],
        ],
        () => C([0.1, 0.1, 0.1], M.METAL),
        { nu: 10 },
      );
      // the spare wheel and a jerry can on the back
      const sp = g.mark();
      tyre(g, 0.34, 0.11);
      g.xform(sp, rotFn('y', PI / 2));
      g.xform(sp, (P) => [P[0] + W * 0.5, P[1] + 0.12, P[2] - Z * 1.1]);
      g.rbox([-W * 0.55, 0.12, -Z * 1.08], [0.18, 0.23, 0.07], (u, v, P) => C(mul([0.32, 0.4, 0.24], 0.8 + 0.3 * fbm(P[0] * 20, P[1] * 20, 1, 2)), M.PAINT), 5);
      return g;
    });
  }
  // a tyre and its rim about the origin, the axle along x: deep tread blocks round the outside, sidewall, a steel wheel with its hub and nuts
  function tyre(g, r, w) {
    g.surf(
      64,
      10,
      (u, v) => {
        const a = u * 2 * PI,
          x = (v - 0.5) * w * 2,
          side = Math.abs(v - 0.5) * 2,
          tread = side < 0.8 ? 0.012 * (Math.sin(a * 32 + (v > 0.5 ? 0.6 : 0)) > 0 ? 1 : 0) : 0,
          rr = r - 0.03 * Math.pow(side, 4) + tread;
        return [x, Math.cos(a) * rr, Math.sin(a) * rr];
      },
      () => C([0.06, 0.06, 0.06], M.TYRE),
      true,
      false,
    );
    for (const s of [-1, 1]) {
      // one surface from the tread's edge to the axle: the tyre's sidewall, the steel rim, the dished wheel and the hub, so nothing overlaps
      g.surf(
        48,
        12,
        (u, v) => {
          const a = u * 2 * PI,
            rr = (r - 0.03) * (1 - v),
            dish = v < 0.4 ? w * 0.08 * (v / 0.4) + 0.02 * (v / 0.4) ** 2 : w * 0.08 + 0.02 + 0.03 * Math.sin(((v - 0.4) / 0.6) * PI),
            x = s * (w - dish);
          return [x, Math.cos(a) * rr, Math.sin(a) * rr];
        },
        (u, v) => (v < 0.4 ? C([0.07, 0.07, 0.07], M.TYRE) : v < 0.47 ? C([0.3, 0.3, 0.28], M.METAL) : v < 0.85 ? C([0.34, 0.36, 0.3], M.METAL) : C([0.18, 0.18, 0.18], M.METAL)),
        true,
        false,
        s < 0,
      );
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * 2 * PI;
        g.ell([s * (w - w * 0.08 - 0.02 - 0.03 * Math.sin((PI * 2) / 3) + 0.004), Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2], [0.012, 0.012, 0.012], () => C([0.25, 0.25, 0.25], M.METAL), { nu: 6, nv: 4 });
      }
    }
  }
  function wheel(R, r, w) {
    return get(R, 'wheel:' + r.toFixed(3) + ':' + w.toFixed(3), () => {
      const g = new Geo();
      tyre(g, r, w);
      g.xform(0, rotFn('y', PI / 2)); // the axle along the wheel body's own z
      return g;
    });
  }
  // ================= PROPS =================
  // a 20 litre jerry can on its box (half extents hx, hy, hz; flat sides face z): pressed X in each side, three handles on top, the spout and its cap, a weld seam round it
  function jerry(R, hx, hy, hz, col) {
    return get(R, 'jerry:' + [hx, hy, hz].map((v) => v.toFixed(3)).join(':'), () => {
      const g = new Geo(),
        paint = (P, k) => {
          const chip = fbm(P[0] * 40, P[1] * 40, P[2] * 40, 3);
          return chip > 0.68 ? C([0.3, 0.29, 0.27], M.METAL) : C(mul(col, (k || 1) * (0.85 + 0.25 * fbm(P[0] * 9, P[1] * 9, P[2] * 9, 2))), M.PAINT);
        };
      g.rbox([0, -0.01, 0], [hx, hy * 0.95, hz], (u, v, P) => paint(P), 7, {
        nu: 40,
        nv: 24,
        deform: (P) => {
          // the X pressed into each flat side
          if (Math.abs(P[2]) > hz * 0.9) {
            const x = P[0] / hx,
              y = (P[1] + 0.01) / (hy * 0.95),
              d = Math.min(Math.abs(x - y), Math.abs(x + y)),
              k = sm(0.16, 0.06, d) * sm(0.95, 0.75, Math.max(Math.abs(x), Math.abs(y)));
            return [P[0], P[1], P[2] - Math.sign(P[2]) * k * 0.008];
          }
          return P;
        },
      });
      g.rbox([0, 0, 0], [hx * 1.01, hy * 0.96, 0.004], (u, v, P) => paint(P, 0.8), 8); // the weld seam round its middle
      for (const sx of [-0.55, 0, 0.55])
        g.tube(
          [
            [hx * sx, hy * 0.92, -hz * 0.35, 0.011],
            [hx * sx, hy + 0.045, -hz * 0.25, 0.011],
            [hx * sx, hy + 0.045, hz * 0.25, 0.011],
            [hx * sx, hy * 0.92, hz * 0.35, 0.011],
          ],
          (u, v, P) => paint(P),
          { nu: 8 },
        );
      g.tube(
        [
          [hx * 0.75, hy * 0.9, 0, 0.024],
          [hx * 0.8, hy + 0.035, 0, 0.024],
          [hx * 0.8, hy + 0.05, 0, 0.026],
        ],
        () => C([0.25, 0.25, 0.24], M.METAL),
        { nu: 12 },
      );
      return g;
    });
  }
  // a fuel pump on its box: a cabinet on a plinth, a rounded hood with a coloured band, a glass display, a nozzle in its holster and the hose looped down each side
  function pump(R, hx, hy, hz) {
    return get(R, 'pump:' + [hx, hy, hz].map((v) => v.toFixed(3)).join(':'), () => {
      const g = new Geo(),
        WH = [0.8, 0.8, 0.76],
        RED = [0.6, 0.1, 0.08],
        dirt = (c, P) => C(mix(mul(c, 0.88 + 0.2 * fbm(P[0] * 12, P[1] * 12, P[2] * 12, 2)), [0.3, 0.27, 0.22], sm(-hy * 0.4, -hy, P[1]) * 0.6), M.PAINT);
      g.rbox([0, -hy + 0.06, 0], [hx * 1.08, 0.06, hz * 1.12], () => C([0.42, 0.42, 0.4], M.ROCK || 8), 6); // concrete plinth
      g.rbox([0, -0.02, 0], [hx * 0.96, hy * 0.86, hz * 0.94], (u, v, P) => dirt(WH, P), 8, { nu: 30, nv: 20 });
      g.rbox([0, hy * 0.82, 0], [hx, hy * 0.18, hz], (u, v, P) => (Math.abs(P[1] - hy * 0.74) < hy * 0.06 ? C(RED, M.PAINT) : dirt(WH, P)), 3.5, { nu: 30, nv: 14 });
      for (const sx of [-1, 1]) {
        g.rbox([sx * hx * 0.97, hy * 0.35, 0], [0.01, hy * 0.18, hz * 0.6], () => C([0.06, 0.08, 0.08], M.GLASS), 6); // display
        g.rbox([sx * hx * 0.98, hy * 0.42, 0], [0.005, 0.03, hz * 0.4], () => C([0.35, 0.4, 0.3], M.GEAR), 6);
        g.rbox([sx * (hx + 0.03), -hy * 0.02, hz * 0.5], [0.03, 0.07, 0.035], () => C([0.12, 0.12, 0.13], M.METAL), 4); // holster
        g.tube(
          [
            [sx * (hx + 0.05), -hy * 0.02, hz * 0.5, 0.018],
            [sx * (hx + 0.08), -hy * 0.15, hz * 0.55, 0.018],
            [sx * (hx + 0.07), -hy * 0.15, hz * 0.62, 0.012],
          ],
          () => C([0.15, 0.15, 0.15], M.METAL),
          { nu: 8 },
        ); // nozzle
        const hose = [];
        for (let k = 0; k <= 12; k++) {
          const t = k / 12;
          hose.push([sx * (hx + 0.03 + 0.06 * Math.sin(t * PI)), hy * 0.6 - t * hy * 1.35 + 0.35 * hy * t * t, -hz * 0.4 + t * hz * 0.9, 0.014]);
        }
        g.tube(hose, () => C([0.05, 0.05, 0.05], M.TYRE), { nu: 8 });
      }
      return g;
    });
  }
  // a wooden crate on its box: rough planks with gaps between, a frame round each face, diagonal braces, nail heads
  function crate(R, hx, hy, hz, col) {
    return get(R, 'crate:' + [hx, hy, hz].map((v) => v.toFixed(3)).join(':'), () => {
      const g = new Geo(),
        wood = (P, k, seed) => {
          const gr = noise3(P[0] * 6 + seed, P[1] * 60 + seed, P[2] * 6) * 0.6 + noise3(P[0] * 200, P[1] * 9, P[2] * 200) * 0.4;
          return C(mul(col || [0.55, 0.4, 0.24], (k || 1) * (0.72 + 0.45 * gr)), M.LEATH);
        };
      g.rbox([0, 0, 0], [hx * 0.94, hy * 0.94, hz * 0.94], () => C([0.12, 0.08, 0.05], M.GEAR), 8); // the dark inside, seen through the gaps
      const n = Math.max(3, Math.round((2 * hy) / 0.12));
      for (const [ax, sz] of [
        ['z', 1],
        ['z', -1],
        ['x', 1],
        ['x', -1],
      ]) {
        const W2 = ax === 'z' ? hx : hz,
          off = ax === 'z' ? hz : hx;
        for (let k = 0; k < n; k++) {
          const y = -hy + ((k + 0.5) * 2 * hy) / n,
            h = hy / n - 0.006,
            c = ax === 'z' ? [0, y, sz * off * 0.97] : [sz * off * 0.97, y, 0],
            r = ax === 'z' ? [W2 * 0.92, h, 0.012] : [0.012, h, W2 * 0.92];
          g.rbox(c, r, (u, v, P) => wood(P, 1, k * 3.1 + sz), 6, { nu: 12, nv: 6 });
        }
        // frame boards round the face
        for (const s of [-1, 1]) {
          const c1 = ax === 'z' ? [s * W2 * 0.9, 0, sz * (off + 0.006)] : [sz * (off + 0.006), 0, s * W2 * 0.9],
            r1 = ax === 'z' ? [0.04, hy * 0.98, 0.012] : [0.012, hy * 0.98, 0.04];
          g.rbox(c1, r1, (u, v, P) => wood(P, 0.85, 7 + s), 6, { nu: 10, nv: 6 });
          const c2 = ax === 'z' ? [0, s * hy * 0.92, sz * (off + 0.006)] : [sz * (off + 0.006), s * hy * 0.92, 0],
            r2 = ax === 'z' ? [W2 * 0.98, 0.035, 0.012] : [0.012, 0.035, W2 * 0.98];
          g.rbox(c2, r2, (u, v, P) => wood(P, 0.85, 9 + s), 6, { nu: 10, nv: 6 });
        }
      }
      // the lid's planks
      for (let k = 0; k < 4; k++)
        g.rbox([-hx + ((k + 0.5) * 2 * hx) / 4, hy * 0.98, 0], [hx / 4 - 0.006, 0.012, hz * 0.98], (u, v, P) => wood(P, 1.05, 20 + k), 6, { nu: 8, nv: 6 });
      return g;
    });
  }
  // ================= THE SILENCED RIFLE =================
  // along +z of its frame, as scene.js longRifle(): butt at z -0.44, muzzle of the suppressor at 0.76; scope above, magazine below.
  // Round pieces are lofted along y and turned onto z (a quarter turn about x: y becomes z, z becomes -y).
  function longRifle(R) {
    return get(R, 'rifle:long', () => {
      const g = new Geo(),
        STK = [0.22, 0.24, 0.16], // olive synthetic stock
        STL = [0.08, 0.085, 0.09],
        BL = (P) => C(mul(STL, 0.85 + 0.3 * fbm(P[0] * 80, P[1] * 80, P[2] * 80, 2)), M.METAL),
        SK = (P) => C(mul(STK, 0.85 + 0.25 * fbm(P[0] * 60, P[1] * 60, P[2] * 60, 2)), M.LEATH),
        alongZ = (m0, y) => {
          g.xform(m0, rotFn('x', PI / 2));
          g.xform(m0, (P) => [P[0], P[1] + y, P[2]]);
        };
      // the stock: butt with its rubber pad, the comb, the narrow wrist, the fore-end under the barrel ([half width, half height, 0, -drop])
      const sp = curve([
        [0, 0.018, 0.062, 0, 0.016],
        [0.12, 0.019, 0.06, 0, 0.014],
        [0.3, 0.018, 0.046, 0, 0.004],
        [0.42, 0.015, 0.03, 0, 0.012],
        [0.5, 0.019, 0.028, 0, 0.006],
        [0.75, 0.02, 0.026, 0, 0.006],
        [1, 0.017, 0.02, 0, 0.002],
      ]);
      let m0 = g.mark();
      g.loft({ y0: -0.44, y1: 0.2, nu: 16, nv: 30, prof: sp, col: (u, v, P) => (v < 0.02 ? C([0.05, 0.05, 0.05], M.TYRE) : SK(P)) });
      alongZ(m0, 0);
      g.tube([[0, -0.02, -0.13, 0.016, 0.014], [0, -0.06, -0.11, 0.016, 0.014], [0, -0.095, -0.095, 0.015, 0.013]], (u, v, P) => SK(P), { nu: 10 }); // the pistol grip
      g.tube([[0, 0.01, -0.17, 0.019], [0, 0.01, 0.13, 0.019]], (u, v, P) => BL(P), { nu: 16 }); // receiver
      g.tube([[0.02, 0.012, -0.06, 0.004], [0.045, -0.005, -0.06, 0.004], [0.05, -0.008, -0.06, 0.009]], () => C(STL, M.METAL), { nu: 8 }); // bolt handle
      g.tube([[0, -0.02, -0.08, 0.003], [0, -0.045, -0.06, 0.003], [0, -0.045, -0.02, 0.003], [0, -0.02, 0.0, 0.003]], () => C(STL, M.METAL), { nu: 6 }); // trigger guard
      g.rbox([0, -0.04, 0.03], [0.014, 0.03, 0.03], (u, v, P) => BL(P), 5); // magazine
      g.tube([[0, 0.012, 0.12, 0.011], [0, 0.012, 0.58, 0.008]], (u, v, P) => BL(P), { nu: 12 }); // barrel
      m0 = g.mark();
      g.loft({
        y0: 0.55,
        y1: 0.77,
        nu: 18,
        nv: 14,
        prof: () => [0.02, 0.02, 0, 0],
        disp: (x, y, z, a) => (Math.abs(y - 0.58) < 0.012 || Math.abs(y - 0.745) < 0.012 ? 0.0012 * (Math.sin(a * 24) > 0 ? 1 : 0) : 0),
        col: (u, v, P) => C(mul([0.11, 0.115, 0.12], 0.9 + 0.2 * noise3(P[0] * 300, P[2] * 300, P[1] * 50)), M.METAL),
      });
      alongZ(m0, 0.012); // the suppressor, knurled bands at each end
      m0 = g.mark();
      g.loft({
        y0: -0.12,
        y1: 0.13,
        nu: 18,
        nv: 16,
        prof: (v) => {
          const r = 0.013 + 0.009 * sm(0.75, 0.95, v) + 0.006 * sm(0.18, 0.02, v);
          return [r, r, 0, 0];
        },
        col: (u, v) => (v > 0.985 || v < 0.015 ? C([0.1, 0.18, 0.22], M.GLASS) : C([0.06, 0.06, 0.065], M.METAL)),
      });
      alongZ(m0, 0.065); // the scope, bells at each end
      g.tube([[0, 0.075, 0.0, 0.009], [0, 0.092, 0.0, 0.009]], () => C([0.07, 0.07, 0.07], M.METAL), { nu: 10 }); // turrets
      g.tube([[0.012, 0.065, 0.0, 0.008], [0.026, 0.065, 0.0, 0.008]], () => C([0.07, 0.07, 0.07], M.METAL), { nu: 10 });
      for (const z of [-0.06, 0.07]) g.rbox([0, 0.04, z], [0.016, 0.025, 0.01], () => C(STL, M.METAL), 4); // rings
      return g;
    });
  }
  // ================= MASONRY =================
  // one brick (or one stone block) at unit size, scaled to each brick by its instance; four variants so neighbours differ. Chipped arrises, a pitted face, a few cracks
  function brick(R, kind, n) {
    return get(R, kind + ':' + n, () => {
      const g = new Geo(),
        st = kind === 'stone',
        sd = n * 17.3;
      g.rbox([0, 0, 0], [1, 1, 1], (u, v, P) => {
        const sp = noise3(P[0] * 9 + sd, P[1] * 9, P[2] * 9) * 0.5 + noise3(P[0] * 31, P[1] * 31 + sd, P[2] * 31) * 0.5,
          cr = Math.abs(noise3(P[0] * 4 + sd, P[1] * 4, P[2] * 4) - 0.5) < 0.02;
        let c = [0.86 + 0.28 * sp, 0.86 + 0.26 * sp, 0.86 + 0.24 * sp];
        if (st) c = mix(c, [0.62, 0.66, 0.5], sm(0.6, 0.75, fbm(P[0] * 3 + sd, P[1] * 3, P[2] * 3, 2)) * 0.5); // lichen on the stone
        else c = mix(c, [1.15, 1.1, 1.0], sm(0.55, 0.7, fbm(P[0] * 5 + sd, P[1] * 5, P[2] * 5, 2)) * 0.25); // efflorescence
        if (cr) c = mul(c, 0.5);
        return C(c, M.MASON);
      }, st ? 3.2 : 5, {
        nu: 12,
        nv: 7,
        deform: (P) => {
          const edge = Math.max(Math.abs(P[0]), Math.abs(P[1]), Math.abs(P[2])),
            e2 = Math.abs(P[0]) + Math.abs(P[1]) + Math.abs(P[2]),
            chip = (st ? 0.17 : 0.05) * Math.pow(sm(1.6, 2.6, e2 - edge), 1) * (noise3(P[0] * 3 + sd, P[1] * 3, P[2] * 3 - sd) > 0.45 ? 1 : 0.2),
            pit = (st ? 0.04 : 0.015) * (fbm(P[0] * 6 + sd, P[1] * 6, P[2] * 6, 3) - 0.5),
            k = 1 - chip + pit;
          return [P[0] * k, P[1] * k, P[2] * k];
        },
      });
      return g;
    });
  }
  M.MASON = 30;
  G.models = { zombie, rook, jeepBody, wheel, jerry, pump, crate, longRifle, brick, tris: {}, M, cache };
})(typeof globalThis !== 'undefined' ? (globalThis.G = globalThis.G || {}) : this);
