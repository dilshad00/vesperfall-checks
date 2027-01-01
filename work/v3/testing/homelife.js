import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {own} from '../routine'
import {placesOf,bedFor} from '../homelife'
import {isChild} from '../kin'
import {hypot,abs} from '../core'
const part=process.argv[3]||'',make=(h,day=0)=>{const w=new World();w.p.mount=false;w.s.safe=true;w.warp(0,30);w.s.day=day;setHour(w.s,h);w.s.weather={kind:'clear',until:1e9,count:0};return w},go=(w,t,f)=>{for(let i=0;i<t*60;i++){w.halt=0;w.step(1/60);f?.(i)}}
if(!part||part==='beds'){
 const w=make(12);go(w,.2);const seen=new Map(),lack=[],homes={};for(const a of w.s.actors){const id=own(a);if(!id||a.hp<=0||a.born!=null)continue;(homes[id]??=[]).push(a.id);const o=w.town.rooms.find(o=>o.id===id);if(!o){lack.push(a.id+'@'+id);continue}const b=bedFor(w,a,o,own);if(!b){lack.push(a.id+'@'+id);continue}assert.ok(!seen.has(b.id),a.id+' and '+seen.get(b.id)+' share '+b.id);seen.set(b.id,a.id)}
 console.log(Object.entries(homes).map(([k,l])=>k+': '+l.join(' ')).join(' | '));console.log('without a bed: '+lack.join(' '));assert.ok(lack.every(x=>/new\d/.test(x)),'no bed for '+lack);console.log('PASS '+seen.size+' people, each with a bed')
}
if(!part||part==='night'){
 const w=make(21.2);let was=w.folk.length;go(w,75);const h=w.s.clock,l=w.folk.filter(a=>own(a)&&!['camp'].includes(own(a))),abed=l.filter(a=>a.abed),up=l.filter(a=>!a.abed);console.log('clock',h.toFixed(1),'abed',abed.length,'of',l.length,'gone',w.s.actors.filter(a=>a.asleep).map(a=>a.id).join(' '),'· still up:',up.map(a=>a.id+' '+a.task+' '+a.x.toFixed(0)+','+a.z.toFixed(0)).join(' | '));assert.ok(abed.length>l.length*.75,'most are in bed');for(const a of abed){const o=w.town.rooms.find(o=>o.id===own(a));assert.ok(o&&abs(a.x-o.mid.x)<o.hx&&abs(a.z-o.mid.z)<o.hz,a.id+' sleeps outside')}
 JSON.parse(w.snapshot());const s=new World(JSON.parse(w.snapshot()));go(s,2);assert.ok(s.folk.filter(a=>a.abed).length>=abed.length-2,'still in bed after loading');const a=abed[0];a.knocked=w.s.time+5;go(w,.2);assert.ok(!a.abed,'wakes');setHour(w.s,7.4);go(w,3);assert.ok(!w.folk.some(a=>a.abed),'up in the morning');console.log('PASS nights')
}
if(!part||part==='evening'){
 const w=make(18.6),tasks={},homes=new Set();go(w,95,i=>{if(i%60===0)for(const a of w.folk)if(a.indoors?.seated){(tasks[a.indoors.act]??=new Set()).add(a.id);homes.add(a.indoors.home)}});const out=Object.entries(tasks).map(([k,v])=>k+' '+v.size).join(', ');assert.ok(homes.size>=9,'homes '+[...homes]);for(const k of ['eat','study','rest','talk'])assert.ok(tasks[k]?.size,'nobody does '+k+': '+out);const plays=q=>tasks.play||q.folk.some(a=>a.indoors?.act==='tag'||a.indoors?.act==='play');if(!plays(w)){const w2=make(18.4);let seen=0;go(w2,95,i=>{if(i%60===0&&plays(w2))seen=1});assert.ok(seen,'children play: '+out)};console.log('PASS evenings in '+homes.size+' houses: '+out)
}
if(!part||part==='stairs'){
 const {rooms}=await import('../rooms'),{xf,v}=await import('../core'),{upOf,STAIR,isUp}=await import('../upstairs');for(const id of ['quay']){
 const w=make(10),o=w.town.rooms.find(o=>o.id===id),q=rooms[o.type],p=w.p,at=(x,z)=>xf(o.mat,v(x,0,z)),aim=t=>{p.yaw=Math.atan2(t.x-p.x,t.z-p.z);p.pitch=0;w.updateLook()};const a=at(0,2);w.warp(a.x,a.z);for(const b of [...w.loose.bodies])if(b.room===id&&b.spec.mass<9&&b.c.y<o.floor+2)w.loose.remove(b);w.folk=[]
 const walk=(x,z,t,near=.25)=>{const e=at(x,z);for(let i=0;i<t*60&&hypot(p.x-e.x,p.z-e.z)>near;i++){aim(e);w.step(1/60,{z:.7})}return hypot(p.x-e.x,p.z-e.z)<near+.1}
 assert.ok(walk(-2.3,2.2,4)&&walk(STAIR.x,2.25,4),id+': cannot reach the stair '+p.x+','+p.z);let low=p.y;assert.ok(walk(STAIR.x,-2.2,8),id+': stuck on the stair at '+(p.y-o.floor).toFixed(2)+' z '+xf(o.mat.clone().invert(),v(p.x,p.y,p.z)).z.toFixed(2));const up=p.y-o.floor;assert.ok(Math.abs(up-upOf(q))<.15,'height '+up);assert.ok(walk(.5,0,6),'the upper floor');assert.ok(isUp(w,p)&&p.y-o.floor>3.5,'fell through');walk(3.4,.4,3);const L=xf(o.mat.clone().invert(),v(p.x,p.y,p.z));assert.ok(L.x<q.w,'through the wall');assert.ok(walk(-1.9,-.6,5)&&walk(-2.3,-2.25,5)&&walk(STAIR.x,-2.2,4)&&walk(STAIR.x,2.25,8),'and down');assert.ok(p.y-o.floor<.2,'down at '+(p.y-o.floor));console.log('PASS '+id+': up the stair, round the upper floor and down again')}
 // The big inn: up to the attic, round the bed, down, then into the cellar and out again.
 const w=make(10),o=w.town.rooms.find(o=>o.id==='inn'),q=rooms[o.type],p=w.p,at=(x,z)=>xf(o.mat,v(x,0,z)),h=()=>p.y-o.floor,s=q.stair;const a=at(0,3);w.warp(a.x,a.z);w.folk=[]
 const go2=path=>{for(const [x,z] of path){const e=at(x,z);let i=0;for(;i<600&&hypot(p.x-e.x,p.z-e.z)>.3;i++){p.yaw=Math.atan2(e.x-p.x,e.z-p.z);p.pitch=0;w.updateLook();w.halt=0;w.step(1/60,{z:.7})}const L=xf(o.mat.clone().invert(),v(p.x,p.y,p.z));assert.ok(i<600,'inn: stuck at '+[L.x,h(),L.z].map(n=>n.toFixed(2))+' on the way to '+x+','+z)}}
 go2([[0,1.2],[-3.4,.6],[-3.7,2.9],[s.x,2.85],[s.x,0],[s.x,-2.35]]);assert.ok(Math.abs(h()-upOf(q))<.15,'attic at '+h());go2([[-3.2,-1.7],[0,-1],[1.2,-.9],[3.2,-.6],[2.6,2.4],[-.9,1.6],[-3.4,.4],[-3.5,-2],[s.x,-2.3]]);assert.ok(h()>3,'fell through');go2([[s.x,0],[s.x,2.8],[-3.7,2.9],[-3.4,.6]]);assert.ok(h()<.2)
 go2([[.4,-.6],[.6,-1.7],[2.4,-2.6],[3,-3.4],[3,-4.6],[3,-7.6]]);assert.ok(h()<-2,'cellar at '+h());go2([[4.4,-7.5],[4.3,-5.4],[4.4,-7.5],[3,-7.6],[3,-5.2],[3,-3.4],[2.4,-2.6]]);assert.ok(Math.abs(h())<.2,'back up '+h());console.log('PASS inn: attic and cellar')
}
if(!part||part==='apart'){
 const {LONE}=await import('../places'),w=make(12),by={};for(const a of w.s.actors)if(own(a)&&a.hp>0&&!isChild(w.s,a))(by[own(a)]??=[]).push(a.id);const shared=Object.entries(by).filter(([k,l])=>l.length>1&&!['royal','school','hospital','ahall'].includes(k));for(const [k,l] of shared)assert.ok(['farm','new1','gold1'].includes(k),k+' is shared by '+l);assert.ok(!by.inn||by.inn.every(id=>id==='una'),'the inn '+by.inn)
 for(const q of LONE){const o=w.town.rooms.find(o=>o.id===q.id),d=w.town.doors[q.id];assert.ok(o,q.id);assert.ok(Math.abs(w.land.ground(q.x,q.z)-q.y)<.1,'level '+w.land.ground(q.x,q.z));assert.ok(w.space.free(d.x,d.z,.3),q.id+' door blocked');for(const e of LONE)assert.ok(e===q||hypot(e.x-q.x,e.z-q.z)>11)}
 const h=make(21.6);for(const id of ['iva','sera','bram','corvin','wren'])h.s.actors.find(a=>a.id===id).home0=1;go(h,82);const late=['iva','sera','bram','corvin','wren'].filter(id=>!h.s.actors.find(a=>a.id===id).abed);assert.deepEqual(late,[],'not home: '+late.map(id=>{const a=h.s.actors.find(a=>a.id===id);return id+' '+a.task+' '+a.x.toFixed(0)+','+a.z.toFixed(0)}));console.log('PASS '+Object.keys(by).length+' separate homes, and everybody finds the way to theirs')
}
