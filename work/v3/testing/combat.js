import {strict as assert} from 'node:assert'
import {World} from '../world'
import {PI,dist,planar} from '../core'
import {PARRY,DODGE} from '../combat'
const step=(w,t,input={})=>{for(let i=0;i<Math.round(t*60);i++)w.step(1/60,input)}
const arena=()=>{
 const w=new World();w.p.mount=false;w.warp(0,13,PI,0);w.s.safe=false;w.s.law=1
 const g=w.folk.find(a=>a.id==='edric')
 for(const a of w.folk)if(a!==g){a.zone=9}
 w.folk=[g];g.x=0;g.z=11.8;g.yaw=0;g.nextStrike=1e9
 return [w,g]
}
const blow=(w,g)=>w.damage(w.p,21,'guard',false,null,null,g)
let [w,g]=arena()
blow(w,g);assert.equal(w.p.hp,79)
step(w,.5,{guard:true});let hp=w.p.hp,st=w.p.stamina
blow(w,g);assert.ok(w.p.hp<hp&&w.p.hp>hp-4,'A block must soak most of a blow');assert.ok(w.p.stamina<st-20)
w.p.yaw=0;hp=w.p.hp;blow(w,g);assert.equal(Math.round(hp-w.p.hp),21,'No protection from behind')
console.log('PASS open, blocked and rear blows')
;[w,g]=arena();step(w,PARRY*.4,{guard:true});blow(w,g)
assert.equal(w.p.hp,100);assert.ok(g.openUntil>w.s.time&&g.gust)
const z=g.z;step(w,.5);assert.ok(g.z<z-.2,'A parry must push the attacker back');assert.equal(g.actionLocked,false)
g.x=0;g.z=11.8;w.p.yaw=planar(w.p,g);w.halt=0;const before=g.hp;w.hit();step(w,.4)
assert.ok(before-g.hp>=38&&before-g.hp<=60,'An open enemy takes a heavier cut '+(before-g.hp))
assert.ok(w.halt>0,'A landed blow holds the picture')
console.log('PASS parry, stagger, riposte and hit pause')
;[w,g]=arena();w.p.stamina=20;step(w,.02,{guard:true});w.p.guardAt=-9;blow(w,g)
assert.ok(!w.p.guard&&w.p.hp<92);step(w,.3,{guard:true});assert.equal(w.p.guard,false)
step(w,1.1,{guard:true});assert.equal(w.p.guard,true)
console.log('PASS broken guard and recovery')
;[w,g]=arena();const from={x:w.p.x,z:w.p.z}
assert.ok(w.dodge({x:1}));step(w,.1);blow(w,g);assert.equal(w.p.hp,100)
assert.ok(!w.dodge({x:1}),'No chained dodge');step(w,DODGE)
const d=dist(from,w.p);assert.ok(d>.95&&d<2.4,'Dodge distance '+d);assert.equal(w.p.dodge,null)
blow(w,g);assert.equal(w.p.hp,79)
w=new World();assert.ok(!w.dodge({x:1}),'No dodge from the saddle')
console.log('PASS dodge window, distance '+d.toFixed(2)+' m, cooldown and mounted rule')
;[w,g]=arena();g.nextStrike=0;w.p.hp=100;let moved=0,x=g.x
for(let i=0;i<60*14;i++){w.step(1/60,{guard:i%140>20});moved+=Math.abs(g.x-x);x=g.x}
const blows=w.events.filter(e=>['blocked','parried'].includes(e.type)).length
assert.ok(blows>=3,'The guard should press the attack, saw '+blows);assert.ok(moved>1.2,'The guard should circle, moved '+moved)
w=new World(JSON.parse(w.snapshot()));assert.equal(w.p.guard,false);assert.equal(w.p.dodge,null)
console.log('PASS live duel: '+blows+' blows met, opponent circled '+moved.toFixed(1)+' m, save and reload')
