// browser: a new town from the opening card, its map, the Yard, then he is set at the east gap, in the place east of home, and in the place north of that.
// args: outdir phone|desktop dsf [version label]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2],
    nm = process.argv[3] || 'phone',
    dsf = +(process.argv[4] || 1),
    v = process.argv[5] || 'town';
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dsf, hasTouch: nm === 'phone' });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const shot = (n) => p.screenshot({ path: out + '/' + v + '-' + nm + '-' + n + '.png' });
  await p.goto('file://' + path.join(__dirname, '../src', 'index.html') + (process.env.Q || ''));
  await p.waitForSelector('#tnw', { timeout: 60000 });
  await p.click('#tnw', { noWaitAfter: true, timeout: 600000 });
  const t0 = Date.now();
  await p.waitForFunction(() => G.app.A.g && G.app.A.g.s.secs && document.querySelector('#go'), null, { timeout: 600000 });
  console.log('town built in the browser in', Date.now() - t0, 'ms');
  await p.waitForTimeout(500);
  await shot('1-card');
  console.log('town', await p.evaluate(() => JSON.stringify(G.app.A.g.s.secs.map((q) => q.k))));
  // the map of the square, from the card
  await p.click('#tmv');
  await p.waitForTimeout(400);
  await shot('1b-map');
  await p.click('#tx');
  await p.waitForTimeout(300);
  await p.click('#go');
  await p.waitForTimeout(4000);
  await shot('2-home');
  // he is set down on foot at a spot (a test's liberty; the walk through every gap is checked in node by town-walk.cjs)
  const put = (x, z) =>
    p.evaluate(
      ([x, z]) => {
        const g = G.app.A.g,
          o = G.game.op(g),
          w = g.w,
          F = w.F,
          S = G.core.S,
          dx = x - F[o.b * S],
          dz = z - F[o.b * S + 2];
        for (const b of [o.b].concat(o.gun ? [o.gun.b] : [])) (w.setPos(b, F[b * S] + dx, F[b * S + 1], F[b * S + 2] + dz), w.setVel(b, 0, 0, 0));
      },
      [x, z],
    );
  const gap = (sx) => p.evaluate((sx) => ((G.app.A.g.M.sideGaps || []).find((v) => v[0] === sx) || [])[1], sx);
  const info = async (n) =>
    console.log(n, await p.evaluate(() => JSON.stringify({ sec: G.app.A.g.s.sec + 1, k: G.app.A.g.s.town.k, area: G.app.A.g.w.nOrder, live: G.game.zEnts(G.app.A.g).length, fps: document.getElementById('fps') && document.getElementById('fps').textContent })));
  const gz = await gap(1);
  await put(16, gz);
  await p.waitForTimeout(3000);
  await shot('3-east-gap');
  await put(26.5, gz);
  await p.waitForFunction(() => G.app.A.g.s.sec === 2, null, { timeout: 600000 });
  await p.waitForTimeout(3000);
  await info('east of home');
  await shot('4-east-place');
  await put(await p.evaluate(() => G.app.A.g.M.road.x), 26.5);
  await p.waitForFunction(() => G.app.A.g.s.sec === 5, null, { timeout: 600000 });
  await p.waitForTimeout(3000);
  await info('north of that');
  await shot('5-north-place');
  console.log('errors', errs.length ? errs.join('\n') : 'none');
  await b.close();
})();
