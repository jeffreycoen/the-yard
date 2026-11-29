import { chromium } from 'playwright';
const [, , out, w, h, actions] = process.argv;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: +w || 390, height: +h || 844 }, deviceScaleFactor: 2 });
const errs = [];
p.on('console', (m) => {
  if (m.type() === 'error') errs.push(m.text());
});
p.on('pageerror', (e) => errs.push(String(e)));
await p.goto('file://' + new URL('index.html', import.meta.url).pathname + '?seed=12345');
await p.waitForTimeout(1500);
if (actions) await p.evaluate(actions);
await p.waitForTimeout(1200);
await p.screenshot({ path: out });
console.log('errors:', errs.length ? errs.join('\n') : 'none');
await b.close();
