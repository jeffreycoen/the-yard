// game.js, part: the command log, replays, hashes, previews, and what game.js offers the page. The parts are joined in the order src/sources.json lists and share one scope.
const QUICK = { steps: 30 }, // half a second: my number
  QUICKV = { [VERB.SEARCH]: 1, [VERB.MED]: 1, [VERB.BAND]: 1 };
function cmd(g, c) {
  // apply one logged command; start resolution (caller runs ticks)
  const s = g.s;
  if (s.arrive && c[0] !== 'w' && c[0] !== 'l' && c[0] !== 'm') return false; // (version 128) driving in: nothing he does counts until the jeep has stopped (jeep.js)
  if (c[0] === 'N') {
    // (version 160) NEXT: the thing the next command is to act on, picked by the player among what is in reach; it holds for that one command only
    const e = s.ents[c[1] | 0];
    if (!s.yard || !e) return false;
    s.useT = e.id;
    s.log.push(c);
    return true;
  }
  const pick = s.useT;
  try {
    return cmdRun(g, c);
  } finally {
    if (pick != null) s.useT = null;
  }
}
function cmdRun(g, c) {
  const s = g.s;
  if (c[0] !== 'T' && c[0] !== 'P' && c[0] !== 'k' && c[0] !== 'x') s.open = null; // anything else Rook does closes the container he had open
  if (c[0] === 'a') {
    const ap0 = s.ap;
    if (!applyAction(g, c[1], c[2], c[3], c[4])) return false;
    if (s.live) {
      s.paused = null;
      if (s.yard && s.live === 2 && s.res && QUICKV[c[1]]) {
        // (version 87) searching, bandaging and taking medicine last QUICK.steps of time and end on time, like a slice of running time. They used to
        // run until every body in the yard lay still, which with bodies settling or a bag he had nudged was anything up to 15 s before the screen came up
        s.res.slice = QUICK.steps;
        liveGo(g, 1, QUICK.steps);
      } else liveGo(g, Math.max(1, ap0 - s.ap));
    }
  } else if (c[0] === 'T') {
    if (!applyTake(g, c[1])) return false;
  } else if (c[0] === 'P') {
    if (!applyPut(g, c[1])) return false;
  } else if (c[0] === 'C') {
  } else if (c[0] === 'K') {
    if (!applyCraft(g, c[1])) return false;
  } else if (c[0] === 'B') {
    if (!applyRead(g, c[1])) return false;
  } else if (c[0] === 'D') {
    if (!applyStudy(g)) return false;
  } else if (c[0] === 'R') {
    if (!applyTrap(g, c[1])) return false;
  } else if (c[0] === 'H') {
    if (!applySpray(g)) return false;
  } else if (c[0] === 'V') {
    if (!applyShove(g)) return false;
  } else if (c[0] === 'b') {
    if (!applyBell(g)) return false; // (version 185) ring the barn's bell (places.js)
  } else if (c[0] === 'E') {
    if (!applyCharge(g)) return false;
  } else if (c[0] === 'U') {
    if (!applyTrapLift(g)) return false;
  } else if (c[0] === 'X') {
    if (!applyRigCut(g)) return false;
  } else if (c[0] === 'A') {
    if (!applyArrive(g)) return false;
  } else if (c[0] === 'J') {
    if (!applyJeepSeat(g)) return false;
  } else if (c[0] === 'G') {
    if (!applyJeepFill(g)) return false;
  } else if (c[0] === 'Y') {
    if (!applyHide(g, c[1])) return false;
  } else if (c[0] === 'Z') {
    if (!(c[2] ? applyBoxEq(g, c[1]) : applyBox(g, c[1]))) return false; // (version 132) ['Z', id]: pick up; ['Z', id, 1]: equip or unequip
  } else if (c[0] === 'l') {
    if (!applyLive(g, c[1])) return false;
  } else if (c[0] === 'w') {
    if (c[14]) s.held = c[14] - 1; /* (version 84) the ready slot he now holds, sent when the player changes weapon */
    s.paused = null;
    if (!applyWait(g, c[1], c[2], c[3], c[4], c[5], c[6], c[7], c[8], c[9], c[10], c[11], c[12], c[13])) return false;
  } else if (c[0] === 'e') {
    if (!endTurn(g)) return false;
  } else if (c[0] === 'p') {
    if (!applyPick(g, c[1])) return false;
  } else if (c[0] === 's') {
    if (!applyStance(g, c[1])) return false;
  } else if (c[0] === 'c') {
    if (!applySelect(g, c[1])) return false;
  } else if (c[0] === 'm') {
    if (!applyMode(g, c[1])) return false;
  } else if (c[0] === 'k') {
    if (!applyKitSwap(g, c[1], c[2])) return false;
  } else if (c[0] === 'x') {
    if (!applyKitDrop(g, c[1], c[2])) return false;
  } else return false;
  s.log.push(c);
  return true;
}
function runToRest(g) {
  let n = 0;
  while (g.s.res && n < 20000) {
    tick(g);
    n++;
  }
  return n;
}
function cmdSync(g, c) {
  const ok = cmd(g, c);
  if (ok) runToRest(g);
  return ok;
}
function hashGame(g) {
  let h = g.w.hash();
  const str = JSON.stringify([
    g.s.loot,
    g.s.ents.map((e) => [
      e.t,
      e.st,
      e.sus | 0,
      e.stun | 0,
      e.sick,
      e.plan ? [e.plan.ty, e.plan.vx, e.plan.vz, e.plan.dx, e.plan.dz] : 0,
      e.lk,
      e.inv,
      e.hidden,
      e.hp,
      e.stance,
      e.limp,
      e.noGun,
      e.tag | 0,
      e.held | 0,
      e.asked | 0,
      e.miss | 0,
      e.crawl | 0,
      e.bleed | 0,
      e.bolts | 0,
      e.kit ? [e.kit.gun, e.kit.rounds | 0, e.kit.melee] : 0,
    ]),
    g.s.kit,
    g.s.roll,
    g.s.fires,
    g.s.checkIn,
    g.s.codeIns,
    g.s.watch,
    g.s.talks,
    g.s.barkN,
    g.s.turn,
    g.s.ap,
    g.s.alerts,
    g.s.kills,
    g.s.objectives,
    g.s.ammo,
    g.s.up,
    g.s.noise,
    g.s.exposure,
    g.s.reinf,
    g.s.sel,
    g.s.aps,
    g.s.wear,
    g.s.peace,
    g.s.zw ? [zOf(g).state.mode, zOf(g).joints.map((j) => Math.round(j.jHealth * 1e6))] : 0,
    g.s.mw
      ? [
          mechOf(g).state.mode,
          mechOf(g).joints.map((j) => [j.torn ? 1 : 0, Math.round(j.jHealth * 1e6)]),
          mechEnt(g).park,
          mechEnt(g).act ? mechEnt(g).act.t : -1,
        ]
      : 0,
  ]);
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619) >>> 0;
  return h >>> 0;
}
function replay(seed, log, opts) {
  const g = newGame(seed, opts);
  for (const c of log) {
    if (!cmd(g, c)) return { g, ok: false };
    runToRest(g);
  }
  return { g, ok: true };
}
function cloneGame(g) {
  const c = { w: getPW(g), M: g.M, s: cloneState(g.s), pw: null };
  c.pw = new World(g.w.cap, g.w.jcap);
  return c;
}
// clone that reuses scratch worlds (for previews): world copy plus game state copy
let FORK = null;
function forkGame(g) {
  // an independent copy of the whole game, for planning a chain of actions ahead. Only one fork is alive at a time
  if (!FORK || FORK.cap !== g.w.cap)
    FORK = { w: new World(g.w.cap, g.w.jcap), pw: new World(g.w.cap, g.w.jcap), cap: g.w.cap };
  FORK.w.copyFrom(g.w);
  return { w: FORK.w, M: g.M, s: cloneState(g.s), pw: FORK.pw };
}
let PREV = null;
function previewClone(g) {
  if (!PREV || PREV.cap !== g.w.cap)
    PREV = { w: new World(g.w.cap, g.w.jcap), pw: new World(g.w.cap, g.w.jcap), cap: g.w.cap };
  PREV.w.copyFrom(g.w);
  const lg = g.s.log;
  g.s.log =
    []; /* (version 84) the record of inputs is not copied: the look-ahead never reads it, and it grows all game long */
  let cs;
  try {
    cs = cloneState(g.s);
  } finally {
    g.s.log = lg;
  }
  return { w: PREV.w, M: g.M, s: cs, pw: PREV.pw };
}
// preview: run the action on a copy; record the actor path up to the first impact(s), noise, sight, end poses
function preview(g, verb, qx, qz, part) {
  const c = previewClone(g);
  c.s.sure = 1;
  if (c.s.zw) {
    c.s.still = 1;
    for (const z of zEnts(c)) z.park = 1;
  } // the zombie holds still in a preview: the preview shows what Rook's action does, and moving it there costs a phone most of a second // the preview shows the shot going exactly where it is pointed; the chance is shown beside it
  const before = new Float64Array(g.w.n * 3);
  for (let b = 0; b < g.w.n; b++) {
    before[b * 3] = g.w.F[b * S];
    before[b * 3 + 1] = g.w.F[b * S + 1];
    before[b * 3 + 2] = g.w.F[b * S + 2];
  }
  const susBefore = c.s.ents.map((e) => [e.st, e.sus]);
  if (!cmd(c, part ? ['a', verb, qx, qz, part] : ['a', verb, qx, qz])) return null;
  const actor = c.s.res.actor;
  const path = [];
  const impactsAllowed = 1 + (g.s.up.preview | 0);
  let impacts = 0,
    lastHit = -2,
    pathDone = false;
  const hitPts = [];
  let n = 0,
    nz = c.s.noise.slice(); // the noise of the action itself, kept even when the action ends the turn
  const nMax =
    verb === VERB.GREN
      ? 120
      : 20000; /* a thrown grenade is previewed to where it comes to rest, not through its blast: three hundred fragments run four times a second slowed the game to a crawl while one was in hand (version 65 fix) */
  const quick =
    g.s.yard &&
    g.s.live === 2 &&
    (verb === VERB.DART || verb === VERB.HEAVY || verb === VERB.RIFLE || verb === VERB.W1 || verb === VERB.W2 || verb === VERB.W3);
  let doneAt =
    -1; /* (version 80) in the yard a shot's preview stops a few steps after its round has done its work, not at the end of the whole action (162 steps for a rifle shot, 10 to 50 ms four times a second) */
  while (c.s.res && n < nMax) {
    if (quick && pathDone && (doneAt < 0 ? (doneAt = n) : n - doneAt >= 4)) break;
    const r = c.s.res;
    const pre = r.firstHit;
    tick(c);
    n++;
    if (r.kind === 'player' && c.s.noise.length >= nz.length && c.s.phase === 'player') nz = c.s.noise.slice();
    if (!pathDone && actor >= 0) {
      const o = actor * S;
      const F = c.w.F;
      path.push(F[o], F[o + 1], F[o + 2]);
      const h = c.w.I[actor * NI + IO.HIT];
      const kd = h >= 0 ? c.w.I[h * NI + IO.KD] : 0;
      if (h >= 0 && !isGnd(kd) && h !== lastHit) {
        impacts++;
        lastHit = h;
        hitPts.push(F[o], F[o + 1], F[o + 2]);
        if (impacts >= impactsAllowed) pathDone = true;
      }
      if (c.w.I[actor * NI + IO.FL] & FL.F_SLEEP || !(c.w.I[actor * NI + IO.FL] & FL.F_ACTIVE)) pathDone = true;
      if (path.length > 3 * 400) pathDone = true;
    }
  }
  // ghosts: bodies that moved
  const ghosts = [];
  for (let b = 0; b < g.w.n; b++) {
    const fl = c.w.I[b * NI + IO.FL];
    if (fl & FL.F_STATIC) continue;
    const dx = c.w.F[b * S] - before[b * 3],
      dy = c.w.F[b * S + 1] - before[b * 3 + 1],
      dz = c.w.F[b * S + 2] - before[b * 3 + 2];
    if (c.w.I[b * NI + IO.KD] === K.GUN) continue; // his rifle moves with him; no ghost of it
    if (dx * dx + dy * dy + dz * dz > 0.0025 || !(fl & FL.F_ACTIVE) !== !(g.w.I[b * NI + IO.FL] & FL.F_ACTIVE))
      ghosts.push(b);
  }
  const sight = c.s.ents
    .map((e, i) =>
      i < susBefore.length && (e.st !== susBefore[i][0] || (e.sus | 0) > (susBefore[i][1] | 0))
        ? [i, e.st, e.sus | 0]
        : null,
    )
    .filter(Boolean);
  return {
    path,
    hitPts,
    noise: nz,
    ghosts,
    gw: c.w,
    sight,
    hash: hashGame(c),
    steps: n,
    over: c.s.over,
    fx: (c.s.fx || []).slice(),
    ents: c.s.ents,
  };
}

G.game = {
  townRoll,
  SEC,
  secView,
  secOff,
  secEnter,
  secStep,
  townCan,
  townCost,
  townBlock,
  townBuilt,
  townMission,
  townMissions,
  carryTake,
  homeShelves,
  TOWN,
  PLACEW,
  HIDEK,
  hideEnts,
  hideNear,
  hideAt,
  hideUse,
  boxUse,
  boxLeft,
  boxLeftWords,
  zSeesHim,
  zSeesBox,
  hideBuild,
  hideDoor,
  hideOpen,
  hideSpot,
  mechSync,
  YGEN,
  MATN,
  BOOKN,
  BOOK,
  BOOKV,
  TRAP,
  TRAPV,
  RCP,
  RCPV,
  PLACE,
  LIFEN,
  placeName,
  craftLacks,
  craftSecs,
  trapLacks,
  trapSpot,
  wireEnds,
  trapNear,
  FIREB,
  TREAD,
  useInfo,
  healInfo,
  usables,
  lifeInfo,
  SPRAY,
  studyT,
  benchNear,
  jeepTrunk,
  useAll,
  ARRIVE,
  hasBlade,
  scavChance,
  _trapSet: trapSet,
  MORTAR,
  WALLM,
  SHED,
  CHARGE,
  wallOf,
  wallAt,
  SHOVE,
  wallNear,
  wallStanding,
  wallBricks,
  wallUp,
  _explode: explode,
  _grenBlast: grenBlast,
  RIGC,
  rigRope,
  rigNear,
  rigList,
  _rigLoose: rigLoose,
  JEEP,
  jeepOf,
  MISSIONS,
  MISSION_ORDER,
  missionOf,
  jeepNeed,
  PLACEN,
  jeepUse,
  jeepSeatNow,
  jeepRel,
  jeepSpeed,
  wallBeds,
  ZDIE,
  zAlert,
  zwFK,
  zwOff,
  zwCrawl,
  ZIN,
  ZSEE,
  zinArrive,
  zinPockets,
  zwLegStr,
  VEH,
  vehWorld,
  vehLocal,
  ZW,
  ZG,
  _st: stepToward,
  _bfs: bfs,
  zEnts,
  zNear,
  OPS,
  opScratch,
  ZL,
  ZB,
  OPB,
  ZCW,
  opBody,
  opWound,
  opInfect,
  opPart,
  GREN,
  grenBlast,
  gunProf,
  GUNP,
  heldGun,
  blastKPa,
  BW,
  sightRay,
  ZC,
  zCrawl,
  zCrawlEnd,
  zJ,
  OSEE,
  sightFwd,
  hideEye,
  seesPt,
  seesZ,
  eyeOf,
  zCr,
  zRound,
  buildGun,
  GUNB,
  gunMuzzle,
  gunOk,
  gunOnLine,
  qinvB,
  ZBODY,
  zWork,
  zHealthM,
  zRiseNow,
  windAt,
  scentAt,
  zSight,
  hillY,
  SCENT,
  zLine,
  FOCUS,
  boxItems,
  itemName,
  carried,
  openBox,
  LIVE,
  liveDist,
  BLOW,
  zBlow,
  GLASS,
  glazed,
  LIFT,
  liftT,
  liftChance,
  covering,
  SKW,
  TOOL,
  PRY,
  pryT,
  pryChance,
  shut,
  STANCE,
  STANCEN,
  STN_SEE,
  STN_DASH,
  canStance,
  stanceCost,
  K,
  ST,
  STN,
  VERB,
  VERBN,
  COST,
  AP_MAX,
  UPG,
  T,
  MAPW,
  MAPH,
  newGame,
  cmd,
  cmdSync,
  tick,
  runToRest,
  hashGame,
  snapTake,
  snapRestore,
  replay,
  preview,
  availableVerbs,
  op,
  alive,
  canAct,
  dashMax,
  quantAim,
  Q,
  bfs,
  cellOf,
  lineFree,
  yawQ,
  fwdOf,
  sees,
  SIGHT,
  endMission,
  previewClone,
  mechOf,
  mechEnt,
  opsOf,
  mechWake,
  RIFLE,
  rifleNoise,
  nextOp,
  canMode,
  CLOSE,
  PARTN,
  isG,
  tagLive,
  behind,
  los,
  shotClear,
  grabT,
  holdT,
  chokeT,
  talkT,
  rookOf,
  syncOk,
  aimEnt,
  aimExtra,
  partBody,
  hitChance,
  zOf,
  zTick,
  planZ,
  zStruck,
  ZD,
  spawnZ,
  mscale,
  spreadOf,
  skillOf,
  aimFactors,
  SKN,
  WSK,
  SPR,
  AIMF,
  barkScan,
  checkIn,
  coverAt,
  coverWorst,
  STN_H,
  forkGame,
  PACK,
  LOOTN,
  supplies,
  canLeave,
  cacheNear,
  deadSense,
  DEADS,
  packOver,
  WPN,
  AMMON,
  THRV,
  THRN,
  FIRE,
  FLARE,
  vcost,
  wpnNoise,
  wSlot,
  wVerb,
  gunSlot,
  lootT,
  kitHas,
  kitOk,
  fireRound,
  swing,
  hitEntity,
  killEnt,
  rigLimp,
  _pose: poseEnt,
};
