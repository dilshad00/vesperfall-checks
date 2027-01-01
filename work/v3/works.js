import {v,at,add,sub,mix,scale,mul,align,sin,cos,abs,min,max,hypot,clamp,lerp,smooth,floor,round,dist,turn,planar,tint,rng,UP,Z,X,PI,TAU,Matrix4} from './core'
import {Mesh,MAT as M} from './mesh'
import {logMesh,logTransform} from './props'
import {weigh} from './timber'
import {upTo} from './carry'
import {shake} from './combat'
import {fromStack,canStack,makeSledge} from './haul'
import {siteGhost,feed,joined,stepSites,turnLayout,drawSites} from './blueprint'
import {hurtWork,lifeOf,drawBreaking} from './breaking'
// Building with what the forest gives. There is no list to choose from: what is
// in the hands and where one looks decide what it becomes. A log stands up as a
// post, lies on two posts as a beam, or is stacked between them as a wall. Half
// logs are planks for floors, roofs and stairs, or struts in a corner. Billets
// are rails. The axe shortens posts and opens doors and windows. Everything rests
// on something: what loses its hold comes down as the logs it was made of.
//   s.works = {next, list:[{i,k,a,b,r,on:[ids],g:on the ground,gap:[u,u],s:slot,step,n}]}
//   k: sill post beam wall plank strut rail door rack
export const U=2.2
const R=.155,WR=.175,PW=.45,PT=.085,SLOTS=5,V=q=>v(q[0],q[1],q[2]),A=q=>[q.x,q.y,q.z].map(x=>round(x*1e3)/1e3)
export const worksOf=s=>s.works??={next:1,list:[]}
const get=(L,i)=>L.find(q=>q.i===i),flat=(a,b)=>hypot(a[0]-b[0],a[2]-b[2]),len=q=>V(q.a).distanceTo(V(q.b)),near=(a,b,d=.4)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<d
const posts=L=>L.filter(q=>q.k==='post'),bears=q=>q.k==='beam'||q.k==='sill'
// ------------------------------------------------------------- what holds what
export function standing(L,without=null){
 const ok=new Set(),list=without==null?L:L.filter(q=>q.i!==without);let more=true;const has=i=>ok.has(i)
 const tops=[];for(;more;){more=false;for(const q of list){if(ok.has(q.i))continue;let s=false
  if(q.k==='sill'||q.k==='rack')s=true
  else if(q.k==='post')s=!!q.g||q.on.length>0&&q.on.every(has)
  else if(q.k==='strut')s=has(q.on[0])
  else if(q.k==='beam'){const A0=q.on.filter(i=>i>0&&has(i)).length+(q.g?1:0),prop=list.some(o=>o.k==='strut'&&o.on[1]===q.i&&ok.has(o.i));s=A0>=2||A0===1&&prop}
  else if(q.k==='plank')s=q.on.every(has)
  else s=q.on.every(has)
  if(s){ok.add(q.i);more=true}}}
 void tops;return ok
}
export const canTake=(L,q)=>{const ok=standing(L,q.i);return L.every(o=>o===q||ok.has(o.i))}
// ------------------------------------------------------------- the pieces one can walk on, and bump into
const surf=new WeakMap(),frames=new WeakMap()
export function frameOf(q){
 let f=frames.get(q);const key=q.a.join()+q.b.join()+(q.gap||'')+(q.o||0);if(f?.key===key)return f
 const a=V(q.a),b=V(q.b),d=sub(b,a),l=d.length()||1,ax=d.clone().multiplyScalar(1/l);let n=q.nrm?V(q.nrm):v().crossVectors(ax,v().crossVectors(UP,ax));if(n.lengthSq()<1e-5)n.copy(X);n.normalize();const s=v().crossVectors(ax,n).normalize()
 f={key,a,b,l,ax,n,s,c:mix(a,b,.5)};frames.set(q,f);return f
}
// The highest thing under the feet that can be stepped on.
export function standOn(w,p,most=.4){
 const L=w.s.works?.list;if(!L?.length||w.s.zone)return null;let best=null
 for(const q of L){
  if(q.k==='post'||q.k==='strut'||q.k==='door'||q.k==='rail')continue;const f=frameOf(q);if(abs(f.c.x-p.x)>2.4||abs(f.c.z-p.z)>2.4)continue
  const h=hypot(f.ax.x,f.ax.z);if(h<.2)continue;const dx=p.x-f.a.x,dz=p.z-f.a.z,ux=f.ax.x/h,uz=f.ax.z/h,t=dx*ux+dz*uz,o=abs(dx*uz-dz*ux),wide=q.k==='plank'?PW/2+.09:q.r*.9
  if(t<-.12||t>f.l*h+.12||o>wide)continue;if(q.gap&&t>q.gap[0]*f.l&&t<q.gap[1]*f.l)continue
  // Across a sloping plank the height changes as well.
  let y=f.a.y+f.ax.y/h*clamp(t,0,f.l*h)+(q.k==='plank'?PT/2:q.r*.96);if(q.k==='plank'&&abs(f.n.y)<.995&&f.n.y>.1)y-=((p.x-f.a.x-ux*t)*f.n.x+(p.z-f.a.z-uz*t)*f.n.z)/f.n.y
  if(y>p.y+most)continue;if(best==null||y>best)best=y
 }
 return best
}
// A floor or roof at the height of knees, chest or head cannot be walked into.
const inBody=(w,x,z,y)=>{for(const q of w.s.works.list)if(q.k==='plank'||bears(q)){const f=frameOf(q);if(abs(f.c.x-x)>1.5||abs(f.c.z-z)>1.5)continue;const h=hypot(f.ax.x,f.ax.z);if(h<.3)continue;const dx=x-f.a.x,dz=z-f.a.z,ux=f.ax.x/h,uz=f.ax.z/h,t=dx*ux+dz*uz,o=abs(dx*uz-dz*ux);if(t<0||t>f.l*h||o>(q.k==='plank'?PW/2:q.r)+.1)continue;const m=f.a.y+f.ax.y/h*t,e=q.k==='plank'?PT/2:q.r;if(m+e>y+.42&&m-e<y+1.62)return true}return false}
export function keepOut(w,p,x0,z0){if(!w.s.works?.list.length||w.s.zone||p.x===x0&&p.z===z0||!inBody(w,p.x,p.z,p.y)||inBody(w,x0,z0,p.y))return;if(!inBody(w,x0,p.z,p.y))p.x=x0;else if(!inBody(w,p.x,z0,p.y))p.z=z0;else{p.x=x0;p.z=z0}}
export function headroom(w,p){const L=w.s.works?.list;if(!L?.length||w.s.zone)return 9;let y=9;for(const q of L)if(q.k==='plank'){const f=frameOf(q);if(abs(f.c.x-p.x)>1.4||abs(f.c.z-p.z)>1.4)continue;const dx=p.x-f.c.x,dz=p.z-f.c.z,t=dx*f.ax.x+dz*f.ax.z,o=abs(dx*f.ax.z-dz*f.ax.x);if(abs(t)<f.l/2&&o<PW/2+.05){const h=f.c.y-PT/2-p.y;if(h>1.2)y=min(y,h)}}return y}
// Round posts instead of boxes, so that a wall may stand at any angle.
function colliders(L){
 const out=[],put=(x,z,y0,y1,r)=>out.push({id:'works',rad:r,x,z,y:y0+.15,h:y1-y0-.15,size:1,stone:true,p:v(x,y0,z)})
 for(const q of L){if(q.k==='post')put(q.a[0],q.a[2],q.a[1],q.b[1],q.r);else if(q.k==='rack')for(const t of [-.8,-.3,.3,.8])put(lerp(q.a[0],q.b[0],.5+t/2),lerp(q.a[2],q.b[2],.5+t/2),q.a[1],q.a[1]+.9,.36)
  else if(q.k==='rail')for(let i=0;i<=8;i++)put(lerp(q.a[0],q.b[0],i/8),lerp(q.a[2],q.b[2],i/8),q.a[1]-.5,q.a[1]+.08,.07)
  else if(q.k==='door'&&q.n>=3&&!q.open){for(let i=1;i<=6;i++)put(lerp(q.a[0],q.b[0],i/7),lerp(q.a[2],q.b[2],i/7),q.a[1],q.a[1]+1.8,.09)}}
 const walls=new Map();for(const q of L)if(q.k==='wall'){const k=q.on.slice(0,2).sort().join();(walls.get(k)||walls.set(k,[]).get(k)).push(q)}
 for(const l of walls.values()){l.sort((p,q)=>p.a[1]-q.a[1]);const q0=l[0],N=9
  for(let i=0;i<=N;i++){const u=i/N;let run=null,lintel=0;const end=()=>{if(run)put(lerp(q0.a[0],q0.b[0],u),lerp(q0.a[2],q0.b[2],u),run[0]-WR,run[1]+WR,.15);run=null}
   for(const q of l){const same=near(q.a,[q0.a[0],q.a[1],q0.a[2]],.3),U0=same?u:1-u;if(q.gap&&U0>q.gap[0]&&U0<q.gap[1]){end();lintel=1;continue}const y=lerp(q.a[1],q.b[1],U0)+(lintel&&!run?.07:0);if(run&&y-run[1]<WR*2.4)run[1]=y;else{end();run=[y,y]}}end()}}
 return out
}
function sync(w){const t=w.town,S=worksOf(w.s);if(surf.get(S.list)===t&&!S.dirty)return;S.dirty=false;surf.set(S.list,t);t.boxes=t.boxes.filter(b=>b.id!=='works').concat(colliders(S.list));t.revision=(t.revision||0)+1}
// ------------------------------------------------------------- where the piece in the hands would fit
const groundHit=(w,far=4.6)=>{const e=w.p.eye,d=w.forward;for(let t=.4;t<far;t+=.07){const x=e.x+d.x*t,y=e.y+d.y*t,z=e.z+d.z*t,g=w.land.floor(x,z);if(y<g+.03)return v(x,g,z)}return null}
export const kindOfLog=b=>(b.part||1)===1?b.len>1.55?'full':'short':b.part===.5?b.len>1.2?'half':'short':b.part===.25&&b.len>1.2?'quarter':'short'
const MODES=['free','post','lay']
export const modeOf=w=>MODES[w.p.buildMode||0]
export function turnPiece(w){
 const b=pieceOf(w);if(!b||w.setting)return;w.turnedAt=w.s.time;const k=kindOfLog(b),n=k==='full'?3:2;w.p.buildMode=((w.p.buildMode||0)+1)%n;w.p.stroll=false
 w.say(k==='full'?['Fits where it fits: beams and walls','Upright: a post','Lying: a sill on the ground'][w.p.buildMode]:k==='half'?['Planks away from you','Planks across, or steps'][w.p.buildMode]:'Rail',1.6);w.fx('select',w.p.eye,0)
}
// Directions of what stands already, so that a house gets right angles.
const gridYaw=(L,p)=>{let best=null,d0=7;for(const q of L)if(q.k!=='post'&&q.k!=='strut'&&q.k!=='rack'&&flat(q.a,q.b)>.8){const d=flat(q.a,p);if(d<d0){d0=d;best=Math.atan2(q.b[0]-q.a[0],q.b[2]-q.a[2])}}if(best!=null)return best;const P=posts(L).filter(q=>flat(q.a,p)<5.5);for(const a of P)for(const b of P)if(a.i<b.i&&abs(flat(a.a,b.a)-U)<.12)return Math.atan2(b.a[0]-a.a[0],b.a[2]-a.a[2]);return null}
const snapYaw=(y,g)=>g==null?y:g+round((y-g)/(PI/2))*PI/2
const open=(w,x,z)=>{const L=w.s.works?.list||[];if(w.s.zone||w.land.wet(x,z,.1)||w.town.rooms.some(o=>abs(x-o.mid.x)<o.hx+.5&&abs(z-o.mid.z)<o.hz+.5))return false;if(L.some(q=>q.k==='post'&&q.g&&hypot(q.a[0]-x,q.a[2]-z)<.45))return false;const y=w.land.floor(x,z);return !w.space.around(x,z,.16).some(b=>b.id!=='works'&&!(b.body)&&w.space.contact(x,z,y+.1,1.6,.14,b))}
// The joint on top of a post: there beams lie, and the next post stands on them.
const capped=(L,q)=>L.some(o=>o.k==='beam'&&o.on.includes(q.i))
const pairs=L=>{const P=posts(L),out=[];for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const d=flat(P[i].b,P[j].b);if(d>1.5&&d<2.65)out.push([P[i],P[j]])}return out}
const between=(L,k,p,q)=>L.filter(o=>o.k===k&&o.on.includes(p.i)&&o.on.includes(q.i))
// What one builds with: the log in the hands, or the next one that Grasp holds in the air (loft.js).
export const pieceOf=w=>w.timber.held||w.loft?.next||null
export function proposals(w){
 const far=!w.timber.held&&!!w.loft?.next,b=pieceOf(w),L=worksOf(w.s).list,out=[];if(!b||w.s.zone||!far&&(w.p.mount||w.p.broom)||w.p.swim)return out;const k=kindOfLog(b),e=w.p.eye,mode=modeOf(w),reach=far?12:5,close=q=>hypot(q[0]-e.x,q[2]-e.z)<reach+1.6,here=L.filter(q=>close(q.a)||close(q.b)),G=groundHit(w,far?13:4.6),P2=pairs(here)
 const push=(part,c,name,bias=0,more={})=>out.push({part,c,name,bias,...more})
 for(const q of here)if(q.k==='rack'&&k==='full'&&(q.n||0)<12)push(null,V(q.a).lerp(V(q.b),.5).add(v(0,.5,0)),'Log rack · '+(q.n||0)+' / 12',-.1,{rack:q})
 if(k==='full'){
  for(const [p,q] of P2){
   // A beam on top of both. Different heights make a rafter.
   if(abs(p.b[1]-q.b[1])<1.8&&!between(here,'beam',p,q).length){const a=[p.b[0],p.b[1]+R,p.b[2]],c=[q.b[0],q.b[1]+R,q.b[2]];push({k:'beam',a,b:c,r:R,on:[p.i,q.i]},null,abs(p.b[1]-q.b[1])>.3?'Rafter':'Beam')}
   // The next log of a wall between them.
   const l=between(here,'wall',p,q).sort((x,y)=>x.a[1]-y.a[1]),low=max(p.a[1],q.a[1]),mid=[(p.a[0]+q.a[0])/2,0,(p.a[2]+q.a[2])/2];if(abs(p.a[1]-q.a[1])>.9)continue
   const under=here.filter(o=>bears(o)&&abs((o.a[0]+o.b[0])/2-mid[0])<.3&&abs((o.a[2]+o.b[2])/2-mid[2])<.3&&abs((o.a[1]+o.b[1])/2-low)<.55)[0],ply=here.filter(o=>o.k==='plank'&&abs(V(o.a).lerp(V(o.b),.5).y-low)<.6&&(flat(o.a,p.a)<1.3||flat(o.b,p.a)<1.3||flat(o.a,q.a)<1.3||flat(o.b,q.a)<1.3))[0]
   const y0=l.length?l[l.length-1].a[1]+WR*1.93:(under?(under.a[1]+under.b[1])/2+under.r+WR*.92:ply?V(ply.a).lerp(V(ply.b),.5).y+WR:max(w.land.floor(p.a[0],p.a[2]),w.land.floor(q.a[0],q.a[2]))+WR*.8),top=min(p.b[1],q.b[1])
   if(y0+WR*.7<=top)push({k:'wall',a:[p.a[0],y0,p.a[2]],b:[q.a[0],y0,q.a[2]],r:WR,on:[p.i,q.i,...(l.length?[l[l.length-1].i]:[])]},null,'Wall',.03)
  }
  // From something high down to the ground: the string of a stair or ramp.
  if(G)for(const q of here)if(q.k==='post'&&q.b[1]-w.land.floor(q.b[0],q.b[2])<1.95){
   const top=[q.b[0],q.b[1]+R,q.b[2]],yaw=snapYaw(Math.atan2(G.x-top[0],G.z-top[2]),gridYaw(L,q.a)),h0=top[1]-w.land.floor(q.b[0],q.b[2]);if(h0<.35)continue
   let run=Math.sqrt(max(.1,U*U-h0*h0)),x=top[0]+sin(yaw)*run,z=top[2]+cos(yaw)*run,y=w.land.floor(x,z)+R*.4;run=Math.sqrt(max(.1,U*U-(top[1]-y)**2));x=top[0]+sin(yaw)*run;z=top[2]+cos(yaw)*run;y=w.land.floor(x,z)+R*.4
   if(run<.7||here.some(o=>o.k==='beam'&&o.on.includes(q.i)&&(near(o.a,[x,y,z],.7)||near(o.b,[x,y,z],.7)||abs(o.a[1]-o.b[1])<.3&&V(near(o.a,top)?o.b:o.a).sub(V(top)).setY(0).normalize().dot(v(sin(yaw),0,cos(yaw)))>.9)))continue
   push({k:'beam',a:top,b:[x,y,z],r:R,on:[q.i],g:1},v(x,y+.05,z),'Ramp beam',.06)
  }
  if(mode==='post'){
   for(const q of here)if(q.k==='post'&&!here.some(o=>o.k==='post'&&o.on.includes(q.i))){const y=q.b[1]+(capped(here,q)?R*2-.02:0);push({k:'post',a:[q.b[0],y,q.b[2]],b:[q.b[0],y+U,q.b[2]],r:R,on:[q.i]},v(q.b[0],y+.25,q.b[2]),'Post on top',-.02)}
   if(G){
    let x=G.x,z=G.z,from=null,g=gridYaw(L,[x,0,z]),d0=.62;for(const q of posts(here).filter(q=>q.g)){const d=hypot(x-q.a[0],z-q.a[2]);if(d<.9||d>3.1)continue;const yaw=Math.atan2(x-q.a[0],z-q.a[2]),s=g==null?yaw:snapYaw(yaw,g),X0=q.a[0]+sin(s)*U,Z0=q.a[2]+cos(s)*U,m=hypot(X0-G.x,Z0-G.z);if(m<d0){d0=m;from=q;x=X0;z=Z0}}
    // It is sunk a little deeper or less, so that the tops come level.
    const y=w.land.floor(x,z);let sink=.12;if(from)sink=clamp(y+U-from.b[1],-.02,.55);const even=from&&abs(len(from)-U)<.1
    if(!even)sink=.12;if(open(w,x,z))push({k:'post',a:[x,y-sink,z],b:[x,y-sink+U,z],r:R,on:[],g:1},v(x,y+.05,z),from?'Post in line':'Post',.02,{from})
   }
  }
  if(mode==='lay'&&G&&open(w,G.x,G.z)){const g=gridYaw(L,[G.x,0,G.z]),yaw=snapYaw(w.p.yaw+PI/2,g),dx=sin(yaw)*U/2,dz=cos(yaw)*U/2,y0=w.land.floor(G.x-dx,G.z-dz),y1=w.land.floor(G.x+dx,G.z+dz);if(abs(y0-y1)<1)push({k:'sill',a:[G.x-dx,y0+R*.8,G.z-dz],b:[G.x+dx,y1+R*.8,G.z+dz],r:R,on:[],g:1},v(G.x,G.y+.05,G.z),'Sill',.02)}
 }
 if(k==='half'||k==='full'){
  // Planks between two beams side by side: floor, roof, ramp or steps.
  const B=here.filter(bears),half=k==='half';for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){
   const p=B[i];let q=B[j],qa=q.a,qb=q.b;if(near(p.a,q.b,2.7)&&!near(p.a,q.a,2.7)||V(p.b).sub(V(p.a)).dot(V(q.b).sub(V(q.a)))<0){qa=q.b;qb=q.a}
   const da=hypot(p.a[0]-qa[0],p.a[2]-qa[2]),db=hypot(p.b[0]-qb[0],p.b[2]-qb[2]);if(da<1.5||da>2.65||db<1.5||db>2.65||abs(p.a[1]-qa[1])>.5||abs(p.b[1]-qb[1])>.5)continue
   const dir=V(p.b).sub(V(p.a)),side=V(qa).sub(V(p.a));if(abs(dir.clone().normalize().dot(side.clone().normalize()))>.35)continue
   const slope=abs(dir.y)/max(.1,hypot(dir.x,dir.z)),n=v().crossVectors(dir,side).normalize();if(n.y<0)n.negate();const step=slope>.2&&!!(p.g&&q.g)&&(mode!=='free'),nr=step?v(0,1,0):n,along=abs(side.clone().setY(0).normalize().dot(w.forward.clone().setY(0).normalize()))
   const wants=mode==='free'?1-along:along,count=step?6:SLOTS
   for(let s=0;s<count;s++){if(here.some(o=>o.k==='plank'&&o.on.includes(p.i)&&o.on.includes(q.i)&&(o.s===s||!!o.step!==step)))continue
    const t=(s+.5)/count,h=step?.03:p.r+PT/2-.012,a=V(p.a).lerp(V(p.b),t).addScaledVector(nr,h),c=V(qa).lerp(V(qb),t).addScaledVector(nr,h);if(here.some(o=>o.k==='plank'&&V(o.a).lerp(V(o.b),.5).distanceTo(mix(a,c,.5))<.2))continue
    push({k:'plank',a:A(a),b:A(c),r:PT/2,on:[p.i,q.i],s,nrm:A(nr),...(step?{step:1}:{})},mix(a,c,.5),step?'Step':slope>.2?'Roof plank':'Floor plank',(slope>.2?0:.16*wants)+(half?0:.12),{two:!half})}
  }
 }
 if(k==='half'){
  // A strut from the post up to the beam: then the beam carries itself.
  for(const m of here)if(m.k==='beam'&&!m.g&&abs(m.a[1]-m.b[1])<.4)for(const p of here)if(p.k==='post'&&m.on.includes(p.i)&&!here.some(o=>o.k==='strut'&&o.on[0]===p.i&&o.on[1]===m.i)){const flip=near(m.b,[p.b[0],p.b[1]+R,p.b[2]],.4),a=V(flip?m.b:m.a),d=V(flip?m.a:m.b).sub(a).normalize(),foot=v(p.b[0],p.b[1]-.72,p.b[2]).addScaledVector(d,.1),head=a.clone().addScaledVector(d,.74).add(v(0,-R*.8,0));if(p.b[1]-p.a[1]<1.2)continue;push({k:'strut',a:A(foot),b:A(head),r:.1,on:[p.i,m.i]},mix(foot,head,.5),'Strut',-.05)}
  // Boards for a door, where the axe has opened a wall high enough.
  for(const [p,q] of P2){const l=between(here,'wall',p,q).sort((x,y)=>x.a[1]-y.a[1]);let n=0;while(l[n]?.gap)n++;if(n<5)continue;const d=between(here,'door',p,q)[0];if(d&&d.n>=3)continue;const u=l[0].gap,a=V(l[0].a).lerp(V(l[0].b),u[0]),c=V(l[0].a).lerp(V(l[0].b),u[1]);a.y-=WR*.9;c.y-=WR*.9;push(d?null:{k:'door',a:A(a),b:A(c),r:.05,on:[p.i,q.i],n:1,h:round(min(2,n*WR*1.93)*100)/100},mix(a,c,.5).add(v(0,.9,0)),'Door board '+((d?.n||0)+1)+' / 3',-.08,{door:d||null})}
 }
 if(k==='quarter')for(const [p,q] of P2){const l=between(here,'rail',p,q),n=l.length;if(n>1||between(here,'wall',p,q).length)continue;const base=y=>y,ya=max(p.a[1],w.land.floor(p.a[0],p.a[2])-.02,standLow(here,p)),yb=max(q.a[1],w.land.floor(q.a[0],q.a[2])-.02,standLow(here,q)),h=n?.48:.95;if(min(p.b[1]-ya,q.b[1]-yb)<h)continue;void base;push({k:'rail',a:[p.a[0],ya+h,p.a[2]],b:[q.a[0],yb+h,q.a[2]],r:.055,on:[p.i,q.i]},null,'Rail')}
 return out
}
// A floor that lies round the foot of a post.
const standLow=(L,p)=>{let y=-99;for(const o of L)if(o.k==='plank'&&!o.step&&(flat(o.a,p.a)<1.3||flat(o.b,p.a)<1.3)&&abs(o.a[1]-p.a[1])<.5)y=max(y,o.a[1]+PT/2);return y}
// Of all that is possible, what one looks at.
export function suggest(w){
 const air=!w.timber.held&&!!w.loft?.next;if(!air&&(!w.timber.held||w.setting||w.timber.lift&&upTo(w,w.timber.lift)<.92||w.timber.lift?.down!=null))return null
 // Near a blueprint every piece knows its place.
 const own=siteGhost(w,pieceOf(w),air);if(own&&w.focus?.type!=='sledge'&&!(w.focus?.type==='log'&&canStack(w,w.focus.obj)&&w.focus.len<2.2))return own
 const e=w.p.eye,d=w.forward,far=air?13:5;let best=null,s0=.66
 for(const q of proposals(w)){const pts=q.c?[q.c]:[.2,.5,.8].map(t=>V(q.part.a).lerp(V(q.part.b),t));let s=9;for(const c of pts){const o=sub(c,e),f=o.dot(d);if(f<.25||f>far)continue;s=min(s,o.addScaledVector(d,-f).length()/(1+.22*f))}s+=q.bias;if(modeOf(w)!=='free'&&kindOfLog(pieceOf(w))==='full'&&!q.rack&&!['post','sill'].includes(q.part?.k))s+=.32;if(s<s0){s0=s;best=q}}
 // One more log for the shoulder lies nearer than any place to build.
 const f=w.focus;if(air)return best;if(f?.type==='log'&&canStack(w,f.obj)&&s0>.2||f?.type==='sledge')return null
 return best
}
// ------------------------------------------------------------- putting it there
export function split(b){Object.assign(b,{part:.5,R:b.R||b.rad});b.rad=b.R*.5;delete b.r0;delete b.r1;delete b.butt;delete b.limbs;weigh(b)}
export function build(w,q){
 const b=w.timber.held;if(!b||!q)return false
 if(q.feed){feed(w,q,b);refill(w,b);return true}
 if(q.rack){q.rack.n=(q.rack.n||0)+1;w.timber.remove(b);w.fx('thump',q.c,3);refill(w,b);w.event('racked',q.rack.i);return true}
 const part=q.part;if(q.two){w.fx('split',b.c,14);shake(w,.14);w.hook.vibrate?.(20);split(b)}
 const to=part?mix(V(part.a),V(part.b),.5):q.c.clone(),ax=part&&part.k!=='door'?sub(V(part.b),V(part.a)).normalize():UP.clone();if(ax.dot(b.axis)<0&&part?.k!=='post')ax.negate()
 w.setting={q,part,born:w.s.time,T:q.site?.58:part?.k==='post'?1.25:q.two?1:.9,from:b.c.clone(),axis:b.axis.clone(),to,ax,two:q.two};w.p.stroll=false;w.p.vx=w.p.vz=0;return true
}
// The log in the hands on its way to its place. Called by timber.grip().
export function guide(w,b){
 const S=w.setting,u=clamp((w.s.time-S.born)/S.T),k=smooth(.05,.78,u);b.c.copy(S.from).lerp(S.to,k);b.c.y+=.3*sin(PI*k)*(S.part?.k==='post'?.4:1);b.axis.copy(S.axis).lerp(S.ax,smooth(.02,.7,u));if(b.axis.lengthSq()<.02)b.axis.copy(X);b.axis.normalize();b.vel.set(0,0,0);b.omega.set(0,0,0)
 if(S.part?.k==='post')b.c.y+=.2*smooth(.55,.78,u)*(1-smooth(.82,.9,u))
}
const wood=b=>({part:b.part||1,rad:b.R||b.rad})
function finish(w){const S=w.setting,b=w.timber.held;w.setting=null;if(!b)return;const half=joinIn(w,S,b);if(half)inHand(w,half);else refill(w,b)}
// The piece becomes part of the building. Gives back the other half of a split log.
export function joinIn(w,S,b){
 const W=worksOf(w.s),p=S.part,kind=wood(b)
 if(S.q.feed){feed(w,S.q,b);return null}
 if(S.q.rack){S.q.rack.n=(S.q.rack.n||0)+1;w.timber.remove(b);w.fx('thump',S.to,3);w.event('racked',S.q.rack.i);return null}
 if(S.q.door)S.q.door.n++;else if(p){p.i=W.next++;p.a=p.a.map(x=>round(x*1e3)/1e3);p.b=p.b.map(x=>round(x*1e3)/1e3);p.t=b.id%7;W.list.push(p);joined(w,S.q,p)}
 W.dirty=true;w.timber.remove(b);const c=S.to,low=p?.k==='post'?V(p.a):c;w.fx('thump',low,p?.k==='post'?9:4);w.fx('tap',c,3);shake(w,p?.k==='post'?.2:.1);w.hook.vibrate?.(p?.k==='post'?34:18);w.event('built',p?.k||'door');w.hook.changed?.()
 if(p?.k==='door'||S.q.door){const d=S.q.door||p;if(d.n>=3)w.say('A door. It opens and shuts.',1.8)}
 // The other half of a split log is left over.
 if(S.two){const o=w.timber.spawnLoad(c.clone(),{len:b.len,rad:kind.rad*.5,axis:X},'player');Object.assign(o,{part:.5,R:kind.rad});weigh(o);return o}
 return null
}
export const inHand=(w,b)=>{w.timber.hold(b);w.timber.lift.born=w.s.time-1;const p=w.p;b.c.set(p.x-cos(p.yaw)*.2,p.y+1.5,p.z+sin(p.yaw)*.2)}
// The next one from the pack, or without end while the cheat is on.
function refill(w,b){
 const k=kindOfLog(b);if(fromStack(w))return;if(w.s.cheats?.logs){const o=w.timber.spawnLoad(w.p.eye.clone(),{len:b.len,rad:b.rad,axis:X},'player');if(b.part&&b.part<1){Object.assign(o,{part:b.part,R:b.R});weigh(o)}inHand(w,o);return}
 if(k==='full'&&w.p.logs>0){w.p.logs--;inHand(w,w.timber.spawnLoad(w.p.eye.clone(),{len:1.9,rad:.15,axis:X},'player'));w.say('Next log from the pack · '+w.p.logs+' left',1.2)}
}
// ------------------------------------------------------------- looking at what stands
export function aimWork(w,far=2.9){
 const L=w.s.works?.list;if(!L?.length||w.s.zone||w.timber.held)return null;const e=w.p.eye,d=w.forward;let best=null,t0=far
 for(const q of L){const f=frameOf(q);if(hypot(f.c.x-e.x,f.c.z-e.z)>far+1.8)continue
  if(q.k==='door'){const m=doorMatrix(q),n=v(0,0,1).transformDirection(m),o=v().setFromMatrixPosition(m),k=n.dot(d);if(abs(k)<.05)continue;const t=n.dot(sub(o,e))/k;if(t<.2||t>t0)continue;const l=e.clone().addScaledVector(d,t).applyMatrix4(m.clone().invert()),wide=flat(q.a,q.b);if(l.x>-.05&&l.x<wide+.05&&l.y>0&&l.y<q.h){t0=t;best={part:q,u:.5,pos:e.clone().addScaledVector(d,t),len:t}}continue}
  if(q.k==='rack'){const c=f.c.clone().add(v(0,.45,0)),o=sub(c,e),t=o.dot(d);if(t>.2&&t<t0&&o.addScaledVector(d,-t).length()<.7){t0=t-.1;best={part:q,u:.5,pos:c,len:t}}continue}
  // Nearest points of the line of sight and the axis of the piece.
  const wv=sub(e,f.a),B=d.dot(f.ax),D=d.dot(wv),E=f.ax.dot(wv),den=1-B*B;if(den<1e-4)continue;const t=(B*E-D)/den,s=clamp((E-B*D)/den,0,f.l),r=q.k==='plank'?PW*.5:q.r;if(t<.15||t>t0)continue
  const at0=f.a.clone().addScaledVector(f.ax,s),hit=e.clone().addScaledVector(d,t),o=sub(hit,at0);let gap=o.length();if(q.k==='plank'){const y=abs(o.dot(f.n)),x=abs(o.dot(f.s));gap=x<PW/2&&y<.12?0:9}if(gap>r+.03)continue;const u=s/f.l;if(q.gap&&u>q.gap[0]&&u<q.gap[1])continue;t0=t-r*.6;best={part:q,u,pos:at0,len:t}
 }
 return best&&{type:'work',obj:best.part,u:best.u,pos:best.pos,len:best.len}
}
// Where the axe would go through.
export function cutOf(w,t){
 const q=t.obj,L=worksOf(w.s).list;if(q.k==='post'&&!L.some(o=>o!==q&&o.on.includes(q.i)&&o.k!=='wall'&&o.k!=='rail')){const l=len(q),k=[.25,.5,.75].map(f=>f*U/l).filter(u=>u<.93).sort((a,b)=>abs(a-t.u)-abs(b-t.u))[0];if(k!=null&&!L.some(o=>(o.k==='wall'||o.k==='rail')&&o.on.includes(q.i)&&o.a[1]>lerp(q.a[1],q.b[1],k)))return {kind:'trim',u:k,need:3}}
 if(q.k==='wall'&&!q.gap&&t.u>.2&&t.u<.8)return {kind:'open',u:.5,need:3}
 return {kind:'break',u:t.u,need:q.k==='plank'||q.k==='rail'||q.k==='door'?2:5}
}
export function chopWork(w,t,tool,power=1){
 const q=t.obj,W=worksOf(w.s),c=cutOf(w,t);if(!tool){if(w.p.armed===false){w.fx('tap',t.pos,3);return}shake(w,.1);hurtWork(w,q,13*power,t.pos,w.forward);return}
 w.fx('chop',t.pos,10);shake(w,.14);if(!q.cut||q.cut[0]!==c.kind)q.cut=[c.kind,0];q.cut[1]+=power;if(q.cut[1]<c.need-.01)return
 delete q.cut;w.fx('split',t.pos,16);const f=frameOf(q)
 if(c.kind==='trim'){const top=V(q.a).lerp(V(q.b),c.u),l=len(q)*(1-c.u),end=V(q.b);q.b=A(top);loose(w,mix(top,end,.5),UP,l,R,1,w.forward);w.event('trim',q.i)}
 else if(c.kind==='open'){q.gap=[.2,.8];loose(w,f.c.clone(),f.ax,f.l*.58,WR,1,w.forward);w.event('opened',q.i)}
 else{take(w,q);drop(w,q,w.forward)}
 W.dirty=true;settleWorks(w,w.forward);w.hook.changed?.()
}
export const take=(w,q)=>{const W=worksOf(w.s);W.list=W.list.filter(o=>o!==q);W.dirty=true}
function loose(w,c,ax,l,r,part,dir=null,force=1){const b=w.timber.spawnLoad(c,{len:l,rad:part<1?r*.5:r,axis:ax},'player');if(part<1)Object.assign(b,{part,R:r});weigh(b);if(dir){b.vel.set(dir.x*1.3*force,.6*force,dir.z*1.3*force);b.omega.set((Math.random()-.5)*2,(Math.random()-.5)*2,(Math.random()-.5)*2)}return b}
// A piece of the building as the log it is.
function drop(w,q,dir=null,force=1){
 const f=frameOf(q);if(q.k==='rack'){for(let i=0;i<(q.n||0);i++)loose(w,f.c.clone().add(v(0,.3+.2*(i>>2),0)),f.ax,1.9,.15,1,dir,force);return}
 if(q.k==='door'){for(let i=0;i<q.n;i++)loose(w,f.c.clone().add(v(0,1,0)),UP,1.7,.16,.5,dir,force);return}
 const part=q.k==='plank'||q.k==='strut'?.5:q.k==='rail'?.25:1;if(q.gap){for(const [a,b] of [[0,q.gap[0]],[q.gap[1],1]])loose(w,f.a.clone().lerp(f.b,(a+b)/2),f.ax,f.l*(b-a),q.r,1,dir,force)}else loose(w,f.c.clone(),f.ax,f.l,part===1?q.r:.16,part,dir,force)
}
export const dropPart=drop
// Whatever has lost its hold comes down, the lowest first, a little after each other.
export function settleWorks(w,dir=null,force=1){
 const W=worksOf(w.s),ok=standing(W.list),down=W.list.filter(q=>!ok.has(q.i));if(!down.length)return 0;W.list=W.list.filter(q=>ok.has(q.i));W.dirty=true
 down.sort((a,b)=>min(a.a[1],a.b[1])-min(b.a[1],b.b[1]));(w.tumbling??=[]).push(...down.map((q,i)=>({q,at:w.s.time+.12+i*.055,dir:dir?dir.clone().multiplyScalar(.35):null,force})));w.fx('crack',V(down[0].a),8);if(down.length>3)w.fx('rumble',V(down[0].a),0);w.event('collapse',down.length);return down.length
}
export function useWork(w,t){
 const q=t.obj,W=worksOf(w.s);if(w.p.swing)return
 if(q.k==='door'&&q.n>=3){q.open=!q.open;q.at=w.s.time;W.dirty=true;w.fx(q.open?'dooropen':'doorshut',t.pos,0);return}
 if(q.k==='rack'&&q.n>0){q.n--;inHand(w,w.timber.spawnLoad(w.p.eye.clone(),{len:1.9,rad:.15,axis:X},'player'));w.fx('soft',t.pos,0);return}
 if(!canTake(W.list,q)){q.shy=w.s.time;w.fx('creak',t.pos,0);w.say('It carries weight. Put a strut in the corner, or take what rests on it first.',2.6);return}
 take(w,q);if(w.p.mount)w.ride();const f=frameOf(q);if(q.k==='rack'||q.k==='door'||q.gap){drop(w,q,v(0,0,0),.4);w.fx('thump',f.c,3);return}
 const part=q.k==='plank'||q.k==='strut'?.5:q.k==='rail'?.25:1,b=loose(w,f.c.clone(),f.ax,min(f.l,2.3),part===1?q.r:.16,part);w.timber.hold(b);w.fx('creak',f.c,0);w.event('dismantle',q.k)
}
// An explosion tears out what is near, and the rest follows.
export function blowWorks(w,p,size){
 const W=w.s.works;if(!W?.list.length||w.s.zone)return;const reach=1.1+1.5*size,hit=W.list.filter(q=>{const f=frameOf(q),t=clamp(sub(p,f.a).dot(f.ax),0,f.l);return f.a.clone().addScaledVector(f.ax,t).distanceTo(p)<reach});if(!hit.length)return
 for(const q of hit){const o=sub(frameOf(q).c,p).normalize();o.y=max(.3,o.y);const f=frameOf(q),d=f.a.clone().addScaledVector(f.ax,clamp(sub(p,f.a).dot(f.ax),0,f.l)).distanceTo(p);if(W.list.includes(q)&&lifeOf(q)<=250*size*(1.15-d/reach)){take(w,q);drop(w,q,o,2.6*size)}else if(W.list.includes(q))hurtWork(w,q,250*size*(1.15-d/reach),f.c,o)}settleWorks(w,null)
}
// ------------------------------------------------------------- every step
export function stepWorks(w,dt,input={}){
 if(w.s.zone)return;const S=w.s.works;if(S||pieceOf(w))sync(w)
 if(w.setting){if(!w.timber.held)w.setting=null;else if(w.s.time-w.setting.born>=w.setting.T)finish(w);else{const p=w.p,t=w.setting.to;p.yaw=turn(p.yaw,Math.atan2(t.x-p.x,t.z-p.z),dt*3);p.walkYaw=p.yaw}}
 // While a log is in the hands the shield button turns it.
 const g=!!input.guard;if(w.layout){if(g&&!w.turnKey)turnLayout(w)}else if(pieceOf(w)&&g&&!w.turnKey&&!w.setting)turnPiece(w);w.turnKey=g
 stepSites(w,dt,input)
 if(w.timber.held?w.number%2===0:!w.loft?.next)w.ghost=suggest(w)
 if(w.tumbling?.length){const now=w.tumbling.filter(q=>q.at<=w.s.time);if(now.length){w.tumbling=w.tumbling.filter(q=>q.at>w.s.time);for(const {q,dir,force} of now){drop(w,q,dir,force);w.fx('thump',frameOf(q).c,3)}}}
}
export const ghostLabel=w=>{const g=w.ghost;return g?[g.name+(g.two?' · Splits the log':''),g.rack?'Store':'Build']:[w.p.buildMode?'Look at the ground or a frame':'Shield turns the log · Attack throws it','Put down']}
export function workLabel(w,t){
 const q=t.obj,name={sill:'Sill',post:'Post',beam:'Beam',wall:'Wall log',plank:q.step?'Step':'Plank',strut:'Strut',rail:'Rail',door:'Door',rack:'Log rack · '+(q.n||0)+' / 12'}[q.k];if(q.k==='door'&&q.n>=3)return [name,q.open?'Close':'Open'];if(q.k==='rack')return [name,q.n?'Take a log':'Take down']
 const axe=w.p.tool===1&&w.p.armed!==false,c=axe?cutOf(w,t):null;return [name+(c?c.kind==='trim'?' · Attack to shorten':c.kind==='open'?' · Attack to cut an opening':' · Attack to break':''),'Take']
}
// ------------------------------------------------------------- how it looks
const made=new Map(),keep=(k,f)=>{let m=made.get(k);if(!m){m=new Mesh();f(m);made.set(k,m.pack())}return m}
// A split board: a flat, pale face with grain, living edges and bark beneath. x width, y length, z thickness.
const board=n=>keep('board'+n,m=>{
 const r=rng(91+n*17),N=9,pale=[0xe3bd84,0xd9ae72,0xecc995,0xcfa268],edge=[-1,1].map(()=>Array.from({length:N+1},()=>.5-.045*r())),S=5
 for(let i=0;i<N;i++){const y0=i/N-.5,y1=(i+1)/N-.5,e0=edge[0][i],e1=edge[0][i+1],f0=edge[1][i],f1=edge[1][i+1]
  for(let s=0;s<S;s++){const a=s/S,b=(s+1)/S,x=(t,i1)=>lerp(-(i1?e1:e0),i1?f1:f0,t),c=tint(pale[(s*3+n)%4],.86+.1*r()+.07*sin(s*2.1+i*.7+n)),h=q=>.5-.05*((q*7+n)%2);m.face(v(x(a,0),y0,h(s)),v(x(b,0),y0,h(s)),v(x(b,1),y1,h(s)),v(x(a,1),y1,h(s)),c,M.wood,Z)}
  for(const [q0,q1,g] of [[-e0,-e1,-1],[f0,f1,1]])m.face(...(g<0?[v(q0,y0,.5),v(q1,y1,.5),v(q1*.8,y1,-.5),v(q0*.8,y0,-.5)]:[v(q0*.8,y0,-.5),v(q1*.8,y1,-.5),v(q1,y1,.5),v(q0,y0,.5)]),tint(0x6b4229,.8+.4*r()),M.wood,v(g,0,-.4).normalize())
  m.face(v(f0*.8,y0,-.5),v(-e0*.8,y0,-.5),v(-e1*.8,y1,-.5),v(f1*.8,y1,-.5),tint(0x5f3a24,.8+.4*r()),M.wood,v(0,0,-1))}
 for(const s of [-1,1]){const i=s<0?0:N,y=s*.5,p=[v(-edge[0][i],y,.5),v(edge[1][i],y,.5),v(edge[1][i]*.8,y,-.5),v(-edge[0][i]*.8,y,-.5)];m.face(...(s<0?[p[0],p[3],p[2],p[1]]:p.slice()),0xc98f52,M.wood,v(0,s,0))}
})
const boardAt=(q,f)=>new Matrix4().makeBasis(f.s.clone().multiplyScalar(PW),f.ax.clone().multiplyScalar(f.l+.16),f.n.clone().multiplyScalar(PT)).setPosition(f.c)
// A door: three boards, two ledges, a latch. It hangs at its left post.
const leaf=n=>keep('leaf'+n,m=>{for(let i=0;i<n;i++)m.local(at(v((i+.5)/3,.5,0),0,0,0,v(.325,1,.06)),()=>{const b=board(i%3);for(let k=0;k<b.i.length;k+=3){const g=j=>{const o=b.i[k+j]*12,V0=b.v;return [v(V0[o],V0[o+1],V0[o+2]),[V0[o+6],V0[o+7],V0[o+8]],v(V0[o+3],V0[o+4],V0[o+5])]},[a,c,d]=[g(0),g(1),g(2)];m.tri(a[0],c[0],d[0],a[1],M.wood,a[2])}});if(n>2){for(const y of [.16,.8])m.box(v(.5,y,.05),.9,.075,.045,0x7a5230,M.wood);m.rod(v(.88,.5,.06),v(.88,.56,.06),.02,.02,0x2f2c30,6,M.metal);for(const y of [.16,.8])m.box(v(.12,y,.078),.22,.05,.012,0x2f2c30,M.metal)}})
function doorMatrix(q,t=null){const a=V(q.a),b=V(q.b),yaw=Math.atan2(b.x-a.x,b.z-a.z)-PI/2,k=t==null||q.at==null?1:smooth(0,.55,t-q.at),o=(q.open?k:1-k)*1.75*(q.at==null&&!q.open?0:1);return at(a,yaw-o)}
const mark=red=>keep('mark'+red,m=>m.box(v(),1,1,1,red?0xff4b30:0xf4fbff,M.glow))
const rackMesh=()=>keep('rack',m=>{for(const s of [-1,1])for(const z of [-.42,.42]){m.rod(v(s*.75,-.1,z),v(s*.75,1.05,z*1.12),.055,.05,0x6b4229,8,M.wood);if(z<0)m.rod(v(s*.75,.08,-.5),v(s*.75,.08,.5),.06,.06,0x7a4d30,8,M.wood)}})
const spinAt=q=>at(v(),(q.t||q.i)*1.3)
const logOf=(r,f,a,b,q,rad,ext=0)=>{const A0=f.a.clone().lerp(f.b,a).addScaledVector(f.ax,-ext),B0=f.a.clone().lerp(f.b,b).addScaledVector(f.ax,ext);r.draw(logMesh(),mul(logTransform(A0,B0,rad),spinAt(q)),mix(A0,B0,.5),1.3)}
export function drawWorks(w,r){
 if(w.s.zone)return;const L=w.s.works?.list||[],e=r.cam.position,t=w.s.time
 drawSites(w,r);drawBreaking(w,r)
 for(const q of L){
  const f=frameOf(q);if(hypot(f.c.x-e.x,f.c.z-e.z)>150)continue;if(!r.visible(f.c,1.5)&&(!r.map||!r.visible(f.c,1.5,r.shadowView.planes))&&!r.sweep)continue
  let g=f;if(q.shy&&t-q.shy<.5){const o=.02*sin((t-q.shy)*40)*(1-(t-q.shy)*2);g={...f,a:f.a.clone().addScaledVector(f.s,o),b:f.b.clone().addScaledVector(f.s,-o)}}
  if(q.k==='plank')r.draw(board((q.t||q.i)%3),boardAt(q,f),f.c,1.3)
  else if(q.k==='door'){const h=q.h||1.75,wide=flat(q.a,q.b);r.draw(leaf(min(3,q.n)),mul(doorMatrix(q,t),at(v(),0,0,0,v(wide,h,1))),f.c,1.6)}
  else if(q.k==='rack'){const yaw=Math.atan2(q.b[0]-q.a[0],q.b[2]-q.a[2])-PI/2,m=at(f.c,yaw);r.draw(rackMesh(),m,f.c,1.3);for(let i=0;i<(q.n||0);i++){const row=floor(i/4),k=i%4,p=v(0,.28+row*.27,(k-1.5)*.225+(row%2?.05:-.03)).applyMatrix4(m),d=v(1,0,0).transformDirection(m);r.draw(logMesh(),mul(logTransform(p.clone().addScaledVector(d,-.95),p.clone().addScaledVector(d,.95),.145),at(v(),i*1.9)),p,1.1)}}
  else if(q.gap){logOf(r,g,0,q.gap[0],q,q.r);logOf(r,g,q.gap[1],1,q,q.r)}
  else logOf(r,g,0,1,q,q.r,q.k==='beam'?.13:q.k==='strut'?.04:0)
  // Scars where it has been struck.
  if(q.hp!=null&&hypot(f.c.x-e.x,f.c.z-e.z)<26){const k=1-q.hp/90;for(let i=0;i<min(4,1+k*4|0);i++){const u=.25+((q.i*37+i*61)%50)/100,c=f.a.clone().lerp(f.b,u);r.draw(keep('scar',m=>{m.box(v(0,0,.155),.05,.15,.02,0xe0a660,M.wood);m.box(v(.03,.03,.15),.03,.1,.02,0x6a3e20,M.wood)}),align(c,add(c,f.ax),v(sin(i*2.1+q.i),.2,cos(i*2.1+q.i)),0),c,.3,1,false)}}
  if(q.cut&&t){/* the notch */const s=q.cut[1];r.draw(keep('notch',m=>{for(let i=0;i<7;i++){const a=(i/6-.5)*1.5;m.box(v(sin(a)*.17,cos(a)*.17,0),.07,.03,.07,[0xf3cf93,0xe0a660,0xc88a48][i%3],M.wood)}}),align(f.c,add(f.c,f.ax),v(e.x-f.c.x,.01,e.z-f.c.z).normalize(),0),f.c,.3,1,false);void s}
 }
 // White dashes: here it would fit.
 const g=w.ghost,dash=(a,b,red,wide=.018)=>{const l=a.distanceTo(b),n=max(2,round(l/.15)),d=sub(b,a).normalize(),m=align(v(),d,UP,0);for(let i=0;i<n;i++){const c=mix(a,b,(i+.5)/n);r.draw(mark(red),mul(at(c),mul(m,at(v(),0,0,0,v(wide,l/n*.55,wide)))),c,.2,1,false)}},ring=(c,rad,red,n=UP)=>{const x=abs(n.y)>.9?X.clone():v().crossVectors(n,UP).normalize(),y=v().crossVectors(n,x);for(let i=0;i<14;i+=1){const a=i*TAU/14,b=a+.26,P=q=>c.clone().addScaledVector(x,cos(q)*rad).addScaledVector(y,sin(q)*rad);dash(P(a),P(b),red,.013)}}
 if(g&&!w.setting){
  if(g.part&&g.part.k!=='door'){const q=g.part,a=V(q.a),b=V(q.b),d=sub(b,a).normalize(),side=v().crossVectors(d,sub(e,mix(a,b,.5))).normalize();
   if(q.k==='plank'){const n=V(q.nrm),s=v().crossVectors(d,n).normalize().multiplyScalar(PW/2),y=n.clone().multiplyScalar(PT*.6),c=[add(add(a,s),y),add(add(b,s),y),add(sub(b,s),y),add(sub(a,s),y)];for(let i=0;i<4;i++)dash(c[i],c[(i+1)%4]);const m=mix(a,b,.5).add(y);dash(mix(m,a,.3),mix(m,b,.3),0,.02)}
   else{for(const s of [-1,1])dash(a.clone().addScaledVector(side,s*q.r),b.clone().addScaledVector(side,s*q.r));if(q.k==='post'){const c=v(a.x,q.g?w.land.floor(a.x,a.z)+.04:a.y+.02,a.z);ring(c,q.r+.05);if(g.from)dash(v(g.from.a[0],w.land.floor(g.from.a[0],g.from.a[2])+.06,g.from.a[2]),c)}else{ring(a,q.r,0,d);ring(b,q.r,0,d)}}}
  else if(g.part||g.door){const q=g.door||g.part,a=V(q.a),b=V(q.b),h=v(0,q.h||1.7,0);dash(a,add(a,h));dash(b,add(b,h));dash(add(a,h),add(b,h))}
  else if(g.feed)ring(g.c.clone(),.4)
  else if(g.rack)ring(g.c.clone().add(v(0,.5,0)),.34)
 }
 // Red dashes: here the axe goes through.
 const f=w.focus;if(f?.type==='work'&&w.p.tool===1&&w.p.armed!==false&&!w.timber.held&&!w.p.mount){const c=cutOf(w,f),q=f.obj,F=frameOf(q);if(c.kind==='trim')ring(F.a.clone().lerp(F.b,c.u),q.r+.012,1,F.ax);else if(c.kind==='open')for(const u of [.2,.8])ring(F.a.clone().lerp(F.b,u),q.r+.012,1,F.ax)}
}
// ------------------------------------------------------------- shortcuts
export function layRack(w){const p=w.p,x=p.x+sin(p.yaw)*2,z=p.z+cos(p.yaw)*2,dx=cos(p.yaw)*.9,dz=-sin(p.yaw)*.9,y=w.land.floor(x,z),W=worksOf(w.s);W.list.push({i:W.next++,k:'rack',a:A(v(x-dx,y,z-dz)),b:A(v(x+dx,y,z+dz)),r:.2,on:[],g:1,n:0});W.dirty=true;w.fx('thump',v(x,y,z),4)}
// A whole cabin, put up by the same rules a pair of hands would follow.
export function cabin(w,x0,z0,yaw=0,{roof=true,floorOf=true,stairs=true}={}){
 const W=worksOf(w.s),P=(i,j)=>[x0+sin(yaw)*i*U+cos(yaw)*j*U,z0+cos(yaw)*i*U-sin(yaw)*j*U],put=q=>{q.i=W.next++;q.on??=[];q.t=q.i%7;q.a=q.a.map(x=>round(x*1e3)/1e3);q.b=q.b.map(x=>round(x*1e3)/1e3);W.list.push(q);return q};let top=-99;for(let i=0;i<4;i++)for(let j=0;j<3;j++)top=max(top,w.land.floor(...P(i,j)));const F=top+.5,base={},up={},beams={}
 for(let i=0;i<4;i++)for(let j=0;j<3;j++){const [x,z]=P(i,j);base[i+','+j]=put({k:'post',a:[x,w.land.floor(x,z)-.15,z],b:[x,F,z],r:R,g:1})}
 const lay=(m,a,b)=>beams[a+'|'+b]=put({k:'beam',a:[m[a].b[0],m[a].b[1]+R,m[a].b[2]],b:[m[b].b[0],m[b].b[1]+R,m[b].b[2]],r:R,on:[m[a].i,m[b].i]}),planks=(p,q,n=SLOTS,step=0,kind={})=>{for(let s=0;s<n;s++){const t=(s+.5)/n,d=V(p.b).sub(V(p.a)),e=V(q.a).sub(V(p.a)),nn=v().crossVectors(d,e).normalize();if(nn.y<0)nn.negate();const nr=step?v(0,1,0):nn,h=step?.03:p.r+PT/2-.012;put({k:'plank',a:A(V(p.a).lerp(V(p.b),t).addScaledVector(nr,h)),b:A(V(q.a).lerp(V(q.b),t).addScaledVector(nr,h)),r:PT/2,on:[p.i,q.i],s,nrm:A(nr),...(step?{step:1}:{}),...kind})}}
 const B={};for(let i=0;i<4;i++)for(let j=0;j<3;j++){if(j<2)B['x'+i+j]=lay(base,i+','+j,i+','+(j+1));if(i<3)B['z'+i+j]=lay(base,i+','+j,(i+1)+','+j)}
 if(floorOf)for(let i=0;i<3;i++)for(let j=0;j<2;j++)planks(B['z'+i+j],B['z'+i+(j+1)])
 for(let i=0;i<4;i++)for(let j=0;j<3;j++){if(j===1&&(i===1||i===2))continue;const [x,z]=P(i,j),y=F+R*2-.02;up[i+','+j]=put({k:'post',a:[x,y,z],b:[x,y+(j===1?U*1.4:U),z],r:R,on:[base[i+','+j].i]})}
 // Walls round the two rooms behind the porch, with a door and windows.
 const wall=(a,b,open=()=>false)=>{let last=null;const y=F+R*2+PT;for(let n=0;y+WR+n*WR*1.93+WR*.7<=min(up[a].b[1],up[b].b[1]);n++){const h=y+WR+n*WR*1.93;last=put({k:'wall',a:[up[a].b[0],h,up[a].b[2]],b:[up[b].b[0],h,up[b].b[2]],r:WR,on:[up[a].i,up[b].i,...(last?[last.i]:[])],...(open(n)?{gap:[.2,.8]}:{})})}return last}
 for(let i=1;i<3;i++)for(const j of [0,2])wall(i+','+j,(i+1)+','+j,n=>i===1&&(n===2||n===3));wall('3,0','3,1');wall('3,1','3,2',n=>n===2||n===3)
 // The front wall needs its own middle post.
 {const [x,z]=P(1,1),y=F+R*2-.02;up['1,1']=put({k:'post',a:[x,y,z],b:[x,y+U,z],r:R,on:[base['1,1'].i]});wall('1,0','1,1',n=>n<5);wall('1,1','1,2',n=>n===2||n===3);const q=W.list.filter(q=>q.k==='wall'&&q.gap&&q.on.includes(up['1,0'].i)&&q.on.includes(up['1,1'].i))[0],a=V(q.a).lerp(V(q.b),.2),c=V(q.a).lerp(V(q.b),.8);a.y=c.y=F+R*2+PT;put({k:'door',a:A(a),b:A(c),r:.05,on:[up['1,0'].i,up['1,1'].i],n:3,h:1.6})}
 const T={};for(const j of [0,2])for(let i=0;i<3;i++)T['z'+i+j]=lay(up,i+','+j,(i+1)+','+j)
 // The ridge rests on the gable posts and one in the middle of the front wall.
 if(roof){const ridge=up['0,1'].b[1],mid={};for(const i of [1,2]){const [x,z]=P(i,1),y=i===1?up['1,1'].b[1]:F+R*2-.02,on=i===1?up['1,1'].i:base['2,1'].i;mid[i]=put({k:'post',a:[x,y,z],b:[x,ridge,z],r:R,on:[on]});up[i+','+1+'r']=mid[i]}up['0,1r']=up['0,1'];up['3,1r']=up['3,1'];for(let i=0;i<3;i++)T['r'+i]=lay(up,i+',1r',(i+1)+',1r')
  const S={};for(let i=0;i<4;i++)for(const j of [0,2]){const a=up[i+',1r'],b=up[i+','+j];S[i+','+j]=put({k:'beam',a:[a.b[0],a.b[1]+R*1.9,a.b[2]],b:[b.b[0],b.b[1]+R*1.9,b.b[2]],r:R*.86,on:[a.i,b.i]})}
  for(let i=0;i<3;i++)for(const j of [0,2])planks(S[i+','+j],S[(i+1)+','+j],6)}
 if(stairs){const r=[];for(const j of [0,1]){const q=base['0,'+j],top=[q.b[0],q.b[1]+R,q.b[2]],h=top[1]-w.land.floor(top[0],top[2]),run=clamp(h*1.5,.9,1.9),x=top[0]-sin(yaw)*run,z=top[2]-cos(yaw)*run;r.push(put({k:'beam',a:top,b:[x,w.land.floor(x,z)+R*.4,z],r:R,on:[q.i],g:1}))}planks(r[0],r[1],4,1)}
 W.dirty=true;return W
}
export const workDeeds=[
 ['A log in the hands',w=>{if(w.timber.held)return;w.p.mount=false;const b=w.timber.spawnLoad(w.p.eye.clone(),{len:1.95,rad:.15,axis:X},'player');inHand(w,b);w.say('Shield turns it, Use builds.',2)}],
 ['A half log in the hands',w=>{if(w.timber.held)return;w.p.mount=false;const b=w.timber.spawnLoad(w.p.eye.clone(),{len:1.95,rad:.075,axis:X},'player');Object.assign(b,{part:.5,R:.16});weigh(b);inHand(w,b)}],
 ['A log rack in front of you',w=>{if(w.s.zone)return;layRack(w);w.s.works.list[w.s.works.list.length-1].n=12;w.say('Twelve logs, dry and straight.',2)}],
 ['A sledge with twelve logs',w=>{if(w.s.zone)return;makeSledge(w);w.s.sledge.logs=Array.from({length:12},()=>({len:1.95,rad:.15}));w.say('Look at the rope to pull it, at the logs to take one.',2.4)}],
 ['All stumps grow back',w=>{if(w.s.zone)return;let n=0;for(const id in w.s.regrow||{}){w.s.regrow[id]-=999;n++}w.say(n?n+' trees come back.':'There is no stump.',1.8)}],
 ['A finished log cabin',w=>{if(w.s.zone)return;const p=w.p;cabin(w,p.x+sin(p.yaw)*5-cos(p.yaw)*U,p.z+cos(p.yaw)*5+sin(p.yaw)*U,p.yaw);w.say('Take it apart, and you learn how it stands.',2.4)}]
]
void dist;void mul;void scale;void planar
