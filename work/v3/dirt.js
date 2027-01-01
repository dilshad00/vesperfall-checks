import {spot} from './graveyard'
import {v,at,add,min,max,clamp,lerp,abs,sin,cos,floor,round,hypot,sqrt,smooth,hash,noise,tint,blend,rng,PI,TAU,UP} from './core'
import {Mesh,MAT as M} from './mesh'
import {bridges} from './layout'
import {PITS,PRACTICE} from './places'
import {waterNow} from './flood'
import {gameHours} from './decay'
import {onWay} from './upkeep'
// The soil. On top of the metre grid of the land lies a fine one, eight points
// to the metre, kept only where something has happened. Every point knows how
// much firm ground was cut away under it and how much loose earth lies on it.
// Earth is never erased, only moved: a spade throws it, a blast scatters it, a
// slope that is too steep slides, feet pack it, and rain turns it to mud.
export const C=.125,N=32,SPAN=C*N,DEEPEST=2.3
const REPOSE=.72,FIRM=2.7,KEEP=700
const id=(i,j)=>(i+32768)*65536+j+32768
const lump=(gx,gz)=>hash(gx*.731+11,gz*.573-7)
class Chunk{
 constructor(i,j){this.i=i;this.j=j;this.cut=new Float32Array(N*N);this.loose=new Float32Array(N*N);this.mask=0;this.dirty=true;this.stale=true;this.rev=1;this.mesh=null;this.hot=new Uint8Array(N*N);this.base=null;this.shut=new Uint8Array(N*N);this.green=new Float32Array(N*N);this.at=null}
}
// ---- a chunk as text: centimetres, run by run
const pack=a=>{let out='',i=0;while(i<a.length){const q=max(0,min(900,round(a[i]*100)));let n=1;while(i+n<a.length&&n<255&&max(0,min(900,round(a[i+n]*100)))===q)n++;out+=String.fromCharCode(q+48)+String.fromCharCode(n+48);i+=n}return out}
const unpack=(t,a)=>{let i=0;for(let k=0;k+1<t.length;k+=2){const q=(t.charCodeAt(k)-48)/100,n=t.charCodeAt(k+1)-48;for(let j=0;j<n&&i<a.length;j++)a[i++]=q}}
const alive=new WeakMap()
export function dirtOf(land){
 const s=land.s;s.dirt??={};let all=alive.get(s.dirt);if(!all)alive.set(s.dirt,all={})
 const d=all[land.zone]??=new Dirt(s.dirt,land.zone);d.land=land;d.adopt();return d
}
export class Dirt{
 constructor(store,zone){
  this.store=store;this.zone=zone;this.chunks=new Map();this.active=[];this.clods=[];this.wet=0;this.moved=0
  for(const [k,[a,b,g]] of Object.entries(store[zone]||{})){const [i,j]=k.split(',').map(Number),c=this.chunk(i,j);unpack(a,c.cut);unpack(b,c.loose);if(g)unpack(g,c.green);this.masks(c)
   // Steep heaps of an older game are looked at once more and may slide.
   for(let o=0;o<N*N;o++)if(c.loose[o]>.3)this.heat(i*N+(o&31),j*N+(o>>5))}
 }
 // Holes of older games were one depth to the metre.
 adopt(){
  const s=this.land.s;if(!s.digs)return
  for(const [k,d] of Object.entries(s.digs)){const [z,x,q]=k.split(',').map(Number);if(z!==this.zone||!(d>0))continue;delete s.digs[k];const X=round(x/C),Z=round(q/C);for(let a=-7;a<=7;a++)for(let b=-7;b<=7;b++){const w=(1-abs(a)/8)*(1-abs(b)/8)*d,c=this.make(X+a,Z+b),o=this.o;c.cut[o]=max(c.cut[o],w);c.stale=true}}
 }
 saveAll(){for(const d of Object.values(alive.get(this.store)||{}))d.save()}
 save(){
  // Trodden traces are forgotten first, so that a save never grows without end.
  const out={},list=[];for(const c of this.chunks.values()){let sum=0;for(let k=0;k<N*N;k++)sum+=c.cut[k]+c.loose[k];if(sum>.4)list.push([sum,c])}
  list.sort((a,b)=>b[0]-a[0]);for(const [,c] of list.slice(0,KEEP))out[c.i+','+c.j]=c.green.some(g=>g>.005)?[pack(c.cut),pack(c.loose),pack(c.green)]:[pack(c.cut),pack(c.loose)]
  this.store[this.zone]=out
 }
 chunk(i,j){const k=id(i,j);let c=this.chunks.get(k);if(!c)this.chunks.set(k,c=new Chunk(i,j));return c}
 // The chunk of a point, and the place of the point in it, left in this.o.
 make(gx,gz){const c=this.chunk(gx>>5,gz>>5);this.o=(gz&31)*N+(gx&31);return c}
 find(gx,gz){const c=this.chunks.get(id(gx>>5,gz>>5));this.o=(gz&31)*N+(gx&31);return c}
 d(gx,gz){const c=this.find(gx,gz);return c?c.loose[this.o]-c.cut[this.o]:0}
 // How much the ground here is above or below what nature made.
 delta(x,z){
  if(!this.chunks.size)return 0
  const X=x/C,Z=z/C,i=floor(X),j=floor(Z)
  if(!this.chunks.has(id(i>>5,j>>5))&&!this.chunks.has(id((i+1)>>5,(j+1)>>5)))return 0
  const u=X-i,w=Z-j;return (this.d(i,j)*(1-u)+this.d(i+1,j)*u)*(1-w)+(this.d(i,j+1)*(1-u)+this.d(i+1,j+1)*u)*w
 }
 looseAt(x,z){if(!this.chunks.size)return 0;const c=this.find(round(x/C),round(z/C));return c?c.loose[this.o]:0}
 // Dug or heaped, whatever has grown there since.
 dug(x,z){if(!this.chunks.size)return false;const c=this.find(round(x/C),round(z/C));return !!c&&c.cut[this.o]+c.loose[this.o]>.022}
 // Bare earth: no grass, no flowers, no paving. Seeds take first here, then there.
 bare(x,z){if(!this.chunks.size)return false;const i=round(x/C),j=round(z/C),c=this.find(i,j);return !!c&&c.cut[this.o]+c.loose[this.o]>.022&&c.green[this.o]<.4+.45*lump(i>>2,j>>2)}
 // Hours go by: green comes back to dug earth, from the first blades to thick
 // grass in about two days, sooner after rain. Where people walk nothing grows,
 // but feet and rain level small marks within a day and shallow ones in a few. A few patches in every step.
 grow(now,path,budget=3){
  if(!this.chunks.size)return;const l=this.ring??=[];if(!l.length)l.push(...this.chunks.values())
  while(budget-->0&&l.length){
   const c=l.pop();if(!this.chunks.has(id(c.i,c.j)))continue;const h=now-(c.at??=now);if(h<2)continue;c.at=now
   let sum=0,seen=false;const way=!!path&&path((c.i+.5)*SPAN,(c.j+.5)*SPAN,2.9)
   for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=j*N+i,d=c.cut[o]+c.loose[o];if(d<=0)continue
    const X=(c.i*N+i)*C,Z=(c.j*N+j)*C,on=way&&path(X,Z)
    if(d<(on?.33:c.green[o]>=1?.055:0)&&h>0){const k=Math.exp(-h/(on&&d>.07?40:9));c.cut[o]=c.cut[o]*k<.004?0:c.cut[o]*k;c.loose[o]=c.loose[o]*k<.004?0:c.loose[o]*k;seen=true}
    if(on)c.green[o]=0;else{const g=c.green[o],q=min(1,g+h/36*(.6+.8*lump(c.i*N+i>>1,c.j*N+j>>1))*(1+.6*this.wet));if(q!==g){c.green[o]=q;if((g*8|0)!==(q*8|0))seen=true}}
    sum+=c.cut[o]+c.loose[o]
   }
   if(sum<=0){this.chunks.delete(id(c.i,c.j));for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const q=this.chunks.get(id(c.i+a,c.j+b));if(q){q.dirty=q.stale=true;q.rev++}}(this.healed??=[]).push(c);this.moved+=.001;continue}
   if(seen){c.dirty=c.stale=true;c.rev++}
  }
 }
 openCell(x,z){if(!this.chunks.size)return false;const i=floor(x),j=floor(z),c=this.chunks.get(id(i>>2,j>>2));if(!c)return false;if(c.stale)this.masks(c);return !!(c.mask>>((j&3)*4+(i&3))&1)}
 // Where nothing can be dug or heaped: floors, bridges, cellars, walls.
 closed(x,z){
  const l=this.land;if(l.deck(x,z)!=null)return true
  if(!this.zone){if(abs(z+24.25)<5.6&&bridges.some(b=>abs(x-b)<2.5))return true;if(PITS.some(([a,b,c,d])=>x>=a-.2&&x<=b+1.2&&z>=c-.2&&z<=d+1.2))return true}
  if(!this.zone&&hypot(x-PRACTICE.x,z-PRACTICE.z)<7.6)return true
  return !!this.wall?.(x,z)
 }
 touch(c,gx,gz){
  c.dirty=c.stale=true;c.rev++;c.green[(gz&31)*N+(gx&31)]=0
  // The seam belongs to both sides.
  const a=gx&31,b=gz&31;const l=a<4?-1:a>28?1:0,u=b<4?-1:b>28?1:0;if(l||u)for(const [p,q] of [[l,0],[0,u],[l,u]])if(p||q){const o=this.chunks.get(id(c.i+p,c.j+q))||((!p||a<=2||a>=30)&&(!q||b<=2||b>=30)?this.chunk(c.i+p,c.j+q):null);if(o)o.dirty=o.stale=true}
 }
 heat(gx,gz){const c=this.make(gx,gz);if(!c.hot[this.o]){c.hot[this.o]=1;this.active.push(gx,gz)}}
 each(x,z,R,f){const i0=Math.ceil((x-R)/C),i1=floor((x+R)/C),j0=Math.ceil((z-R)/C),j1=floor((z+R)/C);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const dx=i*C-x,dz=j*C-z,r=hypot(dx,dz);if(r<=R)f(i,j,r/R,dx,dz)}}
 // Takes earth out in the shape of a bowl. What comes up is returned in cubic metres.
 // shape(u,dx,dz) gives the depth at a point, 0..1 of depth.
 scoop(x,z,R,depth,shape=null,limit=DEEPEST){
  let got=0
  this.each(x,z,R*1.02,(i,j,u,dx,dz)=>{
   const w=(shape?shape(u,dx,dz):sqrt(max(0,1-u*u)))*depth*(.86+.28*lump(i,j));if(w<=.002)return
   const c=this.make(i,j),o=this.o;if(this.shutAt(c,o,i,j))return;const a=min(c.loose[o],w);c.loose[o]-=a;const b=clamp(min(w-a,limit-c.cut[o]),0,9);c.cut[o]+=b;got+=a+b*1.12
   if(a+b>0){this.touch(c,i,j);this.heat(i,j);for(const [p,q] of round8)this.heat(i+p,j+q)}
  })
  this.moved+=got;if(got>0)this.land.onDig?.(x,z,R);return got*C*C
 }
 // The hoe: what is green goes, the earth stays where it is.
 hoe(x,z,R){let n=0;this.each(x,z,R,(i,j)=>{const c=this.make(i,j),o=this.o;if(this.shutAt(c,o,i,j))return;if(c.cut[o]+c.loose[o]<.03)c.loose[o]+=.034;if(c.green[o]>-2){c.green[o]=-2.6;n++;this.touch(c,i,j)}});if(n)this.moved+=.01;return n}
 // Lays loose earth down as a small cone.
 pour(x,z,V,R=.2){
  if(!(V>0))return 0
  const list=[];let sum=0;this.each(x,z,max(R,C*1.1),(i,j,u)=>{const w=(1-u*u)*(.55+.9*lump(i+3,j));if(w>0){const c=this.make(i,j);if(this.shutAt(c,this.o,i,j))return;list.push([i,j,w]);sum+=w}})
  if(!list.length)return 0
  const k=V/(C*C)/sum;for(const [i,j,w] of list){const c=this.make(i,j);c.loose[this.o]=min(2.5,c.loose[this.o]+w*k);this.touch(c,i,j);this.heat(i,j)}
  this.moved+=V;return V
 }
 // A foot, a hoof or something heavy: loose earth packs down and swells at the rim.
 press(x,z,R,deep){
  let any=false,out=0;const wet=this.wet
  this.each(x,z,R,(i,j,u)=>{const c=this.find(i,j);if(!c)return;const o=this.o,l=c.loose[o];if(l<.012||c.green[o]>.35)return;const a=min(l*.5,deep*(1-u*u*u)*(1+wet));if(a<.003)return;c.loose[o]-=a;out+=a;any=true;this.touch(c,i,j)})
  if(any&&out*C*C>.0004){const ring=[];this.each(x,z,R*1.7,(i,j,u)=>{if(u>.6&&this.find(i,j)?.loose[this.o]>.01)ring.push([i,j])});for(const [i,j] of ring){const c=this.make(i,j);c.loose[this.o]+=out*.45/ring.length;this.touch(c,i,j);this.heat(i,j)}}
  return any
 }
 // A blade, a sledge or a dragged weight: earth above its edge is shoved ahead
 // and spills to both sides, as it does before a plough.
 plough(x,z,dx,dz,R,edge,firm=0){
  const l=hypot(dx,dz);if(l<1e-4)return 0;dx/=l;dz/=l;let V=0
  this.each(x,z,R,(i,j,u)=>{const c=firm?this.make(i,j):this.find(i,j);if(!c||this.shutAt(c,this.o,i,j))return;const o=this.o,h=c.loose[o]-c.cut[o]-edge;let a=clamp(min(h,c.loose[o]),0,.2);c.loose[o]-=a;if(firm&&a<firm&&c.cut[o]<.5){const b=min(firm-a,max(0,h-a+firm));c.cut[o]+=b;a+=b}if(a>.001){V+=a;this.touch(c,i,j);this.heat(i,j)}})
  if(V){const n=5;for(let k=0;k<n;k++){const s=(k/(n-1)-.5)*2;this.pour(x+dx*R*(1.15-.35*s*s)-dz*s*R*.95,z+dz*R*(1.15-.35*s*s)+dx*s*R*.95,V*C*C/n,R*.42)}}
  return V
 }
 // Back to what it was, as far as earth is there to do it.
 mend(x,z,R=.95){
  let any=0;this.each(x,z,R,(i,j,u)=>{const c=this.find(i,j);if(!c)return;const o=this.o,k=smooth(1,.55,u);if(c.cut[o]+c.loose[o]<.004)return;any+=c.cut[o]+c.loose[o];const a=min(1,k*1.0);c.cut[o]=max(0,c.cut[o]-max(.76*k,c.cut[o]*a*.5));c.loose[o]*=1-a;if(c.cut[o]<.004)c.cut[o]=0;if(c.loose[o]<.004)c.loose[o]=0;this.touch(c,i,j);this.heat(i,j)});return any>.05
 }
 // Makes a stretch level: high spots are cut, hollows are filled. Returns what is still to do.
 grade(x,z,R,y,step){
  let left=0;this.each(x,z,R,(i,j,u)=>{const X=i*C,Z=j*C;if(this.closed(X,Z))return;const h=this.land.base(X,Z),c=this.make(i,j),o=this.o,now=h+c.loose[o]-c.cut[o],e=y-now;if(abs(e)<.006)return;const m=clamp(e,-step,step);if(m<0){const a=min(c.loose[o],-m);c.loose[o]-=a;c.cut[o]+=-m-a}else{const a=min(c.cut[o],m);c.cut[o]-=a;c.loose[o]+=m-a}left+=abs(e)-abs(m);this.touch(c,i,j)});return left
 }
 // The natural height of every point of a chunk, worked out once.
 under(c){const b=c.base=new Float32Array(N*N),l=this.land;for(let j=0;j<N;j++)for(let i=0;i<N;i++)b[j*N+i]=l.base((c.i*N+i)*C,(c.j*N+j)*C);return b}
 height(gx,gz){const c=this.find(gx,gz);if(!c)return this.land.base(gx*C,gz*C);const o=this.o;return (c.base||this.under(c))[o]+c.loose[o]-c.cut[o]}
 // Whether a point is closed is remembered until something is built or falls.
 shutAt(c,o,gx,gz){const q=c.shut[o];if(q)return q===2;const no=this.closed(gx*C,gz*C);c.shut[o]=no?2:1;return no}
 rebuilt(){for(const c of this.chunks.values())c.shut.fill(0)}
 // ---- sliding. Only points where something has moved are looked at.
 slide(budget=1800){
  const old=this.active;if(!old.length)return false
  this.active=[];const L=lerp(REPOSE,.26,smooth(.35,1,this.wet)),n=min(old.length,budget*2)
  for(let k=n;k<old.length;k++)this.active.push(old[k])
  let any=false
  for(let k=0;k<n;k+=2){
   const gx=old[k],gz=old[k+1],c=this.make(gx,gz),o=this.o,a=gx&31,b=gz&31,B=c.base||this.under(c),inner=a>0&&b>0&&a<31&&b<31;c.hot[o]=0
   if(this.holds?.length&&this.holds.some(h=>gx*C>h.x0&&gx*C<h.x1&&gz*C>h.z0&&gz*C<h.z1))continue
   const l=c.loose[o],h=B[o]+l-c.cut[o],q=lump(gx,gz),limit=L*(.84+.32*q),least=l>.002?limit:FIRM*(.8+.4*q);let bi=-1,bs=least
   for(let e=0;e<8;e++){let hh;if(inner){const t=o+RO[e];hh=B[t]+c.loose[t]-c.cut[t]}else hh=this.height(gx+RX[e],gz+RZ[e]);const g=(h-hh)/RD[e];
    // A wall takes no earth. Then it goes to the steepest side that is free, or a heap beside a tower would grow into a spike.
    if(g>bs){if(l>.002){const X=gx+RX[e],Z=gz+RZ[e];if(inner?this.shutAt(c,o+RO[e],X,Z):this.shutAt(this.make(X,Z),this.o,X,Z))continue}bs=g;bi=e}}
   if(bi<0)continue
   const X=gx+RX[bi],Z=gz+RZ[bi],far=RD[bi],d=this.make(X,Z),t=this.o;let give=0
   if(l>.002)give=min(l,(bs-limit)*far*.36)
   if(give<.002){
    // Firm ground stands in a steep face, then breaks off in lumps.
    if(bs>FIRM*(.8+.4*q)&&c.cut[o]<DEEPEST&&(c.cut[o]>0||d.loose[t]-d.cut[t]<-.05)&&!this.shutAt(c,o,gx,gz)){give=min(.08,(bs-FIRM*.75)*far*.24);c.cut[o]+=give}else continue
   }else{if(this.shutAt(d,t,X,Z))continue;c.loose[o]-=give}
   d.loose[t]+=give;this.touch(c,gx,gz);this.touch(d,X,Z);any=true;this.heat(gx,gz);this.heat(X,Z);for(let e=0;e<8;e++){this.heat(gx+RX[e],gz+RZ[e])}
  }
  return any
 }
 // ---- clods in the air
 fling(x,y,z,vx,vy,vz,V){if(!(V>0))return;if(this.clods.length>150){this.pour(x,z,V,.2);return}this.clods.push({x,y,z,vx,vy,vz,V,s:clamp(Math.cbrt(V)*.62,.022,.15),a:Math.random()*TAU,b:Math.random()*TAU,w:(Math.random()-.5)*14,t:0})}
 // Sends earth from one place towards another in n lumps.
 cast(from,to,V,n=14,wide=.3){for(let k=0;k<n;k++){const T=.42+.16*Math.random(),a=Math.random()*TAU,r=sqrt(Math.random())*wide,X=to.x+sin(a)*r,Z=to.z+cos(a)*r;this.fling(from.x+(Math.random()-.5)*.2,from.y+.1*Math.random(),from.z+(Math.random()-.5)*.2,(X-from.x)/T,(to.y-from.y)/T+4.9*T,(Z-from.z)/T,V/n)}}
 step(dt){
  if(this.clods.length){
   for(const c of this.clods){c.t+=dt;c.vy-=9.81*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.z+=c.vz*dt;c.a+=c.w*dt;c.b+=c.w*.7*dt
    const g=this.land.floor(c.x,c.z);if(c.y<g+c.s*.4&&c.vy<0||c.t>5){c.gone=true;const pool=this.zone?null:waterNow(c.x,c.z);if(!(pool&&g<pool.y-.1))this.pour(c.x,c.z,c.V,max(.17,c.s*2.4));this.landed?.(c)}}
   this.clods=this.clods.filter(c=>!c.gone)
  }
  return this.slide()
 }
 // ---- drawing
 masks(c){
  let m=0;for(let b=0;b<4;b++)for(let a=0;a<4;a++){let on=false;for(let j=-2;j<=10&&!on;j++)for(let i=-2;i<=10;i++){const gx=c.i*N+a*8+i,gz=c.j*N+b*8+j,q=this.find(gx,gz);if(q&&(q.cut[this.o]>.0005||q.loose[this.o]>.0005)){on=true;break}}if(on)m|=1<<(b*4+a)}
  const changed=m!==c.mask;c.mask=m;c.stale=false;return changed
 }
 // Before the land is drawn. Says which tiles of the land have to open or close a cell.
 fresh(eye,frame){
  const open=[];let budget=2
  const near=[];for(const c of this.chunks.values())if(c.dirty){const d=hypot((c.i+.5)*SPAN-eye.x,(c.j+.5)*SPAN-eye.z);if(d<64)near.push([d,c])}
  near.sort((a,b)=>a[0]-b[0])
  for(const [d,c] of near){
   const changed=(c.stale||!c.seen)&&(this.masks(c)||!c.seen);c.seen=true
   if(changed)open.push(c)
   if(changed||!c.mesh&&c.mask||budget>0&&(frame+c.i+c.j)%(d<9?2:5)===0){this.build(c);budget--;c.dirty=false}
  }
  return open
 }
 build(c){
  if(!c.mask){c.mesh=null;return}
  const m=c.mesh=new Mesh(),W=N+3,H=new Float32Array(W*W),D=new Float32Array(W*W),Lo=new Float32Array(W*W),G=new Float32Array(W*W),l=this.land,X0=c.i*N,Z0=c.j*N
  for(let j=0;j<W;j++)for(let i=0;i<W;i++){const gx=X0+i-1,gz=Z0+j-1,q=this.find(gx,gz),k=j*W+i,lo=q?q.loose[this.o]:0,cu=q?q.cut[this.o]:0;Lo[k]=lo;D[k]=lo+cu;G[k]=q?q.green[this.o]:0;const e=min(1,lo/.09)*(1-.6*G[k]);H[k]=(q?(q.base||this.under(q))[this.o]:l.base(gx*C,gz*C))+lo-cu+(e>0?(lump(gx*3,gz*3)-.5)*.055*e+(lump(gx>>1,(gz>>1)+9)-.5)*.045*e:0)}
  const tones=[];for(let j=0;j<=4;j++)for(let i=0;i<=4;i++)tones.push(l.color(c.i*4+i,c.j*4+j))
  // The rim of a hole does not follow the squares of the grid. Points at the
  // edge and at the foot of a steep face move onto the smooth line that runs
  // through the hole when it is looked at a little out of focus.
  const R=N+9,net=new Float32Array(R*R),blur=new Float32Array(R*R),tmp=new Float32Array(R*R),SX=new Float32Array((N+1)*(N+1)),SZ=new Float32Array((N+1)*(N+1));let steep=false
  // The nine patches round here, so that nothing has to be looked up point by point.
  for(let v0=-1;v0<=1;v0++)for(let u0=-1;u0<=1;u0++){const q=this.chunks.get(id(c.i+u0,c.j+v0));if(!q)continue;const i0=max(0,u0*N+4),i1=min(R,u0*N+N+4),j0=max(0,v0*N+4),j1=min(R,v0*N+N+4);for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){const o=(j-4-v0*N)*N+i-4-u0*N,d=q.cut[o]-q.loose[o];net[j*R+i]=d;if(d>.2)steep=true}}
  if(steep){
   for(let k=0;k<R*R;k++){const u=(net[k]-.08)/.22;blur[k]=u<=0?0:u>=1?1:u*u*(3-2*u)}
   for(let pass=0;pass<2;pass++){tmp.set(blur);for(let j=0;j<R;j++)for(let k=j*R+2,z=j*R+R-2;k<z;k++)tmp[k]=(blur[k-2]+blur[k+2]+4*(blur[k-1]+blur[k+1])+6*blur[k])/16;for(let k=2*R,z=R*(R-2);k<z;k++)blur[k]=(tmp[k-2*R]+tmp[k+2*R]+4*(tmp[k-R]+tmp[k+R])+6*tmp[k])/16}
   for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
    const k=(j+4)*R+i+4,d=net[k];let lo=9,hi=-9;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const q=net[k+b*R+a];if(q<lo)lo=q;if(q>hi)hi=q}
    if(hi-lo<.12||hi<.12)continue
    const top=d-lo<hi-d,gx=(blur[k+1]-blur[k-1])/2,gz=(blur[k+R]-blur[k-R])/2,g2=gx*gx+gz*gz;if(g2<1e-4)continue
    let t=((top?.4:.6)-blur[k])/g2,x=gx*t,z=gz*t;const l=hypot(x,z);const most=top?1.3:.72;if(l>most){x*=most/l;z*=most/l}SX[j*(N+1)+i]=x;SZ[j*(N+1)+i]=z
   }
  }
  const px=(i,j)=>(X0+i+SX[j*(N+1)+i])*C,pz=(i,j)=>(Z0+j+SZ[j*(N+1)+i])*C
  const index=new Int32Array((N+1)*(N+1)).fill(-1),wet=this.wet
  const vert=(i,j)=>{
   const q=j*(N+1)+i;if(index[q]>=0)return index[q]
   const k=(j+1)*W+i+1,h=H[k],n=v(H[k-1]-H[k+1],2*C,H[k-W]-H[k+W]).normalize(),gx=X0+i,gz=Z0+j
   const around=(H[max(0,k-3)]+H[min(W*W-1,k+3)]+H[max(0,k-3*W)]+H[min(W*W-1,k+3*W)])/4,shade=clamp(1-(around-h)*1.5,.5,1.06)
   const a=min(3,i>>3),b=min(3,j>>3),u=i/8-a,w=j/8-b,t=p=>(tones[b*5+a][p]*(1-u)+tones[b*5+a+1][p]*u)*(1-w)+(tones[b*5+a+5][p]*(1-u)+tones[b*5+a+6][p]*u)*w
   const r=lump(gx,gz),big=noise(gx*.11,gz*.11),lo=Lo[k],deep=D[k]-lo
   // Topsoil is dark, the ground under it warmer, a freshly thrown heap the lightest.
   let e=blend(blend(0x5b3c28,0x7a5136,big),blend(0x8a5a38,0xa8744a,r),clamp(lo*3.2)*.75+.12*r);if(deep>.03&&lo<.03)e=blend(e,deep>.55?0x8c6144:0x4e3424,.55);if(wet>.02)e=blend(e,0x6e3f1c,.62*wet);e=tint(e,(.8+.36*r)*(1-.2*wet))
   const on=smooth(.004,.035,D[k]+.012*(r-.5))*(1-.96*smooth(.12+.35*r,.5+.4*r,G[k])),col=[0,1,2].map(p=>lerp(t(p),e[p],on))
   return index[q]=m.vertex(v(px(i,j),h,pz(i,j)),n,col,M.soil,shade)
  }
  const wr=rng((hash(c.i-31,c.j+57)*4e8)|0)
  // Lumps push in and out by height as much as sideways.
  const rugged=(nn,p,inner)=>{const a=noise((p.x+p.z)*7,p.y*8)-.5,b=noise((p.x-p.z)*8+31,p.y*9-7)-.5;nn.normalize();return nn.add(v(b*1.1,a*1.7,-b*.9)).normalize()}
  const wall=(i,j,h,hi,lo2)=>{
   const x0=(X0+i)*C,z0=(Z0+j)*C,P=[v(px(i,j),h[0],pz(i,j)),v(px(i+1,j),h[1],pz(i+1,j)),v(px(i,j+1),h[2],pz(i,j+1)),v(px(i+1,j+1),h[3],pz(i+1,j+1))],top=l.base(x0+C/2,z0+C/2)
   // Which corners lie below. With one odd corner only half of the square is
   // wall: the other half is still grass, or already the floor.
   const K=(j+1)*W+i+1,all=[K,K+1,K+W,K+W+1],low=h.map(q=>(hi-q)/(hi-lo2)>.5),down=low.filter(Boolean).length,lone=down===1?low.indexOf(true):down===3?low.indexOf(false):-1,same=h.filter((_,q)=>q!==lone),odd=lone>=0&&max(...same)-min(...same)<.12?lone:-1
   let e
   if(odd>=0){
    const [s0,s1,rest]=[[1,2,[2,3,1]],[0,3,[0,2,3]],[0,3,[0,3,1]],[1,2,[0,2,1]]][odd];e=down===1?[s0,s1,odd,odd]:[odd,odd,s0,s1]
    const at0=[[i,j],[i+1,j],[i,j+1],[i+1,j+1]];m.i.push(...rest.map(q=>vert(...at0[q])))
   }else{const alongX=abs(h[1]-h[0])+abs(h[3]-h[2])>abs(h[2]-h[0])+abs(h[3]-h[1]);e=alongX?[0,2,1,3]:[1,0,3,2]}
   // Cut into bands along the way it falls, so that every band has its own earth.
   const [a0,a1,b0,b1]=e.map(q=>P[q]),ids=e.map(q=>all[q]),
   // The face turns softly from one cell to the next, or a wall looks like planks.
   [na,nb,nc,nd]=ids.map(k=>{const q=(((k/W)|0)+3)*R+k%W+3;return v((blur[q+1]-blur[q-1])*3,.25,(blur[q+R]-blur[q-R])*3).normalize()}),n=min(12,max(2,Math.ceil((hi-lo2)/.11)))
   const moss=G[K],turf=t0=>blend(t0,tones[(min(3,j>>3))*5+min(3,i>>3)],.72*smooth(.3,1,moss));const tone=p=>{const d=max(0,top-p.y),r=lump(round(p.x*40)+round(p.y*23),round(p.z*40)-round(p.y*17)),big=noise((p.x+p.z)*1.6,p.y*9+(p.x-p.z)*.7);let e=blend(0x2f1f15,0x4b3122,smooth(.05,.35,d));e=blend(e,0x64422c,smooth(.3,.9,d)*.8);e=turf(blend(e,0x24170f,.4*big));return tint(e,(.8+.26*r)*(1-.15*wet))}
   const N=v().crossVectors(b0.clone().sub(a0),(odd>=0&&down===3?b1:a1).clone().sub(a0)),turned=N.x*(na.x+nc.x)+N.z*(na.z+nc.z)<0;N.normalize();if(turned)N.negate();let last=null
   for(let q=0;q<=n;q++){const f=q/n,p=a0.clone().lerp(b0,f),u=a1.clone().lerp(b1,f),n0=rugged(na.clone().lerp(nc,f),p,q&&q<n),n1=rugged(nb.clone().lerp(nd,f),u,q&&q<n),d=max(0,top-min(p.y,u.y)),sh=clamp(1-.42*d,.5,1),A=m.vertex(p,n0,tone(p),M.soil,sh),B=m.vertex(u,n1,tone(u),M.soil,sh);if(last)turned?m.i.push(last[0],last[1],A,last[1],B,A):m.i.push(last[0],A,last[1],last[1],A,B);last=[A,B]}
   // Clods and small stones stick out of it.
   if(wr()<.5){const f=.2+.7*wr(),g=wr(),p=a0.clone().lerp(b0,f).lerp(a1.clone().lerp(b1,f),g),s=.012+.03*wr()*wr(),w=wr()*7,col=wr()<.25?0x7d7268:0x4a3020,Q=[0,1,2].map(q=>v(p.x+sin(w+q*2.09)*s,p.y+cos(w*1.3+q*2.09)*s,p.z+cos(w+q*2.09)*s)),T=p.clone().addScaledVector(N,s*1.3).add(v(0,s*.3,0));for(let q=0;q<3;q++)m.tri(Q[q],Q[(q+1)%3],T,tint(col,.7+.5*wr()),M.soil)}
  }
  for(let b=0;b<4;b++)for(let a=0;a<4;a++){if(!(c.mask>>(b*4+a)&1))continue
   for(let j=b*8;j<b*8+8;j++)for(let i=a*8;i<a*8+8;i++){
    // A steep place is a wall of earth with a face of its own: dark topsoil,
    // brown and wet below, with stones and roots in it. Grass stays on the edge.
    const k=(j+1)*W+i+1,h=[H[k],H[k+1],H[k+W],H[k+W+1]],hi=max(...h),lo2=min(...h)
    if(hi-lo2>.15&&max(D[k],D[k+1],D[k+W],D[k+W+1])>.12&&max(Lo[k],Lo[k+1],Lo[k+W],Lo[k+W+1])<.07){wall(i,j,h,hi,lo2);continue}
    const A=vert(i,j),B=vert(i+1,j),E=vert(i,j+1),F=vert(i+1,j+1);m.i.push(A,E,B,E,F,B)}
  }
  // Crumbs on everything that lies loose.
  const r=rng((hash(c.i+91,c.j-17)*4e8)|0)
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const lo=Lo[(j+1)*W+i+1],a=r(),b=r(),e=r(),f=r();if(lo<.018||a>.2+min(.22,lo*.8)||G[(j+1)*W+i+1]>.25+.3*b)continue
   const s=.012+.042*b*b+.012*min(1,lo*3),x=(X0+i+(e-.5)*.9)*C,z=(Z0+j+(f-.5)*.9)*C,y=H[(j+1)*W+i+1]+s*.25,g=tint(blend(0x6e472e,0xb07c50,a*3%1),(.72+.5*e)*(1-.32*wet)),w=a*40
   const P=[0,1,2].map(q=>v(x+sin(w+q*2.09)*s*(.8+.5*f),y-s*.3,z+cos(w+q*2.09)*s*(.8+.4*b))),T=v(x+(e-.5)*s,y+s*(.5+.5*b),z+(f-.5)*s);for(let q=0;q<3;q++)m.tri(P[q],P[(q+1)%3],T,tint(g,.84+.14*q),M.soil)
  }
  m.pack()
 }
 draw(r,frame){
  // Lumps in the air
  if(this.clods.length){clodMesh??=clod();for(const c of this.clods){const p=v(c.x,c.y,c.z);r.draw(clodMesh,at(p,c.a,c.b,0,c.s),p,c.s*1.5,1,c.s>.05,1-.3*this.wet)}}
 }
 at(i,j){return this.chunks.get(id(i,j))}
}
const RX=[1,-1,0,0,1,-1,1,-1],RZ=[0,0,1,-1,1,1,-1,-1],RO=RX.map((x,i)=>x+RZ[i]*N),RD=RX.map((x,i)=>C*hypot(x,RZ[i]))
const round8=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[-1,1,1.414],[1,-1,1.414],[-1,-1,1.414]]
// ---- a great lump of wet earth, as the spell holds it: smooth and heavy, with folds,
// pebbles and torn roots in it. n is one of three shapes.
const lumps=[]
export function mudLump(n){
 if(lumps[n])return lumps[n];const m=new Mesh(),r=rng(711+n*53),U=30,W=20,f=Array.from({length:5},(_,i)=>[1.3+i*1.15+r(),1.1+i*1.2+r(),1.4+i*1.1+r(),r()*TAU,.15/(1+i*.75)])
 const at0=(a,b)=>{const d=v(sin(b)*sin(a),cos(b),sin(b)*cos(a));let k=.86;for(const [x,y,z,s,g] of f)k+=g*sin(d.x*x*2.1+s+1.7*sin(d.y*y+s))*cos(d.z*z*1.9-s);k-=.05*(1-abs(sin(d.x*7+d.y*5+n)))**6;return d.multiplyScalar(k)}
 const P=[],ids=[];for(let j=0;j<=W;j++)for(let i=0;i<=U;i++)P.push(at0(i%U/U*TAU,clamp(j/W,.0001,.9999)*PI))
 const e=.03;for(let j=0;j<=W;j++)for(let i=0;i<=U;i++){const a=i%U/U*TAU,b=clamp(j/W,.03,.97)*PI,p=P[j*(U+1)+i],dx=at0(a+e,b).sub(at0(a-e,b)),dy=at0(a,b+e).sub(at0(a,b-e)),q=dy.cross(dx).normalize();if(q.dot(p)<0)q.negate();const deep=clamp((p.length()-.7)/.4),wet=noise(p.x*3+n*7,p.z*3+p.y*2);ids.push(m.vertex(p,q,tint(blend(0x3a2416,0x7a5234,clamp(.25+.6*deep+.35*(wet-.5))),.88+.2*r()),M.soil,.62+.38*deep))}
 for(let j=0;j<W;j++)for(let i=0;i<U;i++){const a=j*(U+1)+i,b=a+U+1;m.i.push(a,b,b+1,a,b+1,a+1)}
 for(let i=0;i<13;i++){const p=at0(r()*TAU,PI*(.15+.7*r())),s=.05+.07*r();m.oval(p,s*1.2,s*.8,s,tint(0x8b8378,.75+.4*r()),7,5,M.rock)}
 for(let i=0;i<11;i++){let p=at0(r()*TAU,PI*(.2+.65*r()));const d=p.clone().normalize();for(let k=0;k<4;k++){const q=p.clone().addScaledVector(d,.07).add(v((r()-.5)*.09,-.035*k,(r()-.5)*.09));m.rod(p,q,.012-.0024*k,.0096-.0024*k,k<2?0x5a4028:0x7c6040,4,M.wood,false);p=q}}
 return lumps[n]=m.pack()
}
let clodMesh=null
export function clod(){return clodMesh??=lumpOf()}
function lumpOf(){const m=new Mesh(),r=rng(5),P=[];for(const [x,y,z] of [[0,1,0],[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,-1,0]])P.push(v(x*(.7+.6*r()),y*(.6+.5*r()),z*(.7+.6*r())));for(let i=0;i<4;i++){const a=P[1+i],b=P[1+(i+1)%4];m.tri(P[0],b,a,tint(0x8a5c3c,.8+.3*r()),M.soil);m.tri(P[5],a,b,tint(0x6e472e,.8+.3*r()),M.soil)}return m.pack()}
// ------------------------------------------------------------- the world and its soil
export function stepDirt(w,dt){
 const l=w.land,d=l.dirt,p=w.p,t=w.s.time
 const wet=w.s.zone?0:w.air?.wet||0;d.wet=wet
 d.wall??=null;d.wall=(x,z)=>w.space.around(x,z,.12).some(b=>!b.rad&&!b.body&&!b.loose&&w.space.contact(x,z,l.ground(x,z)-.4,1,.1,b)||b.stone&&hypot(b.x-x,b.z-z)<b.rad*.8)
 // Heavy rain loosens what lay still.
 if(wet>.6&&w.number%240===7){for(const c of d.chunks.values())if(hypot((c.i+.5)*SPAN-p.x,(c.j+.5)*SPAN-p.z)<16){c.dirty=true;for(let k=0;k<N*N;k+=3)if(c.loose[k]>.05)d.heat(c.i*N+(k&31),c.j*N+(k>>5))}}
 const built=w.town.revision;if(d.built!==built){d.built=built;d.rebuilt()}
 const at0=d.moved;if(d.chunks.size)d.step(dt)
 if(w.number%20===3)d.grow(gameHours(w.s),w.s.zone?null:onWay)
 if(!d.chunks.size)return
 // Whatever stands or lies on ground that moves has to notice.
 if((d.moved!==at0||d.active.length>40)&&w.number%6===0)settleOn(w)
 if(w.number%2)return
 for(const a of [...w.folk,...(w.beasts||[])]){
  if(a.hp<=0||a.air||a.bird||hypot(a.x-p.x,a.z-p.z)>26)continue
  const q=a.trod;if(!q){a.trod={x:a.x,z:a.z,e:1};continue}
  const far=hypot(a.x-q.x,a.z-q.z),beast=!!a.kind,big=beast?clamp((a.rx||.2)+.25,.2,.6):.3;if(far<(beast?.34:.42))continue
  if(d.looseAt(a.x,a.z)>.015){const k=q.e*.11,yaw=a.yaw||0;d.press(a.x+cos(yaw)*k,a.z-sin(yaw)*k,.13+.05*(big>.4),.03+.03*big)}
  q.x=a.x;q.z=a.z;q.e*=-1
 }
}
export function settleOn(w,x=null,z=null,R=9){
 for(const b of w.loose?.near(x??w.p.x,z??w.p.z,R)||[])if(b.sleep&&!b.hung&&abs(b.c.y-b.spec.size[1]*.5-w.land.floor(b.c.x,b.c.z))>.03&&w.land.dirt.dug(b.c.x,b.c.z))w.loose.wake(b)
 for(const b of w.timber.bodies)if(x!=null&&hypot(b.c.x-x,b.c.z-z)<b.len*.5+R*.4){b.still=0;b.sleep=false}
 // The dead lie still under earth that is thrown on them. They only stir when the ground beneath them goes.
 for(const a of w.folk)if(a.fall&&!a.wrapped&&hypot(a.fall.points[0][0]-(x??w.p.x),a.fall.points[0][2]-(z??w.p.z))<R){
  const f=a.fall,P=f.points,loose=P.filter(q=>w.land.floor(q[0],q[2])<q[1]-.26).length;if(x!=null&&(loose>2||!f.rest)){if(!f.rest||loose>4){f.rest=false;f.life=min(f.life,1)}}
  const deep=P.every(q=>w.land.floor(q[0],q[2])>q[1]+.02)
  if(deep&&!f.under){f.under=true;f.rest=true;w.event?.('covered',a.id);if(hypot(a.x-w.p.x,a.z-w.p.z)<4&&!w.silent)w.say('The earth closes over '+a.name+'.',2.4)}else if(!deep&&f.under){f.under=false}
 }
}
// The traveller's own foot, every step.
export function tread(w,big=1){const p=w.p,d=w.land.dirt;if(!d.chunks.size)return;const yaw=p.walkYaw??p.yaw,e=d.foot=-(d.foot||1),x=p.x+cos(yaw)*.11*e+sin(yaw)*.1,z=p.z-sin(yaw)*.11*e+cos(yaw)*.1,l=d.looseAt(x,z);if(l<.012)return;d.press(x,z,.15*big,.05*big);if(d.wet>.5)for(let k=0;k<4;k++)d.fling(x,w.land.floor(x,z)+.05,z,(Math.random()-.5)*2,1+Math.random(),(Math.random()-.5)*2,.00006)}
// Deep loose earth is slow going, mud slower still.
export const drag=(w,x,z)=>{const d=w.land.dirt;if(!d.chunks.size)return 1;const l=d.looseAt(x,z);return 1-min(.55,l*1.1*(1+1.4*d.wet))}
// A crater: a bowl, a rim, and lumps thrown all round.
export function crater(w,x,z,R,deep){
 const d=w.land.dirt,y=w.land.floor(x,z),V=d.scoop(x,z,R,deep,u=>(1-u*u)**1.3);if(!(V>0))return 0
 const n=min(56,14+V*90|0);for(let k=0;k<n;k++){const a=TAU*k/n+Math.random()*.4,s=2+3.4*Math.random(),r=R*(.3+.5*Math.random());d.fling(x+sin(a)*r,y+.15,z+cos(a)*r,sin(a)*s,2.4+3.6*Math.random(),cos(a)*s,V*.42/n)}
 for(let k=0;k<16;k++){const a=TAU*k/16;d.pour(x+sin(a)*R*1.06,z+cos(a)*R*1.06,V*.58/16,R*.3)}
 w.wilds.refresh(x,z,(o,force)=>w.timber.fall(o,w.p,force,o.p));settleOn(w,x,z,R+4);return V
}
// One stroke of the spade: a bite of earth, thrown to the digger's right.
export function spadeful(w,x,z,yaw,keep=false){
 // The earth of a filled grave was never firm again.
 const soft=!w.s.zone&&(w.s.graves||[]).some(g=>{const k=spot(g.yard,g.slot);return abs(x-k.x)<.7&&abs(z-k.z)<1.3})
 const d=w.land.dirt,y=w.land.floor(x,z),V=d.scoop(x,z,.44,soft?.52:.3,(u,dx,dz)=>{const f=dx*sin(yaw)+dz*cos(yaw),s=dx*cos(yaw)-dz*sin(yaw);return sqrt(max(0,1-(f/.44)**2-(s/.36)**2))});if(!(V>.0006))return 0
 if(keep){settleOn(w,x,z,3);return V}
 const X=x+cos(yaw)*1.7+sin(yaw)*.25,Z=z-sin(yaw)*1.7+cos(yaw)*.25;d.cast(v(x,y+.25,z),v(X,w.land.floor(X,Z),Z),V,18,.3);settleOn(w,x,z,3);return V
}
// Wind of the Force spell strips the loose earth in front.
export function blowEarth(w,x,z,yaw,k=1){
 const d=w.land.dirt;if(!d.chunks.size)return;for(let i=0;i<7;i++){const a=yaw+(i/6-.5)*.8,f=1.2+.5*(i%3),X=x+sin(a)*f,Z=z+cos(a)*f;if(d.looseAt(X,Z)<.02)continue;const y=w.land.floor(X,Z);let V=0;d.each(X,Z,.45,(gx,gz,u)=>{const c=d.find(gx,gz);if(!c)return;const o=d.o,m=min(c.loose[o],.09*(1-u*u)*k);if(m>0){c.loose[o]-=m;V+=m*C*C;d.touch(c,gx,gz);d.heat(gx,gz)}});for(let n=0;n<7;n++)d.fling(X,y+.1,Z,sin(a)*(4+4*Math.random()),1.5+2.4*Math.random(),cos(a)*(4+4*Math.random()),V/7)}
}
// Something heavy comes down.
export function dent(w,x,z,mass,speed){
 const d=w.land.dirt,k=clamp((mass/160)*(speed/4),0,1);if(k<.12||w.land.deck(x,z)!=null)return;const V=d.scoop(x,z,.2+.3*k,(d.looseAt(x,z)>.03?.16:.07)*k);if(V>0)for(let i=0;i<8;i++){const a=i*PI/4;d.fling(x+sin(a)*.2,w.land.floor(x,z)+.1,z+cos(a)*.2,sin(a)*1.5,1.3+Math.random(),cos(a)*1.5,V/8)}
}
