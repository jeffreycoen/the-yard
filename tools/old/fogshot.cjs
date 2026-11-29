// browser: the darkness outside his view at several turns of the camera (version 61). args: outdir tag html [seed]
const { chromium } = require('playwright');
(async () => {
  const [out, tag, html, seed] = process.argv.slice(2);
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + html + '?seed=' + (seed || '7'));
  await p.waitForTimeout(1500);
  await p.click('#go');
  await p.waitForTimeout(200);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(500);
  await p.evaluate(() => {
    const g = G.app.A.g,
      w = g.w,
      o = G.game.op(g),
      F = w.F,
      S = G.core.S,
      O = G.core.O,
      b = o.b * S,
      a = -2.3;
    w.setPose(o.b, F[b + O.PX] + 4, F[b + O.PY], F[b + O.PZ] - 1.5, Math.cos(a / 2), 0, Math.sin(a / 2), 0);
    w.setVel && w.setVel(o.b, 0, 0, 0);
  });
  await p.waitForTimeout(500);
  for (const dy of [0, 1.2, 2.4, 3.6]) {
    await p.evaluate((d) => {
      const A = G.app.A;
      A.cam.yaw = Math.PI + d;
      A.cam.zoom *= 1;
      A.cam.update();
    }, dy);
    await p.waitForTimeout(700);
    await p.screenshot({ path: out + '/fog-' + tag + '-' + dy + '.png' });
  }
  console.log('[' + tag + '] errors', JSON.stringify(errs));
  await b.close();
})();
