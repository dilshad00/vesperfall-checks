import {strict as assert} from 'node:assert'
import {World} from '../world'
import {PI,v} from '../core'
import {STORM,learned} from '../equipment'
import {waterAt} from '../places'
const run=(w,t)=>{for(let k=0;k<t*60;k++){w.halt=0;w.step(1/60)}}
const arena=(x,z,yaw,ids,spots)=>{const w=new World();w.p.mount=false;w.s.magic=true;w.p.mana=100;w.warp(x,z,yaw,.03);w.s.safe=true;w.s.law=1;w.air.rain=0;const all=ids.map(id=>w.folk.find(a=>a.id===id));for(const a of w.folk)if(!all.includes(a))a.zone=9;w.folk=all;all.forEach((a,i)=>{[a.x,a.z]=spots[i];a.y=w.land.floor(a.x,a.z);a.hp=100;a.nextStrike=1e9;a.home={x:a.x,z:a.z}});w.p.tool=STORM;return [w,...all]}
{const w=new World();assert.ok(!learned(w.s,STORM));w.s.magic=true;assert.ok(learned(w.s,STORM));console.log('PASS learned with the others')}
{const [w,a,b,c]=arena(0,13,PI,['edric','tomas','hale'],[[0,8],[2.6,7],[4.4,5]]);w.updateLook?.();w.hit();run(w,.5);assert.ok(a.hp<=66&&b.hp<100&&c.hp<100,[a.hp,b.hp,c.hp].join());assert.ok(a.hp<b.hp&&b.hp<c.hp);assert.ok(w.p.mana<80);assert.ok(w.arcs.length>=3);console.log('PASS leaps',a.hp,b.hp,c.hp)}
{const [w,a,b]=arena(0,13,PI,['edric','iva'],[[0,8],[1.5,8]]);w.s.law=1;w.hit();run(w,.5);assert.equal(b.hp,100,'a bystander was struck');console.log('PASS spares bystanders')}
{ // water
 let q=null;for(let x=40;x<110&&!q;x+=2)for(let z=-90;z<-30&&!q;z+=2){const s=waterAt(x,z);if(s&&waterAt(x+3,z)&&waterAt(x,z-4))q=[x,z,s.y]}
 assert.ok(q);const [w,a,b]=arena(q[0],q[1]-4,0,['edric','tomas'],[[q[0],q[1]],[q[0]+3,q[1]+.5]]);w.air.rain=0;w.hit();run(w,.5);assert.ok(a.hp<100&&b.hp<100,'water '+a.hp+' '+b.hp);console.log('PASS runs through water')}
{const [w]=arena(0,13,PI,[],[]);w.p.pitch=.35;w.updateLook();for(let i=0;i<3;i++){w.p.mana=100;w.hit();run(w,.8)}assert.ok(w.p.mana<=100);run(w,1);const s=JSON.parse(w.snapshot());new World(s);console.log('PASS earths itself, saves')}
