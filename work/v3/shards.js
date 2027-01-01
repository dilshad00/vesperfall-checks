import {Matrix4,min,max,abs,hypot,floor,round} from './core'
import {MAT as M} from './mesh'
// Cuts any building into irregular cells, once. A cell is the space nearest to
// one of many scattered points, so all its borders are flat and lie at random
// angles, like the breaks in plaster and stone. Walls, windows, beams, tiles and
// the lining of the room inside are divided along the same borders, and every
// border gets a face as deep as the wall is thick. Pieces that fall are therefore
// always true pieces of the house, with whatever was fixed to them.
const F=12,sources=new Map(),plans=new Map()
// q: {near,far,room,glass: functions giving a mesh; shift: matrix for the room;
//     size: cell size; w,d,H: walls to centre cells on; base(x,z): the ground}
export const source=(key,q)=>{if(!sources.has(key))sources.set(key,q)}
export const known=key=>sources.has(key)
const hash=(i,j,k,n)=>{const x=Math.sin(i*127.1+j*311.7+k*74.7+n*53.3)*43758.5453;return x-floor(x)}
// The nearest neighbours cut away most, so they come first.
const ways=[];for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)if(x||y||z)ways.push([x,y,z]);ways.sort((a,b)=>hypot(...a)-hypot(...b))
const bufA=new Float64Array(120),bufB=new Float64Array(120),val=new Float64Array(40)
class Plan{
 constructor(key,q=sources.get(key)){
  const s=q.size||1.15;this.key=key;this.q=q;this.cells=new Map();this.seeds=new Map();this.ready=false
  const fit=l=>l?2*l/max(1,round(2*l/s)):s;this.sx=fit(q.w);this.sz=fit(q.d);this.sy=q.H?q.H/max(1,round(q.H/s)):s
  this.ox=q.w?-q.w-this.sx/2:0;this.oz=q.d?-q.d-this.sz/2:0;this.span=max(this.sx,this.sy,this.sz)
  this.work=this.run()
 }
 id(i,j,k){return i+64+128*(j+64+128*(k+64))}
 seed(i,j,k){const id=this.id(i,j,k);let s=this.seeds.get(id);if(!s)this.seeds.set(id,s=[this.ox+(i+.5+.52*(hash(i,j,k,1)-.5))*this.sx,(j+.5+.46*(hash(i,j,k,2)-.5))*this.sy,this.oz+(k+.5+.52*(hash(i,j,k,3)-.5))*this.sz,id,i,j,k]);return s}
 nearest(x,y,z){
  const a=floor((x-this.ox)/this.sx),b=floor(y/this.sy),c=floor((z-this.oz)/this.sz);let best=null,d0=1e9
  for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++)for(let k=c-1;k<=c+1;k++){const s=this.seed(i,j,k),d=(x-s[0])**2+(y-s[1])**2+(z-s[2])**2;if(d<d0){d0=d;best=s}}
  return best
 }
 cell(s){let c=this.cells.get(s[3]);if(!c)this.cells.set(s[3],c={id:s[3],seed:s,lo:[1e9,1e9,1e9],hi:[-1e9,-1e9,-1e9],links:new Map(),area:0,big:0,n:[0,1,0],tone:[0,0,0],parts:{}});return c}
 link(a,b,l){if(a===b)return;const A=this.cells.get(a),B=this.cells.get(b);if(!A||!B)return;A.links.set(b,(A.links.get(b)||0)+l);B.links.set(a,(B.links.get(a)||0)+l)}
 part(c,which){return c.parts[which]??={v:[],i:[],map:new Map()}}
 // One polygon of vertices that belongs to a cell.
 put(c,which,poly,area,n){
  const p=this.part(c,which),k=p.v.length/F;for(const q of poly)for(let j=0;j<F;j++)p.v.push(q[j]);for(let i=1;i<poly.length-1;i++)p.i.push(k,k+i,k+i+1)
  this.measure(c,poly,area,n)
 }
 measure(c,poly,area,n){
  for(const q of poly)for(let j=0;j<3;j++){if(q[j]<c.lo[j])c.lo[j]=q[j];if(q[j]>c.hi[j])c.hi[j]=q[j]}
  c.area+=area;if(area>c.big){c.big=area;c.n=n}for(let j=0;j<3;j++)c.tone[j]+=poly[0][6+j]*area
 }
 *run(){
  const q=this.q;let n=0
  for(const which of ['near','room','far','glass']){
   const mesh=q[which]?.();if(!mesh?.i.length)continue
   let V=mesh.v;const I=mesh.i
   if(which==='room'&&q.shift){const e=q.shift.elements;V=Float32Array.from(V);for(let i=0;i<V.length;i+=F){const x=V[i],y=V[i+1],z=V[i+2];V[i]=e[0]*x+e[4]*y+e[8]*z+e[12];V[i+1]=e[1]*x+e[5]*y+e[9]*z+e[13];V[i+2]=e[2]*x+e[6]*y+e[10]*z+e[14]}}
   const solid=which==='near'||which==='room'
   for(let t=0;t<I.length;t+=3){
    this.triangle(which,V,I[t],I[t+1],I[t+2],solid);if((++n&63)===0)yield n
   }
  }
  // Pieces that only touch, such as a beam laid against a wall, hold as well.
  const list=[...this.cells.values()],near=.09
  for(const a of list){const [, , , ,i,j,k]=a.seed;for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){const b=this.cells.get(this.id(i+x,j+y,k+z));if(!b||b===a||b.id<a.id||a.links.has(b.id))continue;if([0,1,2].every(m=>a.lo[m]<b.hi[m]+near&&b.lo[m]<a.hi[m]+near))this.link(a.id,b.id,.12)}}
  yield n
  for(const c of list){
   for(const p of Object.values(c.parts)){p.map=null;p.v=new Float32Array(p.v);p.i=new Uint32Array(p.i)}
   c.mid=c.lo.map((x,m)=>(x+c.hi[m])/2);c.tone=c.tone.map(x=>x/max(.001,c.area));
  }
  this.stand(list);this.seeds=new Map([...this.seeds].filter(([,s])=>s));this.ready=true
 }
 // What rests on the ground. Only here the land itself is asked.
 stand(list){for(const c of list){const g=this.q.base?this.q.base(c.mid[0],c.mid[2]):0;c.ground=g;c.anchor=c.lo[1]<g+.32&&c.area>.02}this.solid=list.filter(c=>c.area>.02);this.total=list.reduce((s,c)=>s+(c.anchor&&c.hi[1]-c.ground<.4?0:c.area),0)}
 triangle(which,V,a,b,c,solid){
  const A=a*F,B=b*F,C=c*F,ax=V[A],ay=V[A+1],az=V[A+2],bx=V[B],by=V[B+1],bz=V[B+2],cx=V[C],cy=V[C+1],cz=V[C+2]
  const la=hypot(bx-ax,by-ay,bz-az),lb=hypot(cx-bx,cy-by,cz-bz),lc=hypot(ax-cx,ay-cy,az-cz),long=max(la,lb,lc)
  let nx=(by-ay)*(cz-az)-(bz-az)*(cy-ay),ny=(bz-az)*(cx-ax)-(bx-ax)*(cz-az),nz=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);const twice=hypot(nx,ny,nz);if(twice<1e-9)return
  nx/=twice;ny/=twice;nz/=twice
  // The stored normal knows which side is out. The winding does not.
  if(nx*V[A+3]+ny*V[A+4]+nz*V[A+5]<0){nx=-nx;ny=-ny;nz=-nz}
  const area=twice/2,s=this.nearest((ax+bx+cx)/3,(ay+by+cy)/3,(az+bz+cz)/3),tiny=long<this.span*.42
  if(tiny||long<this.span*1.1&&this.nearest(ax,ay,az)===s&&this.nearest(bx,by,bz)===s&&this.nearest(cx,cy,cz)===s){
   const k=this.cell(s),p=this.part(k,which),ids=[a,b,c].map(i=>{let j=p.map.get(i);if(j==null){j=p.v.length/F;p.map.set(i,j);for(let m=0;m<F;m++)p.v.push(V[i*F+m])}return j});p.i.push(...ids)
   if(which!=='far')this.measure(k,[[ax,ay,az,0,0,0,V[A+6],V[A+7],V[A+8]],[bx,by,bz],[cx,cy,cz]],area,[nx,ny,nz])
   return
  }
  // The triangle is cut in its own flat coordinates: a corner is u along one side
  // and w along the other. Colours and normals are only mixed for what remains.
  const alt=twice/long,deep=which==='near'?alt>.7?.17:alt>.3?.08:0:0,S=this.span*1.02,ux=bx-ax,uy=by-ay,uz=bz-az,wx=cx-ax,wy=cy-ay,wz=cz-az
  const lo=(p,q,r)=>min(p,q,r),hi=(p,q,r)=>max(p,q,r)
  const i0=floor((lo(ax,bx,cx)-this.ox)/this.sx)-1,i1=floor((hi(ax,bx,cx)-this.ox)/this.sx)+1,j0=floor(lo(ay,by,cy)/this.sy)-1,j1=floor(hi(ay,by,cy)/this.sy)+1,k0=floor((lo(az,bz,cz)-this.oz)/this.sz)-1,k1=floor((hi(az,bz,cz)-this.oz)/this.sz)+1
  const at=(u,w)=>{const r=1-u-w,x=new Array(F);for(let m=0;m<F;m++)x[m]=m===9||m===10&&V[A+9]<100?V[A+m]:V[A+m]*r+V[B+m]*u+V[C+m]*w;return x}
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)for(let k=k0;k<=k1;k++){
   const o=this.seed(i,j,k),o0=o[0],o1=o[1],o2=o[2];if(abs((o0-ax)*nx+(o1-ay)*ny+(o2-az)*nz)>S)continue
   let N=3,p=bufA,q=bufB;p[0]=0;p[1]=0;p[2]=0;p[3]=1;p[4]=0;p[5]=0;p[6]=0;p[7]=1;p[8]=0
   for(let m=0;m<26&&N;m++){
    const y=ways[m],e=this.seed(i+y[0],j+y[1],k+y[2]),px=2*(e[0]-o0),py=2*(e[1]-o1),pz=2*(e[2]-o2)
    const g0=e[0]*e[0]+e[1]*e[1]+e[2]*e[2]-o0*o0-o1*o1-o2*o2-px*ax-py*ay-pz*az,gu=-(px*ux+py*uy+pz*uz),gw=-(px*wx+py*wy+pz*wz)
    let some=false,all=true;for(let n=0;n<N;n++){const f=g0+gu*p[n*3]+gw*p[n*3+1];val[n]=f;if(f<0)some=true;else all=false}
    if(!some)continue;if(all){N=0;break}
    let K=0;for(let n=0;n<N;n++){const u=n+1===N?0:n+1,fa=val[n],fb=val[u];if(fa>=0){q[K*3]=p[n*3];q[K*3+1]=p[n*3+1];q[K*3+2]=p[n*3+2];K++}
     if(fa>=0!==fb>=0){const h=fa/(fa-fb);q[K*3]=p[n*3]+(p[u*3]-p[n*3])*h;q[K*3+1]=p[n*3+1]+(p[u*3+1]-p[n*3+1])*h;q[K*3+2]=fa>=0?e[3]:p[n*3+2];K++}}
    const x=p;p=q;q=x;N=K<3?0:K
   }
   if(!N)continue
   let part=0;for(let m=1;m<N-1;m++)part+=abs((p[m*3]-p[0])*(p[m*3+4]-p[1])-(p[m*3+3]-p[0])*(p[m*3+1]-p[1]));part*=area;if(part<2e-4)continue
   const c0=this.cell(o),poly=[];for(let m=0;m<N;m++)poly.push(at(p[m*3],p[m*3+1]))
   if(which==='far'){const g=this.part(c0,which),n0=g.v.length/F;for(const x of poly)for(let m=0;m<F;m++)g.v.push(x[m]);for(let m=1;m<N-1;m++)g.i.push(n0,n0+m,n0+m+1);continue}
   this.put(c0,which,poly,part,[nx,ny,nz])
   if(solid)for(let m=0;m<N;m++){
    const tag=p[m*3+2];if(!tag)continue
    const P=poly[m],Q=poly[(m+1)%N],l=hypot(P[0]-Q[0],P[1]-Q[1],P[2]-Q[2]);if(l<.02)continue
    ;(this.joins??=[]).push(o[3],tag,l)
    if(!deep||l<.06)continue
    // The broken edge: paler than the surface, as deep as the wall.
    const e=this.seeds.get(tag);let ex=e[0]-o0,ey=e[1]-o1,ez=e[2]-o2;const w=hypot(ex,ey,ez),mat=P[9]%100===M.wood||P[9]===M.glow||P[9]===M.view?M.wood:M.rock,back=x=>{const y=[...x];y[0]-=nx*deep;y[1]-=ny*deep;y[2]-=nz*deep;return y},dress=(x,k)=>{x[3]=ex/w;x[4]=ey/w;x[5]=ez/w;for(let j=6;j<9;j++)x[j]=min(1,x[j]*k+.03);x[9]=mat;x[10]=0;x[11]=1;return x}
    const g=this.part(c0,which),n0=g.v.length/F;for(const x of [dress([...P],1.12),dress([...Q],1.12),dress(back(Q),.8),dress(back(P),.8)])g.v.push(...x);g.i.push(n0,n0+1,n0+2,n0,n0+2,n0+3)
   }
  }
  if(this.joins){for(let i=0;i<this.joins.length;i+=3)this.link(this.joins[i],this.joins[i+1],this.joins[i+2]);this.joins=null}
 }
}
// Works for a few milliseconds and gives the plan once it is complete.
export function plan(key,ms=1e9){
 let p=plans.get(key);if(!p){if(!sources.has(key))return null;plans.set(key,p=new Plan(key))}
 if(p.ready)return p
 const t=performance.now();while(!p.ready){if(p.work.next().done)break;if(performance.now()-t>ms)return null}
 p.work=null;return p
}
export const planned=key=>!!plans.get(key)?.ready
// The same on the second thread (workshop.js), ahead of time. Whoever strikes a
// house before its plan has come back gets it made here, as before.
let lend=null;const sent=new Map();export const lendPlans=f=>{lend=f;if(!f)sent.clear()}
export function sendPlan(key,urgent=false){
 if(!lend||sent.get(key)==='failed')return false;if(sent.size&&[...sent.values()].filter(q=>q==='out').length>(urgent?2:0)||plans.has(key)&&!plans.get(key).ready)return sent.get(key)==='out'||!plans.has(key)
 const q=sources.get(key);if(!q)return false;const job={size:q.size,w:q.w,d:q.d,H:q.H,shift:q.shift?[...q.shift.elements]:null,meshes:{}},give=[]
 for(const k of ['near','room','far','glass']){const m=q[k]?.();if(!m?.i.length)continue;const v=new Float32Array(m.v),i=m.i.slice();job.meshes[k]={v,i};give.push(v.buffer);if(i.buffer)give.push(i.buffer)}
 sent.set(key,'out');lend(key,job,give);return true
}
export function cutPlan(key,job){
 const q={size:job.size,w:job.w,d:job.d,H:job.H,shift:job.shift?{elements:job.shift}:null};for(const [k,m] of Object.entries(job.meshes))q[k]=()=>m
 const P=new Plan(key,q);while(!P.work.next().done);const cells=[...P.cells.values()],give=new Set();for(const c of cells)for(const p of Object.values(c.parts)){give.add(p.v.buffer);give.add(p.i.buffer)}return {out:{cells,seeds:[...P.seeds]},give:[...give]}
}
export function planBack(key,out){
 sent.delete(key);if(!out){sent.set(key,'failed');return}if(plans.get(key)?.ready||!sources.has(key))return
 const P=new Plan(key);P.cells=new Map(out.cells.map(c=>[c.id,c]));P.seeds=new Map(out.seeds);P.stand(out.cells);P.work=null;P.ready=true;plans.set(key,P)
}
// All the given cells of one kind of surface, as one model.
export function gather(P,which,ids){
 let n=0,k=0;const l=[];for(const id of ids){const p=P.cells.get(id)?.parts[which];if(p?.i.length){l.push(p);n+=p.v.length;k+=p.i.length}}
 const v=new Float32Array(n),i=n/F>65534?new Uint32Array(k):new Uint16Array(k);let a=0,b=0
 for(const p of l){v.set(p.v,a);const off=a/F,q=p.i;for(let j=0;j<q.length;j++)i[b+j]=q[j]+off;a+=p.v.length;b+=q.length}
 return {v,i}
}
