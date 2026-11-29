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
    await p.evaluate(() => {
      document.querySelector('#pc').checked = true;
      document.querySelector('#go').click();
    });
    await p.waitForTimeout(800);
    const shot = async (n) => {
      await p.waitForTimeout(900);
      await p.screenshot({ path: path.join(outDir, nm + '-' + n + '.png') });
    };
    const wait = async () => {
      for (let i = 0; i < 80; i++) {
        await p.waitForTimeout(400);
        if (await p.evaluate(() => !G.app.A.g.s.res && !G.app.A.run)) break;
      }
    };
    const words = async () => {
      const t0 = Date.now();
      for (let i = 0; i < 60; i++) {
        await p.waitForTimeout(400);
        if (await p.evaluate(() => G.app.A.pw && G.app.A.pw.w.length > 6)) break;
      }
      return (
        Date.now() -
        t0 +
        ' ms: ' +
        (await p.evaluate(() =>
          [...document.querySelectorAll('#parts button')]
            .map((b) => b.childNodes[0].textContent + '=' + b.querySelector('u').textContent)
            .join(' | '),
        ))
      );
    };
    const stage = (side, dist) =>
      p.evaluate(
        ([side, dist]) => {
          const A = G.app.A,
            g = A.g,
            Gm = G.game,
            w = g.w,
            S = G.core.S,
            o = Gm.op(g),
            e = g.s.ents.find((x) => x.t === 'dead' && x.st === Gm.ST.HUNT && Gm.alive(x) && !x.used);
          e.used = 1;
          const f = [
            [0, -1],
            [1, 0],
            [0, 1],
          ][side];
          Gm._pose(w, e, w.F[o.b * S], w.F[o.b * S + 2] + dist, f[0], f[1]);
          e.plan = null;
          return e.id;
        },
        [side, dist],
      );
    const aim = (v, d) =>
      p.evaluate(
        ([v, d]) => {
          G.app.pickVerb(v);
          const q = G.app.aimPos();
          G.app.setAimWorld(q[0], q[1] + d, true);
        },
        [v, d],
      );
    const part = (n) => p.evaluate((n) => document.querySelector('#parts button[data-p="' + n + '"]').click(), n);
    await shot('0-start');
    await p.evaluate(() => {
      const A = G.app.A,
        g = A.g,
        S = G.core.S,
        e = g.s.ents[g.s.nearDead];
      G.app.pickVerb(21);
      G.app.setAimWorld(g.w.F[e.b * S], g.w.F[e.b * S + 2], true);
    });
    console.log(nm, 'rifle', await words());
    await shot('1-picker');
    await part(6);
    console.log(nm, 'tag', await p.evaluate(() => document.querySelector('#aimtag').textContent));
    await shot('2-left-leg');
    await p.click('#confirm');
    await p.waitForTimeout(450);
    await wait();
    await shot('3-crawls');
    await p.evaluate(() => {
      const s = G.app.A.g.s;
      s.ap = 3;
      s.kit.ready[1] = { id: 'hatchet', dur: 8, wear: 0 };
      G.app.clearAim();
    });
    await stage(0, 1.3);
    await p.waitForTimeout(300);
    await aim(22, 1.3);
    console.log(nm, 'hatchet', await words());
    await part(3);
    await shot('4-hatchet-right-arm');
    await p.click('#confirm');
    await p.waitForTimeout(450);
    await wait();
    await shot('5-arm-off');
    await p.evaluate(() => G.app.clearAim());
    await p.click('#who button');
    await shot('6-kit-skills');
    await p.click('#kc');
    console.log(
      nm,
      await p.evaluate(() => {
        const s = G.app.A.g.s;
        return JSON.stringify({
          ap: s.ap,
          turn: s.turn,
          over: s.over,
          limp: s.ents.filter((e) => e.used || e.near).map((e) => e.limp.join('') + ':' + (e.crawl | 0)),
        });
      }),
    );
    await p.close();
  }
  console.log('errors:', errs.length ? errs.slice(0, 6) : 'none');
  await b.close();
})();
