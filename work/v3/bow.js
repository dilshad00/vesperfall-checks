import {v,at,add,sub,scale,mix,mul,xf,align,sin,cos,abs,min,max,hypot,clamp,lerp,smooth,PI,Z,UP,approach,Matrix4,dist} from './core'
import {Mesh,MAT as M} from './mesh'
import {gear} from './gear'
import {prop} from './props'
import {species,frameOf} from './critters'
import {fowl} from './birds'
import {hurtBeast} from './fauna'
import {splash} from './water'
import {hitDragonBolt} from './skywatch'
import {tremble} from './combat'
import {aimFor} from './above'
import {BOW,LASSO} from './equipment'
import {bowPower,bowSpeed} from './shops'
import {waterNow} from './flood'
import {shotIntoWater} from './aquatic'
const dmgOf=(w,a)=>Math.round(damageOf(a.draw,false)*bowPower(w.s))
// Bow and arrows. Hold to draw, let go to shoot: the further the string comes
// back, the faster and flatter the arrow. It falls, turns its head into the
// flight, sticks where it hits, moves with whoever it hit, and can be picked up.
export const FULL=.95,GRAVITY=8.6,speedOf=d=>lerp(10,37,d**.85),damageOf=(d,head)=>Math.round((9+47*d*d)*(head?2.1:1))
// After a shot the hand springs back, reaches over the shoulder and brings the next arrow to the string.
export const RELOAD=.74,reloading=(p,t)=>{const u=(t-(p.shotAt??-9))/RELOAD;return !p.bow&&u<1?u:null}
const RACK=70,LEN=.785
const free=p=>!p.mount&&!p.broom&&!p.swim&&!p.climb&&!p.dodge&&!p.slide&&p.hp>0
export const arrowsLeft=s=>s.cheats?.focus?99:s.arrows??24
export function stepBow(w,dt,input={}){
 const p=w.p,t=w.s.time,held=!!input.cast||w.pressed,b=p.bow
 if(p.tool!==BOW||!free(p)||w.timber.held||w.hold){if(b)p.bow=null;if(p.tool!==LASSO)p.raised=approach(p.raised||0,0,9,dt);return}
 if(!b){
  if(held&&!(p.nextShot>t)){
   if(arrowsLeft(w.s)<=0){if(!(p.empty>t)){p.empty=t+2;w.say('No arrows left. Pull some out of what you hit.',1.8)}}
   else{aimFor(w);p.bow={born:t,draw:0,quick:!input.cast};p.stroll=false;if(p.view===2)p.view=1;w.fx('bowdraw',p.eye,0)}
  }
 }else{
  if(!input.cast&&!b.quick&&b.draw<.3)b.quick=true
  b.draw=min(1,b.draw+dt/FULL*(1-.35*b.draw));
  if(b.draw>.97){b.full=(b.full||0)+dt;p.stamina=max(0,p.stamina-5*dt);if(b.full>2.2)tremble(w,.006*min(2.5,b.full-1.2))}
  if(b.quick?b.draw>=.34:!input.cast){aimFor(w);shoot(w,b.draw);p.shotAt=t;p.shotDraw=b.draw;p.bow=null;p.nextShot=t+RELOAD}
 }
 p.raised=approach(p.raised||0,p.bow?1:p.nextShot+.25>t?1:0,p.bow?12:5,dt)
}
// Sighted in at fifteen metres: closer it hits a hand higher, farther it falls away.
function shoot(w,draw){
 const p=w.p,s=w.s,d=w.forward.clone();if(!s.cheats?.focus)s.arrows=arrowsLeft(s)-1
 const from=p.eye.clone().addScaledVector(d,.55).add(v(0,-.06,0)),V=d.multiplyScalar(speedOf(draw)*bowSpeed(s));V.y+=speedOf(draw)*GRAVITY*15/(2*speedOf(1)**2)*1.1;V.x+=(p.vx||0)*.5;V.z+=(p.vz||0)*.5
 const q=loose(w,from,V,'player',draw),y=p.yaw;q.off=v(cos(y)*.1,-.13,-sin(y)*.1);w.hook.vibrate?.(14+20*draw|0);w.event('shot',draw.toFixed(2))
}
export function loose(w,from,vel,owner,draw=1){
 const a={p:from.clone(),d:vel.clone().normalize(),v:vel,owner,draw,born:w.s.time,stuck:null};(w.arrows??=[]).push(a);if(w.arrows.length>RACK){const i=w.arrows.findIndex(a=>a.stuck);w.arrows.splice(max(0,i),1)}
 w.fx('bowloose',from,0);return a
}
// Which way to shoot at speed V so that the arrow comes down on the mark.
export function lob(from,to,V){
 const x=hypot(to.x-from.x,to.z-from.z),y=to.y-from.y,g=GRAVITY,k=V**4-g*(g*x*x+2*y*V*V),a=k<0?PI/4:Math.atan((V*V-Math.sqrt(k))/(g*max(.01,x))),e=Math.atan2(to.x-from.x,to.z-from.z)
 return v(sin(e)*cos(a),sin(a),cos(e)*cos(a)).multiplyScalar(V)
}
// ---- what it hits. o start, d direction, l length of this step.
const ball=(o,d,l,c,r)=>{const m=sub(c,o),b=m.dot(d),q=m.lengthSq()-b*b;if(q>r*r||b<-r||b>l+r)return null;return max(0,b-Math.sqrt(r*r-q))}
function beastHit(b,o,d,l){
 const q=species[b.kind],z=b.size||1;if(!q){const f=fowl[b.kind];if(!f)return null;const t=ball(o,d,l,v(b.x,b.y+f.s*.45,b.z),f.s*.36+.05);return t==null?null:{t}}
 const F=frameOf(b.kind),c=cos(b.yaw),s=sin(b.yaw),W=p=>v(b.x+(p.x*c+p.z*s)*z,b.y+p.y*z,b.z+(p.z*c-p.x*s)*z);let best=null
 const put=(p,r,head)=>{const t=ball(o,d,l,W(p),r*z);if(t!=null&&t<=l&&(!best||t<best.t))best={t,head}}
 for(const k of [0,.25,.5,.75,1])put(mix(F.hips,F.chest,k),max(q.rx,q.ry)*.92+.02);put(mix(F.neck,F.skull,.4),q.wide*.9+.05);put(F.skull,q.wide*.8+.06,true);return best
}
function personHit(a,o,d,l){
 const z=a.size||1;let best=null;const put=(y,r,head)=>{const t=ball(o,d,l,v(a.x,a.y+y*z,a.z),r*z);if(t!=null&&t<=l&&(!best||t<best.t))best={t,head}}
 for(const y of [.25,.5,.75,1,1.2,1.38])put(y,y>.85?.23:.18);put(1.64,.135,true);return best
}
function step1(w,a,dt){
 const o=a.p.clone();a.v.y-=GRAVITY*dt;a.v.multiplyScalar(1-.05*dt);const move=scale(a.v,dt),l=move.length(),d=scale(move,1/l);a.d.lerp(d,min(1,9*dt)).normalize();let hit=null
 const near=(t,x)=>{if(t!=null&&t<=l&&(!hit||t<hit.t))hit={t,...x}}
 if(w.dragon&&a.owner==='player'&&hitDragonBolt(w,{p:o,vel:a.v.clone(),arrow:true})){a.done=true;return}
 for(const b of w.beasts||[])if(b.hp>0&&abs(b.x-o.x)<4&&abs(b.z-o.z)<4){const h=beastHit(b,o,d,l);if(h)near(h.t,{beast:b,head:h.head})}
 for(const q of w.folk)if(q.hp>0&&q.id!==a.owner&&!q.abed&&abs(q.x-o.x)<3&&abs(q.z-o.z)<3){const h=personHit(q,o,d,l);if(h)near(h.t,{person:q,head:h.head})}
 if(a.owner!=='player'&&w.p.hp>0){const h=personHit({x:w.p.x,y:w.p.y,z:w.p.z},o,d,l);if(h)near(h.t,{me:true})}
 const th=w.loose?.ray(o,d,l+.02);if(th)near(th.t,{thing:th.b})
 for(let t=0;t<=l;t+=.11){const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t;if(y<w.land.floor(x,z)){near(t,{ground:true});break}let wall=null;for(const q of w.space.around(x,z,.08))if(!q.body&&w.space.contact(x,z,y-.03,.06,.03,q)){wall=q;break}if(wall){near(t,{wall});break}}
 if(!hit){a.p.add(move);const q=waterNow(a.p.x,a.p.z);if(q&&a.p.y<q.y){splash(w,a.p,.25,q.y);if(a.owner==='player')shotIntoWater(w,a.p,d,dmgOf(w,a));w.fx('splash',a.p,0);a.done=true}
  if(a.owner!=='player'&&!a.heard&&a.p.distanceTo(w.p.eye)<2.5){a.heard=true;w.fx('arrowfly',a.p,0)}return}
 const at0=o.addScaledVector(d,hit.t),depth=hit.beast||hit.person?.2:hit.ground?.16:.09,tail=at0.clone().addScaledVector(a.d,depth-LEN),dmg=Math.round(damageOf(a.draw,hit.head)*(a.owner==='player'?bowPower(w.s):1));a.p=at0;a.shake=w.s.time
 const keep=(ref,x,y,z,yaw)=>{const c=cos(yaw),s=sin(yaw),X=tail.x-x,Zz=tail.z-z,e=a.d;a.stuck={ref,o:v(X*c-Zz*s,tail.y-y,Zz*c+X*s),d:v(e.x*c-e.z*s,e.y,e.z*c+e.x*s)}}
 if(hit.beast){const b=hit.beast;keep(b,b.x,b.y,b.z,b.yaw);w.fx('arrowsoil',at0,0);hurtBeast(w,b,dmg,'arrow',d,a.owner,at0);if(a.owner==='player'&&hit.head&&!w.silent)w.say('In the head.',.9);w.event('arrowhit',b.kind);return}
 if(hit.person){const q=hit.person;keep(q,q.x,q.y,q.z,q.yaw);w.fx('arrowsoil',at0,0);w.damage(q,dmg,'blade',a.owner==='player',at0,d,a.owner==='player'?null:w.folk.find(f=>f.id===a.owner));w.event('arrowhit',q.id);return}
 if(hit.me){w.hitPlayer(Math.round(dmg*.5),{bolt:1,id:a.owner,x:w.p.x-d.x,z:w.p.z-d.z});a.done=true;return}
 const hard=hit.wall?.stone||hit.thing&&['metal','stone','glass'].includes(hit.thing.spec.mat);w.fx(hit.ground?'arrowsoil':hard?'clink':'arrowhit',at0,hit.ground?4:3)
 if(hit.thing){const b=hit.thing;if(!b.hung)w.loose.kick(b,at0,d.x*a.draw*2.6,d.y*a.draw*2.6,d.z*a.draw*2.6);onto(w,a,b,tail);return}
 a.stuck={o:tail,d:a.d.clone()};if(hit.ground&&a.d.y>-.12)a.stuck.d=a.d.clone().add(v(0,-.16,0)).normalize()
}
function onto(w,a,b,tail,d=a.d){const inv=w.loose.matrix(b).clone().invert();a.stuck={body:b,o:xf(inv,tail),d:d.clone().transformDirection(inv)}}
// The end of the shaft and its direction, wherever the thing it sits in has gone.
export function placed(w,a){
 const q=a.stuck;if(!q)return {o:a.p.clone().addScaledVector(a.d,-LEN),d:a.d}
 if(q.body){const m=w.loose.matrix(q.body);return {o:xf(m,q.o),d:q.d.clone().transformDirection(m)}}
 if(q.ref){const r=q.ref,c=cos(r.yaw),s=sin(r.yaw);return {o:v(r.x+q.o.x*c+q.o.z*s,r.y+q.o.y,r.z+q.o.z*c-q.o.x*s),d:v(q.d.x*c+q.d.z*s,q.d.y,q.d.z*c-q.d.x*s)}}
 return q
}
export function stepArrows(w,dt){
 const l=w.arrows;if(!l?.length)return;const t=w.s.time,p=w.p
 for(const a of l){
  if(!a.stuck){step1(w,a,dt);if(t-a.born>9)a.done=true;continue}
  const q=a.stuck
  // Whoever carried it has fallen: it stays in the body.
  if(q.ref&&q.ref.hp<=0){const e=placed(w,a);if(q.ref.kind){const b=[...(w.loose?.bodies||[])].reverse().find(b=>b.beastId===q.ref.id);if(b)onto(w,a,b,e.o,e.d);else a.done=true}else if(q.ref.fall){const n=q.ref.fall.points[1];q.fall=q.ref.fall;q.off=sub(e.o,v(...n));q.dir=e.d;a.stuck={fallen:q.ref,off:q.off.multiplyScalar(.6),o:e.o,d:e.d}}else a.done=true;continue}
  if(q.fallen){const f=q.fallen.fall;if(!f||q.fallen.buried||q.fallen.wrapped){a.done=true;continue}q.o=v(...f.points[1]).add(q.off)}
  if(q.body?.gone||q.ref&&!q.ref.kind&&!w.folk.includes(q.ref)||q.ref?.kind&&q.ref.hp>0&&!w.beasts.includes(q.ref)||t-a.born>600){a.done=true;continue}
  if(!q.ref&&w.number%6===0&&p.hp>0&&!p.mount){const e=placed(w,a).o;if(hypot(e.x-p.x,e.z-p.z)<1&&abs(e.y-p.y-.8)<1.5){a.done=true;if(a.owner==='player'||true){w.s.arrows=(w.s.arrows??24)+1;w.fx('clink',e,0);w.say('Arrow · '+w.s.arrows,.7)}}}
 }
 if(l.some(a=>a.done))w.arrows=l.filter(a=>!a.done)
}
export function drawArrows(w,r){
 const t=w.s.time,eye=r.cam.position;for(const a of w.arrows||[]){const e=placed(w,a),f=t-(a.shake??-9);if(e.o.distanceToSquared(eye)>2600)continue;const d=e.d.clone();if(a.stuck&&f<.6){const k=.09*Math.exp(-f*7)*sin(f*62);d.x+=k*d.z;d.z-=k*d.x;d.y+=k*.6}
  if(!a.stuck){
   // It leaves from the bow, not from the eye, quivers for a moment, and draws a line through the air.
   const age=t-a.born,u=Math.exp(-age*4.2);if(a.off)e.o.addScaledVector(a.off,u);const k=.05*Math.exp(-age*9)*sin(age*80);d.x+=k*d.z;d.z-=k*d.x
   const P=a.trail??=[];if(!P.length&&a.off){const n=5;for(let i=0;i<n;i++)P.push([e.o.clone().addScaledVector(a.v,-min(age,.05)*(1-i/n)),t-.02*(n-i)])}
   if(!P.length||P[P.length-1][1]<t-.012)P.push([e.o.clone(),t]);while(P.length>2&&P[0][1]<t-.34)P.shift()
   for(let i=1;i<P.length;i++){const [A,ta]=P[i-1],[B]=P[i],fade=1-(t-ta)/.36,far=clamp(B.distanceTo(eye)*1.15,1,30)*fade**.7;if(fade>.05&&A.distanceToSquared(B)>1e-5)r.draw(prop('streak'),mul(align(A,B),at(v(),0,0,0,v(far,1,far))),B,2,1.25,false)}
  }
  // Seen from far a flying arrow is only a streak, so it is drawn a little thicker.
  const far=a.stuck?clamp(e.o.distanceTo(eye)/18,1,3):clamp(e.o.distanceTo(eye)*.62,1,12);r.draw(gear('arrow'),mul(align(e.o,add(e.o,d),UP,0),at(v(),0,0,0,v(far,a.stuck?1:min(1.8,.75+far*.25),far))),e.o,.8,1,true,a.stuck?1:1.25)}
}
// ---- the bow, bent in ten steps. Grip at the origin, +Z towards the mark.
const bent=[]
export const nockOf=k=>v(0,0,-.19-.54*k)
export function bowMesh(k,tier=0){
 const i=Math.round(clamp(k)*12)+tier*20,wood=[0x8a4e26,0x5a2f1c,0xcbb88e][tier];if(bent[i])return bent[i];const q=(i%20)/12,m=new Mesh(),tip=s=>v(0,s*(.79-.13*q),-.185-.2*q),nock=nockOf(q)
 for(const s of [-1,1]){const e=tip(s);m.line([v(0,s*.06,0),v(0,s*.28,.004-.02*q),v(0,s*(.5-.02*q),-.04-.07*q),v(0,s*(.68-.07*q),-.12-.14*q),e,add(e,v(0,s*.035,.03))],[.0165,.016,.0135,.0105,.007,.004],wood,M.wood,8);if(tier)for(const y of [.3,.52])m.rod(v(0,s*y,-.045*(y>.4)-.02*q),v(0,s*(y+.03),-.05*(y>.4)-.02*q),.0185,.0175,tier>1?0x9fb0b6:0xd2a34e,8,M.metal);m.rod(v(0,s*.075,0),v(0,s*.092,0),.021,.02,0xd2a34e,8,M.metal);m.rod(e,nock,.0022,.0022,0xeee4cc,4,M.cloth)}
 m.rod(v(0,-.07,0),v(0,.07,0),.0195,.0195,0x562e21,10,M.wood);return bent[i]=m.pack()
}
// An archer, in the space of the body: side-on, the bow arm straight, the string
// hand at the jaw and its elbow behind it. up is how far the bow is raised, k the
// draw, re the way of the hand from one shot to the next (0 to 1, or null).
export function archer(up,k,pitch,bob=0,re=null,last=1){
 const dir=v(0,sin(-pitch),cos(-pitch)),K=re==null?k:0,pivot=v(-.09,1.475,.02),reach=.63+.17*smooth(0,.55,re==null?k:.35*(1-re)),rest=mul(at(v(.36,.86+bob,.16),.3,.7,-.42),at(v())),grip=pivot.clone().addScaledVector(dir,reach)
 const y=v(-.24,cos(pitch),sin(pitch)).normalize(),x=v().crossVectors(y,dir).normalize(),z=v().crossVectors(x,y),aim=new Matrix4().makeBasis(x,y,z).setPosition(grip),e=smooth(0,1,up),m=new Matrix4()
 for(let i=0;i<16;i++)m.elements[i]=lerp(rest.elements[i],aim.elements[i],e);const c=[0,4,8].map(i=>v(m.elements[i],m.elements[i+1],m.elements[i+2])),X=c[0].normalize(),Y=c[1].addScaledVector(X,-c[1].dot(X)).normalize();m.makeBasis(X,Y,v().crossVectors(X,Y)).setPosition(mix(xf(rest,v()),grip,e))
 const nock=xf(m,nockOf(K)),ahead=v(0,0,1).transformDirection(m),q=handPath(re,nock,xf(m,nockOf(last)),v(-.17,1.63,-.17),v(-.46,1.5,-.02),v(-.4,1.42,.3),ahead,v(.18,-.93,.32))
 return {m,k:K,left:xf(m,v(0,-.01,-.01)),nock,right:q.hand,arrow:q.arrow,pole:[v(-.62,.34,-1),v(.55,-.8,-.1)]}
}
// Where the string hand is and how the arrow lies in it. shown: is there an arrow.
export function handPath(re,nock,sprung,quiver,out,round,ahead,down){
 const lay=(p,d)=>align(p,add(p,d),UP,0);if(re==null)return {hand:nock.clone(),arrow:lay(nock,ahead)}
 const back=sprung.clone().addScaledVector(ahead,-.13);if(re<.15)return {hand:mix(sprung,back,smooth(0,.15,re)),arrow:null}
 const arc=(a,b,c,u)=>mix(mix(a,b,u),mix(b,c,u),u);if(re<.48)return {hand:arc(back,out,quiver,smooth(.15,.48,re)),arrow:null}
 const u=smooth(.48,.93,re),hand=arc(quiver,round,nock,u),d=mix(down,ahead,smooth(.35,1,u)).normalize();return {hand,arrow:lay(hand,d)}
}
