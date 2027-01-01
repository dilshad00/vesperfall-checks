import {strict as assert} from 'node:assert'
import {pose} from '../motion'
import {xf, v} from '../core'

const worst={miss:0},curve={}
let count=0
for(const soilY of [-.24,-.1,0,.16,.284]){
 for(const gait of [0,.43,.87])for(let step=0;step<(gait===0?1:6);step++){
  let run=gait>.5?.93:0
  for(let i=0;i<=100;i++){
   let f=i/100
   const a={x:0,y:0,z:0,yaw:0,soilY,role:'wayfarer',action:'dig',duration:1,start:0,gait:gait*Math.exp(-f*8.7),run:run*Math.exp(-f*9),stride:step/6+f*.45,hp:100,wield:6}
   let frame=pose(a,f,(x,z)=>z*soilY/1.731)
   for(let hand=0;hand<2;hand++){
    const err=frame.errors[hand]
    const tag=Math.floor(f*10)
    if(err>worst.miss)Object.assign(worst,{miss:err,soilY,gait,step,hand,f})
    curve[tag]=Math.max(curve[tag]||0,err)
    assert.ok(Number.isFinite(err))
   }
   if(i===50){
    assert.ok(frame.tip.distanceTo(v(0,soilY,1.731))<.002)
   }
   count++
  }
 }
}
console.log('Checked',count,'spade poses. Largest hand errors by phase in millimetres',Object.values(curve).map(q=>(q*1000).toFixed(1)).join(' '),worst)
assert.ok(worst.miss<.002)
