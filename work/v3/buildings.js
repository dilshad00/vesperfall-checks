import {JUDGE,scaffoldModel,scaffoldBoxes} from './gallows'
import {piers,gateZ} from './deep'
import {towerModel,marketModel,quayModel} from './harbor'
import {v,floor,X,Z,UP,at,align,mul,add,sub,mix,scale,dist,abs,hash,rng,lerp,smooth,clamp,PI,TAU,min,max,sin,cos,xf,tint,blend} from './core'
import {roof,mullions,flowerBox} from './gables'
import {jettied,cruck,gothic,quarries,courses} from './houses'
import {highYard,highPoles,poles} from './highland'
import {HIGH,HIGHFIRE,LAIR} from './places'
import {lairModel} from './hrim'
import {dressHome,farmYard,shoreYard} from './homes'
import './castle'
import {rooms,furnished} from './rooms'
import {gather,drop} from './sink'
import {ruinOf,tornMesh,stuff,kindOf} from './destroy'
import {source} from './shards'
import {stronghold} from './stronghold'
import {crags,farCrags} from './crags'
const wardBlocks=[]
// Towers are full rounds and reach into the halls behind the wall. What lies
// inside the rooms (castle.js, 12.7 m further back) is cut away.
function hollowOut(m){
 const V=m.v,I=m.i,keep=[],get=(i,k)=>V[i*12+k],inside=(x,y,z)=>abs(x)<14.75&&z<-3.05&&z>-22.3&&y>-.5&&(y<8.7||abs(x)<5.95&&y<10.25)
 // Faces that reach in from outside are split until each piece is either in or out.
 const crosses=t=>{let n=0;for(const [a,b,c] of [[1,0,0],[0,1,0],[0,0,1],[.5,.5,0],[0,.5,.5],[.5,0,.5],[.34,.33,.33],[.7,.15,.15],[.15,.7,.15],[.15,.15,.7]]){const p=k=>get(t[0],k)*a+get(t[1],k)*b+get(t[2],k)*c;if(inside(p(0),p(1),p(2)))n++}return n}
 const walk=(t,d)=>{const n=crosses(t);if(!n){keep.push(...t);return}if(n===10||d<=0){if(n<5)keep.push(...t);return}
  const l=(a,b)=>(get(a,0)-get(b,0))**2+(get(a,1)-get(b,1))**2+(get(a,2)-get(b,2))**2,q=[l(t[0],t[1]),l(t[1],t[2]),l(t[2],t[0])],e=q.indexOf(max(...q));if(q[e]<.02){if(n<5)keep.push(...t);return}
  const a=t[e],b=t[(e+1)%3],c=t[(e+2)%3],j=V.length/12;for(let k=0;k<12;k++)V.push(k===9?get(a,k):(get(a,k)+get(b,k))/2);walk([a,j,c],d-1);walk([j,b,c],d-1)}
 for(let i=0;i<I.length;i+=3)walk([I[i],I[i+1],I[i+2]],9)
 // Corners that no face uses any more are left out.
 const to=new Map(),W=[];m.i=keep.map(i=>{let n=to.get(i);if(n==null){n=to.size;to.set(i,n);for(let k=0;k<12;k++)W.push(V[i*12+k])}return n});m.v=W
}
import {upperBoxes} from './upstairs'
import {wings,roomsSeen,storeysSeen,storeyAt} from './sightlines'
import {laneShell,laneYard,innThings} from './lane'
import {hospitalShell} from './hospital'
import {academyShell,academyGrounds,academyBoxes} from './academy'
import {ACADEMY} from './places'
import {raising,hollowYard,STAGES} from './newhomes'
import {drainWorks,SLUICE} from './drains'
import {HOLLOW,plots,SCHOOL,PRACTICE,POND,RING,ISLE} from './places'
import {glazed,glazing,punch,pane,sheet,reveal} from './glaze'
import {schoolHouse,schoolYard,stoneRing,isleModel} from './school'
import {Mesh,MAT as M,ring,chamfer} from './mesh'
import {prop,logMesh,logTransform} from './props'
import {bridges,docks,brazier,saltmere,supper,site,settlements,firePit,kitchen,counter,seats,table,half,rack,lodgeSteps} from './layout'
import {garrets} from './garret'
const wood=0x61381f,plank=0x9c6432,endgrain=0xb78046,oak=0x4a2b20,plaster=0xcaa374
const granite=0x696678,basalt=0x474458,limestone=0x96909a,blue=0x2d4156
const brass=0xb97936,lantern=0xffb54b,stained=0xf5a444,purple=0x53204b,burgundy=0x942d25
export function barrel(m,p,sz=1){
 if(drop(m,'barrel',p,0,Math.round(sz*10)/10))return
 m.local(at(p,0,0,0,sz),()=>{
  m.loft([[0,.284],[.23,.325],[.53,.345],[.815,.319],[1,.286]],0x9c6131,12,M.wood)
  for(let [y,r] of [[.04,.303],[.24,.336],[.737,.341],[.932,.307]])ring(m,v(),r,r,y,y+.041,0x474149,12,M.metal)
  for(let i=0;i<10;i++){let a=i*TAU/10
    m.line([v(.288*cos(a),.018,.288*sin(a)),v(.349*cos(a),.51,.349*sin(a)),v(.288*cos(a),.975,.288*sin(a))],.004,oak,M.wood,3)
  }
 })
}
export function crate(m,p,k=.7){
 if(drop(m,'crate:'+k.toFixed(1),p))return
 m.local(at(p),()=>{
  m.box(v(0,k*.5,0),k,k,k,plank,M.wood)
  for(let s of [-1,1]){
    m.box(v(0,k*.5+.45*s*k,0),k*1.07,.065,k*1.065,wood,M.wood)
    m.beam(v(-k*.48,k*.08,s*k*.51),v(k*.48,k*.92,s*k*.51),.07,.062,endgrain,M.wood)
    m.beam(v(s*k*.51,k*.08,-k*.48),v(s*k*.51,k*.92,k*.48),.07,.062,wood,M.wood)
  }
 })
}
function hanging(m,p,sz=1){
 m.local(at(p,0,0,0,sz),()=>{
  m.rod(v(0,.07,0),v(0,.327,0),.139,.113,lantern,6,M.glow)
  m.rod(v(0,.31,0),v(0,.417,0),.171,.042,brass,6,M.metal)
  m.rod(v(0,.015,0),v(0,.07,0),.091,.162,oak,6,M.wood)
  for(let i=0;i<6;i++){
   let a=TAU*i/6
   m.rod(v(.135*sin(a),.069,.135*cos(a)),v(.111*sin(a),.322,.111*cos(a)),.012,.011,oak,4,M.wood)
  }
 })
}
function glass(m,x,y,z,w,h,frame,detail,pointed=false){
 m.box(v(x,y,z),w+.146,h+.165,.105,frame,M.wood)
 const real=pane(m,x,y,z+.05,w,h,.02);if(real){reveal(m,x,y,z+.05,w,h,real,plank);sheet(m,[[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]],z+.088,0x84786a,y)}else m.view(x,y,z+.088,w,h)
 m.box(v(x,y,z+.104),.062,h+.024,.074,oak,M.wood)
 m.box(v(x,y+h*.116,z+.118),w+.06,.061,.056,wood,M.wood)
 if(pointed){
  m.tri(v(x-w*.5,y+h*.5,z+.09),v(x+w*.5,y+h*.5,z+.09),v(x,y+h*.5+w*.68,z+.09),real?plank:0x84786a,real?M.wood:M.view)
  for(let s of [-1,1])m.beam(v(x+s*w*.55,y+h*.47,z+.113),v(x,y+h*.5+w*.71,z+.112),.089,.078,frame,M.rock)
 }
 if(detail){
  mullions(m,x,y,z,w,h,pointed)
  m.box(v(x,y-h*.5-.09,z+.11),w+.32,.111,.326,frame,M.wood)
  for(let s of [-1,1]){
    m.box(v(x+s*w*.282,y,z+.112),.022,h,.03,wood,M.wood)
    if(!pointed){
     m.box(v(x+s*(w*.5+.208),y,z+.095),.252,h+.04,.086,plank,M.wood)
     for(let yy of [-1,1])m.box(v(x+s*(w*.5+.208),y+yy*h*.31,z+.146),.268,.061,.038,oak,M.wood)
    }
  }
 }
}
function flag(m,x,y,z,w,h,c){
 let l=[],r=[]
 for(let j=0;j<7;j++){
  let a=j/6*w
  l.push(v(x+a,y,z+sin(j*1.7)*.114))
  r.push(v(x+a,y-h*(j===3?1.19:1),z+sin(j*1.27)*.142))
 }
 m.strip(l,r,i=>i===0||i===6?brass:c,M.clothWind,Z)
 m.tri(v(x+.5*w,y-.14*h,z+.18),v(x+.25*w,y-.51*h,z+.18),v(x+.75*w,y-.51*h,z+.18),0xf2c06b,M.clothWind)
 m.tri(v(x+.5*w,y-.88*h,z+.18),v(x+.75*w,y-.51*h,z+.18),v(x+.25*w,y-.51*h,z+.18),brass,M.clothWind)
 m.box(v(x+w*.5,y+.044,z),w+.21,.066,.166,oak,M.wood)
}
function cabin(m,type,detail){
 const own=rooms[type],hall=type==='hall',{w,d,H,colour:paint}=own,beam=hall?0x442f38:wood,r=rng(127)
 // A plain shell with one doorway. houses.js dresses it.
 m.box(v(0,-.203,0),2*w+.07,.49,2*d+.07,plank,M.wood)
 m.box(v(0,H,0),w*2,.11,d*2,oak,M.wood)
 m.box(v(0,2.27+(H-2.27)/2,d),w*2,H-2.27,.164,paint,M.rock)
 for(let s of [-1,1]){
  m.box(v(s*(w+.727)/2,1.135,d),w-.727,2.27,.169,paint,M.rock)
  m.box(v(s*w,H*.5,0),.15,H,2*d,paint,M.rock)
  m.box(v(s*.692,1.116,d+.016),.107,2.26,.403,oak,M.wood)
 }
 m.box(v(0,H*.5,-d),w*2,H,.18,paint,M.rock)
 if(own.fill)dressHome(m,type,detail);else if(hall)gothic(m,type,detail);else if(type==='cottage')cruck(m,type,detail);else jettied(m,type,detail)
 {
  // Inside, the beam work and an actual planked floor can be seen through the open doorway.
  for(let x=-w+.165;x<w;x+=.345)m.box(v(x,.041,0),.338,.027,d*2-.08,tint(plank,.77+r()*.42),M.wood)
  for(let x of [-1,0,1])m.box(v(x*w*.715,H-.19,0),.216,.324,d*2,beam,M.wood)
  for(let s of [-1,1]){
   for(let t of [-1,1])m.box(v(s*(w-.175),H*.5,t*(d-.169)),.194,H,.231,beam,M.wood)
   if(own.bare||glazing())continue;const X=-s*(own.win??(type==='cottage'?1.592:1.746));m.box(v(X,1.553,-d+.1),1.03,1.1,.09,beam,M.wood);for(const q of [-1,1])quarries(m,X+q*.232,1.553,-d+.152,.42,.95,r,true);m.box(v(X,1.553,-d+.16),.06,.96,.05,beam,M.wood)
  }
  if(detail&&!own.fill){barrel(m,v(w+.692,.02,d-.321),1.07);crate(m,v(-w-.671,.02,d-.625))}
  else if(detail&&detail!=='raw'&&!type.startsWith('wood')&&type!=='mill'&&type!=='mere'){barrel(m,v(-w-.75,.02,d-.4),.95);if(type!=='keep')crate(m,v(-w-.8,.02,d-1.5))}
 }
}
function turret(m,x,y,z,radius,H,n,roofed=true,high=false,seed=8,cut=false){
 let rand=rng(seed)
 let base=tint(granite,.78+rand()*.28)
 m.local(at(v(x,y,z)),()=>{
  m.loft([[0,radius*1.21],[H*.17,radius],[H-.86,radius],[H-.368,radius*1.16],[H,radius*1.16]],base,n,M.rock)
  if(roofed){
   let a=radius*3.31
   m.loft([[H,radius*1.31],[H+a*.18,radius*.86],[H+a,.025]],tint(blue,.81+rand()*.43),n,M.metal)
   m.rod(v(0,H+a-.42,0),v(0,H+a+.92,0),.118,.032,brass,5,M.metal)
   if(high)flag(m,.01,H+a+.83,0,1.51,.683,burgundy)
  }
  if(cut)for(let i=0;i<n;i++)m.local(at(v(),(i+.5)*TAU/n),()=>{const q=radius*Math.sin(PI/n)*.985;courses(m,-q,q,H*.17,H-.9,radius*cos(PI/n)+.012,rand,.62,.34,[0x716d82,0x625e74,0x7e788c,0x6a6579,0x575369])})
  if(high)for(let dy of [1.36,H*.492,H-.873])ring(m,v(),radius*1.047,radius*1.047,dy,dy+.21,limestone,n,M.rock)
  for(let j=0;j<n;j++){
   let a=(j+.5)*TAU/n
   m.local(at(v(),a),()=>{
     let w=radius*TAU/n*.42,h=radius*.817
     if(!roofed)m.box(v(0,H+.413,radius*1.048),w*1.34,.92,.41,base,M.rock)
     for(let l=0;l<(high?3:1);l++){
      let r=radius*cos(PI/n)+.035
      let dy=H-h*.7-1.295-l*(h+1.482)
      if(dy<1)continue
      let color=rand()>.76?lantern:0x37313e
      let k=color===lantern?M.glow:M.rock
      m.face(v(-w*.32,dy-h*.455,r),v(w*.32,dy-h*.455,r),v(w*.32,dy+h*.455,r),v(-w*.32,dy+h*.455,r),color,k,Z)
      m.tri(v(-w*.32,dy+h*.453,r),v(w*.32,dy+h*.453,r),v(0,dy+h*.659,r),color,k)
      if(cut&&color===lantern&&l<2)quarries(m,0,dy,r+.012,w*.6,h*.88,rand,true,h*.2)
     }
   })
  }
 })
}
function castle(m,detail){
 let rand=rng(699)
 // Towers climb in several occupied terraces, with a walkable opening below.
 // The keep is hollow: castle.js fills it. A gateway opens in its front.
 for(const s of [-1,1]){m.box(v(s*9.15,3.4,-2.85),13.7,15,.7,basalt,M.rock);m.box(v(s*15.6,3.4,-14),.8,15,23,basalt,M.rock)}
 m.box(v(0,8.05,-2.85),4.7,5.7,.7,basalt,M.rock);m.box(v(0,3.4,-24),32,15,3,basalt,M.rock);m.box(v(0,10.2,-14),32,1.4,23,basalt,M.rock);m.box(v(0,-2.6,-14),32,5,23,basalt,M.rock)
 for(let i=0;i<9;i++){const a=(i+.5)*PI/9;m.local(at(v(2.32*cos(a),3.1+2.3*sin(a),-2.42),0,0,a),()=>m.box(v(),.42,.8,.34,tint(limestone,.92+.1*(i%2)),M.rock))}
 for(let j=0;j<3;j++){
   let w=14-j*3,level=10.44+j*5.4,z=-11-j*4.15
   m.box(v(0,level+3.55,z),w*2,7.7,12,granite,M.rock)
   for(let i=-2;i<=2;i++){
     let x=i*w*.433+rand()*.64
     let H=(j===2&&i===0)?33.7:6.29+(2-abs(i))*4.93+rand()*10.11
     turret(m,x,level,z+(i%2?3.6:5),1.49+rand()*1.294,H,detail?10:7,true,detail||!i,j*65+i)
   }
   if(j<2)for(let s of [-1,1])turret(m,w*s,level-.35,z-3.82,2.61,14.72,8,true,detail,j*25+s)
 }
 for(let s of [-1,1]){
  m.box(v(10.5*s,2.93,0),15.2,8.917,2.941,granite,M.rock)
  m.box(v(s*10.5,7.214,0),15.45,.421,3.61,limestone,M.rock)
  for(let j=0;j<8;j++){
   let x=s*(3.29+j*1.921)
   m.box(v(x,8.06,1.06),1.04,1.47,.829,granite,M.rock)
   if(detail){
    m.box(v(x,3.86,1.475),.322,2.13,.229,basalt,M.rock)
    if(j%2)m.box(v(x,2.41,1.536),.621,6.84,.678,basalt,M.rock)
   }
  }
  turret(m,s*4.5,-1.29,1.279,2.382,14.57,12,true,true,31+s)
  turret(m,s*17.4,-2,.4,2.941,13.456,9,false,detail,s+8)
  if(detail)flag(m,s*4.5-.789,9.97,3.984,1.65,3.861,burgundy)
 }
 m.box(v(0,6.7,.99),6.8,4.4,2.63,granite,M.rock)
 for(let i=0;i<11;i++){
  let a=(i+.5)*PI/11
  m.local(at(v(2.401*cos(a),3.2+2.4*sin(a),2.31),0,0,a),()=>{
    m.box(v(),.72,.642,.494,tint(limestone,.932+.08*sin(i)),M.rock)
  })
 }
 // The portcullis hangs raised in its slot.
 if(detail)for(const y of [4.75,5.6,6.4])m.box(v(0,y,-2.42),4,.1,.16,0x353343,M.metal)
 if(detail)for(let x=-3;x<=3;x++){m.box(v(x*.62,5.5,-2.44),.105,2.2,.155,0x353343,M.metal);m.tri(v(x*.62-.06,4.4,-2.44),v(x*.62+.06,4.4,-2.44),v(x*.62,4.1,-2.44),0x353343,M.metal,Z)}
}
function portal(m,kind,detail){
 let dark=kind=='burial'
 turret(m,0,-.6,-.37,2.207,7.31,12,!dark,detail,dark?23:665,detail)
 let color=dark?0x5ff9e1:0x99cdff
 m.box(v(0,1.256,1.866),1.621,2.62,.364,basalt,M.rock)
 m.box(v(0,1.185,2.084),1.114,2.29,.067,0x28213a,M.rock)
 for(let s of [-1,1]){
   m.box(v(s*.544,1.15,2.136),.091,2.191,.103,color,M.glow)
   m.box(v(s*.827,1.15,2.141),.285,2.28,.394,limestone,M.rock)
 }
 m.tri(v(-.65,2.27,2.145),v(.65,2.27,2.145),v(0,3.23,2.145),color,M.glow)
 for(let s of [-1,1])m.beam(v(s*.82,2.2,2.15),v(0,3.41,2.15),.237,.485,granite,M.rock)
 m.oval(v(0,1.16,2.191),.161,.354,.126,color,7,4,M.glow)
}
export function boardTable(m,p=v()){
 m.local(at(p),()=>{
   for(let j=-2;j<=2;j++)m.box(v(.192*j,.782,0),.189,.09,2.54,tint(plank,1+j*.06),M.wood)
   for(let x of [-.308,.308])for(let z of [-.854,.854])m.box(v(x,.371,z),.124,.739,.158,wood,M.wood)
   m.box(v(0,.263,0),.112,.142,1.984,oak,M.wood);for(const z of [-.854,.854])m.box(v(0,.263,z),.7,.09,.09,oak,M.wood)
 })
}
export function stool(m,p=v(),yaw=0){
 m.local(at(p,yaw),()=>{
  m.rod(v(0,.372,-.061),v(0,.45,-.061),.252,.25,plank,10,M.wood)
  for(let j=0;j<3;j++)m.rod(v(.23*sin(j*2.094),0,.226*cos(j*2.094)-.061),v(.141*sin(j*2.094),.38,.141*cos(j*2.094)-.061),.044,.048,oak,6,M.wood)
 })
}
function kitchenFurniture(m){
 // Stone fire ring, iron support, food preparation board, stools.
 const p=firePit
 m.local(at(v(p.x,0,p.z)),()=>{
  for(let j=0;j<11;j++){
   let a=TAU*j/11
   m.local(at(v(.444*sin(a),.116,.444*cos(a)),a),()=>m.box(v(),.249,.236,.21,tint(granite,.87+.144*sin(j)),M.rock))
  }
  for(let s of [-1,1]){
   m.rod(v(.334*s,0,-.272),v(.334*s,.439,-.272),.026,.021,basalt,6,M.metal)
   m.rod(v(.334*s,0,.272),v(.334*s,.439,.272),.026,.021,basalt,6,M.metal)
   m.box(v(0,.451,.196*s),.795,.047,.053,0x383038,M.metal)
   m.rod(v(-.32,.096,.174*s),v(.273,.15,-.173*s),.078,.065,wood,7,M.wood)
  }
  m.append(prop('pot'),at(v(0,.466,0)))
 })
 if(!drop(m,'board',v(table.x,0,table.z)))boardTable(m,table)
 if(!drop(m,'jug',v(table.x+.11,.83,table.z+.005)))m.append(prop('jug'),at(v(table.x+.11,.83,table.z+.005)))
 if(!drop(m,'loaf',v(table.x-.19,.83,table.z+.037)))m.append(prop('bread'),at(v(table.x-.19,.83,table.z+.037)))
 for(let seat of seats)if(!drop(m,'stool',v(seat.x,0,seat.z),seat.yaw))stool(m,v(seat.x,0,seat.z),seat.yaw)
 barrel(m,v(6.43,0,6.84),.94);crate(m,v(6.32,0,8.05),.762)
}
function worksite(m,n,raising=false){
 const w=2.157,d=1.63
 const include=i=>raising?n===i:n>=i
 const part=i=>{m.bone(raising?i:0)}
 if(!raising){
   if(n<10){
    m.local(at(v(-1.37,0,1.757),-half),()=>trestle(m,0,0))
    // Lashed mast and tension stays. The hauling line is next to the bench.
    const mast=v(2.56,0,2.022),head=add(mast,v(0,5.92,0))
    m.rod(mast,head,.121,.078,oak,9,M.wood)
    for(let i=0;i<5;i++){
      const h=5.26+i*.105
      m.rod(add(mast,v(0,h,0)),add(mast,v(0,h+.051,0)),.097,.097,0x936527,8,M.wood)
    }
    for(let foot of [v(2.73,0,-1.43),v(2.58,0,3.57)]){
      let brace=add(mast,v(0,2.73,0))
      m.rod(foot,brace,.075,.057,plank,7,M.wood)
      m.rod(foot,head,.016,.016,0x826440,6,M.wood)
    }
    let end=v(-1.36,5.413,1.829)
    m.beam(add(mast,v(0,5.411,0)),end,.13,.102,wood,M.wood,UP)
    m.rod(end,head,.023,.023,hideRope,6,M.wood)
    m.rod(v(-1.37,5.413,1.85),v(-1.37,.986,1.834),.017,.017,hideRope,7,M.wood)
    m.rod(v(-1.37,.891,1.834),v(-1.37,1.019,1.834),.034,.034,0x85562f,7,M.wood)
    m.rod(v(-1.37,5.407,1.793),v(-1.37,5.407,1.888),.139,.139,brass,10,M.metal)
   }else m.local(at(v(-2.92,0,2.54),-half),()=>trestle(m,0,0))
   for(let x of [-w,w])for(let z of [-d,d]){
    m.box(v(x,.117,z),.494,.282,.412,granite,M.rock)
    if(n<2)m.rod(v(x,.146,z),v(x,.645,z),.047,.033,oak,6,M.wood)
   }
 }
 if(include(1)){
  for(let i=0;i<18;i++){
    part(i)
    m.box(v(-w+.121+i*.241,.108,0),.238,.178,d*2,tint(plank,.93+.117*sin(i*2.9)),M.wood)
  }
 }
 if(include(2)){
   let k=0
   for(let x of [-w,w])for(let z of [-d,d]){
     part(k++);m.box(v(x,1.4,z),.206,2.73,.206,wood,M.wood)
   }
   for(let s of [-1,1]){part(k++);m.box(v(s*.706,1.366,d),.15,2.635,.175,wood,M.wood)}
 }
 if(include(3)){
   let k=0
   for(let s of [-1,1]){part(k++);m.box(v(s*w,2.654,0),.27,.25,2*d+.21,oak,M.wood)}
   for(let s of [-1,1]){part(k++);m.box(v(0,2.654,s*d),w*2+.26,.25,.267,oak,M.wood)}
 }
 for(let j=0;j<10;j++){
   const height=.319+j*.235
   part(j)
   if(include(4))m.rod(v(-w,height,-d),v(w,height,-d),.132,.132,tint(plank,.755+.22*sin(j)),8,M.wood)
   for(let s of [-1,1]){
     if(include(5))m.rod(v(s*w,height,-d-.14),v(s*w,height,d+.14),.133,.133,tint(plank,.93+.11*cos(j)),8,M.wood)
     if(include(6))m.rod(v(.741*s,height,d),v(w*s,height,d),.13,.13,tint(plank,.826+.15*sin(j)),8,M.wood)
   }
 }
 if(include(7)){
   let j=0
   for(let z of [-d,0,d])for(let s of [-1,1]){part(j++);m.beam(v(s*(w+.32),2.51,z),v(0,4.762,z),.162,.21,wood,M.wood)}
 }
 if(include(8)){
   part(0);m.box(v(0,4.64,0),.21,.31,2*d+.61,oak,M.wood)
   for(let s of [-1,1]){
    part(s<0?1:2);m.tri(v(-w,2.64,d*s),v(w,2.64,d*s),v(0,4.611,d*s),plaster,M.rock)
   }
 }
 if(include(9)){part(0);roof(m,w+.314,d+.37,2.632,2.15,0xa06c2b,true,21)}
 if(include(10)){
   part(0);glass(m,-1.37,1.445,d+.111,.673,.95,wood,true)
   flowerBox(m,-1.37,.734,d+.363,.831,rng(61))
   part(1);m.box(v(1.07,2.193,d+.32),.083,.118,.655,oak,M.wood)
   hanging(m,v(1.08,1.77,d+.542))
   part(2);m.box(v(-1.21,3.788,-.666),.489,1.535,.547,granite,M.rock)
   m.rod(v(0,2.623,d+.107),v(0,4.62,d+.107),.077,.064,oak,7,M.wood)
   for(let s of [-1,1])m.beam(v(s*1.501,2.66,d+.088),v(0,3.88,d+.085),.123,.123,wood,M.wood)
   glass(m,0,3.245,d+.163,.436,.504,oak,true)
   chamfer(m,v(0,.081,d+.251),1.611,.189,.479,.088,plank,M.wood)
   m.box(v(-1.21,4.55,-.666),.615,.16,.661,basalt,M.rock)
 }
}
const hideRope=0x9c733e
const ropeMesh=new Mesh().rod(v(),UP,.016,.016,hideRope,6,M.wood).pack()
const stages=[0,18,6,4,10,10,10,6,3,1,3]
const staged=new Map()
function hoisting(r,hoist,time){
 let n=hoist.stage,u=clamp((time-hoist.start)/hoist.duration),count=stages[n]
 if(!staged.has(n)){
  let m=new Mesh();worksite(m,n,true);staged.set(n,m.pack())
 }
 let frame=at(site,half),bones=[]
 for(let j=0;j<count;j++){
   let f=smooth(.06,.88,clamp((u-.1)*1.39)*(count*.574+1)-j*.574)
   let part
   if(f<=0)part=at(v(0,-40,0))
   else if(n===2){
     let from=at(v(0,.14,0),0,0,(j<2?-1:1)*1.46*(1-f))
     part=mul(from,at(v(0,-.14,0)))
     // Pivot each upright on its own socket.
     let x=j<2?-2.157:j<4?2.157:(j===4?-.706:.706)
     part=mul(at(v(x,0,0)),mul(part,at(v(-x,0,0))))
   }else if(n===1)part=at(v(0,(1-f)*.47,.91*(1-f)),0,.29*(1-f))
   else if(n>=4&&n<=6)part=at(v(0,(1-f)*.594,.087*(1-f)))
   else part=at(v(0,(1-f)*(n===9?.77:1.2),0),0,0,(1-f)*.057)
   bones.push(mul(frame,part))
 }
 r.draw(staged.get(n),bones,add(site,v(0,2.58,0)),5)
 let t=smooth(.051,.517,u),across=smooth(.31,.671,u),drop=smooth(.68,.93,u)
 let height=[0,.3,2.6,2.73,2.45,2.45,2.45,4.56,4.68,4.89,4.34][n]
 let load=v(-5.083-across*1.74,.897+(max(3.27,height+.21)-.897)*t,5.17-across*1.36)
 load.y=lerp(load.y,height,drop)
 let arm=v(-5.011,5.41,5.17),anchor=v(load.x,5.43,load.z)
 let rope=(a,b)=>r.draw(ropeMesh,align(a,b),a,6)
 if(across>.001)rope(arm,anchor)
 let hang=add(load,v(0,.261,0))
 if(u<.98){
  rope(anchor,hang)
  let len=(hoist.timber?.len||1.8)*.5,direction=v(-sin(half*across),0,cos(half*across))
  for(let s of [-1,1])rope(hang,add(load,scale(direction,len*.61*s)))
  let offset=scale(direction,len)
  r.draw(logMesh(),logTransform(sub(load,offset),add(load,offset),hoist.timber?.rad||.111),load,len+.31)
 }
}
function bridge(m){
 for(let j=0;j<31;j++){
  let y=.083+.197*sin(PI*j/30),z=-29.37+j*.341
  m.box(v(0,y,z),4.14,.122,.333,tint(plank,.92+.16*cos(j*51)),M.wood)
  if(j%5==0)for(let s of [-1,1]){
   m.rod(v(s*1.98,-1.926,z),v(s*1.98,y+1.246,z),.143,.127,wood,7,M.wood)
   if(j<30)m.beam(v(s*1.98,y+.967,z),v(s*1.98,.967+.083+.197*sin(PI*(j+5)/30),z+1.706),.127,.159,wood,M.wood,UP)
   if(j%15==0)hanging(m,v(s*1.98,y+1.22,z),.93)
  }
 }
}

function trestle(m,x,z){
 for(let j of [-1,1]){
   let u=z+j*.611
   for(let d of [-1,1]){
     m.beam(v(x+.203*d,.028,u),v(x-.107*d,.889,u),.075,.096,wood,M.wood)
   }
   m.box(v(x,.744,u),.429,.091,.113,oak,M.wood)
   m.rod(v(x,.59,u-.078),v(x,.59,u+.078),.031,.031,brass,7,M.metal)
 }
 m.box(v(x,.426,z),.081,.095,1.481,plank,M.wood)
}
function scenery(m){
 // Rack, fence and farm props.
 m.local(at(rack),()=>{
  for(let s of [-1,1]){
   m.box(v(0,.152,s*.646),1.03,.18,.131,wood,M.wood)
   for(let j of [-1,1])m.box(v(.489*j,.444,s*.646),.104,.911,.122,wood,M.wood)
  }
 })
 for(let [x,z,dx,dz,n] of [[-1.94,1.31,0,-1.45,3],[2.71,-4.64,0,-1.42,4],[2.67,12.78,1.42,0,4],[-5.64,-9.42,-1.43,0,4],[2.61,17.91,0,1.926,4]]){
  for(let j=0;j<n;j++){
   let p=v(x+dx*j,0,z+dz*j)
   m.box(add(p,v(0,.581,0)),.126,1.316,.147,wood,M.wood)
   if(j<n-1)for(let h of [.393,.917])m.beam(add(p,v(0,h,0)),add(p,v(dx,h-.018,dz)),.082,.121,plank,M.wood,UP)
  }
 }
 let sign=v(-2.99,0,9.34)
 m.box(add(sign,v(0,1.24,0)),.117,2.47,.123,oak,M.wood)
 for(let i=0;i<3;i++){
   let f=i==1?1:-1;let a=add(sign,v(0,2.123-i*.311,.097))
   m.box(a,1.042,.244,.063,plank,M.wood)
   m.tri(add(a,v(f*.51,.131,.02)),add(a,v(f*.709,0,.02)),add(a,v(f*.51,-.131,.02)),plank,M.wood,Z)
   m.box(add(a,v(0,0,.041)),.63,.024,.02,brass,M.metal)
 }
}
export function aabb(id,x,z,w,d,y0,y1){
 return {id,x,z,minX:x-w*.5,maxX:x+w*.5,minZ:z-d*.5,maxZ:z+d*.5,y0,y1}
}
// Static geometry is immutable once packed. The title, game and activity cameras
// can share it without sharing the actors, food, construction stage or colliders.
const models=new Map()
// How far away a window can be looked through. The lightest settings keep the
// old painted glow, which costs nothing.
const clearTo=r=>r.p.detail<.6?0:12.5*min(1.1,r.p.detail)
function model(key,generate){
 let packed=models.get(key)
 if(!packed){packed=gather(generate);models.set(key,packed)}
 return packed
}
// A house seen from far away: walls, gables, roof, stack and lit windows, in its
// own measures and colours. It stands in for some three thousand triangles.
function silhouette(type){
 return model('far/'+type,()=>{
  const m=new Mesh(),q=rooms[type],{w,d,H,R}=q,U=q.U||q.loft||0,E=H+U,D=d+(U?.5:0),wall=q.colour,tile=q.roof,o=.45
  m.box(v(0,H/2,0),2*w+.1,H,2*d+.1,tint(wall,.94),M.rock);if(U)m.box(v(0,(H+E)/2,0),2*w+.1,E-H,2*D+.1,wall,M.rock)
  for(const s of [-1,1]){m.tri(v(-w,E,s*D),v(w,E,s*D),v(0,E+R,s*D),tint(wall,1.03),M.rock,v(0,0,s));m.face(v(s*(w+o),E-o*R/w,-D-o),v(s*(w+o),E-o*R/w,D+o),v(0,E+R+.14,D+o),v(0,E+R+.14,-D-o),tint(tile,s>0?1:.9),M.wood,v(s*R,w,0).normalize())
   for(const e of [-1,1])m.local(at(v(0,0,0),s>0?0:PI),()=>m.view(e*w*.6,1.6,d+.08,.9,1))
   m.box(v(0,E-.02,s*(D+.06)),2*w+.1,.18,.08,0x4b2f20,M.wood)}
  m.box(v(0,1.1,d+.08),1.1,2.2,.06,q.door||0x5b3a24,M.wood);if(q.smoke||q.hearth||q.U)m.box(v(.12,E+R*.8,-d+.5),.6,R*.9,.6,0x8a5040,M.rock)
  return m.pack()
 })
}
export class Buildings{
 constructor(terrain){
  this.land=terrain;this.s=terrain.s;this.doors={};this.objects=[];this.boxes=[];this.interactions=[]
  this.land.rooms=this.rooms=[]
  for(let def of settlements[terrain.zone])this.add(def)
  if(terrain.zone===1){
   for(const p of piers)this.boxes.push({id:'pier',...aabb('pier',p.x,p.z,1.34,1.34,-1,9)})
   for(const s of [-1,1])this.boxes.push(aabb('gate',s*7.76,gateZ,10.96,1.24,-2,9),aabb('sentinel',s*4.98,gateZ+2.1,1.1,1.05,-1,3.6))
  }
  if(!terrain.zone){
   this.fixed('gallows',m=>scaffoldModel(m,this.land),v(JUDGE.x,0,JUDGE.z),7,at(v(JUDGE.x,this.land.base(JUDGE.x,JUDGE.z),JUDGE.z)));{const o=this.objects[this.objects.length-1];o.mid=v(JUDGE.x,this.land.base(JUDGE.x,JUDGE.z)+2,JUDGE.z)}this.boxes.push(...scaffoldBoxes(this.land));this.interactions.push({id:'board',title:'The king’s board',x:JUDGE.x+1.99,y:this.land.base(JUDGE.x+1.9,JUDGE.z-5.1)+1.65,z:JUDGE.z-5.1,rad:.7})
   this.fixed('ward',m=>{wardBlocks.length=0;crags(m,this.land,(...q)=>wardBlocks.push(q))},v(0,26,-62),40);for(const q of wardBlocks)this.boxes.push(aabb(...q));{const o=this.objects[this.objects.length-1];o.keep=true;o.far=model('fixture/wardfar',()=>{const m=new Mesh();farCrags(m,this.land);return m.pack()})}
   this.fixed('lane',laneYard,v(-82,3,22),28);this.objects[this.objects.length-1].far=model('fixture/lanefar',()=>{const m=new Mesh();laneYard(m,true);return m.pack()});this.fixed('inndoor',innThings,v(6,1,2),6);{const h=[[9,1],[19,-1],[29.5,1],[41,-1]];for(const [z,s] of h){const x=-82+1.6*sin((z-10)*.12)+s*3.1;this.boxes.push(aabb('lane',x,z,.3,.3,0,4))}}
   this.fixed('camp',kitchenFurniture,v(4.53,1,6.42),4)
   this.fixed('river',bridge,v(0,0,-24),7)
   this.fixed('river',bridge,v(150,0,-24),7,at(v(150,0,0)))
   this.fixed('river',bridge,v(84,0,-24),7,at(v(84,0,0)))
   for(const s of [-1,1])this.boxes.push(aabb('bridge',84+1.98*s,-24.25,.173,10.42,-1,1.28))
   this.fixed('farmyard',farmYard,v(66,2,18),24);this.fixed('jetty',shoreYard,v(79,2.6,-56),5)
   for(const [x,z,a,b] of [[69.5,27.5,25,.13],[61.9,20,9.9,.13],[77.1,20,9.9,.13],[57,23.75,.13,7.5],[82,23.75,.13,7.5],[61,26,2.3,.7],[52,3.4,1.7,2.5],[70,10.4,.3,.3]])this.boxes.push(aabb('yard',x,z,a,b,1,2.75))
   this.fixed('highyard',highYard,v(HIGH.x-2,HIGH.y+.5,HIGH.z+2),20);this.fixed('lair',lairModel,v(LAIR.x,LAIR.y+1.5,LAIR.z),6);this.boxes.push(aabb('lair',LAIR.x,LAIR.z-1.9,7.2,3.8,LAIR.y-1,LAIR.y+4));this.fixed('highpoles',highPoles,v(HIGH.x,HIGH.y+1.5,HIGH.z-1),13)
   for(const [x,z,a,b] of [[-139,-116,8,.13],[-141,-122,4,.13],[-136,-122,2,.13],[-143,-119,.13,6],[-135,-119,.13,6],[-141,-118,1.8,.7],[-122.4,-122.2,1.1,.7],[-123.5,-132.5,1.5,1.9],[HIGHFIRE.x,HIGHFIRE.z,2,2]])this.boxes.push(aabb('yard',x,z,a,b,HIGH.y-1,HIGH.y+(a===2&&b===2?.7:1.2)))
   for(const [x,z] of poles)this.boxes.push(aabb('pole',x,z,.24,.24,HIGH.y-1,HIGH.y+2.8))
   this.fixed('market',marketModel,v(155,2,2),22)
   this.fixed('quayside',quayModel,v(176,1,8),24)
   for(const [id,x,z,a,b,h] of [['stall',156.6,8.7,2.7,1.7,2.4],['stall',152.4,8.7,2.7,1.7,2.4],['fire',brazier.x,brazier.z,.94,.94,2.1],['rack',156.5,-9.4,3.9,.5,2],['rack',156.5,-12.2,3.9,.5,2],['hull',159.6,22.5,3.6,3.6,1.9],['crates',159.4,-5.6,2.5,2.4,1.7],['crane',docks[0].x0+3.4,docks[0].z0-1.1,.4,.4,5]])this.boxes.push(aabb(id,x,z,a,b,-3,h+.6))
   for(const s of [-1,1])this.boxes.push(aabb('bridge',150+1.98*s,-24.25,.173,10.42,-1,1.28))
   this.fixed('tools',scenery,v(0,0,6),25)
   this.boxes.push(aabb('pot',4.12,4.93,1.08,1.06,0,1.04),
    aabb('timber',rack.x,rack.z,1.02,1.58,0,.91))
   for(let s of [-1,1])this.boxes.push(aabb('bridge',1.98*s,-24.25,.173,10.42,-1,1.28))
   for(let [x,z,w,d] of [[-1.94,-.14,.11,3],[2.71,-6.77,.11,4.4],[4.84,12.78,4.38,.11],[-7.78,-9.42,4.5,.11],[2.61,20.8,.11,5.9]]){
    this.boxes.push(aabb('palisade',x,z,w,d,0,1.04))
   }
   this.fixed('drains',m=>drainWorks(m,this.land),v(0,0,-6),18);this.boxes.push(aabb('sluice',SLUICE.x,SLUICE.z,.6,.6,-.5,1.1))
   this.interactions.push({id:'sluice',title:'Sluice wheel',x:SLUICE.x,y:1,z:SLUICE.z,rad:.7},{id:'rack',title:'Timber rack',x:rack.x,y:.67,z:rack.z,rad:.86},
    {id:'stew',title:'Stew pot',x:firePit.x,y:.83,z:firePit.z,rad:.53},
    {id:'meal',title:'Oak table',x:table.x,y:.86,z:table.z,rad:1},
    {id:'sign',title:'Signpost',x:-2.99,y:1.56,z:9.34,rad:.61})
   this.lodge()
   this.s.hollow??={stage:[4,0,0,0],work:0}
   for(let i=0;i<plots.length;i++)this.raise(i)
   this.fixed('academy',m=>academyGrounds(m,false),v(ACADEMY.x,18,ACADEMY.z),46);{const o=this.objects[this.objects.length-1];o.keep=true;o.far=model('fixture/academyfar',()=>{const m=new Mesh();academyGrounds(m,true);return m.pack()})}academyBoxes((id,x,z,a,b,y0,y1)=>this.boxes.push(aabb(id,x,z,a,b,y0,y1)))
   this.add({id:'school',x:SCHOOL.x,z:SCHOOL.z,angle:-half,type:'school',title:'The Glass School'});this.objects[this.objects.length-1].plot=true
   this.fixed('schoolyard',schoolYard,v(PRACTICE.x,18,PRACTICE.z+4),16);this.fixed('stones',stoneRing,v(RING.x,2,RING.z),8);this.fixed('isle',isleModel,v(ISLE.x,3.4,ISLE.z),4)
   for(let i=0;i<7;i++){const a=i*TAU/7+.2;this.boxes.push(aabb('stone',RING.x+sin(a)*5,RING.z+cos(a)*5,.9,.9,0,4))}
   for(let i=0;i<4;i++){const a=PI/4+i*half;this.boxes.push(aabb('brazier',PRACTICE.x+sin(a)*5,PRACTICE.z+cos(a)*5,.6,.6,17,18.55))}
   for(const z of [-3.4,0,3.4])this.boxes.push(aabb('target',PRACTICE.x-(z?7.6:8.2),PRACTICE.z+z,.35,1.2,17,19.5));for(const s of [-1,1])this.boxes.push(aabb('lamp',SCHOOL.x-10.2,SCHOOL.z+s*3.4,1.1,1.1,17,19))
  }
 }
 // Newhollow. A finished house is a house like any other. Until then the plot
 // holds a model of how far the work has come.
 raise(i){
  const p=plots[i],q=this.s.hollow.stage,n=q[i],now=q.findIndex(x=>x<STAGES),done=q.filter(x=>x>=STAGES).length
  const mine=o=>o.id!==p.id&&o.id!=='hollow'&&o.id!=='raising'
  for(const k of ['objects','boxes','interactions'])this[k]=this[k].filter(mine)
  this.land.rooms=this.rooms=this.rooms.filter(o=>o.id!==p.id)
  if(n>=STAGES){this.add(p);this.objects[this.objects.length-1].plot=true}
  else if(n>0){
   const {w,d}=rooms[p.type],mat=at(v(p.x,this.land.ground(p.x,p.z)-.011,p.z),p.angle),m=model('raising/'+p.type+n,()=>{const out=new Mesh();raising(out,p.type,n,model('raw/'+p.type,()=>{const q=new Mesh();glazed(rooms[p.type],()=>(cabin(q,p.type,'raw'),q));punch(q,q.panes);q.glass=null;return q.pack()}));return out.pack()}),far=model('raising/'+p.type+n+'far',()=>{const out=new Mesh();raising(out,p.type,n,model('rough/'+p.type,()=>{const q=new Mesh();cabin(q,p.type,false);return q.pack()}),false);return out.pack()})
   const o={id:p.id,near:m,far,mat,mid:xf(mat,v(0,3,0)),radius:8.5,plot:true,key:'raising/'+p.type+n};this.objects.push(o);source(o.key,{kind:'wood',near:()=>m,size:1.15,w,d})
   const swap=abs(sin(p.angle))>.95,wall=(x,z,a,b,y1)=>{const c=xf(mat,v(x,0,z));this.boxes.push(aabb(p.id,c.x,c.z,swap?b:a,swap?a:b,c.y-1,c.y+y1))}
   wall(w+1.75,.3,1.2,4.6,1)
   if(n>=5){const top=n===5?1.4:3;for(const s of [-1,1]){wall(s*w,0,.288,2*d,top);wall(s*(w+.724)*.5,d,w-.678,.258,top)}wall(0,-d,2*w,.25,top)}
   if(n>=3&&n<5)for(const x of [-w,w])for(const z of [-d,d])wall(x,z,.2,.2,2.6)
  }
  if(now>=0){const p=plots[now],{w}=rooms[p.type],c=xf(at(v(p.x,this.land.ground(p.x,p.z),p.z),p.angle),v(w+1.3,.75,1.4));this.interactions.push({id:'raising',title:q[now]?'Timber for the new house':'A marked plot',x:c.x,y:c.y,z:c.z,rad:1})}
  // The green, the camp and what the village has added since.
  this.fixed('hollow',m=>hollowYard(m,done),v(HOLLOW.x,HOLLOW.y+1,HOLLOW.z),22,undefined,'hollow'+done)
  const y=HOLLOW.y,yard=(x,z,a,b,h)=>this.boxes.push(aabb('hollow',x,z,a,b,y-1,y+h));yard(HOLLOW.x,HOLLOW.z,1.5,1.5,.6)
  if(done<4){[[-43.6,14.6],[-47.2,12.2],[-41.8,18]].slice(0,4-done).forEach(([x,z])=>yard(x,z,1.7,1.7,1.3));yard(-57,13.6,2.4,1.9,2.2)}else yard(-43.6,14.6,.5,.5,.5)
  if(done>=1)yard(-47.4,27.6,1.7,1.7,1);if(done>=2)yard(-65.4,30.5,.2,5,.8);if(done>=3)yard(-38.4,23.1,.6,4.2,1)
  this.doors.camp=v(-46.4,y,17)
  this.revision=(this.revision||0)+1
 }
 fixed(id,fn,mid,radius,mat,key=id){
  const m=model('fixture/'+key,()=>{const mesh=new Mesh();fn(mesh);return mesh.pack()})
  // Bridges carry the roads, so they stay. All else that stands can fall.
  const land=this.land,own=id==='river'?null:'fixture/'+key;if(own)source(own,{near:()=>m,size:1.1,kind:kindOf({id}),base:(x,z)=>land.ground(x,z)})
  this.objects.push({near:m,far:m,mid,radius,id,mat,key:own,fixture:true})
 }
 add(b){
  let {x,z,angle,type,id}=b,y=this.land.ground(x,z),p=v(x,y-.011,z),mat=at(p,angle)
  const box=(px,pz,w,d,top=3.5,base=-1)=>{
   let q=xf(mat,v(px,0,pz)),swap=abs(sin(angle))>.95
   this.boxes.push(aabb(id,q.x,q.z,swap?d:w,swap?w:d,y+base,y+top))
  }
  let door=0
  if(type=='castle'){
    for(let s of [-1,1])box(10*s,1,15.5,5.5,12,-5)
    for(let s of [-1,1]){box(s*9.2,-2.85,13.8,.8,35,-6);box(s*15.4,-14,1.2,23,35,-6)}box(0,-23.6,32,3.6,35,-6);door=2.28
    this.room(id,'court',at(xf(mat,v(0,0,-12.7)),angle),angle)
  }else if(type==='school'){
   const {w,d,gate}=rooms.school;for(const s of [-1,1]){box(s*w,0,.5,2*d+.4,8);box(s*(w+gate/2)/2,d,w-gate/2,.5,8);for(const e of [-1,1])box(s*(w+1.1),e*(d+1),2.3,2.3,14)}box(0,-d,2*w,.5,8);door=d+.4;this.room(id,type,mat,angle)
  }else if(type=='tower'){box(0,0,4.21,4.17,8);door=2.174}
  else if(type==='lamp'){box(0,0,4.7,4.7,15);box(2.9,-1.4,2.7,2.7,4);door=2.6}
  else if(rooms[type].walls){for(const [px,pz,a,b,top,base] of rooms[type].walls)box(px,pz,a,b,top,base);door=rooms[type].d+.16;if(rooms[type].U)upperBoxes(rooms[type],(px,pz,w,d,y0,y1)=>box(px,pz,w,d,y1,y0));this.room(id,type,mat,angle);if(type==='lion')this.room(id+'vault','vault',at(xf(mat,v(4,-2.6,-6.5)),angle),angle)}
  else{
    let {w,d}=rooms[type]
    for(let s of [-1,1]){
      box(s*w,0,.288,2*d);box(s*(w+.724)*.5,d,w-.678,.258)

    }
    box(0,-d,2*w,.25);door=d+.16
    if(rooms[type].U)upperBoxes(rooms[type],(px,pz,w,d,y0,y1)=>box(px,pz,w,d,y1,y0))
    if(rooms[type].tall)for(const s of [-1,1]){box(s*w,0,.5,2*d+.4,12.4);box(0,s*d,1,.4,12.4,2.6)}
    if(type==='mill')for(let i=0;i<8;i++){const a=(i+.5)*TAU/8;if(cos(a)<.9)box(sin(a)*2.85,cos(a)*2.85,1.1,1.1,7)}
    this.room(id,type,mat,angle)
  }
  let hotspot=xf(mat,v(0,1.274,door))
  this.doors[id]=xf(mat,v(0,0,door+.62))
  this.interactions.push({...b,x:hotspot.x,y:hotspot.y,z:hotspot.z,rad:1.13})
  const make=detail=>model((type==='tower'?id:type)+'/'+detail,()=>{
    let m=new Mesh()
    if(type=='tower')portal(m,id,detail)
    else if(type==='hospital')hospitalShell(m,detail)
    else if(rooms[type]?.keepAll)academyShell(m,type,detail)
    else if(rooms[type]?.lane){if(detail&&type!=='chapel'){glazed(rooms[type],()=>(laneShell(m,type,detail),m));punch(m,m.panes);garrets(m,type,rooms[type],m.panes)}else laneShell(m,type,detail)}
    else if(type==='lamp')towerModel(m,detail)
    else if(type==='school'){if(detail){glazed(rooms.school,()=>(schoolHouse(m,true,turret),m));punch(m,m.panes)}else schoolHouse(m,false,turret)}
    else if(type=='castle'){if(detail){glazed({H:-999,w:0,d:0},()=>(stronghold(m,detail),m));punch(m,m.panes,.5)}else stronghold(m,detail);hollowOut(m);if(detail)garrets(m,type,{},m.panes)}
    else if(detail&&rooms[type]){glazed(rooms[type],()=>(cabin(m,type,detail),m));punch(m,m.panes);garrets(m,type,rooms[type],m.panes)}
    else cabin(m,type,detail)
    return m.pack()
  })
  let keep=type=='castle'||type==='lamp'||type==='school'||!!rooms[type]?.keepAll
  this.objects.push({id,type,near:make(true),far:make(false),mat,mid:rooms[type]?.keepAll?add(p,v(0,7,0)):type==='school'?add(p,v(0,11,0)):keep?type==='lamp'?add(p,v(0,8,0)):add(p,v(0,20,-10)):add(p,v(0,rooms[type]?4.4:3,0)),radius:type==='ahall'?18:rooms[type]?.keepAll?13:type==='school'?17:type==='lamp'?11:keep?39:rooms[type]?.tall?13:type==='mill'?12:type==='hospital'?12.5:rooms[type]?8.2:6.8,keep})
  const o=this.objects[this.objects.length-1],R=rooms[type],inner=type==='castle'?'court':R&&type;o.key=type==='tower'?id:type
  source(o.key,{kind:stuff[type],near:()=>o.near,far:()=>o.far,glass:()=>o.near.glass,room:inner?()=>this.interior(inner):null,shift:type==='castle'?at(v(0,0,-12.7)):null,size:type==='castle'?2.7:type==='school'?1.9:keep||type==='tower'||R?.tall?1.6:1.15,w:type==='castle'||type==='tower'||type==='lamp'?0:R?.w,d:type==='castle'||type==='tower'||type==='lamp'?0:R?.d,H:type==='castle'||!R?0:R.H,reach:type==='lion'?1.7:1})
 }
 room(id,type,mat,angle){
  const {w,d,H,R,solids,items}=rooms[type],swap=abs(sin(angle))>.95
  const atRoom=(x,y,z)=>xf(mat,v(x,y,z)),mid=atRoom(0,1.27,0)
  const room={id,type,mid,mat,front:xf(mat,v(0,1.27,1)).sub(mid),floor:atRoom(0,type==='lodge'?.198:.056,0).y,hx:swap?d:w,hz:swap?w:d,
   lamp:atRoom(0,rooms[type].lampY||min(2.55,H-.526),.401),fire:atRoom(...(rooms[type].firePos||[0,.826,-d+.824])),
   chimney:atRoom(.12,(rooms[type].tall||H+(rooms[type].U||0)+R)+1.2,-d+.514)}
  room.lampK=rooms[type].lampK||1;if(rooms[type].chimneyAt)room.chimney=atRoom(...rooms[type].chimneyAt);if(rooms[type].link)room.link=type==='vault'?id.replace('vault',''):id+'vault'
  if(type==='lodge'){room.chimney=atRoom(-1.21,4.67,-.666);room.lamp=atRoom(1.159,1.287,-.771)}
  if(type==='hall')room.fire=atRoom(-1.571,1.316,-.667)
  this.rooms.push(room);this.land.roomList=null
  for(let [x,z,a,b,top,base=0,step] of solids){
   const p=atRoom(x,0,z)
   const solid=aabb(id,p.x,p.z,swap?b:a,swap?a:b,p.y+base,p.y+top)
   solid.furniture=true;if(step)solid.step=true
   this.boxes.push(solid)
  }
  for(let [key,title,x,y,z,rad] of items){
   let p=atRoom(x,y,z)
   this.interactions.push({id:key,title,x:p.x,y:p.y,z:p.z,rad,room})
  }
 }
 // The furnished room of a building, with its loose things listed beside it.
 interior(type,far=false,plain=false){const near=models.get(type==='lodge'?'lodge/10':type+'/true');return model('room/'+type+far+(plain?'plain':''),()=>furnished(type,far,!plain&&near?.panes?.length?near.panes:null))}
 panesOf(room){return models.get(room.type==='lodge'?'lodge/10':room.type+'/true')?.panes}
 nearest(eye){
  let nearest=null,best=308
  for(let room of this.rooms){
   if(room.fallen)continue
   if(room.link&&abs(eye.x-room.mid.x)<room.hx&&abs(eye.z-room.mid.z)<room.hz)return room
   let d=(room.mid.x-eye.x)**2+(room.mid.z-eye.z)**2
   if(d<best){nearest=room;best=d}
  }
  return nearest
 }
 tallRoom(room){return !!rooms[room.type].custom}
 // Opaque walls and windows leave a single portal. Reject the surroundings
 // only when a whole door rectangle falls outside a camera plane.
 enclosed(r){
  // Upstairs r.room is a copy with a lamp of its own (view.js). Everything else compares the room itself.
  const room=r.room&&this.rooms.find(o=>o.id===r.room.id)
  if(!room)return null
  if(room.breached)return null
  const shut=room.door&&abs(room.door.open)<.02
  const eye=r.cam.position,dx=abs(eye.x-room.mid.x),dz=abs(eye.z-room.mid.z)
  if(dx>=room.hx-.17||dz>=room.hz-.17||eye.y<room.floor||eye.y>room.floor+(rooms[room.type].custom?7:2.54))return null
  if(this.panesOf(room)&&clearTo(r)&&this.panesOf(room).some(q=>(!q.loft||rooms[room.type].U)&&r.visible(xf(room.mat,q.c),.62)))return null
  if(shut)return room
  const center=room.mid.clone().addScaledVector(room.front,rooms[room.type].d)
  const sx=abs(room.front.z)*.931,sz=abs(room.front.x)*.931
  for(let plane of r.view.planes){
    const n=plane.normal
    if(plane.distanceToPoint(center)+abs(n.x)*sx+abs(n.y)*1.422+abs(n.z)*sz<-.015)return room
  }
  return null
 }
 lodge(){
  let n=this.s.lodge
  this.stage=n;this.boxes=this.boxes.filter(b=>b.id!='lodge')
  this.objects=this.objects.filter(o=>o.id!='lodge')
  this.land.rooms=this.rooms=this.rooms.filter(o=>o.id!=='lodge')
  this.interactions=this.interactions.filter(o=>o.room?.id!=='lodge')
  if(n>=10){this.room('lodge','lodge',at(site,half),half);this.refit?.()}
  const m=model('lodge/'+n,()=>{let siteMesh=new Mesh();if(n>=10){glazed(rooms.lodge,()=>(worksite(siteMesh,n),siteMesh));punch(siteMesh,siteMesh.panes);garrets(siteMesh,'lodge',rooms.lodge,siteMesh.panes)}else worksite(siteMesh,n);return siteMesh.pack()})
  this.objects.push({id:'lodge',mid:add(site,v(0,2,0)),radius:4,mat:at(site,half),near:m,far:m,key:'lodge/'+n,type:n>=10?'lodge':undefined})
  source('lodge/'+n,{kind:'wood',near:()=>m,room:n>=10?()=>this.interior('lodge'):null,size:1.05,w:rooms.lodge.w,d:rooms.lodge.d})
  if(n>=2){
   this.boxes.push(aabb('lodge',site.x-1.63,site.z,.245,4.3,0,3))
   for(let s of [-1,1])this.boxes.push(aabb('lodge',site.x,site.z+2.15*s,3.43,.274,0,3),aabb('lodge',site.x+1.63,site.z+s*1.41,.264,1.51,0,3))
  }
  this.revision=(this.revision||0)+1
 }
 draw(r,time){
  let eye=r.cam.position
  if(!this.land.zone&&this.stage!==this.s.lodge)this.lodge()
  const indoors=this.rooms.some(q=>abs(eye.x-q.mid.x)<q.hx-.1&&abs(eye.z-q.mid.z)<q.hz-.1&&eye.y<q.floor+3)
  for(let o of this.objects){
    if(r.enclosed&&o.id!==r.enclosed.id&&o.id!==r.enclosed.link)continue
    let d=dist(o.mid,eye)
    if(r.p.detail<.6&&d>85&&(o.id==='academy'||o.id==='hospital'||rooms[o.type]?.keepAll))continue
    if(d>(o.keep?290:o.id==='hollow'||o.id==='schoolyard'?88:o.id==='market'||o.id==='quayside'||o.id==='farmyard'||o.id==='tools'||o.id==='camp'?125:min(210,100+110*r.p.detail)))continue
    // From inside a room, the carving on its street side cannot be seen.
    const within=d<6&&this.rooms.some(q=>q.id===o.id&&abs(eye.x-q.mid.x)<q.hx-.1&&abs(eye.z-q.mid.z)<q.hz-.1&&eye.y<q.floor+3)
    const glass=o.near.glass,mesh=(!within||glass&&clearTo(r))&&d<r.p.detail*(o.id==='ward'&&r.quality!=='low'?60:o.keep?44:indoors||o.id==='orrs'||o.id==='vales'?12:18)?o.near:o.far
    // Broken houses are drawn from their cut models, seen through from both sides.
    const hurt=this.w&&o.key?ruinOf(this.w,o.id):null
    if(hurt?.lost?.length){const near=d<r.p.detail*(o.keep?60:30)||o.fixture||o.near===o.far;r.draw(tornMesh(this.w,o,near?'near':'far'),o.mat,o.mid,o.radius,o.keep?.041:.73,true);r.draw(tornMesh(this.w,o,'heap'),o.mat,o.mid,o.radius+2,o.keep?.041:.73,true);if(near&&glass)r.draw(tornMesh(this.w,o,'glass'),o.mat,o.mid,o.radius,1,false,1);continue}
    // Seen from above, a house its owner has opened shows only its shell.
    if(r.open?.id===o.id){r.draw(o.far,o.mat,o.mid,o.radius,o.keep?.041:.73,true);continue}
    if(d>(r.p.detail<.6?60:84)&&!o.keep&&rooms[o.type]?.R>0&&!rooms[o.type].tall&&(!rooms[o.type].custom||rooms[o.type].lane&&o.type!=='chapel'&&o.type!=='hospital')){r.draw(silhouette(o.type),o.mat,o.mid,o.radius,.73,true);continue}
    r.draw(mesh,o.mat,o.mid,o.radius,o.keep?.041:.73,d>9.31?o.far:true)
    // Glass is clear close by. Further off it only shows the light behind it.
    if(glass&&mesh===o.near)r.draw(glass,o.mat,o.mid,o.radius,1,false,clearTo(r))
  }
  for(let o of this.rooms){
   if(r.enclosed&&o!==r.enclosed&&o.id!==r.enclosed.link)continue
   let d=dist(o.mid,eye)
   if(d<(rooms[o.type].custom||r.open===o?48:o.breached?34:21)){
    const dx=eye.x-o.mid.x,dz=eye.z-o.mid.z,inside=abs(dx)<o.hx+.13&&abs(dz)<o.hz+.13
    const f=dx*o.front.x+dz*o.front.z,across=abs(dx*o.front.z-dz*o.front.x)
    // Only the open door gives a view into the opaque house.
    if(r.open===o||inside||o.link&&r.room?.link===o.id&&abs(eye.x-r.room.mid.x)<r.room.hx+.13&&abs(eye.z-r.room.mid.z)<r.room.hz+.13||o.breached||d<clearTo(r)*(rooms[o.type].custom?1.6:1)&&this.panesOf(o)||(!o.door||abs(o.door.open)>.02)&&f>rooms[o.type].d-.18&&across<(rooms[o.type].gate||1.9)*.52+f*1.54){
     const far=r.open!==o&&!inside&&d>max(5.63,7.91*r.p.detail)*(rooms[o.type].custom?3:1)
     let place=this.interior(o.type,far,!clearTo(r)&&!o.breached);if(!far)o.shown=r.frame
     if(o.breached&&this.w){const q=this.objects.find(q=>q.id===o.id);if(q&&ruinOf(this.w,q.id)?.lost?.length){r.draw(tornMesh(this.w,q,'room'),q.mat,o.mid,rooms[o.type].custom?18:7,.44,false);o.shown=r.frame;o.seen=null;continue}}
     if(o.type==='court'&&!far&&r.open!==o){o.seen=roomsSeen(o,r);const l=wings(place);for(const id of o.seen)if(l[id])r.draw(l[id].mesh,o.mat,xf(o.mat,l[id].mid),l[id].rad,.44,false);continue}
     if(o.type==='lion'&&!far&&r.open!==o){const R=rooms.lion;o.attic=R.H+.05;o.seen=storeysSeen(o,r,{x:R.stair.x,z:.2});const l=wings(place,storeyAt(o));for(const id of o.seen)if(l[id])r.draw(l[id].mesh,o.mat,xf(o.mat,l[id].mid),l[id].rad,.44,false);continue}
     o.seen=null;r.draw(place,o.mat,o.mid,rooms[o.type].custom?18:5,.44,!far&&!rooms[o.type].custom)
    }
   }
   if(!r.enclosed&&d<26&&!o.fallen&&(o.type!=='hall'&&!rooms[o.type].fill&&!rooms[o.type].custom||rooms[o.type].smoke)&&r.p.detail>.62){
    let smoke=o.chimney
    r.draw(prop('vapor'),at(smoke,0,0,-.18,v(2.74,3.54,2.74)),smoke,4.15)
   }
  }
  if(!this.land.zone&&this.s.innMeal==='counter'&&dist(eye,supper.counter)<12)r.draw(prop('stew'),at(supper.counter),supper.counter,.21)
  if(this.land.zone||r.enclosed)return
  if(this.s.hoist)hoisting(r,this.s.hoist,time)
  if(dist(eye,firePit)<15){
    r.draw(prop('potatoes'),at(v(firePit.x,.469+.004*sin(time*4.2),firePit.z),time*.48+.21*sin(time*2.7)),firePit,1,1,false)
    if(this.s.fuel>0&&r.p.detail>.62)r.draw(prop('vapor'),at(v(firePit.x,.819,firePit.z)),firePit,1.46)
  }
  for(let j=0;j<this.s.stock;j++){
    let p=add(rack,v(.211*(j%3-1),.346+floor(j/3)*.211,0))
    r.draw(logMesh(),logTransform(add(p,v(0,0,-.902)),add(p,v(0,0,.902)),.105),p,1.45)
  }
  for(let j=0;j<min(5,this.s.food);j++){
    let p=add(table,v(-.254+j%3*.245,.834,-1.103+floor(j/3)*.27))
    r.draw(prop('stew'),at(p,0,0,0,.89),p,.35)
  }
 }
}
// The same for a house that somebody builds with their own savings, see estates.js.
export const unfinished=(type,n)=>model('raising/'+type+n,()=>{const out=new Mesh();raising(out,type,n,model('raw/'+type,()=>{const q=new Mesh();glazed(rooms[type],()=>(cabin(q,type,'raw'),q));punch(q,q.panes);q.glass=null;return q.pack()}));return out.pack()})
