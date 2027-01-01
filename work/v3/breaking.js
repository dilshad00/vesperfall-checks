import {v,add,sub,mix,sin,cos,min,max,abs,hypot,clamp,floor} from './core'
import {frameOf,take,dropPart,settleWorks} from './works'
import {blaze} from './flames'
import {spawn} from './things'
import {spawnPlain} from './haul'
import {letUp,circlesOf} from './altar'
import {shake} from './combat'
import {Quaternion} from 'three'
import {hurtStones} from './quarry'
import {pack} from './shops'
// What the traveller has built can be taken from them again. Every piece stands a
// good deal, but not everything: blades wear it down, trunks smash it, fire eats it,
// and whatever loses its hold comes down with it.
const STANDS={post:130,sill:140,beam:115,wall:115,rack:70,door:60,plank:52,strut:48,rail:36}
export const lifeOf=q=>q.hp??STANDS[q.k]??80
export function hurtWork(w,q,power,p,dir=null){
 const W=w.s.works;if(!W?.list.includes(q)||!(power>0))return false;q.hp=lifeOf(q)-power;q.shy=w.s.time;w.fx('chop',p,min(12,3+power*.2|0));if(q.hp>0)return false
 w.fx('split',p,16);w.fx('crack',p,0);take(w,q);dropPart(w,q,dir||v(0,0,0),dir?1:.3);settleWorks(w,dir);w.event('smashed',q.k);w.hook.changed?.();return true
}
const gap=(q,p)=>{const f=frameOf(q),t=clamp(sub(p,f.a).dot(f.ax),0,f.l);return f.a.clone().addScaledVector(f.ax,t).distanceTo(p)}
const nearest=(w,p,r)=>{let b=null,d=r;for(const q of w.s.works?.list||[]){const e=gap(q,p);if(e<d){d=e;b=q}}return b}
// A blow, a bolt or a push that lands somewhere on a building.
export function strikeWorks(w,p,power,{r=.7,fire=0,dir=null,all=false}={}){
 if(w.s.zone||!w.s.works?.list.length)return false;const l=all?w.s.works.list.filter(q=>gap(q,p)<r):[nearest(w,p,r)].filter(Boolean);if(!l.length)return false
 for(const q of l){if(fire&&Math.random()<fire)light(w,q);hurtWork(w,q,power,p,dir)}return true
}
const light=(w,q)=>{if(q.fire==null&&!(w.air?.rain>.45)){q.fire=w.s.time;q.eaten=0;w.fx('flame',frameOf(q).c,0);w.event('works-fire',q.k)}}
export function quench(w,x,y,z,r){for(const q of w.s.works?.list||[])if(q.fire!=null&&gap(q,v(x,y,z))<r+.6){delete q.fire;w.fx('splash',frameOf(q).c,0)}}
export function stepBreaking(w,dt){
 if(w.s.zone)return;const W=w.s.works,t=w.s.time;if(!W?.list.length)return
 // A falling tree or a log with some speed goes through what stands in its way.
 if(w.number%3===0)for(const b of w.timber.bodies){
  if(b===w.timber.held||b.sleep||(b.struckAt||0)>t||w.loft?.l?.includes(b)||w.flying?.b===b)continue;const s=b.hinge?abs(b.hinge.rate)*b.len*.7:b.vel.length(),E=b.mass*s*s;if(s<2.4||E<700)continue
  for(const q of W.list){let hit=null;for(const k of [-.48,-.24,0,.24,.48]){const p=b.c.clone().addScaledVector(b.axis,k*b.len);if(gap(q,p)<b.rad+q.r+.12){hit=p;break}}if(!hit)continue;b.struckAt=t+.22;if(!b.hinge)b.vel.multiplyScalar(.6);w.fx('thump',hit,6);hurtWork(w,q,min(170,Math.sqrt(E)*(b.tree?1.5:1.1)),hit,b.vel.clone().normalize());break}
 }
 if(w.number%20)return;const burning=[];for(const q of W.list)if(q.fire!=null)burning.push(q)
 if(w.fires?.size&&w.number%40===0)for(const f of w.fires.values()){const q=nearest(w,v(f.x,w.land.floor(f.x,f.z)+.25,f.z),.75);if(q&&Math.random()<.22)light(w,q)}
 for(const q of burning){
  if(w.air?.rain>.45){delete q.fire;continue}const f=frameOf(q),thin=['plank','rail','strut','door'].includes(q.k);q.eaten=(q.eaten||0)+20/60*(thin?2.4:1)
  // It climbs, and it leaps to what lies close.
  if(Math.random()<.036){const near=W.list.filter(o=>o.fire==null&&(o.on.includes(q.i)||q.on.includes(o.i)||frameOf(o).c.distanceTo(f.c)<1.3));if(near.length)light(w,near[floor(Math.random()*near.length)])}
  if(q.eaten>95){W.list=W.list.filter(o=>o!==q);W.dirty=true;w.fx('crack',f.c,8);if(Math.random()<.35)dropPart(w,q,null,.2);settleWorks(w);w.event('burned',q.k)}
 }
}
export function drawBreaking(w,r){
 if(w.s.zone)return;const e=r.cam.position,t=w.s.time;let n=0;for(const q of w.s.works?.list||[])if(q.fire!=null&&n<26){const f=frameOf(q),d=hypot(f.c.x-e.x,f.c.z-e.z);if(d>60)continue;const k=min(1,(t-q.fire)/6),up=abs(f.ax.y)>.7,m=up?2:d<20?3:2;for(let i=0;i<m;i++){const p=mix(f.a,f.b,(i+.5)/m);blaze(r,v(p.x,p.y-.1,p.z),(.5+.55*k),(.26+.16*k),(q.i*7+i*13)%50,true);n++}}
}
// ---- stone and sledge
const rubble=(w,c,n)=>{const R=Math.random;for(let i=0;i<n;i++){const s=.22+.2*R(),o=spawn(w,'block:'+[(s*1.2).toFixed(2),(s*.8).toFixed(2),s.toFixed(2),0x86817a,1].join(),add(c,v((R()-.5)*1.2,.2+.5*R(),(R()-.5)*1.2)),new Quaternion(R(),R(),R(),1).normalize());o.sleep=false;o.moved=true;o.vx=(R()-.5)*2;o.vy=1+R();o.vz=(R()-.5)*2}}
export function hurtAltar(w,A,power,p){
 A.hp=(A.hp??(A.rings?420:240))-power;w.fx('clink',p,0);w.fx('tap',p,7);if(A.hp>0)return false
 const s=w.s,all=A.rings?(s.altars||[]).filter(q=>q.c===A.i):[A];for(const q of all){letUp(w,q);rubble(w,v(q.x,q.y+.4,q.z),all.length>1?2:7)}s.altars=(s.altars||[]).filter(q=>!all.includes(q));if(A.rings){s.circles=circlesOf(s).filter(c=>c!==A);rubble(w,v(A.x,A.y+.4,A.z),6)}w.stones=null;w.fx('rumble',v(A.x,A.y,A.z),0);shake(w,.6);w.event('crumbled',A.i);w.hook.changed?.();return true
}
export function hurtSledge(w,power,p){const S=w.s.sledge;if(!S)return;S.hp=(S.hp??70)-power;w.fx('chop',p,8);if(S.hp>0)return;w.p.pull=false;for(const [i,q] of S.logs.entries()){const b=spawnPlain(w,q,v(S.x+(i%3-1)*.3,(S.y??0)+.5+.2*floor(i/3),S.z),v(sin(S.yaw),0,cos(S.yaw)));b.grace=.4}if(S.stones){const P=pack(w.s);P.stone=(P.stone||0)+S.stones}for(let i=0;i<5;i++)spawn(w,'stick',v(S.x+(i-2)*.25,(S.y??0)+.5,S.z)).sleep=false;w.s.sledge=null;w.fx('split',p,16);w.event('sledge-broken',1)}
export function blowStones(w,p,size){for(const A of [...(w.s.altars||[]),...(w.s.circles||[])]){const d=hypot(A.x-p.x,A.z-p.z);if(d<2+1.6*size)hurtAltar(w,A,260*size*(1-d/(4+2*size)),p)}for(const o of [...(w.s.stonework||[])])if(hypot(o.x-p.x,o.z-p.z)<1.6+1.5*size)hurtStones(w,o,300*size,p);const S=w.s.sledge;if(S&&hypot(S.x-p.x,S.z-p.z)<1.4+1.3*size)hurtSledge(w,120*size,p)}
void cos;void max
