// The small sun: node testing/sim.mjs testing/sunfall.js <cast|land|people|cost>
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {PI,hypot,v} from '../core'
import {sunfall} from '../sunfall'
import {learned,SUN} from '../equipment'
const part=process.argv[3],make=(x=57,z=56)=>{const w=new World();w.p.mount=false;w.s.safe=true;w.s.magic=true;w.s.crimeAt=1e9;setHour(w.s,10);w.warp(x,z,PI,.03);w.folk=[];return w}
const go=(w,t,i={},f)=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.s.weather={kind:'clear',until:1e9,count:0};w.step(1/60,i);f?.(k)}}
if(part==='cast'){
 const w=make();w.s.magic=false;assert.ok(!learned(w.s,SUN));w.s.magic=true;w.equip(SUN);assert.equal(w.p.tool,SUN);w.p.mana=100;go(w,.3);w.pressed=true;go(w,2.7,{cast:true},()=>w.folk=[]);assert.ok(w.cast?.charge>=1);const m=w.p.mana;go(w,.1,{});const b=w.bolts.find(b=>b.sun);assert.ok(b,'thrown');assert.ok(m-w.p.mana>40,'costs focus');let y=0;go(w,3.2,{},()=>{w.folk=[];y=Math.max(y,...w.bolts.map(b=>b.p.y),0)});assert.equal(w.suns.length,1);const q=w.suns[0],d=hypot(q.x-w.p.x,q.z-w.p.z);assert.ok(d>12,'far enough away '+d);assert.ok(w.p.hp>0);console.log('PASS cast: lands',d.toFixed(0),'m away')
}
if(part==='land'){
 const w=make(),g=w.land.floor(57,20),f0=w.land.floor(57,20),n0=w.loose.bodies.length;sunfall(w,v(57,g+.3,20),1);go(w,1);assert.ok(w.land.floor(57,20)<f0-.4,'a crater '+(w.land.floor(57,20)-f0));let burnt=0;assert.ok(w.loose.bodies.length>=n0+9,'stones');go(w,18,{},()=>burnt=Math.max(burnt,w.fires.size));assert.ok(burnt>=10,'the ground burns '+burnt);assert.equal(w.suns.length,0);const l=w.loose.bodies.filter(b=>b.kind.startsWith('fieldstone:'));assert.ok(l.length>=8&&l.filter(b=>b.sleep).length>=l.length-2,'stones come to rest');const far=l.map(b=>hypot(b.c.x-57,b.c.z-20));assert.ok(Math.max(...far)>6&&Math.max(...far)<60,'they rain down round about '+Math.max(...far));console.log('PASS land: crater, fire, stones up to',Math.max(...far).toFixed(0),'m')
}
if(part==='people'){
 const w=make(),a=w.s.actors.find(a=>a.id==='una'),b=w.s.actors.find(a=>a.id==='orr'),P=(a,x,z)=>Object.assign(a,{x,z,y:w.land.floor(x,z),hp:100,abed:null,asleep:false,zone:0});P(a,50,20);P(b,68,20);const F=[a,b];w.warp(84,20,-PI/2);w.folk=F;sunfall(w,v(46,w.land.floor(46,20)+.3,20),1);let fell=0;for(let i=0;i<90;i++){w.halt=0;w.beasts=[];w.folk=F;w.step(1/60,{});if(b.tumble||b.gust)fell=1}
 assert.ok(a.hp<=0&&a.fall,'nobody near survives');assert.ok(b.hp===100&&fell,'22 m away one is thrown over '+b.hp+' at '+b.x.toFixed(1)+','+b.z.toFixed(1)+' '+b.task+' '+JSON.stringify({f:!!b.fall,s:w.shocks?.map(s=>[s.at,s.W,s.k])}));console.log('PASS people')
}
if(part==='cost'){
 const w=make(0,40);go(w,2);const T=[];sunfall(w,v(0,w.land.floor(0,10)+.3,10),1);for(let k=0;k<600;k++){const t=performance.now();w.halt=0;w.beasts=[];w.folk=[];w.step(1/60,{});T.push(performance.now()-t)}const S=[...T].sort((a,b)=>a-b);assert.ok(w.loose.bodies.every(b=>Number.isFinite(b.c.x+b.c.y+b.vx)));console.log('PASS cost: in the middle of Bellwick, median step',S[300].toFixed(1),'ms, 95 %',S[570].toFixed(1),'most',S[599].toFixed(0),'things',w.loose.bodies.length)
}
process.exit(0)
