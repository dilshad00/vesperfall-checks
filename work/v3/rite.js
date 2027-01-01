import {v,at,sin,cos,min,max,hypot,dist,planar,turn,smooth,lerp,clamp,atan2,PI,TAU,rng} from './core'
import {interrupt,remember,hostile} from './citizens'
import {isChild} from './kin'
import {gameHours} from './decay'
import {raisePerson} from './raise'
import {free as release} from './mortal'
import {RING} from './places'
import {drawPerson} from './motion'
import {flash,embers} from './strikefx'
import {skyBolt} from './brand'
// When somebody dies whom the country cannot do without, the mages come. They lift the body without touching
// it, walk with it to the Hollow Stones, stand round it, and call the dead one back.
//   s.rite={who,name,phase:'call'|'lift'|'walk'|'circle'|'rise'|'down',t,mages:[ids],x,y,z,yaw}
// The body belongs to the rite as long as it lasts: a.rite, no funeral, and it is drawn here.
const MAGES=new Set(['mage','conjurer','sage','magistra','pyrist','warder']),DEAR=new Set(['king','lady','priest','healer','physician','mage','magistra','sage','magic'])
const get=(s,id)=>s.actors.find(a=>a.id===id),R=2.7
export const dear=a=>DEAR.has(a.role)||['una','emmet','wren'].includes(a.id)
const says=(w,a,l,sec=3.8)=>{if(a&&!w.silent&&!w.p.away&&dist(a,w.p)<26)w.say(a.name+': “'+l+'”',sec)}
const tell=(w,t)=>{w.record(t);if(!w.silent&&!w.p.away&&!w.p.stroll)w.say(t,5)}
const next=(w,q,phase)=>{q.phase=phase;q.t=w.s.time;w.event('rite',phase)}
const fit=(w,b)=>MAGES.has(b.role)&&b.hp>55&&!b.undead&&!b.law&&!b.office&&!b.ward&&!b.fall&&!b.tumble&&!b.far&&!isChild(w.s,b)&&!(b.scared>w.s.time)&&!hostile(w,b)&&b.id!=='bell'&&(b.zone||0)===0
export const floating=a=>a.rite===true
function stop(w,q,why){
 const s=w.s,a=get(s,q.who);for(const b of s.actors)if(b.riter){b.riter=null;b.look=null}
 // If it fails he lies where he was set down, and is buried like anybody else.
 if(a&&a.rite){a.rite=false;if(a.hp<=0&&q.fall){a.fall=q.fall;const P=a.fall.points,dx=q.x-P[0][0],dz=q.z-P[0][2],dy=w.land.floor(q.x,q.z)+.15-min(...P.map(p=>p[1]));for(const p of P){p[0]+=dx;p[1]+=dy;p[2]+=dz}for(const p of a.fall.old||[]){p[0]+=dx;p[1]+=dy;p[2]+=dz}a.riteOver=gameHours(s)}}
 s.rite=null;w.folkChanged=true;w.event('rite over',why)
}
const spot=(q,i)=>{const a=q.turn+i*TAU/q.mages.length;return v(RING.x+sin(a)*R,0,RING.z+cos(a)*R)}
export function stepRite(w,dt){
 const s=w.s,t=s.time;if(s.zone||s.deluge||w.staged)return;let q=s.rite
 if(!q){
  if(w.number%40)return
  const a=s.actors.find(a=>a.hp<=0&&dear(a)&&a.fall&&!a.fall.under&&!a.buried&&!a.wrapped&&!a.hanged&&!a.aged&&!a.undead&&!a.zone&&!a.far&&a.riteOver==null&&a.altar==null&&w.hold?.a!==a&&t-(a.fallenAt??=t)>6);if(!a)return
  const P=a.fall.points[0],l=w.folk.filter(b=>fit(w,b)).sort((x,y)=>hypot(x.x-P[0],x.z-P[2])-hypot(y.x-P[0],y.z-P[2])).slice(0,4);if(l.length<2)return
  q=s.rite={who:a.id,name:a.name,phase:'call',t,mages:l.map(b=>b.id),x:P[0],z:P[2],y:P[1],yaw:0,turn:.4}
  for(const b of l){interrupt(w,b);b.indoors=null;b.chore=null;b.duty=null;b.riter={i:q.mages.indexOf(b.id)}};tell(w,a.name+' is dead. The mages have been called.');w.event('rite','call');return
 }
 const a=get(s,q.who),l=q.mages.map(id=>get(s,id)).filter(b=>b&&b.hp>0&&b.riter);if(!a||a.hp>0||a.buried||a.undead)return stop(w,q,'no body');if(l.length<2)return stop(w,q,'no mages')
 const since=t-q.t,u=dt
 if(q.phase==='call'){
  if(w.hold?.a===a)return;if(a.fall){q.x=a.fall.points[0][0];q.z=a.fall.points[0][2];q.y=a.fall.points[0][1]}
  const there=l.filter(b=>hypot(b.x-q.x,b.z-q.z)<3.4);if(there.length===l.length||since>95){
   for(const b of l)if(!there.includes(b)){const i=b.riter.i,an=i*TAU/l.length;if(!w.silent&&dist(b,w.p)<28&&since<150)return;b.x=q.x+sin(an)*1.7;b.z=q.z+cos(an)*1.7;b.y=w.land.floor(b.x,b.z);b.route=[]}
   for(const k of s.burials||[])if(k.id===a.id)for(const b of s.actors)if(b.duty===a.id)release(b);s.burials=(s.burials||[]).filter(k=>k.id!==a.id);a.wrapped=false
   const P=a.fall.points,f=JSON.parse(JSON.stringify(a.fall));q.fall=f;q.y=P[0][1];q.yaw=atan2(P[10][0]-P[1][0]||.01,P[10][2]-P[1][2]);a.fall=null;a.rite=true;w.folkChanged=true;next(w,q,'lift');says(w,l[0],'Nobody touch the body. Together now.')}
  return
 }
 const g=w.land.floor(q.x,q.z)
 if(q.phase==='lift'){q.y=lerp(q.y,g+1.05,min(1,u*1.3));if(since>4.6)next(w,q,'walk');return}
 if(q.phase==='walk'){
  const b=l[0],d=hypot(RING.x-q.x,RING.z-q.z),bx=b.x-sin(b.yaw)*1.9,bz=b.z-cos(b.yaw)*1.9,k=min(1,u*2.2);if(d>.5&&!b.riter.done){const ox=q.x,oz=q.z;q.x+=(bx-q.x)*k;q.z+=(bz-q.z)*k;if(hypot(q.x-ox,q.z-oz)>.004)q.yaw=turn(q.yaw,atan2(b.x-q.x,b.z-q.z)+PI,u*2.4)}
  q.y=lerp(q.y,g+1.1+.05*sin(t*1.7),min(1,u*3));if(b.riter.done||since>240){if(since>240&&!w.silent&&dist(w.p,b)<28&&since<300)return;if(since>240)for(const c of l){const p=spot(q,c.riter.i);c.x=p.x;c.z=p.z;c.y=w.land.floor(p.x,p.z);c.route=[]}next(w,q,'circle');for(const c of l)c.riter.done=false}
  return
 }
 if(q.phase==='circle'){
  q.x=lerp(q.x,RING.x,min(1,u*1.4));q.z=lerp(q.z,RING.z,min(1,u*1.4));q.y=lerp(q.y,w.land.floor(RING.x,RING.z)+1.15+.05*sin(t*1.7),min(1,u*2))
  if(l.every(b=>b.riter.done)||since>26){q.said=0;next(w,q,'rise');says(w,l[0],q.name+'. We have not given you leave to go.')}return
 }
 if(q.phase==='rise'){
  // Slowly higher, the strings of light grow strong, and then the sky answers.
  const k=smooth(2,13,since),y=w.land.floor(RING.x,RING.z);q.x=RING.x;q.z=RING.z;q.y=y+1.15+1.5*k+.05*sin(t*1.7);q.yaw+=u*.22*k
  if(since>7&&!q.said){q.said=1;says(w,l[1%l.length],'By leaf and root, by salt and star. Come back.')}
  if(since>14&&!q.struck){q.struck=true;const p=v(q.x,q.y+.1,q.z);skyBolt(w,p);flash(w,p,v(0,1,0),1.6,1);w.fx('raise',p,0);w.fx('heal',p,0);if(dist(w.p,RING)<40)w.hook?.vibrate?.(60)}
  if(since>15.4)next(w,q,'down');return
 }
 // Upright in the air he comes down on his own feet.
 const y=w.land.floor(RING.x,RING.z);q.tilt=smooth(0,2.6,since);q.y=lerp(y+2.65,y,smooth(1.2,4.6,since));q.z=RING.z+1.6*smooth(0,3.4,since)
 if(since>4.8){const k=q.yaw;raisePerson(w,{type:'corpse',a,pos:v(RING.x,y,RING.z),hours:0},{id:'life'});if(w.risings)delete w.risings[a.id];Object.assign(a,{x:RING.x,z:RING.z+1.6,y,yaw:k,risen:t+1.6,rite:false,fallenAt:null,hp:90,riteOver:null});embers(w,v(a.x,y+1.2,a.z),16);for(const b of l){remember(b,'We called '+a.name+' back at the Hollow Stones.');b.riter=null}remember(a,'I was dead. The mages called me back at the Hollow Stones.');says(w,a,'I heard my name. So many voices.',4.4);s.rite=null;w.folkChanged=true;tell(w,'The mages have called '+a.name+' back from the dead.');w.event('rite','done')}
}
export function riteMind(w,a,dt,walk){
 const q=w.s.rite,m=a.riter;if(!m)return false;if(!q){a.riter=null;return false}const t=w.s.time,n=q.mages.length,B=v(q.x,q.y+.2,q.z)
 const hold=(task,act='practise')=>{a.yaw=turn(a.yaw,atan2(q.x-a.x,q.z-a.z),dt*5);a.speed=0;a.walked=false;a.action=act;a.task=task;a.look=B}
 if(q.phase==='call'){const an=m.i*TAU/n,x=q.x+sin(an)*1.8,z=q.z+cos(an)*1.8;if(hypot(a.x-x,a.z-z)<.9||walk(w,a,dt,v(x,0,z),'Hurrying to the body of '+q.name,.7,2.9))hold('Kneeling beside '+q.name,'kneel');return true}
 if(q.phase==='lift'){hold('Lifting '+q.name+' with magic','scry');return true}
 if(q.phase==='walk'){
  if(m.i===0){if(m.done||walk(w,a,dt,v(RING.x+.01,0,RING.z+R),'Leading the way to the Hollow Stones',.7,1.45)){m.done=true;hold('Waiting at the Hollow Stones','idle')}return true}
  const s=m.i===1?1:m.i===2?-1:0,x=q.x+cos(q.yaw)*1.25*s+sin(q.yaw)*(s?0:1.9),z=q.z-sin(q.yaw)*1.25*s+cos(q.yaw)*(s?0:1.9),d=hypot(a.x-x,a.z-z)
  if(d<.35||walk(w,a,dt,v(x,0,z),'Carrying '+q.name+' through the air',.3,d>3?2.6:1.55))hold('Carrying '+q.name+' through the air','scry');return true
 }
 if(q.phase==='circle'&&!m.done){const p=spot(q,m.i);if(walk(w,a,dt,p,'Taking a place in the circle',.3,1.4))m.done=true;return true}
 hold(q.phase==='circle'?'Standing in the circle':'Calling '+q.name+' back',q.phase==='circle'?'pray':q.phase==='down'?'pray':'scry');return true
}
// ------------------------------------------------------------- what is seen
const X=v(1,0,0),F=v(0,0,1)
const wheel=(r,p,rad,wide,a,kind,spin=0,n=40)=>r.ribbon(Array.from({length:n+1},(_,i)=>{const b=i/n*TAU+spin;return {x:p.x+cos(b)*rad,y:p.y,z:p.z+sin(b)*rad,w:wide,a}}),kind)
export function drawRite(w,r){
 const q=w.s.rite;if(!q||q.phase==='call'||w.s.zone)return;const a=get(w.s,q.who);if(!a)return;const t=w.s.time,since=t-q.t
 if(r.cam.position.distanceTo(v(q.x,q.y,q.z))>70)return
 drawPerson(r,{...a,x:q.x,y:q.y,z:q.z,hp:100,fall:null,abed:'sky',lie:{x:q.x-sin(q.yaw)*.9*(1-(q.tilt||0)),y:q.y-.1*(1-(q.tilt||0)),z:q.z-cos(q.yaw)*.9*(1-(q.tilt||0)),yaw:q.yaw,tilt:q.tilt||0}},t,(x,z)=>w.land.floor(x,z))
 const power=q.phase==='lift'?smooth(0,2,since):q.phase==='walk'?.7:q.phase==='circle'?.8:q.phase==='rise'?1+1.1*smooth(2,13,since):2*(1-smooth(2,4.8,since)),c=v(q.x,q.y+.12,q.z);if(power<.02)return
 r.puff(c.x,c.y,c.z,.9,0,5,0,0,.28*power,9)
 // Threads of light from every mage's hands to the one who floats.
 for(const id of q.mages){const b=get(w.s,id);if(!b||b.hp<=0||!b.riter||hypot(b.x-q.x,b.z-q.z)>4.6)continue
  for(const e of [-1,1]){const h=v(b.x+sin(b.yaw)*.42+cos(b.yaw)*.2*e,b.y+1.28,b.z+cos(b.yaw)*.42-sin(b.yaw)*.2*e),N=14;r.ribbon(Array.from({length:N+1},(_,i)=>{const f=i/N,k=sin(f*PI),s=b.riter.i*2+e;return {x:lerp(h.x,c.x,f)+.1*k*sin(t*3.1+f*7+s),y:lerp(h.y,c.y,f)+.22*k+.07*k*sin(t*4.3+f*9+s),z:lerp(h.z,c.z,f)+.1*k*cos(t*2.7+f*8+s),w:.018+.014*power*k,a:.55*power*(.4+.6*k)}}),e>0?12:14);r.puff(h.x,h.y,h.z,.16,0,5,0,0,.7*min(1,power),9)}}
 if(q.phase==='lift'||q.phase==='walk')return
 // Circles of light on the grass between the stones, turning against each other.
 const y=w.land.floor(RING.x,RING.z)+.07,g=q.phase==='circle'?smooth(0,5,since):q.phase==='rise'?1:1-smooth(2,4.8,since),p=v(RING.x,y,RING.z)
 wheel(r,p,R+.35,.05,.9*g,12);wheel(r,p,R-.5,.03,.8*g,14);wheel(r,v(p.x,y+.25,p.z),1.02,.035,.8*g,12)
 for(let i=0;i<6;i++){const A=i*TAU/6+t*.22,B=A+TAU/3;r.ribbon([0,.25,.5,.75,1].map(f=>({x:p.x+lerp(cos(A),cos(B),f)*(R-.5),y,z:p.z+lerp(sin(A),sin(B),f)*(R-.5),w:.022,a:.6*g})),14)}
 for(let i=0;i<12;i++){const A=i*TAU/12-t*.3,rad=R-.08;r.ribbon([0,.5,1].map(f=>({x:p.x+cos(A+.06*sin(f*6))*(rad+.28*f),y,z:p.z+sin(A+.06*sin(f*6))*(rad+.28*f),w:.03*(1-f*.5),a:.8*g})),12)}
 if(q.phase!=='rise'&&q.phase!=='down')return
 // Sparks climb from the circle, and a shaft of light stands over the body.
 const k=q.phase==='rise'?smooth(3,13,since):1-smooth(1.5,4.6,since),z=rng(5);for(let i=0;i<34;i++){const A=z()*TAU,rad=.5+2.3*z(),f=(z()+t*(.16+.2*z()))%1;r.puff(p.x+cos(A+f*2)*rad*(1-.5*f),y+f*3.6,p.z+sin(A+f*2)*rad*(1-.5*f),.05+.05*z(),0,i%3?5:6,0,0,.9*k*sin(f*PI),9)}
 for(const [W,A] of [[.16,.9],[.62,.26]])r.ribbon([0,.15,.5,1].map(f=>({x:RING.x,y:y+f*16,z:RING.z,w:W*(1+.1*sin(t*9+f*5)),a:A*k*(1-f)})),W<.3?12:15)
 for(let n=0;n<3;n++){const f=(t*.35+n/3)%1;wheel(r,v(RING.x,y+.2+f*3,RING.z),.9+.3*sin(f*PI),.02,.7*k*sin(f*PI),n%2?14:12,t,28)}
}
void at;void X;void F;void clamp;void max;void planar
