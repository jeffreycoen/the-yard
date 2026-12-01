// browser: the box he finds, equips and wears out (version 132). args: outdir phone|desktop seed dsf
// he is put beside a carton lying in the yard (PICK UP card), picks it up, opens his kit with the folded carton picked (EQUIP and its wear bar),
// unequips and equips it again, closes the kit, puts the box on, and walks with it.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2],
    nm = process.argv[3] || 'phone',
    seed = process.argv[4] || '12345',
    dsf = +(process.argv[5] || 1);
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dsf, hasTouch: nm === 'phone' });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, '../src', 'index.html') + '?seed=' + seed);
  await p.waitForSelector('#go', { timeout: 60000 });
  await p.click('#go');
  await p.waitForTimeout(300);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(1500);
  const steps = () => p.evaluate(() => G.app.A.g.s.steps | 0);
  const wait = async (n) => {
    const s0 = await steps();
    await p.waitForFunction((t) => (G.app.A.g.s.steps | 0) >= t, s0 + n, { timeout: 900000 });
  };
  const until = (fn) => p.waitForFunction(fn, null, { timeout: 240000, polling: 200 });
  const use = () => p.evaluate(() => JSON.stringify(G.game.useInfo(G.app.A.g)));
  const press = () =>
    p.evaluate(() => document.getElementById('tuse').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  // (version 128 opening) he arrives at the wheel of the jeep: out of it first
  for (let i = 0; i < 20 && (await p.evaluate(() => !!G.app.A.g.s.drive)); i++) {
    await p.evaluate(() => G.app.doCmd(['J']));
    await p.waitForTimeout(500);
  }
  console.log('[' + nm + '] out of the jeep', await p.evaluate(() => !G.app.A.g.s.drive));
  const shot = (n) => p.screenshot({ path: out + '/' + nm + '-box-' + n + '.png' });
  console.log(
    '[' + nm + '] carried boxes at the start',
    await p.evaluate(() => G.game.carried(G.app.A.g).filter((i) => i.k === 'cbox').length),
  );
  const at = await p.evaluate(() => {
    const g = G.app.A.g,
      Gm = G.game,
      w = g.w,
      S = G.core.S,
      o = Gm.op(g),
      F = w.F;
    for (const z of Gm.zEnts(g)) z.st = 5; // the dead are out of play for the pictures
    const e = Gm.hideEnts(g).find((q) => q.k === 'carton' && !q.folded),
      A = Gm.hideAt(g, e),
      d = Gm.HIDEK.carton.W / 2 + 0.5,
      x = A.x + A.fx * d,
      z = A.z + A.fz * d;
    w.setPos(o.b, x, F[o.b * S + 1], z);
    w.setVel(o.b, 0, 0, 0);
    if (o.gun) (w.setPos(o.gun.b, x + A.fx * 0.5, 1.2, z + A.fz * 0.5), w.setVel(o.gun.b, 0, 0, 0));
    return [x, z, e.id];
  });
  console.log('[' + nm + '] by the carton', at);
  await wait(90);
  console.log('[' + nm + '] use', await use());
  await shot('1-pickup-card');
  await press();
  await wait(30);
  console.log('[' + nm + '] after', await use());
  // the kit, with the folded carton picked
  await p.evaluate(() => {
    const g = G.app.A.g,
      i = G.game.carried(g).findIndex((q) => q.k === 'cbox');
    G.app.A.isel = 'c' + i;
    G.app.invScreen('kit');
  });
  await p.waitForTimeout(400);
  console.log(
    '[' + nm + '] kit buttons',
    await p.evaluate(() => [...document.querySelectorAll('[data-a]')].map((b) => b.textContent)),
  );
  await shot('2-kit-equipped');
  await p.evaluate(() => [...document.querySelectorAll('[data-a]')].find((b) => b.textContent === 'UNEQUIP').click());
  await p.waitForTimeout(300);
  console.log(
    '[' + nm + '] after unequip',
    await p.evaluate(() => [...document.querySelectorAll('[data-a]')].map((b) => b.textContent)),
    await use(),
  );
  await shot('3-kit-unequipped');
  await p.evaluate(() => [...document.querySelectorAll('[data-a]')].find((b) => b.textContent === 'EQUIP').click());
  await p.waitForTimeout(300);
  console.log(
    '[' + nm + '] after equip',
    await p.evaluate(() => [...document.querySelectorAll('[data-a]')].map((b) => b.textContent)),
  );
  await shot('4-kit-put-on');
  // (version 132) the box goes on from the kit; USE is left for things in the world
  await p.evaluate(() => [...document.querySelectorAll('[data-a]')].find((b) => b.textContent === 'PUT IT ON').click());
  await until(() => !!G.app.A.g.s.hide);
  await wait(20);
  await shot('5-box-on');
  await p.keyboard.down('a');
  await wait(90);
  await shot('6-box-walking');
  await p.keyboard.up('a');
  await wait(20);
  console.log(
    '[' + nm + '] radio',
    JSON.stringify(await p.evaluate(() => G.app.A.g.s.radio.slice(-5).map((r) => r.txt))),
  );
  console.log('[' + nm + '] errors', errs.length ? errs : 'none');
  await b.close();
})();
