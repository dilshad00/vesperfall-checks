import {v,add,xf,planar,sin,cos,max,smooth,PI,dist,angleDiff,clamp,approach} from './core'
import {pose,drawPerson} from './motion'
import {drawTraveller} from './wayfarer'
// Behind an open page the world stands still, but who you talk to does not: they
// turn to you, blink and speak. Nothing here changes the world. A stand-in is
// drawn in place of the person, with a clock of its own.
const clear=(w,a,b,most=.86)=>{for(let i=0;i<=9;i++){const k=i/9*most,x=a.x+(b.x-a.x)*k,y=a.y+(b.y-a.y)*k,z=a.z+(b.z-a.z)*k;if(y<w.land.floor(x,z)+.2)return false;if(w.space.around(x,z,.12).some(o=>!o.body&&w.space.contact(x,z,y-.12,.24,.12,o)))return false}return true}
const settle=(w,head,yaw,far,lift,turns,side=0)=>{const open=eye=>{if(!side)return true;const f=head.clone().sub(eye);return clear(w,eye,head.clone().add(v(-f.z*side,0,f.x*side)),1)};for(const strict of side?[1,0]:[0])for(const d of strict?[far,far*.8]:[far,far*.72,far*.5])for(const q of turns){const eye=v(head.x+sin(yaw+q)*d,head.y+lift*d,head.z+cos(yaw+q)*d);if(clear(w,eye,head)&&(!strict||open(eye)))return eye}const d=far*.5;return v(head.x+sin(yaw)*d,head.y+lift*d,head.z+cos(yaw)*d)}
// Puts `at` in the picture at sx, sy (-1 to 1) as seen from eye.
function frame(eye,at,sx,sy,fov,aspect){const f=at.clone().sub(eye),d=f.length();f.normalize();const right=v(-f.z,0,f.x).normalize(),up=right.clone().cross(f),h=Math.tan(fov*PI/360)*d;return at.clone().addScaledVector(right,-sx*h*aspect).addScaledVector(up,-sy*h)}
export function speaker(w,o){
 const plain=!o.undead&&!o.abed&&!o.fall&&o.role!=='wolf',seated=o.seat>=0||!!o.actionLocked&&/^(rest|eat|warm|kneel|toast)$/.test(o.action),yaw=planar(o,w.p),from=o.yaw||0
 const ghost=plain?{...o,flash:0,look:null}:null;if(ghost&&!seated)Object.assign(ghost,{action:'idle',actionLocked:false,gait:0,run:0,speed:0,carry:null,dish:null,start:0,basket:0})
 const ground=(x,z)=>w.land.floor(x,z);let head;try{const p=pose(ghost||o,w.s.time,ground);head=xf(p.bones[2],v(0,.09,0))}catch{}if(!head||!Number.isFinite(head.y))head=v(o.x,(o.y||0)+1.6,o.z)
 let eye=null,say=0,last=0
 const face=()=>{const lie=!plain;return eye||(eye=settle(w,head,yaw,lie?2.1:1.42,lie?.25:.03,[.3,-.3,.62,-.62,0,1,-1],.62))}
 return {talk:1,sx:-.4,view(aspect,live){
  const wide=aspect>1,fov=wide?37:this.sx>0?62:44,e=face(),dt=clamp(live-last,0,.1);last=live;say=approach(say,this.talk,5,dt)
  if(ghost){if(!seated)ghost.yaw=from+angleDiff(from,yaw)*smooth(0,.5,live);ghost.talking=say;ghost.look=e.clone()}
  return {eye:e,target:frame(e,head,wide?this.sx:this.sx>0?.45:0,wide?.34:this.sx>0?.5:.42,fov,aspect),fov,focusDistance:e.distanceTo(head),live,host:ghost?o:null,stand:r=>drawPerson(r,ghost,w.s.time+live,ground)}
 }}
}
// The traveller as others see them, for the bag.
export function mirror(w){
 const p=w.p,yaw=p.walkYaw??p.yaw,y=p.air||p.broom?w.land.floor(p.x,p.z):p.y??w.land.floor(p.x,p.z),walker={seed:6,role:'wayfarer',duration:1,start:0,hp:100},mid=v(p.x,y+.98,p.z);let eye=null,face=0
 return {spin:0,side:0,view(aspect,live){
  const wide=aspect>1,fov=wide?43:66;if(!eye){eye=settle(w,mid,yaw,3.15,.09,[.22,-.22,.8,-.8,1.5,-1.5,PI]);face=planar(p,eye)}
  const subject={x:p.x,y,z:p.z,yaw:face+.28+this.spin,gait:0,stride:0,speed:0,stepLength:0,wield:p.tool,drawn:p.armed===false?0:1,action:'walk'}
  return {eye,target:frame(eye,mid,wide?this.side:.42,wide?0:.36,fov,aspect),fov,subject,focusDistance:eye.distanceTo(mid),live,draw(w,r,s){const was=w.walker,t=w.s.time,hand=w.castHand;w.walker=walker;w.s.time=t+live;try{drawTraveller(w,r,s)}finally{w.walker=was;w.s.time=t;w.castHand=hand}}}
 }}
}
