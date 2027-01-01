import {v,add,sub,scale,mix,at,mul,align,xf,clamp,lerp,min,max,abs,floor,round,sin,cos,atan2,hypot,smooth,PI,TAU,UP,Z,dist,angleDiff,hash,noise,blend,tint,rng,towards,Matrix4,Quaternion} from './core'
import {Mesh,MAT as M} from './mesh'
import {spawn} from './things'
import {armsTier,pack} from './shops'
// Felling and splitting as it is done: the notch grows where the axe lands and
// runs round the trunk with whoever walks round it. The tree falls over the
// deepest cut. Boughs come off one by one, the trunk is cut to lengths across
// the grain, and a length is split along it: halves, quarters, sticks.
export const N=24,NEAR=2.34
const axis=(a,r=1,y=0)=>v(sin(a)*r,y,cos(a)*r),pale=[0xf3cf93,0xe8b56f,0xd89c58,0xc88a48]
// ---- the notch. cut.d holds how deep the wood is gone, for 24 directions.
export function carve(cut,angle,share){
 const d=cut.d??=seed(cut);let left=share*N*100
 for(let pass=0;pass<9&&left>1;pass++){
  const w=[];let sum=0;for(let k=0;k<N;k++){const e=angleDiff(angle,k*TAU/N),g=d[k]>=94?0:Math.exp(-((e/(.4+.16*pass))**2));w.push(g);sum+=g}
  if(sum<.001)continue;const give=left;for(let k=0;k<N;k++){const a=min(94-d[k],give*w[k]/sum);if(a>0){d[k]+=a;left-=a}}
 }
 for(let k=0;k<N;k++)d[k]=round(d[k]*10)/10
}
const seed=cut=>{const d=Array(N).fill(0);if(cut.hits>0){const c={d,hits:0};carve(c,cut.yaw||0,min(.55,cut.hits*.09))}return d}
// Where on the trunk the axe lands: in front, or further round if one aims past the middle.
export function landing(o,who,eye,forward){
 const a=atan2(who.x-o.x,who.z-o.z);if(!eye)return a
 const dx=o.x-eye.x,dz=o.z-eye.z,l=hypot(forward.x,forward.z)||1,side=(dx*forward.z-dz*forward.x)/l
 return a+Math.asin(clamp(side/(o.rad*1.1),-.86,.86))*-1
}
const meshes=new WeakMap()
// part: 'whole' stands, 'stump' stays below, 'butt' is the torn end of the trunk.
export function notchMesh(cut,part='whole',white=false){
 let q=meshes.get(cut);const key=part+white+(cut.d||[]).join();if(q?.[part]?.key===key)return q[part].mesh
 const d=cut.d||seed(cut),m=new Mesh(),n=48,bark=white?0xcfc8ba:0x543828,mid=.475,rows=[],R=.265
 for(let j=0;j<=n;j++){
  const J=j%n,a=J*TAU/n,f=a/TAU*N,k=floor(f)%N,s=d[k]+(d[(k+1)%N]-d[k])*(f-floor(f)),h=q=>hash(J*7+q*131,41),D=s<2?0:clamp(s/100*(1+.3*(h(1)-.5)),.03,.96),open=smooth(0,.34,D)
  const r=R*(1-D),lo=mid-open*(.1+.055*h(2)),hi=mid+open*(.09+.055*h(3))
  rows.push({a,D,p:[axis(a,.281,.27),axis(a,lerp(.281,.266,(lo-.27)/.3),lo),axis(a,lerp(.266,r,.45+.25*h(4)),lerp(lo,mid,.4+.3*h(5))),axis(a,r,mid-.012*open),axis(a,r,mid+.012*open),axis(a,lerp(.266,r,.5+.25*h(6)),lerp(hi,mid,.4+.3*h(7))),axis(a,.264,hi),axis(a,.2595,.645)]})
 }
 const from=part==='butt'?4:0,to=part==='stump'?3:7
 for(let j=1;j<=n;j++){
  const P=rows[j-1],Q=rows[j]
  for(let k=from;k<to;k++){
   const skin=k===0||k===6;if(!skin&&P.D+Q.D<.02)continue
   if(k===3&&part!=='whole')continue
   const c=skin?tint(bark,.86+.2*hash(j,k)):tint(pale[1+(hash(j>>1,k)>.6?1:0)-(k===1||k===5?1:0)],(k===2||k===4?.9:1.03)*(.93+.14*hash(j+k*50,7)))
   if(skin)m.face(P.p[k],Q.p[k],Q.p[k+1],P.p[k+1],c,M.wood)
   else{m.tri(P.p[k],Q.p[k],Q.p[k+1],c,M.wood);m.tri(P.p[k],Q.p[k+1],P.p[k+1],tint(c,.9+.16*hash(j,k+9)),M.wood)}
  }
  // Fibres that tore instead of being cut.
  if(part==='whole'&&P.D>.14&&hash(j,77)>.45){const s=hash(j,78)>.5?1:6,a=P.p[s],b=Q.p[s],e=mix(P.p[s===1?2:5],Q.p[s===1?2:5],.5);e.addScaledVector(axis(P.a),.045+.03*hash(j,79));e.y+=(s===1?1:-1)*.03;m.tri(a,b,e,pale[j%2],M.wood);m.tri(b,a,e,pale[2],M.wood)}
 }
 if(part!=='whole'){
  // The heart broke: torn fibres, high on one side and hollow on the other.
  const down=part==='butt',y=mid+(down?.012:-.012),sg=down?-1:1,F=[1,.78,.52,.26,0],lean=down?PI:0,at0=(j,k)=>{const J=j%n,P=rows[j].p[down?4:3],r=hypot(P.x,P.z),f=F[k],a=rows[j].a,g=noise(9+sin(a)*f*5.5+(down?20:0),9+cos(a)*f*5.5),e=k?sg*r*(.12+.5*g*g+.34*cos(a-lean)*f)*(k===4?.6:1):0;return v(P.x*f,y+(k===4?sg*r*.2:e),P.z*f)}
  for(let k=0;k<4;k++)for(let j=1;j<=n;j++){const A=at0(j-1,k),B=at0(j,k),C=at0(j,k+1),D=at0(j-1,k+1),c=tint(blend(pale[1],pale[3],.75*noise(4+sin(rows[j].a)*F[k]*5,4+cos(rows[j].a)*F[k]*5)),1-.06*k);if(down){m.tri(B,A,D,c,M.wood);if(k<3)m.tri(B,D,C,tint(c,.93),M.wood)}else{m.tri(A,B,C,c,M.wood);if(k<3)m.tri(A,C,D,tint(c,.93),M.wood)}}
 }
 m.pack();if(!q)meshes.set(cut,q={});q[part]={key,mesh:m};return m
}
export const share=cut=>(cut.d||seed(cut)).reduce((a,b)=>a+b,0)/N/60
// ---- boughs of a fallen tree
export function giveLimbs(b,tree){
 const r=rng((tree.seed||0)*977+b.id*131),n=tree.size>1.25?8:6,l=[];for(let i=0;i<n;i++){const t=.34+.6*(i+.3*r())/n;l.push([round(t*1e3)/1e3,round((i%2?1:-1)*(.35+1.05*r())*100)/100,round((1.75-1.05*t)*tree.size**.7*100)/100,i*3+floor(r()*3)])}
 b.limbs=l;b.kind=tree.kind
}
export function limbPlace(b,l){
 const [t,a,len]=l,up=v().crossVectors(b.axis,v().crossVectors(UP,b.axis)).normalize(),side=v().crossVectors(b.axis,up).normalize(),root=b.c.clone().addScaledVector(b.axis,(t-.5)*b.len)
 const out=up.multiplyScalar(cos(a)).addScaledVector(side,sin(a)),dir=out.clone().multiplyScalar(.82).addScaledVector(b.axis,.57).normalize();root.addScaledVector(out,b.rad*.7);return {root,dir,len,mid:root.clone().addScaledVector(dir,min(.6,len*.4))}
}
export const branchKey=(kind,len,s)=>'bough:'+[kind,round(len*10)/10,s%4].join(',')
export function lop(w,b,l,power=1){
 const q=limbPlace(b,l);l[4]=(l[4]||0)+power;w.fx('chop',q.root,7);if(l[4]<(l[2]>1.15?2:1))return false
 b.limbs=b.limbs.filter(o=>o!==l);if(!b.limbs.length)delete b.limbs
 w.fx('crack',q.root,5);w.leaves?.(q.mid,b.kind,9);b.sleep=false;b.still=0
 const o=spawn(w,branchKey(b.kind,q.len,l[3]),q.root.clone().addScaledVector(q.dir,q.len*.5),new Quaternion().setFromRotationMatrix(align(q.root,add(q.root,q.dir),Z,0)));Object.assign(o,{sleep:false,moved:true,vx:q.dir.x*.8,vy:.7,vz:q.dir.z*.8,wx:1.2,wz:-.8});w.event('lop',b.id);return true
}
// ---- cutting a trunk to length, and splitting a length
const UNIT=1.9
export function plan(b,at,forward){
 const u=clamp(sub(at,b.c).dot(b.axis),-b.len/2,b.len/2)
 if((b.part||1)<1||b.len<=NEAR){
  const flat=hypot(forward.x,forward.z)||1,along=abs(forward.x*b.axis.x+forward.z*b.axis.z)/flat
  if(b.len>1.15&&along<.55&&abs(u)<b.len*.2)return {kind:'across',u:0,need:max(1,round(b.rad/.07*(b.part||1)))}
  return {kind:'along',u,need:(b.part||1)===1?2:1}
 }
 let best=null;for(let k=1;k*UNIT<b.len-.6;k++){const q=-b.len/2+k*UNIT;if(best==null||abs(q-u)<abs(best-u))best=q}
 if(best==null||abs(best-u)>.8)best=clamp(u,-b.len/2+.7,b.len/2-.7);return {kind:'across',u:best,need:max(2,round(b.rad/.055))}
}
const power=(w,tool)=>tool===1?1+.6*armsTier(w.s,'axe'):.4
export function work(w,b,t,tool){
 const T=w.timber,q=plan(b,t.pos,w.forward),pw=power(w,tool),p=add(b.c,scale(b.axis,q.u));p.y+=b.rad*.8
 const k=b.mark;if(!k||k[0]!==q.kind||abs(k[1]-q.u)>.3)b.mark=[q.kind,q.u,0];b.mark[2]+=pw;b.sleep=false;b.still=0
 if(b.mark[2]<q.need-.01){w.fx('chop',p,9);return []}
 b.mark=null;const out=q.kind==='across'?T.sever(b,q.u,w.p):T.rive(b,w.p);w.event(q.kind==='across'?'split':'rive',b.id);w.fx('split',p,17);return out
}
// ---- how it looks
const cache=new Map(),keep=(k,f)=>{let m=cache.get(k);if(!m){m=new Mesh();f(m);cache.set(k,m.pack())}return m}
const ringTone=i=>[0xc4854a,0xe5b06c,0xc98c4c,0xe0a660,0xb8763c][i%5]
// Unit pieces: radius 1, from -.5 to .5 along Y, the split face up or to the side.
export const piece=part=>keep('piece'+part,m=>{
 const half=part===.5,a0=half?PI/2:PI/2,a1=half?PI*1.5:PI,n=half?9:5,shift=half?.38:.5,P=a=>v(sin(a),0,cos(a)),off=half?v(0,0,shift):v(-.45,0,.5),q=(p,y)=>v(p.x+off.x,y,p.z+off.z),bark=0x6d432a
 for(let i=0;i<n;i++){const a=P(lerp(a0,a1,i/n)),b=P(lerp(a0,a1,(i+1)/n));m.face(q(a,-.5),q(b,-.5),q(b,.5),q(a,.5),tint(bark,.8+.4*hash(i,3)),M.wood)
  for(const s of [-1,1]){let last=1;for(let r=0;r<5;r++){const e=1-(r+1)/5,c=ringTone(r),A=scale(a,last),B=scale(b,last),C=scale(b,e),D=scale(a,e),y=s*.5;s<0?m.face(q(B,y),q(A,y),q(D,y),q(C,y),c,M.wood,v(0,-1,0)):m.face(q(A,y),q(B,y),q(C,y),q(D,y),c,M.wood,v(0,1,0));last=e}}}
 const o=v(),face=(p,c)=>{const n=12;for(let k=0;k<6;k++){const A=mix(o,p,k/6),B=mix(o,p,(k+1)/6),g=tint(blend(pale[0],pale[2],hash(k*7,c)),.94+.12*hash(k,c+9)),N0=v().crossVectors(p,UP).normalize();if(c===1)N0.set(0,0,1);else N0.set(part===.5?0:1,0,part===.5?1:0);const S=(x,y)=>q(x,y),f=[S(A,-.5),S(A,.5),S(B,.5),S(B,-.5)],turnN=v().crossVectors(sub(f[1],f[0]),sub(f[3],f[0])).dot(N0)<0;m.face(...(turnN?[f[3],f[2],f[1],f[0]]:f),g,M.wood,N0)}}
 face(P(a0),1);face(P(a1),2)
})
export function pieceMatrix(b){const y=b.axis.clone(),x=v().crossVectors(y,UP);if(x.lengthSq()<1e-5)x.set(1,0,0);x.normalize();const z=v().crossVectors(x,y).normalize(),R=b.R||b.rad;return new Matrix4().makeBasis(x.multiplyScalar(R),y.multiplyScalar(b.len),z.multiplyScalar(R)).setPosition(b.c)}
// A round length that grows thinner towards the crown. k: the thin end by the thick one.
export const taper=k=>keep('taper'+k,m=>{const n=13,r=rng(31),bark=0x6b4229;for(let j=0;j<n;j++){const a=j*TAU/n,b=(j+1)*TAU/n,c=tint(bark,.72+.46*r());const q=.96+.08*r();m.face(axis(a,q,-.5),axis(b,q,-.5),axis(b,k*q,.5),axis(a,k*q,.5),c,M.wood)}
 for(const s of [-1,1]){const R=s<0?1:k;let y=s*.5;for(let i=0;i<6;i++){m.rod(v(0,y-.002*s,0),v(0,y,0),R*[1,.92,.72,.6,.42,.2][i],R*[1,.92,.72,.6,.42,.2][i],i?ringTone(i):0x5a3822,13,M.wood);y+=s*.001}}})
const dash=()=>keep('dash',m=>m.box(v(),1,1,1,0xff5a3c,M.glow))
const wedge=()=>keep('wedge',m=>{const n=9;for(let i=0;i<n;i++){const a=(i/n-.5)*2,b=((i+1)/n-.5)*2,e=x=>Math.sqrt(max(0,1-x*x)),w=x=>.5*(1-abs(x))**.6+.02,A=v(a,.35*e(a)+.02,0),B=v(b,.35*e(b)+.02,0);for(const s of [-1,1]){const C=v(b,e(b)*1.015+.01,s*w(b)),D=v(a,e(a)*1.015+.01,s*w(a));const c=tint(pale[(i+s+1)%4],.85+.3*hash(i,s+4));m.face(A,B,C,D,c,M.wood);m.face(B,A,D,C,c,M.wood)}}})
export function drawWork(w,r){
 const f=w.focus,p=w.p
 for(const b of w.timber.bodies)if(b.mark&&dist(b.c,r.cam.position)<14){
  const [kind,u,h]=b.mark,at0=add(b.c,scale(b.axis,u)),x=v().crossVectors(b.axis,UP).normalize(),y=v().crossVectors(x,b.axis).normalize(),R=(b.R||b.rad)*(b.part===.5?1.02:1)
  if(kind==='across')r.draw(wedge(),new Matrix4().makeBasis(x.multiplyScalar(R),y.multiplyScalar(R*1.02),b.axis.clone().multiplyScalar(min(.2,.05+.05*h))).setPosition(at0),at0,.3,1,false)
  else{const m=new Matrix4().makeBasis(x.multiplyScalar(R*.16),y.multiplyScalar(R*.5),b.axis.clone().multiplyScalar(b.len*.8)).setPosition(add(b.c,v(0,b.rad*.86,0)));r.draw(keep('crack',m=>m.box(v(),.3,.5,1,0x2a1710,M.wood)),m,b.c,.6,1,false)}
 }
 // The dotted line: here it will part.
 if(p.tool!==1||p.armed===false||f?.type!=='log'||w.timber.held||p.mount||w.p.view===2)return
 const b=f.obj;if(!w.timber.bodies.includes(b)||b.tree)return
 const q=plan(b,f.pos,w.forward),x=v().crossVectors(b.axis,UP).normalize(),y=v().crossVectors(x,b.axis).normalize(),R=b.R||b.rad,s=.011
 if(q.kind==='across'){const c=add(b.c,scale(b.axis,q.u));for(let i=0;i<9;i++){const a=(i/8-.5)*2.7,n=x.clone().multiplyScalar(sin(a)).addScaledVector(y,cos(a)),e=c.clone().addScaledVector(n,R*(b.part?1.2:1.06));if(b.part)e.y=min(e.y,b.c.y+b.rad*.72);const t=x.clone().multiplyScalar(cos(a)).addScaledVector(y,-sin(a));r.draw(dash(),new Matrix4().makeBasis(t.multiplyScalar(R*.2),n.multiplyScalar(s),b.axis.clone().multiplyScalar(s*1.5)).setPosition(e),e,.1,1,false)}}
 else{const n=max(5,round(b.len*5)),top=b.part===.5?b.R*.39:b.part===.25?b.R*.52:R*1.03;for(let i=0;i<n;i++){const e=add(add(b.c,scale(b.axis,((i+.5)/n-.5)*b.len)),scale(y,top));r.draw(dash(),new Matrix4().makeBasis(x.clone().multiplyScalar(s*1.5),y.clone().multiplyScalar(s),b.axis.clone().multiplyScalar(b.len/n*.5)).setPosition(e),e,.1,1,false)}}
}
