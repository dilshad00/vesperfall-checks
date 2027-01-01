import {strict as assert} from 'node:assert'
import {World} from '../world'
import {mountPose,horseMesh,horseStride} from '../mount'
import {pose} from '../motion'
import {travellerCamera} from '../wayfarer'
import {v,PI,dist} from '../core'
const field=(x,z)=>.098*z+.018*x
const horse=horseMesh()
assert.ok(horse.i.length>6500&&horse.i.length<48000)
let checked=0,miss=0,hoofSlip=0
for(const speed of [0,1.18,6.793,10.5]){
 const dt=1/120
 let last
 for(let i=0;i<241;i++){
   const z=speed*i*dt
   let p={x:0,y:field(0,z),z,vx:0,vz:speed,yaw:0,walkWeight:speed?1:0,horseStep:z/horseStride(speed)}
   const rig=mountPose(p,i*dt,field)
   assert.equal(rig.bones.length,26)
   assert.ok(rig.bones.every(a=>a.elements.every(Number.isFinite)))
   for(let k=0;k<4;k++){
     const foot=rig.feet[k]
     if(!foot.stance)continue
     const q=foot.p
     assert.ok(Math.abs(q.y-field(q.x,q.z)-.006)<.001)
     if(last?.feet[k].stance)hoofSlip=Math.max(hoofSlip,q.distanceTo(last.feet[k].p))
   }
   let a={role:'wayfarer',mounted:rig,seed:6,hp:100,x:rig.seat.x,y:rig.seat.y-.946,z:rig.seat.z,
    yaw:rig.yaw,action:'ride',gait:0,start:0,duration:1}
   for(let tool=0;tool<6;tool++){
     a.wield=tool
     if(i>10)a.action=tool<2?'swing':'weave'
     let frame=pose(a,i/240,field)
     assert.ok(frame.bones.every(a=>a.elements.every(Number.isFinite)))
     miss=Math.max(miss,...frame.errors);checked++
   }
   last=rig
 }
}
console.log('Horse',horse.i.length/3,'tris,',checked,'rider poses, peak grip error',miss,'m, stance slide',hoofSlip,'m')
assert.ok(hoofSlip<.00001&&miss<.002)
let w=new World()
w.p.view=1
for(let j=0;j<80;j++)w.step(1/60,{z:1,run:true})
let camera=travellerCamera(w,1.78)
assert.ok(camera.subject.mounted?.bits.length===2&&camera.eye.z>w.p.z+2)
w.jump();for(let j=0;j<10;j++)w.step(1/60,{z:1})
camera=travellerCamera(w,1.78)
assert.ok(camera.subject.mounted.feet.every(a=>!a.stance))
w=new World(JSON.parse(w.snapshot()))
assert.equal(w.p.view,1)
assert.ok(travellerCamera(w,1.78).subject.mounted)
w.ride()
assert.ok(!w.p.mount&&!travellerCamera(w,1.78).subject.mounted)
console.log('PASS mounted camera, jumping, reload and dismount')
