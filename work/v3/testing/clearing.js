// A house is blown up: its owner comes first, the rubble goes, then the house stands again. node testing/sim.mjs testing/clearing.js <owner|rubble|strewn>
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {explode} from '../blast'
import {ownersOf} from '../mending'
import {ruinOf} from '../destroy'
import {v,xf,PI,hypot} from '../core'
import {rooms} from '../rooms'
const part=process.argv[3],run=(w,t,f)=>{for(let i=0;i<t*60;i++){w.halt=0;w.beasts=[];w.fires?.clear();w.s.weather={kind:'clear',until:1e9,count:0};w.p.hp=100;if(w.s.clock>16)setHour(w.s,9);w.step(1/60);if(i%30===0&&f?.(i/60))return i/60}return t}
const w=new World();w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;w.s.growAt=1e9;setHour(w.s,8);run(w,1)
const o=w.town.objects.find(o=>o.key&&ownersOf(w.s,o.id).size&&rooms[o.type])||w.town.objects.find(o=>o.id==='wrens');const own=ownersOf(w.s,o.id),Q=rooms[o.type]||{w:3,d:3},p=xf(o.mat,v(Q.w*.5,1.2,Q.d+.8));w.warp(p.x+14,p.z+14,PI);run(w,.5)
if(!own.size){const a=w.folk.filter(a=>a.hp>0&&['settler','farmer','weaver','miller','baker','smith'].includes(a.role))[0];a.house=o.id;own.add(a.id)}
explode(w,p,1.3);run(w,6);const mess=()=>w.loose.bodies.filter(b=>b.spec.scrap).length,m0=mess(),q=ruinOf(w,o.id);assert.ok(q?.lost.length>8&&m0>8,'not broken '+[q?.lost.length,m0])
if(part==='owner'){const t=run(w,150,()=>w.folk.some(a=>a.mend===o.id));assert.ok(t<150,'nobody comes');const first=w.folk.filter(a=>a.mend===o.id).map(a=>a.id);console.log('PASS owner:',o.id,'belongs to',[...own].join(),'first hands',first.join(),'after',t.toFixed(0),'s');const can=w.folk.some(a=>own.has(a.id)&&a.hp>60&&!a.within);if(can)assert.ok(first.some(id=>own.has(id)),'the owner stays away')}
if(part==='rubble'){const lost=q.lost.length;let half=0;const t=run(w,420,s=>{if(!half&&mess()<m0*.4)half=s;return half>0});assert.ok(half,'rubble stays: '+m0+' to '+mess());console.log('PASS rubble',m0,'to',mess(),'pieces after',t.toFixed(0),'s, lost cells',lost,'to',ruinOf(w,o.id)?.lost.length??0)}
if(part==='strewn'){
 // Once the house stands, what still lies about is cleared as well, off the roads too.
 for(const b of w.loose.bodies)if(b.spec.scrap)b.broke-=400;delete w.s.ruins['0'+o.id];w.s.cheats={haste:1};const near=()=>w.loose.bodies.filter(b=>b.spec.scrap&&hypot(b.c.x-o.mid.x,b.c.z-o.mid.z)<(o.radius||4)+14).length,n0=near();const t=run(w,400,()=>near()<n0*.4);assert.ok(near()<n0*.4,'it still lies there: '+n0+' to '+near());console.log('PASS strewn',n0,'to',near(),'after',t.toFixed(0),'s')}
