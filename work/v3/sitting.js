import {v,xf,UP,clamp,lerp,smooth,min,max,abs,sin,cos,hypot,atan2,PI,angleDiff,Quaternion} from './core'
// Sitting down on whatever is made for it: stools, chairs, benches, a bale of hay. He turns round in
// front of it, lowers himself, and rests with his hands on his knees; any step, jump or blow gets him
// up again. high: where the seat is. back: it has one, so there is only one way to sit on it.
const SEATS={stool:{high:.46},barstool:{high:.68},oakstool:{high:.585},chair:{high:.47,back:1},oakchair:{high:.5,back:1},armchair:{high:.54,back:1},oakbench:{high:.5,long:1.15},hay:{high:.49,long:.2}}
const DOWN=.85,UPAGAIN=.62,POSE=.455
export const seatIn=b=>!b.fire&&!b.gone&&b.R[4]>.93&&SEATS[b.spec.name]||null
export const takenBy=(w,b)=>w.folk.find(a=>a.hp>0&&(a.seat>=0||['sit','eat','rest','seating'].includes(a.action))&&hypot(a.x-b.c.x,a.z-b.c.z)<.5&&abs(a.y-w.land.floor(a.x,a.z))<1)
export function sitOn(w,b){
 const q=seatIn(b),p=w.p;if(!q||p.seated||p.mount||p.broom||p.swim||p.air||p.swing||w.hold||w.timber.held||p.stack?.length)return false
 if(takenBy(w,b))return w.say('Somebody sits there.',1.6),false
 const R=b.R,x=atan2(R[2],R[8]),long=q.long,ax=[R[0],R[6]],al=hypot(...ax)||1,dx=p.x-b.c.x,dz=p.z-b.c.z;let yaw=x,at={x:b.c.x,z:b.c.z}
 if(!q.back){
  yaw=atan2(dx,dz)
  if(long){// Across the bench, on the side he comes from, where he stands.
   const s=clamp((dx*ax[0]+dz*ax[1])/al,-long,long),side=Math.sign(dx*sin(x)+dz*cos(x))||1;at={x:b.c.x+ax[0]/al*s,z:b.c.z+ax[1]/al*s};yaw=side>0?x:x+PI}
 }
 const base=b.c.y-b.spec.size[1]/2,ahead=.115
 p.seated={b,yaw,at:w.s.time,up:null,x:at.x+sin(yaw)*ahead,z:at.z+cos(yaw)*ahead,y:base+q.high-POSE,from:{x:p.x,y:p.y,z:p.z,yaw:p.walkYaw??p.yaw},out:{x:at.x+sin(yaw)*.62,z:at.z+cos(yaw)*.62},armed:p.armed!==false,c:b.c.clone()}
 p.vx=p.vz=0;p.armed=false;p.drawing=null;p.walkWeight=0;w.fx('soft',b.c,0);w.event('sit',b.spec.name);return true
}
export function standUp(w){const q=w.p.seated;if(!q||q.up!=null)return;q.up=w.s.time-max(0,1-(w.s.time-q.at)/DOWN)*UPAGAIN;w.fx('soft',q.b.c,0)}
// True while he sits: nothing else moves him then.
export function stepSitting(w,dt,input){
 const p=w.p,q=p.seated;if(!q)return false
 const t=w.s.time,b=q.b,down=clamp((t-q.at)/DOWN),lost=b.gone||b.fire||b.R[4]<.85||hypot(b.c.x-q.c.x,b.c.z-q.c.z)>.22||p.hp<=0||p.mount||p.broom
 if(q.up==null&&(lost||down>.6&&(abs(input?.x||0)+abs(input?.z||0)>.3||p.swing||p.dodge)))standUp(w)
 if(p.view!==9){p.yaw-=dt*(input?.lookX||0)*1.81;p.pitch=clamp(p.pitch+dt*(input?.lookY||0),-1.04,1.13)}
 const rise=q.up==null?0:clamp((t-q.up)/UPAGAIN),k=smooth(0,.62,down),s=smooth(.3,1,down)*(1-smooth(0,.75,rise)),floor=w.land.floor(q.out.x,q.out.z)
 // First round and in front of the seat, then down; the other way he simply rises and takes a step.
 p.x=rise>0?lerp(q.x,q.out.x,smooth(.25,1,rise)):lerp(q.from.x,q.x,k);p.z=rise>0?lerp(q.z,q.out.z,smooth(.25,1,rise)):lerp(q.from.z,q.z,k)
 p.y=rise>0?lerp(q.y,max(floor,q.from.y),smooth(.25,1,rise)):lerp(q.from.y,q.y,smooth(.2,1,down))
 p.walkYaw=q.from.yaw+angleDiff(q.from.yaw,q.yaw)*smooth(0,.7,down);q.s=s;p.vx=p.vz=p.vy=0;p.air=false;p.turning=p.surge=0;p.walkWeight=down<.5&&rise===0?.5*sin(PI*down*2):0;p.stride=(p.stride||0)+dt*1.2*(p.walkWeight||0)
 p.eye.set(p.x+sin(q.yaw)*.05*s,p.y+lerp(1.613,1.235,s),p.z+cos(q.yaw)*.05*s);p.slope=0;w.updateLook()
 p.stamina=min(100,p.stamina+20*dt);p.mana=min(100,p.mana+9*dt);w.focus=null
 if(rise>=1){p.seated=null;p.y=max(floor,p.y-.3);if(q.armed)p.armed=true;p.calm=t}
 return true
}
// What the body does meanwhile (motion.js): sitting down, resting, getting up.
export function sittingPose(w){
 const q=w.p.seated;if(!q)return null;const t=w.s.time
 if(q.up!=null)return {action:'stand',start:q.up,duration:UPAGAIN*.8}
 return t-q.at<DOWN?{action:'seating',start:q.at+.25*DOWN,duration:.75*DOWN}:{action:'rest',start:q.at,duration:1}
}
void xf;void UP;void Quaternion
