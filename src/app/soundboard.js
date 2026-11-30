// app.js, part: the soundboard, a page for hearing each zombie voice on its own (open the game's address with ?sounds=1). The parts are joined in the order src/sources.json lists and share one scope.

// As coldsnap's soundboard: it mounts instead of the game (no yard, no physics, no drawing) and makes no sound of its own; every button calls the same
// zvPlay the game uses. Buttons act on the finger landing. The first touch starts the sound (iPhone allows sound only after a touch); if the phone's
// silent switch is on, iPhone plays no web sound at all.
const ZVD = {
  moan: 'Unaware, now and then: a long low moan through "uh", "aw" and "oo", swelling then sagging, breaking into a creaky rattle at the end, with air out after.',
  growl:
    'Searching and hunting: a deep growl made of separate uneven creaks (about 26 to 42 a second), wet in the throat, sometimes two in a row with a breath between.',
  snarl:
    'Notices him from far off in his sight, or grabs him: lips pulled back ("ae"), rising then falling, rough, sometimes with a quick breath in first.',
  shout: 'Searching and hunting: a short barked "ah".',
  scream:
    'The surprise (it notices him from within 5 m or from out of his sight), for zombies with a high voice: a gasp in, then a scream that leaps up, flutters, often cracks, and falls away.',
  bellow:
    'The same surprise, for zombies with a big voice: a gasp in, then a deep gritty roar that rises, holds and sinks, with patches at half pitch.',
  pain: 'A wound or a torn limb: a sharp yelp that jumps nearly an octave, often cracking.',
  effort: 'Down or crawling: a short strained grunt with breath.',
  lunge: 'The moment it springs at him: a quick breath in, then a rising shriek.',
  bite: 'Its teeth in him: a wet, gurgling growl with two clicks of teeth.',
  death: 'A head kill: a sinking, gurgling rattle that slows and runs out in air.',
};
function soundBoard() {
  const seed = (Date.now() % 900000) + 100000;
  let who = 1;
  const tr = () => zvTraits(seed, who),
    el = document.createElement('div');
  el.style.cssText =
    'position:fixed;inset:0;overflow:auto;background:#0b131c;color:#d9e2ea;touch-action:pan-y;-webkit-overflow-scrolling:touch;font:15px system-ui,sans-serif;-webkit-user-select:none;user-select:none;z-index:100';
  const B =
    'flex:1;padding:14px 0;border-radius:10px;border:1px solid #3a5168;background:#132232;color:#d9e2ea;font-size:15px;font-weight:700;touch-action:manipulation';
  let h =
    '<div style="max-width:480px;margin:0 auto;padding:16px 16px 40px"><div style="text-align:center;font-weight:800;letter-spacing:.2em;font-size:20px;color:#e8a24a">ZOMBIE VOICES</div>' +
    '<div style="text-align:center;opacity:.8;font-size:13px;margin:8px 0 4px">Tap NEAR (2 m, beside you) or FAR (20 m, to the left). Each tap makes a new one; no two are the same. Headphones are best.</div>' +
    '<div style="display:flex;gap:8px;align-items:center;margin:14px 0"><button data-w="-1" style="' +
    B +
    '">&lt; ZOMBIE</button><div id="zvwho" style="flex:2;text-align:center;font-size:13px"></div><button data-w="1" style="' +
    B +
    '">ZOMBIE &gt;</button></div>';
  for (const k of ZVN)
    h +=
      '<div style="border:1px solid #2a3c50;border-radius:12px;padding:12px;margin-top:10px;background:#0f1b27"><div style="font-weight:800;letter-spacing:.12em">' +
      k.toUpperCase() +
      '</div><div style="font-size:13px;opacity:.8;margin:6px 0 10px;line-height:1.4">' +
      ZVD[k] +
      '</div><div style="display:flex;gap:8px"><button data-k="' +
      k +
      '" data-d="2" style="' +
      B +
      '">NEAR</button><button data-k="' +
      k +
      '" data-d="20" style="' +
      B +
      '">FAR</button></div></div>';
  h +=
    '<div style="text-align:center;font-size:12px;opacity:.55;margin-top:18px;line-height:1.5">Every sound here is the game\'s own voice maker.<br>Take ?sounds=1 off the address to go back to the game.</div></div>';
  el.innerHTML = h;
  document.documentElement.style.touchAction = document.body.style.touchAction = 'pan-y'; // the game's page blocks scrolling; this page needs it
  document.body.appendChild(el);
  const show = () => {
    const t = tr();
    el.querySelector('#zvwho').textContent =
      'Zombie ' +
      who +
      ': pitch ' +
      Math.round(t.p * 100) +
      '%, throat ' +
      Math.round((1 / t.fm) * 100) +
      '%, ' +
      (t.bellow ? 'bellows' : 'screams');
  };
  show();
  el.addEventListener('pointerdown', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const c = au();
    if (!c) return;
    if (c.state !== 'running') c.resume();
    if (b.dataset.w) {
      who = Math.max(1, Math.min(6, who + +b.dataset.w));
      show();
      return;
    }
    const d = +b.dataset.d,
      x = d > 5 ? -d * 0.7 : 0.6,
      z = d > 5 ? -d * 0.7 : -1.9,
      go = () => zvPlay(b.dataset.k, tr(), zvAt(x, z));
    if (c.state === 'running') go();
    else setTimeout(go, 60);
  });
}
