import {clamp,min,max,abs,floor,round,hypot,smooth,approach,noise} from './core'
import {waterAt} from './places'
import {Drops,MOST} from './drops'
import {stepDrains,GRATES} from './drains'
import {stepDeluge} from './deluge'
import {SEA,river} from './layout'
import {FarWater} from './farwater'
import {sip} from './ponds'
// Water that is really there. Round the traveller the ground is laid out in
// cells of thirty centimetres, holes and heaps included. Every cell holds so
// much water, and between neighbours it runs through a pipe towards the lower
// surface (Mei, Decaudin, Hu: hydraulic erosion on the GPU, 2007). Rain falls
// into the cells, the soil drinks a little, the rest runs down, gathers in
// pits and ruts, and when it does not stop the river comes over its banks.
export const N=128,CELL=.3,DT=1/20,SHOWN=.012
const Q=N-1,DRY=.00042,RAIN=.00017,HITS=900,G=9.81,KEEP=.993
let now=null
// No ground is as flat as a table. In these small hollows the first puddles stand.
const dip=(x,z)=>{if(abs(x)>4||z<-20||z>11)return 0;let s=0;for(const [a,b] of GRATES){const l=(x-a)**2+(z-b)**2;if(l<3)s+=.07*(1-l/3)}return s}
const hollow=(x,z)=>dip(x,z)+.1*smooth(.46,.86,noise(x*.62+31.7,z*.62-8.3))+.018*noise(x*2.3,z*2.3)
// The water at a place at this moment: river, lake, or what the rain has left.
export const waterNow=(x,z)=>{const q=waterAt(x,z),f=now?now.level(x,z):null;return f&&(!q||f.y>q.y+.015)?f:q}
export const useFlood=f=>now=f
// Where a stream falls over a cliff its water is a thin sheet, never a column as high as the fall.
// At the lip itself the fall takes all of it (cascade.js), so the ground below is not filled from up there.
const atLip=(land,q,x,z)=>{if(q?.still!=='beck')return false;const l=hypot(q.fx,q.fz)||1,a=q.fx/l,b=q.fz/l,h=land.ground(x,z);return [.6,1.2].some(d=>land.ground(x+a*d,z+b*d)<h-1.2)}
const levelOf=(q,h)=>q.drop>.6?min(q.y,h+.3):q.y
export class Flood{
 constructor(land,saved){
  const f=()=>new Float32Array(N*N);this.land=land;this.H=f();this.D=f();this.L=f();this.R=f();this.T=f();this.B=f();this.X=f();this.Z=f();this.K=new Uint8Array(N*N);this.roof=new Uint8Array(N*N);this.lip=new Uint8Array(N*N);this.fix=f();this.O=f();this.F=f();this.tmp=[f(),f(),f()];this.new=new Uint8Array(N*N)
  this.ox=this.oz=1e9;this.keep=new Map();this.rise=saved?.rise||0;this.soak=saved?.soak||0;this.sum=0;this.clock=0;this.todo=[];this.seen=new Map();this.awake=false;this.far=new FarWater(land,hollow);this.far.film=saved?.film||0
  for(const [i,j,c] of saved?.cells||[])this.keep.set(i+','+j,[c/100,0])
 }
 get busy(){return this.awake}
 at(i,j){return (j&Q)*N+(i&Q)}
 has(i,j){return i>=this.ox&&j>=this.oz&&i<this.ox+N&&j<this.oz+N}
 steep(x,z){const l=this.land;return hypot(l.base(x+.6,z)-l.base(x-.6,z),l.base(x,z+.6)-l.base(x,z-.6))/1.2}
 // Ready is a cell whose ground is known. K: 0 unknown, 1 open, 2 shut, 3 river or lake.
 ground(i,j){
  const k=this.at(i,j),x=(i+.5)*CELL,z=(j+.5)*CELL,h1=hollow(x,z),h=this.land.ground(x,z)-h1,q=waterAt(x,z);this.H[k]=h;this.O[k]=h1;this.F[k]=0;this.new[k]=1;this.lip[k]=atLip(this.land,q,x,z)?1:0;this.fix[k]=q?this.lip[k]?h:levelOf(q,h):0;const o=this.house?.(x,z);if(o){this.H[k]=o.y;this.O[k]=0;this.K[k]=1}else this.K[k]=q&&h<q.y?3:1;this.roof[k]=o?1:0;for(const b of this.bags||[])if(b.full>0&&hypot(b.x-x,b.z-z)<.75)this.H[k]=max(this.H[k],h+.5*b.full)
  const s=this.keep.get(i+','+j);const high=abs(z-river(x))<70&&this.K[k]===1&&this.rise>.5?SEA+this.rise-this.H[k]:0;this.D[k]=s?s[0]:max(0,high,this.K[k]===1&&!o&&this.far.film>0?this.far.at(x,z,h1,this.steep(x,z),0):0);if(s)this.keep.delete(i+','+j);this.L[k]=this.R[k]=this.T[k]=this.B[k]=this.X[k]=this.Z[k]=0
 }
 leave(i,j){const k=this.at(i,j);if(this.K[k]===1&&this.D[k]>.03&&this.keep.size<9000)this.keep.set(i+','+j,[this.D[k],0]);this.K[k]=0;this.D[k]=0}
 follow(x,z){
  const a=round(x/CELL)-N/2,b=round(z/CELL)-N/2;if(abs(a-this.ox)<6&&abs(b-this.oz)<6)return
  const far=abs(a-this.ox)>=N||abs(b-this.oz)>=N,ox=this.ox,oz=this.oz
  if(!far)for(let j=oz;j<oz+N;j++)for(let i=ox;i<ox+N;i++)if(i<a||j<b||i>=a+N||j>=b+N)this.leave(i,j)
  if(far){if(ox<1e8)for(let j=oz;j<oz+N;j++)for(let i=ox;i<ox+N;i++)this.leave(i,j);this.K.fill(0);this.D.fill(0);this.todo.length=0;this.whole=false}
  this.ox=a;this.oz=b;const c=N/2,l=[];for(let j=b;j<b+N;j++)for(let i=a;i<a+N;i++)if(far||i<ox||j<oz||i>=ox+N||j>=oz+N)l.push(i,j)
  // The nearest ground first.
  if(far){const o=[];for(let k=0;k<l.length;k+=2)o.push([max(abs(l[k]-a-c),abs(l[k+1]-b-c)),l[k],l[k+1]]);o.sort((p,q)=>q[0]-p[0]);l.length=0;for(const [,i,j] of o)l.push(i,j)}
  this.todo.push(...l)
 }
 // Where somebody has dug or heaped, the ground is measured anew.
 dug(){
  const d=this.land.dirt;if(!d.chunks.size||this.dirtAt===d.moved)return;this.dirtAt=d.moved
  for(const c of d.chunks.values()){if(this.seen.get(c)===c.rev)continue;const x=c.i*4,z=c.j*4,a=floor(x/CELL)-1,b=floor(z/CELL)-1;if(!this.has(a+7,b+7))continue;this.seen.set(c,c.rev)
   for(let j=b;j<b+16;j++)for(let i=a;i<a+16;i++){if(!this.has(i,j))continue;const k=this.at(i,j);if(this.K[k]!==1&&this.K[k]!==3||this.roof[k])continue;const X=(i+.5)*CELL,Z=(j+.5)*CELL,h=this.land.ground(X,Z)-hollow(X,Z);this.H[k]=h}}
 }
 level(x,z){
  if(!this.awake)return null;const i=floor(x/CELL),j=floor(z/CELL);if(!this.has(i,j))return null;const k=this.at(i,j);if(this.K[k]!==1&&!(this.K[k]===3&&this.rise>.03)||this.D[k]<.035)return null
  const c=this.stream(x,z);return {y:this.H[k]+this.D[k],fx:clamp(this.X[k]+(c?c.x:0),-6,6),fz:clamp(this.Z[k]+(c?c.z:0),-6,6),flood:true}
 }
 // A river over its banks runs down the valley, fast in the middle, slower far from
 // it, faster still while a wave goes by. Null where there is no such current.
 stream(x,z){if(this.rise<.6)return null;const i=floor(x/CELL),j=floor(z/CELL);if(this.has(i,j)&&this.roof[this.at(i,j)])return null;const deep=this.has(i,j)?this.D[this.at(i,j)]:.5;if(deep<.12)return null;const w=this.wave!=null?max(0,1-abs(this.now-this.wave-7)/7):0,s=min(6,(this.rise-.5)*2.5*Math.exp(-max(0,abs(z-river(x))-5)/13)*(1+1.9*w)+w*1.1)*smooth(.1,.7,deep);return {x:s,z:s*.209*Math.cos(.222*x)}}
 // The ground here has changed.
 remeasure(x,z,r){for(let j=floor((z-r)/CELL);j<=(z+r)/CELL;j++)for(let i=floor((x-r)/CELL);i<=(x+r)/CELL;i++)if(this.has(i,j)){const k=this.at(i,j);if(!this.K[k])continue;const d=this.D[k],s=this.H[k]+d;this.ground(i,j);this.D[k]=min(d,max(0,s-this.H[k]))}}
 // Mean depth over a grate.
 around(x,z){const i=floor(x/CELL),j=floor(z/CELL);let s=0,n=0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)if(this.has(i+a,j+b)){s+=this.D[this.at(i+a,j+b)];n++}return n?s/n:0}
 height(x,z){const i=floor(x/CELL),j=floor(z/CELL);if(!this.awake||!this.has(i,j))return -99;const k=this.at(i,j);return this.D[k]<.035||this.K[k]!==1&&!(this.K[k]===3&&this.rise>.03)?-99:this.H[k]+this.D[k]}
 depth(x,z){const i=floor(x/CELL),j=floor(z/CELL);return this.awake&&this.has(i,j)?this.D[this.at(i,j)]:0}
 // Water added by a spell or taken out, in cubic metres. Returns how much it was.
 pour(x,z,V,r=.7,ux=0,uz=0){let n=0;const l=[],R=max(CELL,r);for(let j=floor((z-R)/CELL);j<=(z+R)/CELL;j++)for(let i=floor((x-R)/CELL);i<=(x+R)/CELL;i++)if(this.has(i,j)&&this.K[this.at(i,j)]===1){const w=max(.05,1-hypot((i+.5)*CELL-x,(j+.5)*CELL-z)/R);l.push([this.at(i,j),w]);n+=w}if(!n)return 0;this.awake=true;this.sum+=.1;for(const [k,w] of l){const a=V/(CELL*CELL)*w/n,m=a/(this.D[k]+a+.01);this.D[k]+=a;if(ux||uz){const s=this.D[k]*CELL*m*.6;if(ux>0)this.R[k]+=ux*s;else this.L[k]-=ux*s;if(uz>0)this.B[k]+=uz*s;else this.T[k]-=uz*s}}return V}
 // One drop taken from the surface near a point: where it was, and how much.
 take(x,z,r,V){for(let n=0;n<9;n++){const a=Math.random()*6.283,l=r*Math.sqrt(Math.random()),X=x+l*Math.sin(a),Z=z+l*Math.cos(a),i=floor(X/CELL),j=floor(Z/CELL);if(!this.has(i,j)){const q=waterAt(X,Z);if(!q?.still||this.land.ground(X,Z)>=q.y||!this.sip)continue;const V1=this.sip(X,Z,V);if(V1>0)return {x:X,z:Z,y:q.y,V:V1};continue}const k=this.at(i,j);if(this.K[k]===3){const V1=this.sip?this.sip(X,Z,V):V;if(!(V1>0))continue;return {x:X,z:Z,y:this.fix[k]+this.rise,V:V1}}if(this.K[k]!==1||this.D[k]<.004)continue;const got=min(V,this.D[k]*CELL*CELL);this.D[k]-=got/(CELL*CELL);if(got>V*.12)return {x:X,z:Z,y:this.H[k]+this.D[k],V:got};this.D[k]+=got/(CELL*CELL)}return null}
 // The surface of a lake has sunk or risen.
 relevel(){for(let j=this.oz;j<this.oz+N;j++)for(let i=this.ox;i<this.ox+N;i++){const k=this.at(i,j);if(!this.K[k]||this.roof[k])continue;const q=waterAt((i+.5)*CELL,(j+.5)*CELL);if(!q?.still)continue;this.fix[k]=this.lip[k]?this.H[k]:levelOf(q,this.H[k]);const under=this.H[k]<q.y;if(under&&this.K[k]===1){this.K[k]=3}else if(!under&&this.K[k]===3){this.K[k]=1;this.D[k]=0;this.L[k]=this.R[k]=this.T[k]=this.B[k]=0}}}
 // What has run down into a sunken lake or river becomes part of it and lifts its level.
 join(){let n=0;for(let j=this.oz+3;j<this.oz+N-3;j++)for(let i=this.ox+3;i<this.ox+N-3;i++){const k=this.at(i,j);if(this.K[k]!==1||this.roof[k]||!(this.D[k]>.02))continue;const x=(i+.5)*CELL,z=(j+.5)*CELL,q=waterAt(x,z);if(!q?.still||!(this.H[k]<q.y+.12||this.D[k]>.14&&hypot(this.X[k],this.Z[k])<.5))continue;const V=this.D[k]*CELL*CELL;this.D[k]=0;this.L[k]=this.R[k]=this.T[k]=this.B[k]=0;this.sip?.(x,z,-V);n+=V}return n}
 draw_(x,z,V,r=1){let got=0;const R=max(CELL,r);for(let j=floor((z-R)/CELL);j<=(z+R)/CELL&&got<V;j++)for(let i=floor((x-R)/CELL);i<=(x+R)/CELL&&got<V;i++)if(this.has(i,j)){const k=this.at(i,j);if(this.K[k]===3){if(hypot((i+.5)*CELL-x,(j+.5)*CELL-z)>R)continue;got=V;break}if(this.K[k]!==1||hypot((i+.5)*CELL-x,(j+.5)*CELL-z)>R)continue;const a=min(this.D[k],(V-got)/(CELL*CELL));this.D[k]-=a;got+=a*CELL*CELL}return got}
 step(dt,rain,x,z){
  // Dry soil drinks whatever falls. A shower never fills it; a storm does, after
  // some minutes, and only then does the water stay on top and the river swell.
  this.soak=approachTo(this.soak,clamp((rain-.25)*1.35),rain>this.soak*.8+.2?.0062*rain:.0034,dt);const full=smooth(.72,1,this.soak)
  this.rise=approachTo(this.rise,this.rush||(full>.2&&rain>.8?2.25:0),this.rush?.03:full>.2&&rain>.8?.0036*full:.0034,dt);if(this.rush&&this.rise>=this.rush-.01)this.rush=null
  if(this.wish>0)this.wish-=dt;if((this.farClock=(this.farClock||0)+dt)>.5){this.far.step(this.farClock,RAIN*rain,rain>.05?RAIN*(1.6-1.5*smooth(.8,1,this.soak)):DRY*(1-.55*this.soak));this.farClock=0}const need=rain>.05||this.wish>0||this.sum>.004||this.rise>.01||this.keep.size>0&&this.near(x,z);if(!need){if(this.awake){this.awake=false;this.ox=1e9;this.K.fill(0);this.D.fill(0);this.todo.length=0}return}
  this.awake=true;this.follow(x,z);for(let n=0;n<620&&this.todo.length;n++){const j=this.todo.pop(),i=this.todo.pop();if(this.has(i,j))this.ground(i,j)}if(!this.todo.length)this.whole=true
  this.clock+=dt;if(this.clock<DT)return;this.clock=min(DT,this.clock-DT);this.dug();this.flow(rain)
 }
 // For a spell: the ground round here is needed now, not in a moment.
 ensure(x,z){if(!this.awake){this.awake=true;this.sum=max(this.sum,.1);this.follow(x,z)}for(let n=0;n<2600&&this.todo.length;n++){const j=this.todo.pop(),i=this.todo.pop();if(this.has(i,j)&&!this.K[this.at(i,j)])this.ground(i,j)}if(!this.todo.length)this.whole=true}
 near(x,z){const a=floor(x/CELL),b=floor(z/CELL);for(const k of this.keep.keys()){const q=k.indexOf(',');if(abs(+k.slice(0,q)-a)<N/2&&abs(+k.slice(q+1)-b)<N/2)return true}return false}
 flow(rain){
  const {H,D,L,R,T,B,X,Z,K,fix,ox,oz,rise}=this,k0=DT*G*CELL*.92,area=CELL*CELL,drink=(rain>.05?RAIN*(1.6-1.5*smooth(.8,1,this.soak)):DRY*(1-.55*this.soak))*DT;let sum=0,gone=0
  // The rain comes in single drops. Each lands in one cell and leaves its water there.
  if(rain>.02){const n=round(HITS*min(1.5,rain)),each=RAIN*rain*DT*N*N/n;for(let e=0;e<n;e++){const i=ox+floor(Math.random()*N),j=oz+floor(Math.random()*N),k=this.at(i,j);if(K[k]===1&&!this.roof[k])D[k]+=each;if(this.patter&&e<26)this.patter(rain)}}
  // Pipes: the higher surface pushes harder.
  for(let j=oz;j<oz+N;j++){const row=(j&Q)*N,up=((j-1)&Q)*N,dn=((j+1)&Q)*N,a=j===oz,b=j===oz+N-1
   for(let i=ox;i<ox+N;i++){
    const c=i&Q,k=row+c;const t=K[k];if(t!==1&&t!==3){continue}
    if(t===3)D[k]=max(0,fix[k]+rise-H[k]);const d=D[k];if(d<=1e-5){L[k]=R[k]=T[k]=B[k]=0;continue}
    // Grass and soil hold a thin film back; only what stands above it runs.
    const grip=clamp((d-.0025)*9),s=H[k]+d,l=row+((i-1)&Q),r=row+((i+1)&Q),u=up+c,o=dn+c
    let fl=i===ox||!(K[l]&1)?0:max(0,L[k]*KEEP+k0*(s-H[l]-D[l])*grip),fr=i===ox+N-1||!(K[r]&1)?0:max(0,R[k]*KEEP+k0*(s-H[r]-D[r])*grip),ft=a||!(K[u]&1)?0:max(0,T[k]*KEEP+k0*(s-H[u]-D[u])*grip),fb=b||!(K[o]&1)?0:max(0,B[k]*KEEP+k0*(s-H[o]-D[o])*grip)
    // Never more than there is.
    const out=(fl+fr+ft+fb)*DT,have=d*area;if(out>have){const q=have/out;fl*=q;fr*=q;ft*=q;fb*=q}
    // Over an edge it does not run, it falls: those litres become drops.
    if(t===1&&out>.0002&&this.over){const lim=s-.2;let e=0,ex=0,ez=0;if(fl>0&&H[l]+D[l]<lim){e+=fl;ex-=fl;fl=0}if(fr>0&&H[r]+D[r]<lim){e+=fr;ex+=fr;fr=0}if(ft>0&&H[u]+D[u]<lim){e+=ft;ez-=ft;ft=0}if(fb>0&&H[o]+D[o]<lim){e+=fb;ez+=fb;fb=0}
     if(e>0){const q=min(e*DT,D[k]*area);if(this.over((i+.5)*CELL,s,(j+.5)*CELL,ex/e,ez/e,q,e/(max(.02,d)*CELL)))D[k]-=q/area;else{if(ex<0)fl=e;else if(ex>0)fr=e;else if(ez<0)ft=e;else fb=e}}}
    L[k]=fl;R[k]=fr;T[k]=ft;B[k]=fb
   }}
  for(let j=oz;j<oz+N;j++){const row=(j&Q)*N,up=((j-1)&Q)*N,dn=((j+1)&Q)*N,a=j===oz,b=j===oz+N-1
   for(let i=ox;i<ox+N;i++){
    const c=i&Q,k=row+c;if(K[k]!==1){if(K[k]===3){X[k]=Z[k]=0}continue}
    const l=i===ox?0:R[row+((i-1)&Q)],r=i===ox+N-1?0:L[row+((i+1)&Q)],u=a?0:B[up+c],o=b?0:T[dn+c],out=L[k]+R[k]+T[k]+B[k];let d=D[k]+DT*(l+r+u+o-out)/area;const e=d;d=max(0,d-drink);if(i<ox+2||i>ox+N-3||j<oz+2||j>oz+N-3){const up=rise>.5&&abs((j+.5)*CELL+24.25)<70?SEA+rise-H[k]:0;d=up>0?up:this.far.film>0?max(d*.96,min(d,.02),min(.09,this.far.brim<1?hollow((i+.5)*CELL,(j+.5)*CELL)-this.far.brim:0)):d*.96}gone+=e-d
    D[k]=d;if(d>SHOWN){sum+=d*area;const w=1/(max(.05,d)*CELL*2);X[k]+=((l-L[k]+R[k]-r)*w-X[k])*.25;Z[k]+=((u-T[k]+B[k]-o)*w-Z[k])*.25}else X[k]=Z[k]=0
   }}
  this.drift();this.sum=sum;this.gone=(this.gone||0)+gone*area;this.beat=(this.beat||0)+1
 }
 // Running water takes its own motion along: that makes tongues, bends and eddies
 // behind posts, where pipes alone would only level out. Where it tumbles down or
 // runs into itself it turns white, and the foam drifts on and fades.
 drift(){
  const {H,D,L,R,T,B,X,Z,K,F,ox,oz,tmp:[MX,MZ,FF]}=this,s=DT/CELL,fade=Math.exp(-DT*.8),still=Math.exp(-DT*1.1);let any=false
  for(let j=oz;j<oz+N;j++){const row=(j&Q)*N,dn=((j+1)&Q)*N;for(let i=ox;i<ox+N;i++){const c=i&Q,k=row+c;MX[k]=i<ox+N-1?R[k]-L[row+((i+1)&Q)]:0;MZ[k]=j<oz+N-1?B[k]-T[dn+c]:0;FF[k]=F[k]}}
  for(let j=oz+2;j<oz+N-2;j++){const row=(j&Q)*N,up=((j-1)&Q)*N,dn=((j+1)&Q)*N;for(let i=ox+2;i<ox+N-2;i++){
   const c=i&Q,k=row+c;if(K[k]!==1||D[k]<.02){F[k]*=.8;continue}const u=X[k],w=Z[k],q=hypot(u,w);if(q<.08){F[k]*=still;continue}
   const x=i-clamp(u*s,-1,1),z=j-clamp(w*s,-1,1),a=floor(x),b=floor(z),fx=x-a,fz=z-b,r0=(b&Q)*N,r1=((b+1)&Q)*N,a0=a&Q,a1=(a+1)&Q,w0=(1-fx)*(1-fz),w1=fx*(1-fz),w2=(1-fx)*fz,w3=fx*fz
   const l=row+((i-1)&Q),r=row+((i+1)&Q),o=dn+c,t=up+c
   if(D[k]>.05){if(K[r]===1&&D[r]>.05){const most=CELL*3.2*min(D[k],D[r]),m=clamp(MX[r0+a0]*w0+MX[r0+a1]*w1+MX[r1+a0]*w2+MX[r1+a1]*w3,-most,most);R[k]=max(0,m);L[r]=max(0,-m)}if(K[o]===1&&D[o]>.05){const most=CELL*3.2*min(D[k],D[o]),m=clamp(MZ[r0+a0]*w0+MZ[r0+a1]*w1+MZ[r1+a0]*w2+MZ[r1+a1]*w3,-most,most);B[k]=max(0,m);T[o]=max(0,-m)}}
   const y=H[k]+D[k],dive=max(K[l]&1?H[l]+D[l]-y:0,K[r]&1?H[r]+D[r]-y:0,K[t]&1?H[t]+D[t]-y:0,K[o]&1?H[o]+D[o]-y:0)/CELL,press=max(0,X[l]-X[r]+Z[t]-Z[o])
   F[k]=min(1,(FF[r0+a0]*w0+FF[r0+a1]*w1+FF[r1+a0]*w2+FF[r1+a1]*w3)*fade*(q<.5?.985:1)+DT*(max(0,min(1.6,dive)-.45)*max(0,q-.8)*3+max(0,press*q-1.3)*.8)*smooth(.035,.16,D[k]))
  }}
 }
 save(){const l=[];if(this.awake)for(let j=this.oz;j<this.oz+N;j++)for(let i=this.ox;i<this.ox+N;i++){const k=this.at(i,j);if(this.K[k]===1&&this.D[k]>.03&&l.length<3600)l.push([i,j,round(this.D[k]*100)])}for(const [k,q] of this.keep){if(l.length>=4800)break;const [i,j]=k.split(',');l.push([+i,+j,round(q[0]*100)])}return l.length||this.far.film>.001||this.rise>.01||this.soak>.02?{rise:round(this.rise*1e3)/1e3,soak:round(this.soak*1e3)/1e3,film:round(this.far.film*1e4)/1e4,cells:l}:null}
 // ---- how it looks: one surface over all cells
 // What the cells hold jumps from beat to beat and from cell to cell. The picture
 // follows it softly, and knows for dry cells how far they lie above the water
 // next to them, so that a shore is a line and never the edge of a square.
 look(){
  const {H,D,K,X,Z,O,ox,oz}=this,E=this.E??=new Float32Array(N*N),W=this.W??=new Uint8Array(N*N),T=this.want??=new Float32Array(N*N*4),n=N/8,wet=this.wet??=new Uint8Array(n*n),near=this.close??=new Uint8Array(n*n),swell=this.rise>.03,swift=this.rise>.6;wet.fill(0);near.fill(0)
  for(let j=0;j<N;j++){const row=((oz+j)&Q)*N;for(let i=0;i<N;i++){const k=row+((ox+i)&Q),o=K[k];if((o===1||o===3&&swell)&&D[k]>.004){W[k]=4;E[k]=H[k]+D[k];near[(j>>3)*n+(i>>3)]=1}else W[k]=0}}
  // Squares of ground with no water in or next to them need no more thought.
  const busy=this.busyAt??=new Uint8Array(n*n);busy.fill(0);for(let b=0;b<n;b++)for(let a=0;a<n;a++)if(near[b*n+a])for(let q=max(0,b-1);q<=min(n-1,b+1);q++)for(let p=max(0,a-1);p<=min(n-1,a+1);p++)busy[q*n+p]=1
  // Two rings of dry cells take the level of their wet neighbours.
  for(let ring=0;ring<2;ring++){const mark=ring?1:2,least=ring?2:4;for(let b=0;b<n;b++)for(let a=0;a<n;a++){if(!busy[b*n+a])continue;for(let j=max(1,b*8);j<min(N-1,b*8+8);j++){const r0=((oz+j-1)&Q)*N,r1=((oz+j)&Q)*N,r2=((oz+j+1)&Q)*N;for(let i=max(1,a*8);i<min(N-1,a*8+8);i++){
   const c=(ox+i)&Q,k=r1+c;if(W[k])continue;const l=(c-1)&Q,r=(c+1)&Q;let s=0,m=0
   if(W[r0+l]>=least){s+=E[r0+l];m++}if(W[r0+c]>=least){s+=E[r0+c];m++}if(W[r0+r]>=least){s+=E[r0+r];m++}if(W[r1+l]>=least){s+=E[r1+l];m++}if(W[r1+r]>=least){s+=E[r1+r];m++}if(W[r2+l]>=least){s+=E[r2+l];m++}if(W[r2+c]>=least){s+=E[r2+c];m++}if(W[r2+r]>=least){s+=E[r2+r];m++}
   if(m){E[k]=s/m;W[k]=mark}}}}}
  const mid=this.mid??=new Float32Array(N),lean=this.lean??=new Float32Array(N);let wave=0;if(swift){for(let i=0;i<N;i++){const x=(ox+i+.5)*CELL;mid[i]=river(x);lean[i]=.209*Math.cos(.222*x)}wave=this.wave!=null?max(0,1-abs(this.now-this.wave-7)/7):0}
  for(let b=0;b<n;b++)for(let a=0;a<n;a++){
   if(!busy[b*n+a]){for(let j=b*8;j<b*8+8;j++){const row=((oz+j)&Q)*N;for(let i=a*8;i<a*8+8;i++){const k=row+((ox+i)&Q);T[k*4]=H[k]+O[k]-.03;T[k*4+1]=-.1;T[k*4+2]=T[k*4+3]=0}}continue}
   for(let j=b*8;j<b*8+8;j++){const row=((oz+j)&Q)*N,z=(oz+j+.5)*CELL;for(let i=a*8;i<a*8+8;i++){
    const k=row+((ox+i)&Q),o=k*4,o1=K[k],g=H[k]+O[k],m=W[k];let d=-.1,y=g-.03,fx=0,fz=0
    if(m===4){d=D[k]-SHOWN;y=E[k];fx=X[k];fz=Z[k]
     if(swift&&D[k]>.12&&!this.roof[k]){const q=min(6,(this.rise-.5)*2.5*Math.exp(-max(0,abs(z-mid[i])-5)/13)*(1+1.9*wave)+wave*1.1)*smooth(.1,.7,D[k]);fx+=q;fz+=q*lean[i]}
     fx=fx>4?4:fx<-4?-4:fx;fz=fz>4?4:fz<-4?-4:fz
     if(d>0){const j0=max(0,j-2)>>3,j1=min(N-1,j+2)>>3,i0=max(0,i-2)>>3,i1=min(N-1,i+2)>>3;wet[j0*n+i0]=wet[j0*n+i1]=wet[j1*n+i0]=wet[j1*n+i1]=1}
    }else if(m){y=E[k];d=o1===1||o1===3&&swell?clamp(y-H[k]-SHOWN,-.1,-.004):-.05}
    if(d>-.02&&O[k]>0)y=max(y,min(g+.014,y+.12))
    T[o]=y;T[o+1]=d;T[o+2]=fx;T[o+3]=fz
   }}
  }
 }
 // In a closed room only the squares that reach into it are drawn.
 inside(o){const n=N/8,l=this.indoor??=new Uint8Array(n*n);for(let b=0;b<n;b++)for(let a=0;a<n;a++){const x=(this.ox+a*8+4)*CELL,z=(this.oz+b*8+4)*CELL;l[b*n+a]=this.wet[b*n+a]&&abs(x-o.mid.x)<o.hx+1.6&&abs(z-o.mid.z)<o.hz+1.6?1:0}return l}
 draw(r){
  const eye=r.cam.position,whole=this.awake&&this.whole,e=[(this.ox+1)*CELL,(this.oz+1)*CELL,(this.ox+N-1)*CELL,(this.oz+N-1)*CELL];if(!r.enclosed)this.far.draw(r,this,whole?e:null);if(!whole)return
  if(this.lookAt!==this.beat||this.lookX!==this.ox||this.lookZ!==this.oz){this.lookAt=this.beat;this.lookX=this.ox;this.lookZ=this.oz;this.look()}
  const T=this.want,S=this.shown??=new Float32Array(N*N*4),q=this.sheet??={data:new Float32Array(N*N*4),foam:new Uint8Array(N*N),wet:null,x:0,y:0,z:0,edge:null},dt=clamp(this.now-(this.drawnAt??-9),0,1),a=this.hurry||dt>=1?1:1-Math.exp(-dt*8),base=round(eye.y),fresh=this.new;this.drawnAt=this.now
  // Only squares with water in or beside them move; the others are set down once.
  const F=this.F,V=q.data,P=q.foam,n=N/8,busy=this.busyAt,c=a>.2?a:.2
  for(let e=0;e<n;e++)for(let u=0;u<n;u++){const on=busy[e*n+u];for(let j=e*8;j<e*8+8;j++){const row=((this.oz+j)&Q)*N;for(let i=u*8;i<u*8+8;i++){
   const k=row+((this.ox+i)&Q),o=k*4;if(!on||fresh[k]){S[o]=T[o];S[o+1]=T[o+1];S[o+2]=T[o+2];S[o+3]=T[o+3];P[k]=F[k]*255;fresh[k]=0}
   else{S[o]+=(T[o]-S[o])*a;S[o+1]+=(T[o+1]-S[o+1])*a;S[o+2]+=(T[o+2]-S[o+2])*a;S[o+3]+=(T[o+3]-S[o+3])*a;P[k]+=(F[k]*255-P[k])*c}
   V[o]=S[o]-base;V[o+1]=S[o+1];V[o+2]=S[o+2];V[o+3]=S[o+3]}}}
  q.wet=r.enclosed?this.inside(r.enclosed):this.wet;q.x=(this.ox+.5)*CELL;q.y=base;q.z=(this.oz+.5)*CELL;q.edge=e;r.flood(q)
 }
}
const approachTo=(a,b,speed,dt)=>a<b?min(b,a+speed*dt):max(b,a-speed*dt)
// Near by one sees where the drops strike: rings on water, a tiny crown on the ground.
function patter(w,rain){
 const d=w.drops,a=Math.random()*6.283,l=.8+5.5*Math.sqrt(Math.random()),x=w.p.x+Math.sin(a)*l,z=w.p.z+Math.cos(a)*l;if(!d||d.n>900||w.town.rooms.some(o=>abs(x-o.mid.x)<o.hx+.6&&abs(z-o.mid.z)<o.hz+.6))return
 const q=waterNow(x,z),g=w.land.floor(x,z);if(q&&q.y>g){w.ripples?.drop(x,z,.014,.12);if(Math.random()<.5)d.add(x,q.y+.02,z,0,.7+.5*Math.random(),0,.000006,3)}else for(let i=0;i<2;i++){const b=Math.random()*6.283,s=.35+.5*Math.random();d.add(x,g+.045,z,Math.sin(b)*s,.5+.7*Math.random(),Math.cos(b)*s,.000004,3)}
}
// Water that has come to an edge gathers there until it makes a drop.
function spill(w,x,y,z,dx,dz,q,s){
 const d=w.drops;if(!d||d.n>MOST*.8||hypot(x-w.p.x,z-w.p.z)>15)return false;const l=hypot(dx,dz)||1,L=w.edges??=new Map(),k=round(x/CELL)*8192+round(z/CELL);let e=(L.get(k)||0)+q
 while(e>.0004){const V=min(e,.0011),u=clamp(s,.35,2.6),a=Math.random()-.5,b=(Math.random()-.5)*.06;if(d.add(x+dx/l*.19+dz/l*a*.28,y-.015+b*.3,z+dz/l*.19-dx/l*a*.28,dx/l*u+b,-.1,dz/l*u+b,V)<0)break;e-=V}
 if(e>0)L.set(k,e);else L.delete(k);if(L.size>500){for(const [k,V] of L)w.flood.keepEdge?.(k,V);L.clear()}return true
}
export function stepFlood(w,dt){
 if(w.silent)return
 if(w.s.zone){useFlood(null);w.drops=null;return}
 w.drops??=new Drops(w.land);if(w.drops.land!==w.land)w.drops=new Drops(w.land)
 let f=w.flood;if(!f||f.land!==w.land){f=w.flood=new Flood(w.land,w.s.flood);f.sip=(x,z,V)=>sip(w,x,z,V);f.patter=rain=>patter(w,rain);f.over=(x,y,z,dx,dz,q,s)=>spill(w,x,y,z,dx,dz,q,s);f.house=(x,z)=>{for(const o of w.town.rooms){const a=abs(x-o.mid.x),b=abs(z-o.mid.z);if(a>o.hx+.3||b>o.hz+.3||o.fallen)continue;if(o.type==='vault')return {y:w.land.base(x+o.hx*3,z)+.05};if(a<o.hx-.15&&b<o.hz-.15)return {y:o.floor};const d=w.town.doors[o.id];return {y:o.floor+(d&&hypot(d.x-x,d.z-z)<1.15?.1:o.breached?.25:.6)}}return null}}
 f.now=w.s.time;useFlood(f);const rain=w.air?.rain||0;f.step(dt,rain*(1+1.6*max(0,(w.air?.storm||0)-.7)),w.p.x,w.p.z)
 stepDrains(w,dt);stepDeluge(w,dt);if(w.drops.n)f.wish=2;w.drops.step(w,dt)
 if(!f.awake)return
 if(f.soak>.93&&!w.s.soaked){w.s.soaked=true;w.say('The ground can drink no more.',3)}else if(f.soak<.5)w.s.soaked=false
 if(f.rise>.34&&!w.s.flooded){w.s.flooded=true;w.say('The river is over its banks.',3.2)}else if(f.rise<.1)w.s.flooded=false
 // What can swim is lifted.
 if(w.number%24===0){for(const b of w.loose?.near(w.p.x,w.p.z,17)||[])if(b.sleep&&!b.hung&&f.depth(b.c.x,b.c.z)>.07){
  // Only when the water round it is not the water it came to rest in.
  const q=f.level(b.c.x,b.c.z),y=q?q.y:0;if(b.lain!=null&&abs(b.lain-y)<.04&&!(q&&hypot(q.fx,q.fz)>.7))continue;b.lain=y;w.loose.wake(b)};for(const b of w.timber.bodies)if(b.sleep&&f.depth(b.c.x,b.c.z)>.12){b.sleep=false;b.still=0}for(const a of w.folk)if(a.fall?.rest&&!a.wrapped&&!a.fall.under&&f.depth(a.x,a.z)>.3)a.fall.rest=false}
}
