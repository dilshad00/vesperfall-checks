// Timings are simulation seconds. Every frame is rendered by the browser
// game, with the HUD hidden and the camera free to follow village activity.
import {v,PI,xf,mix,smooth} from '../core'
import {gladePath} from '../layout'
import {travellerCamera} from '../wayfarer'
export const mothlight=[
 ['wood',-74,5.91],
 ['infirmary',1,2.25],
 [0,5.46,3.77],
 [2,19.24,1.84],
 [3,17.3,2.06],
 [6,13.1,4.24,44],
 ['tavern',2.016,1.667],
 [8,3.683,6.07],
 ['moon',-72.66,3.524]
]
export const walking=key=>key==='wood'||key==='moon'
export function place(world,key,start){
 const p=world.p;p.mount=false
 if(walking(key)){
  world.warp(start,gladePath(start),PI/2,0)
  p.stroll=true;p.view=2;p.walkWeight=1;p.walkYaw=p.yaw;p.vx=.956;p.stride=.05
  world.s.night=key==='moon'
 }else{
  world.warp(.7,11.8)
  while(world.s.time+.008333<start)world.step(1/60,{},true)
 }
}
export function movingCamera(w,key,aspect,seconds,duration){
 if(walking(key))return travellerCamera(w,aspect)
 const s=smooth(-.17,1.17,seconds/duration)
 const outside=key==='infirmary'
 const house=w.town.rooms.find(o=>o.id===(outside?'healer':'inn'))
 const eye=outside?mix(v(3.65,1.584,10.19),v(1.24,1.852,9.1),s):mix(v(-.51,1.733,2.26),v(.232,1.592,2.061),s)
 const target=outside?v(-.41,2.725,.27):v(.088,1.315,-1.33)
 return {eye:xf(house.mat,eye),target:xf(house.mat,target),fov:outside?53:72}
}
