import {v,UP,at,add,rng,clamp,min,max,abs,floor,round,sin,cos,hypot,lerp,smooth,PI,TAU,dist} from './core'
import {Mesh,MAT as M} from './mesh'
import {river,shore,SEA} from './layout'
import {LAKE,POND,FALLS,beck,lakeR,streamAt,streamCourse} from './places'
import {baseH} from './terrain'
import {lakesAround,lakeEdge} from './beyond'
import {prop} from './props'
import {waterNow} from './flood'
import {spray} from './drops'
import {lows} from './places'
// ------------------------------------------------------------- surfaces
// colour carries the current (x, z) and how broken the water is; the last
// value is the depth under each point.
const put=(m,x,y,z,fx,fz,rough)=>m.vertex(v(x,y,z),UP,[fx,fz,rough],M.fresh,max(-.25,y-baseH(x,z,0)),0)
// Every sheet of water is seen through. Without this mark it would be drawn like solid ground, and black.
const wet=m=>{m.vapor=true;return m.pack()}
function riverMesh(from,to){
 const m=new Mesh(),W=12;let row=0
 for(let x=from;x<=to;x+=1.5,row++){
  const c=river(x),slope=.209*cos(.222*x)
  for(let i=0;i<=W;i++){const u=i/W*2-1,z=c+u*4.7,k=1-u*u;put(m,x,SEA,z,1.15*k,1.15*k*slope,.16+.2*(1-smooth(.55,1.2,abs(x-64.5)*.2)));if(i&&row){const q=m.count-1,n=W+1;m.i.push(q-n-1,q-1,q,q-n-1,q,q-n)}}
 }
 return wet(m)
}
function lakeMesh(){
 const m=new Mesh(),A=56,R=[0,.2,.4,.58,.72,.83,.91,.96,1,1.035]
 R.forEach((r,j)=>{for(let i=0;i<=A;i++){
  const a=TAU*i/A,k=1+.085*sin(3*a+1)+.055*sin(5*a+.4)+.03*sin(8*a),x=LAKE.x+sin(a)*LAKE.rx*r*k,z=LAKE.z+cos(a)*LAKE.rz*r*k,s=streamAt(x,z),pull=s?1-smooth(0,6,s.d):0
  put(m,x,LAKE.level,z,.05*cos(a)+(s?s.fx*pull*.7:0),-.05*sin(a)+(s?s.fz*pull*.7:0),0)
  if(i&&j){const q=m.count-1,n=A+1;m.i.push(q-n-1,q-1,q,q-n-1,q,q-n)}
 }})
 return wet(m)
}
function streamMesh(){
 const m=new Mesh(),W=6,pts=[];let row=0
 for(let i=1;i<streamCourse.length;i++){const a=streamCourse[i-1],b=streamCourse[i],n=Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/.4);for(let k=0;k<n;k++){const t=k/n;pts.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)])}}
 pts.push(streamCourse.at(-1))
 // Rounded bends, and steps where the water falls from ledge to ledge.
 const soft=pts.map((p,i)=>{const q=[0,0,0];let w=0;for(let k=-4;k<=4;k++){const o=pts[clamp(i+k,0,pts.length-1)],g=5-abs(k);for(let j=0;j<3;j++)q[j]+=o[j]*g;w+=g}return q.map(x=>x/w)})
 soft.forEach((p,i)=>{
  const a=soft[max(0,i-1)],b=soft[min(soft.length-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1,ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l,drop=max(0,(a[2]-b[2])/l),y=p[2]-.05*sin(p[2]*9)*min(1,drop*5),speed=.9+3.4*drop
  for(let k=0;k<=W;k++){const u=k/W*2-1,h=1.62;put(m,p[0]-uz*u*h,y+.035*drop*4*(1-u*u)-.02,p[1]+ux*u*h,ux*speed,uz*speed,clamp(.12+3.1*drop));if(k&&i){const q=m.count-1,n=W+1;m.i.push(q-n-1,q-1,q,q-n-1,q,q-n)}}
 })
 return wet(m)
}
// The Lion Beck, in three pieces between its falls. Each starts with a round
// pool, and the water that lands there spreads as foam.
function beckMesh(course,k){
 const m=new Mesh(),W=8,pts=[],[x0,z0,y0,w0]=course[0],b=course[1],l0=hypot(b[0]-x0,b[1]-z0);let run=0,row=0
 course=[[x0-(b[0]-x0)/l0*w0,z0-(b[1]-z0)/l0*w0,y0,w0],...course]
 for(let i=1;i<course.length;i++){const a=course[i-1],c=course[i],l=hypot(c[0]-a[0],c[1]-a[1]),n=Math.ceil(l/.35);for(let j=0;j<n+(i===course.length-1?1:0);j++){const t=j/n,s=run+l*t;pts.push([lerp(a[0],c[0],t),lerp(a[1],c[1],t),lerp(a[2],c[2],t),i===1||s<2*w0?max(Math.sqrt(max(0,w0*w0-(s-w0)**2)),i===1?.02:lerp(a[3],c[3],t)*smooth(w0,2*w0,s)):lerp(a[3],c[3],t),s])}run+=l}
 const soft=pts.map((p,i)=>{const q=[0,0];let w=0;for(let j=-5;j<=5;j++){const o=pts[clamp(i+j,0,pts.length-1)],g=6-abs(j);q[0]+=o[0]*g;q[1]+=o[1]*g;w+=g}return [q[0]/w,q[1]/w,p[2],p[3],p[4]]})
 const F=k&&FALLS[k-1],land=F&&[F.x+F.dx*F.out*.9,F.z+F.dz*F.out*.9]
 soft.forEach((p,i)=>{
  const a=soft[max(0,i-1)],c=soft[min(soft.length-1,i+1)],l=hypot(c[0]-a[0],c[1]-a[1])||1,ux=(c[0]-a[0])/l,uz=(c[1]-a[1])/l
  const lip=k<2?smooth(run-2.6,run,p[4]):0,wide=p[3]*1.12
  for(let j=0;j<=W;j++){const u=j/W*2-1,X=p[0]-uz*u*wide,Z=p[1]+ux*u*wide,e=land?hypot(X-land[0],Z-land[1]):99,speed=.75+1.6*lip
   put(m,X,p[2]-.02,Z,ux*speed+(land?(X-land[0])/max(.4,e)*1.2*(1-smooth(.5,3,e)):0),uz*speed+(land?(Z-land[1])/max(.4,e)*1.2*(1-smooth(.5,3,e)):0),clamp(.13+.35*lip+.95*(1-smooth(.7,k===1?3.1:2.5,e))));if(j&&row){const q=m.count-1,n=W+1;m.i.push(q-n-1,q-1,q,q-n-1,q,q-n)}}
  row++
 })
 return wet(m)
}
function pondMesh(){const m=new Mesh();for(let j=0;j<=4;j++)for(let i=0;i<=24;i++){const a=TAU*i/24,r=POND.r*1.03*j/4;put(m,POND.x+sin(a)*r,POND.y,POND.z+cos(a)*r,.02,.02,0);if(i&&j){const q=m.count-1,n=25;m.i.push(q-n-1,q-1,q,q-n-1,q,q-n)}}return wet(m)}
let set,more
function tarnMesh(l){const m=new Mesh(),A=40,R=[0,.3,.55,.75,.88,.96,1,1.04];R.forEach((r,j)=>{for(let i=0;i<=A;i++){const a=TAU*i/A,q=lakeEdge(l,a)*r;put(m,l.x+sin(a)*q,l.level,l.z+cos(a)*q,.05*cos(a),-.05*sin(a),0);if(i&&j){const q=m.count-1,n=A+1;m.i.push(q-n-1,q-1,q,q-n-1,q,q-n)}}});return wet(m)}
export function drawWater(w,r){
 if(w.s.zone)return
 if(!set){set=[[riverMesh(-104,-30),v(-67,SEA,-24),39],[riverMesh(-30,40),v(5,SEA,-24),37],[riverMesh(40,110),v(75,SEA,-24),37],[riverMesh(110,shore(-24)+3),v(140,SEA,-24),34],[lakeMesh(),v(LAKE.x,LAKE.level,LAKE.z),22],[streamMesh(),v(63,1,-36),13],[pondMesh(),v(POND.x,POND.y,POND.z),4],[beckMesh(beck[0],0),v(23,33.3,-72),8],[beckMesh(beck[1],1),v(25,14,-59),7],[beckMesh(beck[2],2),v(40,2.8,-58),8]];for(const s of set)s[0].vapor=true}
 const eye=r.cam.position
 // West of the vale the river goes on, a piece at a time, and lakes lie in the hills.
 more??=new Map();for(let i=floor((eye.x-190)/70);i*70<eye.x+190&&i*70+70<=-104+.1;i++){const x=-104-70*(-Math.round((i*70+104)/70));const k='r'+Math.round(x);if(x+70>-104+.5)continue;let q=more.get(k);if(!q)more.set(k,q=[riverMesh(x,x+70.5),v(x+35,SEA,-24),39]);q[0].sink=lows.river||0;if(hypot(q[1].x-eye.x,q[1].z-eye.z)<229)r.draw(q[0],undefined,q[1],q[2],1,false)}
 for(const l of lakesAround(eye.x,eye.z,240)){let q=more.get(l.id);if(!q)more.set(l.id,q=[tarnMesh(l),v(l.x,l.level,l.z),l.r*1.25]);q[0].sink=lows[l.id]||0;r.draw(q[0],undefined,q[1],q[2],1,false)}
 {const l=lakesAround(eye.x,eye.z,120).filter(l=>lows[l.id]>.01).sort((a,b)=>hypot(a.x-eye.x,a.z-eye.z)-hypot(b.x-eye.x,b.z-eye.z))[0];r.tarn=l?[l.x,l.z,l.r*1.3,lows[l.id]]:null}
 if(more.size>40)more.clear()
 set[4][0].sink=lows.lake||0;set[6][0].sink=lows.pond||0;for(const i of [0,1,2,3]){set[i][0].sink=lows.river||0;set[i][0].mouth=shore(-24)-3}for(const i of [5,7,8,9]){const m=set[i][0];m.sink=lows.beck||0;m.lake=lows.lake||0;m.mouth=-(lows.river||0)}for(const [m,c,R] of set)if(hypot(c.x-eye.x,c.z-eye.z)<R+190)r.draw(m,undefined,c,R,1,false)
 // Mist hangs where the stream breaks over its ledges.
 if(!(lows.beck>.1)&&hypot(63-eye.x,-33-eye.z)<45)for(let i=0;i<9;i++){const p=streamCourse[2+i%5],t=(w.s.time*.16+i*.37)%1,s=.5+t*1.2;r.draw(prop('steam'),at(v(p[0]+.7*sin(i*4),p[2]+.12+t*.7,p[1]+.7*cos(i*4)),i,0,0,s),v(p[0],p[2]+.5,p[1]),2,1,false,(1-t)*min(1,t*5))}
}
// ------------------------------------------------------------- ripples
// A square of water round the traveller obeys the wave equation. Feet, falling
// things, fish and rain push it down, and the rings run out and cross.
const N=64,CELL=.26
export class Ripples{
 constructor(){this.a=new Float32Array(N*N);this.b=new Float32Array(N*N);this.x=0;this.z=0;this.live=0;this.data=new Uint8Array(N*N*4).fill(128);this.rev=0}
 get size(){return N*CELL}
 shift(x,z){
  const i=round(x/CELL)-N/2,j=round(z/CELL)-N/2,dx=i-this.x,dz=j-this.z;if(abs(dx)<6&&abs(dz)<6)return
  for(const k of ['a','b']){const old=this[k],to=new Float32Array(N*N);if(abs(dx)<N&&abs(dz)<N)for(let q=0;q<N;q++)for(let p=0;p<N;p++){const s=p+dx,t=q+dz;if(s>=0&&t>=0&&s<N&&t<N)to[q*N+p]=old[t*N+s]}this[k]=to}
  this.x=i;this.z=j
 }
 drop(x,z,power,radius=.3){
  const i=x/CELL-this.x,j=z/CELL-this.z,r=max(1,radius/CELL);if(i<2||j<2||i>N-3||j>N-3)return
  for(let q=floor(j-r);q<=j+r+1;q++)for(let p=floor(i-r);p<=i+r+1;p++){if(p<1||q<1||p>N-2||q>N-2)continue;const d=hypot(p-i,q-j)/r;if(d<1)this.a[q*N+p]-=power*(1-d*d)}
  this.live=240
 }
 step(){
  if(this.live<=0)return
  this.live--;this.even()
  const {a,b}=this
  for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const q=j*N+i;b[q]=((a[q-1]+a[q+1]+a[q-N]+a[q+N])*.5-b[q])*.978}
  this.a=b;this.b=a;this.rev++
 }
 // Water that is pushed down in one place rises around it: the mean stays at rest.
 even(){const {a,b}=this;if(this.live%4)return;let s=0,n=0;for(let k=0;k<N*N;k++)if(a[k]>.002||a[k]<-.002){s+=a[k];n++}if(n<40)return;s/=n;for(let k=0;k<N*N;k++)if(a[k]>.002||a[k]<-.002){a[k]-=s*.5;b[k]-=s*.5}}
 pixels(){
  const {a,data}=this
  for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const q=j*N+i,o=q*4;data[o]=clamp(128+(a[q-1]-a[q+1])*420,0,255);data[o+1]=clamp(128+(a[q-N]-a[q+N])*420,0,255);data[o+2]=clamp(128+a[q]*500,0,255)}
  return data
 }
}
// A splash throws drops up and starts the rings.
export function splash(w,p,power=1,y=null){
 const q=y??waterNow(p.x,p.z)?.y;if(q==null||w.silent)return
 w.ripples?.drop(p.x,p.z,.05+.13*power,.16+.24*power);w.fx('splash',v(p.x,q,p.z),0)
 spray(w,p.x,q,p.z,round(4+13*power),.45+.5*power)
}
export function stepWater(w,dt){
 if(w.silent||w.s.zone)return
 const p=w.p,R=w.ripples??=new Ripples();R.shift(p.x,p.z)
 const q=waterNow(p.x,p.z),floorY=w.land.floor(p.x,p.z),under=q?q.y-p.y:0,speed=hypot(p.vx,p.vz)
 if(q&&under>.03&&floorY<q.y){
  if(!w.wading&&p.vy<-2)splash(w,p,clamp(-p.vy/7,.3,1.4),q.y)
  w.wading=true;w.wake=(w.wake||0)+speed*dt
  if(w.wake>.42){w.wake=0;const f=min(1,speed/4);R.drop(p.x+.2*sin(p.walk),p.z+.2*cos(p.walk),.035+.06*f,.22);if(speed>2&&under<.95)splash(w,{x:p.x,z:p.z},.16+.2*f,q.y)}
  // The current leans on a wader and carries a swimmer.
  const k=p.swim?1:clamp(under/1.4)*.55;if(!p.mount&&k>.1&&!p.climb)w.space.move(p,q.fx*k*dt*.8,q.fz*k*dt*.8,.25)
 }else w.wading=false
 // Whatever swims or drifts past makes waves of its own.
 if(w.number%5===0)for(const b of w.loose?.near?.(p.x,p.z,8)||[]){const s=hypot(b.vx,b.vz);if(b.sleep||s<.25)continue;const f=waterNow(b.c.x,b.c.z);if(f&&abs(b.c.y-f.y)<.5)R.drop(b.c.x,b.c.z,min(.06,.018+.02*s),.32)}
 const rain=w.air?.rain||0;if(rain>.1&&Math.random()<rain*.7)R.drop(p.x+(Math.random()-.5)*12,p.z+(Math.random()-.5)*12,.03,.14)
 R.step()
}
