import {v,sub,max,min,atan2,hypot,sin,cos,rgb} from './core'
import {HIP,restPose} from './sculpt'

// Clothes are cut from one layer that follows the artist's body, softened so
// that muscles do not show through. Every garment is a region of that layer
// with its own distance from the skin. They share vertices and bone weights,
// so shirt, vest, belt and straps can never tear apart or cross.
const worn=new Set([0,1,3,4,6,7,24,25,28,29]),layers=new WeakMap()
function soften(f){
 const {src,P:P0,zone}=f,n=src.n,P=new Float32Array(P0),I=[],near=Array.from({length:n},()=>null),live=[]
 for(let t=0;t<src.i.length;t+=3){
  const a=src.weld[src.i[t]],b=src.weld[src.i[t+1]],c=src.weld[src.i[t+2]]
  if(a!==b&&b!==c&&a!==c&&worn.has(zone[a])&&worn.has(zone[b])&&worn.has(zone[c]))I.push(a,b,c)
 }
 for(let t=0;t<I.length;t+=3)for(let k=0;k<3;k++){const o=near[I[t+k]]||=[];for(const j of [I[t+(k+1)%3],I[t+(k+2)%3]])if(!o.includes(j))o.push(j)}
 for(let i=0;i<n;i++)if(near[i])live.push(i)
 const Q=new Float32Array(P)
 for(let r=0;r<14;r++){
  // Taubin smoothing: the second, negative step keeps the volume.
  const k=r%2?-.42:.55
  for(const i of live){const o=near[i];let x=0,y=0,z=0;for(const j of o){x+=P[j*3];y+=P[j*3+1];z+=P[j*3+2]}Q[i*3]=P[i*3]+(x/o.length-P[i*3])*k;Q[i*3+1]=P[i*3+1]+(y/o.length-P[i*3+1])*k;Q[i*3+2]=P[i*3+2]+(z/o.length-P[i*3+2])*k}
  P.set(Q)
 }
 return {P,I,live}
}
export function layer(f,s,detail){
 let set=layers.get(f);if(!set)layers.set(f,set=[])
 if(set[detail])return set[detail]
 const {P,I,live}=set.soft||=soften(f),{src,zone,code}=f,n=src.n,J=restPose(s.build).J
 // Smaller nets for the street and the distance, joined from the same points.
 let pts=[],codes=[],limb=[],idx=[]
 const cell=[.074,.032,0][detail],own=new Int32Array(n).fill(-1)
 if(cell){
  const map=new Map()
  for(const i of live){
   const z=zone[i],arm=[3,4].includes(z)?1:[6,7].includes(z)?2:0
   const key=[P[i*3],P[i*3+1],P[i*3+2]].map(x=>Math.round(x/cell)).join()+'|'+arm
   let g=map.get(key);if(!g)map.set(key,g={arm,x:0,y:0,z:0,n:0,l:[]})
   g.x+=P[i*3];g.y+=P[i*3+1];g.z+=P[i*3+2];g.n++;g.l.push(i)
  }
  for(const g of map.values()){
   const p=v(g.x/g.n,g.y/g.n,g.z/g.n);let best=9,c=0
   for(const i of g.l){own[i]=pts.length;const d=hypot(P[i*3]-p.x,P[i*3+1]-p.y,P[i*3+2]-p.z);if(d<best){best=d;c=code[i]}}
   pts.push(p);codes.push(c);limb.push(g.arm)
  }
 }else for(const i of live){own[i]=pts.length;pts.push(v(P[i*3],P[i*3+1],P[i*3+2]));codes.push(code[i]);limb.push([3,4].includes(zone[i])?1:[6,7].includes(zone[i])?2:0)}
 const seen=new Set()
 for(let t=0;t<I.length;t+=3){
  const a=own[I[t]],b=own[I[t+1]],c=own[I[t+2]];if(a===b||b===c||a===c)continue
  if(cell){const k=[a,b,c].sort((x,y)=>x-y).join();if(seen.has(k))continue;seen.add(k)}
  idx.push(a,b,c)
 }
 const nor=()=>{
  const N=pts.map(()=>v())
  for(let t=0;t<idx.length;t+=3){const [a,b,c]=[idx[t],idx[t+1],idx[t+2]],q=sub(pts[b],pts[a]).cross(sub(pts[c],pts[a]));N[a].add(q);N[b].add(q);N[c].add(q)}
  for(const q of N)q.lengthSq()>1e-14?q.normalize():q.set(0,1,0)
  return N
 }
 let N=nor()
 // Bring sunken places back out to the skin.
 pts.forEach((p,i)=>{for(let k=0;k<3;k++){const d=f.field(p.x,p.y,p.z);if(d>-.0005)break;p.addScaledVector(N[i],min(.02,-d))}})
 N=nor()
 return set[detail]={pts,N,codes,limb,idx,J}
}
// Triangles that lie wholly under another garment are left out (under > 0).
// keep(p, limb) is positive inside the garment. The edge is cut exactly at zero.
// Narrow bands need a finer net than the body has: fine splits it near them.
function split(L,keep){
 const pts=L.pts.slice(),N=L.N.slice(),codes=L.codes.slice(),limb=L.limb.slice(),idx=[],mids=new Map(),S=pts.map((p,i)=>keep(p,limb[i]))
 const mid=(a,b)=>{const k=a<b?a+'/'+b:b+'/'+a;if(mids.has(k))return mids.get(k);const i=pts.length;pts.push(pts[a].clone().lerp(pts[b],.5));N.push(N[a].clone().lerp(N[b],.5).normalize());codes.push(codes[min(a,b)]);limb.push(limb[a]&&limb[b]);mids.set(k,i);return i}
 for(let t=0;t<L.idx.length;t+=3){
  const [a,b,c]=[L.idx[t],L.idx[t+1],L.idx[t+2]],l=max(pts[a].distanceTo(pts[b]),pts[b].distanceTo(pts[c]),pts[c].distanceTo(pts[a]))
  if(max(S[a],S[b],S[c])<-l)continue
  const x=mid(a,b),y=mid(b,c),z=mid(c,a);idx.push(a,x,z,x,b,y,z,y,c,x,y,z)
 }
 return {...L,pts,N,codes,limb,idx}
}
export function garment(m,L,{keep,out,paint,hem=null,fine=0,under=null}){
 for(let i=0;i<fine;i++)L=split(L,keep)
 const {pts,N,codes,limb,idx}=L,S=pts.map((p,i)=>keep(p,limb[i])),U=under&&pts.map((p,i)=>under(p,limb[i])>0),ids=new Map(),spots=new Map(),next=new Map()
 const put=(key,p,n,code)=>{
  if(ids.has(key))return ids.get(key)
  const o=typeof out==='function'?out(p,n):out,q=p.clone().addScaledVector(n,o),c=paint(q,n)
  const id=m.vertex(q,n,c.c,c.k??0,c.ao??1,code);ids.set(key,id);spots.set(id,{p:q,n,code});return id
 }
 const whole=i=>put(i,pts[i],N[i],codes[i])
 const cut=(a,b)=>{
  const [x,y]=a<b?[a,b]:[b,a],t=S[x]/(S[x]-S[y])
  return put(x+'/'+y,pts[x].clone().lerp(pts[y],t),N[x].clone().lerp(N[y],t).normalize(),codes[t<.5?x:y])
 }
 for(let t=0;t<idx.length;t+=3){
  const q=[idx[t],idx[t+1],idx[t+2]],k=q.map(i=>S[i]>0),c=k[0]+k[1]+k[2]
  if(!c||U&&U[q[0]]&&U[q[1]]&&U[q[2]])continue
  if(c===3){m.i.push(whole(q[0]),whole(q[1]),whole(q[2]));continue}
  // Turn the triangle until the odd corner comes first.
  const odd=k.indexOf(c===1),[a,b,d]=[q[odd],q[(odd+1)%3],q[(odd+2)%3]],e=cut(a,b),g=cut(a,d)
  if(c===1){m.i.push(whole(a),e,g);next.set(e,g)}
  else{const B=whole(b),D=whole(d);m.i.push(e,B,D,e,D,g);next.set(g,e)}
 }
 if(hem)seam(m,next,spots,hem)
}
// A rolled edge along every cut.
function seam(m,next,spots,{r,c,k=0,flat=.62,sides=5,step=sides>3?.013:.042}){
 const left=new Map(next),into=new Set(next.values())
 while(left.size){
  let from=null;for(const a of left.keys())if(!into.has(a)){from=a;break}
  from??=left.keys().next().value
  const run=[from];let at=from
  while(left.has(at)){const b=left.get(at);left.delete(at);at=b;if(b===from)break;run.push(b)}
  for(const q of run)into.delete(q)
  const loop=at===from&&run.length>3,keep=[]
  for(const id of run){const s=spots.get(id);if(!keep.length||s.p.distanceTo(keep[keep.length-1].p)>step)keep.push(s)}
  const n=keep.length;if(n<3)continue
  const color=rgb(c),ring=[]
  for(let i=0;i<n;i++){
   const s=keep[i],a=keep[loop?(i+n-1)%n:max(0,i-1)].p,b=keep[loop?(i+1)%n:min(n-1,i+1)].p,t=sub(b,a).normalize(),w=v().crossVectors(t,s.n).normalize()
   for(let j=0;j<sides;j++){
    const u=j/sides*Math.PI*2,x=cos(u),y=sin(u),q=s.p.clone().addScaledVector(w,x*r).addScaledVector(s.n,y*r*flat),nn=v().addScaledVector(w,x*flat).addScaledVector(s.n,y).normalize()
    ring.push(m.vertex(q,nn,color,k,.93,s.code))
   }
  }
  for(let i=0;i<(loop?n:n-1);i++)for(let j=0;j<sides;j++){const a=i*sides+j,b=i*sides+(j+1)%sides,o=(i+1)%n*sides,d=o+j,e=o+(j+1)%sides;m.i.push(ring[a],ring[d],ring[e],ring[a],ring[e],ring[b])}
 }
}
// ---- places on the body
export const height=p=>p.y-HIP
export const around=p=>atan2(p.x,p.z+.012)
export const rise=p=>atan2(p.y-HIP-.36,hypot(p.x,p.z+.012))
// How far along the arm, and how far outwards from its axis.
export function arm(J,p){
 const s=p.x<0?-1:1,q=J[s],x=p.x-q.S.x,y=p.y-q.S.y
 return {t:x*q.d.x+y*q.d.y+(p.z-q.S.z)*q.d.z,off:-x*s*q.d.y+y*s*q.d.x,s}
}
