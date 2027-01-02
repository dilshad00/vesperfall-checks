import {may,made} from './spare'
import {notchMesh} from './woodcraft'
import {farmAt} from './estates'
import {cleared} from './graveyard'
import {cluster,spray,greenTree,drawMeadow} from './meadow'
import {underCanopy,gladePath} from './layout'
import {wildness,woods,region} from './beyond'
import {v,X,Z,UP,add,sub,mix,scale,at,mul,align,clamp,lerp,hash,rng,tint,blend,noise,abs,max,min,TAU,PI,cos,sin,dist,hypot,floor,smooth,xf} from './core'
import {Mesh,MAT as M} from './mesh'
import {swept,wayAt,onLane,cleared as kept} from './places'
import {newTree,kindHere,drawShrubs} from './flora'
import {trodden,trail,river,grove,clear,activity,bare,onEastRoad,coast} from './layout'
import {logMesh,logTransform} from './props'
import {Distance} from './far'
import {green,grown,plainly} from './greens'
import {quarried} from './quarry'
import {bent} from './shock'
export const stoneStands=(land,o)=>standing(land,o)

const geometry=new Map()
const bark=0x543828
const axis=(a,t,y=0)=>v(sin(a)*t,y,cos(a)*t)
function lump(m,p,rx,ry,rz,color,rand,k=M.rock,n=6,fuzzy=.15,moss=false){
 const spin=rand()*TAU
 let bottom=[],mid=[],top=[],off=rx*(rand()*.55-.26)
 let tintAmt=.82+rand()*.25
 for(let j=0;j<n;j++){
   let a=spin+j*TAU/n,x=sin(a)*rx,z=cos(a)*rz
   bottom.push(add(p,v(x*.65,-ry*(.67+rand()*.28),z*.63)))
   mid.push(add(p,v(x*(1+fuzzy*(rand()-.5)),ry*(rand()-.45)*.63,z*(1+fuzzy*(rand()-.5)))))
   top.push(add(p,v(off+x*(.39+rand()*.39),ry*(.56+rand()*.38),z*(.4+.4*rand()))))
 }
 let crown=add(p,v(off,ry,rz*.08))
 for(let j=0;j<n;j++){
   let i=(j+1)%n,cc=tint(color,(.8+rand()*.34)*tintAmt)
   m.face(bottom[j],bottom[i],mid[i],mid[j],tint(cc,.75),k)
   m.tri(mid[j],mid[i],top[j],cc,k);m.tri(top[j],mid[i],top[i],tint(cc,1.08),k)
   m.tri(top[j],top[i],crown,moss&&rand()>.38?0x7a7b35:tint(cc,1.17),k)
   if(k==M.leaves)m.tri(bottom[i],bottom[j],p,tint(cc,.47),k)
 }
}
function stone(m,p,x,y,z,rand,n=6){
 lump(m,p,x,y,z,blend(0x514c52,0x8b8280,rand()),rand,M.rock,n,.46,y>.55)
}
// A bough runs from a real attachment point to the end of a twig. The
// folded surfaces turn with their branch and keep their shape from above.
function firSpray(m,root,tip,breadth,c,bend=true){
 const d=sub(tip,root)
 const u=v(d.z,0,-d.x).normalize(),normal=v().crossVectors(d,u).normalize()
 if(normal.y<0)normal.negate()
 const a=m.count
 const section=(t,rise,span)=>{
   const p=mix(root,tip,t)
   p.y+=rise
   for(const side of [-1,1]){
     const n=normal.clone().addScaledVector(u,.327*side).normalize()
     const q=p.clone().addScaledVector(u,breadth*span*side)
     m.vertex(q,n,tint(c,.781+.343*t+.044*side),M.needle,t,side===1?1:0)
   }
 }
 section(0,0,.81)
 if(bend)section(.513,.102*d.length(),1)
 section(1,0,.792)
 for(let i=a;i<m.count-2;i+=2)m.i.push(i,i+1,i+2,i+2,i+1,i+3)
}
// Half of a bough, mapped onto half of the needle sprig, so nearby pines end
// in needles instead of large flat facets.
const boughUV={core:[.5,.02],rear:[.5,.2],base:[0,.16],peak:[.5,.52],shoulder:[.02,.6],wing:[.17,.83],tip:[.5,.99]}
function needleFacet(m,a,b,c,ka,kb,kc,side,color,n){
 const j=m.count
 for(const [p,k] of [[a,ka],[b,kb],[c,kc]]){
   const [u,t]=boughUV[k]
   m.vertex(p,n,color,M.needle,t,side>0?1-u:u)
 }
 m.i.push(j,j+1,j+2)
}
function fir(m,seed,lod){
 const sprig=rng(14412+seed)
 const r=rng(712*seed+89),needles=[0x17312b,0x20352f,0x273c31,0x273c37][seed%4]
 let spin=r()*TAU
 let tiers=[14,11,9,7][lod],maxSpan=1.62+r()*.51
 for(let i=0;i<tiers;i++){
   const f=i/tiers,y=1.77+f*7.98,rad=(1-f*.89)*maxSpan*(.94+sprig()*.14)
   if(lod<2)m.rod(v(0,y+.076,0),v(0,y+1.479-.27*f,0),rad*.3,.02,tint(needles,.71),7,M.leaves,false)
   let count=[8,7,7,7][lod]-(f>.68?1:0)
   let c=tint(needles,.77+.32*f+.256*r())
   let core=v(0,y+.78*(1-f)+.42,0)
   if(lod>=2){
    let cone=v(0,y+(10.27-y)*.194+.83,0)
    let rim=[]
    for(let j=0;j<count;j++)rim.push(axis(spin+(j+.48*r())*TAU/count,rad*(.6+r()*.47),y+rad*.43*(r()-.64)))
    for(let j=0;j<count;j++){
     let a=rim[j],b=rim[(j+1)%count],q=mix(a,b,.49)
     q.y+=rad*(j%2?.24:.18);q.x*=.718;q.z*=.718
     let k=tint(c,.78+r()*.46)
     const near=lod===2
     const innerA=mix(core,a,near?.744:.826),innerB=mix(core,b,near?.744:.826)
     const innerQ=mix(core,q,.817)
     if(near){
       m.tri(cone,innerA,innerQ,k,M.leaves)
       m.tri(cone,innerQ,innerB,tint(k,1.08),M.leaves)
     }else m.tri(cone,innerA,innerB,k,M.leaves)
     const tip=mix(core,a,1.249)
     tip.y-=.053*rad
     firSpray(m,mix(core,cone,.444),tip,.641*rad,k,false)
     if(near){
       const qtip=mix(core,q,1.327);qtip.y-=.216*rad
       firSpray(m,core,qtip,.476*rad,tint(k,.94),false)
     }
    }
   }else for(let j=0;j<count;j++){
     let a=spin+(j+.545*r())*TAU/count,u=axis(a,1),s=v(u.z,0,-u.x)
     let length=rad*(.714+.53*r()),tip=axis(a,length,y+(.42*r()-.246)*rad)
     let shade=tint(c,.76+r()*.46),peak=mix(core,tip,.55);peak.y+=.119+.08*f
     let rear=mix(core,tip,.24);rear.y-=.078
     let n0=v(u.x,.72,u.z).normalize()
     if(lod===0&&i<4){
      m.rod(core,peak,.051,.024,bark,4,M.wood,false)
      m.rod(peak,mix(peak,tip,.74),.025,.009,bark,4,M.wood,false)
     }
     let radius=length*(.24+.15*r())
     for(let sg of [-1,1]){
       let dir=scale(s,sg),base=add(rear,scale(dir,radius*.74))
       let shoulder=add(peak,scale(dir,radius*.94))
       base.y-=.178+rad*.089;shoulder.y-=.235+rad*.074
       let n=add(n0,scale(dir,.61)).normalize()
       let wing=add(mix(shoulder,tip,.56),scale(dir,radius*.186))
       wing.y-=.1
       needleFacet(m,core,base,rear,'core','base','rear',sg,tint(shade,.86),n)
       needleFacet(m,rear,base,peak,'rear','base','peak',sg,tint(shade,.98),n)
       needleFacet(m,base,shoulder,peak,'base','shoulder','peak',sg,tint(shade,1.08),n)
       needleFacet(m,peak,shoulder,wing,'peak','shoulder','wing',sg,tint(shade,1.14),n)
       needleFacet(m,peak,wing,tip,'peak','wing','tip',sg,tint(shade,1.19),n)
       // Forked pinnae break the staircase silhouette at the edges of each bough.
       const branch=mix(peak,tip,1.407)
       branch.addScaledVector(dir,radius*.196)
       firSpray(m,mix(core,shoulder,.341),branch,radius*1.23,tint(shade,1.037),true)
       for(let k=0;k<(lod===0?4:2);k++){
         let d=(k+.21+.66*sprig())/(lod===0?4:2)
         let root=mix(peak,tip,d*.96)
         let far=mix(shoulder,tip,d)
         let ray=add(far,scale(dir,radius*(.15+.66*sprig())))
         ray.addScaledVector(u,length*(.08+.14*sprig()))
         ray.y-=.074*length*(.16+sprig())
         let bend=mix(root,ray,.55)
         bend.y+=.125*length
         const col=tint(shade,.73+.36*sprig())
         const extension=mix(bend,ray,1.58)
         firSpray(m,root,extension,radius*(lod?.858:.541),tint(col,1.24),false)
         if(!lod){
           const finger=mix(ray,bend,.44)
           finger.addScaledVector(dir,radius*(.17+sprig()*.37))
           needleFacet(m,bend,finger,mix(ray,far,.18),'peak','wing','tip',sg,tint(col,1.16),n)
         }
       }
       for(let l=0;l<(lod?2:4);l++){
         let t=(l+.22*r())/(lod?2:4),q=t<.4?mix(base,shoulder,t*2.5):mix(shoulder,tip,(t-.4)*1.667)
         let end=add(q,add(scale(dir,radius*(.12+.516*r())),scale(u,length*(.135+r()*.211))))
         end.y-=rad*(.02+r()*.15)
         let p=mix(rear,tip,t*.82),inside=mix(peak,tip,t*.953)
         let col=tint(shade,.69+.53*r())
         if(!lod||!l)firSpray(m,p,mix(inside,end,1.176),radius*.699,col,false)
         else needleFacet(m,p,q,end,'peak','shoulder','tip',sg,col,n)
       }
     }
   }
   spin+=2.382
 }
 m.rod(v(0,7.14,0),v(0,10.21,0),.44,.001,tint(needles,1.23),5,M.leaves)
}
// The autumn crown uses the same perforated leaf layer as the wood. The
// branch layout stays fixed as we add and remove smaller twigs at distance.
function oak(m,seed,lod){
 const r=rng(seed*2211+123),leaf=rng(seed*3773+4312)
 const base=(green.leaves?[0x4f7f24,0xb87a1c,0x5a8a28,0xa8531c]:[0x9b4920,0xbd731f,0x923620,0x967026])[seed%4]
 const sun=(green.leaves?[0x8fb436,0xf0bb3a,0x9dbd3c,0xe88a30]:[0xff9b28,0xffcd48,0xf89634,0xf4b53d])[seed%4]
 const n=[10,10,9,7][lod]
 for(let j=0;j<n;j++){
   let u=j*2.39+seed*.37,f=j/10
   let start=axis(u,0,2.07+3.93*f),knee=axis(u,1.06+r()*.5,3.5+3.2*f)
   let end=axis(u-.13,(2.21+r()*.49)*(1-.48*f),5.33+3.07*f+r()*.76)
   let c=tint(blend(base,sun,.36*f),.81+r()*.39),sz=1.32+r()*.48
   if(lod===3)m.rod(start,end,.16,.031,bark,3,M.wood,false)
   else m.line([start,knee,end],[.176,.119,.046],tint(bark,.82),M.wood,lod?4:6)
   cluster(m,end,sz*1.21,sz*.913,c,[8,7,5,4][lod],leaf,[14,9,3,0][lod])
   const points=rng(j*6353+seed)
   for(let i=0;i<[7,5,3,0][lod];i++){
     let a=i*2.39+u,h=points()
     let centre=add(end,axis(a,(.887+.31*points())*sz*(1-h*h*.263),(h-.45)*sz*1.47))
     let q=sz*(.449+points()*.279)
     let col=tint(blend(c,sun,.042+points()*.389),.61+h*.53+points()*.27)
     if(lod===0&&i<3)m.rod(knee,centre,.067,.019,bark,4,M.wood,false)
     cluster(m,centre,q,q*(.651+points()*.237),col,!lod?6:4,leaf,[12,6,1][lod])
     if(!lod&&i<4)spray(m,centre,q*1.13,q*.884,col,j*197+i+seed*101,5)
   }
   if(lod<2){
    let other=add(knee,axis(u+1.09,1.17,.75))
    m.rod(knee,other,.078,.029,bark,5,M.wood)
    cluster(m,other,.917,.64,tint(c,.84),6,leaf,8)
    for(let i=0;i<(lod?1:3);i++){
     let twig=add(other,axis(u+i*2.39,.896,.154))
     m.rod(other,twig,.034,.007,bark,4,M.wood,false)
     cluster(m,twig,.644,.45,tint(c,.714+leaf()*.436),5,leaf,7)
     spray(m,twig,.72,.75,c,seed*1187+i+j*11,lod?3:6)
    }
   }
 }
}
// The lush way: the same boughs with other leaves. What throws its shadow is the plain crown.
export function treeCrown(kind,seed,lod){
 // Pines are the old ones either way: the owner did not want them changed.
 if(!green.leaves||!kind)return crown(kind,seed,lod,'c')
 const key='L'+kind+seed+lod;let m=geometry.get(key);if(m)return m
 m=grown(lod,kind===4||kind===5||kind===6||kind===8,()=>crown(kind,seed,lod,'L'));Object.defineProperty(m,'shade',{get:()=>plainShade(kind,seed,max(lod,2))});m.sway=1;return m
}
const plainShade=(kind,seed,lod)=>plainly(()=>treeCrown(kind,seed,lod))
// Crowns bend in the wind, trunk and all (uSwing in render.js).
function crown(...a){const m=crownOf(...a);m.sway=1;return m}
function crownOf(kind,seed,lod,mark){
 let key=mark+kind+seed+lod
 if(geometry.has(key))return geometry.get(key)
 let m=new Mesh(),r=rng(seed+112)
 if(kind>3){newTree(m,kind,seed,lod);geometry.set(key,m.pack());return m}
 if(kind===3){
   greenTree(m,seed,lod);geometry.set(key,m.pack());return m
 }
 if(lod===0){
   m.loft([[.63,.258],[1.91,.224],[4.77,.155],[8.84,.045]],bark,11,M.wood)
   for(let i=0;i<21;i++){
    let a=TAU*r(),c=axis(a,.243,.67+r()*.75),b=axis(a,.221,1.53+r()*.78)
    m.tri(c,b,add(b,axis(a+PI*.5,.053)),r()>.5?0x382525:0x754829,M.wood,axis(a,1))
   }
 }else m.rod(v(0,lod>=2?-.13:.63,0),v(0,8.45,0),.26,.048,bark,lod==1?7:4,M.wood,false)
 if(kind)oak(m,seed,lod);else fir(m,seed,lod)
 geometry.set(key,m.pack());return m
}
// One bough, 1.5 m long, growing along +Y. The same when it hangs on a fallen
// trunk and when it lies cut on the ground.
export function limbMesh(kind=0,seed=0){
 const key='limb'+kind+'/'+seed+(green.leaves?'L':'');if(geometry.has(key))return geometry.get(key)
 if(green.leaves&&green.fine!==1)return grown(1,true,()=>limbMesh(kind,seed))
 const m=new Mesh(),r=rng(4177+seed*71+kind*13),wood=kind===4?0xbdb5a6:0x5d3d28,tone=[[0x20352f,0x2c463a],[0xb5611f,0xe89a30],[0xa8481f,0xd9732b],[0x1f5140,0x357055],[0xc9a63a,0xe8cf62]][kind]||[0x33553a,0x567a45],bend=y=>v(.07*sin(y*2.1+seed),y,.09*sin(y*1.7)+.05*y*y)
 const P=[0,.4,.85,1.25,1.5].map(bend);m.line(P,[.05,.041,.03,.018,.006],wood,M.wood,7);m.rod(v(0,.001,0),v(0,-.002,0),.05,.05,0xe0ac6a,7,M.wood)
 for(let i=0;i<7;i++){const y=.38+i*.15,a=i*2.4+seed,b=bend(y),l=.62-.045*i,e=add(b,v(sin(a)*l,l*.62,cos(a)*l));m.rod(b,e,.016,.005,tint(wood,.9),5,M.wood,false)
  if(!kind){firSpray(m,b,add(e,v(0,.1,0)),.26,tint(blend(tone[0],tone[1],r()),.9+.4*r()));firSpray(m,mix(b,e,.4),add(mix(b,e,.75),v(cos(a)*.24,.16,-sin(a)*.24)),.17,tint(tone[1],.9+.3*r()),false)}
  else{const c=blend(tone[0],tone[1],r());cluster(m,e,.27,.2,tint(c,.8+.4*r()),6,r,5);spray(m,e,.36,.3,c,seed*37+i,4)}}
 if(!kind)firSpray(m,bend(1),bend(1.72),.24,tint(tone[1],1.1));else cluster(m,bend(1.45),.3,.25,tone[1],6,r,6)
 if(green.leaves)m.shade=plainly(()=>limbMesh(kind,seed));geometry.set(key,m.pack());return m
}
function treeFoot(cut=false,felled=false,kind=0){
 const pale=kind===4,bark=pale?0xcfc8ba:0x543828,key=(felled?'stump':cut?'roots':'base')+pale
 if(geometry.has(key))return geometry.get(key)
 const m=new Mesh()
 const stem=[[-.25,.447],[.04,.372],[.28,.283],...(cut&&!felled?[]:[[.417,.27]])]
 if(!cut||felled)stem.push([felled?.61:.679,.261])
 m.loft(stem,bark,11,M.wood,!cut||felled)
 for(let j=0;j<6;j++){
   let k=j*1.048+.08*sin(j*3.49),stretch=.71+.27*sin(j*2.17)
   let base=axis(k,.172,.316+.104*cos(j*4.21))
   let knee=axis(k+.073,.409,.091+.048*sin(j*1.54))
   let end=axis(k-.19,stretch,-.129)
   m.line([base,knee,end],[.139,.091,.019],tint(bark,.81+j*.044),M.wood,6)
   m.rod(knee,axis(k+.28,stretch-.11,-.071),.06,.013,tint(bark,1.026),5,M.wood,false)
 }
 if(felled){
   const r=rng(34892)
   // Split heartwood and slightly eccentric rings on the fracture plane.
   const colors=[0x9b592b,0xe8b371,0xb97a40,0xd99b53,0xb57137,0xe3a760,0x975a30]
   for(let i=0;i<colors.length;i++){
     let rad=[.262,.249,.203,.192,.134,.122,.039][i]
     let y=.612+.0015*i
     m.rod(v(-.003*i,y-.004,.001*i),v(-.003*i,y,.001*i),rad,rad,colors[i],15,M.wood)
   }
   for(let j=0;j<12;j++){
     const a=j*2.39996,d=.143+.081*r(),h=.023+.073*r()
     const o=axis(a,d,.608),tip=add(o,axis(a+.27,.022,h)),u=axis(a+PI*.5,.013+r()*.016)
     const c=add(o,axis(a,.035)),l=add(o,u),b=sub(o,u)
     m.tri(l,tip,b,0xd5964c,M.wood,axis(a+PI,1,.34))
     m.tri(l,c,tip,0xb2783b,M.wood,axis(a+.8,1,.36))
     m.tri(b,tip,c,0xf7c583,M.wood,axis(a-.74,1,.37))
   }
 }
 geometry.set(key,m.pack());return m
}
// Farther tiles keep one blade in three, drawn wider. Skipped blades still use
// up their random numbers, so the ones that remain never move.
let bladeWidth=1,blades=0
const unseen={vertex:()=>0,tri(){},face(){},i:{push(){}}}
function twig(m,x,y,z,size,r,flower=false){
 if(bladeWidth>1&&blades++%3)m=unseen
 let a=TAU*r(),u=axis(a,size*.078*bladeWidth)
 let p=v(x,y-.043,z),h=add(p,v(.04,size,.01))
 let c=blend(0x3c5526,0xbb9c33,r())
 h.x+=size*.25*sin(a+1.47);h.z+=size*.43*cos(a+1.32)
 const n=v(sin(a)*.36,.73,cos(a)*.36).normalize()
 const base=m.vertex(sub(p,u),n,tint(c,.51),M.grass,.81)
 m.vertex(add(p,u),n,tint(c,.46),M.grass,.77)
 m.vertex(h,n,tint(c,1.23),M.grass)
 m.i.push(base,base+1,base+2)
 if(flower){
  let pink=r()<.32
  m.tri(add(h,v(-.064,.012,.02)),add(h,v(.02,-.067,-.051)),add(h,v(.067,.038,.031)),pink?0xf3a3c6:0xffdc88,M.grass,UP)
  m.tri(add(h,v(-.05,.018,.03)),add(h,v(.042,-.039,.075)),add(h,v(.033,.061,-.052)),pink?0xdd7fc3:0xffedce,M.grass,UP)
 }
}
function frond(m,p,size,r){
 let a=r()*TAU
 for(let j=0;j<7;j++){
   let angle=a+j*2.39,end=add(p,axis(angle,size*(r()*.41+.41),(.15+r()*.38)*size))
   let mid=mix(p,end,.42);mid.y+=size*.25
   let w=axis(angle+PI/2,size*.105)
   let color=blend(0x384b29,0x8c9930,r()*.86)
   m.tri(p,sub(mid,w),mid,color,M.leaves,UP);m.tri(p,mid,add(mid,w),tint(color,.62),M.leaves,UP)
   m.tri(sub(mid,w),mid,end,tint(color,1.25),M.leaves,UP);m.tri(mid,add(mid,w),end,color,M.leaves,UP)
 }
}

// The boulders of one tile of the wood, found once as the land was made. Digging and
// hoeing never shifts them; the pickaxe takes them away (quarry.js).
export function tileStones(land,x,z){const all=land.stones??=new Map(),k=x+','+z;let l=all.get(k);if(!l)all.set(k,l=land.zone===1?[]:forestFloor(land,{x,z},true,false,[]));return l}
// A trunk needs room for whoever comes with an axe.
// Trunks are looked up once for each cell and kept.
const trunkAt=(land,i,j)=>{const all=land.trunks??=new Map(),k=i+','+j;let t=all.get(k);if(t===undefined){t=scatterTree(i,j,land);all.set(k,t=t?[t.x,t.z]:null)}return t}
const rooted=(land,o)=>{const a=floor(o.x/4.54),b=floor(o.z/4.54),R=(o.rad+.8)**2;for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){const t=trunkAt(land,i,j);if(t&&(t[0]-o.x)**2+(t[1]-o.z)**2<R)return true}return !land.zone&&grove.some(q=>(q[0]-o.x)**2+(q[1]-o.z)**2<R)}
// Nobody works or lives inside a boulder: world.js names the places that stay free.
const taken=(land,o)=>{if(!land.places)return false;return o.free??=rooted(land,o)||land.places.some(([x,z])=>(o.x-x)**2+(o.z-z)**2<(o.rad+.6)**2)||(land.yards||[]).some(q=>{const x=o.x-q.x,z=o.z-q.z,m=o.rad+.55;if(abs(x)<q.hx+m&&abs(z)<q.hz+m)return true;const f=x*q.fx+z*q.fz,s=abs(x*q.fz-z*q.fx);return f>0&&f<q.d+3+o.rad&&s<1.25+o.rad})}
const standing=(land,o)=>!taken(land,o)&&!quarried(land.s,o.id)&&!(land.s.fields&&cleared(land.s,o.x,o.z))&&!(land.s.farms&&farmAt(land.s,o.x,o.z))
function forestFloor(land,t,dense,thin=false,list=null){
 bladeWidth=thin?1.9:1;blades=0
 let m=new Mesh(),r=rng((t.x+34)*19713+(t.z+113)*19121)
 let originX=t.x-8,originZ=t.z-8
 if(list)m=unseen
 for(let i=0;i<(list?10:dense?210:15);i++){
   let x=originX+16*r(),z=originZ+16*r(),y=land.ground(x,z)
   if(!list&&!land.zone&&(land.s.fields&&cleared(land.s,x,z)||land.bare(x,z)||land.s.farms&&farmAt(land.s,x,z)))continue
   let d=abs(x-trail(z)),clearing=activity(x,z),side=(d-1.13)*.47
   if(!land.zone&&i>=10&&kept(x,z))continue
   if(!land.zone&&underCanopy(x,z)>.34)continue
   if(!land.zone&&(land.deck(x,z)!=null||x<104&&(trodden(x,z)||x<-64&&x>-100&&onLane(x,z,.5))))continue
   if(!land.zone&&i>=10&&(swept(x,z)&&wayAt(x,z).d<1.7||land.wet(x,z,.05)||land.deck(x,z)!=null))continue
   if(y<-.69||abs(x)<2.2&&abs(z+24.25)<5.52)continue
   if(!land.zone&&x>11&&(onEastRoad(x,z)<1.9||trodden(x,z)))continue
   if(land.zone==1){
     if(i<11&&abs(x)>6.9&&(z<-27||z>-22.4)){
      let color=blend(0x603e91,0x386983,r())
      for(let k=0;k<3;k++){
       let p=v(x+(r()-.5),y-.1,z+(r()-.5))
       m.rod(p,add(p,v((r()-.5)*.8,r()*2.5+.74,(r()-.5)*.8)),.33,.009,k==1?0x4ecfdc:color,5,k==1?M.ghost:M.metal)
      }
     }
     continue
   }
   if(i<10&&!clearing&&d>3.39&&(land.zone||!swept(x,z)&&!land.wet(x,z,.9))&&!(z>52&&z<118&&d<7.1)){
     let size=.41+r()**1.36*1.53
     // Where they lie is settled here, what they look like further down.
     const h=size*(.5+r()*.53);stone(unseen,v(x,y-.14,z),size,h,size*.82,r,6);if(dense)stone(unseen,v(x+size*.95,y-.12,z-.23),size*.46,size*.57,size*.61,r,5)
     if(list)list.push({id:'b'+t.x+','+t.z+':'+i,x,z,size,h,seed:(size*9973+x*31+z*17|0)&65535})
   }else if(dense){
     if(i<32&&!clearing&&d>1.62)frond(m,v(x,y-.045,z),.42+r()*.53,r)
     else if(i<75&&d<3.1&&!clearing){
      let size=(.052+r()**3*.26)*clamp(side,.24,1)
      stone(thin&&size<.13?unseen:m,v(x,y-.01,z),size,size*.55,size*.78,r,4)
     }else if(d>1.48+r()*.46&&(!clearing||d>3.4&&r()>.8)&&(!clearing||abs(x)<3.96)){
      let h=(.09+r()*.35)*(clearing?.48:1),flower=r()<.15
      for(let j=0;j<8;j++){
       let q=x+(r()-.5)*.49,w=z+(r()-.5)*.49
       twig(m,q,land.ground(q,w),w,h*(.55+r()*.73),r,flower&&j<3)
      }
     }
   }
 }
 if(dense&&land.zone===0&&abs(t.x)<=16&&t.z>21){
   for(let j=0;j<104;j++){
    let z=originZ+r()*16,side=r()<.5?-1:1
    let d=1.12+(r()-.37)*2.36
    let x=trail(z)+side*d
    if(x<originX||x>=originX+16)continue
    let y=land.ground(x,z),size=(.044+r()**3*.235)*clamp(d, .52,1)
    let p=v(x,y-.025,z)
    lump(thin&&size<.12?unseen:m,p,size,size*(.47+r()*.323),size*.89,blend(0x674939,0xb39e76,r()),r,M.rock,5,.67)
    if(d>1.39)for(let i=0;i<5;i++){
     let q=x+(r()-.5)*.62,w=z+(r()-.5)*.55
     twig(m,q,land.ground(q,w),w,.14+r()*.21,r)
    }
   }
 }
 // Along the road, a broken verge of grasses, flowers and autumn litter.
 if(dense&&!land.zone&&abs(t.x)<=16&&t.z>16){
  const autumn=t.z<55
  for(let i=0;i<280;i++){
   const z=originZ+16*r()
   const side=i%2?1:-1
   let x=trail(z)+side*(1.27+4.6*r()**1.28)
   if(x<originX||x>=originX+16||activity(x,z))continue
   const y=land.ground(x,z)
   const size=.103+.21*r()
   for(let j=0;j<7;j++){
    const a=x+(r()-.5)*.41,b=z+(r()-.5)*.34
    twig(m,a,land.ground(a,b),b,size*(.48+r()*.94),r,false)
   }
   if(autumn&&i%2)for(let k=0;k<5;k++){
    const a=trail(z)+side*(.44+3.7*r()**.76),j=z+.42*(r()-.5),origin=v(a,land.ground(a,j)+.024,j)
    const u=axis(r()*TAU,.08+.08*r()),end=add(origin,u)
    const vx=v(u.z*.39,.012,-u.x*.39),mid=mix(origin,end,.48)
    const col=blend(0x8d371b,0xe79732,r())
    m.tri(origin,add(mid,vx),end,col,M.leaves,UP)
    m.tri(origin,sub(mid,vx),end,tint(col,.8),M.leaves,UP)
   }
  }
 }
 if(list){for(const o of list){o.rock=true;o.stone=true;o.y=land.ground(o.x,o.z)-.2;o.rad=o.size*.84;o.h=o.h*1.02+.08;o.tall=o.h;o.p=v(o.x,o.y+.2,o.z)}return list}
 if(land.zone!==1)for(const o of tileStones(land,t.x,t.z))if(standing(land,o)){const q=rng(o.seed),y=land.ground(o.x,o.z),S=o.size;stone(m,v(o.x,y-.14,o.z),S,o.tall-.08,S*.82,q,6);if(dense||S>.8)stone(m,v(o.x+S*.95,y-.12,o.z-.23),S*.46,S*.57,S*.61,q,5)}
 return m.pack()
}
function alpineStones(land){
 let rand=rng(944),out=[]
 for(let s of [-1,1]){
  for(let i=0;i<45;i++){
   let z=53+i*1.337+rand()*.76
   if(z<74&&rand()<.51)continue
   let edge=2.83+rand()*2.1+.51*cos(z*.412+s*1.89)
   let radius=.57+rand()*1.12,height=radius*(.44+rand()*.52)
   let x=trail(z)+s*(edge+radius*.79),y=land.ground(x,z)
   let p=v(x,y-.33,z),r=radius
   let m=new Mesh()
   lump(m,p,r*1.04,height,r*.87,blend(0x383541,0x827568,rand()),rand,M.rock,8,.63,true)
   let a=add(p,v(-s*r*.47,-.02,r*.28))
   lump(m,a,r*.677,height*.74,r*.631,blend(0x4e4440,0x7a7271,rand()),rand,M.rock,6,.61,true)
   let b=add(p,v(s*r*.157,height*.43,-r*.14))
   stone(m,b,r*.694,height*.686,r*.614,rand,7)
   // From a distance the three main blocks carry the whole silhouette.
   const far=new Mesh().append(m)
   for(let j=0;j<6;j++){
     let xx=x+s*r*(rand()-.814),zz=z+r*(rand()-.58)*2
     let h=land.ground(xx,zz),sz=.26+rand()*.448
     stone(m,v(xx,h-.08,zz),sz,sz*(.55+rand()*.68),sz*.817,rand,5)
   }
   out.push({id:'outcrop'+out.length,x,y:y-.74,z,rad:r*.956,h:height*1.102+.61,stone:true,m:m.pack(),far:far.pack(),p,r:2.3*radius})
  }
 }
 return out
}
export function scatterTree(i,j,land,special){
 let z0=land.zone,key=special?'grove'+i:z0+','+i+','+j
 let r=rng((hash(i+50,j+57)*2100037)|0)
 let x=i*4.54+(r()-.5)*3.38,z=j*4.54+(r()-.5)*3.38
 let size=.61+.85*r(),oak=r()<(z>10&&z<31?.57:.135)?1:0
 if(z>47&&z<135)oak=0
 if(special)[x,z,size,oak]=grove[i]
 else if(clear(x,z,z0)||r()<.218||z0==2&&hypot(x,z)>16||!z0&&grove.some(q=>hypot(x-q[0],z-q[1])<3.3))return
 if(!special&&!z0){
   if(underCanopy(x,z)>.21){
     if(abs(z-gladePath(x))<1.74||abs(z-12.2)<1.72)return
     if(z>5.59&&z<11&&(x< -69||hash(i+42,j-2)<.676))return
     size=1.258+r()*.826;oak=3
   }else if(z>=49&&z<113&&abs(x)<43){oak=0;size*=.79+.28*r();if(z>=69&&r()<.17)return}
   else if(z>29&&z<47&&abs(x)<24&&r()<.78){oak=1;size*=1.09+r()*.24}
 }
 if(!special&&!z0){const e=wildness(x,z);if(e>.35){if(r()>woods(x,z))return;const g=region(x,z);if(g!=='amber'){oak=g==='autumn'?1:0;size=.62+.8*r()}}}
 if(!special&&!z0&&x>60){
   // Wind keeps the coast open: fewer, smaller trees towards the shore.
   if(r()<.3+.42*coast(x))return
   size*=1-.22*coast(x);oak=r()<.4?1:0
 }
 let rotation=r()*TAU
 let h=size*10,rad=size*.257,seed=floor(r()*4)
 let pos=v(x,land.ground(x,z),z)
 if(!special&&!z0)oak=kindHere({x,z,kind:oak},i,j)
 return {id:key,x,z,y:pos.y,p:pos,rotation,size,h,rad,seed,kind:oak,center:add(pos,v(0,h*.56,0)),transform:at(pos,rotation,0,0,size)}
}
export class Wilds{
 constructor(land){
  this.land=land;this.rocks=land.zone?[]:alpineStones(land).filter(o=>!quarried(land.s,o.id));this.boulders=[];this.tiles=new Map();this.trees=new Map();this.s=land.s;this.grow(0,12,false)
 }
 plant(o){
  if(!o||this.s.stumps[o.id]==='out')return
  o.felled=!!this.s.stumps[o.id];o.cut=this.s.cuts[o.id]||null
  if(!o.felled){
   // Anchor living trees at their original height when the ground is dug out.
   const depth=-this.land.dirt.delta(o.x,o.z)
   if(depth){
    o.y=o.p.y+=depth;o.center.y+=depth;o.transform.setPosition(o.p)
   }
  }
  this.trees.set(o.id,o)
 }
 grow(x,z,cull=true){
  let u=floor(x/4.54),w=floor(z/4.54)
  if(abs(u-this.ix)<3&&abs(w-this.iz)<3){this.foresee(x,z);return}
  this.ix=u;this.iz=w
  if(!this.land.zone)for(let i=0;i<grove.length;i++)if(!this.trees.has('grove'+i))this.plant(scatterTree(i,1,this.land,true))
  if(this.land.zone==1)return
  for(let i=u-17;i<=u+17;i++)for(let j=w-17;j<=w+17;j++){
    let key=this.land.zone+','+i+','+j
    if(!this.trees.has(key))this.plant(scatterTree(i,j,this.land))
  }
  this.collect()
  if(cull)for(let [id,o] of this.trees)if(hypot(x-o.x,z-o.z)>104&&hypot(o.x,o.z)>25)this.trees.delete(id)
  this.revision=(this.revision||0)+1
 }
 // One patch of ground is looked over at a time, ahead of the walker, so that nothing halts.
 foresee(x,z){
  if(this.land.zone===1||(this.beat=(this.beat||0)+1)%3)return;const a=floor(x/16),b=floor(z/16);if(this.seenAt!==a+','+b){this.seenAt=a+','+b;this.ahead=[];for(let i=a-5;i<=a+5;i++)for(let j=b-5;j<=b+5;j++){const X=i*16+8,Z=j*16+8;if(!this.land.stones?.has(X+','+Z))this.ahead.push([X,Z,hypot(X-x,Z-z)])}this.ahead.sort((p,q)=>q[2]-p[2])}
  const t=this.ahead.pop();if(t)for(const o of tileStones(this.land,t[0],t[1]))if(o.size>.55)standing(this.land,o)
 }
 // The boulders within reach. Low ones are stepped over.
 collect(){
  if(this.land.zone===1)return;const a=floor((this.ix??0)*4.54/16),b=floor((this.iz??0)*4.54/16),l=[];for(let i=a-3;i<=a+3;i++)for(let j=b-3;j<=b+3;j++)for(const o of tileStones(this.land,i*16+8,j*16+8))if(o.size>.55&&standing(this.land,o)&&!this.inTheWay?.(o))l.push(o);this.boulders=l
 }
 // One less: out of the way, and out of the picture.
 unrock(o){
  this.rocks=this.rocks.filter(q=>q!==o);this.boulders=this.boulders.filter(q=>q!==o);this.revision=(this.revision||0)+1;for(const t of this.land.tiles.values())if(abs(t.x-o.x)<11&&abs(t.z-o.z)<11)t.dense=t.thin=t.sparse=null
 }
 refresh(x,z,onCollapse){
  for(let o of this.trees.values()){
   if(abs(x-o.x)>2.5||abs(z-o.z)>2.5)continue
   if(!o.felled){
    const reach=.55*o.size
    const center=this.land.excavation(o.x,o.z)
    let force=v(),ring=0
    for(let n=0;n<8;n++){
     const dx=cos(n*PI/4),dz=sin(n*PI/4)
     const loss=this.land.excavation(o.x+dx*reach,o.z+dz*reach)
     force.x+=dx*loss;force.z+=dz*loss;ring+=loss/8
    }
    // A deeper trench through the core or excavation all around it removes the support.
    if(center*.72+ring*.72>.697*o.size){
     if(force.lengthSq()<.002)force.set(x-o.x,0,z-o.z)
     if(o.cut)force.addScaledVector(v(o.cut.x,0,o.cut.z),.45)
     onCollapse(o,force)
    }
   }
   if(o.felled){
    o.y=o.p.y=this.land.ground(o.x,o.z);o.center.y=o.y+o.h*.56;o.transform.setPosition(o.p)
   }
  }
 }
 draw(r){
   let eye=r.cam.position,f=r.p.detail
   this.grow(eye.x,eye.z)
   drawMeadow(this,r);drawShrubs(this,r)
   this.land.draw(r,(t,e,d)=>{
    if(d>max(58,66*f))return
    let dense=d<25*f+4
    const want=dense?d<13.5*f+3.5?'dense':'thin':'sparse';let g=t[want]
    if(!g){const other=t.thin||t.dense||t.sparse;g=may('floor')||!other&&d<12?t[want]=made('floor',()=>forestFloor(this.land,t,dense,want==='thin')):other}
    if(g)r.draw(g,undefined,t.mid,15,1,false)
   })
   if(!this.land.zone)(this.distance??=new Distance(this.land)).draw(r,min(69,44*f+24)-6,(underCanopy(eye.x,eye.z)>.13?23:16)*f-1)
   for(let o of this.rocks){
     const d=dist(eye,o)
     if(d>124)continue
     r.draw(d>17*f?o.far:o.m,undefined,o.p,o.r,1,true)
   }
   const W=r.shocks&&this.world
   for(let o of this.trees.values()){
    let d=dist(eye,o.p)
    // Leaves right in front of the lens would only blind a flyer.
    if(r.flying&&d<1.7&&eye.y>o.y+2&&eye.y<o.y+o.h)continue
    if(d>(o.kind===3?min(45,22*f+21):min(69,44*f+24)))continue
    let r0=o.h*(o.kind===3?.561:.594),view=r.visible(o.center,r0)
    if(!view&&!r.sweep&&(!r.map||d>25||!r.visible(o.center,r0,r.shadowView.planes)))continue
    // From the air a tree is as far away as it is, not as its foot is.
    if(r.flying)d=hypot(d,max(0,eye.y-o.y-o.h*.6))
    let lod=d<(o.kind?6.4:7.6)*f&&view?0:d<16.5*f?1:d<(o.kind?30:38)*f?2:3
    if(o.kind===3)lod=d<6.4*f&&view?0:d<11.6*f&&view?1:d<20.5*f?2:3
    const tf=W&&!o.felled?bent(W,o,o.transform):o.transform
    if(!o.felled){
     if(o.kind===3&&d>21*f+7.34)lod=4
     if(o.kind===3&&f<.71&&d>9.5&&lod<3)lod=3
     if(r.flying&&lod>2)lod=2
     // Thin branches smaller than one shadow texel only add shimmer. Keep the
     // same trunk, crown and stump in both passes at a coarser shadow LOD.
     const shade=(!r.map||d>r.p.reach*.846+3&&!r.sweep)?false:plainShade(o.kind,o.seed,d<7.81*f?max(lod,2):max(lod,3))
     const model=view?treeCrown(o.kind,o.seed,lod):shade
     if(model)r.draw(model,tf,o.center,r0,1.17,shade,o.char?1-.8*o.char:1)
    }
    if(lod<2||o.felled&&d<36){
      const left=o.felled&&this.s.stumps[o.id]?.d?this.s.stumps[o.id]:null;r.draw(left?treeFoot(true,false,o.kind):treeFoot(!!o.cut,o.felled,o.kind),tf,o.p,1.5);if(left)r.draw(notchMesh(left,'stump',o.kind===4),at(o.p,0,0,0,o.size),o.p,1.5)
      if(o.cut&&!o.felled){
        r.draw(notchMesh(o.cut,'whole',o.kind===4),at(o.p,0,0,0,o.size),o.p,1.5)
      }
    }
   }
 }
}
