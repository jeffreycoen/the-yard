const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const [, , out, w, h, actions, wait] = process.argv;
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({
    viewport: { width: +w || 390, height: +h || 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
  });
  const errs = [];
  p.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=12345');
  await p.waitForTimeout(1500);
  if (actions) {
    const r = await p.evaluate(actions);
    if (r !== undefined) console.log('eval:', JSON.stringify(r));
  }
  await p.waitForTimeout(+wait || 1200);
  await p.screenshot({ path: out });
  console.log('errors:', errs.length ? errs.join('\n') : 'none');
  await b.close();
})();
