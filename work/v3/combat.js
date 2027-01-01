import {DRAWS} from './sheath'
import {v,add,point,planar,angleDiff,abs,max,sin,cos,PI,clamp,hypot,smooth,approach} from './core'
import {interrupt} from './citizens'
import {stepGuards} from './duel'
import {acts} from './fight'
import {flash} from './strikefx'
import {wear} from './poise'
import {DODGES} from './gait'

// Defence and impact. A raised weapon catches blows from the front. Raising it
// just before contact turns the blow aside and leaves the attacker open.
export const PARRY=.23,DODGE=.88,TAP=.19,SAFE=.47
const arc=1.27
// A blow may be left for a dodge or a parry before it has gone out and after it has landed.
const loose=w=>{const s=w.p.swing;if(!s?.act)return false;const A=acts[s.act],u=(w.s.time-s.born)/s.length,[a,b]=A.hit||[A.let-.1,A.let+.06];return u<a-.08||u>b}
export const ready=w=>{
 const p=w.p
 return !p.mount&&!p.air&&(!p.swing||loose(w))&&!p.dodge&&!p.slide&&!p.climb&&!w.timber.held
}
export function shake(w,power){
 const p=w.p,left=p.shake?p.shake.power*clamp(1-(w.s.time-p.shake.born)/.34):0
 p.shake={born:w.s.time,power:clamp(left+power,0,1)}
}
// A steady tremble, for spells that are held. It never adds to itself: shake()
// called every step would climb to full strength within half a second.
export function tremble(w,power){
 const p=w.p,left=p.shake?p.shake.power*clamp(1-(w.s.time-p.shake.born)/.34):0
 if(left<power)p.shake={born:w.s.time,power}
}
// Tapping the guard at a sprint drops into a slide. Otherwise it is a roll.
export function startDodge(w,input={}){
 const p=w.p
 if(ready(w)&&!p.swim&&hypot(p.vx,p.vz)>4.5&&(input.z||0)>.3&&w.s.time>(p.nextDodge||0)){
  const speed=hypot(p.vx,p.vz)
  p.slide={born:w.s.time,x:p.vx/speed,z:p.vz/speed,speed:speed+2.3}
  p.nextDodge=w.s.time+.95;p.guard=false;p.stroll=false;if(p.view===2)p.view=1
  w.fx('scrape',p.eye);w.event('slide',p.id)
  return true
 }
 if(!ready(w)||p.swim||p.stamina<16||w.s.time<(p.nextDodge||0))return false
 let x=input.x||0,z=input.z||0
 if(hypot(x,z)<.2){x=0;z=-1}
 const l=hypot(x,z);x/=l;z/=l
 p.swing=p.deed=null;if(w.cast?.tool===19)w.cast=null
 // Towards the stick one rolls over the shoulder. With the stick at rest one hops back, the face to the
 // enemy; beside an enemy, or seen from one's own eyes, one dashes to the side without turning away.
 const still=hypot(input.x||0,input.z||0)<.2,near=(p.foeNear??99)<7.5&&p.armed!==false&&p.tool<2,kind=still||!p.view&&z<-.6?'hop':Math.abs(x)>Math.abs(z)*1.3&&(near||!p.view)?'dash':'roll',D=DODGES[kind],face0=p.walkYaw??p.yaw,fast=hypot(p.vx,p.vz)>2.8
 const dir=still&&p.view?{x:-sin(face0),z:-cos(face0)}:{x:z*sin(p.yaw)-x*cos(p.yaw),z:z*cos(p.yaw)+x*sin(p.yaw)},face=kind==='roll'?Math.atan2(dir.x,dir.z):kind==='dash'?p.yaw:face0
 p.dodge={kind,fast,born:w.s.time,length:D.t*(fast&&kind==='roll'?.93:1),far:D.far*(fast?1.35:1),...dir,face,act:kind==='roll'?null:kind==='hop'?'hop':dir.x*-cos(face)+dir.z*sin(face)>0?'dashR':'dashL',ahead:z,side:x}
 p.nextDodge=w.s.time+p.dodge.length+.1;p.stamina-=16;p.guard=false;p.stroll=false
 if(p.view===2)p.view=1
 w.fx('swish',p.eye)
 return true
}
export function stepDefence(w,dt,input){
 stepGuards(w,dt)
 const p=w.p,t=w.s.time
 if(p.dodge&&t-p.dodge.born>=p.dodge.length){p.dodge=null;p.lastBlow=t}
 const raise=!!input.guard&&!w.timber.held&&ready(w)&&t>(p.guardBroken||0)
 if(raise&&(p.swing||p.deed)){p.swing=p.deed=null}
 if(raise&&!p.guard){
  p.guardAt=t;p.stroll=false
  if(p.view===2)p.view=1
 }
 p.guard=raise
 p.guardWeight=approach(p.guardWeight||0,raise?1:0,raise?21:12,dt)
}
// Returns the damage that gets through. Zero means avoided or turned aside.
export function defend(w,power,from){
 const p=w.p,t=w.s.time
 if(p.dodge&&t-p.dodge.born<SAFE){w.event('dodged',p.id);return 0}
 if(!p.guard||!from||abs(angleDiff(p.yaw,planar(p,from)))>arc)return power
 const at=add(p.eye,v(sin(p.yaw)*.62,-.24,cos(p.yaw)*.62))
 if(t-p.guardAt<=PARRY&&!from.crush){
  flash(w,at,v(-sin(p.yaw),.4,-cos(p.yaw)),1.45);w.kick=1;w.fx('parry',at,15);w.hook.vibrate?.(28);w.event('parried',from.id||'bolt')
  shake(w,.42);w.halt=.13;p.stamina=clamp(p.stamina+12,0,100)
  if(from.role){
   interrupt(w,from)
   const yaw=planar(p,from)
   from.gust={born:t,x:sin(yaw),z:cos(yaw),strength:.62}
   from.openUntil=t+1.9;from.nextStrike=t+2.05;wear(w,from,55)
   w.say('Parried. '+from.name+' is open!',1.3)
  }
  return 0
 }
 p.stamina-=power*1.35
 flash(w,at,v(-sin(p.yaw),.2,-cos(p.yaw)),.6);w.fx('block',at,6);w.hook.vibrate?.(22);w.event('blocked',from.id||'bolt')
 shake(w,.3)
 if(p.stamina<=0){
  p.stamina=0;p.guard=false;p.guardBroken=t+1.1;w.say('Guard broken.',1.2)
  return power*.6
 }
 return power*(from.crush?.45:.14)
}
// Camera offset for blows and landings, and the wider view of a sprint.
export function cameraFeel(w,eye,target){
 const p=w.p,t=w.s.time,s=p.shake
 if(s){
  const f=(t-s.born)/.34
  if(f<1&&f>=0){
   const k=s.power*(1-f)*(1-f)*.075
   const d=v(sin(t*91.7),sin(t*113.3+1.7),sin(t*79.1+4.2)).multiplyScalar(k)
   eye=add(eye,d);target=add(target,d.multiplyScalar(-1.6))
  }
 }
 // Low slides and rolls take the view down with the body.
 const low=p.dodge?(p.dodge.kind==='roll'?.62:.2)*sin(PI*rolling(p,t)):p.slide?.66*smooth(0,.16,t-p.slide.born)*(1-smooth(SLIDE*.78,SLIDE,t-p.slide.born)):0
 const drop=landing(p,t)*.15+(p.view?low*.32:low)
 return drop?{eye:add(eye,v(0,-drop,0)),target:add(target,v(0,-drop*1.35,0))}:{eye,target}
}
export function landing(p,t){
 const l=p.landed
 if(!l)return 0
 const f=(t-l.at)/.31
 return f<=0||f>=1?0:l.power*sin(PI*smooth(0,1,f**.62))
}
export const rolling=(p,t)=>p.dodge?clamp((t-p.dodge.born)/p.dodge.length):0

// ---- slide, climb and the weapon at the hip
export const SLIDE=.86,DRAW=DRAWS.out
export function stepMotion(w,dt,input){
 const p=w.p,t=w.s.time
 if(p.slide){
  const q=p.slide,f=(t-q.born)/SLIDE
  // Downhill carries the slide on. Letting go of forward ends it early.
  const fall=w.land.floor(p.x,p.z)-w.land.floor(p.x+q.x,p.z+q.z)
  q.speed=max(0,q.speed-(6.4-clamp(fall*15,-5,6))*dt)
  if(f>=1&&fall<.09||q.speed<2.6||p.air||p.swim||f>.3&&(input.z||0)<-.3||f>3)p.slide=null
 }
 if(p.climb&&t-p.climb.born>=p.climb.length){
  const q=p.climb;p.x=q.to.x;p.z=q.to.z;p.y=q.to.y;p.vx=q.dx*2.2;p.vz=q.dz*2.2;p.vy=0;p.air=false;p.climb=null
  p.landed={at:t,power:.26}
 }
 if(p.drawing&&t-p.drawing.born>=drawTime(p)){p.drawing=null}
 if(p.wantHit&&!p.drawing){p.wantHit=false;w.hit()}
}
export function sheathe(w,out=w.p.armed===false){
 const p=w.p
 if(p.drawing||p.swing||p.mount||w.timber.held||p.tool>1||out===(p.armed!==false))return false
 p.armed=out;p.calm=w.s.time;p.drawing={born:w.s.time,out,tool:p.tool};p.stroll=false
 w.fx(out?'unsheathe':'sheathe',p.eye);w.event(out?'draw':'sheathe',p.id)
 return true
}
const drawTime=p=>p.drawing.out?DRAWS.out:DRAWS.home
// 0 with the weapon at the hip, 1 with it ready in the hand.
export function drawn(p,t){
 if(p.tool>1)return 1
 const f=p.drawing?clamp((t-p.drawing.born)/drawTime(p)):1
 return p.armed===false?1-f:f
}
// Look for a ledge ahead, from knee height to just over the head.
export function startClimb(w){
 const p=w.p
 if(p.mount||p.climb||p.swing||p.dodge||p.slide||w.timber.held||p.swim)return false
 const dx=sin(p.yaw),dz=cos(p.yaw)
 let best=null
 for(const reach of [.42,.62,.82])for(const o of w.space.around(p.x+dx*reach,p.z+dz*reach,.12)){
  const top=o.rad?o.y+(o.felled?.65*o.size:o.h):o.y1,rise=top-p.y
  if(o.rad&&!o.stone&&!o.felled||rise<.4||rise>2.02||!w.space.contact(p.x+dx*reach,p.z+dz*reach,p.y+.1,1.2,.14,o))continue
  const to={x:p.x+dx*(reach+.5),z:p.z+dz*(reach+.5),y:top}
  // There must be something to stand on and room to stand.
  if(!w.space.contact(to.x,to.z,top-.06,.08,.12,o))continue
  if(w.space.around(to.x,to.z,.25).some(q=>q!==o&&w.space.contact(to.x,to.z,top+.12,1.45,.22,q)))continue
  if(!best||rise>best.rise)best={rise,to}
 }
 if(!best)return false
 p.climb={born:w.s.time,length:.42+.24*best.rise,rise:best.rise,from:{x:p.x,y:p.y,z:p.z},to:best.to,dx,dz}
 p.vx=p.vz=p.vy=0;p.air=false;p.stroll=false;if(p.view===2)p.view=1
 w.fx('step',p.eye);w.event('climb',p.id)
 return true
}
// Hands take the weight first, then the hips swing over the edge.
export function climbAt(q,t){
 const f=clamp((t-q.born)/q.length),up=smooth(.08,.74,f),over=smooth(.5,1,f)
 return {f,x:q.from.x+(q.to.x-q.from.x)*over,y:q.from.y+(q.to.y-q.from.y)*up,z:q.from.z+(q.to.z-q.from.z)*over}
}
