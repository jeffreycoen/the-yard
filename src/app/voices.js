// app.js, part: the zombies' voices (moans, growls, snarls, shouts, screams, bellows, pain, effort, the lunge, the bite, the death rattle), generated in code. The parts are joined in the order src/sources.json lists and share one scope.

// HOW A VOICE IS BUILT (version 75; the method of coldsnap's sound engine: every sound made in code, placed by distance, arrival delay and left/right).
// The source-filter model of the voice (Fant 1960). THE SOURCE is a glottal pulse wave whose harmonics fall about 12 dB per octave, as a real
// larynx's do (a plain sawtooth falls 6 and sounds like a buzzer); a pressed, straining voice falls less, a breathy one more. Its pitch is never
// still: a slow wobble of 4 to 7 per second (tremor), cycle-to-cycle jitter of 2 to 4% and loudness shimmer of 10 to 20% (healthy voices stay under
// about 1% and 4%; the ruined throat of a corpse is far past that). Growls and rattles are vocal fry: the buzz breaks into separate, uneven
// pulses 15 to 45 times a second (Hollien and others on the creaky register). Screams carry roughness, a flutter of 30 to 150 times a second that
// Arnal and others (Current Biology, 2015) measured as the mark of human screams. Screams and yelps can crack (the pitch jumps or drops for a moment,
// a register break), and some voices drop to half their pitch in patches (period doubling). THE BREATH: a gasp in before the big ones, breath
// under the voice, and air out after it, all passed only through the throat's resonances (version 76: before, the breath went through whole and
// was heard as static). THE WET: bubbles in the low throat, each a short sine that rises and dies away in a few hundredths of a second, as a
// bubble rings (Minnaert, 1933); more in a dying or biting zombie (version 76: before, bursts of noise, heard as static). THE MOUTH: four
// resonances (formants) in a row on the sound, gliding through two or three vowels per sound; the vowel figures are Peterson and Barney's (1952)
// adult male averages, scaled per zombie by the size of its throat, with broad bandwidths for a slack, wet throat. A small outdoor echo sits under
// all of it. Every sound is drawn fresh each time it is made: length, pitch path, vowels, cracks and breaths all vary, so no two are the same.
// Design choices, not measured: every pitch, length, level, timing and amount below, the bandwidths, and how often each zombie speaks.
// The page only listens to the game here: it reads the zombies' state and never changes it, so play is the same with or without voices.

const VOW = {
  a: [730, 1090, 2440, 3400], // "father"
  ae: [660, 1720, 2410, 3400], // "cat": lips pulled back, a snarl
  uh: [640, 1190, 2390, 3400], // "cup"
  aw: [570, 840, 2410, 3300], // "law"
  oo: [300, 870, 2240, 3300], // "boot"
  oh: [440, 1020, 2240, 3300], // "book"
  eh: [530, 1840, 2480, 3500], // "bed"
  er: [490, 1350, 1690, 3300], // "bird"
};
const ZBW = [110, 140, 210, 320]; // formant bandwidths, Hz: a slack, wet throat (living adults run about 60 to 200)
const ZVN = ['moan', 'growl', 'snarl', 'shout', 'scream', 'bellow', 'pain', 'effort', 'lunge', 'bite', 'death'];
const ZVA = { bus: null, verb: null, buf: null, live: 0, cap: 4, waves: {}, shp: {}, st: {}, n: {}, idleT: 0, hush: 0 }; // n: how many of each kind have played (for checking)
const zR = (a, b) => a + Math.random() * (b - a),
  zPick = (L) => L[Math.floor(Math.random() * L.length)];
// EACH SOUND, drawn fresh: d length s; f pitch path [time 0..1, Hz] at a voice scale of 1; v vowels in order; tilt the source's slope; vib tremor
// [rate, depth]; jit jitter; shim shimmer; fry [rate, depth, from 0..1]; rough [rate, depth]; sub half-pitch patches (chance per patch); brk chance
// of a crack; br breath; wet gurgle; grit; inh gasp before s; exh air after s; at attack s; vol level; click teeth; then a second, shorter sound
const ZV = {
  moan: () => {
    const f = zR(88, 112),
      d = zR(1.7, 3.2);
    return {
      d,
      f: [0, f * zR(0.92, 1), zR(0.25, 0.45), f * zR(1.04, 1.15), zR(0.6, 0.75), f * zR(0.9, 1), 1, f * zR(0.7, 0.8)],
      v: [zPick(['uh', 'aw']), zPick(['aw', 'oh']), zPick(['oo', 'oh'])],
      tilt: 2.3,
      vib: [zR(3, 5), 0.015],
      jit: 0.02,
      shim: 0.12,
      fry: [zR(18, 28), zR(0.4, 0.7), zR(0.55, 0.75)],
      rough: [0, 0],
      sub: 0.2,
      brk: 0,
      br: 0.3,
      wet: 0.15,
      grit: 0.3,
      inh: 0,
      exh: zR(0.3, 0.6),
      at: zR(0.25, 0.5),
      vol: 0.32,
    };
  },
  growl: () => {
    const f = zR(62, 84);
    return {
      d: zR(0.7, 1.4),
      f: [0, f * zR(0.9, 1), zR(0.3, 0.5), f * zR(1.05, 1.2), 1, f * zR(0.8, 0.9)],
      v: [zPick(['uh', 'er']), zPick(['aw', 'uh', 'oh'])],
      tilt: 1.9,
      vib: [zR(4, 6), 0.02],
      jit: 0.035,
      shim: 0.18,
      fry: [zR(26, 42), zR(0.75, 0.95), 0],
      rough: [0, 0],
      sub: 0.45,
      brk: 0,
      br: 0.35,
      wet: zR(0.3, 0.55),
      grit: 0.7,
      inh: Math.random() < 0.3 ? zR(0.15, 0.25) : 0,
      exh: zR(0.15, 0.3),
      at: zR(0.06, 0.15),
      vol: 0.55,
      then: Math.random() < 0.35 ? 'growl' : null,
    };
  },
  snarl: () => {
    const f = zR(135, 180);
    return {
      d: zR(0.45, 0.85),
      f: [0, f, zR(0.18, 0.32), f * zR(1.2, 1.4), 1, f * zR(0.7, 0.85)],
      v: [zPick(['uh', 'a']), 'ae', zPick(['eh', 'er'])],
      tilt: 1.6,
      vib: [zR(5, 7), 0.02],
      jit: 0.03,
      shim: 0.15,
      fry: [zR(30, 40), 0.35, 0.6],
      rough: [zR(50, 75), 0.55],
      sub: 0.3,
      brk: 0.2,
      br: 0.5,
      wet: 0.35,
      grit: 0.6,
      inh: Math.random() < 0.5 ? zR(0.12, 0.2) : 0,
      exh: zR(0.12, 0.25),
      at: 0.025,
      vol: 0.62,
    };
  },
  shout: () => {
    const f = zR(190, 250);
    return {
      d: zR(0.28, 0.5),
      f: [0, f * 0.9, zR(0.2, 0.35), f * zR(1.1, 1.25), 1, f * zR(0.65, 0.8)],
      v: [zPick(['uh', 'a']), 'a', zPick(['uh', 'aw'])],
      tilt: 1.5,
      vib: [5, 0.01],
      jit: 0.025,
      shim: 0.12,
      fry: [30, 0.3, 0.7],
      rough: [zR(40, 60), 0.35],
      sub: 0.15,
      brk: 0.15,
      br: 0.3,
      wet: 0.15,
      grit: 0.5,
      inh: Math.random() < 0.35 ? zR(0.1, 0.18) : 0,
      exh: zR(0.1, 0.2),
      at: 0.02,
      vol: 0.62,
    };
  },
  scream: () => {
    const f0 = zR(290, 360),
      f1 = zR(600, 760);
    return {
      d: zR(1.0, 1.7),
      f: [
        0,
        f0,
        zR(0.08, 0.14),
        f1,
        zR(0.4, 0.6),
        f1 * zR(0.92, 1.08),
        zR(0.75, 0.85),
        f1 * zR(0.8, 0.9),
        1,
        f1 * zR(0.5, 0.65),
      ],
      v: ['a', zPick(['ae', 'a']), zPick(['a', 'eh', 'ae'])],
      tilt: 1.35,
      vib: [zR(5, 7), 0.03],
      jit: 0.03,
      shim: 0.15,
      fry: [0, 0, 0],
      rough: [zR(70, 120), zR(0.55, 0.8)],
      sub: 0.3,
      brk: 0.6,
      br: 0.35,
      wet: 0.1,
      grit: 0.5,
      inh: zR(0.2, 0.32),
      exh: zR(0.25, 0.4),
      at: 0.03,
      vol: 0.55,
    };
  },
  bellow: () => {
    const f = zR(105, 135);
    return {
      d: zR(1.2, 1.9),
      f: [0, f, zR(0.2, 0.3), f * zR(1.3, 1.45), zR(0.55, 0.7), f * zR(1.2, 1.35), 1, f * zR(0.75, 0.85)],
      v: ['a', zPick(['a', 'aw']), zPick(['aw', 'oh', 'uh'])],
      tilt: 1.5,
      vib: [zR(4, 6), 0.02],
      jit: 0.03,
      shim: 0.16,
      fry: [zR(34, 46), 0.45, 0],
      rough: [zR(45, 60), 0.3],
      sub: 0.55,
      brk: 0.2,
      br: 0.3,
      wet: 0.25,
      grit: 0.9,
      inh: zR(0.25, 0.35),
      exh: zR(0.3, 0.5),
      at: 0.05,
      vol: 0.9,
    };
  },
  pain: () => {
    const f = zR(230, 280);
    return {
      d: zR(0.32, 0.6),
      f: [0, f, zR(0.1, 0.18), f * zR(1.7, 2.0), 1, f * zR(0.65, 0.8)],
      v: ['a', zPick(['eh', 'ae', 'uh'])],
      tilt: 1.45,
      vib: [6, 0.02],
      jit: 0.035,
      shim: 0.15,
      fry: [30, 0.4, 0.65],
      rough: [zR(60, 90), 0.55],
      sub: 0.3,
      brk: 0.45,
      br: 0.4,
      wet: 0.25,
      grit: 0.6,
      inh: 0,
      exh: zR(0.2, 0.35),
      at: 0.01,
      vol: 0.75,
    };
  },
  effort: () => {
    const f = zR(100, 125);
    return {
      d: zR(0.18, 0.34),
      f: [0, f, 0.3, f * 1.05, 1, f * zR(0.78, 0.88)],
      v: [zPick(['uh', 'er']), zPick(['er', 'oh'])],
      tilt: 2,
      vib: [5, 0.01],
      jit: 0.03,
      shim: 0.15,
      fry: [zR(25, 35), 0.55, 0.3],
      rough: [0, 0],
      sub: 0.3,
      brk: 0,
      br: 0.6,
      wet: 0.4,
      grit: 0.4,
      inh: 0,
      exh: zR(0.12, 0.25),
      at: 0.02,
      vol: 0.36,
    };
  },
  lunge: () => {
    const f = zR(360, 420);
    return {
      d: zR(0.42, 0.62),
      f: [0, f, zR(0.3, 0.45), f * zR(1.9, 2.15), 1, f * zR(1.3, 1.5)],
      v: [zPick(['a', 'ae']), 'ae', 'a'],
      tilt: 1.3,
      vib: [6, 0.02],
      jit: 0.03,
      shim: 0.15,
      fry: [0, 0, 0],
      rough: [zR(90, 130), 0.75],
      sub: 0.25,
      brk: 0.4,
      br: 0.45,
      wet: 0.1,
      grit: 0.5,
      inh: zR(0.08, 0.14),
      exh: zR(0.1, 0.2),
      at: 0.012,
      vol: 0.55,
    };
  },
  bite: () => {
    const f = zR(80, 100);
    return {
      d: zR(0.4, 0.6),
      f: [0, f, 0.35, f * zR(1.3, 1.5), 1, f * zR(0.7, 0.8)],
      v: ['uh', zPick(['er', 'oo'])],
      tilt: 1.8,
      vib: [5, 0.02],
      jit: 0.04,
      shim: 0.2,
      fry: [zR(30, 40), 0.85, 0],
      rough: [0, 0],
      sub: 0.5,
      brk: 0,
      br: 0.55,
      wet: 0.85,
      grit: 0.8,
      inh: 0,
      exh: zR(0.15, 0.3),
      at: 0.01,
      vol: 0.7,
      click: 1,
    };
  },
  death: () => {
    const f = zR(95, 120);
    return {
      d: zR(1.4, 2.2),
      f: [0, f, 0.25, f * zR(0.85, 0.95), 0.7, f * 0.6, 1, f * zR(0.35, 0.45)],
      v: ['aw', zPick(['uh', 'oh']), 'oo'],
      tilt: 2.1,
      vib: [zR(3, 4), 0.02],
      jit: 0.05,
      shim: 0.22,
      fry: [zR(14, 20), 1, 0],
      rough: [0, 0],
      sub: 0.6,
      brk: 0,
      br: 0.6,
      wet: 0.95,
      grit: 0.6,
      inh: 0,
      exh: zR(0.6, 0.9),
      at: 0.03,
      vol: 0.6,
    };
  },
};
// a zombie's own voice from the game's seed and its number, by a hash of its own (no draw from the game's random numbers): its pitch, the size of its
// throat (all formants scaled together), how broken and gritty its voice is, how wet, and whether its surprise is a scream or a bellow
function zvTraits(seed, id) {
  let h = ((seed >>> 0) ^ Math.imul((id | 0) + 0x9e37, 0x85ebca6b)) >>> 0;
  const r = () => {
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
    h = (h ^ Math.imul(h ^ (h >>> 12), 0x297a2d39)) >>> 0;
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  };
  return {
    p: 0.8 + r() * 0.45,
    fm: 0.86 + r() * 0.22,
    rough: 0.8 + r() * 0.4,
    grit: 0.7 + r() * 0.6,
    wet: 0.6 + r() * 0.8,
    bellow: r() < 0.45,
  };
}
function zvBus(c) {
  if (ZVA.bus && ZVA.bus.context === c) return ZVA.bus;
  const cm = c.createDynamicsCompressor();
  cm.threshold.value = -16;
  cm.ratio.value = 4;
  cm.knee.value = 10;
  cm.attack.value = 0.005;
  cm.release.value = 0.2;
  const bus = c.createGain();
  bus.gain.value = 0.7;
  bus.connect(cm);
  cm.connect(c.destination);
  // the yard's echo: short and dark, an open space with a few hard walls
  const n = Math.floor(c.sampleRate * 0.6),
    ir = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let lp = 0,
      lp2 = 0;
    for (let i = 0; i < n; i++) {
      const t = i / c.sampleRate;
      let v = (Math.random() * 2 - 1) * Math.exp(-t * 8);
      if (t > 0.03 && t < 0.12 && Math.random() < 0.003) v += (Math.random() * 2 - 1) * 0.6;
      lp += (v - lp) * 0.08;
      lp2 += (lp - lp2) * 0.08;
      d[i] = lp2 * 3;
    }
  }
  const verb = c.createConvolver(),
    vg = c.createGain();
  verb.buffer = ir;
  vg.gain.value = 0.5;
  verb.connect(vg);
  vg.connect(bus);
  const nn = Math.floor(c.sampleRate * 2),
    b = c.createBuffer(1, nn, c.sampleRate),
    d = b.getChannelData(0);
  for (let i = 0; i < nn; i++) d[i] = Math.random() * 2 - 1;
  ZVA.bus = bus;
  ZVA.verb = verb;
  ZVA.buf = b;
  ZVA.waves = {};
  return bus;
}
// the glottal pulse: harmonic n at 1/n^tilt (tilt 2 is 12 dB per octave)
function zvWave(c, tilt) {
  const k = Math.round(tilt * 10);
  if (!ZVA.waves[k]) {
    const N = 80,
      re = new Float32Array(N),
      im = new Float32Array(N);
    for (let n = 1; n < N; n++) im[n] = Math.pow(n, -k / 10) * (n % 2 ? 1 : 0.85);
    ZVA.waves[k] = c.createPeriodicWave(re, im);
  }
  return ZVA.waves[k];
}
function zvShaper(c, k) {
  const key = Math.round(k * 10);
  if (!ZVA.shp[key]) {
    const n = 1024,
      cv = new Float32Array(n),
      kk = 1 + key / 4;
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      cv[i] = Math.tanh(x * kk) / Math.tanh(kk);
    }
    ZVA.shp[key] = cv;
  }
  const w = c.createWaveShaper();
  w.curve = ZVA.shp[key];
  return w;
}
// play one sound. kind: a ZV name; tr: the zombie's traits; at: {g: gain 0..1, pan -1..1, lp: air lowpass Hz, delay s, wet: echo send}
function zvPlay(kind, tr, at) {
  const c = au();
  if (!c || !AU.on || !ZV[kind] || c.state !== 'running' || ZVA.live >= ZVA.cap) return 0;
  try {
    const L = zvMake(
      c,
      zvBus(c),
      ZVA.verb,
      kind,
      tr,
      at,
      c.currentTime + (at.delay || 0) + Math.random() * 0.03,
      AU.rate || 1,
    );
    ZVA.n[kind] = (ZVA.n[kind] | 0) + 1;
    return L;
  } catch (e) {
    return 0;
  }
}
// build one sound into context c from time t0 (r: time rate, slowed play lowers and lengthens it); returns its length in seconds
function zvMake(c, bus, verb, kind, tr, at, t0, r) {
  const P = ZV[kind]();
  const ti = P.inh / r,
    tv = P.d / r,
    te = P.exh / r,
    L = ti + tv + te,
    CR = 1500,
    n = Math.max(2, Math.ceil(L * CR)),
    vg = new Float32Array(n), // the voice's loudness: envelope x shimmer x fry pulses x roughness
    sg = new Float32Array(n), // the half-pitch patches
    bg = new Float32Array(n), // the breath
    wg = new Float32Array(n), // the gurgle
    wf = new Float32Array(n), // its bubbles' pitch
    NP = Math.max(2, Math.ceil(L * 200)),
    fc = new Float32Array(NP),
    p = tr.p * r * zR(0.95, 1.05);
  // the pitch path through the sound, with tremor, jitter and cracks
  const fAt = (u) => {
    const F = P.f;
    let k = 0;
    while (k + 2 < F.length - 2 && F[k + 2] < u) k += 2;
    const w = F[k + 2] > F[k] ? Math.min(1, Math.max(0, (u - F[k]) / (F[k + 2] - F[k]))) : 1,
      s = w * w * (3 - 2 * w);
    return F[k + 1] + (F[k + 3] - F[k + 1]) * s;
  };
  const brk =
      Math.random() < P.brk
        ? { u: zR(0.3, 0.75), l: zR(0.06, 0.16) / P.d, m: Math.random() < 0.5 ? zR(1.3, 1.55) : zR(0.55, 0.7) }
        : null,
    vph = Math.random() * 6.28,
    vr = P.vib[0] * zR(0.85, 1.15);
  let jt = 0;
  for (let i = 0; i < NP; i++) {
    const t = (i / (NP - 1)) * L,
      u = Math.min(1, Math.max(0, (t - ti) / tv));
    jt = jt * 0.6 + (Math.random() * 2 - 1) * 0.4;
    let f = fAt(u) * (1 + P.vib[1] * Math.sin(vph + 6.283 * vr * t * r)) * (1 + jt * P.jit * tr.rough);
    if (brk && u > brk.u && u < brk.u + brk.l) f *= brk.m;
    fc[i] = Math.max(20, f * p);
  }
  // the loudness curves
  const fmax = Math.max(...P.f.filter((v, i) => i % 2)),
    rd = Math.min(1, P.rough[1] * tr.rough),
    fd = Math.min(1, P.fry[1] * tr.rough),
    wetA = Math.min(1, P.wet * tr.wet);
  let sh = 0,
    rph = 0,
    nextP = 0,
    pw = 0,
    pa = 1,
    subOn = Math.random() < P.sub,
    subT = 0,
    bub = 0,
    bubA = 0,
    bubS = 0,
    bubL = 0.01,
    bubF = 300,
    nextB = 0;
  for (let i = 0; i < n; i++) {
    const t = i / CR,
      u = (t - ti) / tv;
    let env = 0;
    if (u >= 0 && u <= 1) {
      const ua = P.at / r / tv,
        a = u < ua ? 0.5 - 0.5 * Math.cos((Math.PI * u) / ua) : 1,
        rel = 0.3,
        d = u > 1 - rel ? Math.pow(0.5 + 0.5 * Math.cos((Math.PI * (u - 1 + rel)) / rel), 1.5) : 1;
      env = a * d * Math.pow(fAt(u) / fmax, 0.5);
    }
    sh = sh * 0.97 + (Math.random() * 2 - 1) * 0.03 * 6;
    let g = env * (1 + sh * P.shim);
    if (fd > 0 && u >= P.fry[2]) {
      // vocal fry: separate, uneven pulses
      if (t >= nextP) {
        const per = 1 / (P.fry[0] * r * zR(0.75, 1.25));
        pw = per * zR(0.35, 0.55);
        pa = zR(0.55, 1);
        nextP = t + per;
        rph = t;
      }
      const q = (t - rph) / pw,
        pulse = q < 1 ? pa * (0.5 - 0.5 * Math.cos(2 * Math.PI * q)) : 0,
        k = Math.min(1, (u - P.fry[2]) / 0.15);
      g *= 1 - fd * k + fd * k * pulse * 1.3;
    }
    if (rd > 0) {
      // roughness: a fast, uneven flutter
      bubA += (6.283 * P.rough[0] * r * zR(0.7, 1.3)) / CR;
      g *= 1 - rd * 0.5 + rd * 0.5 * Math.sin(bubA);
    }
    vg[i] = g;
    // half-pitch patches switch on and off
    if (t >= subT) {
      subOn = Math.random() < P.sub;
      subT = t + zR(0.08, 0.3);
    }
    sg[i] = subOn ? env * 0.5 : 0;
    // breath: the gasp in, under the voice, and the air out
    let b = env * P.br * 0.6;
    if (t < ti) b = 0.55 * Math.pow(t / ti, 1.5) * (t > ti * 0.85 ? (ti - t) / (ti * 0.15) : 1);
    else if (u > 1) b = 0.4 * P.br * Math.exp(-((t - ti - tv) / te) * 3);
    bg[i] = b * (1 + sh * 0.3);
    // the gurgle: small bursts
    if (t >= nextB) {
      bubS = t;
      bubL = zR(0.006, 0.018);
      bubF = zR(180, 520);
      nextB = t + zR(0.025, 0.09);
      bub = zR(0.3, 1);
    }
    const bt = t - bubS;
    wg[i] =
      wetA *
      (env + (u > 1 ? 0.5 * Math.exp(-((t - ti - tv) / te) * 3) : 0)) *
      bub *
      Math.exp(-bt / bubL) *
      Math.min(1, bt / 0.002);
    wf[i] = bubF * (1 + bt * 12);
  }
  // THE SOURCE
  const o1 = c.createOscillator(),
    o2 = c.createOscillator(),
    wv = zvWave(c, P.tilt);
  o1.setPeriodicWave(wv);
  o2.setPeriodicWave(wv);
  o1.frequency.setValueCurveAtTime(fc, t0, L);
  o2.frequency.setValueCurveAtTime(
    fc.map((v) => v * 0.5),
    t0,
    L,
  );
  const gv = c.createGain(),
    gs = c.createGain(),
    gb = c.createGain(),
    gw = c.createGain();
  for (const [gn, cv] of [
    [gv, vg],
    [gs, sg],
    [gb, bg],
    [gw, wg],
  ]) {
    gn.gain.value = 0;
    gn.gain.setValueCurveAtTime(cv, t0, L);
  }
  const src = c.createGain();
  src.gain.value = 0.5;
  o1.connect(gv);
  gv.connect(src);
  o2.connect(gs);
  gs.connect(src);
  const sh2 = zvShaper(c, P.grit * tr.grit * 2);
  src.connect(sh2);
  const ns = c.createBufferSource(),
    ns2 = c.createOscillator();
  ns.buffer = ZVA.buf;
  ns.loop = true;
  ns.loopStart = Math.random();
  ns2.frequency.setValueCurveAtTime(wf, t0, L);
  const bh = c.createBiquadFilter(),
    bl = c.createBiquadFilter();
  bh.type = 'highpass';
  bh.frequency.value = 300;
  bl.type = 'lowpass';
  bl.frequency.value = 2800;
  ns.connect(bh);
  bh.connect(bl);
  ns2.connect(gw);
  // THE MOUTH: four resonances in a row, gliding through the vowels; breath goes through it too
  const mouth = c.createGain(),
    bsum = c.createGain();
  sh2.connect(mouth);
  bl.connect(gb);
  bsum.gain.value = 1.6;
  let node = mouth;
  const vv = P.v.map((k) => VOW[k]),
    NV = 24;
  for (let fi = 0; fi < 4; fi++) {
    const pk = c.createBiquadFilter(),
      cv = new Float32Array(NV);
    for (let i = 0; i < NV; i++) {
      const t = (i / (NV - 1)) * L,
        u = Math.min(1, Math.max(0, (t - ti) / tv)) * (vv.length - 1),
        j = Math.min(vv.length - 2, Math.floor(u)),
        w = u - j,
        s = w * w * (3 - 2 * w);
      cv[i] = (vv[j][fi] + (vv[j + 1][fi] - vv[j][fi]) * s) * tr.fm * (t < ti ? 0.85 : 1);
    }
    pk.type = 'peaking';
    pk.gain.value = [14, 11, 8, 5][fi];
    pk.Q.value = cv[NV >> 1] / ZBW[fi];
    pk.frequency.setValueCurveAtTime(cv, t0, L);
    node.connect(pk);
    node = pk;
    if (fi < 3) {
      const bp = c.createBiquadFilter(),
        bpg = c.createGain();
      bp.type = 'bandpass';
      bp.Q.value = cv[NV >> 1] / ZBW[fi];
      bp.frequency.setValueCurveAtTime(cv, t0, L);
      bpg.gain.value = [1, 0.6, 0.3][fi];
      gb.connect(bp);
      bp.connect(bpg);
      bpg.connect(bsum);
    }
  }
  const hp = c.createBiquadFilter(),
    lp = c.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 70;
  lp.type = 'lowpass';
  lp.frequency.value = 5200;
  node.connect(hp);
  bsum.connect(hp);
  hp.connect(lp);
  // the place in the yard: level by distance, the air darkening far voices, left or right, and some of it into the echo
  const out = c.createGain(),
    air = c.createBiquadFilter();
  out.gain.value = P.vol * (at.g == null ? 1 : at.g) * zR(0.85, 1.1) * 0.6;
  air.type = 'lowpass';
  air.frequency.value = at.lp || 12000;
  lp.connect(air);
  gw.connect(air);
  air.connect(out);
  let tail = out;
  if (c.createStereoPanner) {
    const pn = c.createStereoPanner();
    pn.pan.value = Math.max(-1, Math.min(1, at.pan || 0));
    out.connect(pn);
    tail = pn;
  }
  tail.connect(bus);
  if (verb) {
    const ws = c.createGain();
    ws.gain.value = at.wet == null ? 0.15 : at.wet;
    out.connect(ws);
    ws.connect(verb);
  }
  const srcs = [o1, o2, ns, ns2];
  // the bite's teeth: two short hard clicks
  if (P.click)
    for (const dt of [0.04, zR(0.1, 0.16)]) {
      const cs = c.createBufferSource(),
        cf = c.createBiquadFilter(),
        cg = c.createGain(),
        tc = t0 + ti + dt / r;
      cs.buffer = ZVA.buf;
      cf.type = 'bandpass';
      cf.frequency.value = zR(2200, 3200);
      cf.Q.value = 2;
      cg.gain.setValueAtTime(0.0001, tc);
      cg.gain.linearRampToValueAtTime(zR(0.8, 1.3), tc + 0.002);
      cg.gain.exponentialRampToValueAtTime(0.0001, tc + 0.035);
      cs.connect(cf);
      cf.connect(cg);
      cg.connect(air);
      cs.start(tc, Math.random());
      cs.stop(tc + 0.06);
    }
  for (const s of srcs) {
    s.start(t0);
    s.stop(t0 + L + 0.05);
  }
  ZVA.live++;
  o1.onended = () => {
    ZVA.live = Math.max(0, ZVA.live - 1);
  };
  // a second, shorter sound after a breath
  if (P.then && L < 3) {
    const tn = t0 + L + zR(0.05, 0.2);
    setTimeout(
      () => {
        if (c.state === 'running' && AU.on)
          try {
            zvMake(c, bus, verb, P.then, tr, at, Math.max(c.currentTime, tn), r);
          } catch (e) {}
      },
      Math.max(0, (tn - c.currentTime - 0.1) * 1000),
    );
  }
  return L;
}
// where a voice at x,z sounds from, heard at the survivor (or the middle of the screen): level falls with distance (full within 2 m), far voices lose
// their highs and send more to the echo, sound arrives at 343 m/s, and the pan is the voice's side on the screen
function zvAt(x, z) {
  let lx = A.cam ? A.cam.tx : 0,
    lz = A.cam ? A.cam.tz : 0;
  try {
    if (A.g && Gm.op(A.g)) {
      const p = opPos();
      lx = p[0];
      lz = p[1];
    }
  } catch (e) {}
  const dx = x - lx,
    dz = z - lz,
    d = Math.hypot(dx, dz) || 1e-6,
    R = (A.cam && A.cam.right) || [1, 0, 0],
    side = (R[0] * dx + R[2] * dz) / d;
  return {
    d,
    g: Math.min(1, Math.pow(2 / Math.max(2, d), 0.85)),
    pan: side * Math.min(1, d / 1.5) * 0.8,
    lp: Math.max(1200, 12000 * Math.pow(Math.max(0, 1 - d / 70), 1.5)),
    delay: d / 343,
    wet: Math.min(0.4, 0.06 + d * 0.015),
  };
}
// WHEN THEY SPEAK (version 75: far less often; silence most of the time). Events, each once and with its own rest: the moment it notices him (a scream
// or bellow when it comes from within 5 m or from out of his sight, the surprise, after which the other zombies' idle sounds hold 4 s; otherwise a
// snarl, 7 times in 10; only one surprise in any 2.5 s, the others then snarl 1 time in 4; no two notice-snarls within 0.8 s), a head kill, the lunge, a bite (rest 2.5 s), a grab (a snarl, rest 6 s), a wound or torn limb (rest 2.5 s). Idle sounds come
// only from the two nearest zombies still up, never closer than 4 to 8 s apart across the whole yard, and each zombie rests between its own: unaware,
// a moan every 20 to 45 s within 15 m; searching, a growl or shout every 9 to 20 s; hunting, a growl or shout every 7 to 15 s, a growl or snarl every
// 4 to 9 s within 4 m; down or crawling, an effort grunt every 5 to 10 s.
function zVoices(g) {
  if (!g || !g.s || !g.s.zw || !AU.on || A.ff || A.replay || !g.s.live) return;
  const c = AU.ctx;
  if (!c || c.state !== 'running') return;
  const now = c.currentTime,
    o = Gm.op(g),
    seen = A.zHidS,
    ZS = Gm.zEnts(g),
    near = [];
  for (const e of ZS) {
    const m = Gm.zOf(g, e);
    if (!m) continue;
    let st = ZVA.st[e.id];
    if (!st || st.g !== g) {
      st = ZVA.st[e.id] = {
        g,
        tr: zvTraits(g.s.seed, e.id),
        zst: e.zst,
        down: e.st === ST.DOWN,
        grab: m.nGrab | 0,
        bite: m.nBite | 0,
        leap: m.leap ? m.leap.phase : null,
        busy: 0,
        rest: {},
        next: now + zR(5, 25),
      };
      st.dam = zvDam(e);
      st.torn = zvTorn(m);
    }
    const x = m.hull.pos.x * 0.25,
      z = m.hull.pos.z * 0.25,
      at = zvAt(x, z),
      say = (k, urgent) => {
        if (!urgent && now < st.busy) return 0;
        const d = zvPlay(k, st.tr, at);
        if (d) st.busy = now + d + at.delay;
        return d;
      },
      ok = (k, s) => {
        if (now < (st.rest[k] || 0)) return false;
        st.rest[k] = now + s;
        return true;
      };
    if (e.st === ST.DOWN) {
      if (!st.down) say('death', true);
      st.down = true;
      continue;
    }
    st.down = false;
    const dam = zvDam(e),
      torn = zvTorn(m),
      lp = m.leap ? m.leap.phase : null;
    let ev = null;
    if ((dam > st.dam + 0.08 || torn > st.torn) && ok('pain', 2.5)) ev = 'pain';
    if ((m.nBite | 0) > st.bite && ok('bite', 2.5)) ev = 'bite';
    else if ((m.nGrab | 0) > st.grab && !ev && ok('grab', 6)) ev = 'snarl';
    if (lp === 'drive' && st.leap !== 'drive') ev = 'lunge';
    if (e.zst === 'hunting' && st.zst !== 'hunting' && st.zst !== 'searching') {
      const hid = seen ? seen.has(e.id) : o ? !Gm.seesZ(g, e) : false;
      if ((at.d < 5 || hid) && now > (ZVA.bigT || 0)) {
        ev = st.tr.bellow ? 'bellow' : 'scream';
        ZVA.hush = now + 4;
        ZVA.bigT = now + 2.5; // one surprise at a time: others noticing him in the next 2.5 s only snarl, or keep quiet
      } else if (now > (ZVA.snT || 0) && Math.random() < (now < (ZVA.bigT || 0) ? 0.25 : 0.7)) {
        ev = 'snarl';
        ZVA.snT = now + 0.8; // and no two notice-snarls within 0.8 s
      }
    }
    st.dam = dam;
    st.torn = torn;
    st.grab = m.nGrab | 0;
    st.bite = m.nBite | 0;
    st.leap = lp;
    st.zst = e.zst;
    if (ev) {
      if (say(ev, true)) st.next = Math.max(st.next, now + zR(4, 8));
      continue;
    }
    near.push([at.d, e, m, st, at, say]);
  }
  // idle sounds: the two nearest, one at a time across the yard
  if (now < ZVA.idleT || now < ZVA.hush) return;
  near.sort((a, b) => a[0] - b[0]);
  for (const [d, e, m, st, at, say] of near.slice(0, 2)) {
    if (now < st.next) continue;
    const crawl = !!m._crawl || (G.mech.mechFallen && G.mech.mechFallen(m)),
      zs = e.zst || 'hunting';
    let k = null,
      gap;
    if (zs === 'unaware') {
      if (d < 15) k = 'moan';
      gap = zR(20, 45);
    } else if (crawl) {
      k = 'effort';
      gap = zR(5, 10);
    } else if (zs === 'searching') {
      k = Math.random() < 0.7 ? 'growl' : 'shout';
      gap = zR(9, 20);
    } else if (d < 4) {
      k = Math.random() < 0.6 ? 'growl' : 'snarl';
      gap = zR(4, 9);
    } else {
      k = Math.random() < 0.7 ? 'growl' : 'shout';
      gap = zR(7, 15);
    }
    st.next = now + gap / (AU.rate || 1);
    if (k && say(k, false)) {
      ZVA.idleT = now + zR(4, 8);
      break;
    }
  }
}
function zvDam(e) {
  let t = 0;
  const D = e.zDam || {};
  for (const k in D) t += D[k] || 0;
  return t;
}
function zvTorn(m) {
  let n = 0;
  for (const j of m.joints || []) if (j.torn) n++;
  return n;
}
G.voices = { ZVA, ZV, zvPlay, zvMake, zvTraits, zvAt }; // for checking from outside the page
