// browser: he drives the jeep into a wall and pictures are taken as it goes over. args: outdir phone|desktop [speed m/s 3] dsf
// env: SEED (7), AT=x,z,yaw where the jeep is put (the free-standing brick wall of seed 7 when left out), DIR=dx,dz the way to drive (south), TAG for the file names
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2],
    nm = process.argv[3] || 'phone',
    vmax = +(process.argv[4] || 3),
    dsf = +(process.argv[5] || 1);
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dsf, hasTouch: nm === 'phone' });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  const AT = process.env.AT ? process.env.AT.split(',').map(Number) : [10.1, -0.5, Math.PI],
    DIR = process.env.DIR ? process.env.DIR.split(',').map(Number) : [0, -1],
    tag = process.env.TAG || 'ram';
  await p.addInitScript((at) => {
    globalThis.G = globalThis.G || {};
    globalThis.G._jeepAt = at;
  }, AT);
  await p.goto('file://' + path.join(__dirname, '../src', 'index.html') + '?seed=' + (process.env.SEED || 7));
  await p.waitForSelector('#go', { timeout: 60000 });
  await p.click('#go');
  await p.waitForTimeout(300);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(1500);
  const wait = async (n) => {
    const s0 = await p.evaluate(() => G.app.A.g.s.steps | 0);
    await p.waitForFunction((t) => (G.app.A.g.s.steps | 0) >= t, s0 + n, { timeout: 900000 });
  };
  const ZAT = process.env.ZAT ? process.env.ZAT.split(';').map((q) => q.split(',').map(Number)) : []; // x,z,yaw of the dead to stand behind the wall
  await p.evaluate(([v, zat]) => {
    const g = G.app.A.g,
      Gm = G.game,
      w = g.w,
      S = G.core.S,
      o = Gm.op(g),
      e = Gm.jeepOf(g),
      F = w.F,
      h = e.b * S,
      r = h + 39;
    for (const z of Gm.zEnts(g)) z.st = 5; // the dead are out of play for the pictures
    for (const q of zat) Gm.spawnZ(g, q[0], q[1], q[2]); // but for these, when asked for
    const x = F[h] + F[r] * 1.4 - F[r + 2] * 0.4,
      z = F[h + 2] + F[r + 6] * 1.4 - F[r + 8] * 0.4;
    w.setPos(o.b, x, F[o.b * S + 1], z);
    if (o.gun) w.setPos(o.gun.b, x, F[o.gun.b * S + 1], z);
    e.fuel = 3;
    Gm.JEEP.vmax = v;
  }, [vmax, ZAT]);
  await wait(60);
  console.log('[' + nm + '] in', await p.evaluate(() => G.game.cmd(G.app.A.g, ['J'])));
  await wait(30);
  // which keys send him south (toward the wall)
  let best = null;
  for (const ks of [['w'], ['a'], ['s'], ['d'], ['w', 'a'], ['w', 'd'], ['s', 'a'], ['s', 'd']]) {
    for (const k of ks) await p.keyboard.down(k);
    await wait(3);
    const st = await p.evaluate(() => G.app.A.g.s.stick);
    for (const k of ks) await p.keyboard.up(k);
    await wait(3);
    if (st && (!best || st[0] * DIR[0] + st[1] * DIR[1] > best[1][0] * DIR[0] + best[1][1] * DIR[1])) best = [ks, st];
  }
  console.log('[' + nm + '] keys', JSON.stringify(best));
  await p.screenshot({ path: out + '/' + nm + '-' + tag + '-1-seated.png' });
  for (const k of best[0]) await p.keyboard.down(k);
  if (process.env.FULL) // drive at full stick straight along DIR: the move command the page sends is rewritten to it
    await p.evaluate((d) => {
      const Gm = G.game,
        c0 = Gm.cmd;
      Gm.cmd = (g, c) => c0(g, c && c[0] === 'w' && c.length >= 4 ? ['w', c[1], Math.round(d[0] * 100), Math.round(d[1] * 100)] : c);
    }, DIR);
  const shots = [70, 25, 25, 30, 60];
  for (let i = 0; i < shots.length; i++) {
    await wait(shots[i]);
    await p.screenshot({ path: out + '/' + nm + '-' + tag + '-' + (i + 2) + '.png' });
    console.log(
      '[' + nm + '] shot',
      i + 2,
      'speed',
      (await p.evaluate(() => G.game.jeepSpeed(G.app.A.g, G.game.jeepOf(G.app.A.g)))).toFixed(2),
      'pieces',
      await p.evaluate(() => (G.app.A.g.s.walls || []).filter((q) => q.slab >= 0).length),
    );
  }
  for (const k of best[0]) await p.keyboard.up(k);
  console.log('[' + nm + '] errors', errs.length ? errs : 'none');
  await b.close();
})();
