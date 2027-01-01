import {v,at,add,sub,scale,UP,Z,PI,TAU,rng,min,max,sin,cos,tint,lerp,abs} from './core'
import {MAT as M,chamfer,ring} from './mesh'
import {rooms,bouquet} from './rooms'
import {half} from './layout'
const wood=0x6a3d26,dark=0x3f241a,walnut=0x76432a,oak=0x4a2b1f,board=0x996137
const copper=0xab7037,iron=0x413839,stone=0x897875,ash=0x5c5052,gold=0xe1a858
const moss=[0x2c5430,0x546a28,0x6c8136,0x395829,0x306249]

// Swept ridges and individual staggered shingles. The same cross-section is
// used for the long-distance roof, its tiles, and the timber bargeboards.
export function roof(m,w,d,H,h,c,detail,seed=23){
 const r=rng(seed),ridge=H+h+.192,mini=w<1.7
 let sag=min(h*.05,.12),lift=mini?.02:.045,dip=mini?.02:.1
 const profile=(t,z)=>ridge-t*(h+(mini?.187:.337))-sag*sin(PI*t)+lift*(z/d)**2-dip*cos(z/d*half)+.05*t**6
 const rows=detail?(mini?4:Math.ceil((w+h)*1.58)):4,steps=detail?Math.ceil(2*d/(mini?.229:.313)):4
 for(let s of [-1,1]){
  let slope=v(s*h,w,0).normalize()
  let edge=(t,z,y=0)=>v(s*w*t,profile(t,z)+y,z)
  for(let j=0;j<rows;j++){
    let start=j/rows,end=(j+1)/rows
    let base=tint(c,detail?.613:.867+r()*.225)
    for(let k=0;k<4;k++){
      let u=d*(k/2-1),l=u+d/2
      m.face(edge(start,u),edge(end,u),edge(end,l),edge(start,l),base,M.wood,slope)
    }
    if(!detail)continue
    let pitch=d*2/steps
    for(let k=j%2?-1:0;k<steps;k++){
      let gap=.004+((j+k)%3)*.001
      let u=max(-d,-d+(k+(j%2)*.5)*pitch)+gap,l=min(d,-d+(k+1+(j%2)*.5)*pitch)-gap
      let t=end+(.09+r()*.072)/rows,z=(u+l)*.5
      let y=.076+r()*.031,b=.015+r()*.014
      let col=tint(c,.772+r()*.422+.061*end),half=t-.091/rows
      let a=edge(start,u,b),b0=edge(start,l,b),p=edge(half,u+.003,y-.012),q=edge(half,l-.003,y-.012)
      let p1=edge(t,lerp(u,z,.344),y),q1=edge(t,lerp(l,z,.344),y)
      m.face(a,p,q,b0,col,M.wood,slope)
      m.face(p,p1,q1,q,tint(col,1.04),M.wood,slope)
      m.face(p1,add(p1,v(0,-.062,0)),add(q1,v(0,-.062,0)),q1,tint(col,.52),M.wood,v(s,0,0))
    }
  }
  for(let j=0;j<5;j++){
   let z=d*(j*.4-1),z2=z+d*.4
   m.beam(edge(1,z,-.023),edge(1,z2,-.023),mini?.105:.211,mini?.125:.232,dark,M.wood,UP)
  }
  for(let f of [-1,1]){
    let z=f*d,n=detail?9:4
    for(let j=0;j<n;j++){
     let a=j/n,b=(j+1.035)/n
     m.beam(edge(a,z,-.039),edge(b,z,-.039),mini?.114:.217,mini?.142:.243,dark,M.wood)
     if(detail)m.beam(edge(a,z+f*(mini?.074:.123),.03),edge(b,z+f*(mini?.074:.123),.03),mini?.041:.069,.022,board,M.wood)
    }
    if(!mini){
     m.beam(edge(.931,z,-.042),edge(1.066,z,.093),.135,.189,wood,M.wood)
     if(detail)m.rod(edge(1.043,z,.02),edge(1.046,z,.184),.088,.019,copper,6,M.metal)
    }
  }
 }
 for(let j=0;j<steps;j++){
  let a=d*(2*j/steps-1),b=a+2*d/steps
  m.rod(v(0,profile(0,a)+.028,a-.037),v(0,profile(0,b)+.028,b+.046),mini?.067:.127,mini?.084:.151,j%2?tint(c,1.24):tint(c,1.07),7,M.wood)
 }
 if(!mini&&detail)for(let f of [-1,1]){
  m.local(at(v(0,profile(0,d),d*f)),()=>{
   m.loft([[-.128,.034],[.12,.085],[.173,.111],[.234,.063],[.358,.039],[.577,.008]],copper,7,M.metal)
   m.oval(v(0,.281,0),.091,.113,.091,gold,7,4,M.metal)
  })
 }
}
export function stones(m,x,y,z,width,r,rows=3,h=.193){
 for(let j=0;j<rows;j++){
  let old=x-width*.5
  while(old<x+width*.5-.022){
    let len=min(x+width*.5-old,.287+.37*r())
    if(x+width*.5-old-len<.163)len=x+width*.5-old
    // Bevel the outer arrises but leave a dark mortar gap.
    let t=.021+r()*.017,k=.053+r()*.049,Y=y+j*h+.012,D=z+k
    let L=old+.008,R=old+len-.008,colour=tint(stone,.735+r()*.469)
    let vs=[v(L+t,Y,D),v(R-t,Y,D),v(R,Y+t,D),v(R,Y+h-t,D),v(R-t,Y+h-.011,D),v(L+t,Y+h-.011,D),v(L,Y+h-t,D),v(L,Y+t,D)]
    for(let i=0;i<8;i++){
     let a=vs[i],b=vs[(i+1)%8]
     m.tri(a,b,v((L+R)/2,Y+h*.5,D+.011),colour,M.rock,Z)
     if(i%2===0)m.face(a,add(a,v(0,0,-k)),add(b,v(0,0,-k)),b,tint(colour,.82),M.rock)
    }
    old+=len
  }
 }
}
export function sprig(m,x,y,z,height,side,r){
 let last=v(x,y,z)
 for(let i=1;i<=10;i++){
   let t=i*.1,p=v(x+t*.23*side+.082*sin(i*.828),y-height*t,z+.047*sin(t*4.06))
   m.rod(last,p,.017,.011,0x514620,4,M.wood,false)
   for(let s of [-1,1]){
    let dy=.027+r()*.19,u=s*(.054+r()*.135),c=moss[(r()*5)|0]
    let end=add(p,v(u,-dy,.043+r()*.091))
    let left=add(p,v(u*.29,-dy*.98,.081)),right=add(p,v(u*1.091,.029,.075))
    m.tri(p,left,end,c,M.leaves,Z);m.tri(p,end,right,tint(c,1.216),M.leaves,Z)
    if(r()>.864)m.oval(add(p,v(0,-.094,.115)),.031,.04,.031,0xd5543b,5,3,M.petal)
   }
   last=p
 }
}
export function flowerBox(m,x,y,z,w,r){
 chamfer(m,v(x,y,z),w,.209,.308,.066,board)
 m.box(v(x,y+.109,z),w-.065,.03,.246,0x322118,M.wood)
 for(let s of [-1,1]){
  m.box(v(x,y+.069*s,z+.156),w+.018,.042,.034,walnut,M.wood)
  m.box(v(x+w*.369*s,y,z+.168),.038,.213,.041,iron,M.metal)
  m.beam(v(x+w*.368*s,y-.327,z-.163),v(x+w*.368*s,y-.087,z+.128),.063,.073,oak,M.wood)
  sprig(m,x+s*w*.412,y+.152,z+.151,.356+r()*.404,s,r)
 }
 for(let j=-2;j<=2;j++)bouquet(m,v(x+j*w*.178,y+.113,z),.496+.256*r(),r)
}
export function mullions(m,x,y,z,w,h,pointed){
 // Fine diagonal leading over amber glass, clipped at the borders.
 for(let s of [-1,1]){
  for(let l=-w*.5-h*.35;l<w*.5+h*.35;l+=.211){
   let x0=max(-w*.493,l-h*.342),x1=min(w*.493,l+h*.342)
   if(x1-x0<.039)continue
   m.rod(v(x+x0,y+(x0-l)*s*1.406,z+.092),v(x+x1,y+(x1-l)*s*1.406,z+.092),.008,.008,0x58341e,4,M.wood,false)
  }
 }
 if(pointed)for(let s of [-1,1])m.beam(v(x,y+h*.29,z+.123),v(x+s*w*.329,y+h*.663,z+.123),.031,.029,oak,M.wood)
}
function porch(m,d,type,detail,r){
 const h=type==='hall'?2.89:(type==='tavern'||type==='quay')?2.55:2.411
 m.local(at(v(0,0,d+.151)),()=>{
   // An open arch built around the original collision-safe door span.
   for(let s of [-1,1]){
    m.local(at(v(.824*s,0,.137)),()=>{
     m.loft([[0,.175],[.392,.151],[.418,.124],[1.85,.107],[1.881,.144],[2.066,.168],[2.128,.097],[h,.122]],oak,8,M.wood)
     if(detail){
      for(let y of [.356,1.893,2.047])ring(m,v(),.159,.159,y,y+.041,copper,8)
      chamfer(m,v(0,.185,0),.372,.37,.341,.066,ash,M.rock)
     }
    })
    m.beam(v(s*.84,1.786,.083),v(s*.786,h-.068,.901),.124,.122,walnut,M.wood)
    m.beam(v(s*.795,h-.059,-.073),v(s*.788,h-.048,1.221),.143,.154,dark,M.wood)
   }
   for(let i=0;i<12;i++){
    let arc=a=>v(.706*cos(a),1.83+.46*sin(a),.115)
    m.beam(arc(i*PI/12),arc((i+1.04)*PI/12),.148,.258,i%2?walnut:wood,M.wood)
   }
   if(detail){
    chamfer(m,v(0,-.018,.416),2.077,.147,.839,.143,ash,M.rock)
    chamfer(m,v(0,-.054,.906),2.33,.125,.424,.14,stone,M.rock)
    m.box(v(0,h-.021,.956),1.995,.117,.119,walnut,M.wood)
    for(let s of [-1,1])m.beam(v(s*.938,h-.021,.964),v(0,h+.572,.964),.129,.144,oak,M.wood)
    for(let j=-3;j<=3;j++)m.box(v(.204*j,h+.198-.044*abs(j),.923),.156,.393-.088*abs(j),.049,walnut,M.wood)
    m.rod(v(0,h+.187,1.001),v(0,h+.187,1.069),.155,.133,copper,10,M.metal)
   }
   m.local(at(v(0,0,.517)),()=>roof(m,1.21,.705,h,.528,rooms[type].roof,detail,47))
 })
}
export function facade(m,type,door,detail,r){
 const {w,d,H,R}=rooms[type],hall=type==='hall',inn=(type==='tavern'||type==='quay')
 if(door)porch(m,d,type,detail,r)
 for(let s of [-1,1]){
  let x=s*(w+.76)*.5
  let span=(w-.82)
  m.box(v(x,H+.035,d+.21),span+.151,.124,.291,dark,M.wood)
  for(let j=0;j<3;j++){
    let f=.341+j*.202,k=R*(1-f)
    m.box(v(s*f*w,H+k*.5,d+.096),.097,k,.129,walnut,M.wood)
  }
  m.beam(v(s*w*.716,H+.036,d+.149),v(s*.012,H+R*.749,d+.141),.121,.139,wood,M.wood)
  if(!detail)continue
  stones(m,x,-.031,d+.186,span+.039,r)
  if(door)flowerBox(m,x,hall?.635:inn?.767:.751,d+.361,hall?.952:inn?1.372:1.061,r)
  m.box(v(x,.546,d+.245),span+.076,.064,.119,walnut,M.wood)
  for(let j=0;j<4;j++){
   let y=H-.413-j*.109
   m.box(v(s*(w+.037),y,d+.053),.357-j*.043,.111,.394-j*.039,tint(wood,1.034-.054*j),M.wood)
  }
  if(door){
   for(let i=0;i<4;i++)sprig(m,s*(w-.081-.063*i),H+.092,d+.282+r()*.092,H*(.357+r()*.637),s,r)
   for(let i=0;i<4;i++){
    let p=v(s*(w-.19-.392*i),.044,d+.43+r()*.307)
    bouquet(m,p,.713+r()*.856,r,i%2!==0)
   }
  }
  const v1=v(s*(w-.061),.44,d+.071),v2=v(s*(w-.088),H-.348,d+.112)
  m.rod(v1,v2,.137,.121,dark,8,M.wood)
  for(let j=0;j<3;j++)m.rod(v(s*(w-.088),.41+.155*j,d+.169),v(s*(w-.088),.41+.155*j,d+.255),.021,.024,copper,6,M.metal)
 }
 if(detail&&door){
  for(let i=0;i<4;i++)sprig(m,(i-1.5)*.284,H+.104,d+.348,.133+.208*r(),i%2?1:-1,r)
  if(inn||hall)flowerBox(m,0,H+.163,d+.342,1.211,r)
 }
}
export function flank(m,type,detail,r){
 if(!detail)return
 const {w,d,H,R,roof:cl}=rooms[type]
 stones(m,0,-.055,w+.172,d*2,r)
 for(let f of [-1,1]){
  m.beam(v(f*(d-.116),H-.986,w+.129),v(f*(d-.712),H-.062,w+.145),.124,.103,wood,M.wood)
  m.beam(v(f*(d-.073),H-.717,w+.108),v(f*(d-.073),H-.086,w+.469),.158,.17,oak,M.wood)
  for(let j=0;j<2;j++)sprig(m,f*(d-.075-j*.142),H-.037,w+.224,.826+r()*1.115,f,r)
 }
 // A projecting dormer makes the roofline legible from the road.
 const z=w*.69,y=H+R*.253
 m.box(v(0,y+.15,z-.433),1.286,.849,.876,walnut,M.wood)
 m.tri(v(-.652,y+.566,z),v(.652,y+.566,z),v(0,y+1.171,z),board,M.wood,Z)
 m.box(v(0,y+.22,z+.056),.787,.611,.091,dark,M.wood)
 for(let i=-1;i<=1;i++)m.box(v(i*.229,y+.227,z+.119),.187,.474,.061,0xffb447,M.glow)
 m.box(v(0,y+.261,z+.166),.721,.044,.086,wood,M.wood)
 m.local(at(v(0,0,z-.623)),()=>roof(m,.849,.93,y+.536,.555,cl,true,91))
}
export function stack(m,d,H,R,detail){
 const top=H+R+.38,z=-d+.514,r=rng(37),x=.12,brick=[0x97492f,0x853d2b,0xa8583c,0x79392e]
 m.box(v(x,H+R*.5+.06,z),.78,R+.55,.62,0x6e352a,M.rock)
 if(detail)for(let q=0;q<4;q++)m.local(at(v(x,0,z),q*half),()=>{
  const a=q%2?.31:.39,o=(q%2?.39:.31)+.006,n=Math.round((R*.62+.3)/.085)
  for(let j=0;j<n;j++){let u=-a-(j%2)*.1;while(u<a-.01){const l=.2+.05*r(),L=max(-a,u),K=min(a,u+l-.012),y=top-.03-(j+1)*.085;if(K-L>.03)m.face(v(L,y+.006,o),v(K,y+.006,o),v(K,y+.079,o),v(L,y+.079,o),tint(brick[(r()*4)|0],.8+.35*r()),M.rock,Z);u+=l}}
 })
 for(const [y,k] of [[-.05,.1],[.03,.2],[.11,.12]])m.box(v(x,top+y,z),.78+k,.085,.62+k,tint(0x97492f,.8+k),M.rock)
 for(const s of [-1,1])m.local(at(v(x+s*.2,top+.14,z)),()=>{
  m.loft([[0,.2],[.1,.2],[.14,.15],[.62,.15],[.68,.2],[.76,.21],[.8,.17]],0x8c4330,8,M.rock)
  m.rod(v(0,.8,0),v(0,.806,0),.12,.12,0x1c1413,8,M.rock)
 })
}
