const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  for (const [nm, W, H] of [
    ['phone', 390, 844],
    ['phoneS', 375, 667],
    ['desk', 1440, 900],
  ]) {
    const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=12345');
    await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelector('#go').click());
    await p.waitForTimeout(2500);
    await p.screenshot({ path: path.join(process.argv[2], nm + '-layout.png') });
    await p.close();
  }
  await b.close();
})();
