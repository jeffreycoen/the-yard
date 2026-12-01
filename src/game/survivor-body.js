// game.js, part: the survivor's health by part, blood, infection and scratches. The parts are joined in the order src/sources.json lists and share one scope.
// THE SURVIVOR'S BODY, AND THE ZOMBIE TAKING HOLD OF HIM (version 56). His health is kept by part (head, torso, each arm, each leg, 0 to 100) with
// the blood in him (OPB.L litres) and what each wound bleeds. A bite starts the infection, which turns him after OPB.sick seconds unless medicine is in him first.
// The zombie grips with its real hands: a hand that touches him holds the point it touched with a spring that pulls both bodies equally, up to the grip its
// arm has left; pulled harder than that, the hold slips. Its head must touch him to bite. Numbers are mine, not measured, except where marked:
// 5 litres of blood in a grown man and death past about 40 percent lost (the ATLS haemorrhage classes); a hand grips with 450 N, near a grown man's measured hand grip of about 45 kg (version 70; it was 250 N, too weak for a downed one to haul itself to him); the rest ( 0.6 litre a minute from a
// bite, 4 minutes to turn) are guesses.
const OPB = {
  L: 5.0,
  dieL: 3.0,
  gripN: 450,
  k: 3000,
  tearGap: 0.12,
  tire: 1.5,
  reach: 1.5,
  biteCd: 90,
  sick: 240,
  more: 30,
  bBite: 0.01,
  bFrag: 0.003,
};
const OPPN = {
  head: 'head',
  torso: 'chest',
  Larm: 'left arm',
  Rarm: 'right arm',
  Lleg: 'left leg',
  Rleg: 'right leg',
};
function opBody(o) {
  if (!o.ph) {
    o.ph = { head: 100, torso: 100, Larm: 100, Rarm: 100, Lleg: 100, Rleg: 100 };
    o.blood = OPB.L;
    o.wounds = [];
  }
  return o;
}
function opPart(g, o, x, y, z) {
  // which part of him a point on his box is: by height up his body and how far it lies to his side
  const F = g.w.F,
    b = o.b * S,
    cx = F[b + O.PX],
    cy = F[b + O.PY],
    cz = F[b + O.PZ],
    hy = F[b + O.HY],
    hx = F[b + O.HX];
  const qw = F[b + O.QW],
    qx = F[b + O.QX],
    qy = F[b + O.QY],
    qz = F[b + O.QZ],
    fx = 2 * (qx * qz + qw * qy),
    fz = 1 - 2 * (qx * qx + qy * qy),
    lx = (x - cx) * fz - (z - cz) * fx; // his left, in his own frame
  const h = (y - (cy - hy)) / (2 * hy),
    sd = lx > 0 ? 'L' : 'R';
  if (h < 0.47) return sd + 'leg';
  if (h > 0.86) return 'head';
  if (Math.abs(lx) > 0.62 * hx) return sd + 'arm';
  return 'torso';
}
function opWound(g, o, part, dmg, bleed, cause) {
  opBody(o);
  const s = g.s;
  (s.hurt || (s.hurt = [])).push({ k: cause, part: OPPN[part] || part, at: s.steps });
  o.ph[part] = Math.max(0, o.ph[part] - dmg);
  if (bleed > 0) o.wounds.push({ part, bl: bleed, cause });
  if (o.ph.head <= 0 || o.ph.torso <= 0) {
    killEnt(g, o, cause);
    return;
  }
  if (cause === 'ears') return radio(g, 'YOU', 'The blast burst my ears.');
  radio(
    g,
    'YOU',
    (cause === 'blast'
      ? 'The blast crushed my '
      : cause === 'bite'
      ? 'It bit my '
      : cause === 'scratch'
        ? 'It scratched my '
        : cause === 'burn'
          ? 'Burned on my '
          : cause === 'fragment'
            ? 'Fragment in my '
          : cause === 'nail'
            ? 'A nail went up into my '
          : cause === 'jaw'
            ? 'The jaws shut on my '
          : cause === 'fall'
            ? 'I came down on my '
          : cause === 'crush'
            ? 'Pinned. It crushed my '
          : cause === 'belt'
            ? 'The belt caught me across the '
          : 'Hit in the ') +
      OPPN[part] +
      '.' +
      (bleed > 0 ? ' Bleeding.' : ''),
  );
}
function opBodyStep(g) {
  // each step: blood runs out of open wounds; the infection runs on its clock
  if (g.s.hurt && g.s.hurt.length > 20) g.s.hurt.splice(0, g.s.hurt.length - 20);
  const o = op(g);
  if (!o || !o.ph || !alive(o)) return;
  let bl = 0;
  for (const w of o.wounds) bl += w.bl;
  if (bl > 0) {
    o.blood -= bl * DT;
    if (o.blood <= OPB.dieL) {
      killEnt(g, o, 'blood loss');
      return;
    }
  }
  o.hp = Math.min(o.hp, Math.max(1, Math.ceil((3 * (o.blood - OPB.dieL)) / (OPB.L - OPB.dieL)))); // the hearts show the blood he has left
  if (o.sickT != null) {
    o.sickT -= DT;
    o.sick = Math.max(0, Math.ceil(o.sickT));
    if (o.sickT <= 0) {
      o.sickT = null;
      o.sick = -1;
      killEnt(g, o, 'turned');
    }
  }
}
// already infected, each further bite takes OPB.more seconds off what is left and each infected scratch OPS.more (both my guesses); one dose of medicine still clears it
function opInfect(g, o, T, how, more) {
  T = T || OPB.sick;
  more = more == null ? OPB.more : more;
  const s = g.s,
    hu = s.hurt || (s.hurt = []);
  if (o.sickT != null) {
    const was = o.sickT,
      now = Math.max(1, Math.min(was - more, T));
    o.sickT = now;
    o.sick = Math.ceil(now);
    hu.push({ k: 'faster', dt: Math.round(was - now), at: s.steps });
    radio(g, 'CAMP', 'The infection is spreading faster now.');
    return;
  }
  o.sickT = T;
  o.sick = Math.ceil(T);
  hu.push({ k: 'infected', T, at: s.steps });
  radio(
    g,
    'CAMP',
    (how || 'You were bitten.') + ' The infection turns you in ' + Math.round(T / 60) + ' minutes. Medicine stops it.',
  );
}
// SCRATCHES (version 59): a hand dragged along him as he pulls against its grip, or torn off him, rakes him with its nails. Bare skin always takes it; cloth
// stops it some of the time (OPS.through, by part: his head and neck are bare, his coat covers chest and arms, trousers his legs). Through the skin a scratch
// bleeds a little, and infects by chance (OPS.inf), on a slower clock than a bite. Every number here is my guess, to tune.
const OPS = {
  more: 10,
  slide: 0.06,
  cd: 45,
  inf: 0.25,
  sick: 480,
  bl: 0.0015,
  dmg: 3,
  through: { head: 1, torso: 0.15, Larm: 0.4, Rarm: 0.4, Lleg: 0.25, Rleg: 0.25 },
};
function opScratch(g, o, part, sd, m) {
  const s = g.s;
  if (s.steps - (m['scr' + sd] | 0) < OPS.cd) return;
  m['scr' + sd] = s.steps;
  m.nScr = (m.nScr | 0) + 1;
  if (roll(s) >= (OPS.through[part] == null ? 1 : OPS.through[part])) {
    radio(g, 'YOU', 'Its nails dragged across my ' + OPPN[part] + '. The cloth held.');
    (s.hurt || (s.hurt = [])).push({ k: 'held', part: OPPN[part], at: s.steps });
    return;
  }
  m.nScrSkin = (m.nScrSkin | 0) + 1;
  opWound(g, o, part, OPS.dmg, OPS.bl, 'scratch');
  if (roll(s) < OPS.inf) {
    m.nScrInf = (m.nScrInf | 0) + 1;
    opInfect(g, o, OPS.sick, 'A scratch broke the skin and it is infected.', OPS.more);
  }
}
