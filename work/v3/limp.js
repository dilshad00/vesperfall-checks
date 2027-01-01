import {v,at,add,sub,scale,mix,mul,xf,clamp,min,max,abs,lerp,hypot,Matrix4,Quaternion,Vector3} from './core'
import {species,frameOf,frameLimp} from './critters'
import {fowl,birdPose} from './birds'
import {clipped,fitted,rigOf,herdLimp} from './herd'
// The dead are not solid. The trunk is one body that rolls and falls with
// everything else (physics.js); neck, head, legs and tail hang from it as
// chains of joints with weight, limits and the ground under them. They begin
// in the very pose the animal died in.
const plans=new Map(),I=new Matrix4()
function plan(k){
 let p=plans.get(k);if(p)return p
 if(clipped(k)){
  const R=rigOf(k),L=herdLimp(k,I),piv=R.o.map((o,i)=>xf(L[i],v(...o)));p={L,piv,chains:[],follow:R.follow,torso:R.torso}
  for(const c of R.chains){const n=c.nodes,last=n[n.length-1],prev=n[n.length-2],d=prev!=null?sub(piv[last],piv[prev]):v(0,-.1,0);let tip=null;if(c.kind==='neck')tip=add(piv[last],scale(xfDir(L[last],R.nose),1));else if(c.kind==='tail')tip=add(piv[last],d.multiplyScalar(.9));else tip=add(piv[last],d.multiplyScalar(.35));p.chains.push({...c,tip})}
 }else if(species[k]){
  const F=frameOf(k),L=frameLimp(k,I),piv=[F.hips,F.chest,F.neck,F.skull,F.skull,F.tail];for(const l of F.legs)piv.push(l.H,l.K,l.F);p={L,piv:piv.map((q,i)=>xf(L[i],q)),chains:[],follow:{4:3},torso:[0,1]}
  p.chains.push({kind:'neck',root:1,nodes:[2,3],tip:xf(L[3],F.nose)},{kind:'tail',root:0,nodes:[5],tip:xf(L[5],add(F.tail,v(0,-species[k].tail*.8,-species[k].tail*.4)))})
  F.legs.forEach((l,i)=>p.chains.push({kind:'leg',root:l.f>0?1:0,nodes:[6+i*3,7+i*3,8+i*3],tip:xf(L[8+i*3],add(l.F,v(0,-.01,species[k].thin*2)))}))
 }else{
  const q=fowl[k],s=q.s,J=fitted(k)?.frame,H=q.long?s*1.05:q.flat?s*.3:s*.52,V=a=>v(...a),L=birdPose(k,{x:0,y:0,z:0,yaw:0,seed:1,gait:0,graze:0,air:0,flutter:0},0),N=J?V(J.neck):v(0,H+s*.12,s*.3),piv=[v(0,H,0),N],W=[-1,1].map(e=>J?V(J.wings[e<0?0:1]):v(e*s*.2,H+s*.08,s*.12)),G=[-1,1].map(e=>J?V(J.legs[e<0?0:1]):v(e*s*.1,H-s*.17,s*.02));piv.push(...W,...G);p={L,piv,chains:[],follow:{},torso:[0]}
  p.chains.push({kind:'neck',root:0,nodes:[1],tip:add(N,v(0,s*.28,s*.16))});for(let i=0;i<2;i++){p.chains.push({kind:'wing',root:0,nodes:[2+i],tip:add(W[i],v((i?1:-1)*s*.12,-s*.16,-s*.3))},{kind:'leg',root:0,nodes:[4+i],tip:v(G[i].x,.01,G[i].z)})}
 }
 // Every joint of a chain, with the length and the free play of the piece after it.
 const tall=species[k]?.h||fowl[k]?.s*1.1
 for(const c of p.chains){c.pts=[...c.nodes.map(i=>p.piv[i]),c.tip];c.len=c.pts.slice(1).map((q,i)=>max(.004,q.distanceTo(c.pts[i])));c.dir=c.pts.slice(1).map((q,i)=>sub(q,c.pts[i]).normalize());c.play=c.kind==='neck'?.62:c.kind==='tail'?1:c.kind==='wing'?.9:.95;c.rad=tall*(c.kind==='neck'?.075:c.kind==='leg'?.03:.025)}
 plans.set(k,p);return p
}
const xfDir=(m,d)=>v(...d).transformDirection(m).multiplyScalar(hypot(...d)*new Vector3().setFromMatrixColumn(m,0).length())
const Qa=new Quaternion(),Qb=new Quaternion()
const turnTo=(a,b)=>new Quaternion().setFromUnitVectors(a,b)
// Skin matrices of a dead animal, in the world. from: its last pose alive.
export function limpSkin(w,b,k,M4,rest=false){
 const p=plan(k),t=w.s.time;let s=b.limp
 const moved=!s?.M||far(s.M,M4)>1e-4||s.soil!==w.land.dirt?.moved
 if(s?.out&&s.k===k&&!moved&&s.still>14){s.t=t;return s.out}
 const Q0=new Quaternion().setFromRotationMatrix(M4)
 if(!s||s.k!==k){
  s=b.limp={k,t,still:0,born:t,from:b.pose?.length===p.L.length&&!b.carried&&w.hold?.b!==b&&hypot(b.pose[0].elements[12]-M4.elements[12],b.pose[0].elements[14]-M4.elements[14])<1.6?b.pose:null};b.pose=null
  s.x=p.chains.map(c=>c.pts.map((q,i)=>{const n=c.nodes[min(i,c.nodes.length-1)];return s.from?xf(s.from[n],restPoint(p,k,c,i)):xf(M4,q)}));s.o=s.x.map(c=>c.map(q=>q.clone()))
  if(s.from){const inv=M4.clone().invert();s.local=s.from.map(m=>mul(inv,m))}else{s.born-=9;for(let i=0;i<70;i++)sim(w,p,s,M4,Q0,1/50)}
 }
 let dt=clamp(t-s.t,0,.1);s.t=t;if(moved)s.still=0
 let e=0;while(dt>1e-5){const h=min(1/50,dt);e=max(e,sim(w,p,s,M4,Q0,h));dt-=h}
 if(e<.0012&&b.sleep)s.still++;else s.still=0
 s.M=M4.clone();s.soil=w.land.dirt?.moved
 // Matrices for the skin: the trunk as a whole, then piece after piece down each chain.
 const out=new Array(p.L.length),ease=s.local?clamp((t-s.born)/.32):1
 const trunk=i=>{const m=mul(M4,p.L[i]);if(ease<1){const a=mul(M4,s.local[i]).elements,e=m.elements;for(let j=0;j<16;j++)e[j]=lerp(a[j],e[j],ease)}return m}
 for(const i of p.torso)out[i]=trunk(i)
 p.chains.forEach((c,ci)=>{let R=Q0;c.nodes.forEach((n,i)=>{const P=s.x[ci][i],d=sub(s.x[ci][i+1],P).normalize(),g=c.dir[i].clone().applyQuaternion(R);R=turnTo(g,d).multiply(R);const o=c.pts[i];out[n]=mul(mul(new Matrix4().makeRotationFromQuaternion(R).setPosition(P),at(scale(o,-1))),p.L[n])})})
 for(const [i,j] of Object.entries(p.follow))out[i]=mul(out[j],mul(p.L[j].clone().invert(),p.L[i]))
 for(let i=0;i<out.length;i++)out[i]??=trunk(i)
 return s.out=out
}
const far=(a,b)=>{let d=0;for(let i=0;i<16;i++)d=max(d,abs(a.elements[i]-b.elements[i]));return d}
// A joint of the plan in the space the skin was made in.
function restPoint(p,k,c,i){const n=c.nodes[min(i,c.nodes.length-1)];return xf(p.L[n].clone().invert(),c.pts[i])}
function sim(w,p,s,M4,Q0,h){
 let e=0;const land=w.land
 p.chains.forEach((c,ci)=>{
  const X=s.x[ci],O=s.o[ci];X[0].copy(xf(M4,c.pts[0]))
  if(s.from){const u=clamp((s.t-s.born)/.32);if(u<1)X[0].lerp(xf(mul(M4,s.local[c.nodes[0]]),restPoint(p,s.k,c,0)),1-u)}
  let R=Q0
  for(let i=1;i<X.length;i++){
   const x=X[i],o=O[i],a=X[i-1],vx=clamp((x.x-o.x)*.965,-.3,.3),vy=clamp((x.y-o.y)*.965,-.3,.3),vz=clamp((x.z-o.z)*.965,-.3,.3);o.copy(x);x.x+=vx;x.y+=vy-9.81*h*h;x.z+=vz
   const goal=c.dir[i-1].clone().applyQuaternion(R),d=sub(x,a);if(d.lengthSq()<1e-9)d.copy(goal);d.normalize()
   // Sinews: a little pull towards the slack pose, and a hard stop past the limit.
   d.addScaledVector(goal,c.kind==='neck'?.012:.02).normalize()
   for(let pass=0;pass<2;pass++){
    const q=clamp(d.dot(goal),-1,1),ang=Math.acos(q),lim=c.play*(i===1?1:.8);if(ang>lim){const axis=goal.clone().cross(d);if(axis.lengthSq()<1e-9)axis.set(1,0,0);d.copy(goal).applyAxisAngle(axis.normalize(),lim)}
    x.copy(a).addScaledVector(d,c.len[i-1]);const g=land.floor(x.x,x.z)+c.rad*(i===X.length-1&&c.kind==='neck'?.6:1);if(x.y>=g)break
    // The ground pushes it up, and holds it by friction.
    x.y=g;x.x=lerp(x.x,o.x,.35);x.z=lerp(x.z,o.z,.35);d.copy(sub(x,a)).normalize();if(pass)x.copy(a).addScaledVector(d,c.len[i-1])
   }
   R=turnTo(goal,d).multiply(R);e=max(e,hypot(x.x-o.x,x.y-o.y,x.z-o.z))
  }
 });return e
}
