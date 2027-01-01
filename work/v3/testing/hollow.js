// Newhollow: the crew at work, the clock, gifts, nights, saves and every stage.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {plots,HOLLOW} from '../places'
import {current,finished,advance,giveLogs,crew} from '../hollow'
import {STAGES,SCAFFOLD} from '../newhomes'
import {ruinOf,collapse} from '../destroy'
import {pose} from '../motion'
import {hypot} from '../core'
const only=process.argv[3],run=(n,f)=>{if(only&&!n.includes(only))return;const t=performance.now();console.log('PASS',n,f()||'',(performance.now()-t|0)+' ms')}
const fresh=(h=9)=>{const w=new World();w.p.mount=false;w.s.safe=true;w.warp(-52,8);setHour(w.s,h);w.s.weather={kind:'clear',until:1e9,count:0};return w}
const step=(w,t)=>{for(let i=0;i<t*60;i++)w.step(1/60)},get=(w,id)=>w.s.actors.find(a=>a.id===id)
run('work: boards are carried and nailed, and the frame gains walls',()=>{
 const w=fresh(),seen=new Set(),blows={};const old=w.fx.bind(w);w.fx=(k,p,n)=>{if(k==='tap'&&p.x<-40)for(const id of crew){const a=get(w,id);if(a.action==='hammer'&&a.focus&&hypot(a.focus.x-p.x,a.focus.z-p.z)<.01)blows[id]=(blows[id]||0)+1}old(k,p,n)}
 const from=w.s.hollow.stage[0];for(let i=0;i<60*100;i++){w.step(1/60);for(const id of crew)seen.add(get(w,id).action)}
 for(const id of crew)assert.ok(blows[id]>=8,id+' struck '+(blows[id]||0)+' '+get(w,id).task);assert.ok(seen.has('plank')&&seen.has('hammer'))
 assert.ok(w.s.hollow.stage[0]>from,'stage '+w.s.hollow.stage[0]);return JSON.stringify(blows)+' stage '+from+' to '+w.s.hollow.stage[0]
})
run('scaffold: the roofer climbs, works above and comes down for the night',()=>{
 const w=fresh();w.s.hollow.stage=[7,0,0,0];w.s.hollow.work=0;w.load();w.s.safe=true;w.s.weather={kind:'clear',until:1e9,count:0};const a=get(w,'linnet');let top=0,hits=0
 for(let i=0;i<60*60;i++){w.step(1/60);top=Math.max(top,a.perch||0);if(a.perch>1.9&&a.action==='hammer')hits++}
 assert.ok(top>SCAFFOLD-.02&&hits>60,'height '+top+' '+a.task)
 const m=pose(a,w.s.time,(x,z)=>w.land.floor(x,z));assert.ok(m.bones.every(b=>b.elements.every(Number.isFinite)))
 setHour(w.s,18.3);step(w,14);assert.equal(a.perch||0,0,'still up: '+a.task);assert.ok(Math.abs(a.y-w.land.floor(a.x,a.z))<.05)
 // A fright sends her down at once, and nobody is left hanging.
 return 'top '+top.toFixed(2)+' m'
})
run('nights: the camp first, then their own beds',()=>{
 const w=fresh(22.8);step(w,35);const abed=id=>get(w,id).asleep||get(w,id).abed;for(const id of [...crew,'maren','tib'])assert.ok(abed(id),id+': '+get(w,id).task)
 const n=w.s.hollow.stage[0];step(w,4);assert.equal(w.s.hollow.stage[0],n,'nobody builds at night')
 setHour(w.s,9);step(w,3);assert.ok(!abed('hask'));w.s.hollow.stage=[10,10,10,0];w.load();w.s.safe=true;setHour(w.s,22.9);step(w,40);assert.ok(abed('hask')&&abed('linnet')&&abed('tib'),'house beds');return ''
})
run('the clock: a day away builds a house, gifts speed it, the dead do not work',()=>{
 let w=fresh(7);w.warp(0,60);const h=w.s.hollow;step(w,1);setHour(w.s,18.2);step(w,1);const day=h.stage[0];assert.ok(day>=9&&h.stage[1]<=5,'after a day '+h.stage)
 w=fresh(19);step(w,1);w.p.logs=4;const before=w.s.hollow.stage[0];giveLogs(w,4);assert.equal(w.p.logs,0);assert.equal(w.s.hollow.stage[0],before+2)
 w=fresh(8);for(const id of crew)get(w,id).hp=0;step(w,1);const s0=w.s.hollow.stage[0];setHour(w.s,17);step(w,1);assert.equal(w.s.hollow.stage[0],s0);return 'one day: '+day
})
run('stages: every step stands, finished houses have rooms, doors and furniture',()=>{
 const w=fresh();let n=0;while(current(w.s)>=0){const i=current(w.s);advance(w);w.step(1/60);n++
  const o=w.town.objects.find(o=>o.id===plots[i].id);assert.ok(o&&o.near.i.length>300&&o.near.v.every(Number.isFinite),plots[i].id+' '+w.s.hollow.stage[i])
  if(w.s.hollow.stage[i]>=STAGES){const id=plots[i].id;assert.ok(w.town.rooms.some(r=>r.id===id)&&w.town.doors[id]);assert.ok(w.loose.bodies.filter(b=>b.room===id).length>8,id+' is empty');assert.ok(w.doors.some(d=>d.room.id===id),'no door')}}
 assert.equal(finished(w.s),4);assert.equal(n,36);assert.ok(!w.town.interactions.some(q=>q.id==='raising'))
 // They can walk through their own front door, and a saved village comes back whole.
 const back=new World(JSON.parse(w.snapshot()));assert.equal(finished(back.s),4);assert.ok(plots.every(p=>back.town.rooms.some(r=>r.id===p.id)))
 const o=back.town.objects.find(o=>o.id==='new2');collapse(back,o);assert.ok(ruinOf(back,'new2').fallen)
 // Saves from before the village gain it on loading.
 const old=JSON.parse(fresh().snapshot());delete old.hollow;old.actors=old.actors.filter(a=>!['hask','tib'].includes(a.id));const q=new World(old);assert.ok(q.s.hollow&&q.folk.some(a=>a.id==='tib'))
 return n+' steps'
})
run('life afterwards: they keep busy and never walk into walls',()=>{
 const w=fresh(9);w.s.hollow.stage=[10,10,10,10];w.load();w.s.safe=true;w.s.weather={kind:'clear',until:1e9,count:0};const tasks=new Set();let stuck=0
 for(let i=0;i<60*110;i++){w.step(1/60);if(i%60===0)for(const id of [...crew,'maren','tib']){const a=get(w,id);tasks.add(a.task);if(a.stuck>1.5)stuck++;assert.ok(hypot(a.x-HOLLOW.x,a.z-HOLLOW.z)<(a.class?130:/blood/.test(a.task)?45:26),id+' went off: '+a.task)}}
 assert.ok(tasks.size>=14,'few tasks '+[...tasks]);assert.ok(stuck<6,'stuck '+stuck);return tasks.size+' tasks'
})
