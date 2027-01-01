import {strict as assert} from 'node:assert'
import {World} from '../world'
import {v,xf,PI,dist,planar,sub} from '../core'
import {dragonMesh,dragonRig} from '../dragon'
import {dragonNear,skyJournal} from '../skywatch'
import {encounter} from '../story'
const step=(w,t)=>{for(let i=0;i<Math.round(t*60);i++)w.step(1/60)}
const reload=w=>new World(JSON.parse(w.snapshot()))
const keeper=w=>w.s.actors.find(a=>a.id==='bell')
function choose(w,obj,type,word){
 let actions=new Map(),pages={header(){},text(){},small(){},line(){},btn:(l,cb)=>actions.set(l,cb)}
 encounter({w,pages,close(){},save(){}},{obj,type})
 const k=[...actions.keys()].find(k=>k.includes(word))
 assert.ok(k,'Missing '+word+', got '+[...actions.keys()])
 actions.get(k)()
}
function aim(w,tool){
 let a=w.dragon,p=w.p
 p.yaw=planar(p,a.chest)
 p.pitch=Math.atan2(p.eye.y-a.chest.y,dist(p,a.chest))
 w.updateLook()
 w.equip(tool)
}
let w=new World()
w.s.echo=w.s.magic=true
w.changeZone(2)
assert.equal(w.s.roost.state,'circling')
assert.equal(dragonNear(w),null)
step(w,1.1)
choose(w,keeper(w),'npc','Restore')
step(w,2.871)
assert.equal(w.s.roost.state,'landing')
let old=w.dragon
w=reload(w)
assert.ok(old.face.distanceTo(w.dragon.face)<.001,'mid-flight restoration')
step(w,3.121)
assert.equal(w.s.roost.state,'waiting')
assert.equal(w.dragon.flight,0)
assert.ok(keeper(w).memory.some(x=>x.includes('Rhyl')))
const mesh=dragonMesh()
assert.ok(mesh.v.every(Number.isFinite))
assert.equal(Math.max(...mesh.i)<mesh.count,true)
assert.ok(mesh.i.length<51000)
let count=0
for(let j=0;j<300;j++){
 const o={...w.dragon,phase:j*.1,beat:.8,flight:Math.sin(j*.03)*.5+.5,bank:.32*Math.cos(j*.09)}
 const rig=dragonRig(o,j*.0167,w.p,()=>0)
 assert.equal(rig.frames.length,28)
 for(let f of rig.frames)assert.ok(f.elements.every(Number.isFinite))
 for(let k of [12,16]){
   const wing=[1.02,1.01,1.118]
   for(let i=0;i<3;i++){
     let elbow=xf(rig.frames[k+i],v((k===12?-1:1)*wing[i],0,0))
     assert.ok(elbow.distanceTo(xf(rig.frames[k+i+1],v()))<1e-5)
   }
 }
 count++
}
console.log('PASS bell ritual, approach, reload and landing. Checked',count,'wing poses and',mesh.i.length/3,'triangles')
w.warp(2.38,-8.864,1.72)
aim(w,3)
assert.equal(w.target()?.type,'dragon')
const save=w.snapshot()
w.hit();step(w,.754)
assert.equal(w.s.roost.state,'befriended')
assert.ok(keeper(w).trust>1)
w=reload(w)
step(w,6)
assert.ok(w.dragon.y>6)
w.changeZone(0)
assert.equal(w.dragon,null)
w.jump();step(w,.371)
w.jump();assert.ok(w.p.windJump&&w.p.vy>5)
step(w,.147)
const rise=w.p.vy
w.jump();assert.equal(w.p.vy,rise)
step(w,1.4)
assert.ok(!w.p.windJump&&!w.p.air)
console.log('PASS Mend, keeper memory, takeoff and a second jump on foot. Landing resets the ability')
w=new World(JSON.parse(save))
aim(w,2);w.hit();step(w,.73)
assert.equal(w.s.roost.state,'hostile')
assert.ok(keeper(w).trust<3)
step(w,1.74)
assert.ok(w.events.some(x=>x.type==='breath'))
assert.ok(w.p.hp<100,'dragon projectile must reach an exposed player')
aim(w,4)
w.hit();step(w,.778)
assert.ok(w.s.roost.stun>1.2&&w.s.roost.windup===0,'Gale must interrupt')
w=reload(w)
assert.ok(w.s.roost.stun>1.2)
step(w,.235)
for(let j=0;j<9&&w.s.roost.state==='hostile';j++){
 aim(w,2);w.hit();step(w,1.234)
}
assert.ok(w.s.roost.hp===0)
step(w,1.25);w=reload(w)
assert.equal(w.s.roost.state,'slain')
assert.ok(keeper(w).memory.some(m=>m.includes('slew')))
w.warp(4.341,-9.633,1.845,.422)
assert.equal(w.target()?.type,'dragon')
choose(w,w.dragon,'dragon','Fit')
assert.ok(w.s.scaleTaken&&dragonNear(w)===null)
w.changeZone(0);w=reload(w)
assert.ok(skyJournal(w.s).includes('scale'))
let tree=w.wilds.trees.get('grove4')
w.p.mount=false;w.warp(tree.x,tree.z+1.81,PI,.241);w.equip(1)
const before=w.p.axe
for(let i=0;i<2;i++){w.hit();step(w,.84)}
assert.equal(w.p.axe,before-1)
console.log('PASS battle, breath, wind stagger, slain state, keeper memory, scale recovery and slower blade wear')
