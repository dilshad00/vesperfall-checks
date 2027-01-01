import {v,at,add,abs,min,max,sin,cos,PI,TAU,rng,tint,lerp,X,Z,UP} from './core'
import {Mesh,MAT as M} from './mesh'
import {propInto} from './furniture'
import {punch} from './glaze'
// Behind every window upstairs and in a gable lies a place one can look into: a
// bedroom in the upper storey, a garret under the roof, a small chamber in a tower.
// They are lined from inside, furnished with a few big shapes, and lit once and for
// all: daylight from the windows, one lantern.
const oak=0x5a3826,board=0x8a6240,plaster=0xd8c49c,pale=0xb08a58,iron=0x34313a,linen=0xe0d6bc
const cloths=[0x8a3a30,0x3f6a5c,0x46608a,0x94702e,0x6a4a78]
const seedOf=t=>[...t].reduce((n,c)=>(n*31+c.charCodeAt(0))%9973,7)
const crate=(m,x,y,z,s,r)=>{m.box(v(x,y+s/2,z),s,s,s,tint(pale,.8+.3*r()),M.wood);for(const e of [-1,1]){m.box(v(x,y+s/2,z+e*s*.47),s*1.04,s*.13,s*.1,oak,M.wood);m.box(v(x+e*s*.45,y+s/2,z),s*.13,s*1.04,s*1.04,tint(oak,1.1),M.wood)}}
const chest=(m,x,y,z,yaw,c)=>m.local(at(v(x,y,z),yaw),()=>{m.box(v(0,.2,0),.86,.4,.46,c,M.wood);m.local(at(v(-.43,.4,0),0,0,-PI/2),()=>m.loft([[0,.16,.23],[.86,.16,.23]],tint(c,1.15),10,M.wood));for(const s of [-.3,.3])m.box(v(s,.27,0),.05,.56,.49,iron,M.metal)})
const bed=(m,x,y,z,yaw,c)=>m.local(at(v(x,y,z),yaw),()=>{for(const s of [-1,1])m.box(v(0,s>0?.5:.34,s*.98),.98,s>0?1:.68,.08,oak,M.wood);m.box(v(0,.26,0),.94,.2,1.94,board,M.wood);m.box(v(0,.42,0),.9,.16,1.86,linen,M.cloth);m.box(v(0,.48,-.28),.96,.14,1.3,c,M.cloth);m.box(v(0,.555,.32),.97,.03,.16,tint(c,1.35),M.cloth);m.oval(v(0,.55,.72),.32,.09,.19,0xf1e9d6,10,6,M.cloth)})
const sack=(m,x,y,z,k,c)=>m.loft([[y,.2*k,.18*k,x,z],[y+.16*k,.25*k,.22*k,x,z],[y+.38*k,.2*k,.17*k,x,z],[y+.5*k,.07*k,.07*k,x,z],[y+.58*k,.12*k,.11*k,x,z]],c,10,M.cloth)
const shelf=(m,x,y,z,yaw,r)=>m.local(at(v(x,y,z),yaw),()=>{for(const s of [-1,1])m.box(v(s*.5,.75,0),.05,1.5,.3,oak,M.wood);m.box(v(0,.75,-.14),1,1.5,.02,tint(oak,.8),M.wood);for(let j=0;j<4;j++){m.box(v(0,.06+j*.46,0),.98,.04,.3,board,M.wood);for(let i=0;i<8;i++)if(r()>.2&&j<3){const h=.18+.14*r();if(i%5===3)m.loft([[.08+j*.46,.045],[.16+j*.46,.06],[.24+j*.46,.03]],[0x5f7f8a,0xa8583a,0x6a7a4a][i%3],8,M.rock);else m.box(v(-.42+i*.12,.08+j*.46+h/2,.02),.07,h,.2,cloths[(i+j*3)%5],M.cloth)}}})
const lantern=(m,x,y,z,up)=>{m.rod(v(x,y+.2,z),v(x,y+up,z),.008,.008,iron,4,M.metal);m.loft([[y-.02,.07,.07,x,z],[y+.02,.085,.085,x,z],[y+.17,.075,.075,x,z]],0xffc061,8,M.glow);m.loft([[y+.17,.1,.1,x,z],[y+.25,.02,.02,x,z]],iron,8,M.metal)}
// Light, laid on once. Windows are cool and wide, the lantern warm and near.
// They keep this light by night, when the lantern is all there is outside the window.
function shine(m,lamps){const V=m.v;for(let i=0;i<V.length;i+=12){if(V[i+9]===M.glow)continue;V[i+9]=M.glow;let r=.16,g=.15,b=.15;for(const [x,y,z,p,c] of lamps){const dx=x-V[i],dy=y-V[i+1],dz=z-V[i+2],d=Math.hypot(dx,dy,dz)+.05,f=max(0,(dx*V[i+3]+dy*V[i+4]+dz*V[i+5])/d*.7+.3)*p*.42/(1+d*d*.42);r+=c[0]*f;g+=c[1]*f;b+=c[2]*f}V[i+6]*=min(.9,r);V[i+7]*=min(.9,g);V[i+8]*=min(.9,b)}return m}
const skin=(m,a,b,c,d,col,k,n)=>m.face(a,b,c,d,col,k,n)
// A box of a room seen from inside. top(x) is where its ceiling is.
function shell(m,{x0,x1,z0,z1,F,top},r,log,rows=0,front=true){
 const n=rows||max(3,Math.round((z1-z0)/.3)),cuts=[x0,...(x0<-.05&&x1>.05?[0]:[]),x1]
 for(let i=0;i<n;i++){const a=lerp(z0,z1,i/n),b=lerp(z0,z1,(i+1)/n)-.008;skin(m,v(x0,F,b),v(x1,F,b),v(x1,F,a),v(x0,F,a),tint(board,.72+.35*r()),M.wood,UP);for(let j=1;j<cuts.length;j++){const p=cuts[j-1],q=cuts[j],nn=v(top(q)-top(p),-(q-p),0).normalize();skin(m,v(p,top(p),a),v(q,top(q),a),v(q,top(q),b),v(p,top(p),b),tint(oak,.95+.35*r()),M.wood,nn)}}
 const wall=log?0x9a7048:plaster,k=log?M.wood:M.cloth
 for(const s of [-1,1]){const x=s<0?x0:x1,z=s<0?z0:z1;if(top(x)-F>.05)skin(m,v(x,F,z0),v(x,F,z1),v(x,top(x),z1),v(x,top(x),z0),wall,k,v(-s,0,0));if(s<0||front)for(let j=1;j<cuts.length;j++){const p=cuts[j-1],q=cuts[j];skin(m,v(p,F,z),v(q,F,z),v(q,top(q),z),v(p,top(p),z),wall,k,v(0,0,-s))}
  if(!rows)m.box(v((x0+x1)/2,F+.07,z-s*.02),x1-x0,.14,.04,oak,M.wood)}
 if(!rows)for(const z of [lerp(z0,z1,.25),lerp(z0,z1,.75)])for(let j=1;j<cuts.length;j++)m.beam(v(cuts[j-1],top(cuts[j-1])-.06,z),v(cuts[j],top(cuts[j])-.06,z),.1,.12,oak,M.wood)
}
const day=[.86,.92,1],warm=[1,.72,.42]
// What lies behind the high panes of one kind of house, in its own measures.
export function garrets(out,type,q,panes){
 const high=panes.filter(p=>p.loft);if(!high.length)return
 const r=rng(seedOf(type)),U=q.U||q.loft||(type==='smithy'?1.9:0),E=q.H+U,log=q.wall==='log'||q.wall==='board',lit=l=>l.map(p=>[p.c.x-p.n.x*.35,p.c.y,p.c.z-p.n.z*.35,1.5*min(1.4,p.w*p.h+.5),day]),axis=p=>abs(p.n.x)>.99||abs(p.n.z)>.99,wallOf=l=>min(...l.map(p=>abs(p.c.z)-.13))
 const own=type==='tavern'||type==='quay'||type==='lion',round=!q.R||q.tall
 // Towers and mills: a small chamber behind every slit.
 if(type==='castle'){for(const p of high){const m=new Mesh(),w=min(.62,p.w/2+.3);shell(m,{x0:-w,x1:w,z0:-1.3,z1:-.1,F:-p.h/2-.45,top:()=>p.h/2+.35},r,false,1,false);m.box(v(-.1,-p.h/2-.05,-1.05),.5,.8,.34,tint(oak,1.3),M.wood);for(let i=0;i<2;i++)m.box(v(-.24+i*.14,-p.h/2+.5,-1.03),.09,.24,.2,cloths[(i+(p.c.y*3|0))%5],M.cloth);m.box(v(.2,p.h/2-.32,-.75),.13,.17,.13,0xffc061,M.glow);shine(m,[[0,0,-.1,.7,day],[.2,p.h/2-.35,-.6,1.5,warm]]);out.append(m,at(p.c,Math.atan2(p.n.x,p.n.z)))}return}
 if(round){for(const p of high){const m=new Mesh(),yaw=Math.atan2(p.n.x,p.n.z);shell(m,{x0:-.6,x1:.6,z0:-1.45,z1:-.16,F:-1,top:()=>.85},r,false,0,false);shelf(m,.1,-1,-1.26,0,r);crate(m,-.3,-1,-.7,.38,r);lantern(m,.3,.3,-.9,.55);shine(m,[[0,0,-.2,1.1,day],[.3,.35,-.7,1.2,warm]]);out.append(m,at(p.c,yaw))}return}
 // The upper storey, where nobody can walk: one long bedroom.
 const mid=high.filter(p=>p.c.y<E+.02);if(U&&mid.length&&!own){const zs=mid.filter(p=>abs(p.n.z)>.99),D=zs.length?wallOf(zs):q.d-.1,m=new Mesh(),w=q.w-.1,F=q.H+.07,c=cloths[seedOf(type)%5];shell(m,{x0:-w,x1:w,z0:-D,z1:D,F,top:()=>E-.08},r,log)
  const set=(name,x,z,yaw,k=1)=>m.local(at(v(x,F,z),yaw),()=>propInto(m,name,k));set('bed1',-w+1.02,-D+1.25,PI);bed(m,w-.6,F,-D+1.1,PI,cloths[(seedOf(type)+2)%5]);set('chest',-w+.75,D-.45,.1);set('bookcase',w-.25,D-1.05,-PI/2,min(1,(E-F-.15)/2.55));set('chair',.55,.15,-1.2);m.box(v(0,F+.012,.1),1.7,.02,1.4,c,M.cloth);m.box(v(0,F+.018,.1),1.4,.02,1.1,tint(c,1.4),M.cloth)
  m.box(v(.1,F+.62,.1),.7,.05,.6,board,M.wood);m.rod(v(.1,F,.1),v(.1,F+.6,.1),.05,.05,oak,7,M.wood);m.loft([[F+.65,.05,.05,.1,.1],[F+.75,.035,.035,.1,.1]],0x5f7f8a,8,M.rock);lantern(m,0,E-.72,-.2,.6);punch(m,mid,.3);shine(m,[...lit(mid),[0,E-.65,-.2,2.4,warm]]);out.append(m)}
 // Under the roof.
 const up=high.filter(p=>p.c.y>=E+.02&&axis(p));if(up.length&&type!=='lion'){
  const D=wallOf(up),m=new Mesh(),F=E+.07,rise=q.R-.2,w=q.w-.12,top=x=>F+max(0,rise*(1-abs(x)/w)-.05),X0=w*(1-.3/rise);shell(m,{x0:-X0,x1:X0,z0:-D,z1:D,F,top},r,log)
  const s=r()<.5?-1:1;crate(m,s*w*.42,F,-D*.45,.5,r);crate(m,s*w*.42,F+.5,-D*.45,.34,r);crate(m,-s*w*.45,F,D*.42,.44,r);chest(m,-s*w*.38,F,-D*.3,.5*s,0x6e4630);for(let i=0;i<3;i++)sack(m,s*w*(.34+.12*(i%2)),F,D*(.12+.2*i),.9+.2*r(),tint(0xb89a6a,.8+.3*r()))
  for(let i=0;i<5;i++){const x=(i-2)*w*.13,y=top(x)-.1;m.rod(v(x,y,0),v(x,y-.16,0),.005,.005,0xb89a62,4,M.wood);for(let k=0;k<7;k++){const a=k*2.4;m.rod(v(x,y-.14,0),v(x+.07*sin(a),y-.42-.06*(k%3),.07*cos(a)),.016,.006,i%2?0x6f8a3e:0x9a7a3a,4,M.cloth)}}
  lantern(m,-s*.35,F+rise*.5,D*.15,rise*.32);punch(m,up,.3);shine(m,[...lit(up),[-s*.35,F+rise*.5,D*.15,1.7,warm]]);out.append(m)}
}
void add;void X;void Z;void TAU
