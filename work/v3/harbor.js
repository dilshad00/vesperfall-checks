import {v,at,add,sub,mix,scale,mul,xf,UP,Z,PI,TAU,sin,cos,abs,min,max,floor,lerp,clamp,smooth,rng,tint,blend,hypot,dist} from './core'
import {pane,sheet,reveal} from './glaze'
import {Mesh,MAT as M,ring} from './mesh'
import {roof,stack} from './gables'
import {baseH} from './terrain'
import {SEA,shore,headland,docks,brazier,lighthouse,river} from './layout'

const wood=0x6b4a34,plank=0x9a7a58,grey=0x8f8a80,dark=0x3c2e28,rope=0xb99a63,iron=0x4a4f58,brass=0xc99442,white=0xe9e2d0,stone=0x86858c
export const seaHomes={w:2.55,d:2.2,H:2.95,R:2.05}
const paints=[[0x4f7f96,0x3f5261],[0xc9b088,0x4d5a63],[0xb2584a,0x46525c]]
const land=(x,z)=>baseH(x,z,0)
function lantern(m,p,k=1,hook=0){
 if(hook)m.rod(add(p,v(0,.38*k,0)),add(p,v(0,.38*k+hook,0)),.02,.02,iron,5,M.metal)
 m.local(at(p,0,0,0,k),()=>{
  m.rod(v(0,.07,0),v(0,.31,0),.115,.095,0xffbe62,6,M.glow)
  m.rod(v(0,.3,0),v(0,.41,0),.15,.03,iron,6,M.metal);m.rod(v(0,.02,0),v(0,.07,0),.08,.13,iron,6,M.metal)
  for(let i=0;i<6;i++){const a=TAU*i/6;m.rod(v(.12*sin(a),.06,.12*cos(a)),v(.1*sin(a),.31,.1*cos(a)),.009,.009,iron,4,M.metal)}
 })
}
function windowPane(m,x,y,z,w,h,trim){
 const real=pane(m,x,y,z-.06,w,h,.085)
 if(real){for(const s of [-1,1]){m.box(v(x+s*(w/2+.04),y,z),.085,h+.17,.09,trim,M.wood);m.box(v(x,y+s*(h/2+.04),z),w+.17,.085,.09,trim,M.wood)}reveal(m,x,y,z-.06,w,h,real,trim);sheet(m,[[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]],z+.05,0x84786a,y)}
 else{m.box(v(x,y,z),w+.17,h+.17,.09,trim,M.wood);m.view(x,y,z+.07,w,h)}
 m.box(v(x,y,z+.075),.045,h,.05,trim,M.wood);m.box(v(x,y+.02,z+.075),w,.045,.05,trim,M.wood)
 m.box(v(x,y-h/2-.11,z+.09),w+.34,.07,.24,trim,M.wood)
}
export function seaHome(m,kind,detail){
 const {w,d,H,R}=seaHomes,[paint,slate]=paints[kind],r=rng(611+kind*97),trim=kind===1?0x3f6f7d:white
 m.box(v(0,-.29,0),2*w+.24,.6,2*d+.24,stone,M.rock);for(const s of [-1,1]){m.box(v(s*(w+.03),.12,0),.2,.44,2*d+.24,stone,M.rock);m.box(v(0,.12,-d-.03),2*w+.24,.44,.2,stone,M.rock);m.box(v(s*(w+.86)/2,.12,d+.03),w-.7,.44,.2,stone,M.rock)}
 // Upright boards, each with its own weathering.
 const wall=(len,put)=>{
  const n=detail?Math.round(len/.25):4,step=len/n
  for(let i=0;i<n;i++)put(-len/2+(i+.5)*step,step*.95,tint(paint,.8+.34*r()),.012*r())
 }
 for(const s of [-1,1]){
  wall(2*w,(x,k,c,o)=>{const top=H+R*(1-abs(x)/w);{const low=s===1&&abs(x)<.82?2.3:.32;m.box(v(x,(H+low)/2,s*(d+o)),k,H-low,.09,c,M.wood)};if(top>H+.1)m.box(v(x,(H+top)/2,s*(d+o)),k,top-H,.085,tint(c,.94),M.wood)})
  wall(2*d,(z,k,c,o)=>m.box(v(s*(w+o),(H+.32)/2,z),.09,H-.32,k,c,M.wood))
  for(const t of [-1,1])m.box(v(s*w,H/2+.1,t*d),.2,H-.12,.2,trim,M.wood)
  m.box(v(0,H,s*(d+.05)),2*w+.2,.16,.16,trim,M.wood)
 }
 for(const s of [-1,1]){
  windowPane(m,s*1.62,1.72,d+.06,.72,.86,trim)
  m.local(at(v(),s*PI/2),()=>{for(const q of [-1,1])windowPane(m,q*1.02,1.72,w+.06,.66,.84,trim)})
 }
 windowPane(m,0,H+.72,d+.06,.56,.62,trim)
 // Rounded door with an iron ring.
 for(const q of [-1,1])m.box(v(q*.79,1.16,d+.06),.18,2.34,.17,trim,M.wood);m.box(v(0,2.4,d+.07),1.86,.2,.2,trim,M.wood);m.box(v(0,.02,d+.42),1.7,.2,.7,stone,M.rock)
 roof(m,w+.36,d+.42,H,R,slate,detail,23+kind)
 stack(m,d,H,R,detail)
 // An iron arm carries the door lantern.
 m.rod(v(-.86,2.36,d-.02),v(-.86,2.36,d+.34),.022,.022,iron,5,M.metal);lantern(m,v(-.86,1.86,d+.32),.86,.18)
 if(!detail)return
 // Nets, floats, oars and a line of drying fish.
 for(let i=0;i<9;i++)for(let j=0;j<5;j++){
  const x=.92+i*.17,y=2.35-j*.2-.16*sin(i/8*PI),a=v(x,y,d+.17)
  if(i<8)m.rod(a,v(x+.17,2.35-j*.2-.16*sin((i+1)/8*PI),d+.17),.006,.006,rope,3,M.wood)
  if(j<4)m.rod(a,v(x+.03,y-.2,d+.17),.006,.006,rope,3,M.wood)
 }
 for(let i=0;i<4;i++)m.oval(v(1.02+i*.42,1.44-.1*sin(i),d+.22),.085,.1,.085,i%2?0xc84f3a:0xe8c25a,8,5,M.wood)
 for(const x of [-2.2,-2.38]){m.rod(v(x,.1,d+.5),v(x+.2,2.5,d+.16),.026,.022,plank,6,M.wood);m.box(v(x-.01,.34,d+.47),.15,.6,.03,plank,M.wood)}
 m.rod(v(w+.14,2.1,-1.5),v(w+.14,2.1,1.5),.014,.014,rope,4,M.wood)
 for(let i=0;i<9;i++)m.local(at(v(w+.16,2.08,-1.35+i*.34),PI/2),()=>{m.loft([[-.42,.012,.03],[-.34,.02,.075],[-.18,.03,.09],[-.03,.012,.03]],tint(0x9fb0b4,.8+.3*r()),6,M.metal);m.tri(v(-.004,-.4,0),v(0,-.5,.07),v(0,-.5,-.07),0x7f9096,M.metal)})
}
// Hull sections run from stern to bow. Planks overlap in rows.
export function boat(m,L=4.4,W=.86,paint=0x3f7486,mast=true,detail=true){
 const n=detail?11:6,rows=detail?6:3,shape=t=>W*max(.02,sin(PI*min(1,.16+t*.86))**.62*(1-.12*t)),keel=t=>-.34+.5*max(0,t-.72)**2*7+.1*(1-t)**3,rim=t=>.34+.3*(2*t-1)**2+.12*t**4
 const put=(t,k,s)=>{const a=k/rows;return v(s*shape(t)*sin(a*PI/2)**.72,lerp(keel(t),rim(t),a**1.25),(t-.5)*L)}
 for(const s of [-1,1])for(let k=0;k<rows;k++)for(let i=0;i<n;i++){
  const c=k===rows-1?white:tint(k<rows/2?paint:blend(paint,plank,.45),.86+.16*(k%2))
  m.face(put(i/n,k,s),put((i+1)/n,k,s),put((i+1)/n,k+1,s),put(i/n,k+1,s),c,M.wood)
 }
 const back=(k,s)=>put(0,k,s);for(let k=0;k<rows;k++)m.face(back(k,-1),back(k,1),back(k+1,1),back(k+1,-1),tint(paint,.8),M.wood)
 for(const s of [-1,1])m.line(Array.from({length:n+1},(_,i)=>put(i/n,rows,s)),.034,wood,M.wood,5)
 for(let i=0;i<5;i++){const t=.12+i*.17;m.box(v(0,-.06,(t-.5)*L),shape(t)*1.5,.03,L*.16,tint(plank,.75+.1*(i%2)),M.wood)}
 for(const t of [.24,.5,.74])m.box(v(0,.2,(t-.5)*L),shape(t)*1.86,.05,.24,plank,M.wood)
 if(detail){
  for(const s of [-1,1])m.rod(v(s*W*.5,.27,-L*.3),v(s*W*.34,.3,L*.32),.022,.018,plank,5,M.wood)
  for(let i=0;i<12;i++){const a=i*2.4;m.oval(v(.2*sin(a),.03+.02*(i%3),-L*.33+.17*cos(a)),.1,.05,.1,i%4?rope:0xcf5a3c,6,3,M.cloth)}
 }
 if(mast){
  m.rod(v(0,-.1,L*.1),v(0,2.9,L*.08),.05,.032,wood,7,M.wood);m.rod(v(0,2.5,L*.1),v(0,2.62,-L*.34),.036,.026,wood,6,M.wood)
  for(let i=0;i<7;i++)m.oval(v(0,2.42+.02*sin(i*3),L*.05-i*L*.057),.075,.09,.15,tint(0xe2d4b4,.86+.1*(i%2)),7,4,M.cloth)
  m.rod(v(0,2.86,L*.08),v(0,.5,L*.48),.009,.009,rope,3,M.wood);m.rod(v(0,2.86,L*.08),v(0,.42,-L*.48),.009,.009,rope,3,M.wood)
 }
}
function ship(m){
 m.local(at(v(),0,0,0,v(2.7,2.6,3.3)),()=>boat(m,5.4,.92,0x5b3a2e,false,true))
 m.box(v(0,.82,0),4.1,.1,14,plank,M.wood);m.box(v(0,1.7,-6.6),3.6,1.7,3,0x6f4a36,M.wood);m.box(v(0,2.6,-6.6),3.9,.14,3.3,plank,M.wood)
 for(const x of [-1,0,1]){m.box(v(x*1.05,1.8,-8.14),.6,.6,.06,0x3a2d22,M.wood);m.view(x*1.05,1.8,-8.105,.6,.6)}
 for(const [z,h] of [[2.9,11.5],[-2.7,13]]){
  m.rod(v(0,.6,z),v(0,h,z),.2,.09,wood,9,M.wood)
  for(const [y,w,k] of [[h*.86,2.5,h*.27],[h*.52,3.5,h*.33]]){
   m.rod(v(-w,y,z+.2),v(w,y,z+.2),.08,.08,wood,7,M.wood)
   const l=[],r=[]
   for(let i=0;i<=8;i++){const u=i/8,x=(u*2-1)*w*.95,b=.75*sin(u*PI);l.push(v(x,y-.05,z+.25+b*.2));r.push(v(x*.92,y-k,z+.3+b))}
   m.strip(l,r,i=>tint(0xe9dcbd,.84+.13*sin(i*1.7)),M.clothWind,v(0,.2,1))
  }
  for(const s of [-1,1])for(let i=0;i<4;i++)m.rod(v(s*2.1,.95,z-1.4+i*.8),v(0,h*.84,z),.018,.018,dark,3,M.wood)
 }
 m.rod(v(0,1.4,7.6),v(0,3.5,12.4),.13,.05,wood,7,M.wood);m.rod(v(0,3.4,12.2),v(0,9.6,3),.02,.02,dark,3,M.wood)
 m.strip([v(0,13.1,-2.7),v(.9,13.05,-2.75),v(1.8,13,-2.7)],[v(0,12.4,-2.7),v(.9,12.45,-2.6),v(1.8,12.7,-2.7)],0xb6402f,M.clothWind,Z)
 for(const s of [-1,1])lantern(m,v(s*1.6,2.7,-8.1),1.2)
}
function tower(m,detail){
 const n=detail?20:10,H=13.4
 for(let i=0;i<8;i++){const a=lerp(2.5,1.55,i/8),b=lerp(2.5,1.55,(i+1)/8);m.loft([[i*H/8-(i?0:1.5),a],[(i+1)*H/8,b]],i%2?0xb9473a:0xe6dfd0,n,M.rock,false)}
 m.loft([[H,1.62],[H+.16,2.25],[H+.34,2.25],[H+.4,1.4]],stone,n,M.rock)
 for(let i=0;i<14;i++){const a=TAU*i/14,p=v(2.1*sin(a),H+.34,2.1*cos(a));m.rod(p,add(p,v(0,.82,0)),.03,.03,iron,5,M.metal)}
 for(const y of [.45,.82])for(let i=0;i<14;i++){const a=TAU*i/14,b=TAU*(i+1)/14;m.rod(v(2.1*sin(a),H+.34+y,2.1*cos(a)),v(2.1*sin(b),H+.34+y,2.1*cos(b)),.022,.022,iron,4,M.metal)}
 m.loft([[H+.4,1.2],[H+.62,1.2]],iron,n,M.metal)
 for(let i=0;i<8;i++){const a=TAU*i/8;m.rod(v(1.12*sin(a),H+.6,1.12*cos(a)),v(1.12*sin(a),H+2.1,1.12*cos(a)),.045,.045,iron,5,M.metal)}
 m.loft([[H+2.05,1.5],[H+2.2,1.42],[H+3.1,.22],[H+3.3,.05]],0x9c3a30,n,M.metal);m.rod(v(0,H+3.2,0),v(0,H+4.1,0),.04,.02,brass,5,M.metal)
 m.box(v(0,1.05,2.42),1.2,2.2,.34,stone,M.rock);m.box(v(0,1,2.56),.86,1.86,.12,0x2f5a62,M.wood)
 for(const [y,a] of [[4.2,.3],[7.4,-.5],[10.4,.8]])m.local(at(v(0,y,0),a),()=>windowPane(m,0,0,lerp(2.45,1.62,y/H),.42,.7,0x6d6a70))
 m.box(v(2.9,1.1,-1.4),2.6,2.4,2.6,0xddd5c4,M.rock);m.local(at(v(2.9,0,-1.4)),()=>roof(m,1.6,1.62,2.3,1.1,0x46525c,detail,31))
}
function stall(m,c0,c1,goods,r){
 for(const x of [-1.15,1.15])for(const z of [-.7,.7])m.rod(v(x,0,z),v(x,z>0?2.05:2.45,z),.05,.045,wood,6,M.wood)
 for(let i=0;i<8;i++){const x=-1.32+i*.33;m.strip([v(x,2.5,-.82),v(x,2.3,0),v(x,2.02,.95),v(x,1.84,.99)],[v(x+.33,2.5,-.82),v(x+.33,2.3,0),v(x+.33,2.02,.95),v(x+.33,1.8+.05*(i%2),.99)],i%2?c0:c1,M.cloth,v(0,.9,.4))}
 m.box(v(0,.86,.25),2.5,.09,1.05,plank,M.wood);m.box(v(0,.44,.7),2.42,.76,.06,tint(c0,.8),M.cloth)
 for(let k=0;k<4;k++){const x=-.93+k*.62;m.box(v(x,.97,.3),.54,.14,.72,tint(plank,.85),M.wood);goods(x,1.05,.3,k)}
 lantern(m,v(-1.02,1.52,.86),.62)
}
function market(m){
 const r=rng(4410),fish=(x,y,z)=>{for(let i=0;i<5;i++)m.local(at(v(x-.2+i*.1,y,z),.2*r()),()=>{m.oval(v(0,0,0),.045,.035,.21,tint(i%2?0x9db4bb:0xc98f76,.85+.3*r()),7,4,M.metal);m.tri(v(0,0,-.19),v(.05,0,-.3),v(-.05,0,-.3),0x7f949b,M.metal,UP)})}
 const fruit=(x,y,z,k)=>{for(let i=0;i<14;i++)m.oval(v(x-.2+.1*(i%5),y+.03+.06*(i>9),z-.24+.17*(i%4)),.055,.055,.055,[0xc7412f,0xe0a53a,0x7d9a3c,0xa9552f][k],6,4,M.skin)}
 m.local(at(v(156.6,1.15,8.7),PI),()=>stall(m,0x2f6f86,0xe9e2d0,fish,r));m.local(at(v(152.4,1.15,8.7),PI),()=>stall(m,0xb8483a,0xe9e2d0,fruit,r))
 // Fire basket in the square.
 const b=brazier;m.loft([[1.05,.36],[1.2,.3],[1.5,.16],[1.72,.18],[1.86,.42],[2.05,.5]].map(([y,q])=>[y,q,q,b.x,b.z]),iron,12,M.metal)
 for(let i=0;i<5;i++)m.rod(v(b.x+.3*sin(i*1.3),1.98,b.z+.3*cos(i*1.3)),v(b.x-.2*sin(i*1.3),2.2,b.z-.2*cos(i*1.3)),.05,.04,wood,5,M.wood)
 // Benches round the fire.
 for(const a of [.4,2.2,4.3])m.local(at(v(b.x+1.95*sin(a),1.15,b.z+1.95*cos(a)),a),()=>{m.box(v(0,.44,0),1.5,.09,.4,plank,M.wood);for(const x of [-.6,.6])m.box(v(x,.2,0),.09,.42,.34,wood,M.wood)})
 // Drying racks with rows of split fish.
 for(const z of [-9.4,-12.2])m.local(at(v(156.5,land(156.5,z)+.02,z)),()=>{const low=(x,s)=>land(156.5+x,z+s*.6)-land(156.5,z)-.12;for(const x of [-1.7,0,1.7])for(const s of [-1,1])m.rod(v(x,low(x,s),s*.6),v(x,1.9,0),.05,.04,wood,5,M.wood);for(const y of [1.2,1.85])m.rod(v(-1.9,y,0),v(1.9,y,0),.035,.035,wood,5,M.wood);for(const y of [1.17,1.82])for(let i=0;i<13;i++)m.loft([[y-.42,.02,.05,-1.7+i*.28,0],[y-.2,.02,.075,-1.7+i*.28,0],[y,.01,.02,-1.7+i*.28,0]],tint(0xb9a184,.75+.4*r()),5,M.wood)})
 // An upturned boat being tarred.
 m.local(at(v(159.6,land(159.6,22.5)+.58,22.5),.7,0,PI),()=>boat(m,4.6,.88,0x4c3a30,false,true))
 for(let i=0;i<7;i++){const k=.5+.16*(i%3),x=159.4+1.15*sin(i*2.1),z=-5.6+1.05*cos(i*2.3);m.local(at(v(x,min(land(x,z),land(x+.3,z),land(x-.3,z),land(x,z+.3),land(x,z-.3)),z),i),()=>{m.box(v(0,k/2,0),k,k,k,tint(plank,.8+.25*r()),M.wood);for(const q of [-1,1])m.box(v(0,k/2+q*k*.4,0),k*1.05,.06,k*1.05,wood,M.wood)})}
}
function quayside(m){
 const r=rng(812)
 for(const d of docks){
  const along=d.x1-d.x0>d.z1-d.z0,n=floor((along?d.x1-d.x0:d.z1-d.z0)/.36)
  for(let i=0;i<n;i++){const u=(i+.5)*.36;if(along)m.box(v(d.x0+u,d.y-.05,(d.z0+d.z1)/2),.34,.1,d.z1-d.z0+.1*r(),tint(blend(plank,grey,.55),.78+.36*r()),M.wood);else m.box(v((d.x0+d.x1)/2,d.y-.05,d.z0+u),d.x1-d.x0+.1*r(),.1,.34,tint(blend(plank,grey,.55),.78+.36*r()),M.wood)}
  const step=3.05,count=floor((along?d.x1-d.x0:d.z1-d.z0)/step)
  for(let i=0;i<=count;i++)for(const s of [0,1]){
   const x=along?min(d.x1-.1,d.x0+i*step):s?d.x1:d.x0,z=along?(s?d.z1:d.z0):min(d.z1-.1,d.z0+i*step),top=d.y+(i%2?.12:.74)
   m.rod(v(x,-6,z),v(x,top,z),.15,.13,tint(wood,.7+.3*r()),7,M.wood);m.rod(v(x,top,z),v(x,top+.05,z),.16,.12,white,7,M.wood)
   if(i%2===0)for(let q=0;q<3;q++)m.rod(v(x,top-.3+q*.06,z),v(x,top-.25+q*.06,z),.165,.165,rope,8,M.wood)
  }
  for(let i=1;i<count;i+=3){const x=along?d.x0+i*step+.1:d.x1-.2,z=along?d.z1-.16:d.z0+i*step;m.rod(v(x,d.y,z),v(x,d.y+2.5,z),.06,.045,iron,6,M.metal);m.rod(v(x,d.y+2.42,z),v(x,d.y+2.42,z-.42),.03,.03,iron,5,M.metal);lantern(m,v(x,d.y+1.92,z-.4),.92,.17)}
 }
 // Hand crane at the head of the long pier.
 const c=v(docks[0].x0+3.4,.62,docks[0].z0-1.1)
 m.local(at(c),()=>{m.rod(v(0,-3,0),v(0,3.9,0),.17,.13,wood,8,M.wood);m.rod(v(0,3.5,0),v(2.9,4.7,1.75),.12,.09,wood,7,M.wood);m.rod(v(0,1.4,0),v(1.7,4.1,.7),.09,.08,wood,6,M.wood);m.rod(v(2.9,4.65,1.75),v(2.9,1.75,1.75),.028,.028,rope,5,M.wood);m.rod(v(2.9,1.75,1.75),v(2.9,1.52,1.75),.05,.03,iron,6,M.metal);m.rod(v(-.3,1.1,0),v(.3,1.1,0),.2,.2,plank,10,M.wood);m.box(v(2.9,.29,1.95),.66,.58,.66,plank,M.wood);for(const q of [-1,1])m.box(v(2.9,.29+q*.22,1.95),.7,.07,.7,wood,M.wood)})
 for(let i=0;i<11;i++){const x=docks[0].x0+5+i*1.9,z=docks[0].z0+.35;if(i%3===1)m.loft([[.62,.24],[.86,.29],[1.12,.29],[1.34,.23]].map(([y,q])=>[y,q,q,x,z]),0x8a5a36,10,M.wood);else if(i%3===2)for(let k=0;k<4;k++)m.rod(v(x+.02*k,.66+k*.06,z),v(x+.02*k,.72+k*.06,z),.27-.02*k,.27-.02*k,rope,10,M.wood)}
}
export function streetLamps(m){
 for(const [x,z] of [[127.5,1.9],[134.6,6.2],[142.4,1.8],[149.2,6.6],[160.6,1.2],[160.9,11.6]]){m.rod(v(x,land(x,z)-.2,z),v(x,3.5,z),.075,.055,iron,7,M.metal);m.rod(v(x,3.42,z),v(x+.5,3.5,z),.035,.03,iron,5,M.metal);lantern(m,v(x+.48,3.02,z),1.05,.1)}
}
// The coast has no end, so the sea is laid down in lengths of 160 m wherever
// somebody can see it, coarser far away.
const LENGTH=160,seas=new Map()
function seaMesh(j,far){
 const m=new Mesh(),cs=far?[-3.2,0,1.7,5.4,13,28,52,92,170,300,520,900]:[-3.2,-1.6,-.6,0,.5,1,1.7,2.6,3.8,5.4,7.5,10,13,17,22,28,35,43,52,63,76,92,112,138,170,210,300,520,900],zs=[]
 for(let z=j*LENGTH;z<=(j+1)*LENGTH;z+=far?16:4)zs.push(z)
 zs.forEach((z,j)=>cs.forEach((c,i)=>{
  const beach=c<=0?c*.09:min(8.5,c*lerp(.115,.55,headland(z))),open=1-smooth(4.4,7.5,abs(z-river(shore(z)+c)))
  // Where the river comes in there is no beach, and so no surf.
  const depth=lerp(beach,max(beach,1.7),open)
  m.vertex(v(shore(z)+c,SEA,z),UP,0x2f7f88,M.sea,max(0,depth),0)
  if(i&&j){const w=cs.length,q=j*w+i;m.i.push(q-w-1,q-1,q,q-w-1,q,q-w)}
 }))
 m.vapor=true;return m.pack()
}
export function drawSea(r){
 const eye=r.cam.position,reach=r.quality==='low'?640:920,mid=Math.floor(eye.z/LENGTH),n=Math.ceil(reach/LENGTH)
 for(let j=mid-n;j<=mid+n;j++){
  const z=(j+.5)*LENGTH,d=abs(z-eye.z);if(d>reach+LENGTH)continue;const p=v(shore(z)+430,SEA,z);if(!r.visible(p,540))continue
  const far=d>LENGTH*1.6,k=j+(far?'f':'n');let q=seas.get(k);if(!q)seas.set(k,q=seaMesh(j,far));r.draw(q,undefined,p,540,1,false)
 }
 if(seas.size>60)for(const k of seas.keys()){if(abs(parseInt(k)-mid)>n+2)seas.delete(k)}
}
function gullBody(){const m=new Mesh();m.oval(v(),.1,.095,.3,0xf4f1ea,9,6,M.cloth);m.oval(v(0,.06,.27),.075,.075,.09,0xf6f3ec,8,5,M.cloth);m.rod(v(0,.05,.33),v(0,.02,.44),.026,.008,0xe8a63a,5,M.skin);m.tri(v(0,.02,-.26),v(.12,.02,-.48),v(-.12,.02,-.48),0xdadada,M.cloth,UP);return m.pack()}
function gullWing(){const m=new Mesh();const a=[v(0,0,.13),v(.42,.06,.17),v(.95,.02,-.02)],b=[v(0,0,-.13),v(.4,.05,-.1),v(.95,.02,-.04)];m.strip(a,b,i=>[0xe9e7e2,0xb9c0c6,0x3a3f46][i],M.cloth,UP);return m.pack()}
function glare(){
 // A pair of soft beams, brightest at the lamp.
 const m=new Mesh()
 for(const s of [-1,1])for(let i=0;i<10;i++){
  const a=TAU*i/10,b=TAU*(i+1)/10,p=(q,l,r)=>v(r*sin(q),r*.5*cos(q),s*l),id=m.count
  for(const [q,l,r,k] of [[a,1,.35,.34],[b,1,.35,.34],[b,62,6,0],[a,62,6,0]])m.vertex(p(q,l,r),v(0,0,s),[1.5,1.25,.8],M.breeze,k,0)
  m.i.push(id,id+1,id+2,id,id+2,id+3)
 }
 m.vapor=true;return m.pack()
}
let set
const build=f=>{const m=new Mesh();f(m);return m.pack()}
export const boatSpots=[[docks[0].x0+13,8.1,.1],[docks[0].x0+20.5,-.6,PI],[docks[1].x0+11,20.6,.06],[docks[1].x0+17,14.6,PI],[docks[0].x0+38,24,2.2]]
export function towerModel(m,detail){tower(m,detail)}
export function marketModel(m){market(m);streetLamps(m)}
export function quayModel(m){quayside(m)}
export function drawHarbour(w,r,t){
 const eye=r.cam.position
 if(eye.x<64&&eye.y<28)return
 drawSea(r)
 if(eye.x<64||abs(eye.z)>420)return
 set??={boats:[0x3f7486,0xa8493a,0xd0a24a].map(c=>build(m=>boat(m,4.5,.88,c,true,true))),row:build(m=>boat(m,3.4,.74,0x5d7a55,false,true)),ship:build(ship),gull:gullBody(),wing:gullWing(),glare:glare()}
 const swell=(x,z)=>.21*sin(x*.31+z*.12-t*.92)+.14*sin(x*.17-z*.29+t*.71)
 boatSpots.forEach(([x,z,yaw],i)=>{
  const k=.55*(1+1.2*(w.air?.storm||0)),p=v(x,SEA+.16+k*swell(x,z),z)
  r.draw(i===3?set.row:set.boats[i%3],at(p,yaw+.05*sin(t*.4+i),.05*k*sin(t*.93+i*2),.07*k*sin(t*.74+i)),p,3.6,1,true)
 })
 const lit=w.s.beacon,p=lit?v(docks[0].x1+10.5,SEA+.5+.3*swell(212,4),4):v(shore(-30)+118,SEA+.4+.5*swell(260,-30),-30)
 r.draw(set.ship,at(p,lit?0:-.8,.012*sin(t*.5),.018*sin(t*.43)),p,16,.8,true)
 if(!(w.air?.storm>.8)&&r.night<.7)for(let i=0;i<9;i++){
  const c=i%3,s=.21+.04*c,a=t*s+i*2.1,cx=[166,178,162][c],cz=[6,-22,-56][c],R=9+3.4*(i%4),q=v(cx+R*sin(a),9+3*c+1.4*sin(t*.5+i*1.7)+(c===2?11:0),cz+R*.8*cos(a))
  if(!r.visible(q,1.2))continue
  const yaw=a+PI/2,glide=smooth(.1,.7,sin(t*.6+i*1.9)),flap=(1-glide)*.62*sin(t*8.2+i)+.14,m=at(q,yaw,0,.36)
  r.draw(set.gull,m,q,.6,.7,false)
  r.draw(set.wing,mul(m,at(v(.06,.04,.04),0,0,flap)),q,1.1,.7,false);r.draw(set.wing,mul(m,at(v(-.06,.04,.04),PI,0,flap)),q,1.1,.7,false)
 }
 if(lit&&r.night>.05){
  const top=v(lighthouse.x,w.land.ground(lighthouse.x,lighthouse.z)+14.7,lighthouse.z)
  r.draw(set.glare,at(top,t*.42),null,70,.2,false,.9*r.night)
 }
}
