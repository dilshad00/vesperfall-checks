import {strict as assert} from 'node:assert'
import {World} from '../world'
import {castRaise} from '../raise'
import {stages} from '../flesh'
import {bareRole} from '../body'
import {v,PI} from '../core'
// The dead come back with nothing but rags, and dress and arm themselves again.
const only=process.argv[3]
const setup=(id,hours,x,z)=>{
 const w=new World();w.p.mount=false;w.s.safe=true;w.s.magic=true;w.s.clock=8;w.s.day=20;w.wild=false;w.warp(x,z+3.6,PI,0)
 const a=w.s.actors.find(a=>a.id===id);Object.assign(a,{x,z,y:w.land.floor(x,z),route:[],asleep:false,abed:null});w.folk=[a]
 w.damage(a,400,'timber',false,v(x,a.y+1.2,z),v(.3,0,-.4));for(let i=0;i<150;i++){w.halt=0;w.step(1/60)}
 a.fall.died=20*24+8-hours;const p=a.fall.points[0],e=w.p.eye;w.p.yaw=Math.atan2(p[0]-e.x,p[2]-e.z);w.p.pitch=Math.atan2(e.y-p[1]-.1,Math.hypot(p[0]-e.x,p[2]-e.z));w.updateLook();w.s.raise=2;w.p.tool=11;w.p.mana=100;castRaise(w);return {w,a}
}
const run=(w,s,done)=>{for(let i=0;i<s*60;i++){w.halt=0;w.step(1/60);if(done?.())return i/60}return null}
if(!only||only==='waves'){
 for(const rot of [.3,.7,1.05]){let old=null;for(let u=0;u<=1.001;u+=.02){const q=stages(u,rot);if(old)for(const k in q)assert.ok(k==='open'?q[k]<=old[k]+1e-9:q[k]>=old[k]-1e-9,k+' runs backwards');old=q}
  const at=(k,x)=>{for(let u=0;u<=1;u+=.005)if(stages(u,rot)[k]>=x)return u};assert.ok(at('beat',.5)<at('belly',.5)&&at('belly',.5)<at('flesh',.6)&&at('flesh',.6)<at('skin',.6)&&at('skin',.6)<at('hair',.6),'organs, flesh, skin, hair')}
 console.log('PASS organs before flesh before skin before hair')
}
if(!only||only==='rags'){
 const {w,a}=setup('wat',300,56,.6);assert.ok(a.hp>0);assert.equal(a.garb,'rags');assert.ok(bareRole(a).endsWith('~rags'));assert.ok(a.lost&&a.dirt===1)
 assert.ok(a.risen-w.s.time>9,'an old body takes its time: '+(a.risen-w.s.time));run(w,a.risen-w.s.time+.2);assert.ok(!(a.risen>w.s.time))
 const washed=run(w,150,()=>a.dirt<.2);assert.ok(washed!=null,'never washed: '+a.needs?.step+' '+a.task);const plain=run(w,150,()=>a.garb==='plain');assert.ok(plain!=null,'never dressed: '+a.needs?.step+' '+a.task)
 const made=run(w,90,()=>!a.lost);assert.ok(made!=null,'no tools');console.log('PASS rags: washed after',washed.toFixed(0),'s, plain clothes after',(washed+plain).toFixed(0),'s, tools',(washed+plain+made).toFixed(0),'s ·',a.memory.slice(0,2).join(' | '))
 const s=JSON.parse(JSON.stringify(w.s));assert.equal(s.actors.find(q=>q.id==='wat').garb,'plain')
 run(w,.2);w.s.day+=2;assert.ok(run(w,160,()=>!a.garb)!=null,'own clothes: '+a.needs?.step+' '+a.task);console.log('PASS looks like himself again after two days')
}
if(!only||only==='arms'){
 const {w,a}=setup('tomas',2,0,-31);assert.ok(!a.garb,'the freshly dead keep their clothes');assert.ok(a.disarmed&&a.shieldless&&a.dirt>.5);run(w,a.risen-w.s.time+.2)
 assert.ok(run(w,300,()=>!a.disarmed)!=null,'no sword: '+a.needs?.step+' '+a.task);console.log('PASS a soldier wakes unarmed and gets a sword again')
}
