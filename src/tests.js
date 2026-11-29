// ===== tests.js : the built-in suite. Runs headless in Node and on the page. =====
(function (G) {
  'use strict';
  const C = G.core,
    Gm = G.game,
    S = C.S,
    NI = C.NI,
    O = C.O,
    IO = C.IO,
    FL = C.FLAG;
  // pass limits: provisional, measured on the build and listed for approval
  const LIM = {
    stackDrift: 0.02,
    stackPen: 0.01,
    energyGain: 0.001,
    pilePen: 0.08,
    sightTol: 0.02,
    projTol: 1e-6,
    maxResSteps: 900,
  };

  function scenePile(seed) {
    const r = new C.RNG(seed);
    const w = new C.World(400);
    w.addBox(0, -1, 0, 20, 1, 20, 0, { kind: 1, friction: 0.7 });
    for (let i = 0; i < 40; i++) {
      // non-overlapping start: 4 x 4 grid, 1.3 m spacing, layers 1.3 m apart, small jitter; top layer about 4 m up
      const x = -2 + (i % 4) * 1.3 + r.range(-0.1, 0.1),
        z = -2 + ((i >> 2) % 4) * 1.3 + r.range(-0.1, 0.1),
        y = 0.7 + (i >> 4) * 1.3;
      if (r.f() < 0.6)
        w.addBox(x, y, z, r.range(0.2, 0.6), r.range(0.2, 0.6), r.range(0.2, 0.6), r.range(2, 30), {
          q: Gm.yawQ(r.range(-1, 1), r.range(-1, 1)),
        });
      else w.addSphere(x, y, z, r.range(0.15, 0.5), r.range(1, 20), { restitution: 0.3 });
    }
    return w;
  }
  function energy(w, withDamp) {
    let e = 0;
    const F = w.F;
    for (let b = 0; b < w.n; b++) {
      const o = b * S;
      if (F[o + O.MASS] <= 0 || !(w.I[b * NI + IO.FL] & FL.F_ACTIVE)) continue;
      const m = F[o + O.MASS];
      e += 0.5 * m * (F[o + 7] ** 2 + F[o + 8] ** 2 + F[o + 9] ** 2) + m * C.GRAV * F[o + 1];
      // rotational (approximate with world inverse inertia not stored for sleepers; use local)
      const ix = F[o + O.MASS] > 0 && w.F[o + 14] > 0 ? 1 / w.F[o + 14] : 0,
        iy = w.F[o + 15] > 0 ? 1 / w.F[o + 15] : 0,
        iz = w.F[o + 16] > 0 ? 1 / w.F[o + 16] : 0;
      e += ((0.5 * (ix + iy + iz)) / 3) * (F[o + 10] ** 2 + F[o + 11] ** 2 + F[o + 12] ** 2);
    }
    return e;
  }
  const T = [];
  function test(group, name, fn) {
    T.push({ group, name, fn });
  }

  // ---------------- engine ----------------
  test('engine', 'Determinism: same seed and inputs give the same state hash', () => {
    const run = () => {
      const w = scenePile(77);
      for (let i = 0; i < 600; i++) w.step();
      return w.hash();
    };
    const a = run(),
      b = run();
    const w = scenePile(77);
    for (let i = 0; i < 300; i++) w.step();
    const w2 = new C.World(400);
    w2.copyFrom(w);
    for (let i = 0; i < 300; i++) {
      w.step();
      w2.step();
    }
    return {
      pass: a === b && w.hash() === w2.hash() && w.hash() === a,
      detail: 'run A ' + C.hstr(a) + ', run B ' + C.hstr(b) + ', copied mid-run ' + C.hstr(w2.hash()),
    };
  });
  test('engine', 'Stack stability: six boxes stand for 900 steps', () => {
    const w = new C.World(64);
    w.addBox(0, -1, 0, 10, 1, 10, 0, { kind: 1 });
    for (let i = 0; i < 6; i++) w.addBox(0, 0.5 + i, 0, 0.5, 0.5, 0.5, 10);
    let pen = 0;
    for (let s = 0; s < 900; s++) {
      w.step();
      for (let c = 0; c < w.nc; c++) pen = Math.max(pen, w.CF[c * C.CS + C.C_D]);
    }
    let drift = 0;
    for (let i = 1; i < 7; i++) {
      const o = i * S;
      drift = Math.max(drift, Math.sqrt(w.F[o] ** 2 + w.F[o + 2] ** 2), Math.abs(w.F[o + 1] - (0.5 + i - 1)));
    }
    return {
      pass: drift < LIM.stackDrift && pen < LIM.stackPen,
      detail:
        'max drift ' +
        drift.toFixed(4) +
        ' m (limit ' +
        LIM.stackDrift +
        '), max penetration ' +
        pen.toFixed(4) +
        ' m (limit ' +
        LIM.stackPen +
        ')',
    };
  });
  test('engine', 'Energy gain: a falling, bouncing pile never gains energy', () => {
    const w = scenePile(5);
    for (let b = 0; b < w.n; b++) {
      w.F[b * S + O.LD] = 0;
      w.F[b * S + O.AD] = 0;
    }
    const e0 = energy(w);
    let emax = e0,
      worst = 0;
    for (let i = 0; i < 900; i++) {
      w.step();
      const e = energy(w);
      if (e > emax) emax = e;
    }
    worst = (emax - e0) / Math.abs(e0);
    return {
      pass: worst <= LIM.energyGain,
      detail:
        'start ' +
        e0.toFixed(2) +
        ' J, highest ' +
        emax.toFixed(2) +
        ' J, gain ' +
        (worst * 100).toFixed(3) +
        '% (limit ' +
        LIM.energyGain * 100 +
        '%)',
    };
  });
  test('engine', 'Penetration depth in a 40-body pile', () => {
    const w = scenePile(9);
    let pen = 0,
      at = 0;
    for (let i = 0; i < 900; i++) {
      w.step();
      if (i > 120)
        for (let c = 0; c < w.nc; c++) {
          const d = w.CF[c * C.CS + C.C_D];
          if (d > pen) {
            pen = d;
            at = i;
          }
        }
    }
    return {
      pass: pen < LIM.pilePen,
      detail:
        'deepest contact ' + pen.toFixed(4) + ' m at step ' + at + ' after settling began (limit ' + LIM.pilePen + ')',
    };
  });
  test('engine', 'NaN output: blasts, welds and projectiles stay finite', () => {
    const g = Gm.newGame(4242);
    const w = g.w;
    Gm.cmdSync(g, ['a', 5, 0, 6000]);
    Gm.cmdSync(g, ['a', 4, 500, 9000]);
    for (let i = 0; i < 3; i++) Gm.cmdSync(g, ['e']);
    let bad = 0;
    for (let k = 0; k < w.n * S; k++) if (!Number.isFinite(w.F[k])) bad++;
    return { pass: bad === 0, detail: bad + ' non-finite values in ' + w.n * S + ' state floats' };
  });

  // ---------------- game ----------------
  function botPlay(seed, maxTurns, checkPreviewEvery, opts) {
    const g = Gm.newGame(seed, opts);
    if (G.capDbg) g.dbg = G.capDbg;
    const r = new C.RNG(seed ^ 0xb07);
    const M = g.M;
    let previews = 0,
      previewMismatch = 0,
      actions = 0;
    const goal = () => {
      const s = g.s;
      const v = s.ents[s.vargaIdx];
      if (v && v.st === Gm.ST.BOUND) return [g.w.F[v.b * S], g.w.F[v.b * S + 2]];
      if (s.turn < 20) {
        let best = null,
          bd = 1e9;
        const o = Gm.op(g);
        for (const c of s.ents)
          if (c.t === 'cache' && c.st === Gm.ST.OK) {
            const d = (g.w.F[c.b * S] - g.w.F[o.b * S]) ** 2 + (g.w.F[c.b * S + 2] - g.w.F[o.b * S + 2]) ** 2;
            if (d < bd) {
              bd = d;
              best = c;
            }
          }
        if (best) return [g.w.F[best.b * S], g.w.F[best.b * S + 2]];
      }
      const lz = M.lz[0];
      return lz;
    };
    while (!g.s.over && g.s.turn <= maxTurns) {
      if (g.s.pick) {
        Gm.cmdSync(g, ['p', r.int(3)]);
        continue;
      }
      if (g.s.phase !== 'player' || g.s.ap <= 0) {
        Gm.cmdSync(g, ['e']);
        continue;
      }
      const av = Gm.availableVerbs(g);
      if (!av.length) {
        Gm.cmdSync(g, ['e']);
        continue;
      }
      const o = Gm.op(g);
      const b = o.hidden >= 0 ? g.s.ents[o.hidden].b : o.b;
      const ox = g.w.F[b * S],
        oz = g.w.F[b * S + 2];
      if (r.f() < 0.1) {
        if (Gm.cmdSync(g, ['s', r.int(3)])) {
          actions++;
          continue;
        }
      }
      let verb = 0,
        ax = 0,
        az = 0,
        part = 0;
      const close = [Gm.VERB.CHOKE, Gm.VERB.TALK, Gm.VERB.GRAB, Gm.VERB.HOLDUP].filter((v) => av.indexOf(v) >= 0);
      if (av.indexOf(Gm.VERB.LEAVE) >= 0 && (Gm.supplies(g.s) > 0 || g.s.turn > 20)) verb = Gm.VERB.LEAVE;
      else if (av.indexOf(Gm.VERB.SEARCH) >= 0) verb = Gm.VERB.SEARCH;
      else if (av.indexOf(Gm.VERB.LOOT) >= 0) verb = Gm.VERB.LOOT;
      else if (av.indexOf(Gm.VERB.MED) >= 0) verb = Gm.VERB.MED;
      else if (av.indexOf(Gm.VERB.FREE) >= 0) verb = Gm.VERB.FREE;
      else if (close.length && r.f() < 0.7) verb = close[r.int(close.length)];
      else if (av.indexOf(Gm.VERB.WATCH) >= 0 && r.f() < 0.15) verb = Gm.VERB.WATCH;
      else if (av.indexOf(Gm.VERB.HIDE) >= 0 && o.hidden >= 0 && r.f() < 0.5) verb = Gm.VERB.HIDE;
      else if (av.indexOf(Gm.VERB.BOX) >= 0 && r.f() < 0.05) verb = Gm.VERB.BOX;
      else {
        const roll = r.f();
        const thr = av.filter((v) => v >= Gm.VERB.BOTTLE && v <= Gm.VERB.PIPEB);
        const near = g.s.ents.find(
          (e) =>
            (e.t === 'guard' || e.t === 'heavy' || (e.t === 'dead' && e.st === Gm.ST.HUNT)) &&
            Gm.canAct(e) &&
            (g.w.F[e.b * S] - ox) ** 2 + (g.w.F[e.b * S + 2] - oz) ** 2 < 100,
        );
        if (near && roll < 0.18 && av.indexOf(Gm.VERB.W1) >= 0) {
          verb = Gm.VERB.W1;
          ax = g.w.F[near.b * S] - ox;
          az = g.w.F[near.b * S + 2] - oz;
          part = r.int(5);
        } else if (near && roll < 0.36 && av.indexOf(Gm.VERB.W2) >= 0) {
          verb = Gm.VERB.W2;
          ax = g.w.F[near.b * S] - ox;
          az = g.w.F[near.b * S + 2] - oz;
          part = r.int(5);
        } else if (roll < 0.44 && thr.length) {
          verb = thr[r.int(thr.length)];
          ax = r.range(-8, 8);
          az = r.range(-8, 8);
        } else if (near && roll < 0.12 && av.indexOf(Gm.VERB.TAG) >= 0) {
          verb = Gm.VERB.TAG;
          ax = g.w.F[near.b * S] - ox;
          az = g.w.F[near.b * S + 2] - oz;
        } else if (near && near.tag && roll < 0.3 && av.indexOf(Gm.VERB.SYNC) >= 0) {
          verb = Gm.VERB.SYNC;
          ax = g.w.F[near.b * S] - ox;
          az = g.w.F[near.b * S + 2] - oz;
        } else if (near && roll < 0.35 && av.indexOf(1) >= 0) {
          verb = 1;
          ax = g.w.F[near.b * S] - ox;
          az = g.w.F[near.b * S + 2] - oz;
          part = r.int(5);
        } else if (near && roll < 0.35 && av.indexOf(Gm.VERB.RIFLE) >= 0) {
          verb = Gm.VERB.RIFLE;
          ax = g.w.F[near.b * S] - ox;
          az = g.w.F[near.b * S + 2] - oz;
          part = r.int(5);
        } else if (roll < 0.42 && av.indexOf(3) >= 0) {
          verb = 3;
          ax = r.range(-8, 8);
          az = r.range(-8, 8);
        } else if (roll < 0.46 && av.indexOf(5) >= 0) {
          verb = 5;
          ax = r.range(-10, 10);
          az = r.range(-10, 10);
        } else if (roll < 0.5) {
          verb = 2;
          ax = r.range(-1, 1);
          az = r.range(-1, 1);
        } else {
          verb =
            av.indexOf(Gm.VERB.DRAG) >= 0 && g.s.ents[g.s.vargaIdx] && g.s.ents[g.s.vargaIdx].st === Gm.ST.FREE
              ? Gm.VERB.DRAG
              : 0;
          const [tx, tz] = goal();
          const path = Gm.bfs(M, Gm.cellOf(ox, oz), Gm.cellOf(tx, tz));
          if (path && path.length > 1) {
            const c = path[Math.min(path.length - 1, 5)];
            ax = (c % Gm.MAPW) - Gm.MAPW / 2 + 0.5 - ox + r.range(-0.5, 0.5);
            az = Math.floor(c / Gm.MAPW) - Gm.MAPH / 2 + 0.5 - oz + r.range(-0.5, 0.5);
          } else {
            ax = r.range(-5, 5);
            az = r.range(-5, 5);
          }
        }
      }
      const q = Gm.quantAim(ax, az);
      if (
        verb !== Gm.VERB.LOOT &&
        verb !== Gm.VERB.FREE &&
        verb !== Gm.VERB.HIDE &&
        verb !== Gm.VERB.BOX &&
        Math.abs(q[0]) + Math.abs(q[1]) < 60
      )
        q[0] = 400;
      if (part && Gm.aimExtra(g, verb, q[0], q[1], part) + Gm.vcost(g, verb) > g.s.ap) part = 0;
      const c = part ? ['a', verb, q[0], q[1], part] : ['a', verb, q[0], q[1]];
      let ph = null;
      if (checkPreviewEvery && actions % checkPreviewEvery === 0) {
        const p = Gm.preview(g, verb, q[0], q[1], part);
        if (p) {
          ph = p.hash;
          previews++;
        }
      }
      if (!Gm.cmdSync(g, c)) {
        if (verb === Gm.VERB.TAG) continue;
        Gm.cmdSync(g, ['e']);
        continue;
      }
      actions++;
      if (ph !== null && ph !== Gm.hashGame(g)) previewMismatch++;
    }
    return { g, previews, previewMismatch, actions };
  }
  test('game', 'Bot plays a batch of seeds to the end', (o) => {
    const n = o.quick ? 3 : 12,
      turns = o.quick ? 25 : 60;
    const out = [];
    let errs = 0,
      ends = { win: 0, fail: 0, cap: 0 },
      steps = 0,
      acts = 0;
    for (let i = 0; i < n; i++) {
      const seed = 1000 + i * 7919;
      try {
        const r = botPlay(seed, turns, 0);
        acts += r.actions;
        steps += r.g.s.steps;
        if (r.g.s.over) {
          if (r.g.s.over.win) ends.win++;
          else ends.fail++;
        } else ends.cap++;
        o.runs.push(r);
      } catch (e) {
        errs++;
        out.push(seed + ': ' + e.message);
      }
    }
    return {
      pass: errs === 0,
      detail:
        n +
        ' seeds, ' +
        acts +
        ' bot actions, ' +
        steps +
        ' physics steps; ended: ' +
        ends.win +
        ' extracted, ' +
        ends.fail +
        ' failed, ' +
        ends.cap +
        ' stopped at the ' +
        turns +
        '-turn cap; errors ' +
        errs +
        (out.length ? ' — ' + out.join('; ') : ''),
    };
  });
  test('game', 'Every turn ends within the step limit', (o) => {
    let worst = 0,
      caps = 0,
      n = 0;
    for (const r of o.runs) {
      worst = Math.max(worst, r.g.s.maxResSteps);
      caps += r.g.s.capHits;
      n++;
    }
    return {
      pass: n > 0 && caps === 0,
      detail:
        'longest action ' +
        worst +
        ' steps (limit ' +
        LIM.maxResSteps +
        '), actions that hit the limit: ' +
        caps +
        ' across ' +
        n +
        ' runs',
    };
  });
  test('game', 'Every map has a reachable exit, Varga and tapes', (o) => {
    const n = o.quick ? 20 : 100;
    let bad = [];
    for (let i = 0; i < n; i++) {
      const seed = 50000 + i * 104729;
      const g = Gm.newGame(seed);
      const M = g.M;
      const s = Gm.cellOf(M.start[0], M.start[1]);
      for (const l of M.lz) if (!Gm.bfs(M, s, Gm.cellOf(l[0], l[1]))) bad.push(seed + ' lz');
      const v = g.s.ents[g.s.vargaIdx];
      if (!v || !Gm.bfs(M, s, Gm.cellOf(g.w.F[v.b * S], g.w.F[v.b * S + 2]))) bad.push(seed + ' varga');
      for (const e of g.s.ents)
        if (e.t === 'tape' && !Gm.bfs(M, s, Gm.cellOf(g.w.F[e.b * S], g.w.F[e.b * S + 2]))) bad.push(seed + ' tape');
    }
    return {
      pass: bad.length === 0,
      detail: n + ' generated maps; unreachable: ' + (bad.length ? bad.join(', ') : 'none'),
    };
  });
  test('game', 'Every replay reproduces its hash', (o) => {
    let ok = 0,
      bad = 0;
    for (const r of o.runs) {
      const h = Gm.hashGame(r.g);
      const rp = Gm.replay(r.g.s.seed, r.g.s.log);
      if (rp.ok && Gm.hashGame(rp.g) === h) ok++;
      else bad++;
    }
    return { pass: bad === 0 && ok > 0, detail: ok + ' replays matched, ' + bad + ' did not' };
  });
  test('game', 'Preview hash equals the committed result hash', (o) => {
    const r = botPlay(777, o.quick ? 8 : 20, 1, { sure: 1 }); // with every shot flying true: the preview shows the shot without its stray, so only then can the two match
    return {
      pass: r.previewMismatch === 0 && r.previews > 0,
      detail:
        r.previews +
        ' previews checked against their commits, ' +
        r.previewMismatch +
        ' mismatches, with the stray of shots switched off (seed 777)',
    };
  });
  test('game', 'Stances change body height, dash range, cost and how far Moth is seen', () => {
    const O = C.O,
      res = [];
    const setup = (D) => {
      const g = Gm.newGame(4242, { old: 1 }),
        w = g.w,
        o = Gm.op(g);
      const ox = w.F[o.b * S],
        oz = w.F[o.b * S + 2];
      {
        const rk = Gm.opsOf(g)[1];
        w.setPos(rk.b, ox, w.F[rk.b * S + 1], oz - 30);
      } // Rook stands far behind, out of this guard's sight
      const e = g.s.ents.find((x) => x.t === 'guard');
      const dx = ox - w.F[e.b * S],
        dz = oz + D - w.F[e.b * S + 2];
      for (const b of e.parts) w.setPos(b, w.F[b * S] + dx, w.F[b * S + 1], w.F[b * S + 2] + dz);
      const q = Gm.yawQ(0, -1);
      for (const b of e.parts) {
        w.F[b * S + 3] = q[0];
        w.F[b * S + 4] = 0;
        w.F[b * S + 5] = q[2];
        w.F[b * S + 6] = 0;
      }
      e.route = null;
      e.plan = null;
      e.sus = 0;
      e.st = Gm.ST.CALM;
      return { g, e, o };
    };
    const run = (D, cmds) => {
      const x = setup(D);
      for (const c of cmds) Gm.cmdSync(x.g, c);
      return x;
    };
    let x = run(11, [['s', 1]]);
    res.push(['crouched at 11 m is not seen', (x.e.sus | 0) === 0]);
    res.push(['crouch lowers the body to 1.1 m', Math.abs(x.g.w.F[x.o.b * S + O.HY] - 0.55) < 1e-9]);
    res.push(['first stance change is free', x.g.s.ap === 3]);
    const dC = Gm.dashMax(x.g);
    x = run(11, [
      ['s', 1],
      ['s', 0],
    ]);
    res.push(['standing at 11 m is seen', x.e.sus > 0]);
    res.push(['second change costs 1 point', x.g.s.ap === 2]);
    const dS = Gm.dashMax(x.g);
    x = run(9, [['s', 2]]);
    res.push(['prone at 9 m is not seen', (x.e.sus | 0) === 0]);
    const dP = Gm.dashMax(x.g);
    res.push([
      'prone cannot shove or throw',
      Gm.availableVerbs(x.g).indexOf(2) < 0 && Gm.availableVerbs(x.g).indexOf(5) < 0,
    ]);
    x = run(9, [['s', 1]]);
    res.push(['crouched at 9 m is seen', x.e.sus > 0]);
    res.push([
      'dash range stand ' + dS.toFixed(2) + ' > crouch ' + dC.toFixed(2) + ' > prone ' + dP.toFixed(2) + ' m',
      dS > dC && dC > dP,
    ]);
    x = run(30, [['a', 0, 0, 3000]]);
    const n1 = x.g.s.noise.length;
    x = run(30, [
      ['s', 1],
      ['a', 0, 0, 3000],
    ]);
    res.push(['upright dash makes noise, crouched dash does not', n1 > 0 && x.g.s.noise.length === 0]);
    const bad = res.filter((r) => !r[1]);
    return { pass: bad.length === 0, detail: res.map((r) => (r[1] ? '✓ ' : '✗ ') + r[0]).join('; ') };
  });
  test('game', 'The cardboard box hides a still Moth and fails when it moves or is close', () => {
    const res = [];
    const setup = (D) => {
      const g = Gm.newGame(4242, { old: 1 }),
        w = g.w,
        o = Gm.op(g);
      const ox = w.F[o.b * S],
        oz = w.F[o.b * S + 2];
      {
        const rk = Gm.opsOf(g)[1];
        w.setPos(rk.b, ox, w.F[rk.b * S + 1], oz - 30);
      } // Rook stands far behind, out of this guard's sight
      const e = g.s.ents.find((x) => x.t === 'guard');
      const dx = ox - w.F[e.b * S],
        dz = oz + D - w.F[e.b * S + 2];
      for (const b of e.parts) w.setPos(b, w.F[b * S] + dx, w.F[b * S + 1], w.F[b * S + 2] + dz);
      const q = Gm.yawQ(0, -1);
      for (const b of e.parts) {
        w.F[b * S + 3] = q[0];
        w.F[b * S + 4] = 0;
        w.F[b * S + 5] = q[2];
        w.F[b * S + 6] = 0;
      }
      e.route = null;
      e.plan = null;
      e.sus = 0;
      e.st = Gm.ST.CALM;
      return { g, e, o };
    };
    let x = setup(8);
    Gm.cmdSync(x.g, ['s', 1]);
    res.push(['crouched in the open at 8 m is seen', x.e.sus > 0]);
    x = setup(8);
    Gm.cmdSync(x.g, ['a', 9, 0, 0]);
    const bx = x.g.s.ents[x.o.hidden];
    res.push([
      'box on: Moth is inside, crouched, 1 point spent',
      x.o.hidden >= 0 && bx && bx.t === 'box' && x.o.stance === 1 && x.g.s.ap === 2,
    ]);
    res.push(['a still box at 8 m is ignored', (x.e.sus | 0) === 0]);
    Gm.cmdSync(x.g, ['a', 0, 1500, 0]);
    res.push(['a moving box at 8 m is noticed', x.e.sus > 0]);
    Gm.cmdSync(x.g, ['a', 7, 0, 0]);
    res.push([
      'box off: Moth is back, the box is gone',
      x.o.hidden < 0 && bx.st === Gm.ST.GONE && (x.g.w.I[x.o.b * C.NI + C.IO.FL] & 1) === 1,
    ]);
    x = setup(2);
    Gm.cmdSync(x.g, ['a', 9, 0, 0]);
    res.push(['a still box at 2 m is noticed', x.e.sus > 0]);
    const bad = res.filter((r) => !r[1]);
    return { pass: bad.length === 0, detail: res.map((r) => (r[1] ? '✓ ' : '✗ ') + r[0]).join('; ') };
  });
  test('engine', 'Motor hinges hold their anchor, reach their target, stop at their limit and tear', () => {
    const res = [];
    let w = new C.World(64);
    let base = w.addBox(0, 2, 0, 0.2, 0.2, 0.2, 0, { group: 3 }),
      arm = w.addBox(0.5, 2, 0, 0.5, 0.05, 0.05, 5, { group: 3, noSleep: true, angDamp: 0 });
    w.hinge(base, arm, 0, 2, 0, 0, 0, 1, {});
    let err = 0;
    for (let i = 0; i < 600; i++) {
      w.step();
      const o = arm * S;
      err = Math.max(err, Math.abs(Math.hypot(w.F[o], w.F[o + 1] - 2) - 0.5), Math.abs(w.F[o + 2]));
    }
    res.push(['a swinging arm stays on its pin (worst error ' + err.toFixed(4) + ' m, limit 0.02)', err < 0.02]);
    w = new C.World(64);
    base = w.addBox(0, 2, 0, 0.2, 0.2, 0.2, 0, { group: 3 });
    arm = w.addBox(0.5, 2, 0, 0.5, 0.05, 0.05, 5, { group: 3, noSleep: true });
    const h = w.hinge(base, arm, 0, 2, 0, 0, 0, 1, { kp: 2000, kd: 120, lo: -0.5, hi: 0.8, target: 0.6 });
    for (let i = 0; i < 300; i++) w.step();
    const a1 = w.hingeAngle(h);
    res.push([
      'the motor holds 0.6 rad against gravity (reached ' + a1.toFixed(3) + ', limit 0.05 short)',
      Math.abs(a1 - 0.6) < 0.05,
    ]);
    w.hingeTarget(h, 2);
    for (let i = 0; i < 300; i++) w.step();
    const a2 = w.hingeAngle(h);
    res.push(['the end stop holds at 0.8 rad (reached ' + a2.toFixed(3) + ')', Math.abs(a2 - 0.8) < 0.03]);
    w = new C.World(64);
    let prev = w.addBox(0, 5, 0, 0.1, 0.1, 0.1, 0, { group: 4 });
    const hs = [];
    for (let i = 0; i < 4; i++) {
      const b = w.addBox(0.25 + i * 0.5, 5, 0, 0.25, 0.05, 0.05, i === 3 ? 400 : 4, { group: 4, noSleep: true });
      hs.push(w.hinge(prev, b, i * 0.5, 5, 0, 0, 0, 1, { breakF: i === 1 ? 1500 : 1e9 }));
      prev = b;
    }
    for (let i = 0; i < 200; i++) w.step();
    const al = hs.map((x) => (w.hingeAlive(x) ? 1 : 0)).join('');
    res.push(['an overloaded chain tears at its weak joint only (alive ' + al + ')', al === '1011']);
    const fm = C.fm;
    let te = 0;
    for (let i = -400; i <= 400; i++) {
      const a = i * 0.0173;
      te = Math.max(
        te,
        Math.abs(fm.sin(a) - Math.sin(a)),
        Math.abs(fm.cos(a) - Math.cos(a)),
        Math.abs(fm.atan2(Math.sin(a), Math.cos(a)) - Math.atan2(Math.sin(a), Math.cos(a))),
      );
    }
    res.push([
      'fixed sine, cosine and angle routines match the library (worst error ' + te.toExponential(1) + ', limit 1e-9)',
      te < 1e-9,
    ]);
    const bad = res.filter((x) => !x[1]);
    return { pass: bad.length === 0, detail: res.map((x) => (x[1] ? '✓ ' : '✗ ') + x[0]).join('; ') };
  });
  test(
    'game',
    'Jointed guards: every guard is six bodies on five joints, and a hit limb limps, drops the rifle or tears',
    () => {
      const res = [];
      const stage = () => {
        const g = Gm.newGame(12345, { old: 1 }),
          w = g.w,
          o = Gm.op(g);
        for (const gd of g.s.ents.filter((e) => e.t === 'guard' && e.route)) {
          const gx = w.F[gd.b * S],
            gz = w.F[gd.b * S + 2];
          for (const d of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            const x = gx + d[0] * 4.5,
              z = gz + d[1] * 4.5;
            if (
              Gm.lineFree(g.M, gx, gz, x, z) &&
              Gm.lineFree(g.M, gx + 0.6, gz + 0.6, x + 0.6, z + 0.6) &&
              Gm.lineFree(g.M, gx - 0.6, gz - 0.6, x - 0.6, z - 0.6)
            ) {
              w.setPos(o.b, x, 0.862, z);
              return { g, w, gd, gx, gz, dx: d[0], dz: d[1], x, z };
            }
          }
        }
        return null;
      };
      let a = stage();
      if (!a) return { pass: false, detail: 'no guard with a free line on seed 12345' };
      const gs = a.g.s.ents.filter((e) => e.t === 'guard' || e.t === 'heavy');
      res.push([
        gs.length + ' guards, each a torso with five jointed parts',
        gs.length > 0 && gs.every((e) => e.rig && e.rig.p.length === 5 && e.rig.h.every((h) => a.w.hingeAlive(h))),
      ]);
      Gm.cmdSync(a.g, ['s', 1]);
      let q = Gm.quantAim(a.gx + a.dz * 0.14 - a.x, a.gz + a.dx * 0.14 - a.z);
      Gm.cmdSync(a.g, ['a', Gm.VERB.DART, q[0], q[1]]);
      res.push([
        'a dart fired from a crouch into a leg makes that leg limp (limbs ' + a.gd.limp.join('') + ')',
        a.gd.limp[3] === 1 || a.gd.limp[4] === 1,
      ]);
      a = stage();
      q = Gm.quantAim(a.gx - a.dz * 0.34 - a.x, a.gz - a.dx * 0.34 - a.z);
      const ok = Gm.cmdSync(a.g, ['a', Gm.VERB.HEAVY, q[0], q[1]]);
      const gd = a.gd,
        torn = gd.limp.indexOf(2) >= 0;
      res.push([
        'a heavy round at the arm tears a limb off or drops the rifle (limbs ' +
          gd.limp.join('') +
          ', rifle ' +
          (gd.noGun ? 'dropped' : 'held') +
          ')',
        ok && (torn || !!gd.noGun),
      ]);
      if (torn) {
        const i = gd.limp.indexOf(2);
        res.push(['the torn limb is no longer joined to the body', !a.w.hingeAlive(gd.rig.h[i])]);
      }
      const bad = res.filter((x) => !x[1]);
      return {
        pass: bad.length === 0,
        detail: res.map((x) => (x[1] ? '✓ ' : '✗ ') + x[0]).join('; ') + ' (seed 12345)',
      };
    },
  );
  test('game', 'The Walker stands, walks its line, repeats exactly, falls when shoved and gets up', () => {
    const res = [];
    const seed = 12345;
    const stage = () => {
      const g = Gm.newGame(seed),
        w = g.w,
        o = Gm.op(g),
        e = Gm.mechEnt(g);
      w.setPos(o.b, w.F[e.b * S] - 9, 0.862, w.F[e.b * S + 2] - 6);
      return g;
    }; // Moth behind it, inside its patrol range, outside its arc
    const g = stage(),
      w = g.w,
      e = Gm.mechEnt(g),
      m = Gm.mechOf(g);
    res.push(['it is 19 links on 15 joints', m.links.length === 19 && m.joints.length === 15]);
    const x0 = w.F[e.b * S],
      z0 = w.F[e.b * S + 2];
    let minUp = 1,
      minY = 9;
    for (let t = 0; t < 5; t++) {
      Gm.cmd(g, ['e']);
      while (g.s.res) {
        Gm.tick(g);
        minUp = Math.min(minUp, m.hull.R[4]);
        minY = Math.min(minY, w.F[e.b * S + 1]);
      }
    }
    const d = Math.hypot(w.F[e.b * S] - x0, w.F[e.b * S + 2] - z0);
    res.push(['in 5 turns it walks ' + d.toFixed(2) + ' m (at least 3)', d >= 3]);
    res.push([
      'it stays up: least uprightness ' +
        minUp.toFixed(3) +
        ' (limit 0.9), lowest hull ' +
        minY.toFixed(2) +
        ' m (limit 1.5)',
      minUp > 0.9 && minY > 1.5,
    ]);
    res.push(['no joint tore from walking', m.joints.every((j) => !j.torn)]);
    const g2 = stage();
    for (let t = 0; t < 5; t++) Gm.cmdSync(g2, ['e']);
    res.push([
      'a second run of the same turns ends on the same hash (' + C.hstr(Gm.hashGame(g)) + ')',
      Gm.hashGame(g) === Gm.hashGame(g2),
    ]);
    for (const b of m.links) {
      b.v.x += 0;
      b.v.z -= 4.5;
    }
    Gm.mechWake(g); // a hard sideways shove on every link
    let fell = false,
      rose = false;
    for (let t = 0; t < 5 && !rose; t++) {
      Gm.cmdSync(g, ['e']);
      if (G.mech.mechFallen(m)) fell = true;
      else if (fell) rose = true;
    }
    res.push(['a hard shove puts it on the ground', fell]);
    res.push(['it stands up again within 4 turns', rose && m.hull.R[4] > 0.9]);
    const k = m.joints.find((j) => j.name === 'Lknee');
    k.jHealth = 0;
    k.torn = true;
    if (k.w) k.w.dead = true;
    Gm.mechWake(g);
    Gm.cmdSync(g, ['e']);
    Gm.cmdSync(g, ['e']);
    res.push(['a torn knee ends it and marks the objective', e.st === Gm.ST.DOWN && g.s.objectives.hauler === 1]);
    const bad = res.filter((x) => !x[1]);
    return {
      pass: bad.length === 0,
      detail: res.map((x) => (x[1] ? '✓ ' : '✗ ') + x[0]).join('; ') + ' (seed ' + seed + ')',
    };
  });
  test('game', 'Two characters: own action points, any order, a wearing suppressor, and a shared end of turn', () => {
    const res = [];
    const seed = 12345,
      g = Gm.newGame(seed, { old: 1 }),
      s = g.s;
    const ops = Gm.opsOf(g);
    res.push([
      'two playable characters, Moth and Rook, each with 3 hit points',
      ops.length === 2 && ops[0].name === 'Moth' && ops[1].name === 'Rook' && ops[0].hp === 3 && ops[1].hp === 3,
    ]);
    const vm = Gm.availableVerbs(g);
    Gm.cmdSync(g, ['c', 1]);
    const vr = Gm.availableVerbs(g);
    res.push([
      'Moth has the dart and the box, Rook has the rifle',
      vm.indexOf(Gm.VERB.DART) >= 0 &&
        vm.indexOf(Gm.VERB.BOX) >= 0 &&
        vm.indexOf(Gm.VERB.RIFLE) < 0 &&
        vr.indexOf(Gm.VERB.RIFLE) >= 0 &&
        vr.indexOf(Gm.VERB.DART) < 0,
    ]);
    const z0 = g.w.F[ops[1].b * S + 2];
    Gm.cmdSync(g, ['a', Gm.VERB.MOVE, 0, 3000]);
    res.push([
      "Rook moves freely and spends only Rook's points (Rook " + s.ap + ', Moth ' + s.aps[0] + ')',
      Math.abs(g.w.F[ops[1].b * S + 2] - z0) > 1 && s.ap === 2 && s.aps[0] === 3,
    ]);
    Gm.cmdSync(g, ['c', 0]);
    Gm.cmdSync(g, ['a', Gm.VERB.MOVE, 2000, 0]);
    Gm.cmdSync(g, ['c', 1]);
    res.push([
      'they act in any order (Moth ' + s.aps[0] + ', Rook ' + s.ap + ')',
      s.aps[0] === 2 && s.ap === 2 && s.turn === 1,
    ]);
    const louds = [];
    for (let k = 0; k < 3; k++) {
      louds.push(Gm.rifleNoise(s));
      const n0 = s.noise.length;
      Gm.cmd(g, ['a', Gm.VERB.RIFLE, 0, 9000]);
      const shot = s.noise.length > n0 ? s.noise[n0] : s.noise[0];
      louds.push(shot ? shot[2] : -1);
      Gm.runToRest(g);
      if (s.sel !== 1 || s.ap < 2) {
        Gm.cmdSync(g, ['e']);
        if (s.sel !== 1) Gm.cmdSync(g, ['c', 1]);
      }
    }
    res.push([
      'the rifle is heard at 5, 8, then 11 m, as the readout said before each shot (' + louds.join(', ') + ')',
      louds.join(',') === '5,5,8,8,11,11',
    ]);
    res.push(['each shot costs 2 points and one of 6 rounds (' + s.ammo.rifle + ' left)', s.ammo.rifle === 3]);
    const g2 = Gm.newGame(seed, { old: 1 });
    Gm.cmdSync(g2, ['a', Gm.VERB.MOVE, 1000, 0]);
    Gm.cmdSync(g2, ['a', Gm.VERB.MOVE, 1000, 0]);
    Gm.cmdSync(g2, ['a', Gm.VERB.MOVE, 1000, 0]);
    res.push([
      'when Moth is spent, play passes to Rook, not to the enemy',
      g2.s.turn === 1 && g2.s.sel === 1 && g2.s.ap === 3,
    ]);
    Gm.cmdSync(g2, ['a', Gm.VERB.MOVE, 0, 1000]);
    Gm.cmdSync(g2, ['a', Gm.VERB.MOVE, 0, 1000]);
    Gm.cmdSync(g2, ['a', Gm.VERB.MOVE, 0, 1000]);
    res.push([
      'when both are spent the enemy moves and both get 3 points back',
      g2.s.turn === 2 && g2.s.aps[0] === 3 && g2.s.aps[1] === 3,
    ]);
    const r = Gm.replay(seed, s.log, { old: 1 });
    res.push([
      'the log with character switches replays to the same hash (' + C.hstr(Gm.hashGame(g)) + ')',
      r.ok && Gm.hashGame(r.g) === Gm.hashGame(g),
    ]);
    const bad = res.filter((x) => !x[1]);
    return {
      pass: bad.length === 0,
      detail: res.map((x) => (x[1] ? '✓ ' : '✗ ') + x[0]).join('; ') + ' (seed ' + seed + ')',
    };
  });
  test('game', 'Peaceful mode: enemies notice and never attack; without it the same stand costs hit points', () => {
    const res = [];
    const seed = 12345;
    const run = (peace) => {
      const g = Gm.newGame(seed, { groups: 0, old: 1 }),
        w = g.w,
        s = g.s;
      if (peace) Gm.cmdSync(g, ['m', 1]);
      let gd = null,
        at = null;
      for (const c of s.ents.filter((e) => e.t === 'guard' && e.route)) {
        if (gd) break;
        const gx = w.F[c.b * S],
          gz = w.F[c.b * S + 2];
        for (const d of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const x = gx + d[0] * 4.5,
            z = gz + d[1] * 4.5;
          if (
            Gm.lineFree(g.M, gx, gz, x, z) &&
            Gm.lineFree(g.M, gx + 0.6, gz + 0.6, x + 0.6, z + 0.6) &&
            Gm.lineFree(g.M, gx - 0.6, gz - 0.6, x - 0.6, z - 0.6)
          ) {
            gd = c;
            at = [x, z, d];
            break;
          }
        }
      }
      const ops = Gm.opsOf(g);
      w.setPos(ops[0].b, at[0], 0.862, at[1]);
      w.setPos(ops[1].b, at[0] + at[2][1] * 0.8, 0.862, at[1] + at[2][0] * 0.8);
      const me = Gm.mechEnt(g);
      let alert = 0,
        shots = 0,
        turns = 0;
      for (let t = 0; t < 8 && !s.over; t++) {
        Gm.cmd(g, ['e']);
        while (s.res) {
          Gm.tick(g);
        }
        turns++;
        if (s.ents.some((e) => (e.t === 'guard' || e.t === 'heavy') && e.st === Gm.ST.ALERT)) alert = 1;
        shots += s.ents.filter((e) => e.plan && e.plan.ty === 'shoot').length;
      }
      return { g, hp: ops.map((o) => o.hp), alert, shots, over: s.over, turns };
    };
    const a = run(1),
      b = run(0);
    res.push(['peaceful: a guard reaches full alert on two characters standing in the open', a.alert === 1]);
    res.push([
      'peaceful: no shot is planned in ' + a.turns + ' turns and both keep 3 hit points (' + a.hp.join(', ') + ')',
      a.shots === 0 && a.hp[0] === 3 && a.hp[1] === 3 && !a.over,
    ]);
    res.push([
      'normal: the same stand draws fire (' + b.shots + ' shots planned, hit points ' + b.hp.join(', ') + ')',
      b.shots > 0 && b.hp[0] + b.hp[1] < 6,
    ]);
    const g = Gm.newGame(seed, { old: 1 });
    Gm.cmdSync(g, ['a', Gm.VERB.MOVE, 1000, 0]);
    res.push(['the switch is refused after the first action', Gm.cmd(g, ['m', 1]) === false && g.s.peace === 0]);
    const p = Gm.newGame(seed, { old: 1 });
    for (const c of [['m', 1], ['a', Gm.VERB.MOVE, 0, 4000], ['c', 1], ['a', Gm.VERB.RIFLE, 0, 9000], ['e'], ['e']])
      Gm.cmdSync(p, c);
    const r = Gm.replay(seed, p.s.log, { old: 1 });
    res.push([
      'a peaceful log replays to the same hash (' + C.hstr(Gm.hashGame(p)) + ')',
      r.ok && r.g.s.peace === 1 && Gm.hashGame(r.g) === Gm.hashGame(p),
    ]);
    const bad = res.filter((x) => !x[1]);
    return {
      pass: bad.length === 0,
      detail: res.map((x) => (x[1] ? '✓ ' : '✗ ') + x[0]).join('; ') + ' (seed ' + seed + ')',
    };
  });
  // ---- push 1: speech and check-ins, moves from behind, called shots, teamwork ----
  // staging helper: Moth dist metres behind (side -1) or in front (side 1) of a guard, with a clear line of fire; Rook 3 m further out. Positions are set by hand, so staged runs are not replayed.
  function stageBy(seed, dist, side) {
    const g = Gm.newGame(seed, { garrison: 1 }),
      w = g.w,
      o = Gm.opsOf(g)[0],
      r = Gm.opsOf(g)[1]; // the full guard force and a bare yard: these tests are about the holdouts' own rules
    for (const gd of g.s.ents.filter((e) => e.t === 'guard')) {
      const gx = w.F[gd.b * S],
        gz = w.F[gd.b * S + 2],
        f = Gm.fwdOf(w, gd.b),
        x = gx + side * f[0] * dist,
        z = gz + side * f[2] * dist;
      if (
        !(
          Gm.lineFree(g.M, gx, gz, x, z) &&
          Gm.lineFree(g.M, gx + 0.6, gz + 0.6, x + 0.6, z + 0.6) &&
          Gm.lineFree(g.M, gx - 0.6, gz - 0.6, x - 0.6, z - 0.6)
        )
      )
        continue;
      const ox = w.F[o.b * S],
        oz = w.F[o.b * S + 2],
        rx = w.F[r.b * S],
        rz = w.F[r.b * S + 2];
      w.setPos(o.b, x, 0.852, z);
      w.setPos(r.b, x + side * f[0] * 3 + 0.6, 0.852, z + side * f[2] * 3);
      if (Gm.shotClear(g, o, gd) && Gm.shotClear(g, r, gd)) {
        for (let i = 0; i < 30; i++) w.step();
        g.s.noise.length = 0;
        return { g, w, gd, o, r, gx, gz, x, z, q: Gm.quantAim(gx - x, gz - z) };
      }
      w.setPos(o.b, ox, 0.852, oz);
      w.setPos(r.b, rx, 0.852, rz);
    }
    return null;
  }
  const sum = (res, seed) => {
    const bad = res.filter((x) => !x[1]);
    return {
      pass: bad.length === 0,
      detail: res.map((x) => (x[1] ? '✓ ' : '✗ ') + x[0]).join('; ') + ' (seed ' + seed + ')',
    };
  };
  const has = (g, v) => Gm.availableVerbs(g).indexOf(v) >= 0;
  test(
    'game',
    'Guards speak when their state changes, and a guard that misses the radio check-in is looked for',
    () => {
      const res = [],
        seed = 12345,
        V = Gm.VERB,
        ST = Gm.ST;
      let g = Gm.newGame(seed);
      for (let i = 0; i < Gm.CLOSE.checkEvery; i++) Gm.cmdSync(g, ['e']);
      res.push([
        'with every post answering, the check-in on turn ' + Gm.CLOSE.checkEvery + ' is one "all quiet" line',
        g.s.barks.some((b) => b[2].indexOf('All quiet') >= 0) && g.s.checkIn === Gm.CLOSE.checkEvery,
      ]);
      res.push([
        'guards on their rounds alarm nobody in ' + Gm.CLOSE.checkEvery + ' untouched turns',
        g.s.ents.every((e) => !Gm.isG(e) || e.st === ST.CALM) && g.s.alerts === 0,
      ]);
      let a = stageBy(seed, 1.2, -1);
      if (!a) return { pass: false, detail: 'no guard to stage on seed ' + seed };
      Gm.cmdSync(a.g, ['a', V.GRAB, 0, 0]);
      Gm.cmdSync(a.g, ['a', V.CHOKE, 0, 0]);
      const n0 = a.g.s.barkN;
      a.w.setPos(a.o.b, a.g.M.start[0], 0.852, a.g.M.start[1]);
      a.w.setPos(a.r.b, a.g.M.start[0] + 1, 0.852, a.g.M.start[1]); // staging: both characters leave
      for (let i = 0; i < Gm.CLOSE.checkEvery; i++) Gm.cmdSync(a.g, ['e']);
      const sent = a.g.s.ents.filter((e) => Gm.isG(e) && e.sent);
      res.push([
        'a choked guard misses the check-in and one guard is sent to its place',
        a.gd.miss === 1 && sent.length === 1 && a.g.s.radio.some((m) => m.txt.indexOf('did not answer') >= 0),
      ]);
      res.push([
        'the guard sent says so, and guards speak as they search (' + (a.g.s.barkN - n0) + ' lines)',
        a.g.s.barks.some((b) => b[2].indexOf('not answering') >= 0),
      ]);
      a = stageBy(seed, 1.2, -1);
      Gm.cmdSync(a.g, ['a', V.GRAB, 0, 0]);
      Gm.cmdSync(a.g, ['a', V.TALK, 0, 0]);
      const code = a.g.s.codeIns;
      a.g.s.ap = 2;
      Gm.cmdSync(a.g, ['a', V.CHOKE, 0, 0]); // staging: one extra point to choke after questioning
      a.w.setPos(a.o.b, a.g.M.start[0], 0.852, a.g.M.start[1]);
      a.w.setPos(a.r.b, a.g.M.start[0] + 1, 0.852, a.g.M.start[1]);
      for (let i = 0; i < Gm.CLOSE.checkEvery; i++) Gm.cmdSync(a.g, ['e']);
      res.push([
        "with the questioned guard's code the missing guard is not noticed (code uses " +
          code +
          ' to ' +
          a.g.s.codeIns +
          ')',
        code === 2 && a.g.s.codeIns === 1 && !a.gd.miss && !a.g.s.ents.some((e) => Gm.isG(e) && e.sent),
      ]);
      return sum(res, seed);
    },
  );
  test('game', 'From behind: grab, hold up, choke and question; a shove from behind is silent', () => {
    const res = [],
      seed = 12345,
      V = Gm.VERB,
      ST = Gm.ST;
    let a = stageBy(seed, 1.2, 1);
    if (!a) return { pass: false, detail: 'no guard to stage on seed ' + seed };
    res.push(['in front of a guard there is no grab and no hold up', !has(a.g, V.GRAB) && !has(a.g, V.HOLDUP)]);
    a = stageBy(seed, 1.2, -1);
    res.push(['1.2 m behind it both are offered', has(a.g, V.GRAB) && has(a.g, V.HOLDUP)]);
    Gm.cmdSync(a.g, ['a', V.GRAB, 0, 0]);
    res.push([
      'grab costs 1 point, holds the guard and makes no sound',
      a.gd.st === ST.HELD && a.g.s.ap === 2 && a.g.s.noise.length === 0 && !Gm.canAct(a.gd),
    ]);
    res.push(['a held guard can be choked or questioned', has(a.g, V.CHOKE) && has(a.g, V.TALK)]);
    Gm.cmdSync(a.g, ['a', V.CHOKE, 0, 0]);
    res.push([
      'choke costs 2 points, stuns for ' + Gm.CLOSE.chokeStun + ' turns, no sound, no alert',
      a.gd.st === ST.STUN &&
        a.gd.stun === Gm.CLOSE.chokeStun &&
        a.g.s.aps[0] === 0 &&
        a.g.s.noise.length === 0 &&
        a.g.s.alerts === 0,
    ]);
    a = stageBy(seed, 4, -1);
    Gm.cmdSync(a.g, ['a', V.HOLDUP, 0, 0]);
    const ang = a.w.hingeAngle(a.gd.rig.h[1]);
    res.push([
      'hold up from 4 m behind: hands go up (arm at ' + ang.toFixed(2) + ' rad) and it speaks',
      a.gd.st === ST.HELD && ang < -2 && a.g.s.barks.length === 1,
    ]);
    const answers = [];
    for (let k = 0; k < 3; k++) {
      const b = stageBy(seed, 4, -1);
      b.g.s.talks = k;
      Gm.cmdSync(b.g, ['a', V.HOLDUP, 0, 0]);
      const d0 = b.g.s.ammo.dart;
      Gm.cmdSync(b.g, ['a', V.TALK, 0, 0]);
      answers.push(b.g.s.codeIns === 2 ? 'code' : b.g.s.ammo.dart === d0 + 3 ? 'kit' : 'word');
      if (k === 0) res.push(['a guard answers once', !has(b.g, V.TALK)]);
    }
    res.push(['questioning gives, in turn: ' + answers.join(', '), answers.join() === 'code,kit,word']);
    Gm.cmdSync(a.g, ['e']);
    Gm.cmdSync(a.g, ['e']);
    const mid = a.gd.st;
    Gm.cmdSync(a.g, ['e']);
    res.push([
      'the hold lasts ' + Gm.CLOSE.holdTurns + ' turns, then the guard shouts and the alarm is up',
      mid === ST.HELD &&
        a.gd.st !== ST.HELD &&
        a.g.s.alerts >= 1 &&
        a.g.s.barks.some((b) => b[2].indexOf('Over here') >= 0),
    ]);
    a = stageBy(seed, 1.2, -1);
    Gm.cmdSync(a.g, ['a', V.SHOVE, a.q[0], a.q[1]]);
    const nb = a.g.s.noise.length;
    const f = stageBy(seed, 1.2, 1);
    Gm.cmdSync(f.g, ['a', V.SHOVE, f.q[0], f.q[1]]);
    res.push([
      'a shove from behind stuns with ' + nb + ' sounds; the same shove from the front makes ' + f.g.s.noise.length,
      a.gd.st === ST.STUN && nb === 0 && f.g.s.noise.length > 0,
    ]);
    return sum(res, seed);
  });
  test('game', 'Called shots: head, arm and leg do what they say, for one more point', () => {
    const res = [],
      seed = 12345,
      V = Gm.VERB,
      ST = Gm.ST;
    const fire = (verb, part, side, rook) => {
      const a = stageBy(seed, 6, side);
      if (rook) Gm.cmdSync(a.g, ['c', 1]);
      const o = Gm.op(a.g),
        q = Gm.quantAim(a.gx - a.w.F[o.b * S], a.gz - a.w.F[o.b * S + 2]);
      const ap = a.g.s.ap;
      a.ok = Gm.cmdSync(a.g, part ? ['a', verb, q[0], q[1], part] : ['a', verb, q[0], q[1]]);
      a.spent = ap - a.g.s.aps[rook ? 1 : 0];
      return a;
    };
    if (!stageBy(seed, 6, 1)) return { pass: false, detail: 'no guard to stage on seed ' + seed };
    let a = fire(V.DART, 0, 1);
    res.push(['a level dart at the chest plate does nothing (1 point)', a.ok && a.gd.st !== ST.STUN && a.spent === 1]);
    a = fire(V.DART, 1, 1);
    res.push(['a dart called on the head stuns (2 points)', a.gd.st === ST.STUN && a.spent === 2]);
    a = fire(V.DART, 3, 1);
    res.push(['on the arm it drops the rifle', a.gd.noGun === 1 && a.gd.limp[2] === 1]);
    a = fire(V.DART, 4, 1);
    res.push(['on the leg the leg hangs limp', a.gd.limp[3] === 1 || a.gd.limp[4] === 1]);
    a = fire(V.DART, 4, -1);
    res.push([
      'a guard hit from behind turns suspicious, not on the shooter',
      a.gd.st === ST.SUSP && a.g.s.alerts === 0,
    ]);
    a = fire(V.RIFLE, 1, 1, true);
    res.push(["Rook's round called on the head kills", a.gd.st === ST.DOWN]);
    a = fire(V.RIFLE, 4, 1, true);
    res.push(['on the leg it tears the leg off', a.gd.limp[3] === 2 || a.gd.limp[4] === 2]);
    {
      const b = stageBy(seed, 6, 1);
      b.g.s.ap = 1;
      const ok = Gm.cmdSync(b.g, ['a', V.DART, b.q[0], b.q[1], 1]);
      res.push(['a called shot is refused with one point left', !ok && b.g.s.ammo.dart === 8]);
    }
    {
      const g = Gm.newGame(seed, { old: 1 });
      Gm.cmdSync(g, ['a', V.DART, 0, 6000, 1]);
      res.push(['with no enemy under the aim the call is dropped and the shot costs 1', g.s.ap === 2]);
      Gm.cmdSync(g, ['c', 1]);
      Gm.cmdSync(g, ['a', V.WATCH, 0, 0]);
      Gm.cmdSync(g, ['e']);
      const r = Gm.replay(seed, g.s.log, { old: 1 });
      res.push(['the run replays to the same hash', r.ok && Gm.hashGame(r.g) === Gm.hashGame(g)]);
    }
    return sum(res, seed);
  });
  test('game', 'Teamwork: tag, overwatch and the synced shot', () => {
    const res = [],
      seed = 12345,
      V = Gm.VERB,
      ST = Gm.ST;
    let a = stageBy(seed, 6, -1);
    if (!a) return { pass: false, detail: 'no guard to stage on seed ' + seed };
    res.push(['before a tag there is no sync', !has(a.g, V.SYNC)]);
    Gm.cmdSync(a.g, ['a', V.TAG, a.q[0], a.q[1]]);
    res.push([
      'tag is free and marks the guard; one tag a turn',
      a.gd.tag === 1 && a.g.s.ap === 3 && !has(a.g, V.TAG) && has(a.g, V.SYNC),
    ]);
    Gm.cmdSync(a.g, ['c', 1]);
    const qr = Gm.quantAim(a.gx - a.w.F[a.r.b * S], a.gz - a.w.F[a.r.b * S + 2]);
    Gm.cmdSync(a.g, ['a', V.RIFLE, qr[0], qr[1], 4]);
    res.push([
      'Rook calls a shot on a tagged guard for no extra point',
      a.g.s.aps[1] === 1 && (a.gd.limp[3] === 2 || a.gd.limp[4] === 2),
    ]);
    a = stageBy(seed, 6, -1);
    Gm.cmdSync(a.g, ['a', V.TAG, a.q[0], a.q[1]]);
    const am = Object.assign({}, a.g.s.ammo);
    Gm.cmdSync(a.g, ['a', V.SYNC, a.q[0], a.q[1]]);
    res.push([
      'sync takes 2 points from each, one dart and one round, and the guard goes down or out (' + Gm.STN[a.gd.st] + ')',
      a.g.s.aps[0] === 1 &&
        a.g.s.aps[1] === 1 &&
        a.g.s.ammo.dart === am.dart - 1 &&
        a.g.s.ammo.rifle === am.rifle - 1 &&
        (a.gd.st === ST.STUN || a.gd.st === ST.DOWN),
    ]);
    a = stageBy(seed, 6, -1);
    Gm.cmdSync(a.g, ['a', V.TAG, a.q[0], a.q[1]]);
    Gm.cmdSync(a.g, ['c', 1]);
    Gm.cmdSync(a.g, ['a', V.WATCH, 0, 0]);
    res.push(['overwatch costs Rook 2 points', a.g.s.aps[1] === 1 || a.g.s.ap === 1]);
    const r0 = a.g.s.ammo.rifle;
    Gm.cmdSync(a.g, ['e']);
    res.push([
      'after the enemy moves Rook fires one round at the tagged guard, if he has the line (rounds ' +
        r0 +
        ' to ' +
        a.g.s.ammo.rifle +
        ', guard ' +
        Gm.STN[a.gd.st] +
        ')',
      a.g.s.watch === 0 &&
        (a.g.s.ammo.rifle === r0 - 1
          ? a.g.s.radio.some((m) => m.who === 'ROOK')
          : !Gm.shotClear(a.g, a.r, a.gd) || !Gm.tagLive(a.gd)),
    ]);
    {
      const g = Gm.newGame(seed, { old: 1 });
      Gm.cmdSync(g, ['c', 1]);
      Gm.cmdSync(g, ['a', V.WATCH, 0, 0]);
      const r1 = g.s.ammo.rifle;
      Gm.cmdSync(g, ['e']);
      res.push([
        'with nothing tagged or alerted in his line, overwatch holds its fire',
        g.s.ammo.rifle === r1 && g.s.turn === 2,
      ]);
    }
    return sum(res, seed);
  });
  test('game', 'Cover readout agrees with what the guards really see', () => {
    const seed = 12345,
      g = Gm.newGame(seed),
      w = g.w,
      F = w.F,
      o = Gm.op(g),
      ob = o.b,
      k = ob * S,
      keep = Array.from(F.subarray(k, k + S)),
      SH = Gm.STN_H;
    let n = 0,
      bad = 0,
      first = '';
    const cnt = [0, 0, 0];
    for (let z = -Gm.MAPH / 2 + 1; z < Gm.MAPH / 2; z += 2)
      for (let x = -Gm.MAPW / 2 + 1; x < Gm.MAPW / 2; x += 2)
        for (let stn = 0; stn < 3; stn++) {
          const rows = Gm.coverAt(g, x, z, stn, ob),
            by = {};
          for (const r of rows) {
            by[r[0]] = r;
            cnt[r[1]]++;
          }
          // now really put the character there in that stance and ask the guards' own sight test
          F[k + O.PX] = x;
          F[k + O.PY] = SH[stn][1] + 0.002;
          F[k + O.PZ] = z;
          F[k + O.HX] = SH[stn][0];
          F[k + O.HY] = SH[stn][1];
          F[k + O.HZ] = SH[stn][2];
          for (const e of g.s.ents) {
            if (!Gm.isG(e) || !Gm.canAct(e)) continue;
            let d = Gm.sees(g, e, ob, x, F[k + O.PY] + F[k + O.HY] * 0.7, z);
            if (!d) d = Gm.sees(g, e, ob, x, F[k + O.PY], z);
            if (d > Gm.SIGHT.calmR * Gm.STN_SEE[stn]) d = 0;
            const said = by[e.id] ? by[e.id][1] === 2 : false;
            n++;
            if (said !== d > 0) {
              bad++;
              if (!first) first = ' first at ' + x + ',' + z + ' stance ' + stn + ' guard ' + e.id;
            }
          }
          for (let i = 0; i < S; i++) F[k + i] = keep[i];
        }
    const res = [];
    res.push([
      n +
        ' guard-and-spot pairs over the whole map in three stances: "seen now" matches the guards\' own sight test every time (' +
        bad +
        ' differ' +
        first +
        ')',
      n > 1000 && bad === 0,
    ]);
    res.push([
      'the map holds all three answers (hidden by something ' +
        cnt[0] +
        ', seen if it turns ' +
        cnt[1] +
        ', seen now ' +
        cnt[2] +
        ')',
      cnt[0] > 0 && cnt[1] > 0 && cnt[2] > 0,
    ]);
    {
      const a = Gm.coverAt(g, F[k + O.PX], F[k + O.PZ], 0, ob),
        h = Gm.hashGame(g);
      Gm.coverAt(g, 3, 3, 2, ob);
      res.push([
        'asking changes nothing in the game (hash the same before and after)',
        Gm.hashGame(g) === h && Array.isArray(a),
      ]);
    }
    {
      let lo = 0,
        hi = 0;
      for (let z = -Gm.MAPH / 2 + 1; z < Gm.MAPH / 2; z += 2)
        for (let x = -Gm.MAPW / 2 + 1; x < Gm.MAPW / 2; x += 2) {
          const a = Gm.coverAt(g, x, z, 0, ob).filter((r) => r[1] === 2).length,
            b = Gm.coverAt(g, x, z, 2, ob).filter((r) => r[1] === 2).length;
          hi += a;
          lo += b;
        }
      res.push(['lying prone is seen from fewer places than standing (' + lo + ' against ' + hi + ')', lo < hi]);
    }
    return sum(res, seed);
  });
  test('game', 'A chain planned ahead ends exactly where the real run ends', () => {
    const seed = 12345,
      V = Gm.VERB,
      res = [];
    const g = Gm.newGame(seed),
      h0 = Gm.hashGame(g),
      steps = [
        ['a', V.MOVE].concat(Gm.quantAim(2.5, 1.5)),
        ['a', V.MOVE].concat(Gm.quantAim(-1.5, 3)),
        ['a', V.BOTTLE].concat(Gm.quantAim(4, 6)),
      ];
    const f = Gm.forkGame(g);
    let okF = true;
    for (const c of steps) okF = Gm.cmdSync(f, c) && okF;
    const hf = Gm.hashGame(f),
      apF = f.s.ap;
    res.push(['planning three steps ahead on a copy leaves the real game untouched', okF && Gm.hashGame(g) === h0]);
    const pv = Gm.preview(Gm.forkGame(g), steps[0][1], steps[0][2], steps[0][3]);
    let okR = true;
    for (const c of steps) okR = Gm.cmdSync(g, c) && okR;
    res.push([
      'the real game after the same three steps has the same hash as the plan (' +
        C.hstr(hf) +
        ' and ' +
        C.hstr(Gm.hashGame(g)) +
        ')',
      okR && Gm.hashGame(g) === hf,
    ]);
    res.push([
      'the plan knew the points left and who is up next (' +
        apF +
        ' planned, ' +
        g.s.ap +
        ' real; character ' +
        f.s.sel +
        ' and ' +
        g.s.sel +
        ')',
      apF === g.s.ap && f.s.sel === g.s.sel && f.s.turn === g.s.turn,
    ]);
    res.push(['a preview taken from a copy still works', !!pv && pv.path.length > 0]);
    return sum(res, seed);
  });
  test('game', 'Supply run: search, pack weight, medicine and leaving', () => {
    const seed = 12345,
      V = Gm.VERB,
      ST = Gm.ST,
      res = [],
      P = Gm.PACK;
    const g = Gm.newGame(seed, { groups: 0 }),
      w = g.w,
      F = w.F,
      s = g.s,
      o = Gm.op(g);
    const beside = (c) => {
      w.setPos(o.b, F[c.b * S] + 1.1, 0.852, F[c.b * S + 2]);
      for (let i = 0; i < 20; i++) w.step();
      s.noise.length = 0;
    };
    const caches = s.ents.filter((e) => e.t === 'cache'),
      sup = caches.filter((c) => c.loot === 'food' || c.loot === 'fuel' || c.loot === 'med');
    res.push([
      'the station holds caches (' +
        caches.length +
        ') with more supplies than camp asks for (' +
        sup.reduce((a, c) => a + c.n, 0) +
        ' against ' +
        P.want +
        ')',
      caches.length >= 8 && sup.reduce((a, c) => a + c.n, 0) > P.want,
    ]);
    res.push([
      'at the start, away from caches and green zones, neither Search nor Leave is offered',
      !has(g, V.LEAVE) && !has(g, V.SEARCH),
    ]);
    const d0 = Gm.dashMax(g);
    beside(sup[0]);
    res.push([
      'next to a cache Search is offered, and away from the green zone Leave is not',
      has(g, V.SEARCH) && !has(g, V.LEAVE),
    ]);
    Gm.cmdSync(g, ['a', V.SEARCH, 0, 0]);
    res.push([
      'a search costs 1 point, is heard ' +
        P.searchNoise +
        ' m away and puts ' +
        sup[0].n +
        ' ' +
        sup[0].loot +
        ' in the pack',
      s.ap === 2 &&
        s.noise.length === 1 &&
        s.noise[0][2] === P.searchNoise &&
        s.loot[sup[0].loot] === sup[0].n &&
        o.load === sup[0].n &&
        sup[0].st !== ST.OK,
    ]);
    let k = 1;
    while (o.load < P.cap && k < sup.length) {
      s.ap = 3;
      beside(sup[k]);
      Gm.cmdSync(g, ['a', V.SEARCH, 0, 0]);
      k++;
    }
    res.push([
      'a pack stops at ' + P.cap + ' and what does not fit stays in the cache (load ' + o.load + ')',
      o.load === P.cap,
    ]);
    res.push([
      'a full pack shortens the dash (' + d0.toFixed(1) + ' m to ' + Gm.dashMax(g).toFixed(1) + ' m)',
      Math.abs(Gm.dashMax(g) - d0 * (1 - P.slow * (P.cap - P.free))) < 1e-9,
    ]);
    s.loot.med = Math.max(1, s.loot.med);
    o.sick = 5;
    s.ap = 3;
    const m0 = s.loot.med;
    res.push(['with a bite and medicine in the pack, Medicine is offered', has(g, V.MED)]);
    Gm.cmdSync(g, ['a', V.MED, 0, 0]);
    res.push([
      'medicine costs 1 point, uses one up and cleans the bite',
      s.ap === 2 && s.loot.med === m0 - 1 && o.sick === -1,
    ]);
    const lz = g.M.lz[0];
    w.setPos(o.b, lz[0], 0.852, lz[1]);
    for (let i = 0; i < 20; i++) w.step();
    const carried = Gm.supplies(s);
    Gm.cmdSync(g, ['a', V.LEAVE, 0, 0]);
    res.push([
      'in a green zone Leave ends the run and counts what is carried (' + (s.over ? s.over.reason : 'not over') + ')',
      !!s.over && s.over.win && s.over.reason.indexOf(carried + ' suppl') >= 0,
    ]);
    return sum(res, seed);
  });
  test('game', 'The dead: many, few holdouts, and they sense by smell and sight', () => {
    const seed = 12345,
      ST = Gm.ST,
      res = [],
      g = Gm.newGame(seed),
      w = g.w,
      F = w.F,
      s = g.s;
    const dead = s.ents.filter((e) => e.t === 'dead'),
      walk = dead.filter((e) => e.st === ST.HUNT),
      hum = s.ents.filter((e) => Gm.isG(e));
    res.push([
      '16 dead (12 walking, 4 lying in the cold store) and the one on machine legs, against 4 holdouts',
      dead.length === 16 &&
        walk.length === 12 &&
        hum.length === 4 &&
        g.s.ents.filter((e) => e.t === 'zdead').length === 1,
    ]);
    const st0 = g.M.start;
    res.push([
      'none of the walking dead but the one put near the start is within 10 m of it',
      walk.every((e) => e.near || (F[e.b * S] - st0[0]) ** 2 + (F[e.b * S + 2] - st0[1]) ** 2 > 100),
    ]);
    const e = walk[0],
      ex = F[e.b * S],
      ez = F[e.b * S + 2];
    let open = null;
    for (let a = 0; a < 6.3 && !open; a += 0.3) {
      const x = ex + Math.sin(a) * 8,
        z = ez + Math.cos(a) * 8;
      if (Gm.deadSense(g, e, x, 0.85, z, 0, -1, null) === 2) open = [x, z];
    }
    res.push(['it sees a standing figure 8 m away in the open', !!open]);
    if (open) {
      res.push([
        'the same spot lying prone is out of its sight (' + (Gm.DEADS.see * Gm.STN_SEE[2]).toFixed(1) + ' m reach)',
        Gm.deadSense(g, e, open[0], 0.22, open[1], 2, -1, null) === -1,
      ]);
      const o = Gm.op(g);
      w.setPos(o.b, open[0], 0.852, open[1]);
      for (let i = 0; i < 10; i++) w.step();
      Gm.cmdSync(g, ['e']);
      res.push([
        'after its turn it hunts that character (follows character ' + e.tgt + ')',
        e.tgt === o.id || walk.some((q) => q.tgt === o.id),
      ]);
    }
    res.push([
      'within ' + Gm.DEADS.smell + ' m it knows through a wall',
      Gm.deadSense(g, e, F[e.b * S] + 2, 0.85, F[e.b * S + 2] + 2, 2, -1, null) === 2,
    ]);
    const g2 = Gm.newGame(seed),
      w2 = Gm.opsOf(g2);
    for (let i = 0; i < 6; i++) Gm.cmdSync(g2, ['e']);
    res.push([
      'left alone for 6 turns the walking dead stay within 6 m of their patch',
      g2.s.ents
        .filter((q) => q.t === 'dead' && q.home && q.tgt < 0)
        .every((q) => (g2.w.F[q.b * S] - q.home[0]) ** 2 + (g2.w.F[q.b * S + 2] - q.home[1]) ** 2 < 36),
    ]);
    return sum(res, seed);
  });
  // ---- version 13: hits by part and direction, kits, loot ----
  // a lone figure 'dist' m north of Rook: side 0 faces him, 1 stands side on, 2 has its back to him. Everyone else is taken off the map.
  function stageHit(seed, kind, side, wid, dist, real) {
    // real: shots keep their error; otherwise they go exactly where pointed
    const g = Gm.newGame(seed, { groups: 0 }),
      s = g.s,
      w = g.w,
      o = Gm.op(g),
      ox = w.F[o.b * S],
      oz = w.F[o.b * S + 2];
    const e = s.ents.find((x) => (kind === 'dead' ? x.t === 'dead' : x.t === 'guard'));
    if (!e) return null;
    for (const x of s.ents)
      if (x !== e && x.rig) {
        for (const p of x.parts) w.remove(p);
        x.st = Gm.ST.GONE;
      }
    e.st = kind === 'dead' ? Gm.ST.HUNT : Gm.ST.CALM;
    const f = [
      [0, -1],
      [1, 0],
      [0, 1],
    ][side];
    Gm._pose(w, e, ox, oz + dist, f[0], f[1]);
    for (let i = 0; i < 200; i++) if (w.step() === 0 && i > 5) break;
    s.kit.ready[0] = { id: wid, dur: 99, wear: 0 };
    for (const a in s.kit.ammo) s.kit.ammo[a] = 9;
    s.peace = 1;
    s.sure = real ? 0 : 1;
    return { g, e, ox, oz, dist, q: [0, Math.round(dist * 1000)] };
  }
  function hitOnce(seed, kind, side, wid, part) {
    const a = stageHit(seed, kind, side, wid, Gm.WPN[wid].c === 'melee' ? 1.2 : 6);
    const w = a.g.w,
      e = a.e;
    const pv = Gm.preview(a.g, Gm.VERB.W1, a.q[0], a.q[1], part);
    const ok = Gm.cmdSync(a.g, ['a', Gm.VERB.W1, a.q[0], a.q[1], part]);
    const hd = e.rig.p[0],
      fw = Gm.fwdOf(w, e.b);
    return {
      fw,
      lie: fw[1] > 0.5 ? 'on its back' : fw[1] < -0.5 ? 'on its face' : 'on its side',
      ok,
      e,
      g: a.g,
      hash: Gm.hashGame(a.g),
      pvHash: pv ? pv.hash : -1,
      head: [w.F[hd * S] - a.ox, w.F[hd * S + 2] - (a.oz + a.dist)],
      torso: [w.F[e.b * S] - a.ox, w.F[e.b * S + 1], w.F[e.b * S + 2] - (a.oz + a.dist)],
    };
  }
  test('game', 'One headshot from the front, the side and behind gives three different falls', () => {
    const seed = 12345,
      res = [],
      nm = ['front', 'side', 'behind'],
      f2 = (v) => '[' + v[0].toFixed(2) + ', ' + v[1].toFixed(2) + ']';
    for (const wid of ['r22', 'rev', 'xbow']) {
      const r = [0, 1, 2].map((sd) => hitOnce(seed, 'dead', sd, wid, 1)),
        again = [0, 1, 2].map((sd) => hitOnce(seed, 'dead', sd, wid, 1));
      const down = r.every((x) => x.ok && x.e.st === Gm.ST.DOWN && x.torso[1] < 0.8);
      const dist = (a, b) =>
        Math.hypot(a.head[0] - b.head[0], a.head[1] - b.head[1]) +
        Math.hypot(a.torso[0] - b.torso[0], a.torso[2] - b.torso[2]);
      const turn = (a, b) => Math.hypot(a.fw[0] - b.fw[0], a.fw[1] - b.fw[1], a.fw[2] - b.fw[2]),
        pairs = [
          [0, 1],
          [0, 2],
          [1, 2],
        ];
      const dmin = Math.min(...pairs.map((p) => dist(r[p[0]], r[p[1]]))),
        differ = pairs.every((p) => dist(r[p[0]], r[p[1]]) > 0.25 || turn(r[p[0]], r[p[1]]) > 0.5);
      res.push([
        Gm.WPN[wid].n +
          ': the same headshot puts the dead down each time, and the head comes to rest at ' +
          r.map((x, i) => nm[i] + ' ' + f2(x.head) + ' ' + x.lie).join(', ') +
          ' (metres from where it stood)',
        down,
      ]);
      res.push([
        Gm.WPN[wid].n +
          ': the three falls differ: every two end more than 0.25 m apart at head and chest, or lie turned a different way (closest two ' +
          dmin.toFixed(2) +
          ' m)',
        differ,
      ]);
      res.push([
        Gm.WPN[wid].n + ': the same shot again gives the same fall, and the preview showed it',
        r.every((x, i) => x.hash === again[i].hash && x.hash === x.pvHash),
      ]);
    }
    return sum(res, seed);
  });
  test(
    'game',
    'Where it is hit: head, chest, leg and arm each do their own thing, to the dead and to the living',
    () => {
      const seed = 12345,
        res = [],
        ST = Gm.ST;
      let x = hitOnce(seed, 'dead', 0, 'r22', 0);
      res.push([
        'a .22 in the chest of the dead does not stop it (it moved ' +
          Math.hypot(x.torso[0], x.torso[2]).toFixed(2) +
          ' m)',
        x.e.st === ST.HUNT && !x.e.crawl && Math.hypot(x.torso[0], x.torso[2]) < 0.2,
      ]);
      x = hitOnce(seed, 'dead', 0, 'shot', 0);
      res.push([
        'a shotgun in the chest throws it off its feet (' +
          Math.hypot(x.torso[0], x.torso[2]).toFixed(2) +
          ' m back, down for 2 turns) and does not kill it',
        x.e.st === ST.STUN && x.e.stun === 2 && Math.hypot(x.torso[0], x.torso[2]) > 1,
      ]);
      {
        const g = x.g;
        Gm.cmdSync(g, ['e']);
        const a = x.e.st;
        Gm.cmdSync(g, ['e']);
        res.push([
          'it lies one enemy turn and is up and hunting after the next',
          a === ST.STUN && x.e.st === ST.HUNT && g.w.F[x.e.b * S + 1] > 1,
        ]);
      }
      x = hitOnce(seed, 'dead', 0, 'r22', 4);
      res.push([
        'a .22 in the leg breaks it: the dead goes down and crawls',
        x.e.st === ST.HUNT && x.e.crawl === 1 && x.torso[1] < 0.8,
      ]);
      {
        const g = x.g,
          w = g.w,
          o = Gm.op(g),
          d0 = Math.hypot(w.F[x.e.b * S] - w.F[o.b * S], w.F[x.e.b * S + 2] - w.F[o.b * S + 2]);
        g.s.peace = 0;
        for (let i = 0; i < 3; i++) Gm.cmdSync(g, ['e']);
        const d1 = Math.hypot(w.F[x.e.b * S] - w.F[o.b * S], w.F[x.e.b * S + 2] - w.F[o.b * S + 2]);
        res.push([
          'the crawler keeps coming, slowly, and stays on the ground (' +
            d0.toFixed(1) +
            ' m away, then ' +
            d1.toFixed(1) +
            ' m after 3 turns)',
          d1 < d0 - 0.5 && d1 > d0 - 7.5 && w.F[x.e.b * S + 1] < 0.8,
        ]);
      }
      x = hitOnce(seed, 'dead', 0, 'hunt', 4);
      res.push(['a hunting rifle tears the leg off and it crawls slower', x.e.crawl === 2 && x.e.limp.indexOf(2) >= 3]);
      x = hitOnce(seed, 'dead', 0, 'r22', 3);
      res.push([
        'a .22 in the arm breaks the arm and the dead stays on its feet',
        x.e.st === ST.HUNT && !x.e.crawl && (x.e.limp[1] === 1 || x.e.limp[2] === 1),
      ]);
      x = hitOnce(seed, 'dead', 0, 'pipe', 1);
      res.push(['a pipe to the head puts it down', x.e.st === ST.DOWN]);
      x = hitOnce(seed, 'dead', 0, 'hatchet', 4);
      res.push(['a hatchet takes a leg off', x.e.limp.indexOf(2) >= 3 && x.e.crawl === 2]);
      x = hitOnce(seed, 'guard', 0, 'r22', 0);
      res.push([
        'a living holdout shot in the chest cries out and bleeds',
        x.e.bleed === 3 && Gm.alive(x.e) && x.g.s.barks.some((b) => b[1] === x.e.id),
      ]);
      {
        const g = x.g;
        for (let i = 0; i < 3; i++) Gm.cmdSync(g, ['e']);
        res.push(['and dies of it after 3 turns', x.e.st === ST.DOWN && x.e.cause === 'bled out']);
      }
      x = hitOnce(seed, 'guard', 0, 'r22', 3);
      res.push([
        'shot in the gun arm it drops the gun and gives up',
        x.e.st === ST.HELD && x.e.hk === 'yield' && x.e.noGun === 1,
      ]);
      {
        const g = x.g;
        for (let i = 0; i < 4; i++) Gm.cmdSync(g, ['e']);
        res.push(['and stays given up', x.e.st === ST.HELD]);
      }
      x = hitOnce(seed, 'guard', 0, 'r22', 4);
      res.push(['shot in the leg it falls and is out of the fight', x.e.st === ST.STUN && x.e.stun > 50]);
      x = hitOnce(seed, 'guard', 2, 'knife', 2);
      res.push([
        'a knife from behind kills a calm holdout without a sound',
        x.e.st === ST.DOWN && x.g.s.noise.length === 0,
      ]);
      x = hitOnce(seed, 'guard', 0, 'knife', 2);
      res.push(['the same knife from the front does not', x.e.st !== ST.DOWN]);
      return sum(res, seed);
    },
  );
  test('game', 'Each limb: head, torso, each arm and each leg can be picked, for one more point', () => {
    const seed = 12345,
      res = [],
      ST = Gm.ST,
      V = Gm.VERB,
      nm = Gm.PARTN;
    res.push([
      'the picker names six parts: ' + nm.slice(1).join(', '),
      nm.length === 7 && nm[3] === 'Right arm' && nm[5] === 'Left arm' && nm[4] === 'Right leg' && nm[6] === 'Left leg',
    ]);
    const want = { 3: 2, 5: 1, 4: 4, 6: 3 }; // part -> the limb of the figure it must strike (2 and 4 are its right side, the gun side)
    for (const wid of ['hunt', 'r22', 'hatchet'])
      for (const p of [3, 5, 4, 6]) {
        const x = hitOnce(seed, 'dead', 0, wid, p),
          also = x.e.limp.map((v, i) => (v && i !== want[p] ? i : -1)).filter((i) => i > 0);
        res.push([
          Gm.WPN[wid].n +
            ' called on the ' +
            nm[p].toLowerCase() +
            ' harms that limb' +
            (x.e.limp[want[p]] === 2 ? ' (it comes off)' : ' (it breaks)') +
            (also.length ? ', and ' + also.length + ' more' : ''),
          x.ok && x.e.limp[want[p]] > 0 && x.hash === x.pvHash,
        ]);
      }
    for (const p of [3, 5]) {
      const x = hitOnce(seed, 'guard', 0, 'r22', p);
      res.push([
        'a holdout shot in the ' + nm[p].toLowerCase() + (p === 3 ? ' drops its gun and gives up' : ' keeps its gun'),
        p === 3 ? x.e.st === ST.HELD && x.e.noGun === 1 : !x.e.noGun && x.e.limp[1] > 0,
      ]);
    }
    {
      const a = stageHit(seed, 'dead', 0, 'r22', 6),
        g = a.g,
        s = g.s;
      const c = Gm.vcost(g, V.W1);
      res.push([
        'a called shot costs one point more than the shot (' + c + ' and 1)',
        Gm.aimExtra(g, V.W1, a.q[0], a.q[1], 6) === 1 && Gm.aimExtra(g, V.W1, a.q[0], a.q[1], 5) === 1,
      ]);
      s.ap = c;
      const h0 = Gm.hashGame(g),
        no = Gm.cmdSync(g, ['a', V.W1, a.q[0], a.q[1], 6]);
      res.push([
        'with only the points for the plain shot the called shot is refused and nothing changes',
        !no && Gm.hashGame(g) === h0,
      ]);
      res.push(['aimed at empty ground there is nothing to call a part on', Gm.aimExtra(g, V.W1, 4000, 0, 6) < 0]);
    }
    {
      const x = hitOnce(seed, 'dead', 0, 'hunt', 6),
        g = x.g,
        s = g.s,
        w = g.w,
        o = Gm.op(g),
        e = x.e;
      Gm.cmdSync(g, ['e']);
      s.kit.ammo.rf = 9;
      const q = Gm.quantAim(w.F[e.b * S] - w.F[o.b * S], w.F[e.b * S + 2] - w.F[o.b * S + 2]);
      const ok = Gm.cmdSync(g, ['a', V.W1, q[0], q[1], 6]);
      res.push([
        'with the left leg gone, a shot called on it goes to the right leg',
        x.e.limp[3] === 2 && ok && e.limp[4] > 0,
      ]);
    }
    return sum(res, seed);
  });
  test(
    'game',
    'Chance to hit: it comes from skill and from where the shot can fly, and the number shown is honest',
    () => {
      const seed = 12345,
        res = [],
        V = Gm.VERB,
        ST = Gm.ST;
      {
        const g = Gm.newGame(seed),
          s = g.s,
          o = Gm.op(g),
          hold = s.ents.filter((e) => Gm.isG(e));
        res.push([
          'Rook has a skill for each kind of weapon (' +
            Object.keys(Gm.SKN)
              .map((k) => Gm.SKN[k] + ' ' + o.sk[k])
              .join(', ') +
            ')',
          Object.keys(Gm.SKN).every((k) => o.sk[k] > 0 && o.sk[k] <= 100),
        ]);
        res.push([
          'every holdout has its own skill with the gun it carries (' +
            hold.map((e) => Gm.skillOf(e, e.kit.gun)).join(', ') +
            ')',
          hold.length > 0 && hold.every((e) => e.sk && Gm.skillOf(e, e.kit.gun) !== Gm.AIMF.unskilled),
        ]);
        const e = s.ents[s.nearDead],
          w = g.w,
          dx = w.F[e.b * S] - w.F[o.b * S],
          dz = w.F[e.b * S + 2] - w.F[o.b * S + 2],
          d = Math.hypot(dx, dz),
          p = Gm.bfs(g.M, Gm.cellOf(w.F[o.b * S], w.F[o.b * S + 2]), Gm.cellOf(w.F[e.b * S], w.F[e.b * S + 2]));
        res.push([
          'one of the dead starts ' +
            d.toFixed(1) +
            ' m from Rook (' +
            (p ? p.length - 1 : -1) +
            ' squares on foot): within two moves of ' +
            Gm.dashMax(g) +
            ' m, and outside its 4 m smell',
          !!e && e.t === 'zdead' && e.st === ST.HUNT && p && p.length - 1 <= 2 * Gm.dashMax(g) - 1 && d > 4.5,
        ]);
        const q = Gm.quantAim(dx, dz),
          ch = [0, 1, 2, 3, 4, 5, 6].map((pt) => Gm.hitChance(g, V.W1, q[0], q[1], pt).p),
          r0 = s.roll,
          h0 = Gm.hashGame(g);
        res.push([
          'aimed at it with the rifle: ' +
            ch[0] +
            '% with no part called; head ' +
            ch[1] +
            '%, torso ' +
            ch[2] +
            '%, right arm ' +
            ch[3] +
            '%, right leg ' +
            ch[4] +
            '%, left arm ' +
            ch[5] +
            '%, left leg ' +
            ch[6] +
            '%',
          ch[0] >= ch[1] && ch[0] >= ch[2] && ch.every((v) => v >= 0 && v <= 100) && ch.some((v) => v < ch[0]),
        ]);
        Gm.preview(g, V.W1, q[0], q[1], 1);
        res.push([
          'looking at the chance and the preview uses up no roll and changes nothing',
          s.roll === r0 && Gm.hashGame(g) === h0,
        ]);
        res.push(['aimed at empty ground there is no chance to show', Gm.hitChance(g, V.W1, 3000, -3000, 0) === null]);
      }
      const at = (dist, fn) => {
        const a = stageHit(seed, 'dead', 0, 'rev', dist, 1),
          o = Gm.op(a.g);
        if (fn) fn(a.g, o);
        return { c: Gm.hitChance(a.g, V.W1, a.q[0], a.q[1], 1), sp: Gm.spreadOf(a.g, o, 'rev') };
      };
      const near = at(4),
        base = at(7),
        far = at(10);
      res.push([
        'revolver at the head: ' + near.c.p + '% at 4 m, ' + base.c.p + '% at 7 m, ' + far.c.p + '% at 10 m',
        near.c.p > base.c.p && base.c.p > far.c.p,
      ]);
      const good = at(7, (g, o) => {
          o.sk.pistol = 90;
        }),
        bad = at(7, (g, o) => {
          o.sk.pistol = 15;
        });
      res.push([
        'skill decides: pistol 90 gives ' +
          good.c.p +
          '%, pistol 45 gives ' +
          base.c.p +
          '%, pistol 15 gives ' +
          bad.c.p +
          '%',
        good.c.p > base.c.p && base.c.p > bad.c.p,
      ]);
      const cr = at(7, (g, o) => {
          o.stance = 1;
        }),
        pr = at(7, (g, o) => {
          o.stance = 2;
        }),
        mv = at(7, (g, o) => {
          o.mvT = g.s.turn;
        }),
        hu = at(7, (g, o) => {
          o.hp = 2;
        });
      res.push([
        'how he stands decides: the stray of the shot is ' +
          [
            ['standing', base],
            ['crouched', cr],
            ['prone', pr],
            ['after moving', mv],
            ['hurt', hu],
          ]
            .map((x) => x[0] + ' ' + (x[1].sp * 1000).toFixed(1))
            .join(', ') +
          ' (thousandths)',
        cr.sp < base.sp && pr.sp < cr.sp && mv.sp > base.sp && hu.sp > base.sp,
      ]);
      {
        const a = stageHit(seed, 'dead', 0, 'rev', 7),
          o = Gm.op(a.g);
        res.push([
          'the test fixtures and the old two-character game fire with no stray at all',
          Gm.spreadOf(a.g, o, 'rev') === 0 && Gm.spreadOf(Gm.newGame(seed, { old: 1 }), o, 'rev') === 0,
        ]);
      }
      // the same game gives the same shot; another roll gives another
      {
        const one = (r) => {
          const a = stageHit(seed, 'dead', 0, 'rev', 7, 1);
          if (r) a.g.s.roll = r;
          Gm.cmdSync(a.g, ['a', V.W1, a.q[0], a.q[1], 1]);
          return Gm.hashGame(a.g);
        };
        res.push([
          'the same game fires the same shot twice over; a different roll sends it elsewhere',
          one(0) === one(0) && one(0) !== one(99991),
        ]);
      }
      // shown against what happens: 40 head shots with the revolver at 7 m, each with its own roll
      {
        let n = 0;
        const N = 40;
        for (let i = 0; i < N; i++) {
          const a = stageHit(seed, 'dead', 0, 'rev', 7, 1);
          a.g.s.roll = (seed + i * 2654435761) >>> 0 || 1;
          Gm.cmdSync(a.g, ['a', V.W1, a.q[0], a.q[1], 1]);
          if (a.e.st === ST.DOWN || a.e.limp[0] > 0 || a.e.stag) n++;
        }
        const real = Math.round((n / N) * 100);
        res.push([
          'shown ' + base.c.p + '%; of ' + N + ' such shots ' + n + ' struck the head (' + real + '%)',
          Math.abs(real - base.c.p) <= 20,
        ]);
      }
      {
        const a = stageHit(seed, 'dead', 0, 'hatchet', 1.2, 1),
          c0 = Gm.hitChance(a.g, V.W1, a.q[0], a.q[1], 0),
          c1 = Gm.hitChance(a.g, V.W1, a.q[0], a.q[1], 1),
          c5 = Gm.hitChance(a.g, V.W1, a.q[0], a.q[1], 5);
        res.push([
          'a swing has a chance too: hatchet ' +
            c0.p +
            '% with no part called, ' +
            c1.p +
            '% at the head, ' +
            c5.p +
            '% at the left arm',
          c0.p > 0 && c1.p > 0 && c1.p <= 100 && c0.kind === 'hand',
        ]);
      }
      return sum(res, seed);
    },
  );
  test('game', 'Kits: everyone carries, rounds are counted, hand weapons wear out, and looting moves it all', () => {
    const seed = 12345,
      res = [],
      V = Gm.VERB,
      ST = Gm.ST;
    let g = Gm.newGame(seed),
      s = g.s;
    const hold = s.ents.filter((e) => Gm.isG(e)),
      dead = s.ents.filter((e) => e.t === 'dead');
    res.push([
      'Rook goes alone, with two ready weapons (' + s.kit.ready.map((w) => Gm.WPN[w.id].n).join(', ') + ')',
      s.ops.length === 1 &&
        Gm.op(g).name === 'Rook' &&
        s.kit.ready.length === 2 &&
        !!s.kit.ready[0] &&
        !!s.kit.ready[1],
    ]);
    res.push([
      'every holdout carries a gun with counted rounds and a hand weapon (' +
        hold.map((e) => Gm.WPN[e.kit.gun].n + ' ' + e.kit.rounds).join(', ') +
        ')',
      hold.length > 0 && hold.every((e) => e.kit && e.kit.gun && e.kit.rounds > 0 && e.kit.rounds < 10 && e.kit.melee),
    ]);
    res.push([
      'every one of the dead has a kit from its life, and ' +
        dead.filter((e) => Gm.kitHas(e)).length +
        ' of ' +
        dead.length +
        ' carry something',
      dead.every((e) => e.kit && e.life) && dead.some((e) => Gm.kitHas(e)) && dead.some((e) => !Gm.kitHas(e)),
    ]);
    const a0 = s.kit.ammo.a22;
    Gm.cmdSync(g, ['a', V.W1, 0, 5000]);
    Gm.cmdSync(g, ['e']);
    res.push([
      'a shot uses one round (' + a0 + ' to ' + s.kit.ammo.a22 + ') and the suppressor wears',
      s.kit.ammo.a22 === a0 - 1 && s.kit.ready[0].wear === 1 && Gm.wpnNoise(s.kit.ready[0]) > Gm.RIFLE.n0,
    ]);
    s.kit.ammo.a22 = 0;
    res.push(['with no rounds left the rifle is not offered', !has(g, V.W1) && has(g, V.W2)]);
    s.kit.ready[1].dur = 2;
    Gm.cmdSync(g, ['a', V.W2, 0, 1000]);
    const d1 = s.kit.ready[1] ? s.kit.ready[1].dur : -1;
    Gm.cmdSync(g, ['a', V.W2, 0, 1000]);
    res.push([
      'each swing wears the knife (2, then ' + d1 + ') and at 0 it breaks and is gone',
      d1 === 1 && s.kit.ready[1] === null && !has(g, V.W2),
    ]);
    // a holdout empties its gun
    {
      const a = stageHit(seed, 'guard', 0, 'knife', 8),
        e = a.e,
        g2 = a.g;
      g2.s.peace = 0;
      const n0 = e.kit.rounds;
      e.st = ST.ALERT;
      e.lk = [a.ox, a.oz];
      Gm.op(g2).hp = 99;
      let fired = 0,
        sw = 0;
      for (let i = 0; i < 14 && !g2.s.over; i++) {
        if (e.plan && e.plan.ty === 'shoot') fired++;
        if (e.plan && e.plan.ty === 'swing') sw++;
        e.st = ST.ALERT;
        e.seen = 1;
        e.lk = [g2.w.F[Gm.op(g2).b * S], g2.w.F[Gm.op(g2).b * S + 2]];
        Gm.cmdSync(g2, ['e']);
        if (Gm.canAct(e)) {
          e.st = ST.ALERT;
        }
      }
      res.push([
        'a holdout fires only the rounds it has (' + n0 + ' carried, ' + fired + ' fired, ' + e.kit.rounds + ' left)',
        fired === n0 && e.kit.rounds === 0,
      ]);
      res.push([
        'then it comes at Rook with its ' + Gm.WPN[e.kit.melee].n.toLowerCase() + ' (' + sw + ' swings planned)',
        sw > 0,
      ]);
    }
    // looting
    {
      const a = stageHit(seed, 'guard', 0, 'hunt', 6),
        e = a.e,
        g2 = a.g,
        s2 = g2.s,
        w = g2.w,
        o = Gm.op(g2);
      const gun = e.kit.gun,
        at = e.kit.at,
        n = e.kit.rounds;
      Gm.cmdSync(g2, ['a', V.W1, a.q[0], a.q[1], 1]);
      const am0 = s2.kit.ammo[at];
      res.push(['a living holdout cannot be looted from 6 m', !has(g2, V.LOOT)]);
      w.setPos(o.b, w.F[e.b * S] + 1.0, 0.852, w.F[e.b * S + 2]);
      for (let i = 0; i < 20; i++) w.step();
      s2.ap = 3;
      res.push(['next to it, down, Loot is offered', e.st === ST.DOWN && has(g2, V.LOOT)]);
      s2.kit.ready[1] = null;
      Gm.cmdSync(g2, ['a', V.LOOT, 0, 0]);
      res.push([
        'Loot costs 1 point and gives its own gun (' + Gm.WPN[gun].n + ') and the ' + n + ' rounds it had not fired',
        s2.ap === 2 &&
          s2.kit.ready[1] &&
          s2.kit.ready[1].id === gun &&
          s2.kit.ammo[at] === am0 + n &&
          e.kit.rounds === 0 &&
          e.kit.gun === null,
      ]);
      res.push([
        'with both hands full its hand weapon goes in the pack and takes a slot (pack ' + o.load + ')',
        s2.kit.pack.length === 1 && o.load >= 1,
      ]);
      const l0 = o.load;
      s2.ap = 3;
      const pid = s2.kit.pack[0].id,
        rid = s2.kit.ready[0].id;
      Gm.cmdSync(g2, ['k', 0, 0]);
      res.push([
        'swapping a pack weapon into a ready slot costs 1 point and keeps the load',
        s2.ap === 2 && s2.kit.ready[0].id === pid && s2.kit.pack[0].id === rid && o.load === l0,
      ]);
      Gm.cmdSync(g2, ['x', 1, 0]);
      res.push(['dropping the spare frees its slot', s2.kit.pack.length === 0 && o.load === l0 - 1]);
      res.push(['nothing is left to loot, and Loot is no longer offered', !Gm.kitHas(e) && !has(g2, V.LOOT)]);
      const h = Gm.hashGame(g2),
        rp = Gm.replay(seed, g2.s.log, { groups: 0 });
      res.push([
        'kit commands are in the input log (' + g2.s.log.filter((c) => c[0] === 'k' || c[0] === 'x').length + ')',
        g2.s.log.some((c) => c[0] === 'k') && g2.s.log.some((c) => c[0] === 'x'),
      ]);
    }
    // bolts come back
    {
      const a = stageHit(seed, 'dead', 0, 'xbow', 6),
        e = a.e,
        g2 = a.g,
        s2 = g2.s,
        w = g2.w,
        o = Gm.op(g2);
      e.kit = { gun: null, at: null, rounds: 0, melee: null, ammo: {}, thr: {}, items: {} };
      Gm.cmdSync(g2, ['a', V.W1, a.q[0], a.q[1], 1]);
      const b0 = s2.kit.ammo.bolt;
      w.setPos(o.b, w.F[e.b * S] + 1.0, 0.852, w.F[e.b * S + 2]);
      for (let i = 0; i < 20; i++) w.step();
      s2.ap = 3;
      const off = has(g2, V.LOOT);
      if (off) Gm.cmdSync(g2, ['a', V.LOOT, 0, 0]);
      res.push([
        'a bolt in a body can be pulled back out (' + b0 + ' bolts, then ' + s2.kit.ammo.bolt + ')',
        e.st === ST.DOWN && off && s2.kit.ammo.bolt === b0 + 1,
      ]);
    }
    // thrown
    {
      const g2 = Gm.newGame(seed, { groups: 0 }),
        s2 = g2.s;
      s2.kit.thr.petrol = 1;
      const f0 = s2.kit.thr.flare;
      Gm.cmdSync(g2, ['a', V.PETROL, 0, 6000]);
      res.push([
        'a petrol bomb leaves a fire for ' + Gm.FIRE.turns + ' turns and is used up',
        s2.fires.length === 1 && s2.fires[0][3] === Gm.FIRE.turns && s2.kit.thr.petrol === 0 && !has(g2, V.PETROL),
      ]);
      Gm.cmdSync(g2, ['a', V.FLARE, 3000, 3000]);
      const fl = s2.ents.find((e) => e.t === 'flare');
      Gm.cmdSync(g2, ['e']);
      res.push([
        'a flare lies where it lands and calls for ' +
          Gm.FLARE.turns +
          ' turns (' +
          (fl ? fl.turns : '-') +
          ' left after one)',
        !!fl && fl.st === ST.OK && fl.turns === Gm.FLARE.turns - 1 && s2.kit.thr.flare === f0 - 1,
      ]);
      for (let i = 0; i < 3; i++) Gm.cmdSync(g2, ['e']);
      res.push(['the fire burns out', s2.fires.length === 0]);
    }
    return sum(res, seed);
  });
  test('game', 'Ray-cast sight matches a brute-force reference', (o) => {
    const g = Gm.newGame(31337);
    const w = g.w;
    const rng = new C.RNG(99);
    const n = o.quick ? 150 : 600;
    let bad = 0,
      worst = 0;
    const out = [0, 0];
    for (let i = 0; i < n; i++) {
      const ox = rng.range(-24, 24),
        oz = rng.range(-30, 30),
        oy = rng.range(0.3, 2),
        a = rng.range(-1, 1),
        c = rng.range(-1, 1),
        l = Math.sqrt(a * a + c * c) || 1;
      const dx = a / l,
        dz = c / l,
        R = 15;
      w.raycast(ox, oy, oz, dx, 0, dz, R, -1, -1, out);
      const t1 = Math.min(R, out[0]);
      // brute force: for every sight-blocking body, march the stretch of the ray inside its bounding sphere in 1 mm steps
      let t2 = R;
      for (let b = 0; b < w.n; b++) {
        const fl = w.I[b * NI + IO.FL];
        if (!(fl & FL.F_ACTIVE) || fl & (FL.F_GHOST | FL.F_NOSIGHT) || w.I[b * NI + IO.KD] === 1) continue;
        const o = b * S;
        const br = Math.sqrt(w.F[o + O.HX] ** 2 + w.F[o + O.HY] ** 2 + w.F[o + O.HZ] ** 2);
        const cx = w.F[o] - ox,
          cy = w.F[o + 1] - oy,
          cz = w.F[o + 2] - oz;
        const tc = cx * dx + cz * dz;
        const d2 = cx * cx + cy * cy + cz * cz - tc * tc;
        if (d2 > br * br) continue;
        const hw = Math.sqrt(br * br - d2);
        const ta = Math.max(0, tc - hw),
          tb = Math.min(t2, tc + hw);
        for (let t = ta; t <= tb; t += 0.001)
          if (insideOne(w, b, ox + dx * t, oy, oz + dz * t)) {
            if (t < t2) t2 = t;
            break;
          }
      }
      const err = Math.abs(t1 - t2);
      if (err > worst) worst = err;
      if (err > LIM.sightTol) bad++;
    }
    return {
      pass: bad === 0,
      detail:
        n +
        ' random rays; worst difference ' +
        worst.toFixed(4) +
        ' m (limit ' +
        LIM.sightTol +
        ' m, march step 0.001 m); mismatches ' +
        bad,
    };
  });
  function insideOne(w, b, x, y, z) {
    const F = w.F,
      I = w.I,
      o = b * S,
      r = o + O.R0;
    const cx = x - F[o],
      cy = y - F[o + 1],
      cz = z - F[o + 2];
    if (I[b * NI + IO.SH] === C.SPHERE) return cx * cx + cy * cy + cz * cz <= F[o + O.HX] ** 2;
    const lx = F[r] * cx + F[r + 3] * cy + F[r + 6] * cz,
      ly = F[r + 1] * cx + F[r + 4] * cy + F[r + 7] * cz,
      lz = F[r + 2] * cx + F[r + 5] * cy + F[r + 8] * cz;
    return Math.abs(lx) <= F[o + O.HX] && Math.abs(ly) <= F[o + O.HY] && Math.abs(lz) <= F[o + O.HZ];
  }
  function inside(w, x, y, z) {
    const F = w.F,
      I = w.I;
    for (let b = 0; b < w.n; b++) {
      const fl = I[b * NI + IO.FL];
      if (!(fl & FL.F_ACTIVE) || fl & (FL.F_GHOST | FL.F_NOSIGHT) || I[b * NI + IO.KD] === 1) continue;
      const o = b * S,
        r = o + O.R0;
      const cx = x - F[o],
        cy = y - F[o + 1],
        cz = z - F[o + 2];
      if (I[b * NI + IO.SH] === C.SPHERE) {
        if (cx * cx + cy * cy + cz * cz <= F[o + O.HX] ** 2) return b;
        continue;
      }
      const lx = F[r] * cx + F[r + 3] * cy + F[r + 6] * cz,
        ly = F[r + 1] * cx + F[r + 4] * cy + F[r + 7] * cz,
        lz = F[r + 2] * cx + F[r + 5] * cy + F[r + 8] * cz;
      if (Math.abs(lx) <= F[o + O.HX] && Math.abs(ly) <= F[o + O.HY] && Math.abs(lz) <= F[o + O.HZ]) return b;
    }
    return -1;
  }

  // ---------------- camera and input ----------------
  test('camera', 'Project then unproject returns the same world point', () => {
    const cam = new G.cam.Camera();
    cam.resize(390, 844);
    const r = new C.RNG(4);
    let worst = 0;
    for (let i = 0; i < 500; i++) {
      cam.yaw = r.range(-7, 7);
      cam.zoom = r.range(cam.minZoom, cam.maxZoom);
      cam.tx = r.range(-20, 20);
      cam.tz = r.range(-25, 25);
      cam.update();
      const x = r.range(-26, 26),
        z = r.range(-32, 32);
      const p = cam.project(x, 0, z);
      const q = cam.unproject(p[0], p[1], 0);
      worst = Math.max(worst, Math.abs(q[0] - x), Math.abs(q[2] - z));
    }
    return {
      pass: worst < LIM.projTol,
      detail: '500 samples over yaw and zoom; worst error ' + worst.toExponential(2) + ' m (limit ' + LIM.projTol + ')',
    };
  });
  test('camera', 'The same world aim gives the same log entry from every view', () => {
    const cam = new G.cam.Camera();
    cam.resize(390, 844);
    const r = new C.RNG(8);
    let bad = 0,
      n = 0;
    for (let i = 0; i < 200; i++) {
      const ox = r.range(-20, 20),
        oz = r.range(-25, 25),
        tx = ox + Math.round(r.range(-6, 6) * 100) / 100 + 0.0003,
        tz = oz + Math.round(r.range(-6, 6) * 100) / 100 + 0.0003;
      let first = null;
      for (let v = 0; v < 6; v++) {
        cam.yaw = r.range(-4, 4);
        cam.zoom = r.range(4, 20);
        cam.tx = ox + r.range(-3, 3);
        cam.tz = oz + r.range(-3, 3);
        cam.update();
        const p = cam.project(tx, 0, tz);
        const w = cam.unproject(p[0], p[1], 0);
        const q = Gm.quantAim(w[0] - ox, w[2] - oz);
        const k = q.join(',');
        if (first === null) first = k;
        else if (k !== first) bad++;
        n++;
      }
    }
    return { pass: bad === 0, detail: n + ' aims from 6 views each; differing log entries ' + bad };
  });
  test('camera', 'Random camera motion does not change the state hash', () => {
    const cmds = [['a', 0, 1500, 4000], ['a', 1, 3000, 9000], ['e'], ['a', 3, -4000, 6000], ['a', 0, 0, 3000], ['e']];
    const a = Gm.newGame(2024);
    for (const c of cmds) Gm.cmdSync(a, c);
    const b = Gm.newGame(2024);
    const cam = new G.cam.Camera();
    const r = new C.RNG(3);
    for (const c of cmds) {
      Gm.cmd(b, c);
      while (b.s.res) {
        cam.rotateAt(r.range(-0.3, 0.3), 100, 200);
        cam.zoomAt(r.range(0.8, 1.25), 150, 300);
        cam.panPixels(r.range(-40, 40), r.range(-40, 40));
        Gm.tick(b);
      }
    }
    const ha = Gm.hashGame(a),
      hb = Gm.hashGame(b);
    return { pass: ha === hb, detail: 'still camera ' + C.hstr(ha) + ', moving camera ' + C.hstr(hb) };
  });
  test('camera', 'Synthetic touch sequences give the expected pan, zoom and rotate', () => {
    const cam = new G.cam.Camera();
    cam.resize(390, 844);
    cam.yaw = 0.4;
    cam.update();
    const log = [];
    let unitHit = false;
    const ges = new G.cam.Gestures({
      isUnit: () => unitHit,
      aim: () => log.push('aim'),
      aimEnd: (c) => log.push(c ? 'commit' : 'cancel'),
      pan: (dx, dy) => cam.panPixels(dx, dy),
      pinch: (f, da, cx, cy) => {
        cam.zoomAt(f, cx, cy);
        cam.rotateAt(-da, cx, cy);
      },
      reset: () => log.push('reset'),
    });
    const res = [];
    // pan: ground point under the finger stays under it
    const w0 = cam.unproject(100, 300);
    ges.down(1, 100, 300, 0);
    for (let i = 1; i <= 10; i++) ges.move(1, 100 + i * 12, 300 - i * 7);
    ges.up(1, 220, 230, 300);
    const w1 = cam.unproject(220, 230);
    res.push(['pan keeps the point under the finger', Math.hypot(w1[0] - w0[0], w1[2] - w0[2]) < 1e-6]);
    // pinch: spread two fingers about a midpoint: midpoint world point fixed, zoom in
    const z0 = cam.zoom,
      mid0 = cam.unproject(195, 420);
    ges.down(2, 155, 420, 1000);
    ges.down(3, 235, 420, 1000);
    for (let i = 1; i <= 10; i++) {
      ges.move(2, 155 - i * 4, 420);
      ges.move(3, 235 + i * 4, 420);
    }
    ges.up(2, 115, 420, 1400);
    ges.up(3, 275, 420, 1400);
    const mid1 = cam.unproject(195, 420);
    res.push(['pinch zooms in', cam.zoom < z0 * 0.7]);
    const mErr = Math.hypot(mid1[0] - mid0[0], mid1[2] - mid0[2]);
    res.push([
      'pinch holds the midpoint (drift ' +
        mErr.toFixed(3) +
        ' m, limit 2% of view = ' +
        (0.02 * cam.zoom).toFixed(3) +
        ' m)',
      mErr < 0.02 * cam.zoom,
    ]);
    // rotate: twist two fingers 90 degrees about a fixed center
    const y0 = cam.yaw;
    ges.down(4, 195 - 60, 420, 2000);
    ges.down(5, 195 + 60, 420, 2000);
    for (let i = 1; i <= 9; i++) {
      const a = ((i / 9) * Math.PI) / 2;
      ges.move(4, 195 - 60 * Math.cos(a), 420 - 60 * Math.sin(a));
      ges.move(5, 195 + 60 * Math.cos(a), 420 + 60 * Math.sin(a));
    }
    ges.up(4, 195, 360, 2400);
    ges.up(5, 195, 480, 2400);
    res.push(['twist rotates the view a quarter turn', Math.abs(Math.abs(cam.yaw - y0) - Math.PI / 2) < 1e-6]);
    // aim, then second finger cancels
    unitHit = true;
    ges.down(6, 195, 420, 3000);
    ges.move(6, 220, 380);
    ges.down(7, 50, 50, 3100);
    ges.up(7, 50, 50, 3200);
    ges.up(6, 220, 380, 3300);
    res.push(['second finger cancels the aim', log.join(',') === 'aim,aim,cancel']);
    unitHit = true;
    log.length = 0;
    ges.down(8, 195, 420, 4000);
    ges.move(8, 260, 300);
    ges.up(8, 260, 300, 4200);
    res.push(['release commits the aim', log.join(',') === 'aim,aim,commit']);
    unitHit = false;
    log.length = 0;
    ges.down(9, 300, 600, 5000);
    ges.up(9, 300, 600, 5050);
    ges.down(9, 302, 601, 5200);
    ges.up(9, 302, 601, 5250);
    res.push(['double tap resets the view', log.join(',') === 'reset']);
    const bad = res.filter((x) => !x[1]);
    return { pass: bad.length === 0, detail: res.map((x) => (x[1] ? '✓ ' : '✗ ') + x[0]).join('; ') };
  });

  async function runAll(opts) {
    opts = opts || {};
    const o = { quick: !!opts.quick, runs: [] };
    const res = [];
    for (const t of T) {
      const t0 = (typeof performance !== 'undefined' ? performance : Date).now();
      let r;
      try {
        r = t.fn(o);
      } catch (e) {
        r = { pass: false, detail: 'threw: ' + ((e && e.stack) || e) };
      }
      r.ms = (typeof performance !== 'undefined' ? performance : Date).now() - t0;
      r.name = t.name;
      r.group = t.group;
      res.push(r);
      if (opts.log) opts.log(format(res) + '\nRunning…');
      await new Promise((f) => setTimeout(f, 0));
    }
    return res;
  }
  function format(res) {
    const n = res.filter((r) => r.pass).length;
    return (
      '<b class="' +
      (n === res.length ? 'pass' : 'fail') +
      '">' +
      n +
      ' of ' +
      res.length +
      ' passed</b>\n' +
      res
        .map(
          (r) =>
            '<span class="' +
            (r.pass ? 'pass' : 'fail') +
            '">' +
            (r.pass ? 'PASS' : 'FAIL') +
            '</span> [' +
            r.group +
            '] ' +
            r.name +
            ' — ' +
            r.detail +
            ' (' +
            r.ms.toFixed(0) +
            ' ms)',
        )
        .join('\n')
    );
  }
  function prove() {
    const R = G.REF;
    if (!R) return 'No reference run is embedded in this build.';
    const t0 = performance.now();
    const rp = Gm.replay(R.seed, R.log);
    const h = Gm.hashGame(rp.g);
    const ms = performance.now() - t0;
    const ok = rp.ok && h === R.hash;
    return (
      '<b class="' +
      (ok ? 'pass' : 'fail') +
      '">' +
      (ok ? 'MATCH' : 'NO MATCH') +
      '</b>\nReference run: seed ' +
      R.seed +
      ', ' +
      R.log.length +
      ' inputs, ' +
      R.steps +
      ' physics steps.\nHash from my machine (' +
      R.where +
      '): ' +
      C.hstr(R.hash) +
      '\nHash from this device: ' +
      C.hstr(h) +
      '\nReplay took ' +
      ms.toFixed(0) +
      ' ms here.' +
      (ok ? '\nThe simulation is bit-identical on both machines for this run.' : '')
    );
  }
  G.tests = { runAll, format, prove, botPlay, LIM, T, _h: { hitOnce, stageHit } };
})(typeof globalThis !== 'undefined' ? (globalThis.G = globalThis.G || {}) : this);
