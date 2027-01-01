import {strict as assert} from 'node:assert'
import {World} from '../world'
import {LAIR,HIGH} from '../places'
import {hrimOf,HP} from '../hrim'
import {critter,critterPose} from '../critters'
import {hurtBeast} from '../fauna'
import {hypot,atan2} from '../core'
const near=()=>{const w=new World();w.p.mount=false;w.warp(LAIR.x+6,LAIR.z+20,Math.PI,0);w.p.hp=1e6;return w}
const step=(w,t,i={},f)=>{for(let k=0;k<t*60;k++){w.halt=0;w.step(1/60,i);if(f&&f())return true}return false}
{const w=near();step(w,.3);const b=hrimOf(w);assert.ok(b&&b.act==='sleep');const m=critter('hrim',1);assert.ok(m.v.every(Number.isFinite)&&m.i.length>900);assert.ok(critterPose('hrim',b,1,()=>0).every(q=>q.elements.every(Number.isFinite)));console.log('PASS sleeps in its lair',m.i.length/3|0,'triangles')}
{const w=near(),seen=new Set();step(w,.3);const b=hrimOf(w);w.warp(b.x+3,b.z+6,Math.PI,0);let hits=0,hp=w.p.hp;step(w,70,{},()=>{seen.add(b.act);if(w.p.hp<hp)hits++;hp=w.p.hp;w.p.hp=1e6;hp=1e6;const d=hypot(b.x-w.p.x,b.z-w.p.z);if(w.number%400===200&&w.s.time>20)w.warp(b.x+1.9*Math.sin(b.yaw),b.z+1.9*Math.cos(b.yaw),b.yaw+Math.PI,0);if(w.number%400===0){w.warp(LAIR.x+3+9*Math.sin(w.number),LAIR.z+13,Math.PI,0)}return seen.size>7&&hits>5});for(const k of ['roar','slam','bite','aim','charge','stalk'])assert.ok(seen.has(k),'never '+k+': '+[...seen]);assert.ok(hits>3);console.log('PASS fights',[...seen].join(' '),hits+' hits')}
{ // a charge that meets a tree stuns it, and stunned means open
 const w=near();step(w,.3);const b=hrimOf(w);b.act='charge';b.actAt=w.s.time;b.actTill=w.s.time+2.1;b.x=LAIR.x;b.z=LAIR.z+5;b.way=b.yaw=Math.PI;step(w,1.2);assert.equal(b.act,'stunned');console.log('PASS stunned by its own charge')}
{const w=near();step(w,.3);const b=hrimOf(w);w.s.hrim='sworn';b.hp=HP*.45;step(w,4);assert.ok(w.beasts.some(o=>o.kind==='wolf'&&o.id.startsWith('hrim')),'no wolves');hurtBeast(w,b,9999,'blade',null,'player');assert.equal(w.s.hrim,'slain');assert.ok(w.loose.bodies.some(o=>o.spec.carcass==='hrim'));step(w,3);const n=new World(JSON.parse(w.snapshot()));step(n,1);assert.ok(!hrimOf(n)&&n.s.hrim==='slain');console.log('PASS dies once, for good')}
{const w=new World();w.p.mount=false;w.warp(HIGH.x,HIGH.z-3,0,0);step(w,20);const b=hrimOf(w);assert.ok(!b||b.act==='sleep','it came to the village');console.log('PASS leaves the village alone')}
