const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const outDir = process.argv[2],
    tag = process.argv[3] || 'x',
    only = process.argv[4];
  const W = 900,
    H = 700;
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  const errs = [];
  p.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto('file://' + path.join(__dirname, process.env.PAGE || 'index.html') + '?seed=12345');
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    document.querySelector('#pc').checked = true;
    document.querySelector('#go').click();
  });
  await p.waitForTimeout(500);
  await p.addStyleTag({
    content: '#top,#side,#menu,#stance,#who,#bottom,#mini,#radio,#labels,#aimtag{display:none!important}',
  });
  const look = (sel, zoom, back) =>
    p.evaluate(
      ([sel, zoom, back]) => {
        const A = G.app.A,
          g = A.g,
          S = G.core.S,
          F = g.w.F;
        let e;
        if (sel === 'ops') e = G.game.opsOf(g)[0];
        else if (sel === 'mech') e = G.game.mechEnt(g);
        else e = g.s.ents.find((x) => x.t === sel && x.b >= 0 && (sel === 'dead' || sel === 'prisoner' || x.route));
        if (!e) return false;
        A.follow = false;
        let x = F[e.b * S],
          z = F[e.b * S + 2];
        if (sel === 'ops') {
          const r = G.game.opsOf(g)[1];
          x = (x + F[r.b * S]) / 2;
          z = (z + F[r.b * S + 2]) / 2;
        }
        const f = sel === 'mech' ? [Math.sin(e.yaw), 0, Math.cos(e.yaw)] : G.game.fwdOf(g.w, e.b),
          h = Math.atan2(f[0], f[2]);
        A.cam.zoom = zoom;
        A.cam.tx = x;
        A.cam.tz = z;
        let by = 0,
          bs = -1e9;
        for (let n = 0; n < 16; n++) {
          A.cam.yaw = (n * Math.PI) / 8;
          A.cam.update();
          const q0 = A.cam.project(x, 0.9, z),
            q1 = A.cam.project(x + f[0], 0.9, z + f[2]);
          if (q1[1] - q0[1] > bs) {
            bs = q1[1] - q0[1];
            by = A.cam.yaw;
          }
        }
        A.cam.yaw = by + (back ? Math.PI - 0.5 : 0.45) + (sel === 'guard' ? -1.0 : 0);
        A.cam.tx = x;
        A.cam.tz = z;
        A.cam.update();
        for (let k = 0; k < 5; k++) {
          const q = A.cam.project(x, sel === 'mech' ? 2 : 0.9, z),
            u0 = A.cam.unproject(q[0], q[1], 0),
            u1 = A.cam.unproject(A.cam.w / 2, A.cam.h / 2, 0);
          A.cam.tx -= u1[0] - u0[0];
          A.cam.tz -= u1[2] - u0[2];
          A.cam.update();
        }
        return true;
      },
      [sel, zoom, back],
    );
  const shot = async (n) => {
    await p.waitForTimeout(700);
    await p.screenshot({ path: path.join(outDir, tag + '-' + n + '.png') });
  };
  // face the camera: guards turned by staging so their fronts show
  await p.evaluate(() => {
    const g = G.app.A.g,
      w = g.w,
      S = G.core.S;
    for (const o of G.game.opsOf(g)) {
      const k = o.b * S;
      w.F[k + 3] = 0;
      w.F[k + 4] = 0;
      w.F[k + 5] = 1;
      w.F[k + 6] = 0;
    }
    G.app.A.prevF.set(w.F);
  });
  for (const [sel, zoom, name] of [
    ['ops', 1.5, 'moth-rook'],
    ['guard', 1.4, 'guard'],
    ['heavy', 1.4, 'armored-guard'],
    ['dead', 1.4, 'thawed'],
    ['prisoner', 1.4, 'varga'],
    ['mech', 3.6, 'walker'],
  ]) {
    if (only && name.indexOf(only) < 0) continue;
    for (const [yn, yaw] of [
      ['front', 0],
      ['back', 1],
    ]) {
      if (await look(sel, zoom, yaw)) await shot(name + '-' + yn);
      else console.log('none', sel);
    }
  }
  console.log('errors:', errs.length ? errs.slice(0, 5) : 'none');
  await b.close();
})();
