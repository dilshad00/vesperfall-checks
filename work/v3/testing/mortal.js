// The dead: found only when seen, then carried home, mourned and buried.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {sees,YARDS} from '../mortal'
import {near} from '../kin'
import {plot,finish,spot} from '../graveyard'
import {pose} from '../motion'
import {v,dist,hypot} from '../core'
const only=process.argv[3],run=(n,f)=>{if(only&&!n.includes(only))return;const t=performance.now();console.log('PASS',n,f()||'',(performance.now()-t|0)+' ms')}
const fresh=(h=10)=>{const w=new World();w.s.graves=w.s.graves.filter(g=>!g.early);w.p.mount=false;w.s.safe=true;w.warp(0,30);setHour(w.s,h);w.s.weather={kind:'clear',until:1e9,count:0};return w}
const get=(w,id)=>w.s.actors.find(a=>a.id===id),step=(w,t)=>{for(let i=0;i<t*60;i++)w.step(1/60)}
const put=(w,a,x,z,yaw=0)=>Object.assign(a,{x,z,yaw,y:w.land.floor(x,z),route:[],action:'idle',actionLocked:false,seat:-1,home:a.home})
const kill=(w,a)=>w.damage(a,300,'timber',false,v(a.x,a.y+1.2,a.z),v(0,0,1))
const follow=(w,id,limit)=>{const seen=[],crowd=new Set(),acts=new Set();let t=0;for(;t<limit*60;t++){w.step(1/60);const q=w.s.burials?.find(q=>q.id===id);if(q){if(seen[seen.length-1]!==q.phase)seen.push(q.phase);for(const b of w.folk)if(b.duty===id){acts.add(b.action);if(['speak','fill'].includes(q.phase)&&hypot(b.x-YARDS[q.yard].x,b.z-YARDS[q.yard].z)<8)crowd.add(b.id);if(t%30===0)assert.ok(pose(b,w.s.time,(x,z)=>w.land.floor(x,z)).bones.every(m=>m.elements.every(Number.isFinite)))}}if(w.s.graves?.some(g=>g.id===id))break}return {seen,crowd,acts,t:t/60}}
run('found: a neighbour sees the body, fetches help, and the village comes to the funeral',()=>{
 const w=fresh(),a=get(w,'maud'),b=get(w,'wat');put(w,a,56,9);put(w,b,56,4.5,0);kill(w,a);step(w,6)
 assert.ok(b.knows?.includes('maud')||w.folk.some(x=>x.knows?.includes('maud')),'nobody saw her')
 const r=follow(w,'maud',900);assert.ok(w.s.graves.some(g=>g.id==='maud'),'stuck at '+r.seen+' '+w.folk.filter(x=>x.duty).map(x=>x.name+': '+x.task))
 for(const p of ['check','wrap','carry','clear','dig','gather','speak','fill'])assert.ok(r.seen.includes(p),p+' missing: '+r.seen);assert.ok(r.crowd.size>=3,'only '+[...r.crowd]);assert.ok(r.crowd.has('wat'),'her husband was not there')
 for(const x of ['kneel','bear','mourn','delve'])assert.ok(r.acts.has(x),x+' never seen')
 const g=w.s.graves[0];assert.equal(g.yard,'farm');assert.ok(!w.folk.includes(a)&&w.town.interactions.some(q=>q.id==='grave'));assert.ok(b.memory.some(m=>m.includes('buried Maud')));assert.ok(!w.folk.some(x=>x.duty))
 const back=new World(JSON.parse(w.snapshot()));assert.ok(!back.folk.some(x=>x.id==='maud')&&back.s.graves.length===1&&back.town.interactions.some(q=>q.id==='grave'))
 return r.crowd.size+' mourners in '+Math.round(r.t)+' s'
})
run('unseen: a body in the wood stays there until somebody walks past it',()=>{
 const w=fresh(),a=get(w,'bram');put(w,a,-64,-44);step(w,.1);kill(w,a);step(w,150);assert.ok(!w.s.burials.length&&!w.s.actors.some(b=>b.knows?.includes('bram')),'someone knew without seeing')
 // Behind a wall or behind the back does not count either.
 const c=get(w,'corvin'),p=a.fall.points[0],y=w.land.floor(p[0]+5,p[2]);put(w,c,p[0]+5,p[2],Math.PI/2);assert.ok(!sees(w,c,a),'seen behind the back');c.yaw=-Math.PI/2;let ok=false;for(let k=0;k<8&&!ok;k++){const u=k*Math.PI/4;put(w,c,p[0]+3.4*Math.sin(u),p[2]+3.4*Math.cos(u),u+Math.PI);ok=sees(w,c,a)}assert.ok(ok,'not seen face to face')
 assert.ok(!c.knows);put(w,c,p[0]-7,p[2]+.8,Math.PI/2);step(w,9);assert.ok(c.knows?.includes('bram'),'walked past without noticing: '+c.x.toFixed(1));assert.ok(w.s.burials.some(q=>q.id==='bram'));return ''
})
run('night: they wait for daylight, and a long sleep does not stop them',()=>{
 const w=fresh(20.9),a=get(w,'hob'),b=get(w,'jory');put(w,a,150,6);put(w,b,150,2.5,0);kill(w,a);const r=follow(w,'hob',400);assert.ok(!w.s.graves.length&&r.seen.includes('wait'),'phases '+r.seen)
 setHour(w.s,8);step(w,2);assert.ok(w.s.graves.some(g=>g.id==='hob'),'not buried by morning');return r.seen.join(' ')
})
run('alone: one person manages without help, and an interruption is survived',()=>{
 const w=fresh();for(const q of w.s.actors)if(!['garrick','una'].includes(q.id)&&q.zone===0&&q.role!=='wolf'){q.asleep=true;q.knocked=0}w.folk=w.folk.filter(q=>!q.asleep);const keep=w.folk.slice(),a=get(w,'una'),b=get(w,'garrick')
 put(w,a,-50,-6);put(w,b,-50,-2.5,Math.PI);kill(w,a);const hold=()=>{w.folk=w.folk.filter(q=>keep.includes(q))};let t=0,seen=new Set();for(;t<60*900&&!w.s.graves?.length;t++){w.step(1/60);hold();const q=w.s.burials?.[0];if(q)seen.add(q.phase);if(q?.phase==='carry'&&!seen.has('scare')&&t%600===0){seen.add('scare');b.scared=w.s.time+3}}
 assert.ok(w.s.graves.length===1,'phases '+[...seen]+' '+b.task+' '+b.x.toFixed(1)+','+b.z.toFixed(1));return Math.round(t/60)+' s'
})
run('second: a full field is followed by a larger one far away, and old graves move',()=>{
 const w=fresh(),a=plot(w,'bell'),f=w.s.fields[a.yard];finish(w,f);for(let i=0;i<f.cols*f.rows;i++)w.s.graves.push({yard:a.yard,slot:i,id:'x'+i,name:'X',day:1,flowers:0,kin:[]})
 const b=plot(w,'bell'),g=w.s.fields[b.yard];assert.notEqual(a.yard,b.yard);assert.ok(g.cols*g.rows>f.cols*f.rows*2,'not larger');assert.ok(hypot(g.x-13,g.z-11)>90,'not far');finish(w,g)
 for(const q of [f,g]){let worst=0;for(let x=-q.hx;x<=q.hx;x+=.7)for(let z=-q.hz;z<=q.hz;z+=.7)if(!w.s.graves.some(s=>s.yard===q.key))worst=Math.max(worst,Math.abs(w.land.ground(q.x+x,q.z+z)-q.y));assert.ok(worst<.05,'not level: '+worst);assert.ok(![...w.wilds.trees.values()].some(o=>Math.abs(o.x-q.x)<q.hx&&Math.abs(o.z-q.z)<q.hz),'a tree is left')}
 const old=JSON.parse(fresh().snapshot());old.fields=undefined;old.graves=[{yard:'bell',slot:3,id:'una',name:'Una',day:1,flowers:0,kin:[]}];const n=new World(old),k=n.s.graves[0];assert.ok(n.s.fields.bell.pad&&k.yard==='bell'&&n.land.dirt.delta(...Object.values(spot('bell',k.slot)))>.1,'no mound over the old grave')
 return Math.round(hypot(f.x-13,f.z-11))+' m and '+Math.round(hypot(g.x-13,g.z-11))+' m out'
})
