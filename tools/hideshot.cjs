// browser: places to hide. args: outdir phone|desktop seed dsf
// he is put before the door of a dumpster (HIDE card), gets in, and gets out; then before the wardrobe, where he looks out through the door held open a crack;
// then the cupboard in the kiosk, the same; then he puts the carried box on and walks with it.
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
  const toDoor = (kind) =>
    p.evaluate((kind) => {
      const g = G.app.A.g,
        Gm = G.game,
        w = g.w,
        S = G.core.S,
        o = Gm.op(g),
        F = w.F;
      for (const z of Gm.zEnts(g)) z.st = 5; // the dead are out of play for the pictures
      const L = Gm.hideEnts(g).filter((q) => q.k === kind && !q.folded),
        e = kind === 'cupboard' ? L[L.length - 1] : L[0]; // the garage's cupboard: the kiosk's may have one of the dead stood before its door
      if (!e) return null;
      const A = Gm.hideAt(g, e),
        T = Gm.HIDEK[kind],
        d = kind === 'carton' ? T.W / 2 + 0.5 : T.D / 2 + 0.42,
        P0 = kind === 'carton' ? [A.x + A.fx * d, A.z + A.fz * d] : Gm.hideSpot(e, A),
        x = P0[0],
        z = P0[1];
      w.setPos(o.b, x, F[o.b * S + 1], z);
      w.setVel(o.b, 0, 0, 0);
      if (o.gun) (w.setPos(o.gun.b, x + A.fx * 0.5, 1.2, z + A.fz * 0.5), w.setVel(o.gun.b, 0, 0, 0));
      return [x, z];
    }, kind);
  const use = () => p.evaluate(() => JSON.stringify(G.game.useInfo(G.app.A.g)));
  const press = () =>
    p.evaluate(() => document.getElementById('tuse').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  const out_ = async () => {
    await press();
    await until(() => !G.app.A.g.s.hide); // the door or lid swings open first
    await wait(20);
  };
  const shot = (n) => p.screenshot({ path: out + '/' + nm + '-hide-' + n + '.png' });
  console.log('[' + nm + '] dumpster at door', await toDoor('dumpster'));
  await wait(90);
  console.log('[' + nm + '] use', await use());
  await shot('1-dumpster-card');
  await press();
  await until(() => !!G.app.A.g.s.hide);
  await wait(30);
  console.log('[' + nm + '] in', await use());
  await shot('2-in-dumpster');
  await out_();
  console.log('[' + nm + '] wardrobe at door', await toDoor('wardrobe'));
  await wait(90);
  await shot('3-wardrobe-card');
  await press();
  await until(() => !!G.app.A.g.s.hide);
  await wait(30);
  await shot('4-in-wardrobe');
  const look = () =>
    p.evaluate(() => document.getElementById('tstn').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  await look(); // LOOK OUT: the door held open a crack
  await wait(60);
  console.log('[' + nm + '] crack', await use());
  await shot('4b-wardrobe-crack');
  await out_();
  console.log('[' + nm + '] cupboard in the garage at door', await toDoor('cupboard'));
  await wait(90);
  await shot('4c-cupboard-card');
  await press();
  await until(() => !!G.app.A.g.s.hide);
  await wait(30);
  await look();
  await wait(60);
  await shot('4d-cupboard-crack');
  await out_();
  console.log('[' + nm + '] crate at door', await toDoor('crate'));
  await wait(60);
  await shot('5-crate-card');
  // the box: walk off a little where nothing is in reach, then put it on
  await p.evaluate(() => {
    const g = G.app.A.g,
      Gm = G.game,
      w = g.w,
      S = G.core.S,
      o = Gm.op(g),
      x = g.M.start[0],
      z = g.M.start[1];
    w.setPos(o.b, x, 0.852, z);
    if (o.gun) w.setPos(o.gun.b, x, 1.2, z + 0.5);
  });
  await wait(90);
  console.log('[' + nm + '] box card', await use());
  await shot('6-box-card');
  await press();
  await until(() => !!G.app.A.g.s.hide);
  await wait(20);
  await shot('7-box-on');
  await p.keyboard.down('a');
  await wait(90);
  await shot('8-box-walking');
  await p.keyboard.up('a');
  await wait(20);
  console.log(
    '[' + nm + '] radio',
    JSON.stringify(await p.evaluate(() => G.app.A.g.s.radio.slice(-6).map((r) => r.txt))),
  );
  console.log('[' + nm + '] errors', errs.length ? errs : 'none');
  await b.close();
})();
