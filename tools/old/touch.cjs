const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const ctx = await b.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  });
  const p = await ctx.newPage();
  const errs = [];
  p.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=12345');
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    document.querySelector('#pc').checked = true;
    document.querySelector('#go').click();
  });
  await p.waitForTimeout(1000);
  const cdp = await ctx.newCDPSession(p);
  const touch = async (pts) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pts[0][0], y: pts[0][1] }] });
    for (const q of pts.slice(1)) {
      await p.waitForTimeout(30);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: q[0], y: q[1] }] });
    }
    await p.waitForTimeout(40);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForTimeout(350);
  };
  const st = () =>
    p.evaluate(() => {
      const A = G.app.A,
        s = A.g.s;
      const r = A.aimW ? A.cam.project(A.aimW[0], 0.1, A.aimW[1]) : null;
      return {
        log: s.log.length,
        darts: s.ammo.dart,
        ap: s.ap,
        sticky: A.sticky,
        mark: r ? [Math.round(r[0]), Math.round(r[1])] : null,
        confirm: getComputedStyle(document.querySelector('#confirm')).display,
      };
    });
  await p.evaluate(() => G.app.pickVerb(G.game.VERB.DART));
  await p.waitForTimeout(300);
  await touch([[200, 380]]);
  let s0 = await st();
  console.log('tap to set the target', JSON.stringify(s0));
  for (const d of [
    [0, 0],
    [10, 6],
    [-14, 10],
    [20, -20],
  ]) {
    await touch([[s0.mark[0] + d[0], s0.mark[1] + d[1]]]);
    console.log('tap ' + d + ' px from the marker', JSON.stringify(await st()));
  }
  s0 = await st();
  const m = s0.mark;
  await touch([
    [m[0] + 5, m[1] + 5],
    [m[0] + 5, m[1] + 15],
    [m[0] + 5, m[1] + 25],
    [m[0] + 25, m[1] + 45],
    [m[0] + 45, m[1] + 65],
    [m[0] + 65, m[1] + 85],
  ]);
  let s1 = await st();
  console.log('drag the marker 60,80 px', JSON.stringify(s1), 'moved', s1.mark[0] - m[0], s1.mark[1] - m[1]);
  {
    const q = (await st()).mark;
    await touch([
      [q[0] + 3, q[1] + 2],
      [q[0] + 5, q[1] + 4],
    ]);
  }
  console.log('small wobble on the marker', JSON.stringify(await st()));
  await touch([[60, 700 - 100]]);
  console.log('tap far away', JSON.stringify(await st()));
  await p.screenshot({ path: path.join(process.argv[2], 'phone-aim-held.png') });
  await p.tap('#confirm');
  await p.waitForTimeout(600);
  console.log('CONFIRM button', JSON.stringify(await st()));
  console.log('errors:', errs.length ? errs.slice(0, 5) : 'none');
  await b.close();
})();
