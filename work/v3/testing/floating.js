// Nothing may hang in the air. Split each fixed model into connected parts,
// join parts that touch, and require every group to meet ground, dock or sea.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {v} from '../core'
import {SEA} from '../layout'
const w=new World();w.s.lodge=10;w.town.lodge()
// floating.js <stage>: Newhollow with every plot at that stage, or its yard.
const at=+(process.argv[3]||0);if(at){w.s.hollow.stage=[at,at,at,at];for(let i=0;i<4;i++)w.town.raise(i);w.town.objects=w.town.objects.filter(o=>/^new|hollow/.test(o.id))}
const p=v(),problems=[]
let groups=0
for(const o of w.town.objects){
 const m=o.near,n=m.v.length/12,root=Array.from({length:n},(_,i)=>i),find=i=>{while(root[i]!==i)i=root[i]=root[root[i]];return i}
 // Faces of one box do not share vertices, so weld equal positions first.
 const weld=new Map()
 for(let i=0;i<n;i++){const k=[0,1,2].map(q=>Math.round(m.v[i*12+q]*250)).join();if(weld.has(k))root[find(i)]=find(weld.get(k));else weld.set(k,i)}
 for(let i=0;i<m.i.length;i+=3){const a=find(m.i[i]);root[find(m.i[i+1])]=a;root[find(m.i[i+2])]=a}
 const parts=new Map()
 for(let i=0;i<n;i++){
  p.set(m.v[i*12],m.v[i*12+1],m.v[i*12+2]);if(o.mat)p.applyMatrix4(o.mat)
  const r=find(i);let q=parts.get(r);if(!q)parts.set(r,q={lo:[9e9,9e9,9e9],hi:[-9e9,-9e9,-9e9],gap:9e9,up:0})
  const c=[p.x,p.y,p.z];for(let j=0;j<3;j++){q.lo[j]=Math.min(q.lo[j],c[j]);q.hi[j]=Math.max(q.hi[j],c[j])}
  q.gap=Math.min(q.gap,p.y-Math.max(w.land.floor(p.x,p.z),p.x>150?SEA:-99))
 }
 const list=[...parts.values()],up=list.map((_,i)=>i),top=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},E=.045
 const order=list.map((_,i)=>i).sort((a,b)=>list[a].lo[0]-list[b].lo[0])
 for(let a=0;a<order.length;a++)for(let b=a+1;b<order.length;b++){
  const A=list[order[a]],B=list[order[b]];if(B.lo[0]>A.hi[0]+E)break
  if(A.lo[1]<=B.hi[1]+E&&B.lo[1]<=A.hi[1]+E&&A.lo[2]<=B.hi[2]+E&&B.lo[2]<=A.hi[2]+E)up[top(order[a])]=top(order[b])
 }
 const joined=new Map()
 list.forEach((q,i)=>{const r=top(i),g=joined.get(r);if(!g)joined.set(r,{gap:q.gap,lo:[...q.lo],hi:[...q.hi],n:1});else{g.gap=Math.min(g.gap,q.gap);g.n++;for(let j=0;j<3;j++){g.lo[j]=Math.min(g.lo[j],q.lo[j]);g.hi[j]=Math.max(g.hi[j],q.hi[j])}}})
 groups+=joined.size
 for(const g of joined.values())if(g.gap>.07)problems.push(o.id+' floats '+g.gap.toFixed(2)+' m at '+g.lo.map((x,i)=>((x+g.hi[i])/2).toFixed(1)).join(', ')+' size '+g.lo.map((x,i)=>(g.hi[i]-x).toFixed(2)).join('x'))
}
if(problems.length)console.log(problems.slice(0,40).join('\n'))
assert.equal(problems.length,0,problems.length+' floating groups')
console.log('PASS',w.town.objects.length,'models,',groups,'separate groups, all standing on something')
