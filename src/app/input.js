// app.js, part: touch, mouse and keyboard. The parts are joined in the order src/sources.json lists and share one scope.
function setupTwin() {
  const fireDown = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (A.mg) {
        mgFire();
        return;
      }
      if (A.g.s.live === 2 && !A.focus && !A.modal) {
        A.fire = 1;
        A.fireHeld = true;
        SFX.blip();
      }
    },
    fireUp = () => {
      A.fireHeld = false;
    }; /* held, it keeps firing as fast as the weapon allows */
  $('tatk').addEventListener('pointerdown', fireDown);
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('tatk').addEventListener(ev, fireUp);
  window.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'mouse') A.fireHeld = false;
  });
  window.addEventListener('blur', fireUp);
  /* these buttons act on the finger landing, not on a click: a phone sends no click for a tap made while another thumb holds a stick */
  const press = (id, fn) => {
    const el = $(id);
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.button === 0) fn();
    });
  };
  press('tfoc', () => {
    if (A.g.s.live === 2) {
      if (A.mg) mgClose();
      else mgOpen();
      return;
    }
    if (A.focus) focusClose(false);
    else focusOpen();
  });
  press('tuse', () => {
    const u = Gm.useInfo(A.g);
    /* (version 90) what is in reach first; treating himself only when nothing is (it has its own button) */ if (
      u &&
      !u.busy &&
      u.verb != null
    )
      doCmd(['a', u.verb, 0, 0]);
    else if (u && !u.busy && u.cmd) doCmd(u.cmd);
    else
      showRadio(
        'YOU',
        u && u.why ? u.why.replace(/\.?$/, '.') : u && u.busy ? 'Busy: ' + u.name.toLowerCase() + '.' : 'Nothing here to use.',
      );
  });
  press('theal', () => {
    const h = Gm.healInfo(A.g);
    if (!h) return;
    if (h.cmd) doCmd(h.cmd);
    else doCmd(['a', h.verb, 0, 0]);
  });
  press('tswp', () => {
    const k = A.g.s.kit,
      w0 = A.wsel | 0;
    let n2 = [1, 4, 3, 0, 2][w0] | 0;
    if (n2 === 4 && !k.ready[2]) n2 = 2;
    if (n2 === 2 && !(k.thr.gren > 0)) n2 = 3;
    if (n2 === 3 && !(k.thr.petrol > 0)) n2 = 0;
    A.wsel = n2 % 5; /* weapon, weapon, (version 108) the third weapon, grenade, petrol bomb */
    A.prevKey = '';
    SFX.blip();
    refreshHUD();
  });
  press('tstn', () => {
    const o = Gm.op(A.g);
    if (A.g.s.hide && !A.g.s.hide.worn) return doCmd(['Y', 1]); // (version 120) in a place to hide: open it a crack to look out, or shut it
    setStance(stanceNext(o));
  });
  A.cv.addEventListener(
    'pointerdown',
    (e) => {
      A.lastPT = e.pointerType;
    },
    true,
  );
  A.cv.addEventListener('pointermove', (e) => {
    if (A.g.s.live === 2 && e.pointerType === 'mouse') A.mouseAim = A.mxy = [e.offsetX, e.offsetY]; /* (version 122) mxy: the mouse's place, for the tag */
  });
  A.cv.addEventListener('pointerdown', (e) => {
    if (A.g.s.live === 2 && e.pointerType === 'mouse' && e.button === 0 && !A.focus) {
      A.mouseAim = [e.offsetX, e.offsetY];
      A.fire = 1;
      A.fireHeld = true;
    }
  });
}
// (version 125) lying flat is no longer a stance he picks: the button goes between standing and crouching. From flat (tripped, or rolling out a fire) it stands
// him up. Only while he burns does it drop him flat to roll it out. PRONE_PICK true puts lying flat back in the round.
const PRONE_PICK = false;
function stanceNext(o) {
  const n = o.stance | 0;
  if (PRONE_PICK) return (n + 1) % 3;
  if (o.lit && n !== 2) return 2;
  return n === 0 ? 1 : 0;
}
function setupInput() {
  setupTwin();
  setupStick('stick', 'stickS');
  setupStick('astick', 'aimS');
  window.addEventListener('keyup', (e) => {
    KEYS[e.key.toLowerCase()] = 0;
    if (A.keysMG) A.keysMG[e.key] = 0;
  });
  window.addEventListener('blur', () => {
    for (const k in KEYS) KEYS[k] = 0;
  });
  // desktop: the mouse points the aim when two-stick play is on, a left click attacks (see twinMouse)
  const cv = A.cv;
  const tap = (x, y) => {
    if (A.g.s.live === 2 && !A.focus && !A.replay && A.lastPT !== 'mouse') {
      tagAt(A.g, x, y);
      return;
    } /* two-stick play: a tap on the map tags, it never fires */
    if (RB(A.g.s)) {
      A.ff = true;
      return;
    }
    {
      const g = A.g,
        st = g.s;
      if (!st.over && !st.pick && !A.modal && st.phase === 'player' && !A.replay && !(A.aim && A.sticky))
        for (let i = 0; i < st.ops.length; i++) {
          if (i === st.sel) continue;
          const o = st.ents[st.ops[i]];
          if (!Gm.alive(o)) continue;
          const b = o.hidden >= 0 ? st.ents[o.hidden].b : o.b,
            q = A.cam.project(g.w.F[b * S], g.w.F[b * S + 1], g.w.F[b * S + 2]);
          if (Math.hypot(q[0] - x, q[1] - y) < 30) {
            selectChar(i);
            return;
          }
        }
    }
    if (A.g.s.live === 2) return;
    if (!canAim()) return;
    // a tap on the map only ever moves the target. Firing is the CONFIRM or GO button alone
    setAimScreen(x, y, true);
    SFX.blip();
  };
  A.ges = new G.cam.Gestures({
    isUnit: (x, y) => {
      if (!canAim()) return false;
      const p = opScreen();
      A.downOn = null;
      if (A.aim && A.sticky) {
        const r = retScreen();
        const a = A.cam.project(A.aimW[0], 0.1, A.aimW[1]);
        if ((r && Math.hypot(r[0] - x, r[1] - y) < 44) || Math.hypot(a[0] - x, a[1] - y) < 44) {
          A.downOn = 'ret';
          A.fine = [x, y, a[0], a[1]];
          return true;
        }
      }
      if (Math.hypot(p[0] - x, p[1] - y) < Math.max(36, (1.0 / A.cam.zoom) * A.cam.h * 0.5)) {
        A.downOn = 'op';
        return true;
      }
      return false;
    },
    aim: (x, y) => {
      if (!A.ges.moved) return;
      const f = A.fine;
      if (A.downOn === 'ret' && f) setAimScreen(f[2] + (x - f[0]) * 0.5, f[3] + (y - f[1]) * 0.5, true);
      else setAimScreen(x, y, true);
    }, // dragging the target marker moves it at half the finger's speed, from where it was
    aimEnd: (commit) => {
      const f = A.fine;
      A.fine = null;
      if (!commit) {
        clearAim();
        return;
      }
      if (f && !A.ges.moved && A.downOn === 'ret') {
        setAimScreen(f[0], f[1], true);
        SFX.blip();
      }
    }, // a still touch on the marker moves the target to the finger; it never fires
    pan: (dx, dy) => {
      A.cam.panPixels(dx, dy);
      A.follow = false;
    },
    pinch: (f, da, cx, cy) => {
      A.cam.zoomAt(f, cx, cy);
      A.cam.rotateAt(-da, cx, cy);
    },
    reset: () => {},
    tap,
  });
  // a tap that ends a still one-finger pan is a tap on the map
  A.ges.cb.reset = () => {};
  const origUp = A.ges.up.bind(A.ges);
  A.ges.up = function (id, x, y, t) {
    const was = this.mode,
      n = this.p.size,
      mv = this.moved;
    origUp(id, x, y, t);
    if (was === 'pan' && n === 1 && !mv && this.lastTap === -1e9) tap(x, y);
  };
  const pos = (e) => {
    const r = cv.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  cv.addEventListener('pointerdown', (e) => {
    au();
    cv.setPointerCapture(e.pointerId);
    const [x, y] = pos(e);
    if (e.button === 2) {
      A.rdrag = [x, y];
      return;
    }
    A.ges.down(e.pointerId, x, y, e.timeStamp);
    e.preventDefault();
  });
  cv.addEventListener('pointermove', (e) => {
    const [x, y] = pos(e);
    if (A.rdrag) {
      A.cam.rotateAt((x - A.rdrag[0]) * 0.008, A.cam.w / 2, A.cam.h / 2);
      A.rdrag = [x, y];
      return;
    }
    if (e.pointerType === 'mouse' && e.buttons === 0) {
      if (!A.sticky && canAim()) setAimScreen(x, y, false);
      return;
    }
    A.ges.move(e.pointerId, x, y);
  });
  const up = (e) => {
    const [x, y] = pos(e);
    if (A.rdrag) {
      A.rdrag = null;
      return;
    }
    A.ges.up(e.pointerId, x, y, e.timeStamp);
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', () => {
    A.ges.cancel();
    A.rdrag = null;
  });
  cv.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse' && !A.sticky) clearAim();
  });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener(
    'wheel',
    (e) => {
      const [x, y] = pos(e);
      A.cam.zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, x, y);
      e.preventDefault();
    },
    { passive: false },
  );
  window.addEventListener('keydown', (e) => {
    if (A.mg && /^Arrow/.test(e.key)) {
      (A.keysMG = A.keysMG || {})[e.key] = 1;
      e.preventDefault();
      return;
    }
    if (A.mg && e.key === 'Enter') {
      mgFire();
      e.preventDefault();
      return;
    }
    if (A.g && A.g.s.live === 2 && (e.key === 'f' || e.key === 'F') && !e.repeat) {
      if (A.mg) mgClose();
      else mgOpen();
      return;
    } /* FOCUS on desktop: F opens and closes, the mouse or the arrow keys steer, a click on FIRE or Enter shoots */
    if (A.modal) return;
    {
      const k = e.key.toLowerCase();
      if (A.g.s.live && (k === 'w' || k === 'a' || k === 's' || k === 'd' || k.startsWith('arrow') || k === 'shift')) {
        KEYS[k] = 1;
        if (k !== 'shift' && !A.play && !A.g.s.over) togglePlay();
        e.preventDefault();
        return;
      }
    }
    if (e.key === 'q') {
      if (chaseOn()) A.chaseYaw -= 0.12;
      else A.cam.rotateAt(-0.12, A.cam.w / 2, A.cam.h / 2);
    }
    if (e.key === 'e') {
      if (chaseOn()) A.chaseYaw += 0.12;
      else A.cam.rotateAt(0.12, A.cam.w / 2, A.cam.h / 2);
    }
    if (e.key === 'Enter') {
      if (e.shiftKey) chainAdd();
      else if (A.aim) confirmAim();
      else chainGo();
      e.preventDefault();
    }
    if (e.key === 'Escape') {
      clearAim();
      chainClear();
    }
    if (e.key === 'Backspace') chainUndo();
    if ((e.key === 't' || e.key === 'T') && A.g.s.live === 2 && !A.focus) {
      const g = A.g,
        lk = A.lock != null ? g.s.ents[A.lock] : null;
      if (lk) tagEnt(g, lk);
      else if (A.tag != null) tagEnt(g, g.s.ents[A.tag]);
      else showRadio('ROOK', 'Put the reticle on one first.');
      e.preventDefault();
      return;
    } /* desktop: T tags what the reticle is locked on */
    if (e.key === ' ') {
      if (A.g.s.live) togglePlay();
      else if (A.g.s.res) A.ff = true;
      else if (A.aim && A.sticky) confirmAim();
      else doCmd(['e']);
      e.preventDefault();
    }
    if (e.key === 'x') setStance(0);
    if (e.key === 'c') setStance(1);
    if (e.key === 'z' && (PRONE_PICK || Gm.op(A.g).lit)) setStance(2);
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= 9) pickVerb(n - 1);
  });
  const mini = $('mini');
  const jump = (e) => {
    const r = mini.getBoundingClientRect();
    const u = (e.clientX - r.left) / r.width,
      v = (e.clientY - r.top) / r.height;
    A.cam.tx = Gm.MAPW / 2 - u * Gm.MAPW;
    A.cam.tz = Gm.MAPH / 2 - v * Gm.MAPH;
    A.cam.clamp();
    A.follow = false;
    e.preventDefault();
  };
  mini.addEventListener('pointerdown', (e) => {
    mini.setPointerCapture(e.pointerId);
    A.miniDrag = true;
    jump(e);
  });
  mini.addEventListener('pointermove', (e) => {
    if (A.miniDrag) jump(e);
  });
  mini.addEventListener('pointerup', () => {
    A.miniDrag = false;
  });
  mini.addEventListener('pointercancel', () => {
    A.miniDrag = false;
  });
}
// the ground point the camera must look at for a point at height 0.9 m (his chest) above p to sit at the middle of the screen, for any turn of the camera
// THE OPENING SHOT: the camera swings round and in toward the dead one, then back to Rook, turning as it goes, so the player sees the view can be turned. Time waits until it ends; a touch or a key ends it at once.
try {
  A.jets = localStorage.getItem('yard.jets') === '1';
} catch (e) {
  A.jets = false;
}
try {
  A.lampsOff = localStorage.getItem('yard.lamps') === '0';
} catch (e) {
  A.lampsOff = false;
}
try {
  A.chase = new URLSearchParams(location.search).get('cam') === 'chase' || localStorage.getItem('yard.chase') === '1';
} catch (e) {
  A.chase = false;
} /* (version 158) the chase camera: off unless picked in the menu (or ?cam=chase) */
try {
  A.fog = localStorage.getItem('yard.fog') === '1';
} catch (e) {
  A.fog = false;
} /* fog of war: off by default (version 64); the zombie's own stand-up rule still uses his real sight */
try {
  A.zFirst = localStorage.getItem('yard.zfirst') !== '0';
} catch (e) {
  A.zFirst = true;
} /* (version 97) zombies hidden until he has first seen them: on by default */
