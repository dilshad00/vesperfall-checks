import {v,at,xf,add,sub,scale,mix,UP,Z,PI,TAU,rng,min,max,sin,cos,tint,blend,rgb,lerp,abs,floor,smooth,hypot,clamp,noise} from './core'
import {Mesh,MAT as M,chamfer,ring} from './mesh'
import {rooms,table,bed,shelf,chest,bottle,cup,candle,jug,openBook,rolled,orrery,bouquet,cask} from './rooms'
import {drop,fixed} from './sink'
import {quarries} from './houses'
import {half} from './layout'
import {HALL,diningHall,diningLights,layFeast} from './banquet'
import {NAVE,flames,throneHall,hallLights,layCourt,naveSolids,beamsOfGlass,sconce} from './throne'
import {ROOMS,chambers,chamberLights,layChambers,chamberLamps,chamberLight,chamberSolids,chamberShine,kitchenFire,bedFire,BED} from './chambers'
import * as G from './goods'
// The inside of the High Court: the throne hall (throne.js) and the rooms off it. Kitchen and guardroom to the west, library and the
// king's chamber to the east. +z is the gate.
const W=14.6,D=9.5,H=8.6,NX=5.7,pale=0xb3a99f,ash=[0x9d9490,0x8a8280,0xaba19a,0x7e7674,0xb6aca2],dark=0x4a4144,oak=0x4b2f20,walnut=0x6a4026,board=0x8f5f38,gold=0xd9a84e,iron=0x33323a,red=0x8e2230
// Openings: centre along the wall, half width, height to the springing.
const doorsZ=[[5.2,.95],[-4.6,.95]],crossX=10.4
export const torches=[...flames,[-6.3,2.45,2.4],[-14.22,2.45,-7.6],[-6.3,2.45,-7.4],[-14.22,2.5,8.9]]
const feastfire=[HALL.fire[0]+.62,.9,HALL.fire[1]]
// The west wing is three rooms: 1 kitchen, 2 dining hall, 3 guardroom.
const westRoom=z=>z>3.5?1:z>-5.75?2:3
const lights=[...torches.slice(flames.length).map(p=>[...p,2.6,[1,.62,.3]]),...chamberLamps,[...feastfire,4.6,[1,.5,.2]],[-12.9,1.2,HALL.fire[1],3.2,[1,.52,.22]],...[-1.35,1.35].map(q=>[HALL.table[0],3.3,HALL.table[1]+q,3.4,[1,.72,.42]])]
const hashy=(i,j,s)=>{const x=sin(i*127.1+j*311.7+s*74.7)*43758.5;return x-floor(x)}
const beams=chamberShine.map(([x,y,z,w,h])=>({x,y,z,a:-half,w,h,d:v(-.9,-1.05,0)}))
function bake(m){
 // Torches, hearths and windows light the stone once and for all.
 const V=m.v;for(let i=0;i<V.length;i+=12){const k=V[i+9];if(k===M.glow||k===M.candle||k===M.flare||k===M.outlook)continue
  const x=V[i],y=V[i+1],z=V[i+2],nx=V[i+3],ny=V[i+4],nz=V[i+5];const feast=abs(x)>NX+.15,gain=feast?.8:1;let r=feast?.66:.3,g=feast?.62:.31,b=feast?.6:.4
  for(const [lx,ly,lz,p,c] of lights){if((x<-NX-.2)!==(lx<-NX-.1)||(x>NX+.2)!==(lx>NX+.1)||x>NX+.2&&(z>0)!==(lz>0)&&abs(z)>.25||x<-NX-.2&&westRoom(z)!==westRoom(lz)&&abs(z-3.5)>.25&&abs(z+5.75)>.25)continue;const dx=lx-x,dy=ly-y,dz=lz-z,d2=dx*dx+dy*dy+dz*dz,d=Math.sqrt(d2)+.01,f=max(0,(dx*nx+dy*ny+dz*nz)/d*.72+.28)*p*gain/(1.1+d2*.34);const e=feast?.4:0;r+=(c[0]+(.9-c[0])*e)*f;g+=(c[1]+(.9-c[1])*e)*f;b+=(c[2]+(.9-c[2])*e)*f}
  if(feast){r*=.43;g*=.41;b*=.39}const lift=max(1,(r+g+b)/3/1.35);V[i+6]*=r/lift;V[i+7]*=g/lift;V[i+8]*=b/lift}
 return m
}
// A stone wall in its own frame, x from a to b, with arched ways through it.
export function wall(m,a,b,h,open,r,tone=1,far=false){
 const way=(x,y)=>open.some(([c,w,s])=>abs(x-c)<w&&y<s+w*1.05*Math.sqrt(max(0,1-((x-c)/w)**2)))
 const L=far?1.6:.92,K=far?.8:.45;for(let j=0;j*K<h-.01;j++)for(let x=a-(j%2)*L/2;x<b-.01;x+=L){
  const x0=max(a,x),x1=min(b,x+L-.012),y0=j*K,y1=min(h,y0+K-.012);if(x1-x0<.04)continue
  const parts=open.some(([c,w])=>x1>c-w-.1&&x0<c+w+.1)?3:1;for(let q=0;q<parts;q++){const p=lerp(x0,x1,q/parts),e=lerp(x0,x1,(q+1)/parts);if(way((p+e)/2,(y0+y1)/2))continue;m.face(v(p,y0,.012*r()),v(e,y0,.012*r()),v(e,y1,.01),v(p,y1,.01),tint(ash[floor(r()*5)],(.82+.26*r())*tone),M.rock,Z)}}
 for(const [c,w,s] of open)for(let i=0;i<(far?5:11);i++){const n=far?5:11,A=i*PI/n,B=(i+1)*PI/n-.02,P=(t,R)=>v(c+cos(t)*R,s+sin(t)*R*1.05,.05);m.face(P(A,w),P(A,w+.26),P(B,w+.26),P(B,w),tint(pale,.86+.24*(i%2)),M.rock,Z)}
 for(const [c,w,s] of open)for(const e of [-1,1])for(let j=0;j<(far?2:4);j++){const n=far?2:4;m.box(v(c+e*(w+.13),s*(j+.5)/n,.03),.26,s/n-.015,.1,tint(pale,.9+.14*(j%2)),M.rock)}
}
const both=(m,mat,a,b,h,open,r,far)=>{m.local(mat,()=>{m.local(at(v(0,0,.22)),()=>wall(m,a,b,h,open,r,1,far));m.local(at(v(0,0,-.22),PI),()=>wall(m,-b,-a,h,open.map(([c,w,s])=>[-c,w,s]),r,1,far));for(const [c,w,s] of open){for(const e of [-1,1])m.face(v(c+e*w,0,.22),v(c+e*w,0,-.22),v(c+e*w,s,-.22),v(c+e*w,s,.22),pale,M.rock,v(-e,0,0));for(let i=0;i<8;i++){const P=(t,z)=>v(c+cos(t)*w,s+sin(t)*w*1.05,z);m.face(P(i*PI/8,.22),P((i+1)*PI/8,.22),P((i+1)*PI/8,-.22),P(i*PI/8,-.22),pale,M.rock,v(0,-1,0))}}})}
export function pillar(m,x,z,r,far){
 const n=far?6:10;m.loft([[0,.62],[.16,.62],[.2,.52],[.42,.5],[.48,.4],[4.7,.37],[4.8,.44],[4.92,.42],[5.3,.62],[5.46,.66],[5.52,.6]].map(([y,q])=>[y,q,q,x,z]),pale,n,M.rock)
 if(!far)for(let i=0;i<4;i++){const a=i*half+PI/4;m.rod(v(x+sin(a)*.38,.46,z+cos(a)*.38),v(x+sin(a)*.38,4.8,z+cos(a)*.38),.09,.09,0xa0968e,7,M.rock)}
}
export function rib(m,a,b,rise,w,far){const n=far?5:12;let l=a;for(let i=1;i<=n;i++){const f=i/n,p=mix(a,b,f);p.y=lerp(a.y,b.y,f)+rise*sin(f*PI);m.beam(l,p,w,w*1.25,tint(pale,.9+.12*(i%2)),M.rock,UP);l=p}}
export function banner(m,x,y,z,yaw,w,h,c,mark){m.local(at(v(x,y,z),yaw),()=>{m.rod(v(-w/2-.12,0,.1),v(w/2+.12,0,.1),.03,.03,gold,6,M.metal);const N=8,p=(i,t)=>v((i/N-.5)*w,-h*t-(t>.99?.28*(1-abs(i/N-.5)*2):0),.1+.05*sin(i*1.7+t*2)*t);for(let i=0;i<N;i++)for(const [a,b] of [[0,.05],[.05,.35],[.35,.7],[.7,.95],[.95,1]])m.face(p(i,b),p(i+1,b),p(i+1,a),p(i,a),tint(a===0||a===.95||i===0||i===N-1?gold:c,.9+.14*sin(i*1.7)),M.cloth,Z);if(mark){const q=(X,Y)=>v(X*w,-h*.45+Y*w,.2);m.tri(q(-.2,-.2),q(.2,-.2),q(0,.02),gold,M.cloth,Z);for(const e of [-.2,0,.2])m.tri(q(e-.09,-.02),q(e+.09,-.02),q(e,.26-.3*abs(e)),gold,M.cloth,Z);m.face(q(-.24,-.3),q(.24,-.3),q(.24,-.22),q(-.24,-.22),gold,M.cloth,Z)}})}
const turned=(m,x,z,a,f)=>m.local(at(v(x,0,z),a),f)
function interior(m,r,q,far){
 m.face(v(-W,-.004,D),v(W,-.004,D),v(W,-.004,-D),v(-W,-.004,-D),0x2a2424,M.rock,UP)
 diningHall(m,r,far)
 throneHall(m,r,far)
 chambers(m,r,far)
 for(const [x,y,z] of torches.slice(flames.length))sconce(m,x,y,z,x<-10?-1:1,far)
 if(far)return
 fixed(()=>{diningLights(m,r);hallLights(m,r);chamberLights(m)})
 // The library's cage of iron before the cells.
 const bars=(x0,x1,z)=>{for(let x=x0;x<=x1;x+=.2)m.rod(v(x,0,z),v(x,2.7,z),.024,.024,iron,4,M.metal);for(const y of [.1,1.4,2.68])m.box(v((x0+x1)/2,y,z),x1-x0,.06,.07,iron,M.metal)};for(let z=-9.4;z<-6;z+=.2)if(z<-8.75||z>-7.35)m.rod(v(-11.4,0,z),v(-11.4,2.7,z),.024,.024,iron,4,M.metal);for(const y of [.1,1.4])for(const [a,b] of [[-9.45,-8.75],[-7.35,-5.97]])m.box(v(-11.4,y,(a+b)/2),.07,.06,b-a,iron,M.metal);m.box(v(-11.4,2.68,-7.7),.07,.06,3.5,iron,M.metal);m.local(at(v(-11.4,0,-7.35),2.2),()=>{for(let i=0;i<5;i++)m.rod(v(0,.08,.12+i*.29),v(0,2.6,.12+i*.29),.022,.022,iron,4,M.metal);for(const y of [.1,1.4,2.58])m.box(v(0,y,.68),.05,.05,1.32,iron,M.metal)})
 for(let i=0;i<16;i++)m.rod(v(-13.9+1.4*r(),.03,-8.8+1.6*r()),v(-13.6+1.4*r(),.05,-8.4+1.6*r()),.02,.012,0xc9a552,3,M.wood);m.box(v(-14,.42,-7.6),.8,.08,2,oak,M.wood);for(const z of [-8.4,-6.8])m.box(v(-14,.2,z),.7,.4,.08,oak,M.wood)
}
export function furnishCourt(m,r){
 layFeast(m,r);layCourt(m,r)
 layChambers(m,r)
 // Guardroom
 for(const x of [-9.4,-7.7])turned(m,x,-9.05,0,()=>{G.rack(m,v());for(let i=0;i<3;i++)G.sword(m,v(-.35+i*.35,.12,.12))});turned(m,-6.4,-6.9,-half,()=>{for(let i=0;i<3;i++)G.shield(m,v(-.7+i*.7,0,0))});G.dummy(m,v(-10.4,0,-8.7),.3);chest(m,v(-10.4,0,-6.4),1);G.bucket(m,v(-13.2,0,-6.2))
}
// The side rooms end below the floor of the galleries.
const seg=(x0,x1,z0,z1,top=5.1)=>[(x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,top]
const solids=[...[-1,1].flatMap(s=>{const x=[s*NX-.24,s*NX+.24];return [...(s<0?[[3.5,HALL.kitchen],[-5.75,HALL.guard]].flatMap(([z,x])=>[seg(-W,x-.8,z-.24,z+.24),seg(x+.8,-NX,z-.24,z+.24)]):[seg(NX,crossX-.8,-.24,.24),seg(crossX+.8,W,-.24,.24)])]}),
 ...naveSolids,...chamberSolids,seg(-11.46,-11.34,-9.5,-8.75,2.7),seg(-11.46,-11.34,-7.35,-5.97,2.7),[HALL.fire[0]+.55,HALL.fire[1],1.1,3.7,3],...[-3.55,1.35].flatMap(z=>[[HALL.x0+.2,z,.6,.9,3],[HALL.x1-.2,z,.6,.9,3]]),...[[-13,-3.1],[-13,.9],[-6.6,-2.9],[-6.6,1.95]].map(([a,b])=>[a,b,.36,.36,.9]),[-14,-7.6,.8,2,.5]]
rooms.court={w:W,d:D,H,R:0,colour:pale,roof:0x4a4650,cloth:red,custom:1,gate:4.2,tallDoor:4.5,door:0x4a2c1e,lampY:5.2,lampK:15,firePos:[NAVE.x-1.2,1,NAVE.fire],torches,fires:[[kitchenFire[0],.42,D-.58,1.3,1.1],[bedFire[0],.32,-D+.44,.95,.85],[HALL.fire[0]+.56,.42,HALL.fire[1],1.25,1.15],[NAVE.x-.56,.42,NAVE.fire,1.25,1.15]],solids,
 items:[['throne','The high seat',0,1.7,-7.6,.9],['cot','The king’s bed',BED[0]-.6,.9,BED[1],.9],['embers','Kitchen hearth',-10.6,1,8,1]],
 fill(m,r,q,far){interior(m,r,q,far);bake(m);if(!far)furnishCourt(m,r)}}
// Loose things in the west wing are lit by the fires that burn there.
export function wing(o,p){
 const q=xf(o.mat.clone().invert(),v(p.x,p.y,p.z)),put=(x,y,z)=>xf(o.mat,v(x,y,z))
 // The hall and its galleries share one great, calm light.
 if(abs(q.x)<NX+.1||q.y>5.4)return {lamp:put(0,9.4,.6),lampK:44,calm:true,fire:put(NAVE.x-1.3,1.1,NAVE.fire)}
 const k=q.x>0?q.z>0?'library':'bed':['','kitchen','dining','guard'][westRoom(q.z)];if(k==='dining')return {lamp:put(HALL.table[0],3.4,HALL.table[1]),lampK:8,calm:true,fire:put(HALL.fire[0]+1.1,1,HALL.fire[1])}
 const l=chamberLight(k);return {lamp:put(...l.lamp),lampK:l.lampK,calm:true,fire:put(...l.fire)}
}
// Shafts of light through the great window, drawn as thin air.
let shafts
export function drawCourt(w,r){
 const o=w.town.rooms.find(o=>o.type==='court');if(!o||o.shown!==r.frame&&r.enclosed!==o||r.night>.8)return
 if(!shafts){const m=new Mesh();for(const b of beams)for(let k=0;k<3;k++){const c=[1.1,.95,.72],x=(k-1)*b.w*.3,p=(u,y,t)=>v(b.x+cos(b.a)*u+b.d.x*t,b.y+y+b.d.y*t,b.z-sin(b.a)*u+b.d.z*t),T=(b.y)/1.05,j=m.count,h=b.h*.42;for(const [u,y,t,a] of [[x,-h,0,.06],[x,h,0,.06],[x,h,T,.008],[x,-h,T*.8,.008]])m.vertex(p(u,y,t),v(cos(b.a),0,-sin(b.a)),c,M.breeze,a,0);m.i.push(j,j+1,j+2,j,j+2,j+3)}beamsOfGlass(m);m.vapor=true;shafts=m.pack()}
 r.draw(shafts,o.mat,null,30,1,false,1-r.night)
}
