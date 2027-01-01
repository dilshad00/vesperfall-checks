import {clamp,smooth,lerp,abs,min,hypot,atan2,angleDiff,approach,turn,PI} from './core'
import {hostile} from './citizens'
import {strideFor} from './gait'
// The state of the traveller's body, once every step. What it looks like is told by gait.js.
// ------------------------------------------------------------- one step of the state
export function stepGait(w,dt,{run,actual,moved,turnTo=null}){
 const p=w.p,t=w.s.time,before=p.walkYaw??p.yaw,meant=hypot(p.vx,p.vz),busy=p.swing?.act||p.deed,s=p.swing
 // Is there somebody to be ready for?
 if(w.number%10===0){let near=99;if(p.tool<2&&p.armed!==false&&!p.mount&&!p.broom)for(const a of w.folk)if(a.hp>0&&!a.fall&&hostile(w,a))near=min(near,hypot(a.x-p.x,a.z-p.z));p.foeNear=near}
 if(busy)p.lastBlow=t
 const wary=!p.swim&&!p.air&&p.tool<2&&p.armed!==false&&((p.foeNear??99)<7.5||t-(p.lastBlow??-9)<1.1),strafing=!p.mount&&!p.broom&&(p.guard||p.raised>.08||w.cast||p.deed||p.tool>1&&s||wary&&!run&&(p.foeNear??99)<7.5&&actual<4)
 p.ready=approach(p.ready||0,wary&&!(run&&actual>3.9)?1:0,wary?7:3.2,dt)
 let to=before,rate=0
 if(p.dodge){to=p.dodge.face;rate=p.dodge.kind==='roll'?17:9}
 else if(busy){}
 else if(turnTo!=null){to=turnTo;rate=14}
 else if(strafing||p.stoop||p.tying||w.hold||w.timber.held||p.slide){to=p.slide?atan2(p.slide.x,p.slide.z):p.yaw;rate=12}
 else if(actual>.25||meant>.9){to=atan2(p.vx,p.vz);rate=lerp(7.5,10.5,smooth(1,4.5,actual))}
 else if(!p.view){to=p.yaw;rate=9}
 else{
  // Standing, the feet stay where they are until the eye has gone far enough round.
  const off=angleDiff(before,p.yaw);if(abs(off)>1.05)p.pivoting=true;if(abs(off)<.07)p.pivoting=false;if(p.pivoting){to=p.yaw;rate=4.6}
 }
 // Turning has weight: it starts softly and ends softly.
 const off=angleDiff(before,to),want=rate?clamp(off*(rate>11?14:9),-rate,rate):0;p.spin=approach(p.spin||0,want,rate>11?30:20,dt);if(!rate)p.spin=0
 let by=p.spin*dt;if(abs(by)>abs(off)&&by*off>0){by=off;p.spin*=.5}
 if(!busy)p.walkYaw=before+by
 const turned=angleDiff(before,p.walkYaw)/dt,pivot=p.pivoting&&actual<.25&&meant<.9&&!busy&&!p.dodge?1:0
 p.pivot=approach(p.pivot||0,pivot,9,dt)
 // The way one goes, seen from the body. When standing it stays as it was.
 if(actual>.3){const way=angleDiff(p.walkYaw,atan2(p.vx,p.vz));p.going=turn(p.going||0,way,dt*(abs(p.going||0)>.02?11:20));p.going=angleDiff(0,p.going)}
 else if(pivot){if((p.walkWeight||0)<.12||abs(abs(p.going||0)-PI/2)<.01)p.going=turned>0?PI/2:-PI/2}else p.going=turn(p.going||0,0,dt*4)
 const far=strideFor(actual,p.going);p.stepLength=approach(p.stepLength||far,pivot?.34:far,7,dt)
 p.stride=(p.stride||0)+(pivot?1.35*dt:moved/p.stepLength)
 p.walkWeight=approach(p.walkWeight||0,pivot?.62:clamp(actual/.7),actual>.2?13:9,dt)
 p.turning=approach(p.turning||0,clamp(turned,-5,5),7,dt)
 p.surge=approach(p.surge||0,clamp((actual-(p.pace||0))/dt/10,-1,1),7,dt);p.pace=actual
 p.rush=approach(p.rush||0,run&&actual>(p.mount?8.6:4.4)?1:0,3.4,dt)
 // Steel has weight: it stays behind when the body turns, dips when a foot lands, and comes to rest.
 const h=p.heft??={a:0,e:0,y:0,va:0,ve:0},n=2,q=dt/n,A0=clamp(-turned*.075,-.5,.5),E0=clamp(p.air?-p.vy*.045:-(p.surge||0)*.16,-.35,.35)
 for(let i=0;i<n;i++){h.va+=((A0-h.a)*95-h.va*12.5)*q;h.a+=h.va*q;h.ve+=((E0-h.e)*120-h.ve*13)*q;h.e+=h.ve*q}
}
