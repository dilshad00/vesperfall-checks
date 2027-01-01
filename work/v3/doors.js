import {v,at,mul,xf,clamp,abs,max,min,sin,cos,PI,tint,hypot,rng,smooth} from './core'
import {Mesh,MAT as M,ring} from './mesh'
import {rooms} from './rooms'
// Every furnished house has a plank door on real hinges. Whoever walks into it
// pushes it open, away from them, and it swings back when they have passed.
import {rooms as R} from './rooms'
const WIDE=1.37,iron=0x2f2d33
const colours={tavern:0x5b3323,cottage:0x3f6f68,hall:0x3a4668,quay:0x7c3a2c}
export function hangDoors(w){
 w.doors=[];w.doorRooms=w.town.rooms;if(w.p.away)return
 for(const room of w.town.rooms){
  if(room.type==='lodge'&&w.s.lodge<10||room.fallen||room.type==='vault')continue
  const d={room,open:0,vel:0,held:0,quiet:9,c:xf(room.mat,v(0,1.15,rooms[room.type].d)),inv:room.mat.clone().invert(),z:rooms[room.type].d-(room.type==='lodge'?0:.02)};room.door=d;w.doors.push(d)
 }
}
export function stepDoors(w,dt){
 if(w.p.away)return
 if(w.doorRooms!==w.town.rooms){w.doorRooms=w.town.rooms;const old=new Map((w.doors||[]).map(d=>[d.room.id,d.open]));hangDoors(w);for(const d of w.doors)d.open=old.get(d.room.id)||0}
 const p=v()
 for(const d of w.doors){
  if(hypot(d.c.x-w.p.x,d.c.z-w.p.z)>46)continue
  let push=0,side=0
  const big=R[d.room.type].gate,span=big?big/2:.72,depth=big?1.5:.62,mine=big?1.02:.74
  const lean=(a,r,y,depth0=depth)=>{const depth=depth0;p.set(a.x,a.y,a.z).applyMatrix4(d.inv);const z=p.z-d.z;if(abs(p.x)>span+r||abs(z)>depth+r||y>2.4)return;const k=smooth(depth+r,.12,abs(z));if(k>push){push=k;side=d.open*-Math.sign(z||1)<-.25&&abs(z)<.4?Math.sign(d.open):-Math.sign(z||1)}}
  if(!w.p.mount)lean(w.p,.24,0,mine)
  for(const a of w.folk)if(a.hp>0&&abs(a.x-d.c.x)<3.4&&abs(a.z-d.c.z)<3.4)lean(a,.22,0)
  for(const b of w.loose?.live||[])if(!b.gone&&b.spec.mass>1.5&&abs(b.c.x-d.c.x)<2&&abs(b.c.z-d.c.z)<2)lean(b.c,b.rad*.5,b.c.y-d.c.y+1.1)
  const goal=push>.02?side*1.78*push:d.held*1.72
  // The hand or shoulder drives it; otherwise it settles like a heavy door.
  const drive=push>.02&&abs(goal)>abs(d.open)*.98||push>.02&&Math.sign(goal)!==Math.sign(d.open),k=drive?big?34:90:d.held?26:d.quiet<.7?0:9
  if(push>.02)d.quiet=0;else d.quiet+=dt
  const was=d.open;d.vel+=(goal-d.open)*k*dt;d.vel*=Math.exp(-(drive?13:d.held?6:3.4)*dt);d.open=clamp(d.open+d.vel*dt,-1.85,1.85)
  if(abs(d.open)<.012&&abs(d.vel)<.12&&!push&&!d.held){if(d.ajar){d.ajar=false;w.fx('thump',d.c,0)}d.open=d.vel=0}
  if(abs(was)<.03&&abs(d.open)>=.03&&!d.ajar){d.ajar=true;w.fx('creak',d.c,0)}
 }
}
export function doorAimed(w,far=2.6){
 const e=w.p.eye,f=w.forward;let best=null
 for(const d of w.doors||[]){
  if(d.room.fallen||d.gone||hypot(d.c.x-e.x,d.c.z-e.z)>5)continue
  const big=R[d.room.type].gate;if(big){const q=e.clone().applyMatrix4(d.inv),h=v(f.x,f.y,f.z).transformDirection(d.inv),t=(d.z-q.z)/(h.z||1e-6);if(t>.05&&t<far+1&&abs(q.x+h.x*t)<big/2&&q.y+h.y*t<4.4&&abs(d.open)<.5&&(!best||t<best.len))best={type:'door',obj:d,len:min(t,far),pos:e.clone().addScaledVector(f,t)};continue}
  const o=e.clone().applyMatrix4(d.inv),g=v(f.x,f.y,f.z).transformDirection(d.inv);o.x+=WIDE/2;o.z-=d.z
  // Into the leaf's own frame, hinge at the origin.
  const c=cos(d.open),s=sin(d.open),x=o.x*c-o.z*s,z=o.x*s+o.z*c,dx=g.x*c-g.z*s,dz=g.x*s+g.z*c;if(abs(dz)<1e-4)continue
  const t=-z/dz,hx=x+dx*t,hy=o.y+g.y*t;if(t>.05&&t<far&&hx>0&&hx<WIDE&&hy>0&&hy<2.25&&(!best||t<best.len))best={type:'door',obj:d,len:t,pos:e.clone().addScaledVector(f,t)}
 }
 return best
}
export function useDoor(w,d){
 if(abs(d.open)>.3){d.held=0;d.quiet=9;return}
 const z=v(w.p.x,w.p.y,w.p.z).applyMatrix4(d.inv).z-d.z;d.held=z>0?-1:1;d.quiet=0;w.fx('creak',d.c,0)
}
const leaves=new Map()
function leaf(type){
 let m=leaves.get(type);if(m)return m
 m=new Mesh();const c=rooms[type].door??colours[type]??0x6b4a30,r=rng(type.length*97+type.charCodeAt(0))
 for(let i=0;i<6;i++)m.box(v((i+.5)*WIDE/6,1.15,0),WIDE/6-.008,2.24,.056+.008*(i%2),tint(c,.82+.34*r()),M.wood)
 for(const s of [-1,1]){
  for(const y of [.38,1.9]){m.box(v(WIDE*.43,y,s*.036),WIDE*.8,.085,.014,iron,M.metal);m.tri(v(WIDE*.83,y+.075,s*.043),v(WIDE*.83,y-.075,s*.043),v(WIDE*.93,y,s*.043),iron,M.metal,v(0,0,s));for(let i=0;i<5;i++)m.oval(v(.12+i*.24,y,s*.046),.016,.016,.008,0x6a6870,6,3,M.metal)}
  m.oval(v(WIDE-.17,1.08,s*.044),.045,.06,.012,iron,8,4,M.metal);let l=null;for(let i=0;i<=10;i++){const a=i*PI/5,q=v(WIDE-.17+.062*sin(a),1.02+.062*cos(a),s*.06);if(l)m.rod(l,q,.009,.009,0x8a7a58,4,M.metal);l=q}
 }
 for(const y of [.38,1.9])m.rod(v(0,y-.07,0),v(0,y+.07,0),.03,.03,iron,7,M.metal)
 leaves.set(type,m.pack());return m
}
// The two leaves of a great gate: s is -1 or 1.
export const gateMatrix=(d,s)=>{const big=R[d.room.type].gate,tall=(R[d.room.type].tallDoor||4)/2.3;return mul(d.room.mat,at(v(s*big/2,.03,d.z),s>0?PI+d.open:-d.open,0,0,v(big/2/WIDE,tall,1.7)))}
export const doorMatrix=d=>mul(d.room.mat,at(v(-WIDE/2,.03,d.z),-d.open))
export function drawDoors(w,r){
 const eye=r.cam.position
 for(const d of w.doors||[]){
  if(d.room.fallen||d.gone||r.enclosed&&r.enclosed!==d.room||hypot(d.c.x-eye.x,d.c.z-eye.z)>75||!r.visible(d.c,1.6))continue
  const big=R[d.room.type].gate;if(big){const m=leaf(d.room.type);for(const s of [-1,1])r.draw(m,gateMatrix(d,s),d.c,3.4,.73,true,w.focus?.obj===d?1.16:1);continue}
  r.draw(leaf(d.room.type),doorMatrix(d),d.c,1.6,.73,true,w.focus?.obj===d?1.16:1)
 }
}
