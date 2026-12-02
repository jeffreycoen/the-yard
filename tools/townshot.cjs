// browser: a new town from the opening card, the Yard, then the jeep put near the north gap moving north so it goes on into the next place, and on again.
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
  await p.click('#tnw');
  const t0 = Date.now();
  await p.waitForFunction(() => G.app.A.g && G.app.A.g.s.secs && document.querySelector('#go'), null, { timeout: 600000 });
  console.log('town built in the browser in', Date.now() - t0, 'ms');
  await p.waitForTimeout(500);
  await shot('1-card');
  console.log('town', await p.evaluate(() => JSON.stringify(G.app.A.g.s.secs.map((q) => q.k))));
  await p.click('#go');
  await p.waitForTimeout(4000);
  await shot('2-home');
  // the jeep with him in it, set on the road near the north gap moving north at 8 m/s, as if driven there (the drive itself is checked in node by town-test.cjs)
  const hop = () =>
    p.evaluate(() => {
      const g = G.app.A.g,
        Gm = G.game,
        e = Gm.jeepOf(g),
        w = g.w,
        F = w.F,
        S = G.core.S;
      if (!g.s.drive) Gm.jeepSeatNow(g, e);
      const dz = 23 - F[e.b * S + 2],
        dx = g.M.road.x - F[e.b * S];
      for (const b of [e.b, e.scr].concat(e.wh, [Gm.op(g).b])) {
        w.setPos(b, F[b * S] + dx, F[b * S + 1], F[b * S + 2] + dz);
        w.setVel(b, 0, 0, 8);
      }
      const gun = Gm.op(g).gun;
      if (gun) w.setPos(gun.b, F[gun.b * S] + dx, F[gun.b * S + 1], F[gun.b * S + 2] + dz);
    });
  for (let k = 1; k <= (+process.env.HOPS || 2); k++) {
    await hop();
    await p.waitForFunction((k) => G.app.A.g.s.sec === k, k, { timeout: 600000 });
    await p.waitForTimeout(3000);
    console.log('in place', k, await p.evaluate(() => JSON.stringify({ k: G.app.A.g.s.town.k, z: G.app.A.g.w.F[G.game.jeepOf(G.app.A.g).b * G.core.S + 2].toFixed(1), area: G.app.A.g.w.nOrder, live: G.game.zEnts(G.app.A.g).length, fps: document.getElementById('fps') && document.getElementById('fps').textContent })));
    await shot(2 + k + '-place' + k);
  }
  console.log('errors', errs.length ? errs.join('\n') : 'none');
  await b.close();
})();
