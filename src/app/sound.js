// app.js, part: sound effects and music. The parts are joined in the order src/sources.json lists and share one scope.

// ---------------- audio (synthesized) ----------------
const AU = { ctx: null, on: true, music: true, mg: null, step: 0, next: 0, lvl: 0, hold: 0 };
function au() {
  if (!AU.ctx) {
    try {
      AU.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      AU.on = false;
    }
  }
  return AU.ctx;
}
/* slowed playback slows the world's sounds like a slowed recording: each lasts 1/rate as long and every pitch drops by the same factor; interface sounds (blip, radio, pick, tag) keep normal speed */
function tone(f0, f1, dur, type, vol, delay) {
  const c = au();
  if (!c || !AU.on) return;
  const r = AU.ui ? 1 : AU.rate || 1;
  f0 *= r;
  f1 *= r;
  dur /= r;
  delay = (delay || 0) / r;
  const t = c.currentTime + delay;
  const o = c.createOscillator(),
    g = c.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}
function noiseBurst(dur, vol, lp) {
  const c = au();
  if (!c || !AU.on) return;
  const n = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) * (1 - i / n);
  const s = c.createBufferSource();
  s.buffer = buf;
  const r = AU.ui ? 1 : AU.rate || 1;
  s.playbackRate.value = r;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = (lp || 900) * r;
  const g = c.createGain();
  g.gain.value = vol || 0.4;
  s.connect(f);
  f.connect(g);
  g.connect(c.destination);
  s.start();
}
const SFX = {
  blip: () => tone(1320, 990, 0.08, 'square', 0.05),
  radio: () => {
    tone(880, 880, 0.05, 'square', 0.04);
    tone(1175, 1175, 0.05, 'square', 0.04, 0.07);
  },
  noise: (r) => tone(220 + 900 / (1 + r), 120, 0.18, 'triangle', Math.min(0.12, 0.02 + r * 0.004)),
  sus: () => {
    tone(520, 780, 0.25, 'sine', 0.08);
  },
  alert: () => {
    tone(300, 1200, 0.18, 'sawtooth', 0.12);
    tone(1200, 1200, 0.3, 'square', 0.07, 0.18);
  },
  dart: () => tone(2400, 900, 0.07, 'sine', 0.05),
  shot: () => {
    noiseBurst(0.25, 0.5, 2200);
    tone(140, 50, 0.25, 'sine', 0.25);
  },
  blast: (near) => {
    const k = 0.6 + 0.4 * (near || 0);
    noiseBurst(0.16, 0.9 * k, 7000);
    noiseBurst(2.2, 0.95 * k, 420);
    tone(95, 26, 1.6, 'sine', 0.5 * k);
    tone(48, 22, 2.4, 'triangle', 0.3 * k, 0.06);
  } /* (version 74) a sharp crack, then a long low boom and rumble, louder near him */,
  fire: (k) => {
    if (!(k > 0.02)) return;
    noiseBurst(0.3, 0.16 * k, 500 + Math.random() * 300);
    if (Math.random() < 0.5) noiseBurst(0.03, 0.3 * k, 3500 + Math.random() * 3000);
  } /* (version 81) a fuel fire: a low roar in overlapping pieces and sharp crackles, louder near him */,
  glass: () => {
    noiseBurst(0.12, 0.4, 6500);
    tone(3100, 1700, 0.18, 'triangle', 0.1);
    tone(4300, 2600, 0.25, 'sine', 0.06, 0.04);
  } /* (version 81) a window going */,
  dash: () => tone(160, 90, 0.12, 'triangle', 0.06),
  bell: () => {
    // (version 185) the barn's iron bell: a struck partial set (hum, prime, tierce, quint, nominal) ringing down over three seconds
    for (const [f, v, d] of [
      [196, 0.09, 3.2],
      [392, 0.12, 2.6],
      [466, 0.07, 2.2],
      [587, 0.05, 1.8],
      [784, 0.06, 1.4],
    ])
      tone(f, f * 0.995, d, 'sine', v);
    noiseBurst(0.03, 0.12, 3000);
  },
  pick: () => {
    tone(660, 660, 0.08, 'sine', 0.08);
    tone(990, 990, 0.12, 'sine', 0.08, 0.09);
  },
  pfft: () => {
    noiseBurst(0.09, 0.22, 3200);
    tone(900, 300, 0.06, 'sine', 0.05);
  },
  thud: (imp) => {
    const v = Math.min(0.3, 0.04 + imp * 0.004);
    tone(Math.max(55, 150 - imp), 38, 0.13, 'sine', v);
    if (imp > 25) noiseBurst(0.07, Math.min(0.35, imp * 0.006), 700);
  },
  down: () => {
    tone(220, 70, 0.22, 'triangle', 0.16);
    tone(110, 45, 0.3, 'sine', 0.2, 0.03);
  },
  grab: () => {
    noiseBurst(0.06, 0.2, 500);
    tone(180, 120, 0.09, 'triangle', 0.08);
  },
  bark: () => {
    tone(310, 260, 0.06, 'square', 0.035);
    tone(360, 300, 0.07, 'square', 0.035, 0.07);
  },
  tag: () => {
    tone(1500, 1500, 0.05, 'sine', 0.06);
    tone(2000, 2000, 0.08, 'sine', 0.06, 0.06);
  },
};
for (const k of ['blip', 'radio', 'pick', 'tag']) {
  const f = SFX[k];
  SFX[k] = (...a) => {
    AU.ui = true;
    try {
      f(...a);
    } finally {
      AU.ui = false;
    }
  };
}
// ---------------- music: a low drone and a pulse that climbs with the station's mood (0 unseen, 1 caution, 2 search, 3 alert) ----------------
function mnote(f, dur, type, vol, at, lp) {
  const c = AU.ctx,
    o = c.createOscillator(),
    g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, at);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  let n = o;
  if (lp) {
    const fl = c.createBiquadFilter();
    fl.type = 'lowpass';
    fl.frequency.value = lp;
    o.connect(fl);
    n = fl;
  }
  n.connect(g);
  g.connect(AU.mg);
  o.start(at);
  o.stop(at + dur + 0.05);
}
const SCALE = [110, 130.81, 146.83, 164.81, 196, 220, 261.63]; // A minor pentatonic
function musicTick() {
  const c = AU.ctx;
  if (!c || c.state !== 'running') return;
  if (!AU.mg) {
    AU.mg = c.createGain();
    AU.mg.gain.value = 0;
    AU.mg.connect(c.destination);
    AU.next = c.currentTime + 0.1;
  }
  AU.mg.gain.setTargetAtTime(AU.on && AU.music ? 0.55 : 0, c.currentTime, 0.3);
  if (A.mood > AU.lvl) {
    AU.lvl = A.mood;
    AU.hold = c.currentTime + 4;
  } else if (A.mood < AU.lvl && c.currentTime > AU.hold) {
    AU.lvl--;
    AU.hold = c.currentTime + 3;
  } // tension rises at once and falls slowly
  const L = AU.lvl,
    spb = 60 / [66, 84, 104, 132][L] / 4; // one sixteenth
  while (AU.next < c.currentTime + 0.25) {
    const t = AU.next,
      i = AU.step++,
      bar = i >> 4,
      k = i & 15;
    if (k === 0) {
      const r = [55, 55, 49, 51.91][bar & 3];
      mnote(r, spb * 16.5, 'sine', 0.2, t);
      mnote(r * 1.5, spb * 16.5, 'triangle', 0.035, t, 500);
    } // drone
    if (L === 0) {
      if (k === 0 || k === 10) mnote(SCALE[(bar * 3 + k) % 7] * 2, 1.8, 'sine', 0.035, t);
    }
    if (L >= 1) {
      if (k % 8 === 0) mnote(62, 0.16, 'sine', 0.28, t);
      if (k % 8 === 2) mnote(58, 0.14, 'sine', 0.16, t);
      if (k === 4 || k === 12) mnote(SCALE[(bar + k) % 5] * 2, 0.5, 'triangle', 0.04, t, 1200);
    } // heartbeat
    if (L >= 2) {
      if (k % 2 === 0) mnote(SCALE[[0, 0, 3, 0, 2, 0, 4, 3][k >> 1]], spb * 1.6, 'sawtooth', 0.07, t, 420);
      if (k % 4 === 2) mnote(7000, 0.03, 'square', 0.012, t);
    } // bass line and a tick
    if (L >= 3) {
      if (k % 4 === 0) mnote(48, 0.12, 'sine', 0.4, t);
      mnote(SCALE[[0, 5, 0, 4, 0, 5, 0, 6][k & 7]] * 2, spb * 0.9, 'square', 0.03, t, 1800);
      if (k === 0 && (bar & 1) === 0) mnote(880, 0.5, 'sawtooth', 0.03, t, 1500);
    } // drive
    AU.next += spb;
  }
}
setInterval(musicTick, 80);
