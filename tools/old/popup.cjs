const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const outDir = process.argv[2],
    tagN = process.argv[4] || 'x';
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const errs = [];
  for (const [nm, W, H] of [
    ['phone', 390, 844],
    ['desktop', 1440, 900],
  ]) {
    if (process.argv[3] && process.argv[3] !== nm) continue;
    const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
    p.on('console', (m) => {
      if (m.type() === 'error') errs.push(m.text());
    });
    p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=12345');
    await p.waitForTimeout(1500);
    await p.evaluate(() => {
      document.querySelector('#pc').checked = true;
      document.querySelector('#go').click();
    });
    await p.waitForTimeout(800);
    const shot = async (n) => {
      await p.waitForTimeout(700);
      await p.screenshot({ path: path.join(outDir, tagN + '-' + nm + '-' + n + '.png') });
    };
    const aim = (dx, dz) =>
      p.evaluate(
        ([dx, dz]) => {
          const q = G.app.aimPos();
          G.app.pickVerb(0);
          G.app.setAimWorld(q[0] + dx, q[1] + dz, true);
        },
        [dx, dz],
      );
    await aim(-2, 3);
    await p.click('#then');
    await aim(0.5, 2.5);
    await shot('chain-aim');
    await p.click('#cancel');
    await p.click('#cancel');
    await p.waitForTimeout(300);
    // targets near every edge
    const pts = [
      [30, 150],
      [W / 2, 130],
      [W - 30, 150],
      [20, H / 2],
      [W / 2, H / 2],
      [W - 20, H / 2],
      [30, H - 230],
      [W / 2, H - 230],
      [W - 30, H - 230],
    ];
    let i = 0;
    for (const [x, y] of pts) {
      const r = await p.evaluate(
        ([x, y]) => {
          const A = G.app.A;
          G.app.pickVerb(0);
          const wp = A.cam.unproject(x, y, 0);
          G.app.setAimWorld(wp[0], wp[2], true);
          return new Promise((res) =>
            setTimeout(() => {
              const s = G.app.retScreen() || [-1, -1];
              const t = document.querySelector('#aimtag').getBoundingClientRect();
              const bt = document.querySelector('#verbs').getBoundingClientRect();
              const over = s[0] >= t.left && s[0] <= t.right && s[1] >= t.top && s[1] <= t.bottom;
              const near = s[0] >= t.left - 40 && s[0] <= t.right + 40 && s[1] >= t.top - 40 && s[1] <= t.bottom + 40;
              res({
                target: [s[0] | 0, s[1] | 0],
                tag: [t.left | 0, t.top | 0, t.right | 0, t.bottom | 0],
                shown: t.width > 0,
                over,
                near,
                verbsTop: bt.top | 0,
                sw: document.documentElement.scrollWidth,
              });
            }, 500),
          );
        },
        [x, y],
      );
      console.log(nm, 'aim at', x | 0, y | 0, JSON.stringify(r));
      if (nm === 'phone' && (i === 0 || i === 7)) await shot('edge' + i);
      i++;
      await p.evaluate(() => G.app.clearAim());
    }
    await p.close();
  }
  console.log('errors:', errs.length ? errs.slice(0, 5) : 'none');
  await b.close();
})();
