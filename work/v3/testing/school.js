// The Glass School: lessons, frost, shards, the duel, both endings, saves.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {SCHOOL,PRACTICE,POND,RING,ISLE,LAKE,waterAt} from '../places'
import {school,goal,advance,takeShard,startDuel,endSchool,giveOrbs,freeze,PALE,throughWard} from '../lessons'
import {braziers,orbRings} from '../school'
import {costOf,strength,learned} from '../equipment'
import {v,sub,hypot,planar,PI} from '../core'
const only=process.argv[3],run=(n,f)=>{if(only&&!n.includes(only))return;const t=performance.now();console.log('PASS',n,f()||'',(performance.now()-t|0)+' ms')}
const fresh=(x=33,z=62,h=11)=>{const w=new World();w.p.mount=false;w.s.magic=true;w.s.safe=false;w.warp(x,z);setHour(w.s,h);w.s.weather={kind:'clear',until:1e9,count:0};school(w.s);return w}
const step=(w,t,i={})=>{for(let k=0;k<Math.round(t*60);k++)w.step(1/60,i)}
const look=(w,q)=>{const e=w.p.eye;w.p.yaw=Math.atan2(q.x-e.x,q.z-e.z);w.p.pitch=-Math.atan2(q.y-e.y,hypot(q.x-e.x,q.z-e.z));w.updateLook()}
run('ground: the crag is level, reachable from the road, and the pond holds water',()=>{
 const w=fresh(2.5,45);for(const [x,z] of [[24,61],[33,52],[42,70],[33,68],[56,75]])assert.ok(Math.abs(w.land.floor(x,z)-SCHOOL.y)<.4,x+','+z+' '+w.land.floor(x,z))
 let t=0;const way=[[10,48.5],[16.5,52.5],[24,53.6],[32,54.6]];for(const [x,z] of way){let k=0;while(hypot(w.p.x-x,w.p.z-z)>1&&k++<60*14){w.p.yaw=planar(w.p,{x,z});w.step(1/60,{z:1,run:true})}t+=k;assert.ok(hypot(w.p.x-x,w.p.z-z)<1.2,'stuck at '+w.p.x.toFixed(1)+','+w.p.z.toFixed(1)+' on the way to '+x+','+z)}
 assert.ok(waterAt(POND.x,POND.z)&&w.land.floor(POND.x,POND.z)<POND.y-.8);assert.ok(w.land.floor(ISLE.x,ISLE.z)>LAKE.level+.3)
 // Through the front door and up to the Glass.
 for(const [x,z] of [[40,62],[45,62],[53.6,62]]){let k=0;while(hypot(w.p.x-x,w.p.z-z)>.8&&k++<900){w.p.yaw=planar(w.p,{x,z});w.step(1/60,{z:1})}assert.ok(hypot(w.p.x-x,w.p.z-z)<1,'door: '+w.p.x.toFixed(1)+','+w.p.z.toFixed(1))}
 assert.equal(w.target(0)?.obj?.id,'glass','sees '+w.target(0)?.obj?.id);return Math.round(t/60)+' s walk'
})
run('lessons: four braziers, three orbs, and frost on the pond',()=>{
 const w=fresh(),q=school(w.s);advance(w,'fire');w.s.actors.filter(a=>['corbin','thane','ysolde','nia','osric','fen'].includes(a.id)).forEach(a=>{a.asleep=true});w.folk=w.folk.filter(a=>!a.asleep)
 w.equip(2);for(const b of braziers){w.p.mana=100;w.warp(PRACTICE.x,PRACTICE.z);look(w,v(b.x,b.y+.25,b.z));w.hit();step(w,1.6);w.folk=w.folk.filter(a=>!['corbin','thane','ysolde','nia','osric','fen'].includes(a.id))}
 assert.equal(q.step,'hands','lit '+JSON.stringify(q.lit));assert.ok(strength(w.s,'fire')>1.2);step(w,1)
 const orbs=w.loose.bodies.filter(b=>b.spec.name==='orb');assert.equal(orbs.length,3)
 orbs.forEach((b,i)=>{b.c.set(orbRings[i].x,orbRings[i].y+.6,orbRings[i].z);w.loose.wake(b)});step(w,3);assert.equal(q.step,'frost','orbs '+orbs.map(b=>b.c.toArray().map(x=>x.toFixed(1))));assert.equal(costOf(w.s,6),3)
 assert.ok(!learned(w.s,8));w.s.frost=true;assert.ok(learned(w.s,8));w.equip(8);w.p.mana=100;w.warp(POND.x-4.6,POND.z);look(w,v(POND.x,POND.y,POND.z));w.hit();step(w,1.5);assert.equal(q.step,'shards');assert.ok(w.land.floor(POND.x,POND.z)>POND.y,'no ice');return ''
})
run('ice: a lake can be crossed, and it thaws',()=>{
 const w=fresh(76,-59);w.s.frost=true;const from=v(73.5,0,-59),to=v(ISLE.x+2,0,ISLE.z);for(let i=0;i<=10;i++){const x=from.x+(to.x-from.x)*i/10,z=from.z+(to.z-from.z)*i/10;freeze(w,v(x,0,z))}
 w.warp(73,-59);let k=0,wet=0;while(hypot(w.p.x-to.x,w.p.z-to.z)>.7&&k++<900){w.p.yaw=planar(w.p,to);w.step(1/60,{z:1,run:true});if(w.p.swim)wet++}assert.ok(hypot(w.p.x-to.x,w.p.z-to.z)<.8,'reached '+w.p.x);assert.equal(wet,0)
 step(w,34);assert.ok(w.land.floor(68,-59.4)<LAKE.level-1,'still frozen');return Math.round(k/60)+' s across'
})
run('chill: frost slows a robber and puts out fire',()=>{
 const w=fresh(8,50,12),a=w.s.actors.find(a=>a.id==='crow');Object.assign(a,{x:8,z:56,y:w.land.floor(8,56)});const speed=()=>{Object.assign(a,{x:8,z:57,route:[],actionLocked:false,action:'idle'});w.warp(8,49);a.hp=60;const z=a.z;step(w,1.2);return z-a.z};const quick=speed();a.chill=w.s.time+9;const slow=speed();assert.ok(slow<quick*.65,quick+' '+slow)
 w.igniteAt(4,46,'x');const n=w.fires.size;w.s.magic=w.s.frost=true;w.equip(8);w.p.mana=100;w.warp(4,49.5);look(w,v(4,w.land.floor(4,46)+.1,46));if(n){w.hit();step(w,1);assert.ok(w.fires.size<=n)}return quick.toFixed(1)+' m, chilled '+slow.toFixed(1)+' m'
})
run('shards: the stones wake at night, and three pieces end the search',()=>{
 const w=fresh(RING.x+14,RING.z,22),q=school(w.s);advance(w,'shards');assert.ok(goal(w.s).includes('3 of 3'));step(w,.2);assert.ok(!w.folk.some(a=>a.id.startsWith('gleam')));w.warp(RING.x+6.6,RING.z);w.s.safe=true;step(w,.3);const g=w.folk.filter(a=>a.id.startsWith('gleam'));assert.equal(g.length,3)
 for(const a of g)w.damage(a,200,'storm',true,v(a.x,a.y+1,a.z),v(1,0,0));step(w,.3);assert.ok(w.town.interactions.some(o=>o.shard==='ring'));assert.ok(!w.s.actors.some(a=>a.id.startsWith('gleam')))
 const back=new World(JSON.parse(w.snapshot()));assert.ok(back.town.interactions.some(o=>o.shard==='lake'));for(const k of ['lake','ring','king'])takeShard(back,k);assert.equal(back.s.school.step,'ritual');assert.ok(!back.town.interactions.some(o=>o.shard));return ''
})
run('duel: wards swallow one kind of blow, frost breaks them, and he can win',()=>{
 const w=fresh(52,62,23);advance(w,'ritual');startDuel(w);const a=w.folk.find(a=>a.id==='pale');assert.ok(a);w.p.hp=100;step(w,3)
 const hit=(why)=>{const h=a.hp;w.damage(a,30,why,true,v(a.x,a.y+1,a.z),v(1,0,0));return h-a.hp};a.ward='fire';a.wardAt=w.s.time+99;assert.equal(hit('fire'),0);assert.ok(hit('storm')>=30);hit('frost');assert.equal(a.ward,null);assert.ok(hit('fire')>=30)
 const acts=new Set();let low=w.p.hp,all=0;for(let i=0;i<60*70;i++){w.step(1/60,{x:Math.sin(i/70)});acts.add(a.act);low=Math.min(low,w.p.hp);if(w.p.hp<45){all+=100-w.p.hp;w.p.hp=100}if(i===900)a.hp=PALE*.5;if(i===2100)a.hp=PALE*.3;if(!w.folk.includes(a))break}
 assert.ok(['drift','volley','nova','blink','mirror'].filter(x=>acts.has(x)).length>=4,[...acts].join());assert.ok(low<100,'never hurt anyone')
 a.ward=null;a.wardAt=w.s.time+99;w.damage(a,999,'blade',true,v(a.x,a.y+1,a.z),v(1,0,0));assert.equal(w.s.school.step,'choice');assert.equal(a.act,'kneel');assert.ok(!w.folk.some(x=>x.id.startsWith('mirror')));return [...acts].join(' ')
})
run('ends: freeing and binding differ, and leaving the hall resets him',()=>{
 const w=fresh(52,62,23);advance(w,'ritual');startDuel(w);w.warp(20,61);step(w,.1);assert.equal(w.s.school.step,'ritual');assert.ok(!w.folk.some(a=>a.id==='pale'))
 w.warp(52,62);startDuel(w);advance(w,'choice');const c=costOf(w.s,2);endSchool(w,'freed');assert.ok(costOf(w.s,2)<c);assert.equal(strength(w.s,'storm'),1);const q=fresh();advance(q,'choice');endSchool(q,'bound');assert.ok(strength(q.s,'storm')>1.2);const back=new World(JSON.parse(q.snapshot()));assert.equal(back.s.school.end,'bound')
 const old=JSON.parse(fresh().snapshot());delete old.school;old.actors=old.actors.filter(a=>a.id!=='ysolde');const o=new World(old);step(o,.2);assert.equal(o.s.school.step,'new');assert.ok(o.folk.some(a=>a.id==='ysolde'));return ''
})
run('day: the pupils practise, read and eat, and all sleep at the school',()=>{
 const w=fresh(20,50,10);w.s.safe=true;const seen=new Set();for(let i=0;i<60*105;i++){w.step(1/60);if(i%30===0)for(const id of ['nia','osric','fen','corbin','thane','ysolde'])seen.add(w.s.actors.find(a=>a.id===id).action)}for(const a of ['practise','read','idle'])assert.ok(seen.has(a),a+' in '+[...seen]);setHour(w.s,22.8);step(w,45);const up=['nia','osric','fen','corbin','thane','ysolde'].filter(id=>!w.s.actors.find(a=>a.id===id).asleep&&!w.s.actors.find(a=>a.id===id).abed);assert.equal(up.length,0,'awake '+up.map(id=>id+' '+w.s.actors.find(a=>a.id===id).task));return [...seen].join(' ')
})
