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
    await p.screenshot({ path: path.join(outDir, nm + '-0-briefing.png') });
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
    await shot('1-start');
    await p.click('#who button');
    await shot('2-kit');
    await p.click('#kc');
    // stand a walking dead 6 m north, side on, and aim the rifle at its head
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
    await stage(1, 5);
    await p.waitForTimeout(300);
    await p.evaluate(() => {
      G.app.pickVerb(21);
      const q = G.app.aimPos();
      G.app.setAimWorld(q[0], q[1] + 5, true);
    });
    await p.waitForTimeout(600);
    await p.evaluate(() => {
      const b = document.querySelector('#parts button[data-p="1"]');
      if (b) b.click();
    });
    await shot('3-aim-head');
    await p.click('#confirm');
    await p.waitForTimeout(450);
    await p.screenshot({ path: path.join(outDir, nm + '-4-falling.png') });
    await wait();
    await shot('5-fallen-side');
    console.log(
      nm,
      await p.evaluate(() => {
        const s = G.app.A.g.s;
        return JSON.stringify({
          ap: s.ap,
          turn: s.turn,
          kit: s.kit.ammo,
          radio: s.radio.slice(-2),
          verbs: [...document.querySelectorAll('#verbs .vb')].map((b) => b.textContent.trim()).join('|'),
        });
      }),
    );
    // walk next to it and loot
    await p.evaluate(() => {
      const A = G.app.A,
        g = A.g,
        Gm = G.game,
        w = g.w,
        S = G.core.S,
        o = Gm.op(g),
        e = g.s.ents.find((x) => x.used && x.st === Gm.ST.DOWN);
      if (e) {
        w.setPos(o.b, w.F[e.b * S] + 1.1, 0.852, w.F[e.b * S + 2]);
        e.kit.items.med = 1;
        e.kit.melee = 'pipe';
      }
      g.s.ap = 3;
      G.app.clearAim();
    });
    await p.waitForTimeout(600);
    await p.evaluate(() => G.app.pickVerb(0));
    await shot('6-loot-offered');
    await p.evaluate(() => G.app.pickVerb(28));
    await wait();
    await shot('7-looted');
    await p.click('#who button');
    await shot('8-kit-after');
    await p.click('#kc');
    // a second one, front on, leg shot
    await p.evaluate(() => {
      G.app.A.g.s.ap = 3;
      G.app.A.g.s.kit.ammo.shell = 3;
      G.app.A.g.s.kit.ready[1] = { id: 'shot', dur: 0, wear: 0 };
    });
    await stage(0, 5);
    await p.waitForTimeout(300);
    await p.evaluate(() => {
      G.app.pickVerb(22);
      const q = G.app.aimPos();
      G.app.setAimWorld(q[0], q[1] + 5, true);
    });
    await shot('9-shotgun-aim');
    await p.click('#confirm');
    await p.waitForTimeout(500);
    await p.screenshot({ path: path.join(outDir, nm + '-10-shotgun-hit.png') });
    await wait();
    await shot('11-knocked-down');
    console.log(
      nm,
      await p.evaluate(() => {
        const s = G.app.A.g.s;
        return JSON.stringify({ ap: s.ap, turn: s.turn, over: s.over, radio: s.radio.slice(-2) });
      }),
    );
    await p.close();
  }
  console.log('errors:', errs.length ? errs.slice(0, 6) : 'none');
  await b.close();
})();
