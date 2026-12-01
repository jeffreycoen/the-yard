// node tools/slab-drop.cjs <seed> [who: dead|him] [height 1.2]: the free wall's slab, its mortar cut, laid flat in the air over one of the dead (or him) and let fall
require('../src/join.cjs').load(['core.js','walker.js','body.js','lib.js','game.js','cam.js','tests.js']);
const Gm=G.game,C=G.core,S=C.S,O=C.O;
const seed=+process.argv[2]||7, who=process.argv[3]||'dead', hgt=+process.argv[4]||1.2;
const g=Gm.newGame(seed,{yard:1}),s=g.s,w=g.w,F=w.F,o=Gm.op(g);
Gm.cmd(g,['l',2]);Gm.runToRest(g);
const W=s.walls.find(q=>q.slab>=0&&!q.tied);
const zs=Gm.zEnts(g).filter(z=>Math.hypot(F[z.b*S]-W.x,F[z.b*S+2]-W.z)<3);
for(const z of Gm.zEnts(g)) if(zs.indexOf(z)<0) z.st=5;
const step=n=>{for(let i=0;i<n;i++){Gm.cmd(g,['w',1]);Gm.runToRest(g);}};
let tx,tz,z0=null;
if(who==='him'){ // put him beside the wall, lying? standing: the slab drops on him
 tx=W.x+(-W.az)*-2.5; tz=W.z+W.ax*-2.5; w.setPos(o.b,tx,F[o.b*S+1],tz); w.setVel(o.b,0,0,0); step(5); tx=F[o.b*S]; tz=F[o.b*S+2];
} else { z0=zs[+process.env.Z||0]; const m=Gm.zOf(g,z0); tx=m.hull.pos.x*0.25; tz=m.hull.pos.z*0.25; }
for(const j of W.base) w.cutJoint(j);
const q0=[F[W.slab*S+O.QW],F[W.slab*S+O.QX],F[W.slab*S+O.QY],F[W.slab*S+O.QZ]],c=Math.SQRT1_2,r=[c,c,0,0];
const mul=(a,b)=>[a[0]*b[0]-a[1]*b[1]-a[2]*b[2]-a[3]*b[3],a[0]*b[1]+a[1]*b[0]+a[2]*b[3]-a[3]*b[2],a[0]*b[2]-a[1]*b[3]+a[2]*b[0]+a[3]*b[1],a[0]*b[3]+a[1]*b[2]-a[2]*b[1]+a[3]*b[0]];
const q=mul(q0,r);
const off=+(process.env.OFF||0); // shift along the wall's run, to land it on the legs only
w.setPose(W.slab,tx+W.ax*off,hgt,tz+W.az*off,q[0],q[1],q[2],q[3]);w.setVel(W.slab,0,0,0);w.wake(W.slab);
for(let k=0;k<8;k++){step(30);
 const zz=zs.map(z=>{const cr=Gm.zCr(Gm.zOf(g,z));return `${z===z0?'*':''}st${z.st} ${z.cause||''} dmg${Math.round(cr.dmgJ||0)} pin${z.pinJ|0} brain${cr.brain?1:0}`;}).join(' | ');
 console.log((k+1)/2+' s','slab y',F[W.slab*S+1].toFixed(2),'kg',W.kg,'|',zz,'| him',o.st,JSON.stringify(o.ph||{}));}
console.log(s.radio.slice(-4).map(r=>r.who+': '+r.txt).join('\n'));
for(const z of zs){const cr=Gm.zCr(Gm.zOf(g,z));const ws=(cr.wounds||[]).slice().sort((a,b)=>b.lost-a.lost).slice(0,6);console.log('wounds',z.id,ws.map(q=>q.wid+':'+q.part+':'+q.lost+(q.E!=null?'/'+q.E:'')).join(' '),'n',(cr.wounds||[]).length);}
