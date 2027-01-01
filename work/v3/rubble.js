import {hypot,floor,v,mul,Matrix4,max} from './core'
import {Mesh} from './mesh'
// Rubble that has come to rest is drawn in heaps. Every piece of a broken house is a model of its
// own and would cost a call to the graphics chip of its own, twice with its shadow. A heap holds
// all of them that lie in one square: each corner keeps its place in its piece and carries the
// matrix of that piece along, so the shader of the crowds (BATCH) draws exactly the same picture.
// Whoever is picked up, pushed, lit or thrown leaves; the rest of the heap is then drawn piece by
// piece until things have been quiet again for a moment.
const CELL=7,QUIET=.9,FEW=4,MOST=60000,M=new Matrix4()
export const lies=b=>b.spec.scrap&&b.sleep&&!b.gone&&!b.fire&&!b.carried&&!b.spec.carcass&&(!b.room||b.moved)
export function heaps(w,r,meshOf){
 const l=w.loose;if(!r.gl?.createVertexArray||r.plainly||!r.instanced||r.enclosed||r.noHeaps)return null
 const q=l.heaps??={list:new Map(),at:-9,last:new Map()},t=w.s.time
 for(const [k,h] of q.list)if(!whole(h,w)){q.list.delete(k);q.last.set(k,t);for(const b of h.items)if(b.heap===h)b.heap=null;r.discard(h.mesh)}
 if(r.frame-q.at>=12||r.frame<q.at){q.at=r.frame
  const cells=new Map();for(const b of l.bodies)if(lies(b)&&b!==w.glow&&l.held?.b!==b){const m=meshOf(b.spec);if(m.vapor||m.fine||m.cards)continue;const k=floor(b.c.x/CELL)+','+floor(b.c.z/CELL)+','+(b.char||0).toFixed(2);const c=cells.get(k);if(c)c.push(b);else cells.set(k,[b])}
  // One heap for one picture, and only where nothing new has come for a while.
  let best=null,most=FEW-1;for(const [k,c] of cells){const n=c.filter(b=>!b.heap).length;if(n!==q[k]){q[k]=n;if(n)q.last.set(k,t)}if(n>most&&!(t-(q.last.get(k)??-9)<QUIET)){most=n;best=[k,c]}}
  if(best){const [k,c]=best,old=q.list.get(k);if(old){r.discard(old.mesh);for(const b of old.items)b.heap=null}q.list.set(k,pile(l,c,meshOf))}
 }
 return q.list
}
const whole=(h,w)=>{for(let i=0;i<h.items.length;i++){const b=h.items[i],c=b.c;if(b.gone||!b.sleep||b.fire||b.carried||w.glow===b||w.loose.held?.b===b||c.x!==h.at[i*3]||c.y!==h.at[i*3+1]||c.z!==h.at[i*3+2])return false}return h.items.length>0}
function pile(l,list,meshOf){
 let nv=0,ni=0;const items=[];for(const b of list){const m=meshOf(b.spec);m.pack();const n=m.v.length/12;if(nv+n>MOST)break;items.push(b);nv+=n;ni+=m.i.length}
 const mesh=new Mesh(),V=new Float32Array(nv*12),I=new Uint16Array(ni),R=new Float32Array(nv*12),at=[],h={items,mesh,at,c:v(),rad:0,tint:1-.8*(items[0].char||0)};let a=0,e=0
 const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const b of items){
  const m=meshOf(b.spec),n=m.v.length/12,E=mul(l.matrix(b,M),b.spec.offset).elements;V.set(m.v,a*12);for(let i=0;i<m.i.length;i++)I[e+i]=m.i[i]+a
  for(let i=0;i<n;i++){const o=(a+i)*12;for(let k=0;k<3;k++){R[o+k*4]=E[k];R[o+k*4+1]=E[4+k];R[o+k*4+2]=E[8+k];R[o+k*4+3]=E[12+k]}}
  a+=n;e+=m.i.length;at.push(b.c.x,b.c.y,b.c.z);b.heap=h;[b.c.x,b.c.y,b.c.z].forEach((x,k)=>{lo[k]=Math.min(lo[k],x-b.rad);hi[k]=max(hi[k],x+b.rad)})
 }
 mesh.v=V;mesh.i=I;mesh.rows=R;h.c.set((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(lo[2]+hi[2])/2);h.rad=hypot(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])/2+.1;return h
}
