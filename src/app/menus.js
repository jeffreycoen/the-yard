// app.js, part: the end screen, replays and the menu. The parts are joined in the order src/sources.json lists and share one scope.
function showOver() {
  if (A.g.s.town && townOver()) return; /* (version 176) the end of a visit in the town (town-ui.js) */
  const s = A.g.s,
    ov = s.over;
  const H = Gm.hashGame(A.g).toString(16).padStart(8, '0');
  const m = modal(
    '<h1>' +
      (ov.win ? 'BACK AT CAMP' : 'THE RUN FAILED') +
      '</h1><p>' +
      ov.reason +
      '</p>' +
      (ov.rank ? '<p class="rank">Rank ' + ov.rank + ' &nbsp; score ' + ov.score + '</p>' : '') +
      '<p>Turns ' +
      s.turn +
      ' · alerts ' +
      s.alerts +
      ' · kills ' +
      s.kills +
      ' · stuns ' +
      s.stuns +
      ' · food ' +
      s.loot.food +
      ' · medicine ' +
      s.loot.med +
      ' · fuel ' +
      s.loot.fuel +
      ' · papers ' +
      s.loot.info +
      ' · tapes ' +
      s.objectives.tapes +
      '/3</p>' +
      '<p class="mono">seed ' +
      s.seed +
      ' · ' +
      s.log.length +
      ' inputs · final hash ' +
      H +
      '</p>' +
      '<button class="big" id="rs">Retry this map</button><button class="big" id="nm">New mission</button><button class="big" id="ntown">Start a town</button><button class="opt" id="rp">Watch the replay</button><div id="rpres" class="mono"></div>',
  );
  m.querySelector('#nm').onclick = showMissions; /* (version 176) which mission (missions.js) */
  m.querySelector('#ntown').onclick = () => {
    hideModal();
    townNew();
  }; /* (version 176) town-ui.js */
  m.querySelector('#rs').onclick = () => {
    hideModal();
    startGame(s.seed, [], false, undefined, gameOpts(A.g));
  };
  m.querySelector('#rp').onclick = () => {
    startReplay(s.seed, s.log.slice(), Gm.hashGame(A.g));
  };
}
// (version 176) NEW MISSION: the missions to pick from, each on a new map from a fresh seed. Each is a button, a line on what it asks, and where.
function gameOpts(g) {
  if (g && g.s.town && A.opts && A.opts.town) return A.opts; /* (version 176) a visit in the town: as it was started (town-ui.js) */
  return g && g.s.mission ? { mission: g.s.mission } : {};
}
function showMissions() {
  const m = modal(
    '<h2>New mission</h2>' +
      Gm.MISSION_ORDER.map((id) => {
        const q = Gm.MISSIONS[id];
        return '<button class="opt" data-mis="' + id + '"><b>' + q.name + '</b><br><small>' + q.blurb + '</small></button>';
      }).join('') +
      '<button class="opt" id="mx">Back</button>',
  );
  m.querySelector('#mx').onclick = hideModal;
  for (const b of m.querySelectorAll('[data-mis]'))
    b.onclick = () => {
      hideModal();
      try {
        localStorage.removeItem('silentthaw.save');
      } catch (e) {}
      const id = b.getAttribute('data-mis');
      townStore(null); /* (version 176) a single mission leaves any town behind */
      startGame(freshSeed(), [], true, undefined, id === 'petrol' ? {} : { mission: id });
    };
}
function startReplay(seed, log, want) {
  hideModal();
  clearAim();
  A.g = Gm.newGame(seed, Object.assign({ yard: 1 }, gameOpts(A.g)));
  A.g.fx = [];
  A.sc = SCN.build(A.g);
  A.entSeen = A.g.s.ents.length;
  A.prevF.set(A.g.w.F);
  A.replay = { log, i: 0, want, t: 0 };
  A.lastRadio = A.g.s.radio.length;
  A.routes = {};
  A.bubbles = [];
  A.barkSeen = 0;
  A.nOut = -1;
  refreshHUD();
}
function showMenu() {
  const m = modal(
    '<h2>Menu</h2><button class="opt" id="mlk">Interface: ' + LOOKN[LOOK] + ' (tap for the next)</button><button class="opt" id="mb">How to play</button>' +
      (A.g && A.g.s.town
        ? '<button class="opt" id="mtm">The town map</button><button class="opt" id="mtn">Give up this town and start a new one</button><button class="opt" id="mn">Leave the town: a single mission</button>'
        : '<button class="opt" id="mr">Restart this map</button><button class="opt" id="mn">New mission (new map)</button><button class="opt" id="mtn">Start a town (new)</button>') +
      '<button class="opt" id="mcam">Camera: ' +
      (A.chase ? 'behind him (chase)' : 'overhead') +
      ' (tap to change)</button><button class="opt" id="mres">Picture sharpness: ' +
      RESN[resScale()] +
      ' (tap for the next)</button><button class="opt" id="ms">Sound: ' +
      (AU.on ? 'on' : 'off') +
      '</button><button class="opt" id="mj">Rocket flames: ' +
      (A.jets ? 'shown' : 'hidden') +
      '</button><button class="opt" id="mf">Fog of war: ' +
      (A.fog ? 'on' : 'off') +
      '</button><button class="opt" id="mz">Zombies he has not seen yet: ' +
      (A.zFirst ? 'hidden' : 'shown') +
      '</button><button class="opt" id="ml">Wall lamps: ' +
      (A.lampsOff ? 'off' : 'on') +
      '</button><button class="opt" id="mm">Music: ' +
      (AU.music ? 'on' : 'off') +
      '</button>' +
      '<button class="opt" id="mrec">Frame report: where each frame\'s time goes</button><button class="opt" id="mt">Run the test suite on this device</button><button class="opt" id="mp">Prove: compare this device\'s hash with mine</button><button class="opt" id="md">Engine view: ' +
      (A.debug ? 'on' : 'off') +
      '</button><button class="opt" id="mx">Close</button><div id="mout" class="mono"></div>',
  );
  m.querySelector('#mx').onclick = hideModal;
  m.querySelector('#mrec').onclick = showRec; /* (version 163) frame-report.js */
  m.querySelector('#mlk').onclick = () => {
    const K = Object.keys(LOOKN);
    setLook(K[(K.indexOf(LOOK) + 1) % K.length]);
    m.querySelector('#mlk').textContent = 'Interface: ' + LOOKN[LOOK] + ' (tap for the next)';
  }; /* (version 131) today's look, Quiet or Field kit (looks.js) */
  m.querySelector('#mb').onclick = showHelp;
  m.querySelector('#mres').onclick = () => {
    const K = [1, 0.75, 0.5],
      k = K[(K.indexOf(resScale()) + 1) % K.length];
    try {
      localStorage.setItem('yard.res', String(k));
    } catch (e) {}
    resize();
    recClear();
    m.querySelector('#mres').textContent = 'Picture sharpness: ' + RESN[resScale()] + ' (tap for the next)';
  }; /* (version 168) start.js resize; the frame report starts again, so it shows the new sharpness alone */
  m.querySelector('#mcam').onclick = () => {
    chaseSet(!A.chase);
    hideModal();
  }; /* (version 158) the chase camera (chase-camera.js) */
  m.querySelector('#md').onclick = () => {
    A.debug = !A.debug;
    $('stats').style.display = A.debug ? 'block' : 'none';
    hideModal();
  };
  m.querySelector('#ms').onclick = () => {
    AU.on = !AU.on;
    hideModal();
  };
  m.querySelector('#mj').onclick = () => {
    A.jets = !A.jets;
    try {
      localStorage.setItem('yard.jets', A.jets ? '1' : '0');
    } catch (e) {}
    hideModal();
  }; /* its rockets fire the same either way; this only shows them */
  m.querySelector('#mz').onclick = () => {
    A.zFirst = !A.zFirst;
    try {
      localStorage.setItem('yard.zfirst', A.zFirst ? '1' : '0');
    } catch (e) {}
    hideModal();
  };
  m.querySelector('#mf').onclick = () => {
    A.fog = !A.fog;
    try {
      localStorage.setItem('yard.fog', A.fog ? '1' : '0');
    } catch (e) {}
    hideModal();
  };
  m.querySelector('#ml').onclick = () => {
    A.lampsOff = !A.lampsOff;
    try {
      localStorage.setItem('yard.lamps', A.lampsOff ? '0' : '1');
    } catch (e) {}
    hideModal();
  }; /* the wall lamps are drawn only; off, the yard is lit by the moon alone and the picture is a little cheaper to draw */
  m.querySelector('#mm').onclick = () => {
    AU.music = !AU.music;
    hideModal();
  };
  m.querySelector('#mn').onclick = showMissions; /* (version 176) which mission (missions.js); picking one leaves any town behind (showMissions) */
  if (m.querySelector('#mr'))
    m.querySelector('#mr').onclick = () => {
      hideModal();
      startGame(A.g.s.seed, [], false, undefined, gameOpts(A.g));
    };
  m.querySelector('#mtn').onclick = () => {
    hideModal();
    townNew();
  }; /* (version 176) town-ui.js */
  if (m.querySelector('#mtm'))
    m.querySelector('#mtm').onclick = () => {
      const T = townLoad();
      if (T) townMap(T, null, true);
    };
  m.querySelector('#mp').onclick = () => {
    const out = m.querySelector('#mout');
    out.textContent = 'Running…';
    setTimeout(() => {
      out.innerHTML = G.tests.prove();
    }, 30);
  };
  m.querySelector('#mt').onclick = () => {
    const out = m.querySelector('#mout');
    out.textContent = 'Running…';
    setTimeout(async () => {
      const res = await G.tests.runAll({
        quick: true,
        log: (t) => {
          out.innerHTML = t;
        },
      });
      out.innerHTML = G.tests.format(res);
    }, 30);
  };
}
