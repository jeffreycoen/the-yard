// browser: focus can't strand him; stick answers. Begin; FOCUS; a stance change mid-focus (the old reset path); parts and cancel visible?; cancel; sticks back?; push stick, time to 1 m/s; spin left in him
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2],
    nm = process.argv[3] || 'phone',
    seed = process.argv[4] || String(Math.floor(Math.random() * 1e9));
  console.log('seed', seed);
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: W, height: H } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=' + seed);
  await p.waitForTimeout(1500);
  await p.click('#go');
  await p.waitForTimeout(2500);
  const vis = () =>
    p.evaluate(
      () =>
        ['stick', 'astick', 'tatk', 'tfoc', 'parts', 'confirm', 'cancel']
          .map(
            (id) =>
              id +
              ':' +
              (getComputedStyle(document.getElementById(id)).display !== 'none' &&
              document.getElementById(id).getBoundingClientRect().width > 0
                ? 1
                : 0),
          )
          .join(' ') +
        ' verb ' +
        G.app.A.verb +
        ' focus ' +
        !!G.app.A.focus +
        ' clock ' +
        document.getElementById('turn').textContent,
    );
  await p.click('#tfoc');
  await p.waitForTimeout(600);
  console.log('in focus     ', await vis());
  await p.evaluate(() => {
    const A = G.app.A;
    A.verb = 0;
    G.app.refreshHUD && G.app.refreshHUD();
  });
  await p.waitForTimeout(600);
  console.log(
    'verb knocked ',
    await vis(),
    await p.evaluate(() => [
      document.body.className,
      document.getElementById('stick').style.display,
      document.getElementById('twin').style.display,
      G.app.A.g.s.live,
      G.app.A.uiKey,
      G.app.A.modal,
    ]),
  );
  await p.click('#tfoc');
  await p.waitForTimeout(600);
  console.log('reopened     ', await vis());
  await p.click('#cancel');
  await p.waitForTimeout(600);
  console.log('after cancel ', await vis());
  const r = await p.evaluate(() => {
    const R = document.getElementById('stick').getBoundingClientRect();
    return [R.left + R.width / 2, R.top + R.height / 2];
  });
  const s0 = await p.evaluate(() => G.app.A.g.s.steps);
  await p.mouse.move(r[0], r[1]);
  await p.mouse.down();
  await p.mouse.move(r[0] + 60, r[1], { steps: 2 });
  let got = null;
  const tr = [];
  for (let i = 0; i < 40 && !got; i++) {
    await p.waitForTimeout(50);
    const v = await p.evaluate(() => {
      const g = G.app.A.g,
        o = G.game.op(g),
        F = g.w.F,
        S = 39 + 0,
        b = o.b;
      const N = G.core.S;
      return [g.s.steps, Math.hypot(F[b * N + 7], F[b * N + 9]), Math.abs(F[b * N + 11])];
    });
    tr.push(v);
    if (v[1] > 1) got = v;
  }
  await p.waitForTimeout(800);
  const spin = await p.evaluate(() => {
    const g = G.app.A.g,
      o = G.game.op(g),
      F = g.w.F,
      N = G.core.S;
    return Math.abs(F[o.b * N + 11]);
  });
  await p.mouse.up();
  console.log(
    'stick: game steps from push to 1 m/s',
    got ? got[0] - s0 : 'not reached',
    '| first samples',
    JSON.stringify(tr.slice(0, 6).map((v) => [v[0] - s0, +v[1].toFixed(2)])),
    '| yaw spin while walking',
    spin.toFixed(3),
  );
  console.log('errors', errs);
  await b.close();
})();
