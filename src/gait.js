// ===== gait.js : where a walking figure's feet go, drawn only. Each foot is set down on a spot of the ground and held there while it carries weight. =====
// Render-only. Nothing here touches the simulation or its hash. Written for the survivor first and meant for the dead next: everything about the body
// comes in through the sizes object (P), and the caller says each frame where the hips are, which way the body faces, how fast it goes and how low it is.
//
// HOW IT WORKS. The figure's body in the game is one block sliding over the ground; the legs are drawn. Here each foot is either PLANTED (a fixed spot in
// the world, never moved while it is down, so it cannot slide) or SWINGING (lifted at one spot and carried to the next). When the figure moves, steps
// follow a person's timing: the step rate rises with speed (about 1.6 steps a second at a slow walk, 1.9 at a brisk walk, near 3 running, from
// published gait studies as I remember them; the exact numbers here are my fit, not measured data), a step can only be so long in each direction
// (sideways and backward steps are short), and in a run both feet are off the ground for a moment. Each foot is put down where the hips will be half
// way through its time on the ground, so the hips pass over it. Standing, a foot steps only when it is out of place: after a stop, a turn on the spot
// (the feet step round in small steps), a change of stance, or bringing the rifle up (the feet go to a shooter's stance). The hips ride as high as the
// planted legs allow, so they rise over a foot and dip between steps, and they sway over the foot that carries the weight.
(function (G) {
  'use strict';
  const TAU = Math.PI * 2;
  const wrap = (a) => a - TAU * Math.round(a / TAU);
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
  const mix = (a, b, k) => a + (b - a) * k;
  const s5 = (q) => q * q * q * (q * (q * 6 - 15) + 10); // a smooth start and finish (no jolt at either end)
  // THE SURVIVOR'S SIZES, metres: thigh and shin as his drawn model has them (scene.js legs), the ankle above the sole, the heel behind and the ball of the
  // foot ahead of the ankle, half the width between hip joints, and how far apart the feet stand
  const ROOK = {
    T: 0.384,
    Sh: 0.344,
    ank: 0.08,
    heel: 0.06,
    ball: 0.13,
    hipW: 0.095,
    stand: 0.11, // half the width between the feet, standing
    crouch: 0.15, // and crouched
    hipStand: 0.806, // hip joint height over the ground standing still (legs all but straight)
    hipCrouch: 0.47,
    lenF: 1.7, // the longest step forward running (m; about 1.4 at a jog), backward, and sideways; crouched steps are shorter
    lenB: 0.5,
    lenS: 0.42,
    lenFc: 0.6,
    lenBc: 0.4,
    lenSc: 0.34,
  };
  function foot(sd) {
    return { sd, sw: false, x: 0, z: 0, y: 0, yaw: 0, land: -9, lift: -9, p0: 0, ax: 0, ay: 0, az: 0, tx: 0, tz: 0, tyaw: 0, T: 0.3, h: 0.06, lp: 0, pitch: 0, kind: 0 };
  }
  function make(P) {
    return { P: P || ROOK, t: null, f: [foot(-1), foot(1)], last: -1, mv: false, vx: 0, vz: 0, hip: null, sway: 0, yawR: 0, yaw0: 0, ev: [], out: null };
  }
  // the step rate (steps a second) and the share of a stride a foot spends in the air, for a speed and direction and how low the body is (0 up, 1 crouched)
  function timing(P, sp, vf, vl, c) {
    const base = mix(sp < 2 ? 1.1 + 0.6 * sp : 2.3 + 0.2 * (sp - 2), 1.0 + 0.9 * sp, c);
    const cf = sp > 1e-3 ? vf / sp : 1,
      cs = sp > 1e-3 ? vl / sp : 0,
      Lf = cf >= 0 ? mix(P.lenF, P.lenFc, c) : mix(P.lenB, P.lenBc, c),
      Ls = mix(P.lenS, P.lenSc, c),
      Lmax = 1 / Math.sqrt((cf / Lf) ** 2 + (cs / Ls) ** 2);
    const f = cl(Math.max(base, sp / Lmax), 0.9, 3.6),
      Ts = 1 / f,
      run = (1 - c) * cl((sp - 2.0) / 0.7, 0, 1) * cl(cf * 2, 0, 1); // a run: both feet off the ground for a moment
    const swing = mix(mix(0.76, 0.72, c), 1.5, run) * Ts;
    return { Ts, swing, stance: 2 * Ts - swing, run };
  }
  // where a foot of side sd stands with the body at (x, z) facing yaw: [x, z, yaw]. aim: the shooter's stance (left foot ahead, toes turned right)
  function home(P, sd, x, z, yaw, c, aim) {
    const w = mix(P.stand, P.crouch, c) + 0.01 * aim,
      lx = sd * w + aim * (sd < 0 ? -0.02 : 0.01),
      lz = aim * (sd < 0 ? 0.13 : -0.11),
      cs = Math.cos(yaw),
      sn = Math.sin(yaw);
    return [x + lx * cs + lz * sn, z - lx * sn + lz * cs, yaw + sd * 0.1 + aim * 0.55];
  }
  function reset(S, I) {
    for (const F of S.f) {
      const h = home(S.P, F.sd, I.x, I.z, I.yaw, I.c, I.aim);
      Object.assign(F, { sw: false, x: h[0], z: h[1], yaw: h[2], y: I.gy(h[0], h[1]), land: I.t - 5, lift: I.t - 6, pitch: 0, lp: 0 });
    }
    S.mv = false;
    S.last = -1;
    S.hip = null;
    S.vx = I.vx;
    S.vz = I.vz;
    S.sway = 0;
    S.yawR = 0;
    S.yaw0 = I.yaw;
  }
  // the ankle of a foot whose spot is (x, y, z) facing yaw, tipped by pitch (toe up positive) about its heel (pitch > 0) or the ball of the foot (< 0)
  function ankleAt(P, x, y, z, yaw, pitch) {
    const fx = Math.sin(yaw),
      fz = Math.cos(yaw),
      c = Math.cos(pitch),
      s = Math.sin(pitch);
    let a, u;
    if (pitch >= 0) {
      a = -P.heel + (P.heel * c - P.ank * s);
      u = P.heel * s + P.ank * c;
    } else {
      a = P.ball + (-P.ball * c - P.ank * s);
      u = -P.ball * s + P.ank * c;
    }
    return [x + fx * a, y + u, z + fz * a];
  }
  // I: { t game seconds, x z the body's ground point, y the hip block's base (ground under the body), yaw (forward = (sin, cos)), vx vz, c crouch 0..1,
  //      aim 0..1, gy(x, z) ground height, hipZ how far the hips sit behind the body's middle }
  function update(S, I) {
    const P = S.P;
    S.ev.length = 0;
    if (S.t == null || I.t < S.t - 1e-6 || I.t - S.t > 0.6 || Math.hypot(I.x - S.px, I.z - S.pz) > 1.5) reset(S, I);
    const dt = Math.max(0, I.t - S.t);
    S.t = I.t;
    S.px = I.x;
    S.pz = I.z;
    const t = I.t,
      kv = 1 - Math.exp(-dt / 0.08);
    S.vx += (I.vx - S.vx) * kv;
    S.vz += (I.vz - S.vz) * kv;
    S.yawR += (dt > 1e-6 ? wrap(I.yaw - S.yaw0) / dt - S.yawR : 0) * (1 - Math.exp(-dt / 0.1));
    S.yaw0 = I.yaw;
    const vx = S.vx,
      vz = S.vz,
      sp = Math.hypot(vx, vz),
      fwx = Math.sin(I.yaw),
      fwz = Math.cos(I.yaw),
      vf = vx * fwx + vz * fwz,
      vl = vx * fwz - vz * fwx; // along his facing, and to his right
    S.mv = S.mv ? sp > 0.08 : sp > 0.15;
    const Tm = timing(P, Math.max(sp, 0.3), vf, vl, I.c),
      aim = S.mv ? I.aim * 0.4 : I.aim;
    // a foot's landing spot for a landing at time tl: where the hips will be then, plus half its time on the ground of travel, so the hips pass over it
    const target = (F, tl, other) => {
      const ahead = Math.max(0, tl - t) + (S.mv ? Tm.stance * mix(mix(0.33, 0.36, I.c), 0.38, Tm.run) : 0),
        h = home(P, F.sd, I.x + vx * ahead, I.z + vz * ahead, I.yaw, I.c, aim);
      if (other && !other.sw) {
        // never across the other foot: kept at least 9 cm to its own side of it, measured across the way he faces
        const rx = Math.cos(I.yaw),
          rz = -Math.sin(I.yaw),
          gap = (h[0] - other.x) * rx + (h[1] - other.z) * rz;
        if (gap * F.sd < 0.09) {
          const d = F.sd * 0.09 - gap;
          h[0] += rx * d;
          h[1] += rz * d;
        }
      }
      return h;
    };
    const lift = (i, T, hh) => {
      const F = S.f[i],
        o = S.f[1 - i];
      const A = ankleAt(P, F.x, F.y, F.z, F.yaw, F.pitch);
      F.sw = true;
      F.lift = t;
      F.T = T;
      F.h = hh;
      F.ax = A[0];
      F.ay = A[1];
      F.az = A[2];
      F.yaw0 = F.yaw;
      F.lp = F.pitch;
      // the foot comes down heel first walking forward, toes first walking backward, flat sideways and crouched
      const k = sp > 0.2 ? vf / sp : 0;
      F.kind = S.mv ? (k > 0.3 ? 1 : k < -0.3 ? -1 : 0) : 0;
      F.dp = F.kind > 0 ? mix(0.3, 0.12, Tm.run) * (1 - 0.5 * I.c) : F.kind < 0 ? -0.22 : 0;
      F.oth = o;
    };
    // the feet in the air go on toward their spots; a foot whose time is up is set down
    for (let i = 0; i < 2; i++) {
      const F = S.f[i];
      if (!F.sw) continue;
      const h = target(F, F.lift + F.T, S.f[1 - i]);
      F.tx = h[0];
      F.tz = h[1];
      const dy = wrap(h[2] - F.yaw0);
      F.tyaw = F.yaw0 + cl(dy, -1.1, 1.1); // a step turns the foot at most about 60 degrees
      if (t - F.lift >= F.T) {
        F.sw = false;
        F.x = F.tx;
        F.z = F.tz;
        F.yaw = F.tyaw;
        F.y = I.gy(F.x, F.z);
        F.land = t;
        F.pitch = F.dp;
        S.last = i;
        S.ev.push({ x: F.x, z: F.z, yaw: F.yaw, sd: F.sd });
      }
    }
    // which planted foot lifts next
    const A0 = S.f[0],
      A1 = S.f[1],
      reach = (F) => Math.hypot(F.x - I.x, F.z - I.z);
    if (S.mv) {
      const rmax = Math.sqrt(Math.max(0.01, (P.T + P.Sh) ** 2 - (mix(P.hipStand - 0.12, P.hipCrouch - 0.05, I.c) - P.ank) ** 2)) + P.ball * 0.8; // as far as a leg reaches with the knee bent a little and the heel up
      for (let i = 0; i < 2; i++) {
        const F = S.f[i],
          o = S.f[1 - i];
        if (F.sw) continue;
        let go = false;
        if (Tm.run >= 0.5) {
          // (version 152) RUNNING, one rule: a foot comes up when its own time on the ground is done (the older of two planted feet first), or when it
          // is stretched as far as the leg goes; and it comes down one step's time after the other foot does. So the feet keep turns, left, right, left,
          // with a moment off the ground between. Before, the walking rules ran here too, and a stretched leg cut the other foot's swing short, so both
          // feet came down together: the gallop.
          go = (t - F.land >= Tm.stance && (o.sw || o.land >= F.land)) || (t - F.land > 0.05 && S.out && S.out.pull[i] > 0.004);
        } else if (!o.sw) {
          if (S.last === 1 - i || o.land > F.land) go = t - F.land >= Tm.stance - (S.last < 0 ? 9 : 0) || (Tm.run < 0.5 && t - o.land >= Tm.Ts - Tm.swing); // running, a foot keeps its own time on the ground
          else if (S.last < 0 || t - Math.max(F.land, o.land) > Tm.stance + 0.05) {
            // setting off: the foot on the side he goes leads a sidestep; otherwise the foot further behind
            const lead = Math.abs(vl) > Math.abs(vf) ? (vl > 0 ? 1 : 0) : ((A0.x - A1.x) * vx + (A0.z - A1.z) * vz < 0 ? 0 : 1);
            go = i === lead;
          }
          if ((reach(F) > rmax || (S.out && S.out.pull[i] > 0.004) || Math.abs(wrap(F.yaw - I.yaw)) > 1.3) && (S.last !== i || t - F.land > 0.1)) go = true; // stretched as far as it goes, or twisted round past what a hip turns: it has to come up
        } else if ((reach(F) > rmax + 0.15 * Tm.run || (S.out && S.out.pull[i] > 0.004)) && (t - o.lift) / o.T > 0.3) {
          o.T = t - o.lift; // stretched as far as it goes while the other foot is still in the air: that one comes down short, now, and this one comes up next
        } else go = Tm.run > 0.5 && S.last === i && t - F.land >= Tm.stance; // running: up before the other comes down (both feet off the ground a moment)
        if (go) {
          // (version 149) it comes down one step's time after the other foot does, so the feet keep turns: left, right, left. Before, running let both feet fall
          // into step together, a two-footed bound that looked like a skipping gallop
          const oLand = o.sw ? o.lift + o.T : o.land,
            T = cl(oLand + Tm.Ts - t, Tm.swing * 0.6, Tm.swing * 1.4);
          lift(i, T, mix(0.07, 0.06, I.c) + 0.14 * Tm.run);
          break;
        }
      }
      if (S.last < 0 && (A0.sw || A1.sw)) S.last = A0.sw ? 1 : 0;
    } else if (!A0.sw && !A1.sw && t - Math.max(A0.land, A1.land) > 0.06) {
      // standing: a foot out of its place steps to it, the worse one first
      let bi = -1,
        bs = 1;
      for (let i = 0; i < 2; i++) {
        const F = S.f[i],
          h = home(P, F.sd, I.x, I.z, I.yaw, I.c, aim),
          e = Math.hypot(F.x - h[0], F.z - h[1]),
          ey = Math.abs(wrap(F.yaw - h[2])),
          sc = e / 0.08 + ey / 0.45;
        if ((e > 0.08 || ey > 0.45) && sc > bs) {
          bs = sc;
          bi = i;
        }
      }
      if (bi >= 0) {
        const F = S.f[bi],
          h = home(P, F.sd, I.x, I.z, I.yaw, I.c, aim);
        lift(bi, 0.26 + 0.3 * Math.min(0.4, Math.hypot(F.x - h[0], F.z - h[1])), 0.05);
      }
    }
    // each foot's ankle and tilt now
    const out = S.out || (S.out = { ank: [[], []], yaw: [0, 0], pitch: [0, 0], down: [1, 1], hip: [[], []], knee: [[], []], pull: [0, 0] });
    let hipTop = mix(P.hipStand - 0.012 * Math.min(1, sp / 2) - 0.05 * Tm.run, P.hipCrouch, I.c) + I.y;
    for (let i = 0; i < 2; i++) {
      const F = S.f[i];
      if (!F.sw) {
        // on the ground: heel down onto the sole after a heel strike, then (moving) the heel rising as the body passes ahead, rolling onto the ball
        const s = t - F.land,
          q = S.mv ? s / Tm.stance : 0;
        let pit = F.pitch * Math.max(0, 1 - s / 0.1);
        // (version 154) the heel comes up by how far his hips have gone on ahead of the foot (from 12 cm ahead, right up at 45 cm), not by the clock:
        // the leg reaches back, the heel lifts and he goes over the ball of the foot, steep by the time it leaves the ground (a person's foot leaves
        // at 60 degrees or so). That keeps the hips up between steps: they dipped 13 cm at a walk, now 5 to 6 (a person's is 4 to 5). Backing up, the
        // toes lift a little instead, by the clock as before.
        if (S.mv && F.kind < 0) {
          if (q > 0.5) pit = 0.18 * ((q - 0.5) / 0.5) ** 2;
        } else if (S.mv) {
          const d = (I.x - F.x) * Math.sin(F.yaw) + (I.z - F.z) * Math.cos(F.yaw),
            va = vx * Math.sin(F.yaw) + vz * Math.cos(F.yaw), // only while he is going on the way the foot points: pulling up or turning back, the heel comes down
            r = cl((d - 0.12) / mix(0.33, 0.22, I.c), 0, 1) * cl(va / 0.5, 0, 1),
            rr = cl((q - 0.25) / 0.75, 0, 1),
            up = mix(-mix(0.95, 0.8, I.c) * r * Math.sqrt(r), -rr * rr, Tm.run); // running, by the clock: up from a quarter of its time on the ground
          if (up < 0) pit = up;
        }
        F.pitch = pit;
        const A = ankleAt(P, F.x, F.y, F.z, F.yaw, pit);
        out.ank[i] = A;
        out.yaw[i] = F.yaw;
        out.pitch[i] = pit;
        out.down[i] = 1;
      } else {
        const q = Math.min(1, (t - F.lift) / F.T),
          k = s5(q),
          gy = I.gy(F.tx, F.tz),
          pit = mix(F.lp, F.dp, k) + 0.12 * Math.sin(Math.PI * q) * (F.kind !== 0 ? 1 : 0.3),
          B = ankleAt(P, F.tx, gy, F.tz, F.tyaw, F.dp),
          up = F.h * Math.sin(Math.PI * Math.pow(q, 0.8));
        out.ank[i] = [mix(F.ax, B[0], k), mix(F.ay, B[1], k) + up, mix(F.az, B[2], k)];
        out.yaw[i] = F.yaw0 + wrap(F.tyaw - F.yaw0) * k;
        out.pitch[i] = pit;
        out.down[i] = 0;
      }
    }
    // the hips sway over the foot that carries him
    const rx = Math.cos(I.yaw),
      rz = -Math.sin(I.yaw);
    let sup = 0,
      nd = 0;
    for (let i = 0; i < 2; i++)
      if (out.down[i]) {
        sup += (out.ank[i][0] - I.x) * rx + (out.ank[i][2] - I.z) * rz;
        nd++;
      }
    const swayT = S.mv && nd === 1 ? cl(sup * 0.25, -0.03, 0.03) * (1 - Tm.run) : 0;
    S.sway += (swayT - S.sway) * (1 - Math.exp(-dt / 0.12));
    // the pelvis turns a little with the leg that swings forward, and lags the chest in a turn, following the feet
    const lz = (i) => (out.ank[i][0] - I.x) * Math.sin(I.yaw) + (out.ank[i][2] - I.z) * Math.cos(I.yaw);
    const fy = wrap((out.yaw[0] + out.yaw[1]) / 2 - I.yaw - aim * 0.55),
      pyaw = cl(0.35 * (lz(1) - lz(0)), -0.14, 0.14) + cl(fy, -0.55, 0.55) * 0.5;
    let roll = 0;
    for (let i = 0; i < 2; i++)
      if (!out.down[i] && S.mv) roll += S.f[i].sd * 0.06 * Math.sin(Math.PI * Math.min(1, (t - S.f[i].lift) / S.f[i].T)) * (1 - Tm.run); // the hip of the swinging leg drops a little
    // hip joints across the ground; then the hips' height: up to their height when nothing holds them down, at once down to what the planted legs
    // reach from where each hip joint is, never sunk further than a deep knee bend
    const pc = Math.cos(I.yaw + pyaw),
      ps = Math.sin(I.yaw + pyaw),
      cx = I.x + rx * S.sway + Math.sin(I.yaw) * (I.hipZ || 0),
      cz = I.z + rz * S.sway + Math.cos(I.yaw) * (I.hipZ || 0);
    for (let i = 0; i < 2; i++)
      if (out.down[i] || (S.mv && Tm.run < 0.5 && (t - S.f[i].lift) / S.f[i].T > 0.5)) {
        // (version 154) a walking foot on its way down holds the hips too, through the second half of its swing: they come down to meet the step
        // over those frames. Before, they dropped 4 cm in the one frame the heel struck.
        const sd = S.f[i].sd,
          A = out.ank[i],
          d = Math.hypot(A[0] - (cx + pc * sd * P.hipW), A[2] - (cz - ps * sd * P.hipW));
        hipTop = Math.min(hipTop, A[1] - sd * roll * P.hipW + Math.sqrt(Math.max(0, (P.T + P.Sh - 0.004) ** 2 - d * d)));
      }
    hipTop = Math.max(hipTop, mix(P.hipStand - 0.2, P.hipCrouch - 0.1, I.c) + I.y);
    if (S.hip == null) S.hip = hipTop;
    S.hip = Math.min(hipTop, S.hip + (hipTop - S.hip) * (1 - Math.exp(-dt / 0.035)));
    // (version 152) RUNNING HIPS: through each time on the ground they sink 5 cm and come back as the leg gives and pushes, then they rise and fall in
    // the air as anything thrown does, landing as fast as they left: about 9 cm from the top to the bottom at a run (a runner's is 6 to 10 cm). The
    // sink is matched to the fall, so there is no jolt at either end. Before, the hips stayed at one height running.
    if (nd > 0 || !S.mv) S.toff = t;
    let hip = S.hip;
    if (Tm.run > 0 && S.mv) {
      const Hl = mix(P.hipStand - 0.07, P.hipCrouch, I.c) + I.y,
        Tf = Math.max(0.04, Tm.Ts - Tm.stance),
        dip = (9.81 * Tf * Tm.stance) / (2 * Math.PI);
      let hr;
      if (nd > 0) {
        let q = 1;
        for (let i = 0; i < 2; i++) if (out.down[i]) q = Math.min(q, (t - S.f[i].land) / Tm.stance);
        hr = Hl - dip * Math.sin(Math.PI * cl(q, 0, 1));
      } else {
        const a = t - S.toff;
        hr = Hl + 4.905 * Tf * a - 4.905 * a * a;
      }
      hip = mix(S.hip, hr, Tm.run);
    }
    out.hipY = hip;
    out.ev = S.ev;
    out.sway = S.sway;
    out.pyaw = pyaw;
    out.roll = roll;
    out.run = Tm.run;
    out.sp = sp;
    out.vf = vf;
    out.head = cl(S.yawR * 0.12, -0.45, 0.45); // in a turn the head goes round first
    // (version 150) leaning into a curve: as far as the push the ground gives to turn him asks (the tip whose tangent is speed times turn rate over g),
    // at most 8 degrees, eased in and out over about a tenth of a second; tipped toward the inside (negative is to his right)
    const bankT = S.mv ? -cl(Math.atan((Math.max(0, vf) * S.yawR) / 9.81), -0.14, 0.14) * (1 - 0.5 * I.c) : 0;
    S.bank = (S.bank || 0) + (bankT - (S.bank || 0)) * (1 - Math.exp(-dt / 0.12));
    out.bank = Math.abs(S.bank) > 0.003 ? S.bank : 0;
    // (version 152) THE CHEST, SHOULDERS AND HEAD WITH EACH STEP. The shoulders turn against the hips: as the right leg swings forward the chest turns
    // the other way, about 6 degrees each way walking and 12 running (with the rifle in both hands the arms cannot swing free, so the turn of the chest is
    // what is left of the arm swing). The chest tips a little over the foot that carries him, about 2 degrees. The head turns back against the chest,
    // so the eyes stay on the way ahead. With the rifle raised the chest is held still on it. bob: how far the hips are above or below their own
    // average just now, so that the rifle in his hands rides up and down with the chest.
    const free = (1 - cl(I.aim, 0, 1)) * (1 - 0.4 * I.c),
      twT = -cl(mix(0.2, 0.35, Tm.run) * (lz(1) - lz(0)), -0.24, 0.24) * free,
      crT = nd === 1 && S.mv ? -cl(sup * 0.4, -0.045, 0.045) * free : 0,
      ke = 1 - Math.exp(-dt / 0.06);
    S.tw = (S.tw || 0) + (twT - (S.tw || 0)) * ke;
    S.cr = (S.cr || 0) + (crT - (S.cr || 0)) * ke;
    if (S.hipAvg == null) S.hipAvg = hip;
    S.hipAvg += (hip - S.hipAvg) * (1 - Math.exp(-dt / 0.35));
    out.chest = [S.tw, S.cr];
    out.head -= 0.7 * S.tw;
    out.bob = cl(hip - S.hipAvg, -0.06, 0.06);
    // the knees between hips and ankles, bent the way each foot points
    for (let i = 0; i < 2; i++) {
      const sd = S.f[i].sd,
        H = [cx + pc * sd * P.hipW, hip + sd * roll * P.hipW, cz - ps * sd * P.hipW],
        A = out.ank[i];
      let dx = A[0] - H[0],
        dy = A[1] - H[1],
        dz = A[2] - H[2],
        r = Math.hypot(dx, dy, dz);
      const L = P.T + P.Sh - 1e-3;
      out.pull[i] = r > L ? r - L : 0; // how far the ankle had to be pulled up to the hip: a planted foot pulled is a foot seen to slide
      if (r > L) {
        dx *= L / r;
        dy *= L / r;
        dz *= L / r;
        r = L;
        out.ank[i] = [H[0] + dx, H[1] + dy, H[2] + dz];
      }
      dx /= r;
      dy /= r;
      dz /= r;
      // the knee's way: where the foot points, turned a little out, as a person's knees track over their toes
      const ky = out.yaw[i] + sd * 0.08 + I.c * sd * 0.12;
      let px = Math.sin(ky),
        py = 0,
        pz = Math.cos(ky);
      const dd = px * dx + py * dy + pz * dz;
      px -= dd * dx;
      py -= dd * dy;
      pz -= dd * dz;
      const pl = Math.hypot(px, py, pz) || 1;
      const a = (P.T * P.T - P.Sh * P.Sh + r * r) / (2 * r),
        h = Math.sqrt(Math.max(0, P.T * P.T - a * a));
      out.hip[i] = H;
      out.knee[i] = [H[0] + dx * a + (px / pl) * h, H[1] + dy * a + (py / pl) * h, H[2] + dz * a + (pz / pl) * h];
    }
    return out;
  }
  G.gait = { make, update, ankleAt, timing, ROOK };
})(typeof window !== 'undefined' ? window.G || (window.G = {}) : globalThis.G || (globalThis.G = {}));
