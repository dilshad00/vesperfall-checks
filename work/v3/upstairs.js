import {v,at,xf,abs,min,max,clamp,hypot,sin,cos,PI,rng,tint,lerp,turn,atan2} from './core'
import {MAT as M} from './mesh'
import {rooms} from './rooms'
import {drop} from './sink'
import {strideOf} from './moves'
import {flight} from './throne'
// The upper floor of the two inns: a stair along the left wall, a floor with a
// well for it, walls, a ceiling and a dormitory. Measures are in the room's own
// space, like everything in rooms.js. The land knows one floor only, so the upper
// one is made of blocks (upperBoxes) and the stair is a slope (climb).
export const JUT=.52
export const STAIR={x:-3.1,w:.33,z0:1.9,z1:-1.75}
const hole={x0:-3.6,x1:-2.72}
// Some houses have a stair and a well of their own measure.
const stairOf=q=>q.stair||STAIR,wellOf=q=>q.hole||hole
export const upOf=q=>q.H+.024
const slope=(q,z)=>{const s=stairOf(q);return upOf(q)*clamp((s.z0-z)/(s.z0-s.z1))}
const plank=0x6d4a30,oak=0x4b2f20,plaster=0xd9ccb0,pale=0x8a6440
export function upperRoom(m,q,r,cloth,open=false){
 const {w,d,H,U}=q,F=upOf(q),D=d+JUT-.16,E=H+U-.06
 // Boards run along the house and stop at the well.
 for(let i=0;i<17;i++){const z=-D+(i+.5)*2*D/17,open=z<STAIR.z0&&z>STAIR.z1,x0=open?hole.x1:-w+.08;m.box(v((x0+w-.08)/2,F-.035,z),w-.08-x0,.07,2*D/17-.008,tint(plank,.8+.35*r()),M.wood)}
 // The well has a rim, posts and a rail.
 m.box(v(hole.x1+.02,F-.1,(STAIR.z0+STAIR.z1)/2),.1,.26,STAIR.z0-STAIR.z1+.1,oak,M.wood);m.box(v(-3.15,F-.1,STAIR.z0+.03),.9,.26,.1,oak,M.wood)
 for(let i=0;i<=5;i++)m.rod(v(hole.x1+.03,F,lerp(STAIR.z1+.05,STAIR.z0,i/5)),v(hole.x1+.03,F+.92,lerp(STAIR.z1+.05,STAIR.z0,i/5)),.03,.026,oak,7,M.wood)
 m.beam(v(hole.x1+.03,F+.93,STAIR.z1+.02),v(hole.x1+.03,F+.93,STAIR.z0+.04),.07,.06,pale,M.wood);m.beam(v(-3.45,F+.93,STAIR.z0+.03),v(hole.x1+.03,F+.93,STAIR.z0+.03),.07,.06,pale,M.wood)
 // Treads between two strings.
 const n=17;for(let i=0;i<n;i++){const z=lerp(STAIR.z0,STAIR.z1,(i+.5)/n),y=F*(i+1)/n;m.box(v(STAIR.x,y-.025,z),.66,.05,(STAIR.z0-STAIR.z1)/n+.05,tint(pale,.85+.25*r()),M.wood);m.box(v(STAIR.x,y-.13,z+(STAIR.z0-STAIR.z1)/n/2),.64,.2,.025,tint(plank,.8),M.wood)}
 for(const s of [-1,1])m.beam(v(STAIR.x+s*.34,-.02,STAIR.z0+.1),v(STAIR.x+s*.34,F-.12,STAIR.z1-.02),.05,.26,oak,M.wood)
 m.beam(v(hole.x1+.03,.92,STAIR.z0),v(hole.x1+.03,F+.9,STAIR.z1+.1),.055,.05,pale,M.wood);for(let i=0;i<4;i++){const f=i/4;m.rod(v(hole.x1+.03,F*f,lerp(STAIR.z0,STAIR.z1,f)),v(hole.x1+.03,F*f+.92,lerp(STAIR.z0,STAIR.z1,f)),.024,.024,oak,6,M.wood)}
 // Plaster between posts, a chair rail, and a boarded ceiling.
 for(const s of [-1,1]){m.box(v(s*(w-.07),(F+E)/2,0),.06,E-F,2*D,tint(plaster,.96),0);m.box(v(0,(F+E)/2,s*D),2*w-.1,E-F,.06,plaster,0);m.box(v(s*(w-.13),F+.09,0),.05,.18,2*D,oak,M.wood);m.box(v(0,F+.09,s*(D-.05)),2*w-.2,.18,.05,oak,M.wood)
  for(const z of [-D+.1,-1,1,D-.1])m.box(v(s*(w-.12),(F+E)/2,z),.1,E-F,.15,oak,M.wood);for(const x of [-1.9,0,1.9])m.box(v(x,(F+E)/2,s*(D-.05)),.15,E-F,.1,oak,M.wood)}
 for(let i=0;i<13;i++)m.box(v(-w+(i+.5)*2*w/13,E,0),2*w/13-.006,.05,2*D,tint(plank,.62+.3*r()),M.wood);for(const z of [-1.7,0,1.7])m.box(v(0,E-.1,z),2*w-.1,.17,.16,oak,M.wood)
 // Two shuttered windows to the street, two to the yard.
 if(!open)for(const s of [-1,1])for(const e of [-1,1]){const x=e*1.85,y=F+1.18;m.box(v(x,y,s*(D-.04)),1.02,.94,.05,oak,M.wood);for(const k of [-.24,.24]){m.box(v(x+k,y,s*(D-.075)),.42,.8,.02,0x7f97a8,M.metal);m.box(v(x+k,y,s*(D-.09)),.03,.8,.03,oak,M.wood);m.box(v(x+k,y,s*(D-.09)),.42,.03,.03,oak,M.wood)}m.box(v(x,y-.52,s*(D-.12)),1.16,.06,.18,pale,M.wood)}
 // Guests sleep with their heads to the wall.
 const bed=(x,s,c)=>m.local(at(v(x,F,s*(D-1.14)),s>0?PI:0),()=>drop(m,'bed:'+[1,c,0],v()))
 bed(-1.62,-1,cloth);bed(1.5,-1,0x4a6a5c);bed(2.8,-1,cloth);bed(-1.5,1,0x5a5f8a);bed(-.15,1,cloth);bed(1.3,1,0x9a7a3a);bed(2.7,1,0x4a6a5c)
 for(const [x,z] of [[.35,-2.45],[-2.35,2.6]]){drop(m,'crate:0.6',v(x,F,z),.2);drop(m,'candle:0.2',v(x,F+.615,z))}
 drop(m,'chest',v(2.75,F,0),-PI/2);drop(m,'stool',v(.9,F,-.2));drop(m,'stool',v(-.3,F,.1))
 m.rod(v(0,E-.1,0),v(0,E-.5,0),.012,.012,0x37343c,4,M.metal);m.loft([[E-.72,.09],[E-.5,.12]],0xffb54b,8,M.glow);m.loft([[E-.5,.16],[E-.4,.03]],0x37343c,8,M.metal)
 // The stack of the chimney warms the room on its way up.
 m.box(v(.12,(F+E)/2,-D+.45),.95,E-F,.72,0x8a5040,0);m.box(v(.12,F+1.2,-D+.83),1.06,.08,.1,oak,M.wood)
 m.box(v(.6,F+.008,0),2.6,.014,1.15,tint(cloth,.9),M.cloth);m.box(v(.6,F+.01,0),2.3,.016,.9,tint(cloth,1.35),M.cloth)
}
// Blocks for the upper storey. put(x,z,w,d,y0,y1) in the room's space.
export function upperBoxes(q,put){
 const {w,d,U}=q,T=stairOf(q),W=wellOf(q),F=upOf(q)+.056,D=d+JUT,top=F+U
 const slab=(x0,x1,z0,z1)=>put((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,F-.2,F);slab(W.x1,w,-D,D);slab(-w,W.x1,-D,T.z1-.32);slab(-w,W.x1,T.z0,D)
 for(const s of [-1,1]){put(s*w,0,.3,2*D,F,top);put(0,s*D,2*w,.3,F,top)}
 put(W.x1+.03,(T.z0+T.z1)/2,.08,T.z0-T.z1,F,F+.95);put((W.x1-w)/2,T.z0+.03,W.x1+w,.08,F,F+.95)
 const n=8;for(let i=1;i<n;i++){const z0=lerp(T.z0,T.z1,i/n),z1=lerp(T.z0,T.z1,(i+1)/n);put(T.x-.06,(z0+z1)/2,T.w*2+.2,z0-z1,0,max(.02,.056+upOf(q)*i/n-.44))}
 if(!q.custom)put(.12,-D+.45,.95,.72,F,top)
}
const own=(o,p)=>xf(o.inv??=o.mat.clone().invert(),p)
export const storeys=w=>w.town.rooms.filter(o=>rooms[o.type].U&&!o.fallen)
// The height of the stair under somebody who is on it, or null.
export function climb(w,a){
 if(w.s.zone)return null
 for(const o of storeys(w)){
  if(abs(a.x-o.mid.x)>o.hx+1||abs(a.z-o.mid.z)>o.hz+1)continue
  const q=rooms[o.type],T=stairOf(q),W=wellOf(q),L=own(o,v(a.x,o.mid.y,a.z));if(L.x>W.x1+.05||L.x<-q.w||L.z>T.z0+.05||L.z<T.z1-.42)continue
  const y=o.floor+slope(q,L.z);if(a.y>y-.55&&a.y<y+1.2)return y
 }
 for(const o of w.town.rooms)if(rooms[o.type].flight&&!o.fallen&&abs(a.x-o.mid.x)<o.hx+.6&&abs(a.z-o.mid.z)<o.hz+.6){const L=own(o,v(a.x,o.mid.y,a.z)),h=rooms[o.type].flight(L.x,L.z);if(h!=null){const y=o.floor+h;if(a.y>y-.55&&a.y<y+1.2)return y}}
 // The two stairs beside the throne.
 for(const o of w.town.rooms)if(o.type==='court'&&!o.fallen&&abs(a.x-o.mid.x)<9&&abs(a.z-o.mid.z)<11){const L=own(o,v(a.x,o.mid.y,a.z)),h=flight(L.x,L.z);if(h!=null){const y=o.floor+h;if(a.y>y-.55&&a.y<y+1.2)return y}}
 return null
}
export const isUp=(w,a)=>{for(const o of storeys(w))if(a.y>o.floor+rooms[o.type].H-.7&&a.y<o.floor+rooms[o.type].H+rooms[o.type].U+.5&&abs(a.x-o.mid.x)<o.hx+.7&&abs(a.z-o.mid.z)<o.hz+.7)return o;return null}
// ------------------------------------------------------------- people on the stair
// a.up: height is steered here, not by the land. True once the goal is reached.
export function goUp(w,a,dt,walk,o,to){
 const q=rooms[o.type],F=upOf(q),S=stairOf(q),foot=xf(o.mat,v(S.x,0,S.z0+.3))
 if(!a.up){if(!walk(w,a,dt,v(foot.x,0,foot.z),'Going up to bed',.32,1.35))return false;a.up={f:0,phase:'climb'}}
 return tread(w,a,dt,o,q,F,1,to)
}
export function comeDown(w,a,dt,o){
 const q=rooms[o.type];if(!a.up)return true
 return tread(w,a,dt,o,q,upOf(q),-1,null)
}
function tread(w,a,dt,o,q,F,dir,to){
 const s=a.up,S=stairOf(q),head=v(S.x,0,S.z1-.35),go=(p,pace)=>{const x=p.x-a.x,z=p.z-a.z,l=hypot(x,z);if(l<.07)return true;const k=min(l,pace*dt);a.x+=x/l*k;a.z+=z/l*k;a.yaw=turn(a.yaw,atan2(x,z),dt*7);a.action='walk';a.speed=pace;a.stepLength=strideOf(a,pace);a.stride+=k/a.stepLength;a.walked=true;return false}
 a.task=dir>0?'Going up to bed':'Coming downstairs'
 if(s.phase==='floor'){a.y=o.floor+F;a.perch=F;if(dir>0)return go(to,1.2);const p=xf(o.mat,head);if(go(p,1.2)){s.phase='climb';s.f=1}a.y=o.floor+F;return false}
 s.f=clamp(s.f+dir*dt/4.2);const p=xf(o.mat,v(S.x,0,lerp(S.z0+.3,S.z1-.35,s.f)));go(p,1.4);a.x=p.x;a.z=p.z;a.y=o.floor+slope(q,own(o,v(p.x,o.mid.y,p.z)).z);a.perch=a.y-o.floor;a.yaw=turn(a.yaw,atan2(...(e=>[e.x,e.z])(xf(o.mat,v(0,0,-dir)).sub(xf(o.mat,v())))),dt*8);a.walked=true
 if(dir>0&&s.f>=1)s.phase='floor';if(dir<0&&s.f<=0){a.up=null;a.perch=0;a.route=[];return true}
 return false
}
