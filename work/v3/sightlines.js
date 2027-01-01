import {v,xf,abs,hypot} from './core'
import {Mesh} from './mesh'
// The castle has seven rooms. Only those that can be seen through an open way
// from where the eye stands are drawn, with what is in them.
export const roomAt=(x,y,z)=>abs(x)<5.76||y>5.25?'hall':x>0?z>0?'library':'bed':z>3.5?'kitchen':z>-5.75?'dining':'guard'
const ways=[['hall','library',5.7,5.2],['hall','bed',5.7,-4.6],['hall','kitchen',-5.7,5.2],['hall','dining',-5.7,-4.6],['bed','library',10.4,0],['kitchen','dining',-7.4,3.5],['dining','guard',-7.6,-5.75]]
const inverse=new WeakMap(),local=(o,p)=>{let m=inverse.get(o);if(!m){m=o.mat.clone().invert();inverse.set(o,m)}return xf(m,p)}
const split=new WeakMap()
// One mesh for each room, cut from the whole one that destruction works with.
export function wings(whole,where=roomAt){
 let l=split.get(whole);if(l)return l
 l={};const V=whole.v,I=whole.i,to={};for(let i=0;i<I.length;i+=3){const q=k=>(V[I[i]*12+k]+V[I[i+1]*12+k]+V[I[i+2]*12+k])/3,id=where(q(0),q(1),q(2)),o=to[id]??={v:[],i:[],at:new Map(),lo:[1e9,1e9,1e9],hi:[-1e9,-1e9,-1e9]}
  for(let j=0;j<3;j++){const a=I[i+j];let n=o.at.get(a);if(n==null){n=o.at.size;o.at.set(a,n);for(let k=0;k<12;k++)o.v.push(V[a*12+k]);for(let k=0;k<3;k++){const x=V[a*12+k];if(x<o.lo[k])o.lo[k]=x;if(x>o.hi[k])o.hi[k]=x}}o.i.push(n)}}
 for(const id in to){const o=to[id],m=new Mesh();m.v=o.v;m.i=o.i;l[id]={mesh:m.pack(),mid:v(...o.lo.map((x,k)=>(x+o.hi[k])/2)),rad:hypot(...o.lo.map((x,k)=>(o.hi[k]-x)/2))}}
 split.set(whole,l);return l
}
export function roomsSeen(o,r){
 const e=local(o,r.cam.position),out=abs(e.x)>14.8||abs(e.z)>9.7,start=out?'hall':roomAt(e.x,e.y,e.z),set=new Set([start]),queue=[start]
 while(queue.length){const a=queue.pop();for(const [p,q,x,z] of ways){const b=p===a?q:q===a?p:null;if(!b||set.has(b))continue;if(hypot(e.x-x,e.z-z)<2.4||r.visible(xf(o.mat,v(x,1.5,z)),1.75)){set.add(b);queue.push(b)}}}
 return set
}
export const hiddenThing=(o,seen,p)=>{const q=local(o,p);return !seen.has(o.type==='court'?roomAt(q.x,q.y-.1,q.z):storeyAt(o)(q.x,q.y,q.z))}
// The big inn: hall and attic see each other only through the well of the stair.
export const storeyAt=o=>{const F=o.attic;return (x,y)=>y>F-.12?'attic':'hall'}
export function storeysSeen(o,r,well){const e=local(o,r.cam.position),up=e.y>o.attic+.2;if(abs(e.x)>5||abs(e.z)>4.4)return new Set(['hall','attic']);const set=new Set([up?'attic':'hall']);if(hypot(e.x-well.x,e.z-well.z)<1.6||r.visible(xf(o.mat,v(well.x,o.attic,well.z)),1.9))set.add(up?'hall':'attic');return set}
