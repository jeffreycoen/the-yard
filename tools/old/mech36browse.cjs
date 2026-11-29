// browser, version 36: the machine-legged zombie comes on; readout, rockets, tag, laser, FOCUS parts; screenshots. args: outdir phone|desktop dsf seed
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2],
    nm = process.argv[3] || 'phone',
    dsf = +(process.argv[4] || 1);
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const seed = process.argv[5] || String(Math.floor(Math.random() * 1e9));
  console.log('[' + nm + '] seed', seed);
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dsf, hasTouch: nm === 'phone' });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=' + seed);
  await p.waitForTimeout(1500);
  await p.click('#go');
  await p.waitForTimeout(1500);
  const st = () =>
    p.evaluate(() => {
      const g = G.app.A.g,
        s = g.s,
        z = s.ents[s.zIdx],
        m = G.game.zOf(g);
      let th = 0;
      for (const t of m.thrusters) th = Math.max(th, t.cur);
      return {
        t: +(s.steps / 60).toFixed(1),
        dist: +G.game.liveDist(g).toFixed(2),
        st: z.st,
        falls: z.falls | 0,
        rises: z.rises | 0,
        thr: +th.toFixed(3),
        obj: document.getElementById('obj').innerText.replace(/\n/g, ' | '),
      };
    });
  console.log('[' + nm + '] start', JSON.stringify(await st()));
  await p.screenshot({ path: out + '/' + nm + '-m1-start.png' });
  let shot = 0;
  for (let i = 0; i < 40; i++) {
    await p.waitForTimeout(500);
    const q = await st();
    if (q.thr > 0.03 && !shot) {
      shot = 1;
      await p.screenshot({ path: out + '/' + nm + '-m2-rockets.png' });
      console.log('[' + nm + '] rockets firing', JSON.stringify(q));
    }
    if (q.dist < 4.5) break;
  }
  console.log('[' + nm + '] after walking', JSON.stringify(await st()));
  await p.screenshot({ path: out + '/' + nm + '-m3-closer.png' });
  const zs = await p.evaluate(() => {
    const A = G.app.A,
      g = A.g,
      z = g.s.ents[g.s.zIdx],
      F = g.w.F,
      S = 13;
    const q = A.cam.project(F[z.b * S], F[z.b * S + 1], F[z.b * S + 2]);
    const r = A.cv.getBoundingClientRect();
    return [q[0] + r.left, q[1] + r.top];
  });
  if (nm === 'phone') await p.touchscreen.tap(zs[0], zs[1]);
  else {
    await p.mouse.move(zs[0], zs[1]);
    await p.waitForTimeout(300);
    await p.keyboard.press('t');
  }
  await p.waitForTimeout(400);
  console.log('[' + nm + '] tag', await p.evaluate(() => G.app.A.tag));
  await p.click('#tfoc');
  await p.waitForTimeout(800);
  console.log(
    '[' + nm + '] focus',
    await p.evaluate(() => !!G.app.A.focus),
    await p.evaluate(() => [...document.querySelectorAll('#parts button, .part')].map((b) => b.innerText).join(',')),
  );
  await p.screenshot({ path: out + '/' + nm + '-m4-focus.png' });
  console.log('[' + nm + '] errors', JSON.stringify(errs));
  await b.close();
})();
