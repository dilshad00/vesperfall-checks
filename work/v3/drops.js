import {v,sin,cos,abs,min,max,hypot,floor,clamp,TAU} from './core'
import {touchBox} from './physics'
import {waterAt} from './places'
import {CELL} from './flood'
// Moving water, drop by drop. Every particle is about a litre: it falls, it
// presses its neighbours away when they crowd and draws them near when they
// drift apart (Clavet, Beaudoin, Poulin: particle-based viscoelastic fluid
// simulation, 2005), it slides down slopes and round walls. Where it comes to
// rest its litres go into the ground grid of flood.js; where the grid runs over
// an edge they come out again as drops. Nothing is made and nothing is lost.
export const MOST=1700,LITRE=.001
const H=.2,INV=1/H,REST=2.6,STIFF=.0021,NEAR=.0052,G=9.81,SIZE=2048,B=2048,R=Math.random
const none=[],T=256,TC=.125,PAIRS=30000
export class Drops{
 constructor(land){
  const f=()=>new Float32Array(SIZE);this.land=land;this.n=0;this.x=f();this.y=f();this.z=f();this.u=f();this.w=f();this.q=f();this.V=f();this.px=f();this.py=f();this.pz=f();this.age=f();this.low=f();this.kind=new Uint8Array(SIZE)
  this.head=new Int32Array(B);this.next=new Int32Array(SIZE);this.fh=new Float32Array(T*T);this.fk=new Float64Array(T*T).fill(NaN);this.ft=new Int32Array(T*T);this.beat=0;this.walls=new Map();this.pools=new Map();this.lost=0
 }
 // kind: 0 loose, 1 held by a spell, 2 thrown, 3 spray without weight in the balance
 add(x,y,z,u,w,q,V,kind=0){if(this.n>=MOST||!(V>0))return -1;const i=this.n++;this.x[i]=x;this.y[i]=y;this.z[i]=z;this.u[i]=u;this.w[i]=w;this.q[i]=q;this.V[i]=V;this.age[i]=this.low[i]=0;this.kind[i]=kind;return i}
 drop(i){const j=--this.n;if(i===j)return;for(const a of [this.x,this.y,this.z,this.u,this.w,this.q,this.V,this.px,this.py,this.pz,this.age,this.low,this.kind])a[i]=a[j]}
 // The held ball grows without new drops: one of those already there takes the water in.
 swell(V){for(let n=0;n<24;n++){const i=floor(R()*this.n);if(this.kind[i]===1){this.V[i]+=V;return true}}return false}
 volume(k=-1){let s=0;for(let i=0;i<this.n;i++)if(this.kind[i]!==3&&(k<0||this.kind[i]===k))s+=this.V[i];return s}
 // The ground is looked up once for every handbreadth and remembered for a while.
 floorAt(i,j){const k=(j&255)*T+(i&255),id=i*1e6+j;if(this.fk[k]!==id||this.beat-this.ft[k]>50){this.fk[k]=id;this.ft[k]=this.beat;this.fh[k]=this.land.floor(i*TC,j*TC)}return this.fh[k]}
 ground(x,z){const X=x/TC,Z=z/TC,i=floor(X),j=floor(Z),a=X-i,b=Z-j,p=this.floorAt(i,j),q=this.floorAt(i+1,j),r=this.floorAt(i,j+1),s=this.floorAt(i+1,j+1);this.gx=((q-p)*(1-b)+(s-r)*b)/TC;this.gz=((r-p)*(1-a)+(s-q)*a)/TC;return p*(1-a)*(1-b)+q*a*(1-b)+r*(1-a)*b+s*a*b}
 // Rivers and lakes do not move, so their level is asked for once.
 poolAt(x,z){const i=floor(x*2),j=floor(z*2),k=i*16384+j;let q=this.pools.get(k);if(q===undefined){const p=waterAt(i/2+.25,j/2+.25);this.pools.set(k,q=p?p.y:-99)}return q}
 near(w,x,z){const i=floor(x*2),j=floor(z*2),k=i*4096+j;let q=this.walls.get(k);if(!q||this.beat-q.at>70)this.walls.set(k,q={at:this.beat,l:w.space.around(i/2+.25,j/2+.25,.4).filter(b=>!b.body&&!b.step&&!b.felled)});return q.l}
 step(w,dt){
  this.beat++;if(!this.n)return
  if(this.walls.size>900)this.walls.clear();if(this.pools.size>4000)this.pools.clear();if(this.dirt!==w.land.dirt.moved){this.dirt=w.land.dirt.moved;this.ft.fill(-99)}
  const {x,y,z,u,w:vy,q:vz,V,px,py,pz,age,low,kind,head,next}=this,F=w.flood,hold=w.orb,spin=w.whirl,keep=Math.exp(-.12*dt)
  for(let i=0;i<this.n;i++){
   age[i]+=dt
   if(kind[i]===1&&hold){age[i]=0;const dx=hold.x-x[i],dy=hold.y-y[i],dz=hold.z-z[i],l=hypot(dx,dy,dz)||1,r=hold.r||.3,pull=l<r?l*4:min(r*4+(l-r)*34,46),calm=Math.exp(-(l<r+.4?6.5:3.2)*dt);
    // A large ball is filled evenly: every drop has a place of its own in it, and the whole turns slowly.
    if(r>.62){const c1=1-2*((i*.7548777)%1),s1=Math.sqrt(1-c1*c1),f=i*.5698403*TAU+this.beat*.009,R0=r*.93*Math.cbrt(((i*7919)%997+1)/998)*(1+.05*sin(this.beat*.05+i*.02)),X=hold.x+R0*s1*sin(f)-x[i],Y=hold.y+R0*c1-y[i],Z0=hold.z+R0*s1*cos(f)-z[i],L=hypot(X,Y,Z0)||1,k=min(L*30,60)/L,q1=Math.exp(-6*dt);u[i]=(u[i]+X*k*dt)*q1;vy[i]=(vy[i]+Y*k*dt)*q1;vz[i]=(vz[i]+Z0*k*dt)*q1;px[i]=x[i];py[i]=y[i];pz[i]=z[i];x[i]+=u[i]*dt;y[i]+=vy[i]*dt;z[i]+=vz[i]*dt;continue}
    u[i]=(u[i]+(dx/l*pull-dz*2.4)*dt)*calm;vy[i]=(vy[i]+dy/l*pull*dt)*calm;vz[i]=(vz[i]+(dz/l*pull+dx*2.4)*dt)*calm}
   else{if(kind[i]===1)kind[i]=0;vy[i]-=G*dt;u[i]*=keep;vy[i]*=keep;vz[i]*=keep
    if(spin){const dx=x[i]-spin.x,dz=z[i]-spin.z,l=hypot(dx,dz)||.1;if(l<3.2*spin.k&&y[i]<spin.y+3.6){u[i]+=(dz/l*24-dx/l*11)*dt;vz[i]+=(-dx/l*24-dz/l*11)*dt;vy[i]+=17*dt*spin.k;low[i]=0}}}
   px[i]=x[i];py[i]=y[i];pz[i]=z[i];x[i]+=u[i]*dt;y[i]+=vy[i]*dt;z[i]+=vz[i]*dt
  }
  // Who is beside whom: every pair is found once.
  head.fill(-1);const n=this.n,ci=this.ci??=new Int32Array(SIZE),cj=this.cj??=new Int32Array(SIZE),ck=this.ck??=new Int32Array(SIZE),rho=this.rho??=new Float32Array(SIZE),close=this.close??=new Float32Array(SIZE),A=this.A??=new Int16Array(PAIRS),Q=this.Q??=new Int16Array(PAIRS),W=this.W??=new Float32Array(PAIRS);let m=0
  for(let i=0;i<n;i++){rho[i]=close[i]=0;if(kind[i]===3)continue;const a=ci[i]=floor(x[i]*INV),b=cj[i]=floor(y[i]*INV),c=ck[i]=floor(z[i]*INV),k=(Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(c,83492791))&(B-1);
   // Those already in their places are the partners of the ones that come after.
   const X=x[i],Y=y[i],Zz=z[i];for(let p=a-1;p<=a+1;p++){const h1=Math.imul(p,73856093);for(let q=b-1;q<=b+1;q++){const h2=h1^Math.imul(q,19349663);for(let r=c-1;r<=c+1;r++)for(let j=head[(h2^Math.imul(r,83492791))&(B-1)];j>=0;j=next[j]){if(ci[j]!==p||cj[j]!==q||ck[j]!==r)continue;const dx=x[j]-X,dy=y[j]-Y,dz=z[j]-Zz,d2=dx*dx+dy*dy+dz*dz;if(d2>=H*H||m>=PAIRS)continue;const e=1-Math.sqrt(d2)*INV,e2=e*e;A[m]=i;Q[m]=j;W[m++]=e;rho[i]+=e2;rho[j]+=e2;close[i]+=e2*e;close[j]+=e2*e}}}
   next[i]=head[k];head[k]=i}
  const pr=i=>clamp((rho[i]-REST)*STIFF,-.0011,.02)
  for(let k=0;k<m;k++){const i=A[k],j=Q[k],e=W[k];let dx=x[j]-x[i],dy=y[j]-y[i],dz=z[j]-z[i];const d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(d<1e-4){dx=R()-.5;dy=R()-.5;dz=R()-.5}const s=min(.016,((pr(i)+pr(j))*e+(close[i]+close[j])*NEAR*e*e)*.5)/max(d,.01);dx*=s;dy*=s;dz*=s;x[i]-=dx;y[i]-=dy;z[i]-=dz;x[j]+=dx;y[j]+=dy;z[j]+=dz
   // Neighbours share a little of their speed.
   const o=.055*e*dt,fx=(u[j]-u[i])*o,fy=(vy[j]-vy[i])*o,fz=(vz[j]-vz[i])*o;px[i]-=fx;py[i]-=fy;pz[i]-=fz;px[j]+=fx;py[j]+=fy;pz[j]+=fz}
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<n;i++){if(x[i]<x0)x0=x[i];if(x[i]>x1)x1=x[i];if(y[i]<y0)y0=y[i];if(y[i]>y1)y1=y[i];if(z[i]<z0)z0=z[i];if(z[i]>z1)z1=z[i]}
  const inside=(p,m)=>p.x>x0-m&&p.x<x1+m&&p.z>z0-m&&p.z<z1+m
  const folk=w.folk.filter(a=>a.hp>0&&inside(a,.5)),hit=this.hit??=new Map(),I=1/dt,things=w.loose?.near(w.p.x,w.p.z,16).filter(b=>!b.hung&&b!==w.hold?.b&&inside(b.c,b.rad)&&b.c.y>y0-b.rad&&b.c.y<y1+b.rad)||[]
  // Which things stand near which drop: they are sorted into cells of a metre once.
  const yard=this.yard??=new Map();yard.clear();for(const b of things){const m=b.rad+.02;for(let i=floor(b.c.x-m),i1=floor(b.c.x+m);i<=i1;i++)for(let j=floor(b.c.z-m),j1=floor(b.c.z+m);j<=j1;j++){const k=i*8192+j,l=yard.get(k);l?l.push(b):yard.set(k,[b])}}
  for(let i=this.n-1;i>=0;i--){
   const r=.035;let wet=false,touch=false
   // Walls, trees, tables.
   if(kind[i]!==1)for(const b of this.near(w,x[i],z[i])){const c=w.space.contact(x[i],z[i],y[i]-r,2*r,r,b);if(!c)continue;const top=b.rad?b.y+b.h:b.y1;if(py[i]>=top-.02&&top-y[i]<.22){y[i]=top+r;touch=true}else{x[i]+=c.x*c.d;z[i]+=c.z*c.d}}
   if(kind[i]!==3&&things.length)for(const b of yard.get(floor(x[i])*8192+floor(z[i]))||none){const c=b.c;if(abs(c.x-x[i])>b.rad||abs(c.y-y[i])>b.rad||abs(c.z-z[i])>b.rad)continue;const q=touchBox(b,x[i],y[i],z[i],r);if(!q)continue;x[i]+=q.x*q.d;y[i]+=q.y*q.d;z[i]+=q.z*q.d;const k=min(.5,V[i]*1000/b.spec.mass)*.8,s=hypot(u[i],vy[i],vz[i]);if(s>1.2){if(b.sleep&&k*s>.01)w.loose.wake(b);if(!b.sleep){b.vx+=(u[i]-b.vx)*k;b.vy+=(vy[i]-b.vy)*k*.5;b.vz+=(vz[i]-b.vz)*k}}if(b.fire&&kind[i])b.fire=null}
   if(kind[i]!==3&&kind[i]!==1)for(const a of folk){const dx=x[i]-a.x,dz=z[i]-a.z,l=hypot(dx,dz);if(l>.3||y[i]<a.y||y[i]>a.y+1.75)continue;const s=hypot(u[i],vz[i]);if(kind[i]===2&&s>2){const q=hit.get(a.id)||{V:0,x:0,z:0,a};q.V+=V[i];q.x+=u[i]*V[i];q.z+=vz[i]*V[i];q.at=this.beat;hit.set(a.id,q);kind[i]=0}x[i]=a.x+dx/(l||1)*.3;z[i]=a.z+dz/(l||1)*.3}
   const g=this.ground(x[i],z[i]),gx=this.gx,gz=this.gz
   const pool=this.poolAt(x[i],z[i]),fl=F?F.height(x[i],z[i]):-99,Y=max(pool,fl)
   if(kind[i]!==1&&Y>g&&y[i]<Y-.01){
    // Into water that stands: the litres join it, and a ring runs out.
    const s=abs(vy[i]);if(s>.8)w.ripples?.drop(x[i],z[i],min(.05,.008*s),.15);if(kind[i]!==3){if(fl>=pool)F.pour(x[i],z[i],V[i],max(.2,1.25*Math.cbrt(V[i])),u[i],vz[i]);else{F?.sip?.(x[i],z[i],-V[i]);this.lost+=V[i]}}this.drop(i);continue
   }
   if(y[i]<g+r){
    const N=1/Math.sqrt(1+gx*gx+gz*gz),e=(g+r-y[i])*N;x[i]-=gx*N*e;y[i]+=N*e;z[i]-=gz*N*e;touch=true
   }
   u[i]=clamp((x[i]-px[i])*I,-14,14);vy[i]=clamp((y[i]-py[i])*I,-16,14);vz[i]=clamp((z[i]-pz[i])*I,-14,14)
   if(touch){
    if(kind[i]===3){this.drop(i);continue}if(kind[i]===2){this.put?.(x[i],y[i],z[i]);kind[i]=0}
    const k=Math.exp(-1.5*dt);u[i]*=k;vz[i]*=k;low[i]+=dt*(hypot(u[i],vz[i])<.5?3:1);if(vy[i]>1.2)vy[i]=1.2
    // At rest: the ground takes it over.
    if(low[i]>.55){if(F?.pour(x[i],z[i],V[i],max(.25,1.25*Math.cbrt(V[i])),u[i],vz[i])){this.drop(i);continue}if(low[i]>7){this.drop(i);continue}}
   }
   if(age[i]>25||y[i]<g-3)this.drop(i)
  }
  for(const [id,q] of hit)if(this.beat-q.at>3){hit.delete(id);w.soaked?.(q.a,q)}
 }
}
// What the picture needs of a drop.
export function drawDrops(w,r){const d=w.drops;r.wet=d?.n?d:null}
// Drops thrown up by a splash. In water that stands they are real litres of it.
export function spray(w,x,y,z,n,power){
 const d=w.drops;if(!d)return;for(let i=0;i<n&&d.n<MOST*.9;i++){const a=R()*TAU,s=(.4+1.2*R())*power,take=w.flood?.draw_(x,z,.0002,.4)||0;d.add(x+sin(a)*.08,y+.05+.05*R(),z+cos(a)*.08,sin(a)*s,(1.2+2.2*R())*power,cos(a)*s,take>.00005?take:.00015,take>.00005?0:3)}
}
