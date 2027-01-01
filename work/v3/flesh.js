import {Mesh,MAT as M} from './mesh'
import {v,add,sub,scale,mix,at,mul,sin,cos,PI,TAU,min,max,abs,clamp,lerp,smooth,rng,tint,blend,Matrix4} from './core'
import {restPose,HIP,pair,tube,curve,UPPER,FORE,THIGH,CALF} from './sculpt'
import {fit,eyeSpots} from './artist'
// What lies under the skin: heart, lungs, the organs of the belly, the vessels
// and the muscles, all on the same rest pose as the living body. True life
// builds them up again, one after the other. The spell starts at the heart.
export const HEART=v(.032,HIP+.345,.056)
const wet=0x8e2620,organ=(m,pts,r,c,b=1,sides=9)=>tube(m,curve(pts,pts.length*5),Array.from({length:pts.length*5+1},(_,i)=>{const u=i/(pts.length*5);return typeof r==='function'?r(u):r}),c,{sides,k:M.skin,b})
import {bodyDetails} from './body'
let smith=null
export const adopt=ask=>smith=ask
const kept=new Map(),once=(key,f)=>{let m=kept.get(key);if(!m){m=new Mesh();f(m);kept.set(key,m.pack())}return m}
export const heart=()=>once('heart',m=>{
 const h=HEART;m.bone(1).oval(add(h,v(.004,-.008,.004)),.036,.048,.032,0xa8201c,16,12,M.skin);m.oval(add(h,v(-.018,.024,0)),.021,.022,.021,0x8a1c22,11,8,M.skin);m.oval(add(h,v(.022,.027,-.002)),.019,.02,.019,0x94222a,11,8,M.skin)
 organ(m,[add(h,v(0,.03,-.004)),add(h,v(-.004,.066,0)),add(h,v(.014,.084,-.012)),add(h,v(.024,.06,-.032))],.0115,0xc23a30,1,9);organ(m,[add(h,v(-.016,.036,.004)),add(h,v(-.024,.07,-.002)),add(h,v(-.026,.105,-.01))],.0085,0x41507e,1,8);organ(m,[add(h,v(.008,.03,.012)),add(h,v(.022,.058,.006)),add(h,v(.05,.062,-.016))],.0085,0x5a4a80,1,8)
 // Fat and fine vessels over the front.
 for(const [a,b,c] of [[-.012,.018,.03],[.004,-.018,.034],[.014,-.044,.02]])m.oval(add(h,v(a,b,c)),.0085,.006,.004,0xd8a860,7,5,M.skin);organ(m,[add(h,v(.01,.026,.028)),add(h,v(.006,0,.0365)),add(h,v(.012,-.036,.03))],.0024,0xd04038,1,5)
})
export const lungs=side=>once('lung'+side,m=>{
 const c=v(side*.066,HIP+.35,-.005),rows=14,N=16,ids=[]
 for(let i=0;i<=rows;i++){const u=i/rows,y=lerp(.115,-.115,u),w=Math.sqrt(max(0,1-(2*u-1)**2*.98))*(.62+.42*u);for(let j=0;j<=N;j++){const a=TAU*j/N,inner=sin(a)*side<0?1:0,x=sin(a)*w*(inner?.028:.042),z=cos(a)*w*.056,groove=1-.05*smooth(.9,1,cos((u*1.5+.13*sin(a))*TAU));ids.push(m.bone(1).vertex(v(c.x+x*groove,c.y+y,c.z+z*groove),v(sin(a),.4*(1-2*u),cos(a)).normalize(),tint(blend(0xd98a84,0xb4605e,.5+.5*sin(i*3.1+j*2.3)),.95),M.skin));if(i&&j){const q=ids.length-1,w1=N+1;m.i.push(ids[q-w1-1],ids[q-1],ids[q],ids[q-w1-1],ids[q],ids[q-w1])}}}
 organ(m,[v(0,HIP+.6,.012),v(0,HIP+.47,.0),v(0,HIP+.44,-.004),v(side*.03,HIP+.39,-.008),v(side*.055,HIP+.36,-.006)],u=>.0105-.004*u,0xe0c8b4,1,8)
})
export const belly=()=>once('belly',m=>{
 const y=h=>HIP+h
 // Liver on the right, stomach on the left, spleen and kidneys behind.
 m.bone(1).oval(v(-.045,y(.2),.03),.072,.04,.048,0x6a1c1c,16,10,M.skin);m.oval(v(.015,y(.212),.045),.05,.026,.032,0x722020,12,8,M.skin);m.oval(v(-.035,y(.17),.066),.012,.022,.011,0x5f7a34,9,7,M.skin)
 organ(m,[v(.004,y(.27),.0),v(.03,y(.222),.012),v(.07,y(.205),.026),v(.074,y(.165),.04),v(.03,y(.14),.052),v(-.012,y(.15),.05)],u=>.013+.027*sin(PI*clamp(u*1.05))**.8,0xd48a78,1,12);m.oval(v(.098,y(.2),-.02),.018,.034,.024,0x6a2436,10,7,M.skin)
 for(const s of [-1,1])m.oval(v(s*.058,y(.14),-.045),.02,.036,.017,0x7c2a24,10,8,M.skin)
 // The great bowel frames the small one.
 const both=p=>pair(0,1,smooth(-.02,.16,p.y-HIP)),big=curve([v(-.078,y(-.005),.03),v(-.088,y(.055),.036),v(-.08,y(.112),.044),v(-.03,y(.108),.064),v(.03,y(.108),.064),v(.082,y(.116),.042),v(.088,y(.05),.034),v(.07,y(-.01),.03),v(.02,y(-.03),.02)],64);tube(m,big,big.map((_,i)=>.0165+.003*sin(i*1.9)),i=>tint(0xc9948a,.96+.1*sin(i*90)),{sides:9,k:M.skin,b:both})
 const loops=[];for(let r=0;r<5;r++)for(let i=0;i<=7;i++){const u=r%2?1-i/7:i/7;loops.push(v(lerp(-.058,.058,u)*(1-.05*r),y(.082-.0235*r+.007*sin(i*2.6+r)),.058+.013*sin(i*2.2+r*1.7)-.004*r))}const small=curve(loops,170);tube(m,small,small.map((_,i)=>.0108+.0012*sin(i*1.4)),u=>tint(blend(0xdc9c90,0xc27a72,.5+.5*sin(u*70)),1),{sides:7,k:M.skin,b:both})
})
// Red vessels carry the blood out, blue ones bring it home.
export const vessels=build=>once('vessels'+build,m=>{
 const J=restPose(build).J,r=rng(77),y=h=>HIP+h,red=0xc02a22,blue=0x3c4a86
 const run=(pts,w,c,b,n=26)=>{const p=curve(pts,n);tube(m,p,p.map((_,i)=>lerp(w,w*.42,i/n)),c,{sides:5,k:M.skin,b});return p}
 const trunk=p=>{const h=p.y-HIP;return h>.53?pair(1,2,smooth(.535,.625,h)):pair(0,1,smooth(-.06,.13,h))}
 for(const [c,o] of [[red,.009],[blue,-.009]]){
  run([v(.012,y(.4),-.012),v(o,y(.3),-.026),v(o,y(.15),-.024),v(o,y(.05),-.016)],.0095,c,trunk)
  for(const s of [-1,1]){const q=J[s],A=s<0?3:6,L=s<0?9:12,off=c===red?.007:-.008
   run([v(o,y(.42),0),v(s*.022,y(.5),.018),v(s*.032,y(.6),.03),v(s*.045,y(.7),.03),v(s*.05,y(.78),.03)],.0055,c,p=>p.y-HIP>.56?2:trunk(p))
   const along=(a,b,u,k)=>mix(a,b,u).add(v(off,0,.018+.006*k)),arm=p=>{const t=sub(p,q.S).dot(q.d);return t<-.02?pair(1,s<0?24:25,.5):t<UPPER?A:t<UPPER+FORE?A+1:A+2}
   run([v(s*.02,y(.44),.01),v(s*.1,y(.47),.03),along(q.S,q.E,.12,0),along(q.S,q.E,.55,1),along(q.S,q.E,1,0),along(q.E,q.W,.5,1),along(q.E,q.W,1,0),q.W.clone().addScaledVector(q.d,.1).add(v(off,0,.012))],.0052,c,arm,34)
   const leg=p=>p.y>HIP-.03?0:p.y>q.K.y?L:p.y>q.F.y+.02?L+1:L+2;run([v(o,y(.06),-.012),v(s*.05,y(.0),.02),along(q.H,q.K,.18,1),along(q.H,q.K,.6,1),along(q.H,q.K,1,-1),along(q.K,q.F,.5,0),along(q.K,q.F,1,0),v(q.F.x+off,.05,q.F.z+.1)],.0065,c,leg,40)
   // Twigs that leave the great vessels.
   for(let i=0;i<13;i++){const lower=i>5,a=lower?q.H:q.S,e=lower?q.K:q.E,g=lower?q.F:q.W,u=r(),up=r()<.5,p=along(up?a:e,up?e:g,u,1),w=add(p,v((r()-.5)*.055,-.04-.05*r(),(r()-.62)*.07));run([p,mix(p,w,.5).add(v((r()-.5)*.02,0,.006)),w],.0026,c,lower?up?L:L+1:up?A:A+1,6)}
  }
  for(let i=0;i<16;i++){const h=.08+.36*r(),s=r()<.5?-1:1,a=.4+1.6*r(),p=v(o,y(h),-.02),w=v(s*.1*sin(a),y(h-.03*r()),-.03+.09*(1-cos(a))*.8);run([p,mix(p,w,.5).add(v(s*.025,.01,-.012)),w],.0028,c,trunk,9)}
 }
})
export const eyeballsOf=(s,role)=>smith?bodyDetails.get('eyes:'+role)||smith('eyes',role,0,true):eyeballs(s),musclesOf=(s,role)=>smith?bodyDetails.get('muscles:'+role+1)||smith('muscles',role,1,true):muscles(s,1)
export const eyeballs=s=>once('eyes'+[s.shape||0,s.thin||0,s.female?1:0,s.build,s.bulk??1,s.seed].join(),m=>{for(const e of eyeSpots(fit(s))){m.bone(2).oval(e,.0128,.0128,.0128,0xf0e6dc,14,10,M.metal);m.oval(add(e,v(0,0,.0088)),.0058,.0058,.0048,s.eyes,12,6,M.metal);m.oval(add(e,v(0,0,.0118)),.0026,.0026,.0022,0x0a0808,8,5,M.metal);tube(m,[add(e,v(0,0,-.01)),add(e,v(-e.x*.3,.002,-.04))],[.004,.003],0xc86a5a,{k:M.skin,b:2})}})
// The artist's body without its skin. Each point knows how deep it may sink,
// so the muscles can start as a thin film on the bone and swell.
const deep=z=>z===2?.0045:z===5||z===8?.005:z===4||z===7?.013:z===3||z===6?.022:z===9||z===12?.034:z===10||z===13?.019:z===11||z===14?.007:z===28?.014:.02
export function muscles(s,detail=1){
 return once('flesh'+[s.shape||0,s.female?1:0,s.build,s.bulk??1,s.seed,detail].join(),m=>{
  const f=fit(s),{src,zone,code}=f,{P,N}=f.open,n=src.n,cell=detail?0:.03,cells=new Map(),ids=new Int32Array(n).fill(-1)
  const id=i=>{if(ids[i]>=0)return ids[i];i=src.weld[i];if(ids[i]>=0)return ids[i];const key=cell?[P[i*3],P[i*3+1],P[i*3+2]].map(x=>Math.round(x/cell)).join():i;let q=cells.get(key);if(q==null){const z=zone[i],k=z===2?.0028:z===5||z===8||z===11||z===14?.002:.0045,h=P[i*3+1]-HIP,c=blend(0x9c2620,0x7c1c1c,.5+.5*sin(P[i*3]*70)*sin(P[i*3+1]*52));q=m.vertex(v(P[i*3]-N[i*3]*k,P[i*3+1]-N[i*3+1]*k,P[i*3+2]-N[i*3+2]*k),v(N[i*3],N[i*3+1],N[i*3+2]),c,M.skin,1+deep(z)*(abs(h)<.1&&z<2?.6:1),code[i]);cells.set(key,q)}return ids[i]=q}
  for(let t=0;t<src.i.length;t+=3){const a=id(src.i[t]),b=id(src.i[t+1]),c=id(src.i[t+2]);if(a!==b&&b!==c&&a!==c)m.i.push(a,b,c)}
 })
}
// ---- how True life goes on, u from 0 to 1. Each value is a wave from the heart.
export function stages(u,rot){
 const early=1-smooth(.5,1,rot)*1,o=lerp(0,.06,early)
 return {
  bones:smooth(.0,.2,u),beat:smooth(.07-o,.15-o,u),blood:lerp(-.12,1.2,smooth(.11-o,.38-o,u)),lungs:smooth(.15-o,.29-o,u),belly:smooth(.2-o,.36-o,u),eyes:smooth(.28-o,.36-o,u),
  flesh:lerp(-.12,1.2,smooth(.33-o,.62,u)),skin:lerp(-.12,1.2,smooth(.6,.86,u)),hair:smooth(.8,.93,u),open:1-smooth(.56,.68,u)
 }
}
// Grows a thing out of its own middle, on its bone.
export const swell=(skin,bone,mid,k)=>{const q=skin.slice();q[bone]=mul(skin[bone],new Matrix4().makeTranslation(mid.x,mid.y,mid.z).multiply(new Matrix4().makeScale(k,k,k)).multiply(new Matrix4().makeTranslation(-mid.x,-mid.y,-mid.z)));return q}
export const pulse=t=>{const x=(t*1.15)%1;return 1+.13*Math.exp(-(((x-.12)/.055)**2))+.08*Math.exp(-(((x-.33)/.06)**2))}
// Draws all of it. old draws what is left of the old body.
export function drawMending(r,s,role,skin,c,t,u,rot,{old,naked,cloth,bones}){
 const q=stages(u,rot),flesh=musclesOf(s,role),eyes=eyeballsOf(s,role),show=(m,sk,fog,shadow,tone,arg)=>r.draw(m,sk,c,1.9,fog,shadow,tone,false,arg)
 if(q.skin<1.15){
  bones(q.bones,q.flesh)
  if(q.beat>.01)show(heart(),swell(skin,1,HEART,q.beat*pulse(t)),1,false,1.25+.5*(1-q.beat),[0,5,2,1,0])
  if(q.blood>-.1)show(vessels(s.build),skin,1,false,1.2,[0,5,q.blood,1,0])
  const air=1+.035*sin(t*2.6);if(q.lungs>.01)for(const k of [-1,1])show(lungs(k),swell(skin,1,v(k*.05,HIP+.37,0),q.lungs*air*(1+.05*sin(PI*q.lungs))),1,false,1.12,[0,5,2,1,0])
  if(q.belly>.01)show(belly(),swell(skin,1,v(0,HIP+.12,.02),q.belly),1,false,1.1,[0,5,lerp(.1,1.2,q.belly),1,0])
  if(q.eyes>.01)show(eyes,swell(skin,2,v(0,HIP+.586+.126,.05),lerp(.7,1,q.eyes)),1,false,1.1,[0,5,2,1,0])
  if(rot<1)old(q.flesh)
  if(q.flesh>-.1)show(flesh,skin,1,q.flesh>.5,1.12,[0,4,q.flesh,1,0])
 }
 if(q.skin>-.1)naked(q.skin,q.hair)
 cloth(q.open)
}
