import {Mesh,MAT as M,ring} from './mesh'
import {v,at,add,lerp,smooth,sin,cos,PI,TAU,tint,clamp} from './core'
// The traveller's sword, in three qualities. A long blade for one hand and a half: six-sided, with a
// hollow down its middle in which signs are inlaid, two small lugs above a blunt stretch, a guard that
// reaches for the blade, a grip bound with leather and wire, and a cut pommel that weighs against it all.
//   the fist closes at y=.03; the blade begins at .15 and ends at 1.19; edges along x, flats along z
export const FIST=.03
const looks=[
 {steel:0x9fb0bc,edge:0xeaf2f6,hollow:0x4a5862,sign:0xb98b4a,metal:0x6d7780,light:0xb9c4cb,trim:0xb8894a,leather:0x3a2018,wire:0xa88652,gem:0x1d6a70},
 {steel:0xb4c3d0,edge:0xf6fbff,hollow:0x4d6076,sign:0xe6d9ae,metal:0x8a949e,light:0xe2e8ec,trim:0xd9c99a,leather:0x20293a,wire:0xd4cba8,gem:0x2a5fb0},
 {steel:0x6d7f9c,edge:0xe6f0ff,hollow:0x222c40,sign:0xffcf6a,metal:0xb98a35,light:0xf0cc78,trim:0xffdf95,leather:0x2a1220,wire:0xf0cc78,gem:0xb0203a}]
// Half the width of the blade at height y.
const half=y=>{const u=(y-.15)/1.04;return u<.075?lerp(.0215,.0225,u/.075):u<.1?lerp(.0225,.037,smooth(.075,.1,u)):u<.86?lerp(.037,.0245,(u-.1)/.76):.0245*(1-((u-.86)/.14)**1.75)}
const thick=y=>{const u=(y-.15)/1.04;return lerp(.0088,.0042,u)*(u>.9?1-.75*(u-.9)/.1:1)}
const deep=y=>smooth(.155,.2,y)*(1-smooth(.7,.8,y))
export function swordOf(tier=0){
 const m=new Mesh(),q=looks[tier]||looks[0]
 // ---- the blade: strips from edge to edge, each with its own light
 const rows=[.15,.18,.215,.228,.24,.254,.3,.4,.5,.6,.7,.76,.8,.9,1.0,1.044,1.08,1.11,1.14,1.165,1.182,1.19]
 const line=y=>{const w=half(y),t=thick(y),d=deep(y);return [[w,0],[w*.66,t*.86],[w*.33,t],[w*.24,t*(1-.62*d)],[-w*.24,t*(1-.62*d)],[-w*.33,t],[-w*.66,t*.86],[-w,0]]}
 const paint=[q.edge,q.steel,tint(q.steel,.8),q.hollow,tint(q.steel,1.12),tint(q.steel,.92),q.edge],lean=[.9,.34,-.62,0,.62,-.34,-.9]
 for(const f of [1,-1])for(let i=0;i<rows.length-1;i++){const a=line(rows[i]),b=line(rows[i+1]),d=deep((rows[i]+rows[i+1])/2)
  for(let k=0;k<7;k++){const P=(r,y,j)=>v(r[j][0],y,r[j][1]*f),flat=k===2||k===4,n=v(flat?lean[k]*d:lean[k],i>rows.length-7?.25:0,f*(flat?1:k===0||k===6?.62:1)).normalize(),c=k===3?(d>.5?q.hollow:tint(q.steel,1.04)):paint[k]
   const A=P(a,rows[i],k),B=P(b,rows[i+1],k),C=P(b,rows[i+1],k+1),D=P(a,rows[i],k+1);if(f>0)m.face(A,B,C,D,c,M.metal,n);else m.face(D,C,B,A,c,M.metal,n)}}
 // The lugs above the blunt stretch.
 for(const s of [-1,1])m.loft([[-.017,.003,.0035],[-.004,.012,.006],[.012,.0165,.0045],[.02,.004,.002]].map(([y,rx,rz],i)=>[y+.236,rx,rz,s*(.03+.006*i),0]),q.steel,6,M.metal)
 // Signs in the hollow: short strokes, no two alike.
 const signs=[[[0,0,0,1]],[[0,0,0,1],[0,1,.9,.6]],[[0,0,0,1],[0,.5,.9,.9],[0,.5,.9,.1]],[[-.8,0,.8,1],[.8,0,-.8,1]],[[0,0,0,1],[-.8,.35,.8,.65]],[[-.7,0,-.7,1],[.7,0,.7,1],[-.7,.75,.7,.35]],[[-.8,.5,0,1],[0,1,.8,.5],[.8,.5,0,0],[0,0,-.8,.5]]]
 for(const f of [1,-1])for(let i=0;i<9;i++){const y=.285+i*.046,w=.0062,z=f*(thick(y)*.38+.0006);for(const [x0,y0,x1,y1] of signs[(i*5+(f>0?0:3)+tier)%7])m.beam(v(x0*w,y+y0*.027,z),v(x1*w,y+y1*.027,z),.0019,.0011,q.sign,tier===2?M.glow:M.metal)}
 // ---- the guard
 for(const s of [-1,1]){
  const p=[[.012,.131],[.04,.127],[.07,.127],[.1,.134],[.124,.147],[.14,.166]],r=[.0135,.0112,.0098,.009,.0088,.0078]
  m.line(p.map(([x,y])=>v(s*x,y,0)),r,q.metal,M.metal,10);for(const k of [1,3])m.oval(v(s*p[k][0],p[k][1],0),.0065,r[k]*1.32,r[k]*1.32,q.trim,10,6,M.metal)
  m.oval(v(s*.143,.172,0),.0125,.0135,.0115,q.light,8,6,M.metal);m.oval(v(s*.1445,.187,0),.0048,.008,.0048,q.trim,7,5,M.metal)
 }
 m.loft([[.104,.017,.0135],[.112,.027,.02],[.13,.0325,.0225],[.147,.029,.0195],[.158,.0215,.0135]],q.metal,8,M.metal,true,PI/8)
 // Two tongues lie on the blade; in the middle a stone, held by a ring.
 for(const f of [1,-1]){m.tri(v(-.017,.15,f*.0135),v(.017,.15,f*.0135),v(0,.206,f*.0095),q.light,M.metal,v(0,.2,f).normalize());m.local(at(v(0,.131,f*.0215),0,f*PI/2),()=>{ring(m,v(),.0125,.0125,-.002,.0035,q.trim,14,M.metal)});m.oval(v(0,.131,f*.0222),.0098,.0098,.0052,q.gem,12,6,M.ghost)}
 // ---- the grip: swells in the middle, leather wound aslant, a wire in every furrow
 const R=y=>lerp(.0142,.0182,sin(clamp((y+.112)/.216)*PI));m.loft(Array.from({length:12},(_,i)=>{const y=-.112+i*.216/11;return [y,R(y)*1.08,R(y)*.9]}),q.leather,12,M.wood)
 for(const [turn,col,r] of [[0,tint(q.leather,1.7),.0028],[PI,q.wire,.0014],[PI*.86,tint(q.wire,.6),.0011]]){let l=null;for(let i=0;i<=78;i++){const y=-.108+i*.208/78,a=turn+i*.62,k=v(sin(a)*R(y)*1.08,y,cos(a)*R(y)*.9);if(l)m.rod(l,k,r,r,col,4,r>.002?M.wood:M.metal,false);l=k}}
 for(const [y,h,k] of [[.094,.012,1.32],[-.004,.009,1.2],[-.117,.012,1.36]]){const g=R(clamp(y,-.112,.104));m.loft([[y,g*k*.9,g*k*.8],[y+h*.5,g*k*1.05,g*k*.93],[y+h,g*k*.9,g*k*.8]],q.trim,12,M.metal)}
 // ---- the pommel: eight cut faces, a stone on either side, a button where the tang is riveted
 m.loft([[-.186,.0105,.0095],[-.18,.0205,.0175],[-.162,.0315,.0235],[-.146,.0315,.0235],[-.128,.0195,.017],[-.114,.0135,.0125]],q.metal,8,M.metal,true,PI/8);m.loft([[-.158,.0327,.0246],[-.15,.0327,.0246]],q.trim,8,M.metal,false,PI/8);m.oval(v(0,-.189,0),.0085,.0065,.0085,q.trim,9,5,M.metal)
 for(const f of [1,-1])m.oval(v(0,-.154,f*.0235),.0075,.0075,.004,q.gem,10,5,M.ghost)
 return m.pack()
}
// The scabbard that belongs to it: mouth at the origin, point along +y.
export function scabbardOf(){
 const m=new Mesh(),hide=0x2c1a16,seam=0x6a4530,metal=0x7b858d,trim=0xb8894a
 m.loft([[-.004,.043,.0205],[.06,.0435,.021],[.5,.0375,.018],[.86,.0315,.0155],[1.0,.026,.013],[1.075,.013,.008]],hide,14,M.wood)
 for(const [y,h,a,b] of [[-.014,.062,.0465,.0235],[.2,.018,.0445,.0225],[.46,.012,.04,.02]]){m.loft([[y,a,b],[y+h*.5,a*1.03,b*1.05],[y+h,a*.98,b]],metal,14,M.metal);for(const e of [y-.002,y+h-.004])m.loft([[e,a*1.05,b*1.1],[e+.006,a*1.05,b*1.1]],trim,14,M.metal)}
 // The seam down the back, a cord wound round the upper part, the chape at the end.
 for(let i=0;i<34;i++){const y=.09+i*.027;m.beam(v(-.004,y,-.0205+.004*y),v(.004,y+.009,-.0205+.004*y),.0022,.002,seam,M.wood)}
 let l=null;for(let i=0;i<=52;i++){const u=i/52,y=.235+u*.2,a=u*TAU*6.5,k=v(sin(a)*(.0435-.006*u),y,cos(a)*(.0215-.002*u));if(l)m.rod(l,k,.0027,.0027,seam,4,M.wood,false);l=k}
 m.loft([[.93,.0305,.0165],[.945,.0315,.0172],[1.03,.0235,.0132],[1.085,.0125,.0095],[1.1,.004,.004]],metal,12,M.metal);m.loft([[.93,.033,.0182],[.938,.033,.0182]],trim,12,M.metal);m.oval(v(0,1.103,0),.0085,.0105,.0085,trim,9,6,M.metal)
 for(const y of [.03,.21]){m.rod(v(.042,y,0),v(.066,y-.09,.03),.0065,.0065,seam,6,M.wood);m.oval(v(.045,y,0),.009,.009,.009,trim,8,5,M.metal)}
 return m.pack()
}
// ------------------------------------------------------------- the enchanted sword
// After the owner's picture: a long straight slab of a blade, dark teal glass on one side and white fire on
// the other, a line of burning signs between them; a black guard of flat bars that steps down to two
// points; a thin black grip with rings; a teal stone in a black cage for a pommel.
// fine: for the steel shader, where the colour holds what a place is (x across the blade 0..1, y the
// stuff: 0 blade, 1 black iron, 2 orange inlay, 3 stone, 4 grip) and 3. Otherwise plain colours.
export const STORMBLADE=3,STORMTIP=1.24
export function stormSword(fine){
 const m=new Mesh(),W=.043,T=.0095,kinds=[0x1d6f6a,0x15110f,0xd07a1c,0x3dffe0,0x1b1210],mats=[M.metal,M.metal,M.metal,M.glow,M.wood]
 const put=(p,n,x,k,light)=>m.vertex(p,n,fine?[x,k,3]:light??kinds[k],fine?6:light!=null?M.glow:mats[k])
 const quad=(a,b,c,d,n,k,X=[0,0,0,0],light)=>{const j=m.count;[a,b,c,d].forEach((p,i)=>put(p,n,X[i],k,light));m.i.push(j,j+1,j+2,j,j+2,j+3)}
 // ---- the blade: three flats on each side, the middle one sunk a little; straight to the shoulder, then the point
 const rows=[.15,.3,.45,.6,.75,.9,1.05,1.14,STORMTIP],half=y=>y>1.14?W*(1-(y-1.14)/(STORMTIP-1.14))+.0004:W,cols=[-1,-.16,.2,1],deep=[.0012,T,T*.92,.0012]
 for(const f of [1,-1])for(let i=0;i<rows.length-1;i++)for(let k=0;k<3;k++){
  const P=(y,c)=>v(cols[c]*half(y),y,f*deep[c]*(y>1.14?half(y)/W*.8+.2:1)),a=P(rows[i],k),b=P(rows[i+1],k),c=P(rows[i+1],k+1),d=P(rows[i],k+1),n=v([-.42,0,.38][k],0,f).normalize(),u=q=>(cols[q]+1)/2
  quad(a,b,c,d,n,0,[u(k),u(k),u(k+1),u(k+1)],[0x1d6f6a,0x4dffe6,0xf4fff6][k]===0x1d6f6a?undefined:[0,0x4dffe6,0xf4fff6][k])
 }
 // ---- flat bars: a shape given as corners, with thickness z
 const slab=(pts,z,k)=>{const A=pts.map(([x,y])=>v(x,y,z)),B=pts.map(([x,y])=>v(x,y,-z));for(let i=1;i<pts.length-1;i++){const tri=(a,b,c,n)=>{const j=m.count;for(const p of [a,b,c])put(p,n,0,k);m.i.push(j,j+1,j+2)};tri(A[0],A[i],A[i+1],v(0,0,1));tri(B[0],B[i+1],B[i],v(0,0,-1))}
  for(let i=0;i<pts.length;i++){const j=(i+1)%pts.length,d=sub(pts[j],pts[i]),n=v(d[1],-d[0],0).normalize();quad(A[i],A[j],B[j],B[i],n,k)}}
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]]
 slab([[-.05,.106],[.05,.106],[.05,.152],[-.05,.152]],.0165,1)
 for(const s of [-1,1]){const arm=l=>s>0?l:[...l].reverse(),q=([x,y])=>[x*s,y]
  slab(arm([[.05,.108],[.124,.14],[.124,.158],[.05,.15]].map(q)),.0125,1);slab(arm([[.124,.14],[.136,.147],[.132,.168],[.124,.168]].map(q)),.0115,1);slab(arm([[.132,.158],[.139,.156],[.186,.206],[.13,.172]].map(q)),.0085,1)}
 slab([[.016,.1075],[.036,.1075],[.036,.1505],[.016,.1505]],.0172,2)
 // ---- grip with its rings, and the caged stone
 const ring=(list,k,n=10)=>{for(let i=0;i<list.length-1;i++)for(let h=0;h<n;h++){const a=h*TAU/n,b=(h+1)*TAU/n,[y0,r0]=list[i],[y1,r1]=list[i+1],p=(y,r,t)=>v(sin(t)*r,y,cos(t)*r*.86),t=(a+b)/2,N=v(sin(t),(r0-r1)/Math.max(.004,y1-y0)*.7,cos(t)).normalize();quad(p(y0,r0,a),p(y0,r0,b),p(y1,r1,b),p(y1,r1,a),N,k)}}
 ring([[-.158,.0095],[-.148,.0112],[-.11,.0104],[-.1,.0152],[-.088,.0152],[-.078,.0112],[-.02,.0128],[-.008,.0168],[.006,.0168],[.016,.0128],[.07,.0118],[.09,.0165],[.107,.0178]],4)
 ring([[-.242,.002],[-.236,.0095],[-.222,.0165]],1);ring([[-.222,.0125],[-.198,.0155],[-.176,.0135]],3);ring([[-.178,.0185],[-.168,.0195],[-.156,.0125]],1)
 for(let i=0;i<4;i++){const a=i*TAU/4+TAU/8,o=v(sin(a)*.0172,-.224,cos(a)*.0155),e=v(sin(a)*.0188,-.172,cos(a)*.0168),n=v(sin(a),0,cos(a)),t=v(cos(a)*.0038,0,-sin(a)*.0038);quad(add(o,t),add(e,t),e.clone().sub(t),o.clone().sub(t),n,1)}
 return m.pack()
}
