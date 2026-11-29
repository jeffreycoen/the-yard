// game.js, part: the player's characters: copying, choosing and who can act. The parts are joined in the order src/sources.json lists and share one scope.
function cloneState(s) {
  // the machine's state holds two helper functions; they come off for the copy and go back on
  const mw = s.mw,
    zw = s.zw;
  if (mw) Mx.strip(mw);
  if (zw) Mx.strip(zw);
  const c = structuredClone(s);
  if (mw) {
    Mx.bindField(mw);
    Mx.bindField(c.mw);
  }
  if (zw) {
    Mx.bindField(zw);
    Mx.bindField(c.zw);
  }
  return c;
}
function spawnHauler(g, x, z) {
  const s = g.s,
    w = g.w;
  const grp = 800;
  const b = w.addBox(x, 0.75, z, 1.1, 0.7, 1.5, 3000, {
    kind: K.HAULER,
    lockTilt: true,
    friction: 0.9,
    restitution: 0,
    group: grp,
    angDamp: 4,
  });
  const e = { t: 'hauler', b, st: ST.CALM, parts: [b], plates: [], plan: null, wi: 0, id: s.ents.length, grp };
  s.ents.push(e);
  w.I[b * NI + IO.OW] = e.id;
  const plate = (lx, ly, lz, hx, hy, hz) => {
    const p = w.addBox(x + lx, 0.75 + ly, z + lz, hx, hy, hz, 80, { kind: K.HPLATE, group: grp, friction: 0.6 });
    w.weld(b, p, 90000);
    w.I[p * NI + IO.OW] = e.id;
    e.plates.push(p);
    e.parts.push(p);
  };
  plate(0, 0.1, 1.6, 1.0, 0.55, 0.08);
  plate(0, 0.1, -1.6, 1.0, 0.55, 0.08);
  plate(1.2, 0.1, 0, 0.08, 0.55, 1.3);
  plate(-1.2, 0.1, 0, 0.08, 0.55, 1.3);
  return e;
}
// two playable characters. op(g) is the selected one; the action points and the free stance change shown in s.ap and
// s.stanceFree are the selected character's, and each character's own are kept in s.aps and s.sfree.
let OPX = null;
const op = (g) => OPX || g.s.ents[g.s.opIdx];
const opsOf = (g) => g.s.ops.map((i) => g.s.ents[i]);
function selectOp(g, i) {
  const s = g.s;
  if (i === s.sel) return;
  s.aps[s.sel] = s.ap;
  s.sfree[s.sel] = s.stanceFree;
  s.sel = i;
  s.opIdx = s.ops[i];
  s.ap = s.aps[i];
  s.stanceFree = s.sfree[i];
}
function applySelect(g, i) {
  const s = g.s;
  if (
    s.over ||
    s.pick ||
    s.phase !== 'player' ||
    s.res ||
    i === s.sel ||
    !(i >= 0 && i < s.ops.length) ||
    !alive(s.ents[s.ops[i]])
  )
    return false;
  selectOp(g, i);
  return true;
}
function wearer(g, id) {
  for (const o of opsOf(g)) if (o.hidden === id) return o;
  return null;
}
// peaceful mode: enemies still patrol and notice, and never attack a playable character. It can only be switched before the first action.
function canMode(g) {
  const s = g.s;
  return !(s.over || s.res || s.turn !== 1 || s.log.some((c) => c[0] !== 'm' && c[0] !== 'c'));
}
function applyMode(g, on) {
  if (!canMode(g)) return false;
  g.s.peace = on ? 1 : 0;
  planEnemies(g);
  return true;
}
function alive(e) {
  return e.st !== ST.DOWN && e.st !== ST.GONE;
}
function canAct(e) {
  return alive(e) && e.st !== ST.STUN && e.st !== ST.DORMANT && e.st !== ST.BOUND && e.st !== ST.HELD;
}
