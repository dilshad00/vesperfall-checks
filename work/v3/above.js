import {v,add,sub,sin,cos,atan2,abs,min,max,hypot,clamp,lerp,PI,TAU,turn,angleDiff} from './core'
import {hostile} from './citizens'
import {species} from './critters'
import {GRASP,RAISE,BLAST} from './equipment'
import {spot} from './mortal'
import {rooms} from './rooms'
// The view from above. The camera hangs over the traveller at a fixed angle,
// the stick moves across the picture, and the body turns to where it goes. What
// stands in front of the traveller opens up: walls, roofs and crowns are cut
// away in the shader (CUT in render.js), so nothing has to be modelled twice.
// The rest of the game knows nothing about it. It is told where the traveller
// looks (yaw and pitch), and aim() looks for it.
export const ABOVE=3
export const isAbove=w=>w.p.view===ABOVE&&!w.p.broom&&!w.s.zone
const start=p=>({a:Math.round(((p.yaw??PI)-PI/4)/(PI/2))*(PI/2)+PI/4,tilt:.68,dist:16.5})
export const viewOf=p=>p.above??=start(p)
export const turnView=(p,x,y)=>{const c=viewOf(p);c.a-=x;c.tilt=clamp(c.tilt+y,.42,1.12)}
export const zoomView=(p,k)=>{const c=viewOf(p);c.dist=clamp(c.dist*k,9,27)}
// The stick, as a direction in the world.
export function heading(p,x,z){const a=viewOf(p).a;return {x:z*sin(a)-x*cos(a),z:z*cos(a)+x*sin(a)}}
// The same push, told in the traveller's own terms of ahead and aside.
export function ownWay(p,input){const x=input.x||0,z=input.z||0;if(!x&&!z)return input;const d=heading(p,x,z);return {...input,z:d.x*sin(p.yaw)+d.z*cos(p.yaw),x:-d.x*cos(p.yaw)+d.z*sin(p.yaw)}}
// ------------------------------------------------------------- where to look
function choices(w,act){
 const p=w.p,l=[],put=(o,pos,far,kind)=>{const d=hypot(pos.x-p.x,pos.z-p.z);if(d<far&&d>.05)l.push({o,pos,d,kind})},tool=p.tool
 const body=(a,k=1.12)=>v(a.x,(a.y||0)+k,a.z)
 if(act&&tool===RAISE){
  for(const a of w.folk)if(a.fall&&!a.wrapped)put(a,v(...a.fall.points[0]),11,'dead')
  for(const b of w.loose?.bodies||[])if(b.spec.carcass&&!b.gone)put(b,b.c,11,'dead')
  for(const g of w.s.graves||[]){const k=spot(g.yard,g.slot);put(g,v(k.x,w.land.floor(k.x,k.z)+.25,k.z),11,'dead')}
  for(const q of w.s.burials||[]){const a=w.s.actors.find(a=>a.id===q.id);if(a?.wrapped)put(q,v(q.x,(q.y??w.land.floor(q.x,q.z))+.2,q.z),11,'dead')}
  return l
 }
 if(act&&tool===GRASP){for(const b of w.loose?.near(p.x,p.z,10)||[])put(b,b.c,10,'thing');return l}
 if(act&&tool===3){for(const a of w.folk)if(a.hp>0&&a.hp<a.maxHP&&!hostile(w,a))put(a,body(a),9,'hurt');return l}
 const reach=act?tool<2?3.4:tool===13?30:17:2.9
 for(const a of w.folk)if(a.hp>0&&(!act||hostile(w,a)))put(a,body(a),reach,'npc')
 for(const b of w.beasts||[]){const q=species[b.kind];if(b.hp>0&&(act?!q?.tame&&!(b.undead?.kind==='thrall'):q))put(b,v(b.x,b.y+(q?.h||.3)*.7,b.z),act?reach:2.3,'beast')}
 if(w.dragon?.hp>0&&(!act||w.dragon.state==='hostile'))put(w.dragon,w.dragon.chest,act?17:3.6,'beast')
 if(act){if(tool===1)for(const o of w.space.around(p.x,p.z,2.6))if(o.rad&&!o.stone&&!o.felled)put(o,v(o.x,(o.y||0)+1.1,o.z),2.6+o.rad,'tree');return l}
 for(const q of w.town.interactions){if(q.room){const b=q.room;if(abs(p.x-b.mid.x)>b.hx-.06||abs(p.z-b.mid.z)>b.hz-.06)continue}put(q,v(q.x,q.y,q.z),2.6,'site')}
 for(const d of w.doors||[])if(!d.gone&&!d.room.fallen)put(d,d.c,1.9,'door')
 for(const b of w.loose?.near(p.x,p.z,1.7)||[])put(b,b.c,1.7+b.rad*.5,'thing')
 for(const b of w.timber.bodies)if(b!==w.timber.held&&!b.tree)put(b,b.c,1.9,'log')
 for(const a of w.folk)if(a.fall&&!a.wrapped)put(a,v(...a.fall.points[0]),1.8,'dead')
 return l
}
const weight={npc:-.35,hurt:0,beast:0,site:-.1,door:0,thing:.25,log:.2,dead:.3,tree:.5}
// The best thing to face: under the cursor if there is one, else ahead and near.
export function pick(w,act,ray=null){
 const p=w.p;let best=null,least=1e9
 for(const q of choices(w,act)){
  let score
  if(ray){const t=max(0,sub(q.pos,ray.o).dot(ray.d)),off=ray.o.clone().addScaledVector(ray.d,t).distanceTo(q.pos);if(off>(act?1.5:1.1))continue;score=off+(weight[q.kind]||0)*.3}
  else{const turnBy=abs(angleDiff(p.yaw,atan2(q.pos.x-p.x,q.pos.z-p.z)));if(turnBy>(act?q.d<2.4?2.7:1.25:1.5)&&q.d>.5)continue;score=q.d*(act?.32:1)+turnBy*(act?1.7:.8)+(weight[q.kind]||0)}
  if(score<least&&w.space.line(p.eye,q.pos,.02,q.o,true)){least=score;best=q}
 }
 return best
}
export function face(w,pos,quick=1){
 const p=w.p,dx=pos.x-p.eye.x,dz=pos.z-p.eye.z,L=hypot(dx,dz);if(L<.04)return
 p.yaw=quick>=1?atan2(dx,dz):turn(p.yaw,atan2(dx,dz),quick)
 const tilt=clamp(atan2(p.eye.y-pos.y,L)-(p.slope||0),-1.04,1.13);p.pitch=quick>=1?tilt:lerp(p.pitch,tilt,min(1,quick*1.2));w.updateLook()
}
// Where a ray from the camera meets the land.
export function groundAt(w,ray){
 let t=2;for(;t<70;t+=.4){const y=ray.o.y+ray.d.y*t,x=ray.o.x+ray.d.x*t,z=ray.o.z+ray.d.z*t;if(y<w.land.floor(x,z)+.02)break}
 return ray.o.clone().addScaledVector(ray.d,t)
}
export function rayAt(cam,nx,ny){
 const e=cam.matrixWorld.elements,h=Math.tan(cam.fov*PI/360),a=nx*h*cam.aspect,b=ny*h
 return {o:cam.position.clone(),d:v(e[0]*a+e[4]*b-e[8],e[1]*a+e[5]*b-e[9],e[2]*a+e[6]*b-e[10]).normalize()}
}
// Turns the traveller towards what a blow, a spell or a hand is meant for.
export function aimFor(w,act=true){
 if(!isAbove(w)||w.timber.held||w.hold)return
 const ray=w.cursor,q=pick(w,act,ray)||(!ray?null:act?null:pick(w,act))
 if(q)return face(w,q.pos)
 if(ray&&act){const g=groundAt(w,ray);g.y+=w.p.tool===BLAST||w.p.tool===18?.2:.9;return face(w,g)}
 if(act){w.p.pitch=w.p.tool===BLAST?.1:0;w.updateLook()}
}
// Called at the start of every step on foot or on the horse.
export function stepAbove(w,dt,input){
 const p=w.p,c=viewOf(p);turnView(p,dt*(input.lookX||0)*1.8,dt*(input.lookY||0)*.7)
 const x=input.x||0,z=input.z||0,going=hypot(x,z)>.06,busy=p.swing||p.dodge||p.climb||p.slide
 if(w.cast||p.guard){const q=w.cursor?null:pick(w,true);if(q)face(w,q.pos,dt*14);else if(w.cursor){const g=groundAt(w,w.cursor);g.y+=.9;face(w,g,dt*14)}else if(going){const d=heading(p,x,z);p.yaw=turn(p.yaw,atan2(d.x,d.z),dt*7)}}
 else if(!busy&&going){const d=heading(p,x,z);p.yaw=turn(p.yaw,atan2(d.x,d.z),dt*(p.mount?3.6:13));p.pitch=lerp(p.pitch,.16,min(1,dt*8))}
 else if(!busy&&!p.mount&&!p.air){
  // At rest, the traveller looks at whoever or whatever is close by.
  if(w.number%10===0){const q=pick(w,false);w.nearby=q?{o:q.o,pos:q.pos,kind:q.kind}:null}
  if(w.nearby&&!w.hold&&!w.timber.held)face(w,w.nearby.kind==='npc'&&w.nearby.o.hp>0?v(w.nearby.o.x,w.nearby.o.y+1.12,w.nearby.o.z):w.nearby.pos,dt*7);else p.pitch=lerp(p.pitch,.12,min(1,dt*4))
 }
 if(going)w.nearby=null
 return ownWay(p,input)
}
// ------------------------------------------------------------- the camera
export function aboveCamera(w,aspect,subject){
 const p=w.p,c=viewOf(p),t=w.s.time,k=w.aboveNow??={x:p.x,y:p.y,z:p.z,a:c.a,tilt:c.tilt,dist:c.dist,t}
 const dt=clamp(t-k.t,0,.1);k.t=t;if(hypot(p.x-k.x,p.z-k.z)>9)Object.assign(k,{x:p.x,y:p.y,z:p.z,a:c.a})
 const near=1-Math.exp(-dt*9),slow=1-Math.exp(-dt*5)
 // It looks a little ahead of a runner, and swallows steps and stairs.
 const lead=p.mount?.32:.22;k.x+=(p.x+(p.vx||0)*lead-k.x)*near;k.z+=(p.z+(p.vz||0)*lead-k.z)*near;k.y+=(p.y-k.y)*slow;k.a+=angleDiff(k.a,c.a)*near;k.dist+=(c.dist*(aspect<.8?1.18:1)*(p.mount?1.12:1)-k.dist)*slow
 const target=v(k.x,k.y+(p.mount?1.5:1.05),k.z),place=T=>add(target,v(-sin(k.a)*cos(T)*k.dist,sin(T)*k.dist,-cos(k.a)*cos(T)*k.dist))
 // Before a hill it climbs until nothing but air lies between.
 let T=c.tilt;for(let n=0;n<9;n++){const e=place(T);let free=true;for(let j=3;j<=10&&free;j++){const f=j/10,x=lerp(target.x,e.x,f),y=lerp(target.y,e.y,f),z=lerp(target.z,e.z,f);if(y<w.land.floor(x,z)+.7)free=false}if(free||T>1.35)break;T+=.08}
 k.tilt+=(T-k.tilt)*slow
 return {eye:place(k.tilt),target,fov:aspect<.8?44:38,subject,follow:true,above:{stand:k.dist*.8}}
}
// The room the traveller is in. Its roof and nearer walls are left out.
export function openRoom(w){
 const p=w.p;for(const o of w.town.rooms){if(o.fallen)continue;if(abs(p.x-o.mid.x)<o.hx+.12&&abs(p.z-o.mid.z)<o.hz+.12&&p.y>o.floor-.6&&p.y<o.floor+(rooms[o.type].U?rooms[o.type].H+2.6:o.type==='court'?8:2.6))return o}
 return null
}
export function drawMark(w,r){
 const f=w.focus,p=w.p;if(!isAbove(w)||!f||p.swing||w.cast||w.hold||w.timber.held)return
 const pos=f.type==='npc'||f.type==='beast'?f.obj:f.pos;if(!pos||f.type==='tree')return
 const t=w.s.time,R=(f.type==='npc'?.46:f.type==='beast'?.6:.3)+.02*sin(t*4),y=f.type==='npc'||f.type==='beast'?(pos.y||0)+.05:max(w.land.floor(pos.x,pos.z)+.05,pos.y-.5),foe=f.type==='npc'&&hostile(w,f.obj)
 r.ribbon(Array.from({length:33},(_,j)=>{const a=j/32*TAU;return {x:pos.x+sin(a)*R,y,z:pos.z+cos(a)*R,w:.035,a:.75}}),foe?0:12)
}
