// browser: the silenced rifle picked with SWAP, the scope's view on a far zombie, one shot. args: outdir phone|desktop seed dsf
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const out = process.argv[2],
    nm = process.argv[3] || 'phone',
    seed = process.argv[4] || '7',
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
  const press = (id) =>
    p.evaluate(
      (id) => document.getElementById(id).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })),
      id,
    );
  await press('tswp');
  await p.waitForTimeout(200);
  await press('tswp');
  await p.waitForTimeout(400);
  console.log(
    '[' + nm + '] attack button:',
    await p.evaluate(() => document.getElementById('tatk').innerText.replace(/\n/g, ' ')),
  );
  // the far zombie: the nearest one with a clear line past 14 m, the others out of play for the picture
  const tgt = await p.evaluate(() => {
    const g = G.app.A.g,
      Gm = G.game,
      w = g.w,
      S = G.core.S,
      o = Gm.op(g),
      F = w.F;
    const ox = F[o.b * S],
      oz = F[o.b * S + 2];
    let best = null,
      bd = 1e9;
    for (const z of Gm.zEnts(g)) {
      const d = Math.hypot(F[z.b * S] - ox, F[z.b * S + 2] - oz);
      if (d > 14 && d < 40 && d < bd) {
        bd = d;
        best = z;
      }
    }
    if (!best) return null;
    for (const z of Gm.zEnts(g)) if (z !== best) z.st = 5;
    G.app.A.ret = [F[best.b * S] - ox, F[best.b * S + 2] - oz];
    G.app.A.zHidS && G.app.A.zHidS.clear && G.app.A.zHidS.clear();
    return { d: bd.toFixed(1), id: best.id };
  });
  console.log('[' + nm + '] target', JSON.stringify(tgt));
  await wait(120);
  await p.screenshot({ path: out + '/' + nm + '-snp-1-scope.png' });
  const n0 = await p.evaluate(() => G.app.A.g.s.noise.length);
  await press('tatk');
  // the round's path: where each of his silenced rifle rounds is, every frame, until it is gone (TRACE=1)
  if (process.env.TRACE) {
    const seen = {};
    for (let k = 0; k < 400; k++) {
      const r = await p.evaluate((zid) => {
        const g = G.app.A.g, w = g.w, F = w.F, S = G.core.S, Gm = G.game, o = Gm.op(g), z = g.s.ents[zid];
        const out = [];
        g.s.ents.forEach((e, i) => {
          if (e.t === 'proj' && e.wid === 'snp' && e.st === G.game.ST.OK) {
            const b = e.b * S;
            out.push([i, +F[b].toFixed(2), +F[b + 1].toFixed(2), +F[b + 2].toFixed(2), +Math.hypot(F[b + 3], F[b + 4], F[b + 5]).toFixed(0)]);
          }
        });
        const m = o.gun ? Gm.gunMuzzle(g, o) : null;
        return { st: g.s.steps, rounds: out, zb: [+F[z.b * S].toFixed(2), +F[z.b * S + 1].toFixed(2), +F[z.b * S + 2].toFixed(2)], muz: m && m.map((v) => +v.toFixed(3)), ammo: g.s.kit.ammo.a300 };
      }, tgt.id);
      const key = JSON.stringify(r.rounds);
      if (!seen[key]) console.log('[' + nm + '] trace', JSON.stringify(r)), (seen[key] = 1);
      if (r.ammo < 15 && !r.rounds.length && k > 5) break;
      await p.waitForTimeout(30);
    }
  }
  await wait(4);
  await p.evaluate(() =>
    document.getElementById('tatk').dispatchEvent(new PointerEvent('pointerup', { bubbles: true })),
  );
  await wait(110);
  await p.screenshot({ path: out + '/' + nm + '-snp-2-shot.png' });
  console.log(
    '[' + nm + '] after',
    JSON.stringify(
      await p.evaluate((n0) => {
        const s = G.app.A.g.s;
        return {
          ammo: s.kit.ammo.a300,
          noise: s.noise.slice(n0).map((q) => q[2]),
          radio: s.radio.slice(-3).map((r) => r.txt),
        };
      }, n0),
    ),
  );
  console.log('[' + nm + '] errors', errs.length ? errs.join(' | ') : 'none');
  await b.close();
})();
