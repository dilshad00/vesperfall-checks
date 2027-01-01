import {v,add,sub,mix,at,scale,sin,cos,abs,max,min,PI,TAU,rng,tint,hash,pow,dist} from './core'
import {Mesh,MAT as M} from './mesh'

// The Deep: a ruined nave leading to the inner gate of a buried castle.
// Everything that has to agree with collision lives in these tables.
export const piers=[1.4,-4.6,-10.6,-16.6,-22.2].flatMap(z=>[-1,1].map(s=>({x:5.3*s,z,s})))
export const gateZ=-25.6
const portal=2.28,spring=2.86
export const torches=[
 ...piers.filter((_,i)=>i%4<2||i>7).map(p=>v(p.x-p.s*.96,2.74,p.z)),
 v(-3.52,2.9,gateZ+.98),v(3.52,2.9,gateZ+.98),v(-9.1,3.1,gateZ+.98),v(9.1,3.1,gateZ+.98)
]
// Torchlight is baked into the masonry and the ground. The renderer adds one
// flickering light at the nearest flame.
export function torchGlow(x,y,z){
 let sum=0
 for(const t of torches){
  const d=(x-t.x)**2+(y-t.y)**2*.8+(z-t.z)**2
  sum+=1/(1+d*.31)
 }
 return min(1.35,sum)
}
export function lit(color,x,y,z){
 const g=torchGlow(x,y,z)
 return [color[0]*(1+4.4*g)+.44*g,color[1]*(1+1.9*g)+.15*g,color[2]*(1+.2*g)+.012*g]
}
const stone=0x5b5a6b,iron=0x34343f
const relight=m=>{
 for(let j=0;j<m.v.length;j+=12){
  if(m.v[j+9]!==M.rock&&m.v[j+9]!==M.metal&&m.v[j+9]!==M.wood)continue
  const c=lit([m.v[j+6],m.v[j+7],m.v[j+8]],m.v[j],m.v[j+1],m.v[j+2])
  m.v[j+6]=c[0];m.v[j+7]=c[1];m.v[j+8]=c[2]
 }
 return m
}
// Wedge stones follow a slightly pointed curve between two springing points.
function arch(m,a,b,rise,w,d,r,n=15){
 const mid=mix(a,b,.5),half=sub(b,a).multiplyScalar(.5),pts=[]
 for(let i=0;i<=n;i++){
  const u=-cos(i/n*PI),k=1-pow(abs(u),2.15)
  pts.push(add(add(mid,scale(half,u)),v(0,rise*pow(max(0,k),.58),0)))
 }
 const hint=half.clone().cross(v(0,1,0)).normalize()
 for(let i=0;i<n;i++){
  const p=pts[i],q=pts[i+1],o=sub(q,p).multiplyScalar(.018)
  m.beam(add(p,o),sub(q,o),w*(.94+.13*r()),d*(.95+.1*r()),tint(stone,.7+.48*r()),M.rock,hint)
 }
}
function pier(m,{x,z,s},r){
 let y=-.62
 m.loft([[y,1.04],[.2,1.02],[.34,.86],[.47,.83]],tint(stone,.77),8,M.rock)
 y=.47
 for(let i=0;i<8;i++){
  const h=.54+.05*r(),q=.622+.04*r()
  m.local(at(v(x,0,z),r()*.05),()=>m.loft([[y+.012,q-.03],[y+.05,q],[y+h-.05,q],[y+h,q-.03]],tint(stone,.7+.46*r()),8,M.rock))
  y+=h
 }
 return y
}
function nave(){
 const m=new Mesh(),r=rng(7718)
 for(const p of piers){
  const top=pier(new Mesh(),p,rng(3))
  m.local(at(v(p.x,0,p.z)),()=>{
   const local={...p,x:0,z:0}
   const h=pier(m,local,r)
   m.loft([[h-.03,.64],[h+.21,.97],[h+.39,1],[h+.47,.88]],tint(stone,1.02),8,M.rock)
   // A small collar where the ribs leave the pier.
   m.box(v(0,h+.72,0),1.13,.56,1.13,tint(stone,.83),M.rock)
  })
  p.top=top+.93
 }
 for(let i=0;i<piers.length;i+=2){
  const a=piers[i],b=piers[i+1]
  // The third bay has fallen in: only the broken shoulders of the arch remain.
  if(i===4){
   for(const q of [a,b])for(let k=0;k<4;k++){
    const u=k*.19
    m.beam(v(q.x-q.s*u*3.1,q.top+u*3.4,q.z),v(q.x-q.s*(u+.17)*3.1,q.top+(u+.17)*3.2,q.z),.72,.74,tint(stone,.7+.4*r()),M.rock)
   }
   for(let k=0;k<9;k++){
    const w=.28+.5*r(),side=k%2?1:-1
    m.local(at(v(side*(2.9+1.7*r()),.12+.1*r(),a.z+(r()-.5)*2.9),r()*3,r()*.5,r()*.7),()=>m.box(v(),w*1.3,w*.8,w,tint(stone,.6+.5*r()),M.rock))
   }
  }else arch(m,v(a.x,a.top,a.z),v(b.x,b.top,b.z),3.05,.74,.72,r,17)
  if(i+2<piers.length)for(let j=0;j<2;j++){
   const p=piers[i+j],q=piers[i+j+2]
   arch(m,v(p.x,p.top-.1,p.z),v(q.x,q.top-.1,q.z),1.94,.6,.58,r,11)
  }
 }
 // Torch brackets.
 for(const t of torches){
  const back=t.z<gateZ+1.3&&t.z>gateZ?v(0,-.24,-.62):v(Math.sign(t.x)*.42,-.24,0)
  m.rod(add(t,v(0,-.51,0)),add(t,v(0,-.05,0)),.035,.075,0x4d3022,6,M.wood)
  m.loft([[t.y-.16,.06,.06,t.x,t.z],[t.y-.03,.13,.13,t.x,t.z],[t.y+.02,.14,.14,t.x,t.z]],iron,8,M.metal)
  m.rod(add(t,back),add(t,v(0,-.33,0)),.034,.034,iron,5,M.metal)
 }
 return relight(m).pack()
}
function gate(){
 const m=new Mesh(),r=rng(5527),z=gateZ,depth=1.18,course=.61
 const opening=y=>y<spring?portal:y<spring+portal*1.18?portal*Math.sqrt(max(0,1-((y-spring)/(portal*1.18))**2)):0
 for(let row=0;row<14;row++){
  const y=-1.05+row*course
  let x=-13.2+(row%2)*.57
  while(x<13.2){
   const w=.84+.62*r(),inner=opening(y+course*.5)
   let a=x,b=min(13.2,x+w);x+=w
   if(inner&&b>-inner&&a<inner){
     if(a<-inner)b=-inner
     else if(b>inner)a=inner
     else continue
   }
   if(b-a<.12)continue
   const out=.03+.09*r()
   m.box(v((a+b)*.5,y+course*.5,z),b-a-.035,course-.035,depth+out,tint(stone,.58+.55*r()),M.rock)
  }
 }
 // Dark core keeps the mortar joints from opening onto the cave beyond.
 for(const s of [-1,1])m.box(v(s*(portal+13.2)*.5+s*.09,3,z),13.2-portal-.18,8.3,depth-.09,tint(stone,.3),M.rock)
 m.box(v(0,6.65,z),2*portal+.4,1.55,depth-.09,tint(stone,.3),M.rock)
 // Arch stones and two worn buttresses.
 for(const side of [-1,1]){
  for(let i=0;i<9;i++){
   const u0=i/9*PI*.5,u1=(i+1)/9*PI*.5
   const p=u=>v(side*cos(u)*(portal+.21),spring+sin(u)*(portal*1.18+.21),z)
   m.beam(p(u0+.012),p(u1-.012),.49,depth+.39,tint(stone,.95+.35*r()),M.rock)
  }
  for(let i=0;i<5;i++)m.box(v(side*(portal+.21),.12+i*.6,z),.49,.57,depth+.39,tint(stone,.86+.36*r()),M.rock)
  for(let i=0;i<9;i++)m.box(v(side*6.2,-.4+i*.75,z+.72-i*.035),1.39-i*.04,.72,.95,tint(stone,.72+.41*r()),M.rock)
 }
 for(let j=0;j<12;j++)m.box(v(-12.4+j*2.25,7.93,z+.1),1.22,.91,depth*.8,tint(stone,.68+.4*r()),M.rock)
 m.box(v(0,7.42,z+.05),26.4,.21,depth+.34,tint(stone,.94),M.rock)
 // Raised portcullis.
 for(let i=-4;i<=4;i++){
  const x=i*.48
  m.rod(v(x,3.86-.05*(i&1),z),v(x,5.95,z),.047,.047,iron,5,M.metal)
  m.rod(v(x,3.68-.05*(i&1),z),v(x,3.88,z),.006,.062,iron,5,M.metal)
 }
 for(let i=0;i<3;i++)m.box(v(0,4.17+i*.52,z),4.2-i*.5,.075,.094,iron,M.metal)
 // Sentinels, hands folded over the hilts of their swords.
 for(const s of [-1,1])m.local(at(v(s*4.98,0,z+2.1),-s*.24),()=>{
  m.box(v(0,.1,0),1.24,1,1.17,tint(stone,.8),M.rock)
  m.loft([[.6,.45,.4],[1.21,.38,.33],[2.03,.31,.25],[2.55,.43,.28],[2.83,.35,.24],[2.95,.15,.14]],tint(stone,1.04),9,M.rock)
  m.oval(v(0,3.17,.03),.2,.265,.22,tint(stone,1.13),9,7,M.rock)
  m.loft([[2.89,.27,.25],[3.17,.27,.27,0,-.03],[3.45,.13,.15,0,-.05],[3.53,.02,.02,0,-.07]],tint(stone,.77),9,M.rock,false)
  for(const h of [-1,1]){
   m.line([v(h*.39,2.63,0),v(h*.45,2.17,.15),v(h*.06,1.96,.4)],[.13,.115,.075],tint(stone,1.08),M.rock,7)
  }
  m.box(v(0,1.27,.43),.115,1.36,.045,tint(0x9099a8,.9),M.metal)
  m.box(v(0,1.9,.43),.53,.075,.085,tint(iron,1.4),M.metal)
  m.rod(v(0,1.93,.43),v(0,2.15,.43),.034,.034,iron,6,M.metal)
 })
 relight(m)
 for(const s of [-1,1]){
  const x=s*6.2,left=[],right=[]
  for(let i=0;i<7;i++){
   const y=6.1-i*.58,w=i===6?.05:.52
   left.push(v(x-w,y,z+1.29+.04*sin(i)));right.push(v(x+w,y,z+1.29+.04*sin(i)))
  }
  m.strip(left,right,i=>lit([.44-.02*i,.07,.085],x,6.1-i*.58,z+1.2),M.clothWind,v(0,0,1))
  m.rod(v(x-.63,6.13,z+1.27),v(x+.63,6.13,z+1.27),.045,.045,0x9c7037,6,M.metal)
 }
 return m.pack()
}
function fire(){
 const m=new Mesh()
 const hot=[1.35,1.12,.55],mid=[1.28,.66,.16],tip=[.98,.27,.05]
 m.loft([[0,.075,.075,0,0,hot],[.09,.128,.128,0,0,hot],[.21,.112,.112,.008,0,mid],[.37,.061,.061,.026,0,mid],[.53,.026,.026,.037,0,tip],[.66,.002,.002,.061,0,tip]],0xffaa44,9,M.flare,false)
 for(const a of [.6,2.7,4.9])m.loft([[.03,.05,.05,.07*sin(a),.07*cos(a),hot],[.13,.047,.047,.1*sin(a),.1*cos(a),mid],[.32,.003,.003,.115*sin(a),.115*cos(a),tip]],0xffaa44,6,M.flare,false)
 return m.pack()
}
let parts
export function nearestTorch(p){
 let best=torches[0]
 for(const t of torches)if(dist(t,p)<dist(best,p))best=t
 return best
}
export function drawDeep(r,t){
 parts??={nave:nave(),gate:gate(),fire:fire()}
 r.draw(parts.nave,undefined,null,0,1.15,false)
 r.draw(parts.gate,undefined,v(0,3,gateZ),15,1.15,false)
 for(let i=0;i<torches.length;i++){
  const p=torches[i],s=1+.1*sin(t*9.7+i*2.4)+.06*sin(t*17.1+i)
  r.draw(parts.fire,at(p,t*1.3+i,0,.05*sin(t*5+i),v(1.18,1.28*s,1.18)),p,.8,.12,false)
 }
}
