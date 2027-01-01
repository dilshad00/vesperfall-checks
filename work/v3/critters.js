import {v,at,add,sub,scale,mix,mul,xf,align,rng,tint,blend,rgb,clamp,lerp,smooth,min,max,abs,hypot,sqrt,sin,cos,floor,PI,TAU,UP,Z,Matrix4} from './core'
import {Mesh,MAT as M} from './mesh'
import {melt,bar,pair} from './sculpt'
import {clipped,fitted,hasBody,herdMesh,herdPose,herdLimp,rigOf,sizeOf} from './herd'
// A small sculptor for animals. A species is a list of soft limbs melted into
// one skin, then given legs, ears, horns and paint. Bones: 0 hips, 1 chest,
// 2 neck, 3 head, 4 jaw, 5 tail, then three each for the legs from 6: front
// left, front right, hind left, hind right. The nose points along +z.
const S=(o)=>({leg:.5,thin:.034,neck:.32,up:.9,head:.2,wide:.09,ear:.12,tail:.18,walk:1.1,run:6,hp:30,...o})
export const species={
 deer:S({name:'Doe',h:.95,l:.92,rx:.17,ry:.225,neck:.42,up:1.05,head:.25,wide:.075,ear:.17,coat:0x9a6a40,belly:0xd8c3a0,legc:0x7d5636,run:9.2,hp:42,meat:3,shy:15,call:'snort',spots:1}),
 stag:S({name:'Stag',h:1.18,l:1.08,rx:.205,ry:.27,neck:.46,up:1,head:.29,wide:.09,ear:.17,coat:0x7c5034,belly:0xb99f7c,legc:0x5a3c28,mane:0x5c3c2a,horn:'stag',run:9.4,hp:70,meat:4,shy:16,call:'snort'}),
 fawn:S({name:'Fawn',h:.58,l:.5,rx:.1,ry:.125,neck:.24,up:1.05,head:.17,wide:.055,ear:.13,coat:0xa87448,belly:0xe2cfae,legc:0x8a6040,run:7,hp:16,meat:1,shy:15,spots:2}),
 rabbit:S({name:'Rabbit',h:.17,l:.17,rx:.066,ry:.078,neck:.05,up:.7,head:.085,wide:.036,ear:.13,earw:.026,tail:.035,puff:1,coat:0x8d7a62,belly:0xe3dccd,legc:0x84725c,thin:.017,run:6.8,walk:.9,hp:8,meat:1,shy:8,hop:1}),
 hare:S({name:'Hare',h:.24,l:.24,rx:.075,ry:.09,neck:.07,up:.8,head:.1,wide:.038,ear:.18,earw:.026,tail:.04,puff:1,coat:0xa08058,belly:0xe8dfca,legc:0x937552,thin:.018,run:9.5,hp:9,meat:1,shy:12,hop:1}),
 fox:S({name:'Fox',h:.38,l:.42,rx:.088,ry:.105,neck:.13,up:.6,head:.18,wide:.06,ear:.1,tail:.38,bushy:.075,coat:0xc0622a,belly:0xf0e4d0,legc:0x3a2a26,tip:0xf4ece0,run:7.4,hp:22,meat:1,shy:11,hunts:1,bite:5}),
 wolf:S({name:'Wolf',h:.74,l:.74,rx:.145,ry:.18,neck:.24,up:.55,head:.28,wide:.09,ear:.12,tail:.4,bushy:.07,coat:0x6f6a66,belly:0xb9ae9e,legc:0x84796c,mane:0x4a4644,run:7.6,hp:58,meat:2,shy:0,hunts:2,bite:11,fierce:13,eye:0xe8b84a,call:'howl',thin:.044}),
 bear:S({name:'Bear',h:1.12,l:1.12,rx:.34,ry:.38,neck:.24,up:.35,head:.36,wide:.155,ear:.09,earw:.05,tail:.06,coat:0x4e3626,belly:0x5e4430,legc:0x3e2a1f,muzzle:0x8a6a4c,thin:.098,leg:.46,run:6.8,walk:.95,hp:170,meat:6,shy:0,bite:24,fierce:8,call:'growl',plant:1}),
 boar:S({name:'Boar',h:.78,l:.82,rx:.21,ry:.26,neck:.16,up:.1,head:.36,wide:.105,ear:.1,tail:.16,coat:0x4a3a30,belly:0x5f4c3e,legc:0x33281f,mane:0x2e241f,snout:1,horn:'tusk',thin:.042,leg:.42,run:6.9,hp:85,meat:4,shy:0,bite:15,fierce:4.6,call:'growl'}),
 pig:S({name:'Pig',h:.7,l:.86,rx:.24,ry:.26,neck:.14,up:.12,head:.31,wide:.12,ear:.13,tail:.12,coat:0xe0a794,belly:0xecbfae,legc:0xcf9684,snout:1,thin:.05,leg:.38,run:4.4,walk:.7,hp:60,meat:4,tame:1,call:'growl'}),
 sheep:S({name:'Sheep',h:.74,l:.76,rx:.25,ry:.27,neck:.18,up:.7,head:.23,wide:.075,ear:.1,tail:.1,coat:0xe9e1d0,belly:0xddd3bf,legc:0x3a3230,face:0x4a403c,wool:1,thin:.034,leg:.44,run:4.8,walk:.8,hp:40,meat:3,tame:1,call:'baa'}),
 hrim:S({name:'Hrim',h:1.74,l:1.72,rx:.56,ry:.63,neck:.36,up:.32,head:.56,wide:.245,ear:.12,earw:.075,tail:.08,coat:0xdde6ee,belly:0xc2cedb,legc:0xb9c6d4,muzzle:0x8d9cab,eye:0x7fe0ff,frost:1,thin:.155,leg:.46,run:6.6,walk:1.2,hp:520,meat:12,shy:0,bite:26,fierce:0,call:'growl',plant:1}),
 elk:S({name:'Elk',h:1.42,l:1.3,rx:.26,ry:.33,neck:.55,up:1,head:.36,wide:.11,ear:.2,coat:0x8a4a26,belly:0x6a3a22,legc:0x4a2a1c,mane:0x3c2418,horn:'stag',thin:.042,run:9.6,hp:105,meat:6,shy:14,call:'snort'}),
 moose:S({name:'Moose',h:1.75,l:1.6,rx:.34,ry:.42,neck:.5,up:.6,head:.5,wide:.14,ear:.2,coat:0x5a3222,belly:0x4a2a1e,legc:0x3a241a,horn:'stag',thin:.052,run:8.2,walk:1.2,hp:170,meat:9,shy:6,bite:22,fierce:0,call:'snort'}),
 goat:S({name:'Mountain goat',h:.84,l:.76,rx:.17,ry:.215,neck:.27,up:.95,head:.24,wide:.075,ear:.12,tail:.1,coat:0xd9d0c0,belly:0xeae3d6,legc:0xbcae98,horn:'goat',beard:1,run:6.6,hp:42,meat:3,shy:8,call:'baa'}),
 cow:S({name:'Cow',h:1.32,l:1.4,rx:.33,ry:.37,neck:.34,up:.45,head:.42,wide:.135,ear:.17,tail:.62,tuft:1,coat:0xe7ddcb,belly:0xe2d3c0,legc:0xd8c8b0,patch:0x5a3a28,muzzle:0xd9a898,horn:'cow',thin:.058,run:4.6,walk:.7,hp:120,meat:6,tame:1,call:'moo',udder:1}),
 horse:S({name:'Wild horse',h:1.52,l:1.32,rx:.27,ry:.32,neck:.62,up:.95,head:.46,wide:.11,ear:.13,tail:.7,flow:1,coat:0x74482c,belly:0x7d5034,legc:0x35241c,mane:0x251a18,thin:.05,leg:.56,run:10.5,walk:1.3,hp:110,meat:5,shy:12,call:'snort'}),
 dog:S({name:'Dog',h:.55,l:.55,rx:.11,ry:.135,neck:.19,up:.8,head:.23,wide:.075,ear:.11,flop:1,tail:.27,bushy:.035,coat:0xb98a52,belly:0xeadcc2,legc:0xc9a272,run:6.4,hp:45,tame:2,call:'growl',thin:.036}),
 cat:S({name:'Cat',h:.27,l:.3,rx:.06,ry:.072,neck:.07,up:.7,head:.105,wide:.05,ear:.055,tail:.29,bushy:.017,coat:0x8a7a6c,belly:0xd9cfc0,legc:0x84756a,stripe:0x4a4038,run:6,hp:18,shy:3,tame:2,thin:.021}),
 badger:S({name:'Badger',h:.3,l:.48,rx:.125,ry:.12,neck:.08,up:.15,head:.19,wide:.062,ear:.04,tail:.12,bushy:.03,coat:0x6f6d6c,belly:0x2e2a2a,legc:0x2a2626,face:0xeae5dc,mask:1,thin:.036,leg:.34,run:4.6,hp:30,meat:1,shy:7}),
 squirrel:S({name:'Squirrel',h:.12,l:.13,rx:.042,ry:.05,neck:.035,up:.9,head:.062,wide:.028,ear:.045,tail:.21,bushy:.045,curl:1,coat:0xa8562c,belly:0xf0e2cc,legc:0x9a4e2a,thin:.013,run:6.2,hp:5,shy:7,hop:1})
}
// The serpent of Saltmere has its own body (nerith.js). Only its head can be hit.
Object.defineProperty(species,'nerith',{value:{name:'Nerith',h:1.2,rx:.8,ry:.5,l:1.5,hp:620,run:1,walk:1}})
const cache=new Map()
// ---- skeleton at rest
export function frameOf(k){
 const q=species[k];if(q.frame)return q.frame
 const fit=fitted(k);if(fit){const f=fit.frame,V=a=>v(...a),legs=f.legs.map(l=>{const H=V(l.H),K=V(l.K),F=V(l.F);return {H,K,F,a:H.distanceTo(K),b:K.distanceTo(F),f:l.f,s:l.s}}),skull=V(f.skull),neck=V(f.neck);return q.frame={top:f.top,belly:f.belly,chest:V(f.chest),hips:V(f.hips),neck,skull,dir:sub(skull,neck).normalize(),legs,nose:V(f.nose),tail:V(f.tail),z0:f.hips[2],z1:f.chest[2]}}
 const top=q.h*(1-q.ry/q.h*.62),legL=top-.02*q.h,z1=q.l*.42,z0=-q.l*.42,chest=v(0,top+q.ry*.1,z1),hips=v(0,top+q.ry*.14,z0),dir=v(0,sin(q.up),cos(q.up))
 const neck=v(0,chest.y+q.ry*.42,chest.z+q.rx*.34),skull=neck.clone().addScaledVector(dir,q.neck),legs=[]
 for(const f of [1,-1])for(const s of [1,-1]){
  const H=v(s*q.rx*.58,f>0?top-q.ry*.2:top-q.ry*.12,f>0?z1+.01:z0+.02),F=v(s*q.rx*.56,q.thin*.75,f>0?z1+.015*q.h:z0-.03*q.h),y=H.y-F.y,K=f>0?v(H.x,F.y+y*.52,H.z+.02*q.h):v(H.x,F.y+y*.5,H.z-.1*q.h)
  legs.push({H,K,F,a:H.distanceTo(K),b:K.distanceTo(F),f,s})
 }
 return q.frame={top,chest,hips,neck,skull,dir,legs,nose:skull.clone().add(v(0,-q.head*(q.snout?.34:.3),q.head*.86)),tail:v(0,hips.y+q.ry*.5,z0-q.rx*.62),z0,z1}
}
function limbs(k){
 const q=species[k],F=frameOf(k),out=[],put=(a,b,r0,r1,bone)=>out.push({a:[a.x,a.y,a.z],b:[b.x,b.y,b.z],r0,r1,bone})
 const w=q.rx,h=q.ry,mid=mix(F.hips,F.chest,.5)
 // The barrel is a row of side-by-side bars, deeper than it is wide.
 for(const y of [-.34,.3]){put(add(F.hips,v(0,h*(y+.1),w*.1)),add(mid,v(0,h*y*(q.plant?1.2:1.02),0)),w*.84,w*.93,0);put(add(mid,v(0,h*y*1.02,0)),add(F.chest,v(0,h*(y-.02),0)),w*.93,w*.9,1)}
 for(const s of [-1,1]){put(v(s*w*.42,F.hips.y-h*.08,F.z0+w*.12),v(s*w*.56,F.hips.y-h*.75,F.z0+w*.06),w*.62,w*.36,0);put(v(s*w*.44,F.chest.y-h*.05,F.z1-w*.05),v(s*w*.54,F.chest.y-h*.8,F.z1),w*.56,w*.32,1)}
 put(add(F.chest,v(0,h*.12,w*.1)),mix(F.neck,F.skull,.35),w*.7,q.wide*1.18+w*.12,2);put(mix(F.neck,F.skull,.3),F.skull,q.wide*1.12+w*.1,q.wide*.96,2)
 const back=add(F.skull,v(0,q.wide*.12,q.wide*.1)),m=q.muzzle||q.snout?.72:.52
 put(back,mix(back,F.nose,.5),q.wide*1.02,q.wide*(q.snout?.86:.74),3);put(mix(back,F.nose,.42),F.nose,q.wide*.78,q.wide*m,3);put(add(mix(back,F.nose,.3),v(0,-q.wide*.5,0)),add(F.nose,v(0,-q.wide*.34,-q.wide*.2)),q.wide*.46,q.wide*.3,4)
 if(q.snout)put(F.nose,add(F.nose,v(0,-.02*q.h,q.wide*.42)),q.wide*.56,q.wide*.6,3)
 return out
}
// ---- soft skin by surface nets
function skinOf(k,cell,m,paint){
 const parts=limbs(k),lo=[9,9,9],hi=[-9,-9,-9]
 for(const p of parts)for(let i=0;i<3;i++){lo[i]=min(lo[i],p.a[i]-p.r0,p.b[i]-p.r1);hi[i]=max(hi[i],p.a[i]+p.r0,p.b[i]+p.r1)}
 const q=species[k],soft=q.rx*.3,wool=q.wool?q.rx*.12:0
 const field=(x,y,z)=>{let d=9;for(const p of parts)d=d===9?bar(x,y,z,p.a,p.b,p.r0,p.r1):melt(d,bar(x,y,z,p.a,p.b,p.r0,p.r1),p.bone>2?soft*.3:soft);return wool&&z<parts[8].b[2]&&y>frameOf(k).legs[0].K.y?d-wool*(.6+.6*sin(x*31+y*13)*sin(y*29+z*17)*sin(z*27)):d}
 const o=lo.map(x=>x-cell*1.6),n=hi.map((x,i)=>Math.ceil((x-o[i])/cell)+2),W=n[0]+1,H=n[1]+1,D=n[2]+1,g=new Float32Array(W*H*D),id=(i,j,l)=>(l*H+j)*W+i
 for(let l=0;l<D;l++)for(let j=0;j<H;j++)for(let i=0;i<W;i++)g[id(i,j,l)]=field(o[0]+i*cell,o[1]+j*cell,o[2]+l*cell)
 const at3=new Int32Array(W*H*D).fill(-1),e=cell*.4
 for(let l=0;l<D-1;l++)for(let j=0;j<H-1;j++)for(let i=0;i<W-1;i++){
  let x=0,y=0,z=0,c=0
  for(const [a,b,d,A,B,E] of edges){const u=g[id(i+a,j+b,l+d)],w=g[id(i+A,j+B,l+E)];if(u<0===w<0)continue;const t=u/(u-w);x+=a+(A-a)*t;y+=b+(B-b)*t;z+=d+(E-d)*t;c++}
  if(!c)continue
  const p=v(o[0]+(i+x/c)*cell,o[1]+(j+y/c)*cell,o[2]+(l+z/c)*cell),N=v(field(p.x+e,p.y,p.z)-field(p.x-e,p.y,p.z),field(p.x,p.y+e,p.z)-field(p.x,p.y-e,p.z),field(p.x,p.y,p.z+e)-field(p.x,p.y,p.z-e)).normalize()
  // The two nearest limbs share each point of skin.
  let b0=9,b1=9,i0=0,i1=0;for(const s of parts){const d=bar(p.x,p.y,p.z,s.a,s.b,s.r0,s.r1);if(s.bone===i0&&b0<9){b0=min(b0,d);continue}if(d<b0){if(s.bone!==i0||b0===9){b1=b0;i1=i0}b0=d;i0=s.bone}else if(d<b1&&s.bone!==i0){b1=d;i1=s.bone}}
  const w=b1<9?clamp(.5-(b1-b0)/(q.rx*.9)):0
  at3[id(i,j,l)]=m.vertex(p,N,paint(p,N,i0),0,.86+.14*N.y,w>.03?pair(i0,i1,w):i0)
 }
 for(let l=1;l<D-1;l++)for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
  const u=g[id(i,j,l)]<0
  const quad=(a,b,c,d,flip)=>{if(a<0||b<0||c<0||d<0)return;flip?m.i.push(a,c,b,a,d,c):m.i.push(a,b,c,a,c,d)}
  if(u!==g[id(i+1,j,l)]<0)quad(at3[id(i,j-1,l-1)],at3[id(i,j,l-1)],at3[id(i,j,l)],at3[id(i,j-1,l)],!u)
  if(u!==g[id(i,j+1,l)]<0)quad(at3[id(i-1,j,l-1)],at3[id(i-1,j,l)],at3[id(i,j,l)],at3[id(i,j,l-1)],!u)
  if(u!==g[id(i,j,l+1)]<0)quad(at3[id(i-1,j-1,l)],at3[id(i,j-1,l)],at3[id(i,j,l)],at3[id(i-1,j,l)],!u)
 }
}
const edges=[[0,0,0,1,0,0],[0,1,0,1,1,0],[0,0,1,1,0,1],[0,1,1,1,1,1],[0,0,0,0,1,0],[1,0,0,1,1,0],[0,0,1,0,1,1],[1,0,1,1,1,1],[0,0,0,0,0,1],[1,0,0,1,0,1],[0,1,0,0,1,1],[1,1,0,1,1,1]]
// Set while another thread does the modelling (workshop.js). Until an animal is
// ready its other version stands in. Whoever has to measure one asks for it now.
let helper=null;const nobody=new Mesh().pack()
export const lendBeasts=f=>helper=f
export const keepBeast=(key,m)=>{if(!cache.has(key))cache.set(key,m)}
export const beastsToMake=()=>Object.keys(species).filter(k=>!hasBody(k)).flatMap(k=>[[k,1],[k,0]])
export function critter(k,detail=1,now=false){
 if(hasBody(k))return herdMesh(k,detail)
 detail=detail?1:0;const key=k+detail;if(cache.has(key))return cache.get(key)
 if(helper&&!now){helper(k,detail);return cache.get(k+(detail?0:1))||nobody}
 const q=species[k],F=frameOf(k),m=new Mesh(),coat=rgb(q.coat),r=rng(k.length*991+k.charCodeAt(1)),low=!detail
 const paint=(p,n,b)=>{
  let c=coat;const t=smooth(-.15,-.85,n.y);c=blend(c,q.belly,t*(b>2?.6:.9))
  if(q.face&&b>2)c=rgb(q.face);if(q.mane&&(b===2||b===1&&p.z>F.z1-q.rx*.2&&n.y>0||q.name==='Boar'&&n.y>.75))c=blend(c,q.mane,.75)
  if(q.muzzle&&p.z>mix(F.skull,F.nose,.55).z)c=rgb(q.muzzle)
  if(b>2&&!q.face&&!q.muzzle&&p.z>mix(F.skull,F.nose,.6).z&&n.y<.2)c=blend(c,q.belly,.6)
  if(q.mask&&b>2&&abs(abs(p.x)-q.wide*.55)<q.wide*.3)c=[.12,.11,.11]
  if(q.patch){const s=sin(p.x*4.1+p.z*3.3+1)+sin(p.y*4.7-p.z*2.6)+sin(p.z*5.2+p.x*2+2);if(s>.55)c=rgb(q.patch)}
  if(q.stripe&&sin(p.z*70+p.y*20)>.45&&n.y>-.2)c=blend(c,q.stripe,.7)
  if(q.spots&&b<2&&n.y>.1&&n.y<.86){const s=sin(p.z*33+p.y*11)*sin(p.y*41-p.z*17)*sin(p.x*37);if(s>(q.spots>1?.22:.5))c=blend(c,0xf0e2c8,.8)}
  const f=.86+.18*sin(p.x*47+p.y*61)*sin(p.z*53-p.y*23)+.1*n.y;return c.map(x=>x*f)
 }
 skinOf(k,q.rx*(low?.62:.3),m,paint)
 const leg=rgb(q.legc),hoof=['fox','wolf','bear','hrim','rabbit','hare','dog','cat','badger','squirrel'].includes(k)?0:1
 F.legs.forEach((L,i)=>{
  const B=6+i*3,t=q.thin,n=low?4:7,u=L.f>0?q.rx*.3:q.rx*.36,K=L.K,foot=L.F
  const seg=(a,b,r0,r1,bone,c0)=>m.bone(bone).rod(a,b,r0,r1,c0,n,M.cloth,false)
  m.bone(B);seg(L.H,mix(L.H,K,.55),max(u,t*1.7),t*1.55,B,blend(coat,leg,.25));seg(mix(L.H,K,.5),K,t*1.6,t*1.12,B,blend(coat,leg,.55));if(!low)m.oval(K,t*1.16,t*1.3,t*1.22,leg,7,5,M.cloth)
  seg(K,mix(K,foot,.82),t*1.1,t*.78,B+1,leg);if(!low)m.bone(B+1).oval(mix(K,foot,.84),t*.96,t*1.05,t*1.02,tint(leg,.94),6,4,M.cloth)
  if(hoof)m.bone(B+2).loft([[foot.y-t*.75,t*1.2,t*1.4,foot.x,foot.z+t*.4],[foot.y+t*.9,t*.86,t*.92,foot.x,foot.z]],0x2a2320,low?4:7,M.metal)
  else{const f=q.plant?1.35:1;m.bone(B+2).oval(add(foot,v(0,0,t*.55*f)),t*1.24*f,t*.86,t*1.75*f,tint(leg,.9),low?5:8,low?3:5,M.cloth);if(!low&&q.thin>.03)for(const x of [-.6,0,.6])m.rod(add(foot,v(x*t*f,-t*.2,t*1.9*f)),add(foot,v(x*t*f,-t*.5,t*2.5*f)),t*.16,t*.03,0xd8cfbe,4,M.metal)}
 })
 // Tail
 m.bone(5);const T=F.tail
 if(q.puff)m.oval(add(T,v(0,.0,-q.tail*.4)),q.tail,q.tail,q.tail,0xf4efe6,7,5,M.cloth)
 else if(q.bushy){const N=low?3:7;let l=T;for(let i=1;i<=N;i++){const f=i/N,p=q.curl?add(T,v(0,q.tail*(.1+1.0*sin(f*2)),-q.tail*.42*sin(f*3.1))):add(T,v(0,-q.tail*(.18*f+.28*f*f),-q.tail*f*.93)),rr=g=>q.bushy*(.45+1.25*sin(min(1,g*1.02)*PI*.86));m.rod(l,p,rr((i-1)/N),rr(f),q.tip&&f>.78?q.tip:tint(coat,.88+.1*(i%2)),low?5:8,M.cloth);l=p}}
 else if(q.flow){for(let i=0;i<(low?3:9);i++){const a=(r()-.5)*.1,b=add(T,v(a*1.4,-q.tail*(.85+.2*r()),-.12-.08*r()));m.line([T,add(T,v(a*.5,-.04,-.13)),mix(add(T,v(a,-.2,-.17)),b,.4),b],[.035,.05,.045,.006],tint(q.mane,.85+.5*r()),M.cloth,5)}}
 else{const e=add(T,v(0,-q.tail*.92,-q.tail*.16));m.line([T,add(T,v(0,-q.tail*.18,-q.tail*.2)),e],[q.thin*.6,q.thin*.45,q.thin*.26],coat,M.cloth,5);if(q.tuft)m.oval(add(e,v(0,-.05,0)),.045,.11,.045,q.patch||0x4a3326,7,5,M.cloth)}
 // Head: ears, eyes, nose, horns.
 m.bone(3);const E=F.skull,wd=q.wide,ear=q.ear,back=add(E,v(0,wd*.12,wd*.1)),hd=sub(F.nose,back).normalize(),hu=v(0,hd.z,-hd.y)
 const on=(x,y,z)=>add(add(add(back,v(x*wd,0,0)),scale(hu,y*wd)),scale(hd,z*wd))
 for(const s of [-1,1]){
  const base=on(s*.62,.72,-.2),tip=q.flop?add(base,v(s*ear*.55,-ear*.72,ear*.12)):k==='rabbit'||k==='hare'?add(base,v(s*ear*.2,ear*.94,-ear*.34)):k==='bear'||k==='hrim'?add(base,v(s*ear*.35,ear*.75,0)):F.h||q.horn==='cow'||k==='sheep'||k==='pig'||q.horn==='goat'?add(base,v(s*ear*.92,ear*.12,0)):add(base,v(s*ear*.42,ear*.9,-ear*.08)),w=q.earw??ear*.3,side=v(cos(s*.5),0,s*sin(.5)*-1),fr=v(0,0,1)
  const mid=mix(base,tip,.45),A=add(mid,scale(side,w)),B=add(mid,scale(side,-w)),b0=add(base,scale(side,w*.55)),b1=add(base,scale(side,-w*.55)),inn=add(mix(base,tip,.5),v(0,0,-w*.35))
  for(const [a,b,c,d] of [[b0,A,tip,coat],[b1,B,tip,coat]]){m.tri(a,b,inn,tint(d,.8),M.cloth,fr);m.tri(b,c,inn,tint(d,.85),M.cloth,fr)}m.tri(b0,b1,inn,blend(coat,0xd8a08c,.6),M.cloth,fr);m.tri(b0,A,tip,tint(coat,.92),M.cloth,v(0,.2,-1));m.tri(b0,tip,b1,tint(coat,.92),M.cloth,v(0,.2,-1));m.tri(b1,tip,B,tint(coat,.92),M.cloth,v(0,.2,-1))
  const eye=on(s*.78,.3,k==='horse'||k==='cow'?1.05:.72);m.oval(eye,wd*.13,wd*.17,wd*.17,0x15100e,low?5:8,low?3:6,M.metal);if(!low){if(q.eye)m.oval(add(eye,v(s*wd*.05,0,wd*.05)),wd*.1,wd*.13,wd*.1,q.eye,6,4,M.glow);m.oval(add(eye,v(s*wd*.09,wd*.08,wd*.09)),wd*.035,wd*.035,wd*.035,0xffffff,5,3,M.glow)}
  if(!low)m.oval(add(F.nose,v(s*wd*.2,wd*(q.snout?-.02:.06),wd*(q.snout?.98:q.muzzle?.6:.42))),wd*.08,wd*.09,wd*.05,0x1c1412,5,3,M.cloth)
  if(q.horn==='stag'){const a=on(s*.4,.9,-.15),g=[v(0,0,0),v(s*.1,.16,-.06),v(s*.24,.36,-.12),v(s*.27,.58,-.04),v(s*.2,.78,.05)].map(p=>add(a,p));m.line(g,[.03,.027,.024,.018,.006],0x9a7c58,M.wood,low?4:7);if(!low)for(const [i,e] of [[1,v(s*.06,.1,.2)],[2,v(s*.12,.12,.17)],[3,v(s*.16,.13,.05)],[3,v(-s*.02,.16,.13)]])m.line([g[i],add(g[i],scale(e,.6)),add(g[i],e)],[.018,.013,.003],0xb89a72,M.wood,5)}
  if(q.horn==='cow'){const a=on(s*.72,.92,-.1);m.line([a,add(a,v(s*.14,.03,.02)),add(a,v(s*.22,.13,.07)),add(a,v(s*.2,.24,.09))],[.034,.03,.02,.004],0xe8dcc2,M.metal,low?4:7)}
  if(q.horn==='goat'){const a=on(s*.36,.95,-.1);m.line([a,add(a,v(s*.03,.14,-.05)),add(a,v(s*.07,.22,-.16)),add(a,v(s*.12,.22,-.28))],[.03,.026,.018,.004],0x6a5c4a,M.wood,low?4:7)}
  if(q.horn==='tusk'){const a=add(F.nose,v(s*wd*.5,-wd*.3,wd*.1));m.line([a,add(a,v(s*.03,.03,.02)),add(a,v(s*.035,.085,.01))],[.013,.011,.002],0xf0e8d4,M.metal,5)}
 }
 if(!low||q.snout)m.oval(add(F.nose,v(0,wd*(q.snout?0:.16),wd*(q.snout?.96:q.muzzle?.55:.44))),wd*(q.snout?.5:.24),wd*(q.snout?.42:.17),wd*.14,q.snout?blend(coat,0xb06a60,.5):0x1e1614,8,5,M.cloth)
 if(q.frost){
  // Fangs, an old scar, and spines of ice frozen into the coat.
  for(const s of [-1,1]){const a=add(F.nose,v(s*wd*.34,-wd*.16,-wd*.02));m.bone(3).loft([[0,.03,.03,a.x,a.z],[-.07,.022,.022,a.x,a.z+.008],[-.15,.003,.003,a.x,a.z+.004]].map(([y,...o])=>[a.y+y,...o]),0xf4ecd8,6,M.metal);const b=add(F.nose,v(s*wd*.26,-wd*.42,-wd*.1));m.bone(4).loft([[0,.022,.022],[.1,.003,.003]].map(([y,e,g])=>[b.y+y,e,g,b.x,b.z]),0xf4ecd8,5,M.metal)}
  if(!low){m.bone(3);for(let i=0;i<3;i++){const p=on(.5+i*.16,.72-.1*i,.2+.1*i);m.oval(p,.012,.05,.05,0x8a4a4a,5,3,M.cloth)}}
  for(let i=0;i<(low?9:30);i++){const f=i/(low?9:30),back=f<.62,p=back?mix(F.hips,F.chest,f/.62*1.1):mix(F.chest,F.neck,(f-.62)/.38),e=(r()-.5)*1.3,R=back?q.ry*.93:q.ry*.86,o=add(p,v(sin(e)*q.rx*.93,cos(e)*R,(r()-.5)*.12)),L=(.12+.2*r())*(1-.45*abs(e));m.bone(back&&f<.3?0:1).rod(o,add(o,v(sin(e)*L*.7,cos(e)*L,-L*.55)),.045+.02*r(),.003,[0xbfe6ff,0x9fd0f4,0xe4f6ff][i%3],5,M.metal)}
 }
 if(q.beard)m.bone(4).loft([[-.17,.004,.004,0,.02],[-.05,.026,.02,0,.01],[.02,.03,.03,0,0]].map(([y,a,b,x,z])=>[F.nose.y-wd*.6+y,a,b,x,F.nose.z-wd*.4+z]),q.belly,6,M.cloth)
 if(q.flow){m.bone(2);for(let i=0;i<(low?4:16);i++){const f=i/(low?4:16),p=add(mix(F.neck,F.skull,f*1.12),v(0,q.wide*1.05,-q.wide*.75)),s=i%2?1:-1;m.line([p,add(p,v(s*.09,-.04,-.05)),add(p,v(s*.13,-.2-.1*r(),-.03))],[.034,.03,.004],tint(q.mane,.8+.6*r()),M.cloth,4)}m.bone(3).line([on(0,1.05,-.2),on(.1,1,.5),on(.15,.55,1)],[.03,.028,.004],q.mane,M.cloth,5)}
 if((q.mane&&!q.flow&&!q.horn)||q.name==='Boar'){m.bone(q.name==='Boar'?1:2);for(let i=0;i<(low?0:22);i++){const f=r(),p=q.name==='Boar'?add(mix(F.hips,F.neck,f),v((r()-.5)*q.rx*.5,q.ry*.84,0)):add(mix(F.neck,F.skull,f*.8),v((r()-.5)*q.rx*1.1,q.rx*.55,-q.rx*.2)),d=v((r()-.5)*.06,q.name==='Boar'?.085:-.01,-.12);m.tri(add(p,v(-.018,0,0)),add(p,v(.018,0,0)),add(p,d),tint(q.mane,.8+.7*r()),M.cloth,UP)}}
 if(q.udder){m.bone(0).oval(v(0,F.hips.y-q.ry*1.02,F.z0+.22),.15,.12,.17,0xe3b0a2,9,6,M.cloth)}
 cache.set(key,m.pack());return m
}
// ---- bones of the dead, on the same frame
export function bonesOf(k,old=false){
 if(clipped(k))return rigBones(k,old)
 const key=k+'bones'+old;if(cache.has(key))return cache.get(key)
 const q=species[k],F=frameOf(k),m=new Mesh(),r=rng(77),c=()=>old?blend(tint(0xb3aa88,.75+.3*r()),0x5f7a3a,r()<.45?.55:.12):tint(0xe0d6bc,.86+.18*r()),t=max(.007,q.thin*.6),miss=()=>old&&r()<.32
 const spine=[F.tail,F.hips,mix(F.hips,F.chest,.5).add(v(0,q.ry*.1,0)),F.chest,F.neck,F.skull]
 for(let i=0;i<5;i++)for(let j=0;j<4;j++){if(miss())continue;const p=mix(spine[i],spine[i+1],(j+.5)/4).add(v(0,i<4?q.ry*.34:0,0));m.bone(i<2?0:i<4?1:2).oval(p,t*1.7,t*1.6,t*1.3,c(),6,4,M.rock);m.rod(p,add(p,v(0,t*3.4,-t)),t*.6,t*.2,c(),4,M.rock)}
 for(let i=0;i<9;i++)for(const s of [-1,1]){if(miss())continue;const z=lerp(F.z0+q.l*.28,F.z1+.02,i/8),top=v(0,F.chest.y+q.ry*.36,z),w=q.rx*(.72+.2*sin(i/8*PI)),pts=[];for(let j=0;j<=6;j++){const a=j/6*2.5;pts.push(v(s*w*sin(a)*1.02,top.y-q.ry*.72*(1-cos(a)),z+.02*q.h*j/6))}m.bone(i<4?0:1).line(pts,t*.62,c(),M.rock,low4)}
 m.bone(0).oval(add(F.hips,v(0,q.ry*.1,-.02)),q.rx*.6,q.ry*.3,q.rx*.38,c(),8,5,M.rock)
 F.legs.forEach((L,i)=>{const B=6+i*3;const bone=(a,b,w,k2)=>{if(miss())return;m.bone(k2).rod(a,b,w,w*.86,c(),6,M.rock);for(const e of [a,b])m.oval(e,w*1.55,w*1.4,w*1.55,c(),6,4,M.rock)};bone(L.H,L.K,t*1.15,B);bone(L.K,L.F,t*.85,B+1);if(!miss())m.bone(B+2).oval(add(L.F,v(0,0,t)),t*1.7,t*1.3,t*2.6,c(),6,4,M.rock)})
 const w=q.wide,back=add(F.skull,v(0,w*.12,w*.1));m.bone(3).oval(back,w*.84,w*.8,w*.98,c(),10,7,M.rock);const d=sub(F.nose,back);m.rod(add(back,scale(d,.25)),add(back,scale(d,.98)),w*.62,w*.36,c(),8,M.rock)
 for(const s of [-1,1]){m.oval(add(back,v(s*w*.62,w*.16,w*.52)),w*.24,w*.24,w*.2,0x1d1713,7,5,M.black??0);for(let j=0;j<4;j++)m.rod(add(add(back,scale(d,.55+j*.11)),v(s*w*.24,-w*.3,0)),add(add(back,scale(d,.55+j*.11)),v(s*w*.24,-w*.46,0)),w*.06,w*.02,0xefe8d4,4,M.metal)}
 if(q.horn&&q.horn!=='tusk'){const live=critter(k,1,true);/* antlers and horns outlast the skin */const on=(x,y,z)=>add(back,v(x*w,y*w,z*w));for(const s of [-1,1]){const a=on(s*.4,.7,-.1),g=(q.horn==='stag'?[v(0,0,0),v(s*.1,.16,-.06),v(s*.24,.36,-.12),v(s*.27,.58,-.04),v(s*.2,.78,.05)]:q.horn==='cow'?[v(s*.03,0,0),v(s*.14,.03,.02),v(s*.22,.13,.07),v(s*.2,.24,.09)]:[v(0,0,0),v(s*.03,.14,-.05),v(s*.07,.22,-.16),v(s*.12,.22,-.28)]).map(p=>add(a,p.multiplyScalar(q.horn==='stag'?q.h/1.1:1)));m.line(g,g.map((_,i)=>.03*(1-i/(g.length+.2))),old?0x8a8558:0xa88c66,M.wood,6);if(q.horn==='stag')for(const [i,e] of [[1,v(s*.06,.1,.2)],[2,v(s*.12,.12,.17)],[3,v(s*.16,.13,.05)]])m.line([g[i],add(g[i],e)],[.016,.004],0xa88c66,M.wood,5)}}
 if(!miss()){m.bone(4).rod(add(add(back,scale(d,.1)),v(0,-w*.5,0)),add(add(back,scale(d,.9)),v(0,-w*.5,0)),w*.3,w*.16,c(),6,M.rock)}
 cache.set(key,m.pack());return m
}
const low4=4
// The same for animals that bring their own joints: a bone between every two of them.
function rigBones(k,old){
 const key=k+'bones'+old;if(cache.has(key))return cache.get(key)
 const q=species[k],P=rigOf(k),z=sizeOf(k),p=P.at.map(a=>a.clone().multiplyScalar(z)),m=new Mesh(),r=rng(77),c=()=>old?blend(tint(0xb3aa88,.75+.3*r()),0x5f7a3a,r()<.45?.55:.12):tint(0xe0d6bc,.86+.18*r()),t=max(.006,q.thin*.55),miss=()=>old&&r()<.3
 const long=(a,b,w,bone)=>{if(miss()||a.distanceTo(b)<.01)return;m.bone(bone).rod(a,b,w,w*.84,c(),6,M.rock);for(const e of [a,b])m.oval(e,w*1.5,w*1.35,w*1.5,c(),6,4,M.rock)}
 const hip=p[P.hip],chest=p[P.chest],neck=P.neck.map(i=>p[i]),head=p[P.head],trunk=P.torso.filter(i=>p[i].y>q.h*.3).sort((a,b)=>p[a].z-p[b].z)
 const links=[...trunk.map(i=>[p[i],i]),...P.neck.map(i=>[p[i],i])]
 for(let i=0;i+1<links.length;i++){const [a,b]=links[i],e=links[i+1][0],n=max(2,Math.round(a.distanceTo(e)/(t*3.6)));for(let j=0;j<n;j++){if(miss())continue;const u=mix(a,e,(j+.5)/n);m.bone(b).oval(u,t*1.7,t*1.6,t*1.4,c(),6,4,M.rock);if(i<trunk.length)m.rod(u,add(u,v(0,t*3.4,-t)),t*.6,t*.2,c(),4,M.rock)}}
 const deep=q.ry*.98,z0=lerp(hip.z,chest.z,.34),z1=chest.z+.1*q.l
 for(let i=0;i<10;i++)for(const s of [-1,1]){if(miss())continue;const Z=lerp(z0,z1,i/9),top=mix(hip,chest,clamp((Z-hip.z)/(chest.z-hip.z))).y+t,w=q.rx*(.6+.22*sin(i/9*PI)),pts=[];for(let j=0;j<=6;j++){const a=j/6*2.55;pts.push(v(s*w*sin(a),top-deep*.62*(1-cos(a)),Z+.02*q.h*j/6))}m.bone(trunk.reduce((a,b)=>abs(p[b].z-Z)<abs(p[a].z-Z)?b:a)).line(pts,t*.6,c(),M.rock,4)}
 m.bone(P.hip).oval(add(hip,v(0,0,-.02)),q.rx*.5,q.ry*.24,q.rx*.34,c(),8,5,M.rock)
 for(const C of P.chains){if(C.kind==='neck')continue;const n=C.nodes;for(let i=0;i+1<n.length;i++)long(p[n[i]],p[n[i+1]],C.kind==='tail'?t*.55:t*(1.25-.18*i),n[i]);const e=n[n.length-1];if(C.kind==='leg'&&!miss()){const f=p[e];m.bone(e).oval(v(f.x,max(t,f.y*.5),f.z+t),t*1.5,max(t,f.y*.5),t*2.4,c(),6,4,M.rock);long(p[C.root],p[n[0]],t*.9,C.root)}}
 // The skull points the way the living head did.
 const nz=v(...P.nose).add(v(...P.o[P.head])).applyMatrix4(P.stand[P.head]).multiplyScalar(z),L=head.distanceTo(nz)||.2,w=q.wide*.95,d=sub(nz,head).normalize(),back=add(head,v(0,w*.1,0))
 m.bone(P.head).oval(back,w*.8,w*.78,w*.95,c(),10,7,M.rock);m.rod(add(back,scale(d,L*.18)),add(back,scale(d,L)),w*.58,w*.3,c(),8,M.rock)
 for(const s of [-1,1]){m.oval(add(back,v(s*w*.6,w*.16,w*.45)),w*.23,w*.23,w*.2,0x1d1713,7,5,M.black);for(let j=0;j<4;j++){const e=add(add(back,scale(d,L*(.52+j*.12))),v(s*w*.24,-w*.28,0));m.rod(e,add(e,v(0,-w*.16,0)),w*.06,w*.02,0xefe8d4,4,M.metal)}
  if(q.horn==='stag'){const H=q.h/1.1,g=[v(0,0,0),v(s*.1,.16,-.06),v(s*.24,.36,-.12),v(s*.27,.58,-.04),v(s*.2,.78,.05)].map(e=>add(add(back,v(s*w*.4,w*.7,-w*.1)),e.multiplyScalar(H)));m.line(g,g.map((_,i)=>.03*H*(1-i/5.2)),old?0x8a8558:0xa88c66,M.wood,6);for(const [i,e] of [[1,v(s*.06,.1,.2)],[2,v(s*.12,.12,.17)],[3,v(s*.16,.13,.05)]])m.line([g[i],add(g[i],e.multiplyScalar(H))],[.016*H,.004],0xa88c66,M.wood,5)}}
 if(!miss()){const j=P.jaw>=0?P.jaw:P.head;m.bone(j).rod(add(back,v(0,-w*.5,0)),add(add(back,scale(d,L*.86)),v(0,-w*.45,0)),w*.28,w*.14,c(),6,M.rock)}
 cache.set(key,m.pack());return m
}
// ---- movement. a: x,y,z,yaw,stride,gait 0..1 (walk) run 0..1, graze, lie, look
const rests=new Map()
function restBones(k){
 let R=rests.get(k);if(R)return R
 const F=frameOf(k),b=[at(F.hips),at(F.chest),at(F.neck),at(F.skull),at(add(F.skull,v(0,-species[k].wide*.4,0))),at(F.tail)]
 for(const L of F.legs)b.push(align(L.H,L.K,X,0),align(L.K,L.F,X,0),at(L.F))
 rests.set(k,R=b.map(m=>m.clone().invert()));return R
}
const X=v(1,0,0)
// Ground covered by one cycle of all four legs, in leg lengths, and the share
// of the cycle a foot stands still. Together they give the reach of a step.
export const pace=run=>lerp(1.28,3.9,run)
const duty=run=>lerp(.62,.27,run)
// One foot: z runs back evenly while it stands, then swings forward in an arc.
export function footAt(c,run){c-=Math.floor(c);const d=duty(run);if(c<d)return [1-2*c/d,0,0];const u=(c-d)/(1-d);return [-1+2*smooth(0,1,u),sin(PI*Math.pow(u,.8)),u]}
export const critterPose=(k,a,t,ground)=>clipped(k)?herdPose(k,a,t):framePose(k,a,t,ground)
// The game's own skeleton: every animal without clips, and the bones of the dead.
export function framePose(k,a,t,ground){
 const q=species[k],F=frameOf(k),run=a.run||0,go=a.gait||0,ph=(a.stride||0)*TAU,seed=a.seed||0,gr=a.graze||0,lie=a.lie||0,hop=q.hop?go:0
 const bob=hop?abs(sin(ph*.5))*q.h*(.35+.75*run):go*q.h*(.012*(1-run)*cos(ph*2)+.055*run*cos(ph-5.47)-.03*(1-run)),drop=lie*(F.belly?F.belly-.03:F.top-q.ry*.72)
 const pitch=(hop?.35*cos(ph*.5)*go:run*go*.12*cos(ph-3.9))+(a.rear||0),base=at(v(a.x,a.y,a.z),a.yaw,a.slope||0),W=m=>mul(base,m)
 const hips=add(F.hips,v(0,bob-drop-gr*0,0)),spin=run*go*.2*cos(ph),body=mul(at(hips,.0,pitch-spin*.5,lie*.12),at(scale(F.hips,-1)))
 const chest=mul(body,mul(at(F.chest,0,spin),at(scale(F.chest,-1))))
 // The neck swings down to the grass, or up when something stirs.
 const reach=(F.neck.y-(q.h<.5?.02:.06))/(q.neck+q.head*.8),down=gr*min(1.5,q.up+.95+(q.neck>.3?.2:0)),alert=(a.alert||0)*-.22,nod=.05*sin(t*1.3+seed)*(1-go)+go*.05*sin(ph*2+.7)
 const neck=mul(chest,mul(at(F.neck,(a.turn||0)*.5,down*.78+alert+nod-(a.rear||0)*.35+(a.strike||0)*.25),at(scale(F.neck,-1)))),head=mul(neck,mul(at(F.skull,(a.turn||0)*.6,-down*.3-alert*.8-(a.rear||0)*.8+(gr?.06*sin(t*7+seed):0)-(a.strike||0)*.35),at(scale(F.skull,-1))))
 const jaw=mul(head,mul(at(add(F.skull,v(0,-q.wide*.4,0)),0,(a.strike||0)*.5+(gr?.09*max(0,sin(t*8+seed)):0)+(a.cry||0)*.4),at(scale(add(F.skull,v(0,-q.wide*.4,0)),-1))))
 const tail=mul(body,mul(at(F.tail,(.18+.3*(a.wag||0))*sin(t*(2.1+9*(a.wag||0))+seed),-run*.7*(q.bushy||q.flow?1:.4)+.06*sin(t*1.7+seed)),at(scale(F.tail,-1))))
 const out=[W(body),W(chest),W(neck),W(head),W(jaw),W(tail)]
 F.legs.forEach((L,i)=>{
  // Walk: diagonal pairs. Gallop: fore and hind legs gather and reach.
  // Walking, each hind foot is followed by the fore foot of the same side.
  const late=L.f>0?lerp(.25,.45,run)+(L.s>0?0:lerp(.5,.13,run)):L.s>0?0:lerp(.5,.1,run),step=hop?null:footAt(ph/TAU-late,run)
  const off=hop?(L.f>0?0:PI*.8):0,s=hop?ph*.5:ph,amp=(hop?.75:duty(run)*pace(run)*.5)*F.top*go
  const H=xf(L.f>0?chest:body,L.H),lift=(step?step[1]:max(0,cos(s+off)))*go*(hop?.32:lerp(.13,.3,run))*F.top,f=v(L.F.x,L.F.y+lift+(hop?bob*.7:step&&step[1]>0&&run>.3?max(0,bob)*.7:0),L.F.z+(step?step[0]:sin(s+off))*amp)
  if(!lie){const p=xf(base,f);f.y+=clamp(ground(p.x,p.z)-a.y,-.3*q.h,.3*q.h)}
  if(lie){f.y=lerp(f.y,q.thin*.8,lie);f.z+=lie*(L.f>0?.32:.3)*F.top*(L.f>0?1:1.2);f.x*=1+.35*lie}
  const D=sub(f,H),len=clamp(D.length(),abs(L.a-L.b)+.004,L.a+L.b-.002);D.normalize();const foot=add(H,scale(D,len)),u=(L.a*L.a-L.b*L.b+len*len)/(2*len),hh=sqrt(max(0,L.a*L.a-u*u)),bend=v(0,.05,L.f>0?1:-1);bend.addScaledVector(D,-bend.dot(D)).normalize()
  const K=add(H,scale(D,u)).addScaledVector(bend,hh)
  out.push(W(align(H,K,X,0)),W(align(K,foot,X,0)),W(mul(at(foot,0,go*(step?(step[2]?.95*sin(PI*step[2])*(1-step[2]*.6):.35*smooth(-.4,-1,step[0])):.5*max(0,-sin(s+off)))),at(v()))))
 })
 const R=restBones(k);return out.map((m,i)=>i<6?m:mul(m,R[i]))
}
// A limp body: the rest shape carried by one rigid frame, legs trailing.
export const limpPose=(k,M4,swing=0)=>clipped(k)?herdLimp(k,M4):frameLimp(k,M4,swing)
export function frameLimp(k,M4,swing=0){
 const F=frameOf(k),q=species[k],R=restBones(k),out=[],I=new Matrix4();out.push(I,I,mul(at(F.neck,.25,.5),at(scale(F.neck,-1))));out.push(mul(out[2],mul(at(F.skull,.2,-.15),at(scale(F.skull,-1)))),null,I);out[4]=mul(out[3],mul(at(F.skull,0,.12),at(scale(F.skull,-1))))
 F.legs.forEach((L,i)=>{const a=(L.f>0?-.35:.28)+.12*sin(i*3)+swing*.3,A=mul(at(L.H,0,a),at(scale(L.H,-1))),K=mul(A,mul(at(L.K,0,L.f>0?.6:-.5),at(scale(L.K,-1))));out.push(A,K,mul(K,mul(at(L.F,0,.5),at(scale(L.F,-1)))))})
 return out.map(m=>mul(M4,m||I))
}
