import {pane,sheet,reveal} from './glaze'
import {v,at,add,sub,mix,scale,lerp,UP,Z,PI,TAU,rng,min,max,sin,cos,tint,floor,abs} from './core'
import {Mesh,MAT as M,chamfer,ring} from './mesh'
import {rooms,bouquet,table,bed,shelf,chest,bottle,cup,candle,jug,openBook,rolled} from './rooms'
import {roof,stack,sprig,flowerBox} from './gables'
import {casement,thatch} from './houses'
import {half} from './layout'
import {drop,fixed} from './sink'
import {footing,doorframe,lampAt,meal} from './homes'
import {HOLLOW,plots} from './places'
import * as G from './goods'
// Newhollow, the village that its people build while the game is played. The
// four homes, each step of raising them, and a yard that grows with them.
const oak=0x55371f,fresh=0xc79a62,cut=0xb58550,worn=0x7a5434,iron=0x37343c,stone=0x827a74
const turned=(m,x,z,a,f)=>m.local(at(v(x,0,z),a),f),stool=(m,x,z)=>drop(m,'stool',v(x,0,z)),barrel=(m,x,z,s=.9)=>drop(m,'barrel',v(x,0,z),0,s),crate=(m,x,z,k=.6,y=0)=>drop(m,'crate:'+k.toFixed(1),v(x,y,z))
const box=(m,x0,x1,y0,y1,z,t,c,k=M.wood)=>m.box(v((x0+x1)/2,(y0+y1)/2,z+t/2),x1-x0,y1-y0,t,c,k)
const fire=d=>[[0,-d+.57,1.88,.96,1.72],[0,-d+.3,1.3,.5,2.7]]
const base=e=>({win:1.7,hearth:1,small:1,floor:'plank',smoke:1,solids:fire(e.d),...e,items:[['embers','Hearth',0,.82,-e.d+.88,.7],...e.items]})
Object.assign(rooms,{
 wood0:base({w:3,d:3,H:2.75,R:2.3,colour:0x9a6d43,roof:0x9a5f38,cloth:0x3f6a5c,wall:'log',door:0x2f6a62,items:[['cot','Joiner’s bed',-2.1,.74,.1,.8]],
  fill(m,r,q){
   turned(m,-2.1,0,0,()=>bed(m,0,0,1.2,q.cloth,false));meal(m,1.85,.3,.95,1.5,r);for(const z of [-.1,.75]){turned(m,2.6,z,-half,()=>G.chair(m,v()));turned(m,1.1,z,half,()=>G.chair(m,v()))}
   chest(m,v(-2.15,0,1.75),.9);turned(m,2.68,-1.6,-half,()=>shelf(m,1.3,2.05,4,true,r));G.hide(m,v(-.3,.075,.9),.2,1.6,0x8a6a4a,true);G.bucket(m,v(1.35,0,-2.1));G.wallMap(m,v(-q.w+.12,2,.1),half,1.2,.8)
   // The first chair he made here, and a cradle ordered by a neighbour.
   turned(m,-.95,2.3,2.7,()=>G.chair(m,v()));turned(m,1.9,2.25,.4,()=>G.cradle(m,v()));for(let i=0;i<6;i++)G.firewood(m,v(-1.45,.0+floor(i/3)*.115,-2.35+(i%3)*.13),0)}}),
 wood1:base({w:3.3,d:3.5,H:2.9,R:2.5,win:1.85,colour:0xe0cba2,roof:0xa58a4e,cloth:0x8a4a34,door:0x8a4a2c,items:[['cot','Big family bed',-2.25,.74,1.5,.8]],
  fill(m,r,q){
   turned(m,-2.3,1.5,0,()=>bed(m,0,0,1.45,q.cloth,true));turned(m,-2.35,-1.2,0,()=>bed(m,0,0,.95,0x4a6a8a,false));meal(m,1.6,-.3,1,2,r);for(const z of [-.95,-.2,.5]){turned(m,2.45,z,-half,()=>G.chair(m,v()));if(z!==-.2)turned(m,.8,z,half,()=>G.chair(m,v()))}
   turned(m,2.98,1.75,-half,()=>shelf(m,1.6,2.1,4,true,r));G.churn(m,v(1.5,0,-2.6));G.sack(m,v(2.75,0,-2.7),.4);G.sack(m,v(2.35,0,-2.95),2);G.basket(m,v(2.65,0,-1.95));G.cabbage(m,v(1.95,0,3),0);G.pumpkin(m,v(2.4,0,2.95));chest(m,v(-1.05,0,2.95),.8);G.hide(m,v(-.1,.075,.6),.1,1.5,0xcabfa8,true)
   for(let i=0;i<6;i++){const x=-1.6+i*.55;m.rod(v(x,q.H-.34,1.1),v(x,q.H-.52,1.1),.006,.006,0xb08a55,3,M.wood);m.local(at(v(x,q.H-.52,1.1),i,PI),()=>bouquet(m,v(),.75,r,false))}}}),
 wood2:base({w:2.65,d:2.6,H:2.6,R:2.75,win:1.62,colour:0x8ea58a,roof:0x6d6a4a,cloth:0xc9973a,wall:'board',door:0xc08a2c,items:[['cot','Box bed',1.85,.74,-.1,.8]],
  fill(m,r,q){
   turned(m,1.85,-.15,0,()=>bed(m,0,0,1.1,q.cloth,true));table(m,-1.8,.1,.9,1.6,.8);for(let i=0;i<5;i++)jug(m,v(-1.95+.28*(i%2),.805,-.45+i*.24),i);G.cheese(m,v(-1.6,.805,.65));candle(m,v(-1.5,.805,-.35),.24);turned(m,-1.05,.15,-half,()=>G.chair(m,v()))
   turned(m,-2.35,-1.45,half,()=>shelf(m,1.1,2,4,true,r));barrel(m,-2,2,.85);G.basket(m,v(-1.35,0,2.05));G.basket(m,v(2.1,0,1.35));chest(m,v(1.95,0,1.95),.75);G.hide(m,v(.05,.075,.55),.3,1.4,0xd8c49a,true)
   for(let i=0;i<8;i++){const x=-1.3+i*.38;m.rod(v(x,q.H-.3,1.35),v(x,q.H-.46,1.35),.006,.006,0xb08a55,3,M.wood);m.local(at(v(x,q.H-.46,1.35),i,PI),()=>bouquet(m,v(),.8,r,true))}}}),
 wood3:base({w:3.5,d:3.2,H:3.1,R:2,win:2.1,colour:0xa8774a,roof:0x6a4c3a,cloth:0x7a3a34,wall:'board',door:0x5a3a6a,items:[['bench','Joiner’s bench',2.6,1,-.2,.8]],
  fill(m,r,q){
   // One long room: benches on the left for everybody, tools on the right.
   drop(m,'table:'+[1,3.2,.8,0x8a5f3c],v(-1.9,0,.5));for(const e of [-1,1])drop(m,'table:'+[.34,3,.46,0x6a472c],v(-1.9+e*.82,0,.5));for(let i=0;i<4;i++){const z=-.7+i*.8;drop(m,'cup',v(-1.65,.805,z),0,.95);drop(m,'bowl',v(-2.12,.805,z+.12));if(i%2)candle(m,v(-1.9,.805,z),.28);else drop(m,'loaf',v(-1.9,.805,z+.1),i)}
   drop(m,'table:'+[.85,2.4,.9,0xa8794a],v(2.7,0,-.2));rolled(m,v(2.65,.97,-.95),.5,.05,0xeadfb8);openBook(m,v(2.65,.91,.1),-half);G.bucket(m,v(2.8,0,1.45));stool(m,1.8,-.2)
   for(let i=0;i<6;i++){const z=-1.1+i*.36;m.box(v(q.w-.14,1.95,z),.03,.04,.3,oak,M.wood);m.rod(v(q.w-.16,1.93,z),v(q.w-.16,1.5,z),.016,.014,0x9a7044,5,M.wood);m.box(v(q.w-.16,1.45,z),.03,i%2?.16:.1,i%2?.05:.2,iron,M.metal)}
   for(let i=0;i<5;i++)m.beam(v(1.2+i*.13,.02,2.6),v(1.25+i*.13,2.4,2.98),.1,.04,tint(fresh,.8+.4*r()),M.wood);G.dummy(m,v(-2.9,0,-2),.7);barrel(m,-2.9,2.6,.95);barrel(m,-2.2,2.75,.85);crate(m,2.8,2.5,.7);G.antlers(m,v(-q.w+.14,2.2,.5),half,1.2);G.sack(m,v(2.7,.0,-2.4),1)}})
})
// The same carpenters built for others too, in other colours.
for(const [k,from,e] of [['wood2b','wood2',{colour:0xc9a08a,roof:0x7a4a3a,cloth:0x9a3a4a,door:0x3f5a7a}],['wood1b','wood1',{colour:0xd2d6c4,roof:0x6d7a4a,cloth:0x3f6a72,door:0x5a3a6a}],['wood0b','wood0',{colour:0x7a6a58,roof:0x5b5f66,cloth:0x8a6a2c,door:0x9a4a2c}],['wood2c','wood2',{colour:0xa8b4bc,roof:0x55606a,cloth:0x4a5a8a,door:0x7a2f34}]])rooms[k]={...rooms[from],...e}
// ------------------------------------------------------------- outsides
// raw leaves off lamps, flowers and firewood, for a house still being built.
export function newHome(m,type,q,detail){
 const raw=detail==='raw',n=+type[4],{w,d,H,R}=q,r=rng(601+n*37),fine=!!detail,X=(w+.86)/2+.06;footing(m,q,fine,r,n===1?.5:.36)
 for(const s of [1,-1,2,-2]){const front=abs(s)===1,door=s===1,l=front?w:d,z=front?d:w;m.local(at(v(),front?(s>0?0:PI):Math.sign(s)*half),()=>{
  const spans=door?[[-l,-.8],[.8,l]]:[[-l,l]]
  if(n===0){
   // Round logs with crossed ends below, upright boards in the gable.
   const k=.27;for(let j=0;j<9;j++){const y=.42+j*k+(front?0:k/2);if(y>H-.02)continue;for(const [a,b] of y<2.26?spans:[[-l,l]]){const e0=a===-l?-l-.3:a,e1=b===l?l+.3:b;m.rod(v(e0,y,z+.05),v(e1,y,z+.05),k*.56,k*.53,tint([0xa8764a,0x96683e,0xb58455][floor(r()*3)],.85+.3*r()),fine?8:4,M.wood);if(fine)for(const e of [e0,e1])if(abs(e)>l)m.rod(v(e,y,z+.05),v(e+Math.sign(e)*.012,y,z+.05),k*.49,k*.46,0xd8b07a,8,M.wood)}}
  }else if(n===1){
   // An oak frame with limewashed panels and curved braces.
   m.box(v(0,H-.07,z+.12),l*2+.2,.2,.14,oak,M.wood);for(const [a,b] of spans)m.box(v((a+b)/2,.56,z+.12),b-a+.08,.17,.14,oak,M.wood)
   const N=Math.round(l*2/1.05);for(let i=0;i<=N;i++){const x=-l+2*l*i/N;if(door&&abs(x)<.95)continue;m.box(v(x,(H+.5)/2,z+.11),.15,H-.55,.12,tint(oak,.9+.25*r()),M.wood)}
   for(const e of [-1,1]){const p=t=>v(e*(l-.04-.95*(1-cos(t*half))),lerp(.7,H-.2,sin(t*half)*.96),z+.145);for(let i=0;i<4;i++)m.beam(p(1-i/4),p(1-(i+1.05)/4),.13,.06,tint(oak,1.12),M.wood)}
  }else{
   // Boards with battens, or broad planks for the workshop.
   const step=n===2?.3:.42,N=Math.round(l*2/step),k=l*2/N;for(let i=0;i<N;i++){const x=-l+(i+.5)*k,low=door&&abs(x)<.92?2.32:.34,top=front?H:H+.02,c=tint(q.colour,.84+.3*r());m.box(v(x,(low+top)/2,z+.115),k-.012,top-low,.05,c,M.wood);if(fine)m.box(v(x+k/2,(low+top)/2,z+.15),n===2?.05:.03,top-low,.04,tint(c,n===2?.78:.6),M.wood)}
   for(const e of [-1,1])m.box(v(e*(l+.06),(H+.3)/2,z+.1),.17,H-.3,.17,n===2?0xe6dcc0:oak,M.wood);m.box(v(0,H-.02,z+.16),l*2+.24,.15,.1,n===2?0xe6dcc0:oak,M.wood)
  }
  if(front){
   m.tri(v(-w-.02,H-.02,z+.06),v(w+.02,H-.02,z+.06),v(0,H+R,z+.06),tint(n===1?q.colour:0x6a472e,1),n===1?M.rock:M.wood,Z)
   if(n===1){for(const x of [-w*.5,0,w*.5])m.box(v(x,H+R*(1-abs(x)/w)/2,z+.12),.13,R*(1-abs(x)/w)-.1,.1,oak,M.wood);m.box(v(0,H+R*.45,z+.13),w*1.02,.13,.1,oak,M.wood)}
   else{const N=Math.round(w*2/.27),k=w*2/N;for(let i=0;i<N;i++){const x=-w+(i+.5)*k,h=R*(1-abs(x)/w);if(h>.12)m.box(v(x,H+h/2,z+.1),k-.012,h,.05,tint(n===0?0xb58455:q.colour,.8+.35*r()),M.wood)}}
   if(n===2){m.rod(v(0,H+R*.34,z+.1),v(0,H+R*.34,z+.17),.42,.42,0xe6dcc0,14,M.wood);{const Y=H+R*.34,eye=Array.from({length:12},(_,i)=>[.31*Math.sin(i*TAU/12),Y+.31*Math.cos(i*TAU/12)]).reverse(),real=pane(m,0,Y,z+.13,.5,.5,.05);if(real){reveal(m,0,Y,z+.13,.5,.5,real,0x6a4730);sheet(m,eye,z+.186,0x84786a,Y)}else m.rod(v(0,Y,z+.17),v(0,Y,z+.185),.31,.31,0x84786a,14,M.view)}for(const a of [0,half])m.local(at(v(0,H+R*.34,z+.2),0,0,a),()=>m.box(v(),.66,.045,.03,0xe6dcc0,M.wood))}
   else casement(m,0,H+R*.36,z+.14,n===3?1.1:.56,.6,r,fine,{lights:n===3?4:2})
  }
  const trim=n===2?0xe6dcc0:oak,shut=fine&&door?[0x2f6a62,0x8a4a2c,0xc08a2c,0][n]:0
  for(const x of front?[-X,X]:n===3?[-1.5,1.5]:[-1.25,1.25])casement(m,x,1.5,z+.16,n===3?1.1:.8,.84,r,fine,{lights:n===3?3:2,frame:trim,shutters:shut})
  if(door){doorframe(m,d+.1,trim,2.34)
   if(n===0){
    // A porch as wide as the house, with a rail and a bench to watch the green.
    const Y=d+1.5;m.box(v(0,.02,d+.9),w*2+.1,.16,1.5,tint(worn,1.1),M.wood);for(const x of [-w+.05,-1.05,1.05,w-.05]){m.rod(v(x,.08,Y),v(x,2.35,Y),.085,.075,0x96683e,8,M.wood);for(const e of [-1,1])if(abs(x+e*.4)<w)m.beam(v(x,1.95,Y),v(x+e*.4,2.34,Y),.07,.06,worn,M.wood)}m.box(v(0,2.4,Y),w*2+.3,.15,.15,oak,M.wood)
    for(const e of [-1,1]){for(const y of [.55,.95])m.rod(v(e*1.05,y,Y),v(e*(w-.05),y,Y),.04,.04,worn,6,M.wood);for(let i=1;i<6;i++){const x=e*lerp(1.05,w-.05,i/6);m.rod(v(x,.1,Y),v(x,.95,Y),.025,.025,worn,5,M.wood)}}
    const N=fine?16:4;for(let i=0;i<N;i++){const x=-w-.15+(2*w+.3)*(i+.5)/N;m.beam(v(x,2.92,d+.1),v(x,2.48,Y+.32),(2*w+.3)/N-.012,.05,tint(q.roof,.8+.4*r()),M.wood,UP)}
    if(!raw&&fine)m.local(at(v(-X,.1,d+.62)),()=>{m.box(v(0,.42,0),1.2,.06,.36,cut,M.wood);for(const e of [-.5,.5])m.box(v(e,.21,0),.08,.42,.3,oak,M.wood);m.box(v(0,.72,-.18),1.2,.2,.04,cut,M.wood)})
   }else if(n===3){for(const e of [-1,1])m.beam(v(e*1.1,1.9,d+.12),v(e*1.1,2.55,d+.95),.1,.1,oak,M.wood);const N=9;for(let i=0;i<N;i++)m.beam(v(-1.35+2.7*(i+.5)/N,2.98,d+.1),v(-1.35+2.7*(i+.5)/N,2.6,d+1.2),2.7/N-.012,.05,tint(q.roof,.85+.4*r()),M.wood,UP)}
   else{for(const e of [-1,1]){m.rod(v(e*1.05,-.1,d+1.1),v(e*1.05,2.45,d+1.1),.07,.06,trim,7,M.wood);m.beam(v(e*1.05,2.42,d+.1),v(e*1.05,2.42,d+1.3),.1,.12,trim,M.wood)}m.box(v(0,2.5,d+1.1),2.4,.12,.12,trim,M.wood);for(const e of [-1,1])for(let i=0;i<(fine?6:2);i++){const N=fine?6:2,p=t=>v(e*1.4*t,3.15-.62*t,d+.72),a=p(i/N),b=p((i+1.12)/N);m.face(add(a,v(0,0,-.66)),add(b,v(0,0,-.66)),add(b,v(0,0,.72)),add(a,v(0,0,.72)),tint(q.roof,.85+.35*r()),M.wood,v(e*.4,1,0))}m.tri(v(-1.3,2.52,d+1.14),v(1.3,2.52,d+1.14),v(0,3.1,d+1.14),trim,M.wood,Z)}
   if(!raw&&fine){lampAt(m,-1.12,1.55,d+.72);if(n!==3)for(const e of [-1,1]){flowerBox(m,e*X,.8,d+.42,.95,r);for(let i=0;i<3;i++)bouquet(m,v(e*(n===0?w+.35:1.55+i*.45),0,d+(n===0?.3+i*.4:.75+.2*r())),.8+.4*r(),r,true)}if(n===1||n===2)for(const e of [-1,1])for(let i=0;i<3;i++)sprig(m,e*(w-.05-.09*i),H-.1,d+.27,H*(.35+.45*r()),e,r)}
  }
 })}
 if(n===1)thatch(m,w+.5,d+.55,H,R,fine,77);else roof(m,w+(n===2?.42:.55),d+.55,H+.06,R,q.roof,fine,90+n)
 stack(m,d,H,R+.1,fine)
 if(raw||!fine)return
 if(n===3){
  // A lean-to with seasoned boards along the side.
  for(const z of [-2.3,0,2.3]){m.rod(v(w+1.5,0,z),v(w+1.5,1.9,z),.08,.07,oak,7,M.wood);m.beam(v(w+.1,2.5,z),v(w+1.7,1.86,z),.1,.12,oak,M.wood)}const N=13;for(let i=0;i<N;i++)m.beam(v(w+.1,2.6,-2.6+5.2*(i+.5)/N),v(w+1.8,1.92,-2.6+5.2*(i+.5)/N),5.2/N-.012,.05,tint(q.roof,.8+.4*r()),M.wood,UP)
  for(let j=0;j<6;j++)for(let i=0;i<4;i++)m.box(v(w+.45+i*.24,.12+j*.1,-.1+.15*r()),.21,.075,4.2,tint(fresh,.8+.4*r()),M.wood);for(const z of [-1.5,0,1.5])m.box(v(w+.8,.04,z),1.1,.08,.1,oak,M.wood)
 }else for(let j=0;j<5;j++)for(let i=0;i<9-j%2;i++)m.rod(v(w+.3,.1+j*.15,-1.7+i*.17+(j%2)*.08),v(w+.82,.1+j*.15,-1.7+i*.17+(j%2)*.08),.078,.074,tint(0x9a7044,.8+.4*r()),6,M.wood)
}
// ------------------------------------------------------------- raising
export const STAGES=10
export const stageName=['Not begun','Marking out the ground','Laying the foundation','Setting the corner posts','Raising the frame','Building the walls','Closing the walls','Setting the rafters','Covering the roof','Finishing the roof','Finished']
// The part of a finished model that lies below a height, cut cleanly.
const solid=new Set([M.cloth,M.wood,M.rock,M.ground,M.metal])
function below(out,mesh,top,skip=null){
 const V=mesh.v,F=12,seen=new Map(),keep=i=>{let k=seen.get(i);if(k==null){k=out.v.length/F;for(let j=0;j<F;j++)out.v.push(V[i*F+j]);seen.set(i,k)}return k}
 const cross=(a,b)=>{const t=(top-V[a*F+1])/(V[b*F+1]-V[a*F+1]),k=out.v.length/F;for(let j=0;j<F;j++)out.v.push(j===9||j===10?V[a*F+j]:lerp(V[a*F+j],V[b*F+j],t));return k}
 for(let t=0;t<mesh.i.length;t+=3){
  const q=[mesh.i[t],mesh.i[t+1],mesh.i[t+2]];if(!solid.has(V[q[0]*F+9]))continue
  if(skip&&skip(...[0,1,2].map(j=>(V[q[0]*F+j]+V[q[1]*F+j]+V[q[2]*F+j])/3),max(...q.map(i=>abs(V[i*F])))))continue
  const k=q.map(i=>V[i*F+1]<=top),n=k[0]+k[1]+k[2];if(!n)continue
  if(n===3){out.i.push(keep(q[0]),keep(q[1]),keep(q[2]));continue}
  const o=k.indexOf(n===1),[a,b,c]=[q[o],q[(o+1)%3],q[(o+2)%3]],e=cross(a,b),g=cross(a,c)
  if(n===1)out.i.push(keep(a),e,g);else{const B=keep(b),C=keep(c);out.i.push(e,B,C,e,C,g)}
 }
}
export const SCAFFOLD=1.95
// One step of a house. whole is the finished house without its trimmings.
export function raising(m,type,stage,whole,fine=true){
 const {w,d,H,R}=rooms[type],r=rng(+type[4]*91+7),post=(x,z,h,y=0)=>m.box(v(x,y+h/2,z),.17,h,.17,tint(cut,.85+.3*r()),M.wood)
 if(stage<2){
  // Pegs and string, and the turf cut away between them.
  m.box(v(0,-.02,0),w*2+.3,.07,d*2+.3,0x5a4230,M.ground)
  for(const x of [-1,1])for(const z of [-1,1]){const p=v(x*(w+.12),0,z*(d+.12));m.rod(add(p,v(0,-.2,0)),add(p,v(0,.55,0)),.035,.028,fresh,6,M.wood)}
  for(const s of [-1,1]){m.rod(v(-w-.12,.42,s*(d+.12)),v(w+.12,.42,s*(d+.12)),.009,.009,0xe6d8b0,4,M.cloth);m.rod(v(s*(w+.12),.42,-d-.12),v(s*(w+.12),.42,d+.12),.009,.009,0xe6d8b0,4,M.cloth)}
 }else below(m,whole,[0,0,.36,.36,.36,1.38,H-.08,H-.08,H+R*.52,99][stage],stage<8?(x,y,z,far)=>far>w+.3&&y>H-.42||abs(x)>w+.27&&y>H-.8||z>d+.34&&y>.4||z<-d-.36&&y>.6||y>H-.42&&(abs(z)>d+.1||abs(x)>w+.1):null)
 if(stage>=3&&stage<9){const xs=[-w,-w/3,w/3,w],zs=[-d,0,d];for(const x of xs)for(const z of zs){if(abs(x)<w&&z===0||stage===3&&!(abs(x)===w&&z))continue;post(x,z,H-.1)}}
 if(stage>=4&&stage<9){
  for(const s of [-1,1]){m.box(v(s*w,H-.04,0),.19,.2,d*2+.24,tint(cut,.95),M.wood);m.box(v(0,H-.04,s*d),w*2+.24,.2,.19,tint(cut,1.05),M.wood);for(const e of [-1,1]){m.beam(v(s*w,H-1,e*d),v(s*w,H-.1,e*(d-.9)),.11,.1,fresh,M.wood);m.beam(v(e*w,H-1,s*d),v(e*(w-.9),H-.1,s*d),.11,.1,fresh,M.wood)}}
 }
 if(stage>=7&&stage<9){
  const n=Math.round(d*2/.85);for(let i=0;i<=n;i++){const z=-d+2*d*i/n;for(const s of [-1,1])m.beam(v(s*(w+.26),H-.14,z),v(0,H+R-.02,z),.1,.15,tint(fresh,.85+.25*r()),M.wood);m.box(v(0,H+R*.42,z),w*1.12,.12,.07,tint(cut,.9),M.wood)}
  m.box(v(0,H+R,0),.14,.24,d*2+.5,cut,M.wood)
 }
 if(stage>=6&&stage<STAGES){
  // Scaffold along one side, reached by a ladder.
  const x0=-w-.56,x1=-w-1.36,y=SCAFFOLD;for(const z of [-d,0,d])for(const x of [x0,x1]){m.rod(v(x,-.15,z),v(x,y+(x===x1?1.05:.1),z),.055,.045,worn,6,M.wood)}for(const z of [-d,0,d])m.rod(v(x0+.1,y-.09,z),v(x1-.1,y-.09,z),.045,.045,worn,6,M.wood)
  for(let i=0;i<3;i++)m.box(v(-w-.7-i*.26,y-.025,0),.24,.05,d*2+.4,tint(fresh,.8+.4*r()),M.wood);for(const h of [.55,1])m.rod(v(x1,y+h,-d-.1),v(x1,y+h,d+.1),.035,.035,worn,6,M.wood);m.beam(v(x1,.1,-d),v(x1,y,0),.06,.05,worn,M.wood);m.beam(v(x1,.1,d),v(x1,y,0),.06,.05,worn,M.wood)
  for(const e of [-.21,.21])m.rod(v(-w-.96+e,-.05,d+1.05),v(-w-.96+e,y+.85,d+.12),.035,.03,cut,6,M.wood);for(let i=1;i<9;i++){const t=i/9.6;m.rod(v(-w-1.17,t*(y+.8),lerp(d+1.03,d+.13,t)),v(-w-.75,t*(y+.8),lerp(d+1.03,d+.13,t)),.022,.022,cut,5,M.wood)}
 }
 if(fine&&stage<STAGES){
  // Timber waiting beside the plot: logs, sawn boards, a trestle and a plan.
  const X=w+1.75,left=max(1,5-floor(stage/2.2));for(let j=0;j<left;j++)for(let i=0;i<4-(j%2);i++)m.rod(v(X-.5+i*.3+(j%2)*.15,.15+j*.26,-1.9),v(X-.5+i*.3+(j%2)*.15,.15+j*.26,.7),.15,.14,tint(0x8a6440,.8+.4*r()),8,M.wood)
  for(let j=0;j<left+1;j++)for(let i=0;i<3;i++)m.box(v(X-.3+i*.27,.1+j*.085,2.1),.24,.065,1.9,tint(fresh,.8+.4*r()),M.wood);for(const z of [1.5,2.7])m.box(v(X-.03,.03,z),.95,.06,.1,oak,M.wood)
  m.local(at(v(w+.4,0,d+1.5),.5),()=>{for(const z of [-.55,.55])for(const e of [-1,1])m.beam(v(e*.36,-.02,z),v(e*-.1,.86,z),.07,.07,worn,M.wood);m.rod(v(0,.78,-1),v(0,.78,1),.09,.08,0x9a7044,8,M.wood);for(let i=0;i<9;i++)m.box(v((r()-.5)*.9,.012,(r()-.5)*1.4),.1,.012,.05,0xe0bd84,M.wood)})
 }
}
// ------------------------------------------------------------- the yard
export function hollowYard(m,done){fixed(()=>{
 const y=HOLLOW.y,F=HOLLOW,r=rng(412),here=(x,z,a,f)=>m.local(at(v(x,y,z),a),f)
 // The fire in the middle of the green, with a kettle and split-log seats.
 for(let i=0;i<11;i++){const a=i*TAU/11;m.oval(v(F.x+cos(a)*.78,y+.08,F.z+sin(a)*.78),.19+.05*r(),.15,.17,tint(stone,.8+.3*r()),7,5,M.rock)}
 for(let i=0;i<6;i++){const a=i*TAU/6;m.rod(v(F.x+cos(a)*.55,y+.05,F.z+sin(a)*.55),v(F.x+cos(a+2.8)*.08,y+.5,F.z+sin(a+2.8)*.08),.06,.045,0x3a2a22,6,M.wood)}
 for(let i=0;i<3;i++){const a=i*TAU/3+.4;m.rod(v(F.x+cos(a)*.95,y-.05,F.z+sin(a)*.95),v(F.x,y+1.75,F.z),.035,.028,worn,6,M.wood)}m.rod(v(F.x,y+1.7,F.z),v(F.x,y+1.02,F.z),.008,.008,iron,4,M.metal);m.loft([[y+.72,.13,.13,F.x,F.z],[y+.84,.21,.21,F.x,F.z],[y+.98,.19,.19,F.x,F.z],[y+1.03,.21,.21,F.x,F.z]],iron,10,M.metal)
 for(const a of [.5,2.1,3.7,5.2]){const c=v(F.x+cos(a)*2.5,y+.22,F.z+sin(a)*2.5),t=v(-sin(a)*.8,0,cos(a)*.8);m.rod(add(c,t),sub(c,t),.21,.2,worn,9,M.wood);for(const e of [-.5,.5])m.rod(add(add(c,scale(t,e)),v(0,-.02,0)),add(add(c,scale(t,e)),v(0,-.35,0)),.09,.09,oak,6,M.wood)}
 if(done<4){
  // The settlers' camp: canvas tents and the wagon that brought them.
  for(const [x,z,a,c] of [[-43.6,14.6,-1.1,0xd8c49a],[-47.2,12.2,-.35,0xc9b083],[-41.8,18,-1.6,0xbfae92]].slice(0,4-done))here(x,z,a,()=>{
   const L=1.35,W=1.15,T=1.75;for(const s of [-1,1]){m.face(v(s*W,.02,-L),v(s*W,.02,L),v(0,T,L),v(0,T,-L),c,M.cloth,v(s*.8,.6,0));m.face(v(s*(W-.03),.02,L),v(s*(W-.03),.02,-L),v(0,T-.04,-L),v(0,T-.04,L),tint(c,.6),M.cloth,v(-s*.8,-.6,0));for(const e of [-1,1]){m.rod(v(s*.07,-.05,e*L),v(-s*.12,T+.22,e*L),.03,.025,worn,6,M.wood);m.rod(v(s*(W+.42),.0,e*(L-.2)),v(s*W*.52,T*.48,e*(L-.2)),.008,.008,0x9c733e,4,M.cloth);m.rod(v(s*(W+.42),-.1,e*(L-.2)),v(s*(W+.46),.16,e*(L-.2)),.02,.015,worn,5,M.wood)}m.tri(v(s*W,.02,L-.02),v(s*.1,.02,L+.18),v(0,T-.02,L-.02),tint(c,.88),M.cloth,Z);m.tri(v(s*.1,.02,L+.17),v(s*W,.02,L-.03),v(0,T-.03,L-.03),tint(c,.6),M.cloth,v(0,0,-1))}
   m.tri(v(-W,.02,-L),v(W,.02,-L),v(0,T,-L),tint(c,.8),M.cloth,v(0,0,-1));m.rod(v(0,T,-L-.12),v(0,T,L+.12),.03,.03,worn,6,M.wood);m.box(v(0,.05,-.1),1.2,.1,1.9,0x7a5a44,M.cloth);m.oval(v(0,.16,-.85),.3,.09,.17,0xd8cdb8,8,5,M.cloth)})
  here(-57,13.6,1.2,()=>{m.box(v(0,.86,0),1.4,.08,2.8,worn,M.wood);for(const e of [-1,1]){m.box(v(e*.7,1.08,0),.06,.4,2.8,oak,M.wood);for(const z of [-.85,.85]){const c=v(e*.86,.55,z);for(let i=0;i<12;i++){const a=TAU*i/12,b=a+TAU/12;m.beam(add(c,v(0,sin(a)*.54,cos(a)*.54)),add(c,v(0,sin(b)*.54,cos(b)*.54)),.08,.07,oak,M.wood);if(i%2)m.rod(c,add(c,v(0,sin(a)*.52,cos(a)*.52)),.03,.022,fresh,5,M.wood)}m.rod(v(0,.55,z),c,.05,.05,oak,6,M.wood)}}
   const hoop=(z,a)=>v(cos(a)*.72,1.25+sin(a)*1.05,z),N=9;for(let k=0;k<5;k++)for(let i=0;i<N;i++){const z0=-1.4+k*.56,z1=z0+.56,a=PI*i/N,b=PI*(i+1)/N,n=v(cos((a+b)/2),sin((a+b)/2),0);m.face(hoop(z0,a),hoop(z0,b),hoop(z1,b),hoop(z1,a),tint(0xe0d2b0,.9+.12*(k%2)),M.cloth,n);const inn=p=>v(p.x*.97,p.y-.03,p.z);m.face(inn(hoop(z1,a)),inn(hoop(z1,b)),inn(hoop(z0,b)),inn(hoop(z0,a)),0x8a7d64,M.cloth,scale(n,-1))}
   for(const e of [-1,1])m.beam(v(e*.35,.7,1.35),v(e*.3,.1,3),.07,.08,oak,M.wood);for(let i=0;i<3;i++)m.box(v(-.3+.32*i,1.08,.2-.4*i),.34,.32,.4,tint(cut,.8+.2*i),M.wood)})
 }
 if(done>=1)here(-47.4,27.6,.3,()=>{
  // The well is the first thing they share.
  for(let j=0;j<4;j++)for(let i=0;i<12;i++){const a=(i+.5*(j%2))*TAU/12;m.local(at(v(sin(a)*.74,.12+j*.2,cos(a)*.74),a),()=>m.box(v(),.4,.19,.24,tint(stone,.75+.4*r()),M.rock))}m.rod(v(0,.3,0),v(0,.31,0),.64,.64,0x1a2a33,14,M.metal)
  for(const e of [-1,1])m.rod(v(e*.82,-.1,0),v(e*.82,2.05,0),.07,.06,oak,7,M.wood);m.rod(v(-.95,1.55,0),v(.95,1.55,0),.075,.075,cut,8,M.wood);m.rod(v(0,1.5,0),v(0,1,0),.012,.012,0xb8a273,4,M.cloth);m.loft([[.78,.12],[1.02,.15]],worn,9,M.wood);for(const s of [-1,1])for(let i=0;i<6;i++)m.beam(v(-1+i*.4,2.5,0),v(-1+i*.4,2.02,s*.82),.38,.05,tint(0x9a5f38,.8+.4*r()),M.wood,UP);for(const e of [-1,1])m.tri(v(e*.84,2.02,-.7),v(e*.84,2.02,.7),v(e*.84,2.46,0),worn,M.wood,v(e,0,0))})
 if(done>=2){
  // Beds of cabbages and beans behind a hazel fence.
  const x0=-68,x1=-65.8,z0=28,z1=33;for(let i=0;i<3;i++){m.box(v(-67.7+i*.8,y+.04,30.5),.55,.16,4.4,0x4a3626,M.ground);for(let k=0;k<7;k++){const p=v(-67.7+i*.8,y+.12,28.7+k*.6);if(i===1){m.rod(p,add(p,v(0,1.1,0)),.018,.012,cut,5,M.wood);for(let j=0;j<5;j++)m.oval(add(p,v(.09*sin(j*2.4),.2+j*.19,.09*cos(j*2.4))),.1,.07,.09,tint(0x6f9448,.8+.4*r()),6,4,M.leaves)}else G.cabbage(m,p,k,.95+.3*r())}}
  for(let i=0;i<=9;i++){const z=z0+(z1-z0)*i/9;m.rod(v(x1+.4,y-.1,z),v(x1+.4,y+.75,z),.03,.025,worn,5,M.wood)}for(const h of [.2,.42,.64])for(let i=0;i<9;i++)m.rod(v(x1+.4+.03*(i%2?1:-1),y+h,z0+(z1-z0)*i/9-.05),v(x1+.4-.03*(i%2?1:-1),y+h,z0+(z1-z0)*(i+1)/9+.05),.024,.024,tint(0x8a6a44,.8+.3*r()),5,M.wood)
 }
 if(done>=3)for(let i=0;i<4;i++)here(-38.4+.15*(i%2),21.4+i*1.15,-half,()=>{
  // Linnet's straw hives on a bench.
  for(const e of [-.3,.3])m.box(v(e,.2,0),.08,.42,.4,oak,M.wood);m.box(v(0,.42,0),.8,.06,.55,cut,M.wood);for(let j=0;j<6;j++){const R=.27*Math.sqrt(1-(j/6.4)**2);ring(m,v(),R,R*.96,.45+j*.075,.524+j*.075,tint(0xd0a552,j%2?.85:1.08),12,M.wood)}m.oval(v(0,.88,0),.175,.07,.175,0xd0a552,8,4,M.wood);m.box(v(0,.5,.26),.1,.05,.03,0x2a1d14,M.wood)})
 if(done>=4){
  // Lanterns on posts all round the green, and a swing under a beam.
  for(const [x,z] of [[-57,20],[-47,20],[-57.4,28.4],[-52,15.6]]){m.rod(v(x,y-.3,z),v(x,y+2.4,z),.07,.055,oak,7,M.wood);m.beam(v(x,y+2.3,z),v(x+.45,y+2.3,z),.05,.06,oak,M.wood);m.loft([[y+1.86,.08,.08,x+.4,z],[y+2.1,.11,.11,x+.4,z]],0xffb54b,6,M.glow);m.loft([[y+2.1,.145,.145,x+.4,z],[y+2.24,.03,.03,x+.4,z]],iron,6,M.metal);m.rod(v(x+.4,y+2.2,z),v(x+.4,y+2.3,z),.01,.01,iron,4,M.metal)}
  here(-43.6,14.6,-.8,()=>{for(const e of [-1,1]){for(const z of [-.7,.7])m.rod(v(e*1.3,-.1,z),v(e*1.15,2.5,0),.07,.055,worn,7,M.wood)}m.rod(v(-1.35,2.46,0),v(1.35,2.46,0),.07,.07,cut,8,M.wood);for(const e of [-.28,.28])m.rod(v(e,2.44,0),v(e,.52,0),.012,.012,0xb8a273,4,M.cloth);m.box(v(0,.5,0),.66,.04,.24,cut,M.wood)})
 }
})}
