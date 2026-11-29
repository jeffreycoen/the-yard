for (const f of ['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']) require('../src/' + f);
(async () => {
  const quick = process.argv.includes('--quick');
  const t0 = Date.now();
  const res = await G.tests.runAll({ quick });
  for (const r of res)
    console.log(
      (r.pass ? 'PASS' : 'FAIL') + ' [' + r.group + '] ' + r.name + ' — ' + r.detail + ' (' + r.ms.toFixed(0) + ' ms)',
    );
  console.log(
    res.filter((r) => r.pass).length +
      ' of ' +
      res.length +
      ' passed in ' +
      ((Date.now() - t0) / 1000).toFixed(1) +
      ' s',
  );
})();
