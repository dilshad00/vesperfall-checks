// The people keep their ways clear, and green comes back: node testing/sim.mjs testing/upkeep.js [log|raft|hole|litter|green|night]
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {onWay} from '../upkeep'
import {v,hypot,PI} from '../core'
const part=process.argv[3]||'',on=k=>!part||part===k
const open=(x=0,z=4,h=8)=>{const w=new World();w.p.mount=false;w.s.safe=true;w.s.cheats={haste:1};setHour(w.s,h);w.s.weather={kind:'clear',until:1e9,count:0};w.warp(x,z,PI,.02);return w}
const go=(w,most,f)=>{let i=0;for(;i<most*60;i++){w.halt=0;w.beasts=[];w.s.weather.kind='clear';w.step(1/60);if(i%30===0&&f?.())break}return i/60},depth=(w,x,z)=>w.land.base(x,z)-w.land.ground(x,z)
if(on('log')){
 const w=open(),y=w.land.floor(0,14),b=w.timber.spawnLoad(v(0,y+.3,14),{axis:v(1,0,.1).normalize(),len:6.4,rad:.17},'player');const far=w.timber.spawnLoad(v(-19,w.land.floor(-19,24)+.3,24),{axis:v(1,0,0),len:2,rad:.13},'player');assert.ok(!onWay(-19,24,1),'the far log lies on a way');let cut=0,carried=0
 const t=go(w,260,()=>{if(!w.timber.bodies.includes(b))cut=1;if(w.folk.some(a=>a.chore&&a.carry))carried=1;return cut&&!w.timber.bodies.some(b=>b!==far&&onWay(b.c.x,b.c.z,.1))&&!w.folk.some(a=>a.chore)})
 assert.ok(cut&&carried,'cut '+cut+' carried '+carried);assert.ok(!w.timber.bodies.some(b=>b!==far&&hypot(b.c.x,b.c.z-14)<4),'wood still lies there');assert.ok(w.timber.bodies.includes(far),'they took a log that was in nobody’s way');assert.ok(w.stowed>=3,'stored '+w.stowed);console.log('PASS log: road clear after',t.toFixed(0),'s, wood stored')
}
if(on('raft')){
 const w=open();w.s.deluge={stage:0,bags:[],raft:{x:0,z:6,yaw:PI,y:w.land.base(0,6)+.3,built:1,crew:[],riders:[],vx:0,vz:0,trips:1},saved:1};let hands=0,part=0;const t=go(w,300,()=>{hands=Math.max(hands,w.folk.filter(a=>a.chore==='raft').length);part=Math.max(part,w.s.deluge.raft?.apart||0);return !w.s.deluge.raft&&!w.folk.some(a=>a.carry&&a.chore)})
 assert.ok(!w.s.deluge.raft,'the raft still lies there, '+part+' logs off');assert.ok(hands>=1&&part>=3);console.log('PASS raft: gone after',t.toFixed(0),'s by',hands,'people')
}
if(on('hole')){
 const w=open(),dig=(x,z)=>{for(let i=0;i<7;i++)w.land.dirt.scoop(x+.3*Math.sin(i),z+.3*Math.cos(i),.95,.16)};dig(0,14);dig(-19,24);assert.ok(depth(w,0,14)>.5);const deep=depth(w,-19,24);let sacks=0,off=0;let said='';const t=go(w,560,()=>{const c=w.folk.find(a=>a.chore),q=c&&w.s.chores[c.chore],now=c?c.name+' '+c.job?.step+' trip '+q?.gone+'/'+q?.trips+' at '+c.x.toFixed(0)+','+c.z.toFixed(0)+' pit '+q?.pit?.x.toFixed(0)+','+q?.pit?.z.toFixed(0):'nobody '+JSON.stringify(w.s.chores);if(process.env.SAY&&now!==said)console.log(w.s.time.toFixed(0),said=now);for(const a of w.folk)if(a.chore&&a.action==='shoulder'){sacks=1;off=Math.max(off,hypot(a.x,a.z-14))}return depth(w,0,14)<.03&&!w.folk.some(a=>a.chore)})
 assert.ok(depth(w,0,14)<.03,'the hole is still '+depth(w,0,14).toFixed(2)+' m deep');assert.ok(sacks&&off>10,'no earth was carried, farthest '+off);assert.ok(depth(w,-19,24)>deep*.7,'they filled a hole that was in nobody’s way');console.log('PASS hole: level after',t.toFixed(0),'s, earth from',off.toFixed(0),'m away; the one beside the road stays')
}
if(on('litter')){
 const w=open(),l=[];for(const [k,x,z] of [['barrel',.4,9],['stool',-.6,10.4]])l.push(w.spawnThing(k,v(x,w.land.floor(x,z)+.6,z)));const own=w.loose.bodies.find(b=>b.id[0]!=='x'&&!b.room&&!b.spec.scrap&&b.spec.mass<30&&hypot(b.c.x,b.c.z)<18);const home=own.c.clone(),id=own.id;w.loose.unwall(own);own.c.set(.2,w.land.floor(.2,11.6)+.5,11.6);w.loose.place(own);w.loose.wake(own);own.moved=true
 const t=go(w,240,()=>{const b=w.loose.ids.get(id);return b&&b.c.distanceTo(home)<1&&!w.folk.some(a=>a.chore)});const b=w.loose.ids.get(id);assert.ok(b&&b.c.distanceTo(home)<1,'it is not back in its place');assert.ok(l.every(b=>!b.gone),'they took what the traveller had put there');console.log('PASS litter:',own.kind,'back in its place after',t.toFixed(0),'s')
}
if(on('green')){
 const w=open(0,4,8),d=w.land.dirt;w.s.cheats={};for(let i=0;i<5;i++)d.scoop(-19+.3*i,24,.9,.12);let cells=[];for(let x=-20;x<-16;x+=.25)for(let z=23;z<25;z+=.25)if(d.dug(x,z))cells.push([x,z]);const bare=()=>cells.filter(([x,z])=>d.bare(x,z)).length/cells.length;assert.ok(cells.length>20&&bare()>.99);const was=depth(w,-18.5,24),R=[]
 const hours=h=>{let c=w.s.clock+h;while(c>=24){c-=24;w.s.day=(w.s.day||0)+1}w.s.clock=c;for(let i=0;i<900;i++)w.step(1/60);return bare()};for(let k=0;k<6;k++)R.push(hours(10))
 assert.ok(R[0]>.6,'too fast '+R);assert.ok(R[2]<.9&&R[2]>.02,'not in patches '+R);assert.ok(R[5]<.02,'still bare '+R);assert.ok(depth(w,-18.5,24)>was*.8,'the hole has filled itself');const deep=cells.find(c=>depth(w,...c)>.2);const k=new World(JSON.parse(w.snapshot()));assert.ok(!k.land.dirt.bare(...deep)&&k.land.dirt.dug(...deep),'forgotten when saved');d.scoop(-18.5,24,.5,.1);assert.ok(d.bare(-18.5,24),'a new cut is not bare');console.log('PASS green: bare share every ten hours',R.map(x=>x.toFixed(2)).join(' '))
}
if(on('night')){
 const w=open(0,4,22);w.timber.spawnLoad(v(0,w.land.floor(0,14)+.3,14),{axis:v(1,0,0),len:5,rad:.17},'player');go(w,60);assert.ok(!w.folk.some(a=>a.chore),'they work in the dark');w.s.day=(w.s.day||0)+1;setHour(w.s,12);go(w,6);assert.ok(!w.timber.bodies.some(b=>onWay(b.c.x,b.c.z)),'nothing was done while one slept');console.log('PASS night: quiet, and done by the next noon')
}
