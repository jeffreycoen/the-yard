// app.js, part: the zombies' voices (moans, growls, snarls, shouts, screams, bellows, pain, effort, the lunge, the bite, the death rattle), generated in code. The parts are joined in the order src/sources.json lists and share one scope.

// HOW A VOICE IS BUILT (the method of coldsnap's sound engine: every sound made in code, placed by distance, arrival delay and left/right).
// The source-filter model of the voice (Fant 1960): a buzzing throat (a sawtooth at the pitch, plus one at half the pitch for the doubled, broken
// buzz of a ruined larynx, plus breath noise) is shaped by three resonances of the mouth and throat, the formants, which make the vowel. The vowel
// formants are the adult male averages of Peterson and Barney (1952). Growls and rattles are the buzz chopped 20 to 40 times a second (the slow,
// creaking vocal fry); screams carry "roughness", a loudness flutter of 30 to 150 times a second, which Arnal and others (Current Biology, 2015)
// measured as the band that marks human screams and makes them alarming. A soft clipper adds the grit of a torn throat.
// Design choices, not measured: every pitch, length, level and timing below, the half-pitch amounts, the grit, and how often each zombie speaks.
// The page only listens to the game here: it reads the zombies' state and never changes it, so play is the same with or without voices.

const VOW = {
  a: [730, 1090, 2440], // "father"
  ae: [660, 1720, 2410], // "cat": lips pulled back, a snarl
  uh: [640, 1190, 2390], // "cup"
  aw: [570, 840, 2410], // "law"
  oo: [300, 870, 2240], // "boot"
  eh: [530, 1840, 2480], // "bed"
  er: [490, 1350, 1690], // "bird"
};
// each kind: pitch path (pairs of time 0..1 and Hz at a voice scale of 1), length s, vowel from and to, rattle rate Hz and depth 0..1, half-pitch
// amount, breath, grit, level, and the attack s
const ZV = {
  moan: {
    f: [0, 105, 0.3, 112, 1, 78],
    dur: 1.9,
    v: ['aw', 'oo'],
    rr: 22,
    rd: 0.35,
    sub: 0.25,
    br: 0.35,
    gr: 1.5,
    vol: 0.28,
    at: 0.25,
  },
  growl: {
    f: [0, 72, 0.5, 80, 1, 64],
    dur: 1.15,
    v: ['uh', 'aw'],
    rr: 34,
    rd: 0.95,
    sub: 0.6,
    br: 0.3,
    gr: 4,
    vol: 0.5,
    at: 0.08,
  },
  snarl: {
    f: [0, 150, 0.25, 205, 1, 120],
    dur: 0.7,
    v: ['ae', 'uh'],
    rr: 58,
    rd: 0.75,
    sub: 0.45,
    br: 0.55,
    gr: 5,
    vol: 0.62,
    at: 0.03,
  },
  shout: {
    f: [0, 210, 0.3, 270, 1, 170],
    dur: 0.42,
    v: ['a', 'uh'],
    rr: 45,
    rd: 0.45,
    sub: 0.3,
    br: 0.3,
    gr: 3,
    vol: 0.7,
    at: 0.02,
  },
  scream: {
    f: [0, 330, 0.18, 690, 0.65, 640, 1, 380],
    dur: 1.25,
    v: ['a', 'ae'],
    rr: 85,
    rd: 0.85,
    sub: 0.35,
    br: 0.4,
    gr: 2.5,
    vol: 1,
    at: 0.02,
  },
  bellow: {
    f: [0, 120, 0.25, 175, 0.7, 160, 1, 95],
    dur: 1.45,
    v: ['a', 'aw'],
    rr: 40,
    rd: 0.65,
    sub: 0.6,
    br: 0.3,
    gr: 6,
    vol: 1,
    at: 0.04,
  },
  pain: {
    f: [0, 260, 0.15, 470, 1, 190],
    dur: 0.5,
    v: ['a', 'eh'],
    rr: 70,
    rd: 0.75,
    sub: 0.4,
    br: 0.45,
    gr: 3.5,
    vol: 0.8,
    at: 0.01,
  },
  effort: {
    f: [0, 118, 1, 92],
    dur: 0.3,
    v: ['uh', 'er'],
    rr: 30,
    rd: 0.55,
    sub: 0.4,
    br: 0.7,
    gr: 2.5,
    vol: 0.38,
    at: 0.02,
  },
  lunge: {
    f: [0, 380, 0.4, 820, 1, 560],
    dur: 0.55,
    v: ['ae', 'a'],
    rr: 110,
    rd: 0.9,
    sub: 0.3,
    br: 0.5,
    gr: 3,
    vol: 0.95,
    at: 0.01,
  },
  bite: {
    f: [0, 95, 0.4, 130, 1, 70],
    dur: 0.45,
    v: ['uh', 'er'],
    rr: 38,
    rd: 0.9,
    sub: 0.6,
    br: 0.6,
    gr: 6,
    vol: 0.7,
    at: 0.01,
    click: 1,
  },
  death: {
    f: [0, 110, 0.3, 80, 1, 42],
    dur: 1.6,
    v: ['aw', 'oo'],
    rr: 16,
    rd: 1,
    sub: 0.7,
    br: 0.75,
    gr: 4,
    vol: 0.55,
    at: 0.03,
  },
};
const ZVN = ['moan', 'growl', 'snarl', 'shout', 'scream', 'bellow', 'pain', 'effort', 'lunge', 'bite', 'death'];
const ZVA = { bus: null, buf: null, live: 0, cap: 6, shp: {}, st: {}, n: {} }; // n: how many of each kind have played (for checking)
// a zombie's own voice from the game's seed and its number, by a hash of its own (no draw from the game's random numbers): its pitch, the size of its
// throat (all formants scaled together), how broken the buzz is, and whether its surprise is a scream or a bellow
function zvTraits(seed, id) {
  let h = ((seed >>> 0) ^ Math.imul((id | 0) + 0x9e37, 0x85ebca6b)) >>> 0;
  const r = () => {
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
    h = (h ^ Math.imul(h ^ (h >>> 12), 0x297a2d39)) >>> 0;
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  };
  return {
    p: 0.78 + r() * 0.5,
    fm: 0.86 + r() * 0.22,
    rough: 0.8 + r() * 0.45,
    grit: 0.7 + r() * 0.7,
    bellow: r() < 0.45,
  };
}
function zvBus() {
  const c = au();
  if (!c) return null;
  if (!ZVA.bus) {
    const cm = c.createDynamicsCompressor();
    cm.threshold.value = -14;
    cm.ratio.value = 4;
    cm.knee.value = 10;
    ZVA.bus = c.createGain();
    ZVA.bus.gain.value = 0.55;
    ZVA.bus.connect(cm);
    cm.connect(c.destination);
    const n = Math.floor(c.sampleRate * 2),
      b = c.createBuffer(1, n, c.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    ZVA.buf = b;
  }
  return ZVA.bus;
}
function zvShaper(c, k) {
  const key = Math.round(k * 4);
  if (!ZVA.shp[key]) {
    const n = 1024,
      cv = new Float32Array(n),
      kk = key / 4;
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      cv[i] = Math.tanh(x * (1 + kk)) / Math.tanh(1 + kk);
    }
    ZVA.shp[key] = cv;
  }
  const w = c.createWaveShaper();
  w.curve = ZVA.shp[key];
  return w;
}
// play one voice. kind: a ZV name; tr: the zombie's traits; at: {g: gain 0..1, pan -1..1, lp: air lowpass Hz, delay s}
function zvPlay(kind, tr, at) {
  const c = au(),
    P = ZV[kind];
  if (!c || !AU.on || !P || c.state !== 'running' || ZVA.live >= ZVA.cap) return 0;
  const bus = zvBus();
  if (!bus) return 0;
  try {
    const r = AU.rate || 1,
      vr = 0.9 + Math.random() * 0.2,
      dur = (P.dur * vr) / r,
      t0 = c.currentTime + (at.delay || 0) + Math.random() * 0.03,
      t1 = t0 + dur,
      pitch = tr.p * r * (0.94 + Math.random() * 0.12);
    // the pitch path, with jitter (the small cycle-to-cycle wobble of a real throat, larger in a ruined one)
    const N = 48,
      fc = new Float32Array(N);
    let jt = 0;
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      let k = 0;
      while (k + 2 < P.f.length - 2 && P.f[k + 2] < u) k += 2;
      const ua = P.f[k],
        ub = P.f[k + 2],
        w = ub > ua ? Math.min(1, Math.max(0, (u - ua) / (ub - ua))) : 1,
        s = w * w * (3 - 2 * w);
      jt = jt * 0.7 + (Math.random() * 2 - 1) * 0.3;
      fc[i] = Math.max(25, (P.f[k + 1] + (P.f[k + 3] - P.f[k + 1]) * s) * pitch * (1 + jt * 0.05 * tr.rough));
    }
    const o1 = c.createOscillator(),
      o2 = c.createOscillator();
    o1.type = 'sawtooth';
    o2.type = 'sawtooth';
    o1.frequency.setValueCurveAtTime(fc, t0, dur);
    const fc2 = fc.map((v) => v * 0.5);
    o2.frequency.setValueCurveAtTime(fc2, t0, dur);
    const g2 = c.createGain();
    g2.gain.value = P.sub;
    // breath: noise high-passed above the buzz
    const ns = c.createBufferSource();
    ns.buffer = ZVA.buf;
    ns.loop = true;
    ns.loopStart = Math.random();
    const nh = c.createBiquadFilter();
    nh.type = 'highpass';
    nh.frequency.value = 600;
    const ng = c.createGain();
    ng.gain.value = P.br * 0.5;
    // the rattle: the whole throat sound chopped by a low wobble
    const src = c.createGain(),
      am = c.createGain(),
      lfo = c.createOscillator(),
      ld = c.createGain();
    src.gain.value = 0.35;
    const rd = Math.min(1, P.rd * tr.rough);
    am.gain.value = 1 - rd * 0.5;
    lfo.type = 'triangle';
    lfo.frequency.setValueAtTime(P.rr * r * (0.85 + Math.random() * 0.3), t0);
    lfo.frequency.linearRampToValueAtTime(P.rr * r * (0.8 + Math.random() * 0.4), t1);
    ld.gain.value = rd * 0.5;
    lfo.connect(ld);
    ld.connect(am.gain);
    o1.connect(src);
    o2.connect(g2);
    g2.connect(src);
    ns.connect(nh);
    nh.connect(ng);
    ng.connect(src);
    src.connect(am);
    const sh = zvShaper(c, P.gr * tr.grit);
    am.connect(sh);
    // the mouth: three formants gliding from one vowel to the next, scaled by the size of its throat
    const sum = c.createGain(),
      va = VOW[P.v[0]],
      vb = VOW[P.v[1]],
      fg = [1, 0.55, 0.3];
    for (let i = 0; i < 3; i++) {
      const bp = c.createBiquadFilter(),
        g = c.createGain();
      bp.type = 'bandpass';
      bp.Q.value = [5, 9, 12][i];
      bp.frequency.setValueAtTime(va[i] * tr.fm, t0);
      bp.frequency.linearRampToValueAtTime(vb[i] * tr.fm, t1);
      g.gain.value = fg[i];
      sh.connect(bp);
      bp.connect(g);
      g.connect(sum);
    }
    const body = c.createBiquadFilter(),
      bg = c.createGain();
    body.type = 'lowpass';
    body.frequency.value = 350;
    bg.gain.value = 0.35;
    sh.connect(body);
    body.connect(bg);
    bg.connect(sum);
    // the envelope and the place in the yard: level by distance, the air darkening far voices, left or right on the screen
    const env = c.createGain(),
      air = c.createBiquadFilter(),
      out = c.createGain();
    const atk = Math.max(0.005, P.at / r),
      v = P.vol * (at.g == null ? 1 : at.g) * (0.9 + Math.random() * 0.2);
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(v, t0 + atk);
    env.gain.setValueAtTime(v, Math.max(t0 + atk, t1 - dur * 0.35));
    env.gain.exponentialRampToValueAtTime(0.0001, t1);
    air.type = 'lowpass';
    air.frequency.value = at.lp || 12000;
    sum.connect(env);
    env.connect(air);
    air.connect(out);
    out.gain.value = 1;
    let tail = out;
    if (c.createStereoPanner) {
      const pn = c.createStereoPanner();
      pn.pan.value = Math.max(-1, Math.min(1, at.pan || 0));
      out.connect(pn);
      tail = pn;
    }
    tail.connect(bus);
    // the bite's teeth: a short hard click
    if (P.click) {
      const cs = c.createBufferSource(),
        cf = c.createBiquadFilter(),
        cg = c.createGain();
      cs.buffer = ZVA.buf;
      cs.loopStart = 0;
      cf.type = 'bandpass';
      cf.frequency.value = 2600;
      cf.Q.value = 2;
      const tc = t0 + 0.05 / r;
      cg.gain.setValueAtTime(0.0001, tc);
      cg.gain.linearRampToValueAtTime(1.2, tc + 0.003);
      cg.gain.exponentialRampToValueAtTime(0.0001, tc + 0.05);
      cs.connect(cf);
      cf.connect(cg);
      cg.connect(air);
      cs.start(tc);
      cs.stop(tc + 0.08);
    }
    for (const n of [o1, o2, ns, lfo]) {
      n.start(t0);
      n.stop(t1 + 0.05);
    }
    ZVA.live++;
    ZVA.n[kind] = (ZVA.n[kind] | 0) + 1;
    o1.onended = () => {
      ZVA.live = Math.max(0, ZVA.live - 1);
    };
    return dur;
  } catch (e) {
    return 0;
  }
}
// where a voice at x,z sounds from, heard at the survivor (or the middle of the screen): level falls with distance (full within 2 m), far voices lose
// their highs, sound arrives at 343 m/s, and the pan is the voice's side on the screen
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
    pan: side * Math.min(1, d / 1.5) * 0.85,
    lp: Math.max(1200, 12000 * Math.pow(Math.max(0, 1 - d / 70), 1.5)),
    delay: d / 343,
  };
}
// what each zombie says, read once a frame from the game's state: the moment it notices him (a scream or bellow when it comes from close by or from
// out of his sight, the surprise; a snarl otherwise), hurt, grabbing, biting, the lunge, a head kill, effort while it crawls, and between those its own
// sound for what it is doing: moans when unaware, growls and shouts while searching, growls and snarls while hunting, more often the closer it is
function zVoices(g) {
  if (!g || !g.s || !g.s.zw || !AU.on || A.ff || A.replay || !g.s.live) return;
  const c = AU.ctx;
  if (!c || c.state !== 'running') return;
  const now = c.currentTime,
    o = Gm.op(g),
    seen = A.zHidS;
  for (const e of Gm.zEnts(g)) {
    const m = Gm.zOf(g, e);
    if (!m) continue;
    let st = ZVA.st[e.id];
    if (!st || st.g !== g) {
      st = ZVA.st[e.id] = {
        g,
        tr: zvTraits(g.s.seed, e.id),
        zst: e.zst,
        down: e.st === ST.DOWN,
        dam: 0,
        torn: 0,
        grab: m.nGrab | 0,
        bite: m.nBite | 0,
        leap: m.leap ? m.leap.phase : null,
        busy: 0,
        next: now + 1 + Math.random() * 4,
      };
      st.dam = zvDam(e);
      st.torn = zvTorn(m);
    }
    const x = m.hull.pos.x * 0.25,
      z = m.hull.pos.z * 0.25,
      at = zvAt(x, z),
      say = (k, urgent) => {
        if (!urgent && now < st.busy) return;
        const d = zvPlay(k, st.tr, at);
        if (d) st.busy = now + d * 0.9 + at.delay;
      };
    // a head kill: the last sound, then silence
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
    if (dam > st.dam + 0.04 || torn > st.torn) ev = 'pain';
    if ((m.nBite | 0) > st.bite) ev = 'bite';
    else if ((m.nGrab | 0) > st.grab && !ev) ev = 'snarl';
    if (lp === 'drive' && st.leap !== 'drive') ev = 'lunge';
    if (e.zst === 'hunting' && st.zst !== 'hunting' && st.zst !== 'searching') {
      // it has just noticed him: the surprise is from close by, or from where he cannot see it
      const hid = seen ? seen.has(e.id) : o ? !Gm.seesZ(g, e) : false;
      ev = at.d < 5 || hid ? (st.tr.bellow ? 'bellow' : 'scream') : 'snarl';
    }
    st.dam = dam;
    st.torn = torn;
    st.grab = m.nGrab | 0;
    st.bite = m.nBite | 0;
    st.leap = lp;
    st.zst = e.zst;
    if (ev) {
      say(ev, true);
      st.next = now + 1.5 + Math.random() * 2;
      continue;
    }
    if (now < st.next) continue;
    const crawl = !!m._crawl || (G.mech.mechFallen && G.mech.mechFallen(m)),
      zs = e.zst || 'hunting';
    let k, gap;
    if (zs === 'unaware') {
      k = 'moan';
      gap = 6 + Math.random() * 9;
      if (at.d > 25) k = null;
    } else if (crawl) {
      k = Math.random() < 0.7 ? 'effort' : 'growl';
      gap = 0.9 + Math.random() * 1.3;
    } else if (zs === 'searching') {
      k = Math.random() < 0.65 ? 'growl' : 'shout';
      gap = 2.5 + Math.random() * 4;
    } else {
      k = at.d < 4 ? (Math.random() < 0.5 ? 'snarl' : 'growl') : Math.random() < 0.7 ? 'growl' : 'shout';
      gap = (at.d < 4 ? 1.1 : 1.8) + Math.random() * (at.d < 4 ? 1.4 : 2.6);
    }
    if (k) say(k, false);
    st.next = now + gap / (AU.rate || 1);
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
G.voices = { ZVA, ZV, zvPlay, zvTraits, zvAt }; // for checking from outside the page
