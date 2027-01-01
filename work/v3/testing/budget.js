import {strict as assert} from 'node:assert'
import {SceneFrame,presets} from '../render'
import {World} from '../world'
import {v,xf,PI} from '../core'
import {drawWorld} from '../view'
import {lowCamera} from '../wayfarer'
const world=new World()
world.p.mount=false
const inn=world.town.rooms.find(o=>o.id==='inn')
for(const quality of ['low','light','balanced','fine']){
 const r=new SceneFrame()
 r.p=presets[quality];r.map=r.p.map;r.quality=quality;r.cam.aspect=16/9
 r.end=()=>{}
 for(let id of ['pass','ride','wood','village','tavern','door']){
   let view
   world.p.mount=false;world.p.view=0
   if(id==='pass'||id==='ride'){
     world.p.mount=true;world.p.view=id==='pass'?0:1
     world.warp(0,91,PI,-.042)
   }else if(id==='wood'){
     world.warp(-74,4,PI/2)
     view=lowCamera(world,-74,4,16/9,0,{x:-74,z:4,yaw:PI/2,gait:1,stride:0,speed:.956})
   }else if(id==='village'){
     world.warp(.716,9.07)
     view={eye:v(.716,1.68,9.07),target:v(-.719,1.817,1.1),fov:62}
   }else{
     view={eye:xf(inn.mat,v(0,1.61,id==='tavern'?2.3:.05)),target:xf(inn.mat,v(0,1.241,id==='tavern'?-.97:3)),fov:73}
     world.warp(view.eye.x,view.eye.z)
   }
   if(id==='door')inn.door.open=1.7;else if(inn.door)inn.door.open=0
   drawWorld(world,r,view)
   let tris=0,cast=0,details={}
   for(let o of r.list){
    let size=o.m.i.length/3
    if(o.show){
     tris+=size
     let k=o.posed?'rig':o.fog===1.17?'trees':o.fog===.73?'house':o.fog===.44?'room':o.fog===.95?'ground':o.fog===1?'foliage':'other'
     details[k]=(details[k]||0)+size
    }
    if(o.cast)cast+=o.caster.i.length/3
   }
   assert.ok(tris>5000&&Number.isFinite(tris))
   if(quality==='low')assert.ok(tris<180000,'emergency preset '+id+' geometry exceeds budget: '+tris)
   if(quality==='balanced')assert.ok(tris<279000,'balanced '+id+' geometry exceeds budget: '+tris+' '+JSON.stringify(details))
   assert.ok(!r.map||cast>0)
   if(id==='tavern')assert.ok(!!details.room&&(quality!=='low'||!details.ground),'On the lightest setting walls must cull the exterior')
   if(id==='door')assert.ok(details.ground,'Outside world should be visible through the door')
   console.log(quality,id,tris,'triangles +',cast,'shadow',quality==='balanced'||id==='wood'?JSON.stringify(details):'')
 }
}
