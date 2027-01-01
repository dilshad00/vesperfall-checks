// Called home, the sword goes through what stands in its way: node testing/sim.mjs testing/plough.js
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {PI,v,hypot} from '../core'
import {isRock} from '../quarry'
import {ruinOf} from '../destroy'
const make=(x,z)=>{const w=new World();w.p.mount=false;w.warp(x,z,PI,0);w.s.safe=true;w.s.law=1;w.s.crimeAt=1e9;w.folk=[];return w}
const go=(w,t,f)=>{for(let k=0;k<t*60;k++){if(w.halt>0){w.halt-=1/60;continue}w.beasts=[];w.folk=[];w.p.hp=100;w.s.weather={kind:'clear',until:1e9,count:0};w.step(1/60);if(f?.())return}}
const lie=(w,x,z)=>{const y=w.land.floor(x,z)+1.2;w.hurled={p:v(x,y,z),v:v(),f:v(0,0,1),th:0,om:0,phase:'lie',born:w.s.time,zone:w.s.zone,struck:new Set(),trail:[],far:9}}
const home=(w,what)=>{w.p.tool=0;w.hit();assert.equal(w.hurled?.phase,'back');let t=0;go(w,6,()=>{t+=1/60;return !w.hurled});assert.ok(!w.hurled,what+': it did not come home');return t}
{const w=make(0,40);const c=w.spawnThing('crate:0.9',v(0,w.land.floor(0,34)+.46,34));go(w,.6);lie(w,0,32.6);w.hurled.p.y=c.c.y;w.p.y+=0;const y=w.hurled.p.y;home(w,'crate');assert.ok(c.gone||hypot(c.c.x,c.c.z-34)>.2,'the crate still stands '+y);console.log('crate',c.gone?'broken':'pushed')}
const around=(w,ok)=>{let best=null;for(let x=w.p.x-45;x<=w.p.x+45;x+=5)for(let z=w.p.z-45;z<=w.p.z+45;z+=5)for(const o of w.space.around(x,z,4))if(ok(o)&&!w.space.around(o.x,o.z,ok(o)&&isRock(o)?1.2:3).some(q=>q!==o)&&(!best||hypot(o.x-w.p.x,o.z-w.p.z)<hypot(best.x-w.p.x,best.z-w.p.z)))best=o;return best}
for(const [name,ok,broken] of [['tree',o=>o.rad&&!o.stone&&!o.felled&&!isRock(o)&&o.rad>.12,(w,o)=>o.felled],['rock',o=>isRock(o)&&o.rad>.4,(w,o)=>w.s.quarried?.[o.id]]]){
 const w=make(0,40);let o=null;for(const [X,Z] of [[-40,24],[-52,24],[0,40],[30,50],[-90,30],[-110,60],[60,90],[-60,90]]){w.warp(X,Z,PI,0);go(w,.1);o=around(w,ok);if(o)break}
 if(!o){console.log(name,'none that stands alone');continue}const id=o.id;w.warp(o.x,o.z+4,PI,0);go(w,.1);lie(w,o.x,o.z-(name==='rock'?o.rad+.9:4));w.hurled.p.y=name==='rock'?(o.y??0)+o.h*.45:w.p.y+1.1;console.log(name,id,'y',(o.y??0).toFixed(2),'high',(o.h||0).toFixed(2),'wide',(o.rad||0).toFixed(2),'hand',(w.p.y+1.3).toFixed(2));const t=home(w,name);assert.ok(broken(w,o)||w.events.some(e=>e.type==='ploughed'),name+' '+id+' stands');console.log(name,'gone, home in',t.toFixed(2),'s')}
{const w=make(0,40),h=w.town.rooms.find(o=>o.id==='farm')||w.town.rooms.find(o=>/cottage|farm/.test(o.type)),X=h.mid.x,Z=h.mid.z;w.warp(X,Z+h.hz+3.5,PI,0);go(w,.3);lie(w,X,Z-h.hz-3);w.hurled.p.y=w.p.y+1.3;const t=home(w,'house'),lost=w.s.ruins?.['0'+h.id]?.lost?.length||0;assert.ok(lost>0,'no hole in '+h.id+' '+w.events.slice(-6).map(e=>e.type));console.log('house',h.id,lost,'pieces out, home in',t.toFixed(2),'s')}
console.log('PASS plough');process.exit(0)
