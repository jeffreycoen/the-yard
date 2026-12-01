// node tools/wall-crush.cjs <seed> [speed 3] [wall index] : the jeep pushes a wall over onto the dead standing behind it; prints what it did to them
require('../src/join.cjs').load(['core.js','walker.js','body.js','lib.js','game.js','cam.js','tests.js']);
const Gm=G.game,C=G.core,S=C.S;
const seed=+process.argv[2]||7, vmax=+process.argv[3]||3;
let g=Gm.newGame(seed,{yard:1});
const near=(g,W)=>Gm.zEnts(g).filter(z=>Math.hypot(g.w.F[z.b*S]-W.x,g.w.F[z.b*S+2]-W.z)<3);
let wi=process.argv[4]!=null?+process.argv[4]:g.s.walls.findIndex(W=>W.slab>=0&&!W.tied&&near(g,W).length);
if(wi<0||!g.s.walls[wi]){console.log('seed',seed,'no free wall with dead behind');process.exit(0);}
let W=g.s.walls[wi];
const zs0=near(g,W), F0=g.w.F;
let side=0;for(const z of zs0) side+=Math.sign((F0[z.b*S]-W.x)*-W.az+(F0[z.b*S+2]-W.z)*W.ax);
side=Math.sign(side)||1; // the dead's side; the jeep comes from the other
const nx=-W.az*side,nz=W.ax*side, jx=W.x-nx*5.5, jz=W.z-nz*5.5;
G._jeepAt=[jx,jz,Math.atan2(nx,nz)];
g=Gm.newGame(seed,{yard:1});
const s=g.s,w=g.w,F=w.F,e=Gm.jeepOf(g),o=Gm.op(g),hb=e.b*S; W=s.walls[wi];
e.fuel=5;
Gm.cmd(g,['l',2]);Gm.runToRest(g);
const zs=near(g,W);for(const z of Gm.zEnts(g)) if(zs.indexOf(z)<0) z.st=5;console.log('dead from the face, m',zs.map(z=>(((F[z.b*S]-W.x)*nx+(F[z.b*S+2]-W.z)*nz)).toFixed(2)).join(' '));
{const r=hb+39;w.setPos(o.b,F[hb]+F[r]*1.3-F[r+2]*0.4,0.86,F[hb+2]+F[r+6]*1.3-F[r+8]*0.4);}
if(o.gun) w.setPos(o.gun.b,F[hb]+1.3,1.2,F[hb+2]-0.1);
Gm.cmd(g,['w',1]);Gm.runToRest(g);Gm.cmd(g,['J']);Gm.runToRest(g);
Gm.JEEP.vmax=vmax;
const ST={};

for(let i=0;i<60*(+process.env.SECS||10);i++){
  const px=F[hb],pz=F[hb+2],dn=(px-W.x)*-nx+(pz-W.z)*-nz, tx=W.x-nx*(dn-3), tz=W.z-nz*(dn-3), ddx=tx-px,ddz=tz-pz,dl=Math.hypot(ddx,ddz)||1;
  Gm.cmd(g,['w',1,Math.round(ddx/dl*100),Math.round(ddz/dl*100)]);Gm.runToRest(g);
}
const tell=zs.map(z=>{const m=Gm.zOf(g,z),cr=Gm.zCr(m),wb=(cr.wounds||[]).filter(q=>q.wid==='wbrick');
 return {alive:Gm.alive?Gm.alive(z):z.st!==5,st:z.st,cause:z.cause,dmgJ:Math.round(cr.dmgJ||0),brain:!!cr.brain,skull:!!cr.skull,blows:wb.length,top:wb.length?Math.max(...wb.map(q=>q.lost)):0,sum:Math.round(wb.reduce((a,q)=>a+q.lost,0)),parts:[...new Set(wb.map(q=>q.part))].join('/'),y:+(m.hull.pos.y/4).toFixed(2),noRise:z.noRise};});
const up=Gm.wallUp(g,W);
console.log(JSON.stringify({seed,wall:wi,kg:W.kg,courses:W.courses,n:W.n,speed:vmax,wallStillUp:up,dead:tell}));
for(const z of zs){const cr=Gm.zCr(Gm.zOf(g,z));const ws=(cr.wounds||[]).slice().sort((a,b)=>b.lost-a.lost).slice(0,6);console.log('wounds',z.id,ws.map(q=>q.wid+':'+q.part+':'+q.lost).join(' '),'n',(cr.wounds||[]).length,'pinJ',z.pinJ|0);}
