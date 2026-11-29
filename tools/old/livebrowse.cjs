// browser: the briefing with auto-pause ticked, Begin, then Wait pressed until it pauses; phone or desktop screenshots
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2],
    nm = process.argv[3] || 'phone';
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({
    viewport: { width: W, height: H },
    deviceScaleFactor: 2,
    hasTouch: nm === 'phone',
    isMobile: nm === 'phone',
  });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=12345');
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    const l = document.querySelector('#lv');
    if (l) l.scrollIntoView();
  });
  await p.waitForTimeout(300);
  await p.screenshot({ path: out + '/' + nm + '-l0-brief.png' });
  await p.evaluate(() => document.querySelector('#go').click());
  await p.waitForTimeout(1200);
  console.log(
    'live',
    await p.evaluate(() => G.app.A.g.s.live),
    'button',
    await p.textContent('#endturn'),
    'ap',
    await p.textContent('#ap'),
  );
  await p.screenshot({ path: out + '/' + nm + '-l1-start.png' });
  for (let i = 0; i < 6; i++) {
    await p.click('#endturn');
    await p.waitForTimeout(700);
    if (i === 1) await p.screenshot({ path: out + '/' + nm + '-l2-running.png' });
    for (let k = 0; k < 100; k++) {
      await p.waitForTimeout(250);
      if (await p.evaluate(() => !G.app.A.g.s.res && !G.app.A.run)) break;
    }
    const st = await p.evaluate(() => {
      const g = G.app.A.g;
      return [G.game.liveDist(g).toFixed(2), g.s.paused || ''];
    });
    console.log('wait', i + 1, st.join(' '));
    if (st[1]) {
      await p.waitForTimeout(500);
      await p.screenshot({ path: out + '/' + nm + '-l3-paused.png' });
      break;
    }
  }
  console.log('errors', errs);
  await b.close();
})();
