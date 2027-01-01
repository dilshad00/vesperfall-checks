import {v,sin,cos,abs,min,max,clamp,hypot,dist,planar,angleDiff,turn,xf,smooth,approach} from './core'
import {acts,travelled,lengthOf} from './fight'
import {steelOf} from './wayfarer'
import {land} from './duel'
import {hurtBeast} from './fauna'
import {species} from './critters'
import {fowl} from './birds'
import {flash,dust} from './strikefx'
import {shake} from './combat'
import {isChild} from './kin'
import {hostile} from './citizens'
import {enchanted} from './shops'
import {thunderHit} from './brand'
// Steel is where the hand is. In every step of a blow the blade is taken from the body as it stands
// (fight.js, motion.js), and the surface it has swept since the step before is laid against
// everything that is near. Who is touched, where, from which side and how fast all follow from that.
//   p.swing={act,born,length,struck,face,near}      p.deed: the same for stances and throws
export const BODY=.235
export const share=(w,s=w.p.swing)=>s?clamp((w.s.time-s.born)/s.length):0
// The one a blow is meant for: near, and in front.
export function foeAhead(w,far=4.6,wide=.95,way=null){
 const p=w.p,ahead=way??p.yaw;let best=null,least=1e9;const see=(o,x,z,alive)=>{if(!alive)return;const q={x,z},d=dist(q,p);if(d>far||abs((o.y??p.y)-p.y)>1.7)return;const a=abs(angleDiff(ahead,planar(p,q)));if(a>wide)return;const s=d+a*2.1;if(s<least){least=s;best={o,x,z,d}}}
 for(const a of w.folk)if(!isChild(w.s,a)&&!a.fall&&(hostile(w,a)||a===w.focus?.obj))see(a,a.x,a.z,a.hp>0)
 for(const b of w.beasts||[])if(b.kind!=='trout')see(b,b.x,b.z,b.hp>0)
 return best
}
// Begins an act of the body. Blows and spells turn to their foe and step as far as it takes.
export function begin(w,act,{tool=0,pace=1,reach=null,far=null,way=null}={}){
 const p=w.p,A=acts[act],foe=foeAhead(w,far??(act==='thrust'?6.4:act==='finish'?3.4:4.6),far?.5:.95,way),go=hypot(p.vx,p.vz),face=p.body??(p.view?p.walkYaw:null)??p.yaw,goal=foe?planar(p,foe):way??p.yaw,
  // Whoever has to turn round first takes a moment longer to wind up.
  len=A.len*pace*(1+.16*abs(angleDiff(face,goal))/Math.PI)
 let k=tool===1?0:go>1.2?.95:['work','tree','wall','stump','rock'].includes(w.focus?.type)?0:.4;if(foe){const want=foe.d-(reach??(act==='finish'?.95:1.3));k=A.go>0?clamp(want/A.go,-.25,act==='thrust'?1.35:1.5):1}
 return {act,born:w.s.time,length:len,tool,struck:new Set(),face,goal,aimed:way!=null,near:foe?.o||null,k,trail:null}
}
// Turning and stepping of the body while an act runs.
export function stepAct(w,s,dt){
 const p=w.p,A=acts[s.act];if(!A)return;const u=share(w,s),f=s.near;if(f&&(f.hp>0))s.goal=planar(p,f)
 const until=A.hit?A.hit[0]+.04:A.let??.4;if(A.hold)s.goal=s.act==='call'&&w.hurled&&p.view?planar(p,w.hurled.p):p.yaw;s.pull=approach(s.pull||3,A.hold||u<until?15:0,A.hold||u<until?22:60,dt);s.face=turn(s.face,s.goal,dt*(A.hold||u<until?s.pull:0));p.body=p.walkYaw=s.face
 if(!A.go||A.hold||p.air||p.mount)return
 const n=min(1,u+dt/s.length);let step=(travelled(s.act,n)-travelled(s.act,u))*s.k/dt
 // Nobody walks through the one before them.
 if(f&&step>0&&dist(f,p)<.95)step=0
 const x=s.push?-s.push.x:sin(s.face),z=s.push?-s.push.z:cos(s.face),keep=u<.12?1-u/.12:0;p.vx=x*step+p.vx*keep*.4;p.vz=z*step+p.vz*keep*.4;s.driven=true
}
// Nearest approach of two stretches, for steel against a standing body.
function closest(a,b,c,d){
 const ux=b.x-a.x,uy=b.y-a.y,uz=b.z-a.z,vx=d.x-c.x,vy=d.y-c.y,vz=d.z-c.z,wx=a.x-c.x,wy=a.y-c.y,wz=a.z-c.z,A=ux*ux+uy*uy+uz*uz,B=ux*vx+uy*vy+uz*vz,C=vx*vx+vy*vy+vz*vz,D=ux*wx+uy*wy+uz*wz,E=vx*wx+vy*wy+vz*wz,den=A*C-B*B;let s=den>1e-9?clamp((B*E-C*D)/den):0,t=C>1e-9?clamp((B*s+E)/C):0;s=A>1e-9?clamp((B*t-D)/A):0
 const x=a.x+ux*s-c.x-vx*t,y=a.y+uy*s-c.y-vy*t,z=a.z+uz*s-c.z-vz*t;return {d:Math.sqrt(x*x+y*y+z*z),s,t}
}
export const bodyLine=(a,k=1.72)=>[v(a.x,a.y+.16,a.z),v(a.x,a.y+k*(a.size||1),a.z)]
// Sweeps the steel from where it was to where it is. on(a, point, velocity, share of the blade).
export function sweep(w,from,to,dt,{folk=true,skip=null}={},on){
 const reach=max(dist(from.b,w.p),dist(to.b,w.p))+1.2,N=clamp(Math.ceil(from.b.distanceTo(to.b)/.16),1,9),lerpAt=(k,f)=>from[k].clone().lerp(to[k],f)
 const vel=s=>{const o=from.a.clone().lerp(from.b,s),n=to.a.clone().lerp(to.b,s);return n.sub(o).multiplyScalar(1/dt)}
 const test=(o,c,d,rad)=>{if(skip?.has(o))return;for(let i=1;i<=N;i++){const a=lerpAt('a',i/N),b=lerpAt('b',i/N),q=closest(a,b,c,d);if(q.d<rad){const p=a.lerp(b,q.s),m=c.clone().lerp(d,q.t),out=p.clone().sub(m);out.y=0;const l=out.length();if(l>rad*.8)out.multiplyScalar(rad*.8/l);on(o,m.add(out),vel(q.s),q.s);return}}}
 if(folk)for(const a of w.folk){if(a.hp<=0||a.fall||dist(a,w.p)>reach+1)continue;const [c,d]=bodyLine(a);if(a.role==='wolf'){c.y=d.y=a.y+.5;const f=v(sin(a.yaw)*.42,0,cos(a.yaw)*.42);c.sub(f);d.add(f)}test(a,c,d,a.role==='wolf'?.27:BODY*(a.size||1))}
 for(const b of w.beasts||[]){if(b.hp<=0||dist(b,w.p)>reach+1.5||b.kind==='trout')continue;const q=species[b.kind]||fowl[b.kind];if(!q)continue;const h=(q.h||q.s||.5)*.55,L=q.l?q.l*.5:q.s*.4,f=v(sin(b.yaw)*L*.7,0,cos(b.yaw)*L*.7),c=v(b.x,b.y+h,b.z);test(b,c.clone().sub(f),c.clone().add(f),(q.rx||q.s*.3)*.75+.08)}
}
const PART=.17
export function stepBlade(w,dt){
 const p=w.p,s=p.swing;if(!s?.act||s.tool>1||p.mount||p.broom)return
 const A=acts[s.act];if(!A.hit)return;const u=share(w,s),near=u>A.hit[0]-.09&&u<A.hit[1]+.05;if(!near){s.at=null;return}
 const m=steelOf(w);if(!m)return;const now={a:xf(m,v(0,PART,0)),b:xf(m,v(0,s.tool?.72:1.127,0))},was=s.at;s.at=now
 ;(w.edgeTrail??=[]).push({a:now.a,b:now.b,t:w.s.time,storm:!s.tool&&enchanted(w),k:smooth(A.hit[0]-.09,A.hit[0]+.02,u)});if(w.edgeTrail.length>(w.edgeTrail[0].storm?22:12))w.edgeTrail.shift()
 if(!was||u<A.hit[0]||u>A.hit[1]||s.turned)return
 sweep(w,was,now,dt,{skip:s.struck},(o,at,vel,f)=>{
  if(s.turned)return;s.struck.add(o);const speed=vel.length(),dir=vel.clone();dir.y*=.6;if(dir.lengthSq()<.01)dir.copy(w.forward);dir.normalize();const S=clamp(speed/24,.6,1.1)*(A.heavy?1.3:1)
  if(o.kind){hurtBeast(w,o,Math.round((s.tool?34:27)*clamp(speed/24,.75,1.15)*(A.heavy?1.35:1)*(!s.tool&&enchanted(w)?4:1)),'blade',dir,'player',at);p[s.tool?'axe':'edge']--;if(!s.tool)thunderHit(w,at,dir,o,S,A.heavy);flash(w,at,dir,.8*S);w.halt=max(w.halt||0,.06);shake(w,.22);w.hook.vibrate?.(18);return}
  land(w,o,s.tool,at,{dir,speed,S,f,act:s.act});if(!s.tool)thunderHit(w,at,dir,o,S,A.heavy)
 })
 // Stone and timber stop steel with sparks.
 if(!s.rang)for(const f of [1,.7]){const q=now.a.clone().lerp(now.b,f),hit=w.space.around(q.x,q.z,.06).find(o=>!o.body&&w.space.contact(q.x,q.z,q.y-.04,.08,.05,o));const low=q.y<w.land.floor(q.x,q.z)+.03;if(hit||low){s.rang=true;const d=now.b.clone().sub(was.b).normalize();if(low&&!hit){if(A.heavy){dust(w,q,d,1.5);w.fx('land',q,5);shake(w,.4);w.halt=max(w.halt||0,.05)}break}flash(w,q,d.multiplyScalar(-.6),.55);w.fx(hit.rad&&!hit.stone?'chop':'tap',q,4);shake(w,.12);break}}
}
export {lengthOf}
