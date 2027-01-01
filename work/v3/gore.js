import {v,sin,cos,min,max,hypot,floor,clamp,smooth,at,TAU} from './core'
import {prop} from './props'
// Blood that runs. Every drop has weight, clings to its neighbours and shares their
// speed, so a cut pours in ropes and sheets instead of throwing beads. It runs down
// walls and slopes, gathers in the hollows, and dries into the ground. The picture
// is made by the same pass as the drops of water (render.js renderDrops), in red.
//   w.gore: the drops     w.springs=[{a,part,born,len,rate,beat}]: wounds that bleed
export const MOST=560
const H=.075,INV=1/H,B=1024,R=Math.random,G=9.81
class Gore{
 constructor(){const f=()=>new Float32Array(MOST);this.red=1;this.n=0;for(const k of ['x','y','z','u','w','q','V','age','low'])this[k]=f();this.kind=new Uint8Array(MOST);this.head=new Int32Array(B);this.next=new Int32Array(MOST);this.walls=new Map();this.beat=0}
 add(x,y,z,u,w,q,V){let i=this.n;if(i>=MOST){i=floor(R()*MOST)}else this.n++;this.x[i]=x;this.y[i]=y;this.z[i]=z;this.u[i]=u;this.w[i]=w;this.q[i]=q;this.V[i]=V;this.age[i]=this.low[i]=0;this.kind[i]=0}
 drop(i){const j=--this.n;if(i!==j)for(const k of ['x','y','z','u','w','q','V','age','low','kind'])this[k][i]=this[k][j]}
 near(w,x,z){const k=floor(x*2)*4096+floor(z*2);let q=this.walls.get(k);if(!q||this.beat-q.at>50)this.walls.set(k,q={at:this.beat,l:w.space.around(floor(x*2)/2+.25,floor(z*2)/2+.25,.4)});return q.l}
 step(w,dt){
  this.beat++;const n=this.n;if(!n)return;if(this.walls.size>300)this.walls.clear()
  const {x,y,z,u,w:vy,q:vz,age,low,head,next}=this;head.fill(-1)
  // Clinging: close drops are pulled together, crowded ones pushed apart, all share their speed.
  for(let i=0;i<n;i++){
   if(low[i]>1.2&&u[i]===0&&vz[i]===0)continue
   const a=floor(x[i]*INV),b=floor(y[i]*INV),c=floor(z[i]*INV)
   for(let p=a-1;p<=a+1;p++)for(let q=b-1;q<=b+1;q++)for(let r=c-1;r<=c+1;r++)for(let j=head[(Math.imul(p,73856093)^Math.imul(q,19349663)^Math.imul(r,83492791))&(B-1)];j>=0;j=next[j]){
    const dx=x[j]-x[i],dy=y[j]-y[i],dz=z[j]-z[i],d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(d>H||d<1e-5)continue
    const e=1-d*INV,f=(e>.62?-26*(e-.62):3.2*e)*dt/d*1.6,o=min(.45,7*e*dt);u[i]+=dx*f;vy[i]+=dy*f;vz[i]+=dz*f;u[j]-=dx*f;vy[j]-=dy*f;vz[j]-=dz*f
    const U=(u[j]-u[i])*o*.5,Y=(vy[j]-vy[i])*o*.5,Z=(vz[j]-vz[i])*o*.5;u[i]+=U;vy[i]+=Y;vz[i]+=Z;u[j]-=U;vy[j]-=Y;vz[j]-=Z}
   const k=(Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(c,83492791))&(B-1);next[i]=head[k];head[k]=i
  }
  for(let i=this.n-1;i>=0;i--){
   age[i]+=dt
   // What lies still only dries.
   if(low[i]>1.2&&u[i]*u[i]+vz[i]*vz[i]<.0009){u[i]=vz[i]=vy[i]=0;low[i]+=dt;if(low[i]>6)this.V[i]*=Math.exp(-dt*.22);if(low[i]>17)this.drop(i);continue}
   vy[i]-=G*dt;const y0=y[i],r=.012;x[i]+=u[i]*dt;y[i]+=vy[i]*dt;z[i]+=vz[i]*dt;let touch=false
   for(const b of this.near(w,x[i],z[i])){const c=w.space.contact(x[i],z[i],y[i]-r,2*r,r,b);if(!c)continue;const top=b.rad?b.y+b.h:b.y1;if(y0>=top-.03&&top-y[i]<.2){y[i]=top+r;touch=true;if(!low[i])w.bleedOn?.(x[i],z[i],this.V[i],top)}else{
     // It clings to a wall and creeps down it.
     x[i]+=c.x*c.d;z[i]+=c.z*c.d;const s=u[i]*c.x+vz[i]*c.z;u[i]=(u[i]-c.x*s)*.6-c.x*.08;vz[i]=(vz[i]-c.z*s)*.6-c.z*.08;vy[i]=max(vy[i]*.86,-.55)}}
   const g=w.land.floor(x[i],z[i]);if(y[i]<g+r){
    y[i]=g+r;touch=true;if(!low[i])w.bleedOn?.(x[i],z[i],this.V[i],null)
    const e=.1,gx=(w.land.floor(x[i]+e,z[i])-g)/e,gz=(w.land.floor(x[i],z[i]+e)-g)/e;u[i]-=G*.35*clamp(gx,-1,1)*dt;vz[i]-=G*.35*clamp(gz,-1,1)*dt}
   if(touch){const k=Math.exp(-7*dt);u[i]*=k;vz[i]*=k;if(vy[i]<0)vy[i]=0;low[i]+=dt}
   // It soaks in and dries, the last of it slowly.
   if(low[i]>6)this.V[i]*=Math.exp(-dt*.22);if(low[i]>17||age[i]>30||y[i]<g-2||w.land.wet?.(x[i],z[i],.02)&&touch)this.drop(i)
  }
 }
}
// Where a wound is now, whether its owner stands, lies or is carried.
const JOINT={head:1,chest:0,'right arm':4,'left arm':7,'right leg':10,'left leg':13,'right hand':5,'left hand':8}
export function woundAt(a,part){
 const s=a.fall||a.tumble?.s;if(s?.points){const p=s.points[JOINT[part]??0]||s.points[0];return v(...p)}
 const side=part.startsWith('right')?-1:part.startsWith('left')?1:0,[o,h,f]=part.endsWith('hand')?[.3,.86,.1]:part.endsWith('arm')?[.29,1.12,.04]:part.endsWith('leg')?[.12,.5,.05]:part==='head'?[0,1.6,.06]:[.02,1.2,.13],k=a.size||1
 return v(a.x+(cos(a.yaw)*side*o+sin(a.yaw)*f)*k,a.y+h*k,a.z+(-sin(a.yaw)*side*o+cos(a.yaw)*f)*k)
}
const pour=(w,p,dir,n,speed,wide,big)=>{const g=w.gore??=new Gore();for(let i=0;i<n;i++){const s=speed*(.55+.6*R()),k=wide;g.add(p.x+(R()-.5)*.025,p.y+(R()-.5)*.025,p.z+(R()-.5)*.025,dir.x*s+(R()-.5)*k,dir.y*s+(R()-.5)*k,dir.z*s+(R()-.5)*k,big*(.5+R()))}}
// One blow: a sheet that follows the blade, and a wound that goes on running.
export function gush(w,a,part,dir,power,{severed=false,at:p=null}={}){
 if(w.silent)return;const c=p?p.clone():woundAt(a,part),k=clamp(power/30,.4,1.8),d=v(dir.x,.25+.35*R(),dir.z).normalize();d.x+=(R()-.5)*.8;d.z+=(R()-.5)*.8
 const n=Math.round((severed?64:38)*k);for(let i=0;i<4;i++){const q=d.clone();q.x+=(R()-.5)*.7;q.y+=(R()-.3)*.8;q.z+=(R()-.5)*.7;pour(w,c,q,n>>2,1.6+1.3*k*R(),.5,3.6e-6)}
 (w.springs??=[]).push({a,part,born:w.s.time,len:severed?11:3+4*k,rate:severed?74:22*k,dir:[dir.x,dir.z],severed});if(w.springs.length>9)w.springs.shift()
}
export function stepGore(w,dt){
 if(w.silent)return;const t=w.s.time
 if(w.springs?.length){w.springs=w.springs.filter(q=>t-q.born<q.len&&!q.a?.buried&&(q.a?.zone??w.s.zone)===w.s.zone)
  for(const q of w.springs){const u=(t-q.born)/q.len,p=q.p?v(...q.p):woundAt(q.a,q.part);if(hypot(p.x-w.p.x,p.z-w.p.z)>16)continue
   // The heart pushes it out in beats that grow weaker.
   const beat=q.severed?.25+1.5*max(0,sin((t-q.born)*TAU*(1.7-.6*u)))**3:1,want=q.rate*(1-u)**1.4*beat*dt;q.due=(q.due||0)+want;const n=floor(q.due);if(!n)continue;q.due-=n
   const s=q.part?.startsWith('right')?-1:q.part?.startsWith('left')?1:0,yaw=q.a?.yaw||0,out=v(cos(yaw)*s*.9+q.dir[0]*.35,q.severed?.35*(1-u):-.1,-sin(yaw)*s*.9+q.dir[1]*.35);pour(w,p,out,n,q.severed?(.5+1.5*beat)*(1-.7*u):.28,.16,3.4e-6)}}
 w.gore?.step(w,dt)
}
// Every stain is a pool of some size with a few smaller ones at its rim, so that no two look alike.
function poolsOf(w,r){
 const out=[],e=r.cam.position,t=w.s.time;for(const s of w.s.stains||[]){
  if(s.zone!==w.s.zone||hypot(s.x-e.x,s.z-e.z)>17)continue;const old=t-s.born;if(old>420)continue;const size=s.r*(1-.45*(s.wash||0))*clamp((420-old)*.03)*(s.pool?.2+.8*smooth(0,3.6,old):1),h=s.id??=floor(R()*997),put=(x,z,q)=>{const deck=s.surface==null?w.land.deck(x,z):null,y=(s.surface??w.land.floor(x,z))+(deck==null?.016:.03),n=s.surface==null&&deck==null?w.land.slope(x,z):null;out.push({x,y,z,r:q,gx:n?-n.x/n.y:0,gz:n?-n.z/n.y:0,k:(.0022+.006*min(1,q))*(1-(s.wash||0))**1.4})}
  put(s.x,s.z,size*1.18);const n=size>.09?5:2;for(let i=0;i<n;i++){const a=h+i*2.399,d=size*(.5+.42*((h*(i+3)*7)%10)/10);put(s.x+sin(a)*d,s.z+cos(a)*d,size*(.42+.3*((h*(i+1)*3)%10)/10))}
 }return out
}
const empty={red:1,n:0}
export function drawGore(w,r){const plain=r.pond&&!r.pond.ok||r.quality==='low'||!r.post;r.pools=!plain;let g=w.gore;r.gore=null;const pools=plain?null:poolsOf(w,r);if(!g?.n&&!pools?.length)return;g??=empty;if(pools){g.pools=pools;r.gore=g;return}if(r.pond&&!r.pond.ok||r.quality==='low'){for(let i=0;i<g.n;i+=2){const s=Math.cbrt(g.V[i])*1.15,p=v(g.x[i],g.y[i],g.z[i]);r.draw(prop('blood'),at(p,0,0,0,v(s,g.low[i]?s*.4:s*(1+min(1.5,-g.w[i]*.2)),s)),p,.05,0,false,1.2)}return}r.gore=g}
void smooth
