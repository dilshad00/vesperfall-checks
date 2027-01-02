// Too many people and a slow picture: who goes, how, and when it stops. node testing/sim.mjs testing/population.js <rules|old|fever|knife|raid|calm>
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {gameHours} from '../decay'
import {settle1} from '../growth'
import {isChild,person,yearsOf} from '../kin'
import {hasPost} from '../lives'
import {pillar,natureOf} from '../law'
import {crowdRound,mayGo,raid,ROOM} from '../population'
import {PI,hypot} from '../core'
const part=process.argv[3]
const crowd=(n=34,age=30)=>{const w=new World();w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;setHour(w.s,10);w.s.weather={kind:'clear',until:1e9,count:0};w.warp(3,8,PI,.02);w.s.growAt=1e9;for(let i=0;i<n;i++)settle1(w,['settler','goodwife','farmer','weaver'][i%4],'Guest '+i,{x:-6+(i%7)*1.9,z:9+Math.floor(i/7)*1.9},{dob:gameHours(w.s)-age*10,nature:.5,calling:undefined});w.folkChanged=true;run(w,1);return w}
const run=(w,t,f)=>{for(let i=0;i<t*60;i++){w.halt=0;w.beasts=[];w.s.weather.kind='clear';w.step(1/60);if(i%15===0&&f?.())return i/60}return t}
const alive=w=>w.s.actors.filter(a=>a.hp>0&&person(a)).length,guests=w=>w.s.actors.filter(a=>/^Guest/.test(a.name)&&a.hp>0).length
if(part==='rules'){
 // Without any slowness nobody is harmed, however many there are; and a slow picture without a crowd takes nobody either.
 const w=crowd(),n=alive(w);run(w,70);assert.ok(!w.s.crowd&&alive(w)>=n-1,'people went although the game ran well');const q=crowd(0);q.s.actors=q.s.actors.filter((a,i)=>i<20);q.folkChanged=true;q.strain=60;const m=alive(q);run(q,40,()=>{q.strain=60});assert.ok(!q.s.crowd&&alive(q)>=m,'a small place was thinned out')
 for(const a of w.folk)if(isChild(w.s,a)||hasPost(a)||pillar(a))assert.ok(!mayGo(w,a),a.name+' must never go')
 const c=crowd();c.s.cheats={immortal:1};c.strain=60;const k=alive(c);run(c,40,()=>{c.strain=60});assert.equal(alive(c),k);console.log('PASS rules',n,'people')
}
if(part==='old'){
 const w=crowd(34,61);w.s.raidAt=1e9;const n=guests(w);w.strain=60;run(w,75,()=>{w.strain=60});const left=guests(w);assert.ok(left<n,'nobody died');assert.ok(w.s.annals.some(a=>/died of old age/.test(a.text)));assert.ok(w.s.actors.filter(a=>/^Guest/.test(a.name)&&a.hp<=0).every(a=>a.fall||a.buried),'no body');console.log('PASS old',n,'to',left)
}
if(part==='fever'){
 const w=crowd();w.s.raidAt=1e9;w.s.cheats={quiet:1,peace:1};w.strain=60;let knelt=0;const t=run(w,110,()=>{w.strain=60;if(w.folk.some(a=>a.ail&&a.action==='kneel'))knelt=1;return w.s.annals?.some(a=>/fever/.test(a.text))});assert.ok(t<110,'no fever');assert.ok(knelt,'nobody was seen ill');console.log('PASS fever after',t.toFixed(0),'s')
}
if(part==='knife'){
 const w=crowd();w.s.raidAt=1e9;const bad=w.folk.filter(a=>/^Guest/.test(a.name)).slice(0,3);for(const a of bad)a.nature=-.8;w.s.crowd={n:40,left:6,next:0,done:2};w.strain=60;const n=alive(w);const t=run(w,110,()=>{w.strain=60;return (w.s.cases||[]).some(c=>c.kind==='murder')});assert.ok(t<110,'no murder');assert.ok(alive(w)<n);console.log('PASS knife after',t.toFixed(0),'s, a case of the law')
}
if(part==='raid'){
 const w=crowd();const kids=w.folk.filter(a=>isChild(w.s,a)).length,n=alive(w);assert.ok(raid(w,3),'no way in');run(w,.6);assert.ok(w.folk.filter(a=>a.raider).length>=3);const at=w.folk.filter(a=>a.raider).map(a=>hypot(a.x-w.p.x,a.z-w.p.z));assert.ok(Math.min(...at)>20,'they appear beside the player');let fled=0;const t=run(w,240,()=>{if(w.folk.some(a=>person(a)&&a.scared>w.s.time))fled=1;return !w.s.raid})
 assert.ok(!w.s.raid,'it never ends');assert.ok(!w.s.actors.some(a=>a.raider&&a.hp>0),'riders left behind');assert.ok(fled,'nobody ran');assert.ok(w.s.actors.filter(a=>a.hp<=0&&/^karth/.test(a.killer||'')).every(a=>!pillar(a)||['guard','soldier'].includes(a.role)),'somebody the tale needs');assert.ok(w.folk.filter(a=>isChild(w.s,a)).length>=kids-1);console.log('PASS raid over after',t.toFixed(0),'s, people',n,'to',alive(w),'riders killed',w.s.actors.filter(a=>a.raider).length)
}
if(part==='calm'){
 // It stops as soon as the game runs well, never goes below what a place can hold, and is kept in a saved game.
 const w=crowd(30,61);w.s.raidAt=1e9;w.strain=60;run(w,9,()=>{w.strain=60});assert.ok(w.s.crowd);const n=alive(w);w.strain=0;run(w,80);assert.ok(!w.s.crowd&&alive(w)>=n-1,'it went on');assert.ok(w.s.calm>gameHours(w.s));const b=new World(JSON.parse(w.snapshot()));assert.equal(b.s.calm,w.s.calm)
 w.strain=60;run(w,200,()=>{w.strain=60});assert.ok(crowdRound(w).length>=ROOM-3,'too few left '+crowdRound(w).length);void natureOf;void yearsOf;console.log('PASS calm',n,alive(w))
}
