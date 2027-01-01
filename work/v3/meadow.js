import {may,made,slice,sliced} from './spare'
import {burnt} from './flames'
import {wildflower,patchKind} from './flora'
import {snowAt,soil,wheatAt,nearWater,waterAt,onLane} from './places'
import {v,UP,X,Z,add,sub,scale,at,mix,mul,tint,blend,rng,hash,noise,clamp,TAU,PI,cos,sin,hypot,min,max,smooth,floor,dist,abs} from './core'
import {Mesh,MAT as M} from './mesh'
import {green,tuft,sward,lushTones,meadowTone} from './greens'
import {gladePath,underCanopy,trail,activity,villageBed,onEastRoad,bare,shore,portGround,trodden} from './layout'

const polar=(a,r,y)=>v(sin(a)*r,y,cos(a)*r)
const cache=new Map()
function shared(id,make){
 if(cache.has(id))return cache.get(id)
 const mesh=new Mesh()
 make(mesh);mesh.pack();cache.set(id,mesh)
 return mesh
}
// The crown consists of irregular lobes and individual leaves attached to
// forked branches. The lobes are porous at their edges in the canopy shader.
export function cluster(m,p,rad,high,color,n,r,fringe=0){
 // The other way (greens.js) draws as many lots, so every bough stays in its place.
 if(green.leaves){for(let i=1+20*n+5*fringe;i>0;i--)r();tuft(m,p,rad*1.06,high*1.08,color);return}
 const angle=r()*TAU,start=m.count
 const rings=[[-.75,.31],[-.38,.87],[.065,1.03],[.64,.69],[.88,.08]]
 let rot=0
 for(let j=0;j<rings.length;j++){
  const [h,span]=rings[j]
  for(let i=0;i<n;i++){
   const a=angle+i*TAU/n+rot+(r()-.5)*.32
   let x=sin(a),z=cos(a),dx=rad*span*(.79+r()*.32),y=high*(h+(r()-.5)*.28)
   let q=add(p,v(x*dx,y,z*dx))
   const norm=v(x*.78,h*1.16+.12,z*.78).normalize()
   const c=tint(color,.81+.27*h+r()*.28)
   m.vertex(q,norm,c,M.bough,.67+j*.073,0)
   if(j){
    const lo=start+(j-1)*n+i,next=start+(j-1)*n+(i+1)%n
    m.i.push(lo,next,lo+n,next,next+n,lo+n)
   }
  }
  rot+=.237
 }
 for(let i=0;i<n-2;i++)m.i.push(start,start+i+2,start+i+1)
 // A loose mantle hangs outside the denser core, feathered by coverage
 // towards each tip. As the viewer circles the tree the clusters overlap.
 const tufts=rng((p.x*26151+p.z*18629+p.y*42841)|0)
 const sprays=fringe>=7?6:fringe>1?4:rad>1?1:0
 for(let i=0;i<sprays;i++){
   const u=angle+i*2.39996+tufts()*.42
   const low=tufts()*.69-.54
   const reach=rad*(.992+.22*tufts())
   const anchor=add(p,polar(u,reach*.651,high*(low+.209)))
   const end=add(p,polar(u,reach,high*(low-.324)))
   const normal=polar(u,.871,low+.12)
   const wing=polar(u+PI/2,rad*(.345+tufts()*.177),high*(tufts()-.5)*.32)
   const tip=add(p,polar(u+.198,reach*1.337,high*(low-.846)))
   const col=tint(color,.793+tufts()*.632)
   const start=m.vertex(anchor,normal,tint(col,.78),M.bough,.81,0)
   m.vertex(sub(end,wing),normal,col,M.bough,1,1)
   m.vertex(end,normal,tint(col,.93),M.bough,.98,.098)
   m.vertex(add(end,wing),normal,tint(col,1.12),M.bough,1,1)
   m.vertex(tip,normal,tint(col,1.071),M.bough,1,1)
   m.i.push(start,start+1,start+2,start,start+2,start+3,start+1,start+2,start+4,start+2,start+3,start+4)
 }
 for(let j=0;j<fringe;j++){
  const a=j*2.39996+angle,h=r()*1.36-.74
  let size=rad*(.039+r()*.081)
  let q=add(p,polar(a,rad*(.788+.266*r())*(1-h*h*.38),high*h))
  const u=polar(a+PI*.5,size,.021),d=polar(a,size*1.84,size*(r()-.77))
  let c=tint(color,.68+r()*.76+h*.36)
  let tip=add(q,d)
  m.tri(sub(q,d),sub(q,u),tip,c,M.leaf,v(sin(a),.4,cos(a)))
  m.tri(q,tip,add(q,u),tint(c,1.29),M.leaf,UP)
 }
}
// New growth is held in sprays of folded leaves. A branch is never
// camera-facing and has a different silhouette looking up or across.
export function spray(m,p,radius,height,c,seed,density){
 if(green.leaves){tuft(m,p,radius*.72,height*.7,c,min(1,.25+.09*density));return}
 const r=rng(seed)
 for(let j=0;j<density;j++){
   const a=j*2.39996+.314*r(),len=radius*(.42+.74*r())
   const tip=add(p,polar(a,len,height*(r()*1.372-.584)))
   const side=polar(a+PI/2,len*.27,.024)
   m.tri(p,add(p,scale(side,.12)),tip,tint(c,.67),M.leaf,UP)
   for(let k=0;k<5;k++){
    const f=.17+k*.166,u=a+(k%2?1:-1)*(1.286-f*.78),w=.105+r()*.091
    let from=mix(p,tip,f)
    from.y+=sin(f*PI)*.062
    const extent=polar(u,.167+r()*.189,r()*.241-.191)
    const end=add(from,extent)
    const s=polar(u+PI/2,w*.564,.034+r()*.029),fold=mix(from,end,.415)
    const color=tint(c,.667+.619*r()+f*.31)
    const normal=v(.774*sin(u),.715,.774*cos(u))
    m.tri(from,add(fold,s),end,color,M.leaf,normal)
    m.tri(from,end,sub(fold,s),tint(color,.762),M.leaf,UP)
   }
 }
}
export function greenTree(m,seed,lod){
 const r=rng(773+seed*462),bark=[0x292426,0x43302a,0x332829,0x47372b][seed%4]
 const dark=(green.leaves?[0x24553a,0x285c3c,0x2b5f3f,0x2a5a40]:[0x173f33,0x194537,0x1c4839,0x1c433a])[seed%4]
 if(lod===4){
   const top=v(.103,7.94,0)
   m.rod(v(0,-.164,0),top,.254,.065,bark,5,M.wood,false)
   for(let j=0;j<4;j++){
     let a=j*2.39996+seed*1.21
     let end=polar(a,1.73,(j===0?2.05:3.54)+r()*1.46+j*.55)
     m.rod(v(0,end.y-1.304,0),end,.129,.013,bark,3,M.wood,false)
     if(green.leaves)tuft(m,end,1.95,1.3,tint(dark,.82+.19*j));else m.oval(end,1.903,1.276,1.774,tint(dark,.82+.19*j),5,3,M.bough)
   }
   if(green.leaves)tuft(m,top,2.25,1.9,dark);else m.oval(top,2.216,1.918,2.151,dark,5,3,M.bough)
   return
 }
 const shaft=lod===0?10:lod===1?8:5
 const lean=(r()-.5)*.43,lean2=(r()-.5)*.36
 const trunk=y=>v(lean*y*.31+.055*sin(y*1.6),y,lean2*y*.317)
 const stem=[[lod>1?-.08:.62,.253,.261,0,0],[1.09,.25,.24,.009,0],[2.32,.215,.203,lean*.37,lean2*.5],[3.61,.19,.194,lean*.99,lean2*1.35],[4.94,.135,.14,lean*1.5,lean2*1.56],[6.84,.081,.089,lean*2.16,lean2*2.19],[8.12,.017,.013,lean*2.6,lean2*2.43]]
 m.loft(stem,bark,shaft,M.wood)
 if(lod===0){
  for(let j=0;j<14;j++){
   const u=j*TAU/14
   const low=polar(u,.24,.67)
   const middle=polar(u+.025,.226,1.53)
   const top=add(v(lean*.927,3.39,lean2*1.13),polar(u-.063,.164,0))
   m.line([low,middle,top],[.028,.018,.007],tint(bark,.66+.41*r()),M.wood,4)
  }
 }
 if(lod<3){
  const low=rng(8115+seed*56)
  for(let n=0;n<(lod===2?1:3);n++){
   const angle=seed*2.39+n*2.18+low()*.6
   const height=(n===0?1.534:1.892)+low()*.724+n*.309
   const q=trunk(height),corner=add(q,polar(angle,.64,.44))
   const center=add(q,polar(angle+.22,1.32+.61*low(),.641))
   m.line([q,corner,center],[.079,.046,.019],bark,M.wood,5)
   for(let i=0;i<4;i++){
    const u=angle+i*1.72
    const point=add(center,polar(u,.78*low(),(low()-.5)*.72))
    m.rod(corner,point,.025,.007,bark,4,M.wood,false)
    const rad=.436+low()*.486,col=tint(dark,.871+.68*low())
    if(i<3)cluster(m,point,rad*.973,.504,col,5,low,4)
    spray(m,point,rad,.486,col,seed*5273+n*131+i*17,lod===0?7:lod===1?3:1)
   }
  }
 }
 // Shaded shoots sprout closer to the main stem. Their separate seed keeps
 // low branches fixed as detail is reduced, including in the shadow map.
 const buds=rng(7633+seed*9473)
 for(let j=0;j<(lod<3?2:1);j++){
   const angle=TAU*buds()+j*2.39,level=1.51+buds()*.59+j*1.13
   const a=trunk(level),b=add(a,polar(angle,.425,.287))
   const c=add(b,polar(angle+.26,.313+buds()*.49,.066+buds()*.267))
   const width=.556+buds()*.362
   const col=blend(dark,0x456942,.126+buds()*.22)
   const sprigs=rng(7192+seed*415+j*3569)
   if(lod<2)m.line([a,b,c],[.071,.041,.015],bark,M.wood,4)
   else m.rod(a,c,.062,.017,bark,3,M.wood,false)
   cluster(m,c,width,.617,col,lod<2?6:4,sprigs,lod<2?6:0)
   if(lod<2){
     const lower=add(c,polar(angle-.81,.419,-.373))
     m.rod(b,lower,.029,.006,bark,3,M.wood,false)
     cluster(m,lower,.523,.356,tint(col,.91),4,sprigs,3)
   }
 }
 // Drooping lateral branches make a broken silhouette against the warm sky.
 // Keep the same attachment points across detail levels, down to the horizon.
 const hang=rng(3443+seed*2847)
 const fringe=rng(482999+seed)
 for(let j=0;j<(lod<2?5:3);j++){
  const u=seed*2.4+j*2.39998+.276*hang()
  const y=2.354+hang()*.785+j*.32
  const a=trunk(y),b=add(a,polar(u,1.038,.66))
  const p=add(a,polar(u+.166,1.862+.74*hang(),.443+.46*hang()))
  const color=blend(dark,0x708638,.05+.202*hang())
  if(lod<2)m.line([a,b,p],[.071,.042,.011],bark,M.wood,4)
  else m.rod(a,p,.08,.019,bark,3,M.wood,false)
  cluster(m,p,1.427,.84,color,lod<2?7:4,fringe,lod<2?8:0)
  if(lod<3)for(let k=0;k<(lod<2?3:2);k++){
   const q=add(p,polar(u+k*2.38,.653+.41*fringe(),-.206-.426*fringe()))
   cluster(m,q,.665+.28*fringe(),.514,tint(color,.76+.33*fringe()),4,fringe,lod?1:5)
   if(lod===0)spray(m,q,.716,.712,color,seed*83+187*j+k,3)
  }
 }
 const count=[10,9,7,5][lod]
 const sprays=rng(1208+seed)
 for(let j=0;j<count;j++){
  const h=j/count,spin=seed*1.5+j*2.3999+r()*.43
  const y=2.72+h*4.38+r()*.33
  const length=(1.68+r()*.82)*(1-.39*h)
  const origin=trunk(y)
  const mid=add(origin,polar(spin-.19,.479*length,.574+r()*.52))
  const crown=add(origin,polar(spin,length,1.03+r()*.83))
  const color=blend(dark,0x506331,r()*.29+h*.24)
  if(lod<3)m.line([origin,mid,crown],[.123-.055*h,.084-.032*h,.022],bark,M.wood,lod?4:7)
  else m.rod(origin,crown,.119,.024,bark,3,M.wood,false)
  cluster(m,crown,1.37+.278*r(),.759+.368*r(),color,[9,7,6,4][lod],sprays,[15,8,3,0][lod])
  if(lod<2&&h<.42)for(let i=0;i<(lod?2:4);i++){
    const a=i*2.3335+spin
    const tip=add(crown,polar(a,1.146+sin(j+i)*.258,-.39+.202*cos(i*3)))
    spray(m,tip,.812,.619,color,seed*251+i+74*j,lod?3:6)
  }
  const forks=[5,3,1,0][lod]
  for(let i=0;i<forks;i++){
   const a=spin+(i+1)*2.399+sprays()*.32
   const end=add(crown,polar(a,1.03+.29*sprays(),-.63+sprays()*1.1))
   if(lod<2)m.line([mid,mix(mid,end,.54),end],[.043,.031,.005],bark,M.wood,4)
   const radius=.483+sprays()*.406
   const col=blend(color,i%2?0x255d46:0x73923d,sprays()*.35)
   cluster(m,end,radius,radius*.732,tint(col,.85+sprays()*.32),lod===0?6:4,sprays,lod===0?18:lod===1?7:1)
  }
 }
 cluster(m,trunk(8.14),1.93,1.16,blend(dark,0x6b833f,.32),8,sprays,8)
}

// Each clump has tapered blades with dark roots. The flexible part of the
// stem is stored per vertex so wind and contact leave the root planted.
function grass(m,x,y,z,h,a,r,lod,tone){
 const w=(.016+.022*r())*(lod?1.29:1)*(green.grass?.55:1),dir=a+1.4
 const sway=.14+.67*r(),span=h*sway
 const root=v(x,y-.046,z)
 const right=polar(a,w,0)
 const top=add(root,polar(dir,span,h))
 const n=v(.31*sin(dir),.78,.31*cos(dir)).normalize()
 const i=m.vertex(sub(root,right),n,tint(tone,.43),M.blade,.6,0)
 m.vertex(add(root,right),n,tint(tone,.61),M.blade,.64,0)
 if(lod){
  m.vertex(top,n,tint(tone,1.24),M.blade,1,h)
  m.i.push(i,i+1,i+2)
 }else{
  const bend=add(root,polar(dir,span*.24,h*.569)),q=scale(right,.717)
  m.vertex(sub(bend,q),n,tint(tone,.931),M.blade,.959,h*.3)
  m.vertex(add(bend,q),n,tone,M.blade,.974,h*.31)
  m.vertex(top,n,tint(tone,1.32),M.blade,1,h)
  m.i.push(i,i+1,i+2,i+2,i+1,i+3,i+2,i+3,i+4)
 }
}
function flower(m,base,stem,radius,color,variant,lod,rot){
 let face=v(sin(rot)*.56,.85,cos(rot)*.56).normalize()
 let axis=polar(rot+PI/2,1,0),side=face.clone().cross(axis)
 let c=add(base,polar(rot,stem*.226,stem))
 const n=variant===2?5:lod?6:9
 const flex=stem*.682
 function atAngle(a,k){return axis.clone().multiplyScalar(cos(a)*k).addScaledVector(side,sin(a)*k)}
 function vertex(p,col,h=flex,norm=face){return m.vertex(p,norm,col,M.petal,1,h)}
 const stemWidth=scale(axis,.009)
 let id=vertex(sub(base,stemWidth),0x224629,0)
 vertex(add(base,stemWidth),0x415926,0)
 vertex(c,0x6a7c32)
 m.i.push(id,id+1,id+2)
 if(!lod)for(let k of [-1,1]){
  let start=mix(base,c,.33),p=add(start,polar(rot+k*1.72,radius*1.61,radius*.6))
  id=vertex(start,0x204a36,flex*.26)
  vertex(add(mix(start,p,.41),polar(rot,radius*.31,.038)),0x408339,flex*.39)
  vertex(p,0x7b903d,flex*.53)
  m.i.push(id,id+1,id+2)
 }
 const center=add(c,scale(face,.019))
 for(let i=0;i<n;i++){
  const a=rot+TAU*i/n,size=radius*(.922+.113*sin(i*43.1+rot))
  const soft=variant===2?.638:.356
  const open=variant===2?.58:.21
  const dx=atAngle(a,size)
  const q=add(add(c,dx),scale(face,size*(open+.14*cos(a*3.2))))
  const u=add(add(c,scale(dx,.61)),scale(face,size*(open+.108)))
  const cross=atAngle(a+PI*.5,size*soft)
  let col=tint(color,.94+.08*sin(a*4))
  let v0=vertex(c,tint(col,.73))
  vertex(add(u,cross),col)
  vertex(q,tint(col,1.11))
  vertex(sub(u,cross),col)
  m.i.push(v0,v0+1,v0+2,v0,v0+2,v0+3)
 }
 if(!lod){
  id=vertex(add(center,scale(face,.012)),0xffdc6e)
  for(let i=0;i<=6;i++){
   vertex(add(center,atAngle(rot+TAU*i/6,radius*.293)),0xffab31)
   if(i)m.i.push(id,id+i,id+i+1)
  }
 }
}
function ferns(m,p,r,span){
 const angle=r()*TAU
 const leaves=rng(Math.floor((p.x*343.7+p.z*10.41)*13971))
 // Seven arched fronds with paired, progressively smaller leaflets. Share
 // flex across the rib and leaflet bases to keep them joined in the wind.
 for(let j=0;j<7;j++){
  const a=angle+j*2.3999,h=span*(.63+.37*leaves())
  const rise=.227+.37*leaves(),l=.805-.23*rise
  const right=polar(a+PI/2,1,0),n=polar(a,.348,.86).normalize()
  const col=blend(0x1c4a36,0x75953b,leaves()*.86)
  const position=t=>add(p,polar(a,h*l*t,h*t*(rise+1.275*(1-t))))
  const pt=(q,t,s)=>m.vertex(q,n,tint(col,s),M.blade,.69+.31*t,h*.56*t)
  let prev=0
  for(let k=0;k<=7;k++){
    const t=k/7,c=position(t)
    const width=scale(right,h*(.013-.011*t))
    let id=pt(add(c,width),t,.67+.61*t)
    pt(sub(c,width),t,.67+.61*t)
    if(k)m.i.push(prev,id,id+1,prev,id+1,prev+1)
    prev=id
    if(k===0||k===7)continue
    const reach=h*(.048+.107*sin(t*PI))*(1-.46*t)
    for(let sign of [-1,1]){
     const a0=position(t-.045),a1=position(t+.046)
     const tip=add(position(t+.101),scale(right,reach*sign))
     tip.y-=h*.023
     const shoulder=add(position(t+.061),scale(right,reach*.652*sign))
     shoulder.y+=h*.012
     const i=pt(a0,t,.614+.406*t)
     pt(a1,t+.04,.768+.424*t)
     pt(shoulder,t+.06,1.058+.353*t)
     pt(tip,t+.098,.822+.402*t)
     m.i.push(i,i+1,i+2,i,i+2,i+3)
    }
  }
 }
}

const flowers=[0xd3ffff,0xbbe9ff,0xfff6d9,0xe1ebff,0xffbeb7,0xb992ed,0xf5bb63]
export function grassAt(land,x,z){
  // Graves and the path between them are kept clear.
  if(land.bare(x,z)||land.near(x,z,.12))return false
  if(land.tended)for(const q of land.tended)if(abs(x-q.x)<q.w&&abs(z-q.z)<q.d)return false
  const garden=land.zone===2,street=abs(x)<15.4&&abs(z)<19.21&&underCanopy(x,z)<=.24
  if(street){
   if(land.deck(x,z)!=null)return false
   const near=(garden&&abs(x)<10&&z<=11&&z>=-20)||activity(x,z)||!garden&&abs(x)<10.891&&z>-17&&z<12.641
   if(near&&villageBed(x,z,land.zone)<.267)return false
  }
  if(!land.zone&&x>11&&(onEastRoad(x,z)<1.7||trodden(x,z)))return false
  if(!land.zone&&snowAt(x,z)>.25&&hash((x*7)|0,(z*7)|0)<.965)return false
  if(!land.zone){const q=soil(x,z,0);if(q&&(q[0]>.42||q[1]))return false;if(land.wet(x,z,.12)||land.deck(x,z)!=null)return false}
  return !(!land.zone&&abs(x-trail(z))<1.42)&&land.floor(x,z)>=-.512
}
// Burnt ground: an uneven black skin over the soil with a few stubs of straw.
function scorchTile(m,land,x0,z0){
 const N=8,at=(x,z)=>v(x,land.floor(x,z)+.022,z),r=rng((x0*131+z0*17)|0)
 for(let i=0;i<N;i++)for(let j=0;j<N;j++){
  const x=x0+i*.5,z=z0+j*.5,cx=x+.25,cz=z+.25
  if(!burnt(land,cx,cz)||land.deck(cx,cz)!=null)continue
  const edge=!burnt(land,cx+1,cz)||!burnt(land,cx-1,cz)||!burnt(land,cx,cz+1)||!burnt(land,cx,cz-1),k=edge?.17:0,w=()=>(r()-.5)*k*2
  m.face(at(x-w()-.02,z+.5+w()),at(x+.5+w()+.02,z+.5-w()),at(x+.5-w()+.02,z+w()),at(x+w()-.02,z-w()),tint(0x1b1513,.7+.7*r()),M.ground,UP)
  if(r()>.45)grass(m,x+r()*.5,land.floor(cx,cz),z+r()*.5,.06+.12*r(),r()*TAU,r,1,r()>.8?0x7a4a22:0x1d1614)
 }
}
// Standing corn in the farm's fields, rows of greens in its garden, and reeds,
// flags and lily pads where the ground slips under still water.
function croft(m,land,x0,z0,lod,seared){
 const r=rng((x0*7919+z0*104729)|0)
 if(green.grass&&(wheatAt(x0,z0)||wheatAt(x0+4,z0+4)||wheatAt(x0+4,z0)||wheatAt(x0,z0+4)))sward(m,{x0,z0,S:4,count:[300,230,150][lod],seed:(x0*37+z0*91)|0,free:(x,z)=>wheatAt(x,z)&&!land.bare(x,z)&&!(seared&&burnt(land,x,z)),ground:(x,z)=>land.ground(x,z),tone:(x,z,u)=>blend(...lushTones.wheat,u),high:(x,z,u)=>.72+.26*u,wide:[.6,.66,.8][lod],kind:()=>3})
 for(let k=0,n=[150,86,40][lod];k<n;k++){
  const x=x0+r()*4,z=z0+r()*4,a=r()*TAU,s=r()
  if(!wheatAt(x,z)||land.bare(x,z)||seared&&burnt(land,x,z))continue
  const y=land.ground(x,z),tone=blend(0xb98432,0xf0c65a,s)
  for(let b=0;b<(lod===2?3:4);b++){
   const q=x+(r()-.5)*.24,w=z+(r()-.5)*.24,h=.62+.36*r(),t=a+b*1.7,bend=.1+.12*r()
   grass(m,q,y,w,h,t,r,1,tone)
   if(lod<2){
    // A heavy bearded ear nods at the top of every stalk.
    const dir=t+1.4,p=v(q+sin(dir)*h*.42,y+h*.97,w+cos(dir)*h*.42),u=polar(dir,.034,-.02),i=m.vertex(p,UP,tint(tone,1.25),M.blade,1,h);m.vertex(add(p,v(u.z*.45,.05,-u.x*.45)),UP,tint(tone,1.45),M.blade,1,h);m.vertex(add(p,v(u.x*2.4,.075,u.z*2.4)),UP,tint(tone,1.1),M.blade,1,h);m.vertex(add(p,v(-u.z*.45,.03,u.x*.45)),UP,tint(tone,1.3),M.blade,1,h);m.i.push(i,i+1,i+2,i,i+2,i+3)
   }
  }
 }
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){const x=x0+i*.5+.2,z=z0+j*.5;if(x>40.3&&x<47.8&&z>.1&&z<3.4&&((z*2|0)%2===0)&&r()<.8&&!(seared&&burnt(land,x,z))){const y=land.ground(x,z);for(let k=0;k<5;k++){const a=k*TAU/5+r(),q=polar(a,.17,.12);m.tri(v(x+sin(a-.6)*.04,y,z+cos(a-.6)*.04),v(x+sin(a+.6)*.04,y,z+cos(a+.6)*.04),v(x+q.x,y+q.y,z+q.z),tint(i%3?0x6f9a48:0x8aa84a,.8+.5*r()),M.leaves,UP)}if(i%3===0)m.oval(v(x,y+.08,z),.08,.07,.08,0x9cc068,6,4,M.leaves)}}
 if(!nearWater(x0+2,z0+2,3.4))return
 for(let k=0,n=[90,54,24][lod];k<n;k++){
  const x=x0+r()*4,z=z0+r()*4,s=r(),a=r()*TAU,q=waterAt(x,z)||waterAt(x+1,z)||waterAt(x-1,z)||waterAt(x,z+1)||waterAt(x,z-1);if(!q||land.deck(x,z)!=null)continue
  const y=land.ground(x,z),deep=q.y-y
  if(deep>-.3&&deep<.62&&s<(q.lake?.62:.22)&&hypot(q.fx,q.fz)<1.1){
   const h=max(.3,deep)+.75+.75*r(),c=blend(0x4f6e34,0xa3a84e,r())
   for(let b=0;b<3;b++)grass(m,x+(r()-.5)*.2,y,z+(r()-.5)*.2,h*(.7+.3*r()),a+b*2,r,lod?1:0,c)
   if(s<.16&&lod<2){m.rod(v(x,y,z),v(x+.05,y+h+.12,z),.008,.006,0x7d8a44,3,M.wood,false);m.rod(v(x+.047,y+h-.06,z),v(x+.055,y+h+.13,z),.026,.024,0x5b3a22,6,M.wood)}
  }else if(q.lake&&deep>.35&&deep<1.7&&s<.2){
   const R=.13+.16*r(),c=blend(0x3f6b3c,0x7f9b48,r()),i=m.vertex(v(x,q.y+.012,z),UP,tint(c,1.1),M.leaves,1,0),e=9;for(let b=0;b<=e;b++){const t=a+.25+(TAU-.5)*b/e;m.vertex(v(x+sin(t)*R,q.y+.016,z+cos(t)*R),UP,tint(c,.8+.2*(b%2)),M.leaves,1,0);if(b)m.i.push(i,i+b,i+b+1)}
   if(s<.045&&lod<2)for(let b=0;b<8;b++){const t=b*TAU/8,p=v(x+sin(t)*.07,q.y+.09,z+cos(t)*.07);m.tri(v(x+sin(t-.5)*.03,q.y+.03,z+cos(t-.5)*.03),v(x+sin(t+.5)*.03,q.y+.03,z+cos(t+.5)*.03),p,b%2?0xfbe9f0:0xf3b6cc,M.leaves,UP)}
  }
 }
}
// A tile in one go, or in slices: every yield is a place where the work may rest.
export const makeTile=(land,i,j,lod)=>{const g=tileWork(land,i,j,lod);let r;do r=g.next();while(!r.done);return r.value}
function* tileWork(land,i,j,lod){
 const mesh=new Mesh(),r=rng((hash(i+334,j-894)*418100471)|0),seared=land.sear?.has(i+','+j)
 const x0=i*4,z0=j*4
 const greens=underCanopy(x0+2,z0+2),garden=land.zone===2
 // The shore is a flower coast: thrift, daisies and long marram grass.
 const seaside=!land.zone&&x0>70
 const thick=greens>.24,street=!thick&&abs(x0+2)<15.4&&abs(z0+2)<19.21
 const lush=green.grass,palette=lush&&!garden&&!thick?street?lushTones.street:seaside?lushTones.coast:lushTones.open:garden?[0x47896c,0x83ae69]:street?[0x2a5633,0x8da741]:thick?[0x2a633e,0x83ab40]:seaside?[0x4d7a48,0xc2c06a]:[0x435f29,0x9ca936]
 if(thick&&hypot(x0+50,z0-22)>18.5&&abs(z0-gladePath(x0))>4.1&&z0!==8&&z0!==12&&!(x0<-60&&onLane(x0+2,z0+2,2.6))&&r()>.43){
  let p=v(x0+2+r()-.5,0,z0+1+r()*2);p.y=land.ground(p.x,p.z)
  const c=blend(0x224834,0x3a6033,r())
  for(let n=0;n<6;n++){
    const a=TAU*n/6
    const q=add(p,polar(a,.77*r(),.25+.48*r()))
    mesh.rod(p,q,.046,.009,0x362829,4,M.wood,false)
    const span=.342+.439*r()
    spray(mesh,q,span,.422+.43*r(),tint(c,.96+r()*.79),n*431+18391*i+521*j,lod===0?10:lod===1?6:3)
  }
 }
 const amount=thick?[122,72,25][lod]:street?[106,59,22][lod]:seaside?[118,66,30][lod]:[84,44,20][lod]
 const stems=thick?[64,46,23][lod]:street?[54,31,12][lod]:seaside?[70,46,24][lod]:[40,24,12][lod]
 // Flower patches are seeded independently from the grass so they stay at the
 // same points as detail changes. No flowers grow through the road or floors.
 const blocked=(x,z)=>!grassAt(land,x,z)||seared&&burnt(land,x,z)
 const patches=rng((hash(i+76,j+94)*70019237)|0)
 for(let k=0;k<stems;k++){
   if(k%8===7)yield
   let x=x0+patches()*4,z=z0+patches()*4,seed=patches(),u=patches(),rot=TAU*patches()
   if(blocked(x,z))continue
   if(!street&&!thick&&!garden&&!seaside&&seed>.8||thick&&abs(z-gladePath(x))<.47)continue
   let field=noise(x*.606,z*.604)
   if(field<(seaside?.16:.27)&&u>.24)continue
   let white=seed<(street?.413:.7)||field>.61
   let variant=white?0:u>.76?2:1
   let col=white?flowers[floor(u*4)]:flowers[4+floor(u*3)]
   if(seaside&&seed>.3)col=[0xf08fb0,0xe8709c,0xffd45e,0xb89af0,0xfff3d6][floor(u*4.99)]
   const rad=(.044+.064*u)*(thick?(white?1.431:1.221):1.02)
   let y=land.ground(x,z)
   // Two in three flowers belong to the patch they stand in.
   if(!land.zone&&seed>.34){wildflower(mesh,v(x,y-.015,z),(.2+.26*seed+.14*u)*(thick?.9:1)+(lush?.1:0),thick?(patchKind(x,z)%2?1:6):patchKind(x,z),patches,lod);continue}
   flower(mesh,v(x,y-.017,z),(.159+.23*seed+.123*u)*(thick?.849:1)+(lush?.12:0),rad,col,variant,lod,rot)
 }
 yield;if(lush){const path=(x,z)=>thick?.42+.62*smooth(.245,1.376,abs(z-gladePath(x))):street?.72:1;sward(mesh,{x0,z0,S:4,count:[380,220,130][lod],seed:(hash(i+901,j-55)*4e8)|0,free:(x,z)=>!blocked(x,z)&&!wheatAt(x,z),ground:(x,z)=>land.ground(x,z),tone:(x,z,u)=>meadowTone(palette,x,z,u),high:(x,z,u)=>(.2+.2*noise(x*.55,z*.534)+.17*u)*path(x,z),wide:[.5,.6,.78][lod]})}
 for(let k=0;k<amount;k++){
   if(k%8===0)yield
   let x=x0+r()*4,z=z0+r()*4
   if(blocked(x,z))continue
   const y=land.ground(x,z),n=noise(x*.55,z*.534)
   if(!lod&&k%41===3&&(!thick||abs(z-gladePath(x))>1.6))ferns(mesh,v(x,y,z),r,.39+.75*r())
   const tone=blend(...palette,clamp(n*.84+.32*r()-.066))
   const h=(.13+(.21+r()*.21)*n)*(thick?.311+.796*smooth(.245,1.376,abs(z-gladePath(x))):.93)
   // Feather grass nods over the open ground; clover fills the hollows.
   if(!street&&!thick&&lod<1&&k%5===1&&n>.42){const H=h*1.9+.2,a=r()*TAU,t=v(x+sin(a)*H*.3,y+H,z+cos(a)*H*.3),w=polar(a+1.5,.006,0),j=mesh.vertex(v(x-w.x,y,z-w.z),UP,tint(tone,.7),M.blade,.7,0);mesh.vertex(v(x+w.x,y,z+w.z),UP,tone,M.blade,.7,0);mesh.vertex(t,UP,0xcdbd84,M.blade,1,H*.8);mesh.i.push(j,j+1,j+2);for(let e=0;e<4;e++){const q=v(t.x-sin(a)*.02*e,t.y-.045*e+.05,t.z-cos(a)*.02*e),i0=mesh.vertex(q,UP,0xe6d9ae,M.blade,1,H*.8);mesh.vertex(add(q,polar(a+e*2.4,.035,-.045)),UP,0xd6c48e,M.blade,1,H*.8);mesh.vertex(add(q,polar(a+e*2.4+.9,.03,-.06)),UP,0xf0e6c4,M.blade,1,H*.8);mesh.i.push(i0,i0+1,i0+2)}}
   if(lod<1&&k%4===2&&n<.52)for(let e=0;e<5;e++){const cx=x+(r()-.5)*.5,cz=z+(r()-.5)*.5,cy=land.ground(cx,cz)+.035+.04*r(),a=r()*TAU;for(let q=0;q<3;q++){const b=a+q*TAU/3,g=.03+.012*r();mesh.tri(v(cx,cy,cz),v(cx+sin(b-.55)*g,cy+.006,cz+cos(b-.55)*g),v(cx+sin(b+.55)*g,cy+.006,cz+cos(b+.55)*g),tint(e%2?0x4f8a3e:0x67a04a,.85+.4*r()),M.leaves,UP)}}
   for(let b=0;b<(lush?[5,1,0][lod]:lod===2?5:7);b++){
    const q=x+(r()-.5)*.325,a=z+(r()-.5)*.325
    grass(mesh,q,land.ground(q,a),a,h*(.67+.461*r()),r()*TAU,r,lod,tone)
   }
 }
 yield;if(!land.zone&&x0>30&&x0<100)croft(mesh,land,x0,z0,lod,seared)
 if(seared)scorchTile(mesh,land,x0,z0)
 return mesh.pack()
}
// Green that the traveller has woken. It is the meadow's own growth, only
// thicker: tufts of grass, clover and wild flowers in uneven drifts with ragged
// edges, which follow a pattern of the land and so run into one another. It
// comes up in four waves. Graphics data is never stored in a browser save.
const beds=new WeakMap()
const drift=(x,z)=>.62*noise(x*1.35+17.3,z*1.35-4.1)+.38*noise(x*3.4-8.8,z*3.4+21.7)
function garden(land,r,patch){
 const p=land.standing(patch.x,patch.z),d=r.cam.position.distanceTo(p)
 if(d>27*r.p.detail||!r.visible(p,2.6))return
 const age=land.s.time-patch.born,close=d<9*r.p.detail
 let data=beds.get(patch)
 if(!data||data.revision!==land.revision||data.close!==close||data.land!==land||data.lush!==green.rev){
   const rand=rng((hash(patch.x*3.1+237,patch.z*2.7-203)*35183719)|0),R=(patch.s||1)*1.75,waves=[0,1,2,3].map(()=>new Mesh()),lod=close?0:1
   const lean=rand()*TAU,long=1.15+.5*rand(),spot=()=>{for(let k=0;k<7;k++){const a=rand()*TAU,l=R*Math.sqrt(rand())*1.15,u=l*sin(a)*long,w=l*cos(a)/long,X=u*cos(lean)+w*sin(lean),Z=w*cos(lean)-u*sin(lean),x=p.x+X,z=p.z+Z,n=drift(x,z),e=hypot(u/long,w*long)/R;if(n<.36+.42*e*e*e||land.deck(x,z)!=null||land.near(x,z,.1)||land.wet?.(x,z,.1))continue;const y=land.floor(x,z);if(y<-.41)continue;return {x:X,z:Z,X:x,Z:z,y:y-p.y,n,e}}return null}
   // What stands together is of one or two kinds, as it seeds itself.
   for(let k=0;k<(close?74:40);k++){const q=spot();if(!q)continue;const m=waves[floor(rand()*4)],thick=1-.6*q.e,tone=blend(0x3d6b2c,0x9cab3e,clamp(q.n*.8+.35*rand()-.1)),h=(.12+.24*rand()+.12*q.n)*thick
     for(let b=0;b<(close?6:4);b++){const x=q.x+(rand()-.5)*.3,z=q.z+(rand()-.5)*.3;grass(m,x,land.floor(p.x+x,p.z+z)-p.y,z,h*(.62+.6*rand()),rand()*TAU,rand,lod,tone)}
     if(close&&k%6===1)for(let e=0;e<4;e++){const cx=q.x+(rand()-.5)*.4,cz=q.z+(rand()-.5)*.4,cy=q.y+.03+.04*rand(),a=rand()*TAU;for(let t=0;t<3;t++){const b=a+t*TAU/3,g=.026+.012*rand();m.tri(v(cx,cy,cz),v(cx+g*sin(b-.5),cy+.006,cz+g*cos(b-.5)),v(cx+g*sin(b+.5),cy+.006,cz+g*cos(b+.5)),tint(0x5a8f3a,.8+.4*rand()),M.petal)}}}
   for(let k=0;k<(close?34:20);k++){const q=spot();if(!q||rand()<q.e*.55)continue;const kind=patchKind(q.X,q.Z),m=waves[1+floor(rand()*3)];wildflower(m,v(q.x,q.y-.015,q.z),.16+.24*rand()*(1.2-q.e),rand()<.16?patchKind(q.X+9,q.Z-7):kind,rand,lod)}
   if(close&&rand()<.55){const q=spot();if(q)ferns(waves[2],v(q.x,q.y,q.z),rand,.34+.3*rand())}
   data={lush:green.rev,land,close,revision:land.revision,waves:waves.map(m=>m.v.length?m.pack():null)};beds.set(patch,data)
 }
 data.waves.forEach((m,i)=>{if(!m)return;const k=smooth(.25*i,1.3+.55*i,age);if(k<.02)return;const over=1+.07*sin(PI*min(1,k))*(1-k);r.draw(m,at(p,0,0,0,v(1,k*over,1)),p,2.6,1,false,1)})
}
export function drawMeadow(w,r){
 const land=w.land
 if(land.zone===1)return
 const eye=r.cam.position,level=r.p.detail
 if(green.thin!==level<.6){green.thin=level<.6;green.rev++}
 const e=underCanopy(eye.x,eye.z)
 const radius=(e>.13?23:16)*level
 const count=Math.ceil(radius/4)+1,ci=floor(eye.x/4),cj=floor(eye.z/4)
 const tiles=(land.lush===green.rev?land.meadows:(land.lush=green.rev,land.meadows=new Map()))??(land.meadows=new Map());let busy=r.frame%5!==0;const lack=[]
 if(land.sear===undefined){land.sear=new Set(Object.keys(land.s.burnt?.[land.zone]||{}).map(k=>{const [x,z]=k.split(',');return Math.floor(x/4)+','+Math.floor(z/4)}))}
 for(let x=ci-count;x<=ci+count;x++)for(let z=cj-count;z<=cj+count;z++){
  const px=x*4+2,pz=z*4+2,d=hypot(eye.x-px,eye.z-pz)
  if(d>radius+1||land.zone===2&&(abs(px)>19||abs(pz)>20))continue
  let center=v(px,land.floor(px,pz)+.18,pz)
  if(d>4&&!r.visible(center,3.86))continue
  const lod=d<7.4*level?0:d<13.1*level?1:2
  const key=x+','+z
  let tile=tiles.get(key)
  const hot=land.sear?.has(key),stale=tile&&hot&&tile.burn!==land.scorched&&r.frame-tile.made>20&&!busy
  const soil=land.dirt.chunks.size?land.dirt.at(x,z)?.rev||0:0,turned=tile&&tile.soil!==soil&&r.frame-tile.made>9&&!busy
  if(!tile||tile.rev!==land.revision||stale||turned||tile.lod>lod||tile.lod<lod&&d>(lod===1?9.5:15.9)*level){
   if(stale||turned)busy=true
   lack.push([d,x,z,lod,key,soil,center,tile]);continue
  }
  tile.used=r.frame
  r.draw(tile.m,undefined,center,4,1,false)
 }
 // New ground is sown from the feet outwards, a little in every picture. What is
 // there already stays until its finer version is ready.
 const sow=(x,z,lod,key,soil)=>{const tile={lod,m:made('meadow',()=>makeTile(land,x,z,lod)),soil,rev:land.revision,burn:land.scorched,made:r.frame};tiles.set(key,tile);return tile}
 // A finer version of what already stands there is made in slices. Burnt or dug ground is not: that has to show at once.
 const fit=q=>q.rev===land.revision&&(q.burn===land.scorched||!land.sear?.has(q.key))&&q.soil===(land.dirt.chunks.size?land.dirt.at(q.x,q.z)?.rev||0:0)
 const work=()=>{const q=land.sowing;if(!q||!may('meadow'))return;if(!fit(q)||q.lush!==green.rev){land.sowing=null;land.vain=(land.vain||0)+1;return}const m=slice('meadow',q.work);if(m){tiles.set(q.key,{lod:q.lod,m,soil:q.soil,rev:q.rev,burn:q.burn,made:r.frame,used:r.frame});land.sowing=null;land.vain=0}}
 const begin=(x,z,lod,key,soil)=>{land.sowing={x,z,lod,key,soil,rev:land.revision,burn:land.scorched,lush:green.rev,work:tileWork(land,x,z,lod)};work()}
 lack.sort((a,b)=>a[0]-b[0])
 // What lies at the feet comes before what lies further off.
 if(land.sowing&&lack.length&&lack[0][0]<9&&lack[0][4]!==land.sowing.key&&hypot(eye.x-land.sowing.x*4-2,eye.z-land.sowing.z*4-2)>lack[0][0]+4)land.sowing=null
 for(const [d,x,z,lod,key,soil,center,old] of lack){
  let tile=old;const changed=old&&(old.rev!==land.revision||old.soil!==soil||land.sear?.has(key)&&old.burn!==land.scorched)
  if(!old&&d<6||!sliced()||(changed||land.vain>2)&&may('meadow')){tile=sow(x,z,lod,key,soil);land.vain=0}else if(!land.sowing)begin(x,z,lod,key,soil)
  tile=tiles.get(key)||tile;if(!tile)continue;tile.used=r.frame;r.draw(tile.m,undefined,center,4,1,false)}
 work()
 // With time to spare the next ring is sown before anybody can see it.
 if(!lack.length&&!land.sowing&&r.ahead){let best=null,d0=radius+6;for(let x=ci-count-1;x<=ci+count+1;x++)for(let z=cj-count-1;z<=cj+count+1;z++){const d=hypot(eye.x-x*4-2,eye.z-z*4-2);if(d>=d0||land.zone===2)continue;const t=tiles.get(x+','+z);if(t){t.used=r.frame;continue}d0=d;best=[x,z]}if(best&&may('meadow')){const [x,z]=best,key=x+','+z,soil=land.dirt.chunks.size?land.dirt.at(x,z)?.rev||0:0;if(sliced())begin(x,z,2,key,soil);else sow(x,z,2,key,soil).used=r.frame}}
 if(r.frame%24===0)for(let [k,t] of tiles)if(r.frame-t.used>66)tiles.delete(k)
 for(const patch of land.s.gardens||[])if(patch.zone===land.zone)garden(land,r,patch)
 drawInsects(w,r,e)
}

// Closed bodies with two pairs of folded wings. The shader rotates the wings
// about the thorax. Flight is continuous across cell boundaries.
function wings(type){
 const base=[0xff5424,0xffc546,0x4cd892,0xff8052][type]
 return shared('wing'+type,m=>{
  m.rod(v(0,0,-.342),v(0,0,.219),.043,.062,0x1d1722,6,M.cloth)
  m.oval(v(0,0,.219),.068,.068,.086,0x201925,6,4,M.cloth)
  for(let s of [-1,1]){
   m.rod(v(0,0,.25),v(s*.129,.091,.42),.012,.004,0x231d22,3,M.cloth)
   for(let rear of [false,true]){
    const list=rear?[[.016,-.13],[.321,-.082],[.676,-.146],[.679,-.379],[.521,-.583],[.336,-.608],[.128,-.431]]:
    [[.03,.071],[.31,.409],[.66,.612],[.87,.625],[.98,.488],[.864,.135],[.55,-.128],[.287,-.175],[.041,-.169]]
    const mid=v(s*(rear?.34:.445),.036,rear?-.322:.164)
    let t=m.vertex(mid,UP,blend(base,0xfff199,.39),M.moth,1,0)
    for(let [x,z] of list){
     const p=v(s*x,.08*sin(x*2.77),z)
     const q=mix(mid,p,.838)
     m.vertex(q,UP,tint(base,rear?.79:1.06),M.moth,1,0)
     m.vertex(p,UP,0x392633,M.moth,1,0)
    }
    for(let i=0;i<list.length;i++){
     let low=t+1+i*2,hi=t+1+((i+1)%list.length)*2
     m.i.push(t,low,hi,low,low+1,hi,low+1,hi+1,hi)
    }
   }
  }
 })
}
function drawInsects(w,r,density){
 const eye=r.cam.position,land=w.land,t=w.s.time
 const a=floor(eye.x/8),b=floor(eye.z/8),step=r.p.detail
 const firefly=shared('light',m=>m.oval(v(),1,1,1,0xffec7b,5,3,M.fly))
 const maxDist=step*12.51+5
 for(let i=a-3;i<=a+3;i++)for(let j=b-3;j<=b+3;j++){
  const u=i*8+4,q=j*8+4
  if(hypot(u-eye.x,q-eye.z)>maxDist+4||!r.visible(v(u,land.ground(u,q)+2,q),8.53))continue
  const garden=underCanopy(u,q)>.19||land.zone===2,bellwick=!land.zone&&abs(u)<13&&abs(q)<17,random=rng((hash(i+5,j-453)*47280471)|0)
  let count=(garden?30:bellwick?11:5)*(step<.65?.6:1)
  for(let n=0;n<count;n++){
   const x0=u+8*random()-4,z0=q+8*random()-4,seed=random(),phase=seed*TAU,speed=.634+random()*.497
   const moth=n<(garden?15:bellwick?5:2),f=t*speed+phase
   const x=x0+sin(f*.84)*1.21+cos(f*1.66)*.261;if(!land.zone&&x>shore(z0)-1)continue
   const z=z0+cos(f*1.035+seed)*.814+sin(f*1.742)*.31
   const dist=hypot(x-eye.x,z-eye.z)
   if(dist>maxDist||dist<.42||(bellwick||land.zone===2)&&land.deck(x,z)!=null||activity(x,z)&&abs(x)>7.43||land.zone===2&&abs(x)>15)continue
   const h=moth?.45+seed*(garden?4.45:1.19)+sin(f*1.86)*.294+sin(f*3.23)*.069:.32+seed*2.36+sin(f*1.83)*.259
   const pos=v(x,land.floor(x,z)+h,z)
   if(!r.visible(pos,.32))continue
   const dim=smooth(maxDist,maxDist-3,dist)*smooth(.42,.71,dist)
   if(moth){
     const nav=Math.atan2(cos(f*.84)-.431*sin(f*1.66),-.84*sin(f*1.035+seed)+.54*cos(f*1.742))
     const size=(.066+.062*seed)*(garden?1.67:.91)*dim*(1-.23*r.night)
     r.draw(wings(floor(seed*4)),at(pos,nav,.34*sin(f*1.89),.42*sin(f*1.615),size),pos,.24,.64,false)
   }else{
     const pulse=clamp(.28+.72*sin(phase*7.31+t*2.41),.14,1)
     const size=(.007+pulse*.018)*dim*(.67+.79*r.night)*(garden?1.12:.76)
     r.draw(firefly,at(pos,0,0,0,size),pos,.07,.7,false)
   }
  }
 }
}
