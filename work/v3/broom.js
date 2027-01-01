import {v,at,add,sub,mul,scale,xf,align,sin,cos,abs,min,max,hypot,atan2,clamp,lerp,smooth,approach,turn,angleDiff,rng,tint,blend,PI,TAU,Z,UP,Matrix4} from './core'
import {Mesh,MAT as M} from './mesh'
import {rooms} from './rooms'
import {shore} from './layout'
import {shake} from './combat'
import {splash} from './water'
import {pose} from './motion'
import {waterNow} from './flood'
import {skyFly,endFlight,blink,skyBody,glideOf} from './ascend'
// The flying broom. Look where you want to go and push forward: the broom comes
// round after the view, banks into the turn and gathers speed in a dive. The
// flight is a handful of damped springs, so nothing ever starts or stops dead.
export const MOUNT=.78,CRUISE=13,RACE=25,HOVER=.5,CEILING=72
// Everything that is drawn from is kept twice, as it was and as it is, because
// the screen shows moments between two steps of the world.
const kept=['x','y','z','camY','yaw','pitch','roll','lean','spin','camYaw','camPitch','tilt','dist','side','lift','fov','rush','eyes']
const still=b=>{b.was={};for(const k of kept)b.was[k]=b[k]}
const between=(b,f)=>{const o={},q=b.was;for(const k of kept)o[k]=/aw$/.test(k)?q[k]+angleDiff(q[k],b[k])*f:lerp(q[k],b[k],f);return o}
// ------------------------------------------------------------- getting on, off
export function callBroom(w){
 const p=w.p
 if(p.broom)return leaveBroom(w)
 if(w.s.zone)return w.say('The broom only answers under the open sky of the vale.')
 if(p.climb||p.swing)return
 const o=w.town.rooms.find(o=>!o.fallen&&abs(p.x-o.mid.x)<o.hx&&abs(p.z-o.mid.z)<o.hz&&p.y<o.floor+3)
 if(o)return w.say('There is no room to fly in here.')
 if(w.timber.held)w.timber.release(false)
 p.mount=false;p.stroll=false;p.dodge=p.slide=null;p.guard=false;p.guardWeight=0
 const speed=hypot(p.vx,p.vz)
 const b=p.broom={born:w.s.time,view:p.view,speed:min(speed,6),x:p.x,y:p.y,z:p.z,yaw:p.walkYaw??p.yaw,pitch:0,roll:0,lean:0,spin:0,spinAt:null,yawRate:0,pitchRate:0,camY:p.y,rise:p.air?p.vy*.4:0,kick:0,boost:0,
  camYaw:p.yaw,camPitch:w.pitch,camYawRate:0,camPitchRate:0,tilt:0,dist:3.2,side:0,lift:0,fov:58,rush:0,mode:p.broomView||0,eyes:p.broomView===2?1:0,wake:0,line:0}
 still(b);p.view=1;p.air=false;p.vy=0;p.swim=false
 if(p.tool<2||p.tool===12)p.armed=false
 w.trail=[];w.foam=[[],[]];w.lines=[]
 gather(w);w.fx('broom',p.eye,0);w.hook.vibrate?.(18);w.event('broom','up');w.hook.changed?.()
}
export function leaveBroom(w){
 const p=w.p,b=p.broom;if(!b)return
 if(b.sky)return endFlight(w)
 p.broom=null;p.view=b.view||1;w.viewBack=b.view===0?{at:w.s.time+.9}:null;p.air=true;p.vy=max(1.6,min(3,b.rise));p.vx*=.55;p.vz*=.55;p.walkYaw=b.yaw
 scatter(w,b);w.fx('unbroom',p.eye,0);w.fx('heal',v(p.x,p.y+.15,p.z),12);w.event('broom','down');w.hook.changed?.()
}
// ------------------------------------------------------------- loose straws
// They fly in to form the tail, and burst apart again at the end.
const tail=(b,p,back=1.05)=>v(p.x-sin(b.yaw)*back,p.y+.86,p.z-cos(b.yaw)*back)
function gather(w){
 if(w.silent)return
 const p=w.p,b=p.broom;w.straws=[];for(let i=0;i<44;i++){const a=Math.random()*TAU,q=.8+1.5*Math.random();w.straws.push({p:v(p.x+sin(a)*q,p.y+.1+1.5*Math.random(),p.z+cos(a)*q),v:v(),a:Math.random()*6,b:Math.random()*6,s:5*(Math.random()-.5),l:.24+.3*Math.random(),born:w.s.time+.22*Math.random(),life:.62,home:1})}
}
function scatter(w,b){
 if(w.silent)return
 const p=w.p,c=tail(b,p,.95);w.straws=[];for(let i=0;i<64;i++){const u=()=>Math.random()-.5;w.straws.push({p:v(c.x+u()*.4,c.y+u()*.4,c.z+u()*.5),v:v(p.vx*.35+u()*3.4,.4+u()*2.8,p.vz*.35+u()*3.4),a:u()*6,b:u()*6,s:u()*9,l:.22+.34*Math.random(),born:w.s.time,life:1.1+1.1*Math.random()})}
}
export function stepStraws(w,dt){
 const l=w.straws;if(!l?.length)return
 const t=w.s.time,b=w.p.broom
 for(const s of l){
  s.a+=s.s*dt;s.b+=s.s*.7*dt
  if(s.home&&b){const f=clamp((t-s.born)/s.life),c=tail(b,w.p);s.p.lerp(c,1-(1-f)**(dt*14))}
  else{s.v.multiplyScalar(1-1.5*dt);s.v.y-=2.6*dt;s.p.addScaledVector(s.v,dt);const g=w.land.floor(s.p.x,s.p.z)+.02;if(s.p.y<g){s.p.y=g;s.v.multiplyScalar(.2);s.s*=.8}}
 }
 w.straws=l.filter(s=>t-s.born<s.life)
}
// ------------------------------------------------------------- the solid world
const inverse=new WeakMap()
const local=(o,x,z)=>{let m=inverse.get(o);if(!m){m=o.mat.clone().invert();inverse.set(o,m)}return v(x,o.floor,z).applyMatrix4(m)}
// Roofs are not walls, so walkers never needed them. A flyer does.
function roofAt(w,x,z,y){
 for(const o of w.town.rooms){
  if(o.fallen||abs(x-o.mid.x)>o.hx+14||abs(z-o.mid.z)>o.hz+14)continue
  const R=rooms[o.type],q=local(o,x,z)
  if(o.type==='court'){if(abs(q.x)<17&&q.z<11&&q.z>-14)return {top:o.floor+37,eave:o.floor+R.H-1};continue}
  const a=R.w+.55,c=R.d+.55;if(abs(q.x)>a||abs(q.z)>c)continue
  if(R.tall)return {top:o.floor+R.tall+2.2,eave:o.floor+R.tall*.6}
  const eave=o.floor+R.H+(R.U||0);return {top:eave+(R.R||0)*(1-abs(q.x)/a)+.25,eave:eave-.5}
 }
 return null
}
// What lies under the broom, and what hangs over it.
export function bounds(w,x,z,y){
 let low=w.space.support({x,y:y+.3,z},.3),high=1e9
 const q=waterNow(x,z);if(q&&q.y>low)low=q.y
 const r=roofAt(w,x,z,y);if(r)if(y>r.eave)low=max(low,r.top);else high=r.eave-2.1
 return {low,high,water:q&&q.y>=low-.01?q:null}
}
// ------------------------------------------------------------- flight
const spring=(rate,gap,k,dt,limit=9)=>{const want=clamp(gap*k,-limit,limit);return approach(rate,want,k*3.4,dt)}
export function fly(w,dt,input){
 if(w.p.broom.sky)return skyFly(w,dt,input)
 const p=w.p,b=p.broom,t=w.s.time,age=t-b.born,on=smooth(.3,MOUNT,age);still(b)
 // ---- hands: the look sets the course, the stick sets the pace
 const x=input.x||0,z=input.z||0
 p.yaw-=dt*((input.lookX||0)*1.9+x*(1.75+.35*b.boost));p.pitch=clamp(p.pitch+dt*(input.lookY||0),-1.04,1.13);p.slope=0
 const push=clamp(z),race=on>.9&&push>.3&&!!input.run
 b.boost=approach(b.boost,race?1:0,race?2.2:1.3,dt)
 if(race&&!b.racing){b.kick=1;w.fx('surge',p.eye,0);w.hook.vibrate?.(22);w.event('broom','race')}
 b.racing=race;b.kick=approach(b.kick,0,2.6,dt)
 // Gravity helps on the way down and has to be paid for on the way up.
 let want=on*(push>.05?lerp(CRUISE*push,RACE,b.boost):z<-.2?-3.2:0);if(want>2)want+=sin(b.pitch)*(b.pitch>0?13:6)
 if(input.guard)want*=.3
 b.speed=approach(b.speed,want,want>b.speed?1.05+1.7*b.kick:push>.05?.7:1.35,dt)
 const s=clamp(b.speed/RACE,0,1.25),fast=smooth(1.5,11,b.speed)
 // Keep inside the country that has been built.
 const out=max(p.x-shore(p.z)-120,0)
 if(out>0){const home=-PI/2;p.yaw=turn(p.yaw,home,dt*2.6);if((w.until||0)<t)w.say('Only sea lies out there. The wind turns you back.',2)}
 // ---- the broom follows the view
 b.yawRate=spring(b.yawRate,angleDiff(b.yaw,p.yaw),lerp(4.4,3.1,s),dt,2.5);b.yaw+=b.yawRate*dt
 const now=bounds(w,p.x,p.z,p.y),ahead=.42,X=p.x+p.vx*ahead,Zz=p.z+p.vz*ahead,next=b.speed>3?bounds(w,X,Zz,p.y+.4):now
 const floor=now.low+HOVER,rising=next.low+HOVER-p.y,air=p.y-floor
 b.nose=approach(b.nose||0,input.up?.5:0,4,dt)
 let aim=max(-1.05,p.pitch-b.nose)*fast
 // Near the ground the nose comes up by itself and follows the slope.
 if(next.low-now.low<9&&rising>-3)aim=min(aim,lerp(clamp(-rising/max(3,b.speed*ahead),-.95,.6),1.2,smooth(.6,7,-rising)))
 if(p.y>now.low+CEILING-9)aim=max(aim,lerp(-.7,.1,smooth(-9,0,p.y-now.low-CEILING)))
 b.pitchRate=spring(b.pitchRate,aim-b.pitch,lerp(5,3.8,s),dt,2.2);b.pitch=clamp(b.pitch+b.pitchRate*dt,-1.15,1.2)
 b.rise=approach(b.rise,((input.up?1:0)*(6.2-1.5*s)-(input.guard?5.2:0))*on,4.2,dt)
 const flat=cos(b.pitch)*b.speed,want3=v(sin(b.yaw)*flat,-sin(b.pitch)*b.speed+b.rise,cos(b.yaw)*flat)
 // The hop into the saddle.
 if(age<MOUNT)want3.y+=3.7*sin(PI*clamp(age/.62))*(age<.31?1:.1)
 p.vx=approach(p.vx,want3.x,lerp(9,5.2,s),dt);p.vz=approach(p.vz,want3.z,lerp(9,5.2,s),dt);p.vy=approach(p.vy,want3.y,7,dt)
 const px=p.x,pz=p.z,go=hypot(p.vx,p.vz)*dt
 let moved=w.space.move(p,p.vx*dt,p.vz*dt,.34)
 let under=bounds(w,p.x,p.z,p.y)
 // A wall that only shows from the air, such as a gable or a keep.
 if(under.low-p.y>2.4){p.x=px;p.z=pz;moved=0;under=now}
 if(go>.09&&moved<go*.5){
  if(b.speed>7&&t-(b.bumped||-9)>.5){b.bumped=t;shake(w,clamp(b.speed/26,.2,.7));w.fx('thump',p.eye,6);w.hook.vibrate?.(40)}
  b.speed*=1-5*dt
 }
 p.y+=p.vy*dt
 // Up a cliff the broom climbs the face. It is never thrown to the top of it.
 const steep=under.low+.06-p.y;if(steep>.2){const f=.2/steep;p.x=px+(p.x-px)*f;p.z=pz+(p.z-pz)*f;under=bounds(w,p.x,p.z,p.y);p.y+=min(.2,max(0,under.low+.06-p.y));b.rise=approach(b.rise,8,6,dt);b.speed*=1-1.1*dt}
 const soft=under.low+HOVER*(age<MOUNT?smooth(0,.4,age):1)
 if(p.y<soft){p.y=max(under.low+.06,approach(p.y,soft,13,dt));if(p.vy<0)p.vy=approach(p.vy,0,16,dt)}
 // Under an eave the rider ducks, quickly but never in one step.
 if(p.y>under.high){p.y=max(soft,under.high,p.y-.085);p.vy=min(0,p.vy)}
 // ---- the body
 if(b.spinAt!=null){const f=(t-b.spinAt)/.72;b.spin=f>=1?0:TAU*smooth(0,1,f)*b.spinWay;if(f>=1){b.spinAt=null;b.was.spin=0}}
 b.roll=approach(b.roll,clamp(-b.yawRate*(.2+.36*fast),-1.02,1.02),6.2,dt)
 b.lean=approach(b.lean,clamp(fast*.62+.38*smooth(10,24,b.speed)+.12*b.kick),3.6,dt)
 b.x=p.x;b.y=p.y;b.z=p.z;b.camY=approach(b.camY,p.y+p.vy*.05,11,dt)
 // ---- the camera: quick to look, slow to follow
 b.camYawRate=spring(b.camYawRate,angleDiff(b.camYaw,p.yaw),lerp(9,6.2,s),dt,7);b.camYaw+=b.camYawRate*dt
 b.camPitchRate=spring(b.camPitchRate,p.pitch-b.camPitch,lerp(8,5.2,s),dt,5);b.camPitch+=b.camPitchRate*dt
 const wide=smooth(3,CRUISE,b.speed),hard=smooth(CRUISE,RACE,b.speed)
 b.tilt=approach(b.tilt,-b.roll*(.1+.24*wide),4.4,dt)
 b.dist=approach(b.dist,(b.mode===1?1.6:0)+lerp(3.1,3.75,wide)+.3*hard+.95*b.kick,3.1,dt)
 b.side=approach(b.side,clamp(b.yawRate*.5,-1.05,1.05)*wide,2.7,dt)
 b.lift=approach(b.lift,clamp(-p.vy*.02,-.3,.3),3,dt)
 b.fov=approach(b.fov,57+10*wide+11*hard+5*b.kick,3,dt)
 b.eyes=approach(b.eyes,b.mode===2?1:0,5.5,dt)
 b.rush=approach(b.rush,smooth(7,RACE,b.speed)*(1-.35*smooth(14,45,air)),3.4,dt)
 traces(w,b,under,dt,s)
 // ---- what the rest of the game reads
 p.air=false;p.swim=false;p.motion=0;p.rush=0;p.walkWeight=0;p.walkYaw=b.yaw;p.landed=null;p.pace=hypot(p.vx,p.vz)
 p.eye.set(p.x,p.y+1.62,p.z);w.updateLook()
 p.stamina=min(100,p.stamina+10*dt);p.mana=min(100,p.mana+(w.s.chimed?14.68:7.34)*dt)
 if(p.swing){
  const f=(t-p.swing.born)/p.swing.length
  if(f>=.5&&!p.swing.hit){p.swing.hit=true;w.impact(p.swing.tool)}
  if(f>=1)p.swing=null
 }
 w.focus=null;w.glow=null
}
export function rollBroom(w,input){
 if(w.p.broom.sky)return blink(w,input)
 const b=w.p.broom;if(b.spinAt!=null||w.s.time-b.born<MOUNT)return false
 b.spinAt=w.s.time;b.spinWay=(input.x||0)<0||!input.x&&b.roll<0?-1:1
 // The roll carries the rider aside, which is the point of it.
 const k=6.5*b.spinWay;w.p.vx-=cos(b.yaw)*k;w.p.vz+=sin(b.yaw)*k;w.fx('swish',w.p.eye,0);w.event('broom','roll');return true
}
// High in the air, teeth and blades on the ground cannot reach.
export const aloft=w=>!!w.p.broom&&w.p.y-w.land.floor(w.p.x,w.p.z)>2.3
// ------------------------------------------------------------- what it leaves
const TRAIL=1.05,FOAM=1.5
function traces(w,b,under,dt,s){
 const t=w.s.time,p=w.p;if(w.silent)return
 const line=w.trail??=[],k=smooth(4.5,12,b.speed),c=tail(b,p,1.35);c.y+=sin(b.pitch)*1.2
 if(k>.02||line.length)line.push({x:c.x,y:c.y,z:c.z,k,t})
 while(line.length&&t-line[0].t>TRAIL)line.shift()
 // Low over water the draught opens a white furrow.
 const foam=w.foam??=[[],[]],q=under.water,near=q?smooth(2.6,.7,p.y-q.y)*smooth(5,11,b.speed):0
 foam.forEach((l,i)=>{const e=i?1:-1;if(near>.03)l.push({x:p.x+cos(b.yaw)*e*.22,y:q.y+.045,z:p.z-sin(b.yaw)*e*.22,k:near,t,dx:cos(b.yaw)*e*1.5,dz:-sin(b.yaw)*e*1.5});else if(l.length&&l.at(-1).k)l.push({...l.at(-1),k:0,t});while(l.length&&t-l[0].t>FOAM)l.shift()})
 if(near>.2){b.wake+=b.speed*dt;if(b.wake>1.5){b.wake=0;w.ripples?.drop(p.x,p.z,.09*near,.4);splash(w,{x:p.x-sin(b.yaw)*.7,z:p.z-cos(b.yaw)*.7},.25+.35*near,q.y)}}
 // Air streaming past at full speed.
 const streaks=w.lines??=[];b.line+=dt*smooth(.55,1,s)*26
 while(b.line>1){b.line--;const a=Math.random()*TAU,r=1.7+3.4*Math.random(),f=9+9*Math.random(),d=v(sin(b.yaw)*cos(b.pitch),-sin(b.pitch),cos(b.yaw)*cos(b.pitch)),m=v(p.x+cos(b.yaw)*cos(a)*r,p.y+1+sin(a)*r,p.z-sin(b.yaw)*cos(a)*r).addScaledVector(d,f);if(m.y>under.low+.3)streaks.push({a:m,b:m.clone().addScaledVector(d,1.6+2.4*Math.random()),t})}
 while(streaks.length&&t-streaks[0].t>.75)streaks.shift()
}
export function drawTraces(w,r){
 const t=w.s.time,l=w.trail
 if(l?.length>2)r.ribbon(l.map(q=>{const u=(t-q.t)/TRAIL;return {x:q.x,y:q.y+.42*u,z:q.z,w:.09+1.02*Math.pow(u,.8),a:q.k*(1-smooth(.35,1,u))*smooth(0,.05,u)}}),0)
 for(const f of w.foam||[])if(f.length>2)r.ribbon(f.map(q=>{const u=(t-q.t)/FOAM,g=1-(1-u)**2;return {x:q.x+q.dx*g,y:q.y,z:q.z+q.dz*g,w:.07+.85*g,a:q.k*(1-u)**1.4*.72}}),2)
 for(const s of w.lines||[]){const u=(t-s.t)/.75;r.ribbon([s.a,s.b].map(q=>({x:q.x,y:q.y,z:q.z,w:.012,a:.3*sin(PI*u)})),1)}
 for(const s of w.straws||[]){const u=clamp((t-s.born)/s.life),k=s.home?smooth(0,.25,u)*(1-smooth(.86,1,u)):1-smooth(.55,1,u);if(k>.02)r.draw(straw(),at(s.p,s.a,s.b,0,v(k,s.l,k)),s.p,.4,1,false)}
}
// ------------------------------------------------------------- the model
let stick,twig
const straw=()=>twig??=new Mesh().rod(v(0,-.5,0),v(.05,.5,.02),.0065,.003,0x5a3a26,3,M.wood,false).pack()
// Bone 0 is the shaft, bones 1 to 5 run down the tail so that it can stream.
function broomMesh(){
 if(stick)return stick
 const m=new Mesh(),r=rng(417),wood=0x6a4229
 // A crooked branch, worn smooth where the hands go.
 const at0=z=>v(.012*sin(z*5.1),.02*sin(z*3.3+.6)+.05*smooth(.35,1.05,z),z),N=22;let a=at0(-.62)
 m.bone(0);for(let i=1;i<=N;i++){const z=-.62+1.74*i/N,q=at0(z),w=lerp(.027,.0185,i/N);m.rod(a,q,w+.002*sin(i*2.1),w*.985+.002*sin(i*2.1+2.1),tint(wood,.82+.3*r()),8,M.wood,i===N||i===1);a=q}
 for(const [z,c,k] of [[1.1,0xd8a24a,.027],[.98,0x6b3fb0,.024],[.3,0x3a2530,.029],[.24,0x3a2530,.029],[-.3,0xd8a24a,.034],[-.36,0x7a48c8,.035],[-.42,0x7a48c8,.037],[-.48,0xd8a24a,.041]]){const q=at0(z);m.rod(add(q,v(0,0,-.018)),add(q,v(0,0,.018)),k,k,c,10,M.metal)}
 m.oval(add(at0(1.13),v(0,.004,.012)),.026,.026,.034,0xb06cff,9,6,M.glow)
 // The bound head of the tail, then two hundred separate twigs.
 m.local(at(v(0,0,-.46),0,-PI/2),()=>m.loft([[0,.045],[.05,.062],[.12,.078],[.17,.07]],0x4a2d20,12,M.wood))
 for(let i=0;i<4;i++)m.rod(add(at0(-.52),v(0,0,-.018*i)),add(at0(-.52),v(0,0,-.018*i-.012)),.064+.006*i,.066+.006*i,i%2?0xd8a24a:0x7a48c8,12,M.metal)
 for(let i=0;i<210;i++){
  const t=r()*TAU,q=Math.sqrt(r()),L=.62+.38*r()*(1.15-q*.35),c=blend(0x3c2418,0x9a6a3c,r()*.9),bend=.5+.5*r(),w=.0062*(1-.3*r())
  let prev=null;const J=6
  for(let j=0;j<=J;j++){
   const f=j/J,spread=(.055+.15*Math.pow(f,.8)*bend-.05*f*f)*q,k=v(sin(t)*spread+.02*sin(i+f*5)*f,cos(t)*spread+.02*cos(i*1.7+f*4)*f,-.1*f*0)
   // Position along the tail belongs to its bones: five links of a fifth each.
   const run=f*L*1.02,bone=min(4,Math.floor(run*5)),z=-(run-bone/5),wid=w*(1-.75*f),x=v(cos(t)*wid,-sin(t)*wid,0),n=v(sin(t),cos(t),.2).normalize()
   m.bone(1+bone);const A=m.vertex(add(v(k.x,k.y,z),x),n,tint(c,.75+.5*f),M.wood,.6+.4*f),B=m.vertex(sub(v(k.x,k.y,z),x),n,tint(c,.75+.5*f),M.wood,.6+.4*f)
   if(prev)m.i.push(prev[0],prev[1],A,prev[1],B,A);prev=[A,B]
  }
 }
 return stick=m.pack()
}
// frame: the broom in the world, +z towards the tip. The tail hangs and splays
// when idle; at speed the wind draws it into a brush and whips the ends.
export function drawBroom(r,frame,b,time){
 const s=b.lean,grow=smooth(.25,.72,b.age),bones=[mul(frame,at(v(),0,0,0,v(smooth(.0,.3,b.age),smooth(.0,.3,b.age),smooth(.0,.38,b.age))))]
 let m=mul(frame,at(v(0,0,-.56)))
 for(let i=0;i<5;i++){
  const f=(i+1)/5,wave=time*(7+13*s)-i*1.15
  m=mul(m,at(v(0,0,i?-.2:0),(.02+.05*s)*sin(wave)*f-b.roll*.07-b.turn*.06*f,(.1*(1-s))+(.018+.04*s)*sin(wave*1.31+1)*f))
  const wide=lerp(1.45+.12*sin(time*1.7),.92,smooth(0,.7,s))*(.35+.65*grow);bones.push(mul(m,at(v(),0,0,0,v(wide,wide,max(.02,grow)))))
 }
 for(let i=bones.length;i<28;i++)bones[i]=bones[0]
 const c=v().setFromMatrixPosition(frame);r.draw(broomMesh(),bones,c,2,1,true,1.12)
}
// ------------------------------------------------------------- the picture
export function broomCamera(w,aspect){
 const p=w.p,b=p.broom,q=between(b,clamp(w.lead??1)),t=w.s.time,age=t-b.born,tall=aspect<.84
 const d=v(sin(q.camYaw)*cos(q.camPitch),-sin(q.camPitch),cos(q.camYaw)*cos(q.camPitch)),right=v(-cos(q.camYaw),0,sin(q.camYaw))
 const hover=.05*sin(t*1.9)*(1-q.lean)*smooth(.5,1.4,age),seat=v(q.x,q.y+hover,q.z)
 const origin=v(q.x,q.camY+1.2,q.z),dist=q.dist*(tall?1.12:1),up=lerp(.42,1.32,smooth(0,.6,q.lean))
 const goal=origin.clone().addScaledVector(d,-dist).addScaledVector(right,q.side+(1-smooth(0,1,q.lean*2))*.3).add(v(0,up+q.lift,0))
 // Pull in quickly when a wall is in the way, and ease back out. Tree trunks
 // flash past too fast to be worth a jump of the picture.
 let free=1;const step=1/12
 for(let f=step;f<=1.001;f+=step){const e=origin.clone().lerp(goal,f),low=w.land.floor(e.x,e.z)+.22,wet=waterNow(e.x,e.z);if(wet&&e.y<wet.y+.25||e.y<low)break;if(w.space.around(e.x,e.z,.2).some(o=>!o.rad&&w.space.contact(e.x,e.z,e.y-.18,.36,.2,o)))break;free=f}
 const since=clamp(t-(b.boomAt??t),0,.1);b.boomAt=t;b.boom??=free;b.boom+=clamp(approach(b.boom,free,free<b.boom?15:2.2,since)-b.boom,-5.5*since,1)
 const eye=origin.clone().lerp(goal,max(.18,b.boom));{const wet=waterNow(eye.x,eye.z);const least=max(w.land.floor(eye.x,eye.z)+.25,wet?wet.y+.28:-99);b.sill=approach(b.sill??0,max(0,least-eye.y),least>eye.y?22:5,since);eye.y=max(eye.y+b.sill,least-.12)}
 // Air is never quite still.
 const n=.011*q.rush;eye.x+=n*sin(t*23.1);eye.y+=n*sin(t*27.7+1);eye.z+=n*sin(t*19.3+2)
 const look=d.clone();look.y-=lerp(.02,.13,smooth(0,.6,q.lean));const target=eye.clone().addScaledVector(look.normalize(),10)
 const sw=p.swing,subject={x:seat.x,y:seat.y,z:seat.z,yaw:q.yaw,gait:0,stride:0,speed:b.speed,air:false,wield:sw?.tool??null,aim:w.pitch,start:sw?.born??0,duration:sw?.length??1,...(w.cast&&!sw?{wield:w.cast.tool,duration:1,start:t-(w.cast.on?.5:.4),action:'weave'}:{action:sw?'weave':'ride'}),
  broom:{age,pitch:q.pitch,roll:q.roll+q.spin,lean:q.lean,turn:b.yawRate}}
 if(b.sky&&q.eyes>.004){
  // Ascendant from within: the head sinks forward into the flight, leans into every turn and goes round with him.
  const k=smooth(0,1,q.eyes),g=glideOf(w),f=b.flex||{side:0,arch:0},nod=v(sin(q.yaw),0,cos(q.yaw)),own=v(q.x,q.y+lerp(1.62,1.22,q.lean)+hover,q.z).addScaledVector(nod,lerp(.06,.5,q.lean)),hum=.004*q.rush;own.x+=hum*sin(t*47);own.y+=hum*sin(t*53+1)
  const sight=v(sin(q.camYaw)*cos(q.camPitch),-sin(q.camPitch)-.035*f.arch,cos(q.camYaw)*cos(q.camPitch)).normalize();eye.lerp(own,k);target.copy(eye).addScaledVector(look.lerp(sight,k).normalize(),10);if(g){eye.add(g);target.add(g)}
  return {eye,target,fov:min(tall?106:98,lerp(q.fov+(tall?11:0),q.fov+13+(tall?9:0),k)),roll:lerp(q.tilt,-(q.roll*.34+.1*f.side+q.spin*.999),k),rush:q.rush*lerp(1,.8,k),follow:true,...(k>.8?{rider:true}:{subject:skyBody(w,q)})}
 }
 if(q.eyes>.004){
  // Through the rider's own eyes. The head is where the body carries it, so the
  // view sinks forward with the lean, swings out in a turn and goes over with a
  // roll. Changing over is one movement of the camera, out of or into the head.
  const k=smooth(0,1,q.eyes);subject.broom.eyes=k
  const rig=pose({seed:6,role:'wayfarer',hp:100,run:0,turning:0,surge:0,...subject},t,(x,z)=>w.land.floor(x,z)),h=rig.head
  const nod=v(sin(q.yaw)*cos(q.pitch),-sin(q.pitch),cos(q.yaw)*cos(q.pitch)),crown=v(0,1,0).applyAxisAngle(nod,q.roll+q.spin)
  const own=h.clone().addScaledVector(crown,lerp(.07,.13,q.lean)).addScaledVector(nod,lerp(.05,.07,q.lean)+.1*clamp(q.camPitch*1.4)),hum=.0035*q.rush
  own.x+=hum*sin(t*47);own.y+=hum*sin(t*53+1)
  const sight=v(sin(q.camYaw)*cos(q.camPitch),-sin(q.camPitch)-lerp(.12,.1,q.lean),cos(q.camYaw)*cos(q.camPitch)).normalize()
  eye.lerp(own,k);target.copy(eye).addScaledVector(look.lerp(sight,k).normalize(),10)
  subject.broom.hide=k>.86
  return {eye,target,fov:min(tall?104:96,lerp(q.fov+(tall?11:0),q.fov+9+(tall?9:0),k)),roll:lerp(q.tilt,-(q.roll*.62+q.spin),k),rush:q.rush*lerp(1,.75,k),subject,follow:true}
 }
 if(b.sky){const g=glideOf(w);if(g){eye.add(g);target.add(g)}return {eye,target,fov:min(tall?104:94,q.fov+(tall?11:0)),roll:q.tilt,rush:q.rush,subject:skyBody(w,q),follow:true}}
 return {eye,target,fov:min(tall?100:92,q.fov+(tall?11:0)),roll:q.tilt,rush:q.rush,subject,follow:true}
}
