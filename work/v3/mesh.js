import {v,X,Z,UP,add,sub,scale,mix,align,at,mul,xf,rgb,tint,sin,cos,TAU,PI,abs,max,min,clamp} from './core.js'
export const MAT={soil:3,cloth:0,wood:1,rock:2,ground:3,leaves:4,grass:5,metal:6,skin:7,glow:8,water:9,fire:10,snow:11,clothWind:12,black:13,ghost:14,vapor:15,falling:16,moth:17,bough:18,blade:19,petal:20,fly:21,leaf:22,candle:23,flare:24,needle:25,breeze:26,cloud:27,cascade:28,rain:29,sea:30,paint:31,blaze:32,smoke:33,fresh:34,pane:35,flame:36,view:37,spill:38,outlook:39,frond:40,tuft:41}
const baseX=v(1,0,0),baseY=v(0,1,0),baseZ=v(0,0,1)
const temp=v(),normal=v()
export class Mesh{
 constructor(){this.v=[];this.i=[];this.b=0;this.mat=0;this.matrix=null}
 get count(){return this.v.length/12}
 use(mat){this.mat=mat;return this}
 bone(index){this.b=index;return this}
 local(m,draw){let old=this.matrix;this.matrix=old?mul(old,m):m;draw(this);this.matrix=old;return this}
 vertex(p,n,c,k=this.mat,ao=1,b=this.b){
  let h=rgb(c),i=this.count
  if(this.matrix){p=temp.copy(p).applyMatrix4(this.matrix);n=normal.copy(n).transformDirection(this.matrix)}
  this.v.push(p.x,p.y,p.z,n.x,n.y,n.z,h[0],h[1],h[2],k,b,ao)
  return i
 }
 tri(a,b,c,color,k=this.mat,n){
  n=n||sub(b,a).cross(sub(c,a)).normalize()
  let j=this.vertex(a,n,color,k);this.vertex(b,n,color,k);this.vertex(c,n,color,k)
  this.i.push(j,j+1,j+2)
  return this
 }
 face(a,b,c,d,color,k=this.mat,n){
  n=n||sub(b,a).cross(sub(d,a)).normalize()
  let j=this.vertex(a,n,color,k);this.vertex(b,n,color,k);this.vertex(c,n,color,k);this.vertex(d,n,color,k)
  this.i.push(j,j+1,j+2,j,j+2,j+3);return this
 }
 // A window that no room stands behind: the shader shows one (render.js roomBehind).
 // Every corner says how high it lies above the middle of the window.
 // Where a window sits, for the light that falls out of it (windowlight.js).
 window(x,y,z,w,h){const M=this.matrix,c=v(x,y,z),n=v(0,0,1);if(M){c.applyMatrix4(M);n.transformDirection(M)}(this.windows??=[]).push({c,n,w,h});return this}
 view(x,y,z,w,h,c=0x84786a,n=Z){this.window(x,y,z,w,h);const q=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([a,b])=>this.vertex(v(x+a,y+b,z),n,c,37,b));this.i.push(q[0],q[1],q[2],q[0],q[2],q[3]);return this}
 box(p,w,h,d,col,k=this.mat){
  let a=p.x-w/2,b=p.x+w/2,c=p.y-h/2,e=p.y+h/2,f=p.z-d/2,g=p.z+d/2
  let A=v(a,c,f),B=v(b,c,f),C=v(b,e,f),D=v(a,e,f),E=v(a,c,g),F=v(b,c,g),G=v(b,e,g),H=v(a,e,g)
  this.face(E,F,G,H,col,k);this.face(B,A,D,C,col,k);this.face(A,E,H,D,col,k);this.face(F,B,C,G,col,k);this.face(H,G,C,D,col,k);this.face(A,B,F,E,col,k)
  return this
 }
 beam(a,b,w,d,c,k=this.mat,hint=Z){
  let l=a.distanceTo(b)
  return this.local(align(a,b,hint,0),()=>this.box(v(0,l*.5,0),w,l,d,c,k))
 }
 // Section format: [height, width radius, depth radius, centre X, centre Z, colour, material, AO].
 loft(sections,c,n=9,k=this.mat,caps=true,start=0){
  let j=this.count
  for(let i=0;i<sections.length;i++){
   let [y,rx,rz=rx,x=0,z=0,col=c,kind=k,occ=1]=sections[i],a=sections[max(0,i-1)],b=sections[min(i+1,sections.length-1)]
   for(let t=0;t<n;t++){
    let u=start+t*TAU/n,s=sin(u),d=cos(u),dx=rz*s,dz=rx*d
    let slope=-((s*(b[1]-a[1])+(b[3]||0)-(a[3]||0))*dx+(d*((b[2]??b[1])-(a[2]??a[1]))+(b[4]||0)-(a[4]||0))*dz)/(b[0]-a[0]||.0001)
    this.vertex(v(x+rx*s,y,z+rz*d),v(dx,slope,dz).normalize(),col,kind,occ)
    if(i){let u=j+(i-1)*n+t,w=j+(i-1)*n+(t+1)%n;this.i.push(u,w,w+n,u,w+n,u+n)}
   }
  }
  if(caps)for(let i of [0,sections.length-1]){
   let [y,rx,rz=rx,x=0,z=0,col=c,kind=k]=sections[i]
   let l=this.count
   for(let t=0;t<n;t++){
    let u=start+t*TAU/n
    this.vertex(v(x+rx*sin(u),y,z+rz*cos(u)),v(0,i?1:-1,0),col,kind)
   }
   for(let t=1;t<n-1;t++)this.i.push(l,l+t+(i?0:1),l+t+(i?1:0))
  }
  return this
 }
 rod(a,b,r0,r1,c,n=7,k=this.mat,caps=true){
  let l=a.distanceTo(b)
  if(l<.00001)return this
  return this.local(align(a,b,Z,0),()=>this.loft([[0,r0],[l,r1]],c,n,k,caps))
 }
 line(points,r,c,k=this.mat,n=5){
  for(let i=1;i<points.length;i++)this.rod(points[i-1],points[i],Array.isArray(r)?r[i-1]:r,Array.isArray(r)?r[i]:r,c,n,k,false)
  return this
 }
 oval(p,rx,ry,rz,col,n=9,rings=6,k=this.mat){
  let j=this.count
  for(let i=0;i<=rings;i++){
   let u=PI*(i/rings-.5),f=cos(u),dy=sin(u)
   for(let h=0;h<n;h++){
    let a=TAU*h/n,dx=sin(a)*f,dz=cos(a)*f
    this.vertex(v(p.x+rx*dx,p.y+ry*dy,p.z+rz*dz),v(dx/rx,dy/ry,dz/rz).normalize(),col,k)
    if(i>0){let l=j+(i-1)*n+h,t=j+(i-1)*n+(h+1)%n
      if(i>1)this.i.push(l,t,l+n)
      if(i<rings)this.i.push(t,t+n,l+n)
    }
   }
  }
  return this
 }
 // A stack of polygons bent into a branch, band or trail, with two edge vertices per cross-section.
 strip(left,right,c,k=this.mat,norm=UP){
  let j=this.count
  for(let i=0;i<left.length;i++){
    let col=typeof c=='function'?c(i):c
    this.vertex(left[i],norm,col,k);this.vertex(right[i],norm,col,k)
    if(i){let h=j+i*2;this.i.push(h-2,h-1,h,h-1,h+1,h)}
  }
  return this
 }
 append(mesh,matrix=null,b=null,gain=1){
  const a=mesh.v,m=this.matrix&&matrix?mul(this.matrix,matrix):matrix||this.matrix,s=this.count
  for(let j=0;j<a.length;j+=12){
    temp.set(a[j],a[j+1],a[j+2]);normal.set(a[j+3],a[j+4],a[j+5])
    if(m){temp.applyMatrix4(m);normal.transformDirection(m)}
    this.v.push(temp.x,temp.y,temp.z,normal.x,normal.y,normal.z,a[j+6]*gain,a[j+7]*gain,a[j+8]*gain,a[j+9],b??a[j+10],a[j+11])
  }
  for(let i of mesh.i)this.i.push(i+s)
  return this
 }
 pack(){
  if(!(this.v instanceof Float32Array)){
    this.i=this.count>65534?new Uint32Array(this.i):new Uint16Array(this.i)
    this.v=new Float32Array(this.v)
  }
  return this
 }
}
export function ring(m,p,rx,rz,y0,y1,c,n=10,k=MAT.metal){
 m.loft([[y0,rx,rz,p.x,p.z],[y1,rx,rz,p.x,p.z]],c,n,k,false)
}
export function chamfer(m,p,w,h,d,cut,c,k=MAT.wood){
 let a=w/2,b=d/2,t=min(cut,min(a,b)*.9)
 let u=[[-a+t,b],[a-t,b],[a,b-t],[a,-b+t],[a-t,-b],[-a+t,-b],[-a,-b+t],[-a,b-t]]
 let bot=u.map(([x,z])=>v(p.x+x,p.y-h/2,p.z+z)),top=bot.map(x=>add(x,v(0,h,0)))
 for(let i=0;i<8;i++){let j=(i+1)%8;m.face(bot[i],bot[j],top[j],top[i],c,k);m.tri(top[i],top[j],v(p.x,p.y+h*.5,p.z),c,k)}
}
