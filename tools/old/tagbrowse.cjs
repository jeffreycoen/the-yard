// browser: tag and laser. Begin; tap the zombie (tag); walk sideways 1.2 s with the left stick (aim should stay on the tag); laser end point; FOCUS opens on the tag; screenshots
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2],
    nm = process.argv[3] || 'phone',
    dsf = +(process.argv[4] || 1);
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const seed = process.argv[5] || String(Math.floor(Math.random() * 1e9));
  console.log('seed', seed);
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dsf, hasTouch: nm === 'phone' });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=' + seed);
  await p.waitForTimeout(1500);
  await p.click('#go');
  await p.waitForTimeout(3000);
  const st = () =>
    p.evaluate(() => {
      const A = G.app.A,
        g = A.g,
        s = g.s,
        F = g.w.F,
        S = 13;
      const z = s.ents.find((e) => e.t === 'zdead');
      const o = G.game.op(g);
      const L = G.app.laserLine ? G.app.laserLine(g, performance.now()) : null;
      return {
        tag: A.tag,
        hold: A.tagHold,
        lock: A.lock,
        ret: A.ret && A.ret.map((v) => +v.toFixed(2)),
        radio: s.radio.slice(-1)[0].txt,
      };
    });
  const zs = await p.evaluate(() => {
    const A = G.app.A,
      g = A.g,
      z = g.s.ents.find((e) => e.t === 'zdead'),
      F = g.w.F,
      S = 13;
    const q = A.cam.project(F[z.b * S], F[z.b * S + 1], F[z.b * S + 2]);
    const r = A.cv.getBoundingClientRect();
    return [q[0] + r.left, q[1] + r.top];
  });
  if (nm === 'phone') {
    console.log(
      'tap at',
      zs,
      await p.evaluate((z) => {
        const el = document.elementFromPoint(z[0], z[1]);
        return el.id + '.' + el.className;
      }, zs),
    );
    await p.touchscreen.tap(zs[0], zs[1]);
  } else {
    await p.mouse.move(zs[0], zs[1]);
    await p.waitForTimeout(300);
    await p.keyboard.press('t');
  }
  await p.waitForTimeout(500);
  console.log('after tag', JSON.stringify(await st()));
  await p.screenshot({ path: out + '/' + nm + '-g1-tagged.png' });
  const r = await p.evaluate(() => {
    const R = document.getElementById('stick').getBoundingClientRect();
    return [R.left + R.width / 2, R.top + R.height / 2];
  });
  await p.mouse.move(r[0], r[1]);
  await p.mouse.down();
  await p.mouse.move(r[0] + 60, r[1], { steps: 4 });
  await p.waitForTimeout(1200);
  await p.mouse.up();
  await p.waitForTimeout(300);
  console.log('after walking', JSON.stringify(await st()));
  await p.screenshot({ path: out + '/' + nm + '-g2-walked.png' });
  await p.click('#tfoc');
  await p.waitForTimeout(800);
  console.log('focus on', await p.evaluate(() => G.app.A.focus && G.app.A.focus.t));
  await p.click('#cancel');
  await p.waitForTimeout(300);
  console.log('errors', errs);
  await b.close();
})();
