// browser: two-stick play. Begin; screenshot; right stick pushed toward it; ATTACK; FOCUS with head and left leg called; FIRE; screenshots of each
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
  await p.screenshot({ path: out + '/' + nm + '-t0-opening.png' });
  await p.click('#go');
  await p.waitForTimeout(1500);
  const st = () =>
    p.evaluate(() => {
      const g = G.app.A.g,
        s = g.s;
      return {
        live: s.live,
        steps: s.steps,
        ammo: s.kit.ammo.a22,
        focus: Math.round(s.focus == null ? 100 : s.focus),
        dist: +G.game.liveDist(g).toFixed(2),
        last: JSON.stringify(s.log.slice(-1)),
        radio: s.radio.slice(-1)[0].txt.slice(0, 120),
      };
    });
  console.log('begin', JSON.stringify(await st()));
  await p.screenshot({ path: out + '/' + nm + '-t1-running.png' });
  await p.click('#tatk');
  await p.waitForTimeout(2500);
  console.log('after ATTACK', JSON.stringify(await st()));
  await p.click('#tfoc');
  await p.waitForTimeout(1500);
  const s0 = await st();
  await p.waitForTimeout(1000);
  const s1 = await st();
  console.log('focus open: time stopped?', s0.steps === s1.steps, 'steps', s1.steps);
  await p.click('#parts button[data-p="1"]');
  await p.waitForTimeout(400);
  await p.click('#parts button[data-p="6"]');
  await p.waitForTimeout(800);
  console.log('confirm reads', await p.evaluate(() => document.getElementById('confirm').textContent));
  await p.screenshot({ path: out + '/' + nm + '-t2-focus.png' });
  await p.click('#confirm');
  await p.waitForTimeout(800);
  await p.screenshot({ path: out + '/' + nm + '-t3-slowed.png' });
  await p.waitForTimeout(6000);
  console.log('after FIRE', JSON.stringify(await st()));
  console.log(
    'radio',
    JSON.stringify(await p.evaluate(() => G.app.A.g.s.radio.slice(-4).map((r) => r.txt.slice(0, 110)))),
  );
  console.log('errors', errs);
  await b.close();
})();
