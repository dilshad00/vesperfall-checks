import {World} from '../world'
import {Renderer} from '../render'
import {drawWorld,camera,chapters,prepareScene} from '../view'
import {Sound} from '../sound'
import {PI,add,v,clamp} from '../core'
import {mothlight,walking,place,movingCamera} from './mothlight'
import {drawTraveller} from '../wayfarer'
import {animatedPose} from '../motion'
const original=[
 ['pass',91,2.5],['autumn',48,1.65],['sword',31,1.53],
 [0,4.49,5.21],[1,14.13,3.41],[2,17.74,4.8],
 [3,17.02,7.24],[6,24.4,5.84,30],
 [4,5.37,3.89],[5,1.35,2.7],[7,0,7.9],
 ['evening',42,2.04]
]
const canvas=document.querySelector('canvas'),r=new Renderer(canvas),sound=new Sound(true)
let world,shot=-1,frames=0,fps,mix,armed=false
let shots,wood
async function init(rate=24,preset='balanced',feature=false){
 await r.ready
 wood=feature;shots=wood?mothlight:original
 fps=rate;r.configure(preset)
 for(let s of shots){s.first=frames;frames+=Math.round(s[2]*fps);s.end=frames}
 mix=new OfflineAudioContext(2,Math.round(44100*frames/fps),44100)
 sound.start(mix);await sound.ready
 return {frames,seconds:frames/fps,cuts:shots.map(s=>s.first)}
}
function sample(i,skip=false){
 let index=shots.findIndex(s=>i>=s.first&&i<s.end)
 if(index<0)throw Error('Out of reel')
 let info=shots[index],[key,start,seconds,speed=1]=info
 let custom=wood&&typeof key==='string',riding=!wood&&typeof key==='string'
 let now=(i-info.first)/fps
 sound.captureTime=i/fps
 if(shot!==index){
   world=new World();shot=index;world.s.safe=true;armed=false
   if(custom)place(world,key,start)
   else if(riding){
     world.p.mount=key!=='sword'
     world.s.night=key==='evening'
     world.warp(0,start,PI,key==='pass'?-.03:key==='sword'?-.095:-.13)
   }else{
     world.p.mount=false;world.warp(.7,11.8);prepareScene(world,key)
     while(world.s.time+.008333<start)world.step(1/60,{},true)
   }
   world.hook={audio:(name,p)=>{if(armed&&speed===1)sound.fx(name,p)}}
 }
 let w=world
 let desiredTime=(riding||walking(key)?0:start)+now*speed
 while(w.s.time+.008333<desiredTime)w.step(1/60,riding?{z:1}:{},!riding&&!walking(key))
 let shotView=custom?movingCamera(w,key,r.cam.aspect,now,seconds):riding?null:camera(w,key,r.cam.aspect)
 if(!skip)drawWorld(w,r,shotView)
 else{
  // Keep cloth inertia and pose blending continuous after an interrupted render.
  if(shotView?.subject)drawTraveller(w,{draw(){}},shotView.subject)
  if(shotView)for(let a of w.folk){
    if(a.role!=='wolf'&&a.hp>0&&Math.hypot(a.x-shotView.eye.x,a.z-shotView.eye.z)<14) animatedPose(a,w.s.time,(x,z)=>w.land.floor(x,z))
  }
  r.cam.position.copy(shotView?.eye||w.p.eye)
  r.cam.lookAt(shotView?.target||add(w.p.eye,w.forward))
  r.cam.updateMatrixWorld()
 }
 sound.update(r.cam,w.s.zone,w.s.night)
 armed=true
 if(skip)return null
 let error=r.gl.getError()
 if(error||r.lost)throw Error('WebGL code '+error)
 return canvas.toDataURL('image/jpeg',.942).split(',')[1]
}
async function soundtrack(){
 let buf=await mix.startRendering()
 let a=buf.getChannelData(0),b=buf.getChannelData(1),out=new Int16Array(buf.length*2)
 for(let i=0;i<buf.length;i++){
  let gain=clamp((buf.length-i)/47600)*clamp(i/6400)*1.93
  out[i*2]=Math.round(clamp(a[i]*gain,-.998,.998)*32767)
  out[i*2+1]=Math.round(clamp(b[i]*gain,-.998,.998)*32767)
 }
 let bytes=new Uint8Array(out.buffer),chunk=3*5000,res=''
 for(let i=0;i<bytes.length;i+=chunk)res+=btoa(String.fromCharCode(...bytes.subarray(i,i+chunk)))
 return res
}
window.reel={init,sample,soundtrack}
