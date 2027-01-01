// Several logs on the shoulder, the sledge, and trees that come back: node testing/sim.mjs testing/haul.js [stack|sledge|horse|regrow|uproot|save]
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {gameHours} from '../decay'
import {v,PI,hypot,atan2} from '../core'
import {stackOf,makeSledge,useSledge,loadOf} from '../haul'
import {YEARS,ageOf,heightOf,uproot} from '../regrow'
import {travellerCamera} from '../wayfarer'
import {pose} from '../motion'
const part=process.argv[3]||'',on=k=>!part||part===k,X0=57,Z0=30
const start=()=>{const w=new World();w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;setHour(w.s,10);w.s.weather={kind:'clear',until:1e9,count:0};w.warp(X0,Z0+4,PI,.2);w.p.view=1;w.folk=[];w.beasts=[];return w}
const go=(w,t,i={},f)=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.folk=[];w.p.hp=100;w.step(1/60,i);if(k%15===0){const a=travellerCamera(w,1.7)?.subject;if(a){const q=pose({...a,role:'wayfarer',hp:100},w.s.time,(x,z)=>w.land.floor(x,z));assert.ok(q.bones.every(m=>m.elements.every(Number.isFinite)))}}f?.(k)}}
const look=(w,p)=>{const e=w.p.eye;w.p.yaw=atan2(p.x-e.x,p.z-e.z);w.p.pitch=Math.atan2(e.y-p.y,hypot(p.x-e.x,p.z-e.z));w.updateLook()}
const log=(w,x,z)=>w.timber.spawnLoad(v(x,w.land.floor(x,z)+.2,z),{len:1.95,rad:.15,axis:v(1,0,0)},'player')
if(on('stack')){
 const w=start(),l=[0,1,2,3].map(i=>log(w,X0+(i-1.5)*.5,Z0+2.2-i*.45));go(w,1);w.p.view=0;for(let i=0;i<4;i++){const b=w.timber.bodies.find(b=>b!==w.timber.held);w.warp(b.c.x,b.c.z+1.2,PI,0);w.timber.held?.c.set(w.p.x,w.p.y+1.5,w.p.z);go(w,.1);look(w,b.c);go(w,.05);look(w,b.c);w.use();go(w,1.5)}
 assert.ok(w.timber.held);assert.equal(stackOf(w).length,2,'extra '+stackOf(w).length);assert.equal(w.timber.bodies.length,2,'the fourth must stay on the ground');w.p.view=1;const x=w.p.x,z=w.p.z;go(w,2,{z:1});const way=hypot(w.p.x-x,w.p.z-z);assert.ok(way>2,'cannot walk '+way);w.p.pitch=-.8;w.updateLook();go(w,.1);w.hit();go(w,.4);assert.ok(w.timber.held&&stackOf(w).length===1,'the next does not come');w.ghost=null;w.timber.release(false);go(w,2);assert.equal(stackOf(w).length,0);assert.equal(w.timber.bodies.length,4);void l;console.log('PASS stack: three logs at once,',way.toFixed(1),'m in 2 s, thrown one by one, put down together')
}
if(on('sledge')){
 const w=start();makeSledge(w);const S=w.s.sledge;for(let i=0;i<16;i++){const b=log(w,w.p.x,w.p.z);w.timber.hold(b);w.timber.lift.born-=9;useSledge(w,{sledge:S,end:'load'})}assert.equal(loadOf(S),14);w.timber.held&&w.timber.release(false);useSledge(w,{sledge:S,end:'rope'});assert.ok(w.p.pull);const x=S.x,z=S.z;w.p.yaw=0;let most=0;go(w,6,{z:1},()=>most=Math.max(most,hypot(S.x-w.p.x,S.z-w.p.z)));const d=hypot(S.x-x,S.z-z);assert.ok(d>5,'it did not follow '+d);assert.ok(most<3.6,'too far behind '+most);assert.ok(Math.abs(Math.atan2(Math.sin(S.yaw),Math.cos(S.yaw)))<.5,'askew '+S.yaw);w.use();assert.ok(!w.p.pull);const s=hypot(S.x,S.z);go(w,1,{z:1});assert.equal(hypot(S.x,S.z),s);useSledge(w,{sledge:S,end:'load'});assert.ok(w.timber.held&&loadOf(S)===13);console.log('PASS sledge: 14 logs,',d.toFixed(1),'m in 6 s, let go, one taken off')
}
if(on('horse')){const w=start();w.wilds.collect=()=>{};w.wilds.boulders=[];w.wilds.revision++;w.space.rebuild();w.warp(X0,Z0+4,0,0);makeSledge(w);const S=w.s.sledge;S.logs=Array.from({length:12},()=>({len:1.95,rad:.15}));w.p.mount=true;useSledge(w,{sledge:S,end:'rope'});assert.ok(w.p.pull);const x=S.x,z=S.z;w.p.yaw=0;w.p.horseYaw=0;go(w,5,{z:1});const d=hypot(S.x-x,S.z-z);assert.ok(d>12,'the horse is slow '+d);console.log('PASS horse: draws it',d.toFixed(0),'m in 5 s')}
if(on('regrow')){
 const w=start(),tree=[...w.wilds.trees.values()].filter(o=>!o.felled&&hypot(o.x-w.p.x,o.z-w.p.z)>6).sort((a,b)=>hypot(a.x-w.p.x,a.z-w.p.z)-hypot(b.x-w.p.x,b.z-w.p.z))[0],twin=[...w.wilds.trees.values()].filter(o=>o!==tree&&!o.felled&&hypot(o.x-w.p.x,o.z-w.p.z)>8)[0];for(const o of [tree,twin])w.timber.fall(o,w.p,v(1,0,0),o.p);go(w,3);assert.ok(tree.felled&&w.s.regrow[tree.id]!=null);
 const jump=h=>{let n=w.s.clock+h;while(n>=24){n-=24;w.s.day=(w.s.day||0)+1}w.s.clock=n};jump(YEARS/2);go(w,2);const a=ageOf(w.s,tree.id),k=heightOf(a);assert.ok(tree.felled&&k>.2&&k<.8,'half grown '+k);for(let i=0;i<9&&w.s.stumps[twin.id]!=='out';i++)uproot(w,twin,1);assert.equal(w.s.stumps[twin.id],'out');assert.ok(!w.wilds.trees.has(twin.id));jump(YEARS/2+1);go(w,2);const now=w.wilds.trees.get(tree.id);assert.ok(now&&!now.felled&&!w.s.stumps[tree.id],'not back');jump(YEARS*2);go(w,2);assert.ok(!w.wilds.trees.has(twin.id),'grew without a stump');console.log('PASS regrow: half grown after',YEARS/2,'hours at',(k*100).toFixed(0),'% of its height, whole after',YEARS,'; without its stump never')
}
if(on('uproot')){const w=start(),o=[...w.wilds.trees.values()].filter(o=>!o.felled&&hypot(o.x-w.p.x,o.z-w.p.z)>6)[0];w.timber.fall(o,w.p,v(1,0,0),o.p);go(w,4);w.timber.bodies=[];const near=[[0,1.2],[1.2,0],[0,-1.2],[-1.2,0]].find(([x,z])=>w.space.free(o.x+x,o.z+z,.3));assert.ok(near);w.warp(o.x+near[0],o.z+near[1],0,0);w.p.view=0;w.p.tool=1;w.p.armed=true;go(w,.2);const c=v(o.x,o.y+.35*o.size,o.z);look(w,c);go(w,.05);look(w,c);assert.equal(w.target()?.type,'stump','sees '+w.target()?.type);for(let i=0;i<12&&w.s.stumps[o.id]!=='out';i++){look(w,c);w.hit();go(w,1)}assert.equal(w.s.stumps[o.id],'out');console.log('PASS uproot: with the axe, by looking and striking')}
if(on('save')){const w=start();makeSledge(w);w.s.sledge.logs.push({len:1.95,rad:.15});const b=log(w,w.p.x,w.p.z);w.timber.hold(b);stackOf(w).push({len:1.9,rad:.15});w.s.regrow={x:gameHours(w.s)};const x=new World(JSON.parse(w.snapshot()));assert.equal(x.s.sledge.logs.length,1);assert.equal(x.p.stack?.length,1);console.log('PASS save')}
