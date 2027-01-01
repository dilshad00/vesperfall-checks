import {v,sub,xf,sin,cos,min,max,clamp,smooth,dist,hypot,planar,turn,PI,TAU,lerp} from './core'
import {STORMBLADE,FIST} from './swords'
import {bladeDir,setDir,MIDDLE} from './hurl'
import {roomy,natureOf} from './law'
import {hostile,interrupt} from './citizens'
import {isChild} from './kin'
import {skyBolt} from './brand'
import {flash,embers} from './strikefx'
// Where the enchanted sword is left standing, people come and look. They stand round it for a while, talk,
// and one after the other some of them try to lift it. It stays where it is, however hard they pull, unless
// the one who pulls is good through and through and has never done wrong. Who can, holds it up, and the sky
// answers; but it is not theirs, and they put it back. The traveller can always take it.
//   a.marvel={id,as:'look'|'try'|'lift',ang,r,till}      q.phase 'held' while one of them has it
const FAR=70,MOST=11
export const restingBrand=w=>{const q=w.hurled;return q&&q.tier===STORMBLADE&&q.zone===w.s.zone&&!q.in&&!q.thing&&['stuck','held'].includes(q.phase)?q:null}
// One single person in all the land is worthy: the best heart among the living who never did wrong. Who that is
// stays so until he dies or does wrong; then it is another.
const could=(s,a)=>a.hp>0&&!a.zone&&!a.gone&&!a.undead&&!a.far&&!isChild(s,a)&&!a.plot&&!((a.grudge||0)>0)&&!['bandit','guard','soldier','king','mage','captive','wolf','wraith','merchant'].includes(a.role)&&!(s.cases||[]).some(c=>c.by===a.id)
export function theWorthy(s){const now=s.worthy&&s.actors.find(a=>a.id===s.worthy);if(now&&could(s,now))return now;let best=null,most=-9;for(const a of s.actors){if(!could(s,a))continue;const k=natureOf(a)+.04*Math.abs(Math.sin((a.seed||0)*12.9+a.id.length));if(k>most){most=k;best=a}}s.worthy=best?.id||null;return best}
export const worthy=(s,a)=>theWorthy(s)===a
// Kept out of the saved game: it holds places in the world.
const secret=(a,k,x)=>{const d=Object.getOwnPropertyDescriptor(a,k);if(!d||d.enumerable)Object.defineProperty(a,k,{value:x,writable:true,configurable:true,enumerable:false});else a[k]=x}
function leave(w,a){if(a.marvel)secret(a,'marvelled',w.s.time+150+90*Math.random());secret(a,'marvel',null);secret(a,'touch',null);a.look=null;a.talking=0}
const gripOf=(q,y=FIST)=>q.p.clone().addScaledVector(bladeDir(q),y-MIDDLE)
const MURMUR=['“Did you see where it came down?”','“It hums. Put your ear close. No, not that close.”','“My grandmother told of a blade like that.”','“Is that lightning? On a clear day?”','“Somebody should fetch the priest.”','“Do not touch it, Pip.”','“It is beautiful. I do not like it.”']
const TRIED=['“It will not move. Not by a hair.”','“It is as if the hill were holding on to the other end.”','“I am the strongest man at the mill!”','“It looked at me. Do not laugh. It looked at me.”','“My fingers! It bit me!”']
const near=(w,a,d=17)=>!w.silent&&dist(a,w.p)<d
const says=(w,a,l)=>{if(near(w,a)&&!(w.until>w.s.time))w.say(a.name+': '+l,3)}
export function stepWorthy(w){
 if(w.number%20)return;const q=restingBrand(w),t=w.s.time
 if(!q||w.s.zone||w.s.deluge||q.p.y-w.land.floor(q.p.x,q.p.z)>1.5)return
 const all=w.folk.filter(a=>a.marvel?.id===q.born),free=a=>roomy(w,a)&&!a.marvel&&!a.law&&!a.duty&&!a.wedding&&!hostile(w,a)&&!(a.scared>t)&&!(a.marvelled>t)&&!a.undead&&a.role!=='king'&&!a.carry&&!a.dish&&!a.asleep&&!a.work&&!a.lifted
 if(all.length<MOST){const l=w.folk.filter(a=>free(a)&&dist(a,q.p)<FAR).sort((a,b)=>dist(a,q.p)-dist(b,q.p))
  for(const a of l.slice(0,all.length<4?3:1)){const used=all.map(b=>b.marvel.slot);let slot=0;while(used.includes(slot))slot++;let spot=null;for(let i=0;i<7&&!spot;i++){const ang=slot*2.4+i*.31,r=1.9+.55*(slot%3);if(w.space.free(q.p.x+sin(ang)*r,q.p.z+cos(ang)*r,.25))spot={ang,r}}if(!spot)continue
   interrupt(w,a);if(a.indoors)a.indoors=null;if(!q.seen){q.seen=true;w.event('noticed',a.id);if(!w.silent&&dist(w.p,q.p)<40&&!(w.until>t))w.say(a.name+': “What was that light?”',2.8)}secret(a,'marvel',{id:q.born,as:'look',slot,...spot,start:t,till:t+48+34*Math.random(),there:false});all.push(a)}}
 const there=all.filter(a=>a.marvel.there&&a.marvel.as==='look');if(there.length&&!(q.nextTry>t)&&!all.some(a=>a.marvel.as!=='look')){q.nextTry??=t+5;if(t>=q.nextTry){q.nextTry=t+7+5*Math.random();const l=there.filter(a=>!a.marvel.tried);const a=l[Math.floor(Math.random()*l.length)];if(a){a.marvel.as='try';a.marvel.at=null;a.marvel.start=t;a.marvel.till=max(a.marvel.till,t+30)}}}
 if(there.length&&!(q.murmur>t)){q.murmur=t+6+6*Math.random();says(w,there[w.number%there.length],MURMUR[Math.floor(Math.random()*MURMUR.length)])}
}
export function marvelMind(w,a,dt,walk){
 const m=a.marvel;if(!m)return false;const q=restingBrand(w),t=w.s.time
 if(!q||m.id!==q.born||a.scared>t||a.law||m.as==='look'&&t>m.till){if(q?.by===a.id&&q.phase==='held')putBack(q);leave(w,a);return false}
 const face=(k=5)=>{a.yaw=turn(a.yaw,planar(a,q.p),dt*k)}
 if(m.as==='look'){
  a.look=v(q.p.x,q.p.y+.3,q.p.z)
  if(!m.there){if(walk(w,a,dt,v(q.p.x+sin(m.ang)*m.r,0,q.p.z+cos(m.ang)*m.r),'Drawn by a strange light',.28,1.5))m.there=true;else if(t-m.start>40)leave(w,a);return true}
  face();a.speed=0;a.walked=false;a.task='Staring at the sword';a.action=q.phase==='held'&&q.up?'kneel':'idle';a.talking=(t*.31+(a.seed||0))%1<.3?1:0;return true
 }
 // To the sword, both hands on the grip, and pull.
 if(m.at==null){
  const g=gripOf(q,-.02),l=hypot(a.x-g.x,a.z-g.z)||1,ux=(a.x-g.x)/l,uz=(a.z-g.z)/l
  if(walk(w,a,dt,v(g.x+ux*.47,0,g.z+uz*.47),'Going to lift the sword',.13,1.05)||l<.56&&t-m.start>6){m.at=t;m.shock=m.greeted=false;m.home={p:q.p.clone(),f:q.f.clone(),th:q.th};m.good=worthy(w.s,a);q.by=a.id}
  else if(t-m.start>16){m.as='look';m.tried=true;m.there=false}
  return true
 }
 const u=t-m.at,reach=smooth(0,.6,u);a.speed=0;a.walked=false;a.talking=0;a.action='idle';a.task='Trying to lift the sword'
 const hold2=(k,lean)=>{const d=bladeDir(q);secret(a,'touch',{k:[k,k],at:[gripOf(q,-.075),gripOf(q,.035)],to:[d.clone(),d.clone()],lean,twist:0,load:0,grip:d.clone().multiplyScalar(-1)})}
 if(!m.good||u<1.9){
  face();const pull=smooth(.6,1.1,u)*(.6+.4*sin(u*5.2));hold2(reach*(m.good?1:1-smooth(4.1,4.5,u)),.3-.34*pull);if(u>.7&&u<4.1)q.strain=t+.1
  a.look=q.p.clone()
  if(!m.good&&u>4.1&&!m.shock){m.shock=true;const g=gripOf(q),d=sub(v(a.x,g.y,a.z),g).normalize();(w.arcs??=[]).push({a:g.clone(),b:v(a.x,a.y+1.15,a.z),k:.7,gold:1,born:t,seed:w.number%997});flash(w,g,d,.9);w.fx('zap',g,0);a.gust={born:t,x:d.x,z:d.z,strength:.5};w.event('unworthy',a.id);says(w,a,TRIED[Math.floor(Math.random()*TRIED.length)])}
  if(!m.good&&u>5){secret(a,'touch',null);q.by=null;m.as='look';m.tried=true;m.there=false;m.start=t;m.till=max(m.till,t+9)}
  return true
 }
 // It comes. He holds it up, and the sky answers.
 a.task='Holding the sword';const s=u-1.9,rise=smooth(0,1.1,s),down=smooth(6.2,7.4,s),k=rise*(1-down),H=m.home,side=v(-cos(a.yaw),0,sin(a.yaw)),up=v(a.x,a.y,a.z).addScaledVector(side,.24).add(v(sin(a.yaw)*.12,1.9*(a.size||1),cos(a.yaw)*.12)),was={p:H.p,f:H.f,th:H.th},d0=bladeDir(was),g0=H.p.clone().addScaledVector(d0,FIST-MIDDLE)
 if(q.phase!=='held'){q.phase='held';embers(w,g0,14,v(0,1,0));w.fx('unsheathe',g0,0);w.event('worthy',a.id)}
 // Turned over in front of him, point to the sky.
 const ahead=v(sin(a.yaw),0,cos(a.yaw)),d=d0.clone().multiplyScalar(1-k).addScaledVector(ahead,.9*sin(PI*k)).addScaledVector(v(0,1,0),k).normalize(),g=g0.clone().lerp(up,k);g.addScaledVector(ahead,.16*sin(PI*k));setDir(q,d);q.p.copy(g).addScaledVector(d,MIDDLE-FIST)
 q.up=k>.9;secret(a,'touch',{k:[1,1-k],at:[g.clone(),g.clone().addScaledVector(d,-.1)],to:[d.clone(),d.clone()],lean:.12*(1-k)-.05*k,twist:0,load:0,grip:k>.5?d.clone():d.clone().multiplyScalar(-1)});a.look=g.clone().add(v(0,.5,0))
 if(q.up&&!m.greeted){m.greeted=true;skyBolt(w,q.p.clone().addScaledVector(d,.6),1,false);if(near(w,a,40))w.say(a.name+' lifts the sword.',3.4);a.trust=min(5,(a.trust||0)+1)}
 if(s>7.5){putBack(q,H);says(w,a,'“It is not mine. I only wanted to know.”');secret(a,'touch',null);q.by=null;m.as='look';m.tried=true;m.there=false;m.start=t;m.till=t+10}
 return true
}
function putBack(q,H=q.rest0){q.phase='stuck';q.up=false;q.by=null;if(H){q.p.copy(H.p);q.f.copy(H.f);q.th=H.th}}
void xf;void clamp;void TAU;void lerp
