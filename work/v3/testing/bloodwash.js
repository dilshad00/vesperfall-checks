// Rain takes blood away, and people clean it up: node testing/sim.mjs testing/bloodwash.js <rain|clean|leave>
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {PI,hypot} from '../core'
const part=process.argv[3],w=new World();w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;setHour(w.s,10);const blood=(x,z,r=.3,more={})=>{const s={zone:0,x,z,born:w.s.time-20,r,...more};(w.s.stains??=[]).push(s);return s}
const go=(t,kind,f)=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.p.hp=100;w.s.weather={kind,until:1e9,count:0};w.step(1/60,{});if(f?.(k/60))return k/60}return t}
if(part==='rain'){
 w.warp(0,14,PI,.1);const room=w.town.rooms.find(o=>o.id==='inn'),a=blood(1,20),b=blood(room.mid.x,room.mid.z,.3);w.folk=[];go(20,'clear',()=>{w.folk=[]});assert.ok(!a.wash,'dry weather leaves it');const x=a.x;w.air.rain=1;let half=0;const T=go(160,'storm',()=>{w.folk=[];if(a.wash>.5)half||=1;return !w.s.stains.includes(a)});assert.ok(half&&T>15&&T<150,'time '+T);assert.ok(w.s.stains.includes(b)&&!b.wash,'under a roof it stays');console.log('PASS rain: washed away after',T.toFixed(0),'s, ran',Math.abs(a.x-x).toFixed(2),'m, indoors it stays')
}
if(part==='clean'){
 w.warp(3,17,PI,.1);const l=[blood(0,14,.35),blood(.5,14.3,.12),blood(-.4,14.5,.2)];let who=null,most=0,far=0;const T=go(110,'clear',()=>{const a=w.folk.find(a=>a.action==='mop');if(a){who=a.id;most++;const s=w.s.stains.filter(s=>l.includes(s)).sort((p,q)=>hypot(p.x-a.x,p.z-a.z)-hypot(q.x-a.x,q.z-a.z))[0];if(s)far=Math.max(far,hypot(s.x-a.x,s.z-a.z))}return !w.s.stains.some(s=>l.includes(s))})
 assert.ok(!w.s.stains.some(s=>l.includes(s)),'nobody cleans it: '+JSON.stringify(w.s.chores));assert.ok(who&&most>120&&far<1.4,'too far off '+far);go(4,'clear');assert.ok(!w.folk.some(a=>a.action==='mop'||a.chore?.startsWith('blood')),'goes on for ever');console.log('PASS clean:',who,'was done after',T.toFixed(0),'s,',(most/60).toFixed(1),'s on the knees')
}
if(part==='leave'){
 // Out in the woods nobody comes by, and beside somebody who lies dead nobody scrubs.
 w.warp(3,17,PI,.1);const s=blood(-70,-60),d=blood(0,14);const a=w.s.actors.find(a=>a.id==='jonas');Object.assign(a,{x:.5,z:14,y:w.land.floor(.5,14),zone:0,abed:null});w.folk.includes(a)||w.folk.push(a);w.damage(a,999,'fire',false);let m=0;go(14,'clear',()=>{if(w.folk.some(a=>a.action==='mop')&&a.fall&&!a.wrapped&&hypot(a.x-d.x,a.z-d.z)<2.5)m++});assert.equal(m,0);assert.ok(w.s.stains.includes(s));console.log('PASS leave: the woods keep theirs, and nobody scrubs round the dead')
}
process.exit(0)
