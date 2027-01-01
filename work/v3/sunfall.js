import {v,sin,cos,abs,min,max,hypot,clamp,lerp,smooth,PI,TAU,Quaternion} from './core'
import {costOf} from './equipment'
import {explode,cloud} from './blast'
import {ignite,blaze} from './flames'
import {torch} from './destroy'
import {shake} from './combat'
import {aimFor} from './above'
import {dustView} from './dust'
import {erupt} from './erupt'
// Sunfall: a small sun is grown overhead and thrown. Everything after it lands is a
// clock that starts at the moment of impact (seconds):
//   0      white light, while the pressure wave runs out (shock.js)
//   .3     clumps of flame are torn out of the ground, a wall of fire stands up
//   .35    dust fills the air, runs over the country and over whoever watches (dust.js)
//   1      stones begin to rain down
//   2 on   the dust thins, and the cloud stands there: glowing, then black
// White light and thick air are made in the last pass of the picture (render.js sunGLSL),
// the rest are clouds and flames. All of it is a formula of the age: nothing is stepped.
//   w.suns=[{x,y,z,born,S,seed,owner,done}]
const R=Math.random,span=(a,b)=>a+(b-a)*R(),h=n=>{const x=sin(n*127.1)*43758.5453;return x-Math.floor(x)}
const LIFE=18
export const FULL=2.3
export const sunSize=c=>lerp(.22,.86,c)
// Over the head. In first person far enough forward to be seen at the upper edge.
export function sunPlace(w){const p=w.p,S=sunSize(w.cast?.charge||0);return p.view||p.broom?v(p.x+sin(p.yaw)*.12,p.y+2.35+S*1.05,p.z+cos(p.yaw)*.12):v(p.eye.x+sin(p.yaw)*4.4,p.eye.y+1.25+S*.8,p.eye.z+cos(p.yaw)*4.4)}
export function throwSun(w,charge){
 aimFor(w);const p=w.p,from=sunPlace(w),f=w.forward;let goal=null
 for(let d=9;d<74;d+=.6){const q=p.eye.clone().addScaledVector(f,d);if(q.y<w.land.floor(q.x,q.z)+.1||d>14&&w.space.around(q.x,q.z,.1).some(o=>!o.body&&w.space.contact(q.x,q.z,q.y-.1,.2,.1,o))){goal=q;break}}
 if(!goal){goal=p.eye.clone().addScaledVector(f,60);goal.y=w.land.floor(goal.x,goal.z)}
 const d=goal.clone().sub(from),T=clamp(d.length()/21,.55,2.7),vel=d.multiplyScalar(1/T);vel.y+=4.25*T;p.mana=max(0,p.mana-costOf(w.s,18))
 w.bolts.push({p:from,vel,age:0,owner:'player',heavy:true,sun:true,charge,seed:R()*9});p.swing={born:w.s.time-.3,length:.7,tool:18,hit:true};w.fx('lob',p.eye,0);w.fx('gale',p.eye,0);shake(w,.25+.3*charge);w.event('sunthrown',charge)
}
export function trailSun(w,b,dt){
 if(w.silent)return;const t=w.s.time,S=sunSize(b.charge||0),back=b.vel.clone().multiplyScalar(.1)
 for(let i=0;i<3;i++)cloud(w,{p:b.p.clone().addScaledVector(b.vel,-dt*i/3).add(v(span(-.6,.6)*S,span(-.2,.9)*S,span(-.6,.6)*S)),v:back.clone().add(v(span(-.6,.6),span(.4,1.8),span(-.6,.6))),born:t,life:span(.3,.65),r0:S*.7,r1:S*.2,heat:1.35,cool:1.6,rise:1,drag:2,kind:5,hold:.2,alpha:.85})
 if(w.number%2)cloud(w,{p:b.p.clone().add(v(span(-1,1)*S,span(0,1.5)*S,span(-1,1)*S)),v:v(span(-1,1),span(.5,2),span(-1,1)),born:t,life:.5,r0:.09,r1:.05,kind:9,tint:0,alpha:1.4})
}
export function sunfall(w,p,charge=1,owner='player'){
 const S=lerp(.72,1.25,charge),g=w.land.floor(p.x,p.z),c=v(p.x,max(p.y,g+.4),p.z),q={x:c.x,y:g,z:c.z,born:w.s.time,S,seed:R()*90,owner,done:0};(w.suns??=[]).push(q);if(w.suns.length>2)w.suns.shift()
 explode(w,c,2.2*S,owner,null,true);erupt(w,c.x,g,c.z,S,owner,.3)
 // Trees that stand close are thrown over, houses close by catch fire.
 let n=0;for(const o of w.space.around(c.x,c.z,7*S))if(o.rad&&!o.stone&&!o.felled&&!o.body&&n<7&&o.cut!==undefined&&w.wilds.trees.get(o.id)===o){const d=v(o.x-c.x,0,o.z-c.z);if(d.length()>7*S)continue;n++;d.y=0;w.timber.fall(o,w.p,d.lengthSq()>.01?d.normalize():v(0,0,1),v(o.x,o.y+1,o.z))}
 for(const o of w.town.objects)if(!o.fallen&&o.mid&&hypot(o.mid.x-c.x,o.mid.z-c.z)<(o.radius||4)+7*S){const at=v(o.mid.x,o.mid.y+1.6,o.mid.z);torch(w,o,at,owner);torch(w,o,at,owner)}
 w.fx('boom',c,0);w.fx('rumble',c,0);w.fx('thunder',c,0);const far=hypot(w.p.x-c.x,w.p.z-c.z);shake(w,clamp(1.15-far/110));w.jolt=max(w.jolt||0,clamp(1.2-far/80));w.glare=max(w.glare||0,.22);w.hook.vibrate?.(140);w.event('sunfall',[c.x,c.z]);return q
}
export function stepSuns(w){
 const t=w.s.time;if(!w.suns?.length)return;w.suns=w.suns.filter(q=>t-q.born<LIFE)
 for(const q of w.suns){
  const a=t-q.born,S=q.S,once=(bit,when)=>a>=when&&!(q.done&bit)&&(q.done|=bit)
  // The ground catches fire from the middle outwards.
  if(a<2.4&&w.number%3===0)for(let i=0;i<4;i++){const e=R()*TAU,l=(1+6*min(1,a/1.7))*S*Math.sqrt(R());ignite(w,q.x+sin(e)*l,q.z+cos(e)*l,q.owner)}
  if(once(1,.16)&&!w.silent){
   for(let i=0;i<(w.heavy?14:26);i++){const e=R()*TAU,l=span(.5,5.5)*S,x=q.x+sin(e)*l,z=q.z+cos(e)*l;cloud(w,{p:v(x,w.land.floor(x,z)+.3,z),v:v(sin(e)*span(1,4),span(7,17),cos(e)*span(1,4)).multiplyScalar(S),born:t+R()*.35,life:span(.6,1.25),r0:.5*S,r1:span(1,2)*S,heat:span(1.2,1.7),cool:1.1,rise:1,drag:2.4,kind:5,hold:.3,alpha:.95})}
  }
  if(once(4,1.1)){w.fx('rumble',v(q.x,q.y,q.z),0);if(hypot(w.p.x-q.x,w.p.z-q.z)<60)shake(w,.3)}
  if(!w.silent&&a>2&&a<15&&w.number%22===0){const e=R()*TAU,l=span(2,7)*S;cloud(w,{p:v(q.x+sin(e)*l,q.y+1.6,q.z+cos(e)*l),v:v(.7,1.6,.3),born:t,life:span(3.5,6),r0:.5,r1:span(1.4,2.4),heat:.25,cool:.6,rise:.9,drag:.6,hold:.2,alpha:.75})}
 }
}
// ------------------------------------------------------------- the picture
export function drawSun(r,p,S,t,charge){
 r.puff(p.x,p.y,p.z,S*3.4,0,3,0,0,.2+.1*charge,9);r.puff(p.x,p.y,p.z,S/.62*(1+.012*sin(t*9)),0,0,t*.42,0,1,6)
}
export function drawSuns(w,r){
 const t=w.s.time,c=w.cast
 if(c?.tool===18){const S=sunSize(c.charge)*smooth(0,.35,t-c.born),q=sunPlace(w);drawSun(r,q,max(.02,S),t,c.charge)
  // Light is drawn in from all around while it grows.
  for(let i=0;i<(c.full?6:15);i++){const u=(t*(.8+.4*h(i))+h(i*7.7))%1,k=Math.floor(t*(.8+.4*h(i))+h(i*7.7)),a=h(i*3.3+k)*TAU,e=h(i*9.1+k)*2-1,m=Math.sqrt(1-e*e),d=v(cos(a)*m,e,sin(a)*m),f=(1-u)**1.5;r.ribbon([f,max(0,f-.09)].map((s,j)=>({x:q.x+d.x*(S+s*2),y:q.y+d.y*(S+s*2),z:q.z+d.z*(S+s*2),w:.013,a:(j?.9:.1)*smooth(0,.2,u)})),4)}}
 for(const q of w.suns||[]){
  const a=t-q.born,S=q.S;if(a<.12)continue
  // A wall of fire on the burnt ground.
  const stand=smooth(.3,1.5,a)*(1-smooth(11.5,15.5,a))*(1-.7*(w.air?.rain||0)),N=w.heavy?30:54
  if(stand>.02)for(let i=0;i<N;i++){const e=i*2.39996+q.seed,l=(1.4+8*Math.sqrt((i+.5)/N))*S,x=q.x+sin(e)*l,z=q.z+cos(e)*l,y=w.land.floor(x,z);if(abs(y-q.y)>3.5||w.land.wet?.(x,z,.1))continue;const k=stand*smooth(.25+.12*l/S,.9+.16*l/S,a);blaze(r,v(x,y-.08,z),(1.5+.8*h(i+q.seed))*S,(1.7+1.9*h(i*3.1+q.seed))*k*S+.02,i*.7+q.seed,false)}
  if(a<2.2)r.puff(q.x,q.y+2*S,q.z,(5+5*a)*S,0,a<.5?0:3,0,0,.6*(1-a/2.2)**1.5,9)
  if(stand>.05)r.puff(q.x,q.y+1.4,q.z,10*S,0,3,0,0,.2*stand,9)
  if(a<.3)continue
  // The great cloud: a ring that rolls over itself, a dome on it, a stem that feeds it.
  const wear=smooth(11.5,17.6,a),H=(2.8+7*(1-Math.exp(-(a-.3)/2.6))+.15*a)*S,W=(2+3.3*(1-Math.exp(-a/2.1))+.1*a)*S,T=W*.56,low=w.heavy?9:13,wind=y=>.05*a*a*.35*y/H,lean=[.9,.36],come=smooth(.3,.7,a)
  const put=(x,y,z,R0,heat,i)=>{const o=wind(y);r.puff(q.x+x+lean[0]*o,q.y+y,q.z+z+lean[1]*o,R0*come,i*1.7+.05*a*(i%2?1:-1),(i*5+3)%8,heat,wear,1-smooth(.86,1,a/LIFE),0)}
  const cool=max(-.2,1.9-.44*a)
  for(let j=0;j<3;j++)for(let i=0;i<low;i++){const e=(i+j*.37)/low*TAU+q.seed,f=j/3*TAU-1.5*Math.log(1+a)+i*.35,k=W*.6+T*.62*cos(f),b=.86+.3*h(i*3+j+q.seed);put(sin(e)*k,H+T*.62*sin(f),cos(e)*k,T*.74*b,cool+.46*max(0,-sin(f))*(1-.045*a)+(h(i+j*9+q.seed)>.8?.3*(1-.05*a):0),i+j*11)}
  for(let i=0;i<7;i++){const e=i/6*TAU,k=i<6?W*.42:0;put(sin(e)*k,H+T*(i<6?.66:.86),cos(e)*k,T*.86,cool-.12,i+41)}
  const M=w.heavy?11:17;for(let i=0;i<M;i++){const u=(i+.5)/M,k=lerp(2.7,1.65,smooth(0,.4,u))+1*smooth(.66,1,u),e=i*2.4-a*.7;put(sin(e)*.55*S,u*H*.95,cos(e)*.55*S,k*S*(.94+.2*h(i*7)),cool*.85+.55*(1-u)*(1-u)*stand,i+60)}
  const F=1-smooth(3.2,6,a);if(F>.02)for(let i=0;i<low;i++){const e=(i+.5)/low*TAU,k=(2.4+3.6*(1-Math.exp(-a/1.3)))*S,x=sin(e)*k,z=cos(e)*k;r.puff(q.x+x,q.y+.9*S,q.z+z,1.6*S*come,i*2.1,(i*3)%8,max(0,.9-.36*a),1-F,F,0)}
 }
}
export function sunLight(w,put){
 if(w.cast?.tool===18)put(sunPlace(w),.8+2.6*w.cast.charge)
 for(const b of w.bolts)if(b.sun)put(b.p,3)
 for(const q of w.suns||[]){const a=w.s.time-q.born;put(v(q.x,q.y+2.5,q.z),34*q.S*Math.exp(-1.7*a)+4.5*smooth(.4,1.5,a)*(1-smooth(11,15.5,a)))}
}
// What the last pass needs: the dust, the white light, and some warmth.
const still=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null
export function sunView(w,r){
 const e=r.cam.position,dust=dustView(w,r),q=w.suns?.[w.suns.length-1],a=q?w.s.time-q.born:99;if(!dust&&a>2)return null
 const near=q?1-smooth(90,190,hypot(q.x-e.x,q.y-e.y,q.z-e.z)):0
 return {dust,k:[dust?.k||0,dust?.torn||0,(still?.matches?.25:.86)*smooth(0,.06,a)*(1-smooth(.16,.6,a))*near,a<1.7?smooth(.1,.5,a)*(1-smooth(.9,1.7,a))*.4*near:0]}
}
void PI
