// app.js, part: labels, arrows and words over the world. The parts are joined in the order src/sources.json lists and share one scope.
const COVW = ['CLEAR', 'IN COVER', 'IN THE OPEN', 'SEEN'];
function arrow(ov, x0, z0, x1, z1, y, c, wd) {
  const dx = x1 - x0,
    dz = z1 - z0,
    l = Math.hypot(dx, dz);
  if (l < 0.2) return;
  const ux = dx / l,
    uz = dz / l;
  ov.wline([x0, y, z0], [x1 - ux * 0.3, y, z1 - uz * 0.3], wd, [c[0], c[1], c[2], c[3] * 0.3], c);
  ov.tri(
    [x1, y, z1],
    [x1 - ux * 0.55 - uz * 0.28, y, z1 - uz * 0.55 + ux * 0.28],
    [x1 - ux * 0.55 + uz * 0.28, y, z1 - uz * 0.55 - ux * 0.28],
    c,
  );
}
// what a hit will have done to a jointed figure: e as it is now, q as the preview left it
function predOf(e, q) {
  if (!e.limp)
    return q.st === ST.DOWN && e.st !== ST.DOWN
      ? ['DROPS', 'good']
      : (q.falls | 0) > (e.falls | 0)
        ? ['FALLS', 'good']
        : (q.zwear | 0) > (e.zwear | 0)
          ? ['WOUNDS', '']
          : null; // the dead on machine legs
  const torn = (r) => q.limp[r] === 2 && e.limp[r] !== 2,
    broke = (r) => q.limp[r] === 1 && !e.limp[r];
  if (e.t === 'dead')
    return q.st === ST.DOWN && e.st !== ST.DOWN
      ? [q.limp[0] === 2 ? 'HEAD OFF' : 'DROPS', 'good']
      : (q.crawl | 0) > (e.crawl | 0)
        ? [torn(3) || torn(4) ? 'LEG OFF · CRAWLS' : 'CRAWLS', 'good']
        : q.st === ST.STUN && e.st !== ST.STUN
          ? ['KNOCKED DOWN', 'good']
          : torn(1) || torn(2)
            ? ['ARM OFF', 'good']
            : broke(1) || broke(2)
              ? ['ARM BROKEN', '']
              : q.stag && !e.stag
                ? ['STAGGERS', '']
                : q.st === ST.HUNT && e.st === ST.DORMANT
                  ? ['WAKES', 'bad']
                  : null;
  if (q.st === ST.DOWN && e.st !== ST.DOWN) return ['KILLED', 'good'];
  if (q.st === ST.HELD && q.hk === 'yield' && e.st !== ST.HELD) return ['GIVES UP', 'good'];
  if (q.st === ST.STUN && e.st !== ST.STUN)
    return [torn(3) || torn(4) ? 'LEG OFF' : broke(3) || broke(4) ? 'LEG BROKEN' : 'FALLS', 'good'];
  if (torn(1) || torn(2)) return ['ARM OFF', 'good'];
  if (broke(1) || broke(2)) return ['ARM BROKEN', ''];
  if ((q.bleed | 0) > (e.bleed | 0)) return ['BLEEDS', 'good'];
  return q.st === e.st
    ? null
    : q.st === ST.ALERT
      ? ['SPOTS YOU', 'bad']
      : q.st === ST.SEARCH
        ? ['SEARCHES', 'bad']
        : q.st === ST.SUSP
          ? ['NOTICES', '']
          : null;
}
// the part picker's words: one preview per part, one a frame, once the aim has settled
function partWords(t) {
  const pg = PG(),
    o = Gm.op(pg),
    tg = Gm.aimEnt(pg, pg.w.F[o.b * S] + A.aim[0] / Gm.Q, pg.w.F[o.b * S + 2] + A.aim[1] / Gm.Q, 1.0);
  if (!tg) return;
  const key =
    A.verb + ':' + A.aim[0] + ':' + A.aim[1] + ':' + A.chain.length + ':' + pg.s.ap + ':' + pg.s.turn + ':' + tg.id;
  if (!A.pw || A.pw.key !== key) {
    A.pw = { key, w: [], at: t, id: tg.id };
    A.uiKey = '';
    return;
  }
  if (t - A.pw.at < 60 || A.pw.w.length > 6) return;
  A.pw.at = t;
  const p = A.pw.w.length;
  let wd = ['', ''];
  if (Gm.vcost(pg, A.verb) + (p ? 1 : 0) <= pg.s.ap) {
    const pv = Gm.preview(pg, A.verb, A.aim[0], A.aim[1], p),
      e = pg.s.ents[tg.id];
    const r = pv ? predOf(e, pv.ents[tg.id]) : null;
    wd = r || ['no effect', 'dim'];
    if (pv && pv.over && !pv.over.win) wd = ['YOU DIE', 'bad'];
  }
  {
    const ch = Gm.hitChance(pg, A.verb, A.aim[0], A.aim[1], p);
    wd = [wd[0], wd[1], ch ? ch.p : -1];
  }
  A.pw.w.push(wd);
  A.uiKey = '';
  A.prevKey = ''; // the main preview is taken again, since previews share one scratch world
}
// WHAT HE CAN USE, MARKED IN THE WORLD: a purple line round each thing USE can act on and its name over it. The line is the outline of the thing's
// own boxes as the camera sees them. Things are outlined and named only once he is within USEM.far metres of them; the one USE
// would act on now is drawn brighter and thicker. A place searched right through and emptied turns from purple to grey and reads EMPTY.
const USEM = { far: 3.5, pad: 0.05 }; // metres from the thing's near side at which its outline and name appear
function hull2(P) {
  // the outline of a set of screen points (Andrew's monotone chain)
  P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const H = [],
    cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  for (const p of P) {
    while (H.length >= 2 && cr(H[H.length - 2], H[H.length - 1], p) <= 0) H.pop();
    H.push(p);
  }
  const t = H.length + 1;
  for (let i = P.length - 2; i >= 0; i--) {
    while (H.length >= t && cr(H[H.length - 2], H[H.length - 1], P[i]) <= 0) H.pop();
    H.push(P[i]);
  }
  H.pop();
  return H;
}
function useMarks(put, k) {
  const g = A.g,
    s = g.s,
    F = g.w.F,
    el = $('outl');
  if (!el) return k;
  if (s.live !== 2 || s.over || A.replay || A.focus || A.intro || !s.yard) {
    if (A.outlD) el.innerHTML = A.outlD = '';
    return k;
  }
  if (!A.useL || A.useT !== s.steps >> 4 || A.useN !== s.ents.length) {
    A.useL = Gm.usables(g);
    A.useT = s.steps >> 4;
    A.useN = s.ents.length;
  } // the list is made again four times a second; the outlines follow the bodies every frame
  const o = Gm.op(g),
    ox = dpos(o.b, 0),
    oz = dpos(o.b, 2),
    cur = A.uinfo && !A.uinfo.busy ? A.uinfo.eid : null;
  let dim = '',
    hot = '',
    done = '';
  for (const u of A.useL) {
    const e = s.ents[u.id];
    if (!e || (u.dead && A.zHidS && A.zHidS.has(u.id))) continue;
    const pts = [];
    let cx = 0,
      cz = 0,
      n = 0,
      half = 0;
    if (u.dead) {
      const m = Gm.zOf(g, e);
      if (!m) continue;
      for (const b of m.links) {
        if (m.chestSide && !m.chestSide.has(b)) continue; /* (version 169) a limb torn off is not part of the body he searches */
        const x = b.pos.x / 4,
          y = b.pos.y / 4,
          z = b.pos.z / 4;
        cx += x;
        cz += z;
        n++;
        for (const d of [-0.1, 0.1]) pts.push(A.cam.project(x + d, y, z), A.cam.project(x, y + d, z), A.cam.project(x, y, z + d));
      }
    } else
      for (const b of u.bodies) {
        if (!(g.w.I[b * NI + IO.FL] & FL.F_ACTIVE)) continue;
        const q = b * S,
          x = dpos(b, 0),
          y = dpos(b, 1),
          z = dpos(b, 2),
          qw = F[q + O.QW],
          qx = F[q + O.QX],
          qy = F[q + O.QY],
          qz = F[q + O.QZ],
          hx = F[q + O.HX] + USEM.pad,
          hy = F[q + O.HY] + USEM.pad,
          hz = F[q + O.HZ] + USEM.pad;
        // the box's three axes in the world, from its turn
        const X = [1 - 2 * (qy * qy + qz * qz), 2 * (qx * qy + qw * qz), 2 * (qx * qz - qw * qy)],
          Y2 = [2 * (qx * qy - qw * qz), 1 - 2 * (qx * qx + qz * qz), 2 * (qy * qz + qw * qx)],
          Z = [2 * (qx * qz + qw * qy), 2 * (qy * qz - qw * qx), 1 - 2 * (qx * qx + qy * qy)];
        cx += x;
        cz += z;
        n++;
        if (n === 1) half = Math.min(hx, hz);
        for (let c = 0; c < 8; c++) {
          const a = c & 1 ? hx : -hx,
            b2 = c & 2 ? hy : -hy,
            d = c & 4 ? hz : -hz;
          pts.push(A.cam.project(x + X[0] * a + Y2[0] * b2 + Z[0] * d, y + X[1] * a + Y2[1] * b2 + Z[1] * d, z + X[2] * a + Y2[2] * b2 + Z[2] * d));
        }
      }
    if (!n) continue;
    const dist = Math.max(0, Math.hypot(cx / n - ox, cz / n - oz) - half),
      isCur = u.id === cur;
    if (dist > USEM.far && !isCur) continue;
    const H = hull2(pts);
    let top = 1e9,
      mx = 0,
      path = '';
    for (let i = 0; i < H.length; i++) {
      path += (i ? 'L' : 'M') + H[i][0].toFixed(1) + ' ' + H[i][1].toFixed(1);
      if (H[i][1] < top) top = H[i][1];
      mx += H[i][0] / H.length;
    }
    path += 'Z';
    if (u.done) done += path;
    else if (isCur) hot += path;
    else dim += path;
    {
      // the name sits just over the outline's top, placed in screen pixels
      let lb = A.labels[k];
      if (!lb) {
        lb = document.createElement('div');
        $('labels').appendChild(lb);
        A.labels[k] = lb;
      }
      lb.style.transform = 'translate(' + (mx | 0) + 'px,' + ((top - 9) | 0) + 'px)';
      const txt = u.name.toUpperCase() + (u.done ? ' · EMPTY' : '');
      if (lb.textContent !== txt) lb.textContent = txt;
      lb.className = 'lb usel' + (u.done ? ' done' : isCur ? ' on' : '');
      lb.style.display = 'block';
      k++;
    }
  }
  const d = dim + '|' + hot + '|' + done;
  if (d !== A.outlD) {
    A.outlD = d;
    el.innerHTML = '<path class="e" d="' + done + '"/><path class="d" d="' + dim + '"/><path class="g" d="' + hot + '"/><path class="h" d="' + hot + '"/>';
  }
  return k;
}
function labels() {
  const g = A.g,
    s = g.s,
    F = g.w.F;
  const box = $('labels');
  let k = 0;
  const put = (x, y, z, txt, cls) => {
    let el = A.labels[k];
    if (!el) {
      el = document.createElement('div');
      el.className = 'lb';
      box.appendChild(el);
      A.labels[k] = el;
    }
    const p = A.cam.project(x, y, z);
    el.style.transform = 'translate(' + (p[0] | 0) + 'px,' + (p[1] | 0) + 'px)';
    if (el.textContent !== txt) el.textContent = txt;
    el.className = 'lb ' + cls;
    el.style.display = 'block';
    k++;
  };
  k = useMarks(put, k);
  for (const P of s.pools || []) if (!P.fire && P.L > 0.05) put(P.x, 0.3, P.z, '▲ PETROL · ' + Math.round(P.L * 10) / 10 + ' L', 'trapl'); // spilled or poured, not yet alight
  const pv = A.prev && A.aim ? A.prev.ents : null;
  for (const e of s.ents) {
    if (!e.b && e.b !== 0) continue;
    if (!(g.w.I[e.b * NI + IO.FL] & FL.F_ACTIVE)) continue;
    const x = dpos(e.b, 0),
      y = dpos(e.b, 1),
      z = dpos(e.b, 2);
    let pred = null;
    if (pv && pv[e.id] && e.t === 'zdead' && !(A.zHidS && A.zHidS.has(e.id))) pred = predOf(e, pv[e.id]);
    else if (pv && pv[e.id] && e.rig && (e.t === 'dead' || pv[e.id].st === e.st)) pred = predOf(e, pv[e.id]);
    else if (pv && pv[e.id] && pv[e.id].st !== e.st) {
      const n = pv[e.id].st;
      if (e.t === 'guard' || e.t === 'heavy')
        pred =
          n === ST.HELD && pv[e.id].hk === 'yield'
            ? ['GIVES UP', 'good']
            : n === ST.STUN
              ? ['FALLS', 'good']
              : n === ST.DOWN
                ? ['KILLED', 'good']
                : n === ST.ALERT
                  ? ['SPOTS YOU', 'bad']
                  : n === ST.SEARCH
                    ? ['SEARCHES', 'bad']
                    : n === ST.SUSP
                      ? ['NOTICES', '']
                      : null;
      else if (e.t === 'dead') pred = n === ST.HUNT ? ['WAKES', 'bad'] : n === ST.DOWN ? ['DESTROYED', 'good'] : null;
      else if (e.t === 'prisoner' && n === ST.DOWN) pred = ['VARGA DIES', 'bad'];
      else if ((e.t === 'hauler' || e.t === 'mech') && n === ST.DOWN) pred = ['WRECKED', 'good'];
    }
    if (pv && e.t === 'op' && pv[e.id] && (pv[e.id].hp | 0) < (e.hp | 0)) pred = ['YOU ARE HIT', 'bad'];
    if (pred) {
      put(x, y + 1.7, z, pred[0], 'pred ' + pred[1]);
      continue;
    }
    if (e.t === 'guard' || e.t === 'heavy') {
      const tx =
        e.st === ST.ALERT
          ? '!'
          : e.st === ST.SUSP
            ? '?'
            : e.st === ST.SEARCH
              ? '!?'
              : e.st === ST.STUN
                ? 'z' + e.stun
                : e.st === ST.HELD
                  ? e.hk === 'yield'
                    ? 'GAVE UP'
                    : (e.hk === 'grab' ? 'HELD ' : 'HANDS UP ') + e.held
                  : '';
      if (!tx && e.bleed > 0 && Gm.alive(e)) put(x, y + 1.4, z, 'bleeding ' + e.bleed, 'st1');
      if (tx) put(x, y + 1.4, z, tx, 'st' + e.st);
    }
    if (e.tag && Gm.alive(e)) put(x, y + 1.95, z, '◈', 'tag');
    if (e.t === 'box' && e.st === ST.OK && Gm.op(g).hidden === e.id && !A.aim) put(x, y + 0.95, z, 'ROOK · BOX', 'op');
    if (e.t === 'dead' && e.st === ST.HUNT) put(x, y + 1.4, z, '☠', 'dead');
    if (e.t === 'zdead' && e.st === ST.HUNT && !(A.zHidS && A.zHidS.has(e.id))) put(x, y + 1.5, z, '☠', 'dead');
    if (e.rig && !A.aim && (e.st === ST.DOWN || e.st === ST.STUN || e.st === ST.HELD) && Gm.kitHas(e)) {
      const p = opPos();
      if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < 1.9 * 1.9) put(x, y + 0.9, z, 'LOOT', 'pred good');
    }
    if (e.t === 'flare' && e.st === ST.OK) put(x, y + 0.5, z, '✹ ' + e.turns, 'st3');
    if (e.t === 'cache' && e.st === ST.OK && !A.aim) {
      const p = opPos();
      if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < 1.8 * 1.8) {
        if (Gm.glazed(g, e)) put(x + 1.2, y + 0.9, z, 'GLASS · ' + Gm.GLASS.hold + ' N', 'pred bad');
        else if (e.door === undefined && !e.cab && Gm.covering(g, e) >= 0) {
          const c = Gm.liftChance(g);
          put(
            x,
            y + 1.3,
            z,
            c ? 'PINNED · LIFT ' + c.p + '% · ' + c.f + ' N UNDER ' + c.kg + ' KG' : 'PINNED',
            c && c.p >= 50 ? 'pred good' : 'pred bad',
          );
        } else if (Gm.shut(g, e)) {
          const c = s.kit.tools.crowbar > 0 ? Gm.pryChance(g) : null;
          put(
            x,
            y + 1.1,
            z,
            c ? 'PRY ' + c.p + '% · ' + c.tip + ' N OF ' + c.latch : 'LATCHED · NEEDS A CROWBAR',
            c && c.p >= 50 ? 'pred good' : 'pred bad',
          );
        } else put(x, y + 0.9, z, 'SEARCH', 'pred good');
      }
    }
    if (e.t === 'prisoner' && Gm.alive(e)) put(x, y + 1.3, z, e.st === ST.BOUND ? 'VARGA' : 'VARGA ⇢ LZ', 'pris');
    if (e.t === 'op' && Gm.alive(e) && e === Gm.op(g) && e.hidden < 0 && !A.aim) {
      const nm = unname((e.name || 'Moth').toUpperCase());
      const cw = A.cov && !A.cov.moving ? A.cov.w[A.cov.st] : null;
      put(
        x,
        y + F[e.b * S + O.HY] + 0.45,
        z,
        (e.stance ? nm + ' · ' + Gm.STANCEN[e.stance].toUpperCase() : nm) +
          (cw === null ? '' : ' · ' + COVW[cw + 1] + (A.cov.stopped ? ' · SHOTS STOPPED' : '')),
        'op' + (cw === null ? '' : ' cv' + cw),
      );
    }
  }
  if (A.cov) for (const q of A.cov.shields) put(q[0], q[1], q[2], '', 'cov');
  if (A.chain.length && !RB(s))
    A.chain.forEach((stp, i) =>
      put(
        stp.end[0],
        0.1,
        stp.end[1],
        i +
          1 +
          (stp.dead
            ? ' · DOWN'
            : stp.verb === VERB.MOVE || stp.verb === VERB.DRAG
              ? ''
              : ' · ' + Gm.VERBN[stp.verb].toUpperCase()),
        'pred wp' +
          (!stp.dead && (stp.verb === VERB.MOVE || stp.verb === VERB.DRAG) ? ' wpn' : '') +
          (stp.cov === 2 || stp.dead ? ' bad' : stp.cov === 1 ? ' mid' : ' good'),
      ),
    );
  // speech: new lines from the guards, shown above the speaker for a few seconds
  const now = performance.now();
  if (s.barkN < A.barkSeen) A.barkSeen = 0;
  for (const b of s.barks)
    if (b[0] > A.barkSeen) {
      A.barkSeen = b[0];
      A.bubbles = A.bubbles.filter((q) => q.id !== b[1]);
      A.bubbles.push({ id: b[1], txt: b[2], t: now });
      if (!A.ff && !A.replay) SFX.bark();
    }
  A.bubbles = A.bubbles.filter((q) => now - q.t < 2600 + q.txt.length * 45);
  for (const q of A.bubbles) {
    const e = s.ents[q.id];
    if (!e || !(g.w.I[e.b * NI + IO.FL] & FL.F_ACTIVE)) continue;
    put(dpos(e.b, 0), dpos(e.b, 1) + 2.45, dpos(e.b, 2), q.txt, 'say');
  }
  for (let i = k; i < A.labels.length; i++) A.labels[i].style.display = 'none';
}
