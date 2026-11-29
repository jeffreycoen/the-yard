// phone-size check of aiming at the start of the yard: tap the rifle button, tap the zombie's marker, screenshots
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2],
    file = process.argv[3] || 'index.html';
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, file) + '?seed=12345');
  await p.waitForTimeout(1500);
  await p.evaluate(() => document.querySelector('#go').click());
  await p.waitForTimeout(1500);
  await p.screenshot({ path: out + '/a0-start.png' });
  const btn = await p.$$eval('.vb', (bs) => bs.map((x) => [x.textContent, x.className]));
  console.log(JSON.stringify(btn));
  await p.locator('.vb', { hasText: 'rifle' }).first().tap();
  await p.waitForTimeout(600);
  await p.screenshot({ path: out + '/a1-rifle-picked.png' });
  console.log('hint:', await p.textContent('#hint'));
  const lab = await p.$$eval('#labels > *', (ls) =>
    ls.map((l) => {
      const r = l.getBoundingClientRect();
      return [l.textContent, r.x + r.width / 2, r.y + r.height / 2];
    }),
  );
  console.log(JSON.stringify(lab));
  const z = lab.find((l) => l[0].includes('☠')) || lab[0];
  await p.touchscreen.tap(z[1], z[2] + 30);
  await p.waitForTimeout(900);
  await p.screenshot({ path: out + '/a2-target-tapped.png' });
  console.log('hint:', await p.textContent('#hint'), '| confirm:', await p.textContent('#confirm').catch(() => '-'));
  console.log(
    await p.evaluate(() => {
      const g = G.app.A.g,
        w = g.w,
        S = G.core.S,
        o = G.game.op(g),
        e = g.s.ents[g.s.zIdx];
      const ax = w.F[o.b * S] + G.app.A.aim[0] / G.game.Q,
        az = w.F[o.b * S + 2] + G.app.A.aim[1] / G.game.Q;
      return JSON.stringify({
        aim: [ax, az],
        z: [w.F[e.b * S], w.F[e.b * S + 2]],
        flag: w.I[e.b * G.core.NI + G.core.IO.FL],
        ent: !!G.game.aimEnt(g, ax, az, 1.0),
      });
    }),
  );
  console.log('errors', errs);
  await b.close();
})();
