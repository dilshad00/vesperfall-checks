import {v,at,clamp,lerp,smooth,min,max,abs,sin,cos,hypot,PI,rng,tint} from './core'
import {Mesh,MAT as M} from './mesh'
import {Sheet} from './cloth'
import {palmsOf} from './shoving'
// Washing on the line. Every piece is a cloth of its own, the same as the traveller's cape (cloth.js):
// pegged along its upper edge, moved by the wind, and by whoever walks through it.
// Places were looked for on level, open ground away from roads, fields and bushes: x, z, direction, length.
export const LINES=[[50.26,33.6,1.57,5.4],[-36.3,19.67,.52,5.4],[145.03,-10.22,1.57,5]]
const red=0xa8392c,blue=0x4f78a8,white=0xf2ecdc,cream=0xe2d3ac,sand=0xc9b184
// wide, long (metres), colour of each point (u across -1..1, w down 0..1), and how the edge runs.
const PIECES=[
 {wide:.52,long:.5,paint:()=>red},
 {wide:.84,long:1.12,paint:(u,w)=>w>.14&&w<.24||w>.74&&w<.86?cream:blue},
 {wide:.46,long:.95,paint:(u,w)=>(w*7|0)%3===1?sand:white},
 // A shirt, hung by its hem: the sleeves hang lowest.
 {wide:.74,long:.86,paint:()=>white,cut:(u,w)=>w<.6?[u*.8,w]:[u*lerp(.8,1.22,(w-.6)/.4),w+(abs(u)>.6?.1:-.05*(w-.6)/.4)]},
 {wide:1.15,long:1.25,paint:(u,w)=>w>.86&&w<.93?red:white}
]
const shape=q=>(u,w)=>{const [a,b]=q.cut?q.cut(u,w):[u,w];return v(a*q.wide/2,-b*q.long,0)}
const posts=new Map()
function frame(k){
 let m=posts.get(k);if(m)return m;m=new Mesh();const wood=0x6b4c33
 for(const s of [-1,1]){m.rod(v(0,-.25,s*k/2),v(0,1.98,s*k/2),.045,.036,wood,7,M.wood);m.rod(v(-.03,1.5,s*k/2),v(-.02,-.1,s*(k/2+.62)),.03,.026,tint(wood,.85),6,M.wood);m.rod(v(0,1.9,s*k/2-.05*s),v(0,1.9,s*k/2+.05*s),.05,.05,0x8d7650,7,M.wood)}
 posts.set(k,m.pack());return m
}
const sag=(f,load=.1)=>1.9-load*4*f*(1-f)
export function washing(w){
 if(w.washing&&w.washing.land===w.land)return w.washing
 const L=w.washing={land:w.land,list:[]};if(w.s.zone)return L
 for(const [x,z,a,len] of LINES){
  const dx=sin(a),dz=cos(a),y=w.land.floor(x,z),line={x,y,z,a,dx,dz,len,m:at(v(x,y,z),a),mid:v(x,y+1.2,z),pieces:[],boxes:[]};let s=-len/2+.38
  const gap=(len-.76-PIECES.reduce((n,q)=>n+q.wide,0))/(PIECES.length-1)
  for(const [i,q] of PIECES.entries()){const c=s+q.wide/2;line.pieces.push({...q,c,i,sheet:null,lift:0});s+=q.wide+gap}
  for(const e of [-1,1]){const px=x+dx*e*len/2,pz=z+dz*e*len/2;line.boxes.push({id:'washpost',x:px,z:pz,minX:px-.06,maxX:px+.06,minZ:pz-.06,maxZ:pz+.06,y0:y-.3,y1:y+1.95})}
  w.town.boxes.push(...line.boxes);L.list.push(line)
 }
 w.town.revision=(w.town.revision||0)+1;return L
}
// Everybody near the line, as capsules the cloth cannot pass: trunk, head and the hands that push.
function bodies(w,l){
 const out=[],near=(x,z)=>hypot(x-l.x,z-l.z)<l.len/2+1.6,man=(x,y,z,k=1)=>out.push([x,y+.15,z,x,y+1.34*k,z,.25*k,.24*k],[x,y+1.58*k,z,x,y+1.7*k,z,.13*k,.13*k])
 const p=w.p;if(near(p.x,p.z)){if(p.mount)out.push([p.x-sin(p.yaw)*.8,p.y+1.2,p.z-cos(p.yaw)*.8,p.x+sin(p.yaw)*1.1,p.y+1.35,p.z+cos(p.yaw)*1.1,.42,.36]);man(p.x,p.y+(p.mount?.75:0),p.z);const P=palmsOf(w);if(P)for(const j of [0,1])if(P.k[j]>.1){const a=P.at[j];out.push([p.x,p.y+1.3,p.z,a.x,a.y,a.z,.09,.08])}}
 for(const a of w.folk)if(a.hp>0&&!a.fall&&near(a.x,a.z))man(a.x,a.y,a.z,a.size||1)
 for(const b of w.beasts||[])if(b.hp!==0&&!b.air&&near(b.x,b.z))out.push([b.x,b.y+.5,b.z,b.x,b.y+.8,b.z,.3,.3])
 for(const b of w.loose?.live||[])if(!b.gone&&b.rad>.12&&near(b.c.x,b.c.z))out.push([b.c.x,b.c.y,b.c.z,b.c.x,b.c.y+.01,b.c.z,min(.45,b.rad*.8),min(.45,b.rad*.8)])
 return out
}
function hang(w,l,q,caps){
 // A small cloth needs fewer threads. Left alone it only breathes in the wind, at an easy pace; touched, it runs in full time.
 const t=w.s.time,cols=clamp(Math.round(q.wide*8),5,8)|1,rows=clamp(Math.round(q.long*7),5,9),far=caps.reduce((m,c)=>min(m,hypot((c[0]+c[3])/2-l.x-l.dx*q.c,(c[2]+c[5])/2-l.z-l.dz*q.c)-q.wide/2),9);if(far<.75)q.busy=t
 const pace=q.busy!=null&&t-q.busy<2.6?1:.45;q.clock=(q.clock??t)+min(.3,max(0,t-(q.was??t)))*pace;q.was=t
 q.sheet??=new Sheet(cols,rows,shape(q),(u,k)=>q.paint(u,k))
 const pins=Array.from({length:cols},(_,i)=>{const s=q.c+(i/(cols-1)*2-1)*q.wide/2*(q.cut?.8:1),f=s/l.len+.5;return v(l.x+l.dx*s,l.y+sag(f)-.012*abs(sin(i*PI/2)),l.z+l.dz*s)})
 const storm=w.air?.storm||0,gust=.55+.45*sin(t*.37+l.x)+.3*sin(t*1.1+q.i*1.3),k=(.55+6*storm)*max(.1,gust)
 // The wind comes over the line, a little askew.
 return q.sheet.step(q.clock,pins,pace<1?[]:caps,()=>l.y,v(l.dz*k+.2*l.dx*k,.06*k,-l.dx*k+.2*l.dz*k),1)
}
export function drawWashing(w,r){
 if(w.s.zone)return;const eye=r.cam.position
 for(const l of washing(w).list){
  const d=hypot(l.x-eye.x,l.z-eye.z);if(d>130)continue;const seen=r.visible(l.mid,l.len/2+1.2);if(!seen&&!(r.map&&d<24))continue
  r.draw(frame(l.len),l.m,l.mid,l.len/2+.8,1,d<30)
  r.draw(rope(l.len),l.m,l.mid,l.len/2,1,false)
  // From afar the whole line is one plain picture of itself.
  if(d>48){r.draw(l.plain??=plain(l),l.m,l.mid,l.len/2+.8,1,false);continue}
  const caps=d<26?bodies(w,l):[]
  for(const q of l.pieces){
   // Near by every picture, farther off now and then: from there nobody sees the difference.
   const due=!q.sheet||d<22&&(q.busy!=null&&w.s.time-q.busy<2.6||(r.frame+q.i)%2===0)||(r.frame+q.i*3)%(d<45?3:9)===0,m=due?hang(w,l,q,caps):q.sheet.mesh
   r.draw(m,undefined,l.mid,l.len/2+1.3,1,d<30,.94)
  }
 }
}
function plain(l){
 const m=new Mesh();for(const q of l.pieces){const at=shape(q),n=3;for(let j=0;j<4;j++)for(let i=0;i<2;i++){const P=(a,b)=>{const p=at(a*2/2-1,b/4);return v(.01,sag((q.c+p.x)/l.len+.5)+p.y,q.c+p.x)},c=q.paint(i-.5,(j+.5)/4);m.face(P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1),c,M.cloth,v(1,.2,0))}void n}
 return m.pack()
}
const ropes=new Map()
function rope(k){let m=ropes.get(k);if(m)return m;m=new Mesh();let a=v(0,sag(0),-k/2);for(let i=1;i<=14;i++){const b=v(0,sag(i/14),k*(i/14-.5));m.rod(a,b,.009,.009,0xb9a070,4,M.wood,false);a=b}ropes.set(k,m.pack());return m}
// For the hands (shoving.js): the cloth he is about to walk through.
export function clothAhead(w,x,z,dx,dz,reach){
 if(w.s.zone)return null
 for(const l of washing(w).list){
  if(hypot(l.x-x,l.z-z)>l.len/2+1.5)continue
  // Where his way crosses the line.
  const nx=l.dz,nz=-l.dx,off=(x-l.x)*nx+(z-l.z)*nz,go=dx*nx+dz*nz;if(abs(go)<.25)continue;const t=-off/go;if(t<-.1||t>reach+.25)continue
  const s=(x+dx*t-l.x)*l.dx+(z+dz*t-l.z)*l.dz,q=l.pieces.find(q=>abs(s-q.c)<q.wide/2+.12);if(!q)continue
  return {q,x:x+dx*max(.34,min(t,.6)),z:z+dz*max(.34,min(t,.6)),y:l.y+sag(s/l.len+.5)-min(.62,q.long*.55),nx:-dx,nz:-dz}
 }
 return null
}
void clamp;void cos;void smooth;void rng
