import {v,at,add,sub,mul,xf,sin,cos,abs,min,max,clamp,lerp,hypot,atan2,smooth,approach,turn,angleDiff,dist,planar,rng,floor,PI,TAU} from './core'
import {acts} from './fight'
import {begin,share,bodyLine} from './blade'
import {bounds,leaveBroom} from './broom'
import {shore} from './layout'
import {shake} from './combat'
import {hostile} from './citizens'
import {isChild} from './kin'
import {hurtBeast} from './fauna'
import {species} from './critters'
import {fowl} from './birds'
import {tumble,heartOf} from './impact'
import {wear,reeling} from './poise'
import {shock} from './shock'
import {cloud} from './blast'
import {flash,embers,dust} from './strikefx'
import {crater} from './dirt'
import {hurt} from './things'
import {waterNow} from './flood'
import {splash} from './water'
import {strength,learned} from './equipment'
import {handsOf,bodySubject} from './wayfarer'
// Ascendant: one spell that makes a hero of the traveller, after the owner's second picture (reference/
// fight-powers-2027-01-01.mp4). While it is in hand he leaps into the air and flies, steps through the air
// in a streak of violet light, shoots from his palms, beats people through the sky, comes down on them like
// a falling star, pours out a great beam, and breaks the last of them into a thousand splinters of light.
//   Jump: leap and fly, held to rise.  Stick: fly where one looks, pushed fully for speed.  Guard held: down,
//   and land.  Guard tapped: blink.  Attack: palm shots from afar, fists close by, a diving strike at speed.
//   Attack held: gather, then the beam.
//   p.broom={sky:true,...} is the flight (so the camera and everything else knows he flies).
//   w.sky=[{kind,born,life,...}] is all light and smoke that is only looked at; w.comets are the shots.
export const ASCEND=20
export const flying=w=>!!w.p.broom?.sky
export const ascendant=w=>w.p.tool===ASCEND&&learned(w.s,ASCEND)
const R=Math.random,span=(a,b)=>a+(b-a)*R(),CRUISE=15,FAST=46,GATHER=.42,READY=.5,UPV=v(0,1,0)
const pay=(w,c)=>{if(w.s.cheats?.focus)return true;if(w.p.mana<c){if(!(w.until>w.s.time))w.say('Focus is recovering.',1);return false}w.p.mana-=c;return true}
const see=(w,o)=>{if(!w.silent){const l=w.sky??=[];l.push({born:w.s.time,life:.3,...o});if(l.length>70)l.splice(0,l.length-70)}}
const heart=o=>o.kind?v(o.x,o.y+((species[o.kind]||fowl[o.kind])?.h||.7)*.7,o.z):heartOf(o)
const alive=o=>o&&o.hp>0
// The one who is meant: nearest to the middle of the view, at any height.
export function mark(w,far=60){
 const p=w.p,e=p.eye,f=w.forward;let best=null,least=1;const look=o=>{const c=heart(o),to=sub(c,e),d=to.length(),along=to.dot(f);if(d>far||d>4&&along<1)return;const off=d<4?max(0,-along/d-.1)*.9+d*.1:sub(to,f.clone().multiplyScalar(along)).length()/(1+.1*along)*.8+d*.002;if(off<least&&(d<4||w.space.line(e,c,.03,null,true))){least=off;best={o,c,d:c.distanceTo(v(p.x,p.y+1.1,p.z))}}}
 for(const a of w.folk)if(a.hp>0&&!a.fall&&!isChild(w.s,a)&&(hostile(w,a)||a===w.focus?.obj))look(a)
 for(const b of w.beasts||[])if(b.hp>0&&!(species[b.kind]||fowl[b.kind])?.tame&&b.kind!=='trout')look(b)
 return best
}
// ------------------------------------------------------------- into the air, and down again
const keep=['x','y','z','camY','yaw','pitch','roll','lean','spin','camYaw','camPitch','tilt','dist','side','lift','fov','rush','eyes'],still=b=>{b.was={};for(const k of keep)b.was[k]=b[k]}
export function takeOff(w){
 const p=w.p;if(p.broom||p.mount||p.climb||p.swim&&p.sunk>1||w.timber.held)return false
 if(w.s.zone===1){w.say('There is no sky in here.',1.4);return true}
 const o=w.town.rooms.find(o=>!o.fallen&&abs(p.x-o.mid.x)<o.hx&&abs(p.z-o.mid.z)<o.hz&&p.y<o.floor+3);if(o){w.say('There is no room to fly in here.',1.4);return true}
 const ground=!p.air,y=p.y;p.stroll=false;p.dodge=p.slide=p.swing=p.deed=null;p.guard=false;p.guardWeight=0;p.seated=null;p.swim=false
 const b=p.broom={sky:true,born:w.s.time,view:p.view,leap:ground?w.s.time:null,speed:hypot(p.vx,p.vz),x:p.x,y,z:p.z,yaw:p.walkYaw??p.yaw,pitch:0,roll:0,lean:0,spin:0,yawRate:0,camY:y,boost:0,kick:0,camYaw:p.yaw,camPitch:w.pitch,camYawRate:0,camPitchRate:0,tilt:0,dist:3.6,side:.5,lift:0,fov:58,rush:0,mode:0,eyes:0,trails:[[],[],[],[]],strafe:0};still(b)
 p.view=1;p.air=false;p.vy=ground?0:max(p.vy,2);w.trail=[];w.foam=[[],[]];w.lines=[]
 if(ground){ringOfDust(w,p.x,y,p.z,.9,16);w.fx('land',p.eye,0)}w.fx('gale',p.eye,0);w.hook.vibrate?.(24);w.event('ascend','up');w.hook.changed?.();return true
}
export function endFlight(w){
 const p=w.p,b=p.broom;if(!b?.sky)return;if(b.carry)setDown(w);p.broom=null;p.view=b.view||1;p.walkYaw=b.yaw;p.swing=p.deed=null;p.unseen=0;const y=w.land.floor(p.x,p.z);p.air=p.y>y+.1;p.vy=min(0,p.vy);p.vx*=.5;p.vz*=.5;w.event('ascend','down');w.hook.changed?.()
}
// Down on the ground: softly on both feet, or skidding in a crouch with the earth flying, or like a hammer.
function touchDown(w,fall,speed){
 const p=w.p,b=p.broom,yaw=b.yaw,hard=fall>17,skid=!hard&&(speed>9||fall>7);endFlight(w);p.y=w.land.floor(p.x,p.z)<p.y-.5?p.y:max(p.y,w.land.floor(p.x,p.z));p.air=false;p.vy=0;p.walkYaw=yaw
 if(hard){p.vx=p.vz=0;p.swing={...begin(w,'skyslam',{tool:ASCEND}),near:null,face:yaw,goal:yaw,hit:true};impact(w,v(p.x,p.y+.1,p.z),clamp(fall/34,.55,1.15),null)}
 else if(skid){p.vx=sin(yaw)*min(7,speed*.35);p.vz=cos(yaw)*min(7,speed*.35);p.swing={...begin(w,'skyskid',{tool:ASCEND}),near:null,face:yaw,goal:yaw,hit:true};ringOfDust(w,p.x,p.y,p.z,1.3,26);w.fx('land',p.eye,8);shake(w,.35);w.hook.vibrate?.(30)}
 else{ringOfDust(w,p.x,p.y,p.z,.5,8);w.fx('land',p.eye,0)}
}
function ringOfDust(w,x,y,z,S,n){if(w.silent)return;const t=w.s.time;for(let i=0;i<n;i++){const a=(i+R())/n*TAU,s=span(3,8)*S;cloud(w,{p:v(x+sin(a)*.3*S,y+.15,z+cos(a)*.3*S),v:v(sin(a)*s,span(.3,1.6)*S,cos(a)*s),born:t+span(0,.05),life:span(.7,1.5)*(.6+.5*S),r0:.18*S,r1:span(.6,1.2)*S,heat:0,cool:1,kind:4,alpha:.5,drag:3.2,hold:.15})}}
// White vapour that is pushed aside by speed: a ring of it round the line of flight, and threads that curl after.
function burstOfAir(w,p,d,S=1){
 if(w.silent)return;const t=w.s.time,X=abs(d.y)>.9?v(1,0,0):v(d.z,0,-d.x).normalize(),Y=v().crossVectors(d,X).normalize(),back=d.clone().multiplyScalar(-1);for(let i=0;i<15;i++){const a=(i+R()*.6)/15*TAU,o=X.clone().multiplyScalar(cos(a)).addScaledVector(Y,sin(a));cloud(w,{p:p.clone().addScaledVector(o,.5*S),v:o.clone().multiplyScalar(span(8,13)*S).addScaledVector(back,-2),born:t+span(0,.03),life:span(.35,.7),r0:.2*S,r1:span(.55,1)*S,heat:0,cool:1,kind:10,alpha:.85,drag:3.4,hold:.1})}
 see(w,{kind:'curl',p:p.clone(),X,Y,n:back,S,life:.55,seed:w.number});see(w,{kind:'halo',p:p.clone(),X,Y,S:4.2*S,life:.4,band:1,w:.014,soft:.5})
}
// ------------------------------------------------------------- flight
const spring=(rate,gap,k,dt,limit)=>approach(rate,clamp(gap*k,-limit,limit),k*3.4,dt)
export function skyFly(w,dt,input){
 const p=w.p,b=p.broom,t=w.s.time,age=t-b.born,x=input.x||0,z=input.z||0;still(b)
 if(p.tool!==ASCEND||p.hp<=0){leaveBroom(w);return}
 p.yaw-=dt*(input.lookX||0)*1.9;p.pitch=clamp(p.pitch+dt*(input.lookY||0),-1.04,1.13);p.slope=0
 const s=p.swing,busy=!!(s||p.deed),push=hypot(x,z),race=push>.5&&!!input.run&&!busy&&!b.strike&&age>.3,look=v(sin(p.yaw)*cos(p.pitch),-sin(p.pitch),cos(p.yaw)*cos(p.pitch)),side=v(-cos(p.yaw),0,sin(p.yaw))
 // Speed is built up in the air: the longer he races the faster he goes, and a dive adds to it.
 b.boost=approach(b.boost,race?1:0,race?.62:1.5,dt);if(race&&!b.racing){b.kick=1;b.boost=max(b.boost,.22);burstOfAir(w,v(p.x,p.y+.9,p.z),look,1);w.fx('surge',p.eye,0);w.hook.vibrate?.(24);shake(w,.22)}
 if(race&&b.boost>.8&&!b.broke){b.broke=true;b.kick=1;burstOfAir(w,v(p.x,p.y+.9,p.z),look,1.7);w.fx('boom',p.eye,0);shake(w,.35);w.kick=max(w.kick||0,.5)}if(!race)b.broke=false
 b.racing=race;b.kick=approach(b.kick,0,2.2,dt)
 let want=v();const pace=lerp(CRUISE,FAST,b.boost)*(busy?.45:1)
 if(push>.05){want.addScaledVector(look,z*pace).addScaledVector(side,-x*min(pace,17));if(z>.3&&want.y<0)want.multiplyScalar(1+.35*clamp(p.pitch))}
 want.y+=((input.up?8.5:0)-(input.guard?10:0))*(1-.4*b.boost)
 if(b.leap!=null){const u=t-b.leap;if(u<.1)want.set(0,0,0);else if(u<.42)want.y=max(want.y,11);else b.leap=null}
 let pull=busy?7:lerp(5.2,2.6,b.boost)
 // Struck from the air: nothing but the way to the one who is meant.
 if(b.strike){const q=b.strike,c=alive(q.foe)?heart(q.foe):q.goal,to=sub(c,v(p.x,p.y+1,p.z)),d=to.length();q.goal=c;want=to.multiplyScalar(64/max(.1,d));pull=12;if(d<1.9||t-q.born>1.5){land(w,q.foe,d<2.6);return}if(w.number%2===0)see(w,{kind:'streak',p:v(p.x,p.y+1,p.z),n:want.clone().normalize(),life:.5,S:2.6,seed:w.number})}
 // With his fists he stays on the one he beats.
 else if(s?.foe&&alive(s.foe)){const c=heart(s.foe),o=v(c.x-p.x,0,c.z-p.z);if(o.lengthSq()<.01)o.set(sin(b.yaw),0,cos(b.yaw));o.normalize();const to=v(c.x-o.x*1.02-p.x,c.y-1.16-p.y,c.z-o.z*1.02-p.z),d=to.length();want.addScaledVector(to,min(13,20/max(.1,d)));pull=14}
 p.vx=approach(p.vx,want.x,pull,dt);p.vy=approach(p.vy,want.y,pull,dt);p.vz=approach(p.vz,want.z,pull,dt)
 const out=p.x-shore(p.z)-150;if(out>0){p.vx=min(p.vx,-out*.4);if((w.until||0)<t)w.say('Only sea lies out there.',2)}
 // ---- the solid world
 const px=p.x,pz=p.z,go=hypot(p.vx,p.vz)*dt,n=max(1,Math.ceil(go/.3));let moved=0;for(let i=0;i<n;i++)moved+=w.space.move(p,p.vx*dt/n,p.vz*dt/n,.32)
 let under=bounds(w,p.x,p.z,p.y);if(under.low-p.y>2.4){p.x=px;p.z=pz;moved=0;under=bounds(w,px,pz,p.y)}
 const V=hypot(hypot(p.vx,p.vy),p.vz)
 if(go>.1&&moved<go*.45){if(V>17&&t-(b.bumped||-9)>.4){b.bumped=t;const d=v(p.vx,p.vy,p.vz).normalize(),c=v(p.x+d.x*.5,p.y+1,p.z+d.z*.5);flash(w,c,d.clone().multiplyScalar(-1),1.3);dust(w,c,d.clone().multiplyScalar(-1),2);see(w,{kind:'shell',p:c,S:1.6,life:.35});w.fx('thump',c,8);shake(w,.5);w.hook.vibrate?.(45);if(b.strike){land(w,b.strike.foe,false);return}}p.vx*=.3;p.vz*=.3;b.boost*=.4}
 const fall=-p.vy;p.y+=p.vy*dt;const ceiling=under.low+95;if(p.y>ceiling){p.y=approach(p.y,ceiling,4,dt);p.vy=min(p.vy,0)}
 if(p.y>under.high){p.y=max(under.low+.05,under.high);p.vy=min(0,p.vy)}
 const wet=!!under.water,low=under.low+(wet?.35:.04);if(p.y<low){
  const speed=hypot(p.vx,p.vz),steep=fall>.6*speed;
  if(!wet&&age>.45&&b.leap==null&&(input.guard||steep&&fall>6||speed<2.5&&!input.up&&fall>.5)){p.y=low;touchDown(w,fall,speed);return}
  p.y=low;if(p.vy<0)p.vy=max(0,-p.vy*.1);if(wet&&speed>8&&w.number%4===0){splash(w,{x:p.x,z:p.z},.5,under.water.y);w.ripples?.drop(p.x,p.z,.07,.4)}}
 // ---- the body: upright when he hangs in the air, along the way he goes when he flies
 const H=hypot(p.vx,p.vz),flat=b.strike?1:smooth(6,15,V)*(s||p.deed?.15:1)*(z<-.2?.25:1)
 const face=b.strike||flat>.4&&H>3?atan2(p.vx,p.vz):s?.foe&&alive(s.foe)?planar(p,s.foe):p.yaw
 b.yawRate=spring(b.yawRate,angleDiff(b.yaw,face),b.strike?16:7.5,dt,b.strike?30:8);b.yaw+=b.yawRate*dt
 b.lean=approach(b.lean,flat,b.strike?16:5.5,dt);const climb=atan2(-p.vy,max(.01,H));b.pitch=approach(b.pitch,b.lean*(1.38+clamp(climb,-1.35,1.4)*.94)+(1-b.lean)*clamp((z>0?.16:-.1)*min(1,V/8)*(push>.05?1:0),-.2,.2),b.strike?18:7,dt)
 b.roll=approach(b.roll,clamp(-b.yawRate*.3*b.lean-x*.2*(1-b.lean),-1,1),6,dt)
 b.x=p.x;b.y=p.y;b.z=p.z;b.speed=V;b.camY=approach(b.camY,p.y+p.vy*.03,13,dt)
 b.camYawRate=spring(b.camYawRate,angleDiff(b.camYaw,p.yaw),10,dt,8);b.camYaw+=b.camYawRate*dt;b.camPitchRate=spring(b.camPitchRate,p.pitch-b.camPitch,9,dt,6);b.camPitch+=b.camPitchRate*dt
 const f=smooth(8,FAST,V);b.tilt=approach(b.tilt,-b.roll*.16,4,dt);b.dist=approach(b.dist,4+3.9*f+1.1*b.kick+(b.strike?1.5:0),2.8,dt);b.side=approach(b.side,(busy?.95:.55)*(1-.7*f),3,dt);b.lift=approach(b.lift,clamp(-p.vy*.012,-.35,.35),3,dt);b.fov=approach(b.fov,58+19*f+7*b.kick,3.2,dt);b.rush=approach(b.rush,smooth(12,FAST,V)*.95+.35*b.kick,4,dt)
 // ---- four threads of light, from both hands and both feet
 if(!w.silent&&w.number%2===0){const on=smooth(11,20,V)*(t<(p.unseen||0)?0:1),body=w.figure&&w.number-w.figureAt<2?w.figure:null,F=body||null,d=v(p.vx,p.vy,p.vz).multiplyScalar(1/max(.1,V)),S=v(d.z,0,-d.x);if(S.lengthSq()<.01)S.set(1,0,0);S.normalize()
  const spot=i=>{const e=i%2?1:-1;return F?(i<2?F.hands[i]:F.feet[i-2]).clone():v(p.x,p.y+.95,p.z).addScaledVector(S,e*(i<2?.38:.13)).addScaledVector(d,i<2?-.1:-.9)};b.trails.forEach((l,i)=>{if(on>.02||l.length&&l.at(-1).k>.02){const q=spot(i);l.push({x:q.x,y:q.y,z:q.z,k:on,t})}while(l.length&&t-l[0].t>1.5)l.shift()})}
 if(w.number%3===0&&V>24&&!w.silent){const d=v(p.vx,p.vy,p.vz).normalize(),a=R()*TAU,X=v(d.z,0,-d.x).normalize(),Y=v().crossVectors(d,X),o=X.multiplyScalar(cos(a)).addScaledVector(Y,sin(a));cloud(w,{p:v(p.x,p.y+.95,p.z).addScaledVector(d,.6).addScaledVector(o,.45),v:o.multiplyScalar(4).addScaledVector(d,V*.55),born:t,life:span(.2,.36),r0:.14,r1:span(.4,.7),heat:0,cool:1,kind:10,alpha:.75,drag:2.2,hold:.1})}
 // ---- blows
 if(s)stepBlow(w,s)
 p.air=false;p.swim=false;p.motion=0;p.rush=0;p.walkWeight=0;p.walkYaw=b.yaw;p.landed=null;p.pace=V;p.eye.set(p.x,p.y+1.62,p.z);w.updateLook()
 p.stamina=min(100,p.stamina+12*dt);p.mana=min(100,p.mana+(w.s.chimed?14.68:8.5)*dt);w.focus=null;w.glow=null;if(b.carry)carry(w)
}
function stepBlow(w,s){const p=w.p,A=acts[s.act],u=share(w,s);if(!A){p.swing=null;return}if(A.let!=null&&u>=A.let&&!s.hit){s.hit=true;release(w,s)}if(u>=1||s.next&&u>=(A.let??.4)+.22){const more=s.next;p.swing=null;if(more)skyHit(w)}}
// ------------------------------------------------------------- blink
// The body breaks up into streaks, and comes together again where the stick points: seven metres on.
export function blink(w,input={}){
 const p=w.p,b=p.broom,t=w.s.time;if(t<(p.nextBlink||0)||p.mount||p.climb||w.timber.held)return false;if(!pay(w,5))return false
 const x=input.x||0,z=input.z||0,foe=hypot(x,z)<.2?mark(w,16):null,look=v(sin(p.yaw)*cos(p.pitch),b?-sin(p.pitch):0,cos(p.yaw)*cos(p.pitch)),from=v(p.x,p.y,p.z);let d
 // With the stick at rest: behind the one he looks at, or straight up.
 if(foe){const c=foe.c,o=v(c.x-p.x,0,c.z-p.z).normalize();d=v(c.x+o.x*1.7-p.x,b?c.y-1.1-p.y:0,c.z+o.z*1.7-p.z)}
 else if(hypot(x,z)<.2)d=b?v(0,5,0):v(-sin(p.walkYaw??p.yaw),0,-cos(p.walkYaw??p.yaw)).multiplyScalar(5)
 else d=look.multiplyScalar(z).add(v(-cos(p.yaw),0,sin(p.yaw)).multiplyScalar(-x)).normalize().multiplyScalar(7)
 const n=Math.ceil(d.length()/.28);for(let i=0;i<n;i++){w.space.move(p,d.x/n,d.z/n,.3);if(b){const q=bounds(w,p.x,p.z,p.y);p.y=clamp(p.y+d.y/n,q.low+.05,max(q.low+.05,min(q.high,q.low+95)))}else p.y=max(p.y-.3,w.land.floor(p.x,p.z))}
 const to=v(p.x,p.y,p.z),way=sub(to,from);if(foe){p.yaw=planar(p,foe.o);if(b)b.yaw=p.yaw;p.walkYaw=p.yaw}
 for(const [c,k] of [[from,1],[to,.8]])see(w,{kind:'pillar',p:c,S:k,life:k===1?.75:.5,seed:w.number+k*9,way:way.clone().multiplyScalar(k===1?.12:-.1)})
 see(w,{kind:'halo',p:from.clone().add(v(0,1,0)),S:2.3,life:.42,band:14,w:.11,face:true});see(w,{kind:'halo',p:to.clone().add(v(0,1,0)),S:1.5,life:.36,band:14,w:.08,face:true});see(w,{kind:'line',a:from.clone().add(v(0,1,0)),b:to.clone().add(v(0,1,0)),life:.24,band:14,w:.16})
 // What is drawn glides after; only he is there at once.
 p.glide={d:sub(from,to),at:t};if(b){for(const k of ['x','y','z'])b.was[k]=b[k]=p[k];b.camY=p.y;for(const l of b.trails)if(l.length)l.at(-1).k=0}p.unseen=t+.13;p.untouched=t+.42;p.nextBlink=t+.34;p.swing=null;if(p.deed?.act?.startsWith('sky'))p.deed=null;p.vx*=.35;p.vz*=.35;w.fx('swish',p.eye,0);w.fx('zap',p.eye,0);w.hook.vibrate?.(16);w.kick=max(w.kick||0,.3);w.event('blink',p.id);return true
}
export const glideOf=w=>{const q=w.p.glide;if(!q)return null;const a=w.s.time-q.at;if(a>.6||a<0)return null;return q.d.clone().multiplyScalar(Math.exp(-11*a)*(1-smooth(.4,.6,a)))}
// ------------------------------------------------------------- what the attack button does
export function skyHit(w){
 const p=w.p,t=w.s.time,b=p.broom;if(p.mount||p.climb||w.timber.held||p.swim&&!b)return;if(!p.view)p.view=1;if(b?.carry)return w.say('Your arms are full.',1)
 if(p.swing){if(share(w)>.3)p.swing.next=true;return}if(p.deed||b?.strike)return
 const m=mark(w,70),near=m&&m.d<(b?4.4:3.1)
 if(near){const C=p.fists?.until>t?p.fists.n:0,weak=m.o.hp<=(m.o.maxHP||100)*.42||m.o.role&&reeling(w,m.o),act=C>=2?weak?'skyburst':'skykick':C?'skyp2':'skyp1';if(!pay(w,C>=2?6:2))return;p.fists={n:(C+1)%3,until:t+1.1};p.swing={...begin(w,act,{tool:ASCEND,reach:1.1,far:4}),foe:m.o,hit:false};if(!b){p.swing.near=m.o.role?m.o:p.swing.near;const f=v(m.o.x-p.x,0,m.o.z-p.z),d=f.length();if(d>1.3&&d<4)w.space.move(p,f.x/d*(d-1.15),f.z/d*(d-1.15),.3)}w.fx('swish',p.eye,0);return}
 if(b&&m&&m.d>6&&b.speed>16&&pay(w,8)){b.strike={foe:m.o,goal:m.c,born:t,from:v(p.x,p.y,p.z)};b.kick=1;burstOfAir(w,v(p.x,p.y+.9,p.z),sub(m.c,v(p.x,p.y+1,p.z)).normalize(),1.3);w.fx('surge',p.eye,0);w.fx('gale',p.eye,0);w.hook.vibrate?.(30);return}
 if(!pay(w,2.4))return;p.palmSide=!p.palmSide;p.swing={...begin(w,p.palmSide?'skyR':'skyL',{tool:ASCEND,far:60}),near:null,goal:p.yaw,foe:null,aim:m?.o||null,hit:false};if(!b)p.swing.face=p.body??p.yaw
}
export function release(w,s){
 const p=w.p,b=p.broom,pow=strength(w.s,'storm'),face=s.face!=null&&!b?v(sin(s.face),0,cos(s.face)):v(sin(b?b.yaw:p.yaw),0,cos(b?b.yaw:p.yaw)),H=handsOf(w)
 if(s.act==='skyR'||s.act==='skyL'){
  const o=(H?.[s.act==='skyR'?0:1]||v(p.x,p.y+1.35,p.z)).clone(),m=alive(s.aim)?{c:heart(s.aim),o:s.aim}:null,goal=m?m.c:p.eye.clone().addScaledVector(w.forward,70),d=sub(goal,o).normalize();o.addScaledVector(d,.12)
  ;(w.comets??=[]).push({p:o.clone(),v:d.clone().multiplyScalar(58),foe:m?.o||null,born:w.s.time,trail:[o.clone()],pow,side:s.act==='skyR'?-1:1});if(w.comets.length>24)w.comets.shift()
  see(w,{kind:'star',p:o.clone(),S:1.15,life:.13});see(w,{kind:'loop',p:o.clone().addScaledVector(d,-.28),n:d,S:.56,life:.34,spin:R()*TAU});see(w,{kind:'line',a:o.clone().addScaledVector(d,-1.6),b:o.clone().addScaledVector(d,2.6),life:.12,band:12,w:.035});flash(w,o,d,.35);w.fx('lob',o,0);w.fx('zap',o,0);shake(w,.07);w.hook.vibrate?.(10);if(b){p.vx-=d.x*1.4;p.vy-=d.y*1.4;p.vz-=d.z*1.4}w.event('comet',p.id);return
 }
 const foe=s.foe;if(!alive(foe))return;const c=heart(foe),my=v(p.x,p.y+1.2,p.z),to=sub(c,my),d=to.length();if(d>2.7)return;const dir=to.multiplyScalar(1/max(.05,d)),flatDir=v(dir.x,0,dir.z);if(flatDir.lengthSq()<.02)flatDir.copy(face);flatDir.normalize();const hitAt=c.clone().addScaledVector(dir,-.2)
 if(s.act==='skyburst')return shatter(w,foe,hitAt,flatDir)
 const heavy=s.act==='skykick',S=heavy?1.5:.85;harm(w,foe,(heavy?46:24)*pow,flatDir,hitAt,heavy?50:26);flash(w,hitAt,dir,S*.62);see(w,{kind:'shell',p:hitAt.clone(),S:heavy?1.9:.95,life:heavy?.42:.28});sparks(w,hitAt,heavy?16:8,S);see(w,{kind:'star',p:hitAt.clone(),S:heavy?2:1.1,life:.14});w.fx('thump',hitAt,5);if(heavy){w.fx('boom',hitAt,0);see(w,{kind:'slash',p:hitAt.clone(),a:-.5,S:2.6,life:.2,band:16,w:.09});burstOfAir(w,hitAt,v(flatDir.x*.6,.8,flatDir.z*.6).normalize(),.8);send(foe,flatDir,7,7.5,w)}
 w.halt=max(w.halt||0,heavy?.1:.05);shake(w,heavy?.55:.26);w.kick=max(w.kick||0,heavy?.75:.3);w.hook.vibrate?.(heavy?42:20);w.event('fist',s.act)
}
function harm(w,o,power,dir,c,poise=0){
 if(o.kind){hurtBeast(w,o,Math.round(power),'storm',dir,'player',c);return}
 if(o.fall){o.fall.rest=false;o.fall.life=0;o.fall.quiet=0;o.fall.shove={x:dir.x*5,y:3,z:dir.z*5};return}
 w.damage(o,Math.round(power),'storm',true,c,dir);if(o.hp>0){if(poise)wear(w,o,poise,dir);o.openUntil=max(o.openUntil||0,w.s.time+.9);o.nextStrike=max(o.nextStrike||0,w.s.time+1);if(!o.tumble&&poise<45)o.gust={born:w.s.time,x:dir.x,z:dir.z,strength:.55}}
}
// Thrown through the air.
function send(o,dir,out,up,w){if(o.kind)return;if(o.hp>0)tumble(w,o,dir,42+out*3,up*.5);const f=o.fall||o.tumble?.s;if(f){f.rest=false;f.life=0;f.quiet=0;f.shove={x:dir.x*out,y:up,z:dir.z*out}}}
const sparks=(w,p,n,S=1,tone=12)=>{const l=Array.from({length:n},()=>{const a=R()*TAU,h=span(-.35,1),q=Math.sqrt(max(0,1-h*h*.9));return {v:v(cos(a)*q,h,sin(a)*q).multiplyScalar(span(6,17)*S),life:span(.35,.95),w:span(.008,.02)*(.7+.4*S),bend:R()*99}});see(w,{kind:'sparks',p:p.clone(),l,life:1,tone,floor:w.land.floor(p.x,p.z)})}
// ------------------------------------------------------------- the falling star
function land(w,foe,struck){
 const p=w.p,b=p.broom,c=alive(foe)?heart(foe):v(p.x,p.y+1,p.z),g=w.land.floor(c.x,c.z),low=c.y-g<5,d=v(p.vx,p.vy,p.vz).normalize();b.strike=null
 const at0=low?v(c.x,g+.15,c.z):c.clone();see(w,{kind:'pillar',p:v(c.x,g-.1,c.z),S:1.9,life:1.05,seed:w.number,band:13,tall:15,way:v()});impact(w,at0,1,foe);if(struck&&alive(foe)){const f=v(d.x,0,d.z);if(f.lengthSq()<.02)f.set(sin(b.yaw),0,cos(b.yaw));f.normalize();harm(w,foe,92*strength(w.s,'storm'),f,c,60);if(foe.hp<=0||!foe.kind)send(foe,f,2.4,low?1.2:-9,w)}
 see(w,{kind:'slash',p:c.clone(),a:.35,S:5,life:.3,band:16,w:.16});see(w,{kind:'slash',p:c.clone().add(v(0,-.4,0)),a:-.3,S:4.4,life:.34,band:16,w:.12});w.halt=.13;w.event('star',foe?.id||'')
 // He springs back from it and hangs in the air, one knee drawn up.
 const back=v(-d.x,0,-d.z);if(back.lengthSq()<.02)back.set(-sin(b.yaw),0,-cos(b.yaw));back.normalize();p.vx=back.x*9;p.vz=back.z*9;p.vy=5.5;b.boost=0;b.lean=.3;p.yaw=atan2(-back.x,-back.z);p.pitch=.34;p.y=max(p.y,w.land.floor(p.x,p.z)+.5)
}
// What comes down with such force: a bowl in the earth, slabs and dust, threads of air drawn up after it.
function impact(w,p,S,foe){
 const t=w.s.time,g=w.land.floor(p.x,p.z),near=p.y-g<1.6,wet=waterNow(p.x,p.z),soft=near&&!w.s.zone&&w.land.deck(p.x,p.z)==null&&!(wet&&wet.y>g+.1)
 flash(w,p,UPV,2.2*S);see(w,{kind:'shell',p:p.clone().add(v(0,.3,0)),S:3.1*S,life:.5});see(w,{kind:'star',p:p.clone().add(v(0,.5,0)),S:3.4*S,life:.16});sparks(w,p.clone().add(v(0,.3,0)),Math.round(26*S),1.25*S);embers(w,p,24,UPV)
 if(near&&!w.silent){ringOfDust(w,p.x,g,p.z,1.9*S,30);for(let i=0;i<11;i++){const a=R()*TAU,r=span(.4,2.6)*S;cloud(w,{p:v(p.x+cos(a)*r,g+.2,p.z+sin(a)*r),v:v(cos(a)*1.2,span(3,8.5)*S,sin(a)*1.2),born:t+span(0,.12),life:span(1,2.1),r0:.25*S,r1:span(.7,1.5)*S,heat:0,cool:1,kind:4,alpha:.42,drag:2.2,hold:.2})}see(w,{kind:'threads',p:v(p.x,g,p.z),S:2.4*S,life:.8,seed:w.number})
  if(wet&&wet.y>g+.1)for(let i=0;i<9;i++)splash(w,{x:p.x+span(-1.5,1.5),z:p.z+span(-1.5,1.5)},1.4*S,wet.y)}
 if(soft&&S>.5)crater(w,p.x,p.z,1.1+.75*S,.34+.34*S);shock(w,p,.34+.4*S,'player');w.fx('boom',p,0);w.fx('rumble',p,0);w.fx('land',p,18)
 for(const o of [...w.folk]){if(o===foe||o.hp<=0&&!o.fall||isChild(w.s,o))continue;const c=heart(o),d=c.distanceTo(p),far=5.4*S;if(d>far)continue;const f=clamp(1.15-d/far),e=v(o.x-p.x,0,o.z-p.z);if(e.lengthSq()<.01)e.set(1,0,0);e.normalize();if(!hostile(w,o)&&!o.fall){o.gust={born:t,x:e.x,z:e.z,strength:f};continue}harm(w,o,54*f*strength(w.s,'storm'),e,c,50*f);if(f>.3)send(o,e,7*f,5*f,w)}
 for(const o of [...w.beasts||[]]){if(o===foe||o.hp<=0||(species[o.kind]||fowl[o.kind])?.tame)continue;const c=heart(o),d=c.distanceTo(p);if(d<5.4*S)harm(w,o,50*clamp(1.15-d/(5.4*S)),sub(c,p).setY(0).normalize(),c)}
 const k=clamp(1.2-dist(p,w.p)/38);shake(w,S*k);w.kick=max(w.kick||0,k);w.jolt=max(w.jolt||0,.6*S*k);w.glare=max(w.glare||0,.55*S*k);w.hook.vibrate?.(Math.round(70*S*k))
}
// ------------------------------------------------------------- the last blow
// A white ring, red strokes crossed over it, and what was there hangs in the air as splinters.
function shatter(w,o,c,dir){
 const p=w.p,pow=strength(w.s,'storm'),foe=!o.kind&&['bandit','wraith','wolf'].includes(o.role)||o.undead||o.kind,strong=o.kind&&(o.maxHP||0)>260;harm(w,o,strong?150*pow:9999,dir,c,0)
 const big=o.kind?clamp((species[o.kind]?.h||.8)*1.1,.6,2):1;see(w,{kind:'shards',p:c.clone(),dir:dir.clone(),life:2.5,n:w.heavy?360:760,S:big,seed:w.number%977,floor:w.land.floor(c.x,c.z)});see(w,{kind:'bloom',p:c.clone(),S:2.3*big,life:.24});see(w,{kind:'flood',p:c.clone(),life:.2});for(const [a,S] of [[.55,7],[-.42,6.2]])see(w,{kind:'slash',p:c.clone(),a,S,life:.42,band:16,w:.17});sparks(w,c,30,1.35,14);sparks(w,c,12,1.1,12);flash(w,c,dir,1.3,1)
 burstOfAir(w,c,dir,1.5);shock(w,c,.3,'player');w.fx('shatter',c,0);w.fx('boom',c,0);w.fx('thunder',c,0);w.halt=.12;shake(w,.95);w.kick=1;w.jolt=max(w.jolt||0,.5);w.hook.vibrate?.(75);w.event('shattered',o.id||o.kind)
 // Robbers, beasts and ghosts are gone with it. Others leave a body behind, for those who will miss them.
 if(o.hp<=0&&foe){if(o.kind)w.beasts=w.beasts.filter(q=>q!==o);else{o.fall=null;o.tumble=null;o.gone=true;o.zone=9;w.folk=w.folk.filter(q=>q!==o);w.folkChanged=true}}
 const b=p.broom;if(b){p.vx-=dir.x*6;p.vz-=dir.z*6;p.vy+=1.5}
}
// ------------------------------------------------------------- shots and the beam
export function stepSky(w,dt,input={}){
 const p=w.p,t=w.s.time,on=ascendant(w),b=p.broom;if(w.sky?.length)w.sky=w.sky.filter(q=>t-q.born<q.life);if(w.comets?.length)comets(w,dt)
 if(!on){if(p.deed?.act?.startsWith('sky'))p.deed=null;w.beam=null;p.heldAt=null;return}
 if(b&&!b.sky||p.mount||p.swim||p.climb){w.beam=null;return}
 p.heldAt=input.cast?p.heldAt??t:null;const d=p.deed
 if(input.cast&&!d&&!p.swing&&!b?.strike&&!b?.carry&&t-p.heldAt>GATHER&&p.mana>8){p.deed={act:'skycharge',born:t,length:acts.skycharge.len,face:p.body??p.yaw,goal:p.yaw,k:0};if(!p.view)p.view=1;w.fx('charge',p.eye,0)}
 if(d?.act==='skycharge'){if(!input.cast||p.guard){p.deed=null;if(!p.guard)skyHit(w)}else if(t-d.born>READY){p.deed={...d,act:'skybeam',born:t,length:acts.skybeam.len,since:t};w.fx('surge',p.eye,0);w.fx('boom',p.eye,0);shake(w,.5);w.kick=1;w.hook.vibrate?.(50);w.beam={born:t,tick:t}}}
 else if(d?.act==='skybeam'){
  p.mana=w.s.cheats?.focus?p.mana:max(0,p.mana-20*dt);if(!input.cast||p.mana<=0||p.guard){const q=w.beam;if(q?.a)see(w,{kind:'dots',a:q.a.clone(),b:q.b.clone(),life:1.1,seed:w.number});w.beam=null;p.deed=null;return}
  beam(w,dt)
 }else w.beam=null
}
function beam(w,dt){
 const p=w.p,t=w.s.time,q=w.beam;if(!q)return;const H=handsOf(w),f=w.forward,a=(H?.[0]&&H[1]?H[0].clone().lerp(H[1],.5):v(p.x,p.y+1.3,p.z)).addScaledVector(f,.28),m=mark(w,70),goal=m&&m.d>2?m.c:p.eye.clone().addScaledVector(f,80),d=sub(goal,a).normalize();q.dir=q.dir?q.dir.lerp(d,min(1,dt*9)).normalize():d;const grow=clamp((t-q.born)/.16);let end=null,far=0,hitO=null,ground=false
 for(far=.8;far<78*grow+2;far+=.45){const c=a.clone().addScaledVector(q.dir,far);if(c.y<w.land.floor(c.x,c.z)+.1){end=c;ground=true;break}const pool=waterNow(c.x,c.z);if(pool&&c.y<pool.y){end=c;q.pool=pool;break}const o=w.space.around(c.x,c.z,.25).find(o=>!o.body&&w.space.contact(c.x,c.z,c.y-.25,.5,.25,o));if(o){end=c;hitO=o;break}}
 q.a=a;q.b=end||a.clone().addScaledVector(q.dir,far);q.end=!!end;if(w.broomless!==0&&p.broom){p.vx-=q.dir.x*5*dt;p.vy-=q.dir.y*5*dt;p.vz-=q.dir.z*5*dt}
 w.kick=max(w.kick||0,.32);shake(w,.12);if(t-q.tick<.1)return;q.tick=t;const pow=strength(w.s,'storm'),ab=sub(q.b,a),L=ab.length()
 const along=c=>{const u=clamp(sub(c,a).dot(ab)/max(.01,L*L));return a.clone().addScaledVector(ab,u).distanceTo(c)}
 for(const o of [...w.folk]){if(o.hp<=0||isChild(w.s,o)||!hostile(w,o)&&o!==m?.o)continue;const c=heart(o);if(along(c)<1.05){const e=v(q.dir.x,0,q.dir.z).normalize();harm(w,o,15*pow,e,c,o.tumble?0:16);if(o.hp<=0)send(o,e,8,4,w)}}
 for(const o of [...w.beasts||[]]){if(o.hp<=0||(species[o.kind]||fowl[o.kind])?.tame)continue;const c=heart(o);if(along(c)<1.2)harm(w,o,15*pow,v(q.dir.x,0,q.dir.z).normalize(),c)}
 if(q.end){const c=q.b;flash(w,c,q.dir.clone().multiplyScalar(-1),1.2,1);dust(w,c,q.dir.clone().multiplyScalar(-1),1.3);see(w,{kind:'splash',p:c.clone(),n:q.dir.clone(),S:1.9,life:.34,seed:w.number});for(const o of [...w.loose?.near(c.x,c.z,1.6)||[]])if(o!==w.hold?.b&&!o.gone){w.loose.kick(o,c,q.dir.x*3*min(8,o.spec.mass),1.5*min(8,o.spec.mass),q.dir.z*3*min(8,o.spec.mass));hurt(w,o,18*pow,q.dir)}
  if(hitO?.rad&&!hitO.stone&&!hitO.felled)w.timber.chop(hitO,w.p,.34);if(!(q.n=(q.n||0)+1)%1&&q.n%3===0){shock(w,c,.16,'player');w.fx('thump',c,0);if(ground&&!w.s.zone&&w.land.deck(c.x,c.z)==null&&!waterNow(c.x,c.z)&&q.n%6===0)crater(w,c.x,c.z,.7,.14)}if(q.pool)splash(w,{x:c.x,z:c.z},1.2,q.pool.y)}
 w.hook.vibrate?.(14)
}
function comets(w,dt){
 const t=w.s.time,left=[];for(const q of w.comets){
  const was=q.p.clone();if(alive(q.foe)){const d=sub(heart(q.foe),q.p),l=d.length();q.v.lerp(d.multiplyScalar(58/max(.05,l)),min(1,dt*(l<9?14:5)))}q.p.addScaledVector(q.v,dt);q.trail.push(q.p.clone());if(q.trail.length>9)q.trail.shift()
  const n=max(1,Math.ceil(q.p.distanceTo(was)/.16));let end=null,who=null;for(let i=1;i<=n&&!end;i++){const c=was.clone().lerp(q.p,i/n)
   for(const a of w.folk){if(a.hp<=0||a.fall||isChild(w.s,a))continue;const [lo,hi]=a.tumble?[heart(a),heart(a)]:bodyLine(a),y=clamp(c.y,lo.y,hi.y);if(hypot(c.x-lo.x,c.z-lo.z)<.4&&abs(c.y-y)<.3){end=c;who=a;break}}
   if(!end)for(const b of w.beasts||[])if(b.hp>0&&b.kind!=='trout'&&heart(b).distanceTo(c)<.45+((species[b.kind]||fowl[b.kind])?.rx||.25)){end=c;who=b;break}
   if(!end&&(c.y<w.land.floor(c.x,c.z)+.06||w.space.around(c.x,c.z,.08).some(o=>!o.body&&w.space.contact(c.x,c.z,c.y-.06,.12,.08,o))))end=c
   if(!end&&w.loose){const b=w.loose.near(c.x,c.z,.3).find(b=>b!==w.hold?.b&&!b.spec.scrap&&b.c.distanceTo(c)<b.rad*.75+.1);if(b){end=c;w.loose.kick(b,c,q.v.x*.12*min(9,b.spec.mass),1.6*min(9,b.spec.mass),q.v.z*.12*min(9,b.spec.mass));hurt(w,b,22*q.pow,q.v.clone().normalize())}}}
  if(!end&&t-q.born<2){left.push(q);continue}if(!end)continue
  const d=q.v.clone().normalize();if(who)harm(w,who,23*q.pow,v(d.x,0,d.z).normalize(),end,20);see(w,{kind:'shell',p:end.clone(),S:1.35,life:.4});see(w,{kind:'star',p:end.clone(),S:1,life:.1});sparks(w,end,13,1);flash(w,end,d.multiplyScalar(-1),.9);if(!w.silent)for(let i=0;i<6;i++){const e=v(span(-1,1),span(-.3,1),span(-1,1)).normalize();cloud(w,{p:end.clone(),v:e.multiplyScalar(span(2,5)),born:t+.05,life:span(.5,1),r0:.2,r1:span(.5,.95),heat:0,cool:1,kind:4,alpha:.4,drag:3.2,hold:.12})}w.fx('pop',end,4);const k=clamp(1-dist(end,w.p)/26);shake(w,.2*k);w.halt=max(w.halt||0,who?.03:0);w.event('cometed',who?.id||who?.kind||'')
 }
 w.comets=left
}
// ------------------------------------------------------------- somebody in his arms
export const canLift=(w,a)=>ascendant(w)&&a.hp>0&&!hostile(w,a)&&!a.fall&&!a.tumble&&!a.bound&&!a.tied&&a.altar==null&&!a.abed&&a.role!=='king'&&!w.s.zone
export function liftUp(w,a){if(!canLift(w,a)||w.hold||w.timber.held)return false;if(!w.p.broom)takeOff(w);const b=w.p.broom;if(!b?.sky)return false;b.carry=a;a.lifted=w.s.time;a.seat=-1;a.route=[];a.actionLocked=false;a.action='idle';a.task='High above the ground';w.say(a.name+': “Do not let go. Please do not let go.”',2.6);carry(w);return true}
export function carry(w){const p=w.p,b=p.broom,a=b?.carry;if(!a||a.hp<=0){b.carry=null;if(a){a.lifted=0;a.abed=null;a.lie=null}return}const s=sin(b.yaw),c=cos(b.yaw),L=b.lean,f=lerp(.42,.5,L);a.lifted=w.s.time;a.x=p.x+s*f;a.z=p.z+c*f;a.y=p.y+lerp(.98,.62,L);a.yaw=b.yaw;a.speed=0;a.walked=false;a.abed='sky';a.lie={x:a.x-cos(b.yaw)*.0,y:a.y,z:a.z,yaw:b.yaw+PI/2,up:true}
 const k=-.85;a.lie.x+=sin(a.lie.yaw)*k*(a.size||1);a.lie.z+=cos(a.lie.yaw)*k*(a.size||1)}
export function setDown(w){const p=w.p,b=p.broom,a=b?.carry;if(!a)return false;const x=p.x+sin(b.yaw)*.9,z=p.z+cos(b.yaw)*.9,g=w.land.floor(x,z);if(p.y-g>2.2){w.say('Too high to set '+a.name+' down.',1.4);return false}b.carry=null;a.lifted=0;a.abed=null;a.lie=null;a.x=x;a.z=z;a.y=g;a.trust=min(5,(a.trust||0)+1);a.home&&(a.route=[]);w.say(a.name+': “'+['I flew. I really flew.','Again? No. Not again.','Thank you. I need to sit down.'][Math.floor(R()*3)]+'”',2.4);return true}
// ------------------------------------------------------------- how the body stands
export function skyAct(w){const p=w.p,b=p.broom,t=w.s.time;if(b.strike)return ['skystrike',0];if(b.leap!=null&&t-b.leap<.4)return ['skyleap',clamp((t-b.leap)/.4)];if(b.carry)return ['skycarry',t/3%1];return b.lean>.45?['skyfly',t/1.6%1]:['skyhover',t/3.4%1]}
export function skyBody(w,q){const b=w.p.broom,o=bodySubject(w);return q?{...o,x:q.x,y:q.y+.05*sin(w.s.time*1.7)*(1-q.lean),z:q.z,yaw:b.yaw===o.yaw?q.yaw:o.yaw,sky:{pitch:q.pitch,roll:q.roll}}:o}
// ------------------------------------------------------------- the picture
const circle=(r,p,X,Y,rad,wide,a,kind,n=40,gaps=0,spin=0)=>{for(let g=0;g<(gaps||1);g++){const from=gaps?g/gaps+.03:0,to=gaps?(g+1)/gaps-.045*(1+g%2):1,m=max(6,Math.round(n*(to-from)));r.ribbon(Array.from({length:m+1},(_,i)=>{const b=(from+(to-from)*i/m)*TAU+spin,x=cos(b)*rad,y=sin(b)*rad;return {x:p.x+X.x*x+Y.x*y,y:p.y+X.y*x+Y.y*y,z:p.z+X.z*x+Y.z*y,w:wide*(gaps?sin(PI*clamp(i/m,.04,.96))**.35:1),a}}),kind)}}
const across=n=>{const X=abs(n.y)>.92?v(1,0,0):v(n.z,0,-n.x).normalize();return [X,v().crossVectors(n,X).normalize()]}
export function drawSky(w,r){
 const t=w.s.time,e=r.cam.matrixWorld.elements,X=v(e[0],e[1],e[2]),Y=v(e[4],e[5],e[6]),eye=r.cam.position
 for(const q of w.comets||[]){const l=q.trail;if(l.length>1)for(const [W,A,k] of [[.1,1.2,12],[.26,.34,15]])r.ribbon(l.map((c,i)=>{const u=i/(l.length-1);return {x:c.x,y:c.y,z:c.z,w:W*u**1.7,a:A*u}}),k);r.puff(q.p.x,q.p.y,q.p.z,.62,0,7,0,0,.9,9);r.puff(q.p.x,q.p.y,q.p.z,.26,0,0,0,0,1.7,9)}
 for(const q of w.sky||[]){const age=t-q.born,u=clamp(age/q.life),k=1-u;if(age<0)continue
  if(q.kind==='star'){const S=q.S*(.7+.5*u);for(const [d,L,W] of [[X,2.3,.03],[Y,1.5,.026],[X.clone().add(Y).normalize(),.55,.014],[X.clone().sub(Y).normalize(),.55,.014]])r.ribbon([-1,-.3,0,.3,1].map((f,i)=>({x:q.p.x+d.x*f*S*L,y:q.p.y+d.y*f*S*L,z:q.p.z+d.z*f*S*L,w:W*S*[.1,.6,2.2,.6,.1][i],a:1.5*k})),12);r.puff(q.p.x,q.p.y,q.p.z,S*.9,0,0,0,0,1.5*k,9)}
  else if(q.kind==='loop'){const [A,B]=across(q.n);circle(r,q.p,A,B,q.S*(.8+.45*Math.sqrt(u)),.022*(1+k),1.25*k,12,54,3,q.spin+age*3);circle(r,q.p,A,B,q.S*(.8+.45*Math.sqrt(u)),.07,.25*k,15,40,0)}
  else if(q.kind==='halo'){const [A,B]=q.face?[X,Y]:[q.X,q.Y],rad=q.S*(1-Math.exp(-4.5*u));const z=q.soft||1;circle(r,q.p,A,B,rad,q.w*(1+2*u),.9*k*z,q.band,46);circle(r,q.p,A,B,rad*.97,q.w*5,.2*k*z,q.band,40)}
  else if(q.kind==='shell'){const rad=q.S*(1-Math.exp(-5.5*u)),g=k**1.2;circle(r,q.p,X,Y,rad,.035*(1+q.S*.3),1.3*g,12,50);for(let i=0;i<3;i++){const a=i*1.05+q.born*7,n=v(sin(a),.35+.3*i,cos(a)).normalize(),[A,B]=across(n);circle(r,q.p,A,B,rad*.99,.016*(1+q.S*.3),.75*g,12,44,7,age*4+i)}r.puff(q.p.x,q.p.y,q.p.z,rad*1.5+.3,0,7,0,0,.5*g,9);r.puff(q.p.x,q.p.y,q.p.z,q.S*(q.S>2?.72:.42),0,0,0,0,(q.S>2?1.9:1.2)*k**3,9)}
  else if(q.kind==='sparks')for(const s of q.l){if(age>s.life)continue;const f=age/s.life,g=x=>(1-Math.exp(-3*x))/3,pos=x=>({x:q.p.x+s.v.x*g(x),y:max(q.floor+.02,q.p.y+s.v.y*g(x)-1.1*x*x),z:q.p.z+s.v.z*g(x)}),N=5,tail=.07+.16*f;r.ribbon(Array.from({length:N+1},(_,i)=>{const c=pos(max(0,age-tail*(1-i/N))),j=.05*f*sin(i*2.3+s.bend);return {x:c.x+X.x*j,y:c.y+j*.6,z:c.z+X.z*j,w:s.w*(.3+.7*i/N)*(1-.5*f),a:1.5*(1-f*f)*(i/N)**.5}}),q.tone)}
  else if(q.kind==='curl')for(let i=0;i<7;i++){const a0=i*TAU/7+q.seed,L=10;r.ribbon(Array.from({length:L+1},(_,j)=>{const s=j/L,a=a0+s*1.7+u*2.4,rad=q.S*(.5+2.6*u)*(1-.55*s);return {x:q.p.x+(q.X.x*cos(a)+q.Y.x*sin(a))*rad+q.n.x*s*3.2*q.S,y:q.p.y+(q.X.y*cos(a)+q.Y.y*sin(a))*rad+q.n.y*s*3.2*q.S,z:q.p.z+(q.X.z*cos(a)+q.Y.z*sin(a))*rad+q.n.z*s*3.2*q.S,w:.018*q.S*sin(PI*s),a:.8*k*smooth(0,.15,u)}}),1)}
  else if(q.kind==='line')r.ribbon([0,.15,.85,1].map((f,i)=>({x:lerp(q.a.x,q.b.x,f),y:lerp(q.a.y,q.b.y,f),z:lerp(q.a.z,q.b.z,f),w:q.w*(i%3?1:.05)*(1-.6*u),a:1.2*k})),q.band)
  else if(q.kind==='streak'){const c=rng(q.seed);for(let i=0;i<4;i++){const o=X.clone().multiplyScalar((c()-.5)*1.3).addScaledVector(Y,(c()-.5)*1.3);r.ribbon([0,.5,1].map((f,j)=>({x:q.p.x+o.x-q.n.x*q.S*f*(1+2*u),y:q.p.y+o.y-q.n.y*q.S*f*(1+2*u),z:q.p.z+o.z-q.n.z*q.S*f*(1+2*u),w:.045*[.2,1,.1][j],a:.9*k})),13)}}
  else if(q.kind==='pillar'){const c=rng(floor(q.seed*7)+3),tall=q.tall||3.6,B=q.band||14,n=q.tall?30:26;for(let i=0;i<n;i++){const a=c()*TAU,rad=.34*q.S*Math.sqrt(c())*(1+.5*u),y0=(c()*(q.tall?tall:1.9)-.1)*1,len=(.35+1.1*c())*(q.tall?2.6:.6+1.9*Math.sqrt(u)),up=(c()-.25)*(q.tall?9:4.2)*u,w0=(.022+.055*c())*q.S*(1-.6*u),x=q.p.x+cos(a)*rad+q.way.x*u*c()*5,z=q.p.z+sin(a)*rad+q.way.z*u*c()*5,f=k*smooth(0,.05,u+.03)*(q.tall?clamp(1.25-u*1.6+.5*c()):1);if(f<.03)continue;r.ribbon([0,.35,.7,1].map((s,j)=>({x:x+.05*sin(s*5+i+age*9),y:q.p.y+y0+up+len*s,z:z+.05*cos(s*4+i),w:w0*[.1,1,.8,.05][j],a:1.15*f})),B)}
   const g=q.tall?1:k;for(let i=0;i<(q.tall?7:3);i++)r.puff(q.p.x,q.p.y+(q.tall?.8+i*1.9:.45+.6*i),q.p.z,(q.tall?1.3:.75)*q.S*(.8+.4*u),0,q.tall?5:6,0,0,.5*k*k*g,9)}
  else if(q.kind==='threads'){const c=rng(q.seed);for(let i=0;i<16;i++){const a=c()*TAU,rad=q.S*(.3+.8*c()),h=3+5*c(),b=(c()-.5)*1.4;r.ribbon(Array.from({length:7},(_,j)=>{const s=j/6;return {x:q.p.x+cos(a)*rad*(1+b*s*s),y:q.p.y+h*s*smooth(0,.3,u)+u*1.5,z:q.p.z+sin(a)*rad*(1+b*s*s),w:.03+.05*s,a:.5*k*sin(PI*min(1,s+.08))}}),1)}}
  else if(q.kind==='slash'){const d=X.clone().multiplyScalar(cos(q.a)).addScaledVector(Y,sin(q.a)),L=q.S*(.55+.45*smooth(0,.2,u)),a=k**.7;for(const [W,A] of [[1,1.35],[3.2,.3]])r.ribbon([-1,-.4,0,.4,1].map((f,i)=>({x:q.p.x+d.x*f*L,y:q.p.y+d.y*f*L,z:q.p.z+d.z*f*L,w:q.w*W*[.15,.75,1,.75,.15][i]*(1-.55*u),a:A*a})),q.band)}
  else if(q.kind==='bloom'){const rad=q.S*(.35+.75*Math.sqrt(u));circle(r,q.p,X,Y,rad,q.S*.3*(1-.5*u),1.5*k**.7,12,44);r.puff(q.p.x,q.p.y,q.p.z,rad*1.25,0,6,0,0,.8*k,9)}
  else if(q.kind==='flood'){r.puff(q.p.x,q.p.y,q.p.z,13,0,6,0,0,.62*k,9);r.puff(q.p.x,q.p.y,q.p.z,6,0,6,0,0,.4*k,9)}
  else if(q.kind==='splash'){const [A,B]=across(q.n);circle(r,q.p,A,B,q.S*(.3+u),.07,1.1*k,13,40,6,q.seed);circle(r,q.p.clone().addScaledVector(q.n,-.35),A,B,q.S*(.2+.75*u),.16,.4*k,17,36);r.puff(q.p.x,q.p.y,q.p.z,q.S,0,5,0,0,.8*k,9)}
  else if(q.kind==='dots'){const c=rng(q.seed),L=q.a.distanceTo(q.b),n=min(70,Math.round(L*1.6)),d=sub(q.b,q.a).normalize();for(let i=0;i<n;i++){if(c()<u*.9)continue;const s=(i+c())/n*L,o=.05+.25*u,x=q.a.x+d.x*s+(c()-.5)*o,y=q.a.y+d.y*s+(c()-.5)*o+.25*u*(c()-.3),z=q.a.z+d.z*s+(c()-.5)*o,l=.1+.16*c();r.ribbon([0,1].map(f=>({x:x+d.x*l*f,y:y+d.y*l*f,z:z+d.z*l*f,w:.016,a:1.1*k})),13)}}
  else if(q.kind==='shards')shards(r,q,age,u,eye)
 }
 const q=w.beam;if(q?.a&&q.b){
  // A core of white that grows thicker on its way, a coat of cyan round it, rings where it leaves and where it ends.
  const L=q.a.distanceTo(q.b),d=sub(q.b,q.a).normalize(),on=smooth(0,.14,t-q.born),n=9,wob=i=>1+.07*sin(t*41+i*1.9);for(const [W,G,A,K] of [[.26,1.15,1.6,13],[.62,2.3,.75,17],[1.3,3.9,.32,17]])r.ribbon(Array.from({length:n+1},(_,i)=>{const s=(i/n)**1.5;return {x:q.a.x+d.x*L*s,y:q.a.y+d.y*L*s,z:q.a.z+d.z*L*s,w:lerp(W,G,smooth(0,.5,s))*on*wob(i),a:A*(i?1:.6)}}),K)
  for(let i=0;i<5;i++){const a0=i*TAU/5+t*13;r.ribbon(Array.from({length:15},(_,j)=>{const s=j/14*min(L,22),a=a0+s*.55,[A,B]=across(d),o=.24+.035*s;return {x:q.a.x+d.x*s+(A.x*cos(a)+B.x*sin(a))*o,y:q.a.y+d.y*s+(A.y*cos(a)+B.y*sin(a))*o,z:q.a.z+d.z*s+(A.z*cos(a)+B.z*sin(a))*o,w:.02,a:.9*on*sin(PI*clamp(j/14,.02,.98))}}),13)}
  const [A,B]=across(d);for(let i=0;i<2;i++){const u=(t*2.6+i*.5)%1;circle(r,q.a,A,B,.25+1.05*u,.05,1.1*(1-u)*on,13,36,5,t*5+i)}r.puff(q.a.x,q.a.y,q.a.z,1.15,0,5,0,0,1.5*on,9);r.puff(q.a.x,q.a.y,q.a.z,.42,0,0,0,0,1.6*on,9);if(q.end){r.puff(q.b.x,q.b.y,q.b.z,2.6,0,5,0,0,1.3*on,9);r.puff(q.b.x,q.b.y,q.b.z,1.1,0,0,0,0,1.5*on,9)}}
}
// Thrown out at once, caught by the air, and then they hang and drift, turning and flashing.
function shards(r,q,age,u,eye){
 const c=rng(q.seed),n=q.n,k=smooth(1,.72,u),g=(1-Math.exp(-5.2*age))/5.2,near=max(1,q.p.distanceTo(eye)/7);if(near>9)return
 for(let i=0;i<n;i++){const a=c()*TAU,h=c()*2-1,f=Math.sqrt(1-h*h),far=c(),s=(far<.14?24+20*c():1.5+7.5*far)*q.S,x0=(c()-.5)*.5*q.S,y0=(c()-.5)*1.7*q.S,z0=(c()-.5)*.5*q.S,life=.45+.55*c(),sz=(.02+.045*c()*c())*near*(far<.14?.7:1),spin=c()*99;if(u>life)continue
  const vx=cos(a)*f*s+q.dir.x*s*.45,vy=h*s*.8+1.4,vz=sin(a)*f*s+q.dir.z*s*.45,x=q.p.x+x0+vx*g,z=q.p.z+z0+vz*g;let y=q.p.y+y0+vy*g+.16*age*sin(spin)-.32*max(0,age-.9)**2;if(y<q.floor+.02)y=q.floor+.02
  // While it still flies it is a stroke; later a splinter that glitters.
  const fly=Math.exp(-5.2*age)*.05,tw=.45+.55*abs(sin(spin+age*(4+6*c()))),e=.7+.6*c(),lx=vx*fly+sin(spin+age*3)*sz*e,ly=vy*fly+cos(spin*1.7+age*2)*sz*e,lz=vz*fly+cos(spin+age*3)*sz*e;r.ribbon([{x:x-lx,y:y-ly,z:z-lz,w:sz*.75,a:.8*k*tw},{x:x+lx,y:y+ly,z:z+lz,w:sz*.6,a:.95*k*tw}],i%11?14:16)}
}
// On the body as it is drawn: light that burns in both hands, lines of it along his clothes, and the four
// threads he draws through the sky. B: the bones of the figure.
export function drawAura(w,r,B,hands,feet,a){
 const p=w.p,t=w.s.time,b=p.broom?.sky?p.broom:null,hot=p.deed?.act?.startsWith('sky')?1.7:p.swing?.tool===ASCEND?1.35:b?1:.75,V=b?b.speed:0,cold=b?smooth(28,44,V)*clamp(.3-sin(p.pitch||0)*-1.2):0
 hands.forEach((h,i)=>{if(!h)return;const k=hot*(.85+.15*sin(t*21+i*2));r.puff(h.x,h.y,h.z,.34,0,7,0,0,.85*k,9);r.puff(h.x,h.y,h.z,.13,0,0,0,0,1.1*k,9);for(let j=0;j<5;j++){const c=rng(floor(t*15)*7+j*13+i*101),x=(c()-.5)*.16,z=(c()-.5)*.16,l=.1+.2*c();r.ribbon([0,.5,1].map((s,m)=>({x:h.x+x*(1-.4*s),y:h.y-.05+l*s,z:h.z+z*(1-.4*s),w:.02*[.4,1,.05][m],a:.7*k*(1-.5*s)})),15)}})
 // The seams glow: collar, both edges of the coat, down the back, along the arms.
 const T=B[1],P=B[0],lines=[],back=a?.plate?-.2:-.165;for(const s of [-1,1]){lines.push([xf(T,v(s*.07,.57,back*.6)),xf(T,v(s*.15,.46,back)),xf(T,v(s*.1,.24,back)),xf(T,v(s*.105,.04,back)),xf(P,v(s*.15,-.16,back)),xf(P,v(s*.19,-.4,back*.95))]);lines.push([xf(T,v(s*.07,.57,.08)),xf(T,v(s*.085,.42,.15)),xf(T,v(s*.07,.2,.158)),xf(T,v(s*.09,.02,.15)),xf(P,v(s*.14,-.18,.15))]);const A=s<0?3:6;lines.push([xf(B[A],v(s*.062,.02,0)),xf(B[A],v(s*.058,.27,0)),xf(B[A+1],v(s*.05,.06,0)),xf(B[A+1],v(s*.042,.22,0))])}
 const d=max(1,r.cam.position.distanceTo(v(p.x,p.y+1,p.z))/4.5);for(const l of lines){r.ribbon(l.map(q=>({x:q.x,y:q.y,z:q.z,w:.0075*d,a:1.2*min(1.2,hot)})),12);r.ribbon(l.map(q=>({x:q.x,y:q.y,z:q.z,w:.03*d,a:.24*hot})),15)}
 if(!b)return;if(cold>.02){const c=xf(T,v(0,.1,0));r.puff(c.x,c.y,c.z,1.25,0,5,0,0,.55*cold,9)}
 const from=[hands[0],hands[1],feet[0],feet[1]];b.trails.forEach((l,i)=>{const h=from[i];if(l.length<3||!h)return;const pts=l.slice(0,-1).map(q=>{const u=(t-q.t)/1.5;return {x:q.x,y:q.y,z:q.z,w:(i<2?.06:.07)+.17*u,a:q.k*(1-u)**1.3}});if(l.at(-1).k>.02)pts.push({x:h.x,y:h.y,z:h.z,w:.03,a:l.at(-1).k});r.ribbon(pts.map(q=>({...q,a:q.a*.72})),15);r.ribbon(pts.map(q=>({...q,w:q.w*.24,a:q.a*.34})),12)})
}
void mul;void at;void turn;void add
