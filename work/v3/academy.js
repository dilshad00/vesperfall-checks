import {v,at,xf,sin,cos,abs,min,max,lerp,hypot,PI,TAU,tint,rng,Z,UP} from './core'
import {Mesh,MAT as M,ring} from './mesh'
import {SKIN as S,face,block,turned,beam} from './masonry'
import {rooms} from './rooms'
import {hearth,ringLight,wick} from './banquet'
import {skin,rug,lancet,rose} from './throne'
import {banner} from './castle'
import {drop,fixed} from './sink'
import {ACADEMY} from './places'
import * as J from './joinery'
import * as G from './goods'
import {sides,pane,roof,steps,lightUp,back,light,onSides,range,room} from './lane'
// Alderwick, the great school for the children of the vale, on its own terrace above Goldleaf Lane: a great
// hall, a wing for the magic arts and a wing for letters round a court, with a yard for the sword, a range for
// the bow, a wall with a gate, and towers over all of it.
// The gate looks down to the lane (towards -z). Halls are built with their door at +z and turned into place.
const half=PI/2,pale=0xc9c0b0,field=0xa39a8c,stone=0xb3a998,oak=0x6a4630,walnut=0x5a3823,board=0x85562f,slate=0x4a5a72,copper=0x4f8a7c,iron=0x3c3a42,brass=0xc0913f,gold=0xe0b04a,linen=0xe9e0cc
const lime={k:M.rock,size:1}
export const HOUSES=[0x8c2a2e,0x2c5a86,0x3a6a3c,0xb8862c]
const C=ACADEMY,warm=[1,.78,.54],day=[.84,.86,.9],fire=[1,.64,.38],violet=[.66,.52,1]
export const YARD={x:C.x+17.5,z:C.z-18.5,r:4.9},RANGE={x0:C.x-26.4,x1:C.x-11,z:C.z-19.4,n:5,step:1.5}
export const butts=Array.from({length:RANGE.n},(_,i)=>({x:RANGE.x0,y:C.y+1.25,z:RANGE.z+(i-2)*RANGE.step}))
// Towers: x, z from the middle, radius, height, seed.
const towers=[[-7.9,.4,1.7,19,41],[7.9,.4,1.7,19,43],[-8.4,22.4,2.5,27,47],[9,21.6,3,31,53],[-14.5,15.5,3.5,38,59],[14.6,13.2,2.3,24,61],[-25.9,-12.6,1.8,15,67],[-25.9,.8,2,17,71],[25.9,-12.6,1.8,15,73],[25.9,.8,2.2,19,79],[-4,-24,1.9,13,83],[4,-24,1.9,13,89],[-26.3,-24,1.6,11,97],[26.3,-24,1.6,11,101]]
// Walls between them: x0, z0, x1, z1, height.
const walls=[[-26.3,-24,-5.6,-24,4.4],[5.6,-24,26.3,-24,4.4],[-26.3,-24,-26.3,-13.6,4.4],[26.3,-24,26.3,-13.6,4.4],[-26.3,1.8,-16,15,5],[26.3,1.8,15,13,5]]
export const academyBoxes=(box)=>{for(const [x,z,r,h] of towers)box('tower',C.x+x,C.z+z,r*2,r*2,C.y-2,C.y+h);for(const [x0,z0,x1,z1,h] of walls){const l=hypot(x1-x0,z1-z0),n=abs(x1-x0)>.1&&abs(z1-z0)>.1?Math.ceil(l/1):1;for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n,X0=lerp(x0,x1,a),X1=lerp(x0,x1,b),Z0=lerp(z0,z1,a),Z1=lerp(z0,z1,b);box('wall',C.x+(X0+X1)/2,C.z+(Z0+Z1)/2,abs(X1-X0)+.9,abs(Z1-Z0)+.9,C.y-2,C.y+h)}}
 box('fountain',C.x,C.z-9,3.4,3.4,C.y-1,C.y+1.1);for(const b of butts)box('butt',b.x,b.z,.6,1.2,C.y-1,C.y+2.1);for(const q of dummies)box('dummy',q.x,q.z,.5,.5,C.y-1,C.y+1.9)}
export const dummies=[-1,0,1].map(i=>({x:YARD.x+6.6,z:YARD.z+i*2.3}))
// ------------------------------------------------------------- outside
function hallShell(m,q,far,{windows,front=[],tall=2.6,wide=1.3,seed=1,tower=true}){
 const {w,d,H,R}=q,g=q.gate/2
 sides(w,d,(k,a,l,z)=>m.local(at(v(),a),()=>{
  const door=k==='f';for(const [x0,x1,y0] of door?[[-l,-g,-.6],[g,l,-.6],[-g,g,q.tallDoor]]:[[-l,l,-.6]])pane(m,x0,x1,y0,H,z,stone,S.castle,far)
  const X=door?front:k==='b'?[]:windows.map(x=>x*(k==='l'?1:-1));for(const [i,x] of X.entries())lancet(m,x,1.7,z+.07,0,wide,tall,seed+i+(k==='r'?9:0),far)
  block(m,v(0,.15,z+.1),2*l+.3,.9,.3,tint(field,.9),S.ashlar,{skip:'bu'});block(m,v(0,H-.1,z+.14),2*l+.5,.34,.36,pale,S.ashlar);if(!far)for(let i=0,n=Math.round(l*2/.7);i<n;i++)block(m,v(-l+.35+i*(2*l-.7)/(n-1),H-.42,z+.16),.22,.3,.26,tint(pale,.9),S.ashlar)
  // Stepped buttresses with a pinnacle on each.
  if(k==='l'||k==='r'){const P=windows.length>1?windows.slice(1).map((x,i)=>(x+windows[i])/2):[0];P.push(windows[0]-(windows.length>1?(windows[1]-windows[0])/2:2),windows.at(-1)+(windows.length>1?(windows[1]-windows[0])/2:2));for(const x0 of P){const x=x0*(k==='l'?1:-1);if(abs(x)>l-.3)continue;for(const [y0,y1,D] of [[-.6,H*.45,1.25],[H*.45,H*.78,.8],[H*.78,H+.3,.5]]){block(m,v(x,(y0+y1)/2,z+D/2),.66,y1-y0,D,tint(pale,.95),S.ashlar,{skip:'b'});face(m,[v(x-.36,y1,z+D+.03),v(x+.36,y1,z+D+.03),v(x+.36,y1+.3,z+D*.45),v(x-.36,y1+.3,z+D*.45)],pale,S.ashlar,v(0,.8,.5))}m.loft([[H+.3,.3],[H+1.1,.26],[H+1.2,.36],[H+2.5,.02]].map(([a,r])=>[a,r,r,x,z+.3]),tint(pale,1.05),4,M.rock)}}
 }))
 for(const f of [0,PI])m.local(at(v(),f),()=>{const n=far?2:7;for(let i=0;i<n;i++)for(const s of [-1,1]){const a=i/n,b=(i+1)/n,Y=t=>H+R*(1-t);face(m,[v(s*w*a,H,d),v(s*w*b,H,d),v(s*w*b,Y(b),d),v(s*w*a,Y(a),d)],stone,S.castle,Z)}for(const s of [-1,1])for(let i=0;i<7;i++)beam(m,v(s*w*(1-i/7)*1.03,H+R*i/7+.1,d+.06),v(s*w*(1-(i+1)/7)*1.03,H+R*(i+1)/7+.1,d+.06),.36,.5,tint(pale,.94+.1*(i%2)),S.ashlar);rose(m,0,H+R*.3,d+.05,0,min(1.9,w*.27),far);m.loft([[H+R,.3],[H+R+.6,.26],[H+R+.7,.38],[H+R+2.2,.02]].map(([a,r])=>[a,r,r,0,d]),pale,4,M.rock)})
 roof(m,{w,D:d-.16,E:H,R,over:0,eave:.34,c:slate},far)
 // A ridge of iron flowers, and dormers in the roof.
 if(!far)for(let z=-d+.8;z<d-.6;z+=.72){m.rod(v(0,H+R+.1,z),v(0,H+R+.5,z),.018,.012,iron,4,M.metal);m.oval(v(0,H+R+.56,z),.045,.08,.045,gold,5,4,M.metal)}
 for(const s of [-1,1])for(let i=0,n=Math.floor(d/2.6);i<n;i++){const z=-d+2.6+i*(2*d-5.2)/max(1,n-1),y=H+R*.36,x=s*w*.64;m.local(at(v(x,y-.5,z),s*half),()=>{block(m,v(0,.6,.1),1.1,1.3,1.4,stone,S.castle,{skip:'b'});m.view(0,.72,.82,.56,.7);face(m,[v(-.75,1.15,.95),v(-.75,1.15,-1.3),v(0,2.05,-1.3),v(0,2.05,.95)],slate,S.slate,v(-.8,.7,0));face(m,[v(.75,1.15,-1.3),v(.75,1.15,.95),v(0,2.05,.95),v(0,2.05,-1.3)],slate,S.slate,v(.8,.7,0));face(m,[v(-.62,1.2,.82),v(.62,1.2,.82),v(0,1.95,.82)],stone,S.castle,Z)})}
 // The great door under its pointed arch.
 m.local(at(v(0,0,d)),()=>{const T=q.tallDoor;for(const [k,o] of [[0,.0],[1,.34]])for(let i=0,n=far?6:13;i<n;i++){const A=i*PI/n,B=A+PI/n,P=t=>v(cos(t)*(g+.16+o),T-1+(sin(t)**.8)*(1.25+o),.2-.1*k+.12);beam(m,P(A),P(B),.34,.34,tint(pale,i%2?1.06:.92),S.ashlar,Z)}for(const s of [-1,1]){block(m,v(s*(g+.3),(T-1)/2,.22),.5,T-.9,.5,pale,S.ashlar);turned(m,v(s*(g+.02),0,.42),[[0,.16],[.16,.17],[.24,.1],[T-1.3,.1],[T-1.15,.17],[T-1,.18]],far?6:10,tint(pale,1.05),S.ashlar)}steps(m,q.gate+1,.1,3)})
 void tower
}
rooms.ahall={w:6.5,d:11,H:7.2,R:6.8,custom:1,keepAll:1,smoke:1,gate:2.7,tallDoor:3.7,colour:stone,roof:slate,cloth:HOUSES[0],door:0x5a3a24,torches:[],fires:[[6,.3,2,.9,1.1]],firePos:[5,1.2,2],lampY:5,lampK:8,chimneyAt:[6.4,17,2],solids:[[0,-8.6,11.6,3.4,.44,0,1],[6.1,2,.9,2.9,3]],items:[['lectern','The book of names',0,1.5,-6.6,.9]],fill:greatHall}
rooms.arcane={w:5.6,d:7,H:5.6,R:5.4,custom:1,keepAll:1,gate:2.7,tallDoor:3.5,colour:stone,roof:slate,cloth:0x4a3a8a,door:0x3a2c5a,torches:[],fires:[],firePos:[0,1.2,-5],lampY:4.4,lampK:6,solids:[],items:[['orb','The great orb',0,1.3,-5.2,.9]],fill:magicHall}
rooms.letters={w:5.6,d:7,H:5.6,R:5.4,custom:1,keepAll:1,gate:2.7,tallDoor:3.5,colour:stone,roof:slate,cloth:0x2c5a86,door:0x4a3420,torches:[],fires:[],firePos:[0,1.2,-5],lampY:4.4,lampK:6,solids:[],items:[['atlas','The great globe',-3.6,1.1,-5.4,.9]],fill:lettersHall}
for(const k of ['ahall','arcane','letters']){const {w,d,H,gate}=rooms[k],g=gate/2;rooms[k].walls=[[-w,0,.5,2*d+.4,H+.6,-2],[w,0,.5,2*d+.4,H+.6,-2],[-(w+g)/2,d,w-g,.5,H+.6,-2],[(w+g)/2,d,w-g,.5,H+.6,-2],[0,d,gate,.5,H+.6,3.6],[0,-d,2*w,.5,H+.6,-2]]}
export function academyShell(m,type,detail){const far=!detail,q=rooms[type];hallShell(m,q,far,type==='ahall'?{windows:[-8.4,-4.9,-1.4,5.4,8.6],front:[-4.2,4.2],tall:3.7,wide:1.5,seed:5}:{windows:[-4.4,0,4.4],front:[-3.9,3.9],tall:2.6,wide:1.25,seed:type==='arcane'?33:57})}
// A round tower of dressed stone: foot, shaft, a walk on corbels, a tall roof of slate and a flag.
function tower(m,x,y,z,q,h,far,seed){
 const n=far?9:16,r=rng(seed),c=tint(stone,.84+.18*r()),top=y+h,hat=q*3.1,roofC=tint(slate,.85+.3*r());turned(m,v(x,0,z),[[y,q*1.16],[y+1.5,q*1.14],[y+1.9,q],...(far?[]:[[y+h*.5,q]]),[top-1.7,q],[top-1,q*1.2],[top,q*1.2]],n,c,S.castle,{caps:false})
 turned(m,v(x,0,z),[[top,q*1.34],[top+hat*.16,q*.94],[top+hat*.5,q*.5],[top+hat,.03]],n,roofC,S.slate,{caps:false});for(let i=0;i<n;i++){const a=i*TAU/n,b=a+TAU/n;face(m,[v(x+sin(a)*q*1.34,top,z+cos(a)*q*1.34),v(x+sin(b)*q*1.34,top,z+cos(b)*q*1.34),v(x+sin(b)*q,top,z+cos(b)*q),v(x+sin(a)*q,top,z+cos(a)*q)],oak,S.plank,v(0,-1,0))}
 m.rod(v(x,top+hat-.3,z),v(x,top+hat+1.3,z),.06,.025,brass,5,M.metal);const c0=HOUSES[seed%4];for(const s of [-1,1])m.face(v(x+.02,top+hat+1.2,z+.01*s),v(x+.9,top+hat+1.08,z+.14*s),v(x+.85,top+hat+.72,z+.14*s),v(x+.02,top+hat+.7,z+.01*s),c0,M.cloth,v(0,0,s))
 if(far){for(let i=0;i<5;i++){const a=i*TAU/5+seed;m.local(at(v(x+sin(a)*q*1.01,y+h*(.35+.11*i),z+cos(a)*q*1.01),a),()=>m.view(0,0,.03,.4,.9))}return}
 for(const g of [y+1.9,y+h*.5,top-1.7])turned(m,v(x,0,z),[[g-.1,q*1.02],[g-.06,q*1.07],[g+.1,q*1.07],[g+.14,q*1.02]],n,pale,S.ashlar,{caps:false})
 for(let i=0;i<n;i++){const a=(i+.5)*TAU/n;m.local(at(v(x+sin(a)*q*1.0,0,z+cos(a)*q*1.0),a),()=>block(m,v(0,top-1.35,.14),.24,.6,.34,pale,S.ashlar,{skip:'b'}))}
 const light=(a,w)=>m.local(at(v(x+sin(a)*(q-.03),w,z+cos(a)*(q-.03)),a),()=>{m.view(0,0,.07,.36,1.05);for(const s of [-1,1])block(m,v(s*.25,0,.05),.13,1.25,.2,pale,S.ashlar,{skip:'b'});block(m,v(0,.66,.05),.66,.15,.24,pale,S.ashlar,{skip:'b'});block(m,v(0,-.62,.07),.7,.12,.3,pale,S.ashlar,{skip:'b'})})
 for(let w=y+3.6,i=0;w<top-2.6;w+=4.3,i++)for(let j=0;j<3;j++)light(seed+i*.8+j*TAU/3,w);for(let j=0;j<5;j++)light(seed*.3+j*TAU/5,top-.1-1.9)
}
// Everything between the halls: towers, walls, gate, court, range and yard. Built where it stands.
export function academyGrounds(m,far){
 const r=rng(4242),y=C.y
 for(const [x,z,q,h,s] of towers)tower(m,C.x+x,y-1.6,C.z+z,q,h+1.6,far,s)
 // Two bridges high up between the towers behind the hall.
 const bridge=(a,b,h)=>{const A=v(C.x+towers[a][0],y+h,C.z+towers[a][1]),B=v(C.x+towers[b][0],y+h,C.z+towers[b][1]);beam(m,A,B,1.7,.4,stone,S.castle,UP);const d=B.clone().sub(A).normalize(),n=v(-d.z,0,d.x);for(const s of [-1,1]){beam(m,A.clone().addScaledVector(n,s*.8).add(v(0,.6,0)),B.clone().addScaledVector(n,s*.8).add(v(0,.6,0)),.2,.9,pale,S.castle,UP)}beam(m,A.clone().add(v(0,3,0)),B.clone().add(v(0,3,0)),2.3,.24,slate,S.slate,UP);const L=A.distanceTo(B),k=Math.round(L/1.5);for(let i=1;i<k;i++)for(const s of [-1,1]){const p=A.clone().lerp(B,i/k).addScaledVector(n,s*.8);m.rod(p.clone().add(v(0,1,0)),p.clone().add(v(0,2.9,0)),.07,.07,pale,5,M.rock)}let l=null;for(let i=0;i<=8;i++){const p=A.clone().lerp(B,i/8);p.y-=.3+2.4*(abs(i/4-1)**2.2);if(l)beam(m,l,p,1.1,.3,pale,S.castle,UP);l=p}}
 bridge(4,2,16);bridge(3,5,14)
 for(const [x0,z0,x1,z1,h] of walls){const A=v(C.x+x0,0,C.z+z0),B=v(C.x+x1,0,C.z+z1),L=A.distanceTo(B),a=Math.atan2(B.x-A.x,B.z-A.z);m.local(at(v((A.x+B.x)/2,y,(A.z+B.z)/2),a-half),()=>{const n=far?1:Math.ceil(L/2.2);for(let i=0;i<n;i++)block(m,v(lerp(-L/2,L/2,(i+.5)/n),h/2-.8,0),L/n,h+1.6,.9,tint(stone,.94+.1*r()),S.castle,{shift:i*.31});block(m,v(0,h+.06,0),L,.16,1.2,pale,S.ashlar);for(let i=0,k=Math.round(L/(far?3.4:1.5));i<k;i++)for(const s of far?[1]:[-1,1])block(m,v(lerp(-L/2,L/2,(i+.5)/k),h+.45,s*.48),.62,.7,.24,tint(pale,.9+.14*r()),S.ashlar)})}
 // The gate: an arch between two towers, the school's sign over it, the leaves standing open.
 m.local(at(v(C.x,y,C.z-24),PI),()=>{block(m,v(0,6.3,0),6,3.4,1.7,stone,S.castle);for(let i=0,n=far?6:13;i<n;i++){const A=i*PI/n,B=A+PI/n,P=t=>v(cos(t)*2.25,2.9+sin(t)*1.9,.8);beam(m,P(A),P(B),.5,.5,tint(pale,i%2?1.06:.92),S.ashlar,Z)}for(let i=0;i<5;i++)block(m,v(-2.4+1.2*i,8.35,.7),.66,.8,.3,pale,S.ashlar)
  m.rod(v(0,6.5,.8),v(0,6.5,1.02),1.15,1.15,0x2c3a66,far?10:26,M.rock);for(let i=0;i<4;i++){const a=i*half,P=(t,R)=>v(cos(t)*R,6.5+sin(t)*R,1.04);m.tri(P(a+.08,.1),P(a+.1,1.02),P(a+half-.1,1.02),HOUSES[i],M.rock,Z)}m.oval(v(0,6.5,1.05),.24,.24,.1,gold,10,6,M.metal)
  if(!far)for(const s of [-1,1])m.local(at(v(s*2.1,0,-.5),s*-1.25),()=>{for(let i=0;i<5;i++)block(m,v(-s*(.2+i*.4),1.9,0),.38,3.8,.12,tint(board,.85+.06*i),S.beam,{grain:'y'});for(const h of [.7,1.9,3.1])m.box(v(-s*1,h,.08),1.9,.12,.04,iron,M.metal)})})
 // Flagged court, the ways, and a fountain with a book of stone.
 const flag=(x0,x1,z0,z1)=>{const n=far?6:2.2;for(let x=x0;x<x1-.01;x+=n)for(let z=z0;z<z1-.01;z+=n)face(m,[v(x,y+.03,min(z1,z+n)),v(min(x1,x+n),y+.03,min(z1,z+n)),v(min(x1,x+n),y+.03,z),v(x,y+.03,z)],tint(0xb0a796,.86+.24*r()),S.flag,UP)}
 flag(C.x-2.4,C.x+2.4,C.z-24.6,C.z-14);flag(C.x-9,C.x+9,C.z-14,C.z-.6)
 const fx=C.x,fz=C.z-9;m.loft([[y,1.75],[y+.5,1.7],[y+.56,1.85],[y+.68,1.85],[y+.68,1.55],[y+.4,1.5]].map(([a,q])=>[a,q,q,fx,fz]),pale,far?10:28,M.rock);m.rod(v(fx,y+.5,fz),v(fx,y+.52,fz),1.55,1.55,0x5a9ab0,far?10:28,M.metal);m.loft([[y+.3,.34],[y+1.1,.2],[y+1.5,.24],[y+1.56,.7],[y+1.66,.72]].map(([a,q])=>[a,q,q,fx,fz]),pale,far?8:18,M.rock)
 m.local(at(v(fx,y+1.7,fz),PI,-.35),()=>{for(const s of [-1,1]){for(let i=0;i<4;i++)m.face(v(s*i*.14,.1+.1*sin(i),.34),v(s*(i+1)*.14,.1+.1*sin(i+1),.34),v(s*(i+1)*.14,.1+.1*sin(i+1),-.34),v(s*i*.14,.1+.1*sin(i),-.34),linen,M.rock,UP);m.box(v(s*.29,.05,0),.58,.06,.74,0x8c2a2e,M.rock)}})
 if(!far)for(let i=0;i<8;i++){const a=i*TAU/8,P=t=>v(fx+sin(a)*(.62+.75*t),y+1.62+.5*t-1.7*t*t,fz+cos(a)*(.62+.75*t));let l=P(0);for(let k=1;k<=6;k++){const p=P(k/6);m.rod(l,p,.022,.02,0xbfe8f2,4,M.ghost);l=p}}
 for(const s of [-1,1])for(const z of [-13,-5,-1.6]){const x=C.x+s*8.2,Zz=C.z+z;m.loft([[y,.3],[y+.14,.3],[y+.2,.1],[y+2.3,.08],[y+2.36,.2]].map(([a,q])=>[a,q,q,x,Zz]),iron,far?5:8,M.metal);m.loft([[y+2.4,.14],[y+2.8,.19]].map(([a,q])=>[a,q,q,x,Zz]),0xffc870,6,M.glow);m.loft([[y+2.8,.25],[y+3.1,.03]].map(([a,q])=>[a,q,q,x,Zz]),iron,6,M.metal)}
 for(const s of [-1,1])for(const z of [-9])m.local(at(v(C.x+s*5,y,C.z+z),s*-half),()=>{m.box(v(0,.46,0),2,.1,.5,pale,M.rock);for(const e of [-1,1])m.box(v(e*.75,.22,0),.26,.44,.44,stone,M.rock)})
 for(const [i,c] of HOUSES.entries())banner(m,C.x+(i<2?-1:1)*(i%2?5.3:2.95),y+6.2,C.z-.04,PI,1,3.2,c,!far)
 // The yard of the sword: sand in a ring of oak, straw men, racks.
 for(let i=0,n=far?12:30;i<n;i++){const a=i*TAU/n,b=a+TAU/n,P=(t,R)=>v(YARD.x+sin(t)*R,y+.035,YARD.z+cos(t)*R);for(const [R0,R1] of [[0,2.2],[2.2,YARD.r]])m.face(P(a,R0),P(a,R1),P(b,R1),P(b,R0),tint(0xcdb284,.9+.2*r()),M.rock,UP);if(!(i%2)&&!far){m.rod(v(YARD.x+sin(a)*YARD.r,y,YARD.z+cos(a)*YARD.r),v(YARD.x+sin(a)*YARD.r,y+.3,YARD.z+cos(a)*YARD.r),.09,.08,oak,6,M.wood)}}
 for(const q of dummies){m.rod(v(q.x,y-.2,q.z),v(q.x,y+1.7,q.z),.06,.05,oak,6,M.wood);m.beam(v(q.x,y+1.32,q.z-.5),v(q.x,y+1.32,q.z+.5),.07,.07,oak,M.wood);m.oval(v(q.x,y+1.1,q.z),.2,.34,.24,0xc9a552,10,7,M.cloth);m.oval(v(q.x,y+1.66,q.z),.13,.15,.13,0xc9a552,9,6,M.cloth);m.box(v(q.x,y+.95,q.z),.43,.06,.5,0x7a4a2c,M.cloth)}
 m.local(at(v(YARD.x-1,y,YARD.z-4.3-.5),0),()=>{for(const s of [-1,1])m.rod(v(s*1.1,0,0),v(s*1.1,1.2,0),.05,.05,oak,6,M.wood);for(const h of [.4,1.05])m.beam(v(-1.1,h,0),v(1.1,h,0),.06,.06,oak,M.wood);if(!far)for(let i=0;i<7;i++)m.beam(v(-.9+i*.3,.1,.1),v(-.9+i*.3,1.3,-.06),.05,.025,tint(0xc49a62,.9+.04*i),M.wood)})
 // The range: butts of straw with painted rings, and a line to stand on.
 for(const b of butts)m.local(at(v(b.x-.05,b.y,b.z),half),()=>{for(const [R,c,z] of [[.58,0xc9a552,0],[.44,0xb8433a,.03],[.29,0xe8dcc0,.05],[.13,0xd8a93a,.07]])m.rod(v(0,0,z-.2),v(0,0,z+.02),R,R,c,far?10:20,M.wood);for(const s of [-1,1])m.rod(v(s*.5,-1.3,-.3),v(s*.16,.6,-.16),.045,.04,oak,5,M.wood)})
 m.box(v(RANGE.x1,y+.035,RANGE.z),.12,.03,RANGE.n*RANGE.step+.6,linen,M.rock)
}
// ------------------------------------------------------------- inside
function shellIn(h,q,far,{windows,front,wide,tall,seed}){
 const b=room(q,q.H),top=q.H+q.R-.5,X1=b.x1,g=q.gate/2;onSides(h,b,(s,X)=>{const [l,e]=range(b,s,X);skin(h,l,e,0,s==='n'||s==='s'?x=>q.H+(top-q.H)*(1-min(1,abs(x)/X1)):()=>q.H,s==='n'?[{o:0,w:g,lo:0,hi:()=>q.tallDoor}]:[],0xc2b8a6,S.castle,far?2:1);const W=s==='e'||s==='w'?windows:s==='n'?front:[];for(const [i,z] of W.entries())lancet(h,X(z),1.7,.03,0,wide,tall,seed+i+(s==='e'?9:0),far);if(s==='n'||s==='s')rose(h,0,q.H+q.R*.3,.05,0,min(1.9,q.w*.27),far)})
 // Hammer beams and boards.
 for(const e of [-1,1])for(let i=0,n=far?2:5;i<n;i++)for(let j=0,k=far?4:Math.round(q.d);j<k;j++){const P=(t,z)=>v(e*X1*(1-t),lerp(q.H,top,t),z),a=lerp(b.z0,b.z1,j/k),f=lerp(b.z0,b.z1,(j+1)/k);face(h,[P(i/n,a),P(i/n,f),P((i+1)/n,f),P((i+1)/n,a)],0x6a4a34,S.plank,v(-e*(top-q.H),-X1,0).normalize())}
 const N=Math.round(q.d/1.75);for(let i=0;i<=N;i++){const z=lerp(b.z0+.3,b.z1-.3,i/N);for(const e of [-1,1]){beam(h,v(e*X1,q.H-.1,z),v(0,top-.1,z),.24,.26,oak,S.beam,Z);block(h,v(e*(X1-.8),q.H-.05,z),1.7,.26,.26,oak,S.beam,{grain:'x'});let l=null;for(let k=0;k<=5;k++){const a=k/5*half,p=v(e*(X1-1.6*sin(a)),q.H-1.5+1.45*(1-cos(a)),z);if(l)beam(h,l,p,.2,.2,oak,S.beam,Z);l=p}l=null;for(let k=0;k<=5;k++){const a=k/5*half,p=v(e*(X1-1.6)*(1-sin(a)),q.H+.1+q.R*.5*(1-cos(a))+q.R*.16*sin(a),z);if(l)beam(h,l,p,.18,.2,oak,S.beam,Z);l=p}block(h,v(e*(X1-1.6),q.H-.42,z),.22,.5,.22,gold,S.beam)}}
 return b
}
const d0=(m)=>(key,x,z,yaw=0,y=.026,k=1)=>drop(m,key,v(x,y,z),yaw,k)
export const TABLES=[-4.2,-1.55,1.55,4.2],BENCH=.66,ROWS=[7.6,-4.2]
function greatHall(m,r,q,far){
 const h=new Mesh(),b=shellIn(h,q,far,{windows:[-8.4,-4.9,-1.4,5.4,8.6],front:[-4.2,4.2],wide:1.5,tall:3.7,seed:5});J.floorOf(h,b,S.flag,0xb0a594,far)
 block(h,v(0,.22,-8.6),11.6,.44,3.4,pale,S.ashlar);block(h,v(0,.11,-6.65),11.6,.22,.5,pale,S.ashlar)
 h.local(at(v(b.x1+.03,0,2),-half),()=>hearth(h,far,{top:5.4,slab:1.6,hood:S.castle,arms:()=>{}}))
 if(!far){rug(h,0,1.2,1.3,12.6,HOUSES[1],false,.012);for(const [i,c] of HOUSES.entries())for(const e of [-1,1])banner(h,e*(b.x1-.1),5.6,[6.95,3.7,-3.15,-6.6][i],-e*half,1.1,2.3,c,true);banner(h,-2.9,7,-b.z1+.2,0,1.2,3.6,HOUSES[0],true);banner(h,2.9,7,-b.z1+.2,0,1.2,3.6,HOUSES[3],true)}
 lightUp(h,[[5,1.3,2,4.2,fire],...[-7,-3.5,0,3.5,7].map(z=>[0,4.6,z,5.4,warm]),...[-8.4,-1.4,8.6].flatMap(z=>[-1,1].map(e=>[e*5,3.4,z,2.8,day]))],[.66,.63,.6],.5);m.append(h);if(far)return
 const d=d0(m);for(const [i,x] of TABLES.entries())for(let k=0;k<4;k++){const z=6.3-k*3.1;d('table:1,2.9,.78,'+0x7a5230,x,z);for(const e of [-1,1])d('table:.34,2.8,.45,'+0x6a4630,x+e*BENCH*1.24,z);d('candlestand',x,z,0,.806);d(i%2?'platter':'tome',x,z+.9,0,.806);d('cup',x-.25,z-.7,0,.806);d('cup',x+.25,z-.3,0,.806)}
 d('table:6.4,.9,.8,'+walnut,0,-8.9,0,.45);for(let i=-2;i<=2;i++)d('stall',i*1.3,-9.85,0,.45);for(const e of [-1,1])d('branch:3',e*2.2,-8.9,0,1.28);d('lectern',0,-7.3,PI,.45)
 // Hundreds of candles that nobody has hung up anywhere.
 fixed(()=>{const q=rng(808);for(let i=0;i<110;i++){const x=(q()-.5)*11,z=(q()-.5)*18,y=4.1+2.4*q();wick(m,x,y,z,.16+.1*q(),.022)}})
}
export const ORB=v(0,1.55,-5.2),CIRCLE={z:.6,r:2.5}
function magicHall(m,r,q,far){
 const h=new Mesh(),b=shellIn(h,q,far,{windows:[-4.4,0,4.4],front:[-3.9,3.9],wide:1.25,tall:2.6,seed:33});J.floorOf(h,b,S.flag,0x8f8aa0,far)
 // Three rings of brass and a star let into the floor.
 const c=CIRCLE,P=(a,R,y=.032)=>v(sin(a)*R,y,c.z+cos(a)*R),n=far?20:44;for(const [R,w,k] of [[c.r+.5,.09,gold],[c.r-.1,.05,brass],[1.1,.06,gold]])for(let i=0;i<n;i++){const a=i*TAU/n,e=a+TAU/n;h.face(P(a,R-w),P(a,R),P(e,R),P(e,R-w),k,M.metal,UP)}
 for(let i=0;i<7;i++){const a=i*TAU/7,e=a+3*TAU/7;h.beam(P(a,c.r-.1,.026),P(e,c.r-.1,.026),.05,.014,brass,M.metal)}
 if(!far){for(let i=0;i<14;i++){const a=i*TAU/14;h.oval(P(a,c.r+.2,.03),.07,.008,.07,[0x6fd8ff,0xffb060,0xb090ff][i%3],8,3,M.glow)}for(const e of [-1,1])for(const [i,z] of [-2.2,2.2].entries())banner(h,e*(b.x1-.1),4.9,z,-e*half,1,2.4,[0x4a3a8a,0x2c5a86][i],true)}
 // The orb on its three claws.
 turned(h,v(0,0,ORB.z),[[0,.7],[.14,.72],[.2,.4],[.8,.26],[1,.42],[1.06,.4]],far?10:18,pale,S.ashlar);for(let i=0;i<3;i++){const a=i*TAU/3;h.line([v(sin(a)*.34,1.04,ORB.z+cos(a)*.34),v(sin(a)*.5,1.35,ORB.z+cos(a)*.5),v(sin(a)*.36,1.72,ORB.z+cos(a)*.36)],[.05,.035,.015],gold,M.metal,6)}h.oval(ORB,.34,.34,.34,0x9f8cff,far?10:20,far?6:14,M.glow)
 lightUp(h,[[0,1.6,ORB.z,4,violet],[0,4.4,2,4.4,warm],[0,4.4,-2.4,3.4,violet],...[-1,1].flatMap(e=>[-4.4,0,4.4].map(z=>[e*4.4,3,z,2.3,day]))],[.6,.58,.68],.5);m.append(h);if(far)return
 const d=d0(m);for(const e of [-1,1]){d('bookcase:1.6,2.6,'+(41+e),e*4.9,-5.9+.1,e*-half);d('apothecary',e*4.95,-2.1,e*-half,.026,.85);d('worktop:0.8,1.9,'+(7+e),e*4.5,3.2);d('phials:3',e*4.5,2.7,0,.89);d('phials:2',e*4.5,3.7,half,.89);d('tome',e*4.45,3.25,.4*e,.89);d('cauldron',e*3.7,-4.9);d('branch:3',e*2,-6.3,0,.03,1.6)}d('mortar',2.6,-6.1)
 fixed(()=>{ringLight(m,0,4.1,c.z,.9,12,q.H+q.R*.4);G.wallMap(m,v(-2.2,3.1,-b.z1+.12),0,1.6,1);G.wallMap(m,v(2.2,3.1,-b.z1+.12),0,1.6,1)})
}
export const DESKS=[[-2.9,1],[-2.9,3.1],[0,1],[0,3.1],[2.9,1],[2.9,3.1]]
function lettersHall(m,r,q,far){
 const h=new Mesh(),b=shellIn(h,q,far,{windows:[-4.4,0,4.4],front:[-3.9,3.9],wide:1.25,tall:2.6,seed:57});J.floorOf(h,b,S.plank,0x8a6648,far)
 // The slate with today's lesson on it.
 block(h,v(0,2.1,-b.z1+.1),3.6,1.9,.1,walnut,S.beam,{grain:'x'});block(h,v(0,2.1,-b.z1+.16),3.3,1.6,.04,0x26302e,lime);if(!far){const q=rng(12);for(let j=0;j<5;j++){let x=-1.45;while(x<1.2){const w=.08+.2*q();h.line([v(x,2.65-j*.24,-b.z1+.185),v(x+w*.5,2.69-j*.24-.05*q(),-b.z1+.185),v(x+w,2.65-j*.24,-b.z1+.185)],.009,0xe8e4d8,M.cloth,3);x+=w+.07}}rug(h,0,-3,2.4,2.6,HOUSES[2],false,.012)}
 lightUp(h,[[0,4.4,2,4.6,warm],[0,4.4,-3,4.2,warm],...[-1,1].flatMap(e=>[-4.4,0,4.4].map(z=>[e*4.4,3,z,2.6,day]))],[.74,.7,.64],.5);m.append(h);if(far)return
 const d=d0(m);for(const [x,z] of DESKS){d('table:1.7,.62,.72,'+0x7a5230,x,z);d('table:1.5,.32,.45,'+0x6a4630,x,z+.72);d('tome',x-.35,z,.1,.746);d('tome',x+.4,z,-.15,.746)}
 for(const e of [-1,1]){for(const z of [-5.9,-2.2,2.2,6])d('bookcase:1.6,2.8,'+(z*7+e*3+90|0),e*5.1,z,e*-half);d('candlestand',e*1.1,-4.4,0,.03,2)}
 d('desk:0.8,1.7,0',1.5,-4.6,half);d('seat',1.5,-5.4,0);d('lectern',-1.2,-4.2,PI)
 // The globe, and behind screens by the door the beds of those who teach here.
 fixed(()=>{turned(m,v(-3.6,0,-5.4),[[0,.4],[.08,.42],[.14,.12],[.5,.08],[.56,.18]],12,walnut,S.beam);m.oval(v(-3.6,1.12,-5.4),.5,.5,.5,0x6a9ab0,18,12,M.rock);const q=rng(9);for(let i=0;i<11;i++){const a=q()*TAU,e=(q()-.5)*2;m.oval(v(-3.6+.42*cos(e)*sin(a),1.12+.42*sin(e),-5.4+.42*cos(e)*cos(a)),.15,.13,.15,0xb09a5a,7,5,M.rock)}for(let i=0;i<20;i++){const a=i*TAU/20,e=a+TAU/20,P=t=>v(-3.6+.56*sin(t)*.9,1.12+.56*cos(t),-5.4+.56*sin(t)*.42);m.beam(P(a),P(e),.03,.05,brass,M.metal)}for(const z of [2.4,-2.8])ringLight(m,0,4.1,z,.8,10,q0(rooms.letters))})
}
const q0=q=>q.H+q.R*.4
// A dormitory for all who live at the school stands at the back of the Great Hall's gallery: straw mats are
// laid out between the tables at night, as they were in the old halls (homelife.js).
const wood={mat:'wood',burn:1,float:1,tough:5.5}
export const kinds={
 candlestand:()=>({...wood,mat:'metal',burn:0,title:'Candle',size:[.14,.3,.14],mass:.8,hp:9,draw:m=>{m.loft([[0,.06],[.012,.065],[.03,.03],[.06,.045]],brass,9,M.metal);wick(m,0,.05,0,.17,.022)}}),
 lectern:()=>({...wood,title:'Lectern',size:[.6,1.25,.5],mass:18,hp:40,draw:m=>{turned(m,v(),[[0,.26],[.08,.24],[.14,.08],[.9,.06],[1,.1]],10,walnut,S.beam);m.local(at(v(0,1.08,0),0,-.42),()=>{m.box(v(0,0,0),.6,.05,.46,walnut,M.wood);m.box(v(0,.04,.02),.5,.04,.36,linen,M.cloth);m.box(v(0,.045,.02),.02,.045,.36,0x8c2a2e,M.cloth)})}}),
 cauldron:()=>({mat:'metal',burn:0,tough:30,title:'Cauldron',size:[.8,.84,.8],mass:40,hp:200,draw:m=>{for(let i=0;i<3;i++){const a=i*TAU/3;m.rod(v(sin(a)*.34,0,cos(a)*.34),v(sin(a)*.26,.3,cos(a)*.26),.035,.03,iron,6,M.metal)}m.loft([[.16,.1],[.22,.28],[.4,.39],[.6,.37],[.72,.31],[.78,.36],[.8,.32],[.7,.27]],iron,18,M.metal);m.rod(v(0,.68,0),v(0,.69,0),.29,.29,0x66d89a,16,M.glow);for(let i=0;i<5;i++)m.oval(v(.14*sin(i*2.4),.7,.14*cos(i*2.4)),.035,.03,.035,0xa8f2c4,6,4,M.glow);for(let i=0;i<5;i++){const a=i*2.1;m.rod(v(sin(a)*.2,.03,cos(a)*.2),v(-sin(a)*.12,.1,-cos(a)*.12),.035,.03,0x3a2418,5,M.wood)}m.loft([[.06,.1],[.14,.07],[.2,.01]],0xff8a30,6,M.candle)}})
}
void xf;void copper
