// Sitting on everything that is made for it, and getting up again: the seat under him, feet on the ground, nothing lost.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {v,hypot,angleDiff,PI} from '../core'
import {bodySubject,figureOf} from '../wayfarer'
import {seatIn,sitOn} from '../sitting'
import {choicesFor} from '../choices'
import {drawWashing,washing,clothAhead} from '../washline'
import {palmsOf} from '../shoving'
import {focusLabel} from '../story'
const only=process.argv[3]||'',fresh=()=>{const w=new World();w.s.safe=true;w.p.mount=false;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(52,24,PI/2,0);w.folk=[];w.beasts=[];return w},run=(w,n,i={},f)=>{for(let k=0;k<n;k++){w.halt=0;w.folk=w.folk.filter(a=>a.keep);w.beasts=[];w.step(1/60,i);f?.(k)}}
if(!only||only==='seats'){
 const part=process.argv[4];for(const kind of ['stool','barstool','oakstool','chair','oakchair','armchair','oakbench','hay','seat','stall','pew','form:2.4','table:0.45,1.6,0.46,11829830'].filter((q,i)=>part==null||i%3===+part)){
  const w=fresh(),y=w.land.floor(53.3,24),b=w.spawnThing(kind,v(53.3,y+w.specFor(kind).size[1]/2+.01,24));run(w,30);assert.ok(seatIn(b),kind+' is no seat');const list=choicesFor(w,{type:'thing',obj:b,pos:b.c.clone(),len:1.2},true).map(q=>q.label);assert.equal(list[0],'Sit down')
  w.focus=w.target();assert.equal(w.focus?.obj,b,kind+' is not found from beside it');assert.equal(focusLabel(w)[1],'Sit')
  w.p.armed=true;w.hook.choose=()=>assert.fail('a tap should sit, not ask');w.use();assert.ok(w.p.seated,kind+': the button does not sit');assert.equal(focusLabel(w)[1],'Stand up');let jump=0,last=w.p.eye.clone();run(w,90,{},()=>{jump=Math.max(jump,last.distanceTo(w.p.eye));last=w.p.eye.clone()});const q=seatIn(b),s=bodySubject(w),hip=figureOf(w).bones[0].elements,over=hypot(hip[12]-b.c.x,hip[14]-b.c.z),high=hip[13]-(b.c.y-b.spec.size[1]/2)-q.high
  console.log(kind.padEnd(9),s.action,'hips',over.toFixed(2),'m from the middle,',high.toFixed(2),'m above the seat, eye',(w.p.eye.y-y).toFixed(2),'largest move in a picture',jump.toFixed(3),'seat moved',hypot(b.c.x-53.3,b.c.z-24).toFixed(2))
  assert.equal(s.action,'rest');assert.ok(!w.glow,'the seat is still outlined');assert.ok(over<(q.long?1.3:.16),'beside the seat');assert.ok(high>.02&&high<.2,'in or over the seat');assert.ok(jump<.09,'he jumps');assert.ok(hypot(b.c.x-53.3,b.c.z-24)<.05,'the seat moves')
  run(w,60,{z:1});assert.ok(!w.p.seated,'he does not get up');assert.ok(w.p.armed,'the sword is lost');run(w,20,{});assert.ok(w.p.y>y-.3&&w.p.y<y+.6)
 }
 // What gives way under him lets him stand; somebody else's seat is not taken.
 const w=fresh(),y=w.land.floor(53.3,24),b=w.spawnThing('stool',v(53.3,y+.24,24));run(w,20);sitOn(w,b);run(w,80);w.loose.remove(b);b.gone=true;run(w,60);assert.ok(!w.p.seated,'he sits on nothing');const c=w.spawnThing('stool',v(w.p.x+1,y+.24,w.p.z)),a=w.s.actors.find(a=>a.id==='jonas');Object.assign(a,{x:c.c.x,y,z:c.c.z,seat:2,action:'sit',keep:true});w.folk=[a];assert.equal(sitOn(w,c),false)
 console.log('PASS sits on 13 kinds of seats and gets up')
}
if(!only||only==='washing'){
 const w=fresh(),l=washing(w).list[0],r={cam:{position:v(l.x+4,l.y+1.6,l.z)},frame:0,visible:()=>true,map:0,draw(m){this.n=(this.n||0)+1;if(m.v)for(let i=0;i<m.v.length;i+=97)assert.ok(Number.isFinite(m.v[i]))}}
 const nx=l.dz,nz=-l.dx,q=l.pieces[1],X=l.x+l.dx*q.c,Z=l.z+l.dz*q.c;w.warp(X-nx*2.2,Z-nz*2.2,Math.atan2(nx,nz),0);w.p.armed=false
 const show=()=>{r.frame++;drawWashing(w,r)};run(w,60,{},show);const low=p=>{const s=p.sheet,k=(s.rows-1)*s.cols+4;return v(s.p[k*3],s.p[k*3+1],s.p[k*3+2])},rest=l.pieces.map(low);let most=l.pieces.map(()=>0),hand=0,ms=0,n=0,inside=0
 run(w,110,{z:1},()=>{const t=performance.now();show();ms+=performance.now()-t;n++;l.pieces.forEach((p,i)=>{most[i]=Math.max(most[i],low(p).distanceTo(rest[i]))});hand=Math.max(hand,...(palmsOf(w)?.k||[0]));const s=q.sheet;for(let k=s.cols;k<s.n;k++){const d=hypot(s.p[k*3]-w.p.x,s.p[k*3+2]-w.p.z),h=s.p[k*3+1]-w.p.y;if(h>.2&&h<1.3&&d<.19)inside++}})
 console.log('went through; hems moved',most.map(x=>x.toFixed(2)).join(' '),'hand',hand.toFixed(2),'points inside him',inside,'cost',(ms/n).toFixed(2),'ms, walked',((w.p.x-X)*nx+(w.p.z-Z)*nz).toFixed(2),'past the line');assert.ok((w.p.x-X)*nx+(w.p.z-Z)*nz>1,'the cloth stops him');assert.ok(most[1]>.3,'the cloth does not give way');assert.ok(Math.max(most[0],most[4])<most[1]*.8,'all move as one');assert.ok(hand>.5,'no hand on it');assert.ok(inside<60)
 run(w,240,{},show);assert.ok(low(q).distanceTo(rest[1])<.35,'it does not hang again');console.log('PASS washing gives way, cloth by cloth, and hangs again')
}
