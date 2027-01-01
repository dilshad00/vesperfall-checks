import {v,xf,UP,clamp,lerp,smooth,min,max,abs,sin,cos,hypot,atan2,PI,angleDiff,Quaternion} from './core'
// Sitting down on whatever is made for it: stools, chairs, benches, a bale of hay. He turns round in
// front of it, lowers himself, and rests with his hands on his knees; any step, jump or blow gets him
// up again. high: where the seat is. back: it has one, so there is only one way to sit on it.
const SEATS={stool:{high:.46},barstool:{high:.68},oakstool:{high:.585},chair:{high:.47,back:1},oakchair:{high:.5,back:1},armchair:{high:.54,back:1},seat:{high:.485,back:1},stall:{high:.5,back:1},pew:{high:.47,back:1,long:.55},oakbench:{high:.5,long:1.15},hay:{high:.49,long:.2}}
const DOWN=.85,UPAGAIN=.62,POSE=.455
// Benches of any length (form, and low tables) say by their size where one can sit. along: 0 they run from
// side to side, 2 from back to front.
function benchOf(b){const n=b.spec.name,[w,h,d]=b.spec.size;if(n!=='form'&&!(n==='table'&&h<.55))return null;return b.bench??={high:h,long:max(0,max(w,d)/2-.28),along:d>w?2:0}}
export const seatIn=b=>!b.fire&&!b.gone&&b.R[4]>.93&&(SEATS[b.spec.name]||benchOf(b))||null
// Nothing else is meant: a free seat right before him will do, without looking at it exactly.
export function seatNear(w){
 const p=w.p;if(!w.loose||p.mount||p.broom||p.swim||p.air||w.hold||w.timber.held||p.seated)return null
 let best=null,d0=1.45;const sx=sin(p.yaw),sz=cos(p.yaw)
 for(const b of w.loose.near(p.x,p.z,1.9)){
  const q=seatIn(b);if(!q||abs(b.c.y-b.spec.size[1]/2-p.y)>.45)continue
  const x=b.c.x-p.x,z=b.c.z-p.z,l=hypot(x,z),on=(x*sx+z*sz)/(l||1),d=l-(q.long||0)*.8+(1-on)*.35;if(on<.35||d>=d0||takenBy(w,b))continue;d0=d;best={obj:b,type:'thing',pos:b.c.clone(),len:min(l,2.7)}
 }
 return best
}
// Whoever sits down at a table faces it.
const tableBy=(w,at)=>{let best=null,d0=1.25;for(const b of w.loose.near(at.x,at.z,2.2)){if(!/table|board|feast|desk|worktop/.test(b.spec.name)||b.spec.size[1]<.6||b.R[4]<.9)continue;const R=b.R,X=at.x-b.c.x,Z=at.z-b.c.z,u=clamp(X*R[0]+Z*R[6],-b.spec.size[0]/2,b.spec.size[0]/2),t=clamp(X*R[2]+Z*R[8],-b.spec.size[2]/2,b.spec.size[2]/2),x=b.c.x+R[0]*u+R[2]*t,z=b.c.z+R[6]*u+R[8]*t,d=hypot(x-at.x,z-at.z);if(d<d0&&d>.05){d0=d;best={x,z}}}return best}
// Where he stands again: before the seat, or beside it when a table is in the way, or where he came from.
function wayOut(w,at,yaw,from,y){for(const [a,r] of [[0,.62],[.8,.66],[-.8,.66],[PI/2,.7],[-PI/2,.7],[PI,.75]]){const x=at.x+sin(yaw+a)*r,z=at.z+cos(yaw+a)*r;if(w.space.free(x,z,.25)&&abs(w.land.floor(x,z)-y)<.5)return {x,z}}return {x:from.x,z:from.z}}
export const takenBy=(w,b)=>w.folk.find(a=>a.hp>0&&(a.seat>=0||['sit','eat','rest','seating'].includes(a.action))&&hypot(a.x-b.c.x,a.z-b.c.z)<.5&&abs(a.y-w.land.floor(a.x,a.z))<1)
export function sitOn(w,b){
 const q=seatIn(b),p=w.p;if(!q||p.seated||p.mount||p.broom||p.swim||p.air||p.swing||w.hold||w.timber.held||p.stack?.length)return false
 if(takenBy(w,b))return w.say('Somebody sits there.',1.6),false
 const R=b.R,x=atan2(R[2],R[8])+(q.along?PI/2:0),long=q.long,ax=q.along?[R[2],R[8]]:[R[0],R[6]],al=hypot(...ax)||1,dx=p.x-b.c.x,dz=p.z-b.c.z;let yaw=x,at={x:b.c.x,z:b.c.z}
 if(!q.back){
  yaw=atan2(dx,dz)
  if(long){// Across the bench, on the side he comes from, where he stands.
   const s=clamp((dx*ax[0]+dz*ax[1])/al,-long,long),side=Math.sign(dx*sin(x)+dz*cos(x))||1;at={x:b.c.x+ax[0]/al*s,z:b.c.z+ax[1]/al*s};yaw=side>0?x:x+PI}
 }
 if(!q.back){const t=tableBy(w,at);if(t){const a=atan2(t.x-at.x,t.z-at.z);yaw=long?cos(angleDiff(x,a))>=0?x:x+PI:a}}
 else if(long){const s=clamp((dx*ax[0]+dz*ax[1])/al,-long,long);at={x:b.c.x+ax[0]/al*s,z:b.c.z+ax[1]/al*s}}
 const base=b.c.y-b.spec.size[1]/2,ahead=.115
 p.seated={b,yaw,at:w.s.time,up:null,x:at.x+sin(yaw)*ahead,z:at.z+cos(yaw)*ahead,y:base+q.high-POSE,from:{x:p.x,y:p.y,z:p.z,yaw:p.walkYaw??p.yaw},out:wayOut(w,at,yaw,p,p.y),armed:p.armed!==false,c:b.c.clone()}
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
 p.stamina=min(100,p.stamina+20*dt);p.mana=min(100,p.mana+9*dt);w.focus=w.glow=null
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
