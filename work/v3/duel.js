import {tumble} from './impact'
import {bite} from './shops'
import {v,at,dist,planar,angleDiff,abs,sin,cos,PI,smooth,lerp,hypot,approach,Quaternion} from './core'
import {hostile,interrupt,remember} from './citizens'
import {spawn} from './things'
import {strikePoint} from './impact'
import {shake} from './combat'
import {acts} from './fight'
import {begin} from './blade'
import {flash,dust} from './strikefx'
import {wear,finishable} from './poise'
import {clamp,max} from './core'
import {bladeWay,facing} from './steer'
// Sword and axe play. Blows link into a chain of three, a sprint turns the
// first into a thrust, and attacking from behind a raised guard is a shove.
// Opponents raise a guard of their own, and lose helmets and shields.
export const moves={
 slash:{time:1,power:1,side:-1},
 back:{time:.86,power:1.05,side:1},
 rise:{time:1.1,power:1.2,side:-1},
 finish:{time:1.3,power:1,side:0},
 over:{time:1.16,power:1.4,side:0,push:2.1},
 thrust:{time:.96,power:1.3,side:0,push:5.4},
 bash:{time:.8,power:0,side:0,push:3.2}
}
const chain=['slash','back','rise','over']
const armed=a=>['guard','soldier','bandit'].includes(a.role)
export const helmed=a=>(a.role==='guard'||a.role==='soldier')&&!a.bare
export const shielded=a=>a.role==='soldier'&&!a.shieldless
export function chooseMove(w,tool){
 const p=w.p,t=w.s.time
 if(p.mount)return 'slash'
 if((p.guardWeight||0)>.45)return 'bash'
 if(!tool&&finishable(w)){p.chain=null;return 'finish'}
 const o=w.target(tool)
 if(o&&['tree','log','door','thing'].includes(o.type)){p.chain=null;return 'slash'}
 if(!tool&&hypot(p.vx,p.vz)>4.4&&!p.air){p.chain={n:1,until:t+1.1};return 'thrust'}
 const n=p.chain&&p.chain.until>t?p.chain.n:0
 p.chain={n:(n+1)%chain.length,until:t+1.45}
 return chain[n]
}
const ahead=(w,far)=>{
 const p=w.p;let best=null,near=far
 for(const a of w.folk){if(a.hp<=0||abs(a.y-p.y)>1.4)continue;const d=dist(a,p);if(d<near&&abs(angleDiff(p.yaw,planar(p,a)))<.5){best=a;near=d}}
 return best
}
export function startSwing(w,tool){
 const p=w.p,way=bladeWay(w),name=facing(w,way,()=>chooseMove(w,tool)),m=moves[name],s=p.swing={born:w.s.time,length:(tool?.73:.55)*m.time,tool,hit:false,move:name}
 // On foot the whole body strikes, see fight.js and blade.js.
 if(acts[name]&&!p.mount&&!p.broom&&!p.air&&!p.swim){const o=begin(w,name,{tool,way,pace:tool?1.22:1});Object.assign(s,o,{move:name});p.deed=null;p.vx*=.6;p.vz*=.6;for(const a of w.folk)considerGuard(w,a,name);return}
 if(way!=null){s.aimed=true;s.goal=way;s.face=p.walkYaw??p.yaw}
 // Step into the blow, but only towards someone who is there to receive it.
 const foe=m.push&&!p.mount&&ahead(w,name==='thrust'?4.2:3);if(foe)s.foe=foe.id
 for(const a of w.folk)considerGuard(w,a,name)
}
// Someone who sees the blow coming may get a blade or a shield in its way.
function considerGuard(w,a,name){
 const p=w.p,t=w.s.time
 if(!armed(a)||a.disarmed||a.hp<=0||a.actionLocked||(a.openUntil||0)>t||!hostile(w,a)||w.s.safe)return
 if(dist(a,p)>3||abs(angleDiff(a.yaw,planar(a,p)))>1)return
 const roll=abs(sin(t*91.7+a.seed*12.9)*43758.5)%1,chance=(shielded(a)?.5:.3)*(name==='over'?.6:name==='bash'?1.2:1)
 if(roll<chance)a.guardUntil=t+.62
}
export function lunge(p,w){
 const s=p.swing;if(!s?.foe)return
 const a=w.folk.find(a=>a.id===s.foe),f=(w.s.time-s.born)/s.length
 if(!a||f>.52||f<.08||dist(a,p)<1.2)return
 const yaw=planar(p,a),k=moves[s.move].push
 p.vx=sin(yaw)*k;p.vz=cos(yaw)*k
}
export function stepGuards(w,dt){
 const t=w.s.time
 for(const a of w.folk)if(a.block||(a.guardUntil||0)>t)a.block=(a.guardUntil||0)>t&&a.hp>0?approach(a.block||0,1,24,dt):(a.block<.02?0:approach(a.block,0,11,dt))
}
export const fling=(w,a,key,y,out,k=1.6)=>{
 if(!w.loose||w.silent)return
 const q=n=>sin(w.s.time*57+a.seed*7+n*2.3),o=spawn(w,key,v(a.x+sin(a.yaw)*out,a.y+y,a.z+cos(a.yaw)*out),new Quaternion(q(1)*.3,q(2)*.3,q(3)*.3,1).normalize()),d=w.forward
 o.sleep=false;o.moved=true;o.vx=d.x*k+q(4);o.vy=2.4+q(5)*.5;o.vz=d.z*k+q(6);o.wx=q(7)*9;o.wy=q(8)*6;o.wz=q(9)*9
}
export function loseHelm(w,a,k){if(!helmed(a))return false;a.bare=true;fling(w,a,'helm',1.72*(a.size||1),0,k);w.fx('block',v(a.x,a.y+1.65,a.z),5);return true}
export function loseShield(w,a,k){if(!shielded(a))return false;a.shieldless=true;fling(w,a,'shield',1.1,.4,k);return true}
const stagger=(w,a,time,strength)=>{
 const t=w.s.time,yaw=planar(w.p,a);interrupt(w,a);a.guardUntil=0;a.nerve=0
 a.gust={born:t,x:sin(yaw),z:cos(yaw),strength};a.openUntil=t+time;a.nextStrike=t+time+.15
}
// A blow that reached someone. Returns after it has been turned or has landed.
export function land(w,a,tool,where,hit=null){
 const p=w.p,t=w.s.time,name=p.swing?.move||'slash',m=moves[name],open=(a.openUntil||0)>t
 if(name==='bash'){
  const enemy=hostile(w,a)
  if(!armed(a)&&!enemy){remember(a,'You shoved me.');a.trust=Math.max(-5,(a.trust||0)-1);a.scared=t+3}
  stagger(w,a,1.35,.58);w.fx('block',v(a.x,a.y+1.2,a.z),4);w.event('shoved',a.id);w.halt=.07;shake(w,.3)
  if(shielded(a)&&(a.shoves=(a.shoves||0)+1)>1)loseShield(w,a,1.2)
  // Without a shield to lean on, or when already reeling, a shove ends on the ground.
  else if(!shielded(a)&&(open||(a.shoves=(a.shoves||0)+1)>1)&&tumble(w,a,w.forward,30,.35))a.shoves=0
  return
 }
 if((a.guardUntil||0)>t&&!open){
  a.nerve=(a.nerve||0)+(name==='over'||tool?2:1)
  const at0=v(a.x+(p.x-a.x)*.3,a.y+1.25,a.z+(p.z-a.z)*.3)
  w.fx('block',at0,8);w.event('turned',a.id);w.halt=hit?.1:.05;shake(w,.26);w.hook.vibrate?.(24)
  if(hit){flash(w,hit.f>.3?where:at0,hit.dir.clone().multiplyScalar(-1),.95);p.swing.turned=true;p.vx-=sin(p.body??p.yaw)*1.6;p.vz-=cos(p.body??p.yaw)*1.6;a.gust={born:t,x:hit.dir.x,z:hit.dir.z,strength:.35}}
  wear(w,a,name==='over'?46:24,hit?.dir)
  if(a.nerve>=3){stagger(w,a,1.5,.5);if(shielded(a))loseShield(w,a,1.8);w.say(a.name+'’s guard is broken!',1.2)}
  else a.nextStrike=Math.min(a.nextStrike||0,t+.34)
  return
 }
 let power=(tool?26:35)*m.power*(open?1.6:1)*(!tool&&w.s.fang?1.25:1)*bite(w.s,tool)
 if(!tool&&w.s.fang)a.nextStrike=Math.max(a.nextStrike||0,t+.8)
 if(hit&&name==='finish'){
  // The point goes in and stays until the foot comes (poise.js throwOff).
  a.reel=a.openUntil=t+2;a.gust={born:t,x:hit.dir.x,z:hit.dir.z,strength:.5};p.swing.victim=a;flash(w,where,hit.dir,1.35);w.fx('blood',where,0);w.halt=.2;shake(w,.5);w.kick=1;w.hook.vibrate?.(40);w.fx('chop',where,0);return
 }
 if(hit){power*=clamp(hit.speed/24,name==='over'?.92:.82,1)*.9;wear(w,a,(name==='over'?52:name==='rise'||name==='thrust'?38:27)*(tool?1.3:1),hit.dir)}
 const spot=hit?where.clone():strikePoint(w,a),dir=hit?hit.dir.clone():w.forward.clone()
 if(!hit&&m.side&&p.swing?.move&&p.swing.move!=='slash'){dir.x+=-cos(p.yaw)*m.side*.6;dir.z+=sin(p.yaw)*m.side*.6}
 // Down on the crown of the head. A helmet takes the worst of it, once.
 if(name==='over'){spot.y=Math.max(spot.y,a.y+1.5);if(loseHelm(w,a,1.4))power*=.72}
 w.damage(a,Math.round(power),'blade',true,spot,dir)
 if(hit){
  // Steel stops for a moment in what it strikes, longer when it is a heavy blow or the last one.
  const last=a.hp<=0,big=name==='over'||last;w.halt=last?.15:big?.13:.075;flash(w,where,hit.dir,hit.S*(last?1.35:1));dust(w,where,hit.dir,hit.S*(big?1.25:.7));shake(w,big?.5:.26);w.kick=max(w.kick||0,big?.9:.4);w.hook.vibrate?.(big?34:18)
  if(!last&&!a.tumble)a.gust={born:t,x:hit.dir.x,z:hit.dir.z,strength:(big?.8:.42)*(open?1.3:1)}
  return
 }
 if(a.hp<=0&&name==='over')w.halt=.1
 // Wide cuts carry on into a second enemy standing alongside.
 if(name==='slash'||name==='back')for(const b of w.folk)if(b!==a&&b.hp>0&&hostile(w,b)&&dist(b,p)<1.95&&abs(b.y-p.y)<1.2&&abs(angleDiff(p.yaw,planar(p,b)))<.95&&!((b.guardUntil||0)>t)){w.damage(b,Math.round(power*.6),'blade',true,v(b.x,b.y+1.15,b.z),dir);break}
}
// First-person keys: offsets from the resting hand, then pitch and roll of the
// blade, for the wind-up, the moment of contact and the follow-through.
const keys={
 slash:[[.09,.13,.1,-.2,-.85],[-.12,.13,-.28,-1.3,.2],[-.44,.02,-.14,-1.5,1.4]],
 back:[[-.42,.12,.0,-.45,1.5],[-.14,.12,-.3,-1.3,.3],[.17,.03,-.1,-1.42,-1.15]],
 rise:[[-.4,-.1,.05,-1.5,1.7],[-.16,.1,-.3,-1.2,.9],[.06,.3,-.12,-.2,-.5]],
 finish:[[.03,.0,.2,-1.36,.12],[-.2,.12,-.55,-1.53,.05],[-.2,.12,-.52,-1.53,.05]],
 over:[[-.08,.27,.14,.42,.06],[-.17,.16,-.28,-1.05,.08],[-.2,-.16,-.32,-1.95,.12]],
 thrust:[[.03,.0,.2,-1.36,.12],[-.2,.12,-.5,-1.53,.05],[-.19,.1,-.42,-1.5,.05]],
 bash:[[-.03,.12,.12,-.25,1.12],[-.12,.17,-.44,-.3,1.2],[-.1,.13,-.3,-.35,1.1]]
}
export function eyeSwing(name,f,rest){
 const [a,b,c]=keys[name]||keys.slash,A=smooth(0,.28,f),B=smooth(.27,.52,f)**1.25,C=smooth(.5,.68,f),D=smooth(.68,1,f)
 const base=[0,0,0,rest.angle,rest.tilt];return base.map((q,i)=>lerp(lerp(lerp(lerp(q,a[i],A),b[i],B),c[i],C),q,D))
}
// The same moves for a body seen from outside: hand, then yaw, pitch and roll.
export const bodyKeys={
 back:{turn:-1,wind:[.2,1.46,.34],drive:[-.1,1.28,.7],across:[-.56,1.12,.4],rot:[[1.35,1.05,.2],[.1,1.32,.1],[-1.35,1.5,0]]},
 over:{turn:.35,wind:[-.16,1.9,.06],drive:[-.1,1.36,.68],across:[-.05,.86,.54],rot:[[-.08,-.85,0],[0,1.2,0],[.05,2.1,0]]},
 thrust:{turn:.7,wind:[-.42,1.18,-.06],drive:[-.1,1.33,.88],across:[-.12,1.3,.8],rot:[[.05,1.5,0],[.02,1.52,0],[.02,1.52,0]]},
 bash:{turn:.5,wind:[-.2,1.26,.3],drive:[-.12,1.32,.78],across:[-.15,1.3,.6],rot:[[.12,.2,-1.04],[.1,.35,-1.1],[.12,.25,-1.04]]}
}
