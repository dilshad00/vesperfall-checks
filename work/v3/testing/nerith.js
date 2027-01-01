import {strict as assert} from 'node:assert'
import {World} from '../world'
import {docks,SEA} from '../layout'
import {nerithOf,nerithRig,pools,HP} from '../nerith'
import {hurtBeast} from '../fauna'
import {v,hypot} from '../core'
const D=docks[2],X=(D.x0+D.x1)/2
const near=(night=true,sworn=true)=>{const w=new World();w.p.mount=false;w.s.clock=night?22:12;w.s.night=night;if(sworn)w.s.nerith='sworn';w.warp(X,4,Math.PI/2,0);w.p.hp=1e6;return w}
const step=(w,t,i={},f)=>{for(let k=0;k<t*60;k++){w.halt=0;w.step(1/60,i);if(f&&f())return true}return false}
{const w=near(false);step(w,8);assert.ok(!nerithOf(w),'came by day');const q=near(true,false);step(q,8);assert.ok(!nerithOf(q),'came without the promise');console.log('PASS only after dark, only when promised')}
{ // It rises, uses every attack, and its body never breaks.
 const w=near();assert.ok(step(w,9,{},()=>nerithOf(w)),'never came');const born=w.s.time,b=nerithOf(w),seen=new Set(),hits={};let worst=0,hp=w.p.hp
 // Which attack comes next is its own choice, so wait until each has been seen to land.
 step(w,240,{},()=>{seen.add(b.act);if(w.p.hp<hp)hits[b.act]=(hits[b.act]||0)+1;w.p.hp=hp=1e6;if(hypot(w.p.x-X,w.p.z-4)>1.2)w.warp(X,4,Math.PI/2,0)
  if(w.number%5===0){const r=nerithRig(b,w.s.time);assert.equal(r.frames.length,28);assert.ok(r.frames.every(m=>m.elements.every(Number.isFinite)));for(let i=1;i<r.chain.length;i++)if(r.chain[i].y>SEA)worst=Math.max(worst,Math.abs(r.chain[i].distanceTo(r.chain[i-1])-.52));if(b.act==='held'&&b.wood)assert.ok(r.chain[0].y<SEA,'the neck ends in the air: '+r.chain[0].y)}return w.s.time-born>60&&hits.strike&&hits.sweep&&seen.has('dive')&&seen.has('held')&&seen.has('spit')})
 for(const a of ['rise','sway','strike','held','sweep','spit','dive'])assert.ok(seen.has(a),'no '+a);/* 19 to 25 cm, as the attacks fall out */assert.ok(worst<.27,'stretched '+worst);assert.ok(hits.strike&&hits.sweep,JSON.stringify(hits));console.log('PASS attacks',[...seen].join(' '),JSON.stringify(hits),'stretch',worst.toFixed(3))}
{ // Teeth in the planks: a sword reaches it.
 const w=near();step(w,9,{},()=>nerithOf(w));const b=nerithOf(w);assert.ok(step(w,60,{},()=>{w.p.hp=1e6;return b.act==='held'&&b.wood}),'never stuck')
 const h=b.head,yaw=Math.atan2(h.x-(h.x-1.3),0);w.warp(h.x-1.25,h.z,yaw,.55);w.p.tool=0;w.p.drawn=1;const before=b.hp;for(let i=0;i<3;i++){w.hit();step(w,.7)}assert.ok(b.hp<before,'the blade never reached it');console.log('PASS sword reaches the head',before-b.hp)}
{ // Half dead it moves house. Dead, it sinks and Saltmere remembers.
 const w=near();step(w,9,{},()=>nerithOf(w));const b=nerithOf(w);b.hp=HP*.4;assert.ok(step(w,60,{},()=>{w.p.hp=1e6;return b.at>0}),'never moved');hurtBeast(w,b,9999,'storm',null,'player');assert.equal(w.s.nerith,'slain');step(w,5);assert.ok(!nerithOf(w));assert.ok(w.s.actors.find(a=>a.id==='odessa'));w.p.hp=100;step(w,10);assert.ok(!nerithOf(w),'came back from the dead');console.log('PASS moves, dies, stays dead')}
{const w=near();step(w,9,{},()=>nerithOf(w));w.warp(140,4,0,0);assert.ok(step(w,14,{},()=>!nerithOf(w)),'stayed after the player left');console.log('PASS gives up when you leave')}
