// browser: a new town from the opening card, the Yard, driving out, the map, picking a place, and arriving there. args: outdir phone|desktop dsf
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
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file://' + path.join(__dirname, '../src', 'index.html'));
  await p.waitForSelector('#tnw', { timeout: 60000 });
  await p.click('#tnw');
  await p.waitForSelector('#go', { timeout: 60000 });
  await p.waitForTimeout(500);
  await p.screenshot({ path: out + '/' + nm + '-town-1-home-card.png' });
  console.log(
    'town',
    await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('yard.town')).places.map((q) => q.k))),
  );
  await p.click('#go');
  await p.waitForFunction(() => G.app.A.g && !G.app.A.g.s.arrive && G.app.A.g.s.arrived, null, { timeout: 300000 });
  await p.keyboard.press('Escape');
  await p.waitForTimeout(2500);
  await p.screenshot({ path: out + '/' + nm + '-town-2-yard.png' });
  // drive out north: hold forward until the visit ends
  // (the drive itself is checked in node by tools/town-test.cjs; here the jeep is set just outside the north gap, as if driven there)
  await p.evaluate(() => {
    const g = G.app.A.g,
      Gm = G.game,
      e = Gm.jeepOf(g),
      w = g.w,
      F = w.F,
      S = G.core.S,
      dz = 22.5 - F[e.b * S + 2];
    for (const b of [e.b, e.scr].concat(e.wh, [Gm.op(g).b])) w.setPos(b, F[b * S], F[b * S + 1], F[b * S + 2] + dz);
  });
  await p.waitForFunction(() => !G.app.A.g || G.app.A.g.s.over, null, { timeout: 300000 });
  await p.waitForTimeout(800);
  await p.screenshot({ path: out + '/' + nm + '-town-3-map.png' });
  // pick the nearest place that can be reached
  const pick = await p.evaluate(() => {
    const bs = [...document.querySelectorAll('button.tpl')].filter(
      (b) => !b.classList.contains('shut') && !b.classList.contains('here'),
    );
    const b = bs[bs.length - 1];
    if (b) b.click();
    return b ? b.textContent : null;
  });
  console.log('picked', pick);
  await p.waitForTimeout(500);
  await p.screenshot({ path: out + '/' + nm + '-town-4-map-picked.png' });
  await p.click('#tgo');
  await p.waitForSelector('#go', { timeout: 120000 });
  await p.waitForTimeout(800);
  await p.screenshot({ path: out + '/' + nm + '-town-5-place-card.png' });
  await p.click('#go');
  await p.waitForFunction(() => G.app.A.g && !G.app.A.g.s.arrive && G.app.A.g.s.arrived, null, { timeout: 300000 });
  await p.keyboard.press('Escape');
  await p.waitForTimeout(2500);
  await p.screenshot({ path: out + '/' + nm + '-town-6-place.png' });
  console.log(
    'fuel',
    await p.evaluate(() => G.game.jeepOf(G.app.A.g).fuel),
    'place',
    await p.evaluate(() => G.app.A.g.M.place),
  );
  // death ends the town
  await p.evaluate(() => G.game.killEnt(G.app.A.g, G.game.op(G.app.A.g), 'test'));
  await p.waitForTimeout(3000);
  console.log('after kill', await p.evaluate(() => JSON.stringify({ over: G.app.A.g.s.over, modal: G.app.A.modal, live: G.app.A.g.s.live, m: document.getElementById('modal').innerText.slice(0, 200) })));
  await p.waitForSelector('#tnew', { timeout: 120000 });
  await p.waitForTimeout(500);
  await p.screenshot({ path: out + '/' + nm + '-town-7-lost.png' });
  console.log('town save after death', await p.evaluate(() => localStorage.getItem('yard.town')));
  console.log('errors', errs.length ? errs.join('\n') : 'none');
  await b.close();
})();
