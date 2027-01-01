import {v,at,sin,cos,max,min,hypot,abs,sqrt,clamp,TAU,PI,rng,tint} from './core'
import {Mesh,MAT as M} from './mesh'
import {SKIN as S,block} from './masonry'
import {CELL} from './flood'
import {MOST} from './drops'
// The drains of Bellwick. Grates in the street swallow what stands on them, as
// fast as the depth of the water pushes it down. Pipes take it to the river
// bank, where it comes out of the wall drop by drop. A sluice closes the pipe:
// then it fills, the grates choke, and the water stays in the street.
export const GRATES=[[-1.62,8.6],[1.75,4.2],[-1.75,-.4],[1.7,-6.2],[-1.6,-12.6],[1.3,-17.2]],MOUTH={x:3.55,z:-20.7,y:-.2},SLUICE={x:4.05,z:-19.1}
const PIPE=5.2,AREA=.05
export const drains=w=>w.s.drains??={open:true,held:0,ran:0}
export function stepDrains(w,dt){
 if(w.s.zone||hypot(w.p.x,w.p.z+6)>34)return
 const q=drains(w),F=w.flood,d=w.drops;w.wheelTurn=(w.wheelTurn??(q.open?1:0))+clamp((q.open?1:0)-(w.wheelTurn??0),-dt*.7,dt*.7);w.pipeFlow=(w.pipeFlow||0)*Math.exp(-dt*1.5)
 if(F?.awake&&w.number%3===0)for(const [i,[x,z]] of GRATES.entries()){
  const deep=F.around(x,z);if(deep<.012||q.held>=PIPE)continue
  // Torricelli: the speed through a hole follows from the height above it.
  const got=F.draw_(x,z,min(PIPE-q.held,.6*AREA*sqrt(2*9.81*deep)*dt*3),.62);q.held+=got;(w.gulp??=[])[i]=(w.gulp[i]||0)*.8+got*8
 }
 // The fuller the pipe, the harder it runs at the mouth.
 if(q.held>.0008&&w.wheelTurn>.02&&d){const rate=min(.11,.012+.09*sqrt(q.held/PIPE))*w.wheelTurn;let out=min(q.held,rate*dt);w.pipeOut=(w.pipeOut||0)+out;q.held-=out;const near=hypot(w.p.x-MOUTH.x,w.p.z-MOUTH.z)<40
  while(w.pipeOut>.001){const V=min(w.pipeOut,.0014);if(near&&d.n<MOST*.8){const a=Math.random()*TAU,r=.13*sqrt(Math.random()),u=1+3*sqrt(q.held/PIPE);d.add(MOUTH.x+r*sin(a),MOUTH.y+r*cos(a)*.7-.04,MOUTH.z-.12,(Math.random()-.5)*.2,0,-u*(.9+.2*Math.random()),V)}else d.lost+=V;w.pipeOut-=V;q.ran+=V;w.pipeFlow+=V}
  if(near&&(w.pipeSound||0)<w.s.time&&rate>.02){w.pipeSound=w.s.time+.9;w.fx('splash',v(MOUTH.x,MOUTH.y-1,MOUTH.z-1),0)}}
}
export function turnSluice(w){const q=drains(w);q.open=!q.open;w.fx('tap',v(SLUICE.x,.9,SLUICE.z),0);w.event('sluice',q.open);return q.open}
export const drainText=w=>{const q=drains(w),l=Math.round((w.pipeFlow||0)*1.5*1000);return (q.open?'The sluice is open. ':'The sluice is closed. ')+(q.held<.02?'The pipes are empty.':'The pipes hold '+Math.round(q.held*1000)+' litres'+(q.open?l>1?', and about '+l+' litres run out every second.':'.':q.held>PIPE*.97?'. They are full, and the grates swallow nothing more.':'.'))}
export function drainWorks(m,land){
 const iron=0x34353d,stone=0x8b857c,r=rng(4417)
 for(const [x,z] of GRATES){const y=land.ground(x,z);m.local(at(v(x,y,z)),()=>{
  for(const s of [-1,1]){block(m,v(s*.43,.012,0),.16,.09,1.02,tint(stone,.85+.25*r()),S.ashlar);block(m,v(0,.012,s*.43),.7,.09,.16,tint(stone,.85+.25*r()),S.ashlar)}
  m.face(v(-.35,.006,-.35),v(-.35,.006,.35),v(.35,.006,.35),v(.35,.006,-.35),0x07080a,M.black,v(0,1,0))
  for(let i=-3;i<=3;i++)m.rod(v(i*.1,.034,-.36),v(i*.1,.034,.36),.019,.019,iron,5,M.metal);for(const s of [-.2,.2])m.rod(v(-.36,.028,s),v(.36,.028,s),.015,.015,iron,5,M.metal)})}
 // The mouth in the river bank: a ring of cut stone round a dark pipe.
 const {x,y,z}=MOUTH;m.local(at(v(x,y,z)),()=>{
  block(m,v(0,-.42,.42),1.5,1.75,.9,stone,S.field);for(let i=0;i<10;i++){const a=i*TAU/10;m.local(at(v(sin(a)*.3,cos(a)*.3,-.06),0,0,-a),()=>block(m,v(),.21,.15,.2,tint(stone,1+.2*(i%2)),S.ashlar))}
  m.loft([[0,.235,.235],[.01,.001,.001]],0x050607,14,M.black);const n=14,c=m.vertex(v(0,0,-.075),v(0,0,-1),0x040506,M.black);for(let i=0;i<n;i++){const a=i*TAU/n;m.vertex(v(sin(a)*.235,cos(a)*.235,-.075),v(0,0,-1),0x040506,M.black)}for(let i=0;i<n;i++)m.i.push(c,c+1+i,c+1+(i+1)%n)})
 // The post of the sluice wheel.
 const g=land.ground(SLUICE.x,SLUICE.z);m.local(at(v(SLUICE.x,g,SLUICE.z)),()=>{block(m,v(0,.12,0),.62,.34,.62,stone,S.ashlar);for(const s of [-1,1])block(m,v(s*.2,.62,0),.09,.8,.12,0x5f4530,S.beam,{grain:'y'});m.rod(v(0,.25,0),v(0,1.12,0),.03,.03,iron,7,M.metal)})
}
let wheel=null
export function drawDrains(w,r){
 const e=r.cam.position;if(w.s.zone||hypot(e.x-SLUICE.x,e.z-SLUICE.z)>45)return
 if(!wheel){wheel=new Mesh();const iron=0x5a3d30;for(let i=0;i<16;i++){const a=i*TAU/16,b=(i+1)*TAU/16;wheel.rod(v(sin(a)*.3,0,cos(a)*.3),v(sin(b)*.3,0,cos(b)*.3),.024,.024,iron,6,M.metal)}for(let i=0;i<4;i++){const a=i*PI/2;wheel.rod(v(),v(sin(a)*.3,0,cos(a)*.3),.018,.018,iron,5,M.metal)}wheel.oval(v(),.06,.05,.06,iron,8,6,M.metal);wheel.pack()}
 const p=v(SLUICE.x,w.land.ground(SLUICE.x,SLUICE.z)+1.02+.1*(w.wheelTurn??1),SLUICE.z);r.draw(wheel,at(p,(w.wheelTurn??1)*7),p,.4,1)
}
