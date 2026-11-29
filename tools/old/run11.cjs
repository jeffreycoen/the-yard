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
    const shot = async (n) => {
      await p.waitForTimeout(800);
      await p.screenshot({ path: path.join(outDir, nm + '-' + n + '.png') });
    };
    await shot('0-briefing');
    await p.evaluate(() => {
      document.querySelector('#go').click();
    });
    await shot('1-start');
    const go = (x, z, zoom) =>
      p.evaluate(
        ([x, z, zoom]) => {
          const A = G.app.A;
          A.follow = false;
          A.cam.tx = x;
          A.cam.tz = z;
          if (zoom) A.cam.zoom = zoom;
          A.cam.update();
        },
        [x, z, zoom],
      );
    // the walking dead: look at the first group
    const grp = await p.evaluate(() => {
      const g = G.app.A.g,
        e = g.s.ents.find((q) => q.t === 'dead' && q.home);
      return e.home;
    });
    await go(grp[0], grp[1] + 2, 9);
    await shot('2-walking-dead');
    // stand Moth by a cache (staged), search it
    const info = await p.evaluate(() => {
      const A = G.app.A,
        g = A.g,
        S = G.core.S,
        F = g.w.F,
        o = G.game.op(g);
      const cs = g.s.ents.filter((q) => q.t === 'cache' && q.loot === 'food');
      const c = cs[2] || cs[0];
      g.w.setPos(o.b, F[c.b * S] + 1.1, 0.852, F[c.b * S + 2]);
      A.prevF.set(F);
      A.uiKey = '';
      G.app.pickVerb(0);
      return [F[c.b * S], F[c.b * S + 2], c.loot, c.n];
    });
    await go(info[0], info[1] + 2, 8);
    await p.waitForTimeout(400);
    await p.evaluate(() => {
      G.app.A.g.s.ap = 3;
    });
    await shot('3-by-a-cache');
    await p.evaluate(() => G.app.pickVerb(G.game.VERB.SEARCH));
    await p.waitForTimeout(1500);
    await shot('4-searched');
    console.log(
      nm,
      'after search',
      await p.evaluate(() => {
        const s = G.app.A.g.s;
        return JSON.stringify({
          loot: s.loot,
          ap: s.ap,
          obj: document.querySelector('#obj').textContent,
          verbs: [...document.querySelectorAll('#verbs .vb .nm')].map((x) => x.textContent).join('|'),
          radio: s.radio.slice(-1)[0].txt,
        });
      }),
    );
    // both to a green zone (staged): Leave
    await p.evaluate(() => {
      const A = G.app.A,
        g = A.g,
        S = G.core.S,
        F = g.w.F,
        lz = g.M.lz[0],
        ops = G.game.opsOf(g);
      g.w.setPos(ops[0].b, lz[0], 0.852, lz[1]);
      g.w.setPos(ops[1].b, lz[0] + 1, 0.852, lz[1] + 0.4);
      A.prevF.set(F);
      A.cam.tx = lz[0];
      A.cam.tz = lz[1] + 2;
      A.cam.update();
      g.s.ap = 3;
    });
    await p.waitForTimeout(300);
    await p.evaluate(() => {
      G.app.A.uiKey = '';
      G.app.pickVerb(0);
    });
    await shot('5-green-zone');
    await p.evaluate(() => G.app.pickVerb(G.game.VERB.LEAVE));
    await shot('6-leave-asks');
    await p.click('#lv');
    await p.waitForTimeout(1200);
    await shot('7-back-at-camp');
    await p.close();
  }
  console.log('errors:', errs.length ? errs.slice(0, 5) : 'none');
  await b.close();
})();
