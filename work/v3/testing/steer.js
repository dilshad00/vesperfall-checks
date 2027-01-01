// Blows go where the stick is pushed: node testing/sim.mjs testing/steer.js
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {PI,angleDiff,abs} from '../core'
import {steelOf} from '../wayfarer'
const make=(x,z)=>{const w=new World();w.p.mount=false;w.warp(0,40,PI,0);w.s.safe=true;w.s.law=1;w.s.crimeAt=1e9;w.p.view=1;const g=w.s.actors.find(a=>a.id==='edric');w.folk=[g];Object.assign(g,{x:w.p.x+x,z:w.p.z+z,hp:100,nextStrike:1e9,zone:0});g.y=w.p.y;return [w,g]}
const go=(w,g,t,i={},f)=>{for(let k=0;k<Math.round(t*60);k++){if(w.halt>0){w.halt-=1/60;continue}w.beasts=[];w.folk=[g];w.p.hp=100;w.s.weather={kind:'clear',until:1e9,count:0};w.step(1/60,i);f?.(k)}}
// The eye looks to -z. The stick to the right is -x... seen from behind, the traveller's right.
const right=-Math.cos(PI)
for(const [name,x,z,stick] of [['right',1.7*right,0,{x:1}],['left',-1.7*right,0,{x:-1}],['behind',0,1.7,{z:-1}],['ahead',0,-1.7,{z:1}]]){
 const [w,g]=make(x,z);go(w,g,1/60,{x:0,z:0,...stick});const yaw=w.p.yaw;w.hit();let far=0,was=null;go(w,g,.9,{x:0,z:0,...stick},()=>{const f=w.p.swing?.face;if(f!=null&&was!=null)far=Math.max(far,abs(angleDiff(was,f)));was=f})
 assert.ok(g.hp<100,name+': the one who stands there is not struck');assert.equal(w.p.yaw,yaw,name+': the view has turned');assert.ok(far<.3,name+': turns at a jerk '+far)
 // Without the stick the blow follows the eye, and nobody at the side is touched.
 const [v,h]=make(x,z);v.hit();go(v,h,.9);assert.equal(h.hp<100,name==='ahead',name+': stick at rest, hp '+h.hp)
}
// Once the blow is on its way the stick no longer turns it.
{const [w,g]=make(9,9);go(w,g,1/60,{x:1,z:0});w.hit();const s=w.p.swing;let locked=null,end=null;go(w,g,.7,{x:1,z:0},()=>{const u=(w.s.time-s.born)/s.length;if(u>.36&&locked==null)locked=s.face});go(w,g,.01,{x:-1,z:0});end=s.face;assert.ok(abs(angleDiff(locked,end))<.02,'turned in the middle of the blow')}
{const [w,g]=make(9,9);go(w,g,1/60,{x:1,z:0});w.hit();const s=w.p.swing;go(w,g,.3,{x:1,z:0});const f=s.face;go(w,g,.2,{x:-1,z:0});assert.ok(abs(angleDiff(f,s.face))<.06,'the stick turns a blow that is on its way')}
// A gentle touch below the dead zone changes nothing; in first person one strikes where one looks.
{const [w,g]=make(1.7*right,0);go(w,g,1/60,{x:.2,z:0});w.hit();assert.ok(!w.p.swing.aimed)}{const [w,g]=make(1.7*right,0);w.p.view=0;go(w,g,1/60,{x:1,z:0});w.hit();assert.ok(!w.p.swing.aimed)}
// Spells, bow and the thrown sword still go where the eye points.
{const [w,g]=make(1.7*right,0);w.s.magic=true;w.p.mana=100;w.equip(19);go(w,g,1/60,{x:1,z:0});w.hit();assert.ok(!w.p.swing.aimed,'the pale hand aims')}
{const [w,g]=make(9,0);w.p.pitch=0;w.updateLook();w.hit();go(w,g,1.5,{cast:true,x:1,z:0});assert.equal(w.p.deed?.act,'aim');go(w,g,.6,{x:1,z:0});assert.ok(w.hurled||w.events.some(e=>e.type==='hurled'));const q=w.hurled;assert.ok(!q||q.f.z<-.9,'thrown where the eye points '+JSON.stringify(q?.f))}
console.log('PASS steer: right, left, behind, ahead; locked once on its way; only sword and axe');process.exit(0)
