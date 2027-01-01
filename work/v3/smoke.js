import {sin,cos,abs,min,max,hypot,clamp,smooth,TAU} from './core'
import {rooms} from './rooms'
// Smoke and embers with a physics of their own. Hot smoke is light: it shoots up out of the flame,
// draws in air, grows and cools, is slowed by the air and taken along by the wind, which blows
// harder higher up, and rolls in eddies on its way. Under a ceiling it cannot rise: it flattens,
// creeps along it to the walls and hangs there until it has thinned. Embers ride in the same hot
// column, dart about, glow white, orange and red and go out; what falls lies on the ground a moment.
// Every flame that is drawn (blaze() in flames.js) tells where it stands, how large it is and how
// much of its smoke is seen: a hearth has a chimney.
//   w.hearths=[{x,y,z,wide,high,vent}]     w.reek, w.embers: what is in the air
const R=Math.random,span=(a,b)=>a+(b-a)*R(),SMOKES=130,EMBERS=150
const eddy=(q,t,k,s,out)=>{const x=q.x*k,y=q.y*k,z=q.z*k;out.x=s*(sin(y*1.7+t*1.1+z*.6)+.6*sin(z*2.9-t*1.7+y));out.y=s*.5*(sin(x*1.9-t*.9)+.6*sin(z*2.3+t*1.3));out.z=s*(cos(y*1.6-t*1.2+x*.7)+.6*cos(x*2.7+t*1.6-y))},E={x:0,y:0,z:0}
const over=(w,q)=>{for(const o of w.town?.rooms||[]){if(o.fallen||abs(q.x-o.mid.x)>o.hx||abs(q.z-o.mid.z)>o.hz)continue;const y=o.floor+(rooms[o.type]?.H||3);if(q.y<y+.3)return {o,y}}return null}
export function stepSmoke(w,dt){
 if(w.silent||w.p.away)return
 const t=w.s.time,l=w.reek??=[],g=w.embers??=[],src=w.hearths||[],rain=w.air?.rain||0,gust=1+1.6*(w.air?.storm||0),W=[.85*gust,.38*gust]
 let sum=0,hot=0;for(const f of src){sum+=f.power=f.vent*(.35+f.wide)*(1.1+.5*f.high);hot+=f.spit=(.3+.7*min(1,f.vent*2))*f.wide*(1.5+f.high)}
 const pick=(key,all)=>{let u=R()*all;for(const f of src)if((u-=f[key])<=0)return f;return src[src.length-1]}
 // Many fires share what may be in the air: fewer clouds then, and larger ones.
 if(sum>0){const want=sum*2.1,rate=min(24,want),big=min(1.7,(want/rate)**.3);w.reekDue=min(3,(w.reekDue||0)+rate*dt);while(w.reekDue>=1){w.reekDue--;if(l.length>=SMOKES)break;const f=pick('power',sum),a=R()*TAU,e=f.wide*.3*R();l.push({x:f.x+sin(a)*e,y:f.y+f.high*span(.6,.95),z:f.z+cos(a)*e,vx:span(-.3,.3),vy:span(1,1.8)+.35*f.high,vz:span(-.3,.3),T:1,r:(.16+.2*f.wide)*big*span(.85,1.2),r0:0,born:t,life:span(4.6,7.4)*(.75+.2*min(2,f.wide)),slow:.62/(.55+.45*f.wide),rot:R()*TAU,spin:span(-.35,.35),tile:R()*8|0,dark:min(1,.35+.4*f.wide),dense:min(1,.42+.3*f.wide)*min(1,.35+f.vent)});l[l.length-1].r0=l[l.length-1].r}}
 if(hot>0){w.emberDue=min(6,(w.emberDue||0)+min(64,hot*4.2)*(1-.8*rain)*dt);while(w.emberDue>=1){w.emberDue--;if(g.length>=EMBERS)break;const f=pick('spit',hot),a=R()*TAU,e=f.wide*.35*R(),k=R()<.12?1.9:1;g.push({x:f.x+sin(a)*e,y:f.y+f.high*span(.15,.8),z:f.z+cos(a)*e,vx:sin(a)*span(.1,.9)*k,vy:span(1,2.6)*k,vz:cos(a)*span(.1,.9)*k,y0:f.y,h:1.2+1.6*f.high,born:t,life:span(.9,3.2)*(.7+.3*min(2,f.wide)),s:span(.008,.021),n:R()*99})}}
 for(let i=l.length-1;i>=0;i--){
  const q=l[i],a=t-q.born;if(a>q.life||rain>.7&&q.y>w.p.y+5){l.splice(i,1);continue}
  if(((w.number+i)&7)===0||q.roof===undefined){const c=over(w,q);q.roof=c?c.y:null;q.o=c&&c.o;if(c&&c.o.breached&&q.leak===undefined)q.leak=R()<.35}
  eddy(q,t,.62,.55+.5*min(1,q.r),E);const high=q.roof!=null?0:smooth(.5,9,q.y-w.p.y+1),k=1-Math.exp(-dt*(.75+.5*(1-q.T)))
  q.vx+=(W[0]*high*2.1+E.x*.8-q.vx)*k;q.vz+=(W[1]*high*2.1+E.z*.8-q.vz)*k;q.vy+=(7.2*q.T-1.75*q.vy+E.y*.9)*dt;q.T*=Math.exp(-dt*q.slow*(.55+.3*hypot(q.vx,q.vz)))
  q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.r+=dt*(.075*abs(q.vy)+.05*hypot(q.vx,q.vz)+.055);q.rot+=q.spin*dt
  if(q.roof!=null&&!q.leak&&q.y+q.r*.6>q.roof){
   // It strikes the ceiling and runs out along it.
   const top=q.roof-q.r*.6;if(q.vy>0){const s=q.vy*.75,b=q.under??=R()*TAU;q.vx+=sin(b)*s*dt*9;q.vz+=cos(b)*s*dt*9;q.vy*=.8}q.y+=(top-q.y)*min(1,dt*9);q.life=max(q.life,min(9,a+2.4))
   const o=q.o;if(o&&!o.breached){const X=o.hx-.35,Z=o.hz-.35;if(abs(q.x-o.mid.x)>X){q.x=o.mid.x+clamp(q.x-o.mid.x,-X,X);q.vx*=-.3}if(abs(q.z-o.mid.z)>Z){q.z=o.mid.z+clamp(q.z-o.mid.z,-Z,Z);q.vz*=-.3}}
  }
 }
 for(let i=g.length-1;i>=0;i--){
  const q=g[i],a=t-q.born;if(a>q.life){g.splice(i,1);continue}if(q.down)continue
  eddy({x:q.x+q.n,y:q.y,z:q.z},t*2.3,1.9,1.15,E);const up=Math.exp(-max(0,q.y-q.y0)/q.h),k=1-Math.exp(-dt*3.1),high=smooth(.4,5,q.y-q.y0)
  q.vx+=(W[0]*(.3+high*1.5)+E.x-q.vx)*k;q.vz+=(W[1]*(.3+high*1.5)+E.z-q.vz)*k;q.vy+=((3.9*up+.55+E.y*1.5-1.5*a/q.life)-q.vy)*k
  q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;if(q.vy<0&&((w.number+i)&3)===0&&q.y<w.land.floor(q.x,q.z)+.02){q.y=w.land.floor(q.x,q.z)+.015;q.down=true;q.life=min(q.life,a+.7)}
 }
}
export function drawSmoke(w,r){
 const t=w.s.time,e=r.cam.position,inside=r.enclosed,seen=q=>!inside||abs(q.x-inside.mid.x)<inside.hx+.3&&abs(q.z-inside.mid.z)<inside.hz+.3
 for(const q of w.reek||[]){if(!seen(q))continue;const a=t-q.born,u=a/q.life,thin=(q.r0/q.r)**.62,A=q.dense*thin*smooth(0,.35,a)*(1-smooth(.5,1,u))
  r.puff(q.x,q.y,q.z,q.r*1.55,q.rot,q.tile,min(1,q.T*1.15)*(1-smooth(.1,2.6,a)),clamp(u*.9+.35*(1-q.dark)),A,7)}
 for(const q of w.embers||[]){if(!seen(q))continue;const d=hypot(q.x-e.x,q.y-e.y,q.z-e.z);if(d>55)continue;const a=t-q.born,u=a/q.life,glow=(1-smooth(.45,1,u))*(.72+.28*sin(t*23+q.n*7)),s=max(q.s*(1-.4*u),d*.00135),L=q.down?.4*s:min(.09,.018+.011*hypot(q.vx,q.vy,q.vz)),m=1/max(.05,hypot(q.vx,q.vy,q.vz))
  r.ribbon([{x:q.x-q.vx*m*L,y:q.y-q.vy*m*L,z:q.z-q.vz*m*L,w:s*.5,a:.25*glow},{x:q.x+q.vx*m*s,y:q.y+q.vy*m*s+(q.down?s:0),z:q.z+q.vz*m*s,w:s,a:glow}],u<.3?12:4)}
}
