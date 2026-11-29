for (const f of ['core.js', 'walker.js']) require('../../src/' + f);
const Mx = G.mech;
const LEN = +process.argv[2] || 20,
  DB = 1,
  SP = +process.argv[3] || 0.9,
  HD = process.argv[4] === 'nohd';
const mw = Mx.makeWorld(80, 80);
Mx.bindField(mw);
const m = Mx.buildMech(mw, { x: 0, z: 0, yaw: 0, team: 2 });
Mx.bindField(mw);
m.thrustersOn = true;
m.thrustAssist = true;
for (let i = 0; i < 480; i++) Mx.stepWorld(mw, null);
let wi = 1,
  falls = 0,
  last = 0,
  since = 0,
  n = 0,
  hist = [];
const ends = [0, LEN];
for (let step = 0; step < 110000; step++) {
  let along = ends[wi] - m.hull.pos.z;
  if (Math.abs(along) < DB && m.state.mode === 'STAND' && since > 400) {
    wi = 1 - wi;
    along = ends[wi] - m.hull.pos.z;
  }
  let want = along > DB ? SP : along < -DB ? -SP : 0;
  if (want !== last) {
    hist.push([step, last, want]);
    last = want;
    since = 0;
  }
  since++;
  Mx.mechCommand(m, HD ? { travel: want, lateral: 0 } : { travel: want, lateral: 0, heading: 0 });
  Mx.stepWorld(mw, null);
  if (Mx.mechFallen(m)) {
    falls++;
    console.log(
      'fell step',
      step,
      'cmd',
      want,
      'since change',
      since,
      'prev cmds',
      JSON.stringify(hist.slice(-3)),
      'z',
      m.hull.pos.z.toFixed(1),
      'x',
      m.hull.pos.x.toFixed(1),
    );
    Mx.respawnMech(mw, m, m.hull.pos.x, m.hull.pos.z, 0);
    for (let k = 0; k < 480; k++) Mx.stepWorld(mw, null);
    last = 0;
    since = 0;
  }
}
console.log('LEN', LEN, 'SP', SP, HD, 'falls', falls, 'changes', hist.length);
