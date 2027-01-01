import {strict as assert} from 'node:assert'
import {World} from '../world'
import {callBroom,broomCamera,MOUNT} from '../broom'
import {waterAt} from '../places'
import {shore} from '../layout'
import {rooms} from '../rooms'
import {xf,v,PI,dist,abs,rng,hypot} from '../core'
const part=process.argv[3]||''
const make=(x=2,z=30,yaw=PI)=>{const w=new World();w.p.mount=false;w.s.safe=true;w.warp(x,z,yaw,0);w.p.view=1;return w}
const run=(w,t,i={},f)=>{for(let k=0;k<Math.round(t*60);k++){f?.(k/60);w.step(1/60,i)}}
const height=w=>w.p.y-w.land.floor(w.p.x,w.p.z)
const up=(w)=>{callBroom(w);run(w,1.2);assert.ok(w.p.broom)}
if(!part||part==='basic'){
 const w=make();up(w);assert.ok(height(w)>.3&&height(w)<1.2,'hover '+height(w))
 run(w,2.5,{z:1,run:true});const s=w.p.broom.speed;assert.ok(s>18,'race '+s)
 run(w,3);assert.ok(w.p.broom.speed<2.5,'comes to rest '+w.p.broom.speed)
 const y=w.p.y;run(w,2,{up:true});assert.ok(w.p.y>y+6);run(w,1.2,{guard:true});assert.ok(w.p.y<y+9)
 assert.ok(w.dodge({x:1}));run(w,.4);assert.ok(w.p.broom.spin!==0);run(w,.6);assert.equal(w.p.broom.spin,0)
 const t=new World(JSON.parse(w.snapshot()));assert.ok(!t.p.broom&&height(t)<.1,'a save in the air loads on the ground')
 callBroom(w);assert.ok(!w.p.broom);run(w,6);assert.ok(!w.p.air&&height(w)<.05,'lands');run(w,1,{z:1});assert.equal(w.p.broom,null)
 console.log('PASS call, race',s.toFixed(1),'m/s, stop, rise, sink, roll, save in the air, land')
 const c=make();c.changeZone(1);callBroom(c);assert.ok(!c.p.broom);const i=make(),o=i.town.rooms.find(o=>o.id==='inn');i.warp(o.mid.x,o.mid.z);callBroom(i);assert.ok(!i.p.broom);console.log('PASS not underground, not indoors')
 const m=make();m.s.magic=true;m.p.tool=2;m.p.mana=100;up(m);run(m,1,{up:true});m.hit();run(m,.45);assert.ok(m.bolts.length,'spells work in flight');m.p.tool=0;run(m,.6);m.hit();assert.ok(!m.p.swing);console.log('PASS spells from the saddle')
}
if(!part||part==='houses'){
 // Straight at, down onto and slantwise over every house: never inside.
 let n=0;const w=make();callBroom(w);run(w,1)
 for(const o of w.town.rooms){
  const R=rooms[o.type];if(R.custom||R.tall)continue
  const inv=o.mat.clone().invert(),free=()=>{const q=v(w.p.x,w.p.y,w.p.z).applyMatrix4(inv),a=(R.w-.1),d=(R.d-.1),y=w.p.y-o.floor;return !(abs(q.x)<a&&abs(q.z)<d&&y>.9&&y<R.H+(R.U||0)-.6&&!(w.p.y-o.floor<R.H))}
  for(const [x,z,y,pitch] of [[9,.4,2,0],[-9,-.4,R.H+(R.U||0)+1,.1],[.5,-10,9,.55],[-7,7,11,.6]]){
   const e=xf(o.mat,v(x,0,z));w.warp(e.x,e.z);w.p.yaw=Math.atan2(o.mid.x-e.x,o.mid.z-e.z);callBroom(w);run(w,.9);w.p.y=o.floor+y;w.p.pitch=pitch
   run(w,2.2,{z:1,run:true},()=>assert.ok(free(),'inside the roof of '+o.id+' at '+[w.p.x,w.p.y,w.p.z].map(q=>q.toFixed(1))));n++
  }
 }
 console.log('PASS',n,'runs at houses')
}
if(!part||part==='tour'){
 // Four minutes of careless flying: ground, water, borders, and a calm camera.
 const w=make(1,60),r=rng(77);w.wilds.collect=()=>{};w.wilds.boulders=[];w.wilds.revision++;w.space.rebuild();up(w);let low=9,top=0,far=0,jolt=0,turnMax=0,prev=null,pv=null,x=0,p=0,when=0
 run(w,150,{},()=>0);const input={z:1,run:true}
 for(let k=0;k<60*150;k++){
  if(k%80===0){x=r()<.35?0:(r()-.5)*1.7;p=(r()-.45)*1.3}
  w.p.pitch+=(p-w.p.pitch)*.03;w.step(1/60,{...input,x})
  const q=waterAt(w.p.x,w.p.z),g=Math.max(w.land.floor(w.p.x,w.p.z),q?.y??-9),h=w.p.y-g;low=Math.min(low,h);top=Math.max(top,h);far=Math.max(far,abs(w.p.x),abs(w.p.z))
  const c=broomCamera(w,2.1),b=w.p.broom
  if(prev){const vel=v().subVectors(c.eye,prev.eye);if(pv){const j=vel.distanceTo(pv);if(j>jolt){jolt=j;when=k}if(process.env.BROOMTRACE&&j>.3)console.log('jolt',(k/60).toFixed(2),j.toFixed(2),'p',[w.p.x,w.p.y,w.p.z].map(q=>q.toFixed(2)).join(),'eye',c.eye.toArray().map(q=>q.toFixed(2)).join(),'boom',b.boom.toFixed(2),'sill',b.sill.toFixed(2),'ground',g.toFixed(2))}pv=vel;turnMax=Math.max(turnMax,abs(c.roll-prev.roll))}prev=c
 }
 assert.ok(low>.02,'touched the ground '+low);assert.ok(top<92,'ceiling '+top);assert.ok(w.p.x<shore(w.p.z)+150,'out over the sea '+w.p.x);assert.ok(jolt<.75,'camera jolt '+jolt+' at '+when/60);assert.ok(turnMax<.03,'horizon jumps '+turnMax)
 console.log('PASS tour: lowest',low.toFixed(2),'highest',top.toFixed(0),'farthest',far.toFixed(0),'largest camera jolt',jolt.toFixed(3),'m at',(when/60).toFixed(1)+'s')
}
if(!part||part==='smooth'){
 // Between two steps the picture moves evenly, whatever the screen's rhythm.
 const w=make();up(w);run(w,2,{z:1,run:true});let last=null,gaps=[]
 for(let k=0;k<30;k++){w.step(1/60,{z:1,run:true});for(const f of [.25,.5,.75,1]){w.lead=f;const e=broomCamera(w,1.8).subject;if(last)gaps.push(hypot(e.x-last.x,e.z-last.z));last=e}}
 const m=gaps.reduce((a,b)=>a+b)/gaps.length;assert.ok(Math.max(...gaps)<m*1.15&&Math.min(...gaps)>m*.85,'uneven '+Math.min(...gaps)+' '+Math.max(...gaps));console.log('PASS even motion between steps')
 const f=make(-1,-50);f.s.safe=false;f.p.hp=100;up(f);run(f,.9,{up:true});f.p.hp=100;const y=f.p.y;for(let k=0;k<600;k++){f.step(1/60);f.p.y=y+4;f.p.vy=0}assert.equal(f.p.hp,100);console.log('PASS out of reach of teeth')
}
if(!part||part==='eyes'){
 // The rider's own view: changing over and careless flying without a jolt.
 const w=make(1,60),r=rng(41);w.p.broomView=0;up(w);let prev=null,pv=null,jolt=0,when=0,x=0,p=0,tilt=0
 for(let k=0;k<60*45;k++){
  if(k===120)w.p.broomView=w.p.broom.mode=2;if(k===2400)w.p.broomView=w.p.broom.mode=0
  if(k%90===0){x=r()<.35?0:(r()-.5)*1.6;p=(r()-.5)*1.1}if(k===900)w.dodge({x:1})
  w.p.pitch+=(p-w.p.pitch)*.03;w.step(1/60,{z:1,run:k%600<420,x});const c=broomCamera(w,2.1),b=w.p.broom
  assert.ok([...c.eye.toArray(),...c.target.toArray(),c.fov,c.roll].every(Number.isFinite))
  if(k>200&&k<2300){assert.ok(c.subject.broom.hide&&c.subject.broom.eyes>.95,'inside the head');assert.ok(c.eye.distanceTo(w.p.eye)<1.7,'the eye stays with the rider')}
  if(prev){const vel=v().subVectors(c.eye,prev.eye);if(pv){const j=vel.distanceTo(pv);if(j>jolt){jolt=j;when=k}}pv=vel;const e=c.roll-prev.roll;tilt=Math.max(tilt,abs(Math.atan2(Math.sin(e),Math.cos(e))))}prev=c
 }
 assert.ok(jolt<.6,'jolt '+jolt+' at '+when/60);assert.ok(tilt<.25,'tilt '+tilt);callBroom(w);run(w,3);callBroom(w);w.p.broomView=2;callBroom(w);run(w,.2);callBroom(w);assert.equal(w.p.broom.mode,2,'the view is remembered');console.log('PASS first person: largest jolt',jolt.toFixed(3),'m')
}
