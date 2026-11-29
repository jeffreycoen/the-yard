// browser: the movement stick. Begin, hold the stick pushed up (press Play by itself), screenshot, let go; then on desktop the W key
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2],
    nm = process.argv[3] || 'phone',
    dsf = +(process.argv[4] || 1);
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dsf });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=12345');
  await p.waitForTimeout(1500);
  await p.click('#go');
  await p.waitForTimeout(800);
  const pos = () =>
    p.evaluate(() => {
      const g = G.app.A.g,
        F = g.w.F,
        o = G.game.op(g);
      return {
        x: +F[o.b * G.core.S].toFixed(2),
        z: +F[o.b * G.core.S + 2].toFixed(2),
        play: G.app.A.play,
        stk: o.stk | 0,
        last: JSON.stringify(g.s.log.slice(-1)),
      };
    });
  const r = await p.evaluate(() => {
    const R = document.getElementById('stick').getBoundingClientRect();
    return [R.left + R.width / 2, R.top + R.height / 2, R.width];
  });
  console.log('stick at', r.map(Math.round).join(','), 'before', JSON.stringify(await pos()));
  await p.mouse.move(r[0], r[1]);
  await p.mouse.down();
  await p.mouse.move(r[0] + 10, r[1] - r[2] * 0.4, { steps: 4 });
  await p.waitForTimeout(3000);
  console.log('holding up 3 s', JSON.stringify(await pos()));
  await p.screenshot({ path: out + '/' + nm + '-s1-stick-held.png' });
  await p.mouse.up();
  await p.waitForTimeout(1500);
  console.log('let go 1.5 s', JSON.stringify(await pos()));
  if (nm === 'desktop') {
    await p.keyboard.down('d');
    await p.waitForTimeout(2000);
    console.log('D key 2 s', JSON.stringify(await pos()));
    await p.keyboard.up('d');
  }
  console.log('errors', errs);
  await b.close();
})();
