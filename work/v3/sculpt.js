import {Matrix4,Vector3,Quaternion,Z,v,add,sub,mix,scale,at,align,mul,xf,sin,cos,abs,max,min,sqrt,clamp,lerp,smooth,hypot,PI,TAU} from './core'

// People are shaped as soft volumes that melt into one another, then wrapped
// with a regular net of vertices. Each vertex follows up to two bones, so
// skin and cloth bend across a joint without a seam.
export const UPPER=.308,FORE=.299,THIGH=.432,CALF=.424,SHOULDER=.502,HIP=.946
export const CLOTH=[[.169,.103,.139],[.219,-.047,.184],[.269,-.333,.239],[.301,-.555,.268],[.33,-.79,.296]]
// ---- distance fields
export const melt=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25}
export const carve=(a,b,k)=>-melt(-a,b,k)
export const ball=(x,y,z,c,r)=>hypot(x-c[0],y-c[1],z-c[2])-r
export function egg(x,y,z,c,r){
 const a=(x-c[0])/r[0],b=(y-c[1])/r[1],d=(z-c[2])/r[2]
 const k=sqrt(a*a+b*b+d*d),q=hypot(a/r[0],b/r[1],d/r[2])
 return q<1e-6?-min(r[0],r[1],r[2]):k*(k-1)/q
}
export function bar(x,y,z,a,b,r0,r1=r0){
 const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
 const t=clamp(((x-a[0])*dx+(y-a[1])*dy+(z-a[2])*dz)/(dx*dx+dy*dy+dz*dz))
 return hypot(x-a[0]-dx*t,y-a[1]-dy*t,z-a[2]-dz*t)-lerp(r0,r1,t)
}
// ---- rest pose, built with the same joint frames as the animation
function knee(a,b){
 const u=sub(b,a),d=min(u.length(),THIGH+CALF-.0001);u.normalize()
 const s=.5*(d+(THIGH*THIGH-CALF*CALF)/d),h=v(0,.05,1);h.addScaledVector(u,-h.dot(u)).normalize()
 return a.clone().addScaledVector(u,s).addScaledVector(h,sqrt(max(0,THIGH*THIGH-s*s)))
}
const rests=new Map()
export function restPose(build){
 if(rests.has(build))return rests.get(build)
 const b=[],hip=at(v(0,HIP,0)),J={}
 b[0]=hip;b[1]=hip;b[2]=mul(hip,at(v(0,.586,.029)))
 for(let j=0;j<2;j++){
  const s=j?1:-1,A=j?6:3,L=j?12:9
  const S=v(s*.215*build,HIP+SHOULDER,-.002),d=v(s*.47,-.88,.05).normalize()
  const E=S.clone().addScaledVector(d,UPPER),W=E.clone().addScaledVector(d,FORE)
  const H=v(s*.097,HIP,0),F=v(s*.128,.11,0),K=knee(H,F)
  b[A]=align(S,E,Z,UPPER);b[A+1]=align(E,W,Z,FORE);b[A+2]=align(W,W.clone().add(d),v(-s,0,.5),0)
  b[L]=align(H,K,Z,THIGH);b[L+1]=align(K,F,Z,CALF);b[L+2]=at(F,.13*s)
  b[24+j]=align(v(s*.116*build,HIP+SHOULDER-.004,0),S,Z,.102)
  b[21]=b[2];b[22]=b[2];b[23]=b[2];b[26+j]=b[2]
  J[s]={S,E,W,H,K,F,d}
 }
 b[15]=mul(hip,at(v(0,.577,-.097)))
 CLOTH.forEach(([x,h,z],i)=>b[16+i]=at(v(0,HIP+h,0),0,0,0,v(x*build,1,z)))
 const out={bones:b,inverse:b.map(m=>m.clone().invert()),J}
 rests.set(build,out);return out
}
// Bone transforms from the rest pose to the current pose.
const cache=new WeakMap()
// Elbows and knees have a bone of their own, half way through the bend. A limb
// that folds over it stays round, where a direct blend of two bones collapses.
export const HALVES=[[3,4,28],[6,7,29],[9,10,30],[12,13,31]]
let halves=true
export const useHalves=on=>halves=on
const qA=new Quaternion(),qB=new Quaternion(),one=new Vector3(),pA=new Vector3(),sA=new Vector3(),sB=new Vector3()
export function skin(bones,build,to=null){
 const rest=restPose(build),inv=rest.inverse,n=min(28,bones.length),out=to||Array.from({length:32},()=>new Matrix4())
 for(let i=0;i<n;i++)out[i].multiplyMatrices(bones[i],inv[i])
 if(halves&&n===28)for(const [a,c,h] of HALVES){
  out[a].decompose(pA,qA,sA);out[c].decompose(pA,qB,sB);if(qA.dot(qB)<0)qB.set(-qB.x,-qB.y,-qB.z,-qB.w)
  const joint=one.setFromMatrixPosition(rest.bones[c]),at0=pA.copy(joint).applyMatrix4(out[c]);qA.slerp(qB,.5)
  const m=out[h].compose(at0,qA,sA),e=m.elements,x=joint.x,y=joint.y,z=joint.z;e[12]-=e[0]*x+e[4]*y+e[8]*z;e[13]-=e[1]*x+e[5]*y+e[9]*z;e[14]-=e[2]*x+e[6]*y+e[10]*z
 }
 return out
}
// Lost limbs shrink into the joint above them (maim.js).
let shrinker=null
export const onLost=f=>shrinker=f
export function skinFor(actor,bones,build){
 let list=cache.get(actor)
 if(!list)cache.set(actor,list=Array.from({length:32},()=>new Matrix4()))
 skin(bones,build,list);if(actor.maim&&shrinker)shrinker(actor,list,restPose(build));return list
}
// Gives a finished body the finer joints: the half bones, and a waist that bends over a hand's length.
export function refine(m){
 const V=m.v;for(let i=0;i<V.length;i+=12){
  const code=V[i+10],a=code%32,b=code<32?a:(code/32|0)%32,w=code<32?0:(code/1024|0)/15
  if(a<2&&b<2){const y=V[i+1]-HIP;if(y>-.1&&y<.28)V[i+10]=pair(0,1,smooth(-.08,.26,y));continue}
  if(!halves||a===b)continue
  for(const [A,C,H] of HALVES)if(a===A&&b===C||a===C&&b===A){const t=a===A?w:1-w;V[i+10]=t<.5?pair(A,H,t*2):pair(H,C,t*2-1);break}
 }
 return m
}
// Two bones and a 1/16 step weight share one float in the vertex.
export const pair=(a,b,w)=>{
 const q=Math.round(clamp(w)*15)
 return q===0||a===b?a:q===15?b:a+32*b+1024*q
}
export const mainBone=code=>code<32?code:(code/1024|0)>7?(code/32|0)%32:code%32
// ---- wrapping
function reach(f,o,d,limit,start=0){
 let r=start
 for(let i=0;i<26;i++){
  const e=f(o.x+d.x*r,o.y+d.y*r,o.z+d.z*r)
  if(e>-.0004)break
  r+=max(.0006,-e*.92)
  if(r>=limit)return limit
 }
 return r
}
export function normalAt(f,p,e=.005){
 const n=v(f(p.x+e,p.y,p.z)-f(p.x-e,p.y,p.z),f(p.x,p.y+e,p.z)-f(p.x,p.y-e,p.z),f(p.x,p.y,p.z+e)-f(p.x,p.y,p.z-e))
 return n.lengthSq()<1e-12?v(0,1,0):n.normalize()
}
// rays(i,j) gives an origin and direction. paint(p,n,i,j) returns colour,
// material, bone code and shade, or null to leave a hole.
let fineness=1
export const setFineness=k=>fineness=k
export function wrap(m,f,rows,cols,rays,paint,limit=.4,shape=null){
 if(fineness<1){rows=max(2,Math.round(rows*fineness));cols=max(6,Math.round(cols*fineness))}
 const ids=[],last=[]
 for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
  const {o,d}=rays(i/rows,j/cols)
  // Start near the previous row's surface when that point is still inside.
  const near=(last[j]||0)*.74
  let r=reach(f,o,d,limit,near>0&&f(o.x+d.x*near,o.y+d.y*near,o.z+d.z*near)<-.002?near:0);last[j]=r
  const p=o.clone().addScaledVector(d,r)
  const n=r>=limit?d.clone():normalAt(f,p)
  if(shape)shape(p,n,i/rows,j/cols)
  const q=paint(p,n,i/rows,j/cols)
  if(!q){ids.push(-1);continue}
  ids.push(m.vertex(p,n,q.c,q.k??0,q.ao??1,q.b??0))
 }
 const w=cols+1
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
  const a=ids[i*w+j],b=ids[i*w+j+1],c=ids[i*w+w+j],d=ids[i*w+w+j+1]
  if(a<0||b<0||c<0||d<0)continue
  m.i.push(a,b,d,a,d,c)
 }
}
// Rays around a straight limb. More columns can face forward via warp.
export function limbRays(a,b,from,to){
 const y=sub(b,a),l=y.length();y.normalize()
 const x=v().crossVectors(y,Z).normalize(),z=v().crossVectors(x,y).normalize()
 return (s,t)=>{
  const u=TAU*t,q=lerp(from,to,s)
  return {o:a.clone().addScaledVector(y,q*l),d:x.clone().multiplyScalar(sin(u)).addScaledVector(z,cos(u))}
 }
}
// A tapering tube with shared vertices. Flat makes a ribbon-like lock.
export function tube(m,points,radii,color,{sides=5,k=0,b=0,flat=1,up=null,tip=true,ao=1}={}){
 if(fineness<1){
  sides=sides>5?5:min(sides,4)
  if(points.length>5){const keep=points.map((_,i)=>i).filter(i=>i%2===0||i===points.length-1);radii=keep.map(i=>radii[i]);points=keep.map(i=>points[i])}
 }
 const n=points.length,ids=[]
 let side=null
 for(let i=0;i<n;i++){
  const p=points[i],t=sub(points[min(n-1,i+1)],points[max(0,i-1)]).normalize()
  const hint=typeof up==='function'?up(p):up||v(0,0,1)
  if(!side){side=v().crossVectors(t,hint);if(side.lengthSq()<1e-4)side=v().crossVectors(t,v(1,0,0))}
  if(typeof up==='function')side=v().crossVectors(t,hint)
  side.addScaledVector(t,-side.dot(t)).normalize()
  const w=v().crossVectors(side,t),r=radii[i],c=typeof color==='function'?color(i/(n-1)):color
  const code=typeof b==='function'?b(p):b
  for(let j=0;j<sides;j++){
   const a=TAU*j/sides,x=cos(a),z=sin(a)
   const e=side.clone().multiplyScalar(x*r).addScaledVector(w,z*r*flat)
   const nn=side.clone().multiplyScalar(x*flat).addScaledVector(w,z).normalize()
   ids.push(m.vertex(add(p,e),nn,c,k,ao,code))
  }
  if(i)for(let j=0;j<sides;j++){
   const a=(i-1)*sides+j,q=(i-1)*sides+(j+1)%sides
   m.i.push(ids[a],ids[q],ids[q+sides],ids[a],ids[q+sides],ids[a+sides])
  }
 }
 if(tip)for(const i of [0,n-1]){
  const o=i*sides
  for(let j=1;j<sides-1;j++)m.i.push(ids[o],ids[o+j],ids[o+j+1])
 }
}
// Smooth curve through a few guide points.
export function curve(points,n){
 const out=[],last=points.length-1
 for(let i=0;i<=n;i++){
  const u=i/n*last,k=min(last-1,u|0),t=u-k
  const a=points[max(0,k-1)],b=points[k],c=points[k+1],d=points[min(last,k+2)]
  const q=(s)=>.5*(2*b[s]+(c[s]-a[s])*t+(2*a[s]-5*b[s]+4*c[s]-d[s])*t*t+(3*b[s]-a[s]-3*c[s]+d[s])*t*t*t)
  out.push(v(q('x'),q('y'),q('z')))
 }
 return out
}
// Trace from outside to find the surface under a point on the face.
export function press(f,p,d,lift=.0012){
 const q=p.clone()
 for(let i=0;i<22;i++){
  const e=f(q.x,q.y,q.z)
  if(abs(e)<.0002)break
  q.addScaledVector(d,-e*.9)
 }
 return q.addScaledVector(d,lift)
}
