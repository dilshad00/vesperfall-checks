import {v,xf,at,min,max,clamp,abs,hypot,turn,planar,smooth,lerp,PI} from './core'
import {rooms} from './rooms'
import {HOLLOW,plots} from './places'
import {gameHours} from './decay'
import {STAGES,SCAFFOLD,stageName} from './newhomes'
import {layOutside} from './things'
import {strideOf} from './moves'
// Newhollow goes up while the game runs. Work counts by the clock, so it goes
// on when nobody watches and through a night at the inn. What the builders are
// seen to do follows from the stage they have reached.
export const crew=['hask','dunstan','linnet']
const DAY0=7,DAY1=18.1,NEED=3.4
const dwell={new0:['hask'],new1:['dunstan','maren','tib'],new2:['linnet'],new3:[]}
export const current=s=>s.hollow?s.hollow.stage.findIndex(n=>n<STAGES):-1
export const finished=s=>s.hollow?s.hollow.stage.filter(n=>n>=STAGES).length:0
const able=s=>s.actors.filter(a=>crew.includes(a.trade||a.id)&&a.hp>47&&!a.duty).length
export const working=w=>{const h=w.s.clock??9.5;return current(w.s)>=0&&h>=DAY0&&h<DAY1&&!(w.air?.storm>.86&&w.air.rain>.7)}
// Daylight hours between two moments of the game's clock.
function daylight(a,b){let sum=0;for(let d=Math.floor(a/24);d<=Math.floor(b/24);d++)sum+=max(0,min(b,d*24+DAY1)-max(a,d*24+DAY0));return sum}
export function stepHollow(w){
 const h=w.s.hollow;if(!h||w.s.zone)return
 const now=gameHours(w.s),was=h.at??now;h.at=now
 if(current(w.s)<0)return
 h.work+=daylight(was,now)*able(w.s)*(w.air?.rain>.4?.6:1)
 let guard=0;while(h.work>=NEED&&current(w.s)>=0&&guard++<40){h.work-=NEED;advance(w)}
}
export function advance(w){
 const s=w.s,h=s.hollow,i=current(s);if(i<0)return
 const p=plots[i],n=++h.stage[i];if(s.ruins)delete s.ruins['0'+p.id];const near=hypot(w.p.x-p.x,w.p.z-p.z)<34
 w.town.raise(i);w.space.rebuild()
 if(near){const m=v(p.x,HOLLOW.y+1.4,p.z);w.fx('thump',m,9);for(let k=0;k<7;k++)(w.puffs??=[]).push({p:v(p.x+(Math.random()-.5)*6,HOLLOW.y+.4+2*Math.random(),p.z+(Math.random()-.5)*6),s:.5+.4*Math.random(),born:s.time,life:1.4+Math.random(),r:Math.random(),up:.4,pale:1})}
 if(n<STAGES){if(near)w.say(p.title+': '+stageName[n].toLowerCase()+'.',2.8);w.event('raised',p.id+n);return}
 const o=w.town.objects.find(o=>o.id===p.id);if(w.loose&&!w.p.away){w.refurnish(p.id);layOutside(w,o)}
 w.record(p.title+' in Newhollow is finished.'+(current(s)<0?' The village is complete.':''));w.event('housed',p.id)
 for(const id of dwell[p.id]){const a=s.actors.find(a=>a.id===id);if(a){a.memory.unshift('We slept under our own roof at last.');a.memory.length=min(a.memory.length,14)}}
}
// ------------------------------------------------------------- the crew
// Points round the house being built, in its own space.
const place=p=>at(v(p.x,HOLLOW.y,p.z),p.angle)
const face=(a,x,z,dt)=>{a.yaw=turn(a.yaw,planar(a,{x,z}),dt*4)}
export function build(w,a,dt,walkTo,begin){
 const i=current(w.s);if(i<0)return false
 const p=plots[i],n=max(1,w.s.hollow.stage[i]),{w:W,d:D}=rooms[p.type],m=place(p),k=a.trade?(crew.indexOf(a.trade)+1)%2:crew.indexOf(a.id),t=w.s.time,q=(x,y,z)=>xf(m,v(x,y,z)),j=a.job?.plot===i?a.job:a.job={plot:i,step:0,round:k*3}
 // One of them works from the scaffold while there is roof to cover.
 if(n>=6&&k===2){
  const foot=q(-W-.96,0,D+1.3);if(!walkTo(w,a,dt,foot,'Going to the ladder',.14,1.4))return true
  a.climbing={plot:i,phase:'up',f:0,z:D+.2,blows:0};a.perch=.01;return true
 }
 if(j.step===0){
  if(!walkTo(w,a,dt,q(W+2.72,0,-1+k*1.3),'Fetching timber',.16,1.4)){j.until=0;return true}
  j.until||=t+1.3;face(a,...(o=>[o.x,o.z])(q(W+1.7,0,-1+k*1.3)),dt);a.action='mend';a.start=t-.5;a.duration=1;a.task='Choosing a board';if(t>j.until){j.step=1;j.until=0}return true
 }
 const right=(j.round+k)%2,z=lerp(-D+.6,D-.7,((j.round*2+k*3)%5)/4),front=n>=5&&j.round%3===2,X=front?((j.round%2?1:-1)*(W+.9)/2):right||n>=6?W:-W
 const stand=front?q(X,0,D+.74):q(X+Math.sign(X)*.73,0,z),mark=h=>front?q(X,h,D+.1):q(X+Math.sign(X)*.09,h,z)
 if(j.step===1){if(walkTo(w,a,dt,stand,'Carrying a board',.1,1.2,'plank')){j.step=2;j.blows=0}return true}
 if(!walkTo(w,a,dt,stand,'Setting a board',.12,1.2))return true
 if(j.blows>=5){j.step=0;j.round++;return true}
 j.blows++;begin(w,a,'hammer',.93,mark(n<3?.42:n<5?1:1.15+.25*(j.blows%2)),{site:1});a.task=stageName[n];return true
}
// Up the ladder, along the boards, and down again when the light goes.
export function aloft(w,a,dt,begin){
 const c=a.climbing;a.speed=0;if(!c){a.perch=0;return true}
 const p=plots[c.plot],{w:W,d:D}=rooms[p.type],m=place(p),put=(z,y,yaw)=>{const q=xf(m,v(-W-.96,0,z));a.x=q.x;a.z=q.z;a.perch=max(.01,y);a.y=w.land.floor(a.x,a.z)+a.perch;a.yaw=turn(a.yaw,p.angle+yaw,dt*7);a.walked=true}
 const stop=!working(w)||current(w.s)!==c.plot||w.s.hollow.stage[c.plot]<6
 if(c.phase==='up'||c.phase==='down'){
  c.f=clamp(c.f+(c.phase==='up'?dt:-dt)/2.6);put(lerp(D+1.1,D-.15,c.f),SCAFFOLD*c.f,PI);a.action='hoist';a.start=w.s.time-(w.s.time*1.1%1)*2;a.duration=2;a.focus=null;a.task=c.phase==='up'?'Climbing the ladder':'Coming down'
  if(c.phase==='up'&&c.f>=1){c.phase='work';c.at=D-.15;c.z=lerp(-D+.5,D-.6,Math.random())}
  if(c.phase==='down'&&c.f<=0){a.climbing=null;a.perch=0;a.action='idle'}
  return true
 }
 const to=stop?D-.15:c.z,gap=to-c.at
 if(abs(gap)>.05){const s=min(abs(gap),dt*.85)*Math.sign(gap);c.at+=s;put(c.at,SCAFFOLD,gap>0?0:PI);a.action='walk';a.speed=.85;a.stepLength=strideOf(a,.85);a.stride+=abs(s)/a.stepLength;a.task=stop?'Coming down':'Moving along the scaffold';return true}
 if(stop){c.phase='down';c.f=1;return true}
 put(c.at,SCAFFOLD,PI/2)
 if(c.blows++>=5){c.blows=0;c.z=lerp(-D+.5,D-.6,Math.random());return true}
 const o=xf(m,v(-W-.3,SCAFFOLD+1.1+.2*(c.blows%2),c.at));begin(w,a,'hammer',.93,o,{site:1});a.task=stageName[w.s.hollow.stage[c.plot]];return true
}
// ------------------------------------------------------------- the traveller helps
export function giveLogs(w,n){
 const h=w.s.hollow;w.p.logs-=n;h.gifts=(h.gifts||0)+n;h.work+=n*1.9;stepHollow(w)
}
