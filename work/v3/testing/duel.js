import {strict as assert} from 'node:assert'
import {World} from '../world'
import {PI,dist,planar} from '../core'
import {moves,helmed,shielded} from '../duel'
import {bodyAt,bareRole} from '../body'
import {animatedPose} from '../motion'
const step=(w,t,i={})=>{for(let k=0;k<Math.round(t*60);k++){w.halt=0;w.step(1/60,i)}}
const arena=(id='edric',gap=1.4,more=[])=>{
 const w=new World();w.p.mount=false;w.warp(0,13,PI,0);w.s.safe=true;w.s.law=1
 const g=w.folk.find(a=>a.id===id),all=[g,...more.map(id=>w.folk.find(a=>a.id===id))];for(const a of w.folk)if(!all.includes(a))a.zone=9
 w.folk=all;all.forEach((a,i)=>{a.x=i*.75;a.z=13-gap;a.y=w.land.floor(a.x,a.z);a.yaw=0;a.nextStrike=1e9;a.hp=100;a.home={x:a.x,z:a.z}});return [w,g]
}
const finite=o=>JSON.stringify(o).indexOf('null')<0
{ // three linked cuts, and the chain forgets after a pause
 const [w,g]=arena();const seen=[];for(let i=0;i<4;i++){g.hp=1e4;g.poise=0;g.x=0;g.z=w.p.z-1.4;w.hit();seen.push(w.p.swing.move);step(w,1.04)}
 assert.deepEqual(seen,['slash','back','rise','over']);step(w,1.6);w.hit();assert.equal(w.p.swing.move,'slash');console.log('PASS chain',seen.join(' '))
}
{ // an overhead cut takes the helmet, which stays in the world
 const [w,g]=arena();assert.ok(helmed(g));w.p.chain={n:3,until:1e9};w.hit();assert.equal(w.p.swing.move,'over');step(w,.62)
 assert.ok(g.bare&&g.hp<100&&g.hp>55,'hp '+g.hp);const h=w.loose.bodies.filter(b=>b.kind==='helm'&&dist(b.c,g)<4);assert.equal(h.length,1);step(w,2)
 assert.ok(Math.abs(h[0].c.y-w.land.floor(h[0].c.x,h[0].c.z))<.4,'helmet in the air');assert.notEqual(bodyAt(bareRole(g),1),bodyAt(g.role,1));assert.ok(new World(JSON.parse(w.snapshot())).s.actors.find(a=>a.id==='edric').bare);console.log('PASS helmet knocked off, lies on the ground, saved')
}
{ // a sprint becomes a thrust that closes the distance
 const [w,g]=arena('edric',3.2);w.p.vz=-5.4;w.hit();assert.equal(w.p.swing.move,'thrust');const z=w.p.z;step(w,.5,{z:1,run:true});assert.ok(z-w.p.z>1);assert.ok(g.hp<=70,'thrust missed '+g.hp);console.log('PASS thrust')
}
{ // a raised guard turns blows until it breaks; the shield goes flying
 const [w,g]=arena('tomas');let turned=0;for(let i=0;i<8&&!g.shieldless;i++){g.x=0;g.z=w.p.z-1.5;g.guardUntil=w.s.time+2;const hp=g.hp;w.hit();for(let k=0;k<23;k++){g.nextStrike=1e9;g.guardUntil=Math.max(g.guardUntil,g.nerve>=3||g.shieldless?0:w.s.time+.2);step(w,.05)};if(g.hp===hp)turned++}
 assert.ok(turned>=2&&g.shieldless,'turned '+turned);assert.ok(w.loose.bodies.some(b=>b.kind==='shield'&&dist(b.c,g)<6));console.log('PASS guard turned '+turned+' blows, then broke')
}
{ // shove
 const [w,g]=arena('tomas');g.guardUntil=1e9;w.s.safe=false;step(w,.4,{guard:true});w.hit();assert.equal(w.p.swing.move,'bash');step(w,.42);assert.ok(g.openUntil>w.s.time&&g.hp===100);const hp=g.hp;g.x=0;g.z=11.6;w.p.guardWeight=0;w.hit();step(w,.4);assert.ok(hp-g.hp>=38&&hp-g.hp<=60,'open '+(hp-g.hp));console.log('PASS shove opens the guard')
}
{ // a wide cut reaches a second enemy
 const [w,g]=arena('tomas',1.4,['hale']);w.hit();step(w,.4);assert.ok(w.folk.every(a=>a.hp<100),w.folk.map(a=>a.hp).join());console.log('PASS cleave')
}
{ // left alone, enemies really use their guard
 const [w,g]=arena('tomas');w.s.safe=false;let n=0;for(let i=0;i<14;i++){g.hp=100;g.poise=0;g.reel=0;g.maim=null;g.shieldless=g.disarmed=false;g.x=0;g.z=w.p.z-1.4;g.openUntil=0;w.p.hp=100;w.hit();step(w,1.05);}
 n=w.events.filter(e=>e.type==='turned').length;assert.ok(n>=2&&n<=11,'turned '+n);console.log('PASS live guard '+n+' of 14')
}
{ // every move gives a sound pose at every moment
 for(const wield of [0,1])for(const move of Object.keys(moves))for(let f=0;f<=1;f+=.05){const a={id:'player',x:0,y:0,z:0,yaw:0,role:'wayfarer',seed:1,gait:0,stride:0,speed:0,wield,move,aim:0,start:0,duration:1,action:'swing'};const q=animatedPose(a,f,()=>0);assert.ok(q.bones.every(b=>b.elements.every(Number.isFinite)))}
 console.log('PASS poses')
}
