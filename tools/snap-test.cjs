// Does a game saved as it stands (Gm.snapTake) and put back (Gm.snapRestore) go on exactly as the original does?
//   node tools/snap-test.cjs [save.json | seed] [inputs]
// With a save file (a page save: {seed, log}, such as tools/found/snap-long.json, the default) it plays those inputs; with a number, or "new" for a
// fresh one (printed first), it makes that many inputs of random stick moves and stance changes from that seed (default 1500).
// The game is played to a point, taken partway through an input's steps (one step in), carried as the browser's storage would carry it (structured clone), and
// put back in a fresh Node process, where nothing the first process holds outside the game can help. There it plays the rest of the inputs. A
// third fresh process plays the whole record from the start, as the old restore did. All three must end with every value in the game the same
// (compared one by one, with which objects are shared), not only the same hash. Exit code 1 on any difference.
const path = require('path'),
  fs = require('fs'),
  v8 = require('v8'),
  os = require('os'),
  cp = require('child_process');
require('../src/join.cjs').load(['core.js', 'walker.js', 'body.js', 'lib.js', 'game.js', 'cam.js', 'tests.js']);
const Gm = G.game;
const role = process.env.SNAP_ROLE;
function inputs(arg, nIn) {
  if (arg && !/^(\d+|new)$/.test(arg)) {
    const sv = JSON.parse(fs.readFileSync(arg, 'utf8'));
    return { seed: sv.seed, log: sv.log, from: arg };
  }
  const seed = arg === 'new' || !arg ? (Math.random() * 900000 + 100000) | 0 : +arg;
  let x = seed >>> 0;
  const rnd = () => (x = (Math.imul(x, 1103515245) + 12345) >>> 0) / 4294967296;
  const log = [['l', 2]];
  let sx = 0,
    sz = 0,
    stance = 0;
  while (log.length < (nIn || 1500)) {
    if (rnd() < 0.08) {
      const a = rnd() * Math.PI * 2,
        m = rnd() < 0.2 ? 0 : 40 + rnd() * 60;
      sx = Math.round(Math.cos(a) * m) || 0;
      sz = Math.round(Math.sin(a) * m) || 0;
    }
    if (rnd() < 0.01) {
      stance = (stance + 1 + ((rnd() * 2) | 0)) % 3; /* always a different stance: the same one again is refused */
      log.push(['s', stance]);
    }
    log.push(['w', 2, sx, sz, 0, 0]);
  }
  return { seed, log, from: 'made from seed ' + seed };
}
function play(g, log, a, b) {
  for (let i = a; i < b; i++) {
    if (!Gm.cmd(g, log[i])) continue;
    Gm.runToRest(g);
  }
}
// every value the same, and the same objects shared in the same places; returns the first differences found
function differences(x, y) {
  const out = [],
    fw = new Map(),
    bw = new Map();
  const walk = (a, b, p) => {
    if (out.length > 20) return;
    if (typeof a !== 'object' || a === null || typeof b !== 'object' || b === null) {
      if (!Object.is(a, b)) out.push(p + ': ' + String(a).slice(0, 50) + ' / ' + String(b).slice(0, 50));
      return;
    }
    if (fw.has(a) || bw.has(b)) {
      if (fw.get(a) !== b || bw.get(b) !== a) out.push(p + ': shared differently');
      return;
    }
    fw.set(a, b);
    bw.set(b, a);
    if (ArrayBuffer.isView(a) || ArrayBuffer.isView(b)) {
      if (!ArrayBuffer.isView(a) || !ArrayBuffer.isView(b) || a.constructor !== b.constructor || a.length !== b.length)
        return out.push(p + ': typed array kind or length');
      for (let i = 0; i < a.length; i++)
        if (!Object.is(a[i], b[i])) return out.push(p + '[' + i + ']: ' + a[i] + ' / ' + b[i]);
      return;
    }
    const ka = Object.keys(a),
      kb = Object.keys(b);
    if (ka.join('|') !== kb.join('|'))
      out.push(p + ': keys ' + ka.filter((k) => !kb.includes(k)) + ' / ' + kb.filter((k) => !ka.includes(k)));
    for (const k of ka) walk(a[k], b[k], p + '.' + k);
  };
  walk(x, y, 'g');
  return out;
}
const tmp = (n) => path.join(os.tmpdir(), 'snap-test-' + process.pid + '-' + n);
if (role === 'restore') {
  const [snapF, inF, cut, outF] = process.argv.slice(2);
  const { log } = JSON.parse(fs.readFileSync(inF, 'utf8'));
  const t0 = process.hrtime.bigint();
  const g = Gm.snapRestore(v8.deserialize(fs.readFileSync(snapF)));
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  Gm.runToRest(g);
  play(g, log, +cut + 1, log.length);
  fs.writeFileSync(outF, v8.serialize({ ms, snap: Gm.snapTake(g).root }));
} else if (role === 'replay') {
  const [inF, outF] = process.argv.slice(2);
  const { seed, log } = JSON.parse(fs.readFileSync(inF, 'utf8'));
  const t0 = process.hrtime.bigint();
  const g = Gm.newGame(seed, { yard: 1 });
  play(g, log, 0, log.length);
  fs.writeFileSync(outF, v8.serialize({ ms: Number(process.hrtime.bigint() - t0) / 1e6, snap: Gm.snapTake(g).root }));
} else {
  const arg = process.argv[2] || path.join(__dirname, 'found', 'snap-long.json');
  const IN = inputs(arg, +process.argv[3]);
  IN.log = JSON.parse(
    JSON.stringify(IN.log),
  ); /* as the page's own save carries it: through JSON, as the other two processes read it */
  console.log('inputs:', IN.from, '· seed', IN.seed, '·', IN.log.length, 'inputs');
  const inF = tmp('in.json');
  fs.writeFileSync(inF, JSON.stringify({ seed: IN.seed, log: IN.log }));
  const g = Gm.newGame(IN.seed, { yard: 1 });
  let cut = Math.floor(IN.log.length * 0.6);
  play(g, IN.log, 0, cut);
  while (cut < IN.log.length && !Gm.cmd(g, IN.log[cut]))
    cut++; /* the cut falls inside an input that was taken, one step into it */
  if (g.s.res) Gm.tick(g);
  let t0 = process.hrtime.bigint();
  const sn = Gm.snapTake(g);
  const takeMs = Number(process.hrtime.bigint() - t0) / 1e6;
  const buf = v8.serialize(sn);
  const snapF = tmp('snap.bin');
  fs.writeFileSync(snapF, buf);
  console.log(
    'taken at input',
    cut,
    'of',
    IN.log.length,
    '· step',
    g.s.steps,
    '· mid-input',
    !!g.s.res,
    '· take',
    takeMs.toFixed(1),
    'ms ·',
    (buf.length / 1e6).toFixed(2),
    'MB',
  );
  Gm.runToRest(g);
  play(g, IN.log, cut + 1, IN.log.length);
  const A = Gm.snapTake(g).root;
  const run = (r, args) => {
    const o = tmp(r + '.bin');
    cp.execFileSync(process.execPath, [__filename, ...args, o], {
      env: { ...process.env, SNAP_ROLE: r },
      stdio: 'inherit',
    });
    const v = v8.deserialize(fs.readFileSync(o));
    fs.unlinkSync(o);
    return v;
  };
  const B = run('restore', [snapF, inF, String(cut)]);
  const C = run('replay', [inF]);
  console.log('restore', B.ms.toFixed(0), 'ms · replay from the start', C.ms.toFixed(0), 'ms · game steps', g.s.steps);
  const dB = differences(A, B.snap),
    dC = differences(A, C.snap);
  console.log(
    dB.length
      ? 'RESTORED GAME DIFFERS:\n  ' + dB.join('\n  ')
      : 'restored and played on: the same as the original in every value',
  );
  console.log(
    dC.length
      ? 'REPLAYED GAME DIFFERS:\n  ' + dC.join('\n  ')
      : 'played again from the start: the same as the original in every value',
  );
  for (const f of [inF, snapF]) fs.unlinkSync(f);
  process.exit(dB.length || dC.length ? 1 : 0);
}
