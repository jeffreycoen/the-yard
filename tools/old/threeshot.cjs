// browser: three zombies, frames and time (version 62). args: outdir phone|desktop dsf seed secs
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [out, nm, dsf0, seed, secs] = process.argv.slice(2),
    dsf = +dsf0;
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dsf, hasTouch: nm === 'phone' });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=' + seed);
  await p.waitForTimeout(1500);
  await p.click('#go');
  await p.waitForTimeout(200);
  await p.keyboard.press('Escape');
  await p.evaluate(() => {
    const A = G.app.A;
    A.cam.zoom *= 1.9;
    A.cam.update();
  });
  const t0 = Date.now();
  await p.waitForTimeout(+secs * 1000);
  const st = await p.evaluate(() => ({
    steps: G.app.A.g.s.steps,
    fps: document.getElementById('fps').textContent,
    obj: document.getElementById('obj').textContent,
  }));
  console.log(
    '[' + nm + '] real s',
    ((Date.now() - t0) / 1000).toFixed(1),
    'game s',
    (st.steps / 60).toFixed(1),
    st.fps,
    '|',
    st.obj,
    '| errors',
    JSON.stringify(errs),
  );
  await p.screenshot({ path: out + '/three-' + nm + '.png' });
  await b.close();
})();
