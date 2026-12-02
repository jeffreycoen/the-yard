// app.js, part: the signs on screen that he is hurt or sick. The parts are joined in the order src/sources.json lists and share one scope.

// ---------------- frame ----------------
// THE SIGNS THAT IT HURT HIM (version 60): read from the game's own record of each wound (s.hurt), never deciding anything. A bite or a scratch that broke the skin
// flashes the screen's edges red, snaps a jaw or rakes claw marks across the middle, names the part in large letters and sounds a sting; cloth that held shows
// small. While he is infected a red countdown sits under the top bar, and it jumps when a bite or a scratch takes time off it.
function hurtArt(k) {
  const el = $('hurtart');
  if (!el) return;
  let h = '';
  if (k === 'bite') {
    const teeth = (y, d) => {
      let p = '';
      for (let i = 0; i < 7; i++) {
        const x = 40 + i * 20;
        p += 'M' + (x - 8) + ' ' + y + 'L' + x + ' ' + (y + d) + 'L' + (x + 8) + ' ' + y + 'Z';
      }
      return p;
    };
    h =
      '<svg viewBox="0 0 200 200"><g class="jt"><path d="M20 70Q100 30 180 70L180 92Q100 60 20 92Z" fill="#5a0b0b"/><path d="' +
      teeth(88, 22) +
      '" fill="#f1e9d2" stroke="#3a0505" stroke-width="1.5"/></g><g class="jb"><path d="M20 130Q100 170 180 130L180 108Q100 140 20 108Z" fill="#5a0b0b"/><path d="' +
      teeth(112, -22) +
      '" fill="#f1e9d2" stroke="#3a0505" stroke-width="1.5"/></g></svg>';
  } else {
    h = '<svg viewBox="0 0 200 200">';
    for (let i = 0; i < 4; i++)
      h +=
        '<path class="cl" d="M' +
        (40 + i * 30) +
        ' 20Q' +
        (70 + i * 30) +
        ' 100 ' +
        (60 + i * 30) +
        ' 185" fill="none" stroke="' +
        (k === 'held' ? '#d8d2c4' : '#d10f0f') +
        '" stroke-width="' +
        (k === 'held' ? 4 : 9) +
        '" stroke-linecap="round"/>';
    h += '</svg>';
  }
  el.innerHTML = h;
}
function hurtShow(g) {
  const s = g.s,
    H = s.hurt;
  if (!H || !H.length) return;
  for (const h of H) {
    if (h.shown) continue;
    h.shown = 1;
    if (s.steps - h.at > 120) continue; /* old ones from a loaded game stay quiet */
    const fx = $('hurtfx'),
      lb = $('hurtlbl'),
      big = h.k === 'bite' || h.k === 'scratch' || h.k === 'infected' || h.k === 'faster';
    const txt =
      h.k === 'bite'
        ? 'BITTEN<small>' + h.part + '</small>'
        : h.k === 'scratch'
          ? 'SCRATCHED<small>' + h.part + ' · skin broken</small>'
          : h.k === 'held'
            ? 'SCRATCH<small>' + h.part + ' · the cloth held</small>'
            : h.k === 'infected'
              ? 'INFECTED<small>you turn in ' + Math.round(h.T / 60) + ' minutes · medicine stops it</small>'
              : h.k === 'faster'
                ? '−' + h.dt + ' s<small>the infection is faster</small>'
                : null;
    if (!txt) continue;
    const later = h.k === 'infected' || h.k === 'faster' ? 900 : 0; /* the infection's own label follows the wound's */
    setTimeout(() => {
      lb.innerHTML = txt;
      lb.className = '';
      void lb.offsetWidth;
      lb.className = big ? 'on' : 'on soft';
      if (h.k === 'faster') {
        const c = $('sickc');
        c.className = '';
        void c.offsetWidth;
        c.className = 'bump';
      }
    }, later);
    if (h.k === 'bite' || h.k === 'scratch' || h.k === 'held') {
      hurtArt(h.k);
    }
    if (big && h.k !== 'faster') {
      fx.className = '';
      void fx.offsetWidth;
      fx.className = 'on';
      try {
        tone(h.k === 'bite' ? 180 : 420, h.k === 'bite' ? 60 : 160, 0.35, 'sawtooth', 0.12);
        tone(90, 45, 0.5, 'sine', 0.2, 0.05);
      } catch (e) {}
    }
  }
}
function sickShow(g) {
  const c = $('sickc');
  if (!c) return;
  const o = Gm.op(g);
  const T = o && Gm.alive(o) && o.sickT != null ? o.sickT : null;
  if (T == null) {
    c.style.display = 'none';
    return;
  }
  c.style.display = 'block';
  const mb = $('menu');
  if (mb && mb.style.top) c.style.top = mb.style.top;
  /* level with the Menu button, between it and the map */ const t = Math.max(0, Math.ceil(T)),
    txt = '<small>INFECTED · TURNS IN</small>' + Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  if (c._t !== txt) {
    c.innerHTML = txt;
    c._t = txt;
  }
}
const FRAMEB = 16; // ms of game steps a frame may spend before it lets the rest go (version 71; 30 before version 171, Jeff's card "Let game time slow a little when physics is heavy, for smoother frames?": heavy moments now play a little slower instead of the picture dropping to 19 frames a second). The steps themselves are the same; only how many run per frame changes
