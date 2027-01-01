// The sword must work after it has come back, as often as one likes: node testing/sim.mjs testing/again.js
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {PI} from '../core'
import {steelOf} from '../wayfarer'
const w=new World();w.p.mount=false;w.warp(0,40,PI,0);w.s.safe=true;w.s.law=1;w.s.crimeAt=1e9
const g=w.s.actors.find(a=>a.id==='edric');w.folk=[g]
const go=(t,i={},f)=>{for(let k=0;k<Math.round(t*60);k++){if(w.halt>0){w.halt-=1/60;continue}w.beasts=[];w.folk=[g];g.fall=g.tumble=g.maim=null;g.hp=100;g.poise=0;g.nextStrike=1e9;w.p.hp=100;w.s.weather={kind:'clear',until:1e9,count:0};w.step(1/60,i);f?.()}}
for(let n=1;n<=3;n++){
 g.x=30;g.z=40;w.hit();go(1.6,{cast:true});assert.equal(w.p.deed?.act,'aim','throw '+n+': no stance');go(1.2)
 assert.ok(w.hurled,'throw '+n+' did not leave the hand');w.hit();go(4);assert.ok(!w.hurled,'throw '+n+' did not come back')
 assert.ok(!w.p.swing&&!w.p.deed,'free again');w.hit();go(.1);assert.ok(steelOf(w),'after throw '+n+' the hand holds no steel');go(1)
 let hit=0;const d=w.damage;w.damage=function(a){if(a===g)hit++;return d.apply(this,arguments)};w.hit();go(.8,{},()=>{g.x=w.p.x;g.z=w.p.z-1.4;g.y=w.p.y});w.damage=d;assert.ok(hit,'after throw '+n+' the sword hits nobody')
}
console.log('PASS again: three throws, three returns, and it cuts after each');process.exit(0)
