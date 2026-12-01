// app.js, part: item icons, the kit and container screens. The parts are joined in the order src/sources.json lists and share one scope.
// ---- INVENTORY SCREENS: drawn item icons in slots, counts and wear on the icon, a detail bar for the picked thing.
// One layout for Rook's own inventory and for an opened container (its slots above his), built so a trader can be the other side later.
const ICO = {
  // painted item pictures, 64 x 64; gradients in ICODEFS. One dark outline round every shape.
  rifle:
    '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-wood)" d="M3 31L22 28H27V36L20 37L9 44H4Z"/><rect fill="url(#st-dark)" x="26" y="26" width="15" height="8" rx="1"/><rect fill="url(#st-steel)" x="40" y="27.5" width="22" height="3.2"/><path fill="url(#st-wood)" d="M39 31H54L52 35H39Z"/><path fill="none" d="M30 34q1 5 5 4l1-4"/><rect fill="url(#st-dark)" x="33" y="34" width="4" height="4"/></g><path d="M41 28.3h20" stroke="#fff" stroke-opacity=".4" stroke-width=".8"/><path d="M6 31.5l15-2.8" stroke="#fff" stroke-opacity=".25" stroke-width="1"/>',
  hunt: '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-wood)" d="M3 32L22 29H27V37L20 38L9 45H4Z"/><rect fill="url(#st-dark)" x="26" y="27" width="16" height="8" rx="1"/><rect fill="url(#st-steel)" x="41" y="28.5" width="21" height="3.4"/><path fill="url(#st-wood)" d="M40 32H55L53 36H40Z"/><rect fill="url(#st-dark)" x="25" y="19" width="19" height="5.5" rx="2.5"/><rect fill="url(#st-dark)" x="29" y="24" width="3" height="3"/><rect fill="url(#st-dark)" x="37" y="24" width="3" height="3"/><path fill="none" d="M30 35q1 5 5 4l1-4"/></g><path d="M42 29.3h19M27 20.4h15" stroke="#fff" stroke-opacity=".4" stroke-width=".8"/><circle cx="43.5" cy="21.7" r="1.3" fill="#7fc7d9" opacity=".8"/>',
  pistol:
    '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-wood)" d="M12 31L24 29L26 33L22 51H12L15 37Z"/><path fill="url(#st-dark)" d="M14 22L10 16L13 15L19 22H30V33H24L22 29L14 31Z"/><rect fill="url(#st-steel)" x="24" y="20" width="12" height="13" rx="2"/><rect fill="url(#st-dark)" x="35" y="19" width="25" height="3"/><rect fill="url(#st-steel)" x="35" y="22" width="25" height="6"/><rect fill="url(#st-dark)" x="57" y="16.5" width="2.5" height="3"/><path fill="none" d="M22 33q0 7 7 6v-6"/></g><path d="M24.5 25h11M24.5 29h11" stroke="#000" stroke-opacity=".35"/><path d="M36 23.2h23" stroke="#fff" stroke-opacity=".45" stroke-width=".8"/><circle cx="17" cy="41" r="1" fill="#d9c79a"/>',
  shotgun:
    '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-wood)" d="M3 32L24 29H28V37L21 38L10 45H4Z"/><rect fill="url(#st-dark)" x="27" y="26" width="12" height="10" rx="1"/><rect fill="url(#st-steel)" x="38" y="25.5" width="24" height="3.2"/><rect fill="url(#st-steel)" x="38" y="28.7" width="24" height="3.2"/><path fill="url(#st-wood)" d="M40 32H54L52 36.5H40Z"/><path fill="none" d="M30 36q1 5 5 4l1-4"/></g><path d="M39 26.3h22" stroke="#fff" stroke-opacity=".45" stroke-width=".8"/><path d="M6 32.5l16-2.6" stroke="#fff" stroke-opacity=".25"/>',
  xbow: '<path d="M44 9Q59 32 44 55" fill="none" stroke="#0a0c0e" stroke-width="5.5" stroke-linecap="round"/><path d="M44 9Q59 32 44 55" fill="none" stroke="url(#st-dark)" stroke-width="3" stroke-linecap="round"/><path d="M44 9L31 31.5L44 55" fill="none" stroke="#e8e2d0" stroke-width="1"/><g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-wood)" d="M4 35L14 31H52V36H22L12 43H5Z"/><path fill="none" d="M24 36q0 5 4 5"/></g><path d="M27 30H58" stroke="url(#st-steel)" stroke-width="1.8"/><path d="M61 30l-4.5-2.4v4.8z" fill="url(#st-brass)" stroke="#0a0c0e" stroke-width=".8"/><path d="M27 30l-3-3M27 30l-3 3" stroke="#c33a2e" stroke-width="1.6"/>',
  knife:
    '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-dark)" d="M5 52L19 38L26 45L12 59Z"/><path fill="url(#st-steel)" d="M16 35L29 48L32 45L19 32Z"/><path fill="url(#st-steel)" d="M23 38L51 9Q57 4 59 5Q57 13 29 44Z"/></g><path d="M29 44Q49 25 58.5 6" stroke="#fff" stroke-opacity=".7" stroke-width="1" fill="none"/><path d="M26 40L50 15" stroke="#000" stroke-opacity=".25" stroke-width="1.2"/><circle cx="13" cy="48" r="1.4" fill="#c9ced2"/><circle cx="18" cy="43" r="1.4" fill="#c9ced2"/>',
  hatchet:
    '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-wood)" d="M9 58L14 61L41 15L36 12Z"/><path fill="url(#st-steel)" d="M29 9L44 17L50 12Q59 23 52 36L44 27L37 23Z"/></g><path d="M51 13Q57.5 23 52 35" stroke="#fff" stroke-opacity=".65" stroke-width="1.1" fill="none"/><path d="M14 55L36 17" stroke="#fff" stroke-opacity=".2" stroke-width="1.2"/>',
  pipe: '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-steel)" d="M8 51L46 13L54 21L16 59Z"/><ellipse cx="50" cy="17" rx="5.7" ry="2.8" transform="rotate(-45 50 17)" fill="url(#st-dark)"/><path fill="none" d="M13 46l8 8M40 19l8 8M42 17l8 8"/></g><path d="M11 50L47 14" stroke="#fff" stroke-opacity=".45" stroke-width="1.1"/>',
  crowbar:
    '<path d="M10 56L44 14Q49 8 54 11Q57 14 53 18" fill="none" stroke="#0a0c0e" stroke-width="7" stroke-linecap="round"/><path d="M10 56L44 14Q49 8 54 11Q57 14 53 18" fill="none" stroke="url(#st-red)" stroke-width="4.4" stroke-linecap="round"/><path d="M11 56l-5.5 2" stroke="#0a0c0e" stroke-width="5" stroke-linecap="round"/><path d="M11 56l-5.5 2" stroke="url(#st-steel)" stroke-width="2.6" stroke-linecap="round"/><path d="M12 52L42 15" stroke="#fff" stroke-opacity=".35" stroke-width="1"/>',
  bandage:
    '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-cloth)" d="M14 44Q24 54 44 50L57 52L55 59L41 57Q22 61 11 48Z"/><rect fill="url(#st-cloth)" x="12" y="16" width="27" height="30" rx="4"/><ellipse cx="39" cy="31" rx="7" ry="15" fill="#f1ebdc"/></g><ellipse cx="39" cy="31" rx="4" ry="9.5" fill="none" stroke="#bfb59c"/><ellipse cx="39" cy="31" rx="1.6" ry="4" fill="#9c927a"/><path d="M15 24h20M15 30h20M15 36h20" stroke="#bfb59c" stroke-opacity=".7"/>',
  med: '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><rect fill="url(#st-orange)" x="18" y="20" width="28" height="37" rx="3"/><rect fill="url(#st-cloth)" x="16" y="9" width="32" height="12" rx="2"/><rect fill="#f4efe2" x="18" y="30" width="28" height="17"/></g><path d="M20 11v8M24 11v8M28 11v8M32 11v8M36 11v8M40 11v8M44 11v8" stroke="#9c927a"/><path d="M30 32.5h4v4.5h4.5v4H34v4.5h-4V41h-4.5v-4H30z" fill="#c33a2e"/><path d="M21 22v32" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"/>',
  food: '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-tin)" d="M14 16V54Q32 60 50 54V16Z"/><path fill="url(#st-red)" d="M14 24V46Q32 51 50 46V24Q32 29 14 24Z"/><ellipse cx="32" cy="16" rx="18" ry="5" fill="url(#st-tin)"/></g><path d="M14 31Q32 36 50 31V38Q32 43 14 38Z" fill="#e8d9a8"/><ellipse cx="32" cy="16" rx="14" ry="3.4" fill="none" stroke="#7b848b"/><path d="M18 20V52" stroke="#fff" stroke-opacity=".4" stroke-width="1.5"/>',
  fuel: '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-red)" d="M13 19H43L51 27V57H13Z"/><path fill="url(#st-dark)" d="M45 21L52 14L56 18L49 25Z"/></g><path d="M18 19V11H36V19" fill="none" stroke="#0a0c0e" stroke-width="5"/><path d="M18 19V11H36V19" fill="none" stroke="url(#st-red)" stroke-width="2.6"/><path d="M19 27L45 51M45 27L19 51" stroke="#000" stroke-opacity=".3" stroke-width="3"/><path d="M16 22V54" stroke="#fff" stroke-opacity=".3" stroke-width="1.5"/>',
  info: '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="#bfb393" d="M9 15L35 10L42 52L16 58Z"/><path fill="url(#st-paper)" d="M15 9H41L51 19V57H15Z"/><path fill="#a89c78" d="M41 9V19H51Z"/></g><path d="M20 26h24M20 32h24M20 38h19M20 44h22" stroke="#6a5f45" stroke-width="1.5"/><circle cx="42" cy="49" r="5" fill="none" stroke="#c33a2e" stroke-width="1.5" opacity=".8"/><path d="M23 6v11q0 3 3 3t3-3V9" fill="none" stroke="#a9b0b4" stroke-width="1.5"/>',
  ammo: '<g stroke="#0a0c0e" stroke-width="1.2" stroke-linejoin="round"><path fill="url(#st-copper)" d="M12 30V22Q16.5 11 21 22V30Z"/><rect fill="url(#st-brass)" x="12" y="29" width="9" height="25"/><path fill="url(#st-copper)" d="M27.5 30V22Q32 11 36.5 22V30Z"/><rect fill="url(#st-brass)" x="27.5" y="29" width="9" height="25"/><path fill="url(#st-copper)" d="M43 30V22Q47.5 11 52 22V30Z"/><rect fill="url(#st-brass)" x="43" y="29" width="9" height="25"/></g><path d="M14 31v21M29.5 31v21M45 31v21" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/><path d="M12 51h9M27.5 51h9M43 51h9" stroke="#000" stroke-opacity=".3"/>',
  bottle:
    '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-glass)" d="M27 7H37V19Q46 24 46 33V56Q46 59 43 59H21Q18 59 18 56V33Q18 24 27 19Z"/><rect fill="url(#st-dark)" x="26" y="4" width="12" height="4.5" rx="1"/></g><rect x="18.7" y="37" width="26.6" height="10" fill="#d9d2bc" opacity=".75"/><path d="M23 30V55" stroke="#fff" stroke-opacity=".5" stroke-width="2.2" stroke-linecap="round"/>',
  brick:
    '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="#c4704f" d="M5 27L21 17H59L43 27Z"/><path fill="url(#st-brick)" d="M5 27H43V47H5Z"/><path fill="#7a3522" d="M43 27L59 17V37L43 47Z"/></g><ellipse cx="20" cy="22" rx="3.5" ry="1.6" fill="#5a2516"/><ellipse cx="32" cy="22" rx="3.5" ry="1.6" fill="#5a2516"/><ellipse cx="44" cy="22" rx="3.5" ry="1.6" fill="#5a2516"/><path d="M9 33h3M17 40h2M28 31h3M35 42h3" stroke="#e2a184" stroke-opacity=".6"/>',
  flare:
    '<circle cx="51" cy="13" r="10" fill="url(#st-glow)"/><g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-red)" d="M8 55L41 22L48 29L15 62Z"/><path fill="url(#st-dark)" d="M41 22L45 18L52 25L48 29Z"/></g><path d="M20 43l7 7" stroke="#e8d9a8" stroke-width="2.5"/><path d="M51 13l7-5M51 13l8 2M51 13l1-9M51 13l-6-5" stroke="#ffd27a" stroke-width="1.5" stroke-linecap="round"/><path d="M11 53L42 22" stroke="#fff" stroke-opacity=".3"/>',
  petrol:
    '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="#bcd6cf" fill-opacity=".35" d="M27 15H37V23Q46 28 46 36V57Q46 60 43 60H21Q18 60 18 57V36Q18 28 27 23Z"/><path fill="url(#st-orange)" fill-opacity=".85" d="M18.7 38H45.3V57Q45.3 59.3 43 59.3H21Q18.7 59.3 18.7 57Z"/><path fill="url(#st-cloth)" d="M28 2Q35 7 31 11Q37 15 34 18H26Q23 10 28 2Z"/></g><path d="M23 33V56" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>',
  pipeb:
    '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><rect fill="url(#st-steel)" x="11" y="22" width="38" height="20"/><rect fill="url(#st-dark)" x="6" y="20" width="7" height="24" rx="1.5"/><rect fill="url(#st-dark)" x="47" y="20" width="7" height="24" rx="1.5"/><rect fill="#3a3a2c" x="25" y="22" width="9" height="20"/></g><path d="M54 31Q61 27 58 19Q56 12 61 9" fill="none" stroke="#d9c79a" stroke-width="1.6"/><path d="M12 25.5h12M35 25.5h12" stroke="#fff" stroke-opacity=".45"/>',
  ar: '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="url(#st-dark)" d="M3 27H14L17 30V38H10L5 41H3Z"/><rect fill="url(#st-dark)" x="16" y="25" width="24" height="10" rx="1.5"/><rect fill="url(#st-dark)" x="20" y="20" width="14" height="5" rx="1"/><path fill="url(#st-dark)" d="M24 35H31L33 50L27 51Z"/><path fill="url(#st-dark)" d="M35 35H39L40 45H36Z"/><rect fill="url(#st-steel)" x="40" y="27" width="12" height="6"/><rect fill="url(#st-dark)" x="51" y="28.5" width="10" height="3"/><rect fill="url(#st-dark)" x="56" y="24" width="2" height="5"/></g>',
  gren: '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><ellipse fill="url(#st-glass)" cx="30" cy="40" rx="15" ry="17"/><path fill="none" stroke="#1f4a33" stroke-width="1" d="M16 34H44M15 42H45M18 50H42"/><rect fill="url(#st-steel)" x="24" y="17" width="12" height="9" rx="1"/><path fill="url(#st-steel)" d="M36 19L50 24L50 40L46 41L45 27L36 25Z"/><circle fill="none" stroke="url(#st-brass)" stroke-width="2.4" cx="20" cy="16" r="5.5"/></g>',
  // (version 132) a large carton folded flat: two panels of brown board, a crease between, a strip of tape
  cbox: '<g stroke="#0a0c0e" stroke-width="1.3" stroke-linejoin="round"><path fill="#8a6a42" d="M6 22L34 14L58 22L30 30Z"/><path fill="#a27f52" d="M6 22L30 30V52L6 44Z"/><path fill="#76582f" d="M30 30L58 22V44L30 52Z"/></g><path d="M18 26L46 18" stroke="#c9b48a" stroke-width="3" opacity=".7"/><path d="M30 31V51" stroke="#4d381c" stroke-width="1" opacity=".8"/><path d="M10 30L26 35M10 37L22 41" stroke="#5a4222" stroke-width=".8" opacity=".6"/>',
  empty: '',
};
const ICODEFS =
  '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
  [
    // (version 105) worn, dull paint: greyed steel, dark oiled wood, rust, dirty cloth. The bright toy colours read as cartoons.
    ['st-steel', '#9aa09f', '#5d6261', '#33373a'],
    ['st-dark', '#45484a', '#26292b', '#141617'],
    ['st-wood', '#7c5a3c', '#5b402a', '#3a2919'],
    ['st-brass', '#b49a5e', '#8a7034', '#574420'],
    ['st-copper', '#a77a56', '#7d5233', '#4b2f1c'],
    ['st-red', '#8e4a3c', '#6c3329', '#401d17'],
    ['st-cloth', '#c9c2ae', '#aaa18a', '#7f7763'],
    ['st-glass', '#6f8a72', '#435c48', '#26362a'],
    ['st-paper', '#c7bc9c', '#ab9f7d', '#7f7458'],
    ['st-brick', '#8e5642', '#6d3e2d', '#46271c'],
    ['st-tin', '#b4b6b1', '#8a8c87', '#5d5f5b'],
    ['st-orange', '#b07b45', '#8a5a2c', '#5a3818'],
  ]
    .map(
      (c) =>
        '<linearGradient id="' +
        c[0] +
        '" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="' +
        c[1] +
        '"/><stop offset=".5" stop-color="' +
        c[2] +
        '"/><stop offset="1" stop-color="' +
        c[3] +
        '"/></linearGradient>',
    )
    .join('') +
  // (version 105) grime over every picture: fine grit and larger stains, clipped to the shapes
  '<filter id="st-grime" filterUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">' +
  '<feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="7" result="n1"/>' +
  '<feColorMatrix in="n1" type="matrix" values="0 0 0 0 .1  0 0 0 0 .09  0 0 0 0 .07  0 0 0 -1.5 .82" result="grit"/>' +
  '<feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="3" seed="3" result="n2"/>' +
  '<feColorMatrix in="n2" type="matrix" values="0 0 0 0 .16  0 0 0 0 .12  0 0 0 0 .08  0 0 0 -2.2 1.15" result="stain"/>' +
  '<feMerge result="dirt"><feMergeNode in="stain"/><feMergeNode in="grit"/></feMerge>' +
  '<feComposite in="dirt" in2="SourceGraphic" operator="in" result="d2"/>' +
  '<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="d2"/></feMerge></filter>' +
  '<radialGradient id="st-glow"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".95"/><stop offset=".5" stop-color="#ff8a3a" stop-opacity=".45"/><stop offset="1" stop-color="#ff5a1a" stop-opacity="0"/></radialGradient></defs></svg>';
const ICOW = {
  p45: 'pistol',
  ar: 'ar',
  snp: 'rifle',
  r22: 'rifle',
  hunt: 'hunt',
  rev: 'pistol',
  shot: 'shotgun',
  xbow: 'xbow',
  knife: 'knife',
  pipe: 'pipe',
  hatchet: 'hatchet',
};
function icoOf(it) {
  return it.k === 'wpn'
    ? ICOW[it.id]
    : it.k === 'tool'
      ? it.t
      : it.k === 'ammo'
        ? ICO['a_' + it.a]
          ? 'a_' + it.a
          : 'ammo'
        : it.k === 'thr'
          ? it.t
          : it.k === 'mat'
            ? 'm_' + it.m
            : it.k === 'book'
              ? 'book'
              : it.k === 'trap'
                ? 't_' + it.t
                : it.k;
}
function svgI(n) {
  if (!document.getElementById('st-steel')) document.body.insertAdjacentHTML('beforeend', ICODEFS);
  if (typeof IADEFS === 'string' && !document.getElementById('ia-gm'))
    document.body.insertAdjacentHTML('beforeend', IADEFS);
  const I = ICO[n];
  if (I && I.v) return '<svg viewBox="' + I.v + '" class="ic ia">' + I.d + '</svg>'; // (version 115) the redrawn pictures (item-art.js)
  return '<svg viewBox="0 0 64 64" class="ic"><g filter="url(#st-grime)">' + (I || '') + '</g></svg>';
}
function catOf(it) {
  return it.k === 'wpn'
    ? 'cw'
    : it.k === 'tool'
      ? it.t === 'bandage'
        ? 'cm'
        : 'ct'
      : it.k === 'med'
        ? 'cm'
        : it.k === 'ammo'
          ? 'ca'
          : it.k === 'thr' || it.k === 'trap' || it.k === 'cbox'
            ? 'cx'
            : it.k === 'book'
              ? 'ct'
              : 'cg';
}
// wear: 0 to 1 left, or -1 for things that do not wear
function wearOf(it) {
  if (it.k === 'wpn') {
    const W = Gm.WPN[it.id];
    return W.c === 'gun' ? -1 : it.dur / Math.max(1, W.dur | 0);
  }
  if (it.k === 'tool') return it.u / Gm.TOOL[it.t].dur;
  if (it.k === 'cbox') return 1 - it.wear; // (version 132) what the board has left in it
  return -1;
}
function slot(it, key, sel, cls) {
  if (!it) return '<div class="sl e' + (cls ? ' ' + cls : '') + '"></div>';
  const w = wearOf(it),
    bar =
      w >= 0
        ? '<u style="width:' +
          Math.round(Math.max(0.04, Math.min(1, w)) * 100) +
          '%;background:' +
          (w > 0.5 ? '#7fd36a' : w > 0.25 ? '#e8b64c' : '#e2553f') +
          '"></u>'
        : '';
  return (
    '<button class="sl ' +
    catOf(it) +
    (sel === key ? ' on' : '') +
    (cls ? ' ' + cls : '') +
    '" data-s="' +
    key +
    '">' +
    svgI(icoOf(it)) +
    (cls && cls.indexOf('wide') >= 0 ? '<s>' + Gm.itemName(it) + '</s>' : '') +
    (it.n > 1 ? '<b>' + it.n + '</b>' : '') +
    bar +
    '</button>'
  );
}
// (version 105) what a thing is for, in plain sentences
function itemInfo(it) {
  const W = it.k === 'wpn' ? Gm.WPN[it.id] : null,
    K2 = A.g.s.kit;
  if (W) {
    if (W.c === 'gun')
      return K2.ammo[W.a] + ' ' + Gm.AMMON[W.a] + ' left. ' + noiseWords(it.id === 'r22' ? Gm.wpnNoise(it) : W.noise);
    const f = it.dur / Math.max(1, W.dur | 0);
    return (f > 0.75 ? 'In good shape.' : f > 0.35 ? 'Worn.' : 'Close to breaking.') + ' ' + noiseWords(W.noise | 0);
  }
  if (it.k === 'tool')
    return (
      it.u +
      ' ' +
      Gm.TOOL[it.t].unit +
      '. ' +
      ({
        crowbar: 'Forces open locked doors and lids.',
        bandage: 'Binds a bleeding wound.',
        hammer: 'Drives nails. Needed to make some things.',
        pliers: 'Cuts and twists wire. Needed to make some things.',
        spray: 'Seals bleeding wounds fast.',
        charge: 'Brings down a brick wall. Set it against the wall and get clear.',
      }[it.t] || '')
    );
  if (it.k === 'mat') return it.n + ' carried. Used for making things. It weighs nothing.';
  if (it.k === 'book') return (A.g.s.know.read[it.b] ? 'Read. ' : 'Not read yet. ') + Gm.BOOK[it.b].txt;
  if (it.k === 'cbox')
    return (
      (it.eq ? 'Equipped. PUT IT ON puts it over you. ' : 'Not equipped. Equip it to wear it. ') +
      Gm.boxLeftWords(it) +
      ' It weighs nothing.'
    );
  if (it.k === 'trap')
    return it.n + ' carried. Set it from the MAKE screen. It takes ' + Gm.TRAP[it.t].secs + ' seconds.';
  if (it.k === 'ammo') return it.n + ' rounds. They weigh nothing.';
  if (it.k === 'thr') return it.n + ' to throw. They weigh nothing.';
  return it.n + ' carried. Each one takes a pack slot.' + (it.k === 'med' ? ' Cures the infection from a bite.' : '');
}
// Rook's side: two ready slots, six pack slots (one per thing carried in the pack), a belt of things that take no slot
function rookSide(g, sel) {
  const s = g.s,
    o = Gm.op(g),
    K2 = s.kit,
    C = Gm.carried(g),
    cells = [],
    belt = [];
  C.forEach((it, i) => {
    if (it.k === 'wpn') cells.push([it, 'c' + i]);
    else if (
      it.k === 'tool' ||
      it.k === 'ammo' ||
      it.k === 'thr' ||
      it.k === 'mat' ||
      it.k === 'book' ||
      it.k === 'trap' ||
      it.k === 'cbox'
    )
      belt.push([it, 'c' + i]);
    else for (let u = 0; u < it.n; u++) cells.push([Object.assign({}, it, { n: 1 }), 'c' + i]);
  });
  let h =
    '<div class="ih"><span>' +
    unname((o.name || 'Rook').toUpperCase()) +
    '</span><em>PACK ' +
    (o.load | 0) +
    '/' +
    Gm.PACK.cap +
    (o.load > Gm.PACK.free ? ' · SLOWED' : '') +
    '</em></div>';
  h +=
    '<div class="rdy">' +
    (K2.ready.length > 2 ? [0, 1, 2] : [0, 1])
      .map((i) => {
        const wp = K2.ready[i];
        return (
          '<div class="rs"><i>' +
          (i + 1) +
          '</i>' +
          slot(
            wp
              ? {
                  k: 'wpn',
                  id: wp.id,
                  dur: wp.dur,
                  wear: wp.wear,
                  n: Gm.WPN[wp.id].c === 'gun' ? K2.ammo[Gm.WPN[wp.id].a] : 1,
                }
              : null,
            'r' + i,
            sel,
            'wide',
          ) +
          '</div>'
        );
      })
      .join('') +
    '</div>';
  h += '<div class="grid g6">';
  for (let i = 0; i < Gm.PACK.cap; i++)
    h += cells[i]
      ? slot(cells[i][0], cells[i][1], sel, i >= Gm.PACK.free ? 'hv' : '')
      : '<div class="sl e' + (i >= Gm.PACK.free ? ' hv' : '') + '"></div>';
  h += '</div>';
  h += '<div class="lab">BELT · NO SLOT</div><div class="grid g6">';
  for (let i = 0; i < Math.ceil(Math.max(6, belt.length) / 6) * 6; i++)
    h += belt[i] ? slot(belt[i][0], belt[i][1], sel) : '<div class="sl e"></div>';
  h += '</div>';
  return h;
}
function pickedOf(g, key, c) {
  // the thing a slot key names, and where it is
  if (!key) return null;
  const s = g.s,
    n = +key.slice(1);
  if (key[0] === 'r') {
    const wp = s.kit.ready[n];
    return wp ? { it: { k: 'wpn', id: wp.id, dur: wp.dur, wear: wp.wear, n: 1 }, where: 'ready', i: n } : null;
  }
  if (key[0] === 'c') {
    const it = Gm.carried(g)[n];
    return it ? { it, where: 'rook', i: n } : null;
  }
  if (key[0] === 'b' && c) {
    const it = Gm.boxItems(c)[n];
    return it ? { it, where: 'box', i: n } : null;
  }
  return null;
}
function invScreen(mode) {
  // mode: 'kit' or 'box'
  const g = A.g,
    s = g.s,
    o = Gm.op(g),
    ok = Gm.kitOk(g) && !A.replay,
    c = mode === 'box' ? Gm.openBox(g) : null;
  if (mode === 'box' && !c) {
    A.boxUp = false;
    return;
  }
  if (mode === 'box') A.boxUp = true;
  clearAim();
  chainClear();
  let p = pickedOf(g, A.isel, c);
  if (!p) A.isel = null;
  let h = '<div class="inv">' + ((c && c.t !== 'jeep') || !s.know ? '' : kitTabs('kit')); // (version 103) the jeep's trunk shows MAKE beside it
  if (c) {
    const L = Gm.boxItems(c);
    h +=
      '<div class="ih"><span>' +
      boxName(c).toUpperCase() +
      '</span><em>' +
      (L.length ? L.length + (L.length === 1 ? ' THING' : ' THINGS') : 'EMPTY') +
      '</em></div><div class="grid g6">';
    for (let i = 0; i < Math.max(6, L.length); i++)
      h += L[i] ? slot(L[i], 'b' + i, A.isel) : '<div class="sl e"></div>';
    h += '</div><div class="xf">▲ TAKE · PUT ▼</div>';
  }
  h += rookSide(g, A.isel);
  // the picked thing: its name, what it is, and what can be done with it
  h += '<div class="det">';
  const acts = [];
  if (p) {
    h +=
      '<div class="dt">' +
      svgI(icoOf(p.it)) +
      '<div><b>' +
      Gm.itemName(p.it) +
      (p.it.n > 1 ? ' × ' + p.it.n : '') +
      '</b><i>' +
      itemInfo(p.it) +
      '</i></div></div>';
    if (p.where === 'box')
      acts.push([
        'T',
        p.i,
        p.it.k === 'wpn' ||
        p.it.k === 'tool' ||
        p.it.k === 'ammo' ||
        p.it.k === 'thr' ||
        p.it.k === 'mat' ||
        p.it.k === 'book' ||
        p.it.k === 'trap' ||
        p.it.n === 1
          ? 'TAKE'
          : 'TAKE ONE',
      ]);
    if (p.where === 'rook' && p.it.k === 'cbox' && !s.hide && !A.replay) {
      // (version 132) equip it or put it away; (version 132) the equipped one is put on from here, never from USE
      if (p.it.eq && Gm.boxUse(g)) acts.push(['Z', 'PUT IT ON']);
      acts.push(['Z', p.it.id, 1, p.it.eq ? 'UNEQUIP' : 'EQUIP']);
    }
    if (p.where === 'rook' && c && p.it.k !== 'cbox')
      acts.push([
        'P',
        p.i,
        p.it.k === 'thr' ||
        (p.it.k !== 'wpn' &&
          p.it.k !== 'tool' &&
          p.it.k !== 'ammo' &&
          p.it.k !== 'mat' &&
          p.it.k !== 'book' &&
          p.it.k !== 'trap' &&
          p.it.n > 1)
          ? 'PUT ONE'
          : 'PUT',
      ]);
    if (p.where === 'rook' && p.it.k === 'wpn' && ok) {
      acts.push(['k', 0, p.it.pi, 'TO 1 · 1 AP']);
      acts.push(['k', 1, p.it.pi, 'TO 2 · 1 AP']);
      acts.push(['x', 1, p.it.pi, 'DROP']);
    }
    if (p.where === 'ready' && ok) acts.push(['x', 0, p.i, 'DROP']);
  } else
    h +=
      '<div class="dt"><div><b>' +
      (c ? 'Tap a thing' : 'Inventory') +
      '</b><i>' +
      (c
        ? 'Pick it, then Take or Put. Free while it is open.' +
          (c.hid && c.hid.length
            ? ' He has not been through all of it: close and search again.'
            : c.seen && c.hid
              ? ' Nothing more is hidden here.'
              : '')
        : 'Tap a thing to see it. Pack slots past the third slow him.') +
      '</i></div></div>';
  h +=
    '<div class="da">' +
    acts
      .map(
        (a, i) =>
          '<button data-a="' +
          i +
          '"' +
          (a[0] === 'k' && s.ap < 1 ? ' disabled' : '') +
          '>' +
          a[a.length - 1] +
          '</button>',
      )
      .join('') +
    (c ? '<button data-ta="1"' + (Gm.boxItems(c).length ? '' : ' disabled') + '>TAKE ALL</button>' : '') +
    (c && c.t === 'zdead' && Gm.studyT(g) === c ? '<button data-cut="1">CUT IT OPEN</button>' : '') +
    '<button data-cl="1" class="cl">CLOSE</button></div></div>';
  if (!c)
    h +=
      '<div class="sk">' +
      Object.keys(Gm.SKN)
        .map((k) => Gm.SKN[k] + ' <b>' + o.sk[k] + '</b>')
        .join(' · ') +
      '<br>' +
      Object.keys(Gm.SKW)
        .map((k) => Gm.SKW[k] + ' <b>' + o.sk[k] + '</b>')
        .join(' · ') +
      '</div>';
  h += '</div>';
  const m = modal(h);
  m.firstChild.classList.add('invc');
  const again = () => invScreen(mode);
  if (!c && s.know) tabWire(m);
  const cut = m.querySelector('[data-cut]');
  if (cut)
    cut.onclick = () => {
      A.isel = null;
      A.boxUp = false;
      startWork(['D']);
    };
  m.querySelectorAll('[data-s]').forEach(
    (b) =>
      (b.onclick = () => {
        A.isel = A.isel === b.dataset.s ? null : b.dataset.s;
        again();
      }),
  );
  m.querySelectorAll('[data-a]').forEach(
    (b) =>
      (b.onclick = () => {
        const a = acts[+b.dataset.a],
          cm = a.slice(0, a.length - 1);
        const swap = a[0] === 'k' || (a[0] === 'Z' && a.length === 2); // (version 132) putting the box on closes the kit
        if (swap) hideModal();
        if (doCmd(cm)) {
          refreshHUD();
          if (a[0] === 'Z') {
            // (version 132) equipped or put away: the box stays picked
          } else if (a[0] !== 'T' || !Gm.boxItems(c)[a[1]] || Gm.boxItems(c)[a[1]].k !== p.it.k) A.isel = null;
          if (a[0] === 'P') A.isel = Gm.carried(g)[a[1]] && Gm.carried(g)[a[1]].k === p.it.k ? A.isel : null;
        }
        if (!swap) again();
      }),
  );
  const ta = m.querySelector('[data-ta]');
  if (ta)
    ta.onclick = () => {
      let i = 0,
        n = 0;
      while (i < Gm.boxItems(c).length && n < 40) {
        n++;
        if (!doCmd(['T', i])) i++;
      }
      A.isel = null;
      refreshHUD();
      again();
    };
  m.querySelector('[data-cl]').onclick = () => {
    A.isel = null;
    if (c) {
      doCmd(['C']);
      A.boxUp = false;
    }
    hideModal();
    refreshHUD();
  };
}
function showKit() {
  A.isel = null;
  invScreen('kit');
}
function boxName(c) {
  if (Gm.placeName) return Gm.placeName(c) + (c.t === 'zdead' && c.life ? ' · ' + Gm.LIFEN[c.life] : '');
  return c.t === 'zdead'
    ? 'The body'
    : c.cab
      ? 'First aid cabinet'
      : c.door != null
        ? 'Locker'
        : c.tool
          ? 'Toolbox'
          : 'Crate';
}
function showBox() {
  A.isel = null;
  invScreen('box');
}
function showPick() {
  const s = A.g.s;
  const p = s.pick;
  let h = '<h2>' + (p.tier ? 'Clean work. Better kit.' : 'Objective done. Pick one.') + '</h2>';
  p.opts.forEach(([k, v], i) => {
    const u = Gm.UPG[k];
    h += '<button class="opt" data-i="' + i + '"><b>' + u.name + '</b><br>' + u.txt(v) + '</button>';
  });
  const m = modal(h);
  m.querySelectorAll('.opt').forEach(
    (b) =>
      (b.onclick = () => {
        hideModal();
        doCmd(['p', +b.dataset.i]);
      }),
  );
}
