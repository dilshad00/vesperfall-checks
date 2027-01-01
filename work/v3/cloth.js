import {v,xf,add,sub,mix,clamp,lerp,max,min,abs,sin,cos,hypot,sqrt,smooth,rgb,tint,PI,TAU} from './core'
import {Mesh,MAT as M} from './mesh'
// Real cloth. A sheet of points held together by threads, pinned along its
// upper edge, pushed by the wind it moves through, and kept outside the body
// by capsules round the trunk, head and limbs. One sheet costs about 0.15 ms.
const G=9.81,STEP=1/65
export class Sheet{
 // cols x rows points. spot(u,w) gives the cut in metres, flat: u across -1..1, w down 0..1.
 constructor(cols,rows,spot,paint,{thick=.022,trim=null}={}){
  const n=cols*rows;Object.assign(this,{cols,rows,n,thick});this.p=new Float64Array(n*3);this.o=new Float64Array(n*3);this.links=[];this.flat=[]
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)this.flat.push(spot(i/(cols-1)*2-1,j/(rows-1)))
  const link=(a,b,k)=>this.links.push(a,b,this.flat[a].distanceTo(this.flat[b]),k),id=(i,j)=>j*cols+i
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   if(j)link(id(i,j-1),id(i,j),1);if(i)link(id(i-1,j),id(i,j),1)
   if(i&&j){link(id(i-1,j-1),id(i,j),.35);link(id(i,j-1),id(i-1,j),.35)}
   // Every second point: the cloth resists a sharp fold, softly.
   if(j>1)link(id(i,j-2),id(i,j),.26);if(i>1)link(id(i-2,j),id(i,j),.1);if(j>3)link(id(i,j-4),id(i,j),.1)
  }
  this.across=Float64Array.from(this.flat,(q,k)=>k%cols?q.distanceTo(this.flat[k-1])*1.12:9);this.down=Float64Array.from(this.flat,(q,k)=>k>=cols?q.distanceTo(this.flat[k-cols])*1.05:9)
  this.LA=Uint16Array.from(this.links.filter((_,i)=>i%4===0),x=>x*3);this.LB=Uint16Array.from(this.links.filter((_,i)=>i%4===1),x=>x*3);this.LL=Float64Array.from(this.links.filter((_,i)=>i%4===2));this.LK=Float64Array.from(this.links.filter((_,i)=>i%4===3))
  // The same threads without those that lie wholly in the seam, and every point's neighbours, worked out once.
  const inner=[];for(let e=0;e<this.LA.length;e++)if(this.LB[e]>=cols*3)inner.push(e);this.IA=Uint16Array.from(inner,e=>this.LA[e]);this.IB=Uint16Array.from(inner,e=>this.LB[e]);this.IL=Float64Array.from(inner,e=>this.LL[e]);this.IK=Float64Array.from(inner,e=>this.LK[e])
  this.near4=new Uint16Array(n*4);for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const k=(j*cols+i)*4;this.near4[k]=(j*cols+max(0,i-1))*3;this.near4[k+1]=(j*cols+min(cols-1,i+1))*3;this.near4[k+2]=(max(0,j-1)*cols+i)*3;this.near4[k+3]=(min(rows-1,j+1)*cols+i)*3}
  // The drawn cloth is finer than the net of points, smoothed between them.
  const F=this.fine=2,W=this.W=(cols-1)*F+1,H=this.H=(rows-1)*F+1,m=this.mesh=new Mesh();this.sides=2;m.live=1
  for(let side=0;side<2;side++)for(let j=0;j<H;j++)for(let i=0;i<W;i++){const u=i/(W-1)*2-1,w=j/(H-1),c=paint(u,w,side);m.vertex(v(0,0,0),v(0,0,1),c,M.cloth,1,0)}
  for(let side=0;side<2;side++)for(let j=1;j<H;j++)for(let i=1;i<W;i++){const o=side*W*H,a=o+(j-1)*W+i-1,b=a+1,c=a+W,d=c+1;if(side)m.i.push(a,b,c,b,d,c);else m.i.push(a,c,b,b,c,d)}
  m.pack();this.time=null
 }
 // pins: world positions of the upper edge. caps: [ax,ay,az,bx,by,bz,ra,rb]. air: wind in m/s.
 // Thrown down flat (or from hip height, crumpled) without anybody in it.
 lay(x,y,z,yaw,time,fresh){
  const {p,o,cols,rows,flat}=this,c=cos(yaw),s=sin(yaw);this.free=true;this.laid=time
  for(let k=0;k<this.n;k++){const q=flat[k],u=q.x*(fresh?.52:.6),w=(-q.y-.6)*(fresh?.42:.5),i=k%cols,j=(k/cols)|0;p[k*3]=o[k*3]=x+u*c+w*s;p[k*3+1]=o[k*3+1]=y+.16*sin(i*1.9)+.14*sin(j*1.5+i*.8);p[k*3+2]=o[k*3+2]=z-u*s+w*c}
  this.time=time;this.pin=null
 }
 // blocks: walls, posts and trunks near by, as space.js keeps them.
 // calm: whoever fights whirls about, and wool is too heavy to stand upright in the air for that.
 step(time,pins,caps,ground,air,flutter=1,blocks=null,calm=0){
  if(this.free&&time-this.laid>2.6){if(!this.mesh.stamp)this.weave();return this.mesh}
  const {p,o,n,cols,rows}=this,free=this.free,edge=free?0:cols*3,fresh=!free&&(this.time==null||time<this.time||time-this.time>1.5||this.pin&&this.pin[0].distanceToSquared(pins[0])>4)
  if(fresh){
   // Hang it straight down behind the shoulders and let it settle.
   const c=pins[(cols-1)>>1],A=pins[0],Z=pins[cols-1],back=v(c.x-(A.x+Z.x)/2,0,c.z-(A.z+Z.z)/2).normalize(),out=caps.broom?.96:.16,fall=caps.broom?.25:1
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const k=(j*cols+i)*3,q=pins[i],L=this.flat[j*cols+i].y;p[k]=o[k]=q.x-back.x*L*out;p[k+1]=o[k+1]=q.y+L*fall;p[k+2]=o[k+2]=q.z-back.z*L*out}
   this.time=time-.4;this.pin=pins.map(q=>q.clone())
  }
  let left=min(.4,time-this.time),t=time-left;const count=max(1,Math.ceil(left/STEP)),h=left/count,from=this.pin
  // The cloth travels with its wearer; what is left of the speed it feels as wind.
  const mid=(cols-1)>>1,ride=.72,cx=free?0:(pins[mid].x-from[mid].x)/count*ride,cy=free?0:(pins[mid].y-from[mid].y)/count*ride*.6,cz=free?0:(pins[mid].z-from[mid].z)/count*ride
  const firm=caps.filter(c=>!c[8]),near4=this.near4
  if(left>1e-5)for(let s=1;s<=count;s++){
   if(!free)for(let k=cols*3;k<n*3;k+=3){p[k]+=cx;o[k]+=cx;p[k+1]+=cy;o[k+1]+=cy;p[k+2]+=cz;o[k+2]+=cz}
   t+=h;const f=s/count,damp=Math.exp(-(1.15+4.5*calm)*h),hh=h*h,most=lerp(.35,5.2*h,calm),rise=lerp(.35,1.3*h,calm),drop=G*(1+.9*calm),brow=free?1e9:pins[mid].y-.02
   // Air pushes on the broad side of the cloth and slips along it.
   const gust=1+.35*sin(t*1.7)+.22*sin(t*4.3+1),ax=air.x*gust,ay=air.y,az=air.z*gust
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const k=(j*cols+i)*3
    if(!j&&!free){const A=from[i],B=pins[i];o[k]=p[k];o[k+1]=p[k+1];o[k+2]=p[k+2];p[k]=A.x+(B.x-A.x)*f;p[k+1]=A.y+(B.y-A.y)*f;p[k+2]=A.z+(B.z-A.z)*f;continue}
    const e4=(j*cols+i)*4,l=near4[e4],r=near4[e4+1],a=near4[e4+2],b=near4[e4+3]
    const x1=p[r]-p[l],y1=p[r+1]-p[l+1],z1=p[r+2]-p[l+2],x2=p[b]-p[a],y2=p[b+1]-p[a+1],z2=p[b+2]-p[a+2];let nx=y1*z2-z1*y2,ny=z1*x2-x1*z2,nz=x1*y2-y1*x2;const nl=sqrt(nx*nx+ny*ny+nz*nz)||1;nx/=nl;ny/=nl;nz/=nl
    const vx=(p[k]-o[k]+cx)/h,vy=(p[k+1]-o[k+1]+cy)/h,vz=(p[k+2]-o[k+2]+cz)/h,w=.35*sin(t*7.1+j*.9+i*1.7)*flutter,rx=ax*(1+w*.3)-vx,ry=ay-vy,rz=az*(1+w*.3)-vz,face=rx*nx+ry*ny+rz*nz,F0=face*abs(face)*.3,F=F0<-55?-55:F0>55?55:F0
    const X=(p[k]-o[k])*damp+(nx*F+rx*.32)*hh,Y=(p[k+1]-o[k+1])*damp+(ny*F+ry*.32-drop)*hh,Z=(p[k+2]-o[k+2])*damp+(nz*F+rz*.32)*hh
    o[k]=p[k];o[k+1]=p[k+1];o[k+2]=p[k+2];p[k]+=clamp(X,-most,most);p[k+1]+=clamp(Y,-.35,calm&&p[k+1]>brow?-1.2*h*calm:rise);p[k+2]+=clamp(Z,-most,most)
   }
   const LA=free?this.LA:this.IA,LB=free?this.LB:this.IB,LL=free?this.LL:this.IL,LK=free?this.LK:this.IK,E=LA.length;for(let pass=0;pass<4;pass++){
    for(let e=0;e<E;e++){
     const a=LA[e],b=LB[e],dx=p[b]-p[a],dy=p[b+1]-p[a+1],dz=p[b+2]-p[a+2],d=sqrt(dx*dx+dy*dy+dz*dz)||1e-6
     if(a<edge){const q=(d-LL[e])/d*LK[e]/1;p[b]-=dx*q;p[b+1]-=dy*q;p[b+2]-=dz*q}
     else{const q=(d-LL[e])/d*LK[e]/2;p[a]+=dx*q;p[a+1]+=dy*q;p[a+2]+=dz*q;p[b]-=dx*q;p[b+1]-=dy*q;p[b+2]-=dz*q}
    }
    if(pass&1)this.outside(caps,ground,blocks)
   }
   for(let again=0;again<2;again++){
   for(let j=1;j<rows;j++)for(let i=1;i<cols;i++){const k=(j*cols+i)*3,a=k-3,m=this.across[j*cols+i],dx=p[k]-p[a],dy=p[k+1]-p[a+1],dz=p[k+2]-p[a+2],d=sqrt(dx*dx+dy*dy+dz*dz);if(d>m){const q=(1-m/d)*.5;p[k]-=dx*q;p[k+1]-=dy*q;p[k+2]-=dz*q;p[a]+=dx*q;p[a+1]+=dy*q;p[a+2]+=dz*q}}
   // No thread gives more than a few parts in a hundred, from the seam downwards.
   for(let j=1;j<rows;j++)for(let i=0;i<cols;i++){const k=(j*cols+i)*3,a=k-cols*3,m=this.down[j*cols+i],dx=p[k]-p[a],dy=p[k+1]-p[a+1],dz=p[k+2]-p[a+2],d=sqrt(dx*dx+dy*dy+dz*dz);if(d>m){const q=m/d;p[k]=p[a]+dx*q;p[k+1]=p[a+1]+dy*q;p[k+2]=p[a+2]+dz*q}}
   // The body has the last word. Arms only nudge, or cloth would be torn between arm and side.
   this.outside(firm,ground,blocks)
   }
  }
  this.time=time;this.pin=free?null:pins.map(q=>q.clone());this.weave();return this.mesh
 }
 outside(caps,ground,all){
  const {p,o,n,cols,thick}=this,m=(cols>>1)*3,near=ground(p[m],p[m+2])+.6,W=caps.length
  // Each capsule once: direction, length and the box round it. Outside the box there is nothing to work out.
  const S=this.shells&&this.shells.length>=W*17?this.shells:this.shells=new Float64Array(W*17+34)
  for(let w=0;w<W;w++){const c=caps[w],q=w*17,dx=c[3]-c[0],dy=c[4]-c[1],dz=c[5]-c[2],R=max(c[6],c[7])+thick+1e-9;S[q]=c[0];S[q+1]=c[1];S[q+2]=c[2];S[q+3]=dx;S[q+4]=dy;S[q+5]=dz;S[q+6]=dx*dx+dy*dy+dz*dz||1;S[q+7]=c[6];S[q+8]=c[7]-c[6];S[q+9]=c[7];S[q+10]=min(c[0],c[3])-R;S[q+11]=max(c[0],c[3])+R;S[q+12]=min(c[1],c[4])-R;S[q+13]=max(c[1],c[4])+R;S[q+14]=min(c[2],c[5])-R;S[q+15]=max(c[2],c[5])+R}
  // Walls and trunks that the cloth cannot reach in this step are left out.
  let blocks=null
  if(all){
   let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let k=0;k<n*3;k+=3){const x=p[k],z=p[k+2];if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z}
   x0-=1.2;x1+=1.2;z0-=1.2;z1+=1.2;for(const b of all)if(b.rad?b.x+b.rad>x0&&b.x-b.rad<x1&&b.z+b.rad>z0&&b.z-b.rad<z1:b.maxX>x0&&b.minX<x1&&b.maxZ>z0&&b.minZ<z1)(blocks??=[]).push(b)
  }
  for(let i=this.free?0:cols;i<n;i++){
   const k=i*3
   for(let q=0;q<W*17;q+=17){
    const px=p[k],py=p[k+1],pz=p[k+2];if(px<S[q+10]||px>S[q+11]||py<S[q+12]||py>S[q+13]||pz<S[q+14]||pz>S[q+15])continue
    const dx=S[q+3],dy=S[q+4],dz=S[q+5];let u=((px-S[q])*dx+(py-S[q+1])*dy+(pz-S[q+2])*dz)/S[q+6];u=u<0?0:u>1?1:u
    const x=px-S[q]-dx*u,y=py-S[q+1]-dy*u,z=pz-S[q+2]-dz*u,R=S[q+7]+S[q+8]*u+thick,d2=x*x+y*y+z*z
    if(d2>=R*R)continue
    const d=sqrt(d2)||1e-6,g=(R-d)/d;p[k]+=x*g;p[k+1]+=y*g;p[k+2]+=z*g
    // Wool does not slide freely over leather.
    o[k]+=(p[k]-o[k])*.22;o[k+1]+=(p[k+1]-o[k+1])*.22;o[k+2]+=(p[k+2]-o[k+2])*.22
   }
   if(blocks)for(const b of blocks){
    const r=.04,x=p[k],y=p[k+1],z=p[k+2]
    if(b.rad){if(y>b.y+(b.felled?.65*b.size:b.h)||y<b.y-.2)continue;const dx=x-b.x,dz=z-b.z,R=b.rad+r,d2=dx*dx+dz*dz;if(d2>=R*R)continue;const d=sqrt(d2)||1e-6;p[k]=b.x+dx/d*R;p[k+2]=b.z+dz/d*R}
    else{
     if(y>=b.y1+r||y<=b.y0-r||x>=b.maxX+r||x<=b.minX-r||z>=b.maxZ+r||z<=b.minZ-r)continue
     // Out by the shortest way, but never through to the other side of the wearer.
     const w=x-b.minX+r,e=b.maxX+r-x,n=z-b.minZ+r,q=b.maxZ+r-z,u=b.y1+r-y,m=min(w,e,n,q,u);if(m===u)p[k+1]+=u;else if(m===w)p[k]-=w;else if(m===e)p[k]+=e;else if(m===n)p[k+2]-=n;else p[k+2]+=q
    }
    o[k]+=(p[k]-o[k])*.5;o[k+1]+=(p[k+1]-o[k+1])*.5;o[k+2]+=(p[k+2]-o[k+2])*.5
   }
   if(p[k+1]>near)continue
   const g=ground(p[k],p[k+2])+.012;if(p[k+1]<g){p[k+1]=g;const hold=this.free?.97:.6;o[k]+=(p[k]-o[k])*hold;o[k+2]+=(p[k+2]-o[k+2])*hold}
  }
 }
 // Smooth surface through the points (Catmull-Rom both ways), and its normals.
 weave(){
  const {p,cols,rows,W,H,fine:F}=this,V=this.mesh.v,N=W*H,Q=this.Q??=new Float32Array(N*3),T=this.T??=new Float32Array(W*rows*3)
  // Both ways the same: three numbers from four points, t of the way from the second to the third.
  const smoothed=(S,A,B,C,D,t,O,o)=>{for(let e=0;e<3;e++){const a=S[A+e],b=S[B+e],c=S[C+e],d=S[D+e];O[o+e]=.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)}}
  for(let i=0;i<W;i++){const a=min(cols-2,Math.floor(i/F)),t=i/F-a,k0=max(0,a-1)*3,k1=a*3,k2=(a+1)*3,k3=min(cols-1,a+2)*3;for(let j=0;j<rows;j++){const r=j*cols*3;smoothed(p,r+k0,r+k1,r+k2,r+k3,t,T,(j*W+i)*3)}}
  for(let j=0;j<H;j++){const b=min(rows-2,Math.floor(j/F)),t=j/F-b,A=max(0,b-1)*W*3,B=b*W*3,C=(b+1)*W*3,D=min(rows-1,b+2)*W*3;for(let i=0;i<W*3;i+=3)smoothed(T,A+i,B+i,C+i,D+i,t,Q,j*W*3+i)}
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const l=(j*W+max(0,i-1))*3,r=(j*W+min(W-1,i+1))*3,a=(max(0,j-1)*W+i)*3,b=(min(H-1,j+1)*W+i)*3,k=(j*W+i)*3,x1=Q[r]-Q[l],y1=Q[r+1]-Q[l+1],z1=Q[r+2]-Q[l+2],x2=Q[b]-Q[a],y2=Q[b+1]-Q[a+1],z2=Q[b+2]-Q[a+2];let nx=y2*z1-z2*y1,ny=z2*x1-x2*z1,nz=x2*y1-y2*x1;const d=sqrt(nx*nx+ny*ny+nz*nz)||1;nx/=d;ny/=d;nz/=d
   for(let s=0;s<2;s++){const o=(s*N+j*W+i)*12,q=s?-1:1,g=s?-.004:.004;V[o]=Q[k]+nx*g;V[o+1]=Q[k+1]+ny*g;V[o+2]=Q[k+2]+nz*g;V[o+3]=nx*q;V[o+4]=ny*q;V[o+5]=nz*q}
  }
  this.mesh.stamp=(this.mesh.stamp||0)+1
 }
}

// ------------------------------------------------------------- on a body
// Capsules round a posed person, from the bones of the skeleton.
// skirt: how many of the cloth rings are worn. bulk: how far armour stands off.
export function bodyCaps(B,mounted=null,skirt=0,bulk=0,broom=null){
 const at=(b,x,y,z)=>{const q=xf(B[b],v(x,y,z));return [q.x,q.y,q.z]},o=b=>at(b,0,0,0),c=(a,b,r,s=r)=>[...a,...b,r,s]
 const out=[];for(const e of [-1,1])out.push(c(at(0,.055*e,-.04,-.01),at(1,.075*e,.42,-.02),.138+bulk,.136+bulk*1.3))
 // Shoulder blades, and the folds of the hood or collar on them.
 out.push(c(at(1,-.15,.47,-.035),at(1,.15,.47,-.035),.115+bulk))
 for(let i=0;i<skirt;i++){const wide=m=>{const e=m.elements;return [hypot(e[0],e[1],e[2]),hypot(e[8],e[9],e[10])]},[x0,z0]=wide(B[16+i]),[x1,z1]=wide(B[17+i]);for(const s of [-1,1]){const p=xf(B[16+i],v(s*max(0,1-z0/x0),0,0)),q=xf(B[17+i],v(s*max(0,1-z1/x1),0,0));out.push([p.x,p.y,p.z,q.x,q.y,q.z,z0*1.07+.012,z1*1.07+.012])}}
 out.push(c(at(1,0,.5,-.01),at(2,0,.12,.01),.075,.115))
 for(const [a,b,k] of [[3,4,5],[6,7,8]])out.push([...c(o(a),o(b),.078,.066),1],[...c(o(b),o(k),.064,.058),1])
 for(const [a,b,k] of [[9,10,11],[12,13,14]])out.push(c(o(a),o(b),.115,.086),c(o(b),o(k),.088,.075))
 if(broom){const f=(z,y=0)=>{const q=xf(broom,v(0,y,z));return [q.x,q.y,q.z]};out.broom=true;out.push(c(f(.95),f(-.42),.06),c(f(-.42),f(-.8),.09,.2),c(f(-.8),f(-1.6),.2,.19))}
 if(mounted){const m=mounted,f=[sin(m.yaw),cos(m.yaw)],s=m.seat,P=(d,y)=>[s.x-f[0]*d,s.y+y-Math.tan(m.pitch||0)*-d,s.z-f[1]*d];out.unshift(c(P(-.5,-.36),P(1.15,-.3),.34,.36));out.push(c(P(.2,-.02),P(.36,.02),.16,.13))}
 return out
}
// The line along which a cloak is sewn: round the back of the neck, over both shoulders.
export const CAPE={cols:13,rows:14}
export const neckline=(B,k=1,cols=CAPE.cols)=>Array.from({length:cols},(_,i)=>{const u=i/(cols-1)*2-1,a=u*1.36;return xf(B[1],v(sin(a)*.212*k,.566-.05*u*u,-.018-cos(a)*.168*k+.02))})
export const cutCape=(long,wide=.62)=>(u,w)=>v(u*lerp(.225,wide,w**.8),-long*w*(1-.05*u*u),0)
const sheets=new WeakMap()
// Weak devices get a coarser weave.
export function drapeCape(a,B,ground,time,air,make,fine=true,skirt=0,bulk=0,space=null,broom=null){
 let s=sheets.get(a);if(!s||s.isFine!==fine){sheets.set(a,s=make(fine?CAPE.cols:9,fine?CAPE.rows:10));s.isFine=fine}
 // It may lie on the ground, but never climbs a ledge or a wall behind its wearer.
 let near=null;if(space){near=space.around(a.x,a.z,1.9).filter(b=>!b.body&&abs(b.x-a.x)<9);if(!near.length)near=null}
 const top=(a.y||0)+.1,low=a.mounted?ground:(x,z)=>min(ground(x,z),top)
 return s.step(time,neckline(B,(a.size||1)*(1+bulk*4.5),s.cols),bodyCaps(B,a.mounted,skirt,bulk,broom),low,air,1,near,1-smooth(.5,1.3,time-(a.fight?s.fought=time:s.fought??-9)))
}
export const forgetCape=a=>sheets.delete(a)
// Skirts, robes and tunics hang on five rings (bones 16 to 20). Each ring is a
// weight on a spring: it stays behind when the body starts, swings past it when
// it stops, and flares out in a turn.
const swings=new WeakMap()
export function swingRings(a,B,t,air){
 let s=swings.get(a);const T=[1,2,3,4].map(i=>B[16+i].elements)
 if(!s||t<s.t||t-s.t>.3||hypot(T[0][12]-s.q[0].x,T[0][14]-s.q[0].z)>.9){swings.set(a,{t,yaw:a.yaw,spin:0,q:T.map(e=>({x:e[12],z:e[14],vx:0,vz:0,px:e[12],pz:e[14]}))});return B}
 const dt=min(.1,t-s.t);if(dt<1e-5){T.forEach((e,i)=>{const q=s.q[i];if(q.ox!=null){e[12]+=q.ox;e[14]+=q.oz}});return B}
 let d=(a.yaw-s.yaw)%TAU;if(d>PI)d-=TAU;if(d<-PI)d+=TAU;s.yaw=a.yaw;s.spin=lerp(s.spin,clamp(abs(d)/dt,0,6),1-Math.exp(-6*dt));s.t=t
 T.forEach((e,i)=>{
  const q=s.q[i],n=max(1,Math.ceil(dt*90)),h=dt/n,k=150-26*i,c=9.5-1.2*i,far=.022+.026*i
  for(let j=1;j<=n;j++){const tx=lerp(q.px,e[12],j/n),tz=lerp(q.pz,e[14],j/n);q.vx+=((tx-q.x)*k-(q.vx-(e[12]-q.px)/dt)*c+air.x*.25*i)*h;q.vz+=((tz-q.z)*k-(q.vz-(e[14]-q.pz)/dt)*c+air.z*.25*i)*h;q.x+=q.vx*h;q.z+=q.vz*h}
  q.px=e[12];q.pz=e[14];let ox=q.x-e[12],oz=q.z-e[14];const l=hypot(ox,oz);if(l>far){ox*=far/l;oz*=far/l;q.x=e[12]+ox;q.z=e[14]+oz}
  q.ox=ox;q.oz=oz;const w=1+.028*s.spin*(i+1)/4;for(const r of [0,1,2,8,9,10])e[r]*=w;e[12]+=ox;e[14]+=oz
 })
 return B
}
