// browser: the carried reticle. Begin; locked at start?; right stick dragged sideways 0.6 s then let go (reticle holds); left stick walks 1 s (offset carried); ATTACK held 3 s (rounds spent)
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
  const seed = process.argv[5] || String(Math.floor(Math.random() * 1e9));
  console.log('seed', seed);
  await p.goto('file://' + path.join(__dirname, '../../src', 'index.html') + '?seed=' + seed);
  await p.waitForTimeout(1500);
  await p.click('#go');
  await p.waitForTimeout(1500);
  const st = () =>
    p.evaluate(() => {
      const A = G.app.A,
        g = A.g,
        s = g.s;
      return {
        ret: A.ret && A.ret.map((v) => +v.toFixed(2)),
        lock: A.lock,
        ammo: s.kit.ammo.a22,
        steps: s.steps,
        rook: (() => {
          const o = G.game.op(g),
            F = g.w.F,
            S = G.game.S || 13;
          return null;
        })(),
      };
    });
  console.log('begin', JSON.stringify(await st()));
  await p.screenshot({ path: out + '/' + nm + '-r1-locked.png' });
  const drag = async (id, dx, dy, ms) => {
    const r = await p.evaluate((id) => {
      const R = document.getElementById(id).getBoundingClientRect();
      return [R.left + R.width / 2, R.top + R.height / 2];
    }, id);
    await p.mouse.move(r[0], r[1]);
    await p.mouse.down();
    await p.mouse.move(r[0] + dx, r[1] + dy, { steps: 4 });
    await p.waitForTimeout(ms);
    await p.mouse.up();
  };
  await drag('astick', 60, 0, 600);
  const a1 = await st();
  await p.waitForTimeout(800);
  const a2 = await st();
  console.log('after right stick', JSON.stringify(a1), 'held 0.8 s later', JSON.stringify(a2.ret));
  await p.screenshot({ path: out + '/' + nm + '-r2-steered.png' });
  await drag('stick', 0, -60, 1000);
  const a3 = await st();
  console.log(
    'after walking 1 s, offset',
    JSON.stringify(a3.ret),
    await p.evaluate(() => {
      const A = G.app.A,
        s = A.g.s;
      return JSON.stringify({
        focus: !!A.focus,
        modal: A.modal,
        live: s.live,
        over: s.over,
        res: !!s.res,
        phase: s.phase,
        pend: A.pend.length,
        aimS: A.aimS,
        stickS: A.stickS,
        tw: document.body.className,
      });
    }),
  );
  await drag('astick', -60, 0, 600);
  await p.waitForTimeout(200);
  console.log('steered back', JSON.stringify(await st()));
  const r = await p.evaluate(() => {
    const R = document.getElementById('tatk').getBoundingClientRect();
    return [R.left + R.width / 2, R.top + R.height / 2];
  });
  const am0 = (await st()).ammo;
  await p.mouse.move(r[0], r[1]);
  await p.mouse.down();
  await p.waitForTimeout(1500);
  console.log(
    'holding',
    await p.evaluate(() => {
      const A = G.app.A,
        s = A.g.s;
      return JSON.stringify({
        fh: A.fireHeld,
        f: A.fire,
        cool: s.cool,
        ret: A.ret,
        aimD: A.aimD,
        aim: A.aim,
        last: s.log.slice(-2),
        res: s.res && s.res.slice,
        over: s.over,
      });
    }),
  );
  await p.waitForTimeout(1500);
  await p.screenshot({ path: out + '/' + nm + '-r3-firing.png' });
  await p.mouse.up();
  await p.waitForTimeout(1500);
  const a4 = await st();
  console.log('ATTACK held 3 s: rounds spent', am0 - a4.ammo);
  console.log(
    'radio',
    JSON.stringify(await p.evaluate(() => G.app.A.g.s.radio.slice(-4).map((r) => r.txt.slice(0, 100)))),
  );
  console.log('errors', errs);
  await b.close();
})();
