for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.dbg.js']) require('../../src/' + f);
(async () => {
  const pat = process.argv[2];
  const T = G.tests.T || G.tests.list;
  for (const t of T) {
    if (t.name.indexOf(pat) < 0) continue;
    const t0 = Date.now();
    let r;
    try {
      r = t.fn({ quick: false, runs: [] });
    } catch (e) {
      r = { pass: false, detail: 'threw ' + e.stack };
    }
    console.log((r.pass ? 'PASS ' : 'FAIL ') + t.name + ' — ' + r.detail + ' (' + (Date.now() - t0) + ' ms)');
  }
})();
