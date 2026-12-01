// browser: close-up picture strips of Rook's own movement (walk, sidestep, back up, turn, crouch), on a paused clock so every frame is a true
// sixtieth of a second however slowly this machine draws. args: outdir [phone|desktop] [seed] [moves] [frames] [every]
// moves: comma list of fwd, side, back, diag, turn, crouch, cfwd, cside, cback, stop, start (default all). Each gives one strip (a row of frames).
// Zombies are taken out of play for the pictures. The camera is put close (zoom 1.4 m half height) and turned to see him from the side.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
(async () => {
  const out = process.argv[2] || 'shots',
    nm = process.argv[3] || 'phone',
    seed = process.argv[4] || '7',
    moves = (process.argv[5] || 'fwd,side,back,turn,crouch,cfwd,cside').split(','),
    nF = +(process.argv[6] || 8),
    every = +(process.argv[7] || 67);
  fs.mkdirSync(out, { recursive: true });
  const [W, H] = nm === 'phone' ? [390, 844] : [1440, 900];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: nm === 'phone' });
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 400)));
  await p.clock.install({ time: 1e6 });
  await p.goto('file://' + path.join(__dirname, '../src', 'index.html') + '?seed=' + seed);
  await p.clock.runFor(500);
  await p.waitForSelector('#go', { timeout: 60000 });
  await p.evaluate(() => {
    const r = G.app.A.r,
      d0 = r.draw;
    r.drawOverlay = function () {}; // no reticle rings or labels over his legs
    r.draw = function (cam) {
      if (G._noGL) return;
      const g = G.app.A.g,
        o = g && G.game.op(g);
      if (o && G._gaitCam) {
        cam.yaw = G._gaitYaw;
        cam.zoom = G._gaitZoom;
        // the camera put exactly on him (his hips at the middle of the picture) for every frame kept
        const S = G.core.S,
          F = g.w.F;
        for (let k = 0; k < 3; k++) {
          cam.update();
          const a = cam.unproject(cam.w / 2, cam.h * 0.42, F[o.b * S + 1]);
          cam.tx += F[o.b * S] - a[0];
          cam.tz += F[o.b * S + 2] - a[2];
        }
        cam.update();
      }
      return d0.apply(this, arguments);
    }; // the picture is only put on the screen for the frames kept, so the slow drawing here does not hold the clock up
  });
  await p.click('#go');
  await p.evaluate(() => (G._noGL = true));
  // the drive in is skipped (the same steps, run at once), then he climbs out of the jeep
  for (let i = 0; i < 200 && (await p.evaluate(() => !!G.app.A.g.s.arrive || !G.app.A.g.s.drive)); i++) {
    await p.evaluate(() => G.app.A.arr && G.app.A.arr.skip());
    await p.clock.runFor(200);
  }
  await p.evaluate(() => {
    G.app.A.intro = null;
    G.game.cmd(G.app.A.g, ['J']);
  });
  await p.clock.runFor(5000);
  await p.evaluate(() => {
    G.app.A.intro = null;
    const g = G.app.A.g,
      o = G.game.op(g),
      S = G.core.S;
    for (const z of G.game.zEnts(g)) z.st = 5;
    const x0 = g.w.F[o.b * S],
      z0 = g.w.F[o.b * S + 2];
    g.w.setPos(o.b, -16, g.w.F[o.b * S + 1], -22); // open ground in a corner of the yard, away from the jeep
    g.w.setVel(o.b, 0, 0, 0);
    if (o.gun) {
      // his rifle goes with him here too (left behind, his arms reached out for it through the first strip)
      const k = o.gun.b * S;
      g.w.setPos(o.gun.b, g.w.F[k] - 16 - x0, g.w.F[k + 1], g.w.F[k + 2] - 22 - z0);
      g.w.setVel(o.gun.b, 0, 0, 0);
    }

    document.querySelectorAll('body > *:not(#cv)').forEach((el) => (el.style.visibility = 'hidden'));
  });
  await p.evaluate(() => (G._noGL = true));
  await p.clock.runFor(1000);
  const cam = async (yaw, zoom) =>
    p.evaluate(
      ([yaw, zoom]) => {
        const c = G.app.A.cam;
        c.yaw = yaw;
        c.zoom = zoom;
        G._gaitYaw = yaw;
        G._gaitZoom = zoom;
        c.update && c.update();
      },
      [yaw, zoom],
    );
  // the stick as a world direction (x, z) and push 0..1 (the game's own stick: speed rises with the push)
  const stick = (v) => p.evaluate((v) => (G._gaitMove = v ? [v[0] * v[2] * 100, v[1] * v[2] * 100] : null), v);
  const stance = (n) => p.evaluate((n) => G.app.doCmd(['s', n]), n);
  // a facing held while he moves (as a tagged zombie holds it), as a world direction
  const face = (d) => p.evaluate((d) => (G._gaitFace = d), d);
  await p.evaluate(() => {
    // holding a facing for sidesteps: the game turns him toward faceH while the stick moves him (as with a tagged zombie)
    const A = G.app.A,
      g0 = G.game.cmd;
    G.game.cmd = function (g, c) {
      if (G._gaitSpin && G._gaitMove && c && c[0] === 'w') {
        // a curve: the stick's way turned steadily, spin rad/s of game time
        const a = (G._gaitSpin * (c[1] || 2)) / 60,
          m = G._gaitMove;
        G._gaitMove = [m[0] * Math.cos(a) - m[1] * Math.sin(a), m[0] * Math.sin(a) + m[1] * Math.cos(a)];
      }
      if (G._gaitMove !== undefined && c && c[0] === 'w') {
        c[2] = G._gaitMove ? Math.round(G._gaitMove[0]) : 0;
        c[3] = G._gaitMove ? Math.round(G._gaitMove[1]) : 0;
      }
      if (G._gaitFace && c && c[0] === 'w') {
        while (c.length < 14) c.push(0);
        c[12] = Math.round(G._gaitFace[0] * 100);
        c[13] = Math.round(G._gaitFace[1] * 100);
        c[4] = c[12]; // held as the aim stick, as a tagged zombie holds it: he turns to face it standing still too
        c[5] = c[13];
      }
      return g0(g, c);
    };
  });
  const strip = async (tag) => {
    for (let i = 0; i < nF; i++) {
      await p.clock.runFor(every - 17);
      await p.evaluate(() => (G._noGL = false));
      await p.clock.runFor(17);
      await p.evaluate(() => (G._noGL = true));
      await p.screenshot({ path: out + '/' + nm + '-' + tag + '-' + String(i).padStart(2, '0') + '.png' });
    }
  };
  const rookAt = () =>
    p.evaluate(() => {
      const g = G.app.A.g,
        o = G.game.op(g),
        F = g.w.F,
        S = G.core.S;
      return [F[o.b * S], F[o.b * S + 2], F[o.b * S + 7], F[o.b * S + 9]];
    });
  console.log('start', JSON.stringify(await rookAt()), await p.evaluate(() => !!G.app.A.g.s.drive));
  // every move is seen from the side: he goes across the screen (screen right), and a held facing is given in screen terms too
  const M = {
    fwd: [[1, 0, 0.5], null],
    run: [[1, 0, 1], null],
    side: [[1, 0, 0.5], [0, 1]],
    back: [[1, 0, 0.45], [-1, 0]],
    diag: [[1, 0, 0.5], [0.7, 0.7]],
    cfwd: [[1, 0, 0.8], null],
    cside: [[1, 0, 0.8], [0, 1]],
    cback: [[1, 0, 0.8], [-1, 0]],
  };
  for (const mv of moves) {
    await stick(null);
    await face(null);
    await p.clock.runFor(1200);
    const crouch = mv[0] === 'c' && mv !== 'crouch';
    await stance(crouch ? 1 : 0);
    await p.evaluate((at) => {
      const g = G.app.A.g,
        o = G.game.op(g),
        S = G.core.S,
        x = at ? at[0] : -1.5,
        z = at ? at[1] : -8,
        y = g.w.F[o.b * S + 1] + (at ? G.game.hillY(g, x, z) - G.game.hillY(g, g.w.F[o.b * S], g.w.F[o.b * S + 2]) + 0.05 : 0);
      const ox = g.w.F[o.b * S],
        oy = g.w.F[o.b * S + 1],
        oz = g.w.F[o.b * S + 2];
      g.w.setPos(o.b, x, y, z);
      g.w.setVel(o.b, 0, 0, 0);
      if (o.gun) {
        // the rifle in his hands is a body of its own: it goes with him (left behind, his hands reach metres for it)
        const k = o.gun.b * S;
        g.w.setPos(o.gun.b, g.w.F[k] + x - ox, g.w.F[k + 1] + y - oy, g.w.F[k + 2] + z - oz);
        g.w.setVel(o.gun.b, 0, 0, 0);
      }
      G._gaitCam = 1;
    }, process.env.AT ? process.env.AT.split(',').map(Number) : null); // each move from the same open spot (AT=x,z: somewhere else, such as on the hill)
    await p.clock.runFor(800);
    if (process.env.GAMECAM && process.env.ZOOM) await cam(await p.evaluate(() => G.app.A.cam.yaw), +process.env.ZOOM); // the game's own view, closer
    else if (process.env.GAMECAM) await p.evaluate(() => (G._gaitCam = 0)); // GAMECAM=1: the game's own camera, as in play
    else await cam(+(process.env.CAMYAW || 0), 1.5);
    if (mv === 'crouch') {
      await stance(1);
      await strip('crouch-down');
      await p.clock.runFor(800);
      await stance(0);
      await strip('crouch-up');
      continue;
    }
    if (mv === 'turn') {
      await face([-1, 0]);
      await stick([-1, 0, 0.12]);
      await p.clock.runFor(600);
      await stick(null);
      await p.clock.runFor(1000);
      await face([1, 0]);
      await stick([1, 0, 0.12]);
      await strip('turn');
      continue;
    }
    if (mv === 'stop') {
      await stick([1, 0, 0.5]);
      await p.clock.runFor(1500);
      await stick(null);
      await strip('stop');
      continue;
    }
    if (mv === 'curve') {
      await p.evaluate(() => (G._gaitSpin = 1.0)); // walking round a circle about 1.3 m across... 1.25 m/s at 1 rad/s
      await stick([1, 0, 0.5]);
      await p.clock.runFor(1500);
      await strip('curve');
      await p.evaluate(() => (G._gaitSpin = 0));
      continue;
    }
    const [v, f] = M[mv];
    await face(f);
    await stick(v);
    await p.clock.runFor(1200);
    console.log(mv, JSON.stringify(await rookAt()), JSON.stringify(await p.evaluate(() => [G._gaitMove, G.app.A.g.s.stick, G.game.op(G.app.A.g).stance, G.app.A.cam.yaw, G.app.A.pend.length])));
    await strip(mv);
  }
  console.log('errors', JSON.stringify(errs), 'game error', await p.evaluate(() => (document.getElementById('gameErr') || {}).textContent || G.app.A.gameErr || ''));
  await b.close();
})();
