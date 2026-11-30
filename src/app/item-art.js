// app.js, part: the item pictures, drawn again to look like the real things (version 115). The parts are joined in the order src/sources.json lists and share one scope.
// Each picture is { v: its viewBox, d: the drawing }. No outlines: shapes are told apart by their own shading, the way light falls on metal, wood, glass and
// cloth. Long guns are drawn at their true proportions in a wide box (128 x 44), so they fill the wide ready slots and lie flat across a square one.
// Proportions follow the real things (a .45 pistol 216 x 140 mm, an assault rifle about 840 mm long, a jerry can 470 x 340 mm, and so on); colours are worn
// and dull. Anything not listed here keeps its older picture (inventory.js, craft-ui.js).
// ---- shared paint: gradients across a part (v: lit from above, h: lit from the left), a soft shadow, fine grain, gun checkering, gauze weave ----
const IAPAL = {
  gm: ['#70767a', '#3b3f42', '#1c1e20', '#2e3133'], // blued or anodised steel
  bk: ['#4a4d50', '#27292b', '#131415', '#202123'], // black polymer
  od: ['#71734f', '#4c4f34', '#2b2d1c', '#3b3d27'], // olive drab
  wd: ['#8f5d37', '#663a1d', '#40220f', '#55301a'], // walnut
  pn: ['#cfa772', '#ad8450', '#835e31', '#977042'], // pine and hickory
  br: ['#efd492', '#c49d4e', '#83621f', '#a48238'], // brass
  cu: ['#e2a37c', '#b06c43', '#6c391c', '#8c512f'], // copper jacket
  st: ['#dfe2e4', '#a2a8ac', '#61676b', '#848a8e'], // bright steel
  rd: ['#ae4634', '#842a1c', '#561810', '#6e2219'], // worn red paint
  gz: ['#f1ede3', '#d8d1bf', '#b0a68d', '#c4bca7'], // gauze and cloth
  cb: ['#c9a36c', '#a7824b', '#7a5c31', '#8d6c3f'], // cardboard
  gg: ['#8fb39a', '#4c7a5c', '#24442f', '#365a42'], // green glass
  am: ['#e3a453', '#ad6a1f', '#6a3b0c', '#86511a'], // amber
  tn: ['#d6d8d5', '#a7aaa6', '#737773', '#8b8e8a'], // tinplate
  al: ['#eceeee', '#bfc3c5', '#878c8f', '#a3a8ab'], // aluminium
  dt: ['#bfc2c3', '#919596', '#5f6365', '#76797b'], // duct tape
  rs: ['#94735a', '#6b4e38', '#45301f', '#5a3f2b'], // rust
  pk: ['#a98f73', '#86694d', '#5c4530', '#6f5640'], // paper and card
  cl: ['#8b8676', '#6c675a', '#4a463c', '#5a564a'], // dirty grey cloth
};
const IADEFS = (() => {
  let s = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>';
  for (const k in IAPAL) {
    const c = IAPAL[k],
      stops = '<stop offset="0" stop-color="' + c[0] + '"/><stop offset=".3" stop-color="' + c[1] + '"/><stop offset=".78" stop-color="' + c[2] + '"/><stop offset="1" stop-color="' + c[3] + '"/>';
    s += '<linearGradient id="ia-' + k + '" x1="0" y1="0" x2="0" y2="1">' + stops + '</linearGradient>';
    s += '<linearGradient id="ia-' + k + 'h" x1="0" y1="0" x2="1" y2="0">' + stops + '</linearGradient>';
    s += '<radialGradient id="ia-' + k + 'r" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="' + c[0] + '"/><stop offset=".45" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[2] + '"/></radialGradient>';
  }
  s +=
    '<filter id="ia-sh" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="1.3"/></filter>' +
    '<filter id="ia-n" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="2" seed="5" result="n"/>' +
    '<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.5 .6" result="g"/><feComposite in="g" in2="SourceGraphic" operator="in" result="g2"/>' +
    '<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="g2"/></feMerge></filter>' +
    '<pattern id="ia-chk" width="1.4" height="1.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H1.4M0 0V1.4" stroke="#140b05" stroke-width=".45" opacity=".75"/></pattern>' +
    '<pattern id="ia-weave" width="1.6" height="1.6" patternUnits="userSpaceOnUse"><path d="M0 .8H1.6M.8 0V1.6" stroke="#8f8571" stroke-width=".35" opacity=".55"/></pattern>' +
    '<pattern id="ia-rib" width="1.6" height="4" patternUnits="userSpaceOnUse"><path d="M.8 0V4" stroke="#0b0c0d" stroke-width=".55" opacity=".8"/></pattern>' +
    '</defs></svg>';
  return s;
})();
// small helpers that write SVG
const iaP = (d, f, x) => '<path d="' + d + '" fill="' + f + '"' + (x || '') + '/>';
const iaR = (x, y, w, h, f, r, ex) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (r ? ' rx="' + r + '"' : '') + ' fill="' + f + '"' + (ex || '') + '/>';
const iaL = (d, c, w, o) => '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '"' + (o != null ? ' stroke-opacity="' + o + '"' : '') + ' stroke-linecap="round" stroke-linejoin="round"/>';
const iaE = (cx, cy, rx, ry, f, ex) => '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + f + '"' + (ex || '') + '/>';
const iaSh = (cx, cy, rx, ry) => iaE(cx, cy, rx, ry || 1.4, '#000', ' opacity=".45" filter="url(#ia-sh)"');
const iaG = (k) => 'url(#ia-' + k + ')';
const iaHi = (d, o, w) => iaL(d, '#fff', w || 0.6, o == null ? 0.22 : o); // a highlight along an edge that faces the light
const iaGrain = (body) => '<g filter="url(#ia-n)">' + body + '</g>';

// ---- LONG GUNS (128 x 44) ----
// a bolt-action rifle: stock (wood, or olive synthetic), receiver, bolt, barrel; with a scope and a suppressor if asked
function iaRifle(o) {
  const sk = o.stock || 'wd',
    end = o.supp ? 92 : 121;
  let d = iaSh(62, 38, 58, 1.5);
  // the stock: butt, comb, a pistol-grip wrist, then the slim forend under the barrel
  d += iaGrain(
    iaP(
      'M3.2 16.2 L33 18 Q40 18.6 45 19.2 L' + (o.supp ? 88 : 84) + ' 19.2 Q' + (o.supp ? 90.5 : 86.5) + ' 19.4 ' + (o.supp ? 90.5 : 86.5) + ' 21.2 L' + (o.supp ? 90.5 : 86.5) + ' 22.4 Q' + (o.supp ? 90.5 : 86.5) + ' 24 ' + (o.supp ? 88 : 84) + ' 24 L56 24.4 Q48.5 24.8 45.5 27.4 Q42 31.2 37.5 31.6 Q35.6 31.7 35.8 29.8 L36.4 27.2 Q29 26.6 20 29.2 L6 33.4 Q3 34.2 2.8 31.4 L2.6 18.2 Q2.6 16.1 3.2 16.2 Z',
      iaG(sk),
    ),
  );
  d += iaR(2.2, 16, 2.4, 18.4, '#141414', 0.8); // butt pad
  d += iaHi('M4 16.8 L33 18.7 Q40 19.2 45 19.8', 0.18, 0.7);
  if (sk === 'wd') d += iaL('M8 22 Q22 20.5 34 22.5 M10 27 Q20 24.8 31 25.4 M50 21.2 H82', '#2a1408', 0.4, 0.45); // wood grain
  if (sk === 'od') d += iaP('M38 25.6 Q40.5 25.2 42.5 26.4 Q41 29.3 38.4 30.2 Z', 'url(#ia-chk)'); // stippled grip
  // receiver, bolt and bolt handle
  d += iaR(44, 15.4, 28, 4.6, iaG('gm'), 1);
  d += iaR(46.5, 15.2, 21, 1.6, iaG('st'), 0.6, ' opacity=".85"');
  d += iaP('M60.5 19.2 L63.6 25.2 L64.9 24.6 L62.2 19.2 Z', iaG('gmh'));
  d += '<circle cx="64.6" cy="26.2" r="2.1" fill="' + iaG('gmr') + '"/>';
  // trigger guard and trigger
  d += iaP('M47 24.2 Q47 29 52.2 29 H54.6 V27.6 H52.4 Q48.8 27.6 48.8 24.2 Z', iaG('gm'));
  d += iaP('M50.6 24.2 Q50 26 51 27.3 L51.8 27 Q51.3 25.8 51.6 24.2 Z', '#2a2c2e');
  // barrel, and its front sight when there is no scope
  d += iaR(72, 16.5, end - 72, 2.7, iaG('gm'), 0.4);
  d += iaHi('M72.5 17 H' + (end - 0.5), 0.22, 0.5);
  if (!o.scope) d += iaP('M' + (end - 3) + ' 16.5 L' + (end - 2.4) + ' 14.2 H' + (end - 1) + ' L' + (end - 0.6) + ' 16.5 Z', '#1b1c1d') + iaP('M47 15.4 V13.4 H50 V15.4 Z', '#1b1c1d');
  if (o.supp) {
    d += iaR(91.5, 13.4, 33.5, 8.9, iaG('bk'), 2);
    d += iaR(123.2, 13.6, 1.9, 8.5, '#0a0a0a', 0.8);
    d += iaL('M95 13.6 V22.1 M120.6 13.6 V22.1', '#000', 0.45, 0.6);
    d += iaHi('M93 14.6 H123', 0.16, 0.8);
  }
  if (o.scope) {
    d += iaR(54.2, 10.2, 3, 5.4, iaG('gm')) + iaR(72, 10.2, 3, 5.4, iaG('gm'));
    d += iaP('M52 7.6 L47.6 6 H42.6 V12.2 H47.6 L52 10.6 Z', iaG('bk'));
    d += iaR(51.5, 7.2, 27, 3.6, iaG('bk'), 1.3);
    d += iaP('M78 7.6 L83.6 5.2 H89.4 V12.6 H83.6 L78 10.2 Z', iaG('bk'));
    d += iaR(63, 4.4, 3.6, 3, iaG('gm'), 0.5) + iaR(62.6, 3.6, 4.4, 1.2, iaG('gm'), 0.4);
    d += iaE(89.4, 8.9, 0.6, 3.1, '#7da3b5', ' opacity=".75"');
    d += iaHi('M52.5 7.7 H77.5', 0.25, 0.5);
  }
  return { v: '0 0 128 44', d };
}
// a pump shotgun: walnut stock, steel receiver, barrel over a magazine tube, a ribbed walnut forend
function iaShotgun() {
  let d = iaSh(62, 38, 58, 1.5);
  d += iaGrain(iaP('M3.2 15.8 L34 17.4 Q38 17.6 41 18.4 V24.6 Q36 25 34 27.6 Q31.6 31.2 27.4 31.4 L26.4 28.6 Q22 28.6 18 29.8 L6 33.6 Q3 34.4 2.8 31.4 L2.6 17.8 Q2.6 15.8 3.2 15.8 Z', iaG('wd')));
  d += iaR(2.2, 15.6, 2.4, 18.8, '#141414', 0.8);
  d += iaL('M8 21.8 Q20 20.6 32 22.2 M10 27 Q19 25 28 25.6', '#2a1408', 0.4, 0.45);
  d += iaR(40, 13.6, 23, 10.4, iaG('gm'), 1.2);
  d += iaR(47, 15.6, 8.5, 3, '#0c0d0e', 0.5);
  d += iaHi('M41 14.3 H62', 0.22, 0.6);
  d += iaP('M44 24 Q44 29 49.2 29 H51.6 V27.6 H49.4 Q45.8 27.6 45.8 24 Z', iaG('gm'));
  d += iaR(62.6, 14.2, 61.6, 3.3, iaG('gm'), 0.6);
  d += iaR(62.6, 18, 50, 3.2, iaG('gm'), 0.6, ' opacity=".9"');
  d += iaR(110, 17.6, 3.2, 4, iaG('gm'), 0.6);
  d += iaGrain(iaR(72, 16.6, 23, 7.6, iaG('wd'), 2.4));
  d += iaR(73.5, 17.4, 20, 6, 'url(#ia-rib)', 1.5, ' opacity=".55"');
  d += '<circle cx="123.2" cy="13.8" r=".8" fill="#d9d4c6"/>';
  d += iaHi('M63 14.7 H123.5', 0.25, 0.5);
  return { v: '0 0 128 44', d };
}
// a 5.56 assault rifle: collapsible stock, buffer tube, flat-top upper with a rail, ribbed handguard, A-frame front sight, curved steel magazine
function iaAR() {
  let d = iaSh(64, 40, 58, 1.6);
  d += iaP('M4 14.2 H19.5 L26 15.6 V24 L19.5 25.4 Q12.5 31.4 5 32.2 Q3.2 32.4 3.2 30.4 V15.6 Q3.2 14.2 4 14.2 Z', iaG('bk'));
  d += iaR(2.4, 13.8, 2.8, 18.8, '#0e0f10', 0.9);
  d += iaP('M8 18 H18 L22 19.2 V21 L18 22.4 Q13 26 9 26.6 Z', '#0d0e0f', ' opacity=".55"'); // the stock's hollow
  d += iaR(24, 15.6, 15.5, 5.4, iaG('bk'), 1);
  d += iaP('M37.6 19 H66.5 V24.2 H60.4 L58.6 26 H45.8 L42 24.2 H37.6 Z', iaG('gm'));
  d += iaR(36.8, 12.8, 33.6, 7, iaG('gm'), 0.6);
  d += iaR(38, 10.4, 30.6, 2.6, iaG('bk'), 0.3);
  d += iaR(38.4, 10.4, 29.8, 2.6, 'url(#ia-rib)', 0, ' opacity=".7"');
  d += iaP('M39 10.5 V7.4 H44.2 V10.5 Z', iaG('bk')) + iaR(40.6, 8, 2, 1.4, '#0b0b0b');
  d += iaR(50, 14.8, 9.4, 3.2, '#0b0c0d', 0.4);
  d += '<circle cx="63.4" cy="16.6" r="1.5" fill="' + iaG('gmr') + '"/>';
  d += iaR(34.2, 13.4, 3, 2.2, iaG('bk'), 0.4);
  d += iaP('M44.2 24.2 H51.4 L48.8 36 Q48.3 37.7 46.3 37.5 L42.8 37 Q41.2 36.7 41.6 35 Z', iaG('bkh'));
  d += iaP('M43.2 27 H49.8 M42.7 30 H49.2 M42.2 33 H48.6', '#0a0a0a', ' stroke="#0a0a0a" stroke-width=".4" stroke-opacity=".5"');
  d += iaP('M51.2 24.2 Q51.2 28.6 56.2 28.6 H58.6 V27 H56.4 Q53 27 53 24.2 Z', iaG('gm'));
  d += iaP('M54.8 24.2 Q54.2 26 55.2 27.2 L56 26.9 Q55.5 25.8 55.8 24.2 Z', '#222');
  d += iaP('M53.4 24.2 H62.6 Q63.6 33.4 66.8 41.6 L57.8 43.6 Q54.6 34.2 53.4 24.2 Z', iaG('gmh'));
  d += iaL('M56 27 Q57 34 59.6 41 M60.4 26.6 Q61.4 33.4 63.8 40.2', '#000', 0.5, 0.4);
  d += iaR(69, 10.8, 2.8, 12.4, iaG('gm'), 0.5);
  d += iaR(71.6, 11.6, 28.2, 10.6, iaG('bk'), 2.6);
  for (let x = 74.5; x < 97; x += 3.4) d += iaE(x, 14.2, 0.9, 0.7, '#0a0b0c') + iaE(x, 19.6, 0.9, 0.7, '#0a0b0c');
  d += iaHi('M73 12.4 H98.5', 0.18, 0.7);
  d += iaP('M99.8 13.8 H106.2 V17.4 H99.8 Z', iaG('bk'));
  d += iaP('M101 13.8 L102.8 4.4 H104.6 L105.6 13.8 Z', iaG('bk')) + iaR(103.3, 2.6, 0.8, 2.2, '#111');
  d += iaR(99.8, 15, 20, 2.5, iaG('gm'), 0.3);
  d += iaR(118.8, 14.1, 7.2, 4.4, iaG('bk'), 0.7);
  d += iaL('M121 14.3 V15.6 M123 14.3 V15.6 M121 18.3 V17 M123 18.3 V17', '#000', 0.5, 0.8);
  d += iaHi('M38 13.4 H69.8', 0.2, 0.5);
  return { v: '0 0 128 44', d };
}
// ---- HANDGUN (64 x 44): a .45 automatic: blued slide with rear serrations, frame, walnut checkered grips ----
function iaPistol() {
  let d = iaSh(33, 41.5, 27, 1.5);
  d += iaP('M7.6 17 H24 L26 20.6 L22.6 39 Q22.1 41.2 20 41.2 H10.6 Q8.4 41.2 8.6 39 L10.4 24.2 Q10.6 21.2 7.6 19.6 Z', iaG('gmh'));
  d += iaP('M7.8 17 Q3.6 17.4 4.2 20.2 Q6.4 19.4 7.8 19.6 Z', iaG('gm'));
  d += iaP('M24 17 H57 V20.6 H36.2 L33 21 H24 Z', iaG('gm'));
  d += iaP('M26 20.6 Q26 28.6 33 28.6 H37.6 Q39.6 28.6 39.6 26 V20.6 H37.7 V25.4 Q37.7 26.8 36.3 26.8 H33 Q28 26.8 28 20.6 Z', iaG('gm'));
  d += iaP('M31 20.6 Q30.2 23.6 31.3 25.2 L32.4 24.9 Q31.6 23 32.4 20.6 Z', '#2b2d2f');
  d += iaGrain(iaP('M12.4 22.4 H21.9 L19.7 37.4 Q19.5 38.6 18.3 38.6 H12 Q10.9 38.6 11 37.4 Z', iaG('wdh')));
  d += iaP('M12.6 23 H21.3 L19.3 37 Q19.2 38 18.2 38 H12.2 Q11.5 38 11.6 37 Z', 'url(#ia-chk)');
  d += '<circle cx="16.8" cy="24.9" r=".8" fill="#7b7e80"/><circle cx="15.2" cy="35.8" r=".8" fill="#7b7e80"/>';
  d += iaR(10.2, 41, 11, 1.7, '#151617', 0.5);
  d += iaP('M7.4 9.6 L5 7.4 L6.4 6 L9 8.8 Z', iaG('gm'));
  d += iaP('M8 9 H56.8 Q58.6 9 58.6 10.6 V17 H8 Z', iaG('gm'));
  for (let x = 10.4; x < 17.5; x += 1.25) d += iaL('M' + x + ' 10 V16.2', '#0b0c0d', 0.5, 0.75);
  d += iaR(30.4, 10.8, 8, 3.2, '#0d0e0f', 0.4);
  d += iaR(29.6, 17.1, 6.2, 1.5, '#121314', 0.5);
  d += iaP('M54 9 L55 7.4 H56.6 V9 Z', '#1b1c1d') + iaR(9.4, 7.4, 3.4, 1.7, '#1b1c1d', 0.3);
  d += iaR(57.6, 11.2, 1.6, 4.4, iaG('st'), 0.4);
  d += iaHi('M9 9.6 H56.5', 0.28, 0.6);
  d += iaHi('M25 17.6 H56', 0.12, 0.5);
  return { v: '0 0 64 44', d };
}
// ---- HAND WEAPONS AND TOOLS (64 x 64) ----
function iaKnife() {
  let d = iaSh(33, 52, 22, 1.6);
  let k = '';
  k += iaP('M26 28.8 H48 L52 30.4 Q57 31.2 60.6 32.4 Q56 34.8 48 35.4 H26 Z', iaG('st'));
  k += iaL('M28 31 H46', '#5d6367', 0.9, 0.8);
  k += iaL('M26.5 34 H48 Q55 34 60 32.6', '#f4f6f7', 0.7, 0.7);
  k += iaR(23.4, 25.8, 2.6, 12.4, iaG('gmh'), 0.6);
  k += iaR(7, 29, 16.6, 6, iaG('bk'), 1.6);
  for (let x = 9.5; x < 22; x += 2.2) k += iaL('M' + x + ' 29.4 V34.6', '#000', 0.55, 0.5);
  k += iaR(4.4, 28.4, 3, 7.2, iaG('gm'), 1);
  d += '<g transform="rotate(-38 32 32)">' + k + '</g>';
  return { v: '0 0 64 64', d };
}
function iaHatchet() {
  let d = iaSh(32, 59, 20, 1.5);
  d += iaGrain(iaP('M9.6 56.4 Q22 36 35.6 12.6 L40.6 14.8 Q28 37 14.8 59.4 Q12.6 60.4 10.6 59.2 Z', iaG('pnh')));
  d += iaL('M13 55 Q24 37 36 15.5', '#5a3b1c', 0.45, 0.55);
  d += iaP('M29.6 6.4 L45.2 14 L48.6 10.8 Q57.4 18.8 55 31.2 Q51.6 30.2 48 26 L43.6 22 L35 18 Z', iaG('gm'));
  d += iaP('M48.6 10.8 Q57.4 18.8 55 31.2 Q53.4 30.6 52.2 29.8 Q54 20.6 47.6 12.4 Z', iaG('st'));
  d += iaHi('M30.6 7.2 L45 14.2', 0.25, 0.6);
  return { v: '0 0 64 64', d };
}
function iaCrowbar() {
  let d = iaSh(32, 59, 22, 1.4);
  const bar = 'M12 56 L45.4 14.6 Q50 8.8 54.8 11 Q58.6 13.6 55.4 18.6';
  d += iaL(bar, '#3d120b', 5.4);
  d += iaL(bar, '#7f2a1d', 4);
  d += iaL('M12.4 54.6 L45 14.2 Q49.8 9 54.4 11.2', '#c06a55', 1, 0.45);
  d += iaL('M20 46 L24 41 M31 32 L33.5 29 M47 12.6 L50 10.6', '#8e9497', 2.6, 0.8); // paint worn to bare steel
  d += iaP('M9.4 54 L13.8 57.8 L8.6 61.8 Q6.4 61 6.6 58.8 Z', iaG('st'));
  d += iaP('M54 17 L57.6 19.2 L55.2 21.6 L52.4 19.6 Z', iaG('st'));
  return { v: '0 0 64 64', d };
}
function iaPipe() {
  let d = iaSh(32, 59, 22, 1.4);
  const p = 'M10 55 L52 13';
  d += iaL(p, '#3b4043', 7.2);
  d += iaL(p, '#7f868a', 5.6);
  d += iaL('M9.2 53.4 L51 11.8', '#c9ced0', 1.2, 0.55);
  d += iaL('M10.8 56.6 L52.6 15', '#2a2e30', 1.2, 0.6);
  d += iaL('M47 18 L50 15 M45.6 19.4 L48.6 16.4', '#2a2e30', 0.6, 0.7);
  d += iaE(52, 13, 2.9, 2.9, '#141617', ' transform="rotate(-45 52 13)"');
  return { v: '0 0 64 64', d };
}
function iaHammer() {
  let d = iaSh(32, 59, 22, 1.4);
  d += iaGrain(iaP('M8.6 55.6 L35.6 23.2 L39.6 26.6 L13 58.8 Q10.4 59.8 8.6 57.8 Z', iaG('pnh')));
  d += iaL('M11 55 L36 25', '#6a4a26', 0.4, 0.5);
  d += iaP('M27.4 17.4 L37.2 8.6 L46 18.6 L43 21.4 Q40.8 19.6 38.6 21.4 L35.4 24.6 Z', iaG('gm'));
  d += iaP('M37.2 8.6 L41 5.2 L44.6 6.8 L43.8 8.2 L46.6 11 L49.4 9.6 L53.6 14.4 Q51 13.6 47.6 17.2 L46 18.6 Z', iaG('gm'));
  d += iaP('M24.8 19.6 L28.6 16.2 L33 21.2 L29.2 24.6 Z', iaG('st'));
  d += iaHi('M27.8 17.6 L37.2 9.2', 0.3, 0.6);
  return { v: '0 0 64 64', d };
}
function iaPliers() {
  let d = iaSh(32, 59, 20, 1.4);
  d += iaP('M28.6 36.4 L12 58.2 Q10 60 8.8 58.4 Q8.2 57.2 9.4 55.6 L25.6 33.6 Z', iaG('rdh'));
  d += iaP('M35.4 36.4 L52 58.2 Q54 60 55.2 58.4 Q55.8 57.2 54.6 55.6 L38.4 33.6 Z', iaG('rdh'));
  d += iaP('M25.2 34.6 L26.4 9.6 Q27.2 6.6 30 6.4 L31.8 30.8 Z', iaG('gmh'));
  d += iaP('M38.8 34.6 L37.6 9.6 Q36.8 6.6 34 6.4 L32.2 30.8 Z', iaG('gmh'));
  d += iaL('M28 10 L29 24 M36 10 L35 24', '#0d0e0f', 0.5, 0.7);
  d += '<circle cx="32" cy="34.2" r="3.4" fill="' + iaG('str') + '"/><circle cx="32" cy="34.2" r="1.1" fill="#3c4144"/>';
  d += iaL('M13 52 L17 47 M51 52 L47 47', '#3a3d3f', 2, 0.6); // red dip worn through
  return { v: '0 0 64 64', d };
}
// ---- ROUNDS (64 x 64): three cartridges standing, each its own shape ----
function iaRound(x, k) {
  // x: middle; k: the shape. Returns the cartridge from base at y 56 upward.
  const S = {
    a45: { w: 9.4, case: 17.8, neck: 0, bw: 9.4, bl: 7.4, nose: 'round', col: 'cu' },
    a38: { w: 7.6, case: 22, neck: 0, bw: 7.6, bl: 6.4, nose: 'round', col: 'cu' },
    a22: { w: 4.6, case: 14.2, neck: 0, bw: 4.6, bl: 5.4, nose: 'round', col: 'cu', rim: 1 },
    a556: { w: 7, case: 26, neck: 4.4, bw: 4.2, bl: 10.4, nose: 'spitzer', col: 'cu' },
    rf: { w: 8.4, case: 28.4, neck: 4.8, bw: 5, bl: 11.6, nose: 'spitzer', col: 'cu' },
    a300: { w: 9.2, case: 17.6, neck: 0, bw: 9, bl: 12.4, nose: 'round', col: 'cu' }, // (the .458 subsonic: a fat case and a long, heavy bullet)
  }[k];
  const b = 56,
    h = S.w / 2,
    top = b - S.case;
  let d = '';
  d += iaR(x - h - 0.2, b - 1.6, S.w + 0.4, 1.6, iaG('brh'), 0.3); // rim
  d += iaR(x - h + 0.4, b - 2.6, S.w - 0.8, 1, '#5e4515', 0, ' opacity=".7"'); // extractor groove
  if (S.neck) {
    const sh = top + S.neck,
      nb = S.bw / 2 + 0.4;
    d += iaP('M' + (x - h) + ' ' + (b - 2.6) + ' V' + (sh + 2.4) + ' L' + (x - nb) + ' ' + sh + ' V' + top + ' H' + (x + nb) + ' V' + sh + ' L' + (x + h) + ' ' + (sh + 2.4) + ' V' + (b - 2.6) + ' Z', iaG('brh'));
  } else d += iaR(x - h, top, S.w, S.case - 2.6, iaG('brh'));
  const bh = S.bw / 2,
    bt = top - S.bl;
  if (S.nose === 'round') d += iaP('M' + (x - bh) + ' ' + top + ' V' + (top - S.bl * 0.35) + ' Q' + (x - bh) + ' ' + bt + ' ' + x + ' ' + bt + ' Q' + (x + bh) + ' ' + bt + ' ' + (x + bh) + ' ' + (top - S.bl * 0.35) + ' V' + top + ' Z', iaG(S.col + 'h'));
  else d += iaP('M' + (x - bh) + ' ' + top + ' V' + (top - S.bl * 0.3) + ' Q' + (x - bh * 0.7) + ' ' + (bt + S.bl * 0.15) + ' ' + x + ' ' + bt + ' Q' + (x + bh * 0.7) + ' ' + (bt + S.bl * 0.15) + ' ' + (x + bh) + ' ' + (top - S.bl * 0.3) + ' V' + top + ' Z', iaG(S.col + 'h'));
  if (S.tip) d += iaP('M' + (x - bh * 0.42) + ' ' + (bt + S.bl * 0.22) + ' Q' + x + ' ' + (bt - 0.4) + ' ' + (x + bh * 0.42) + ' ' + (bt + S.bl * 0.22) + ' Z', '#1a1a1a'); // the black tip a subsonic load wears
  d += iaL('M' + (x - h + 1.2) + ' ' + (b - 3) + ' V' + (top + (S.neck ? S.neck + 3 : 0.6)), '#fff', 0.7, 0.35);
  return d;
}
function iaAmmo(k) {
  let d = iaSh(32, 56.6, 24, 1.3);
  const xs = k === 'a22' ? [18, 26, 34, 42, 50] : [15, 32, 49];
  for (const x of xs) d += iaRound(x, k);
  return { v: '0 0 64 64', d };
}
function iaShells() {
  let d = iaSh(32, 56.6, 24, 1.3);
  for (const x of [14, 32, 50]) {
    d += iaR(x - 6, 22, 12, 28, iaG('rdh'), 1);
    d += iaL('M' + (x - 6) + ' 24 H' + (x + 6) + ' M' + (x - 4) + ' 23 L' + x + ' 22.2 L' + (x + 4) + ' 23', '#3a0d08', 0.6, 0.6);
    d += iaR(x - 6.3, 46, 12.6, 10, iaG('brh'), 0.6);
    d += iaL('M' + (x - 4.4) + ' 27 V45', '#fff', 0.8, 0.2);
  }
  return { v: '0 0 64 64', d };
}
// ---- MEDICAL ----
function iaBandage() {
  let d = iaSh(32, 55, 25, 1.6);
  d += iaGrain(iaP('M40 38 Q48 44 52 50 Q55 54 60 55 L58.6 58.4 Q52 57.6 48.6 52.6 Q44.6 46.4 38 42 Z', iaG('gz')));
  d += iaGrain(iaP('M11 20 H40 V46 H11 Q7 46 7 33 Q7 20 11 20 Z', iaG('gz')));
  d += iaR(8, 20, 32, 26, 'url(#ia-weave)');
  d += iaE(40, 33, 6.6, 13, '#ebe6da');
  d += iaE(40, 33, 6.6, 13, 'url(#ia-weave)');
  d += '<ellipse cx="40" cy="33" rx="4.4" ry="8.8" fill="none" stroke="#b4aa92" stroke-width=".6"/><ellipse cx="40" cy="33" rx="2.4" ry="4.8" fill="none" stroke="#b4aa92" stroke-width=".6"/>';
  d += iaE(40, 33, 1, 2, '#8c836c');
  d += iaL('M12 21.2 H38', '#fff', 0.8, 0.5);
  d += iaP('M16 30 Q18 28.4 21 30 Q20 33 17 33 Z', '#7b2f22', ' opacity=".35"'); // an old stain
  return { v: '0 0 64 64', d };
}
function iaSpray() {
  let d = iaSh(32, 58.6, 13, 1.4);
  d += iaR(21.6, 20, 20.8, 38, iaG('alh'), 1.6);
  d += iaP('M21.6 22 Q22 15.6 32 15 Q42 15.6 42.4 22 Z', iaG('alh'));
  d += iaR(28.4, 11.6, 7.2, 4, iaG('alh'), 1);
  d += iaR(27.6, 6.6, 8.8, 5.6, iaG('bkh'), 1.2);
  d += iaR(35.8, 8.2, 2.6, 1.4, '#0a0a0a', 0.4);
  d += iaR(21.6, 27, 20.8, 23, '#2f6474', 0, ' opacity=".92"');
  d += iaR(21.6, 27, 20.8, 23, iaG('alh'), 0, ' opacity=".25"');
  d += iaR(28, 32, 8, 8, '#e9e4d6', 0.6) + iaP('M31 33.2 H33 V35 H34.8 V37 H33 V38.8 H31 V37 H29.2 V35 H31 Z', '#9c2e22');
  d += iaL('M25 44 H39 M25 46.4 H35', '#d9e3e6', 0.6, 0.6);
  d += iaE(32, 57.6, 10.4, 1.4, '#6b7073');
  d += iaL('M24.4 21 V56.4', '#fff', 1.4, 0.4);
  return { v: '0 0 64 64', d };
}
function iaMed() {
  let d = iaSh(32, 58.6, 14, 1.4);
  d += iaR(20, 21, 24, 36, iaG('amh'), 2, ' opacity=".92"');
  d += '<circle cx="27" cy="50" r="3" fill="#f0e6c8" opacity=".35"/><circle cx="34" cy="52" r="3" fill="#f0e6c8" opacity=".3"/><circle cx="31" cy="46.4" r="3" fill="#f0e6c8" opacity=".3"/>';
  d += iaR(20, 28, 24, 13, '#e6e0cf', 0) + iaL('M23 31.6 H37 M23 34.6 H40 M23 37.6 H33', '#6c6555', 0.7, 0.8);
  d += iaR(18.6, 11, 26.8, 10.6, iaG('gzh'), 1.4);
  d += iaR(19, 11, 26, 10.6, 'url(#ia-rib)', 1.4, ' opacity=".25"');
  d += iaL('M22.6 22 V55', '#fff', 1.4, 0.35);
  return { v: '0 0 64 64', d };
}
// ---- PETROL ----
// a steel jerry can, side on: three handles, the spout's lever cap, the pressed X, chipped paint
function iaJerry(col) {
  let d = iaSh(31, 60, 22, 1.5);
  d += iaGrain(iaP('M14 17 H46 Q50 17 50 21 V56 Q50 59 47 59 H15 Q12 59 12 56 V19.4 Q12 17 14 17 Z', iaG(col + 'h')));
  d += iaP('M15 9 H41.6 Q43 9 43 10.4 V17 H15 Z', iaG(col));
  d += iaR(18, 10.8, 5.6, 4.4, '#151a1f', 1.4) + iaR(25.8, 10.8, 5.6, 4.4, '#151a1f', 1.4) + iaR(33.6, 10.8, 5.6, 4.4, '#151a1f', 1.4);
  d += iaP('M43 17 L44 9.6 L50 8.6 L51 15.4 L47.4 17 Z', iaG('gm'));
  d += iaP('M50 8.6 L53.6 4.6 L55 5.6 L51.6 10 Z', iaG('gm'));
  d += '<rect x="15.4" y="20.4" width="31.2" height="35.4" rx="2.4" fill="none" stroke="#000" stroke-opacity=".28" stroke-width=".9"/>';
  d += iaL('M17 23 L45 53 M45 23 L17 53', '#000', 2.6, 0.28);
  d += iaL('M17.6 22.2 L45.6 52.2 M45.6 22.2 L17.6 52.2', '#fff', 0.7, 0.14);
  d += '<circle cx="22" cy="49" r="1.6" fill="#6f6f68" opacity=".7"/><circle cx="41" cy="28" r="1.1" fill="#6f6f68" opacity=".7"/><path d="M12.3 40 h1.6 v5 h-1.6 z" fill="#6f6f68" opacity=".7"/>';
  d += iaL('M14 18.4 V57', '#fff', 1.1, 0.18);
  return { v: '0 0 64 64', d };
}
// a bottle with a rag in the neck (the petrol bomb), or empty
function iaBottle(bomb) {
  let d = iaSh(32, 59.4, 13, 1.4);
  d += iaP('M28 8 H36 V19 Q45 23.4 45 32 V56 Q45 59 42 59 H22 Q19 59 19 56 V32 Q19 23.4 28 19 Z', iaG(bomb ? 'ggh' : 'amh'), ' opacity=".82"');
  if (bomb) d += iaP('M19.3 34 H44.7 V56 Q44.7 58.7 42 58.7 H22 Q19.3 58.7 19.3 56 Z', '#b8913d', ' opacity=".5"');
  d += iaL('M23.4 30 V55.4', '#fff', 2, 0.35);
  d += iaR(27.6, 7, 8.8, 2.6, iaG(bomb ? 'ggh' : 'amh'), 1);
  if (bomb) d += iaGrain(iaP('M28.6 9 Q26 4 30 1.6 Q35 0.6 36.4 4 Q38.6 7.4 35.4 9.6 L35 13 H29 Z', iaG('cl')));
  return { v: '0 0 64 64', d };
}
// ---- THROWN ----
function iaGrenade() {
  let d = iaSh(30, 58, 15, 1.5);
  d += '<circle cx="30" cy="40" r="15.4" fill="' + iaG('odr') + '"/>';
  d += iaL('M15 41 Q30 45 45 41', '#1d1f13', 0.8, 0.7);
  d += iaR(24.4, 18.6, 11.2, 8.4, iaG('gmh'), 1);
  d += iaR(23.6, 23.6, 12.8, 3, iaG('gm'), 0.8);
  d += iaP('M35.4 19.6 L44 22.6 Q47.6 25 46.6 33.4 L44.6 41 L42.6 40.4 L43.6 33.6 Q44.6 27.4 41.4 25.4 L35.4 24.2 Z', iaG('odh'));
  d += '<circle cx="21" cy="19.6" r="4.4" fill="none" stroke="' + iaG('st') + '" stroke-width="1.3"/>';
  d += iaL('M24.6 21 L26.6 21.8', '#9aa0a4', 1);
  return { v: '0 0 64 64', d };
}
function iaBrick() {
  let d = iaSh(32, 51, 27, 1.6);
  d += iaGrain(
    iaP('M5 27 L21 18 H59 L43 27 Z', '#9c5d45') + iaP('M5 27 H43 V47 H5 Z', iaG('rd')) + iaP('M43 27 L59 18 V38 L43 47 Z', '#4c261b'),
  );
  d += iaP('M16 21.6 L20.6 19.4 H44 L39.4 21.6 Z', '#4e2519', ' opacity=".7"'); // the frog
  d += '<circle cx="12" cy="34" r=".7" fill="#d9b49d" opacity=".5"/><circle cx="30" cy="41" r=".8" fill="#d9b49d" opacity=".45"/><circle cx="23" cy="31" r=".6" fill="#2a1009" opacity=".6"/><circle cx="37" cy="36" r=".7" fill="#2a1009" opacity=".5"/>';
  d += iaL('M5.6 27.4 H42.6', '#e0a68c', 0.6, 0.35);
  return { v: '0 0 64 64', d };
}
function iaFlare() {
  let d = iaSh(32, 59, 22, 1.4);
  let k = iaR(8, 28, 40, 7.6, iaG('rd'), 1) + iaR(8, 28, 40, 7.6, 'url(#ia-weave)', 1, ' opacity=".4"');
  k += iaR(46, 27.4, 10, 8.8, iaG('bk'), 1.2) + iaR(14, 28, 10, 7.6, '#e3dccb', 0, ' opacity=".8"') + iaL('M16 30.6 H22 M16 32.6 H21', '#6b2c20', 0.5, 0.9);
  k += iaR(4.6, 29.8, 3.6, 4, iaG('gm'), 0.6) + iaL('M9 28.8 H47', '#fff', 0.7, 0.2);
  d += '<g transform="rotate(-38 32 32)">' + k + '</g>';
  return { v: '0 0 64 64', d };
}
// ---- SUPPLIES ----
function iaFood() {
  let d = iaSh(32, 58.6, 16, 1.4);
  d += iaR(16, 16, 32, 41, iaG('tnh'), 2);
  d += iaGrain(iaR(16, 22.6, 32, 27.6, '#7e5a3a'));
  d += iaR(16, 22.6, 32, 27.6, iaG('tnh'), 0, ' opacity=".2"');
  d += iaR(20, 28.6, 24, 9, '#d9cfb5', 1) + iaL('M23 32 H41 M23 35 H36', '#5c3a24', 0.8, 0.85);
  d += iaE(32, 16, 16, 3.4, iaG('tn')) + iaE(32, 16, 13, 2.4, 'none', ' stroke="#71746f" stroke-width=".6"');
  d += iaL('M16.4 19.6 H47.6 M16.4 53.4 H47.6', '#5d605c', 0.6, 0.7);
  d += iaL('M19.6 18 V56', '#fff', 1.4, 0.3);
  return { v: '0 0 64 64', d };
}
function iaPapers() {
  let d = iaSh(32, 57, 22, 1.5);
  d += iaGrain(iaP('M10 17 L36 12 L42 50 L16 56 Z', iaG('pk')));
  d += iaGrain(iaP('M16 10 H43 L52 19 V56 H16 Z', iaG('gz')));
  d += iaP('M43 10 V19 H52 Z', '#a89f86');
  d += iaL('M21 26 H46 M21 31 H46 M21 36 H40 M21 41 H44', '#5c564a', 0.8, 0.7);
  d += iaL('M28 47 Q34 43 38 48 T47 46', '#7b2f22', 0.8, 0.6);
  d += iaL('M16 33 H52', '#7d7562', 0.4, 0.5);
  return { v: '0 0 64 64', d };
}
function iaBook() {
  let d = iaSh(32, 58, 22, 1.5);
  d += iaP('M14 12 H48 Q51 12 51 15 V56 H17 Q14 56 14 53 Z', iaG('pk'));
  d += iaGrain(iaP('M12 10 H46 Q49 10 49 13 V53 H15 Q12 53 12 50 Z', iaG('odh')));
  d += iaR(12, 10, 4, 43, '#2b2d1c', 1, ' opacity=".7"');
  d += iaR(21, 18, 22, 7, '#d8cfb4', 0.6, ' opacity=".85"') + iaL('M24 21.4 H40', '#3a3a28', 0.8, 0.8);
  d += iaL('M16 53.6 H51', '#e8e1cc', 1.4, 0.8);
  d += '<path d="M40 30 l6 -3 l3 6 z" fill="#1c1d12" opacity=".3"/>';
  return { v: '0 0 64 64', d };
}
// ---- MATERIALS ----
function iaRags() {
  let d = iaSh(32, 54, 26, 1.6);
  d += iaGrain(iaP('M8 30 Q18 20 32 25 Q46 30 56 22 L58 44 Q46 52 33 46 Q20 41 10 50 Z', iaG('cl')));
  d += iaGrain(iaP('M10 50 Q20 41 33 46 Q46 52 58 44 L55 52 Q44 58 32 53 Q21 49 13 56 Z', '#4e4a40'));
  d += iaP('M8 30 Q18 20 32 25 Q46 30 56 22 L58 44 Q46 52 33 46 Q20 41 10 50 Z', 'url(#ia-weave)');
  d += iaL('M14 34 Q24 28 34 32 Q44 36 52 30 M13 41 Q23 35 33 39 Q44 43 54 37', '#2f2c25', 0.8, 0.45);
  d += iaP('M36 34 Q40 32 43 35 Q40 38 36 37 Z', '#5a2a1e', ' opacity=".4"');
  return { v: '0 0 64 64', d };
}
function iaTape() {
  let d = iaSh(30, 55, 22, 1.6);
  d += iaGrain(iaE(30, 33, 21, 20, iaG('dtr')));
  d += '<ellipse cx="30" cy="33" rx="17" ry="16" fill="none" stroke="#5a5e60" stroke-opacity=".35" stroke-width=".5"/><ellipse cx="30" cy="33" rx="13.6" ry="12.8" fill="none" stroke="#5a5e60" stroke-opacity=".35" stroke-width=".5"/>';
  d += iaE(30, 33, 10.4, 9.8, iaG('cbr'));
  d += iaE(30, 33, 8, 7.4, '#121416');
  d += iaGrain(iaP('M46 21 L60 25 L58.4 34 L48.6 31 Q50.4 26 46 21 Z', iaG('dt')));
  d += iaL('M58.4 25 L57 33.4', '#6d7173', 0.6, 0.8);
  return { v: '0 0 64 64', d };
}
function iaWire() {
  let d = iaSh(32, 54, 22, 1.5);
  for (let i = 0; i < 6; i++) {
    const rx = 20 - i * 0.9,
      ry = 17.6 - i * 0.8;
    d += '<ellipse cx="' + (32 + i * 0.4) + '" cy="' + (34 - i * 0.3) + '" rx="' + rx + '" ry="' + ry + '" fill="none" stroke="#3d4245" stroke-width="1.6"/>';
    d += '<ellipse cx="' + (32 + i * 0.4) + '" cy="' + (34 - i * 0.3) + '" rx="' + rx + '" ry="' + ry + '" fill="none" stroke="#9aa1a5" stroke-width=".8" stroke-dasharray="9 5" stroke-dashoffset="' + i * 3 + '"/>';
  }
  d += iaL('M50 26 Q55 20 60 12', '#3d4245', 1.6) + iaL('M50 26 Q55 20 60 12', '#b7bdc1', 0.7);
  return { v: '0 0 64 64', d };
}
function iaNails() {
  let d = iaSh(32, 54, 24, 1.4);
  const nail = (x1, y1, x2, y2) => {
    const a = Math.atan2(y2 - y1, x2 - x1),
      px = -Math.sin(a) * 2.4,
      py = Math.cos(a) * 2.4;
    return iaL('M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2, '#4a4f52', 1.8) + iaL('M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2, '#aeb4b8', 0.7, 0.8) + iaL('M' + (x1 + px) + ' ' + (y1 + py) + ' L' + (x1 - px) + ' ' + (y1 - py), '#5c6265', 1.4);
  };
  d += nail(10, 20, 44, 50) + nail(20, 12, 54, 38) + nail(14, 44, 52, 24) + nail(30, 52, 56, 52);
  return { v: '0 0 64 64', d };
}
function iaPlank() {
  let d = iaSh(32, 56, 26, 1.6);
  d += iaGrain(iaP('M5 40 L45 10 L57 19 L17 50 Z', iaG('pn')) + iaP('M17 50 L57 19 V25 L17 56 Z', '#7c5a30') + iaP('M5 40 L17 50 V56 L5 46 Z', '#9b7848'));
  d += iaL('M11 40 L48 13 M16 43 L51 16 M21 46 L54 18', '#7a5528', 0.5, 0.55);
  d += iaE(32, 30, 2.4, 1.4, '#5a3c1a', ' transform="rotate(-37 32 30)" opacity=".7"'); // a knot
  d += iaL('M8 46 L14 50.6 M8 43.6 L15 48.6', '#6e4d24', 0.4, 0.6); // end grain
  return { v: '0 0 64 64', d };
}
function iaCans() {
  let d = iaSh(32, 57, 26, 1.5);
  d += iaGrain(iaR(9, 24, 21, 31, iaG('tnh'), 1.4)) + iaE(19.5, 24, 10.5, 2.6, '#2c2f31');
  d += iaL('M9.4 27 H29.6 M9.4 52 H29.6', '#5d605c', 0.6, 0.7) + iaR(9, 33, 21, 12, '#6d4b33', 0, ' opacity=".5"');
  d += '<g transform="rotate(12 46 40)">' + iaGrain(iaR(35, 26, 21, 30, iaG('tnh'), 1.4)) + iaE(45.5, 26, 10.5, 2.6, iaG('tn')) + iaL('M35.4 29 H55.6 M35.4 53 H55.6', '#5d605c', 0.6, 0.7) + '</g>';
  d += iaP('M24 40 q2 3 0 6', '#6b3b20', ' opacity=".5"');
  return { v: '0 0 64 64', d };
}
function iaCord() {
  let d = iaSh(32, 55, 22, 1.5);
  for (let i = 0; i < 5; i++) {
    const rx = 20 - i * 2.6,
      ry = 15 - i * 2;
    d += '<ellipse cx="32" cy="' + (34 + i * 0.4) + '" rx="' + rx + '" ry="' + ry + '" fill="none" stroke="#2c2e1c" stroke-width="3.4"/>';
    d += '<ellipse cx="32" cy="' + (34 + i * 0.4) + '" rx="' + rx + '" ry="' + ry + '" fill="none" stroke="#6b6e48" stroke-width="2" stroke-dasharray="1.2 .8"/>';
  }
  d += iaL('M52 34 Q58 44 56 54', '#2c2e1c', 3.4) + iaL('M52 34 Q58 44 56 54', '#6b6e48', 2, null);
  return { v: '0 0 64 64', d };
}
function iaSpirits() {
  let d = iaSh(32, 59.4, 13, 1.4);
  d += iaP('M27 6 H37 V19 L45 27 V56 Q45 59 42 59 H22 Q19 59 19 56 V27 L27 19 Z', '#cbdde0', ' opacity=".35"');
  d += iaP('M19.3 31 H44.7 V56 Q44.7 58.7 42 58.7 H22 Q19.3 58.7 19.3 56 Z', '#d8c48e', ' opacity=".35"');
  d += iaR(26, 3.6, 12, 4.4, iaG('gm'), 1);
  d += iaR(19.4, 36, 25.2, 14, '#d9d0b6', 0) + iaL('M23 40 H41 M25 44 H39', '#5b2b20', 0.9, 0.8);
  d += iaL('M23 28 V55', '#fff', 1.6, 0.4);
  return { v: '0 0 64 64', d };
}
function iaScrap() {
  let d = iaSh(32, 56, 26, 1.6);
  d += iaGrain(iaP('M6 44 L22 20 L40 30 L30 52 Z', iaG('rs')));
  d += iaGrain(iaP('M28 18 L52 10 L58 34 L40 40 Z', iaG('gm')));
  d += iaGrain(iaP('M30 44 L54 40 L50 56 L28 58 Z', iaG('rd')));
  d += iaL('M28.6 18.4 L52 10.6', '#fff', 0.6, 0.25) + iaL('M31 46 L53 42', '#000', 0.6, 0.3);
  d += '<circle cx="46" cy="22" r="1" fill="#111"/><circle cx="16" cy="38" r="1" fill="#111"/>';
  return { v: '0 0 64 64', d };
}
// ---- TRAPS ----
function iaJaw() {
  let d = iaSh(32, 52, 27, 1.6);
  d += '<ellipse cx="32" cy="38" rx="24" ry="9" fill="none" stroke="#3a3e41" stroke-width="2.4"/><ellipse cx="32" cy="38" rx="24" ry="9" fill="none" stroke="#8d9397" stroke-width=".8"/>';
  d += iaP('M8 38 Q32 6 56 38', 'none', ' stroke="#3a3e41" stroke-width="2.4"');
  let t = '';
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * (i / 8),
      x = 32 - 24 * Math.cos(a),
      y = 38 - 26 * Math.sin(a) * 0.62;
    t += 'L' + x.toFixed(1) + ' ' + (y + 3.2).toFixed(1) + ' ';
  }
  d += iaP('M8 38 Q32 6 56 38', 'none', ' stroke="#8d9397" stroke-width=".8"');
  d += iaE(32, 38, 6, 3, iaG('gm'));
  d += iaP('M3 44 H16 V47 H3 Z M48 44 H61 V47 H48 Z', iaG('gm'));
  d += iaL('M6 45.5 Q9 41 12 45.5 Q15 50 18 45.5 M46 45.5 Q49 41 52 45.5 Q55 50 58 45.5', '#5f6569', 1.2);
  d += iaL('M32 41 V54', '#5f6569', 1);
  return { v: '0 0 64 64', d };
}
function iaTripwire() {
  let d = iaSh(32, 58, 26, 1.4);
  d += iaGrain(iaP('M9 22 H15 L13.6 54 L12 58 L10.4 54 Z', iaG('pnh')) + iaP('M49 22 H55 L53.6 54 L52 58 L50.4 54 Z', iaG('pnh')));
  d += iaL('M12 30 Q32 31.6 52 30', '#2e3235', 1.6) + iaL('M12 30 Q32 31.6 52 30', '#b3b9bd', 0.6);
  d += iaL('M10.4 28.6 L13.6 31.4 M50.4 28.6 L53.6 31.4', '#b3b9bd', 0.7);
  return { v: '0 0 64 64', d };
}
function iaSpikes() {
  let d = iaSh(32, 55, 28, 1.5);
  d += iaGrain(iaP('M4 42 H60 V52 H4 Z', iaG('pn')) + iaP('M4 38 L10 34 H60 L60 42 H4 Z', '#b38a55'));
  for (const x of [10, 18, 26, 34, 42, 50, 56]) d += iaL('M' + x + ' 38 L' + (x + 1) + ' ' + (x % 16 ? 16 : 19), '#4a4f52', 1.6) + iaL('M' + x + ' 38 L' + (x + 1) + ' ' + (x % 16 ? 16 : 19), '#b8bec2', 0.6, 0.8);
  d += iaL('M4 47 H60', '#7a5528', 0.4, 0.6);
  return { v: '0 0 64 64', d };
}
function iaRattle() {
  let d = iaSh(32, 59, 22, 1.4);
  d += iaGrain(iaP('M29 6 H35 L34 58 H30 Z', iaG('pnh')) + iaP('M10 10 H54 V15 H10 Z', iaG('pn')));
  d += iaL('M16 15 V27 M48 15 V31', '#a89a7c', 0.6);
  d += '<g transform="rotate(-8 16 36)">' + iaR(10, 27, 12, 17, iaG('tnh'), 1) + iaE(16, 27, 6, 1.6, '#2c2f31') + '</g>';
  d += '<g transform="rotate(10 48 40)">' + iaR(42, 31, 12, 17, iaG('tnh'), 1) + iaE(48, 31, 6, 1.6, iaG('tn')) + '</g>';
  return { v: '0 0 64 64', d };
}
function iaPour() {
  let d = '';
  d += iaE(30, 47, 26, 10, '#16130e', ' opacity=".9"');
  d += iaE(26, 45, 13, 3, '#8a8fb0', ' opacity=".14"') + iaE(36, 49, 8, 1.6, '#c9a86a', ' opacity=".14"');
  const j = iaJerry('rd');
  d += '<g transform="translate(30 0) rotate(38 16 30) scale(.62)">' + j.d + '</g>';
  return { v: '0 0 64 64', d };
}
// a demolition charge: blocks of explosive in olive wrap, bound with tape, a fuse and its igniter
function iaCharge() {
  let d = iaSh(32, 55, 25, 1.6);
  d += iaGrain(iaP('M8 30 L24 22 H56 L40 30 Z', '#6b6d4a') + iaR(8, 30, 32, 22, iaG('od')) + iaP('M40 30 L56 22 V44 L40 52 Z', '#2f311f'));
  d += iaL('M8 41 H40 L56 33', '#2a2c1c', 0.7, 0.7);
  d += iaR(18, 30, 5, 22, iaG('dt')) + iaP('M18 30 L34 22 H39 L23 30 Z', '#a9adae');
  d += iaR(11, 34, 6, 4, '#d9d0b4', 0.4) + iaL('M12 35.4 H16 M12 36.8 H15', '#3a3a28', 0.5, 0.8);
  d += iaL('M44 25 Q50 14 58 12', '#2b2b25', 1.4) + iaR(55.6, 8.6, 6, 4.4, iaG('gm'), 1, ' transform="rotate(-20 58 11)"');
  return { v: '0 0 64 64', d };
}
// ---- the new pictures, by the names the screens ask for ----
Object.assign(ICO, {
  pistol: iaPistol(),
  ar: iaAR(),
  rifle: iaRifle({}),
  hunt: iaRifle({ scope: 1 }),
  snp: iaRifle({ stock: 'od', scope: 1, supp: 1 }),
  shotgun: iaShotgun(),
  knife: iaKnife(),
  hatchet: iaHatchet(),
  crowbar: iaCrowbar(),
  pipe: iaPipe(),
  hammer: iaHammer(),
  pliers: iaPliers(),
  ammo: iaAmmo('rf'),
  a_a45: iaAmmo('a45'),
  a_a38: iaAmmo('a38'),
  a_a22: iaAmmo('a22'),
  a_a556: iaAmmo('a556'),
  a_rf: iaAmmo('rf'),
  a_a300: iaAmmo('a300'),
  a_shell: iaShells(),
  bandage: iaBandage(),
  spray: iaSpray(),
  med: iaMed(),
  fuel: iaJerry('od'),
  m_petrol: iaJerry('rd'),
  petrol: iaBottle(1),
  bottle: iaBottle(0),
  gren: iaGrenade(),
  brick: iaBrick(),
  flare: iaFlare(),
  food: iaFood(),
  info: iaPapers(),
  book: iaBook(),
  m_cloth: iaRags(),
  m_tape: iaTape(),
  m_wire: iaWire(),
  m_nails: iaNails(),
  m_plank: iaPlank(),
  m_cans: iaCans(),
  m_cord: iaCord(),
  m_spirits: iaSpirits(),
  m_scrap: iaScrap(),
  t_jaw: iaJaw(),
  t_wire: iaTripwire(),
  t_cordwire: iaTripwire(),
  t_spikes: iaSpikes(),
  t_rattle: iaRattle(),
  t_fuel: iaPour(),
  charge: iaCharge(),
});
ICOW.snp = 'snp';
