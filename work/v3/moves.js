import data from '../art/moves.bin'
import gaits from '../art/gaits.bin'
import {tasks} from './work'
import {clamp,smooth,lerp,max,min,floor} from './core'
import {travel} from './gait'
// Movement by a professional animator: Quaternius' Universal Animation
// Libraries (CC0). convert-moves.mjs measures them for our skeleton. One row
// holds the hip, three rotations (pelvis, chest, head), both arms as
// directions and both legs as ankle, foot rotation and knee direction.
// Walking, running and rolling of the traveller were recorded from real people: gaits.bin, made by
// convert-gaits.mjs (Carnegie Mellon motion capture library; 100STYLE by Ian Mason, CC BY 4.0).
const open=data=>{const buffer=data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),size=new DataView(buffer).getUint32(0,true),info=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size))),rows=new Int16Array(buffer,4+size+(4-(4+size)%4)%4);for(const c of Object.values(info.clips))c.rows=rows;return info}
const info=open(data),ROW=info.row,K=1/info.scale
export const clips={...open(gaits).clips,...info.clips}
const quats=[3,7,11,42,52],dirs=[15,18,21,24,27,30,33,36,46,56]
const fresh=()=>new Float64Array(ROW)
// u runs from 0 to 1 through the clip.
export function sample(name,u,out=fresh()){
 const c=clips[name],n=c.n,rows=c.rows,x=c.loop?(u-floor(u))*n:clamp(u)*(n-1),i=floor(x),f=x-i,a=(c.at+min(i,n-1)*ROW),b=c.at+(c.loop?(i+1)%n:min(i+1,n-1))*ROW
 for(let k=0;k<ROW;k++)out[k]=rows[a+k]*K
 if(f>0){const o=spare;for(let k=0;k<ROW;k++)o[k]=rows[b+k]*K;blend(out,o,f)}
 return out
}
const spare=fresh(),A=fresh(),B=fresh(),C=fresh()
export function blend(a,b,w){
 if(w<=0)return a
 for(const q of quats){const s=a[q]*b[q]+a[q+1]*b[q+1]+a[q+2]*b[q+2]+a[q+3]*b[q+3]<0?-1:1;let l=0;for(let k=q;k<q+4;k++){a[k]+=(b[k]*s-a[k])*w;l+=a[k]*a[k]}l=1/Math.sqrt(l||1);for(let k=q;k<q+4;k++)a[k]*=l}
 // Directions turn evenly, so a folded arm swings open instead of snapping.
 for(const q of dirs){const d=a[q]*b[q]+a[q+1]*b[q+1]+a[q+2]*b[q+2];let u=1-w,z=w;if(d<.95&&d>-.9995){const o=Math.acos(d),n=1/Math.sin(o);u=Math.sin((1-w)*o)*n;z=Math.sin(w*o)*n}let l=0;for(let k=q;k<q+3;k++){a[k]=a[k]*u+b[k]*z;l+=a[k]*a[k]}l=1/Math.sqrt(l||1);for(let k=q;k<q+3;k++)a[k]*=l}
 for(const q of [0,1,2,39,40,41,49,50,51])a[q]+=(b[q]-a[q])*w
 return a
}
// Metres covered by one full cycle (two steps) at a given speed. The walkers
// advance their stride by this, so a planted foot stays where it is.
export const cycle=s=>s<1.9?1.02+.32*max(.4,s):s<2.7?lerp(1.628,2.5,(s-1.9)/.8):s<5?lerp(2.5,3.7,(s-2.7)/2.3):min(4.4,3.7+(s-5)*.45)
// Fit a cycle to that length: feet swing less far, and the body bounces less.
function pace(name,step,length,out,calm=1){
 const c=clips[name],k=clamp(length/c.far,.3,1.25),y=(.35+.65*min(1,k*1.35))*calm,mid=name==='walk'||name==='formal'?.935:.9;sample(name,step+c.front,out)
 for(const q of [39,49]){out[q+2]*=k;out[q+1]=.11+(out[q+1]-.11)*y}
 out[1]=mid+(out[1]-mid)*y
 // A stroll is more upright than the clip.
 if(mid>.93)for(const q of [3,7]){const w=q===7?.42:.3,l=out[q+3]<0?-1:1;let n=0;for(let i=q;i<q+4;i++){out[i]=out[i]*l*(1-w)+(i===q+3?w:0);n+=out[i]*out[i]}n=1/Math.sqrt(n);for(let i=q;i<q+4;i++)out[i]*=n}
 return out
}
// A person standing about shifts, folds the arms, looks round.
const habits=[['idle','fold','idle','rail'],['idle','idle','talk','idle'],['idle','fold','idle','idle']]
function standing(a,time,out){
 const h=habits[(a.seed||0)%3],n=h.length,len=11+(a.seed||0)%5,x=time/len+(a.seed||0)*.37,i=floor(x),u=x-i,at=k=>h[((i+k)%n+n)%n],go=(name,o)=>sample(name,time/clips[name].t+(a.seed||0)*.21,o)
 go(a.role==='wayfarer'||a.hold||a.still?'idle':at(0),out);if(!(a.role==='wayfarer')&&u>.94)blend(out,go(at(1),C),smooth(.94,1,u))
 return out
}
// Left becomes right.
function mirror(m){
 m[0]=-m[0];for(const q of [3,7,11,42,52]){m[q+1]=-m[q+1];m[q+2]=-m[q+2]}
 for(const d of dirs)m[d]=-m[d];m[39]=-m[39];m[49]=-m[49]
 for(let k=0;k<12;k++){const t=m[15+k];m[15+k]=m[27+k];m[27+k]=t}
 for(let k=0;k<10;k++){const t=m[39+k];m[39+k]=m[49+k];m[49+k]=t}
 return m
}
const still=new Set(['idle','walk','haul','service','read','crate','bear','plank','warm','toast','mourn','weave','swing','hold'])
// How a body should move now. low and up say how much of the legs and of the
// chest, head and arms come from the clip; hands that hold something are
// placed by the pose itself.
// Sword cuts: the moment in the clip at which the blade passes the front.
const cuts=[['swing',.285,.66],['cutB',.47,1],['cutA',.53,1]]
export const cutOf=a=>cuts[floor((a.start||0)*7+(a.seed||0))%3]
// The traveller's own sword cuts on foot: clip, start, moment of contact, end.
const own={slash:['swing',.2,.285,.4],back:['cutA',.32,.53,.8],over:['cutC',.285,.33,.42]}
export const ownCut=a=>a.role==='wayfarer'&&a.action==='swing'&&a.wield===0&&!a.mounted&&!a.air&&!a.swim&&!(a.guard>.01)&&!((a.drawn??1)<.95)?own[a.move||'slash']:null
// Spells are thrown from the shoulder: wind up, push out, come back.
export const ownCast=a=>a.role==='wayfarer'&&a.action==='weave'&&a.wield>1&&!a.mounted&&!a.air&&!a.swim&&!(a.guard>.01)
const legs=new Set([39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58])
// Children take short, quick steps.
const stepOf=(a,speed)=>a.stepLength?a.stepLength/(a.size||1):cycle(speed)
export const strideOf=(a,speed)=>cycle(speed/(a.size||1))*(a.size||1)
export function bodyFor(a,time,speed,peak=.49,flinch=0,high=false){
 const o=choose(a,time,speed/(a.size||1),peak);if(o&&o.up&&flinch>.02&&!(a.roll>0))blend(o.m,sample(high?'hitHead':'hitChest',.42,B),clamp(flinch)*.75)
 return o
}
function choose(a,time,speed,peak){
 if(a.mounted||a.broom||a.climb||a.fall||a.act==='kneel'&&a.id==='pale')return null
 const action=a.action||'idle',g=clamp(a.gait||0)
 if(action.startsWith('clip:')){const c=clips[action.slice(5)];return {m:sample(action.slice(5),c.loop?time/c.t:(time/c.t)%1,A),low:1,up:1}}
 if(a.swim){const s=smooth(.3,1.4,speed);sample('tread',time/clips.tread.t,A);blend(A,sample('swim',time/clips.swim.t,B),s);return {m:A,low:1,up:1}}
 if(a.roll>0)return {m:a.role==='wayfarer'?sample('tumble',a.roll,A):sample('roll',.04+a.roll*.62,A),low:1,up:1}
 if(action==='kneel'||action==='pray')return {m:sample('kneel',.3+.4*(.5-.5*Math.cos(time*.9+(a.seed||0))),A),low:1,up:1}
 if(tasks[action]?.clip){const c=tasks[action].clip;return {m:sample(c,time/clips[c].t*(1+.05*Math.sin(a.seed||0))+(a.seed||0)*.37,A),low:1,up:1}}
 if(action==='open'){const u=(time*.22+(a.seed||0)*.3)%1;return {m:sample('open',.5-.5*Math.cos(u*Math.PI*2),A),low:1,up:1}}
 if(action==='practise'){const u=(time*.36+(a.seed||0)*.31)%1;if(u<.12)sample('castIn',u/.12,A);else if(u<.47)sample('cast',time/clips.cast.t,A);else sample('shoot',(u-.47)/.2,A);if(u>.8)blend(A,sample('castIn',0,B),smooth(.8,1,u));return {m:A,low:1,up:1}}
 if(action==='strike'&&a.role!=='wolf'&&!a.quadruped){
  const [name,hit,end]=cutOf(a),f=clamp((time-(a.start||0))/(a.duration||1)),back=max(0,hit-.09)
  // A long, readable wind-up, a fast cut, then back into the stance.
  const u=f<peak-.09?back*smooth(0,peak-.12,f):f<peak+.1?lerp(back,hit+.1,(f-peak+.09)/.19):lerp(hit+.1,end,(f-peak-.1)/(.9-peak))
  sample('guard',time/clips.guard.t,A);blend(A,sample(name,u,B),smooth(0,.12,f)*(1-smooth(.76,1,f)))
  return {m:A,low:1,up:1,cut:1}
 }
 if(ownCast(a)){
  const f=clamp((time-(a.start||0))/(a.duration||1)),run=smooth(.5,2.5,speed)
  travel({...a,speed},time,A);for(let k=0;k<ROW;k++)C[k]=A[k]
  for(let k=0;k<ROW;k++)C[k]=A[k]
  if(f<.4)sample('castIn',smooth(0,.4,f),B);else sample('shoot',(f-.4)/.45,B)
  mirror(B)
  blend(A,B,smooth(0,.14,f)*(1-smooth(.72,1,f)))
  if(run>0){for(const k of legs)A[k]+=(C[k]-A[k])*run;for(let k=0;k<3;k++)A[k]+=(C[k]-A[k])*run}
  return {m:A,low:1,up:1,cast:1}
 }
 const mine=ownCut(a)
 if(mine){
  const [name,from,hit,end]=mine,f=clamp((time-(a.start||0))/(a.duration||1)),run=smooth(.5,2.5,speed)
  // Blood runs quicker than in the clip, but the blade still waits a moment at the top.
  const u=f<.36?lerp(from-.02,from+(hit-from)*.3,smooth(0,.36,f)):f<.6?lerp(from+(hit-from)*.3,hit+(end-hit)*.35,(f-.36)/.24):lerp(hit+(end-hit)*.35,end,smooth(.6,1,f))
  sample('guard',time/clips.guard.t,A);if(run>0){const L=stepOf(a,speed);pace(speed>2.2?'jog':'walk',a.stride||0,L,C);blend(A,C,run)}
  const w=smooth(0,.16,f)*(1-smooth(.78,1,f));for(let k=0;k<ROW;k++)C[k]=A[k];blend(A,sample(name,u,B),w)
  // On the run the legs keep running.
  if(run>0){for(const k of legs)A[k]+=(C[k]-A[k])*run;for(let k=0;k<3;k++)A[k]+=(C[k]-A[k])*run}
  return {m:A,low:1,up:1,cut:1,w}
 }
 const job=tasks[action];if(!still.has(action)&&!job?.walk)return null
 // The traveller goes as gait.js says; everybody else as before.
 const mine2=a.role==='wayfarer';if(mine2)travel({...a,speed},time,A);else standing(a,time,A)
 if(a.alarm!=null&&time>=a.alarm&&time-a.alarm<2.4)blend(A,sample('guard',time/clips.guard.t+(a.seed||0)*.3,B),(1-smooth(1.6,2.4,time-a.alarm))*(1-g)*.8)
 if((a.talking||0)>.01)blend(A,sample((a.seed||0)%3===1?'yes':'talk',time/clips.talk.t+(a.seed||0)*.3,B),a.talking*(1-g))
 if(g>.01&&!mine2){
  const L=stepOf(a,speed),robe=a.robe?.82:1,step=a.stride||0,j=smooth(1.75,2.7,speed),s=smooth(4.9,6.1,speed)
  pace(a.robe?'formal':'walk',step,L,B);if(j>0)blend(B,pace('jog',step,L,C,robe),j);if(s>0)blend(B,pace('sprint',step,L,C,robe),s)
  blend(A,B,smooth(0,1,g))
 }
 // Up: the push of the take-off. Down: arms out, looking for the ground.
 // Creeping up on something.
 if(a.sneak>.01){const c=clips.sneak;sample('crouch',time/clips.crouch.t,B);if(g>.01)blend(B,sample('sneak',(a.stride||0)+(c.front||0),C),smooth(0,1,g));blend(A,B,clamp(a.sneak)*.9)}
 if(a.air){const up=clamp((a.vy||0)/4.6,-1,1);sample('jump',time/clips.jump.t,B);if(up>0)blend(B,sample('leap',lerp(.92,.6,up),C),smooth(0,.5,up));blend(A,B,.88)}
 if(a.landed>.02&&!a.air)blend(A,sample('land',.12+.3*(1-a.landed),B),.7*clamp(a.landed)*(1-.6*g))
 if(a.slide>.01)blend(A,sample('slide',time/clips.slide.t,B),clamp(a.slide))
 const tool=action==='swing'||action==='weave'||job?.walk
 return {m:A,low:1,up:tool?0:1,armed:a.alarm!=null&&time>=a.alarm&&time-a.alarm<1.7&&['guard','soldier','bandit'].includes(a.role)&&!a.disarmed}
}
