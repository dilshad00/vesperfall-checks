import {v,sub,clamp,min,max,abs,hypot,sin,cos,PI,TAU,rng,tint} from './core'
import {Mesh} from './mesh'
// Breaks a model along its own joints. Planks come apart as planks, a barrel
// as staves, a bottle as curved shards: always the original faces and colours.
const F=12
const pieces=new Map()
export const hasPieces=key=>pieces.has(key),keepPieces=(key,l)=>{if(!pieces.has(key))pieces.set(key,l)}
function parts(mesh){
 // Triangles that share a place belong together: one plank, one leg, one hoop.
 const V=mesh.v,n=V.length/F,root=Array.from({length:n},(_,i)=>i),find=i=>{while(root[i]!==i)i=root[i]=root[root[i]];return i},at=new Map()
 for(let i=0;i<n;i++){const k=[0,1,2].map(q=>Math.round(V[i*F+q]*500)).join();if(at.has(k))root[find(i)]=find(at.get(k));else at.set(k,i)}
 for(let i=0;i<mesh.i.length;i+=3){const a=find(mesh.i[i]);root[find(mesh.i[i+1])]=a;root[find(mesh.i[i+2])]=a}
 const groups=new Map();for(let i=0;i<mesh.i.length;i+=3){const r=find(mesh.i[i]);let g=groups.get(r);if(!g)groups.set(r,g=[]);g.push([0,1,2].map(q=>Array.from(V.slice(mesh.i[i+q]*F,mesh.i[i+q]*F+F))))}
 return [...groups.values()].map(measure)
}
function measure(tris){
 const lo=[9,9,9],hi=[-9,-9,-9];let area=0
 for(const t of tris){for(const p of t)for(let j=0;j<3;j++){lo[j]=min(lo[j],p[j]);hi[j]=max(hi[j],p[j])}const [a,b,c]=t,x=b.map((q,j)=>q-a[j]),y=c.map((q,j)=>q-a[j]);area+=hypot(x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0])/2}
 return {tris,lo,hi,area,mid:lo.map((q,j)=>(q+hi[j])/2),size:hi.map((q,j)=>q-lo[j])}
}
const blendV=(a,b,t)=>a.map((x,i)=>i===9||i===10&&a[9]<100?a[i]:x+(b[i]-x)*t)
// Saw one part in two across its length, and leave torn fibres at the break.
function snap(p,axis,where,r){
 const near=[],far=[],cut=[]
 for(const t of p.tris)for(const [side,out] of [[1,near],[-1,far]]){
  const poly=[];for(let i=0;i<3;i++){const a=t[i],b=t[(i+1)%3],da=(where-a[axis])*side,db=(where-b[axis])*side;if(da>=0)poly.push(a);if(da*db<0){const m=blendV(a,b,da/(da-db));poly.push(m);if(side>0)cut.push(m)}}
  for(let i=1;i<poly.length-1;i++)out.push([poly[0],poly[i],poly[i+1]])
 }
 if(cut.length>3)for(const [out,s] of [[near,1],[far,-1]])for(let i=0;i<cut.length-1;i+=2){const a=cut[i],b=cut[i+1],tip=blendV(a,b,.3+.4*r());tip[axis]+=s*(.025+.07*r());const lit=q=>{const c=[...q];for(let j=6;j<9;j++)c[j]*=1.3;return c};out.push([lit(a),lit(b),lit(tip)])}
 return near.length&&far.length?[measure(near),measure(far)]:[p]
}
// Shells are divided round their axis into curved pieces with some thickness.
function split(p,seeds,wall){
 const bins=seeds.map(()=>[])
 for(const t of p.tris){const c=[0,1,2].map(j=>(t[0][j]+t[1][j]+t[2][j])/3);let b=0,d0=1e9;seeds.forEach((s,i)=>{const d=(c[0]-s[0])**2+((c[1]-s[1])*s[3])**2+(c[2]-s[2])**2;if(d<d0){d0=d;b=i}});bins[b].push(t)
  if(wall)bins[b].push(t.map(q=>{const w=[...q];for(let j=0;j<3;j++){w[j]-=q[3+j]*wall;w[3+j]*=-1}for(let j=6;j<9;j++)w[j]*=1.24;return w}))}
 return bins.filter(b=>b.length).map(measure)
}
export function fragments(key,mesh,{mat='wood',round=false,count=12}={}){
 if(pieces.has(key))return pieces.get(key)
 const r=rng((key.length*7919+key.charCodeAt(0)*31)|0);let list=parts(mesh).sort((a,b)=>b.area-a.area)
 const all=measure(list.flatMap(p=>p.tris)),whole=max(...all.size)
 if(round||mat==='glass'||mat==='clay'){
  const n=mat==='wood'?9:mat==='metal'?4:7,shell=list.shift(),[cx,cy,cz]=shell.mid,R=max(shell.size[0],shell.size[2])/2,flat=mat==='wood'?.12:1
  const seeds=Array.from({length:n},(_,i)=>{const a=TAU*(i+.35*r())/n;return [cx+sin(a)*R,shell.lo[1]+shell.size[1]*(mat==='wood'?.5:i%2?.24:.74),cz+cos(a)*R,flat]})
  if(mat==='wood')seeds.push([cx,shell.hi[1]+R*.2,cz,1],[cx,shell.lo[1]-R*.2,cz,1])
  list=[...split(shell,seeds,mat==='wood'?.024*min(1,whole):.008),...list]
 }else{
  // Long boards break near the middle.
  const out=[];for(const p of list){const axis=p.size.indexOf(max(...p.size)),l=p.size[axis];out.push(...(l>.62&&l>whole*.5&&out.length<count?snap(p,axis,p.lo[axis]+l*(.34+.32*r()),r):[p]))}list=out.sort((a,b)=>b.area-a.area)
 }
 // Nails, hoops and small trim stay with the nearest large piece.
 const keep=list.slice(0,count),rest=list.slice(count),small=[];for(const p of [...keep])if(p.area<keep[0].area*.035&&keep.length>4){keep.splice(keep.indexOf(p),1);small.push(p)}
 for(const p of [...rest,...small]){let best=keep[0],d0=1e9;for(const q of keep){const d=hypot(...[0,1,2].map(j=>max(0,abs(p.mid[j]-q.mid[j])-q.size[j]/2)));if(d<d0){d0=d;best=q}}(best.more??=[]).push(...p.tris)}
 const total=keep.reduce((s,p)=>s+p.area,0)
 const made=keep.map(p=>{
  const q=p.more?measure([...p.tris,...p.more]):p,m=new Mesh();for(const t of q.tris)for(const x of t){m.i.push(m.v.length/F);m.v.push(...x)}
  // Solid core: ignore trim that sticks out when choosing the collision box.
  return {mesh:m.pack(),mid:p.mid,size:p.size.map(x=>max(.022,x)),share:p.area/total}
 })
 pieces.set(key,made);return made
}
