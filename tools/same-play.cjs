// Prints numbers that change if the game's behaviour changes: the embedded reference run's hash, and fixed yard runs (shots at the zombie, then
// what it does when down). Run it before and after any change that must not change play, and compare the output line for line.
// node tools/same-play.cjs [source folder, default src]
const path = require('path'),
  { execFileSync } = require('child_process');
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..', 'src'));
const out = [];
{
  const code = `for (const f of ['ref.js','core.js','walker.js','body.js','lib.js','game.js','cam.js','tests.js']) { try { require(${JSON.stringify(dir)} + '/' + f); } catch (e) { if (f !== 'ref.js') throw e; } }
  const Gm = G.game, R = G.REF; const r = Gm.replay(R.seed, R.log); console.log('reference run seed ' + R.seed + ': hash ' + Gm.hashGame(r.g) + ' (embedded ' + R.hash + '), steps ' + r.g.s.steps);
  for (const seed of [12345, 4242]) { const g = Gm.newGame(seed, { yard: 1 }); Gm.cmd(g, ['l', 2]); Gm.runToRest(g); for (let i = 0; i < 40; i++) { Gm.cmd(g, ['w', 15]); Gm.runToRest(g); } console.log('yard seed ' + seed + ' after 10 s: hash ' + Gm.hashGame(g)); }`;
  out.push(execFileSync(process.execPath, ['-e', code], { encoding: 'utf8' }).trim());
}
for (const a of [
  ['12345', 'p45', '0', '4'],
  ['4242', 'ar', '4', '8'],
  ['90211', 'r22', '0', '8'],
])
  out.push(
    execFileSync(process.execPath, [path.join(__dirname, 'hits.cjs'), ...a, '20'], { encoding: 'utf8' })
      .replace(/,"secs":"\d+"/, '')
      .trim(),
  );
out.push(
  execFileSync(process.execPath, [path.join(__dirname, 'downed.cjs'), '4242', 'p45', '0', '8', '30'], {
    encoding: 'utf8',
  }).trim(),
);
console.log(out.join('\n'));
