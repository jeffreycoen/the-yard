const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const outDir = process.argv[2];
  const b = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const errs = [];
  const open = async (W, H) => {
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
    return p;
  };
  const hide = (p) =>
    p.addStyleTag({
      content: '#top,#side,#menu,#stance,#who,#bottom,#mini,#radio,#labels,#aimtag,#parts{display:none!important}',
    });
  const centre = (p, zoom, yaw) =>
    p.evaluate(
      ([zoom, yaw]) => {
        const A = G.app.A,
          g = A.g,
          S = G.core.S,
          F = g.w.F,
          o = G.game.opsOf(g);
        A.follow = false;
        A.cam.zoom = zoom;
        A.cam.yaw = yaw;
        const x = (F[o[0].b * S] + F[o[1].b * S]) / 2,
          z = (F[o[0].b * S + 2] + F[o[1].b * S + 2]) / 2;
        A.cam.tx = x;
        A.cam.tz = z;
        A.cam.update();
        for (let k = 0; k < 5; k++) {
          const q = A.cam.project(x, 0.7, z),
            u0 = A.cam.unproject(q[0], q[1], 0),
            u1 = A.cam.unproject(A.cam.w / 2, A.cam.h / 2, 0);
          A.cam.tx -= u1[0] - u0[0];
          A.cam.tz -= u1[2] - u0[2];
          A.cam.update();
        }
      },
      [zoom, yaw],
    );
  let p = await open(900, 700);
  await hide(p);
  const yaw = await p.evaluate(() => G.app.A.cam.yaw);
  await p.evaluate(() => {
    G.app.selectChar(0);
    G.app.doCmd(['s', 1]);
    G.app.selectChar(1);
    G.app.doCmd(['s', 2]);
  });
  await p.waitForTimeout(900);
  await centre(p, 1.5, yaw + 2.4);
  await p.waitForTimeout(600);
  await p.screenshot({ path: path.join(outDir, 'pose-crouch-prone.png') });
  await p.evaluate(() => {
    G.app.selectChar(0);
    G.app.doCmd(['s', 2]);
    G.app.selectChar(1);
    G.app.doCmd(['s', 1]);
  });
  await p.waitForTimeout(900);
  await centre(p, 1.5, yaw + 2.4);
  await p.waitForTimeout(600);
  await p.screenshot({ path: path.join(outDir, 'pose-prone-crouch.png') });
  await p.close();
  p = await open(900, 700);
  await hide(p);
  await p.evaluate(() => {
    const A = G.app.A,
      V = G.game.VERB;
    G.app.selectChar(1);
    G.app.pickVerb(V.RIFLE);
    const q = G.app.opPos();
    G.app.setAimWorld(q[0] + 3, q[1] + 6);
  });
  await centre(p, 1.5, yaw + 2.4);
  await p.waitForTimeout(700);
  await p.screenshot({ path: path.join(outDir, 'pose-rook-aim.png') });
  await p.evaluate(() => {
    const V = G.game.VERB;
    G.app.clearAim();
    G.app.selectChar(0);
    G.app.pickVerb(V.DART);
    const q = G.app.opPos();
    G.app.setAimWorld(q[0] + 3, q[1] + 6);
  });
  await centre(p, 1.5, yaw + 2.4);
  await p.waitForTimeout(700);
  await p.screenshot({ path: path.join(outDir, 'pose-moth-aim.png') });
  await p.close();
  p = await open(390, 844);
  await p.waitForTimeout(800);
  await p.screenshot({ path: path.join(outDir, 'phone-start.png') });
  await p.evaluate(() => {
    const A = G.app.A,
      g = A.g,
      S = G.core.S,
      F = g.w.F;
    const e = g.s.ents.find((x) => x.t === 'guard' && x.b >= 0 && x.route);
    A.follow = false;
    A.cam.tx = F[e.b * S];
    A.cam.tz = F[e.b * S + 2];
    A.cam.update();
  });
  await p.waitForTimeout(800);
  await p.screenshot({ path: path.join(outDir, 'phone-guard.png') });
  await p.close();
  p = await open(1440, 900);
  await p.waitForTimeout(800);
  await p.screenshot({ path: path.join(outDir, 'desktop-start.png') });
  console.log('errors:', errs.length ? errs.slice(0, 5) : 'none');
  await b.close();
})();
