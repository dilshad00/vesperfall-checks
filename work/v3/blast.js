import {blowWorks} from './works'
import {tumble,heartOf} from './impact'
import {crater} from './dirt'
import {v,at,add,sub,scale,sin,cos,abs,min,max,hypot,clamp,smooth,lerp,dist,TAU} from './core'
import {strength} from './equipment'
import {blast as push,hurt,outrage} from './things'
import {burst,kindleTree,blaze} from './flames'
import {hurtBeast} from './fauna'
import {hostile} from './citizens'
import {isChild} from './kin'
import {shake} from './combat'
import {splash} from './water'
import {blowWalls} from './destroy'
import {waterNow} from './flood'
import {blowStones} from './breaking'
import {shock,front,pressure} from './shock'
import {surge} from './dust'
import {ringWave} from './waves'
import {erupt} from './erupt'
// Explosions, after the big action games: a core so hot that it burns out the
// picture, dozens of billowing clouds with fire in their cracks, burning lumps
// that drag trails of smoke in long arcs, further bursts a moment later, and a
// black cloud that hangs and is torn apart. kind: 0 fire, 1 frost, 2 lightning.
// size 1 is the Blast spell.
// Every cloud follows a formula of its age, so nothing has to be stepped.
const REACH=4.3,FEW=520
const R=Math.random,span=(a,b)=>a+(b-a)*R()
export function cloud(w,o){const l=w.clouds??=[];l.push({rot:R()*TAU,spin:span(-.5,.5),tile:R()*8|0,rise:0,drag:3,kind:0,alpha:1,glow:0,hold:.55,...o});if(l.length>FEW)l.splice(0,l.length-FEW)}
const way=(low,flat=.15)=>{const a=R()*TAU,h=low?flat+(1-flat)*R():2*R()-1,q=Math.sqrt(1-h*h);return v(cos(a)*q,h,sin(a)*q)}
// One burst of clouds. k is its size, t the moment it goes off.
function billow(w,p,k,t,low,kind){
 const root=Math.sqrt(k),n=Math.round([24,13,7,7][kind]*root)
 if(kind===3){cloud(w,{p,v:v(),born:t,life:.6,r0:2*k+.6,r1:3.2*k+.8,kind:9,tint:4,alpha:.55});return}
 if(kind===2){for(let i=0;i<n;i++)cloud(w,{p,v:way(low).multiplyScalar(span(2,7)*k),born:t,life:span(.3,.6),r0:.2*k,r1:span(.5,.9)*k,heat:1.3,cool:3.4,kind:2,alpha:.8});cloud(w,{p,v:v(),born:t,life:.42,r0:3.6*k,r1:4.4*k,kind:9,tint:2});return}
 if(kind===1){for(let i=0;i<n;i++)cloud(w,{p,v:way(low).multiplyScalar(span(2,8)*root),born:t+.02*R(),life:span(.7,1.6),r0:.25*root,r1:span(.7,1.35)*root,heat:0,cool:0,kind:1,alpha:.75,hold:.2});cloud(w,{p,v:v(),born:t,life:.4,r0:3.2*k,r1:4*k,kind:9,tint:1});return}
 // The fireball itself: hot clouds in the middle, cooler ones thrown outwards.
 for(let i=0;i<n;i++){const f=i/n,d=way(low,.05);cloud(w,{p:p.clone().addScaledVector(d,.35*root*f),v:d.multiplyScalar(span(4,17)*root*(.35+.65*f)),born:t+.05*R()*f,life:span(1.5,2.9)*(.55+.45*root),r0:span(.35,.6)*root,r1:span(1.05,1.95)*root,heat:span(1.75,2.3)-.55*f,cool:span(1.7,2.7)/(.6+.4*root),rise:span(.7,1.9)*root,drag:span(3.4,5),glow:1})}
 // White light, then an orange one that dies more slowly.
 cloud(w,{p:p.clone().add(v(0,.5*k,0)),v:v(),born:t,life:.3,r0:5.2*root,r1:6.6*root,kind:9,tint:0,alpha:1.5})
 cloud(w,{p:p.clone().add(v(0,.7*k,0)),v:v(0,2,0),born:t,life:.95,r0:6.5*root,r1:8*root,kind:9,tint:3,alpha:.62})
}
export function burstAt(w,p,size=1,kind=0,clear=false){
 if(w.silent)return
 const list=w.blasts??=[],ground=w.land.floor(p.x,p.z),low=p.y-ground<1.6*size+.4,t=w.s.time,big=size>.8&&!kind,root=big?1.28:Math.sqrt(size)
 const at0=v(p.x,p.y,p.z);billow(w,at0,big?1.75:size,t,low,kind)
 if(!kind){
  // Burning lumps, each with a tail of clouds that thins towards its end.
  // A device that is falling behind gets a leaner cloud of the same shape.
  const lean=w.heavy?.55:1,lumps=Math.round((big?9:size>.4?3:0)*lean)
  for(let i=0;i<lumps;i++){
   const d=way(low,.28),s=span(11,21)*root,vel=d.multiplyScalar(s),n=big?21:8
   for(let j=0;j<n;j++){const e=.02+j*.023,q=at0.clone().addScaledVector(vel,e);q.y-=4.9*e*e;cloud(w,{p:q,v:vel.clone().multiplyScalar(.1).add(v(span(-.5,.5),span(-.3,.6),span(-.5,.5))),born:t+e,life:span(1,1.9)*(1-.02*j),r0:.42*root,r1:span(.62,1)*root*(1-.029*j),heat:span(1.35,1.75)+.035*j,cool:span(2.6,3.5),rise:span(.2,.8),drag:2.6,glow:.6})}
  }
  // The black cloud, which outlives everything else.
  const smoke=Math.round((big?clear?5:15:3)*lean);for(let i=0;i<smoke;i++){const a=R()*TAU,q=span(0,1.7)*root;cloud(w,{p:v(p.x+sin(a)*q,p.y+span(.5,2.2)*root,p.z+cos(a)*q),v:v(sin(a)*span(1,4),span(1.5,5.5),cos(a)*span(1,4)).multiplyScalar(root),born:t+span(.12,.4),life:(big?clear?span(1.1,2):span(3,5.6):span(1,1.6)),r0:.8*root,r1:span(2,3.3)*root,heat:span(.55,.95),cool:span(1.1,1.7),rise:span(.6,1.4),drag:1.5,hold:.42,glow:.7})}
 }
 // Dust races away along the ground.
 if(low&&kind<2)for(let i=0,n=Math.round((kind?7:15)*root);i<n;i++){const a=(i+R()*.7)/n*TAU,s=span(7,13)*root;cloud(w,{p:v(p.x+sin(a)*.4,ground+.25,p.z+cos(a)*.4),v:v(sin(a)*s,.5,cos(a)*s),born:t+.02,life:span(.8,1.5)*root,r0:.2*root,r1:span(.6,1.1)*root,heat:kind?0:.15,cool:1,kind:kind?1:4,alpha:.6,drag:3.4,hold:.15})}
 const n=Math.round([52,22,14,20][kind]*(.35+.65*size)),sparks=Array.from({length:n},()=>({v:way(low,.06).multiplyScalar(span(7,27)*(.45+.55*size)),life:span(.4,1.25)*(.6+.4*size),w:span(.012,.04)*(.6+.4*size)}))
 const b={p:at0,size,kind,born:t,sparks,ground,low,later:[]};list.push(b);if(list.length>9)list.shift()
 // More goes off a moment after: the picture only, the harm is already done.
 if(big)for(const e of [span(.09,.15),span(.22,.32),span(.4,.56)])b.later.push({at:t+e,p:at0.clone().add(v(span(-3,3),span(.2,2.6),span(-3,3))),k:span(.5,.95)})
 felt(w,p,size,kind)
 if(low&&kind<2){const pool=w.s.zone?null:waterNow(p.x,p.z);if(pool&&pool.y>ground+.1)for(let i=0;i<5*size;i++)splash(w,{x:p.x+(R()-.5)*size,z:p.z+(R()-.5)*size},.7+.8*size,pool.y);else for(let i=0;i<26*size&&w.fxList.length<110;i++){const a=R()*TAU,u=1.5+7*R();w.fxList.push({kind:kind?'ice':'dirt',p:v(p.x,ground+.1,p.z),v:v(sin(a)*u*size,3+8*R()*size,cos(a)*u*size),age:0,life:.8+1.1*R(),s:.035+.08*R()})}}
}
function felt(w,p,size,kind){
 const near=clamp(1-dist(p,w.p)/(12+24*size));if(near>0)shake(w,clamp((.25+.85*size)*near))
 w.jolt=max(w.jolt||0,size*near);w.glare=max(w.glare||0,(kind?.25:1)*size*near)
 w.fx(kind===1?'shatter':kind===2?'zap':kind===3?'thump':size>.8?'boom':'pop',p,0);if(size>.8&&!kind)w.fx('rumble',p,0);if(near>.2)w.hook.vibrate?.(Math.round(20+70*size*near))
}
export function stepBlasts(w){
 const t=w.s.time;w.glare=(w.glare||0)<.01?0:w.glare*.93
 for(const b of w.blasts||[])if(b.later.length&&t>=b.later[0].at){const q=b.later.shift();billow(w,q.p,q.k,t,q.p.y-b.ground<1,0);felt(w,q.p,q.k*.7,0)}
}
// The full thing, with everything it does to the world.
export function explode(w,p,size=1,owner='player',dir=null,bare=false){
 if(owner==='player'&&w.s.cheats?.bang)size*=1.7
 const reach=REACH*(.45+.55*size),k=strength(w.s,'fire'),own=owner==='player',seen=c=>w.space.line(v(p.x,p.y+.25,p.z),c,.03,null,true)
 // At a wall the smoke is thrown clear, so that one sees what has been done.
 const walls=size>.5&&blowWalls(w,p,size,owner,dir)
 blowWorks(w,p,size);blowStones(w,p,size);if(!bare){burstAt(w,p,size,0,walls);if(p.y-w.land.floor(p.x,p.z)<2.5)erupt(w,p.x,w.land.floor(p.x,p.z),p.z,min(1.25,.12+.68*size),owner,.06)}burst(w,p,1.5*(.6+.6*size),owner)
 shock(w,p,size,owner);if(!w.s.zone)ringWave(w,p.x,p.z,min(2.2,size));let innocent=0
 for(const a of [...w.folk]){
  const c=heartOf(a),d=c.distanceTo(p);if(d>reach+.5)continue
  const f=clamp(1.15-d/(reach+.5)),out=v(a.x-p.x,0,a.z-p.z);if(out.lengthSq()<.01)out.set(0,0,1);out.normalize()
  if(a.fall){a.fall.rest=false;a.fall.life=0;a.fall.quiet=0;a.fall.shove={x:out.x*7*f,y:5.5*f,z:out.z*7*f};if(a.hp<=0||a.fall.under||isChild(w.s,a)||!seen(c))continue;if(!hostile(w,a))innocent++;w.damage(a,Math.round(86*f*size*k),'fire',own,c,out);continue}
  if(a.hp<=0||!seen(c)||isChild(w.s,a)&&(a.scared=w.s.time+7,true))continue
  if(!hostile(w,a))innocent++
  w.damage(a,Math.round(86*f*size*k),'fire',own,c,out);if(!(a.hp>0&&f>.3&&tumble(w,a,out,34+44*f,1+2.2*f)))a.gust={born:w.s.time,x:out.x,z:out.z,strength:1.25*f}
  if(a.hp<=0&&a.fall)a.fall.shove={x:out.x*8*f,y:6*f,z:out.z*8*f}
 }
 for(const b of [...w.beasts||[]]){const c=v(b.x,b.y+.6,b.z),d=c.distanceTo(p);if(d<reach+.8&&seen(c))hurtBeast(w,b,Math.round(60*clamp(1.15-d/(reach+.8))*size*k),'fire',sub(c,p).normalize(),owner,c)}
 for(const b of [...w.loose?.near(p.x,p.z,reach)||[]]){const d=b.c.distanceTo(p);if(d>reach+b.rad||b===w.hold?.b)continue;const f=clamp(1.1-d/(reach+b.rad)),out=sub(b.c,p);out.y=max(.15,out.y);push(w,b,out.normalize(),1.5*f*size,.6);w.loose.wake(b);hurt(w,b,46*f*size,out)}
 for(const t of w.timber.bodies){const d=t.c.distanceTo(p);if(d<reach+.6&&t!==w.timber.held){const out=sub(t.c,p).normalize(),f=clamp(1.1-d/(reach+.6))*size;t.sleep=false;t.still=0;t.vel.addScaledVector(out,5*f);t.vel.y+=3*f}}
 for(const o of w.space.around(p.x,p.z,reach*.7))if(o.rad&&!o.stone&&!o.felled&&!o.body&&hypot(o.x-p.x,o.z-p.z)<reach*.7)kindleTree(w,o,owner)
 // Soft ground keeps the mark.
 if(size>.8&&p.y-w.land.floor(p.x,p.z)<.9&&!w.land.wet(p.x,p.z))crater(w,p.x,p.z,.75+.85*size,.5*size)
 const q=w.p,d=hypot(q.x-p.x,q.y+1-p.y,q.z-p.z)
 if(d<reach){const f=clamp(1.1-d/reach)*size,a=Math.atan2(q.x-p.x,q.z-p.z);if(!q.mount){q.vx+=sin(a)*9*f;q.vz+=cos(a)*9*f;if(!q.broom){q.vy=max(q.vy,4.2*f);if(q.vy>1.5)q.air=true}}if(size>.8)w.hitPlayer(Math.round(26*f))}
 if(own&&size>.8&&!innocent)outrage(w,p,'set off an explosion')
 w.event('blast',[p.x,p.z])
}
// ------------------------------------------------------------- the picture
const wind=[.55,.22]
export function drawBlasts(w,r){
 const t=w.s.time
 if(w.clouds?.length){
  const thin=r.p.detail<.7?2:1;let k=0
  w.clouds=w.clouds.filter(c=>t-c.born<c.life)
  for(const c of w.clouds){
   const age=t-c.born;if(age<0)continue
   const u=age/c.life
   if(c.kind===9){const f=(1-u)**1.7;r.puff(c.p.x+c.v.x*age,c.p.y+c.v.y*age,c.p.z,lerp(c.r0,c.r1,u),0,c.tint,0,0,f*c.alpha,9);continue}
   if(thin>1&&++k%2&&c.kind!==0)continue
   const e=(1-Math.exp(-c.drag*age))/c.drag,g=1-Math.exp(-age*(c.kind===4?3.2:5.2)),R1=lerp(c.r0,c.r1,g)*(1+.22*u),x=c.p.x+c.v.x*e+wind[0]*age*u,z=c.p.z+c.v.z*e+wind[1]*age*u
   let y=c.p.y+c.v.y*e+c.rise*age;const G=w.land.floor(x,z);const sit=R1*(c.kind===4?.42:.62);if(y<G+sit)y=G+sit
   const heat=c.heat-c.cool*age,wear=smooth(c.hold,1,u)
   r.puff(x,y,z,R1,c.rot+c.spin*Math.log(1+3*age),c.tile,heat,wear,c.alpha*smooth(0,.03,age)*(c.kind===10?(1-u)**1.3:1-smooth(.9,1,u)),c.kind)
  }
 }
 // The front itself: a pale skin of pressed air that hugs the ground.
 for(const s of w.shocks||[]){const age=t-s.born,R=front(s,age),f=pressure(s,R);if(age<0||f<.03||R<.4)continue;for(const [back,h,a] of [[0,.2,.5],[.35,.75,.24],[.9,1.5,.12]]){const q=max(.1,R-back);r.ribbon(Array.from({length:49},(_,i)=>{const e=i/48*TAU,x=s.x+sin(e)*q,z=s.z+cos(e)*q,g=w.land.floor(x,z);return {x,y:g+h*(.5+.5*s.size),z,w:(.16+.5*h)*s.size,a:abs(g-s.y)>6?0:a*Math.min(1,f*1.5)}}),3)}}
 if(!w.blasts?.length)return
 w.blasts=w.blasts.filter(b=>t-b.born<4.2)
 for(const b of w.blasts){
  const age=t-b.born
  if(age<1.3)for(const s of b.sparks){
   if(age>s.life)continue
   const drag=1.7,pos=q=>{const e=(1-Math.exp(-drag*q))/drag;return {x:b.p.x+s.v.x*e,y:b.p.y+s.v.y*e-3.6*q*q,z:b.p.z+s.v.z*e}},f=age/s.life,line=[0,.5,1].map(k=>{const q=max(0,age-.05*(1-k)),o=pos(q);return {...o,w:s.w*(.4+.6*k)*(1-.4*f),a:(k?1:.15)*(1-f**4)}})
   if(line[2].y>b.ground+.02||!b.low)r.ribbon(line,b.kind===3?9:4+b.kind)
  }
  if(b.low&&age<.5&&b.kind<2){const f=age/.5,g=1-(1-f)**2.6;r.ribbon(ringOf(b.p,b.ground+.12+.1*g,(.5+7*g)*(.4+.6*b.size),(.2+1.1*g)*b.size,.5*(1-f)**1.3),b.kind?2:3)}
  // What is left burns on where it went off.
  if(b.low&&!b.kind&&b.size>.8&&age>.25){const k=smooth(.25,.7,age)*(1-smooth(2.6,4.1,age));for(let i=0;i<4;i++){const a=i*2.1+b.born,q=i?.5+.42*i:0,x=b.p.x+sin(a)*q,z=b.p.z+cos(a)*q;blaze(r,v(x,w.land.floor(x,z)-.03,z),1.25-.15*i,(1.15-.16*i)*k+.02,i+.3,false)}}
 }
}
const ringOf=(p,y,R,w,a)=>Array.from({length:33},(_,i)=>{const t=i/32*TAU;return {x:p.x+sin(t)*R,y,z:p.z+cos(t)*R,w,a}})
export function blastLight(w,put){
 for(const b of w.blasts||[])if(b.kind!==1){const u=w.s.time-b.born;if(u<2)put(b.p,(b.kind?5:17)*b.size*Math.exp(-3.1*u))}
}
