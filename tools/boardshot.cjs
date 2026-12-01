// browser: getting out of the jeep and back in, a picture at each stage of the climb (version 146). args: outdir phone|desktop seed dsf
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2],
    nm = process.argv[3] || 'phone',
    seed = process.argv[4] || '7',
    dsf = +(process.argv[5] || 1);
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dsf, hasTouch: nm === 'phone' });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, '../src', 'index.html') + '?seed=' + seed);
  await p.waitForSelector('#go', { timeout: 60000 });
  await p.click('#go');
  await p.waitForTimeout(300);
  await p.keyboard.press('Escape');
  // he drives in belted; when the jeep has stopped, he gets out
  await p.waitForFunction(() => G.app.A.g.s.drive && !G.app.A.g.s.arrive, null, { timeout: 600000 });
  await p.evaluate(() => {
    const g = G.app.A.g;
    for (const z of G.game.zEnts(g)) z.st = 5; // the dead out of play for the pictures
    for (let i = 0; i < 25; i++) G.app.A.cam.zoomAt(1.035, G.app.A.cam.w / 2, G.app.A.cam.h / 2); // in closer, as the + button does
  });
  const shots = async (tag, ts) => {
    for (const t of ts) {
      await p.evaluate((t) => (G._boardHold = t), t);
      await p.waitForFunction((t) => (G.app.A.g.s.board && G.app.A.g.s.board.t >= t) || !G.app.A.g.s.board, t, { timeout: 600000 });
      await p.waitForTimeout(1500);
      const st = await p.evaluate(() => (G.app.A.g.s.board ? G.app.A.g.s.board.t.toFixed(2) : 'done'));
      await p.screenshot({ path: out + '/' + nm + '-' + tag + '-' + t.toFixed(1) + '.png' });
      console.log('[' + nm + ']', tag, t, st, await p.evaluate(() => G.app.A.g.s.boardWhy));
    }
  };
  await p.evaluate(() => (G._boardHold = 0));
  for (let i = 0; i < 40 && !(await p.evaluate(() => !!G.app.A.g.s.board)); i++) {
    await p.evaluate(() => G.app.A.g.s.drive && G.game.cmd(G.app.A.g, ['J']));
    await p.waitForTimeout(500);
  }
  await shots('out', [0.1, 0.35, 0.6, 0.85]);
  await p.evaluate(() => (G._boardHold = null));
  await p.waitForTimeout(2500);
  await p.screenshot({ path: out + '/' + nm + '-out-done.png' });
  await p.evaluate(() => (G._boardHold = 0));
  console.log('[' + nm + '] in', await p.evaluate(() => G.game.cmd(G.app.A.g, ['J'])));
  await shots('in', [0.2, 0.6, 1.0, 1.3, 1.6]);
  await p.evaluate(() => (G._boardHold = null));
  console.log('[' + nm + '] radio', JSON.stringify(await p.evaluate(() => (G.app.A.g.s.radio || []).slice(-4).map((m) => m.txt))));
  await p.waitForTimeout(1500);
  await p.screenshot({ path: out + '/' + nm + '-in-done.png' });
  console.log('[' + nm + '] drive', await p.evaluate(() => !!G.app.A.g.s.drive), 'errors', JSON.stringify(errs));
  await b.close();
})();
