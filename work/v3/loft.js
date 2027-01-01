import {v,at,sub,mix,sin,cos,min,max,abs,hypot,clamp,smooth,dist,UP,X,PI,TAU} from './core'
import {GRASP,costOf,learned} from './equipment'
import {lookAtThings} from './grasp'
import {kindOfLog,suggest,joinIn,split} from './works'
import {prop} from './props'
import {shake} from './combat'
// Building with Grasp. Attack on a log lifts it into the air; keep the button
// down and more of them rise, up to six, and circle overhead. Looking at a spot
// shows the same white dashes as a log in the hands (works.js finds it, further
// away): attack, and the next log flies there. Holding on fills one place after
// another. Use lays them all down in a pile.
//   w.loft={l:[bodies],next,at,mode:'gather'|'build'|null}   w.flying={q,part,b,...}   w.piling
const cross=(a,b)=>v().crossVectors(a,b)
export const CROWD=6,FAR=13
export const loftOf=w=>w.loft?.l.length?w.loft:null
const ready=w=>w.p.tool===GRASP&&learned(w.s,GRASP)&&!w.s.zone&&!w.hold&&!w.timber.held&&!w.p.swim&&w.p.hp>0
const free=(w,b)=>!b.tree&&!b.hinge&&!b.limbs?.length&&b.len<=2.34&&b!==w.flying?.b&&!w.loft?.l.includes(b)
// The log one looks at, near or far.
export function logAhead(w,far=FAR){
 const e=w.p.eye,d=w.forward;let best=null
 for(const b of w.timber.bodies){if(b===w.timber.held||b===w.flying?.b||w.loft?.l.includes(b)||b.tree)continue;for(const k of [-.35,0,.35]){const c=b.c.clone().addScaledVector(b.axis,k*b.len),o=sub(c,e),t=o.dot(d);if(t<.4||t>far)continue;const g=o.addScaledVector(d,-t).length(),r=b.rad+.12+.022*t;if(g<r&&(!best||t<best.t)){best={b,t,c}}}}
 return best&&w.space.line(e,best.c.clone().add(v(0,best.b.rad,0)),.01,best.b,true)?best:null
}
function lift(w,b,quiet){
 const L=w.loft??={l:[],next:null};L.l.push(b);b.sleep=false;b.still=0;b.owner='player';b.liftedAt=w.s.time;w.fx('spell',b.c,3);w.hook.vibrate?.(14);w.event('loft',L.l.length);if(!quiet)w.p.mana=max(0,w.p.mana-costOf(w.s,GRASP)*.4);if(w.piling)w.piling=w.piling.filter(q=>q.b!==b)
}
// Attack with Grasp. True when it was meant for logs.
export function loftPress(w){
 if(!ready(w))return false;const L=loftOf(w)
 if(L){L.at=w.s.time;if(w.flying)return true;if(w.ghost){L.mode='build';launch(w);return true}const q=logAhead(w);if(q&&L.l.length<CROWD&&free(w,q.b)){L.mode='gather';lift(w,q.b);return true}w.say(L.l.length>=CROWD?'Six logs are all you can hold.':'Look at a place to build, or at another log.',1.6);return true}
 const q=logAhead(w);if(!q)return false;const near=lookAtThings(w,FAR);if(near&&near.len<q.t)return false
 if(!free(w,q.b)){w.say('Too heavy. Cut it into short logs first.',1.6);return true}
 if(w.p.mana<costOf(w.s,GRASP)){w.say('Focus is recovering.');return true}
 lift(w,q.b);w.loft.mode='gather';w.loft.at=w.s.time;w.p.stroll=false;if(w.p.view===2)w.p.view=1;return true
}
function launch(w){
 const L=w.loft,q=w.ghost,b=L.next;if(!q||!b||w.p.mana<2)return;const part=q.part;if(q.two){w.fx('split',b.c,14);split(b)}
 const to=part?mix(v(...part.a),v(...part.b),.5):q.c.clone(),ax=part&&part.k!=='door'?sub(v(...part.b),v(...part.a)).normalize():UP.clone();if(ax.dot(b.axis)<0&&part?.k!=='post')ax.negate()
 L.l=L.l.filter(o=>o!==b);L.next=null;w.ghost=null;w.p.mana-=2;w.flying={q,part,b,two:q.two,to,ax,from:b.c.clone(),axis:b.axis.clone(),born:w.s.time,T:clamp(.45+b.c.distanceTo(to)*.055,.5,1.05)};w.fx('swish',b.c,0)
}
function fly(w){
 const F=w.flying;if(!F)return;const b=F.b;if(!w.timber.bodies.includes(b)){w.flying=null;return}
 const u=clamp((w.s.time-F.born)/F.T),k=u*u*(3-2*u);b.sleep=false;b.still=0;b.c.copy(F.from).lerp(F.to,k);b.c.y+=(F.part?.k==='post'?.9:.5)*sin(PI*k);b.axis.copy(F.axis).lerp(F.ax,smooth(.05,.75,u));if(b.axis.lengthSq()<.02)b.axis.copy(X);b.axis.normalize();b.vel.set(0,0,0);b.omega.set(0,0,0)
 if(u<1)return
 w.flying=null;const half=joinIn(w,F,b);w.event('flown',F.part?.k||'other');if(half){half.c.copy(F.to).add(v(0,.5,0));(w.loft??={l:[],next:null}).l.push(half);half.liftedAt=w.s.time}
}
export function setDown(w,careful=true){
 const L=loftOf(w);if(!L)return false;const n=L.l.length,p=w.p,F=v(sin(p.yaw),0,cos(p.yaw)),R=v(-cos(p.yaw),0,sin(p.yaw))
 if(careful)w.piling=(w.piling||[]).concat(L.l.map((b,i)=>{const row=i<3?0:1,k=(row?i-3:i)-(min(n-row*3,3)-1)/2,c=v(p.x,p.y,p.z).addScaledVector(F,2.5).addScaledVector(R,k*.42);return {b,to:v(c.x,w.land.floor(c.x,c.z)+.3+row*.36,c.z),ax:F.clone(),till:w.s.time+1.9+row*.3}}));L.l=[];L.next=null;w.fx('soft',p.eye,0);w.event('setdown',n);return true
}
// A gentle spring towards a place in the air. The log stays a body: it bumps into things.
function float(b,to,ax,dt,quick=5){
 b.sleep=false;b.still=0;const d=sub(to,b.c),k=min(1,dt*7),l=d.length(),sp=min(8,l*quick);d.multiplyScalar(l>1e-4?sp/l:0);b.vel.lerp(d,k);b.vel.y+=9.81*dt
 const a=ax.dot(b.axis)<0?ax.clone().negate():ax,o=cross(b.axis,a).multiplyScalar(5);b.omega.lerp(o,k)
}
export function stepLoft(w,dt,input={}){
 fly(w)
 if(w.piling){w.piling=w.piling.filter(q=>w.timber.bodies.includes(q.b)&&w.timber.held!==q.b&&w.s.time<q.till&&hypot(q.b.c.x-q.to.x,q.b.c.y-q.to.y,q.b.c.z-q.to.z)>.05);for(const q of w.piling)float(q.b,q.to,q.ax,dt,3.2);if(!w.piling.length)w.piling=null}
 if(w.number%6===0)w.loftAim=ready(w)&&!loftOf(w)?logAhead(w):null
 const L=loftOf(w);if(!L){if(w.loft)w.loft.next=null;return}
 if(!ready(w)){setDown(w,w.p.hp>0);return}
 const p=w.p,t=w.s.time;L.l=L.l.filter(b=>w.timber.bodies.includes(b)&&b.c.distanceTo(p.eye)<30);const n=L.l.length;if(!n)return
 p.mana-=(7.34+.5*n)*dt;if(p.mana<=0){p.mana=0;setDown(w,false);return w.say('Your focus slips.',1.2)}
 // A half that is left over goes first.
 if(!L.next||!L.l.includes(L.next))L.next=L.l.find(b=>kindOfLog(b)!=='full')||L.l[0]
 if(!input.cast)L.mode=null
 else if(L.mode&&t-L.at>.42&&!w.flying){L.at=t
  if(L.mode==='gather'){const c=L.l[n-1].c,q=n<CROWD&&w.timber.bodies.filter(b=>free(w,b)&&b!==w.timber.held&&kindOfLog(b)===kindOfLog(L.l[0])&&dist(b.c,p)<9&&!w.piling?.some(q=>q.b===b)).sort((a,b)=>dist(a.c,c)-dist(b.c,c))[0];if(q&&p.mana>8)lift(w,q)}
  else if(w.ghost)launch(w)}
 const F=v(sin(p.yaw),0,cos(p.yaw)),R=v(-cos(p.yaw),0,sin(p.yaw)),ring=L.l.filter(b=>b!==L.next)
 // The next one waits ahead on the right, across the view; the others circle.
 if(L.next){const c=p.eye.clone().addScaledVector(F,2.5).addScaledVector(R,1.25).add(v(0,.35+.06*sin(t*1.9),0));c.y=max(c.y,w.land.floor(c.x,c.z)+.5);float(L.next,c,F.clone().multiplyScalar(.75).addScaledVector(R,.66).normalize(),dt,p.vx||p.vz?7:5)}
 ring.forEach((b,i)=>{const a=t*.55+i*TAU/ring.length,q=2.15,c=v(p.x+sin(a)*q,p.y+2.75+.12*sin(t*1.6+i*2),p.z+cos(a)*q);c.y=max(c.y,w.land.floor(c.x,c.z)+.6);float(b,c,v(cos(a),.1*sin(t+i),-sin(a)).normalize(),dt,4.5)})
 if(w.number%3===0)w.ghost=w.flying?null:suggest(w)
}
export const loftLabel=w=>{const L=w.loft,n=L.l.length,g=w.ghost;return [g?g.name+(g.two?' · Splits the log':'')+' · Attack to build':n+(n>1?' logs':' log')+' in the air'+(n<CROWD?' · Attack lifts more':''),'Set down']}
export function drawLoft(w,r){
 const t=w.s.time,l=[...(w.loft?.l||[]),...(w.flying?[w.flying.b]:[]),...(w.piling||[]).map(q=>q.b)]
 for(const b of l)for(let i=0;i<9;i++){const a=i*2.399+t*2.2,y=((i*.382+t*.13)%1-.5)*b.len*.92,s=(b.R||b.rad)+.07+.02*sin(t*3+i),x=abs(b.axis.y)>.9?X.clone():cross(b.axis,UP).normalize(),z=cross(b.axis,x),q=b.c.clone().addScaledVector(b.axis,y).addScaledVector(x,cos(a)*s).addScaledVector(z,sin(a)*s);r.draw(prop('air'),at(q,0,0,0,.007+.007*sin(t*5+i)**2),q,.05,0,false)}
 const q=w.loftAim;if(q&&!w.loft?.l.length&&w.p.tool===GRASP)for(let i=0;i<10;i++){const a=i*TAU/10+t*.7,b=q.b,x=cross(b.axis,UP).normalize(),c=b.c.clone().addScaledVector(b.axis,sin(a)*b.len*.5).addScaledVector(x,cos(a)*(b.rad+.12)).add(v(0,.05,0));r.draw(prop('air'),at(c,0,0,0,.008),c,.05,0,false)}
}
void shake
