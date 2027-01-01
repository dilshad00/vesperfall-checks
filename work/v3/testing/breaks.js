// What an explosion does to the houses round it, with the second core of the phone in play:
// node testing/sim.mjs testing/breaks.js <ball|sun|often|cast>
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {v,xf,PI,hypot} from '../core'
import {rooms} from '../rooms'
import {explode} from '../blast'
import {sunfall,throwSun} from '../sunfall'
import {planned} from '../shards'
import {lend} from './second'
const part=process.argv[3]
const make=(x,z,yaw=0)=>{const w=new World();w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;setHour(w.s,11);w.forgiving=true;w.warp(x,z,yaw);const tick=lend(w);return {w,go(t,f){for(let k=0;k<t*60;k++){w.halt=0;w.p.hp=100;w.s.weather={kind:'clear',until:1e9,count:0};tick();w.step(1/60,{});f?.(k)}}}}
const lost=w=>Object.values(w.s.ruins||{}).reduce((n,q)=>n+q.lost.length,0),houses=w=>Object.entries(w.s.ruins||{}).filter(([,q])=>q.lost.length>2).map(([k,q])=>k.slice(1)+' '+q.lost.length),flying=w=>w.loose.bodies.filter(b=>b.spec.scrap&&!b.sleep&&hypot(b.vx,b.vy,b.vz)>1).length
const wall=(w,id,out=.8)=>{const o=w.town.objects.find(o=>o.id===id),Q=rooms[o.type],p=xf(o.mat,v(Q.w*.5,1.2,Q.d+out));return p}
if(part==='ball')for(const id of ['farm','barn','inn'])for(const heavy of [false,true]){
 // Nobody has prepared this house: it must break within a third of a second all the same.
 const {w,go}=make(0,60),p=wall(w,id);w.warp(p.x+9,p.z+9,PI);w.heavy=heavy;go(.1);explode(w,p,1.3);let most=0;go(.34,()=>{w.heavy=heavy;most=Math.max(most,flying(w))});const a=lost(w);go(1.5,()=>{most=Math.max(most,flying(w))});assert.ok(a>=6,id+' lost only '+a);assert.ok(most>=8,id+' only '+most+' pieces fly');console.log('PASS ball',id,heavy?'slow phone':'','cells after .34 s',a,'then',lost(w),'flying',most)}
if(part==='sun'){const {w,go}=make(4,30,PI);go(4);const x=2,z=2;sunfall(w,v(x,w.land.floor(x,z)+.4,z),1);let most=0;go(.4,()=>most=Math.max(most,flying(w)));const a=lost(w);go(3,()=>most=Math.max(most,flying(w)));console.log('houses',houses(w).join(', '));assert.ok(a>=20&&most>=30,'lost '+a+' flying '+most);assert.ok(houses(w).length>=1);console.log('PASS sun: cells after .4 s',a,'after 3.4 s',lost(w),'flying',most)}
if(part==='often'){const {w,go}=make(4,30,PI);go(3);const ids=w.town.objects.filter(o=>o.key&&rooms[o.type]&&hypot(o.mid.x-w.p.x,o.mid.z-w.p.z)<70).slice(0,6).map(o=>o.id);for(const id of ids){const before=lost(w);let most=0;explode(w,wall(w,id),1.3);go(3,()=>most=Math.max(most,flying(w)));console.log(id,'cells',lost(w)-before,'flying',most,'lying',w.loose.bodies.filter(b=>b.spec.scrap).length);assert.ok(lost(w)-before>=6&&most>=8,id+' after many blasts: '+(lost(w)-before)+' cells, '+most+' fly')}console.log('PASS often',ids.length,'blasts')}
if(part==='cast'){const {w,go}=make(0,60);const o=w.town.objects.find(o=>o.id==='farm'),p=wall(w,'farm');w.warp(p.x,p.z+24,PI);w.p.yaw=Math.atan2(o.mid.x-w.p.x,o.mid.z-w.p.z);w.p.pitch=0;w.p.mana=100;w.updateLook();go(.2);throwSun(w,1);let hit=0,ready=null;go(4,()=>{if(!hit&&w.suns?.length){hit=w.s.time;ready=planned('farm')}});assert.ok(hit,'it lands');console.log('PASS cast: landed, farm prepared before:',ready,'houses',houses(w).join(', '))}
if(part==='rain'){
 // Blast brings the dust and the stones of Sunfall, but no cloud, and stones do not pile up for ever.
 const {w,go}=make(14,52,PI);w.silent=false;let X=0,Z=0;for(let i=0;i<400&&!X;i++){const a=9+i*.37%14,b=42+i*.61%12;if(!w.space.around(a,b,2).length&&w.land.deck(a,b)==null){X=Math.round(a);Z=Math.round(b)}}assert.ok(X,'open ground');w.warp(X+11,Z+4,PI);go(.3);const y=w.land.floor(X,Z),n0=w.loose.bodies.length;explode(w,v(X,y+.3,Z),1.3);let high=0;go(1.2,()=>{for(const b of w.flung||[])high=Math.max(high,b.c.y-y)});assert.equal(w.flung.length,11);assert.ok(high>4,'stones fly '+high);assert.ok(w.surges?.[0]?.S>.95,'dust '+w.surges?.[0]?.S);assert.ok(!w.suns?.length,'no great cloud');assert.ok(w.land.floor(X,Z)<y-.12,'crater '+(w.land.floor(X,Z)-y));void n0
 for(let i=0;i<11;i++){explode(w,v(X+i%4*3,y+.3,Z-3*(i>>2)),1.3);go(2.2)}go(3);explode(w,v(X,y,Z),.62);go(.5);assert.ok(w.flung.length<=125,'too many stones '+w.flung.length);console.log('PASS rain: stones up to',high.toFixed(1),'m, after 13 blasts',w.flung.length,'lie about')}
if(part==='plans'){
 // What it costs to have every house taken apart beforehand.
 const {plan}=await import('../shards'),{w}=make(0,30),keys=[...new Set(w.town.objects.filter(o=>o.key).map(o=>o.key))];let bytes=0,most=0;const t0=performance.now();for(const k of keys){const a=performance.now(),P=plan(k);most=Math.max(most,performance.now()-a);for(const c of P.cells.values())for(const q of Object.values(c.parts))bytes+=q.v.byteLength+q.i.byteLength}console.log('PASS plans:',keys.length,'houses,',((performance.now()-t0)/1000).toFixed(1),'s in all, the longest',most.toFixed(0),'ms,',(bytes/1e6).toFixed(0),'MB')}
process.exit(0)
