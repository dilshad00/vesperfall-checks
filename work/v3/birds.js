import {v,at,add,sub,scale,mix,mul,rng,tint,blend,sin,cos,PI,TAU,UP,Z,min,max,abs,smooth,clamp,lerp} from './core'
import {Mesh,MAT as M} from './mesh'
import {fitted,herdMesh} from './herd'
// Birds, frogs and fish. s is the body length in metres.
export const fowl={
 hen:{name:'Hen',s:.34,body:0xb5713c,head:0xc98a4e,wing:0x9a5a30,tail:0x6a4028,beak:0xe0a83c,leg:0xd99a3c,comb:.03,hp:6,meat:1,tame:1,walk:.6,run:3.2},
 rooster:{name:'Rooster',s:.42,body:0x7a2f22,head:0xd98a34,wing:0x5a2a20,tail:0x1f4a44,beak:0xe0a83c,leg:0xd99a3c,comb:.055,plume:1,hp:9,meat:1,tame:1,walk:.6,run:3.4},
 duck:{name:'Duck',s:.4,body:0x9a8f80,head:0x2f6a4a,wing:0x7a6a5a,tail:0xe8e2d6,beak:0xe0b23c,leg:0xe08a2c,flat:1,ring:1,swim:1,hp:7,meat:1,shy:8,walk:.4,run:2.2,fly:8},
 crow:{name:'Crow',s:.32,body:0x22222a,head:0x1c1c24,wing:0x1a1a22,tail:0x18181f,beak:0x2c2c30,leg:0x2a2a2e,hp:4,shy:7,walk:.5,run:1.5,fly:9,call:'caw'},
 owl:{name:'Owl',s:.34,body:0x8a6a4a,head:0xa88a66,wing:0x6a5038,tail:0x5a4430,beak:0x4a4038,leg:0xb89a6c,round:1,hp:5,shy:5,fly:7,night:1},
 eagle:{name:'Eagle',s:.75,body:0x4a3424,head:0xf0e8d8,wing:0x3a281c,tail:0xe8dfcc,beak:0xe8b43c,leg:0xe0a83c,hp:14,fly:11,soar:1},
 heron:{name:'Heron',s:.62,body:0xaab4bc,head:0xe6eaec,wing:0x7a8894,tail:0x6a7884,beak:0xd8a840,leg:0x7a6a4a,long:1,hp:8,shy:12,walk:.35,run:1.2,fly:8},
 sparrow:{name:'Sparrow',s:.14,body:0xb09068,head:0x7a5a3a,wing:0x6a4a30,tail:0x5a4028,beak:0x4a3a2c,leg:0x9a7a5a,hp:1,shy:5,walk:.4,run:.8,fly:8}
}
const cache=new Map()
export function bird(k,open=false){
 if(fitted(k))return herdMesh(k,open==='far'?0:1)
 const key=k+open;if(cache.has(key))return cache.get(key)
 const q=fowl[k],s=q.s,m=new Mesh(),H=q.long?s*1.05:q.flat?s*.3:s*.52,r=rng(k.length*77)
 // Bones: 0 body, 1 neck and head, 2/3 wings, 4/5 legs.
 m.bone(0).oval(v(0,H,0),s*.25,s*.235,s*.43,q.body,12,8,M.cloth);m.oval(v(0,H-s*.06,s*.14),s*.21,s*.2,s*.24,tint(q.body,1.16),10,7,M.cloth)
 for(let i=0;i<14;i++){const a=(r()-.5)*2.6,z=(r()-.6)*s*.7,p=v(sin(a)*s*.23*(1-abs(z)/s*.7),H+cos(a)*s*.215*(1-abs(z)/s*.8),z);m.tri(add(p,v(-s*.035,0,0)),add(p,v(s*.035,0,0)),add(p,v(sin(a)*s*.04,s*.012,-s*.13)),tint(q.body,.8+.4*r()),M.cloth,UP)}
 const T=v(0,H+s*.06,-s*.38);if(q.plume)for(let i=0;i<9;i++){const a=(i/8-.5)*1.1;m.line([T,add(T,v(a*s*.2,s*(.34+.1*cos(a*3)),-s*.16)),add(T,v(a*s*.3,s*(.3-.1*abs(a)),-s*.42)),add(T,v(a*s*.32,s*.02,-s*.52))],[s*.03,s*.045,s*.035,s*.006],tint(q.tail,.8+.5*(i%2)),M.cloth,4)}
 else for(let i=-2;i<=2;i++)m.face(add(T,v(i*s*.04-s*.03,0,0)),add(T,v(i*s*.04+s*.03,0,0)),add(T,v(i*s*.085+s*.028,s*(.05-.02*abs(i)),-s*.3)),add(T,v(i*s*.085-s*.028,s*(.05-.02*abs(i)),-s*.3)),tint(q.tail,.86+.12*abs(i)),M.cloth,UP)
 const N=v(0,H+s*.12,s*.3),E=q.long?v(0,H+s*.72,s*.42):q.round?v(0,H+s*.3,s*.22):v(0,H+s*.38,s*.42);m.bone(1)
 if(q.long)m.line([N,add(N,v(0,s*.18,s*.16)),add(N,v(0,s*.4,s*.02)),E],[s*.09,s*.055,s*.045,s*.055],q.head,M.cloth,7);else m.rod(add(N,v(0,-s*.05,-s*.06)),E,s*.15,s*.1,blend(q.body,q.head,.5),9,M.cloth,false)
 if(q.ring)m.rod(add(N,v(0,s*.09,s*.05)),add(N,v(0,s*.12,s*.06)),s*.118,s*.115,0xf0eee6,9,M.cloth)
 const h=q.round?s*.2:q.long?s*.075:s*.115;m.oval(E,h,h*.95,h*1.08,q.head,10,7,M.cloth);if(q.round){m.oval(add(E,v(0,0,h*.6)),h*.8,h*.8,h*.45,tint(q.head,1.3),10,6,M.cloth);for(const e of [-1,1])m.rod(add(E,v(e*h*.55,h*.6,0)),add(E,v(e*h*.8,h*1.3,0)),h*.2,h*.03,q.wing,5,M.cloth)}
 const B=add(E,v(0,-h*.1,h*.9));if(q.flat){m.loft([[0,h*.55,h*.2],[s*.16,h*.62,h*.12]].map(([y,a,b])=>[y,a,b]),q.beak,6,M.metal)&&0;m.box(add(B,v(0,0,s*.08)),h*1,h*.34,s*.17,q.beak,M.metal)}else m.rod(B,add(B,v(0,q.soar?-h*.5:-h*.12,q.long?s*.3:h*1.25)),h*.36,h*.03,q.beak,6,M.metal)
 for(const e of [-1,1]){m.oval(add(E,v(e*h*(q.round?.4:.84),h*.24,h*(q.round?.95:.36))),h*(q.round?.26:.18),h*(q.round?.28:.2),h*.12,q.round?0xf0b030:0x14100e,6,4,q.round?M.glow:M.metal);if(q.round)m.oval(add(E,v(e*h*.4,h*.24,h*1.06)),h*.12,h*.14,h*.06,0x100c0a,5,3,M.metal)}
 if(q.comb){for(let i=0;i<4;i++)m.oval(add(E,v(0,h*(.95+.3*sin(i+.6)),h*(.6-i*.42))),q.comb*.35,q.comb,q.comb*.6,0xc02f26,6,4,M.skin);m.oval(add(E,v(0,-h*1.1,h*.8)),q.comb*.4,q.comb*1.1,q.comb*.5,0xc02f26,6,4,M.skin)}
 for(const e of [-1,1]){
  m.bone(e<0?2:3);const R=v(e*s*.2,H+s*.08,s*.12)
  if(!open){m.oval(add(R,v(e*s*.035,-s*.05,-s*.16)),s*.055,s*.15,s*.3,q.wing,9,6,M.cloth);for(let i=0;i<4;i++){const p=add(R,v(e*s*.07,-s*(.04+.05*i),-s*.26));m.tri(add(p,v(0,s*.05,0)),add(p,v(0,-s*.03,0)),add(p,v(-e*s*.03,-s*.01,-s*.26)),tint(q.wing,.74+.16*i),M.cloth,v(e,0,0))}}
  else{const L=s*(q.soar?1.45:q.long?1.35:1.15),P=[[0,0,s*.17],[.3,s*.05,s*.2],[.62,s*.02,s*.15],[1,-s*.04,-s*.04]],back=[-s*.2,-s*.23,-s*.24,-s*.16];for(let i=1;i<4;i++){const a=P[i-1],b=P[i],p=(q2,z)=>add(R,v(e*q2[0]*L,q2[1],z));for(const [n,c] of [[UP,1],[v(0,-1,0),1.2]])m.face(p(a,a[2]),p(b,b[2]),add(p(b,back[i]),v(0,n.y*.004,0)),add(p(a,back[i-1]),v(0,n.y*.004,0)),tint(q.wing,c*(.95+.1*i)),M.cloth,n)}
   for(let i=0;i<6;i++){const f=.55+i*.09,p=add(R,v(e*f*L,-s*.02*i*.3,-s*.18));m.tri(add(p,v(-s*.05,0,s*.08)),add(p,v(s*.05,0,s*.08)),add(p,v(e*s*(.05+.05*i),0,-s*(.2-.02*i))),tint(q.wing,.7+.08*i),M.cloth,UP)}}
  m.bone(e<0?4:5);const L0=v(e*s*.1,H-s*.17,s*.02),F=v(e*s*.1,.01,s*.05),w=max(.004,s*.022);if(!q.flat||1){m.rod(L0,mix(L0,F,.5).add(v(0,0,-s*.04)),w*1.5,w,q.leg,5,M.wood);m.rod(mix(L0,F,.5).add(v(0,0,-s*.04)),F,w,w*.8,q.leg,5,M.wood);for(const a of [-.5,0,.5])m.rod(F,add(F,v(sin(a)*s*.13,0,cos(a)*s*.13)),w*.8,w*.3,q.leg,4,M.wood);m.rod(F,add(F,v(0,0,-s*.07)),w*.8,w*.3,q.leg,4,M.wood);if(q.flat)m.tri(F,add(F,v(-s*.07,0,s*.12)),add(F,v(s*.07,0,s*.12)),q.leg,M.wood,UP)}
 }
 cache.set(key,m.pack());return m
}
// What is left of a bird, on the same six bones.
export function birdBones(k){
 const key=k+'bones';if(cache.has(key))return cache.get(key)
 const q=fowl[k],s=q.s,m=new Mesh(),J=fitted(k)?.frame,V=a=>v(...a),H=q.long?s*1.05:q.flat?s*.3:s*.52,r=rng(k.length*31),c=()=>tint(0xe0d6bc,.86+.18*r()),N=J?V(J.neck):v(0,H+s*.12,s*.3),E=add(N,v(0,s*(q.long?.6:.26),s*.12)),T=v(0,H+s*.04,-s*.3),w=max(.0035,s*.02)
 m.bone(0).line([T,v(0,H+s*.1,-s*.1),v(0,H+s*.12,s*.12),N],w*1.5,c(),M.rock,6);m.face(v(0,H-s*.2,s*.22),v(0,H-s*.02,s*.26),v(0,H-s*.02,-s*.05),v(0,H-s*.14,-s*.05),c(),M.rock,v(1,0,0));m.face(v(0,H-s*.14,-s*.05),v(0,H-s*.02,-s*.05),v(0,H-s*.02,s*.26),v(0,H-s*.2,s*.22),c(),M.rock,v(-1,0,0))
 for(let i=0;i<6;i++)for(const e of [-1,1]){const z=s*(.22-.075*i),p=[];for(let j=0;j<=5;j++){const a=j/5*2.7;p.push(v(e*s*.17*sin(a),H+s*.1-s*.13*(1-cos(a)),z-s*.02*j))}m.line(p,w*.55,c(),M.rock,4)}
 m.oval(v(0,H,-s*.2),s*.1,s*.07,s*.12,c(),7,5,M.rock)
 m.bone(1).line([N,mix(N,E,.5).add(v(0,0,-s*.05)),E],w*1.2,c(),M.rock,5);const h=q.round?s*.13:q.long?s*.055:s*.075;m.oval(E,h,h*.95,h*1.1,c(),9,6,M.rock);m.rod(add(E,v(0,-h*.1,h*.7)),add(E,v(0,-h*.3,q.long?s*.32:h*2.4)),h*.4,h*.04,q.beak,6,M.metal);for(const e of [-1,1])m.oval(add(E,v(e*h*.72,h*.15,h*.3)),h*.32,h*.34,h*.3,0x1d1713,6,4,M.black)
 for(const e of [-1,1]){const R=J?V(J.wings[e<0?0:1]):v(e*s*.2,H+s*.08,s*.12),b=add(R,v(e*s*.06,-s*.1,-s*.2)),d=add(R,v(e*s*.08,-s*.02,s*.04));m.bone(e<0?2:3).line([R,b,d,add(d,v(0,-s*.06,-s*.2))],w,c(),M.rock,5);const L=J?V(J.legs[e<0?0:1]):v(e*s*.1,H-s*.17,s*.02),F=v(L.x,.01,L.z+s*.03),K=mix(L,F,.5).add(v(0,0,-s*.06));m.bone(e<0?4:5).line([L,K,F],w,c(),M.rock,5);for(const a of [-.5,0,.5])m.rod(F,add(F,v(sin(a)*s*.13,0,cos(a)*s*.13)),w*.7,w*.3,c(),4,M.rock)}
 cache.set(key,m.pack());return m
}
export function birdPose(k,a,t){
 const q=fowl[k],s=q.s,J=fitted(k)?.frame,V=a=>v(...a),H=q.long?s*1.05:q.flat?s*.3:s*.52,ph=(a.stride||0)*TAU,go=a.gait||0,air=a.air||0,peck=a.graze||0,fl=air?sin(t*(q.soar?2.2:q.s<.2?22:11)+a.seed):0,glide=q.soar?.25:a.glide||0
 const base=mul(at(v(a.x,a.y,a.z),a.yaw),at(v(0,air?0:.01*s*sin(ph*2)*go,0),0,(a.pitch||0)+(peck&&!air?.42*peck*(q.long?.5:1):0),a.bank||0)),N=J?V(J.neck):v(0,H+s*.12,s*.3)
 const pk=peck*(q.long?1.5:.95)*(.75+.25*sin(t*9+a.seed)),head=mul(base,mul(at(add(N,v(0,0,air?0:s*.05*sin(ph*2)*go)),(a.turn||0)+(peck?0:.35*sin(t*.9+a.seed)*(1-go)),air?-.15:pk),at(scale(N,-1))))
 const out=[base,head];for(const e of [-1,1]){const R=J?V(J.wings[e<0?0:1]):v(e*s*.2,H+s*.08,s*.12);out.push(mul(base,mul(at(R,0,0,air?e*(.12+fl*(1-glide)*.95):-e*(a.flutter||0)*abs(sin(t*18))*.8),at(scale(R,-1)))))}
 for(const e of [-1,1]){const L=J?V(J.legs[e<0?0:1]):v(e*s*.1,H-s*.17,s*.02);out.push(mul(base,mul(at(L,0,air?1.15:go*.6*sin(ph+(e>0?PI:0))+(a.swim?.9:0)),at(scale(L,-1)))))}
 return out
}
let frogM
export function frog(){if(frogM)return frogM;const m=frogM=new Mesh();m.oval(v(0,.035,0),.04,.03,.055,0x5f8a3a,9,6,M.skin);m.oval(v(0,.028,.01),.036,.022,.045,0xd8d49a,8,5,M.skin);for(const e of [-1,1]){m.oval(v(e*.022,.062,.032),.012,.012,.012,0x7fa04a,6,4,M.skin);m.oval(v(e*.027,.064,.038),.007,.007,.006,0x1a140c,5,3,M.metal);m.line([v(e*.03,.03,-.03),v(e*.065,.035,.0),v(e*.05,.008,-.04),v(e*.075,.006,.01)],[.013,.011,.007,.005],0x567f34,M.skin,5);m.line([v(e*.03,.028,.03),v(e*.045,.012,.045),v(e*.05,.004,.06)],[.008,.006,.004],0x567f34,M.skin,5)}return m.pack()}
let fishM
export function trout(){if(fishM)return fishM;const m=fishM=new Mesh();for(const [z,w,h,c] of [])0;const ring=[[-.17,.004,.014],[-.1,.016,.034],[0,.026,.05],[.09,.024,.042],[.15,.012,.02],[.17,.004,.006]],n=8;ring.forEach(([z,w,h],j)=>{for(let i=0;i<=n;i++){const a=TAU*i/n,c=blend(0x4a5a3c,0xd8d2b4,smooth(.2,-.7,cos(a))),s=sin(z*140+a*3)>.6&&cos(a)>-.2?.55:1;m.vertex(v(sin(a)*w,cos(a)*h,z),v(sin(a),cos(a),0),tint(c,s),M.metal);if(i&&j){const q=m.count-1,k=n+1;m.i.push(q-k-1,q-1,q,q-k-1,q,q-k)}}});m.tri(v(0,0,-.16),v(0,.055,-.24),v(0,-.055,-.24),0x7a6a44,M.cloth,v(1,0,0));m.tri(v(0,.045,.03),v(0,.085,-.02),v(0,.042,-.05),0x7a6a44,M.cloth,v(1,0,0));for(const e of [-1,1])m.oval(v(e*.012,.008,.135),.005,.007,.007,0x12100c,5,3,M.metal);return m.pack()}
