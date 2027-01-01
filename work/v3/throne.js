import {v,at,add,sub,sin,cos,abs,min,max,lerp,clamp,floor,hypot,atan2,PI,TAU,tint,rng,rgb,Z,UP} from './core'
import {Mesh,MAT as M} from './mesh'
import {SKIN as S,face,block,turned,beam} from './masonry'
import {lion,lionBanner} from './stronghold'
import {column,hearth,ringLight,wick} from './banquet'
import {drop} from './sink'
import * as G from './goods'
// The throne hall, after the user's picture: a nave under a ribbed vault, open
// galleries over the side rooms, stained glass, a throne under a canopy and a
// stair on either side of it that leads up to the galleries.
export const NAVE={x:5.46,z:9.5,spring:6.9,rise:3.2,top:10.12,gallery:5.3,back:9.3,roof:8.12,fire:.1}
export const STAIRS={x0:2.35,x1:7.95,z0:-9.38,z1:-7.9,y0:.84}
export const DAIS=Array.from({length:7},(_,i)=>{const k=6-i;return {w:4.7+.52*k,z1:-7.3+.26*k,y:.12*(i+1)}})
const {x:X,z:D,spring:SP,rise:RI,gallery:GF}=NAVE,half=PI/2
const stone=0xada69b,pale=0xc0b8aa,dark=0x77706a,gold=0xd9a23e,oak=0x65422a,walnut=0x553420,board=0x85562f,red=0x8e1c26,deep=0x5a0f18,iron=0x4a4852,steel=0xa9adb4
export const piers=[7.2,2.4,-2.2,-7],edges=[D,...piers,-D]
export const BAYS=[4.8,.1,-4.6]
const doors=[5.2,-4.6]
export const stairAt=x=>lerp(STAIRS.y0,GF,clamp((abs(x)-STAIRS.x0)/(STAIRS.x1-STAIRS.x0)))
// The line of the vault from wall to wall, 0 at the springing and 1 at the crown.
const vault=u=>max(0,1-abs(u)**2.1)**.62
const bayOf=z=>{for(let i=0;i<5;i++)if(z<=edges[i]&&z>=edges[i+1])return [edges[i],edges[i+1]];return [edges[4],edges[5]]}
const wallTop=z=>{const [a,b]=bayOf(z);return SP+RI*vault((z-(a+b)/2)/((a-b)/2))}
// ------------------------------------------------------------- stonework
// A wall in its own frame, x from a to b, up to top(x). Every gap is
// {o, w, lo, hi(x)}. Cut into panes small enough to take the light.
export function skin(m,a,b,lo,top,gaps,c,s,q){
 const cuts=new Set([a,b]);for(const g of gaps)for(const x of [g.o-g.w,g.o+g.w])if(x>a&&x<b)cuts.add(x)
 const E=[...cuts].sort((x,y)=>x-y)
 const pane=(x0,x1,l,h)=>{const l0=l(x0),l1=l(x1),h0=h(x0),h1=h(x1);if(max(h0-l0,h1-l1)<.02)return;const n=max(1,Math.round(max(h0-l0,h1-l1)/q));for(let j=0;j<n;j++)face(m,[v(x0,lerp(l0,h0,j/n),0),v(x1,lerp(l1,h1,j/n),0),v(x1,lerp(l1,h1,(j+1)/n),0),v(x0,lerp(l0,h0,(j+1)/n),0)],c,s,Z,{size:2.6})}
 for(let i=1;i<E.length;i++){const l=E[i-1],r=E[i],mid=(l+r)/2,own=gaps.filter(g=>mid>g.o-g.w&&mid<g.o+g.w).sort((p,q)=>p.lo-q.lo),n=max(1,Math.ceil((r-l)/(own.length?q*.42:q)))
  for(let k=0;k<n;k++){const x0=lerp(l,r,k/n),x1=lerp(l,r,(k+1)/n);let from=()=>lo;for(const g of own){pane(x0,x1,from,()=>g.lo);from=x=>g.hi(clamp(x,g.o-g.w,g.o+g.w))}pane(x0,x1,from,top)}}
}
export const gap=(o,w,lo,spring,k=1.05)=>({o,w,lo,spring,k,hi:x=>spring+w*k*Math.sqrt(max(0,1-((x-o)/w)**2))})
// Dressed stones round a gap, and the inside of the wall behind it.
export function frame(m,g,far,depth=.44,band=.24){
 const {o,w,lo,spring,k}=g,n=far?6:13
 for(let i=0;i<n;i++){const t=(i+.5)*PI/n;m.local(at(v(o+cos(t)*(w+band/2),spring+sin(t)*(w*k+band/2),.05),0,0,t-half),()=>block(m,v(),w*PI/n+.02,band,.14,tint(pale,.88+.2*(i%2)),S.ashlar,{shift:i*.23,skip:'b'}))}
 if(spring-lo>.3)for(const e of [-1,1]){const h=spring-lo,c=max(1,Math.round(h/.5));for(let i=0;i<c;i++)block(m,v(o+e*(w+band/2),lo+h*(i+.5)/c,.05),band+.02,h/c-.012,.14,tint(pale,.88+.2*(i%2)),S.ashlar,{shift:i*.31,skip:'b'})}
 if(!depth)return
 for(const e of [-1,1])face(m,[v(o+e*w,lo,0),v(o+e*w,lo,-depth),v(o+e*w,spring,-depth),v(o+e*w,spring,0)],tint(stone,.92),S.ashlar,v(-e,0,0))
 for(let i=0;i<n;i++){const P=(t,z)=>v(o+cos(t)*w,spring+sin(t)*w*k,z),a=i*PI/n,b=(i+1)*PI/n,c=(a+b)/2;face(m,[P(a,0),P(b,0),P(b,-depth),P(a,-depth)],tint(stone,.92),S.ashlar,v(-cos(c),-sin(c),0))}
}
// Turned stone balusters between a plinth and a rail. y(x) lets it climb a stair.
function balustrade(m,a,b,y,z,far){
 const n=far?2:max(2,Math.round((b-a)/.3)),bar=(h,w,d,c)=>{for(let i=0,k=far?1:max(1,Math.round((b-a)/1.2));i<k;i++){const x0=lerp(a,b,i/k),x1=lerp(a,b,(i+1)/k);beam(m,v(x0,y(x0)+h,z),v(x1,y(x1)+h,z),w,d,c,S.ashlar,Z)}}
 bar(.07,.14,.24,tint(pale,.92));bar(.93,.15,.3,pale)
 if(far){for(let i=0;i<5;i++){const x=lerp(a,b,(i+.5)/5);block(m,v(x,y(x)+.5,z),.1,.74,.1,pale,S.ashlar,{skip:'tu'})}return}
 for(let i=0;i<n;i++){const x=lerp(a,b,(i+.5)/n);turned(m,v(x,y(x)+.13,z),[[0,.075],[.06,.05],[.2,.074],[.36,.038],[.6,.06],[.74,.07]],6,tint(pale,.92+.12*(i%2)),S.ashlar,{caps:false})}
}
// ------------------------------------------------------------- the vault
function ceiling(m,far){
 const n=far?6:12,u0=2.4,put=(P,N,c)=>{const j=m.count;for(const [p,a,b] of P)m.vertex(p,N,c,S.ashlar.k,a/u0,b/u0);m.i.push(j,j+1,j+2,j,j+2,j+3)}
 // How far one has walked along the curve, so the courses stay even.
 const walk=(w)=>{const l=[0];for(let i=1;i<=n;i++){const a=-1+2*(i-1)/n,b=-1+2*i/n;l.push(l[i-1]+hypot((b-a)*w,RI*(vault(b)-vault(a))))}return l},lx=walk(X)
 for(let b=0;b<5;b++){const zc=(edges[b]+edges[b+1])/2,w=(edges[b]-edges[b+1])/2,lz=walk(w)
  for(let i=0;i<n;i++){const a=-1+2*i/n,e=-1+2*(i+1)/n,ha=SP+RI*vault(a),he=SP+RI*vault(e)
   for(const s of [-1,1])for(let k=0;k<2;k++){
    const f=(t,q)=>s*lerp(abs(t),1,q/2),c=tint(stone,.94+.1*((i+k+b)%2))
    // One field runs along the hall, the other out to the window.
    {const N=v(-(he-ha),(e-a)*X,0).normalize().multiplyScalar(-1);put([[a,ha,k,0],[e,he,k,1],[e,he,k+1,1],[a,ha,k+1,0]].map(([t,h,q,j])=>[v(t*X,h,zc+f(t,q)*w),zc+f(t,q)*w,lx[i+j]]),N,c)}
    {const N=v(0,(e-a)*w,-(he-ha)).normalize().multiplyScalar(-1);put([[a,ha,k,0],[e,he,k,1],[e,he,k+1,1],[a,ha,k+1,0]].map(([t,h,q,j])=>[v(f(t,q)*X,h,zc+t*w),f(t,q)*X,lz[i+j]]),N,c)}
   }}
  const rib=(p,q,w,d)=>{const k=far?8:13;let l=null;for(let i=0;i<=k;i++){const u=-1+2*i/k,x=v(lerp(p.x,q.x,i/k),SP+RI*vault(u)-.07,lerp(p.z,q.z,i/k));if(l)beam(m,l,x,w,d,tint(pale,.9+.14*(i%2)),S.ashlar,UP);l=x}}
  const z0=edges[b]-(b?0:.1),z1=edges[b+1]+(b<4?0:.1);rib(v(-X,0,z0),v(X,0,z1),.17,.2);rib(v(X,0,z0),v(-X,0,z1),.17,.2);if(b)rib(v(-X,0,z0),v(X,0,z0),.36,.32)
  // The crown of each bay carries a carved boss.
  m.local(at(v(0,SP+RI-.2,zc),0,PI),()=>{turned(m,v(),[[-.1,.24],[.02,.27],[.08,.2],[.14,.08]],far?7:14,pale,S.ashlar);if(!far)for(let i=0;i<6;i++){const a=i*TAU/6;m.oval(v(sin(a)*.16,.09,cos(a)*.16),.055,.035,.055,gold,6,4,M.metal)}})
 }
 for(let i=0;i<(far?4:14);i++)block(m,v(0,SP+RI-.07,lerp(D,-D,(i+.5)/(far?4:14))),.17,.18,2*D/(far?4:14),tint(pale,.9+.14*(i%2)),S.ashlar)
}
// ------------------------------------------------------------- stained glass
const tints=[0xcfe3f2,0x9cc4ee,0xf0d9a2,0xe9a6b4,0xb9a2e6,0xf4ecd8,0x7fa6e4,0xeec06a,0xd2718a,0xa9dcc6]
const mixed=(i,j,s)=>{const x=sin(i*127.1+j*311.7+s*74.7)*43758.5;return x-floor(x)}
// The colour of the pane at a place on the window, for the glass and for its light on the floor.
const shade=(X,Y,w,h,s)=>{const i=floor(X/w*8+50),j=floor(Y/w*8+50),edge=abs(X)>w*.41,q=mixed(i,j,s);if(edge)return j%2?0x4a72c8:0xd8a23c;const r=hypot(X,Y-h*.28)/(w*.34);if(r<1)return r<.42?0xfff2c4:[0xd0506a,0x4f79d2][floor((atan2(Y-h*.28,X)+PI)/TAU*8)%2];return tints[floor(q*10)]}
const lead=0x26252c
export function lancet(m,x,y,z,yaw,w,h,seed,far){m.local(at(v(x,y,z),yaw),()=>{
 // Two lights and a small rose above, in a stone frame. y is the middle of the straight part.
 const a=w/2,P=w*.95,A=X=>h/2+P*Math.sqrt(max(0,1-(abs(X)/a)**1.5)),q=far?.2:.15,n=Math.round(w/q),k=Math.ceil((h+P)/q)
 for(let i=0;i<8;i++){const x0=-a+i*w/8,x1=x0+w/8;m.face(v(x0,-h/2,0),v(x1,-h/2,0),v(x1,A(x1),0),v(x0,A(x0),0),lead,M.rock,Z)}
 // Lozenges in lead.
 for(let i=0;i<=n;i++)for(let j=0;j<=k*2;j++){const X=-a+(i+(j%2)/2)*w/n,Y=-h/2+j*q/2;if(abs(X)>a-q*.3||Y<-h/2+q*.4||Y>A(X)-q*.35)continue;const u=w/n*.45,t=q*.45;m.face(v(X-u,Y,.012),v(X,Y-t,.012),v(X+u,Y,.012),v(X,Y+t,.012),tint(shade(X,Y,w,h,seed),.62+.3*mixed(i,j,seed+3)),M.glow,Z)}
 const c=11;let l=v(-a-.05,h/2,.05);for(let i=1;i<=c;i++){const X=lerp(-a-.05,a+.05,i/c),p=v(X,A(clamp(X,-a,a))+.05,.05);beam(m,l,p,.17,.24,tint(pale,.9+.15*(i%2)),S.ashlar);l=p}
 for(const s of [-1,1])block(m,v(s*(a+.07),0,.05),.17,h,.24,pale,S.ashlar);block(m,v(0,-h/2-.08,.1),w+.5,.16,.36,pale,S.ashlar)
 block(m,v(0,-.02,.03),.055,h+.1,.08,pale,S.ashlar)
 if(!far)for(const s of [-1,1]){let p=v(s*a,h/2-.12,.03);for(let i=1;i<=5;i++){const t=i*PI/5,e=v(s*(a/2+a/2*cos(t)),h/2-.12+a*.62*sin(t),.03);m.beam(p,e,.05,.07,pale,M.rock);p=e}}
})}
export function rose(m,x,y,z,yaw,R,far){m.local(at(v(x,y,z),yaw),()=>{
 const n=12;turned(m,v(0,0,-.02),[[0,.01]],3,lead,S.ashlar,{caps:false});m.local(at(v(),0,half),()=>m.rod(v(0,-.04,0),v(0,0,0),R,R,lead,24,M.rock))
 const cell=(r0,r1,a0,a1,c)=>{const P=(r,a)=>v(sin(a)*r,cos(a)*r,.014),d=.02/r1;m.face(P(r0,a0+d),P(r0,a1-d),P(r1-.02,a1-d),P(r1-.02,a0+d),c,M.glow,Z)}
 for(let i=0;i<n;i++){const a=i*TAU/n,b=a+TAU/n,m1=(a+b)/2;cell(.1*R,.3*R,a,b,i%2?0xfff2c4:0xeec06a);for(const [p,q,o] of [[a,m1,0],[m1,b,1]]){cell(.34*R,.6*R,p,q,tint([0x5a86dc,0xd0506a,0x8a6ad0][(i+o)%3],.9));cell(.64*R,.9*R,p,q,tint(tints[(i*3+o*5)%10],.85))}
  if(!far)m.beam(v(sin(a)*.3*R,cos(a)*.3*R,.04),v(sin(a)*.92*R,cos(a)*.92*R,.04),.04,.07,pale,M.rock)}
 for(const [q,w] of [[.32,.05],[.62,.045],[1,.2]])for(let i=0;i<24;i++){const a=i*TAU/24,b=a+TAU/24,P=t=>v(sin(t)*R*q,cos(t)*R*q,.05);beam(m,P(a),P(b),w,w>.1?.22:.08,tint(pale,.9+.14*(i%2)),S.ashlar)}
})}
// Where daylight comes in: x, y, z, yaw, width, height of the straight part.
const high=[4.8,.1,-4.6].map((z,i)=>[z,i])
const lights=[...[-1,1].flatMap(s=>high.map(([z,i])=>[s*(X-.05),8.62,z,-s*half,.95,.72,i+s*3+5])),...[-1,1].map(s=>[s*3.75,6.95,-D+.05,0,.92,1.5,9+s])]
const upper=[-1,1].flatMap(s=>BAYS.map((z,i)=>[s*(NAVE.back-.05),6.55,z,-s*half,.86,1.15,20+i+s*4]))
export const shine=[lights[3],lights[4],lights[5]]
// ------------------------------------------------------------- hangings and arms
export function crest(m,k,c,mat=M.metal,flip=1){for(const [a,b,e] of lion){const P=([x,y])=>v(x*k*flip,y*k,0);m.tri(P(a),P(b),P(e),c,mat,Z)}}
const plate=(m,w,h,c,s=null,z=0,depth=.05)=>{const p=[[-.5,.5],[.5,.5],[.5,.02],[.4,-.24],[.2,-.42],[0,-.54],[-.2,-.42],[-.4,-.24],[-.5,.02]].map(([x,y])=>v(x*w,y*h,z+depth));if(s)face(m,p,c,s,Z);else{const j=m.count;for(const q of p)m.vertex(q,Z,c,M.metal);for(let i=1;i<p.length-1;i++)m.i.push(j,j+i,j+i+1)}for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];m.face(v(a.x,a.y,z),v(b.x,b.y,z),b,a,tint(gold,.8),M.metal)}}
export const shieldOnWall=(m,x,y,z,yaw,k,a,b)=>m.local(at(v(x,y,z),yaw,-.06,0,k),()=>{plate(m,.62,.78,0x6a6258);plate(m,.54,.69,a,null,.035,.03);m.face(v(-.27,.0,.07),v(0,.0,.07),v(0,.345,.07),v(-.27,.345,.07),b,M.metal,Z);m.face(v(0,-.3,.07),v(.2,-.18,.07),v(.27,0,.07),v(0,0,.07),b,M.metal,Z);m.oval(v(0,0,.07),.06,.06,.05,gold,10,5,M.metal)})
// A picture woven in wool: two lions at a tree, in a wide patterned border.
function tapestry(m,x,y,z,yaw,w,h,ground,far){m.local(at(v(x,y,z),yaw),()=>{
 const N=far?4:14,wave=t=>.035*sin(t*21)+.05,strip=(x0,x1,y0,y1,c,s,o)=>{for(let i=0;i<N;i++){const a=lerp(-w/2,w/2,i/N),b=lerp(-w/2,w/2,(i+1)/N),l=max(a,x0),r=min(b,x1);if(r-l<.001)continue;const P=(X,Y)=>v(X,Y,wave(X/w+.5)*(1-Y/h*.8)+o);face(m,[P(l,y0),P(r,y0),P(r,y1),P(l,y1)],c,s,Z)}}
 strip(-w/2,w/2,-h/2,h/2,tint(gold,.8),S.jacquard,0);strip(-w/2+.05,w/2-.05,-h/2+.05,h/2-.05,0x6e1a22,S.jacquard,.008);strip(-w/2+.24,w/2-.24,-h/2+.24,h/2-.24,tint(gold,.85),S.velvet,.016);strip(-w/2+.27,w/2-.27,-h/2+.27,h/2-.27,ground,S.velvet,.022)
 if(!far){for(const s of [-1,1])m.local(at(v(s*w*.2,-.02,.125)),()=>crest(m,h*.21,0xd8b25a,M.cloth,-s));m.box(v(0,-h*.12,.125),.06,h*.34,.004,0x7a5630,M.cloth);for(let i=0;i<9;i++){const a=i*2.4,r=.055*Math.sqrt(i);m.local(at(v(sin(a)*r*1.7,h*.17+cos(a)*r*1.7,.13+i*.001)),()=>m.face(v(-.09,0,0),v(0,-.07,0),v(.09,0,0),v(0,.07,0),tint(0x6f9a50,.7+.08*i),M.cloth,Z))}for(let i=0;i<7;i++){const X=(i-3)*w*.1,k=.03+.012*(i%2);m.face(v(X-k,-h*.31,.125),v(X,-h*.31-k,.125),v(X+k,-h*.31,.125),v(X,-h*.31+k,.125),i%2?0xc4506a:0xe8dcb4,M.cloth,Z)}
  for(let i=0;i<Math.round(w/.07);i++)m.box(v(-w/2+(i+.5)*.07,-h/2-.04,wave((i+.5)*.07/w)*1.4),.022,.09,.01,tint(gold,.7+.2*(i%2)),M.cloth);for(let i=0;i<7;i++)m.box(v(lerp(-w/2+.1,w/2-.1,i/6),h/2+.03,.07),.05,.12,.03,0x6e1a22,M.cloth)}
 m.rod(v(-w/2-.16,h/2+.08,.07),v(w/2+.16,h/2+.08,.07),.03,.03,walnut,8,M.wood);for(const s of [-1,1])m.oval(v(s*(w/2+.19),h/2+.08,.07),.055,.055,.055,gold,8,5,M.metal)
})}
// ------------------------------------------------------------- rugs
export function rug(m,x,z,w,l,field,far,h=.02){m.local(at(v(x,h,z)),()=>{
 const flat=(a,b,c,d,col,y,s=S.jacquard)=>{const n=far?1:max(1,Math.round((d-c)/.8)),k=far?1:max(1,Math.round((b-a)/.8));for(let i=0;i<n;i++)for(let j=0;j<k;j++){const x0=lerp(a,b,j/k),x1=lerp(a,b,(j+1)/k),z0=lerp(c,d,i/n),z1=lerp(c,d,(i+1)/n);face(m,[v(x0,y,z1),v(x1,y,z1),v(x1,y,z0),v(x0,y,z0)],col,s,UP)}}
 let y=0;for(const [q,c,s] of [[0,0x5b1a1e],[.09,0xb58a4a],[.13,0x2c2a3c],[.33,0xb58a4a],[.37,field]]){flat(-w/2+q,w/2-q,-l/2+q,l/2-q,c,y,s);y+=.004}
 if(far)return
 const dia=(X,Q,a,b,c,y)=>m.face(v(X-a,y,Q),v(X,y,Q+b),v(X+a,y,Q),v(X,y,Q-b),c,M.cloth,UP)
 // A chain of lozenges in the border, medallions down the middle.
 for(const [L,along] of [[l,true],[w,false]]){const n=Math.round((L-.4)/.4);for(let i=0;i<=n;i++){const t=-L/2+.23+i*(L-.46)/n;for(const s of [-1,1]){const X=along?s*(w/2-.23):t,Q=along?t:s*(l/2-.23);dia(X,Q,.075,.075,i%2?0xc99a52:0xa03036,y);dia(X,Q,.032,.032,i%2?0x7a1c24:0xe4cf9a,y+.003)}}}
 const n=max(1,Math.round((l-.9)/1.15)),a=min(.5,w/2-.55),b=(l-.9)/n/2;for(let i=0;i<n;i++){const Q=-l/2+.45+(2*i+1)*b;dia(0,Q,a,b*.96,0xb58a4a,y);dia(0,Q,a*.9,b*.86,0x2c2a3c,y+.003);dia(0,Q,a*.6,b*.6,0xa8323a,y+.006);dia(0,Q,a*.3,b*.3,0xe4cf9a,y+.009);for(const s of [-1,1])for(const e of [-1,1]){dia(s*(w/2-.52),Q+e*b*.62,.11,.15,0xb58a4a,y);dia(s*(w/2-.52),Q+e*b*.62,.07,.1,0x34475a,y+.003)}}
 // Wide rugs are strewn with small flowers on winding stems.
 if(w>2.6)for(const e of [-1,1])for(let i=0,k=Math.round((l-1)/.34);i<k;i++)for(const c of [0,1]){const Q=-l/2+.62+(i+.5*c)*(l-1.24)/(k-.5),X=e*(w/2-.74-.34*c);if(abs(X)<a+.06)continue;dia(X,Q,.062,.062,[0xd8b878,0xb8424a,0x4a5f78][(i+c)%3],y+.001);dia(X,Q,.026,.026,0x2c2a3c,y+.004);for(const t of [-1,1])dia(X+t*.1,Q+.09,.03,.045,0x6f7a4a,y+.001)}
 for(let i=0,k=Math.round(w/.055);i<k;i++)for(const s of [-1,1]){const X=-w/2+(i+.5)*w/k,Q=s*(l/2);m.face(v(X-.011,-.003,Q),v(X+.011,-.003,Q),v(X+.008,-.003,Q+s*.085),v(X-.008,-.003,Q+s*.085),tint(0xd8c79c,.8+.25*(i%2)),M.cloth,UP)}
})}
// ------------------------------------------------------------- the throne
function seat(m,far){
 // Its own frame: the floor of the dais at 0, facing +z.
 block(m,v(0,.07,.06),1.12,.14,1.02,tint(walnut,1.1),S.beam,{grain:'x'});block(m,v(0,.32,.02),.86,.36,.74,tint(gold,.62),S.beam,{grain:'x'});block(m,v(0,.52,.02),.94,.06,.82,gold,S.iron)
 cushion(m,v(0,.585,.04),.8,.13,.7,red)
 // The back rises to a pointed gable between two pinnacles.
 block(m,v(0,1.18,-.36),.86,1.3,.1,tint(gold,.6),S.beam,{grain:'y'});face(m,[v(-.33,.64,-.3),v(.33,.64,-.3),v(.33,1.62,-.3),v(0,1.98,-.3),v(-.33,1.62,-.3)],red,S.velvet,Z)
 m.tri(v(-.46,1.82,-.32),v(.46,1.82,-.32),v(0,2.34,-.32),gold,M.metal,Z);m.tri(v(.46,1.82,-.41),v(-.46,1.82,-.41),v(0,2.34,-.41),gold,M.metal,v(0,0,-1))
 for(const s of [-1,1]){m.beam(v(s*.47,1.8,-.36),v(0,2.36,-.36),.07,.14,gold,M.metal);if(!far)for(let i=1;i<5;i++)m.oval(v(s*lerp(.47,0,i/5),lerp(1.8,2.36,i/5)+.055,-.36),.036,.045,.04,gold,6,4,M.metal)
  turned(m,v(s*.47,.14,-.36),[[0,.07],[.08,.06],[.12,.045],[1.6,.045],[1.68,.07],[1.76,.07],[2.05,.012]],far?6:9,gold,{k:M.metal,size:1});turned(m,v(s*.47,.14,.36),[[0,.07],[.08,.055],[.12,.045],[.62,.045],[.7,.065]],far?6:9,gold,{k:M.metal,size:1})
  block(m,v(s*.47,.88,0),.11,.07,.8,gold,S.iron);cushion(m,v(s*.47,.93,.0),.1,.05,.56,red);m.oval(v(s*.47,.9,.42),.075,.085,.09,gold,far?6:10,far?4:7,M.metal)
  if(!far){for(let i=0;i<4;i++)m.rod(v(s*.47,.55,-.22+i*.15),v(s*.47,.86,-.22+i*.15),.018,.018,gold,6,M.metal);m.oval(v(s*.36,1.1,-.3),.02,.5,.02,gold,6,6,M.metal)}}
 m.oval(v(0,2.42,-.36),.06,.08,.06,gold,8,6,M.metal);if(!far){m.local(at(v(0,1.4,-.285)),()=>crest(m,.2,gold));for(let i=0;i<5;i++)m.oval(v(-.32+.16*i,.5,.45),.028,.028,.02,[0x9a1f38,0x2f66b0][i%2],7,5,M.metal)}
}
export function cushion(m,p,w,h,d,c){const a=w/2,b=d/2,e=min(h*.6,a*.5),R=[[0,.0],[h*.35,1],[h*.75,.9],[h,.45]];let old=null;for(const [y,k] of [[0,1],[h*.45,1],[h*.85,.86],[h,.6]]){const A=a*(k===1?1:1-(1-k)*.35),B=b*(k===1?1:1-(1-k)*.35),q=[[-A,B],[A,B],[A,-B],[-A,-B]].map(([x,z])=>v(p.x+x,p.y-h/2+y,p.z+z));if(old)for(let i=0;i<4;i++){const j=(i+1)%4;face(m,[old[i],old[j],q[j],q[i]],c,S.velvet)}old=q}face(m,old,c,S.velvet,UP)}
// Cloth gathered in folds between two lines. u runs across, t down.
export function drape(m,P,nu,nt,c,s=S.velvet,to=Z){for(let i=0;i<nu;i++)for(let j=0;j<nt;j++){const a=P(i/nu,j/nt),b=P((i+1)/nu,j/nt),e=P((i+1)/nu,(j+1)/nt),f=P(i/nu,(j+1)/nt);const n=sub(b,a).cross(sub(f,a)).normalize();if(n.dot(to)<0)n.multiplyScalar(-1);face(m,[f,e,b,a],tint(c,.72+.36*abs(n.dot(to))),s,n)}}
function canopy(m,far){
 // Frame of the dais: posts, a gilded cornice, a scalloped valance, tied curtains.
 const w=1.42,z0=-9.36,z1=-8.02,y=.84,T=4.5
 for(const s of [-1,1])for(const z of [z0+.1,z1])turned(m,v(s*w,y,z),[[0,.12],[.14,.12],[.18,.075],[.9,.06],[1,.09],[1.1,.06],[T-y-.5,.052],[T-y-.42,.09],[T-y-.3,.1]],far?7:11,tint(walnut,1.15),S.beam)
 const d=z1-z0;block(m,v(0,T-.12,(z0+z1)/2),2*w+.3,.2,d+.3,tint(walnut,1.2),S.beam,{grain:'x'});block(m,v(0,T+.04,(z0+z1)/2),2*w+.46,.12,d+.46,gold,S.iron);block(m,v(0,T+.16,(z0+z1)/2),2*w+.34,.12,d+.34,tint(gold,.8),S.iron)
 // Fretwork along the top, higher in the middle.
 const front=z1+.2;for(let i=0,n=far?7:17;i<n;i++){const X=lerp(-w-.1,w+.1,(i+.5)/n),h=.12+.34*max(0,1-abs(X)/.75)+(i%2?.05:0),q=(w+.1)/n;m.face(v(X-q*.9,T+.2,front),v(X+q*.9,T+.2,front),v(X+q*.35,T+.2+h,front),v(X-q*.35,T+.2+h,front),gold,M.metal,Z);if(!far)m.oval(v(X,T+.24+h,front),.036,.045,.03,gold,6,5,M.metal)}
 for(const s of [-1,1])turned(m,v(s*(w+.16),T+.2,front-.04),[[0,.06],[.08,.075],[.16,.035],[.24,.055],[.36,.006]],8,gold,{k:M.metal,size:1})
 if(!far)m.local(at(v(0,T+.42,front+.02)),()=>{plate(m,.3,.36,red);m.local(at(v(0,.02,.055)),()=>crest(m,.11,gold))})
 // Valance on three sides.
 const val=(a,b,n)=>{const N=far?n*2:n*8;for(let i=0;i<N;i++){const f=i/N,g=(i+1)/N,L=t=>.4+.17*abs(sin(t*n*PI)),out=t=>.03*sin(t*N*1.3),dir=sub(b,a),nn=v(-dir.z,0,dir.x).normalize(),nr=nn.z<-.1?nn.multiplyScalar(-1):nn,P=(t,h)=>add(v(lerp(a.x,b.x,t),T-.2-h,lerp(a.z,b.z,t)),nr.clone().multiplyScalar(out(t)));face(m,[P(f,L(f)),P(g,L(g)),P(g,0),P(f,0)],tint(red,.9+.16*(i%2)),S.velvet,nr);if(!far){const e=t=>add(P(t,L(t)),nr.clone().multiplyScalar(.012));m.face(add(e(f),v(0,-.05,0)),add(e(g),v(0,-.05,0)),e(g),e(f),gold,M.cloth,nr)}}}
 val(v(-w-.12,0,z1+.17),v(w+.12,0,z1+.17),5);for(const s of [-1,1])val(v(s*(w+.13),0,z1+.17),v(s*(w+.13),0,z0),3)
 // The back cloth with the arms, then the curtains drawn aside.
 face(m,[v(-w,y+.02,z0+.04),v(w,y+.02,z0+.04),v(w,T-.2,z0+.04),v(-w,T-.2,z0+.04)],deep,S.velvet,Z,{size:.9});if(!far)for(let i=0;i<12;i++){const X=-w+.12+i*(2*w-.24)/11;m.box(v(X,(y+T)/2-.08,z0+.055),.02,T-y-.3,.02,tint(deep,.7),M.cloth)}
 m.local(at(v(0,3.62,z0+.09)),()=>{plate(m,.78,.86,red,S.velvet);m.local(at(v(0,.04,.062)),()=>crest(m,.27,gold))})
 for(const s of [-1,1]){
  const fold=(t,u)=>.05*sin(u*PI*(far?4:9)),wide=t=>t<.56?lerp(.78,.2,(t/.56)**1.4):lerp(.2,.42,((t-.56)/.44)**.7),top=T-.24
  drape(m,(u,t)=>v(s*(w-.04-u*wide(t)),lerp(top,y+.03,t),z1-.03+fold(t,u)*(t>.5&&t<.62?.4:1)),far?6:18,far?5:11,red)
  if(!far){const ty=lerp(top,y,.56);m.local(at(v(s*(w-.14),ty,z1-.02)),()=>{for(let i=0;i<10;i++){const a=i*TAU/10,b=a+TAU/10;m.rod(v(sin(a)*.14,0,cos(a)*.1),v(sin(b)*.14,0,cos(b)*.1),.02,.02,gold,5,M.metal)}m.rod(v(0,0,.1),v(0,-.2,.11),.016,.045,gold,7,M.cloth)})}
  drape(m,(u,t)=>v(s*(w+.02)+.03*sin(u*PI*7),lerp(top,y+.03,t),lerp(z1-.05,z0+.05,u)),far?4:12,far?2:4,tint(red,.8))}
}
// ------------------------------------------------------------- armour on a plinth
function armour(m,x,z,yaw,far){m.local(at(v(x,0,z),yaw),()=>{
 const n=far?6:9,me={k:M.metal,size:1},T=(p,rows,c=steel,k=n)=>turned(m,p,rows,k,c,me)
 block(m,v(0,.16,0),.68,.32,.62,stone,S.ashlar);block(m,v(0,.35,0),.76,.07,.7,pale,S.ashlar)
 for(const s of [-1,1]){m.oval(v(s*.12,.43,.06),.06,.05,.14,steel,n,5,M.metal);T(v(s*.12,.42,0),[[0,.05],[.1,.056],[.26,.075],[.38,.056]]);m.oval(v(s*.12,.83,.02),.07,.07,.075,tint(steel,1.1),n,6,M.metal);T(v(s*.115,.86,0),[[0,.065],[.2,.088],[.34,.095]])
  // Pauldron, arm, elbow, gauntlet at the shaft of the halberd or at the side.
  m.oval(v(s*.27,1.68,0),.125,.105,.125,tint(steel,1.08),n,7,M.metal);if(!far)for(const k of [1,2])m.oval(v(s*(.275+.012*k),1.68-.055*k,0),.118,.07,.118,steel,n,6,M.metal)
  m.rod(v(s*.3,1.62,0),v(s*.35,1.36,.03),.058,.052,steel,n,M.metal);m.oval(v(s*.355,1.35,.03),.062,.062,.062,tint(steel,1.1),n,6,M.metal);const h=s>0?v(.36,1.3,.24):v(-.36,1.12,.12);m.rod(v(s*.355,1.35,.03),h,.045,.052,steel,n,M.metal);m.oval(h,.056,.06,.056,tint(steel,.9),n,6,M.metal)}
 // Skirt of plates, cuirass with a ridge, gorget.
 T(v(0,1.1,0),[[0,.215],[.06,.205],[.12,.18],[.2,.16]]);m.local(at(v(0,1.28,0),0,0,0,v(1,1,.8)),()=>T(v(),[[0,.155],[.06,.165],[.2,.225],[.34,.235],[.44,.19],[.5,.1]],tint(steel,1.05)));m.beam(v(0,1.32,.135),v(0,1.66,.18),.02,.02,tint(steel,1.2),M.metal);T(v(0,1.74,0),[[0,.11],[.06,.085],[.1,.08]]);block(m,v(0,1.27,0),.34,.05,.28,0x5a3a24,S.beam)
 // A close helm: skull, comb, visor with slits.
 m.oval(v(0,1.95,0),.115,.145,.135,steel,n,8,M.metal);m.beam(v(0,2.05,-.12),v(0,2.1,.05),.014,.05,tint(steel,1.2),M.metal);T(v(0,1.8,0),[[0,.085],[.1,.11]]);m.loft([[1.86,.03,.03,0,.15],[1.92,.075,.05,0,.115],[1.99,.085,.045,0,.1]],tint(steel,1.12),8,M.metal);for(const s of [-1,1])m.box(v(s*.04,1.985,.147),.055,.011,.012,0x101014,M.metal)
 if(!far){for(let i=0;i<4;i++)m.box(v(-.03+i*.02,1.905,.166),.007,.022,.008,0x101014,M.metal);for(let i=0;i<7;i++)m.oval(v(0,2.12+.025*sin(i*.6),-.02-.055*i),.026,.06-.004*i,.045,tint(red,.9+.07*(i%2)),6,5,M.cloth)}
 m.rod(v(.37,.39,.25),v(.37,2.5,.25),.018,.017,oak,7,M.wood);m.loft([[2.45,.022],[2.55,.03,.012],[2.95,.002,.002]].map(([y,a,b=a])=>[y,a,b,.37,.25]),tint(steel,1.15),6,M.metal);m.face(v(.38,2.28,.25),v(.62,2.2,.25),v(.6,2.56,.25),v(.38,2.46,.25),tint(steel,1.1),M.metal,Z);m.tri(v(.36,2.3,.25),v(.36,2.44,.25),v(.2,2.36,.25),steel,M.metal,Z)
})}
// ------------------------------------------------------------- an iron basket of fire
export function sconce(m,x,y,z,s,far){ // s points to the wall behind it
 m.line([v(x+s*.34,y-.38,z),v(x+s*.18,y-.46,z),v(x,y-.36,z)],[.024,.024,.022],iron,M.metal,6);m.box(v(x+s*.35,y-.34,z),.03,.34,.12,iron,M.metal);m.oval(v(x,y-.34,z),.045,.045,.045,iron,7,5,M.metal)
 m.loft([[y-.34,.03],[y-.24,.05],[y-.2,.11]].map(([h,r])=>[h,r,r,x,z]),iron,far?6:10,M.metal);if(!far)for(let i=0;i<8;i++){const a=i*TAU/8;m.rod(v(x+sin(a)*.1,y-.22,z+cos(a)*.1),v(x+sin(a)*.135,y+.07,z+cos(a)*.135),.009,.008,iron,4,M.metal,false)}
 for(const [h,r] of [[-.1,.116],[.05,.132]])for(let i=0;i<10;i++){const a=i*TAU/10,b=a+TAU/10;m.rod(v(x+sin(a)*r,y+h,z+cos(a)*r),v(x+sin(b)*r,y+h,z+cos(b)*r),.01,.01,iron,3,M.metal,false)}
 for(let i=0;i<4;i++)m.rod(v(x-.06+.04*i,y-.18,z+.03*(i%2)),v(x+.05-.03*i,y-.02,z-.04+.03*i),.028,.02,0x3a2218,5,M.wood)
}
// ------------------------------------------------------------- the hall
function build(m,r,far){
 const q=far?1.6:.72
 // Floor of worn flags, finer where the light of the windows lies.
 {const n=far?6:15,k=far?11:26;for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=lerp(-X,X,i/n),b=lerp(-X,X,(i+1)/n),e=lerp(-D,D,j/k),f=lerp(-D,D,(j+1)/k);face(m,[v(a,.012,f),v(b,.012,f),v(b,.012,e),v(a,.012,e)],0xb0a698,S.ashlar,UP,{size:4})}}
 ceiling(m,far)
 // The two long walls. In the frame of a wall x is s*z.
 for(const s of [-1,1])m.local(at(v(s*X,0,0),-s*half),()=>{
  const at1=z=>s*z,low=doors.map(z=>gap(at1(z),.95,0,2)),arcs=BAYS.filter(z=>!(s>0&&z===NAVE.fire)).map(z=>gap(at1(z),1.5,GF,6.14)),well=gap(at1((STAIRS.z0+STAIRS.z1)/2),(STAIRS.z1-STAIRS.z0)/2,stairAt(X),stairAt(X)+2.2)
  skin(m,-D,D,0,x=>wallTop(s*x),[...low,...arcs,well],stone,S.ashlar,q)
  for(const g of low)frame(m,g,far);for(const g of arcs){frame(m,g,far,.44,.28);balustrade(m,g.o-g.w,g.o+g.w,()=>GF,-.16,far)}frame(m,well,far,.44,.2)
  // A moulding between the storeys, broken by the stair.
  for(let i=0,n=far?4:14;i<n;i++){const a=lerp(-D,D,i/n),b=lerp(-D,D,(i+1)/n),z=s*(a+b)/2;if(z<STAIRS.z1+.3)continue;block(m,v((a+b)/2,GF-.12,.06),b-a,.1,.2,pale,S.ashlar);block(m,v((a+b)/2,GF-.02,.08),b-a,.12,.3,tint(pale,1.05),S.ashlar)}
 })
 // End walls: the great gate, and the wall behind the throne.
 const arcTop=x=>SP+RI*vault(x/X)
 m.local(at(v(0,0,D-.02),PI),()=>{const g=gap(0,2.15,0,3.1);skin(m,-X,X,0,arcTop,[g],stone,S.ashlar,q);frame(m,g,far,0,.34);block(m,v(0,6.2,.07),2*X,.14,.24,pale,S.ashlar)})
 m.local(at(v(0,0,-D+.02)),()=>{skin(m,-X,X,0,arcTop,[],stone,S.ashlar,q);block(m,v(0,5.72,.07),2*X,.14,.24,pale,S.ashlar)})
 // Clustered columns: a thick shaft with four thin ones.
 for(const z of piers)for(const s of [-1,1]){const x=s*(X-.38);column(m,x,z,SP+.05,.33,TAU,0,S.ashlar);for(let i=0;i<4;i++){const a=i*half+PI/4,X0=x+sin(a)*.34,Z0=z+cos(a)*.34;if(far&&s*sin(a)>0)continue;turned(m,v(X0,.4,Z0),[[0,.11],[.08,.12],[.14,.085],[SP-.9,.085]],far?5:9,tint(pale,.98),S.ashlar,{caps:false})}if(!far)turned(m,v(x,GF-.14,z),[[0,.44],[.05,.5],[.12,.5],[.17,.44]],14,pale,S.ashlar)}
 // Glass.
 for(const [x,y,z,a,w,h,k] of lights)lancet(m,x,y,z,a,w,h,k,far);rose(m,0,7.55,-D+.05,0,.98,far);rose(m,0,8.1,D-.05,PI,.98,far)
 galleries(m,r,far,q)
 // Dais with seven low steps and a red carpet down the middle.
 for(const [i,{w,z1,y}] of DAIS.entries()){const d=z1+D;block(m,v(0,y-.06,-D+d/2),w,.12,d,tint(pale,.86+.05*(i%3)),S.ashlar,{skip:'ub',shift:i*.17});face(m,[v(-.95,y-.12,z1+.012),v(.95,y-.12,z1+.012),v(.95,y+.012,z1+.012),v(-.95,y+.012,z1+.012)],red,S.jacquard,Z);const to=i<6?DAIS[i+1].z1:-9.3;face(m,[v(-.95,y+.012,z1+.012),v(.95,y+.012,z1+.012),v(.95,y+.012,to),v(-.95,y+.012,to)],red,S.jacquard,UP);for(const s of [-1,1]){m.face(v(s*.95-.045,y+.015,z1+.014),v(s*.95+.045,y+.015,z1+.014),v(s*.95+.045,y+.015,to),v(s*.95-.045,y+.015,to),gold,M.cloth,UP);m.face(v(s*.95-.045,y-.12,z1+.015),v(s*.95+.045,y-.12,z1+.015),v(s*.95+.045,y+.015,z1+.015),v(s*.95-.045,y+.015,z1+.015),gold,M.cloth,Z)}}
 stair(m,r,far)
 canopy(m,far);m.local(at(v(0,DAIS[6].y+.012,-8.72),0,0,0,1.1),()=>seat(m,far))
 for(const s of [-1,1])armour(m,s*4.02,-6.72,s*-.35,far)
 // The great hearth with carved arms on its hood.
 m.local(at(v(X-.02,0,NAVE.fire),-half),()=>{hearth(m,far,{top:SP+.4,slab:1.36,arms:()=>m.local(at(v(0,3.35,1.13),0,-.12),()=>{plate(m,.86,.98,0x9a2430,S.fine,-.06,.12);m.local(at(v(0,.05,.075)),()=>crest(m,.36,gold));for(const e of [-1,1])m.local(at(v(e*.78,.02,.05)),()=>crest(m,.42,0x4e4842,M.rock,-e));block(m,v(0,-.66,.02),1.7,.12,.1,pale,S.ashlar)})})})
 // Rugs.
 rug(m,-2.72,1.5,2.7,6.4,0x7c2028,far);rug(m,2.5,1.1,2.35,4.9,0x7c2028,far);rug(m,0,.9,1.9,5,0x8c2a26,far,.024);rug(m,0,-4,2.3,2.7,0x8c2a26,far);if(!far)rug(m,2.75,-3.5,2.4,2.2,0x3f3a4c,far)
 // What hangs on the walls below the galleries.
 tapestry(m,-X+.03,2.95,.1,half,2.9,2.3,0x31553f,far)
 for(const s of [-1,1]){for(const z of [8.35])shieldOnWall(m,s*(X-.04),2.9,z,-s*half,1.15,s>0?0x8a2028:0x2d4a86,0xc9c2b0);shieldOnWall(m,s*(X-.04),3.1,-6,-s*half,.8,s>0?0x2d4a86:0x8a2028,0xc9c2b0)}
 for(const e of [-1,1])shieldOnWall(m,-X+.04,1.05,.1+e*1.72,half,.72,e>0?0x3d6a52:0x8a2028,0xd3c08a)
 for(const s of [-1,1])for(const e of [-1,1])shieldOnWall(m,e*3.7,3.4,D-.06,PI,1,s*e>0?0x8a2028:0x2d4a86,0xc9c2b0)
 // Banners down the columns, from the vault to above the torches.
 for(const z of piers.slice(0,3))for(const s of [-1,1])m.local(at(v(s*(X-.86),6.5,z),-s*half),()=>far?face(m,[v(-.4,-2.7,.03),v(.4,-2.7,.03),v(.4,0,.03),v(-.4,0,.03)],0x7d161d,S.velvet,Z):lionBanner(m,0,0,0,.84,2.75,r,.1))
}
function galleries(m,r,far,q){
 const B=NAVE.back,T=NAVE.roof,W=X+.44
 for(const s of [-1,1]){
  // Floor, with the well of the stair left open, and the roof on its arches.
  const n=far?3:5,k=far?8:24;for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=lerp(W,B,i/n),b=lerp(W,B,(i+1)/n),e=lerp(-D,D,j/k),f=lerp(-D,D,(j+1)/k),cut=e<STAIRS.z1-.02&&a<STAIRS.x1-.02,x0=cut?min(b,STAIRS.x1):a,z1=f,put=(x0,x1,z0,z1)=>{if(x1-x0>.01&&z1-z0>.01)face(m,[v(s*x0,GF,z1),v(s*x1,GF,z1),v(s*x1,GF,z0),v(s*x0,GF,z0)],0xa89e90,S.ashlar,UP,{size:4})};if(cut&&f>STAIRS.z1){put(x0,b,e,f);put(a,x0,STAIRS.z1,f)}else put(x0,b,e,z1);face(m,[v(s*a,T,e),v(s*b,T,e),v(s*b,T,f),v(s*a,T,f)],tint(stone,.9),S.ashlar,v(0,-1,0))}
  // Back of the arcade and the outer wall with its windows.
  m.local(at(v(s*W,0,0),s*half),()=>skin(m,-D,D,GF,()=>T,BAYS.filter(z=>!(s>0&&z===NAVE.fire)).map(z=>gap(-s*z,1.5,GF,6.14)).concat(gap(-s*(STAIRS.z0+STAIRS.z1)/2,(STAIRS.z1-STAIRS.z0)/2,GF,stairAt(X)+2.2)),stone,S.ashlar,q*1.2))
  m.local(at(v(s*B,0,0),-s*half),()=>skin(m,-D,D,GF,()=>T,[],stone,S.ashlar,q*1.2))
  for(const e of [-1,1])m.local(at(v(s*(W+B)/2,0,e*(D-.02)),e>0?PI:0),()=>skin(m,-(B-W)/2,(B-W)/2,e>0?GF:2.6,()=>T,[],stone,S.ashlar,q*1.2))
  for(const z of piers.slice(0,3)){for(const x of [W+.02,B-.02])if(!far)turned(m,v(s*x,GF,z),[[0,.2],[.1,.2],[.16,.13],[1.3,.12],[1.36,.17],[1.5,.22]],8,pale,S.ashlar);let l=null;for(let i=0,n=far?5:10;i<=n;i++){const t=i/n,p=v(s*lerp(W,B,t),6.8+1.18*sin(t*PI)**.7,z);if(l)beam(m,l,p,.3,.26,tint(pale,.9+.14*(i%2)),S.ashlar);l=p}}
  if(!far)for(const [i,z] of [2.5,7].entries())shieldOnWall(m,s*(B-.05),6.6,z,-s*half,.9,i?0x8a2028:0x3d6a52,0xc9c2b0)
 }
 for(const [x,y,z,a,w,h,k] of upper)lancet(m,x,y,z,a,w,h,k,true)
}
function stair(m,r,far){
 const {x0,x1,z0,z1}=STAIRS,n=far?12:28,zc=(z0+z1)/2,w=z1-z0
 for(const s of [-1,1]){
  for(let i=0;i<n;i++){const a=lerp(x0,x1,i/n),b=lerp(x0,x1,(i+1)/n),y=lerp(STAIRS.y0,GF,(i+1)/n),h=(GF-STAIRS.y0)/n,c=tint(pale,.86+.12*r());face(m,[v(s*a,y,z1),v(s*b,y,z1),v(s*b,y,z0),v(s*a,y,z0)],c,S.ashlar,UP);face(m,[v(s*a,y-h,z0),v(s*a,y-h,z1),v(s*a,y,z1),v(s*a,y,z0)],tint(c,.88),S.ashlar,v(-s,0,0));if(!far)block(m,v(s*(a-.01),y-.02,zc),.05,.045,w,c,S.ashlar)
   // The flank of masonry, down to the floor in the hall and to the ceiling behind the wall.
   const low=b<=X+.01?0:max(2.6,y-.62);face(m,[v(s*a,low,z1),v(s*b,low,z1),v(s*b,y,z1),v(s*a,y,z1)],tint(stone,.94+.08*(i%2)),S.ashlar,Z);if(b>X)face(m,[v(s*a,low,z0),v(s*b,low,z0),v(s*b,low,z1),v(s*a,low,z1)],tint(stone,.8),S.ashlar,v(0,-1,0))}
  // Where the stair runs behind the wall it has a wall of its own up to the gallery.
  for(let i=0,k=far?2:6;i<k;i++){const a=lerp(X+.44,x1,i/k),b=lerp(X+.44,x1,(i+1)/k);face(m,[v(s*a,stairAt(a),z1-.01),v(s*b,stairAt(b),z1-.01),v(s*b,GF,z1-.01),v(s*a,GF,z1-.01)],stone,S.ashlar,v(0,0,-1))}
  const rail=(a,b,y,z)=>balustrade(m,min(s*a,s*b),max(s*a,s*b),y,z,far);rail(x0+.16,X-.02,stairAt,z1-.12);rail(X+.5,x1,()=>GF,z1+.1)
  // Newels with a ball, at the foot and at the wall.
  block(m,v(s*x0,STAIRS.y0+.55,z1-.12),.3,1.1,.3,pale,S.ashlar);block(m,v(s*x0,STAIRS.y0+1.13,z1-.12),.38,.08,.38,tint(pale,1.05),S.ashlar);m.oval(v(s*x0,STAIRS.y0+1.31,z1-.12),.14,.15,.14,pale,far?7:12,far?5:8,M.rock)
 }
}
// Torches, candles, fire and windows light the stone once and for all.
export const flames=piers.flatMap(z=>[-1,1].map(s=>[s*(X-1.12),3.05,z]))
const warm=[1,.6,.3],cool=[.95,.92,.84],lamps=[...flames.map(p=>[...p,2.1,warm]),[X-1.5,1.1,NAVE.fire,4.4,[1,.5,.2]],...[4.8,.1].map(z=>[0,5.5,z,5.6,[1,.74,.46]]),[0,3.4,-7.2,3,[1,.72,.44]],...shine.map(([x,y,z])=>[x-1.5*Math.sign(x),y-.6,z,3.2,cool]),...lights.slice(0,3).map(([x,y,z])=>[x-1.5*Math.sign(x),y-.6,z,2.2,cool]),...lights.slice(6).map(([x,y,z])=>[x,y,z+1.6,2.8,cool]),...upper.map(([x,y,z])=>[x-1.3*Math.sign(x),y,z,2.4,cool])]
function bake(m){
 const V=m.v;for(let i=0;i<V.length;i+=12){const k=V[i+9];if(k===M.glow||k===M.candle||k===M.flare)continue
  const x=V[i],y=V[i+1],z=V[i+2],nx=V[i+3],ny=V[i+4],nz=V[i+5],out=abs(x)>X+.3;let r=.72,g=.7,b=.52
  for(const [lx,ly,lz,p,c] of lamps){if(out!==abs(lx)>X+.3||out&&(x<0)!==(lx<0))continue;const dx=lx-x,dy=ly-y,dz=lz-z,d2=dx*dx+dy*dy+dz*dz,d=Math.sqrt(d2)+.01,f=max(0,(dx*nx+dy*ny+dz*nz)/d*.72+.28)*p/(1.1+d2*.34),e=c===cool?0:.34;r+=(c[0]+(.9-c[0])*e)*f;g+=(c[1]+(.9-c[1])*e)*f;b+=(c[2]+(.9-c[2])*e)*f}
  // Corners gather shade: at the foot of the walls and under the galleries.
  const o=(out?nx*x>3?1.9:.72:1)*(.8+.2*min(1,y/.5+max(0,(X-abs(x))/.8)))*1.16,lift=max(1,(r+g+b)/3/1.7);V[i+6]*=r/lift*o*.95;V[i+7]*=g/lift*o;V[i+8]*=b/lift*o*.84}
 return m
}
export function throneHall(m,r,far){const h=new Mesh();build(h,r,far);if(!far)for(const [x,y,z] of flames)sconce(h,x,y,z,Math.sign(x),far);m.append(bake(h))}
// Candle rings and stands: they glow, so they are lit apart.
export function hallLights(m,r){
 for(const [z,R,n] of [[4.8,1.22,12],[.1,1.22,12]]){ringLight(m,0,5.5,z,R,n,SP+RI-.2);for(let i=0;i<n;i++){const a=(i+.5)*TAU/n;m.oval(v(sin(a)*R,5.4,cos(a)*R),.03,.045,.03,iron,6,4,M.metal)}}
 for(const s of [-1,1])m.local(at(v(s*.9,DAIS[6].y,-8.42)),()=>{turned(m,v(),[[0,.2],[.03,.2],[.07,.06],[.14,.08],[.2,.028],[.62,.034],[.68,.055],[.74,.028],[1.16,.03],[1.22,.06]],10,gold,{k:M.metal,size:1});wick(m,0,1.22,0,.2,.03);for(const [i,h] of [[0,.16],[1,.12],[2,.16]]){const a=i*TAU/3,x=sin(a)*.22,z=cos(a)*.22;m.line([v(0,1,0),v(x*.7,.96,z*.7),v(x,1.08,z)],[.014,.014,.012],gold,M.metal,5);turned(m,v(x,1.07,z),[[0,.012],[.02,.042],[.03,.042]],8,gold,{k:M.metal,size:1});wick(m,x,1.1,z,h,.024)}})
}
// ------------------------------------------------------------- what can be moved
export function layCourt(m,r){
 const lay=(x,z,l,n,seats,forms)=>{
  drop(m,'feast:'+l,v(x,.03,z));for(const [s,e] of seats)drop(m,'stall',v(x+s*.92,.03,z+e),s>0?-half:half);for(const [s,e,k] of forms)drop(m,'form:'+k,v(x+s*.93,.03,z+e));const y=.842
  for(let i=0;i<n;i++){const q=z-l/2+.5+i*(l-1)/(n-1);for(const s of [-1,1]){drop(m,'platter',v(x+s*.4,y,q));drop(m,'goblet',v(x+s*.31,y,q+.23))}}
  for(let i=0;i<n-1;i++){const q=z-l/2+.5+(i+.5)*(l-1)/(n-1);if(i%2===0)drop(m,'branch:3',v(x,y,q),half);else drop(m,i%4===1?'loaf':'jug',v(x+.03,y,q),.6)}
 }
 lay(-2.72,1.5,5.2,5,[[-1,-1.95],[-1,-.65],[-1,.65],[-1,1.95],[1,-1.95],[1,-.75]],[[1,1.15,2.4]]);for(const s of [-1,1])drop(m,'stall',v(-2.72,.03,1.5+s*3.1),s>0?PI:0)
 lay(2.5,1.1,3.8,4,[[1,-1.2],[1,0],[1,1.2]],[[-1,0,2.4]]);for(const s of [-1,1])drop(m,'stall',v(2.5,.03,1.1+s*2.4),s>0?PI:0)
 lay(2.75,-3.5,1.9,2,[[1,-.4],[1,.42],[-1,-.4],[-1,.42]],[])
 // A rack with swords and a pike under the tapestry, benches in the galleries.
 m.local(at(v(-X+.34,.012,.1),half),()=>{G.rack(m,v());for(let i=0;i<3;i++)G.sword(m,v(-.35+i*.35,.12,.12))})
 for(const s of [-1,1])for(const z of [6.9,2.4,-2.2])drop(m,'form:1.8',v(s*(NAVE.back-.42),GF,z))
}
// ------------------------------------------------------------- what is solid
// [x, z, width, depth, top, base]
// The floor lies .056 above the ground these are measured from. step marks what
// the traveller walks up (flight): it stops things and villagers, not feet.
const seg=(x0,x1,z0,z1,top,base=0,step=false)=>[(x0+x1)/2,(z0+z1)/2,abs(x1-x0),abs(z1-z0),top+.056,base,step]
export const naveSolids=[-1,1].flatMap(s=>{
 const x=[s*(X+.02),s*(X+.46)],R=GF+.98,{x0,x1,z0,z1}=STAIRS,l=[]
 // The wall between hall and side rooms, with its doors, the stair's way through and the parapet above.
 const top=stairAt(X)-.5,S0=(a,b)=>l.push(seg(...x,a,b,R));l.push(seg(...x,-D,z1,top),seg(...x,-D,z0,R+1.8));S0(z1,-5.55);S0(-3.65,4.25);S0(6.15,D);for(const z of doors)l.push(seg(...x,z-.95,z+.95,R,3))
 // Above the parapet only the columns of the arcade are left.
 const open=BAYS.filter(z=>!(s>0&&z===NAVE.fire));let from=z1;for(const z of [...open].reverse()){l.push(seg(...x,from,z-1.5,NAVE.roof,R-.1));from=z+1.5}l.push(seg(...x,from,D,NAVE.roof,R-.1))
 // The gallery: floor, outer wall, and a rail round the well.
 l.push(seg(s*(X+.44),s*NAVE.back,z1,D,GF,GF-.12,true),seg(s*x1,s*(NAVE.back),-D,z1,GF,GF-.12,true),seg(s*NAVE.back,s*(NAVE.back+.3),-D,D,NAVE.roof,GF-.1),seg(s*(X+.44),s*x1,z1-.02,z1+.2,GF+.98,3.4))
 // Under the stair. In the hall it is solid, behind the wall it hangs above the side room.
 const n=14;for(let i=0;i<n;i++){const a=lerp(x0,x1,i/n),b=lerp(x0,x1,(i+1)/n),y=stairAt(a);l.push(seg(s*a,s*b,z0,z1,stairAt(b),b<X?0:max(2.5,y-.9),true));if(b<=X+.1)l.push(seg(s*a,s*b,z1-.2,z1-.04,stairAt((a+b)/2)+.95))}
 l.push([s*x0,z1-.12,.3,.3,STAIRS.y0+1.15])
 for(const z of piers)l.push([s*(X-.38),z,.84,.84,NAVE.spring]);l.push([s*4.02,-6.72,.7,.66,2.6])
 return l
}).concat(DAIS.map(({w,z1,y})=>seg(-w/2,w/2,-D,z1,y,0,true)),[[0,-8.75,1.15,1,2.4],[X-.55,NAVE.fire,1.1,3.7,3]],[-1,1].flatMap(s=>[[s*1.42,-8.02,.2,.2,4],[s*1.42,-8.7,.1,1.3,4],[s*.9,-8.42,.24,.24,2]]))
// The height of dais or stair under somebody, in the room's own space, or null.
export const flight=(x,z)=>{
 if(z<STAIRS.z1+.02&&z>STAIRS.z0-.2&&abs(x)>STAIRS.x0-.05&&abs(x)<STAIRS.x1+.1)return stairAt(x)
 let y=null;for(const q of DAIS)if(z<q.z1+.1&&z>-D&&abs(x)<q.w/2+.1)y=q.y;return y
}
// ------------------------------------------------------------- coloured light
// Shafts from the clerestory, and the pattern of the glass on the floor.
export function beamsOfGlass(m){
 for(const [k,[x,y,z,yaw,w,h,seed]] of shine.entries()){
  const dir=v(-.62,-1.05,.16*(k-1)),land=(X,Y)=>{const p=v(x,y+Y,z+X),t=(p.y-.045)/1.05;return v(p.x+dir.x*t,.045,p.z+dir.z*t)}
  const n=7,q=9,H=h+w*.95;for(let i=0;i<n;i++)for(let j=0;j<q;j++){const X0=-w/2+i*w/n,X1=X0+w/n,Y0=-h/2+j*H/q,Y1=Y0+H/q,mx=(X0+X1)/2,my=(Y0+Y1)/2;if(my>h/2+w*.95*Math.sqrt(max(0,1-(abs(mx)/(w/2))**1.5)))continue;const c=rgb(shade(mx,my,w,h,seed)).map(c=>c*1.5),g=.012,P=[[X0+g,Y0+g],[X1-g,Y0+g],[X1-g,Y1-g],[X0+g,Y1-g]].map(([a,b])=>land(a,b)),b=m.count;for(const p of P)m.vertex(p,UP,c,M.breeze,.3,0);m.i.push(b,b+1,b+2,b,b+2,b+3)}
  for(let i=0;i<3;i++){const X=(i-1)*w*.3,T=(y)/1.05,b=m.count;for(const [Y,t,a] of [[-h/2,0,.09],[h/2+.4,0,.09],[h/2+.4,T,.012],[-h/2,T*.88,.012]])m.vertex(v(x+dir.x*t,y+Y+dir.y*t,z+X+dir.z*t),v(1,0,0),[1.05,.98,.86],M.breeze,a,0);m.i.push(b,b+1,b+2,b,b+2,b+3)}
 }
}
