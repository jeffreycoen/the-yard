// browser: the hurt signs and the red countdown (version 60). args: outdir phone|desktop dsf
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
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dsf, hasTouch: nm === 'phone' });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=7');
  await p.waitForTimeout(1500);
  await p.click('#go');
  await p.waitForTimeout(200);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(600);
  const hit = async (fn, tag, waits) => {
    await p.evaluate(fn);
    await p.waitForTimeout(1200);
    for (const w of waits) {
      await p.evaluate((ms) => {
        for (const a of document.getAnimations()) {
          a.pause();
          a.currentTime = ms;
        }
      }, w);
      await p.screenshot({ path: out + '/' + nm + '-hurt-' + tag + '-' + w + '.png' });
    }
    await p.evaluate(() => {
      for (const a of document.getAnimations()) a.finish();
    });
  };
  await hit(
    () => {
      const g = G.app.A.g,
        o = G.game.op(g);
      G.game.opWound(g, o, 'Larm', 25, 0.01, 'bite');
      G.game.opInfect(g, o);
    },
    'bite',
    [150, 500],
  );
  await p.waitForTimeout(1500);
  await hit(
    () => {
      const g = G.app.A.g,
        o = G.game.op(g);
      G.game.opWound(g, o, 'head', 3, 0.0015, 'scratch');
      G.game.opInfect(g, o, G.game.OPS.sick, 'x', G.game.OPS.more);
    },
    'scratch',
    [200, 500],
  );
  console.log('[' + nm + '] sick', await p.evaluate(() => G.game.op(G.app.A.g).sickT), 'errors', JSON.stringify(errs));
  await b.close();
})();
