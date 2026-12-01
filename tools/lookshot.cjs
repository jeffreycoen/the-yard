// browser: the same moment of one game drawn in each trial look (?look=N), world only (interface hidden), plus each look's drawing time.
// args: outdir phone|desktop seed looks(comma list, 0 = today's) steps dsf
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2],
    nm = process.argv[3] || 'phone',
    seed = process.argv[4] || '7',
    looks = (process.argv[5] || '0,1,2,3,4').split(',').map(Number),
    steps = +(process.argv[6] || 300),
    dsf = +(process.argv[7] || 1),
    cam = process.env.CAM ? JSON.parse(process.env.CAM) : null;
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  for (const lk of looks) {
    const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dsf, hasTouch: nm === 'phone' });
    const errs = [];
    p.on('pageerror', (e) => errs.push(String(e)));
    p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await p.goto('file://' + path.join(__dirname, '../src', 'index.html') + '?seed=' + seed + (lk ? '&look=' + lk : ''));
    await p.waitForSelector('#go', { timeout: 60000 });
    await p.click('#go');
    await p.waitForTimeout(300);
    await p.keyboard.press('Escape');
    await p.waitForFunction((t) => G.app.A.g && (G.app.A.g.s.steps | 0) >= t, steps, { timeout: 900000 });
    const info = await p.evaluate((cam) => {
      const A = G.app.A;
      A.freeze = 1e9;
      A.r.lookT = 4321;
      if (cam) {
        const d0 = A.r.draw;
        A.r.draw = function (c, ...rest) {
          Object.assign(c, cam);
          c.update();
          return d0.call(this, c, ...rest);
        };
      }
      for (const el of document.body.children) if (el.id !== 'cv' && el.tagName !== 'SCRIPT') el.style.visibility = 'hidden';
      const S = G.core.S, F = A.g.w.F, o = G.game.op(A.g);
      const zs = G.game.zEnts(A.g).map((z) => [+F[z.b * S].toFixed(1), +F[z.b * S + 2].toFixed(1), z.st]);
      return { op: [+F[o.b * S].toFixed(1), +F[o.b * S + 2].toFixed(1)], zs, steps: A.g.s.steps, cam: { tx: A.cam.tx, tz: A.cam.tz, yaw: A.cam.yaw, zoom: A.cam.zoom } };
    }, cam);
    await p.waitForTimeout(1500);
    // drawing time: the renderer's draw alone, finished, over 6 frames (software drawing here: a proportion between looks, not a phone's milliseconds)
    const ms = await p.evaluate(() => {
      const R = G.app.A.r,
        gl = R.gl,
        d = R.draw,
        px = new Uint8Array(4);
      let tot = 0,
        n = 0;
      return new Promise((res) => {
        R.draw = function () {
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
          const t = performance.now();
          d.apply(this, arguments);
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
          if (n++ > 0) tot += performance.now() - t;
          if (n === 7) (R.draw = d), res(tot / 6);
        };
      });
    });
    const f = out + '/' + nm + '-look' + lk + '.png';
    await p.screenshot({ path: f });
    console.log(nm, 'look', lk, 'steps', info.steps, 'draw ms', ms.toFixed(1), JSON.stringify(info.cam), JSON.stringify(info.op), JSON.stringify(info.zs), errs.length ? 'ERR ' + errs.join(' | ') : '');
    await p.close();
  }
  await b.close();
})();
