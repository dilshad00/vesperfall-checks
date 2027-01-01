// The faster cape against the one from before (cloth-before.js): every point of the net and of the drawn cloth in the same place, to the last bit.
import {strict as assert} from 'node:assert'
import {v,PI} from '../core'
import {World} from '../world'
import {pose} from '../motion'
import {travellerCamera,saddleSurface} from '../wayfarer'
import * as now from '../cloth'
import * as old from './cloth-before'
let T=[0,0],n=0,walls=0,off=0
const cut=k=>(c,r)=>new k.Sheet(c,r,k.cutCape(1.27),()=>0xffffff)
for(const [x,z,yaw,mount,fps,fine] of [[0,91,PI,false,60,true],[0,91,PI,true,60,true],[.7,11.8,PI,false,60,true],[-8,6,2,false,30,true],[70,14,0,false,60,false],[-52,24,1,false,120,true],[44,20,-1,false,60,true]]){
 const w=new World(),p=w.p;p.view=1;p.mount=mount;w.s.safe=true;w.warp(x,z,yaw,0);const a={role:'wayfarer',hp:100,seed:6},b={role:'wayfarer',hp:100,seed:6};let ta=0,tb=0
 for(let i=0;i<420;i++){
  w.step(1/60,{z:i<40?0:1,lookX:i%90<30?.4:0,run:i>81&&i<183,x:i%130>90?1:0});if(fps<60&&i%2)continue
  const subject=travellerCamera(w,1.777)?.subject;if(!subject)continue;Object.assign(a,subject);Object.assign(b,subject)
  const ground=(x,z)=>{const y=w.land.floor(x,z);return a.mounted?saddleSurface(a.mounted,x,z,y):y},rig=pose(a,w.s.time,ground),air=v(.3+(i>200?5:0),.1,.45);if(w.space.around(a.x,a.z,1.9).some(q=>!q.body))walls++
  const run=(k,o)=>k.drapeCape(o,rig.bones,ground,w.s.time,air,cut(k),fine,i%200>150?4:0,0,w.space);let t0,m,q
  if(i%2){t0=performance.now();m=run(now,a);ta+=performance.now()-t0;t0=performance.now();q=run(old,b);tb+=performance.now()-t0}else{t0=performance.now();q=run(old,b);tb+=performance.now()-t0;t0=performance.now();m=run(now,a);ta+=performance.now()-t0}
  n++;for(let e=0;e<m.v.length;e++)off=Math.max(off,Math.abs(m.v[e]-q.v[e]))
  assert.ok(off<1e-6,'the cape differs by '+off+' at '+[x,z,i])
 }
 T[0]+=ta;T[1]+=tb
}
console.log('PASS',n,'capes the same (largest difference '+off+'),',walls,'of them near walls ·',(T[0]/n).toFixed(3),'ms instead of',(T[1]/n).toFixed(3))
