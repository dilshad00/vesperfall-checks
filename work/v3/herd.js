import data from '../art/animals.bin'
import {v,at,mul,xf,scale,rgb,clamp,lerp,smooth,min,max,abs,floor,sin,PI,Matrix4,Quaternion} from './core'
import {Mesh,MAT as M} from './mesh'
// Animals made by artists (CC-BY, see the credits), prepared by
// art-tools/convert-animals.py. The colour of the coat is kept in every corner.
// Some bring their own movements ("clips"): those are blended here. The others
// were fitted to the game's own four-legged skeleton and use critterPose.
const buffer=data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),size=new DataView(buffer).getUint32(0,true)
const index=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,size))),start=4+size
const raw=(n,T)=>new T(buffer,start+index[n][0],index[n][1])
// Who borrows whose body and movement: size against the lender, and a coat.
const kin={
 fawn:{of:'deer',mesh:'deer',s:.62,coat:(c,p,n)=>{const k=1.12,q=[c[0]*k+.04,c[1]*k+.02,c[2]*k];if(n[1]>-.1&&p[1]>.5&&p[2]<.35&&sin(p[2]*52+p[1]*17)*sin(p[1]*61-p[2]*23)>.5)return [.9,.84,.72];return q}},
 fox:{of:'wolf',mesh:'fox',s:.5},dog:{of:'wolf',mesh:'dog',s:.76},
 hrim:{of:'bear',mesh:'bear',s:1.55,coat:c=>{const l=(c[0]+c[1]+c[2])/3,k=min(1,.5+l*1.25);return l<.07?c:[k*.93,k*.97,k*1.03]}}
}
const lender=k=>kin[k]?.of||k
export const clipped=k=>!!index[lender(k)]?.clips
export const fitted=k=>index[k]?.fit?index[k]:null
export const hasBody=k=>clipped(k)||!!fitted(k)
export const sizeOf=k=>kin[k]?.s||1
const meshes=new Map()
export function herdMesh(k,detail=1){
 const key=k+(detail?1:0);if(meshes.has(key))return meshes.get(key)
 const q=kin[k],name=q?.mesh||k,file=name+(detail?'':'.far'),{lo,hi}=index[lender(k)],m=new Mesh()
 const p=raw(file+'.p',Uint16Array),n=raw(file+'.n',Int8Array),c=raw(file+'.c',Uint8Array),b=raw(file+'.b',Uint16Array),I=raw(file+'.i',Uint16Array),count=p.length/3
 for(let i=0;i<count;i++){
  const P=[0,1,2].map(j=>lo[j]+p[i*3+j]/65535*(hi[j]-lo[j])),N=[n[i*3]/127,n[i*3+1]/127,n[i*3+2]/127];let C=[c[i*3]/255,c[i*3+1]/255,c[i*3+2]/255];if(q?.coat)C=q.coat(C,P,N)
  m.v.push(P[0],P[1],P[2],N[0],N[1],N[2],C[0],C[1],C[2],M.cloth,b[i],.84+.16*N[1])
 }
 for(const i of I)m.i.push(i)
 meshes.set(key,m.pack());return m
}
// ---- movements
const rigs=new Map()
function rig(k){
 let R=rigs.get(k);if(R)return R
 const q=index[k];R={q,r:raw(k+'.r',Int16Array),t:raw(k+'.t',Uint16Array),n:q.bones,o:q.o,kids:new Set(q.kids)};rigs.set(k,R);return R
}
// Ground covered by one round of the legs, for a gait 0 walk .. 1 full speed.
export function strideOf(k,run){const c=index[lender(k)].clips,s=sizeOf(k),W=c.walk.stride,T=c.trot.stride,G=c.run.stride;return max(.12,s*(run<.45?lerp(W,T,smooth(.06,.4,run)):lerp(T,G,smooth(.5,.8,run))))}
const Q=new Quaternion(),Q2=new Quaternion(),B=new Matrix4()
const read=(R,f,b,q)=>{const i=(f*R.n+b)*4;return q.set(R.r[i],R.r[i+1],R.r[i+2],R.r[i+3])}
// Adds clip c at time or phase u, with weight w, to the running sum.
function mix1(R,sum,c,u,w){
 if(w<.004)return
 const x=c.loop?(u-floor(u))*c.n:clamp(u)*(c.n-1),a=min(c.n-1,floor(x)),b=c.loop?(a+1)%c.n:min(c.n-1,a+1),f=x-a,{tl,th}=R.q,g=(th-tl)/65535
 for(let i=0;i<R.n;i++){
  read(R,c.at+a,i,Q);read(R,c.at+b,i,Q2);const s=Q.dot(Q2)<0?-1:1,o=i*7,A=((c.at+a)*R.n+i)*3,D=((c.at+b)*R.n+i)*3
  let X=Q.x*(1-f)+Q2.x*f*s,Y=Q.y*(1-f)+Q2.y*f*s,Z=Q.z*(1-f)+Q2.z*f*s,W=Q.w*(1-f)+Q2.w*f*s;const l=Math.sqrt(X*X+Y*Y+Z*Z+W*W)||1,h=(sum[o]*X+sum[o+1]*Y+sum[o+2]*Z+sum[o+3]*W<0?-w:w)/l
  sum[o]+=X*h;sum[o+1]+=Y*h;sum[o+2]+=Z*h;sum[o+3]+=W*h
  for(let j=0;j<3;j++)sum[o+4+j]+=w*(tl+g*(R.t[A+j]*(1-f)+R.t[D+j]*f))
 }
}
const finish=(R,sum,total,base,s,look=0)=>{
 const out=[],k=1/max(total,1e-6);let turn=null
 for(let i=0;i<R.n;i++){
  const o=i*7,q=R.o[i];Q.set(sum[o],sum[o+1],sum[o+2],sum[o+3]).normalize();B.makeRotationFromQuaternion(Q);const e=B.elements,x=sum[o+4]*k,y=sum[o+5]*k,z=sum[o+6]*k
  e[12]=x-(e[0]*q[0]+e[4]*q[1]+e[8]*q[2]);e[13]=y-(e[1]*q[0]+e[5]*q[1]+e[9]*q[2]);e[14]=z-(e[2]*q[0]+e[6]*q[1]+e[10]*q[2]);out.push(B.clone())
  if(look&&i===R.q.head)turn=mul(at(v(x,y,z),look),at(v(-x,-y,-z)))
 }
 const S=s===1?base:mul(base,new Matrix4().makeScale(s,s,s));return out.map((m,i)=>mul(S,turn&&R.kids.has(i)?mul(turn,m):m))
}
// The same facts that drive critterPose: stride, gait, run, graze, lie, lunge.
export function herdPose(k,a,t){
 const R=rig(lender(k)),c=R.q.clips,s=sizeOf(k)*(1+((a.size||1)-1)*.5),sum=new Float64Array(R.n*7),seed=a.seed||0,go=clamp(a.gait||0),run=clamp(a.run||0),slow=s<.8?1.25:s>1.3?.75:1
 let left=1,total=0;const add=(clip,u,w)=>{if(clip&&w>.004){mix1(R,sum,clip,u,w);total+=w}}
 // One thing at a time takes its share of the body; what is left goes to the rest.
 const take=w=>{const q=left*clamp(w);left-=q;return q}
 const cut=(clip,since,speed=1,fade=.16)=>{const L=clip.t/speed,u=since/L;return u<0||u>=1?0:min(1,since/fade,(L-since)/(fade*1.6))}
 const rear=-(a.rear||0)/.92;if(rear>.01&&c.rear)add(c.rear,t/c.rear.t,take(smooth(0,1,rear)))
 if(c.bite&&a.lunge){const e=t-a.lunge,w=cut(c.bite,e+.25,2.4,.12);if(w>0)add(c.bite,(e+.25)*2.4/c.bite.t,take(w))}else if(c.bite&&a.strike>.01)add(c.bite,.2+.35*a.strike,take(a.strike*1.4))
 if(c.hit&&a.flash&&!a.undead){const e=t-a.flash+.18,w=cut(c.hit,e,1.7,.08);if(w>0)add(c.hit,e*1.7/c.hit.t,take(w*(1-go*.7)*.85))}
 const lie=a.lie||0;if(lie>.004){if(c.down&&lie<.97)add(c.down,lie,take(smooth(0,.12,lie)));else add(c.lie,(t+seed)/c.lie.t,take(k==='horse'?lie:1))}
 if(c.howl&&a.howlAt&&go<.3){const e=t-a.howlAt,w=min(1,e*1.4,(5.4-e)*1.4);if(w>0)add(c.howl,e/5.6,take(w*(1-go*3)))}
 if(c.sit&&a.sit)add(c.sit,.5+.02*sin(t*.6+seed),take(a.sit*(1-go)))
 if(a.graze>.004)add(c.eat,(t*slow+seed)/c.eat.t,take(a.graze*(1-go)))
 if(go>.004){const g=take(go),u=a.stride||0,T=smooth(.06,.4,run),G=smooth(.5,.8,run);add(c.walk,u,g*(1-T));add(c.trot,u,g*T*(1-G));add(c.run,u,g*T*G)}
 add(c.idle,(t*slow+seed)/c.idle.t,left)
 return finish(R,sum,total,at(v(a.x,a.y,a.z),a.yaw,(a.slope||0)*(1-lie*.3)),s,clamp((a.turn||0)*.8,-.7,.7)*(1-(a.graze||0)))
}
// What each bone is, read from its name: chains for the legs, the neck and the
// tail, the trunk they hang from, and small parts that ride along (ears, jaw, mane).
const plans=new Map(),reach={deer:.22,stag:.24,elk:.34,moose:.5,bear:.36,wolf:.25,horse:.5}
export function rigOf(k){
 k=lender(k);let P=plans.get(k);if(P)return P
 const R=rig(k),N=R.q.names,stand=pose1(R,R.q.clips.idle,0),at0=R.o.map((o,i)=>v(...o).applyMatrix4(stand[i])),leg=/leg|arm|hand|finger|thigh|thing|shin|calf|foot|toes|horselink|digit/,left=/rigl|_l_/,fore=/lfleg|rfleg|arm|hand|finger/
 const groups={},neck=[],tail=[],torso=[],loose=[];let jaw=-1
 N.forEach((n,i)=>{if(/tail/.test(n))tail.push(i);else if(/ear\d|ear_|jaw|hair|lip|eye|tongue/.test(n)){loose.push(i);if(/jaw/.test(n))jaw=i}else if(leg.test(n))(groups[(fore.test(n)?'f':'h')+(left.test(n)?'l':'r')]??=[]).push(i);else if(/neck|head/.test(n))neck.push(i);else torso.push(i)})
 const body=torso.filter(i=>!/^.*root/.test(N[i])),by=(a,b)=>at0[a].z-at0[b].z,hip=[...body].sort(by)[0],chest=[...body].sort(by).pop(),head=neck[neck.length-1],chains=[{kind:'neck',root:chest,nodes:neck},{kind:'tail',root:hip,nodes:tail}];for(const g of ['fl','fr','hl','hr'])chains.push({kind:'leg',root:g[0]==='f'?chest:hip,nodes:groups[g],f:g[0]==='f'?1:-1})
 const follow={};for(const i of loose){let best=head,d=9;if(/hair/.test(N[i]))for(const j of neck){const e=at0[i].distanceTo(at0[j]);if(e<d){d=e;best=j}}follow[i]=best}
 // From the head joint to the nose, in the space of the skin.
 const h=R.q.h||1,nose=at0[head].clone().sub(at0[neck[neck.length-2]]).setY(0).normalize().setY(-.35).multiplyScalar(reach[k]||.25),back=stand[head].clone().invert(),nz=nose.add(at0[head]).applyMatrix4(back).sub(v(...R.o[head]))
 P={o:R.o,chains,follow,torso:[...torso],stand,standInv:stand.map(m=>m.clone().invert()),at:at0,hip,chest,head,jaw,neck,tail,nose:[nz.x,nz.y,nz.z]};plans.set(k,P);return P
}
const pose1=(R,clip,u)=>{const s=new Float64Array(R.n*7);mix1(R,s,clip,u,1);return finish(R,s,1,new Matrix4(),1)}
// Bones stand in the pose of the living animal; this carries them along with its skin.
export const bonePose=(k,skin)=>{const P=rigOf(k),s=sizeOf(k),S=new Matrix4().makeScale(1/s,1/s,1/s);return skin.map((m,i)=>mul(m,mul(P.standInv[i],S)))}
// Dead weight: the last pose of the dying clip, as it hangs from the hips, on
// one rigid frame that physics rolls about.
const limps=new Map()
export function herdLimp(k,M4){
 let L=limps.get(k);if(!L){
  const R=rig(lender(k)),c=R.q.clips,stand=pose1(R,c.idle,0),dead=c.die?pose1(R,c.die,1):pose1(R,c.trot,.3),p=R.q.pelvis,fix=mul(stand[p],dead[p].clone().invert())
  // Half way between standing legs and the dead ones, so it can lie on either side.
  const s=sizeOf(k),S=new Matrix4().makeScale(s,s,s);L=dead.map(m=>mul(S,mul(fix,m)))
  // The clip of a dying animal wanders off. The dead one lies where the living one stood.
  const mean=B=>{const c=v();R.o.forEach((o,i)=>c.add(xf(B[i],v(...o))));return c.multiplyScalar(1/R.o.length)},off=mean(stand.map(m=>mul(S,m))).sub(mean(L));off.y=0;L=L.map(m=>mul(new Matrix4().makeTranslation(off.x,0,off.z),m));limps.set(k,L)
 }
 return L.map(m=>mul(M4,m))
}
