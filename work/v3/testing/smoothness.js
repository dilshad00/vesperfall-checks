import {strict as assert} from 'node:assert'
import {animatedPose,pose} from '../motion'
import {tasks} from '../work'
import {v} from '../core'
// No joint may leap when one action follows another, and limbs stay whole.
const acts=['idle','walk','idle','sweep','idle','warm','smith','idle','read','knead','walk','toast','fork','idle','sew','walk','scythe','idle','weed','idle'],place=m=>{const e=m.elements;return v(e[12],e[13],e[14])}
let worst=0,where='',raw=0,gap=0
for(const role of ['mason','cook','guard']){
 const a={id:'x',role,seed:3,x:0,y:0,z:0,yaw:0,hp:100,action:'idle',stride:0,gait:0,speed:0,start:0,duration:1},P=[null,null];let t=5
 for(let n=0;n<acts.length;n++){a.action=acts[n];for(let i=0;i<72;i++){t+=1/60;const go=a.action==='walk'?1:0;a.gait+=(go-a.gait)*.125;a.speed=1.4*a.gait;a.stride+=a.speed/60/1.47;a.z+=a.speed/60
  for(const k of [0,1]){const q=(k?animatedPose(a,t,()=>0):pose({...a},t,()=>0)),now=[5,8,2,1].map(b=>place(q.bones[b]));if(P[k])now.forEach((p,j)=>{const d=p.distanceTo(P[k][j]);if(k){if(d>worst){worst=d;where=role+' '+t.toFixed(2)+' '+acts[n-1]+' > '+acts[n]+' '+i+' joint '+j}}else raw=Math.max(raw,d)});P[k]=now
   if(k)gap=Math.max(gap,Math.abs(place(q.bones[3]).distanceTo(place(q.bones[4]))-.308))}}}
}
console.log('largest leap of a joint in a sixtieth of a second:',(worst*100).toFixed(1),'cm at',where,'· without blending',(raw*100).toFixed(1),'cm · arm stretch',(gap*1000).toFixed(1),'mm')
assert.ok(worst<.2&&worst<raw*.6);assert.ok(gap<.03)
for(const [k,q] of Object.entries(tasks)){const a={role:'mason',seed:1,x:0,y:0,z:0,yaw:0,hp:100,action:k,stride:0,gait:q.walk?1:0,start:0,duration:1};let far=0;for(let i=0;i<60;i++){const p=pose(a,i/60*q.t,()=>0);assert.ok(p.bones.every(m=>m.elements.every(Number.isFinite)),k);far=Math.max(far,...p.errors)}assert.ok(far<.05,k+' reaches '+far.toFixed(3)+' m too far')}
console.log('PASS',Object.keys(tasks).length,'kinds of work, every hand on its tool')
