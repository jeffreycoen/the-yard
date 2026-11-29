const fs = require('fs');
function patch(file, fn) {
  let s = fs.readFileSync(file, 'utf8');
  const rep = (a, b) => {
    const i = s.indexOf(a);
    if (i < 0) throw new Error(file + ' no match: ' + a.slice(0, 70));
    if (s.indexOf(a, i + 1) >= 0) throw new Error(file + ' multi match: ' + a.slice(0, 70));
    s = s.slice(0, i) + b + s.slice(i + a.length);
  };
  fn(rep);
  fs.writeFileSync(file, s);
}
// ---------- head: sounds and music ----------
patch('app.head.js', (rep) => {
  rep(
    'lastRadio: 0, toast: null };',
    'lastRadio: 0, toast: null, part: 0, routes: {}, bubbles: [], barkSeen: 0, freeze: 0, kx: 0, kz: 0, mood: 0, lastThud: 0, nOut: 0 };',
  );
  rep(
    'const AU = { ctx: null, on: true };',
    'const AU = { ctx: null, on: true, music: true, mg: null, step: 0, next: 0, lvl: 0, hold: 0 };',
  );
  rep(
    "  pick: () => { tone(660, 660, 0.08, 'sine', 0.08); tone(990, 990, 0.12, 'sine', 0.08, 0.09); },\n};",
    `  pick: () => { tone(660, 660, 0.08, 'sine', 0.08); tone(990, 990, 0.12, 'sine', 0.08, 0.09); },
  pfft: () => { noiseBurst(0.09, 0.22, 3200); tone(900, 300, 0.06, 'sine', 0.05); },
  thud: (imp) => { const v = Math.min(0.3, 0.04 + imp * 0.004); tone(Math.max(55, 150 - imp), 38, 0.13, 'sine', v); if (imp > 25) noiseBurst(0.07, Math.min(0.35, imp * 0.006), 700); },
  down: () => { tone(220, 70, 0.22, 'triangle', 0.16); tone(110, 45, 0.3, 'sine', 0.2, 0.03); },
  grab: () => { noiseBurst(0.06, 0.2, 500); tone(180, 120, 0.09, 'triangle', 0.08); },
  bark: () => { tone(310, 260, 0.06, 'square', 0.035); tone(360, 300, 0.07, 'square', 0.035, 0.07); },
  tag: () => { tone(1500, 1500, 0.05, 'sine', 0.06); tone(2000, 2000, 0.08, 'sine', 0.06, 0.06); },
};
// ---------------- music: a low drone and a pulse that climbs with the station's mood (0 unseen, 1 caution, 2 search, 3 alert) ----------------
function mnote(f, dur, type, vol, at, lp) {
  const c = AU.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, at);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  let n = o; if (lp) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); n = fl; }
  n.connect(g); g.connect(AU.mg); o.start(at); o.stop(at + dur + 0.05);
}
const SCALE = [110, 130.81, 146.83, 164.81, 196, 220, 261.63]; // A minor pentatonic
function musicTick() {
  const c = AU.ctx; if (!c || c.state !== 'running') return;
  if (!AU.mg) { AU.mg = c.createGain(); AU.mg.gain.value = 0; AU.mg.connect(c.destination); AU.next = c.currentTime + 0.1; }
  AU.mg.gain.setTargetAtTime(AU.on && AU.music ? 0.55 : 0, c.currentTime, 0.3);
  if (A.mood > AU.lvl) { AU.lvl = A.mood; AU.hold = c.currentTime + 4; } else if (A.mood < AU.lvl && c.currentTime > AU.hold) { AU.lvl--; AU.hold = c.currentTime + 3; } // tension rises at once and falls slowly
  const L = AU.lvl, spb = 60 / [66, 84, 104, 132][L] / 4; // one sixteenth
  while (AU.next < c.currentTime + 0.25) {
    const t = AU.next, i = AU.step++, bar = (i >> 4), k = i & 15;
    if (k === 0) { const r = [55, 55, 49, 51.91][bar & 3]; mnote(r, spb * 16.5, 'sine', 0.2, t); mnote(r * 1.5, spb * 16.5, 'triangle', 0.035, t, 500); } // drone
    if (L === 0) { if (k === 0 || k === 10) mnote(SCALE[(bar * 3 + k) % 7] * 2, 1.8, 'sine', 0.035, t); }
    if (L >= 1) { if (k % 8 === 0) mnote(62, 0.16, 'sine', 0.28, t); if (k % 8 === 2) mnote(58, 0.14, 'sine', 0.16, t); if (k === 4 || k === 12) mnote(SCALE[(bar + k) % 5] * 2, 0.5, 'triangle', 0.04, t, 1200); } // heartbeat
    if (L >= 2) { if (k % 2 === 0) mnote(SCALE[[0, 0, 3, 0, 2, 0, 4, 3][k >> 1]], spb * 1.6, 'sawtooth', 0.07, t, 420); if (k % 4 === 2) mnote(7000, 0.03, 'square', 0.012, t); } // bass line and a tick
    if (L >= 3) { if (k % 4 === 0) mnote(48, 0.12, 'sine', 0.4, t); mnote(SCALE[[0, 5, 0, 4, 0, 5, 0, 6][k & 7]] * 2, spb * 0.9, 'square', 0.03, t, 1800); if (k === 0 && (bar & 1) === 0) mnote(880, 0.5, 'sawtooth', 0.03, t, 1500); } // drive
    AU.next += spb;
  }
}
setInterval(musicTick, 80);`,
  );
});
// ---------- tail ----------
patch('app.tail.js', (rep) => {
  // start/replay resets
  rep(
    'A.lastRadio = A.g.s.radio.length; A.verb = 0; A.follow = true;',
    'A.lastRadio = A.g.s.radio.length; A.verb = 0; A.follow = true; A.routes = {}; A.bubbles = []; A.barkSeen = A.g.s.barkN; A.part = 0; A.nOut = -1; A.lastHp = undefined;',
  );
  rep(
    'A.replay = { log, i: 0, want, t: 0 }; A.lastRadio = A.g.s.radio.length;',
    'A.replay = { log, i: 0, want, t: 0 }; A.lastRadio = A.g.s.radio.length; A.routes = {}; A.bubbles = []; A.barkSeen = 0; A.nOut = -1;',
  );
  rep(
    'A.verb !== VERB.HIDE && A.verb !== VERB.FREE && A.verb !== VERB.BOX; }',
    '!NOAIM[A.verb]; }\nconst NOAIM = { [VERB.HIDE]: 1, [VERB.FREE]: 1, [VERB.BOX]: 1, [VERB.GRAB]: 1, [VERB.HOLDUP]: 1, [VERB.CHOKE]: 1, [VERB.TALK]: 1, [VERB.WATCH]: 1 };\nconst isShot = (v) => v === VERB.DART || v === VERB.HEAVY || v === VERB.RIFLE;\n// the body part called for the shot in hand, or 0 when the aim is not on a jointed enemy\nfunction aimPart() { return A.part && A.aim && isShot(A.verb) && Gm.aimExtra(A.g, A.verb, A.aim[0], A.aim[1], A.part) >= 0 ? A.part : 0; }\nfunction aimCost() { const p = aimPart(); return Gm.COST[A.verb] + (p ? Gm.aimExtra(A.g, A.verb, A.aim[0], A.aim[1], p) : 0); }',
  );
  rep('const mx = verbRange(A.verb) || 26,', 'const mx = verbRange(A.verb) || (A.verb === VERB.TAG ? 30 : 26),');
  rep(
    "  const ok = doCmd(['a', A.verb, A.aim[0], A.aim[1]]); clearAim(); return ok;",
    "  const p = aimPart(); if (p && aimCost() > A.g.s.ap) { showRadio('HALDEN', 'A called shot costs one more point than is left.'); return false; }\n  const ok = doCmd(p ? ['a', A.verb, A.aim[0], A.aim[1], p] : ['a', A.verb, A.aim[0], A.aim[1]]); clearAim(); return ok;",
  );
  // doCmd effects
  rep(
    '      else if (c[1] === VERB.RIFLE) { SFX.dart(); SCN.fxMuzzle(p0[0] + dx * 0.45, 1.3, p0[1] + dz * 0.45, dx, dz, false); }\n',
    '',
  );
  rep(
    '      else if (c[1] === VERB.HEAVY) { SFX.shot(); SCN.fxMuzzle(p0[0] + dx * 0.4, 1.3, p0[1] + dz * 0.4, dx, dz, false); }',
    '      else if (c[1] === VERB.HEAVY) { SFX.shot(); SCN.fxMuzzle(p0[0] + dx * 0.4, 1.3, p0[1] + dz * 0.4, dx, dz, false); A.kx -= dx * 0.45; A.kz -= dz * 0.45; }\n      else if (c[1] === VERB.RIFLE) { A.kx -= dx * 0.3; A.kz -= dz * 0.3; }\n      else if (c[1] === VERB.GRAB || c[1] === VERB.HOLDUP || c[1] === VERB.CHOKE) SFX.grab();\n      else if (c[1] === VERB.TAG) SFX.tag();\n      else if (c[1] === VERB.SYNC) SFX.dart();',
  );
  rep(
    "if (e.t === 'proj' && e.k === 'rifle') { const o = e.b * S; const v = Math.hypot(F[o + O.VX], F[o + O.VZ]) || 1; SCN.fxMuzzle(F[o], 1.35, F[o + 2], F[o + O.VX] / v, F[o + O.VZ] / v, true); SFX.shot(); } }",
    "if (e.t === 'proj' && e.k === 'rifle') { const o = e.b * S; const v = Math.hypot(F[o + O.VX], F[o + O.VZ]) || 1, foe = A.g.w.I[e.b * NI + IO.KD] === 23; SCN.fxMuzzle(F[o], 1.35, F[o + 2], F[o + O.VX] / v, F[o + O.VZ] / v, foe); if (foe) SFX.shot(); else SFX.pfft(); } }",
  );
  // part picker wiring
  rep(
    "  $('menu').onclick = () => showMenu();",
    "  $('menu').onclick = () => showMenu();\n  document.querySelectorAll('#parts button').forEach((b) => { b.onclick = () => { A.part = +b.dataset.p; A.prevKey = ''; A.uiKey = ''; SFX.blip(); }; });",
  );
  rep(
    "  if (v === VERB.HIDE || v === VERB.FREE || v === VERB.BOX) { clearAim(); doCmd(['a', v, 0, 0]); return; }",
    "  if (NOAIM[v]) { clearAim(); doCmd(['a', v, 0, 0]); return; }",
  );
  rep(
    "const VICON = ['➜', '•', '✋', '◎', '◉', '✸', '⇢', '▣', '⛓', '⬚', '⌖'];",
    "const VICON = ['➜', '•', '✋', '◎', '◉', '✸', '⇢', '▣', '⛓', '⬚', '⌖', '✊', '☝', '✖', '?', '◈', '◬', '⇶'];",
  );
  rep(
    "'Tap a target for the rifle. Quiet, and louder with every shot.'];",
    "'Tap a target for the rifle. Quiet, and louder with every shot.', '', '', '', '', 'Tap an enemy Moth can see to tag it. Free, once a turn. Rook calls shots on tagged enemies for no extra point.', '', 'Tap a tagged enemy. Moth darts its head; Rook shoots another tagged enemy he can hit, or the same one.'];",
  );
  rep(
    '  for (const v of [0, 10, 1, 2, 3, 4, 5, 6, 7, 8, 9]) {',
    '  for (const v of [11, 12, 13, 14, 0, 10, 1, 15, 17, 16, 2, 3, 4, 5, 6, 7, 8, 9]) {',
  );
  rep(
    "(v === 2 || v === 1 || v === 3 || (v === 10 && Gm.rifleNoise(s) < 14) ? ' quiet'",
    "(v === 2 || v === 1 || v === 3 || (v >= 11 && v <= 15) || (v === 10 && Gm.rifleNoise(s) < 14) ? ' quiet'",
  );
  rep(
    "(s.peace ? ' &nbsp;<b class=\"peace\">peaceful</b>' : '')",
    "' &nbsp;check-in ' + s.checkIn + (s.codeIns ? ' <b class=\"peace\">code ' + s.codeIns + '</b>' : '') + (s.watch ? ' &nbsp;<b class=\"peace\">overwatch</b>' : '') + (s.peace ? ' &nbsp;<b class=\"peace\">peaceful</b>' : '')",
  );
  rep(
    "  const md = $('mood'); md.textContent = mood[0]; md.className = 'mood ' + mood[1];",
    "  const md = $('mood'); md.textContent = mood[0]; md.className = 'mood ' + mood[1]; A.mood = alertAny ? 3 : search ? 2 : sus ? 1 : 0;",
  );
  // confirm bar and part row
  rep(
    "  const key = (aiming ? 1 : 0) + ':' + A.verb + ':' + s.phase + ':' + (s.res ? 1 : 0) + ':' + s.ap + ':' + (A.replay ? 1 : 0);",
    "  const canPart = aiming && isShot(A.verb) && Gm.aimExtra(g, A.verb, A.aim[0], A.aim[1], 1) >= 0;\n  const key = (aiming ? 1 : 0) + ':' + A.verb + ':' + s.phase + ':' + (s.res ? 1 : 0) + ':' + s.ap + ':' + (A.replay ? 1 : 0) + ':' + (canPart ? 1 + A.part : 0);",
  );
  rep(
    "  if (aiming) $('confirm').textContent = 'CONFIRM ' + Gm.VERBN[A.verb].toUpperCase() + ' · ' + Gm.COST[A.verb] + ' AP';",
    "  if (aiming) $('confirm').textContent = 'CONFIRM ' + Gm.VERBN[A.verb].toUpperCase() + (aimPart() ? ' · ' + Gm.PARTN[aimPart()].toUpperCase() : '') + ' · ' + aimCost() + ' AP';\n  $('parts').style.display = canPart ? 'flex' : 'none';\n  if (canPart) { const ex = Gm.aimExtra(g, A.verb, A.aim[0], A.aim[1], 1); document.querySelectorAll('#parts button').forEach((b) => { const p = +b.dataset.p; b.className = p === A.part ? 'on' : ''; b.disabled = p > 0 && Gm.COST[A.verb] + ex > s.ap; }); $('partcost').textContent = ex ? 'called shot: +1 AP' : 'tagged: no extra'; }",
  );
  rep(
    "  else if (aiming) h = 'Tap the target again to confirm. Drag it to adjust.';",
    "  else if (aiming) h = canPart ? 'Pick a body part, or leave it level. Tap the target again to confirm.' : 'Tap the target again to confirm. Drag it to adjust.';",
  );
  // brief
  rep(
    "    '<p><b>Look.</b> Drag the ground to pan.",
    "    '<p><b>Guards.</b> They speak when they notice, search, give up or find a body. Dotted lines are their patrol routes. Every 4 turns the posts check in by radio (the count is at the top): a guard that is stunned, down or held does not answer, and one guard is sent to look.</p>' +\n    '<p><b>From behind.</b> The blue wedge at a guard\\'s back turns green when Moth is in it. From there a shove is silent, and a hit guard does not know where the shot came from. <b>Grab</b> (1 point, within 1.6 m) holds a guard for 2 turns while Moth stays close. <b>Hold up</b> (1 point, within 5 m, calm guards) puts its hands up for 3 turns. A held guard can be <b>choked</b> out (2 points, silent, 6 turns) or <b>questioned</b> (1 point, once): a check-in code, its kit, or the stand-down word, in turn. When a hold ends the guard shouts.</p>' +\n    '<p><b>Called shots.</b> With a dart, heavy shot or rifle aimed at an enemy, pick Head, Body, Arm or Leg for 1 more point. A dart in the head stuns, in the arm it drops the rifle, in the leg it slows. A rifle round in the head kills and tears limbs.</p>' +\n    '<p><b>Teamwork.</b> Moth\\'s <b>Tag</b> is free once a turn; tagged enemies show a mark, and Rook calls shots on them for no extra point. Rook\\'s <b>Overwatch</b> (2 points) fires once after the enemy moves, at the nearest tagged or alerted enemy he can hit. <b>Sync</b> (2 points from each, a dart and a round): Moth darts a tagged enemy\\'s head while Rook shoots another.</p>' +\n    '<p><b>Look.</b> Drag the ground to pan.",
  );
  rep(
    "<button class=\"opt\" id=\"ms\">Sound: ' + (AU.on ? 'on' : 'off') + '</button>' +",
    "<button class=\"opt\" id=\"ms\">Sound: ' + (AU.on ? 'on' : 'off') + '</button><button class=\"opt\" id=\"mm\">Music: ' + (AU.music ? 'on' : 'off') + '</button>' +",
  );
  rep(
    "  m.querySelector('#ms').onclick = () => { AU.on = !AU.on; hideModal(); };",
    "  m.querySelector('#ms').onclick = () => { AU.on = !AU.on; hideModal(); };\n  m.querySelector('#mm').onclick = () => { AU.music = !AU.music; hideModal(); };",
  );
  // frame: hit freeze and impact sounds
  rep(
    '    A.acc += dt * rate;\n',
    '    if (A.freeze > 0) { A.freeze -= dt; rate = 0; } // a hard hit holds the picture for a moment\n    A.acc += dt * rate;\n',
  );
  rep(
    'Gm.tick(g); A.acc -= C.DT; n++; fxScan(g, nb, nf); }',
    'Gm.tick(g); A.acc -= C.DT; n++; fxScan(g, nb, nf); if (A.freeze > 0) { A.acc = 0; break; } }',
  );
  rep(
    "    const key = A.verb + ':' + A.aim[0] + ':' + A.aim[1];",
    "    const key = A.verb + ':' + A.aim[0] + ':' + A.aim[1] + ':' + aimPart();",
  );
  rep(
    'A.prev = Gm.preview(g, A.verb, A.aim[0], A.aim[1]); A.prevMs',
    'A.prev = Gm.preview(g, A.verb, A.aim[0], A.aim[1], aimPart()); A.prevMs',
  );
  rep(
    '  let al = 0, su = 0, hp = 0; for (const e of s.ents) { if (e.st === ST.ALERT) al++; if (e.st === ST.SUSP) su++; }',
    `  // impacts: a thud for the hardest contact of the step, and a kick of the camera for the big ones
  { const w = g.w, EV = w.EV; let mx = 0, ex = 0, ez = 0; for (let k = 0; k < w.nev; k++) { const imp = EV[k * 6 + 2]; if (imp > mx) { const ka = I[EV[k * 6] * NI + IO.KD], kb = I[EV[k * 6 + 1] * NI + IO.KD]; if ((ka === 1 || kb === 1) && imp < 25) continue; mx = imp; ex = EV[k * 6 + 3]; ez = EV[k * 6 + 5]; } }
    const now = performance.now(); if (mx > 3 && now - A.lastThud > 70 && !A.ff) { A.lastThud = now; SFX.thud(mx); if (mx > 30) { const p = opPos(), dx = ex - p[0], dz = ez - p[1], l = Math.hypot(dx, dz) || 1, kk = Math.min(0.35, mx * 0.003); A.kx += dx / l * kk; A.kz += dz / l * kk; } } }
  // an enemy put out of the fight: the picture holds for a beat
  { let out = 0; for (const e of s.ents) if ((e.t === 'guard' || e.t === 'heavy' || e.t === 'dead') && (e.st === ST.STUN || e.st === ST.DOWN)) out++;
    if (A.nOut >= 0 && out > A.nOut && !A.ff && !A.replay) { A.freeze = 0.09; SFX.down(); A.shake = Math.max(A.shake || 0, 0.12); } A.nOut = out; }
  let al = 0, su = 0, hp = 0; for (const e of s.ents) { if (e.st === ST.ALERT) al++; if (e.st === ST.SUSP) su++; }`,
  );
  rep(
    'A.shake = 0.35; A.hurt = 1; const p = opPos();',
    'A.shake = 0.35; A.hurt = 1; A.freeze = 0.12; const p = opPos();',
  );
  // camera kick in draw
  rep(
    '  SCN.fill(r, A.sc, g, A.prevF, alpha, t, cam,',
    '  { const kd = Math.exp(-dt * 12); A.kx *= kd; A.kz *= kd; shx += A.kx; shz += A.kz; cam.tx += A.kx; cam.tz += A.kz; }\n  SCN.fill(r, A.sc, g, A.prevF, alpha, t, cam,',
  );
  // patrol routes and rear wedges, before the cones
  rep(
    '  // sight cones (ray cast against the world)\n  const out = [0, 0];',
    `  // patrol routes: the whole loop of every guard that walks one
  for (const e of s.ents) {
    if ((e.t !== 'guard' && e.t !== 'heavy') || !e.route || !Gm.canAct(e) || e.st !== ST.CALM) continue;
    let R = A.routes[e.id]; if (!R) { R = A.routes[e.id] = []; for (let k = 0; k < e.route.length; k++) { const a = e.route[k], b = e.route[(k + 1) % e.route.length], pth = Gm.bfs(g.M, Gm.cellOf(a[0], a[1]), Gm.cellOf(b[0], b[1])); if (pth) for (const c of pth) R.push((c % Gm.MAPW) - Gm.MAPW / 2 + 0.5, Math.floor(c / Gm.MAPW) - Gm.MAPH / 2 + 0.5); } }
    for (let i = 2; i < R.length; i += 2) if ((i >> 1) % 2 === 0) ov.wline([R[i - 2], Y + 0.002, R[i - 1]], [R[i], Y + 0.002, R[i + 1]], px(1.5), [1, 0.92, 0.6, 0.32]);
    for (const wp of e.route) ov.ring(wp[0], wp[1], 0.22, Y + 0.002, [1, 0.92, 0.6, 0.4], 10, px(1.5));
  }
  // the blind wedge at each guard's back, near Moth: green when Moth stands in it
  if (Gm.alive(o) && o.cls !== 'sniper' && o.hidden < 0) { const p = opPos(), half = Math.acos(-Gm.CLOSE.behind);
    for (const e of s.ents) { if ((e.t !== 'guard' && e.t !== 'heavy') || !Gm.canAct(e)) continue; const ex = F[e.b * S], ez = F[e.b * S + 2]; if ((ex - p[0]) ** 2 + (ez - p[1]) ** 2 > 81) continue;
      const f = Gm.fwdOf(w, e.b), base = Math.atan2(-f[0], -f[2]), inIt = Gm.behind(g, e, p[0], p[1]), c = inIt ? [0.4, 1, 0.55, 0.3] : [0.35, 0.75, 1, 0.16], N = 10; let pr = null;
      for (let i = 0; i <= N; i++) { const a = base - half + 2 * half * i / N, q = [ex + Math.sin(a) * 1.7, Y + 0.004, ez + Math.cos(a) * 1.7]; if (pr) { ov.tri([ex, Y + 0.004, ez], pr, q, c); ov.wline(pr, q, px(1.5), [c[0], c[1], c[2], 0.8]); } pr = q; } } }
  // sight cones (ray cast against the world)
  const out = [0, 0];`,
  );
  // aim tag cost
  rep('    const c = Gm.COST[A.verb], left = s.ap - c;', '    const c = aimCost(), left = s.ap - c;');
  rep('extra = nz; if (A.prev.over', "extra = nz; if (A.verb === VERB.TAG) extra = 'marks it'; if (A.prev.over");
  rep(
    "    tag.innerHTML = Gm.VERBN[A.verb] + ' · ' + '◆'.repeat(c)",
    "    if (!A.prev && (A.verb === VERB.TAG || A.verb === VERB.SYNC)) extra = A.verb === VERB.TAG ? 'no enemy in sight here' : 'no tagged enemy here';\n    tag.innerHTML = Gm.VERBN[A.verb] + (aimPart() ? ' · ' + Gm.PARTN[aimPart()] : '') + ' · ' + '◆'.repeat(c)",
  );
  // labels: held, tag, speech
  rep(
    "e.st === ST.STUN ? 'z' + e.stun : ''; if (tx) put(x, y + 1.4, z, tx, 'st' + e.st); }",
    "e.st === ST.STUN ? 'z' + e.stun : e.st === ST.HELD ? (e.hk === 'grab' ? 'HELD ' : 'HANDS UP ') + e.held : ''; if (tx) put(x, y + 1.4, z, tx, 'st' + e.st); }\n    if (e.tag && Gm.alive(e)) put(x, y + 1.95, z, '◈', 'tag');",
  );
  rep(
    "  for (let i = k; i < A.labels.length; i++) A.labels[i].style.display = 'none';",
    `  // speech: new lines from the guards, shown above the speaker for a few seconds
  const now = performance.now();
  if (s.barkN < A.barkSeen) A.barkSeen = 0;
  for (const b of s.barks) if (b[0] > A.barkSeen) { A.barkSeen = b[0]; A.bubbles = A.bubbles.filter((q) => q.id !== b[1]); A.bubbles.push({ id: b[1], txt: b[2], t: now }); if (!A.ff && !A.replay) SFX.bark(); }
  A.bubbles = A.bubbles.filter((q) => now - q.t < 2600 + q.txt.length * 45);
  for (const q of A.bubbles) { const e = s.ents[q.id]; if (!e || !(g.w.I[e.b * NI + IO.FL] & FL.F_ACTIVE)) continue; put(F[e.b * S], F[e.b * S + 1] + 2.45, F[e.b * S + 2], q.txt, 'say'); }
  for (let i = k; i < A.labels.length; i++) A.labels[i].style.display = 'none';`,
  );
  rep(
    "if (Gm.canAct(e)) dot(e.b, e.st === ST.ALERT ? '#ff3b2f' : e.st === ST.CALM ? '#ffc552' : '#ff8a3a', e.t === 'heavy' ? 5.5 : 4.5); else dot(e.b, '#667', 3.5); }",
    "if (Gm.canAct(e)) dot(e.b, e.st === ST.ALERT ? '#ff3b2f' : e.st === ST.CALM ? '#ffc552' : '#ff8a3a', e.t === 'heavy' ? 5.5 : 4.5); else dot(e.b, e.st === ST.HELD ? '#7be08a' : '#667', 3.5);\n      if (e.tag && Gm.alive(e)) { c.strokeStyle = '#5fe0f5'; c.lineWidth = 2; c.strokeRect(X(F[e.b * S]) - 7, Z(F[e.b * S + 2]) - 7, 14, 14); } }",
  );
  rep('G.app = { boot, A, doCmd,', 'G.app = { AU, boot, A, doCmd,');
});
patch('shell.html', (rep) => {
  rep(
    '#modal{position:fixed;',
    '.lb.st12{color:#7be08a;font-size:10px;width:90px;margin-left:-45px;letter-spacing:.06em}.lb.tag{color:#5fe0f5;font-size:15px}\n.lb.say{width:150px;margin:-14px 0 0 -75px;font-size:11.5px;font-weight:700;line-height:1.2;color:#101820;background:#f2f5f8;border-radius:9px;padding:3px 6px;text-shadow:none;box-shadow:0 2px 6px rgba(0,0,0,.5)}\n#parts{display:none;gap:4px;align-items:center}#parts button{flex:1;height:38px;border-radius:9px;border:1px solid var(--line);background:rgba(20,30,42,.92);color:var(--ink);font-size:12px;font-weight:700}#parts button.on{border-color:var(--warn);color:var(--warn);background:#3a2a08}#parts button:disabled{opacity:.35}#partcost{font-style:normal;font-size:10px;color:var(--warn);width:74px;text-align:center;line-height:1.15}\n#modal{position:fixed;',
  );
  rep(
    '<div id="verbs"></div><div id="act">',
    '<div id="verbs"></div><div id="parts"><button data-p="0">Level</button><button data-p="1">Head</button><button data-p="2">Body</button><button data-p="3">Arm</button><button data-p="4">Leg</button><i id="partcost"></i></div><div id="act">',
  );
});
