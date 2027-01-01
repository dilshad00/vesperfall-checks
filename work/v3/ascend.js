import {v,at,add,sub,mul,xf,sin,cos,abs,min,max,clamp,lerp,hypot,atan2,smooth,approach,turn,angleDiff,dist,planar,rng,floor,PI,TAU,Quaternion,Matrix4} from './core'
import {acts} from './fight'
import {begin,share,bodyLine} from './blade'
import {bounds,leaveBroom,roofAt} from './broom'
import {blowWalls,foreseeWalls} from './destroy'
import {shore} from './layout'
import {shake,tremble} from './combat'
import {hostile} from './citizens'
import {isChild} from './kin'
import {hurtBeast} from './fauna'
import {species} from './critters'
import {fowl} from './birds'
import {tumble,heartOf} from './impact'
import {wear,reeling} from './poise'
import {shock} from './shock'
import {cloud,explode} from './blast'
import {breakRock,isRock,quarried} from './quarry'
import {blowWorks} from './works'
import {blowStones} from './breaking'
import {flash,embers,dust} from './strikefx'
import {crater} from './dirt'
import {hurt} from './things'
import {waterNow} from './flood'
import {splash} from './water'
import {strength,learned} from './equipment'
import {handsOf,bodySubject} from './wayfarer'
import {drawPerson} from './motion'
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
// Seen from within.
export const within=w=>w.p.broom?w.p.broom.eyes>.5:!w.p.view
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
 const b=p.broom={sky:true,born:w.s.time,view:p.view,leap:ground?w.s.time:null,speed:hypot(p.vx,p.vz),x:p.x,y,z:p.z,yaw:p.walkYaw??p.yaw,pitch:0,roll:0,lean:0,spin:0,yawRate:0,camY:y,boost:0,kick:0,camYaw:p.yaw,camPitch:w.pitch,camYawRate:0,camPitchRate:0,tilt:0,dist:3.6,side:.5,lift:0,fov:58,rush:0,mode:p.view===0?2:0,eyes:p.view===0?1:0,path:[],flex:{side:0,vs:0,arch:0,va:0},strafe:0};still(b)
 p.view=1;p.air=false;p.vy=ground?0:max(p.vy,2);w.trail=[];w.foam=[[],[]];w.lines=[]
 if(ground){ringOfDust(w,p.x,y,p.z,.9,16);w.fx('land',p.eye,0)}w.fx('gale',p.eye,0);w.hook.vibrate?.(24);w.event('ascend','up');w.hook.changed?.();return true
}
export function endFlight(w){
 const p=w.p,b=p.broom;if(!b?.sky)return;if(b.carry)setDown(w,true);p.broom=null;p.view=b.mode===2?0:b.view||1;p.walkYaw=b.yaw;p.swing=p.deed=null;p.unseen=0;const y=w.land.floor(p.x,p.z);p.air=p.y>y+.1;p.vy=min(0,p.vy);p.vx*=.5;p.vz*=.5;w.event('ascend','down');w.hook.changed?.()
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
 const lifting=scooping(b,t);if(lifting)input={...input,x:0,z:0,up:false,guard:false,run:false}
 const s=p.swing,busy=!!(s||p.deed),push=lifting?0:hypot(x,z),race=push>.5&&!!input.run&&!busy&&!b.strike&&age>.3,look=v(sin(p.yaw)*cos(p.pitch),-sin(p.pitch),cos(p.yaw)*cos(p.pitch)),side=v(-cos(p.yaw),0,sin(p.yaw))
 // Speed is built up in the air: the longer he races the faster he goes, and a dive adds to it.
 b.boost=approach(b.boost,race?1:0,race?.62:1.5,dt);if(race&&!b.racing){b.kick=1;b.boost=max(b.boost,.22);burstOfAir(w,v(p.x,p.y+.9,p.z),look,1);w.fx('surge',p.eye,0);w.hook.vibrate?.(24);shake(w,.22)}
 if(race&&b.boost>.8&&!b.broke){b.broke=true;b.whirl=t;b.kick=1;burstOfAir(w,v(p.x,p.y+.9,p.z),look,1.7);w.fx('boom',p.eye,0);shake(w,.35);w.kick=max(w.kick||0,.5)}if(!race)b.broke=false
 b.racing=race;b.kick=approach(b.kick,0,2.2,dt)
 let want=v();const pace=lerp(CRUISE,FAST,b.boost)*(busy?.45:1)*(b.carry?.72:1)
 if(push>.05&&!lifting){want.addScaledVector(look,z*pace).addScaledVector(side,-x*min(pace,17));if(z>.3&&want.y<0)want.multiplyScalar(1+.35*clamp(p.pitch))}
 want.y+=((input.up?8.5:0)-(input.guard?10:0))*(1-.4*b.boost)
 if(b.leap!=null){const u=t-b.leap;if(u<.1)want.set(0,0,0);else if(u<.42)want.y=max(want.y,11);else b.leap=null}
 let pull=busy?7:lerp(5.2,2.6,b.boost)
 // Struck from the air: nothing but the way to the one who is meant.
 if(b.strike){const q=b.strike,c=alive(q.foe)?heart(q.foe):q.goal,to=sub(c,v(p.x,p.y+1,p.z)),d=to.length();q.goal=c;want=to.multiplyScalar(64/max(.1,d));pull=12;if(d<1.9||t-q.born>1.5){land(w,q.foe,d<2.6);return}if(w.number%2===0)see(w,{kind:'streak',p:v(p.x,p.y+1,p.z),n:want.clone().normalize(),life:.5,S:2.6,seed:w.number})}
 // With his fists he stays on the one he beats.
 else if(s?.foe&&alive(s.foe)){const c=heart(s.foe),o=v(c.x-p.x,0,c.z-p.z);if(o.lengthSq()<.01)o.set(sin(b.yaw),0,cos(b.yaw));o.normalize();const to=v(c.x-o.x*1.02-p.x,c.y-1.16-p.y,c.z-o.z*1.02-p.z),d=to.length();want.addScaledVector(to,min(13,20/max(.1,d)));pull=14}
 p.vx=approach(p.vx,want.x,pull,dt);p.vy=approach(p.vy,want.y,pull,dt);p.vz=approach(p.vz,want.z,pull,dt)
 const out=p.x-shore(p.z)-150;if(out>0){p.vx=min(p.vx,-out*.4);if((w.until||0)<t)w.say('Only sea lies out there.',2)}
 // ---- the solid world. At speed there is none: what stands in his way breaks, and he flies on.
 ram(w,b,race,dt);const pierce=t<(b.pierce||0)
 const px=p.x,pz=p.z,go=hypot(p.vx,p.vz)*dt,n=max(1,Math.ceil(go/.3));let moved=0;if(pierce){p.x+=p.vx*dt;p.z+=p.vz*dt;moved=go}else for(let i=0;i<n;i++)moved+=w.space.move(p,p.vx*dt/n,p.vz*dt/n,.32)
 let under=pierce?ground(w,p):bounds(w,p.x,p.z,p.y);if(!pierce&&under.low-p.y>2.4){p.x=px;p.z=pz;moved=0;under=bounds(w,px,pz,p.y)}
 const V=hypot(hypot(p.vx,p.vy),p.vz)
 if(go>.1&&moved<go*.45){if(V>17&&t-(b.bumped||-9)>.4){b.bumped=t;const d=v(p.vx,p.vy,p.vz).normalize(),c=v(p.x+d.x*.5,p.y+1,p.z+d.z*.5);flash(w,c,d.clone().multiplyScalar(-1),1.3);dust(w,c,d.clone().multiplyScalar(-1),2);see(w,{kind:'shell',p:c,S:1.6,life:.35});w.fx('thump',c,8);shake(w,.5);w.hook.vibrate?.(45);if(b.strike){land(w,b.strike.foe,false);return}}p.vx*=.3;p.vz*=.3;b.boost*=.4}
 const fall=-p.vy;p.y+=p.vy*dt;const ceiling=under.low+95;if(p.y>ceiling){p.y=approach(p.y,ceiling,4,dt);p.vy=min(p.vy,0)}
 if(p.y>under.high){p.y=max(under.low+.05,under.high);p.vy=min(0,p.vy)}
 const wet=!!under.water,low=under.low+(wet?.35:.04);if(p.y<low){
  const speed=hypot(p.vx,p.vz),steep=fall>.6*speed;
  if(!wet&&age>.45&&b.leap==null&&(input.guard||steep&&fall>6||speed<2.5&&!input.up&&fall>.5)){p.y=low;touchDown(w,fall,speed);return}
  p.y=low;if(p.vy<0)p.vy=max(0,-p.vy*.1);if(wet&&speed>8&&w.number%4===0){splash(w,{x:p.x,z:p.z},.5,under.water.y);w.ripples?.drop(p.x,p.z,.07,.4)}}
 // ---- the body: upright when he hangs in the air, along the way he goes when he flies
 const H=hypot(p.vx,p.vz),flat=b.strike?1:smooth(6,15,V)*(s||p.deed?.15:1)*(z<-.2?.25:1)*(b.carry?.5:1)
 const face=b.strike||flat>.4&&H>3?atan2(p.vx,p.vz):s?.foe&&alive(s.foe)?planar(p,s.foe):p.yaw
 b.yawRate=spring(b.yawRate,angleDiff(b.yaw,face),b.strike?16:7.5,dt,b.strike?30:8);b.yaw+=b.yawRate*dt
 b.lean=approach(b.lean,flat,b.strike?16:5.5,dt);const climb=atan2(-p.vy,max(.01,H));b.pitch=approach(b.pitch,b.lean*(1.38+clamp(climb,-1.35,1.4)*.94)+(1-b.lean)*clamp((z>0?.16:-.1)*min(1,V/8)*(push>.05?1:0),-.2,.2),b.strike?18:7,dt)
 b.roll=approach(b.roll,clamp(-b.yawRate*.3*b.lean-x*.2*(1-b.lean),-1,1),6,dt)
 {const f=b.flex,bow=clamp((b.pitch-(b.was.pitch??b.pitch))/dt,-6,6),want=[clamp(b.yawRate*.36*b.lean+x*.55*(1-.75*b.lean)*-1,-1.1,1.1),clamp(-bow*.24*b.lean+b.kick*.75+(1-b.lean)*(z*-.25+clamp(p.vy*.05,-.4,.4)),-1,1)];for(let i=0;i<2;i++){const h=dt/2;f.vs+=((want[0]-f.side)*58-f.vs*8.2)*h;f.side+=f.vs*h;f.va+=((want[1]-f.arch)*58-f.va*8.2)*h;f.arch+=f.va*h}f.side=clamp(f.side,-1.3,1.3);f.arch=clamp(f.arch,-1.2,1.2)}
 // Breaking through the air he turns once about himself.
 if(b.whirl!=null){const u=(t-b.whirl)/.62;if(u>=1){b.whirl=null;b.spin=0;b.was.spin=0}else b.spin=TAU*smooth(0,1,u)*(b.flex.side<0?1:-1)}
 if(b.top>26&&V<b.top*.72&&push<.2)b.brake=t;b.top=max(V,(b.top||0)-34*dt)
 b.eyes=approach(b.eyes,b.mode===2?1:0,6.5,dt)
 b.x=p.x;b.y=p.y;b.z=p.z;b.speed=V;b.camY=approach(b.camY,p.y+p.vy*.03,13,dt)
 b.camYawRate=spring(b.camYawRate,angleDiff(b.camYaw,p.yaw),10,dt,8);b.camYaw+=b.camYawRate*dt;b.camPitchRate=spring(b.camPitchRate,p.pitch-b.camPitch,9,dt,6);b.camPitch+=b.camPitchRate*dt
 const f=smooth(8,FAST,V);b.tilt=approach(b.tilt,-b.roll*.16,4,dt);b.dist=approach(b.dist,4+3.9*f+1.1*b.kick+(b.strike?1.5:0),2.8,dt);b.side=approach(b.side,(busy?.95:.55)*(1-.7*f),3,dt);b.lift=approach(b.lift,clamp(-p.vy*.012,-.35,.35),3,dt);b.fov=approach(b.fov,58+19*f+7*b.kick,3.2,dt);b.rush=approach(b.rush,smooth(12,FAST,V)*.95+.35*b.kick,4,dt)
 // ---- the way he came. The four threads of light are laid along it (drawTrails).
 if(!w.silent){const d=v(p.vx,p.vy,p.vz).multiplyScalar(1/max(.1,V)),S=v(-d.z,0,d.x),l=b.path,o=l.at(-1);if(S.lengthSq()<.02)S.set(o?.sx??1,0,o?.sz??0);S.normalize();if(o){S.lerp(v(o.sx,0,o.sz),.72).normalize()}l.push({x:p.x,y:p.y+.95,z:p.z,sx:S.x,sz:S.z,k:smooth(10,19,V)*(t<(p.unseen||0)?0:1),t});while(l.length>2&&t-l[0].t>1.7)l.shift()}
 if(w.number%3===0&&V>24&&!w.silent){const d=v(p.vx,p.vy,p.vz).normalize(),a=R()*TAU,X=v(d.z,0,-d.x).normalize(),Y=v().crossVectors(d,X),o=X.multiplyScalar(cos(a)).addScaledVector(Y,sin(a));cloud(w,{p:v(p.x,p.y+.95,p.z).addScaledVector(d,.6).addScaledVector(o,.45),v:o.multiplyScalar(4).addScaledVector(d,V*.55),born:t,life:span(.2,.36),r0:.14,r1:span(.4,.7),heat:0,cool:1,kind:10,alpha:.75,drag:2.2,hold:.1})}
 // ---- blows
 if(s)stepBlow(w,s)
 p.air=false;p.swim=false;p.motion=0;p.rush=0;p.walkWeight=0;p.walkYaw=b.yaw;p.landed=null;p.pace=V;p.eye.set(p.x,p.y+1.62,p.z);w.updateLook()
 p.stamina=min(100,p.stamina+12*dt);p.mana=min(100,p.mana+(w.s.chimed?14.68:8.5)*dt);w.focus=null;w.glow=null;if(b.carry)carry(w)
}
function stepBlow(w,s){const p=w.p,A=acts[s.act],u=share(w,s);if(!A){p.swing=null;return}if(A.let!=null&&u>=A.let&&!s.hit){s.hit=true;release(w,s)}if(u>=1||s.next&&u>=(A.let??.4)+.22){const more=s.next;p.swing=null;if(more)skyHit(w)}}
// Trees, rocks, walls, roofs, furniture: looked for a few steps ahead, broken just before he is there.
const RAM=17
const ground=(w,p)=>{const q=waterNow(p.x,p.z),g=w.land.ground(p.x,p.z);return {low:q&&q.y>g?q.y:g,high:1e9,water:q&&q.y>g?q:null}}
function ram(w,b,race,dt){
 const p=w.p,t=w.s.time,V=Math.hypot(p.vx,p.vy,p.vz);if(V<RAM||b.carry||!(race||b.strike||b.boost>.2)){
  // Slower now, but still in the middle of a wall: first he comes out of it.
  if(t<(b.pierce||0)&&V>3&&!w.space.free(p.x,p.z,.32))b.pierce=t+.1;return}
 const d=v(p.vx,p.vy,p.vz).multiplyScalar(1/V),from=v(p.x,p.y+.95,p.z);if(w.number%9===0)foreseeWalls(w,from,v(p.vx,p.vy,p.vz),0,1.2)
 let hit=0,at0=null;const reach=1.1+V*.05;for(let f=.2;f<reach;f+=.45){
  const c=from.clone().addScaledVector(d,f);for(const o of w.space.around(c.x,c.z,.5)){
   if(o.body||o.felled||!w.space.contact(c.x,c.z,c.y-.75,1.5,.5,o))continue
   if(o.rad&&!o.stone&&!isRock(o)&&o.p){for(let i=0;i<5&&!o.felled;i++)w.timber.chop(o,p,8);hit=max(hit,1);at0??=c;b.pierce=t+.22;continue}
   if(isRock(o)){if(!quarried(w.s,o.id))breakRock(w,o,true);hit=max(hit,2);at0??=c;b.pierce=t+.22;continue}
   if(c.y<w.land.ground(c.x,c.z)+.15)continue;hit=max(hit,3);at0??=c;b.pierce=t+.3}
  const roof=roofAt(w,c.x,c.z,c.y);if(roof&&c.y>roof.eave-.3&&c.y<roof.top+.4){hit=3;at0??=c;b.pierce=t+.3}
  for(const o of w.loose?.near(c.x,c.z,1)||[])if(o!==w.hold?.b&&!o.gone&&!o.spec.scrap&&o.c.distanceTo(c)<1.1+o.rad*.5){const m=min(12,o.spec.mass);w.loose.kick(o,c,d.x*9*m,(d.y*9+3)*m,d.z*9*m);hurt(w,o,120,d);hit=max(hit,1);at0??=c}}
 if(hit===3&&t-(b.broken||-9)>.05){b.broken=t;const c=at0.clone().addScaledVector(d,.4);blowWalls(w,c,.62,'player',d);blowWorks(w,c,.6);blowStones(w,c,.6)}
 for(const o of [...w.folk]){if(o.hp<=0&&!o.fall||o===b.strike?.foe)continue;const c=heart(o);if(c.distanceTo(from)>1.5)continue;const e=v(d.x,0,d.z);if(e.lengthSq()<.01)e.set(1,0,0);e.normalize();if(hostile(w,o)&&!isChild(w.s,o)){if(t-(o.rammed||-9)>.6){Object.defineProperty(o,'rammed',{value:t,writable:true,configurable:true,enumerable:false});harm(w,o,70*strength(w.s,'storm'),e,c,60);send(o,e,9,6,w);hit=max(hit,1);at0??=c}}else if(o.hp>0&&!o.gust)o.gust={born:t,x:e.z,z:-e.x,strength:1}}
 if(!hit||t-(b.crash||-9)<.09)return;b.crash=t;const big=hit>1;b.boost=max(.35,b.boost-(big?.05:.02));dust(w,at0,d.clone().multiplyScalar(-1),big?2.2:1.1);if(big)ringOfAir(w,at0,d);shake(w,big?.22:.1);w.kick=max(w.kick||0,big?.35:.2);w.fx(big?'crack':'split',at0,big?10:5);if(hit===3)w.fx('rumble',at0,0);w.hook.vibrate?.(big?45:22);w.event('rammed',hit)
}
const ringOfAir=(w,p,d)=>{const [X,Y]=across(d);see(w,{kind:'halo',p:p.clone(),X,Y,S:3.4,life:.35,band:1,w:.03,soft:.7})}
// ------------------------------------------------------------- blink
// He burns up in white and violet shreds, a soft ring runs out from it, violet smoke stays where he was; and
// where the stick points, nine metres on, the pieces close up again to a man of light, who cools.
export function blink(w,input={}){
 const p=w.p,b=p.broom,t=w.s.time;if(t<(p.nextBlink||0)||p.mount||p.climb||w.timber.held)return false;if(!pay(w,5))return false
 const x=input.x||0,z=input.z||0,foe=hypot(x,z)<.2?mark(w,16):null,look=v(sin(p.yaw)*cos(p.pitch),b?-sin(p.pitch):0,cos(p.yaw)*cos(p.pitch)),from=v(p.x,p.y,p.z);let d
 // With the stick at rest: behind the one he looks at, or straight up.
 if(foe){const c=foe.c,o=v(c.x-p.x,0,c.z-p.z).normalize();d=v(c.x+o.x*1.7-p.x,b?c.y-1.1-p.y:0,c.z+o.z*1.7-p.z)}
 else if(hypot(x,z)<.2)d=b?v(0,5,0):v(-sin(p.walkYaw??p.yaw),0,-cos(p.walkYaw??p.yaw)).multiplyScalar(5)
 else d=look.multiplyScalar(z).add(v(-cos(p.yaw),0,sin(p.yaw)).multiplyScalar(-x)).normalize().multiplyScalar(9)
 const n=Math.ceil(d.length()/.28);for(let i=0;i<n;i++){w.space.move(p,d.x/n,d.z/n,.3);if(b){const q=bounds(w,p.x,p.z,p.y);p.y=clamp(p.y+d.y/n,q.low+.05,max(q.low+.05,min(q.high,q.low+95)))}else p.y=max(p.y-.3,w.land.floor(p.x,p.z))}
 const to=v(p.x,p.y,p.z),way=sub(to,from);if(foe){p.yaw=planar(p,foe.o);if(b)b.yaw=p.yaw;p.walkYaw=p.yaw}
 const along=way.lengthSq()>.01?way.clone().normalize():v(0,1,0),yaw=b?b.yaw:p.walkYaw??p.yaw,mid=c=>c.clone().add(v(0,1,0))
 see(w,{kind:'swarm',p:from.clone(),dir:along,yaw,mode:1,share:.3,S:1.06,life:.72});see(w,{kind:'swarm',p:to.clone(),dir:along,yaw,mode:2,share:.22,S:1.02,life:.42,wait:.05})
 see(w,{kind:'mist',p:from.clone(),S:1,life:1.15,seed:w.number});see(w,{kind:'mist',p:to.clone(),S:.55,life:.5,seed:w.number+5})
 see(w,{kind:'wave',p:mid(from),S:3.1,life:.5});see(w,{kind:'wave',p:mid(to),S:2,life:.42,wait:.07});see(w,{kind:'sheaf',a:mid(from),b:mid(to),life:.3,seed:w.number})
 see(w,{kind:'kite',p:mid(from),dir:along,S:1.5,life:.3})
 // What is drawn glides after; only he is there at once.
 p.glide={d:sub(from,to),at:t};if(b){for(const k of ['x','y','z'])b.was[k]=b[k]=p[k];b.camY=p.y;b.path.length=0}p.unseen=t+.17;p.untouched=t+.46;p.ghost=t;p.nextBlink=t+.3;p.swing=null;if(p.deed?.act?.startsWith('sky'))p.deed=null;p.vx*=.35;p.vz*=.35;w.fx('kiblink',p.eye,0);w.hook.vibrate?.(22);w.kick=max(w.kick||0,.55);w.glare=max(w.glare||0,.16);w.event('blink',p.id);return true
}
export const glideOf=w=>{const q=w.p.glide;if(!q)return null;const a=w.s.time-q.at;if(a>.6||a<0)return null;return q.d.clone().multiplyScalar(Math.exp(-11*a)*(1-smooth(.4,.6,a)))}
// ------------------------------------------------------------- what the attack button does
export function skyHit(w){
 const p=w.p,t=w.s.time,b=p.broom;if(p.mount||p.climb||w.timber.held||p.swim&&!b)return;if(b?.carry)return w.say('Your arms are full.',1)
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
  const mine=within(w);if(mine)see(w,{kind:'puffed',p:o.clone().addScaledVector(d,.5),n:d,S:.3,life:.2});else{see(w,{kind:'star',p:o.clone(),S:1.15,life:.13});see(w,{kind:'loop',p:o.clone().addScaledVector(d,-.28),n:d,S:.56,life:.34,spin:R()*TAU});see(w,{kind:'line',a:o.clone().addScaledVector(d,-1.6),b:o.clone().addScaledVector(d,2.6),life:.12,band:12,w:.035});flash(w,o,d,.35);}w.fx('kishot',o,0);shake(w,.07);w.hook.vibrate?.(10);if(b){p.vx-=d.x*1.4;p.vy-=d.y*1.4;p.vz-=d.z*1.4}w.event('comet',p.id);return
 }
 const foe=s.foe;if(!alive(foe))return;const c=heart(foe),my=v(p.x,p.y+1.2,p.z),to=sub(c,my),d=to.length();if(d>2.7)return;const dir=to.multiplyScalar(1/max(.05,d)),flatDir=v(dir.x,0,dir.z);if(flatDir.lengthSq()<.02)flatDir.copy(face);flatDir.normalize();const hitAt=c.clone().addScaledVector(dir,-.2)
 if(s.act==='skyburst')return shatter(w,foe,hitAt,flatDir)
 const heavy=s.act==='skykick',mine=within(w),S=(heavy?1.5:.85)*(mine?.4:1);harm(w,foe,(heavy?46:24)*pow,flatDir,hitAt,heavy?50:26);flash(w,hitAt,dir,S*.62);if(!mine)see(w,{kind:'shell',p:hitAt.clone(),S:heavy?1.9:.95,life:heavy?.42:.28});else see(w,{kind:'puffed',p:hitAt.clone(),n:dir.clone(),S:heavy?.55:.38,life:.24});sparks(w,hitAt,heavy?16:8,S);if(!mine)see(w,{kind:'star',p:hitAt.clone(),S:heavy?2:1.1,life:.14});w.fx('thump',hitAt,0);if(heavy){w.fx('boom',hitAt,0);see(w,{kind:'slash',p:hitAt.clone(),a:-.5,S:2.6,life:.2,band:16,w:.09});burstOfAir(w,hitAt,v(flatDir.x*.6,.8,flatDir.z*.6).normalize(),.8);send(foe,flatDir,7,7.5,w)}
 see(w,{kind:'swarm',p:hitAt.clone().add(v(0,-1.15,0)),dir:dir.clone(),yaw:p.yaw,mode:0,dim:mine,share:(heavy?.4:.16)*(mine?.6:1),S:heavy?.9:.55,life:3,floor:w.land.floor(hitAt.x,hitAt.z)});zigzags(w,hitAt,heavy?12:5,heavy?1:.6);w.halt=max(w.halt||0,heavy?.1:.05);shake(w,heavy?.55:.26);w.kick=max(w.kick||0,heavy?.75:.3);w.hook.vibrate?.(heavy?42:20);w.event('fist',s.act)
}
function harm(w,o,power,dir,c,poise=0){
 if(o.kind){hurtBeast(w,o,Math.round(power),'ki',dir,'player',c);return}
 if(o.fall){o.fall.rest=false;o.fall.life=0;o.fall.quiet=0;o.fall.shove={x:dir.x*5,y:3,z:dir.z*5};return}
 w.damage(o,Math.round(power),'ki',true,c,dir);if(o.hp>0){if(poise)wear(w,o,poise,dir);o.openUntil=max(o.openUntil||0,w.s.time+.9);o.nextStrike=max(o.nextStrike||0,w.s.time+1);if(!o.tumble&&poise<45)o.gust={born:w.s.time,x:dir.x,z:dir.z,strength:.55}}
}
// Thrown through the air.
function send(o,dir,out,up,w){if(o.kind)return;if(o.hp>0)tumble(w,o,dir,42+out*3,up*.5);const f=o.fall||o.tumble?.s;if(f){f.rest=false;f.life=0;f.quiet=0;f.shove={x:dir.x*out,y:up,z:dir.z*out}}}
const sparks=(w,p,n,S=1,tone=12)=>{const l=Array.from({length:n},()=>{const a=R()*TAU,h=span(-.35,1),q=Math.sqrt(max(0,1-h*h*.9));return {v:v(cos(a)*q,h,sin(a)*q).multiplyScalar(span(6,17)*S),life:span(.35,.95),w:span(.008,.02)*(.7+.4*S),bend:R()*99}});see(w,{kind:'sparks',p:p.clone(),l,life:1,tone,floor:w.land.floor(p.x,p.z)})}
// Thin crooked threads of violet light that fly out of it and hang in the air a while.
const zigzags=(w,p,n,S=1)=>see(w,{kind:'zig',p:p.clone(),life:1.5,floor:w.land.floor(p.x,p.z),l:Array.from({length:n},()=>{const a=R()*TAU,h=span(-.8,.9),q=Math.sqrt(1-h*h);return {d:v(cos(a)*q,h,sin(a)*q),s:span(7,22)*S,far:span(.2,1),len:span(.35,1.1)*S,life:span(.5,1),bend:R()*99,hot:R()<.35}})})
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
function shatter(w,o,c,dir,quick=false){
 const p=w.p,pow=strength(w.s,'storm'),foe=!o.kind&&['bandit','wraith','wolf'].includes(o.role)||o.undead||o.kind,strong=o.kind&&(o.maxHP||0)>260;harm(w,o,strong?150*pow:9999,dir,c,0)
 const mine=within(w),big=o.kind?clamp((species[o.kind]?.h||.8)*1.1,.6,2.2):1,foot=v(c.x,c.y-1.05*big,c.z);see(w,{kind:'swarm',p:foot,dir:dir.clone().add(v(0,.35,0)).normalize(),yaw:o.yaw||0,mode:0,dim:mine,share:(w.heavy?.6:1)*(mine?.7:1),S:1.18*big,life:3.2,floor:w.land.floor(c.x,c.z)});zigzags(w,c,w.heavy?22:40,1.5*big);if(!mine)for(const [a,q] of [[1.1,1],[-2.3,.7]])see(w,{kind:'smear',p:c.clone().add(v(cos(a)*.7,.5*q,sin(a)*.7)),S:1.5*big,life:.34});see(w,{kind:'bloom',p:c.clone(),S:2.3*big,life:.24});see(w,{kind:'flood',p:c.clone(),life:.2});for(const [a,S] of [[.55,7],[-.42,6.2]])see(w,{kind:'slash',p:c.clone(),a,S,life:mine?.28:.42,band:16,w:mine?.05:.17});if(!mine)flash(w,c,dir,1.3,1)
 burstOfAir(w,c,dir,1.5);shock(w,c,.3,'player');w.fx('shatter',c,0);w.fx('boom',c,0);if(quick){w.halt=max(w.halt||0,.04)}else w.halt=.12;w.fx('thunder',c,0);shake(w,.95);w.kick=1;w.jolt=max(w.jolt||0,.5);w.hook.vibrate?.(75);w.event('shattered',o.id||o.kind)
 // Robbers, beasts and ghosts are gone with it. Others leave a body behind, for those who will miss them.
 if(o.hp<=0&&foe){if(o.kind)w.beasts=w.beasts.filter(q=>q!==o);else{o.fall=null;o.tumble=null;o.gone=true;o.zone=9;w.folk=w.folk.filter(q=>q!==o);w.folkChanged=true}}
 const b=p.broom;if(b){p.vx-=dir.x*6;p.vz-=dir.z*6;p.vy+=1.5}
}
// ------------------------------------------------------------- shots and the beam
export function stepSky(w,dt,input={}){
 const p=w.p,t=w.s.time,on=ascendant(w),b=p.broom;if(w.sky?.length)w.sky=w.sky.filter(q=>t-q.born<q.life);if(w.comets?.length)comets(w,dt)
 if(!on){if(p.deed?.act?.startsWith('sky'))p.deed=null;w.beam=null;p.heldAt=null;return}
 if(b&&!b.sky||p.mount||p.swim||p.climb){w.beam=null;return}
 const want=input.cast||input.beam;p.heldAt=want?p.heldAt??t:null;const d=p.deed
 if(want&&!d&&!p.swing&&!b?.strike&&!b?.carry&&(input.beam||t-p.heldAt>GATHER)&&p.mana>8){p.deed={act:'skycharge',born:t,length:acts.skycharge.len,face:p.body??p.yaw,goal:p.yaw,k:0,button:!!input.beam};w.fx('charge',p.eye,0)}
 if(d?.act==='skycharge'){
  const u=clamp((t-d.born)/READY);tremble(w,.012+.02*u);if(w.number%5===0)w.hook.vibrate?.(5)
  if(!want&&!d.button||p.guard){p.deed=null;if(!p.guard)skyHit(w)}
  // By the button it always comes, if only for a moment.
  else if(t-d.born>READY){p.deed={...d,act:'skybeam',born:t,length:acts.skybeam.len,since:t};w.fx('kifire',p.eye,0);w.fx('boom',p.eye,0);shake(w,.22);w.kick=.45;w.glare=max(w.glare||0,.18);w.hook.vibrate?.(60);w.beam={born:t,tick:t,blast:t}
   const f=w.forward,c=v(p.x,p.y+1.2,p.z);burstOfAir(w,c,f,1.5);if(!w.silent&&p.y-w.land.floor(p.x,p.z)<1.2)ringOfDust(w,p.x,p.y,p.z,1.05,16)}
 }else if(d?.act==='skybeam'){
  p.mana=w.s.cheats?.focus?p.mana:max(0,p.mana-16*dt);if(!want&&t-d.since>.55||p.mana<=0||p.guard){const q=w.beam;if(q?.end)nova(w,q.b,q.dir,1.9,0);if(q?.a)see(w,{kind:'dots',a:q.a.clone(),b:q.b.clone(),life:1.3,seed:w.number});w.beam=null;p.deed={act:'skyease',born:t,length:acts.skyease.len,face:d.face,goal:p.yaw,k:0};return}
  beam(w,dt)
 }else{w.beam=null;if(d?.act==='skyease'&&t-d.born>=d.length)p.deed=null}
}
// Nothing stands before it: people and beasts go to flakes, trees fall, rocks and walls burst, and it bores on.
// What the beam does where it ends looks like nothing else in the game: no fire, no black cloud, but a bubble of
// white and blue plasma that swells, tears open in rays and sinks into itself, a ring that runs over the ground,
// blue smoke lit from within, and splinters of light sprayed back towards him.
function nova(w,c,dir,S,n){if(w.silent)return;const g=w.land.floor(c.x,c.z);see(w,{kind:'nova',p:c.clone(),n:dir.clone(),S,life:S>1.5?1.25:.7,seed:(w.number*7+n*13)%991,ground:c.y-g<2.4*S?g+.07:null});see(w,{kind:'swarm',p:c.clone(),dir:dir.clone(),yaw:0,mode:3,share:min(1,.2*S+(S>1.5?.35:0)),S:.55+.45*S,life:1.5,floor:g})}
// The beam has a voice of its own (sound.js), so its bursts are mute, and they do not shake the eye.
function calmly(w,f){const keep=[w.p.shake,w.jolt,w.kick,w.glare],fx=w.fx,own=Object.hasOwn(w,'fx');w.fx=(k,...a)=>['boom','rumble','pop','thunder','land'].includes(k)?undefined:fx.call(w,k,...a);try{f()}finally{if(own)w.fx=fx;else delete w.fx;w.p.shake=keep[0];w.jolt=keep[1];w.kick=keep[2];w.glare=max(keep[3]||0,min(.12,w.glare||0))}}
const WIDE=1.25
function beam(w,dt){
 const p=w.p,t=w.s.time,q=w.beam;if(!q)return;const inside=p.broom?p.broom.eyes>.5:!p.view,H=inside?null:handsOf(w),f=w.forward,a=(inside?p.eye.clone().add(v(0,-.2,0)).addScaledVector(f,.35):H?.[0]&&H[1]?H[0].clone().lerp(H[1],.5):v(p.x,p.y+1.3,p.z)).addScaledVector(f,.28),m=mark(w,80),goal=m&&m.d>2?m.c:p.eye.clone().addScaledVector(f,90),d=sub(goal,a).normalize();q.dir=q.dir?q.dir.lerp(d,min(1,dt*9)).normalize():d;const grow=clamp((t-q.born)/.14);let end=null,far=0,hitO=null,ground=false
 for(far=.8;far<88*grow+2;far+=.45){const c=a.clone().addScaledVector(q.dir,far);if(c.y<w.land.floor(c.x,c.z)+.1){end=c;ground=true;break}const pool=waterNow(c.x,c.z);if(pool&&c.y<pool.y){end=c;q.pool=pool;break}const o=w.space.around(c.x,c.z,.25).find(o=>!o.body&&w.space.contact(c.x,c.z,c.y-.25,.5,.25,o));if(o){end=c;hitO=o;break}}
 q.a=a;q.b=end||a.clone().addScaledVector(q.dir,far);q.end=!!end;if(p.broom){p.vx-=q.dir.x*7*dt;p.vy-=q.dir.y*7*dt;p.vz-=q.dir.z*7*dt}
 w.kick=max(w.kick||0,.1);tremble(w,.03);if(t-q.tick<.09)return;q.tick=t;const pow=strength(w.s,'storm'),ab=sub(q.b,a),L=ab.length(),e=v(q.dir.x,0,q.dir.z);if(e.lengthSq()<.01)e.set(0,0,1);e.normalize()
 const along=c=>{const u=clamp(sub(c,a).dot(ab)/max(.01,L*L));return a.clone().addScaledVector(ab,u).distanceTo(c)}
 for(const o of [...w.folk]){if(o.hp<=0||o===p.broom?.carry)continue;const c=heart(o);if(along(c)>WIDE)continue;if(isChild(w.s,o)){o.scared=t+9;o.gust={born:t,x:e.x,z:e.z,strength:1};continue}if(o.hp<=70*pow&&(o.maxHP||100)<=260&&hostile(w,o))calmly(w,()=>shatter(w,o,c,e,true));else{harm(w,o,70*pow,e,c,60);send(o,e,9,4,w)}}
 for(const o of [...w.beasts||[]]){if(o.hp<=0)continue;const c=heart(o);if(along(c)>WIDE+.2)continue;if(o.hp<=70*pow)calmly(w,()=>shatter(w,o,c,e,true));else harm(w,o,70*pow,e,c)}
 if(!q.end)return;const c=q.b;flash(w,c,q.dir.clone().multiplyScalar(-1),1.9,1);dust(w,c,q.dir.clone().multiplyScalar(-1),1.6);see(w,{kind:'splash',p:c.clone(),n:q.dir.clone(),S:2.9,life:.36,seed:w.number})
 if(hitO){if(hitO.rad&&isRock(hitO)&&!quarried(w.s,hitO.id))breakRock(w,hitO,true);else if(hitO.rad&&!hitO.stone&&!hitO.felled)for(let i=0;i<4&&!hitO.felled;i++)w.timber.chop(hitO,w.p,1)}
 for(const o of [...w.loose?.near(c.x,c.z,2.4)||[]])if(o!==w.hold?.b&&!o.gone&&o.c.distanceTo(c)<2.8)hurt(w,o,160*pow,q.dir)
 // Every quarter of a second it bursts where it ends, and eats its way into whatever is there.
 if(t-q.blast>.24){q.blast=t;const near=c.distanceTo(a)<5;calmly(w,()=>explode(w,c.clone().addScaledVector(q.dir,near?0:.35),near?.55:1.15,'player',q.dir.clone(),true));q.n=(q.n||0)+1;nova(w,c,q.dir,near?.5:.95+.25*(q.n%3===0),q.n);if(ground&&!w.s.zone&&w.land.deck(c.x,c.z)==null&&!waterNow(c.x,c.z))crater(w,c.x,c.z,1.15,.26);if(q.pool)splash(w,{x:c.x,z:c.z},2,q.pool.y)}
 w.hook.vibrate?.(18)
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
  const d=q.v.clone().normalize();if(who)harm(w,who,23*q.pow,v(d.x,0,d.z).normalize(),end,20);see(w,{kind:'shell',p:end.clone(),S:1.35,life:.4});see(w,{kind:'star',p:end.clone(),S:1,life:.1});sparks(w,end,9,1);see(w,{kind:'swarm',p:end.clone().add(v(0,-.7,0)),dir:d.clone(),yaw:0,mode:0,share:who?.22:.1,S:.62,life:3,floor:w.land.floor(end.x,end.z)});zigzags(w,end,who?8:4,.7);flash(w,end,d.multiplyScalar(-1),.9);if(!w.silent)for(let i=0;i<6;i++){const e=v(span(-1,1),span(-.3,1),span(-1,1)).normalize();cloud(w,{p:end.clone(),v:e.multiplyScalar(span(2,5)),born:t+.05,life:span(.5,1),r0:.2,r1:span(.5,.95),heat:0,cool:1,kind:4,alpha:.4,drag:3.2,hold:.12})}w.fx('pop',end,4);const k=clamp(1-dist(end,w.p)/26);shake(w,.2*k);w.halt=max(w.halt||0,who?.03:0);w.event('cometed',who?.id||who?.kind||'')
 }
 w.comets=left
}
// ------------------------------------------------------------- somebody in his arms
export const canLift=(w,a)=>ascendant(w)&&a.hp>0&&!hostile(w,a)&&!a.fall&&!a.tumble&&!a.bound&&!a.tied&&a.altar==null&&!a.abed&&a.role!=='king'&&!w.s.zone
const SCOOP=.85
export function liftUp(w,a){
 if(!canLift(w,a)||w.hold||w.timber.held)return false;const p=w.p,ground=!p.broom;if(ground)takeOff(w);const b=p.broom;if(!b?.sky)return false
 // From the ground he goes down on his knees for it first, and only then into the air.
 b.carry=a;b.took=w.s.time;b.laid=null;b.from={x:a.x,y:a.y,z:a.z,yaw:a.yaw};if(ground){b.leap=null;p.vy=0;const y=planar(p,a);p.yaw=b.yaw=b.camYaw=p.walkYaw=y}
 a.lifted=w.s.time;a.seat=-1;a.route=[];a.actionLocked=false;a.action='idle';a.abed=null;a.lie=null;a.task='In the arms of a hero';w.fx('soft',v(a.x,a.y+1,a.z),0);w.hook.vibrate?.(18);w.say(a.name+': “Do not let go. Please do not let go.”',2.6);carry(w);return true
}
// 0 while he still bends down, 1 when they lie in his arms, and back to 0 as he sets them down.
export const heldShare=(b,t)=>b.laid!=null?1-smooth(.12,.66,(t-b.laid)/SCOOP):smooth(.3,.8,(t-b.took)/SCOOP)
export const scooping=(b,t)=>b.carry&&(b.laid!=null||t-b.took<SCOOP)
export function carry(w){
 const p=w.p,b=p.broom,a=b?.carry,t=w.s.time;if(!a||a.hp<=0){b.carry=null;if(a)a.lifted=0;return}
 a.lifted=t;a.x=p.x+sin(b.yaw)*.4;a.z=p.z+cos(b.yaw)*.4;a.y=p.y+.35;a.yaw=b.yaw;a.speed=0;a.walked=false;if(b.laid!=null&&t-b.laid>=SCOOP)putDown(w)
}
function putDown(w){
 const p=w.p,b=p.broom,a=b?.carry;if(!a)return;const q=b.to||{x:p.x+sin(b.yaw)*.75,z:p.z+cos(b.yaw)*.75};b.carry=null;b.laid=null;a.lifted=0;a.x=q.x;a.z=q.z;a.y=w.land.floor(q.x,q.z);a.yaw=b.yaw+PI/2;a.trust=min(5,(a.trust||0)+1);a.route=[];a.task='Standing on firm ground';w.say(a.name+': “'+['I flew. I really flew.','Again? No. Not again.','Thank you. I need to sit down.'][Math.floor(R()*3)]+'”',2.4)
}
export function setDown(w,now=false){
 const p=w.p,b=p.broom,a=b?.carry;if(!a)return false;if(b.laid!=null&&!now)return true;let x=p.x+sin(b.yaw)*.75,z=p.z+cos(b.yaw)*.75;if(!w.space.free(x,z,.25))for(let i=1;i<9;i++){const q=b.yaw+i*.7,X=p.x+sin(q)*.85,Z=p.z+cos(q)*.85;if(w.space.free(X,Z,.25)){x=X;z=Z;break}}
 const g=w.land.floor(x,z);b.to={x,z};if(now){putDown(w);return true}if(p.y-g>2.2){w.say('Too high to set '+a.name+' down.',1.4);return false}b.laid=w.s.time;w.fx('soft',v(x,g+.5,z),0);return true
}
// Where the one who is held belongs, seen from the root of the one who holds: sitting across his arms, the head at
// his left shoulder. On the way up it runs from where they stood into the arms, on the way down back to the earth.
const HELD=at(v(-.02,.46,.36),-PI/2)
export function carried(w,root){
 const b=w.p.broom,a=b?.carry;if(!a)return null;const t=w.s.time,k=heldShare(b,t),size=a.size||1,inArms=mul(mul(root,HELD),at(v(0,.6*(1-size),0),0,0,0,size));if(k>=1)return {a,k,root:inArms}
 const q=b.laid!=null?{...b.to,y:w.land.floor(b.to.x,b.to.z),yaw:b.yaw+PI/2}:b.from,stand=at(v(q.x,q.y,q.z),q.yaw,0,0,size),pa=v(),pb=v(),sa=v(),sb=v(),A=new Quaternion(),B=new Quaternion();stand.decompose(pa,A,sa);inArms.decompose(pb,B,sb);const p=pa.lerp(pb,k);p.y+=.12*sin(PI*k);return {a,k,root:new Matrix4().compose(p,A.slerp(B,k),sa)}
}
const bodies=new WeakMap()
export function drawCarried(w,r,root){
 const q=carried(w,root);if(!q)return;const {a,k}=q,t=w.s.time;let body=bodies.get(a);if(!body)bodies.set(a,body={})
 for(const key in body)delete body[key];Object.assign(body,a,{x:q.root.elements[12],y:q.root.elements[13],z:q.root.elements[14],cradle:q.root,lifted:0,abed:null,lie:null,sky:null,tumble:null,look:null,gait:0,speed:0,run:0,carry:null,dish:null,seat:-1,chat:null,unarmed:true,action:'idle',fight:k>.18?'cradled':null,moment:(t/4.2+(a.seed||0)*.13)%1,started:0});drawPerson(r,body,t,()=>-1e4)
}
// ------------------------------------------------------------- how the body stands
export function skyAct(w){
 const p=w.p,b=p.broom,t=w.s.time,at=n=>[n,t/acts[n].len%1];if(b.strike)return ['skystrike',0];if(b.leap!=null&&t-b.leap<.4)return ['skyleap',clamp((t-b.leap)/.4)];if(b.carry){if(b.laid!=null)return ['skyscoop',1-clamp((t-b.laid)/SCOOP)];if(t-b.took<SCOOP)return ['skyscoop',clamp((t-b.took)/SCOOP)];return at('skycarry')}
 if(t-(b.brake??-9)<.34&&b.lean<.9)return at('skybrake');const H=hypot(p.vx,p.vz);if(p.vy>7&&p.vy>H*1.5)return at('skyrise');if(b.lean<=.45)return at('skyhover');if(p.vy<-12&&-p.vy>H*1.1)return at('skydive')
 return at(b.boost>.45?'skyrace':'skyfly')
}
export const flexOf=w=>{const f=w.p.broom?.flex;return f&&{side:f.side,arch:f.arch,sway:clamp(w.p.broom.speed/16,.25,1.15),t:w.s.time}}
export function skyBody(w,q){const b=w.p.broom,o=bodySubject(w);return q?{...o,x:q.x,y:q.y+.05*sin(w.s.time*1.7)*(1-q.lean),z:q.z,yaw:b.yaw===o.yaw?q.yaw:o.yaw,sky:{pitch:q.pitch,roll:q.roll+q.spin,flex:flexOf(w)}}:o}
// ------------------------------------------------------------- the picture
const UX=v(1,0,0),UZ=v(0,0,1)
const circle=(r,p,X,Y,rad,wide,a,kind,n=40,gaps=0,spin=0)=>{for(let g=0;g<(gaps||1);g++){const from=gaps?g/gaps+.03:0,to=gaps?(g+1)/gaps-.045*(1+g%2):1,m=max(6,Math.round(n*(to-from)));r.ribbon(Array.from({length:m+1},(_,i)=>{const b=(from+(to-from)*i/m)*TAU+spin,x=cos(b)*rad,y=sin(b)*rad;return {x:p.x+X.x*x+Y.x*y,y:p.y+X.y*x+Y.y*y,z:p.z+X.z*x+Y.z*y,w:wide*(gaps?sin(PI*clamp(i/m,.04,.96))**.35:1),a}}),kind)}}
const across=n=>{const X=abs(n.y)>.92?v(1,0,0):v(n.z,0,-n.x).normalize();return [X,v().crossVectors(n,X).normalize()]}
export function drawSky(w,r){
 const t=w.s.time,e=r.cam.matrixWorld.elements,X=v(e[0],e[1],e[2]),Y=v(e[4],e[5],e[6]),eye=r.cam.position
 for(const q of w.comets||[]){const l=q.trail;if(l.length>1)for(const [W,A,k] of [[.1,1.2,12],[.26,.34,15]])r.ribbon(l.map((c,i)=>{const u=i/(l.length-1);return {x:c.x,y:c.y,z:c.z,w:W*u**1.7,a:A*u}}),k);r.puff(q.p.x,q.p.y,q.p.z,.62,0,7,0,0,.9,9);r.puff(q.p.x,q.p.y,q.p.z,.26,0,0,0,0,1.7,9)}
 for(const q of w.sky||[]){const age=t-q.born,u=clamp(age/q.life),k=1-u;if(age<0)continue
  if(q.kind==='swarm'){const a=age-(q.wait||0);if(a>=0){r.swarm({p:q.p,dir:q.dir,yaw:q.yaw,mode:q.mode,share:q.share,size:q.S,age:q.dim?a+.16:a,floor:q.floor});
   // The swarm lights the air it hangs in.
   if(q.mode===0&&!q.dim){const f=smooth(0,.1,a)*(1-smooth(.9,2.3,a))*Math.min(1,.35+q.share);for(let i=0;i<5;i++){const c=(i-1.4)*.42*q.S;r.puff(q.p.x+q.dir.x*(c*.5+.5*a)+.2*sin(i*2.1+a),q.p.y+1.05*q.S+c,q.p.z+q.dir.z*(c*.5+.5*a)+.2*cos(i*1.7+a),(1+.35*a)*q.S,0,6,0,0,.5*f,9)}}}}
  // A short soft push of violet air, a thin ring that runs out and is gone: what a blow looks like from within.
  else if(q.kind==='puffed'){const [A,B]=across(q.n),rad=q.S*(.35+1.1*Math.sqrt(u));circle(r,q.p.clone().addScaledVector(q.n,.5*u),A,B,rad,.012,.55*k*k,14,36);circle(r,q.p.clone().addScaledVector(q.n,.2*u),A,B,rad*.6,.007,.4*k*k,13,30);r.puff(q.p.x,q.p.y,q.p.z,q.S*.55,0,2,0,0,.3*k*k,9)}
  else if(q.kind==='nova'){
   const S=q.S,far=max(1,q.p.distanceTo(eye)/22),B0=smooth(0,.28,u)*(1-.35*smooth(.45,1,u)),rad=2.5*S*(.25+.75*B0),g=(1-u)**1.5,c=rng(q.seed),[A,B]=across(q.n);
   // The bubble: a bright rim that is seen from everywhere, and hoops that turn on it.
   circle(r,q.p,X,Y,rad,.1*S*far*(1-.6*u),1.25*g,13,44);circle(r,q.p,X,Y,rad*.93,.5*S*(1-.5*u),.5*g,17,36);for(let i=0;i<4;i++){const a=i*.8+q.seed,h=v(sin(a),.5*cos(a*1.7),cos(a)).normalize(),[E,F]=across(h);circle(r,q.p,E,F,rad*.98,.03*S*far,.8*g,13,34,3+i%2,age*(5+i)+i)}
   r.puff(q.p.x,q.p.y,q.p.z,rad*1.9,0,5,0,0,.85*g,9);r.puff(q.p.x,q.p.y,q.p.z,rad*.8,0,0,0,0,1.5*(1-u)**4,9);r.puff(q.p.x,q.p.y,q.p.z,rad*1.15,0,1,0,0,.6*g,9)
   // Rays: long and thin, most of them back along the beam, each dies in its own time.
   for(let i=0,m=w.heavy?10:20;i<m;i++){const a=c()*TAU,h=c()*2-1,f=Math.sqrt(1-h*h),d=v(A.x*cos(a)*f+B.x*sin(a)*f-q.n.x*(h*.8+.25),A.y*cos(a)*f+B.y*sin(a)*f-q.n.y*(h*.8+.25)+.25,A.z*cos(a)*f+B.z*sin(a)*f-q.n.z*(h*.8+.25)).normalize(),k=clamp(1-u/(.3+.7*c())),L=S*(2.2+5.2*c()*c())*smooth(0,.14,u+.04),o=rad*.35+L*.5*u;if(k<=0)continue;r.ribbon([0,.25,.7,1].map((s,j)=>({x:q.p.x+d.x*(o+L*s),y:q.p.y+d.y*(o+L*s),z:q.p.z+d.z*(o+L*s),w:(.05+.09*c())*S*far*[.35,1,.5,.03][j]*(1-.5*u),a:1.15*k})),i%4?17:13)}
   // The ring over the ground, and a second one that follows it.
   if(q.ground!=null)for(const [v0,W,a] of [[1,.34,.9],[.62,.7,.45]]){const R0=S*(1+8.5*(1-Math.exp(-2.6*u*v0))),y=q.ground;r.ribbon(Array.from({length:45},(_,i)=>{const b=i/44*TAU;return {x:q.p.x+cos(b)*R0,y,z:q.p.z+sin(b)*R0,w:W*S*(1-.5*u),a:a*g}}),17);circle(r,v(q.p.x,y+.05,q.p.z),UX,UZ,R0,.05*S*far,.9*g*a,13,44)}
   for(let i=0,m=w.heavy?4:8;i<m;i++){const a=c()*TAU,o=(.4+1.5*c())*S*(.4+1.1*Math.sqrt(u)),x=q.p.x+cos(a)*o-q.n.x*o*.5,z=q.p.z+sin(a)*o-q.n.z*o*.5;r.puff(x,q.p.y+(c()*1.3-.2+1.7*u)*S,z,(.7+.6*c()+1.1*u)*S,c()*TAU+u*(c()-.5)*2,floor(c()*8),1,clamp(.05+1.02*u),1.05*smooth(0,.07,u)*(1-u)**.6,11)}
  }
  else if(q.kind==='mist'){const c=rng(q.seed*3+1),n=w.heavy?7:12;for(let i=0;i<n;i++){const a=c()*TAU,h=.15+1.6*c(),o=.1+.22*c(),g=1-Math.exp(-3*u),up=(c()-.25)*.9*g;r.puff(q.p.x+cos(a)*o*(1+1.6*g),q.p.y+h*q.S**.3+up,q.p.z+sin(a)*o*(1+1.6*g),(.34+.34*c())*(.75+.9*g)*q.S**.5,c()*TAU+age*(c()-.5)*1.6,floor(c()*8),0,clamp(.05+.95*u+.2*(c()-.5)),1.15*smooth(0,.05,u)*(1-u)**.5,11)}r.puff(q.p.x,q.p.y+1,q.p.z,1.5*q.S,0,6,0,0,.75*k**3,9)}
  else if(q.kind==='wave'){const a=age-(q.wait||0);if(a<0)continue;const f=clamp(a/(q.life-(q.wait||0))),rad=q.S*(1-Math.exp(-3.6*f)),g=(1-f)**1.25;circle(r,q.p,X,Y,rad,.12+.4*f*q.S*.4,.5*g,14,54);circle(r,q.p,X,Y,rad*1.01,.05+.1*f,.7*g,14,54);r.puff(q.p.x,q.p.y,q.p.z,rad*1.25,0,6,0,0,.22*g,9)}
  else if(q.kind==='sheaf'){const c=rng(q.seed),L=q.a.distanceTo(q.b),d=sub(q.b,q.a).multiplyScalar(1/max(.1,L)),[A,B]=across(d);for(let i=0;i<22;i++){const a=c()*TAU,o=.55*Math.sqrt(c()),from=c()*.45,to=from+.3+.5*c(),tip=min(1,to)*smooth(0,.3,u+.12),tail=max(from,u*1.25*(.6+.6*c()));if(tail>=tip)continue;r.ribbon([0,.3,.75,1].map((s,m)=>{const e=lerp(tail,tip,s)*L;return {x:q.a.x+d.x*e+(A.x*cos(a)+B.x*sin(a))*o,y:q.a.y+d.y*e+(A.y*cos(a)+B.y*sin(a))*o*1.5,z:q.a.z+d.z*e+(A.z*cos(a)+B.z*sin(a))*o,w:(.02+.05*c())*[.1,1,.8,.05][m],a:1.2*k}}),14)}}
  else if(q.kind==='kite'){const d=Math.abs(q.dir.y)>.5?Y:X,n=Math.abs(q.dir.y)>.5?X:Y,S=q.S*(1+.5*u);for(const e of [-1,1]){const P=[[-1.2,0],[-.1,.55*e],[1.5,.05*e]].map(([f,g])=>({x:q.p.x+(d.x*f+n.x*g)*S,y:q.p.y+(d.y*f+n.y*g)*S,z:q.p.z+(d.z*f+n.z*g)*S,w:.012,a:1.1*k}));r.ribbon(P,14)}}
  else if(q.kind==='smear'){for(const [W,a] of [[.5,.5],[.2,.8]])r.ribbon([-1,-.3,.3,1].map((f,i)=>({x:q.p.x+Y.x*f*q.S,y:q.p.y+Y.y*f*q.S,z:q.p.z+Y.z*f*q.S,w:W*q.S*[.3,1,1,.2][i]*(1-.5*u),a:a*k*k})),16)}
  else if(q.kind==='zig')for(const s of q.l){const f=age/(q.life*s.life);if(f>=1)continue;const g=x=>s.s*(1-Math.exp(-4.2*x))/4.2,N=9,head=g(age),L=s.len*(.35+.65*smooth(0,.25,f));r.ribbon(Array.from({length:N+1},(_,i)=>{const e=max(0,head-L*(1-i/N)),j=.055*sin(i*2.9+s.bend)+.03*sin(i*5.3+s.bend*3+floor(age*14)),h=.055*cos(i*3.7+s.bend*2);return {x:q.p.x+s.d.x*e+X.x*j+Y.x*h,y:max(q.floor+.02,q.p.y+s.d.y*e+X.y*j+Y.y*h-.35*age*age),z:q.p.z+s.d.z*e+X.z*j+Y.z*h,w:(s.hot?.026:.018)*(i===0||i===N?.2:1)*max(1,q.p.distanceTo(eye)/9),a:(s.hot?2:1.4)*(1-f)**.7*(.35+.65*i/N)*(.75+.25*sin(age*40+i+s.bend))}}),14)}
  else if(q.kind==='star'){const S=q.S*(.7+.5*u);for(const [d,L,W] of [[X,2.3,.03],[Y,1.5,.026],[X.clone().add(Y).normalize(),.55,.014],[X.clone().sub(Y).normalize(),.55,.014]])r.ribbon([-1,-.3,0,.3,1].map((f,i)=>({x:q.p.x+d.x*f*S*L,y:q.p.y+d.y*f*S*L,z:q.p.z+d.z*f*S*L,w:W*S*[.1,.6,2.2,.6,.1][i],a:1.5*k})),12);r.puff(q.p.x,q.p.y,q.p.z,S*.9,0,0,0,0,1.5*k,9)}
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
  else if(q.kind==='bloom'&&q.p.distanceTo(eye)<2.6&&within(w)){circle(r,q.p,X,Y,q.S*(.3+.9*Math.sqrt(u)),.05,.7*k*k,14,44)}
  else if(q.kind==='bloom'){const rad=q.S*(.35+.75*Math.sqrt(u)),c=rng(77);for(let i=0;i<26;i++){const a=i*TAU/26+c()*.2,l=.5+.7*c(),x=X.x*cos(a)+Y.x*sin(a),y=X.y*cos(a)+Y.y*sin(a),z=X.z*cos(a)+Y.z*sin(a);r.ribbon([.72,1,1.25+.5*l].map((f,m)=>({x:q.p.x+x*rad*f,y:q.p.y+y*rad*f,z:q.p.z+z*rad*f,w:q.S*.17*[.3,1,.1][m],a:1.05*k**.8})),12)}circle(r,q.p,X,Y,rad,q.S*.3*(1-.5*u),1.5*k**.7,12,44);r.puff(q.p.x,q.p.y,q.p.z,rad*1.25,0,6,0,0,.8*k,9)}
  else if(q.kind==='flood'&&within(w)){r.puff(q.p.x,q.p.y,q.p.z,6,0,6,0,0,.2*k,9)}
  else if(q.kind==='flood'){r.puff(q.p.x,q.p.y,q.p.z,13,0,6,0,0,.62*k,9);r.puff(q.p.x,q.p.y,q.p.z,6,0,6,0,0,.4*k,9)}
  else if(q.kind==='splash'){const [A,B]=across(q.n);circle(r,q.p,A,B,q.S*(.3+u),.07,1.1*k,13,40,6,q.seed);circle(r,q.p.clone().addScaledVector(q.n,-.35),A,B,q.S*(.2+.75*u),.16,.4*k,17,36);r.puff(q.p.x,q.p.y,q.p.z,q.S,0,5,0,0,.8*k,9)}
  else if(q.kind==='dots'){const c=rng(q.seed),L=q.a.distanceTo(q.b),n=min(70,Math.round(L*1.6)),d=sub(q.b,q.a).normalize();for(let i=0;i<n;i++){if(c()<u*.9)continue;const s=(i+c())/n*L,o=.05+.25*u,x=q.a.x+d.x*s+(c()-.5)*o,y=q.a.y+d.y*s+(c()-.5)*o+.25*u*(c()-.3),z=q.a.z+d.z*s+(c()-.5)*o,l=.1+.16*c();r.ribbon([0,1].map(f=>({x:x+d.x*l*f,y:y+d.y*l*f,z:z+d.z*l*f,w:.016,a:1.1*k})),13)}}
 }
 const q=w.beam;if(q?.a&&q.b){
  // A core of white that grows thicker on its way, a coat of cyan round it, rings where it leaves and where it ends.
  const L=q.a.distanceTo(q.b),d=sub(q.b,q.a).normalize(),on=smooth(0,.14,t-q.born),n=9,wob=i=>1+.07*sin(t*41+i*1.9);for(const [W,G,A,K] of q.a.distanceTo(eye)<1.2?[[.1,1.9,1.7,13],[.26,3.3,.85,17],[.5,5,.34,17]]:[[.34,1.7,1.7,13],[.85,3.3,.85,17],[1.9,5.6,.36,17]])r.ribbon(Array.from({length:n+1},(_,i)=>{const s=(i/n)**1.5;return {x:q.a.x+d.x*L*s,y:q.a.y+d.y*L*s,z:q.a.z+d.z*L*s,w:lerp(W,G,smooth(0,.5,s))*on*wob(i),a:A*(i?1:.6)}}),K)
  for(let i=0;i<5;i++){const a0=i*TAU/5+t*13;r.ribbon(Array.from({length:15},(_,j)=>{const s=j/14*min(L,22),a=a0+s*.55,[A,B]=across(d),o=.24+.035*s;return {x:q.a.x+d.x*s+(A.x*cos(a)+B.x*sin(a))*o,y:q.a.y+d.y*s+(A.y*cos(a)+B.y*sin(a))*o,z:q.a.z+d.z*s+(A.z*cos(a)+B.z*sin(a))*o,w:.02,a:.9*on*sin(PI*clamp(j/14,.02,.98))}}),13)}
  const near=q.a.distanceTo(eye)<1.2,[A,B]=across(d);if(!near)for(let i=0;i<2;i++){const u=(t*2.6+i*.5)%1;circle(r,q.a,A,B,.25+1.05*u,.05,1.1*(1-u)*on,13,36,5,t*5+i)}r.puff(q.a.x,q.a.y,q.a.z,near?.75:1.15,0,5,0,0,(near?.95:1.5)*on,9);r.puff(q.a.x,q.a.y,q.a.z,near?.3:.42,0,0,0,0,(near?1.3:1.6)*on,9);if(q.end){r.puff(q.b.x,q.b.y,q.b.z,2.6,0,5,0,0,1.3*on,9);r.puff(q.b.x,q.b.y,q.b.z,1.1,0,0,0,0,1.5*on,9)}}
}
// On the body as it is drawn: light that burns in both hands, lines of it along his clothes, and the four
// threads he draws through the sky. B: the bones of the figure.
export function drawAura(w,r,B,hands,feet,a){
 const p=w.p,t=w.s.time,b=p.broom?.sky?p.broom:null,V=b?b.speed:0,cold=b?smooth(28,44,V)*clamp(.3-sin(p.pitch||0)*-1.2):0
 // Energy that streams off his hands, only while he flies, strikes or gathers. Walking, he is a man like any other.
 const wake=p.deed?.act?.startsWith('sky')||p.swing?.tool===ASCEND?1:b?b.carry?0:.55:0;if(wake)hands.forEach((h,i)=>{if(!h)return;const A=i?6:3,e=xf(B[A+1],v()),back=e.sub(h).normalize();wisps(r,h,back,wake,t+i*3.7,1)})
 // A man of light just after a step through the air: he glows all over and cools.
 {const g=1-clamp((t-(p.ghost??-9)-.12)/.55);if(g>0&&g<1.01)for(const [i,R0] of [[0,.5],[1,.62],[2,.34],[3,.3],[6,.3],[9,.4],[12,.4],[10,.34],[13,.34]])if(B[i]){const c=xf(B[i],v(0,i===1?.25:.15,0));r.puff(c.x,c.y,c.z,R0,0,6,0,0,1.15*g*g,9)}}
 {const d=p.deed;if(d?.act==='skycharge'&&hands[0]&&hands[1]){const u=clamp((t-d.born)/READY),c=hands[0].clone().lerp(hands[1],.5);orb(r,c,.1+.3*u,u,t)}}
 if(!b)return;drawTrails(w,r,B);if(cold>.02){const c=xf(B[1],v(0,.1,0));r.puff(c.x,c.y,c.z,1.25,0,5,0,0,.55*cold,9)}
}
void mul;void at;void turn;void add
// Thin tongues of white and violet light that lick back from the hand along the arm, and a faint shimmer on the skin.
export function wisps(r,h,back,k,t,S=1){
 const [A,B]=across(back);for(let j=0;j<7;j++){const g=rng(j*31+5),f=(t*(1.5+.9*g())+g())%1,a=g()*TAU+t*1.3,len=(.1+.16*g())*S,o=(.028+.03*g())*S,fade=sin(PI*f);r.ribbon([0,.3,.65,1].map((s,m)=>{const d=(-.05+.1*f+s)*len,w=o*(1+.5*s)+.012*S*sin(t*9+j*2+s*5);return {x:h.x+back.x*d+(A.x*cos(a+s)+B.x*sin(a+s))*w,y:h.y+back.y*d+(A.y*cos(a+s)+B.y*sin(a+s))*w+.03*s*S,z:h.z+back.z*d+(A.z*cos(a+s)+B.z*sin(a+s))*w,w:.0075*S*[.5,1,.7,.05][m],a:.8*k*fade*(1-.6*s)}}),14)}
 r.puff(h.x,h.y,h.z,.11*S,0,2,0,0,.34*k,9)
}
// Light drawn together between two hands: from all sides it runs in, and the ball in the middle grows.
export function orb(r,c,S,u,t,k=1){
 r.puff(c.x,c.y,c.z,S*2.6,0,5,0,0,(.5+.8*u)*k,9);r.puff(c.x,c.y,c.z,S*1.1,0,0,0,0,(.9+.8*u)*k,9)
 for(let i=0;i<16;i++){const g=rng(i*17+3),f=(t*(1.3+g())+g())%1,a=g()*TAU,h=g()*2-1,q=Math.sqrt(1-h*h),R0=(.35+1.1*g())*(.6+.6*u),x=cos(a)*q,z=sin(a)*q,o=R0*(1-f)**1.6+S*.35,e=o+.1+.22*(1-f);r.ribbon([o,(o+e)/2,e].map((l,m)=>({x:c.x+x*l,y:c.y+h*l,z:c.z+z*l,w:.012*[.3,1,.1][m],a:1.1*f*k})),13)}
}
// Four broad soft threads, straight behind him, side by side: two from the hands, two from the feet. They lie along
// the way he came, at a fixed distance from each other, and begin behind his feet, so that they never cross the body.
export function drawTrails(w,r,B){
 const b=w.p.broom,t=w.s.time,l=b.path;if(!l||l.length<4)return;const c=B?xf(B[0],v()):v(w.p.x,w.p.y+.95,w.p.z),inside=b.eyes>.5
 // How far back each point lies, counted from the body as it is drawn.
 const pts=[];let run=0,last=c;for(let i=l.length-1;i>=0;i--){const q=l[i],d=hypot(q.x-last.x,q.y-last.y,q.z-last.z);if(i===l.length-1&&d>2)return;run+=d;last=q;pts.push({q,run})}
 for(const [e,gap,W,A] of [[-.38,1.0,.17,.5],[.38,1.0,.17,.5],[-.12,1.15,.13,.44],[.12,1.15,.13,.44]]){
  const P=[];for(const {q,run:s} of pts){if(s<gap+(inside?1.5:0))continue;const age=clamp((t-q.t)/1.7),f=smooth(gap,gap+1.1,s),open=1+.035*s;P.push({x:q.x+q.sx*e*open,y:q.y,z:q.z+q.sz*e*open,w:W*(.5+.5*f)+.3*age,a:A*f*q.k*(1-age)**1.25})}
  if(P.length<3)continue;r.ribbon(P,15);r.ribbon(P.map(q=>({...q,w:q.w*.34,a:q.a*.3})),15)}
}
// Who stands near enough to be picked up, for the button.
export function nearest(w){const p=w.p;if(p.broom?.carry)return p.broom.carry;let best=null,least=3.4;for(const a of w.folk){if(Math.abs(a.y-p.y)>3)continue;const d=hypot(a.x-p.x,a.z-p.z);if(d<least&&canLift(w,a)){least=d;best=a}}return best}
export function grabOrSet(w){const a=nearest(w);if(!a){w.say('Nobody is near enough.',1.2);return}if(w.p.broom?.carry)setDown(w);else liftUp(w,a)}
