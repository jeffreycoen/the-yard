// game.js, part: constants, names and small helpers every other part uses. The parts are joined in the order src/sources.json lists and share one scope.
// ===== game.js : rules, map, enemies, turns. No DOM. Deterministic (no Math.random, no trig). =====
const C = G.core,
  World = C.World,
  RNG = C.RNG,
  S = C.S,
  NI = C.NI,
  O = C.O,
  IO = C.IO,
  FL = C.FLAG;
const DT = C.DT;
// (version 163) THE FRAME RECORDER's clock (page: app/frame-report.js). Only read while PF.on is set, and nothing the game decides reads it, so play is unchanged.
const PF = (G.pf = G.pf || {
  on: 0,
  zPhys: 0,
  zTouch: 0,
  zThink: 0,
  yard: 0,
  nPhys: 0,
  nNear: 0,
  nDown: 0,
  nScript: 0,
  nHeld: 0,
});
const pfNow = typeof performance !== 'undefined' ? () => performance.now() : () => 0;

// ---- kinds (stored in the body's kind slot) ----
const K = {
  GROUND: 1,
  WALL: 2,
  CRATE: 3,
  HOLLOW: 4,
  DRUM: 5,
  OP: 6,
  GUARD: 7,
  PLATE: 8,
  DEAD: 9,
  HAULER: 10,
  PRISONER: 11,
  DART: 12,
  SHOT: 13,
  DECOY: 14,
  CHARGE: 15,
  TAPE: 16,
  MAST: 17,
  CONT: 18,
  GANTRY: 19,
  ROCK: 20,
  FENCE: 21,
  HPLATE: 22,
  ESHOT: 23,
  BOX: 24,
  GHEAD: 25,
  GARM: 26,
  GLEG: 27,
  MECH: 28,
  MLINK: 29,
  MFOOT: 30,
  SHELL: 31,
  CACHE: 32,
  GUN: 33,
  HILL: 34, // (version 94) the earth of a mound: ground that stands above the yard's floor and stops sight and rounds
};
const isGnd = (kd) => kd === K.GROUND || kd === K.HILL;
// ---- entity states ----
const ST = {
  CALM: 0,
  SUSP: 1,
  ALERT: 2,
  SEARCH: 3,
  STUN: 4,
  DOWN: 5,
  GONE: 6,
  DORMANT: 7,
  HUNT: 8,
  BOUND: 9,
  FREE: 10,
  OK: 11,
  HELD: 12,
};
const STN = [
  'calm',
  'suspicious',
  'alert',
  'search',
  'stunned',
  'down',
  'gone',
  'dormant',
  'hunting',
  'bound',
  'free',
  'ok',
  'held',
];
const VERB = {
  MOVE: 0,
  DART: 1,
  SHOVE: 2,
  DECOY: 3,
  HEAVY: 4,
  CHARGE: 5,
  DRAG: 6,
  HIDE: 7,
  FREE: 8,
  BOX: 9,
  RIFLE: 10,
  GRAB: 11,
  HOLDUP: 12,
  CHOKE: 13,
  TALK: 14,
  TAG: 15,
  WATCH: 16,
  SYNC: 17,
  SEARCH: 18,
  MED: 19,
  LEAVE: 20,
  W1: 21,
  W2: 22,
  BOTTLE: 23,
  BRICK: 24,
  PETROL: 25,
  FLARE: 26,
  PIPEB: 27,
  LOOT: 28,
  PRY: 29,
  LIFT: 30,
  GREN: 31,
  BAND: 32,
  W3: 33, // (version 108) a third ready weapon: the silenced rifle
};
const VERBN = [
  'Move',
  'Dart',
  'Shove',
  'Decoy',
  'Heavy',
  'Charge',
  'Drag',
  'Hide',
  'Free',
  'Box',
  'Rifle',
  'Grab',
  'Hold up',
  'Choke',
  'Question',
  'Tag',
  'Overwatch',
  'Sync',
  'Search',
  'Medicine',
  'Leave',
  'Weapon 1',
  'Weapon 2',
  'Bottle',
  'Brick',
  'Petrol bomb',
  'Flare',
  'Pipe bomb',
  'Loot',
  'Pry',
  'Lift',
  'Grenade',
  'Bandage',
  'Weapon 3',
];
// action-point costs; three points per turn. Drag, hide and free are guesses.
const COST = [1, 1, 1, 1, 2, 2, 2, 1, 1, 1, 2, 1, 1, 2, 1, 0, 2, 2, 1, 1, 0, 1, 1, 1, 1, 1, 1, 2, 1, 2, 2, 1, 1, 1];
// (version 108) the ready slot a weapon action uses (0, 1 or 2), or -1; and the action for a slot
function wSlot(v) {
  return v === VERB.W1 ? 0 : v === VERB.W2 ? 1 : v === VERB.W3 ? 2 : -1;
}
function wVerb(i) {
  return i === 2 ? VERB.W3 : VERB.W1 + i;
}
// the supply run. All guesses: a pack holds 6, the first 3 are free, each one above that takes a tenth off the dash and adds a metre to the sound of a step
const PACK = { cap: 6, free: 3, slow: 0.1, searchNoise: 4, want: 6 };
const LOOTN = { food: 'Food', med: 'Medicine', fuel: 'Fuel', info: 'Papers', ammo: 'Ammunition' };
// close moves, teamwork and radio check-ins: distances in metres, lengths in turns. All guesses.
const CLOSE = {
  grab: 1.6,
  grabKeep: 1.8,
  grabTurns: 2,
  hold: 5,
  holdKeep: 6.5,
  holdTurns: 3,
  choke: 1.6,
  chokeStun: 6,
  talk: 6,
  tag: 30,
  watch: 40,
  checkEvery: 4,
  behind: -0.3,
};
const PARTN = ['', 'Head', 'Torso', 'Right arm', 'Right leg', 'Left arm', 'Left leg']; // 3 and 4 are the right side (the gun arm), 5 and 6 the left; a limb that is gone sends the shot to the other one
// the sniper's rifle is quiet, not silent: a fresh suppressor is heard RIFLE.n0 metres away, and every shot through it adds RIFLE.wear metres, up to RIFLE.max
const RIFLE = { n0: 5, wear: 3, max: 26, mass: 1.2, speed: 90, rounds: 6 };
function rifleNoise(s) {
  const r = RIFLE.n0 + RIFLE.wear * (s.wear | 0);
  return r > RIFLE.max ? RIFLE.max : r;
}
const AP_MAX = 3;
// stances: stand, crouch, prone. Half extents of the body, dash range factor, the share of a guard's sight range
// at which Moth can be seen, how fast suspicion builds, and the distance of instant detection. All guesses.
const STANCE = { STAND: 0, CROUCH: 1, PRONE: 2 },
  STANCEN = ['Stand', 'Crouch', 'Prone'];
const STN_H = [
    [0.26, 0.85, 0.2],
    [0.28, 0.55, 0.26],
    [0.28, 0.22, 0.6],
  ],
  STN_DASH = [1, 0.67, 0.34],
  STN_SEE = [1, 0.8, 0.55],
  STN_GAIN = [1, 0.6, 0.3],
  STN_NEAR = [4, 3, 2],
  STEP_NOISE = 5;
const MAPW = 52,
  MAPH = 64,
  HW = MAPW / 2,
  HH = MAPH / 2,
  YARD = 40; // the yard's side in metres: 20 until version 67, now a larger map made from the seed
const INV_SQRT2 = 0.7071067811865476;

// thresholds (impulse in newton-seconds); design choices, see the guess list
const T = {
  guardStun: 2.0,
  guardKill: 230,
  heavyKill: 260,
  deadKill: 140,
  opStun: 30,
  opKill: 70,
  opHard: 100,
  opCrush: 200,
  prisKill: 70,
  boxPop: 6,
  plateShare: 0.3,
  drumTrig: 25,
  haulerCore: 600,
  shellR: 2.2,
  shellKv: 2.4,
  mechArc: 0.85,
  mechSee: 18,
  mechNear: 30,
  headKill: 60,
  limbTear: 60,
  blastTear: 8,
  tear: 110,
  limbBreak: 30,
  knock: 55,
  wound: 18,
  gKill: 150, // weapon hits: tear a limb off, break it, knock a body down, wound, kill a living body through the chest (guesses)
  // a hard hit to the head kills; a hard hit to a limb tears it off (guesses)
  noiseK: 1.1,
  noiseMax: 40,
};
const UPG = [
  { id: 'dash', name: 'Longer dash', d: [0.15, 0.25], txt: (v) => '+' + Math.round(v * 100) + '% dash range' },
  { id: 'mass', name: 'Heavier frame', d: [15, 25], txt: (v) => '+' + v + ' kg body mass' },
  { id: 'dartv', name: 'Faster darts', d: [0.12, 0.2], txt: (v) => '+' + Math.round(v * 100) + '% dart speed' },
  { id: 'darts', name: 'Dart pouch', d: [3, 5], txt: (v) => '+' + v + ' darts' },
  { id: 'blast', name: 'Bigger charges', d: [0.2, 0.35], txt: (v) => '+' + Math.round(v * 100) + '% blast radius' },
  {
    id: 'heavym',
    name: 'Heavier rounds',
    d: [0.25, 0.4],
    txt: (v) => '+' + Math.round(v * 100) + '% heavy round mass',
  },
  { id: 'shove', name: 'Stronger shove', d: [0.25, 0.4], txt: (v) => '+' + Math.round(v * 100) + '% shove impulse' },
  { id: 'decoy', name: 'Louder decoys', d: [0.3, 0.5], txt: (v) => '+' + Math.round(v * 100) + '% decoy noise' },
  {
    id: 'preview',
    name: 'Longer preview',
    d: [1, 2],
    txt: (v) => 'preview shows ' + v + ' more impact' + (v > 1 ? 's' : ''),
  },
  { id: 'grip', name: 'Grip soles', d: [0.1, 0.2], txt: (v) => '+' + v + ' friction (shorter slides)' },
  { id: 'charges', name: 'Spare charge', d: [1, 2], txt: (v) => '+' + v + ' charge' + (v > 1 ? 's' : '') },
  { id: 'heavies', name: 'Heavy rounds', d: [2, 3], txt: (v) => '+' + v + ' heavy rounds' },
];

// ---- yaw quaternion from a direction, no trig: half-angle identities ----
function yawQ(dx, dz) {
  const l = Math.sqrt(dx * dx + dz * dz);
  if (l < 1e-9) return [1, 0, 0, 0];
  const c = dz / l,
    s = dx / l; // rotation about y mapping +z to (dx,dz)
  let hw = Math.sqrt((1 + c) / 2),
    hy = Math.sqrt((1 - c) / 2);
  if (s < 0) hy = -hy;
  if (hw < 1e-9) return [0, 0, 1, 0];
  return [hw, 0, hy, 0];
}
function faceBody(w, b, dx, dz) {
  const q = yawQ(dx, dz),
    o = b * S;
  w.F[o + O.QW] = q[0];
  w.F[o + O.QX] = 0;
  w.F[o + O.QY] = q[2];
  w.F[o + O.QZ] = 0;
}
// turn a body toward a direction no faster than rate radians a second: a person turns, he does not snap round
function turnBody(w, b, dx, dz, rate) {
  const f = fwdOf(w, b),
    y0 = Math.atan2(f[0], f[2]);
  let d = Math.atan2(dx, dz) - y0;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  const m = rate * DT,
    y = y0 + Math.max(-m, Math.min(m, d));
  faceBody(w, b, Math.sin(y), Math.cos(y));
}
function fwdOf(w, b) {
  // local +z in world
  const o = b * S,
    F = w.F;
  const qw = F[o + O.QW],
    qx = F[o + O.QX],
    qy = F[o + O.QY],
    qz = F[o + O.QZ];
  return [2 * (qx * qz + qw * qy), 2 * (qy * qz - qw * qx), 1 - 2 * (qx * qx + qy * qy)];
}
const px = (g, b) => g.w.F[b * S + O.PX],
  py = (g, b) => g.w.F[b * S + O.PY],
  pz = (g, b) => g.w.F[b * S + O.PZ];
