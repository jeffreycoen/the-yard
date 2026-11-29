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
    // stand the character at a spot near a patrol guard with the wanted answer (staged for the picture)
    const place = (want, far) =>
      p.evaluate(
        ([want, far]) => {
          const A = G.app.A,
            g = A.g,
            Gm = G.game,
            S = G.core.S,
            F = g.w.F,
            o = Gm.op(g);
          for (const e of g.s.ents) {
            if (!Gm.isG(e) || !e.route) continue;
            const ex = F[e.b * S],
              ez = F[e.b * S + 2];
            for (let r = 4; r < 11; r += 0.5)
              for (let a = 0; a < 6.28; a += 0.2) {
                const x = ex + Math.sin(a) * r,
                  z = ez + Math.cos(a) * r;
                if (Math.abs(x) > 24 || Math.abs(z) > 30) continue;
                const c = Gm.cellOf(x, z);
                if (g.M.nav[c]) continue;
                const rows = Gm.coverAt(g, x, z, o.stance | 0, o.b),
                  w = Gm.coverWorst(rows);
                if (w !== want || (want === 0 && rows.filter((q) => q[1] === 0).length < 1)) continue;
                if (far) return [x, z];
                F[o.b * S] = x;
                F[o.b * S + 2] = z;
                A.prevF.set(F);
                A.follow = false;
                A.cam.tx = x;
                A.cam.tz = z;
                A.cam.zoom = 9;
                A.cam.update();
                return [x, z];
              }
          }
          return null;
        },
        [want, far],
      );
    const shot = async (n) => {
      await p.waitForTimeout(700);
      await p.screenshot({ path: path.join(outDir, nm + '-' + n + '.png') });
    };
    console.log(nm, 'cellOf', await p.evaluate(() => JSON.stringify(G.game.cellOf(0, 0))));
    for (const [want, n] of [
      [0, 'in-cover'],
      [1, 'in-the-open'],
      [2, 'seen'],
    ]) {
      console.log(n, await place(want));
      await shot('stand-' + n);
    }
    // aim a move from cover to a spot a guard sees
    console.log('from', await place(0));
    const q = await p.evaluate(() => {
      const A = G.app.A,
        g = A.g,
        Gm = G.game,
        S = G.core.S,
        F = g.w.F,
        o = Gm.op(g),
        x0 = F[o.b * S],
        z0 = F[o.b * S + 2];
      let best = null;
      for (let r = 1.5; r < 5; r += 0.5)
        for (let a = 0; a < 6.28; a += 0.3) {
          const x = x0 + Math.sin(a) * r,
            z = z0 + Math.cos(a) * r,
            w = Gm.coverWorst(Gm.coverAt(g, x, z, 0, o.b));
          if (w === 2 && !best) best = [x, z];
        }
      if (best) {
        G.app.pickVerb(Gm.VERB.MOVE);
        G.app.setAimWorld(best[0], best[1], true);
      }
      return best;
    });
    console.log('aim', q);
    await shot('move-aim');
    await p.close();
  }
  console.log('errors:', errs.length ? errs.slice(0, 5) : 'none');
  await b.close();
})();
