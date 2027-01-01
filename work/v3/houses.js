import {v,at,add,sub,scale,mix,UP,Z,PI,TAU,rng,min,max,sin,cos,tint,lerp,abs,floor,smooth} from './core'
import {MAT as M,chamfer,ring} from './mesh'
import {rooms,bouquet} from './rooms'
import {roof,stack,stones,sprig,flowerBox} from './gables'
import {half} from './layout'
import {pane,sheet,reveal,paneTone} from './glaze'
// Houses drawn from surviving English and Norman buildings: a jettied inn with
// close studding, a cruck cottage under thatch, and a buttressed stone college.
const oak=0x4b2f20,dark=0x34211a,worn=0x6a4730,pale=0x8d6a48,lead=0x211a1c,iron=0x37343c,brass=0xb97936
const brick=[0x9c4a33,0x8a3f2d,0xad5c3f,0x7b3a30,0xa8654a],lime=0xb9b0a6
// Clear old glass, every pane a little different. Its colour is that of the room behind.
const quarry=[0x84786a,0x7c7060,0x8c8070,0x766a5c,0x84786a,0x807464,0x74695c,0x8e8272]
// Small helpers in a wall's own frame: x along it, y up, z out.
const box=(m,x0,x1,y0,y1,z,t,c,k=M.wood)=>m.box(v((x0+x1)/2,(y0+y1)/2,z+t/2),x1-x0,y1-y0,t,c,k)
export function curved(m,a,b,bow,w,t,c,n=5){
 // A grown timber: bowed in the wall's plane, thicker in the middle.
 const d=sub(b,a),side=v(-d.y,d.x,0).normalize(),p=i=>add(mix(a,b,i/n),scale(side,bow*sin(PI*i/n)))
 for(let i=0;i<n;i++)m.beam(p(i),add(p(i+1),scale(sub(p(i+1),p(i)),.06)),w,t,tint(c,.95+.08*sin(i*4)),M.wood)
}
const clip=(poly,shape)=>{
 for(let i=0;i<shape.length&&poly.length;i++){
  const [ax,ay]=shape[i],[bx,by]=shape[(i+1)%shape.length],f=([x,y])=>(bx-ax)*(y-ay)-(by-ay)*(x-ax),out=[]
  for(let j=0;j<poly.length;j++){
   const p=poly[j],q=poly[(j+1)%poly.length],e=f(p),g=f(q)
   if(e>=0)out.push(p)
   if(e*g<0){const t=e/(e-g);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}
  }
  poly=out
 }
 return poly
}
// Leaded lights: separate diamond panes of uneven old glass on dark lead.
export function quarries(m,x,y,z,w,h,r,detail,point=0){
 const a=w/2,b=h/2,shape=point?[[-a,-b],[a,-b],[a,b],[a*.62,b+point*.55],[0,b+point],[-a*.62,b+point*.55],[-a,b]]:[[-a,-b],[a,-b],[a,b],[-a,b]]
 const fan=(q,c,k,o)=>{for(let i=1;i<q.length-1;i++)m.tri(v(x+q[0][0],y+q[0][1],z+o),v(x+q[i][0],y+q[i][1],z+o),v(x+q[i+1][0],y+q[i+1][1],z+o),c,k,Z)}
 const seen=(q,c,o)=>{const id=q.map(([a,b])=>m.vertex(v(x+a,y+b,z+o),Z,c,M.view,b));for(let i=1;i<id.length-1;i++)m.i.push(id[0],id[i],id[i+1])}
 const real=pane(m,x,y,z-.045,w,h)
 if(real)reveal(m,x,y,z-.045,w,h,real,worn);else if(point||w*h>.03)m.window(x,y+point*.4,z,w,h+point*.6)
 if(!detail){if(real)sheet(m,shape.map(([a,b])=>[x+a,y+b]),z+.006,quarry[0],y);else seen(shape,quarry[0],.006);return}
 if(!real)fan(shape,lead,M.wood,0)
 const u=(w*h>1.2?w/3.4:min(.125,w/4))*(real===.2?1.25:1),t=u*1.42,n=Math.ceil(a/u)+1,l=Math.ceil((b+point)/t)+1
 for(let j=-l*2;j<=l*2;j++)for(let i=-n;i<=n;i++){
  if((i+j)&1)continue
  const X=i*u,Y=j*t,q=clip([[X-u*.9,Y],[X,Y-t*.92],[X+u*.9,Y],[X,Y+t*.92]],shape)
  if(real){
   // Panes meet in the middle of thin lead strips.
   const g=clip([[X-u,Y],[X,Y-t],[X+u,Y],[X,Y+t]],shape);if(g.length>2)sheet(m,g.map(([a,b])=>[x+a,y+b]),z+.006,paneTone(quarry,r),y)
   /* the two upper strips belong to the panes above */for(const [A,B] of [[[X-u,Y],[X,Y-t]],[[X,Y-t],[X+u,Y]]]){const nx=(B[1]-A[1]),ny=-(B[0]-A[0]),k=.0075/Math.hypot(nx,ny),s=clip([[A[0]-nx*k,A[1]-ny*k],[B[0]-nx*k,B[1]-ny*k],[B[0]+nx*k,B[1]+ny*k],[A[0]+nx*k,A[1]+ny*k]].reverse(),shape);const c=s.length>2?s:clip([[A[0]-nx*k,A[1]-ny*k],[B[0]-nx*k,B[1]-ny*k],[B[0]+nx*k,B[1]+ny*k],[A[0]+nx*k,A[1]+ny*k]],shape);if(c.length>2)fan(c,lead,M.wood,.008)}
  }else if(q.length>2)seen(q,tint(quarry[floor(r()*8)],.9+.16*r()),.008)
 }
}
export function casement(m,x,y,z,w,h,r,detail,{lights=2,transom=0,frame=oak,point=0,shutters=0,sill=true}={}){
 const step=w/lights,a=w/2,b=h/2,e=.085
 box(m,x-a-e,x-a,y-b-e,y+b+(point?0:e),z,.15,frame);box(m,x+a,x+a+e,y-b-e,y+b+(point?0:e),z,.15,frame)
 if(!point)box(m,x-a-e*1.5,x+a+e*1.5,y+b,y+b+e*1.25,z,.19,frame)
 if(sill)box(m,x-a-.15,x+a+.15,y-b-e-.03,y-b,z,.24,tint(frame,1.25))
 for(let i=0;i<lights;i++){
  const c=x-a+step*(i+.5)
  quarries(m,c,y,z+.045,step-.05,h,r,detail,point)
  if(i)box(m,c-step/2-.032,c-step/2+.032,y-b,y+b+point*.3,z,.12,tint(frame,1.12))
  if(point&&detail)for(const s of [-1,1])curved(m,v(c+s*step*.5,y+b-.02,z+.07),v(c,y+b+point+.03,z+.07),s*-.05,.06,.1,frame,3)
 }
 if(transom)box(m,x-a,x+a,y+transom-.03,y+transom+.03,z,.125,tint(frame,1.12))
 if(shutters)for(const s of [-1,1]){
  const X=x+s*(a+e+.2)
  for(let i=0;i<3;i++)box(m,X-.18+i*.12,X-.066+i*.12,y-b,y+b,z+.03,.045,tint(shutters,.9+.1*i))
  for(const q of [-.3,.3])box(m,X-.185,X+.185,y+q*h-.035,y+q*h+.035,z+.075,.022,iron,M.metal)
 }
}
function herringbone(m,x0,x1,y0,y1,z,r){
 const L=.215,W=.072,q=.7071
 for(let i=-14;i<30;i++)for(let j=-14;j<30;j++)for(const f of [0,1]){
  // Each pair of bricks steps along both diagonals.
  const bx=(i-j)*W*q*1+(i+j)*L*q*.5,by=(i+j)*W*q+(j-i)*L*q*.5
  const X=x0+bx+(f?L*q*.5:0),Y=y0+by+(f?L*q*.5:0)
  if(X<x0-.02||X>x1+.02||Y<y0-.02||Y>y1+.02)continue
  const a=(f?-1:1)*PI/4,c=cos(a),s=sin(a),p=(u,w)=>v(min(x1,max(x0,X+u*c-w*s)),min(y1,max(y0,Y+u*s+w*c)),z+.004*f)
  m.face(p(-L*.47,-W*.42),p(L*.47,-W*.42),p(L*.47,W*.42),p(-L*.47,W*.42),tint(brick[floor(r()*5)],.8+.35*r()),M.rock,Z)
 }
}
// Bricks laid flat in rows, for places where the panel is too small for a pattern.
export function courses(m,x0,x1,y0,y1,z,r,L=.23,h=.078,tones=brick,skip){
 const n=max(1,Math.round((y1-y0)/h)),k=(y1-y0)/n
 for(let j=0;j<n;j++){
  let x=x0-(j%2)*L*.5
  while(x<x1-.01){
   const len=L*(.86+.28*r()),a=max(x0,x),b=min(x1,x+len-.012),y=y0+j*k
   if(b-a>.02&&!skip?.((a+b)/2,y+k/2)){const o=z+.012*r();m.face(v(a,y+.006,o),v(b,y+.006,o),v(b,y+k-.006,o),v(a,y+k-.006,o),tint(tones[floor(r()*tones.length)],.82+.32*r()),M.rock,Z)}
   x+=len
  }
 }
}
// Posts, studs and rails around openings [x0,x1,y0,y1].
function studs(m,x0,x1,y0,y1,z,step,open=[],top=()=>y1,w=.115,c=oak){
 const n=max(1,Math.round((x1-x0)/step))
 for(let i=0;i<=n;i++){
  const x=lerp(x0,x1,i/n),t=min(y1,top(x)),b=open.find(o=>x>o[0]-.05&&x<o[1]+.05),k=tint(c,.88+.2*abs(sin(i*5.3+x)))
  for(const [p,q] of b?[[y0,b[2]],[b[3],t]]:[[y0,t]])if(q-p>.09)box(m,x-w/2,x+w/2,p,q,z,.075,k)
 }
}
function doorway(m,d,r,c,detail){
 // Heavy jambs with a four-centred arch cut from one lintel.
 for(const s of [-1,1])box(m,s*.79-.1,s*.79+.1,0,2.5,d+.05,.2,c)
 box(m,-.98,.98,2.38,2.66,d+.05,.25,c)
 for(const s of [-1,1])curved(m,v(s*.7,1.82,d+.14),v(0,2.42,d+.14),s*-.13,.16,.2,tint(c,1.14),detail?5:3)
 if(!detail)return
 for(const s of [-1,1])m.tri(v(s*.68,2.4,d+.12),v(s*.2,2.4,d+.12),v(s*.68,2.02,d+.12),tint(c,1.3),M.wood,Z)
 chamfer(m,v(0,-.02,d+.45),2.1,.15,.8,.06,0x6b6468,M.rock);chamfer(m,v(0,-.09,d+.95),2.5,.12,.5,.06,0x5d565b,M.rock)
}
function lamp(m,x,y,z,c=0xffb54b){
 m.rod(v(x,y+.52,z-.42),v(x,y+.52,z+.05),.02,.02,iron,5,M.metal);m.rod(v(x,y+.24,z-.4),v(x,y+.5,z-.1),.013,.013,iron,4,M.metal)
 m.rod(v(x,y+.4,z),v(x,y+.52,z),.012,.012,iron,4,M.metal)
 m.local(at(v(x,y,z)),()=>{
  m.loft([[.04,.085],[.28,.115]],c,6,M.glow);m.loft([[.28,.15],[.33,.13],[.42,.03]],iron,6,M.metal);m.loft([[0,.07],[.04,.11]],iron,6,M.metal)
  for(let i=0;i<6;i++){const a=TAU*i/6;m.rod(v(.09*sin(a),.03,.09*cos(a)),v(.122*sin(a),.29,.122*cos(a)),.009,.009,iron,4,M.metal)}
 })
}
// Moulded beam with a run of carved leaves.
function bressummer(m,w,y,z,detail){
 box(m,-w,w,y-.15,y+.13,z,.17,oak)
 if(!detail)return
 box(m,-w-.02,w+.02,y+.06,y+.13,z,.215,worn);box(m,-w,w,y-.15,y-.11,z,.2,worn)
 const n=Math.round(w*2/.3)
 for(let i=0;i<n;i++){const x=-w+(i+.5)*w*2/n;m.face(v(x-.11,y-.03,z+.175),v(x,y-.085,z+.186),v(x+.11,y-.03,z+.175),v(x,y+.03,z+.186),i%2?pale:tint(pale,.82),M.wood,Z)}
}
function oriel(m,y,z,r,detail,c){
 // A bay carried on a shaped corbel, with its own lean-to roof.
 const a=.82,b=.5,p=.52,h=1.32
 const ring=(k,Y,o=0)=>[v(-a*k-o,Y,z),v(-b*k-o*.6,Y,z+p*k+o),v(b*k+o*.6,Y,z+p*k+o),v(a*k+o,Y,z)]
 const wall=(l,u,col,kind)=>{for(let i=0;i<3;i++)m.face(l[i],l[i+1],u[i+1],u[i],tint(col,i===1?1:.9),kind,v(i-1,0,1))}
 wall(ring(.16,y-.62),ring(.62,y-.3),oak,M.wood);wall(ring(.62,y-.3),ring(1.06,y-.06),worn,M.wood);wall(ring(1.08,y-.06),ring(1.08,y+.05),oak,M.wood)
 wall(ring(1,y+.05),ring(1,y+h),dark,M.wood);wall(ring(1.1,y+h-.05),ring(1.1,y+h+.1),oak,M.wood)
 const l=ring(1.2,y+h+.1),t=[v(-.3,y+h+.72,z),v(-.18,y+h+.72,z+.05),v(.18,y+h+.72,z+.05),v(.3,y+h+.72,z)]
 const rows=detail?5:1
 for(let j=0;j<rows;j++)for(let i=0;i<3;i++){const f=(k,e)=>mix(l[k],t[k],e);m.face(add(f(i,j/rows),v(0,.03,.03)),add(f(i+1,j/rows),v(0,.03,.03)),f(i+1,(j+1)/rows),f(i,(j+1)/rows),tint(c,.8+.12*(j%2)+.1*r()),M.wood,v(i-1,.6,1))}
 m.local(at(v(0,y+h*.55,z+p)),()=>casement(m,0,0,0,b*2-.12,h-.3,r,detail,{lights:2,transom:.2,sill:false}))
 for(const s of [-1,1])m.local(at(v(s*(a+b)/2,y+h*.55,z+p/2),s*Math.atan2(p,a-b)*1.0),()=>casement(m,0,0,.01,.36,h-.3,r,detail,{lights:1,transom:.2,sill:false}))
}
function hangingSign(m,x,y,z,c){
 m.rod(v(x,y,z),v(x,y,z+1.15),.03,.024,iron,6,M.metal);curved3(m,v(x,y-.5,z),v(x,y-.03,z+.7))
 for(const q of [.35,1.02])m.rod(v(x,y,z+q),v(x,y-.17,z+q),.01,.01,iron,4,M.metal)
 m.box(v(x,y-.53,z+.68),.055,.72,.8,oak,M.wood)
 for(const s of [-1,1])m.local(at(v(x+s*.03,y-.53,z+.68),s*half),()=>{
  m.box(v(0,0,0),.68,.6,.012,c,M.wood)
  // A tankard with a foaming head.
  m.face(v(-.13,-.2,.012),v(.13,-.2,.012),v(.12,.1,.012),v(-.12,.1,.012),0xe2a63f,M.wood,Z)
  for(let i=0;i<3;i++)m.oval(v(-.09+i*.09,.13,.012),.065,.055,.008,0xf6ecd2,7,4,0)
  m.line([v(.13,.06,.014),v(.21,.03,.014),v(.21,-.1,.014),v(.13,-.14,.014)],.016,0xe2a63f,M.wood)
 })
}
const curved3=(m,a,b)=>{let last=a;for(let i=1;i<=5;i++){const t=i/5,p=mix(a,b,t);p.y-=.12*sin(PI*t);m.rod(last,p,.016,.016,iron,5,M.metal);last=p}}
export const JETTY=.52
export function jettied(m,type,detail){
 const {w,d,H,R,U,colour,roof:tile}=rooms[type],r=rng(type==='quay'?512:127),J=JETTY,E=H+U,D=d+J,quay=type==='quay'
 const upper=quay?0x6f8d98:tint(colour,1.08),panel=quay?0xe6dec9:colour,step=detail?.37:.74
 // Four walls and the underside of the jetty: the storey is hollow.
 for(const s of [-1,1]){m.box(v(s*(w-.025),H+U/2,0),.05,U,D*2,upper,M.rock);m.box(v(0,H+U/2,s*(D-.025)),w*2,U,.05,upper,M.rock);m.box(v(0,H+.02,s*(D+d)/2),w*2,.04,D-d,upper,M.rock)}
 for(const sign of [1,-1])m.local(at(v(),sign===1?0:PI),()=>{
  const door=sign===1,win=(w+.86)/2,ww=min(1.5,w-1.55)
  m.tri(v(-w,E,D),v(w,E,D),v(0,E+R,D),tint(panel,1.05),M.rock)
  // Ground floor: stone footing, brick panels, wide lights, short studs over.
  box(m,-w-.1,w+.1,-.45,.34,d+.02,door?.14:.17,0x6d666b,M.rock)
  for(const s of [-1,1]){
   box(m,s*w-.15,s*w+.15,.3,H,d+.04,.18,oak)
   const a=s*.9,b=s*(w-.14),x0=min(a,b),x1=max(a,b),c=(x0+x1)/2
   if(detail)stones(m,(s*.95+s*w)/2,-.04,d+.17,w-.95,r,2,.2)
   box(m,x0,x1,.36,.5,d+.06,.12,worn);box(m,x0,x1,.99,1.1,d+.06,.12,worn);box(m,x0,x1,2.44,2.57,d+.06,.12,worn)
   if(detail)herringbone(m,x0,x1,.5,.99,d+.095,r)
   else box(m,x0,x1,.5,.99,d+.08,.02,brick[0],M.rock)
   casement(m,c,1.77,d+.085,ww,1.2,r,detail,{lights:3,transom:.26})
   studs(m,x0,x1,1.1,2.44,d+.085,(x1-x0)/2,[[c-ww/2-.1,c+ww/2+.1,1.1,2.44]])
   studs(m,x0,x1,2.57,H-.1,d+.085,detail?.42:.8)
   if(detail)curved(m,v(s*(w-.1),2.62,d+.15),v(s*(w-.95),H-.16,d+.15),s*.1,.13,.09,worn)
  }
  if(door)doorway(m,d,r,oak,detail)
  else{box(m,-.9,.9,.4,2.5,d+.06,.06,worn);for(let i=0;i<5;i++)box(m,-.62+i*.25,-.39+i*.25,.42,2.2,d+.12,.04,tint(0x5e4432,.85+.1*(i%3)));box(m,-.95,.95,2.3,2.5,d+.08,.16,oak)}
  // The jetty: floor joists run through the wall and carry the storey above.
  const n=detail?Math.round(w*2/.44):6
  for(let i=0;i<=n;i++){const x=lerp(-w+.07,w-.07,i/n);box(m,x-.065,x+.065,H-.2,H-.01,d-.05,J+.12,i%2?worn:oak)}
  for(const x of [-w+.06,-.86,.86,w-.06]){
   let last=v(x,H-1.02,d+.13)
   for(let i=1;i<=4;i++){const a=half*i/4,p=v(x,H-1.02+.84*sin(a),d+.13+(J-.12)*(1-cos(a)));m.beam(last,p,.15,.15,worn,M.wood);last=p}
   if(detail)box(m,x-.1,x+.1,H-1.2,H-1,d+.09,.14,oak)
  }
  bressummer(m,w+.12,H+.12,D,detail)
  // Upper storey.
  const side=w*.66
  for(const s of [-1,1])box(m,s*(w-.03)-.12,s*(w-.03)+.12,H+.2,E,D,.13,oak)
  const open=[-1,1].map(s=>[s*side-.6,s*side+.6,H+.62,H+1.86]);open.push([-1,1,H+.2,E-.28])
  if(quay)for(let j=0;j<(detail?11:5);j++){const k=(U-.36)/(detail?11:5),y=H+.25+j*k;box(m,-w+.1,w-.1,y,y+k*.96,D+.01+.012*(j%2),.045,tint(0x7f9ba4,.84+.3*r()))}
  else{studs(m,-w+.12,w-.12,H+.25,E-.12,D+.01,step,open)
   if(detail)for(const s of [-1,1])curved(m,v(s*(w-.1),H+.3,D+.08),v(s*(w-.86),E-.16,D+.08),s*-.12,.14,.05,worn)}
  for(const s of [-1,1])casement(m,s*side,H+1.24,D+.03,.98,1.06,r,detail,{lights:2,transom:.2,shutters:quay&&detail?0xb4533c:0})
  if(door)oriel(m,H+.62,D+.02,r,detail,tile);else casement(m,0,H+1.24,D+.03,1,1.06,r,detail)
  box(m,-w-.12,w+.12,E-.14,E+.09,D,.2,oak)
  // Gable: collar, curved struts and studs that follow the slope.
  const top=x=>E+R*(1-abs(x)/w)-.2,ch=E+R*.47,cw=w*.53
  box(m,-cw,cw,ch-.09,ch+.09,D+.01,.13,oak)
  studs(m,-w+.35,w-.35,E+.09,ch,D+.01,step*1.15,[[-.52,.52,E+.09,ch]],top)
  box(m,-.07,.07,ch,E+R-.25,D+.01,.12,oak)
  for(const s of [-1,1]){m.beam(v(s*w,E+.02,D+.07),v(0,E+R-.02,D+.07),.17,.13,oak,M.wood);curved(m,v(s*cw*.86,ch+.08,D+.08),v(s*.06,E+R*.84,D+.08),s*.13,.12,.08,worn,detail?5:3)}
  casement(m,0,E+R*.24,D+.03,.72,R*.27,r,detail,{lights:2})
  if(!detail)return
  if(door){
   lamp(m,-1.18,1.98,d+.6);lamp(m,1.18,1.98,d+.6);hangingSign(m,w-.35,H+.02,D+.08,quay?0x2f5f78:0x7d2a26)
   for(const s of [-1,1])for(let i=0;i<4;i++)bouquet(m,v(s*(w-.15-.38*i),.02,d+.44+.2*r()),.66+.6*r(),r,i%2===0)
   for(let i=0;i<5;i++)sprig(m,w-.05-.07*i,H-.25,d+.2,H*(.4+.5*r()),1,r)
   m.box(v(-2.35,.42,d+.62),1.7,.07,.36,pale,M.wood);for(const s of [-1,1])m.box(v(-2.35+s*.68,.2,d+.62),.09,.42,.3,oak,M.wood)
  }
 })
 for(const s of [-1,1])m.local(at(v(),s*half),()=>{
  box(m,-d,d,-.45,.42,w+.02,.12,0x6d666b,M.rock)
  if(detail)stones(m,0,-.04,w+.13,d*2,r,2,.22)
  for(const [y0,y1] of [[.44,.58],[1.02,1.13],[2.44,2.57],[H-.13,H+.13]])box(m,-d,d,y0,y1,w+.02,.12,y0>3?oak:worn)
  const open=[-1,1].map(f=>[f*d*.5-.56,f*d*.5+.56,1.13,2.44])
  studs(m,-d+.06,d-.06,1.13,2.44,w+.04,detail?.44:.9,open);studs(m,-d+.06,d-.06,2.57,H-.13,w+.04,detail?.44:.9)
  if(detail)courses(m,-d,d,.58,1.02,w+.085,r)
  else box(m,-d,d,.58,1.02,w+.03,.05,brick[0],M.rock)
  for(const f of [-1,1])casement(m,f*d*.5,1.78,w+.05,.94,1.1,r,detail,{lights:2,transom:.22})
  if(quay)for(let j=0;j<(detail?11:5);j++){const k=(U-.36)/(detail?11:5),y=H+.25+j*k;box(m,-D,D,y,y+k*.96,w+.01+.012*(j%2),.045,tint(0x7f9ba4,.84+.3*r()))}
  else studs(m,-D+.06,D-.06,H+.13,E-.1,w+.01,step*1.1,[[-.62,.62,H+.6,H+1.85]])
  casement(m,0,H+1.22,w+.05,1.04,1.06,r,detail,{lights:2,transom:.2})
  box(m,-D,D,E-.13,E+.05,w+.01,.14,oak)
  for(const f of [-1,1])box(m,f*(D-.1)-.1,f*(D-.1)+.1,H+.1,E,w,.11,oak)
 })
 roof(m,w+.42,D+.44,E,R,tile,detail)
 stack(m,d,E,R,detail)
}
// Long straw in overlapping coats, a cut ridge, and eaves that lift over windows.
export function thatch(m,w,d,H,R,detail,seed=5){
 const r=rng(seed),straw=0xa58a4e,old=0x7d6c46,n=detail?22:8,rows=detail?6:3,T=.34
 const wave=z=>.34*Math.exp(-((abs(z)-d*.42)**2)*7)
 const y=(t,z)=>H+R+.3-t*(R+.52)-.14*sin(PI*t)-.07*cos(z/d*half)+wave(z)*t**5
 const p=(s,t,z,o=0)=>v(s*(w*t+o*.55),y(t,z)+o,z)
 for(const s of [-1,1]){
  const N=v(s*R,w,0).normalize()
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
   const a=-d+2*d*i/n,b=a+2*d/n,t0=j/rows,t1=(j+1)/rows,lift=.075,c=tint(j>rows-3?straw:old,.82+.34*r())
   const e=detail?.05*(r()-.5):0,lo=t1+(j<rows-1?.035:0)
   m.face(p(s,t0,a,.0),p(s,t0,b,.0),p(s,lo+e,b,lift),p(s,lo-e,a,lift),c,M.wood,N)
   if(j<rows-1)m.face(p(s,lo-e,a,lift),p(s,lo+e,b,lift),p(s,lo+e,b,0),p(s,lo-e,a,0),tint(old,.5),M.wood,v(s,-.2,0))
   // Loose ends give each coat a soft edge.
   if(detail&&i%2===0)for(let k=0;k<2;k++){const z=lerp(a,b,r()),q=p(s,lo,z,lift);m.tri(add(q,v(0,.02,-.05)),add(q,v(0,.02,.05)),add(q,v(s*.05,-.11,.04*(r()-.5))),tint(straw,.8+.4*r()),M.wood,N)}
  }
  // The thick cut edge at the eaves and up both gables.
  for(let i=0;i<n;i++){const a=-d+2*d*i/n,b=a+2*d/n,q=z=>p(s,1,z,.075),l=z=>add(p(s,1,z),v(-s*.12,-T*.8,0));m.face(q(a),q(b),l(b),l(a),tint(straw,.7+.2*r()),M.wood,v(s,-.3,0));m.face(l(a),l(b),v(s*(w-.6),H+.1,b),v(s*(w-.6),H+.1,a),dark,M.wood,v(0,-1,0))}
  for(const f of [-1,1])for(let j=0;j<8;j++){
   const a=j/8,b=(j+1)/8,z=f*d,o=.075,q=t=>add(p(s,t,z),v(0,-T,-f*.04))
   m.face(p(s,a,z,o),p(s,b,z,o),q(b),q(a),tint(straw,.72+.2*r()),M.wood,v(0,0,f))
   m.face(q(a),q(b),add(q(b),v(0,0,-f*.5)),add(q(a),v(0,0,-f*.5)),dark,M.wood,v(0,-1,0))
  }
  // Ridge roll with a scalloped skirt pinned by hazel.
  const k=detail?16:4
  for(let i=0;i<k;i++){
   const a=-d-.03+2*(d+.03)*i/k,b=a+2*(d+.03)/k,c=(a+b)/2,col=tint(straw,1.02+.16*r())
   m.face(p(s,-.02,a,.13),p(s,-.02,b,.13),p(s,.15,b,.13),p(s,.15,a,.13),col,M.wood,N)
   m.tri(p(s,.15,a,.13),p(s,.15,b,.13),p(s,.235,c,.12),col,M.wood,N)
   if(detail){m.rod(p(s,.03,a,.15),p(s,.14,b,.15),.011,.011,worn,3,M.wood);m.rod(p(s,.14,a,.15),p(s,.03,b,.15),.011,.011,worn,3,M.wood)}
  }
 }
}
export function cruck(m,type,detail){
 const {w,d,H,R,colour}=rooms[type],r=rng(77),teal=0x3f6f68
 for(const sign of [1,-1])m.local(at(v(),sign===1?0:PI),()=>{
  const door=sign===1,win=(w+.84)/2
  m.tri(v(-w,H,d),v(w,H,d),v(0,H+R,d),tint(colour,1.04),M.rock)
  box(m,-w-.12,w+.12,-.45,.3,d+.02,.12,0x746c6c,M.rock)
  if(detail)for(const s of [-1,1])stones(m,s*(w+.9)/2,-.04,d+.14,w-.86,r,3,.17)
  // Two halves of one bent oak, rising from the footing to the ridge.
  for(const s of [-1,1]){
   const pts=[[w-.02,.3],[w+.02,1.3],[w-.02,2.3],[w*.83,H+.15],[w*.5,H+R*.47],[.05,H+R*.93]].map(([x,y])=>v(s*x,y,d+.14))
   for(let i=0;i<5;i++)m.beam(pts[i],add(pts[i+1],scale(sub(pts[i+1],pts[i]),.05)),.27-.02*i,.13,tint(oak,.95+.1*(i%2)),M.wood)
   casement(m,s*win,1.52,d+.07,.92,.92,r,detail,{lights:2,shutters:detail&&door?teal:0})
   if(detail&&door)flowerBox(m,s*win,.78,d+.34,1.05,r)
   curved(m,v(s*(w-.3),H-.75,d+.12),v(s*(w-1.05),H-.08,d+.12),s*.08,.12,.07,worn,detail?5:2)
  }
  box(m,-w-.04,w+.04,H-.1,H+.12,d+.03,.16,oak);box(m,-w*.52,w*.52,H+R*.42,H+R*.42+.15,d+.03,.13,oak)
  studs(m,-w*.6,w*.6,H+.12,H+R*.42,d+.03,w*.4,[[-.48,.48,H+.12,H+R*.42]],x=>H+R*(1-abs(x)/w)-.2)
  casement(m,0,H+R*.24,d+.06,.68,.6,r,detail,{lights:2})
  if(!door)return
  doorway(m,d,r,oak,detail)
  // A small thatched hood on bent brackets.
  for(const s of [-1,1]){let last=v(s*.88,1.75,d+.2);for(let i=1;i<=4;i++){const a=half*i/4,p=v(s*.88,1.75+.8*sin(a),d+.2+.66*(1-cos(a)));m.beam(last,p,.11,.11,worn,M.wood);last=p}
   m.box(v(s*.88,2.6,d+.5),.12,.12,.9,oak,M.wood)
   const n=detail?7:2;for(let j=0;j<n;j++)for(let q=0;q<2;q++){const z0=d+.05+q*.5,z1=z0+.55,t=j/n,u=(j+1)/n,P=(t,z,o)=>v(s*1.28*t,3.3-.7*t+o,z);m.face(P(t,z0,.03),P(u,z0,.08),P(u,z1,.05),P(t,z1,.0),tint(0xa58a4e,.8+.35*r()),M.wood,v(s*.5,1,0))}
   m.face(v(0,3.3,d+1.1),v(s*1.28,2.6,d+1.1),v(s*1.2,2.42,d+1.08),v(0,3.02,d+1.08),0x8d7643,M.wood,Z);m.face(v(s*1.28,2.62,d+.05),v(s*1.28,2.6,d+1.1),v(s*1.2,2.42,d+1.08),v(s*1.2,2.42,d+.05),0x7d6c46,M.wood,v(s,0,0))}
  if(!detail)return
  lamp(m,-1.12,1.5,d+.6)
  for(const s of [-1,1]){
   for(let i=0;i<4;i++)sprig(m,s*(w-.02-.08*i),H-.1,d+.26+.06*r(),H*(.4+.5*r()),s,r)
   // Physic garden behind woven hazel.
   for(let i=0;i<7;i++){const x=s*(1.35+i*.24);m.rod(v(x,-.1,d+1.02),v(x,.42,d+1.02),.02,.016,worn,4,M.wood)
    if(i<6)for(let j=0;j<4;j++)m.rod(v(x,.08+j*.085,d+1.02+(i+j&1?.025:-.025)),v(x+s*.24,.08+j*.085,d+1.02+(i+j&1?-.025:.025)),.014,.014,tint(pale,.8+.3*r()),3,M.wood)
    bouquet(m,v(x,.02,d+.72+.16*r()),.7+.55*r(),r,i%3!==1)}
  }
 })
 for(const s of [-1,1])m.local(at(v(),s*half),()=>{
  box(m,-d,d,-.45,.3,w+.02,.11,0x746c6c,M.rock);if(detail)stones(m,0,-.04,w+.12,d*2,r,3,.17)
  box(m,-d,d,H-.16,H+.04,w+.01,.13,oak)
  studs(m,-d+.1,d-.1,.3,H-.1,w+.02,d-.1)
  for(const f of [-1,1]){casement(m,f*d*.5,1.52,w+.05,.86,.92,r,detail,{lights:2,shutters:detail?teal:0});curved(m,v(f*(d-.15),H-1,w+.08),v(f*(d-.85),H-.14,w+.08),f*.08,.12,.06,worn,detail?5:2)}
 })
 thatch(m,w+.5,d+.5,H,R,detail);stack(m,d,H,R+.1,detail)
}
export function gothic(m,type,detail){
 const {w,d,H,R,colour,roof:slate}=rooms[type],r=rng(91),ash=[0x8f8894,0x7e7887,0x9d949c,0x86808f,0xa79c9c],trim=lime,blue=0x9fdcff
 const buttress=(x,z,a,h)=>m.local(at(v(x,0,z),a),()=>{
  let y=-.45;for(const [t,q,o] of [[h*.36,.52,.62],[h*.72,.46,.44],[h,.4,.27]]){box(m,-q/2,q/2,y,t,0,o,ash[0],M.rock);if(detail)courses(m,-q/2,q/2,y+.45,t,o+.004,r,.34,.24,ash);m.face(v(-q/2-.03,t-.02,o+.05),v(q/2+.03,t-.02,o+.05),v(q/2+.03,t+.26,.02),v(-q/2-.03,t+.26,.02),trim,M.rock,v(0,1,1));y=t}
 })
 const wall=(l,y0,y1,z,skip)=>{if(detail)courses(m,-l,l,y0,y1,z,r,.52,.27,ash,skip)}
 for(const sign of [1,-1])m.local(at(v(),sign===1?0:PI),()=>{
  const door=sign===1,win=(w+.8)/2
  m.tri(v(-w,H,d),v(w,H,d),v(0,H+R,d),colour,M.rock)
  wall(w,.1,H,d+.095,(x,y)=>door&&abs(x)<.86&&y<2.5)
  if(detail)courses(m,-w,w,H,H+R-.4,d+.01,r,.52,.27,ash,(x,y)=>abs(x)>w*(1-(y+.1-H)/R)-.18)
  box(m,-w-.1,w+.1,H-.08,H+.1,d+.02,.16,trim,M.rock);box(m,-w-.1,w+.1,-.45,.2,d+.02,.17,ash[1],M.rock)
  for(const s of [-1,1]){
   casement(m,s*win,1.75,d+.1,.92,1.7,r,detail,{lights:2,frame:trim,point:.42})
   curved(m,v(s*win-.56,2.55,d+.2),v(s*win,3.3,d+.2),.1,.11,.16,trim,detail?5:3);curved(m,v(s*win+.56,2.55,d+.2),v(s*win,3.3,d+.2),-.1,.11,.16,trim,detail?5:3)
   // Raked coping with a crocketed edge.
   m.beam(v(s*(w+.16),H-.02,d+.16),v(0,H+R+.24,d+.16),.24,.36,trim,M.wood)
   if(detail)for(let i=1;i<7;i++)m.oval(v(s*w*(1-i/7.2),H+(R+.2)*i/7.2+.17,d+.16),.075,.095,.075,trim,6,4,M.rock)
   buttress(s*(w-.05),d+.05,0,H*.9)
   m.local(at(v(s*(w-.05),H*.9,d+.2)),()=>m.loft([[0,.24],[.5,.2],[.56,.27],[.66,.19],[1.65,.02]],trim,4,M.rock,true,PI/4))
  }
  // The great window over the door.
  casement(m,0,H+R*.25,d+.05,1.5,1.05,r,detail,{lights:3,frame:trim,point:.42})
  for(const s of [-1,1])curved(m,v(s*.86,H+R*.25+.45,d+.17),v(0,H+R*.25+1.36,d+.17),s*-.16,.13,.18,trim,detail?6:3)
  m.rod(v(0,H+R*.25+1.72,d+.02),v(0,H+R*.25+1.72,d+.1),.2,.2,trim,10,M.rock);m.rod(v(0,H+R*.25+1.72,d+.08),v(0,H+R*.25+1.72,d+.11),.13,.13,blue,8,M.glow)
  m.local(at(v(0,H+R+.2,d+.16)),()=>m.loft([[0,.13],[.2,.1],[.28,.17],[.4,.1],[.72,.02]],trim,6,M.rock))
  if(!door)return
  // Three orders of shafts under a pointed hood.
  for(let k=0;k<(detail?3:1);k++)for(const s of [-1,1]){
   const x=.76+k*.13,z=d+.1+.12*(2-k)*.0+.11*k
   m.rod(v(s*x,.05,z),v(s*x,1.98,z),.055,.055,k%2?ash[1]:trim,7,M.rock);m.loft([[1.94,.06,.06,s*x,z],[2.1,.1,.1,s*x,z]],trim,6,M.rock)
   curved(m,v(s*x,2.06,z),v(0,2.86+k*.15,z),s*-.17,.13,.14,k%2?ash[1]:trim,detail?6:3)
  }
  m.tri(v(-.72,2.28,d+.11),v(.72,2.28,d+.11),v(0,2.86,d+.11),0x5b566c,M.rock,Z)
  for(let i=0;i<4;i++){const a=i*PI/2,o=v(0,2.5,d+.125);m.tri(add(o,v(.05*cos(a),.05*sin(a),0)),add(o,v(-.05*cos(a),-.05*sin(a),0)),add(o,v(-.2*sin(a),.2*cos(a),0)),blue,M.glow,Z)}
  chamfer(m,v(0,-.02,d+.5),2.4,.15,.95,.05,trim,M.rock);chamfer(m,v(0,-.09,d+1),2.9,.12,.55,.05,ash[0],M.rock)
  if(detail){for(const s of [-1,1]){lamp(m,s*1.32,1.7,d+.5,blue);for(let i=0;i<4;i++)bouquet(m,v(s*(1.7+i*.36),.02,d+.75+.3*r()),.6+.5*r(),r,true)}for(let i=0;i<5;i++)sprig(m,-w+.3+.09*i,H-.2,d+.3,H*(.35+.5*r()),-1,r)}
 })
 for(const s of [-1,1])m.local(at(v(),s*half),()=>{
  wall(d,.1,H,w+.08);box(m,-d,d,-.45,.2,w+.02,.14,ash[1],M.rock);box(m,-d,d,H-.12,H+.08,w+.02,.14,trim,M.rock)
  for(const x of [-d+.2,0,d-.2])buttress(x,w+.05,0,H*.84)
  for(const f of [-1,1])casement(m,f*d*.5,1.8,w+.09,.72,1.6,r,detail,{lights:1,frame:trim,point:.42})
 })
 roof(m,w+.3,d+.02,H,R,slate,detail)
 // A slender bell turret astride the ridge.
 m.local(at(v(0,H+R-.1,0)),()=>{m.loft([[-.2,.5],[.5,.42],[.56,.5]],slate,8,M.metal);for(let i=0;i<8;i++){const a=(i+.5)*TAU/8;m.rod(v(.38*sin(a),.5,.38*cos(a)),v(.36*sin(a),1.4,.36*cos(a)),.04,.04,trim,4,M.wood)}
  m.rod(v(0,1.02,0),v(0,1.62,0),.03,.03,iron,4,M.metal)
  m.loft([[.62,.05],[.7,.2],[.95,.14],[1.08,.03]].map(([y,q])=>[y,q]),brass,8,M.metal);m.loft([[1.38,.54],[1.5,.44],[3.5,.03]],slate,8,M.metal);m.rod(v(0,3.4,0),v(0,4.1,0),.025,.012,brass,5,M.metal)})
}
