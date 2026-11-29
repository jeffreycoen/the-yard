// app.js, part: chained actions planned ahead (THEN / GO). The parts are joined in the order src/sources.json lists and share one scope.

// ---------------- aiming ----------------
function opBody() {
  const g = A.g,
    o = Gm.op(g);
  return o.hidden >= 0 ? g.s.ents[o.hidden].b : o.b;
}
function opPos() {
  const b = opBody(),
    F = A.g.w.F;
  return [F[b * S], F[b * S + 2]];
}
function PG() {
  return A.vg || A.g;
} // the game the next aim is planned on: the copy at the end of the chain, or the real one
function aimPos() {
  const g = PG(),
    o = Gm.op(g),
    b = o.hidden >= 0 ? g.s.ents[o.hidden].b : o.b;
  return [g.w.F[b * S], g.w.F[b * S + 2]];
}
function opScreen() {
  const p = aimPos();
  return A.cam.project(p[0], 0.9, p[1]);
}
// ---------------- chain: several actions planned one after another, then run in one go ----------------
function chainClear() {
  if (A.chain && A.chain.length) A.uiKey = '';
  A.chain = [];
  A.vg = null;
}
function chainStep(c, verb, pv) {
  // run one step on the copy and note where it ends
  if (!A.vg) A.vg = Gm.forkGame(A.g);
  const v = A.vg,
    ap0 = v.s.ap,
    sel0 = v.s.sel,
    from = aimPos();
  if (!Gm.cmdSync(v, c)) return false;
  const o = v.s.ents[v.s.ops[sel0]],
    b = o.hidden >= 0 ? v.s.ents[o.hidden].b : o.b,
    end = [v.w.F[b * S], v.w.F[b * S + 2]];
  let nz = 0;
  if (pv) for (const n of pv.noise) if (n[2] > nz) nz = n[2];
  A.chain.push({
    c,
    verb,
    cost: v.s.sel === sel0 ? ap0 - v.s.ap : ap0,
    from,
    end,
    path: pv ? Array.from(pv.path) : [],
    noise: nz,
    dead: !Gm.alive(o),
    cov: Gm.alive(o) && o.hidden < 0 ? Gm.coverWorst(Gm.coverAt(v, end[0], end[1], o.stance | 0, o.b)) : -2,
  });
  return true;
}
function chainAdd() {
  // put the aimed action in the chain; the next aim starts where it ends
  if (!A.aim || !canAim()) return false;
  const p = aimPart();
  if (aimCost() > PG().s.ap) {
    showRadio('HALDEN', 'Not enough points left for that step.');
    return false;
  }
  const c = p ? ['a', A.verb, A.aim[0], A.aim[1], p] : ['a', A.verb, A.aim[0], A.aim[1]],
    pv = Gm.preview(PG(), A.verb, A.aim[0], A.aim[1], p);
  const ok = chainStep(c, A.verb, pv);
  if (!ok) chainRebuild();
  clearAim();
  A.uiKey = '';
  SFX.blip();
  return ok;
}
function chainRebuild() {
  const old = A.chain || [];
  A.chain = [];
  A.vg = null;
  for (const st of old) {
    const pv = Gm.preview(PG(), st.verb, st.c[2], st.c[3], st.c[4] || 0);
    if (!chainStep(st.c, st.verb, pv)) break;
  }
  A.uiKey = '';
}
function chainUndo() {
  if (A.aim) {
    clearAim();
    return;
  }
  if (A.chain.length) {
    A.chain.pop();
    chainRebuild();
  }
}
function chainFull() {
  const v = A.vg;
  return !!v && (v.s.sel !== A.g.s.sel || v.s.over || v.s.pick || v.s.phase !== 'player' || v.s.ap <= 0);
}
function chainCost() {
  let n = 0;
  for (const st of A.chain) n += st.cost;
  return n;
}
function alarmCount(g) {
  let n = 0;
  for (const e of g.s.ents) {
    if (
      (Gm.isG(e) && (e.st === ST.SUSP || e.st === ST.SEARCH || e.st === ST.ALERT)) ||
      (e.t === 'dead' && e.st === ST.HUNT)
    )
      n++;
  }
  return n;
}
function hpSum(g) {
  let n = 0;
  for (const c of Gm.opsOf(g)) n += Math.max(0, c.hp | 0);
  return n;
}
function chainGo() {
  // run every planned step in order. It stops by itself when an enemy notices or a character is hit
  if (A.aim && A.sticky && canAim() && !chainAdd()) return false;
  if (!A.chain.length) return false;
  const cmds = A.chain.map((st) => st.c);
  chainClear();
  clearAim();
  A.run = { cmds, alarm: alarmCount(A.g), hp: hpSum(A.g), n: cmds.length };
  return true;
}
function chainTick() {
  const R = A.run,
    g = A.g,
    s = g.s;
  if (!R || s.res) return;
  const done = R.n - R.cmds.length;
  let why = '';
  if (s.over || s.pick || s.phase !== 'player') why = 'x';
  else if (done && alarmCount(g) > R.alarm) why = 'An enemy noticed.';
  else if (done && hpSum(g) < R.hp) why = 'Someone is hit.';
  if (!why && R.cmds.length) {
    A.inRun = true;
    const ok = doCmd(R.cmds.shift());
    A.inRun = false;
    if (!ok) why = 'A step was refused.';
    else if (R.cmds.length) return;
  }
  if (why && why !== 'x' && R.cmds.length + (why === 'A step was refused.' ? 1 : 0) > 0)
    showRadio('HALDEN', 'Chain stopped after ' + done + ' of ' + R.n + '. ' + why);
  A.run = null;
  A.uiKey = '';
}
