import {v,Matrix4,Quaternion,clamp,min,max,abs,hypot,floor,sqrt,rng,dist,sin,cos,smooth} from './core'
import {waterNow} from './flood'
// Rigid bodies for everything that can be lifted, thrown, burnt or broken.
// A body touches the world with small spheres (points) and is touched through
// boxes. Heavy furniture that stands still is also a plain wall in the
// collision grid, so people can walk round it at no extra cost.
const SKIN=.005,G=9.81,CELL=2,REACH=2.4,cellKey=(x,z)=>floor(x/CELL)*8192+floor(z/CELL)
const turnBy=new Quaternion(),tmp=new Matrix4(),unit=v(1,1,1)
export function corners([w,h,d],r=.018){
 const out=[];for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])out.push([x*(w/2-r),y*(h/2-r),z*(d/2-r),r]);return out
}
export function makeBody(kind,spec,c,q=new Quaternion()){
 const [w,h,d]=spec.size,m=spec.mass,k=12/m
 return {kind,spec,c:v(c.x,c.y,c.z),q:q.clone(),vx:0,vy:0,vz:0,wx:0,wy:0,wz:0,im:1/m,ix:k/(h*h+d*d),iy:k/(w*w+d*d),iz:k/(w*w+h*h),
  R:new Float64Array(9),sleep:true,still:0,rad:hypot(w,h,d)/2,hp:spec.hp??20,age:0,cell:null,box:null}
}
export function orient(b){
 const {x,y,z,w}=b.q,R=b.R
 R[0]=1-2*(y*y+z*z);R[1]=2*(x*y-z*w);R[2]=2*(x*z+y*w)
 R[3]=2*(x*y+z*w);R[4]=1-2*(x*x+z*z);R[5]=2*(y*z-x*w)
 R[6]=2*(x*z-y*w);R[7]=2*(y*z+x*w);R[8]=1-2*(x*x+y*y)
}
const spinX=(b,x,y,z)=>{const R=b.R,a=(R[0]*x+R[3]*y+R[6]*z)*b.ix,c=(R[1]*x+R[4]*y+R[7]*z)*b.iy,e=(R[2]*x+R[5]*y+R[8]*z)*b.iz;S0=R[0]*a+R[1]*c+R[2]*e;S1=R[3]*a+R[4]*c+R[5]*e;S2=R[6]*a+R[7]*c+R[8]*e}
let S0=0,S1=0,S2=0
export function push(b,rx,ry,rz,jx,jy,jz){
 b.vx+=jx*b.im;b.vy+=jy*b.im;b.vz+=jz*b.im
 spinX(b,ry*jz-rz*jy,rz*jx-rx*jz,rx*jy-ry*jx);b.wx+=S0;b.wy+=S1;b.wz+=S2
}
const inverseMass=(b,rx,ry,rz,nx,ny,nz)=>{
 const tx=ry*nz-rz*ny,ty=rz*nx-rx*nz,tz=rx*ny-ry*nx;spinX(b,tx,ty,tz)
 return b.im+S0*tx+S1*ty+S2*tz
}
// Closest surface of a body's boxes to a sphere. Writes into hit.
const hit={d:0,x:0,y:0,z:0}
export function touchBox(b,px,py,pz,r){
 const R=b.R,x=px-b.c.x,y=py-b.c.y,z=pz-b.c.z
 if(x*x+y*y+z*z>(b.rad+r+.02)**2)return false
 const lx=R[0]*x+R[3]*y+R[6]*z,ly=R[1]*x+R[4]*y+R[7]*z,lz=R[2]*x+R[5]*y+R[8]*z
 let best=0,nx=0,ny=0,nz=0
 for(const [cx,cy,cz,hx,hy,hz] of b.spec.boxes){
  const ax=lx-cx,ay=ly-cy,az=lz-cz
  const qx=ax-clamp(ax,-hx,hx),qy=ay-clamp(ay,-hy,hy),qz=az-clamp(az,-hz,hz),l=qx*qx+qy*qy+qz*qz
  if(l>=r*r)continue
  let depth,ux=0,uy=0,uz=0
  if(l>1e-12){const s=sqrt(l);depth=r-s;ux=qx/s;uy=qy/s;uz=qz/s}
  else{
   const ex=hx-abs(ax),ey=hy-abs(ay),ez=hz-abs(az)
   if(ey<=ex&&ey<=ez){depth=ey+r;uy=ay<0?-1:1}else if(ex<=ez){depth=ex+r;ux=ax<0?-1:1}else{depth=ez+r;uz=az<0?-1:1}
  }
  if(depth>best){best=depth;nx=ux;ny=uy;nz=uz}
 }
 if(!best)return false
 hit.d=best;hit.x=R[0]*nx+R[1]*ny+R[2]*nz;hit.y=R[3]*nx+R[4]*ny+R[5]*nz;hit.z=R[6]*nx+R[7]*ny+R[8]*nz
 return hit
}
// The top of a body as it lies. Low wreckage is walked over, not round.
const low=b=>b.c.y+(abs(b.R[3])*b.spec.size[0]+abs(b.R[4])*b.spec.size[1]+abs(b.R[5])*b.spec.size[2])/2
export class Loose{
 constructor(w){this.w=w;this.bodies=[];this.grid=new Map();this.ids=new Map();this.next=1;this.held=null;this.tick=0;this.awake=0;this.loosened=0}
 add(b,id=null){
  b.id=id??'x'+this.next++;orient(b);this.bodies.push(b);this.ids.set(b.id,b);this.place(b)
  // Fresh wreckage is about to fly. It must not leave a block where it broke off.
  if(b.spec.scrap&&['slab','beam','block'].includes(b.spec.name))b.lite=true
  if(b.sleep&&(!b.spec.scrap||b.moved))this.settle(b);return b
 }
 place(b){
  const k=cellKey(b.c.x,b.c.z);if(k===b.cell)return
  if(b.cell!=null){const l=this.grid.get(b.cell),i=l.indexOf(b);if(i>=0)l.splice(i,1)}
  b.cell=k;const l=this.grid.get(k);if(l)l.push(b);else this.grid.set(k,[b])
 }
 remove(b){
  if(b.gone)return;b.gone=true;this.unwall(b)
  const l=this.grid.get(b.cell),i=l?l.indexOf(b):-1;if(i>=0)l.splice(i,1)
  const j=this.bodies.indexOf(b);if(j>=0)this.bodies.splice(j,1);this.ids.delete(b.id);if(this.held?.b===b)this.held=null
 }
 near(x,z,r=.5){
  const out=[],a=floor((x-r-REACH)/CELL),b=floor((x+r+REACH)/CELL),c=floor((z-r-REACH)/CELL),d=floor((z+r+REACH)/CELL)
  for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){const l=this.grid.get(i*8192+j);if(l)for(const o of l){const dx=o.c.x-x,dz=o.c.z-z,m=r+o.rad;if(dx*dx+dz*dz<m*m)out.push(o)}}
  return out
 }
 // Standing furniture becomes part of the walking map.
 settle(b){
  if(b.box||b.spec.mass<14||b.hung||b.lite&&(b.spec.mass<420||low(b)<this.w.land.floor(b.c.x,b.c.z)+.8))return
  const R=b.R,[w,h,d]=b.spec.size,e=[0,3,6].map(i=>(abs(R[i])*w+abs(R[i+1])*h+abs(R[i+2])*d)/2),t=this.w.town
  b.box={id:'thing',room:b.room,body:b,furniture:true,x:b.c.x,z:b.c.z,minX:b.c.x-e[0],maxX:b.c.x+e[0],minZ:b.c.z-e[2],maxZ:b.c.z+e[2],y0:b.c.y-e[1],y1:b.moved||!b.spec.wall?b.c.y+e[1]:b.c.y-e[1]+b.spec.wall}
  t.boxes.push(b.box);t.revision=(t.revision||0)+1;t.small=(t.small||0)+1
 }
 unwall(b){if(!b.box)return;const t=this.w.town;t.boxes=t.boxes.filter(o=>o!==b.box);t.revision=(t.revision||0)+1;t.small=(t.small||0)+1;b.box=null}
 wake(b){
  if(!b.sleep){b.still=0;b.adrift=null;b.calm=0;return}
  b.sleep=false;b.adrift=null;b.calm=0;b.still=0;b.moved=true;b.hung=false;this.unwall(b)
  // Whatever leans on it or stands on it is free to fall as well.
  for(const o of this.near(b.c.x,b.c.z,b.rad)){
   if(o===b||!o.sleep||!(b.rad>o.rad*1.8||o.c.y>b.c.y+b.spec.size[1]*.3)||!this.touching(o,b)&&!this.touching(b,o))continue
   // A whole bookcase can fall at once. Past a limit the smallest pieces are lost.
   if(o.rad<.2&&this.loosened>210)this.remove(o);else{this.loosened++;this.wake(o)}
  }
 }
 touching(o,b){
  const t=.035,R=o.R
  if(o.c.distanceTo(b.c)>o.rad+b.rad+t)return false
  for(const [x,y,z,r] of o.spec.points)if(touchBox(b,o.c.x+R[0]*x+R[1]*y+R[2]*z,o.c.y+R[3]*x+R[4]*y+R[5]*z,o.c.z+R[6]*x+R[7]*y+R[8]*z,r+t))return true
  return false
 }
 kick(b,p,x,y,z){this.wake(b);push(b,p.x-b.c.x,p.y-b.c.y,p.z-b.c.z,x,y,z)}
 // First body along a view ray.
 ray(o,d,far=3,skip=null){
  let best=null,t0=far
  const n=max(1,Math.ceil(far/2.5)),seen=new Set()
  for(let i=0;i<=n;i++)for(const b of this.near(o.x+d.x*far*i/n,o.z+d.z*far*i/n,1.3)){
   if(b===skip||seen.has(b))continue;seen.add(b)
   const x=b.c.x-o.x,y=b.c.y-o.y,z=b.c.z-o.z,along=x*d.x+y*d.y+z*d.z
   if(along<-b.rad||along>t0+b.rad||x*x+y*y+z*z-along*along>(b.rad+.05)**2)continue
   const R=b.R,l=(a,c,e)=>[R[0]*a+R[3]*c+R[6]*e,R[1]*a+R[4]*c+R[7]*e,R[2]*a+R[5]*c+R[8]*e],s=l(-x,-y,-z),q=l(d.x,d.y,d.z),ease=b.rad<.3?.035:.012
   for(const [cx,cy,cz,hx,hy,hz] of b.spec.boxes){
    let a=0,e=t0
    for(const [p,u,h] of [[s[0]-cx,q[0],hx+ease],[s[1]-cy,q[1],hy+ease],[s[2]-cz,q[2],hz+ease]]){
     if(abs(u)<1e-8){if(abs(p)>h){a=9e9;break}continue}
     let m=(-h-p)/u,n=(h-p)/u;if(m>n)[m,n]=[n,m];a=max(a,m);e=min(e,n)
    }
    if(a<=e&&a<t0){t0=a;best=b}
   }
  }
  return best?{b:best,t:t0,p:v(o.x+d.x*t0,o.y+d.y*t0,o.z+d.z*t0)}:null
 }
 contacts(b,out){
  // Wreckage in flight takes no notice of other wreckage in flight. It lands on
  // the ground, on walls, on furniture and on slabs that already lie still.
  const w=this.w,R=b.R;let near=this.near(b.c.x,b.c.z,b.rad);if(b.lite){near=near.filter(o=>o!==b&&(o.lite?o.sleep&&o.rad>.55&&o.c.y<b.c.y+.2:o.spec.mass>9)&&o.c.distanceTo(b.c)<o.rad+b.rad);if(near.length>5){near.sort((p,q)=>q.rad-p.rad);near.length=5}}
  // What is near is gathered once for the whole body, and high in the air nobody asks for the ground.
  const cx=b.c.x,cy=b.c.y,cz=b.c.z,far=b.rad+SKIN,walls=[];for(const s of w.space.around(cx,cz,far)){if(s.body)continue;if(s.rad?s.y>cy+far||s.y+s.h<cy-far||(s.x-cx)**2+(s.z-cz)**2>(s.rad+far)**2:s.y0>cy+far||s.y1<cy-far||s.minX>cx+far||s.maxX<cx-far||s.minZ>cz+far||s.maxZ<cz-far)continue;walls.push(s)}
  const high=cy-b.rad>w.land.floor(cx,cz)+b.rad*2+.9;if(high&&!walls.length&&!near.length)return
  for(const [x,y,z,r] of b.spec.points){
   const rx=R[0]*x+R[1]*y+R[2]*z,ry=R[3]*x+R[4]*y+R[5]*z,rz=R[6]*x+R[7]*y+R[8]*z,px=b.c.x+rx,py=b.c.y+ry,pz=b.c.z+rz
   const h=high?-99:w.land.floor(px,pz)
   if(py-r<h+SKIN){
    const n=w.land.deck(px,pz)==null?w.land.slope(px,pz):v(0,1,0)
    out.push({a:b,o:null,nx:n.x,ny:n.y,nz:n.z,rx,ry:ry-r,rz,pen:(h+r-py)*n.y,mu:.62})
   }
   for(const s of walls){
    if(!s.rad&&(px+r+SKIN<s.minX||px-r-SKIN>s.maxX||pz+r+SKIN<s.minZ||pz-r-SKIN>s.maxZ))continue
    const q=w.space.contactSphere(v(px,py,pz),r+SKIN,s)
    if(q)out.push({a:b,o:null,wall:s,nx:q.n.x,ny:q.n.y,nz:q.n.z,rx:rx-q.n.x*r,ry:ry-q.n.y*r,rz:rz-q.n.z*r,pen:min(q.d-SKIN,.12),mu:.5})
   }
   for(const o of near){
    if(o===b)continue
    const q=touchBox(o,px,py,pz,r+SKIN)
    if(q)out.push({a:b,o,nx:q.x,ny:q.y,nz:q.z,rx:rx-q.x*r,ry:ry-q.y*r,rz:rz-q.z*r,qx:px-q.x*r-o.c.x,qy:py-q.y*r-o.c.y,qz:pz-q.z*r-o.c.z,pen:min(q.d-SKIN,.1),mu:.5})
   }
  }
  // Corners of sleeping things against this body. Awake ones do it themselves.
  for(const o of near){
   if(o===b||!o.sleep||o.rad>b.rad*2.5||b.lite)continue
   const Q=o.R
   for(const [x,y,z,r] of o.spec.points){
    const qx=Q[0]*x+Q[1]*y+Q[2]*z,qy=Q[3]*x+Q[4]*y+Q[5]*z,qz=Q[6]*x+Q[7]*y+Q[8]*z,px=o.c.x+qx,py=o.c.y+qy,pz=o.c.z+qz,q=touchBox(b,px,py,pz,r+SKIN)
    if(q)out.push({a:o,o:b,flip:true,nx:q.x,ny:q.y,nz:q.z,rx:qx-q.x*r,ry:qy-q.y*r,rz:qz-q.z*r,qx:px-q.x*r-b.c.x,qy:py-q.y*r-b.c.y,qz:pz-q.z*r-b.c.z,pen:min(q.d-SKIN,.1),mu:.5})
   }
  }
 }
 solve(list,dt){
  for(const c of list){
   const {a,o}=c,A=a.sleep?0:1,O=o&&!o.sleep?1:0
   c.A=A;c.O=O;c.j=0;c.tx=c.ty=c.tz=0
   const k=(A?inverseMass(a,c.rx,c.ry,c.rz,c.nx,c.ny,c.nz):0)+(O?inverseMass(o,c.qx,c.qy,c.qz,c.nx,c.ny,c.nz):0)
   c.k=k>1e-9?1/k:0
   // Friction turns tall things far more easily than it slides them.
   const f=(A?a.im+(c.rx*c.rx+c.ry*c.ry+c.rz*c.rz)*max(a.ix,a.iy,a.iz):0)+(O?o.im+(c.qx*c.qx+c.qy*c.qy+c.qz*c.qz)*max(o.ix,o.iy,o.iz):0);c.f=f>1e-9?1/f:0
   const vn=this.normal(c);c.in=vn
   c.goal=c.pen<0?c.pen/dt:vn<-1.1?-vn*(a.spec.bounce??.18):0
  }
  for(let pass=0,all=list.length>300?4:9;pass<all;pass++)for(let i=0;i<list.length;i++){
   const c=list[pass%2?list.length-1-i:i];if(!c.k)continue
   const {a,o,nx,ny,nz}=c
   let j=(c.goal-this.normal(c))*c.k;const old=c.j;c.j=max(0,old+j);j=c.j-old
   if(j){if(c.A)push(a,c.rx,c.ry,c.rz,nx*j,ny*j,nz*j);if(c.O)push(o,c.qx,c.qy,c.qz,-nx*j,-ny*j,-nz*j)}
   if(!c.j)continue
   const n=this.normal(c),x=dvx-nx*n,y=dvy-ny*n,z=dvz-nz*n
   let tx=c.tx-x*c.f,ty=c.ty-y*c.f,tz=c.tz-z*c.f;const l=hypot(tx,ty,tz),cap=c.mu*c.j;if(l>cap){const s=cap/l;tx*=s;ty*=s;tz*=s}
   const ex=tx-c.tx,ey=ty-c.ty,ez=tz-c.tz;c.tx=tx;c.ty=ty;c.tz=tz
   if(c.A)push(a,c.rx,c.ry,c.rz,ex,ey,ez);if(c.O)push(o,c.qx,c.qy,c.qz,-ex,-ey,-ez)
  }
 }
 normal(c){
  const {a,o}=c
  dvx=dvy=dvz=0
  if(c.A){dvx=a.vx+a.wy*c.rz-a.wz*c.ry;dvy=a.vy+a.wz*c.rx-a.wx*c.rz;dvz=a.vz+a.wx*c.ry-a.wy*c.rx}
  if(c.O){dvx-=o.vx+o.wy*c.qz-o.wz*c.qy;dvy-=o.vy+o.wz*c.qx-o.wx*c.qz;dvz-=o.vz+o.wx*c.qy-o.wy*c.qx}
  return dvx*c.nx+dvy*c.ny+dvz*c.nz
 }
 // What flies on the second core (millhand.js) is only fetched here; all else is solved here.
 step(dt){
  const hand=this.hand,far=hand?hand.take():null;this.local(dt);if(!hand)return
  if(far.length){this.live=this.live.concat(far);this.awake=this.loosened=this.live.length}hand.tell();hand.give()
 }
 local(dt){
  this.tick++
  const all=this.live=this.bodies.filter(b=>!b.sleep&&!b.mill),live=[];let idle=0;for(const b of all)if(b.adrift&&this.drift(b,dt))idle++;else live.push(b)
  if(live.length>(this.w.heavy?36:70))for(const b of live)b.lite=true;this.awake=this.loosened=all.length
  if(!live.length)return
  let fast=0;for(const b of live)fast=max(fast,hypot(b.vx,b.vy,b.vz)+hypot(b.wx,b.wy,b.wz)*b.rad*.5)
  const w=this.w,crowd=live.length>64,n=crowd?fast>9?2:1:fast>5?3:fast>1.2||live.length<24?2:1,h=dt/n
  for(let i=0;i<n;i++)this.sub(live,h)
  for(const b of live){
   if(b.gone)continue
   b.age+=dt
   // Something that has gone nowhere for a second or so is at rest, whatever it spins like.
   if(b.age>8&&(this.tick&63)===0)b.was=b.c.clone()
   const v2=b.vx*b.vx+b.vy*b.vy+b.vz*b.vz,w2=b.wx*b.wx+b.wy*b.wy+b.wz*b.wz
   if(v2<.018&&w2<.09&&b.touched&&this.held?.b!==b)b.still+=dt;else b.still=0
   if(b.still>.45&&!(b.calm>0)||b.age>5&&b.touched&&v2<.06&&w2<.5||b.age>9&&b.touched&&v2<.12&&b.c.distanceTo(b.was||(b.was=b.c.clone()))<.12||b.spec.scrap&&b.touched&&(b.age>3.5&&v2<.05&&w2<.6||b.age>7&&v2<.4)||b.lite&&b.touched&&(b.age>1.2&&v2<.12&&w2<.8||b.age>3&&v2<.5)){b.sleep=true;if(!b.spec.scrap)b.lite=false;b.age=0;b.vx=b.vy=b.vz=b.wx=b.wy=b.wz=0;this.settle(b)}
   if(b.c.y<-14)this.remove(b)
   // What floats quietly needs no solver any more, see drift().
   else if(!b.sleep&&b.afloat&&b.wet&&w.s.time-b.wet<.1&&this.held?.b!==b){const q=b.afloat,x=b.vx-q.fx,z=b.vz-q.fz;if(x*x+b.vy*b.vy+z*z<.02&&w2<.3&&hypot(q.fx,q.fz)<.7&&w.land.floor(b.c.x,b.c.z)<b.c.y-(abs(b.R[3])*b.spec.size[0]+abs(b.R[4])*b.spec.size[1]+abs(b.R[5])*b.spec.size[2])*.5-.015)b.calm=(b.calm||0)+dt;else b.calm=0;if(b.calm>.3){b.adrift={y:b.c.y-q.y,x:b.vx,z:b.vz,t:0,turn:this.tick*5+all.indexOf(b)&7,bob:b.c.x*3+b.c.z*5,q};b.calm=0;b.still=0}}
  }
 }
 // Calm water carries its load without a fight: such a body rides on the surface,
 // goes with the current and turns a little. Walls and neighbours are felt eight
 // times a second, or three times where nothing moves. A push, a blow, a hand or a real current wakes the full physics.
 drift(b,dt){
  const w=this.w,a=b.adrift;if(abs(b.vx-a.x)+abs(b.vz-a.z)+abs(b.vy)>.1||this.held?.b===b||b.fire){b.adrift=null;return false}
  const beat=a.t++;if(!beat||(beat+a.turn)%(abs(a.x)+abs(a.z)<.05&&!a.wall?24:8)===0){
   const q=waterNow(b.c.x,b.c.z),low=b.spec.size[1]*.5;if(!q||hypot(q.fx,q.fz)>.8||abs(q.y-a.q.y)>.12||w.land.floor(b.c.x,b.c.z)>q.y+a.y-low+.02&&w.land.floor(b.c.x,b.c.z)>b.c.y-low*.6){b.adrift=null;return false}
   a.q=q;let sx=0,sy=0,sz=0;const l=this.found??=[];l.length=0;this.contacts(b,l)
   for(const c of l){if(c.pen<.004)continue;if(c.a!==b){continue}const o=c.o;if(o&&!o.sleep&&!o.adrift&&hypot(o.vx-b.vx,o.vz-b.vz)>.35){b.adrift=null;return false}const k=o&&o.adrift?.3:.5;sx+=c.nx*c.pen*k;sy+=c.ny*c.pen*k;sz+=c.nz*c.pen*k}
   const s=hypot(sx,sz),m=s>.03?.03/s:1;a.px=sx*m/8;a.pz=sz*m/8;const wall=s>.004;a.wall=wall;a.fx=wall?0:q.fx;a.fz=wall?0:q.fz
  }
  const k=1-Math.exp(-2*dt);a.x+=(a.fx-a.x)*k;a.z+=(a.fz-a.z)*k;b.vx=a.x;b.vz=a.z;b.vy=0
  b.c.x+=a.x*dt+a.px;b.c.z+=a.z*dt+a.pz;b.c.y+=(a.q.y+a.y+.006*sin(w.s.time*1.9+a.bob)-b.c.y)*(1-Math.exp(-5*dt))
  b.wx*=.98;b.wz*=.98;b.wy=b.wy*.995+.0004*sin(w.s.time*.31+a.bob);const e=turnBy.set(b.wx*dt*.5,b.wy*dt*.5,b.wz*dt*.5,0).multiply(b.q);b.q.x+=e.x;b.q.y+=e.y;b.q.z+=e.z;b.q.w+=e.w;b.q.normalize()
  b.wet=w.s.time;b.touched=true;b.age+=dt;orient(b);this.place(b);return true
 }
 sub(live,h){
  const w=this.w,list=[]
  for(const b of live){
   if(b.gone||b.sleep)continue
   b.vy-=G*h
   const l=hypot(b.vx,b.vy,b.vz);if(l>24){const s=24/l;b.vx*=s;b.vy*=s;b.vz*=s}
   const s=hypot(b.wx,b.wy,b.wz);if(s>18){const k=18/s;b.wx*=k;b.wy*=k;b.wz*=k}
   const pool=w.s.zone?null:waterNow(b.c.x,b.c.z),low=b.spec.size[1]*.5
   if(pool&&b.c.y-low<pool.y&&w.land.floor(b.c.x,b.c.z)<pool.y-.05){
    // Wood floats and drifts with the current. Iron and stone sink slowly.
    if(!b.wet||w.s.time-b.wet>.5){const s=hypot(b.vx,b.vy,b.vz);if(s>1.2&&this.onSplash)this.onSplash(b,pool.y,s)}
    const deep=clamp((pool.y-b.c.y)/(b.spec.size[1]*.6+.1)+.3),k=b.spec.float?1.75:.45;b.vy+=G*h*k*deep;const drag=Math.exp(-2.6*h*deep);b.vx=pool.fx+(b.vx-pool.fx)*drag;b.vy*=drag;b.vz=pool.fz+(b.vz-pool.fz)*drag;b.wx*=drag;b.wy*=drag;b.wz*=drag;b.wet=w.s.time;b.touched=true;b.afloat=b.spec.float&&deep<1?pool:null
   }
   b.touched=!!b.wet&&w.s.time-b.wet<.1
   this.contacts(b,list)
  }
  this.solve(list,h)
  // Overlap is removed by moving bodies, not by adding speed, so piles stay calm.
  for(const c of list){
   if(c.pen<.002||!c.k)continue
   const m=(c.A?c.a.im:0)+(c.O?c.o.im:0),k=(c.pen-.0015)*.22/m
   if(c.A){const u=k*c.a.im;c.a.c.x+=c.nx*u;c.a.c.y+=c.ny*u;c.a.c.z+=c.nz*u}
   if(c.O){const u=k*c.o.im;c.o.c.x-=c.nx*u;c.o.c.y-=c.ny*u;c.o.c.z-=c.nz*u}
  }
  for(const c of list){
   if(!c.j)continue
   const {a,o}=c;if(c.A)a.touched=true;if(c.O)o.touched=true
   if(o&&(!c.A||!c.O)){const q=c.A?o:a;if(q.sleep&&!q.gone){
    // Two pieces wedged into each other may not wake one another for ever.
    if(c.j*q.im>.24&&c.in<-.3){q.wedged=0;this.wake(q,c)}else if(c.pen>.06&&(q.wedged=(q.wedged||0)+1)<6)this.wake(q,c)}}
   if(c.in<-2.1&&this.onHit)this.onHit(c,-c.in)
  }
  const q=new Quaternion()
  for(const b of live){
   if(b.gone||b.sleep)continue
   b.c.x+=b.vx*h;b.c.y+=b.vy*h;b.c.z+=b.vz*h
   q.set(b.wx*h*.5,b.wy*h*.5,b.wz*h*.5,0).multiply(b.q);b.q.x+=q.x;b.q.y+=q.y;b.q.z+=q.z;b.q.w+=q.w;b.q.normalize()
   const d=b.touched?Math.exp(-1.1*h):Math.exp(-.12*h),e=b.touched?Math.exp(-(b.still>.05||hypot(b.vx,b.vy,b.vz)<.12?9:2.4)*h):Math.exp(-.4*h);b.vx*=d;b.vz*=d;b.wx*=e;b.wy*=e;b.wz*=e
   orient(b);this.place(b)
  }
 }
 // A walking person nudges light things and is stopped by heavy ones.
 shoulder(a,dx,dz,r=.26){
  const turn=this.turn=(this.turn||0)+1
  for(const b of this.near(a.x+dx,a.z+dz,r)){
   if(b.box||this.held?.b===b||b.c.y>a.y+2.1||b.c.y+b.rad<a.y+.1||b.lite&&(b.rad<.5||b.sleep&&low(b)<a.y+.8))continue
   for(const y of [.22,.75,1.3]){
    const q=touchBox(b,a.x+dx,a.y+y,a.z+dz,r);if(!q)continue
    const l=hypot(q.x,q.z);if(l<.25)continue
    const nx=q.x/l,nz=q.z/l,d=min(q.d,.09),into=max(0,-(dx*nx+dz*nz))
    // Whoever keeps leaning on a wedged slab pushes harder, and squeezes past after a second.
    if(b.lite&&into>.004){b.lean=turn-(b.leant||-99)<20?(b.lean||0)+1:1;b.leant=turn}else if(b.lite&&turn-(b.leant||-99)>=20)b.lean=0
    const lean=b.lite?smooth(35,80,b.lean||0):0,heavy=b.lite?clamp(b.spec.mass/260,.06,.62)*(1-lean):clamp(b.spec.mass/45,.06,1)
    // A slab in the way is pushed at the shoulder, and topples.
    if(b.lite&&b.spec.mass>=60&&into>0){this.wake(b);b.vx-=nx*(.16+.2*lean);b.vz-=nz*(.16+.2*lean);b.wx-=nz*.2;b.wz+=nx*.2}
    // What the hands push already (shoving.js) is not knocked over by the chest as well.
    const inHands=a.touch?.what===b&&b.spec.mass>=12&&hypot(a.vx||0,a.vz||0)<4.3
    if(b.spec.mass<60&&!inHands){this.wake(b);const s=(into*60*.9+d*4)*(1-heavy*.55);b.vx-=nx*s*.35;b.vz-=nz*s*.35;b.wx-=nz*s*.3;b.wz+=nx*s*.3}
    dx+=nx*(d+into)*heavy;dz+=nz*(d+into)*heavy;break
   }
  }
  return [dx,dz]
 }
 support(a,r,ground,through=false){
  for(const b of this.near(a.x,a.z,r)){
   if(b.box||this.held?.b===b||b.spec.mass<14||through&&b.lite)continue
   const top=this.top(b,a.x,a.z,r*.6);if(top!=null&&top>ground&&top<=a.y+(b.lite?.82:.16))ground=top
  }
  return ground
 }
 top(b,x,z,r=0){
  let y=null
  for(let h=b.c.y+b.rad,i=0;i<24;i++,h-=b.rad/12){if(touchBox(b,x,h,z,.02+r*.2)&&hit.y>.72){y=h;break}}
  return y
 }
 matrix(b,out=new Matrix4()){return out.compose(b.c,b.q,unit)}
}
let dvx=0,dvy=0,dvz=0
