const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const outDir = process.argv[2];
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
      await p.screenshot({ path: path.join(outDir, nm + '-' + n + '.png') });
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
    const st = () =>
      p.evaluate(() => {
        const A = G.app.A,
          s = A.g.s;
        return JSON.stringify({
          chain: A.chain.map((c) => [c.cost, c.cov, +c.end[0].toFixed(2), +c.end[1].toFixed(2)]),
          ap: s.ap,
          aps: s.aps,
          sel: s.sel,
          pos: G.app.opPos().map((v) => +v.toFixed(2)),
          confirm: document.querySelector('#confirm').textContent,
          then: getComputedStyle(document.querySelector('#then')).display,
          hint: document.querySelector('#hint').textContent,
          wrap: document.querySelector('#act').scrollWidth + '/' + document.querySelector('#act').clientWidth,
        });
      });
    await aim(-3, 4);
    await shot('1-first-aim');
    console.log(nm, await st());
    await p.click('#then');
    await aim(4, 4);
    await shot('2-second-aim');
    console.log(nm, await st());
    await p.click('#then');
    await aim(-2, 5);
    await shot('3-third-aim');
    console.log(nm, await st());
    await p.click('#cancel');
    await shot('3b-undo-aim');
    console.log(nm, await st());
    await aim(-2, 5);
    const want = await st();
    await p.click('#confirm');
    for (let i = 0; i < 60; i++) {
      await p.waitForTimeout(500);
      if (i === 2) await p.screenshot({ path: path.join(outDir, nm + '-4-running.png') });
      const d = await p.evaluate(() => !G.app.A.run && !G.app.A.g.s.res);
      if (d) break;
    }
    await shot('5-done');
    console.log(
      nm,
      'after',
      await st(),
      await p.evaluate(() => {
        const s = G.app.A.g.s;
        return JSON.stringify({ log: s.log.slice(-4), radio: s.radio.slice(-1) });
      }),
    );
    await p.close();
  }
  console.log('errors:', errs.length ? errs.slice(0, 5) : 'none');
  await b.close();
})();
