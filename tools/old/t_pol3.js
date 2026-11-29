for (const f of ['core.js', 'walker.js']) require('../../src/' + f);
const Mx = G.mech,
  fm = G.core.fm;
const LEN = +process.argv[2] || 12,
  mode = process.argv[3] || 'stand',
  SP = +process.argv[4] || 0.9;
const mw = Mx.makeWorld(80, 80);
Mx.bindField(mw);
const m = Mx.buildMech(mw, { x: 0, z: 0, yaw: 0, team: 2 });
Mx.bindField(mw);
for (let i = 0; i < 480; i++) Mx.stepWorld(mw, null);
let wi = 1,
  falls = 0,
  phase = 'walk',
  t0 = 0,
  turns = [],
  yaw = 0,
  legs = 0;
const ends = [0, LEN];
const wrap = (a) => {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
};
for (let step = 0; step < 150000; step++) {
  const st = m.state;
  const along = (ends[wi] - m.hull.pos.z) * (yaw === 0 ? 1 : -1);
  if (phase === 'walk') {
    Mx.mechCommand(m, { travel: along > 1 ? SP : 0, lateral: 0, heading: yaw });
    if (along <= 1 && st.mode === 'STAND') {
      phase = 'turn';
      t0 = step;
      yaw = yaw === 0 ? Math.PI : 0;
      wi = 1 - wi;
      if (mode === 'af') Mx.mechAboutFace(mw, m);
    }
  } else {
    if (mode === 'stand') Mx.mechCommand(m, { travel: 0, lateral: 0, heading: yaw });
    else if (!st.aboutFace) Mx.mechCommand(m, { travel: 0, lateral: 0, heading: yaw });
    if (Math.abs(wrap(yaw - st.heading)) < 0.1 && st.mode === 'STAND' && !st.aboutFace) {
      turns.push(step - t0);
      phase = 'walk';
      legs++;
    }
  }
  Mx.stepWorld(mw, null);
  if (Mx.mechFallen(m)) {
    falls++;
    console.log(mode, 'fell step', step, 'phase', phase, 'since', step - t0, 'hd', st.heading.toFixed(2));
    Mx.respawnMech(mw, m, m.hull.pos.x, m.hull.pos.z, yaw);
    for (let k = 0; k < 480; k++) Mx.stepWorld(mw, null);
  }
}
console.log(mode, 'LEN', LEN, 'SP', SP, 'falls', falls, 'legs', legs, 'turn steps', turns.join(','));
