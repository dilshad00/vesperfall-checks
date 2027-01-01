import {strict as assert} from 'node:assert'
import {World} from '../world'
import {remember,between} from '../tween'
// Drawn 100 times a second, everybody glides: the pieces between two pictures are even.
const w=new World();w.p.mount=false;w.s.safe=true;w.warp(0,30);let clock=0,last=null;const jerk={p:[],a:[],raw:[]}
const a=w.folk.find(a=>a.role==='mason')||w.folk[0];for(let i=0;i<60;i++)w.step(1/60)
const to={x:a.x+12,z:a.z};let tick=0
for(let i=0;i<500;i++){clock+=.01;while(clock+1e-5>=1/60){clock-=1/60;remember(w,(w.number+1)%2===0);w.step(1/60,{z:1});tick++}
 const raw=w.p.z,back=between(w,clock*60),now={p:w.p.z,x:w.p.x,folk:w.folk.map(b=>[b.x,b.z])};back();assert.equal(w.p.z,raw)
 if(last&&i>150){jerk.p.push(Math.hypot(now.p-last.p,now.x-last.x));jerk.raw.push(Math.abs(raw-last.raw));now.folk.forEach((q,k)=>{const o=last.folk[k];if(o&&w.folk[k].speed>1)jerk.a.push(Math.hypot(q[0]-o[0],q[1]-o[1]))})}
 last={...now,raw}}
const spread=l=>{const m=l.reduce((a,b)=>a+b,0)/l.length;return Math.sqrt(l.reduce((a,b)=>a+(b-m)**2,0)/l.length)/m}
console.log('unevenness: drawn as stepped',spread(jerk.raw).toFixed(2),'· in between',spread(jerk.p).toFixed(2),'· people',spread(jerk.a).toFixed(2),'('+jerk.a.length+')');assert.ok(spread(jerk.p)<.2&&spread(jerk.p)<spread(jerk.raw)*.4);assert.ok(spread(jerk.a)<.6)
console.log('PASS motion between the steps')
