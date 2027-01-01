import {aimGrave,exhume} from './remains'
import {v,add,sub,scale,at,lerp,clamp,min,max,hypot,smooth,sin,cos,PI,TAU,dist,Quaternion,Matrix4,align,mix} from './core'
import {specOf,hurt,outrage} from './things'
import {prop} from './props'
import {heartOf} from './fauna'
import {GRASP} from './equipment'
import {orient,push} from './physics'
import {upTo,way,shoulderAt,chestAt,sides,bodyPins} from './carry'
// Carrying. Hands reach a few steps and drag what is too heavy to lift. The
// Grasp spell does the same from across a room and throws much harder.
export function corpseRay(w,eye,d,far){
 let best=null,t0=far
 for(const a of w.folk){
  if(!a.fall||a.wrapped||dist(a,eye)>far+1.5)continue
  if(a.fall.under)continue
  a.fall.points.forEach((p,i)=>{if(w.land.floor(p[0],p[2])>p[1]+.09)return;const x=p[0]-eye.x,y=p[1]-eye.y,z=p[2]-eye.z,t=x*d.x+y*d.y+z*d.z;if(t>.2&&t<t0&&x*x+y*y+z*z-t*t<.045){t0=t;best={a,i,t}}})
 }
 return best
}
// What the crosshair rests on, among loose things and the fallen.
export function lookAtThings(w,far){
 const l=w.loose;if(!l)return null
 const eye=w.p.eye,d=w.forward,q=l.ray(eye,d,far),c=corpseRay(w,eye,d,far)
 w.aim=q
 if(c&&(!q||c.t<q.t)){const p=c.a.fall.points[c.i],pos=v(...p);if(w.space.line(eye,pos,.01,null,true))return {type:'corpse',obj:c.a,part:c.i,pos,len:c.t}}
 const g=w.s.zone?null:aimGrave(w,eye,d,min(far,5));if(g&&(!q||g.len<q.t))return g
 if(q&&w.space.line(eye,q.p,.008,q.b.box,true))return {type:'thing',obj:q.b,pos:q.p,len:q.t}
 return null
}
export function grab(w,t,mind=false){
 if(t.type==='remains'){const a=exhume(w,t.obj);if(!a)return;t={type:'corpse',obj:a,part:[1,2,0].includes(t.part)?t.part:1,len:t.len}}
 const p=w.p
 if(p.mount&&!mind){w.ride()}
 if(p.view===2){p.view=1;p.stroll=false}
 const h=w.hold={type:t.type,mode:mind?'mind':'hand',born:w.s.time,yaw:p.yaw}
 if(t.type==='thing'){
  const b=h.b=t.obj;w.loose.wake(b);w.loose.held=h;b.owner='player';b.fire&&!mind&&p.hp>8&&w.hitPlayer(3)
  h.drag=!!t.drag;h.shoulder=!mind&&!t.drag&&!!b.spec.carcass&&b.spec.mass>9&&b.spec.mass<150;h.from=b.c.clone();h.down=null;h.q=new Quaternion().copy(b.q);h.heavy=!h.shoulder&&b.spec.mass>(mind?90:17);h.dist=mind?clamp(t.len,2.1,3.3)+b.rad*.35:.72+b.rad*.75
  w.fx(mind?'spell':'soft',b.c)
  if(!mind)w.say(h.shoulder?b.spec.title:h.heavy?b.spec.title+' · Dragging':b.spec.title,1)
 }else{
  h.a=t.obj;h.drag=!!t.drag;h.part=t.drag?limbNear(t.obj,p):t.part;h.shoulder=!mind&&!t.drag;h.down=null;h.from=t.obj.fall.points.map(q=>[...q]);h.dist=mind?2.6:1.15;h.heavy=!mind;const f=t.obj.fall;f.rest=false;f.life=0;f.quiet=0
  if(!mind)w.say(t.obj.name+(h.drag?' · Dragging':''),1)
 }
 w.event('grab',h.b?.id||h.a.id)
}
// One drags by whatever hand or foot lies nearest.
const limbNear=(a,p)=>[5,8,11,14].map(i=>[i,a.fall.points[i]]).filter(q=>q[1]).sort((a,b)=>hypot(a[1][0]-p.x,a[1][2]-p.z)-hypot(b[1][0]-p.x,b[1][2]-p.z))[0]?.[0]??1
// Laid down with care the first time, let go at once the second.
export function putDown(w){const h=w.hold;if(!h)return;if(!h.shoulder||h.down!=null||upTo(w,h)<.9)return release(w);h.down=w.s.time;if(h.b){const {F,P}=sides(w.p);h.from=P.addScaledVector(F,.95);h.from.y=w.land.floor(h.from.x,h.from.z)+h.b.spec.size[1]*.5}}
export function release(w,toss=false){
 const h=w.hold;if(!h)return
 if(h.a?.fall)h.a.fall.pins=null
 w.hold=null;if(w.loose)w.loose.held=null
 const mind=h.mode==='mind',d=w.forward,s=w.s.time
 if(h.b&&!h.b.gone){
  const b=h.b;b.still=0;b.thrown=b.freed=s
  if(toss){
   const m=b.spec.mass,k=mind?clamp(26/m**.16,9,19):clamp(17/m**.42,1.9,11.5)
   b.vx=b.vx*.3+d.x*k;b.vy=b.vy*.3+d.y*k+(mind?.6:1.5);b.vz=b.vz*.3+d.z*k;b.wx+=d.z*(mind?5:3);b.wz-=d.x*(mind?5:3);b.hitId=null
   w.fx(mind?'gale':'swish',b.c)
  }
 }else if(h.a?.fall&&toss){h.a.fall.shove={x:d.x*(mind?11:3.2),y:mind?3.6:1.4,z:d.z*(mind?11:3.2)};w.fx('swish',w.p.eye)}
}
export function stepHold(w,dt){
 const h=w.hold;if(!h)return
 const p=w.p,mind=h.mode==='mind',goal=add(p.eye,scale(w.forward,h.dist))
 if(p.view){goal.y-=.1}
 if(!mind){goal.y-=.24;goal.y=max(goal.y,w.land.floor(goal.x,goal.z)+(h.b?h.b.spec.size[1]*.5:.12))}
 else goal.y=max(goal.y+.12,w.land.floor(goal.x,goal.z)+1.05)
 // Dragged along the ground: the hand is low, and falls behind as soon as one walks.
 if(h.drag&&!mind){const sp=hypot(p.vx||0,p.vz||0),at0=h.b?h.b.c:v(...h.a.fall.points[h.part]);h.way??=v(at0.x-p.x,0,at0.z-p.z).normalize();if(sp>.25)h.way.lerp(v(-p.vx/sp,0,-p.vz/sp),min(1,dt*3.2)).normalize();const far=h.b?.5+h.b.rad*.6:.5;goal.set(p.x+h.way.x*far-cos(p.yaw)*.2,0,p.z+h.way.z*far+sin(p.yaw)*.2);goal.y=w.land.floor(goal.x,goal.z)+(h.b?h.b.spec.size[1]*.5+.12:.74)}
 h.goal=goal
 if(mind){p.mana-=5.4*dt;if(p.mana<=0){p.mana=0;release(w);return w.say('Your focus slips.',1.2)}}
 if(h.shoulder&&h.down!=null&&upTo(w,h)<=.02)return release(w)
 if(h.a&&h.shoulder){const f=h.a.fall;if(!f)return release(w);f.rest=false;f.life=0;f.pins=bodyPins(w,h);f.drift=[(p.vx||0)/60,(p.vz||0)/60];return}
 if(h.a){
  const f=h.a.fall;if(!f)return release(w)
  f.rest=false;f.life=0;f.pull={i:h.part,p:goal,k:mind?.34:h.drag?.4:.24};const q=f.points[h.part]
  if(hypot(q[0]-goal.x,q[1]-goal.y,q[2]-goal.z)>(mind?5:h.drag?2.8:2.3))release(w);return
 }
 const b=h.b;if(b.gone)return release(w)
 if(h.shoulder){
  // A deer lies across both shoulders, its legs in the hands.
  const u=upTo(w,h),S=shoulderAt(p,0),{F,R}=sides(p);S.addScaledVector(R,-.2).addScaledVector(F,-.27);S.y+=.04;const mid=heartOf(b.spec.carcass).clone().applyQuaternion(b.q);mid.y=0;const arms=chestAt(p,.15).sub(mid),q=way(u,h.from,arms,S.sub(mid))
  for(const [k,a] of [['x',q.x-b.c.x],['y',q.y-b.c.y],['z',q.z-b.c.z]])b['v'+k]=lerp(b['v'+k],clamp(a*14,-7,7),.45);b.vy+=9.81*dt;b.still=0
  const want=new Quaternion().setFromAxisAngle(v(0,1,0),p.yaw+PI/2),e=want.multiply(b.q.clone().invert());if(e.w<0){e.x*=-1;e.y*=-1;e.z*=-1}const g=.25*smooth(.3,.6,u);b.wx+=(e.x*12-b.wx)*g;b.wy+=(e.y*12-b.wy)*g;b.wz+=(e.z*12-b.wz)*g;return
 }
 const x=goal.x-b.c.x,y=goal.y-b.c.y,z=goal.z-b.c.z,far=hypot(x,y,z)
 if(far>(mind?6:2.1)+b.rad)return release(w)
 // It rises gently at first, then follows the hand.
 const m=b.spec.mass,cap=(mind?1500:285)*dt/m,quick=mind?1.6+5.9*smooth(.1,.9,w.s.time-h.born):7.5,want=min(1,quick/max(.01,far*11))*11
 let ax=(x*want-b.vx)*.42,ay=(y*want-b.vy)*.42+9.81*dt,az=(z*want-b.vz)*.42;const l=hypot(ax,ay,az),k=l>cap?cap/l:1
 b.vx+=ax*k;b.vy+=ay*k;b.vz+=az*k;b.still=0
 // Keep the side that faced the traveller turned towards them.
 const turn=new Quaternion().setFromAxisAngle(v(0,1,0),p.yaw-h.yaw).multiply(h.q),e=turn.multiply(b.q.clone().invert());if(e.w<0){e.x*=-1;e.y*=-1;e.z*=-1}
 const g=h.heavy&&!mind?.02:.2,wob=mind?.5:0,t=w.s.time
 b.wx+=(e.x*14+wob*sin(t*1.7)-b.wx)*g;b.wy+=(e.y*14+wob*cos(t*1.3)-b.wy)*g;b.wz+=(e.z*14+wob*sin(t*2.1)-b.wz)*g
}
export const burden=w=>{const h=w.hold;return !h||h.mode==='mind'?1:h.shoulder?upTo(w,h)<.7?.12:h.a?1:.9:h.a?.45:clamp(1.08-h.b.spec.mass/75,.4,1)}
// A turning band of light round whatever is held by magic.
export function drawHold(w,r){
 const h=w.hold;if(!h||h.mode!=='mind')return
 const c=h.b?h.b.c:v(...h.a.fall.points[0]),R=(h.b?h.b.rad:.8)*.86+.1,t=w.s.time
 for(let i=0;i<22;i++){const a=i*2.399+t*1.5,y=1-2*((i*.618+t*.05)%1),s=Math.sqrt(1-y*y)*R,q=v(c.x+sin(a)*s,c.y+y*R,c.z+cos(a)*s);r.draw(prop('air'),at(q,0,0,0,.009+.008*sin(t*5+i)**2),q,.05,0,false)}
}
