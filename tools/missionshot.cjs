// browser: pictures of a mission (version 176): the opening card, the opening tour's first stop, play from where he starts, the whole map from above,
// and the New mission list. args: outdir [phone|desktop] [seed] [mission]
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
(async () => {
  const out = process.argv[2] || 'shots',
    nm = process.argv[3] || 'phone',
    seed = process.argv[4] || String(100000 + Math.floor(Math.random() * 900000)),
    mis = process.argv[5] || 'clear-road';
  console.log('seed ' + seed);
  fs.mkdirSync(out, { recursive: true });
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: nm === 'phone' });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 400)));
  await p.clock.install({ time: 1e6 });
  await p.goto(
    'file://' +
      path.join(__dirname, '../src', 'index.html') +
      '?seed=' +
      seed +
      '&mission=' +
      mis +
      '&look=' +
      (process.env.LOOK || ''),
  );
  await p.clock.runFor(500);
  await p.waitForSelector('#go', { timeout: 90000 });
  const shot = async (n) => {
    await p.screenshot({ path: path.join(out, nm + '-' + n + '.png') });
    console.log('wrote ' + nm + '-' + n);
  };
  await shot('1-card');
  await p.click('#go');
  await p.clock.runFor(1500);
  await shot('2-tour');
  await p.evaluate(() => G.app.A.intro && G.app.A.intro.end && G.app.A.intro.end());
  for (let i = 0; i < 30 && (await p.evaluate(() => !!G.app.A.intro || !!G.app.A.arr)); i++) {
    await p.evaluate(
      () => (G.app.A.arr && G.app.A.arr.skip(), G.app.A.intro && G.app.A.intro.end && G.app.A.intro.end()),
    );
    await p.clock.runFor(200);
  }
  await p.clock.runFor(2500);
  await shot('3-play');
  // the whole map from above: the drawing follows him, so the view is pulled back over the map's middle
  await p.evaluate(() => {
    const r = G.app.A.r,
      d0 = r.draw;
    G._seeAll = 1;
    r.draw = function (cam) {
      cam.tx = 0;
      cam.tz = 0;
      cam.zoom = +(window.__Z || 46);
      cam.update();
      return d0.apply(this, arguments);
    };
    G.app.A.follow = false;
  });
  await p.evaluate((z) => (window.__Z = z), nm === 'phone' ? 62 : 40);
  await p.clock.runFor(600);
  await shot('4-map');
  await p.evaluate(() => {
    document.getElementById('menu').dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true }));
  });
  await p.clock.runFor(300);
  const mn = await p.$('#mn');
  if (mn) {
    await mn.click();
    await p.clock.runFor(300);
    await shot('5-missions');
  }
  console.log('errors ' + JSON.stringify(errs));
  await b.close();
})();
