// phone menu check: tap Menu with real touch while a thumb holds the left stick, and after the page is hidden and shown. args: html file
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const file = process.argv[2] || 'index.html';
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, file) + '?seed=12345');
  await p.waitForTimeout(1500);
  await p.tap('#go');
  await p.waitForTimeout(3000);
  const cdp = await ctx.newCDPSession(p);
  const ctr = async (sel) => {
    const r = await p.locator(sel).boundingBox();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  };
  const open = () => p.evaluate(() => getComputedStyle(document.getElementById('modal')).display !== 'none');
  const close = () =>
    p.evaluate(() => {
      const x = document.querySelector('#mx');
      if (x) x.click();
    });
  const st = await ctr('#stick'),
    mn = await ctr('#menu');
  const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  // 1: plain tap
  await T('touchStart', [{ x: mn.x, y: mn.y, id: 1 }]);
  await T('touchEnd', []);
  await p.waitForTimeout(300);
  console.log('plain tap opens menu:', await open());
  await close();
  await p.waitForTimeout(200);
  // 2: tap while stick held
  await T('touchStart', [{ x: st.x, y: st.y, id: 1 }]);
  await T('touchMove', [{ x: st.x + 30, y: st.y, id: 1 }]);
  await p.waitForTimeout(500);
  await T('touchStart', [
    { x: st.x + 30, y: st.y, id: 1 },
    { x: mn.x, y: mn.y, id: 2 },
  ]);
  await T('touchEnd', [{ x: st.x + 30, y: st.y, id: 1 }]);
  await p.waitForTimeout(300);
  console.log('tap while stick held opens menu:', await open());
  await T('touchEnd', []);
  await close();
  await p.waitForTimeout(300);
  // 3: stick held, page hidden and shown (another tab in front), finger lift lost
  await T('touchStart', [{ x: st.x, y: st.y, id: 1 }]);
  await T('touchMove', [{ x: st.x + 30, y: st.y, id: 1 }]);
  await p.waitForTimeout(300);
  const p2 = await ctx.newPage();
  await p2.bringToFront();
  await p.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('blur'));
  });
  await p.waitForTimeout(500);
  await p.bringToFront();
  await p.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  console.log('stick still held after hide:', await p.evaluate(() => !!G.app.A.stickS));
  await T('touchStart', [
    { x: st.x + 30, y: st.y, id: 1 },
    { x: mn.x, y: mn.y, id: 2 },
  ]);
  await T('touchEnd', [{ x: st.x + 30, y: st.y, id: 1 }]);
  await p.waitForTimeout(300);
  console.log('tap after hide (old finger still down) opens menu:', await open());
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
