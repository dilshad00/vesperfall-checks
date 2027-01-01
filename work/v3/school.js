import {v,at,xf,mul,add,sub,scale,mix,lerp,UP,Z,PI,TAU,rng,min,max,sin,cos,tint,floor,abs,hypot,smooth,clamp,align} from './core'
import {Mesh,MAT as M,chamfer,ring} from './mesh'
import {rooms,table,shelf,chest,bottle,candle,jug,openBook,rolled,orrery,bouquet} from './rooms'
import {casement} from './houses'
import {half} from './layout'
import {drop,fixed} from './sink'
import {pane} from './glaze'
import {SCHOOL,PRACTICE,POND,RING,ISLE} from './places'
import {prop} from './props'
import {wall as stoneWall,pillar,rib,banner} from './castle'
import * as G from './goods'
// The Glass School on the crag above Bellwick. +z is the front door. A great
// hall runs through the middle, with a workshop on one side and a library on
// the other. The Great Glass hangs at its far end.
const W=9,D=7.4,H=7.4,NX=4.5,slate=0x34506e,trim=0xcdc6d2,oak=0x4b2f20,gold=0xd9a84e,iron=0x37343c,brass=0xb97936,indigo=0x3a4488
const stoneTones=[0x8f93a6,0x7f8498,0x9a9db0,0x858a9e]
const turned=(m,x,z,a,f)=>m.local(at(v(x,0,z),a),f)
export const GLASS=v(0,3.25,-D+.75)
const lamps=[[0,5,3.4,4.6,[1,.76,.44]],[0,5,-1.4,4.6,[1,.76,.44]],[0,3.2,-D+1.6,4.4,[.5,.8,1.15]],[-6.8,3.4,2.6,3.6,[1,.7,.38]],[-6.8,3.4,-3,3.6,[1,.7,.38]],[6.8,3.4,2.6,3.6,[1,.76,.46]],[6.8,3.4,-3,3.6,[1,.76,.46]]]
function light(m){
 const V=m.v;for(let i=0;i<V.length;i+=12){const k=V[i+9];if(k===M.glow||k===M.candle||k===M.flare||k===M.view)continue
  const x=V[i],y=V[i+1],z=V[i+2];let r=.4,g=.4,b=.48
  for(const [a,h,c,p,q] of lamps){if((abs(x)>NX+.1)!==(abs(a)>NX)||abs(a)>NX&&(x>0)!==(a>0))continue;const dx=a-x,dy=h-y,dz=c-z,d2=dx*dx+dy*dy+dz*dz,d=Math.sqrt(d2)+.01,f=max(0,(dx*V[i+3]+dy*V[i+4]+dz*V[i+5])/d*.7+.3)*p/(1.2+d2*.3);r+=q[0]*f;g+=q[1]*f;b+=q[2]*f}
  const l=max(1,(r+g+b)/3/1.3);V[i+6]*=r/l;V[i+7]*=g/l;V[i+8]*=b/l}
}
const seg=(x0,x1,z0,z1,top=7)=>[(x0+x1)/2,(z0+z1)/2,abs(x1-x0),abs(z1-z0),top]
rooms.school={w:W,d:D,H,R:7,colour:0x8f93a6,roof:slate,cloth:indigo,custom:1,gate:2.7,tallDoor:3.5,door:0x3a4488,lampY:4.8,lampK:9,firePos:[0,1.6,-5],solids:[
 ...[-1,1].flatMap(s=>[seg(s*NX-.18,s*NX+.18,-D,-4),seg(s*NX-.18,s*NX+.18,-2,1.4),seg(s*NX-.18,s*NX+.18,3.4,D)]),
 [0,-D+.75,4.6,1.1,5],[0,-D+1.7,3.4,.9,.24]],
 items:[['glass','The Great Glass',0,1.7,-D+1.5,1.2],['desk','The lesson book',-6.8,1,-5.6,.9],['cot','A window seat',6.7,.8,5.9,.8]],
 fill(m,r,q,far){inside(m,r,far);light(m);if(!far)furnish(m,r)}}
function inside(m,r,far){
 const step=far?1.5:.82;for(let x=-W;x<W-.01;x+=step)for(let z=-D;z<D-.01;z+=step){const x1=min(W,x+step),z1=min(D,z+step),hall=abs((x+x1)/2)<NX,i=Math.round((x+W)/step),j=Math.round((z+D)/step);m.face(v(x,0,z1),v(x1,0,z1),v(x1,0,z),v(x,0,z),tint(hall?(i+j)%2?0xb9b2c4:0x59607c:(i+j)%2?0x8a6a4a:0x7a5a3e,.86+.24*r()),hall?M.rock:M.wood,UP)}
 // An inlaid star of brass on the hall floor.
 for(let i=0;i<16;i++){const a=i*TAU/16,R=i%2?1.05:2.3,b=a+TAU/16,q=i%2?2.3:1.05;m.face(v(0,.012,1.2),v(sin(a)*R,.012,1.2+cos(a)*R),v(sin(b)*q,.012,1.2+cos(b)*q),v(0,.012,1.2),i%2?0xd9a84e:0x8a6a34,M.metal,UP)}
 const open=[[0,1.35,2.2]];m.local(at(v(0,0,D-.22),PI),()=>stoneWall(m,-W,W,H,open,r,1.05,far));m.local(at(v(0,0,-D+.22)),()=>stoneWall(m,-W,W,H,[],r,1.05,far));for(const s of [-1,1])m.local(at(v(s*(W-.22),0,0),-s*half),()=>stoneWall(m,-D,D,4.4,[],r,1,true))
 // Two arches lead from the hall into each side room.
 for(const s of [-1,1])for(const e of [-1,1])m.local(at(v(s*NX+e*.18,0,0),e*half),()=>stoneWall(m,-D,D,e===-s?H:4.4,[-3,2.4].map(z=>[-e*z,1,2]),r,1,far||e===s))
 for(const s of [-1,1])for(const z of [-3,2.4])for(const e of [-1,1])m.face(v(s*NX-.18,0,z+e),v(s*NX+.18,0,z+e),v(s*NX+.18,2,z+e),v(s*NX-.18,2,z+e),trim,M.rock,v(0,0,-e))
 // Star-painted vault over the hall, beamed ceilings beside it.
 const n=far?4:9;for(let i=0;i<8;i++)for(let j=0;j<n;j++){const A=i*PI/8,B=(i+1)*PI/8,z0=-D+2*D*j/n,z1=-D+2*D*(j+1)/n,P=(t,z)=>v(cos(t)*(NX-.18),4.9+sin(t)*2.4,z),c=v(-cos((A+B)/2),-sin((A+B)/2),0);m.face(P(A,z0),P(B,z0),P(B,z1),P(A,z1),tint(0x2a3670,.85+.25*r()),M.rock,c);if(!far)for(let k=0;k<2;k++){const t=lerp(A,B,.2+.6*r()),z=lerp(z0,z1,r()),p=add(P(t,z),scale(c,.02));m.face(add(p,v(0,0,.05)),add(p,v(.04*sin(t),-.04*cos(t),0)),add(p,v(0,0,-.05)),add(p,v(-.04*sin(t),.04*cos(t),0)),0xffe2a0,M.glow,c)}}
 for(const z of [5.2,.4,-4.9]){rib(m,v(-NX+.3,4.9,z),v(NX-.3,4.9,z),2.3,.22,far);for(const s of [-1,1])pillar(m,s*(NX-.5),z,r,far)}
 for(const s of [-1,1]){m.face(v(s*NX,4.4,-D),v(s*W,4.4,-D),v(s*W,4.4,D),v(s*NX,4.4,D),0x4a3020,M.wood,v(0,-1,0));for(let i=0;i<(far?4:11);i++)m.box(v(s*(NX+W)/2,4.26,-D+.5+i*(2*D-1)/(far?3:10)),W-NX,.24,.2,tint(oak,.85+.3*r()),M.wood)}
 // Steps and the brass frame that holds the Great Glass.
 for(let i=0;i<2;i++)m.box(v(0,.06+.12*i,-D+1.35-.25*i),5-.8*i,.12,2.4-.5*i,trim,M.rock)
 const N=far?14:30,c=GLASS;for(let i=0;i<N;i++){const a=i*TAU/N,b=a+TAU/N,p=q=>v(c.x+sin(q)*2.02,c.y+cos(q)*2.02,c.z);m.beam(p(a),p(b+.02),.3,.34,i%3?gold:0xe8c070,M.metal,Z);if(!far&&i%5===0){m.oval(v(c.x+sin(a)*2.24,c.y+cos(a)*2.24,c.z+.08),.13,.13,.1,[0x6fd8ff,0xffb060,0xb090ff][i/5%3|0],9,6,M.glow)}}
 for(const s of [-1,1]){m.loft([[.2,.36],[.5,.3],[.62,.2],[1.5,.17],[1.62,.26]].map(([y,q])=>[y,q,q,s*1.85,c.z]),trim,9,M.rock);banner(m,s*3.35,5.9,-D+.2,0,1,3.4,indigo,true)}
}
function furnish(m,r){
 for(const s of [-1,1])for(let j=0;j<2;j++){const z=3.7-j*2.3;drop(m,'table:'+[1.5,.5,.76,0x7a5a3c],v(s*2.35,0,z));drop(m,'table:'+[1.4,.32,.44,0x6a4a30],v(s*2.35,0,z+.62));openBook(m,v(s*2.1,.765,z),.2*s);bottle(m,v(s*2.85,.765,z+.05),j+1,.8);candle(m,v(s*1.8,.765,z-.1),.22)}
 // Workshop: benches of glass, a still, herbs overhead.
 table(m,-6.8,-5.6,1.9,.9,.86);openBook(m,v(-6.8,.865,-5.6),0);for(const s of [-1,1])candle(m,v(-6.8+s*.7,.865,-5.7),.3);turned(m,-W+.45,.2,half,()=>shelf(m,1.9,2.6,5,true,r));turned(m,-W+.45,4.4,half,()=>shelf(m,1.9,2.6,5,true,r));for(const z of [-1.5,2,4.8]){table(m,-6.3,z,1.1,1.5,.84);for(let i=0;i<5;i++)bottle(m,v(-6.6+.3*(i%3),.845,z-.45+.22*i),i,.7+.1*(i%3));jug(m,v(-6.05,.845,z+.5),i0(z))}
 orrery(m,v(-5.4,0,-6.2));for(let i=0;i<9;i++){const z=-5+i*1.15;m.rod(v(-7.7,4.2,z),v(-7.7,3.95,z),.006,.006,0xb08a55,3,M.wood);m.local(at(v(-7.7,3.95,z),i,PI),()=>bouquet(m,v(),.9,r,i%2>0))}
 // Library: tall shelves, a reading table, a seat in the window.
 for(const z of [-5.6,-3.2,-.8,1.8])turned(m,W-.45,z,-half,()=>shelf(m,2.1,3.4,7,false,r));for(const x of [5.8,7.6])turned(m,x,-D+.45,0,()=>shelf(m,1.7,3.4,7,false,r));table(m,6.4,-.4,1.2,2.2,.8);openBook(m,v(6.3,.803,.1),.4);openBook(m,v(6.5,.803,-.9),2.6);candle(m,v(6.4,.803,-.35),.34);for(const z of [-.9,.2]){turned(m,5.45,z,half,()=>G.chair(m,v()));turned(m,7.35,z,-half,()=>G.chair(m,v()))}
 m.box(v(6.7,.24,6.55),2.6,.48,.9,oak,M.wood);chamfer(m,v(6.7,.53,6.55),2.5,.14,.85,.05,indigo,0);for(const x of [5.8,7.6])chamfer(m,v(x,.72,6.75),.5,.34,.24,.08,0xb0506a,0);G.wallMap(m,v(W-.16,2.2,4.6),-half,1.6,1);rolled(m,v(6.1,.86,-1.2),.5,.05,0xeadfb8);chest(m,v(5.3,0,5.2),.9)
 for(const z of [3.4,-1.4])fixed(()=>{m.rod(v(0,5.4,z),v(0,7.1,z),.025,.025,iron,6,M.metal);for(const [R,y,k] of [[1.15,4.9,10],[.6,5.35,6]])for(let i=0;i<k;i++){const a=TAU*i/k,b=a+TAU/k,p=v(sin(a)*R,y,z+cos(a)*R);m.rod(p,v(sin(b)*R,y,z+cos(b)*R),.03,.03,brass,6,M.metal);if(i%2===0)m.rod(p,v(0,5.9,z),.012,.012,brass,4,M.metal);candle(m,p,.22)}})
}
const i0=z=>z>0?1:0
// ------------------------------------------------------------- outside
export function schoolHouse(m,detail,turret){
 const r=rng(881),far=!detail,block=(l,y0,y1,z,skip)=>{const k=far?1.7:.62,L=far?2.4:1.1;for(let y=y0;y<y1-.05;y+=k)for(let x=-l-((y/k|0)%2)*L/2;x<l;x+=L){const a=max(-l,x),b=min(l,x+L-.02),t=min(y1,y+k-.02);if(b-a<.05||skip?.((a+b)/2,(y+t)/2))continue;const o=z+.05+.014*r(),c=tint(stoneTones[floor(r()*4)],.82+.3*r());m.face(v(a,y,o),v(b,y,o),v(b,t,o),v(a,t,o),c,M.rock,Z);if(!far)m.face(v(a,t,o),v(b,t,o),v(b,t,z-.06),v(a,t,z-.06),tint(c,1.15),M.rock,UP)}}
 const sides=[[0,W,D,1],[PI,W,D,0],[half,D,W,0],[-half,D,W,0]]
 for(const [a,l,z,front] of sides)m.local(at(v(),a),()=>{
  const gate=(x,y)=>front&&abs(x)<1.4&&y<3.6;if(front){for(const s of [-1,1])m.box(v(s*(l+1.36)/2,H/2,z+.02),l-1.36,H,.3,stoneTones[1],M.rock);m.box(v(0,(H+3.55)/2,z+.02),2.75,H-3.55,.3,stoneTones[1],M.rock)}else m.box(v(0,H/2,z+.02),l*2,H,.3,stoneTones[1],M.rock)
  block(l+.2,-.6,H,z+.2,gate);m.box(v(0,H+.02,z+.24),l*2+.7,.32,.34,trim,M.rock);if(!front)m.box(v(0,.35,z+.28),l*2+.6,.7,.22,tint(stoneTones[1],.7),M.rock)
  // Tall pointed windows between stepped buttresses.
  const xs=l>8?(front?[-6.8,-3.2,3.2,6.8]:[-6.8,6.8]):[-5.4,0,5.4];for(const x of xs)casement(m,x,2.65,z+.26,1.25,2.5,r,detail,{lights:2,frame:trim,point:.55,transom:.5})
  for(const x of l>8?[-5,5,-8.8,8.8]:[-2.7,2.7])for(const [y0,y1,k] of [[-.6,2.6,.95],[2.6,4.9,.62],[4.9,6.4,.34]]){m.box(v(x,(y0+y1)/2,z+.2+k/2),.62,y1-y0,k,tint(stoneTones[2],.9),M.rock);if(detail)m.face(v(x-.34,y1+.22,z+.2),v(x+.34,y1+.22,z+.2),v(x+.34,y1-.06,z+.24+k),v(x-.34,y1-.06,z+.24+k),trim,M.rock,v(0,1,.6))}
  if(abs(a)<1||a===PI){
   m.tri(v(-l,H,z+.1),v(l,H,z+.1),v(0,H+6.9,z+.1),stoneTones[1],M.rock,Z);if(detail)for(let y=H+.2;y<H+6.3;y+=.62){const q=l*(1-(y+.3-H)/6.9);block(q,y,y+.6,z+.14)}
   // A great round window shows the school's star.
   const y=H+2.5;m.rod(v(0,y,z+.16),v(0,y,z+.38),1.62,1.62,trim,far?12:26,M.rock);m.rod(v(0,y,z+.38),v(0,y,z+.4),1.36,1.36,0x2c3a66,far?12:26,M.rock);for(let i=0;i<16;i++){const A=i*TAU/16,B=A+TAU/16,p=(t,R)=>v(sin(t)*R,y+cos(t)*R,z+.42);m.tri(v(0,y,z+.42),p(A,i%2?.62:1.26),p(B,i%2?1.26:.62),i%2?0xffcf7a:0x8fc8ff,M.glow,Z)}
  }
  if(front){
   for(let i=0;i<9;i++){const A=i*PI/9,B=A+PI/9,p=t=>v(cos(t)*1.62,2.2+sin(t)*1.68,z+.34);m.beam(p(A),p(B),.42,.44,i%2?trim:0xb4adbe,M.rock,Z)}for(const s of [-1,1])m.box(v(s*1.62,1.1,z+.34),.42,2.2,.44,trim,M.rock)
   for(let i=0;i<3;i++)m.box(v(0,-.06-.13*i,z+.8+.42*i),4.2+.5*i,.13,1.1,tint(0xa8a2b2,.95-.05*i),M.rock)
   if(detail)for(const s of [-1,1]){m.rod(v(s*2.35,2.5,z+.05),v(s*2.35,2.5,z+.95),.03,.03,iron,6,M.metal);m.loft([[1.95,.1,.1,s*2.35,z+.9],[2.3,.15,.15,s*2.35,z+.9]],0x9fdcff,6,M.glow);m.loft([[2.3,.2,.2,s*2.35,z+.9],[2.5,.03,.03,s*2.35,z+.9]],iron,6,M.metal);m.loft([[1.88,.05,.05,s*2.35,z+.9],[1.95,.14,.14,s*2.35,z+.9]],iron,6,M.metal)}
  }
 })
 // Broad slates, each course a little proud of the one below.
 {const w=W+.75,d=D+.62,rows=detail?17:4,cols=detail?15:3,P=(s,t,z,y=0)=>v(s*w*t,H+7.3-t*7.45-.12*sin(PI*t)+y,z)
  for(const s of [-1,1]){const n=v(s*7.4,w,0).normalize();for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const k=(j%2)*.5,a=max(-d,-d+2*d*(i-k)/cols),b=min(d,-d+2*d*(i+1-k)/cols+(i===cols-1?d:0)),c=tint(slate,.72+.5*r());if(b-a<.05)continue;m.face(P(s,j/rows,a,.02),P(s,(j+1.12)/rows,a,.1),P(s,(j+1.12)/rows,b,.1),P(s,j/rows,b,.02),c,M.wood,n);if(detail)m.face(P(s,(j+1.12)/rows,a,.1),P(s,(j+1.12)/rows,b,.1),P(s,(j+1.12)/rows,b,0),P(s,(j+1.12)/rows,a,0),tint(c,.5),M.wood,v(s,0,0))}
   for(const f of [-1,1])for(let j=0;j<6;j++)m.beam(P(s,j/6,f*d,.02),P(s,(j+1.03)/6,f*d,.02),.24,.34,oak,M.wood)}
  m.rod(v(0,H+7.36,-d-.1),v(0,H+7.36,d+.1),.2,.2,tint(slate,1.2),7,M.metal)}
 // Corner turrets, and the observatory rising out of the ridge.
 for(const [x,z,h,q,s] of [[-W-.3,D+.1,13.5,1.55,3],[W+.3,D+.1,16.5,1.75,7],[-W-.3,-D-.1,15,1.6,11],[W+.3,-D-.1,12.5,1.5,19]])turret(m,x,-1,z,q,h,detail?10:7,true,detail,s)
 turret(m,0,H+1,-2.6,2.5,13.5,detail?12:8,false,detail,29)
 const y=H+14.5,z=-2.6;m.loft([[y,2.95],[y+.35,2.95],[y+.4,2.6]].map(([a,q])=>[a,q,q,0,z]),trim,detail?16:8,M.rock);for(let j=0;j<(detail?6:3);j++){const n=detail?6:3,A=j*half/n,B=(j+1)*half/n;m.loft([[y+.4+sin(A)*2.4,cos(A)*2.45],[y+.4+sin(B)*2.4,max(.05,cos(B)*2.45)]].map(([a,q])=>[a,q,q,0,z]),j%2?0x9fc8dc:0x7fb0cc,detail?16:8,M.metal,false)}
 if(detail)for(let i=0;i<8;i++){const a=i*TAU/8;for(let j=0;j<5;j++){const p=t=>v(sin(a)*cos(t)*2.5,y+.4+sin(t)*2.45,z+cos(a)*cos(t)*2.5);m.beam(p(j*half/5),p((j+1)*half/5),.12,.12,gold,M.metal)}}m.rod(v(0,y+2.7,z),v(0,y+4.4,z),.07,.02,gold,6,M.metal);m.rod(v(.35,y+1.4,z+1.9),v(1.1,y+3,z+3.6),.24,.3,brass,10,M.metal)
}
// ------------------------------------------------------------- yard and wild places
export const braziers=[0,1,2,3].map(i=>{const a=PI/4+i*half;return v(PRACTICE.x+sin(a)*5,PRACTICE.y+1.05,PRACTICE.z+cos(a)*5)})
export const orbRings=[[-2.2,-9.4],[0,-10.2],[2.2,-9.4]].map(([x,z])=>v(PRACTICE.x+x,PRACTICE.y,PRACTICE.z+z))
export const targets=[[-7.6,-3.4],[-8.2,0],[-7.6,3.4]].map(([x,z])=>v(PRACTICE.x+x,PRACTICE.y,PRACTICE.z+z))
export function schoolYard(m){
 const Q=PRACTICE,y=Q.y,r=rng(515)
 for(const [R0,R1,c] of [[0,1.1,0x6a6f86],[1.1,3.3,0x9a97a8],[3.3,3.6,0xc9a45a],[3.6,5.9,0x858496]])for(let i=0;i<28;i++){const a=i*TAU/28,b=a+TAU/28-.012,p=(t,R)=>v(Q.x+sin(t)*R,y+.03+.004*r(),Q.z+cos(t)*R);m.face(p(a,R0),p(a,R1),p(b,R1),p(b,R0),tint(c,.8+.36*r()),c===0xc9a45a?M.metal:M.rock,UP)}
 for(const b of braziers){m.loft([[y,.34],[y+.1,.3],[y+.2,.1],[y+.72,.09],[y+.8,.3],[y+1.02,.42],[y+1.08,.42]].map(([h,q])=>[h,q,q,b.x,b.z]),iron,10,M.metal);for(let i=0;i<7;i++)m.rod(v(b.x+.2*sin(i*2),y+.95,b.z+.2*cos(i*2)),v(b.x-.16*sin(i*2),y+1.12,b.z-.16*cos(i*2)),.045,.04,0x2c211b,5,M.wood)}
 for(const o of orbRings){ring(m,v(o.x,0,o.z),.62,.62,y-.05,y+.1,0xc9a45a,18);ring(m,v(o.x,0,o.z),.5,.5,y-.05,y+.09,0x59607c,18,M.rock);m.rod(v(o.x,y-.05,o.z),v(o.x,y+.035,o.z),.5,.5,0x7f8498,18,M.rock)}
 for(const t of targets){m.rod(v(t.x-.1,y-.2,t.z),v(t.x-.1,y+1.9,t.z),.08,.07,oak,7,M.wood);m.beam(v(t.x-.9,y-.1,t.z),v(t.x-.1,y+1.3,t.z),.08,.08,oak,M.wood);m.local(at(v(t.x,y+1.35,t.z),half),()=>{for(const [R,c,z] of [[.62,0xc9a552,0],[.46,0xb8433a,.03],[.3,0xe8dcc0,.05],[.14,0xb8433a,.07]])m.rod(v(0,0,z-.12),v(0,0,z+.06),R,R,c,16,M.wood)})}
 // Kerb of the frost pond, benches, and a low wall along the drop.
 for(let i=0;i<22;i++){const a=i*TAU/22;m.local(at(v(POND.x+sin(a)*(POND.r+.25),y+.06,POND.z+cos(a)*(POND.r+.25)),a),()=>m.box(v(),.92,.34,.5,tint(0xa8a2b2,.8+.3*r()),M.rock))}
 for(const [x,z,a] of [[Q.x+1.6,Q.z-7,0],[Q.x-3,Q.z-6.6,.3],[POND.x+4.3,POND.z,half]])m.local(at(v(x,y,z),a),()=>{m.box(v(0,.45,0),1.7,.1,.46,trim,M.rock);for(const s of [-1,1])m.box(v(s*.6,.2,0),.24,.44,.4,stoneTones[1],M.rock)})
 for(const s of [-1,1]){const z=SCHOOL.z+s*3.4,x=SCHOOL.x-D-2.8;m.loft([[y,.62],[y+.2,.6],[y+.3,.42],[y+1.1,.38],[y+1.2,.52],[y+1.32,.5]].map(([h,q])=>[h,q,q,x,z]),trim,10,M.rock);m.local(at(v(x,y+1.32,z),-half),()=>{for(let i=0;i<3;i++){const a=i*TAU/3;m.beam(v(sin(a)*.3,0,cos(a)*.3),v(0,1.5,0),.07,.07,gold,M.metal)}m.oval(v(0,1.05,0),.24,.24,.24,0x9fdcff,12,8,M.glow)})}
}
// Seven stones in the western wood.
export function stoneRing(m){
 const r=rng(909);for(let i=0;i<7;i++){const a=i*TAU/7+.2,x=RING.x+sin(a)*5,z=RING.z+cos(a)*5,h=2.3+1.1*r();m.local(at(v(x,RING.y,z),a,.05*(r()-.5),.08*(r()-.5)),()=>{m.loft([[-.5,.58,.36],[.5,.62,.36],[h*.7,.5,.3],[h,.3,.2],[h+.12,.1,.08]],tint(0x77798a,.8+.3*r()),7,M.rock);m.line([v(-.12,h*.35,.37),v(.1,h*.5,.36),v(-.08,h*.62,.34),v(.12,h*.74,.31)],.022,0x7fd0ff,M.glow,4)})}
 m.rod(v(RING.x,RING.y-.3,RING.z),v(RING.x,RING.y+.28,RING.z),1.05,.95,0x6a6c7c,11,M.rock)
}
export function isleModel(m){
 const r=rng(66),y=ISLE.y;for(let i=0;i<9;i++){const a=i*TAU/9;m.oval(v(ISLE.x+sin(a)*2.1,y-.05,ISLE.z+cos(a)*2.1),.5+.2*r(),.34+.2*r(),.46,tint(0x7b8494,.8+.3*r()),7,5,M.rock)}m.loft([[y-.4,.42],[y+.55,.34],[y+.66,.46],[y+.74,.44]].map(([h,q])=>[h,q,q,ISLE.x,ISLE.z]),0x8f93a6,9,M.rock)
}
// ------------------------------------------------------------- what moves
let crystal,mirror,cracked,iceDisk,wardMesh
export const shardMesh=()=>crystal??=(()=>{const m=new Mesh();m.loft([[-.42,.01,.01],[-.1,.15,.07],[.14,.12,.06],[.44,.01,.01]],0x9fe4ff,5,M.ghost);m.loft([[-.34,.01,.01],[-.08,.08,.04],[.1,.06,.03],[.34,.01,.01]],0xe8fbff,5,M.glow);return m.pack()})()
function glassMesh(whole){
 const m=new Mesh(),r=rng(whole?5:6),n=20,c=(i)=>[0x5a86c8,0x6f9ad8,0x86b4e6,0x4d74b4][i%4];for(let i=0;i<n;i++)for(let j=0;j<3;j++){if(!whole&&(i*7+j*5)%9<3&&j>0)continue;const a=i*TAU/n,b=a+TAU/n,R0=j*.62,R1=R0+.62,g=whole?0:.03,p=(t,R)=>v(sin(t)*R,cos(t)*R,(whole?0:.05)*(r()-.5));m.face(p(a+g,R0+g),p(a+g,R1-g),p(b-g,R1-g),p(b-g,R0+g),tint(c(floor(r()*4)),(whole?1.15:.75)+.3*r()),M.glow,Z)}
 return m.pack()
}
const iceMesh=()=>iceDisk??=(()=>{const m=new Mesh(),r=rng(12),n=14,edge=i=>.9+.16*sin(i*2.3)+.06*sin(i*5.1);for(let i=0;i<n;i++){const a=i*TAU/n,b=a+TAU/n,p=(t,k,y)=>v(sin(t)*k,y,cos(t)*k),A=edge(i),B=edge((i+1)%n);m.tri(v(0,.03,0),p(a,A,.02),p(b,B,.02),tint(0xcfeeff,.86+.2*r()),M.snow,UP);m.face(p(a,A,.02),p(a,A*1.02,-.14),p(b,B*1.02,-.14),p(b,B,.02),0x7fb8d8,M.snow,v(sin(a),0,cos(a)))}for(let i=0;i<6;i++){const a=r()*TAU;m.beam(v(0,.034,0),v(sin(a)*.8,.034,cos(a)*.8),.012,.006,0x86bcd6,M.snow)}return m.pack()})()
const ward=c=>(wardMesh??={})[c]??=(()=>{const m=new Mesh();for(let k=0;k<3;k++)for(let i=0;i<18;i++){if((i+k*2)%6===5)continue;const a=i*TAU/18,b=a+TAU/18;m.local(at(v(),k*PI/3,0,k*.5),()=>m.beam(v(sin(a),cos(a),0),v(sin(b),cos(b),0),.035,.02,c,M.glow,Z))}return m.pack()})()
export const wardColour={fire:0xff8a3a,storm:0xa88aff,blade:0xe8eef8}
export function drawSchool(w,r){
 const s=w.s,t=s.time;if(s.zone)return
 const eye=r.cam.position,q=s.school||{},o=w.town.rooms.find(o=>o.type==='school')
 for(const p of s.ice||[]){const left=p.till-t;if(left>0&&!r.enclosed&&hypot(p.x-eye.x,p.z-eye.z)<90)r.draw(iceMesh(),at(v(p.x,p.y,p.z),p.x*3,0,0,v(p.r*min(1,left*.6,(t-p.born)*5+.1),1,p.r*min(1,left*.6,(t-p.born)*5+.1))),v(p.x,p.y,p.z),p.r+.4,1)}
 if(o&&(o.shown===r.frame||r.enclosed===o||hypot(o.mid.x-eye.x,o.mid.z-eye.z)<16)){
  const whole=q.end||q.step==='duel'&&!q.pale,m=whole?mirror??=glassMesh(true):cracked??=glassMesh(false),c=xf(o.mat,GLASS),face=mul(o.mat,at(GLASS));r.draw(m,face,c,2.2,.3,false,whole?1+.08*sin(t*1.7):.8)
  // Shards already won hang in the frame.
  for(const [i,k] of (q.shards||[]).entries())if(!whole)r.draw(shardMesh(),mul(face,at(v(sin(i*2.1+.5)*1.25,cos(i*2.1+.5)*1.25,.14),t*.6+i,0,0,.9)),c,1,.3,false)
 }
 if(r.enclosed)return
 const here=hypot(PRACTICE.x-eye.x,PRACTICE.z-eye.z)
 if(here<60){
  // Lessons: each student gathers a spark, throws it, and it bursts on the straw.
  for(const [i,id] of ['nia','osric','fen'].entries()){
   const a=w.folk.find(a=>a.id===id&&a.hp>0&&a.action==='practise');if(!a)continue
   const u=(t*.36+a.seed*.31)%1,to=add(targets[i],v(.1,1.35,0)),from=add(v(a.x,a.y+1.35,a.z),v(sin(a.yaw)*.55,0,cos(a.yaw)*.55)),k=i===1?'ice':i===2?'lumen':'cinder',size=i===1?.06:.075
   if(u<.52)r.draw(prop(k),at(from,t*5,0,0,size*smooth(.08,.45,u)),from,.3,1,false);else if(u<.7){const p=mix(from,to,(u-.52)/.18);for(let j=0;j<4;j++)r.draw(prop(k),at(mix(from,to,max(0,(u-.52-j*.012)/.18)),t*7,0,0,size*(1-j*.2)),p,.4,1,false)}else if(u<.82)for(let j=0;j<7;j++){const e=(u-.7)/.12,d=v(sin(j*2.4)*e*.5,cos(j*1.7)*e*.4,cos(j*2.4)*e*.5);r.draw(prop(i===1?'ice':'hit'),at(add(to,d),0,0,0,.035*(1-e)),to,.6,1,false)}
  }
 }
 for(const k of w.shardSites||[]){const y=k.y+.12*sin(t*1.6),p=v(k.x,y,k.z);if(hypot(k.x-eye.x,k.z-eye.z)<70){r.draw(shardMesh(),at(p,t*.8,0,0,1),p,.8,1,false);for(let i=0;i<5;i++){const a=t*1.4+i*1.26;r.draw(prop('ice'),at(add(p,v(sin(a)*.4,.3*sin(a*1.7),cos(a)*.4)),0,0,0,.014),p,.6,1,false)}}}
 for(const a of w.folk){
  if(a.chill>t&&a.hp>0)for(let i=0;i<7;i++){const u=i*2.4+t*.7,p=v(a.x+.42*sin(u),a.y+.25+i*.23,a.z+.42*cos(u));r.draw(prop('ice'),at(p,u,0,0,.035),p,.3,1,false)}
  if(a.ward&&a.hp>0){const p=v(a.x,a.y+1.05,a.z);r.draw(ward(wardColour[a.ward]),at(p,t*1.3,t*.7,0,1.06+.03*sin(t*6)),p,1.3,1,false)}
 }
}
