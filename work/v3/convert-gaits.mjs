// Turns recordings of real people into cycles for our own skeleton: art/gaits.bin. Run:
//   node convert-gaits.mjs ../../assets-source
// Forward: Carnegie Mellon University motion capture library (mocap.cs.cmu.edu, free for any use), BVH by
// Bruce Hahne. Backward, to the side and standing: 100STYLE by Ian Mason, CC BY 4.0, style "Neutral".
// From every recording the straight, steady strides are taken, laid over each other footfall on footfall
// and averaged. What is left is how this person moves, without the wobble of a single step, and it closes
// on itself without a seam. All cycles begin when the right foot comes down.
import fs from 'node:fs'
import path from 'node:path'
import {Matrix4,Vector3,Quaternion} from 'three'
const dir=process.argv[2],V=(x=0,y=0,z=0)=>new Vector3(x,y,z),SCALE=12000,THIGH=.432,N0=0,CALF=.424,ANKLE=.11,N=48,D2=Math.PI/180
function load(file){
 const T=fs.readFileSync(path.join(dir,file),'utf8'),cut=T.indexOf('MOTION'),J=[],stack=[];let end=false,n=0
 for(const l of T.slice(0,cut).split('\n')){const q=l.trim().split(/\s+/);if(q[0]==='ROOT'||q[0]==='JOINT'){J.push({name:q[1],parent:stack.at(-1)??-1,ch:[]});stack.push(J.length-1)}else if(q[0]==='End'){end=true;stack.push(-9)}else if(q[0]==='OFFSET'){if(!end)J[stack.at(-1)].o=V(+q[1],+q[2],+q[3])}else if(q[0]==='CHANNELS'){const c=J[stack.at(-1)];c.at=n;c.ch=q.slice(2);n+=+q[1]}else if(q[0]==='}'){if(stack.pop()===-9)end=false}}
 const L=T.slice(cut).split('\n'),dt=+L[2].split(':')[1],F=L.slice(3).filter(l=>l.trim()).map(l=>Float64Array.from(l.trim().split(/\s+/),Number))
 return {J,dt,F}
}
const CMU={Hips:'Hips',Neck:'Neck1',Head:'Head',Chest4:'Spine1'};for(const s of ['Right','Left'])Object.assign(CMU,{[s+'Hip']:s+'UpLeg',[s+'Knee']:s+'Leg',[s+'Ankle']:s+'Foot',[s+'Shoulder']:s+'Arm',[s+'Elbow']:s+'ForeArm',[s+'Wrist']:s+'Hand'})
const AX={X:V(1,0,0),Y:V(0,1,0),Z:V(0,0,1)},qt=new Quaternion()
function body({J},f){
 const P=[],Q=[],I={};J.forEach((j,i)=>{const p=j.o.clone(),q=new Quaternion();j.ch.forEach((c,k)=>{const x=f[j.at+k];if(c.endsWith('position'))p[c[0].toLowerCase()]=x;else q.multiply(qt.setFromAxisAngle(AX[c[0]],x*D2))});if(j.parent>=0){p.applyQuaternion(Q[j.parent]).add(P[j.parent]);q.premultiply(Q[j.parent])}P[i]=p;Q[i]=q;I[j.name]=i});if(I.RightUpLeg!=null)for(const k in CMU)I[k]=I[CMU[k]];return {P,Q,I}
}
// One frame as a row, seen from a body that stands at c and looks along yaw.
function row(b,rest,c,yaw,leg,low){
 const {P,Q,I}=b,inv=new Quaternion().setFromAxisAngle(AX.Y,-yaw),p=n=>P[I[n]].clone().sub(c).applyQuaternion(inv),q=n=>inv.clone().multiply(Q[I[n]]),fit=a=>V(a.x*leg,ANKLE+(a.y-low)*leg,a.z*leg)
 const hip=fit(p('RightHip').add(p('LeftHip')).multiplyScalar(.5)),out=[...hip.toArray(),...q('Hips').toArray()]
 const chest=q(I.Chest4!=null?'Chest4':'Chest3'),r=n=>rest.P[rest.I[n]],up0=r('Neck').clone().sub(r('Hips')).normalize(),up=p('Neck').sub(p('Hips')).normalize();chest.premultiply(new Quaternion().setFromUnitVectors(up0.applyQuaternion(chest),up));out.push(...chest.toArray(),...q('Head').toArray())
 for(const [s,n] of [[-1,'Right'],[1,'Left']]){const S=p(n+'Shoulder'),E=p(n+'Elbow'),H=p(n+'Wrist'),h=q(n+'Wrist');out.push(...E.clone().sub(S).normalize().toArray(),...H.clone().sub(E).normalize().toArray(),...V(s,0,0).applyQuaternion(h).toArray(),...V(0,-1,.5).applyQuaternion(h).toArray())}
 for(const n of ['Right','Left']){const A=fit(p(n+'Ankle')),mid=p(n+'Hip').add(p(n+'Ankle')).multiplyScalar(.5);out.push(...A.toArray(),...q(n+'Ankle').toArray(),...p(n+'Knee').sub(mid).normalize().toArray())}
 return out
}
const quats=[3,7,11,42,52],dirs=[15,18,21,24,27,30,33,36,46,56]
const unit=r=>{for(const q of quats){const l=Math.hypot(r[q],r[q+1],r[q+2],r[q+3])||1;for(let k=q;k<q+4;k++)r[k]/=l}for(const q of dirs){const l=Math.hypot(r[q],r[q+1],r[q+2])||1;for(let k=q;k<q+3;k++)r[k]/=l}return r}
const ang=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),S1='100style/bvh/Neutral_',C='cmu/bvh/',want={walkF:[[C+'35_01.bvh',C+'35_02.bvh',C+'35_05.bvh'],0,[.9,2]],briskF:[[C+'08_01.bvh',C+'08_06.bvh'],0,[1,2.2]],
 jogF:[[C+'35_17.bvh',C+'35_18.bvh',C+'35_20.bvh',C+'35_22.bvh',C+'35_24.bvh',C+'35_26.bvh'],0,[2,5]],runS:[[C+'102_05.bvh',C+'102_10.bvh'],0,[4,8]],
 tumble:[[C+'127_24.bvh'],'once',[.42,1.98]],
 gaitB:[[S1+'BW.bvh'],Math.PI,[.4,1.6]],gaitL:[[S1+'SW.bvh'],Math.PI/2,[.35,1.6]],gaitR:[[S1+'SW.bvh'],-Math.PI/2,[.35,1.6]],runL:[[S1+'SR.bvh'],Math.PI/2,[.7,4]],runR:[[S1+'SR.bvh'],-Math.PI/2,[.7,4]],stand:[[S1+'ID.bvh'],null]}
const cache={},index={},chunks=[];let offset=0
const only=process.argv[3]?.split(',')
// Everything that is known of one recording: joints of every frame, the way it looks, footfalls.
function study(file){
 const m=cache[file]??=load(file);if(m.B)return m
 const cmu=m.J.some(j=>j.name==='RightUpLeg'),rest=m.rest=body(m,cmu?m.F[0]:m.F[0].map(()=>0)),r=n=>rest.P[rest.I[n]],leg=m.leg=(THIGH+CALF)/(r('RightHip').distanceTo(r('RightKnee'))+r('RightKnee').distanceTo(r('RightAnkle')));m.back=cmu?rest.Q.map(q=>q.clone().invert()):null
 if(cmu)m.F=m.F.slice(1);
 // Eight-tenths of a hundredth of a second are plenty.
 const B=m.B=m.F.map(f=>{const b=body(m,f);if(m.back)b.Q=b.Q.map((q,i)=>q.multiply(m.back[i]));return b}),n=B.length,fps=m.fps=1/m.dt,lows=B.flatMap(b=>[b.P[b.I.RightAnkle].y,b.P[b.I.LeftAnkle].y]).sort((a,b)=>a-b),low=m.low=lows[Math.floor(lows.length*.02)]
 const look=B.map(b=>{const c=b.P[b.I.LeftHip].clone().sub(b.P[b.I.RightHip]).add(b.P[b.I.LeftShoulder].clone().sub(b.P[b.I.RightShoulder]));return [-c.z,c.x]}),W=Math.round(fps*.3);m.yaw=look.map((_,i)=>{let s=0,c=0;for(let k=Math.max(0,i-W);k<=Math.min(n-1,i+W);k++){s+=look[k][0];c+=look[k][1]}return Math.atan2(s,c)})
 const H=m.H=B.map(b=>b.P[b.I.Hips]),g=Math.round(fps*.05)
 // Footfalls: the moment an ankle stops coming down and stands.
 const falls=foot=>{const a=B.map(b=>b.P[b.I[foot]]),far=(l,i,k)=>l[Math.min(n-1,i+k)].distanceTo(l[Math.max(0,i-k)])/(Math.min(n-1,i+k)-Math.max(0,i-k))*fps*leg,k0=Math.max(1,Math.round(fps*.017)),down=a.map((p,i)=>far(a,i,k0)<Math.max(.35,far(H,i,g)*.45)&&(p.y-low)*leg<.09),o=[];for(let i=1;i<n;i++)if(down[i]&&!down[i-1]&&(!o.length||i-o.at(-1)>fps*.28))o.push(i);return o};m.R=falls('RightAnkle');m.L=falls('LeftAnkle');return m
}
for(const [name,[files,way,pace]] of Object.entries(want)){
 if(only&&!only.includes(name))continue;const have=files.filter(f=>fs.existsSync(path.join(dir,f)));if(!have.length){console.log(name,'no file');continue}
 if(way==='once'){
  // One deed from beginning to end. The body stays over its place; how far it goes is kept beside it.
  const {B,rest,leg,low,H,fps}=study(have[0]),a=Math.round(pace[0]*fps),b=Math.min(B.length-1,Math.round(pace[1]*fps)),S=44,d=H[b].clone().sub(H[a]),y0=Math.atan2(d.x,d.z),out=[],far=[],W=Math.round(fps*.06),dirn=V(Math.sin(y0),0,Math.cos(y0));let last=null
  for(let k=0;k<S;k++){const x=a+(b-a)*k/(S-1),i=Math.round(x),c=V();let m=0;for(let j=Math.max(0,i-W);j<=Math.min(B.length-1,i+W);j++){c.add(H[j]);m++}c.multiplyScalar(1/m);far.push(+(c.clone().sub(H[a]).dot(dirn)*leg).toFixed(3));c.y=0;const q=row(B[i],rest,c,y0,leg,low);if(last)for(const e of quats)if(q[e]*last[e]+q[e+1]*last[e+1]+q[e+2]*last[e+2]+q[e+3]*last[e+3]<0)for(let j=e;j<e+4;j++)q[j]*=-1;last=q;out.push(...q)}
  const f0=far[0];index[name]={at:offset,n:S,t:+((b-a)/fps).toFixed(3),loop:0,path:far.map(x=>+(x-f0).toFixed(3))};const q=Int16Array.from(out,x=>Math.round(Math.max(-2.7,Math.min(2.7,x))*SCALE));chunks.push(Buffer.from(q.buffer));offset+=q.length;console.log(name,'once',((b-a)/fps).toFixed(2)+'s, goes',far.at(-1),'m, hip',Array.from({length:12},(_,i)=>out[Math.round(i/11*(S-1))*59+1].toFixed(2)).join(' '));continue
 }
 if(way===null){
  const {B,rest,leg,low,yaw,H,fps}=study(have[0]),n=B.length
  // Standing: the calmest eight seconds, closed by fading the end into the beginning.
  const L=Math.round(8*fps),fade=Math.round(1.2*fps);let best=0,least=1e9;for(let i=60;i+L+fade<n;i+=15){let s=0;for(let k=i;k<i+L+fade;k+=10)s+=H[k].distanceTo(H[i])+3*Math.abs(ang(yaw[i],yaw[k]));if(s<least){least=s;best=i}}
  const S=96,out=[],c=V(),y0=yaw[best];for(let k=0;k<L;k+=20)c.add(H[best+k]);c.multiplyScalar(1/Math.ceil(L/20));c.y=0;const get=i=>row(B[i],rest,c,y0,leg,low);for(let k=0;k<S;k++){const i=k/S*L,a=get(best+Math.round(i));if(i<fade){const b=get(best+L+Math.round(i)),u=i/fade,w=1-u*u*(3-2*u);for(const q of quats)if(a[q]*b[q]+a[q+1]*b[q+1]+a[q+2]*b[q+2]+a[q+3]*b[q+3]<0)for(let j=q;j<q+4;j++)b[j]*=-1;for(let j=0;j<59;j++)a[j]+=(b[j]-a[j])*w}out.push(...unit(a))}
  index[name]={at:offset,n:S,t:+(L/fps).toFixed(3),loop:1};const q=Int16Array.from(out,x=>Math.round(Math.max(-2.7,Math.min(2.7,x))*SCALE));chunks.push(Buffer.from(q.buffer));offset+=q.length;console.log(name,'from',best,'hip',out[1].toFixed(3));continue
 }
 const cyc=[]
 for(const file of have){const M=study(file),{R,L,H,yaw,fps,leg}=M
  // Where a recording is so short that only the left foot falls twice, the cycle is begun half a turn later.
  const byLeft=R.length<2&&L.length>1,[A,Z]=byLeft?[L,R]:[R,L];for(let k=0;k+1<A.length;k++){const a=A[k],b=A[k+1],T=(b-a)/fps;if(T<.4||T>1.9)continue;const l=Z.filter(i=>i>a&&i<b);if(l.length!==1)continue;const d=H[b].clone().sub(H[a]);d.y=0;const far=d.length()*leg,S=far/T,dirn=ang(yaw[a],Math.atan2(d.x,d.z)),turn=Math.abs(ang(yaw[a],yaw[b]));if(S<pace[0]||S>pace[1]||Math.abs(ang(way,dirn))>.45||turn>(way?.5:.2))continue;cyc.push({M,a,b,l:l[0],far,S,T,off:ang(way,dirn),turn,byLeft})}}
 if(!cyc.length){console.log(name,'found nothing',have.map(f=>study(f).R.length+'/'+study(f).L.length).join(' '));continue}
 const med=k=>cyc.map(c=>c[k]).sort((a,b)=>a-b)[cyc.length>>1],mS=med('S'),mT=med('T');cyc.forEach(c=>c.bad=Math.abs(c.S/mS-1)*2+Math.abs(c.T/mT-1)*2+c.turn*1.5+Math.abs(c.off));cyc.sort((a,b)=>a.bad-b.bad);const use=cyc.slice(0,Math.min(9,Math.max(3,Math.ceil(cyc.length*.5)))),half=use.reduce((s,c)=>s+(c.byLeft?(c.b-c.l):(c.l-c.a))/(c.b-c.a),0)/use.length
 const sum=Array.from({length:N},()=>new Float64Array(59))
 for(const c of use){const {B,H,yaw,rest,leg,low}=c.M,n=B.length,y0=Math.atan2(...[0,1].map(j=>[Math.sin,Math.cos][j]).map(f=>{let s=0;for(let i=c.a;i<c.b;i++)s+=f(yaw[i]);return s}))
  // The body stays in place, the ground runs back under it at an even pace.
  const p0=H[c.a],p1=H[c.b],drift=V();let m=0;for(let i=c.a;i<c.b;i++){const u=(i-c.a)/(c.b-c.a);drift.add(H[i].clone().sub(p0.clone().lerp(p1,u)));m++}drift.multiplyScalar(1/m);drift.y=0
  for(let k=0;k<N;k++){const u=(k/N+(c.byLeft?half:0))%1,x=u<half?c.a+(c.l-c.a)*u/half:c.l+(c.b-c.l)*(u-half)/(1-half),i=Math.floor(x),f=x-i,g=j=>{const o=p0.clone().lerp(p1,(j-c.a)/(c.b-c.a)).add(drift);o.y=0;return row(B[Math.min(n-1,Math.max(0,j))],rest,o,y0+ang(yaw[c.a],yaw[c.b])*((j-c.a)/(c.b-c.a)-.5),leg,low)},A=g(i),Z=g(i+1)
   for(const [t,w] of [[A,1-f],[Z,f]]){for(const q of quats){const s=sum[k],d=s[q]*t[q]+s[q+1]*t[q+1]+s[q+2]*t[q+2]+s[q+3]*t[q+3];if(d<0)for(let j=q;j<q+4;j++)t[j]*=-1}for(let j=0;j<59;j++)sum[k][j]+=t[j]*w}}
 }
 for(const s of sum){for(let j=0;j<59;j++)s[j]/=use.length;unit(s)}
 // Nobody walks quite evenly. Ahead and back, each half of the cycle is averaged with the other in the mirror.
 if(way===0||way===Math.PI){const flip=r=>{const m=Float64Array.from(r);m[0]=-m[0];for(const q of quats){m[q+1]=-m[q+1];m[q+2]=-m[q+2]}for(const d of dirs)m[d]=-m[d];m[39]=-m[39];m[49]=-m[49];for(const [i,j,n] of [[15,27,12],[39,49,10]])for(let k=0;k<n;k++){const t=m[i+k];m[i+k]=m[j+k];m[j+k]=t}return m},M=sum.map(flip);for(let k=0;k<N;k++){const s=Float64Array.from(sum[k]),o=M[(k+N/2)%N];for(const q of quats)if(s[q]*o[q]+s[q+1]*o[q+1]+s[q+2]*o[q+2]+s[q+3]*o[q+3]<0)for(let j=q;j<q+4;j++)o[j]*=-1;for(let j=0;j<59;j++)s[j]=(s[j]+o[j])/2;M[k].fin=unit(s)}for(let k=0;k<N;k++)sum[k]=M[k].fin}
 // What is left of the seam is spread evenly over the whole cycle by a light smoothing round the ring.
 const out=[];for(let k=0;k<N;k++){const o=new Float64Array(59);for(const [d,w] of [[-1,.22],[0,.56],[1,.22]]){const s=sum[(k+d+N)%N];for(const q of quats){const e=o[q]*s[q]+o[q+1]*s[q+1]+o[q+2]*s[q+2]+o[q+3]*s[q+3];if(e<0)for(let j=q;j<q+4;j++)o[j]-=s[j]*w;else for(let j=q;j<q+4;j++)o[j]+=s[j]*w}for(let j=0;j<59;j++)if(!quats.some(q=>j>=q&&j<q+4))o[j]+=s[j]*w}out.push(...unit(o))}
 const far=use.reduce((s,c)=>s+c.far,0)/use.length,T=use.reduce((s,c)=>s+c.T,0)/use.length
 index[name]={at:offset,n:N,t:+T.toFixed(4),loop:1,front:0,far:+far.toFixed(3),half:+half.toFixed(3),way:+way.toFixed(3)}
 const q=Int16Array.from(out,x=>Math.round(Math.max(-2.7,Math.min(2.7,x))*SCALE));chunks.push(Buffer.from(q.buffer));offset+=q.length
 const col=k=>Array.from({length:N},(_,i)=>out[i*59+k]),span=k=>[Math.min(...col(k)),Math.max(...col(k))].map(x=>x.toFixed(2)).join('..');console.log(name.padEnd(6),cyc.length,'strides,',use.length,'used · cycle',far.toFixed(2),'m in',T.toFixed(2),'s =',(far/T).toFixed(2),'m/s · left foot at',half.toFixed(2),'· hip y',span(1),'· right ankle x',span(39),'y',span(40),'z',span(41),'· left x',span(49))
}
const head=Buffer.from(JSON.stringify({row:59,scale:SCALE,clips:index})),size=Buffer.alloc(4),pad=Buffer.alloc((4-(4+head.length)%4)%4);size.writeUInt32LE(head.length);fs.writeFileSync('../art/gaits.bin',Buffer.concat([size,head,pad,...chunks]));console.log('gaits.bin',fs.statSync('../art/gaits.bin').size)
