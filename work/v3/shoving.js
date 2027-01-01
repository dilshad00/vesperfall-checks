import {v,UP,PI,xf,clamp,lerp,smooth,approach,min,max,abs,sin,cos,hypot,atan2,Matrix4,Quaternion} from './core'
import {push,orient} from './physics'
import {doorMatrix,gateMatrix} from './doors'
import {rooms} from './rooms'
import {hostile} from './citizens'
import {isBed} from './household'
import {clothAhead} from './washline'
// Whoever walks up to something puts a hand on it and pushes: doors, people, furniture and whatever
// else can move. There is no button for it. The hand on the side of the thing does it, both when it
// is wide or heavy; a hand that holds steel stays out of it. Here it is decided what is touched,
// where the palms lie and how hard they push. motion.js leads the arms there for everybody to see,
// eyehands.js for the traveller's own eyes. Hands: 0 right, 1 left.
const WIDE=1.37,HEIGHTS=[1.22,1.04,.86,.68,.52],ASIDE=.17
export const TOUCH=.62
const blankHand=()=>({k:0,want:0,x:0,y:1.1,z:.5,nx:0,nz:-1,until:0})
export const touching=w=>w.p.touch??={hands:[blankHand(),blankHand()],lean:0,twist:0,load:0,what:null,since:0}
const free=w=>{const p=w.p;return !p.seated&&!p.mount&&!p.broom&&!p.air&&!p.swim&&!p.climb&&!p.slide&&!p.dodge&&!p.swing&&!p.deed&&!w.cast&&!w.hold&&!w.timber.held&&!p.stack?.length&&!p.pull&&!p.stoop&&!p.tying&&!p.drawing&&!w.setting&&!(p.raised>.1)&&!(p.guardWeight>.15)&&!(p.scrape>.2)&&!(p.kneel>w.s.time)&&p.hp>0}
// The right hand is taken by drawn steel, bow or tool.
const rightFree=p=>p.armed===false&&p.tool<2||p.tool===19
export function stepShoving(w,dt){
 const T=touching(w),p=w.p,t=w.s.time,speed=hypot(p.vx||0,p.vz||0),able=free(w)
 for(const h of T.hands)h.want=0
 let load=0,what=null
 if(able&&speed>.7){
  const dx=p.vx/speed,dz=p.vz/speed,lx=dz,lz=-dx,see={p,t,speed,dx,dz,lx,lz,reach:.8+.05*min(speed,5.6)}
  const q=person(w,see)||door(w,see)||thing(w,see)||cloth(w,see)
  if(q){
   what=q.what;load=q.load
   const right=rightFree(p),lat=q.spots.reduce((s,c)=>s+(c.x-p.x)*lx+(c.z-p.z)*lz,0)/q.spots.length
   // One hand or two, and which: the one on the side of the thing.
   let use=q.spots.length>1?[0,1]:[lat>=(T.what!==what?.03:T.side===1?-.3:.3)?1:0];if(use.length===1)T.side=use[0]
   if(!right)use=use.includes(1)||lat>-.2?[1]:[]
   for(const j of use){
    const c=q.spots.length>1?q.spots[j]:q.spots[0],h=T.hands[j],X=c.x-p.x,Z=c.z-p.z
    // Kept in the walker's own frame, so that the palm travels with him and never swims.
    const yaw=atan2(dx,dz),s=sin(yaw),k=cos(yaw),x=clamp(X*k-Z*s,j?-.06:-.5,j?.5:.06),z=X*s+Z*k,far=hypot(X,Z),arm=q.reach||see.reach,fit=1-smooth(arm-.12,arm+.06,far)
    const q0=clamp(atan2(-(c.nx*k-c.nz*s),-(c.nx*s+c.nz*k)),-.55,.55),nx=-sin(q0),nz=-cos(q0),quick=h.k<.04?1:1-Math.exp(-17*dt)
    h.x+=(x-h.x)*quick;h.y+=(c.y-p.y-h.y)*quick;h.z+=(max(z,.34)-h.z)*quick;h.nx+=(nx-h.nx)*quick;h.nz+=(nz-h.nz)*quick;h.want=fit*(z>.1?1:0);h.until=t+(q.last||.16);h.yaw=yaw
   }
  }
 }
 for(const h of T.hands){const goal=able?h.want||(t<h.until&&speed>.3?h.k:0):0;h.k=approach(h.k,goal,goal>h.k?5.4+.3*speed:able?4.6:16,dt);if(h.k<.004)h.k=0}
 if(what!==T.what){T.what=what;T.since=t}
 T.load=approach(T.load,load,8,dt);const [r,l]=T.hands.map(h=>h.k),press=max(r,l)
 T.lean=approach(T.lean,press*(.05+.17*T.load),9,dt);T.twist=approach(T.twist,(r-l)*(.16+.12*T.load),9,dt)
 stepRighting(w);return T
}
// Heavy things are walked against, not through.
export const shoveDrag=w=>{const T=w.p.touch;return T?lerp(1,.52,T.load*max(T.hands[0].k,T.hands[1].k)):1}
// ---- people: a hand on the upper arm, and they step aside to the side they stand on.
function person(w,q){
 const {p,t,speed,dx,dz,lx,lz}=q;let best=null,d0=1.16
 for(const a of w.folk){
  if(a.hp<=0||a.fall||a.tumble||a.away||abs(a.y-p.y)>.8||hostile(w,a)||a.bound||a.tied||a.seat>=0||a.action==='sleep'||a.altar!=null||a.wrapped)continue
  const X=a.x-p.x,Z=a.z-p.z,d=hypot(X,Z),on=X*dx+Z*dz,off=X*lx+Z*lz;if(d>=d0||on<-.06||abs(off)>(w.p.touch?.what===a?.78:.56))continue;d0=d;best={a,X,Z,d,on,off}
 }
 if(!best)return null
 const {a,X,Z,d,off}=best,tall=(a.size||1),side=abs(off)>.05?Math.sign(off):a.aside||=((a.seed||0)%2>1?1:-1),nx=-X/d,nz=-Z/d,y=p.y+clamp((a.y-p.y)+1.27*tall,.72,1.34)
 if(d<.8){
  // Steps rather than slides: most of it sideways, a little of it ahead.
  const go=min(speed,3.4)*(.12+.62*smooth(.8,.54,d))*q.p.dtNow,sx=dx*.42+lx*side*.95,sz=dz*.42+lz*side*.95,l=hypot(sx,sz);a.aside=side
  if(!w.p.away)w.space.move(a,sx/l*go,sz/l*go,.24)
  if(!(a.nudged>t-1.1)){
   a.nudged=t;const hard=smooth(3.9,5.4,speed)
   if(hard>.5&&!(a.reel>t)){a.reel=t+.75;w.fx('thump',v(a.x,a.y+1.2,a.z),2)}else if(!a.gust&&!a.actionLocked)a.gust={x:sx/l,z:sz/l,born:t,strength:.24+.3*hard,hand:1}
   a.look=p.eye;w.hook?.vibrate?.(hard>.5?22:8)
  }
 }
 // The palm lies on the shoulder that is nearer, a little round the arm.
 const c=a.x+nx*.19*tall-lx*side*.05,e=a.z+nz*.19*tall-lz*side*.05
 return {what:a,load:.16,reach:.98,last:.3,spots:[{x:c,y,z:e,nx,nz}]}
}
// ---- doors: the palm stays on the planks while the leaf swings (doors.js moves it).
const inner=v(),see=(lx,lz,dx,dz)=>({lx,lz,dx,dz})
// A great gate: one hand on each leaf, or both on the one he walks against.
function gate(d,p,{lx,lz,dx,dz},reach){
 const spots=[]
 for(const j of [0,1]){
  const px=p.x+lx*(j?.24:-.24),pz=p.z+lz*(j?.24:-.24);let best=null,d0=reach+.1
  for(const s of [-1,1]){const m=gateMatrix(d,s),back=new Matrix4().copy(m).invert(),q=v(px,p.y,pz).applyMatrix4(back);if(q.x<0||q.x>WIDE+.12)continue;const side=Math.sign(q.z)||1,c=xf(m,v(clamp(q.x,.1,WIDE-.06),0,side*.045));c.y=p.y+1.24;const far=hypot(c.x-px,c.z-pz),n=v(0,0,side).transformDirection(m),on=(c.x-px)*dx+(c.z-pz)*dz;if(far<d0&&on>.05&&-(n.x*dx+n.z*dz)>.12){d0=far;best={x:c.x,y:c.y,z:c.z,nx:n.x,nz:n.z}}}
  if(best)spots[j]=best
 }
 if(!spots[0]&&!spots[1])return null
 return {what:d,load:.9,spots:spots[0]&&spots[1]?spots:[spots[0]||spots[1]]}
}
function door(w,q){
 const {p,dx,dz,lx,lz,reach}=q
 for(const d of w.doors||[]){
  if(d.room.fallen||d.gone||hypot(d.c.x-p.x,d.c.z-p.z)>2.4||abs(d.c.y-1.15-p.y)>1.2)continue
  if(rooms[d.room.type].gate){const q=gate(d,p,see(lx,lz,dx,dz),reach);if(q)return q;continue}
  const m=doorMatrix(d),back=(d.inverse=new Matrix4().copy(m).invert());inner.set(p.x,p.y,p.z).applyMatrix4(back)
  // In the frame of the leaf: x runs from the hinge to the handle, z is the side the walker is on.
  const side=Math.sign(inner.z)||1;if(inner.x<-.2||inner.x>WIDE+.35||abs(inner.z)>1.15)continue
  const along=clamp(inner.x+(inner.x<WIDE*.55?.16:0),.5,WIDE-.13),c=xf(m,v(along,1.17,side*.045)),n=v(0,0,side).transformDirection(m),X=c.x-p.x,Z=c.z-p.z,on=X*dx+Z*dz,into=-(n.x*dx+n.z*dz)
  if(on<.08||into<.12||hypot(X,Z)>reach+.1)continue
  // Once it stands wide open there is nothing left to push.
  if(abs(d.open)>1.5&&into<.5)continue
  return {what:d,load:.3,spots:[{x:c.x,y:c.y,z:c.z,nx:n.x,nz:n.z}]}
 }
 return null
}
// ---- washing on a line is held aside.
function cloth(w,{p,dx,dz,lx,lz,reach}){
 const c=clothAhead(w,p.x,p.z,dx,dz,reach);return c&&{what:c.q,load:.03,spots:[{...c,x:c.x+lx*.1,z:c.z+lz*.1,y:clamp(c.y,p.y+1.05,p.y+1.5)}]}
}
// ---- things: felt for with both hands, from the height of the chest downwards.
const origin=v(),ahead=v()
function thing(w,q){
 const L=w.loose;if(!L||w.p.away)return null
 const {p,t,speed,dx,dz,lx,lz,reach}=q,spots=[null,null];let hit=null
 if(!L.near(p.x+dx*.5,p.z+dz*.5,.75).length)return null
 ahead.set(dx,0,dz)
 for(const y of HEIGHTS){
  for(const j of [0,1]){
   if(spots[j])continue;const s=j?ASIDE:-ASIDE;origin.set(p.x+lx*s,p.y+y,p.z+lz*s);const r=L.ray(origin,ahead,reach);if(!r||hit&&r.b!==hit)continue
   const b=r.b,m=b.spec.mass;if(b.hung||b.gone||b===L.held?.b||b.lite||b.spec.carcass||m<2||r.p.y>p.y+1.5)continue
   if(isBed(b)&&w.s.actors.some(a=>a.action==='sleep'&&hypot(a.x-b.c.x,a.z-b.c.z)<1.3))continue
   hit=b;spots[j]={x:r.p.x,y:r.p.y+(y>.6?0:.04),z:r.p.z,nx:-dx,nz:-dz}
  }
  if(hit)break
 }
 if(!hit)return null
 const b=hit,m=b.spec.mass,list=spots[0]&&spots[1]&&m>=9?spots:[spots[0]&&spots[1]?((b.c.x-p.x)*lx+(b.c.z-p.z)*lz>=0?spots[1]:spots[0]):spots[0]||spots[1]],top=b.c.y+abs(b.R[4])*b.spec.size[1]/2
 // Strength: what a walking man puts behind it, more at a run. What is too heavy for that only gets leant on.
 const force=(speed>4.3?390:235)*(list.length>1?1:.72),moves=force>.3*m*9.81,far=min(...list.map(c=>hypot(c.x-p.x,c.z-p.z)))
 if(moves&&far<.64){
  L.wake(b);b.moved=true;b.owner='player'
  const going=b.vx*dx+b.vz*dz,want=min(speed,m>20?1.25:2.6);let j=clamp((want-going)*m*.55,0,force*q.p.dtNow*(1+.25*m/20))
  // At a walk heavy things are kept upright and slide; at a run, or hit high and off the middle, they go over.
  const y=speed>4.3||m<9?list[0].y:min(list[0].y,b.c.y-.16*b.spec.size[1]);for(const c of list){const e=j/list.length;push(b,c.x-b.c.x,y-b.c.y,c.z-b.c.z,dx*e,0,dz*e)}
  if(m>12&&(b.scraped||-9)<t-.5&&going>.25){b.scraped=t;w.fx('thump',v(b.c.x,p.y+.1,b.c.z),1)}
 }
 return {what:b,load:clamp(m/42,.08,1),spots:list}
}
// For the pictures: where the palms are in the world, and which way they face.
export function palmsOf(w){
 const T=w.p.touch;if(!T||!(T.hands[0].k||T.hands[1].k))return null
 const p=w.p;return {lean:T.lean,twist:T.twist,load:T.load,k:T.hands.map(h=>smooth(0,1,h.k)),at:T.hands.map(h=>{const s=sin(h.yaw||0),c=cos(h.yaw||0);return v(p.x+h.x*c+h.z*s,p.y+h.y,p.z-h.x*s+h.z*c)}),to:T.hands.map(h=>{const s=sin(h.yaw||0),c=cos(h.yaw||0),l=hypot(h.nx,h.nz)||1;return v(-(h.nx*c+h.nz*s)/l,0,-(-h.nx*s+h.nz*c)/l)})}
}

// ------------------------------------------------------------- set upright
// What has fallen over is taken with both hands and stood on its feet again.
const standing=new Set(['stool','chair','bench','table','barrel','shelf','bed','chest','orrery','oakbed','oakbench','candelabra','bigpot','oakchair','oakchest','nightstand','archshelf','oakstool','oaktable','vase','urn','weaponrack','workbench','kegstand','marketstall'])
export const fallen=b=>standing.has(b.spec.name)&&b.R[4]<.72&&b.spec.mass<=70&&!b.fire
const turned=new Quaternion()
export function setUpright(w,b){
 // It keeps the way it was facing, as far as that can be told from how it lies.
 const R=b.R,x=hypot(R[0],R[6])>hypot(R[2],R[8]),yaw=x?atan2(-R[6],R[0]):atan2(R[2],R[8]),lift=b.spec.size[1]/2
 w.loose.wake(b);w.righting={b,from:b.q.clone(),to:new Quaternion().setFromAxisAngle(UP,yaw),y0:b.c.y,lift,at:w.s.time,T:.55+.012*b.spec.mass};b.moved=true;b.owner='player';w.fx('thump',b.c,0)
}
export function stepRighting(w){
 const q=w.righting;if(!q)return;const b=q.b,u=(w.s.time-q.at)/q.T;if(b.gone||hypot(b.c.x-w.p.x,b.c.z-w.p.z)>2.9){w.righting=null;return}
 const k=smooth(0,1,min(1,u)),y=w.space.support({x:b.c.x,y:w.p.y+.2,z:b.c.z},.1)+q.lift+.012;b.q.copy(q.from).slerp(q.to,k);b.c.y=lerp(q.y0,y,k)+.1*sin(PI*min(1,u));b.vx=b.vy=b.vz=b.wx=b.wy=b.wz=0;b.still=0;orient(b);w.loose.place(b)
 const T=touching(w),p=w.p,X=b.c.x-p.x,Z=b.c.z-p.z,l=hypot(X,Z)||1,yaw=atan2(X,Z);for(const [j,h] of T.hands.entries()){if(j===0&&!rightFree(p))continue;h.yaw=yaw;h.x=(j?1:-1)*.19;h.y=clamp(b.c.y-p.y+.3*q.lift,.35,1.2);h.z=clamp(l-.22,.3,.66);h.nx=0;h.nz=-1;h.want=1;h.k=approach(h.k,1-smooth(.85,1,u),12,1/60);h.until=w.s.time}
 T.lean=max(T.lean,.3*(1-k));if(u>=1){w.righting=null;w.fx('thump',b.c,2)}
}
