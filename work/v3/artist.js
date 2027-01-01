import data from '../art/people.bin'
import {v,sub,mix,align,at,mul,Matrix4,Z,clamp,lerp,smooth,min,max,abs,floor,hypot,rgb,tint} from './core'
import {MAT as M} from './mesh'
import {shapeOf,widthAt,bellyAt} from './shapes'
import {restPose,pair,HIP,FORE,UPPER,THIGH,CALF} from './sculpt'

// Heads, hands, hair and the bodies under the clothes come from Quaternius'
// Universal Base Characters (CC0). convert-people.mjs prepares the data. Here
// each one is fitted to our skeleton, and turned into a field that clothing
// can be wrapped around.
export const PLACE=v(0,HIP+.586,.029),EYE=.128
const buffer=data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),jsonSize=new DataView(buffer).getUint32(0,true)
const index=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,jsonSize))),start=4+jsonSize+(4-(4+jsonSize)%4)%4
const types={Int16Array,Uint16Array,Int8Array,Uint8Array}
const raw=n=>{const [o,l,t]=index[n];return new types[t](buffer,start+o,l)}
const parts=new Map()
function part(name){
 if(parts.has(name))return parts.get(name)
 const {lo,hi,n}=index[name],q=raw(name+'.p'),p=new Float32Array(n*3),nn=raw(name+'.n'),uv=raw(name+'.u')
 for(let i=0;i<n*3;i++)p[i]=lo[i%3]+q[i]/65535*(hi[i%3]-lo[i%3])
 // Vertices split along texture seams still belong to one surface.
 const weld=new Uint16Array(n),seen=new Map()
 for(let i=0;i<n;i++){const k=Math.round(p[i*3]*4000)+','+Math.round(p[i*3+1]*4000)+','+Math.round(p[i*3+2]*4000);if(!seen.has(k))seen.set(k,i);weld[i]=seen.get(k)}
 const out={n,p,nor:nn,uv,i:raw(name+'.i'),b:index[name+'.b']?raw(name+'.b'):null,weld,sheet:index[name].sheet}
 parts.set(name,out);return out
}
const J=sex=>Object.fromEntries(Object.entries(index[sex+'.joints']).map(([k,a])=>[k,v(...a)]))
const flip=(p,s)=>v(p.x*s,p.y,p.z)
// ---- fitting
// Every person gets a face of their own. Offsets are from the point between the
// eyes, and skin, eyes, brows, hair and beard all go through the same shape.
const bump=(x,y,w,h)=>Math.exp(-(x*x)/(w*w)-(y*y)/(h*h))
// A child's face is not a small adult's: a high round forehead, large eyes set low,
// full cheeks, a short snub nose, a small mouth and hardly any chin.
function childlike(x,y,z){
 const a=abs(x),side=x<0?-1:1,front=smooth(.01,.06,z)
 // Nose: short and small. First, so that the eyes and cheeks round it stay whole.
 const nose=bump(a,y+.034,.017,.026)*smooth(.06,.085,z);z-=nose*.0125;y+=.0075*bump(a,y+.043,.02,.016)*front;x*=1-.2*bump(a,y+.042,.022,.016)*front
 // Mouth: narrow.
 x*=1-.2*bump(a,y+.075,.036,.016)*front
 // Eyes: larger all round.
 const eye=bump(a-.034,y,.027,.023)*front;x+=side*eye*(a-.034)*.3;y+=eye*y*.42
 // Lower face: shorter, the jaw drawn in to a small round chin.
 const low=smooth(-.012,-.12,y);y*=1-.2*low;x*=1-.13*smooth(-.075,-.125,y)*smooth(-.02,.05,z);z-=.009*smooth(-.075,-.12,y)*front
 // Cheeks, forehead and the back of the head: round.
 const cheek=bump(a-.047,y+.04,.027,.026)*front;x+=side*cheek*.0062;z+=cheek*.0045
 const high=smooth(.02,.085,y);y*=1+.09*high;z+=.0085*high*smooth(.0,.05,z)*(1-smooth(.09,.15,y));x*=1+.045*smooth(-.03,.05,y)
 return {x,y,z}
}
function countenance(s){
 let q=(s.seed||7)*7919;const r=()=>(q=(q*16807)%2147483647)/2147483647*2-1
 const g={wide:r()*.035,jaw:((s.jaw||1)-1)*.9+r()*.05-(s.female?.045:0),chin:r()*.09,nose:((s.nose||1)-1)*.05+r()*.003,bridge:r()*.003,nostril:r()*.14,cheek:r()*.0032,lips:r()*.0016+(s.female?.0008:0),mouth:r()*.09,eyes:r()*.05+(s.female?.075:.045),gap:r()*.0013,tilt:r()*.0014,smile:(s.rogue||s.gaunt?.0008:.0036)+.0011*r(),...s.face}
 return p=>{
  let {x,y,z}=p;if(s.young)({x,y,z}=childlike(x,y,z));const a=abs(x),side=x<0?-1:1,front=smooth(.02,.075,z)
  x*=1+g.wide+g.jaw*smooth(-.028,-.1,y)*smooth(-.03,.03,z);y+=g.chin*min(0,y+.066)*smooth(-.03,.03,z)
  if(front){
   const eye=bump(a-.033,y,.021,.017)*front,ex=.033+g.gap
   x+=side*(eye*((a-.033)*g.eyes+g.gap));y+=eye*(y*g.eyes*1.5+g.tilt*(a-.033)/.02)
   const tip=bump(a,y+.04,.017,.02)*front;z+=tip*g.nose*1.6+bump(a,y+.012,.011,.016)*front*g.bridge;x*=1+g.nostril*bump(a,y+.046,.02,.011)*front
   // Hunger: hollow cheeks and temples, the eyes deep in their sockets, the cheekbones sharp.
   if(s.thin){const k=s.thin;z-=k*.014*bump(a-.041,y+.055,.016,.021)*front;x-=side*k*.0145*bump(a-.052,y+.052,.022,.024);x-=side*k*.007*bump(a-.062,y-.03,.02,.024);z-=k*.0042*bump(a-.033,y-.002,.021,.017)*front;z+=k*.0036*bump(a-.047,y+.024,.014,.008)*front}
   z+=g.cheek*bump(a-.045,y+.034,.02,.019)*front;x+=side*g.cheek*.7*bump(a-.052,y+.034,.02,.02)*front
   const lip=bump(a,y+.074,.03,.012)*front;z+=g.lips*lip;x*=1+g.mouth*lip
   y+=g.smile*bump(a-.026,y+.073,.011,.012)*front;z-=.0008*bump(a-.026,y+.073,.01,.01)*front
  }
  return v(x,y,z)
 }
}
const sexOf=s=>s.female&&!s.young?'female':'male'
function maps(s){
 const sex=sexOf(s),j=J(sex),R=restPose(s.build).J,out=[],bulk=s.bulk??1,Q=shapeOf(s),arm=(sex==='female'?.72:.82)*bulk*Q.arm,leg=(sex==='female'?.95:.93)*bulk*Q.leg
 const sx=R[1].S.x/j.upperarm_l.x,sy=(R[1].S.y-HIP)/(j.upperarm_l.y-j.pelvis.y),depth=(s.female?1.02:.96)*bulk
 const waist=lerp(1,bulk,.75)
 out.torso=p=>{const t=(p.y-j.pelvis.y)/(j.upperarm_l.y-j.pelvis.y),w=widthAt(Q,t),z=(p.z+.04)*depth*(s.thin?1-s.thin*.05*(.5+.5*Math.sin((p.y-j.pelvis.y)*205-abs(p.x)*34))*smooth(.4,.5,t)*smooth(.93,.8,t):1);return v(p.x*lerp(waist,sx,smooth(j.spine_01.y,j.upperarm_l.y,p.y))*w,HIP+(p.y-j.pelvis.y)*sy,z*lerp(1,w,.8)+bellyAt(Q,t,z))}
 const eyes=part(sex+'.eyes');let ey=0;for(let i=0;i<eyes.n;i++)ey+=eyes.p[i*3+1]/eyes.n
 const k=s.head||(s.female?1.07:1.06),dz=s.female?.041:.034
 const own=countenance(s);out.head=o=>{const p=own(v(o.x,o.y-ey,o.z));return v(p.x*k,PLACE.y+EYE+p.y*k,p.z*k+dz-.004)};out.eyeY=ey;out.scale=k
 const nape=j.neck_01.y,skull=j.Head.y+.012
 out.neck=p=>{const q=mix(out.torso(p),out.head(p),smooth(nape-.03,skull,p.y));if(s.thin){const k=1-.2*s.thin*smooth(nape-.03,nape+.02,p.y)*smooth(skull+.05,skull-.015,p.y);q.x*=k;q.z=(q.z+.012)*k-.012}if(s.young){const k=1-.24*smooth(nape-.03,nape+.02,p.y)*smooth(skull+.05,skull-.015,p.y);q.x*=k;q.z=(q.z+.012)*k-.012}return q}
 const limb=(a,b,c,d,t)=>{const from=align(a,b,Z,0),to=align(c,d,Z,0),l=a.distanceTo(b),L=c.distanceTo(d);const m=mul(mul(to,new Matrix4().makeScale(t,L/l,t)),from.clone().invert());if(!s.thin)return p=>p.clone().applyMatrix4(m)
  // Flesh goes, bones stay: the joints stand out like knots.
  const back=from.clone().invert(),ax=b.clone().sub(a).multiplyScalar(1/(l*l));return p=>{const u=clamp((p.x-a.x)*ax.x+(p.y-a.y)*ax.y+(p.z-a.z)*ax.z),k=t*lerp(1,1.5-.58*Math.sin(Math.PI*u),s.thin),q=p.clone().applyMatrix4(back);q.x*=k;q.y*=L/l;q.z*=k;return q.applyMatrix4(to)}}
 for(const side of [-1,1]){
  const r=R[side],q=n=>flip(j[n+'_l'],side),A=side<0?3:6,L=side<0?9:12
  const S=q('upperarm'),E=q('lowerarm'),H=q('hand'),palm=v(H.x+side*.074,H.y,H.z),wrist=r.E.clone().addScaledVector(r.d,FORE-.071)
  out[A]=limb(S,E,r.S,r.E,arm);out[A+1]=limb(E,H,r.E,wrist,arm)
  const from=align(palm,v(palm.x+side,palm.y,palm.z),Z,0),to=align(r.W,r.W.clone().add(r.d),Z,0),hs=s.female?.98:.94
  const hand=mul(mul(to,new Matrix4().makeScale(hs,hs,hs)),from.clone().invert());out[A+2]=p=>p.clone().applyMatrix4(hand)
  out[L]=limb(q('thigh'),q('calf'),r.H,r.K,leg);out[L+1]=limb(q('calf'),q('foot'),r.K,r.F,leg)
  const f=q('foot');out[L+2]=p=>v(r.F.x+(p.x-f.x)*1.02,r.F.y+(p.y-f.y)*1.1,r.F.z+(p.z-f.z)*1.02+.004)
 }
 return out
}
const fits=new Map()
export function fit(s){
 const id=[s.female?1:0,s.build,s.bulk??1,s.head||0,s.seed,s.shape||0,s.young||0,s.thin||0].join()
 if(fits.has(id))return fits.get(id)
 const sex=sexOf(s),src=part(sex+'.skin'),T=maps(s),n=src.n,P=new Float32Array(n*3),N=new Float32Array(n*3),code=new Uint16Array(n),zone=new Uint8Array(n)
 const jn=J(sex),place=(r,p)=>r===2?T.head(p):r===28?T.neck(p):r===0||r===1||r===29||r===24||r===25?T.torso(p):T[r](p)
 for(let i=0;i<n;i++){
  const p=v(src.p[i*3],src.p[i*3+1],src.p[i*3+2]),q=v(),w=new Map()
  let top=0,best=0
  for(let k=0;k<3;k++){
   const r=src.b[i*6+k*2],a=src.b[i*6+k*2+1]/255;if(r===255||!a)continue
   q.addScaledVector(place(r,p),a);if(a>best){best=a;top=r}
   const put=(b,x)=>w.set(b,(w.get(b)||0)+x)
   if(r===28){const t=smooth(jn.neck_01.y-.01,jn.Head.y,p.y);put(1,a*(1-t));put(2,a*t)}else if(r===29){put(0,a*.5);put(1,a*.5)}else put(r,a)
  }
  P[i*3]=q.x;P[i*3+1]=q.y;P[i*3+2]=q.z;zone[i]=top
  const two=[...w].sort((a,b)=>b[1]-a[1]);let c=two.length>1?pair(two[0][0],two[1][0],two[1][1]/(two[0][1]+two[1][1])):two[0][0]
  if(top===2){
   // Lids close on their own bone, and the chin follows the jaw.
   const x=abs(q.x)-.034*T.scale,y=q.y-PLACE.y-EYE,z=q.z-PLACE.z,lid=z>.045?1-smooth(.62,1.25,hypot(x/.0215,y/.0135)):0,jaw=smooth(.049,.03,q.y-PLACE.y)*smooth(-.01,.035,z)
   if(lid>.04)c=pair(2,21,lid);else if(jaw>.04)c=pair(2,23,jaw*.9)
  }
  code[i]=c
 }
 // Shoulders slope down from the neck and round off into the arm.
 const joints=restPose(s.build).J
 for(let i=0;i<n;i++)if(zone[i]!==2){const top=joints[1].S.y-.02,over=P[i*3+1]-top;if(over>0)P[i*3+1]-=over*.62*smooth(.075,.2,abs(P[i*3])/s.build)}
 const shaded=(P,N)=>{
  const a=v(),b=v(),c=v()
  for(let t=0;t<src.i.length;t+=3){
   const [x,y,z]=[src.weld[src.i[t]],src.weld[src.i[t+1]],src.weld[src.i[t+2]]]
   a.fromArray(P,x*3);b.fromArray(P,y*3).sub(a);c.fromArray(P,z*3).sub(a);b.cross(c)
   for(const k of [x,y,z]){N[k*3]+=b.x;N[k*3+1]+=b.y;N[k*3+2]+=b.z}
  }
  for(let i=0;i<n;i++){const k=src.weld[i];a.fromArray(N,k*3).normalize();if(k===i)a.toArray(N,i*3)}
  for(let i=0;i<n;i++){const k=src.weld[i];if(k!==i)for(let q=0;q<3;q++)N[i*3+q]=N[k*3+q]}
 }
 shaded(P,N)
 // The same hands with loose fingers, for everyone who holds nothing.
 const easy=raw(sex+'.open.i'),easyAt=raw(sex+'.open.p'),open={P:P.slice(),N:new Float32Array(n*3)}
 easy.forEach((i,k)=>{const top=zone[i];if(top===5||top===8)T[top](v(easyAt[k*3]/18000,easyAt[k*3+1]/18000,easyAt[k*3+2]/18000)).toArray(open.P,i*3)})
 shaded(open.P,open.N)
 const out={sex,src,P,N,open,code,zone,T,field:field(P,N,src)}
 fits.set(id,out);return out
}
// ---- a signed distance grid, softened so that cloth ignores small muscles
const CELL=.017,BAND=2,X0=-.72,Y0=-.05,Z0=-.24,NX=86,NY=114,NZ=32
function field(P,N,src){
 const d=new Float32Array(NX*NY*NZ),w=new Float32Array(NX*NY*NZ),id=(x,y,z)=>(y*NZ+z)*NX+x
 const splat=(px,py,pz,nx,ny,nz)=>{
  const x=(px-X0)/CELL,y=(py-Y0)/CELL,z=(pz-Z0)/CELL,cx=Math.round(x),cy=Math.round(y),cz=Math.round(z)
  for(let b=max(0,cy-BAND);b<=min(NY-1,cy+BAND);b++)for(let c=max(0,cz-BAND);c<=min(NZ-1,cz+BAND);c++)for(let a=max(0,cx-BAND);a<=min(NX-1,cx+BAND);a++){
   const dx=a-x,dy=b-y,dz=c-z,l=.18+dx*dx+dy*dy+dz*dz,k=1/(l*l),q=id(a,b,c)
   d[q]+=k*(dx*nx+dy*ny+dz*nz)*CELL;w[q]+=k
  }
 }
 // Large flat triangles need samples of their own, or the shell has holes.
 for(let i=0;i<src.n;i++)if(src.weld[i]===i)splat(P[i*3],P[i*3+1],P[i*3+2],N[i*3],N[i*3+1],N[i*3+2])
 for(let t=0;t<src.i.length;t+=3){
  const a=src.i[t]*3,b=src.i[t+1]*3,c=src.i[t+2]*3,e=max(hypot(P[a]-P[b],P[a+1]-P[b+1],P[a+2]-P[b+2]),hypot(P[b]-P[c],P[b+1]-P[c+1],P[b+2]-P[c+2]),hypot(P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2]))
  if(e<CELL*1.35)continue
  const n=min(6,Math.ceil(e/CELL))
  for(let x=0;x<=n;x++)for(let y=0;y<=n-x;y++){if(!x&&!y||x===n||y===n)continue;const u=x/n,q=y/n,o=1-u-q,at=(A,k)=>A[a+k]*o+A[b+k]*u+A[c+k]*q;splat(at(P,0),at(P,1),at(P,2),at(N,0),at(N,1),at(N,2))}
 }
 // Everything the outside air can reach is outside. The rest is flesh.
 const out=new Uint8Array(d.length),stack=[0]
 for(let q=0;q<d.length;q++)if(w[q])d[q]/=w[q]
 out[0]=1
 while(stack.length){const q=stack.pop(),x=q%NX,z=((q/NX)|0)%NZ,y=(q/(NX*NZ))|0
  for(const [a,b,c] of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){const X=x+a,Y=y+b,C=z+c;if(X<0||Y<0||C<0||X>=NX||Y>=NY||C>=NZ)continue;const k=id(X,Y,C);if(out[k]||w[k]&&d[k]<=0)continue;out[k]=1;stack.push(k)}}
 for(let q=0;q<d.length;q++)if(!w[q])d[q]=out[q]?.045:-.045
 return (x,y,z)=>{
  const a=clamp((x-X0)/CELL,0,NX-1.001),b=clamp((y-Y0)/CELL,0,NY-1.001),c=clamp((z-Z0)/CELL,0,NZ-1.001),i=a|0,j=b|0,k=c|0,u=a-i,t=b-j,s=c-k,q=id(i,j,k)
  const L=(o)=>d[o]+(d[o+1]-d[o])*u,y0=L(q)+(L(q+NX)-L(q))*s,y1=L(q+NX*NZ)+(L(q+NX*NZ+NX)-L(q+NX*NZ))*s
  return y0+(y1-y0)*t
 }
}
// ---- painted surfaces. Colour carries atlas position and a packed tone.
export const pack=c=>{const q=x=>Math.round(clamp(x*.5)*255);return q(c[0])*256+q(c[1])}
const area={male:[0,0,.5,2/3],female:[.5,0,.5,2/3],hair1:[0,2/3,.25,1/3],hair2:[.25,2/3,.25,1/3],eyes:[.5,2/3,.25,1/3]}
const skinBase=[.72,.5,.325],hairBase=[.63,.65,.65]
// Keep the painter's own warmth: mostly follow brightness, partly the hue.
const toned=(c,base,hue,k=1)=>{const q=rgb(c),l=q[0]*.35+q[1]*.45+q[2]*.2,b=base[0]*.35+base[1]*.45+base[2]*.2;return q.map((x,i)=>lerp(l/b,x/base[i],hue)*k)}
export const skinTone=s=>toned(s.skin,skinBase,.34)
export const hairTone=(c,k=1)=>toned(c,hairBase,.74,k)
// Write selected triangles, optionally merging vertices into coarse cells.
export function surface(m,{P,N,uv,idx,n},sheet,tone,code,keep,cell=0,k=M.paint,shade=null,made=null){
 const [ax,ay,aw,ah]=area[sheet],ids=new Int32Array(n).fill(-1),cells=new Map(),color=pack(tone),plain=k!==M.paint
 const at=i=>{
  if(ids[i]>=0)return ids[i]
  let key
  if(cell){key=[P[i*3],P[i*3+1],P[i*3+2]].map(x=>Math.round(x/cell)).join()+'|'+Math.round(uv[i*2]/65535*9)+','+Math.round(uv[i*2+1]/65535*9);const q=cells.get(key);if(q!=null)return ids[i]=q}
  const u=uv[i*2]/65535,w=uv[i*2+1]/65535
  const id=m.vertex(v(P[i*3],P[i*3+1],P[i*3+2]),v(N[i*3],N[i*3+1],N[i*3+2]),plain?shade(i):[ax+u*aw,ay+w*ah,color],k,plain?1:min(1.99,tone[2]),typeof code==='function'?code(i):code[i])
  made?.(id,i);if(cell)cells.set(key,id);return ids[i]=id
 }
 for(let t=0;t<idx.length;t+=3){
  const a=idx[t],b=idx[t+1],c=idx[t+2];if(!keep(a)||!keep(b)||!keep(c))continue
  const x=at(a),y=at(b),z=at(c);if(x!==y&&y!==z&&x!==z)m.i.push(x,y,z)
 }
}
export function skinPart(m,s,f,keep,cell,glove=null){
 const g={P:f.open.P,N:f.open.N,uv:f.src.uv,idx:f.src.i,n:f.src.n}
 const made=(id,i)=>{const z=f.zone[i];if(z===5||z===8)(m.hands||=[]).push(id,i,z===5?1:2)}
 if(glove)surface(m,g,f.sex,[1,1,1],f.code,keep,cell,M.wood,()=>glove,made)
 else surface(m,g,f.sex,skinTone(s),f.code,keep,cell,M.paint,null,made)
}
function placed(src,map,shift=null){
 const P=new Float32Array(src.n*3),N=new Float32Array(src.n*3)
 for(let i=0;i<src.n;i++){const p=map(v(src.p[i*3],src.p[i*3+1],src.p[i*3+2]));shift?.(p,i);p.toArray(P,i*3);v(src.nor[i*3],src.nor[i*3+1],src.nor[i*3+2]).normalize().toArray(N,i*3)}
 return {P,N,uv:src.uv,idx:src.i,n:src.n}
}
// The middle of each eye.
export function eyeSpots(f){const g=placed(part(f.sex+'.eyes'),f.T.head),o=[v(),v()],n=[0,0];for(let i=0;i<g.n;i++){const k=g.P[i*3]<0?0:1;o[k].add(v(g.P[i*3],g.P[i*3+1],g.P[i*3+2]));n[k]++}return o.map((p,k)=>p.multiplyScalar(1/n[k]).add(v(0,0,-.003)))}
export function eyesAndBrows(m,s,f,detail){
 const e=part(f.sex+'.eyes'),b=part(f.sex+'.brows'),g=placed(e,f.T.head)
 const E=rgb(s.eyes),l=max(...E);surface(m,g,'eyes',E.map(x=>min(1.95,x/l*(s.gaunt?1.9:.62+.75*l))),()=>2,()=>true,detail>1?0:.006)
 // Brows are lifted a little at the inner end, so a resting face looks calm.
 let mid=0;for(let i=0;i<b.n;i++)mid+=b.p[i*3+1]/b.n
 const thin=s.young?.46:s.female?.62:.72,calm=s.rogue||s.gaunt?0:1,h=placed(b,p=>{const a=abs(p.x),lift=calm*(.0009*smooth(.05,.012,a)+.0007*bump(a-.036,0,.012,1)+(s.young?.0036+.0012*smooth(.03,.012,a)-.0016*smooth(.04,.055,a):s.female?.0021:.0008));return f.T.head(v(p.x*(1+.02*calm),mid+(p.y-mid)*thin+lift,p.z+.0006))});surface(m,h,s.female?'hair2':'hair1',hairTone(s.hair,s.age?.95:s.young?.98:.72),i=>h.P[i*3]<0?26:27,()=>true,detail>1?0:.009)
}
// Hair keeps the artist's locks. The head it was made for decides its height.
export function hairPart(m,s,f,name,detail,o={}){
 const src=part(name),made=['long','buns','buzzF'].includes(name)?'female':'male',eye=made==='female'?1.6562:1.6986
 const g=placed(src,p=>f.T.head(v(p.x*(o.wide||1),f.T.eyeY+(p.y-eye),p.z)),p=>{
  const y=p.y-PLACE.y
  if(o.drop&&y<o.from){const k=o.from-y;p.y-=k*o.drop;p.x*=1-(o.narrow||0)*smooth(0,.05,k);p.z+=(o.push||0)*k}
  if(o.grow){const c=v(0,PLACE.y+.13,PLACE.z-.01),d=sub(p,c).normalize();p.addScaledVector(d,o.grow)}
 })
 surface(m,g,'hair'+src.sheet,hairTone(o.color??s.hair,o.shade||1),i=>{const y=g.P[i*3+1]-PLACE.y;return o.beard?pair(2,23,.75):y<.03?pair(2,1,smooth(.03,-.06,y)):2},()=>true,detail>1?0:detail?.0125:.045)
 return g.P
}
// Loose locks take the same paint as the sculpted hair.
export function hairPaint(s,k=1){const t=hairTone(s.hair,k);return {c:[.1,.86,pack(t)],ao:min(1.99,t[2]),k:M.paint}}

// The bare data of the first-person hand: positions round the wrist, normals,
// finger weights and joints.
export const handData=()=>({...part('hand'),joints:index['hand.joints'].map(a=>v(...a))})
// Close the right (1) or left (2) hand of a finished body around something.
export function closeHands(m,s,which){
 const f=fit(s)
 for(let k=0;k<m.hands.length;k+=3){
  if(!(m.hands[k+2]&which))continue
  const o=m.hands[k]*12,i=m.hands[k+1]*3
  for(let c=0;c<3;c++){m.v[o+c]=f.P[i+c];m.v[o+3+c]=f.N[i+c]}
 }
}
