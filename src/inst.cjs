const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  for (const pg of ['index.v6.html', 'index.html']) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } });
    await p.goto('file://' + path.join(__dirname, pg) + '?seed=12345');
    await p.waitForTimeout(1500);
    await p.evaluate(() => {
      document.querySelector('#pc').checked = true;
      document.querySelector('#go').click();
    });
    await p.waitForTimeout(1500);
    console.log(
      pg,
      await p.evaluate(() => {
        const A = G.app.A;
        A.cam.zoom = 0.4;
        A.cam.update();
        return new Promise((r) => setTimeout(() => r(G.app.statsText()), 800));
      }),
    );
    await p.close();
  }
  await b.close();
})();
