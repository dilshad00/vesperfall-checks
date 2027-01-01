// The school day at Alderwick: node testing/sim.mjs testing/classes.js <day|ways|calling|flood>
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {dist} from '../core'
import {setHour} from '../days'
import {ACADEMY as C} from '../places'
import {pupilsOf,lessonOf,giftOf,callingOf} from '../classes'
import {isChild} from '../kin'
const on=k=>!process.argv[3]||process.argv[3]===k,get=(w,id)=>w.s.actors.find(a=>a.id===id)
const make=h=>{const w=new World();w.s.safe=true;w.p.mount=false;setHour(w.s,h);w.s.weather={kind:'clear',until:1e9,count:0};w.beasts=[];w.warp(-78,60,0,0);return w}
const go=(w,t,f)=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.p.hp=100;w.step(1/60);if(f&&k%15===0)f()}}
const hold=(w,h,t,f)=>(w.s.clock=h,go(w,t,()=>{w.s.clock=h;f?.()}))
if(on('ways')){const w=make(9);for(const id of ['ahall','arcane','letters'])assert.ok(w.town.rooms.some(o=>o.id===id),id);const bad=[];for(const [x,z,x1,z1] of [[C.x,C.z-28,C.x,C.z-15],[C.x,C.z-5,C.x,C.z+6],[C.x-8,C.z-6,C.x-15,C.z-6],[C.x+8,C.z-6,C.x+15,C.z-6],[C.x+4,C.z-16,C.x+14,C.z-18]]){const a={x,z,y:0},l=w.space.path(a,{x:x1,z:z1},.26,.3),e=l.at(-1);if(!e||Math.hypot(e.x-x1,e.z-z1)>.8)bad.push([x,z,x1,z1,JSON.stringify(e)])}assert.deepEqual(bad,[]);const y=[-25,0,25].flatMap(a=>[-24,0,22].map(b=>w.land.floor(C.x+a*.9,C.z+b*.9)));console.log('PASS ways; floor',Math.min(...y).toFixed(2),Math.max(...y).toFixed(2))}
if(on('day')){const w=make(7.6);go(w,1);const n=pupilsOf(w).length;console.log('pupils',n,pupilsOf(w).map(a=>a.name+':'+giftOf(a)).join(' '));assert.ok(n>=7);const all=new Set()
 for(const [h,t,what] of [[8,170,['assembly']],[9.5,60,['sword','bow','magic']],[11,60,['letters']],[12.5,60,['lunch']],[14,60,['sword','bow','magic']]]){hold(w,h,t);const l=w.folk.filter(a=>a.class),there=l.filter(a=>a.class.there);console.log(h,'there',there.length+'/'+l.length,[...new Set(l.map(a=>a.task))].join(', '),'| teachers',['alcuin','oda','wystan','selene'].map(id=>get(w,id).task).join(', '));assert.ok(there.length>=Math.min(7,l.length-2),h+': too few there: '+l.filter(a=>!a.class.there).map(a=>a.name+' '+a.x.toFixed(0)+','+a.z.toFixed(0)+' '+a.task).join(' | '));for(const a of there){assert.ok(what.includes(a.class.what));all.add(a.class.what);assert.ok(Math.abs(a.y-w.land.floor(a.x,a.z))<.6)}}
 assert.ok(all.size>=5,'only '+[...all]);assert.ok((w.schoolArrows||[]).length>3||!w.folk.some(a=>giftOf(a)==='bow'),'no arrows');hold(w,16,30);assert.ok(!w.folk.some(a=>a.class||a.woodSword||a.schoolBow),'still in class');const s=JSON.parse(w.snapshot());assert.ok(s.actors.some(a=>a.schooling));new World(s);console.log('PASS day')}
if(on('calling')){const w=make(9),a=get(w,'bryn');a.schooling={magic:30,letters:12};const c=callingOf(w.s,a);assert.equal(c.what,'magic');a.schooling={sword:22,letters:9};assert.equal(callingOf(w.s,a).what,'sword');a.schooling={letters:40,bow:13};assert.equal(callingOf(w.s,a).what,'letters');assert.equal(callingOf(w.s,{}),null);assert.ok(isChild(w.s,a));assert.equal(lessonOf({...w.s,clock:20},a),null);console.log('PASS calling')}
