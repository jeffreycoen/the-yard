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
    if (e.t === 'trap' && e.b === (e.parts ? e.parts[e.parts.length - 1] : e.b) && (e.st === ST.OK || e.sprung)) {
      // his own traps, named over the ground so they can be found again on a small screen
      const p = opPos();
      if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < 16 * 16) put(x, y + 0.55, z, '▲ ' + Gm.TRAP[e.k].n.toUpperCase() + (e.sprung ? ' · SHUT' : ''), 'trapl');
    }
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
