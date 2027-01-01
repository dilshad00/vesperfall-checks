import {withOpenings} from './joinery'
import {upperRoom} from './upstairs'
import {v,UP,Z,at,add,sub,scale,mul,xf,mix,clamp,lerp,PI,TAU,sin,cos,min,max,abs,rng,tint} from './core'
import {punch} from './glaze'
import {Mesh,MAT as M,ring,chamfer} from './mesh'
import {prop} from './props'
import {half} from './layout'
import {drop,fixed} from './sink'

// Room measurements are shared with the collision and interaction passes.
// +Z is the doorway. Each room leaves a through aisle to the far wall.
export const rooms={
 tavern:{w:3.58,d:2.63,H:3.6,R:2.95,U:2.3,colour:0xc6a475,roof:0x884633,cloth:0x882a26,
   solids:[[0,-2.06,2.44,.96,1.88],[0,-2.33,1.7,.5,3.4]],
   items:[['supper','Supper table',-1.648,.92,.173,.92],['cellar','Innkeeper’s counter',1.971,1.071,.85,.77],['embers','Hearth',0,.92,-1.718,.74]]},
 cottage:{w:2.8,d:2.31,H:2.88,R:2.26,colour:0xe0c797,roof:0x8a6832,cloth:0x296258,
   solids:[[0,-1.74,1.88,.96,1.72],[0,-2.01,1.3,.5,2.8]],
   items:[['cot','Canopied bed',-1.463,.768,.009,.84],['apothecary','Apothecary table',1.677,.994,-.17,.789],['linen','Linen chest',-1.7,.61,1.372,.602]]},
 hall:{w:3.11,d:2.31,H:4.04,R:3.77,colour:0xa2949a,roof:0x244055,cloth:0x3a3a75,
   solids:[],
   items:[['orrery','Brass armillary',-1.56,1.27,-.685,.625],['folio','Illuminated manuscript',1.364,1.01,-.448,.725],['atlas','Surveyors’ atlas',-2.438,1.48,1.035,.698]]},
 lodge:{w:2.157,d:1.63,H:2.65,R:2.15,colour:0xc69560,roof:0x89572a,cloth:0x7d3440,
   solids:[],
   items:[['cot','Wool bed',-1.245,.821,-.111,.71],['bench','Carpenter’s bench',1.214,1.024,-.376,.743]]}
}
rooms.quay={...rooms.tavern,colour:0xd9d2bf,roof:0x3f5666,cloth:0x2c5f78,items:[['chowder','Long table',-1.648,.92,.173,.92],['barrels','Harbour bar',1.971,1.071,.85,.77],['stove','Driftwood fire',0,.92,-1.718,.74]]}
const oak=0x552c1a,walnut=0x724125,board=0xa16235,pine=0xbf884a,iron=0x36333a,brass=0xc38b42,gold=0xedb557,ink=0x342528,cream=0xf3dba3
const stone=0x746266,linens=0xd3c7a1,ash=0x382128,leaves=[0x334f24,0x657333,0x426c39,0x78983d]
const glazes=[0x2c6766,0x772530,0x4c6439,0x5f8195,0xb26b27,0x3e4c34]
const bindings=[0x8e2e23,0x37534b,0x35435f,0x8b5925,0x884533,0x714937,0x3c2231]
export function rolled(m,p,width,radius,tone){
 if(drop(m,'scroll:'+[width.toFixed(2),radius.toFixed(3),tone],add(p,v(0,-radius,0))))return
 const a=add(p,v(-width/2,0,0)),b=add(p,v(width/2,0,0))
 m.rod(a,b,radius,radius,tone,9,M.cloth)
 for(let j of [-1,1])m.rod(add(p,v(j*width*.278,0,0)),add(p,v(j*width*.352,0,0)),radius+.003,radius+.003,oak,9,M.wood,false)
}
export function candle(m,p,h=.184,wide=.032){
 if(drop(m,'candle:'+h.toFixed(1),p))return
 m.local(at(p),()=>{
  m.loft([[0,.084],[.014,.093],[.031,.057],[.049,.034],[.067,.059]],brass,7,M.metal)
  m.loft([[.052,wide],[h,wide*.934],[h+.008,wide*.78]],0xffdb90,6)
  m.rod(v(0,h,0),v(0,h+.046,0),.005,.003,ink,4)
  m.loft([[h+.019,.009],[h+.044,.023],[h+.105,.002,.002,.011]],0xffcc69,6,M.candle,false)
 })
}
export function bottle(m,p,i=0,k=1){
 if(drop(m,'bottle:'+i%6,p,0,Math.round(k*10)/10))return
 let c=glazes[i%glazes.length]
 m.local(at(p,0,0,0,k),()=>{
  let f=i%3===1
  m.loft([[0,.048],[.017,.065],[.107,.068],[.155,f?.065:.038],[.174,.026],[.255,.022],[.258,.032],[.278,.031]],c,6,M.metal)
  ring(m,v(),.069,.069,.052,.097,i%2?0xd6b478:0x9b6437,6,M.wood)
  m.rod(v(0,.272,0),v(0,.295,0),.022,.021,board,4,M.wood)
 })
}
export function cup(m,p,k=1){
 if(drop(m,'cup',p,0,Math.round(k*10)/10))return
 m.local(at(p,0,0,0,k),()=>{
  m.loft([[0,.067],[.019,.077],[.161,.069],[.174,.073]],board,7,M.wood)
  for(let y of [.014,.137])ring(m,v(),.078-y*.041,.078-y*.041,y,y+.019,brass,7)
  m.rod(v(0,.174,0),v(0,.176,0),.061,.062,0x402013,6)
  m.line([v(.05,.142,0),v(.114,.136,0),v(.119,.069,0),v(.059,.038,0)],.013,brass,M.metal,3)
 })
}
export function jug(m,p,yaw=0,k=1){if(!drop(m,'jug',p,yaw,k))m.append(prop('jug'),at(p,yaw,0,0,k))}
function curtain(m,x,y,z,width,height,c,dx=0,amount=.39){
 let points=[]
 for(let j=0;j<=9;j++){
  let t=j/9,w=1-amount*sin(t*2.38),offset=dx*(1-w)*width*.61
  let row=[]
  for(let i=0;i<13;i++){
   let u=i/12
   row.push(v(x+offset+(u-.5)*width*w,y-height*t+.027*sin(5*u)*t,z+.042*cos(27*u+t)))
   if(i&&j){
    let p=points[j-1]
    m.face(p[i-1],row[i-1],row[i],p[i],j===8?brass:tint(c,.93+.17*cos(i*2.27+t)),M.cloth,Z)
   }
  }
  points.push(row)
 }
 if(dx)m.box(v(x+dx*width*amount*.596,y-height*.665,z+.017),width*(1.04-amount),.047,.091,gold,M.metal)
}
function rug(m,y,width,depth,c){
 // Flat-woven wool: quiet stripes, a narrow border and a few small stepped lozenges.
 const w=width*.5,d=depth*.5,deep=tint(c,.62),n=Math.round(depth/.075),r=rng(41)
 for(let i=0;i<n;i++){
  const a=-d+depth*i/n,b=a+depth/n-.002,e=min(i,n-1-i),k=e===1||e===2||e===5?0xc9a877:e<8?deep:(i%9===4?tint(c,1.22):c),j=.008*sin(i*2.1)
  m.face(v(-w+j,y,b),v(w+j,y,b),v(w+j,y,a),v(-w+j,y,a),tint(k,.9+.18*r()),M.cloth,UP)
 }
 for(const z of [-.5,0,.5])for(const [k,t] of [[.2,0xc9a877],[.14,deep],[.07,0xb98a4e]]){const h=y+.003+(.2-k)*.02,q=z*d*1.15;m.face(v(0,h,q+k),v(k*1.5,h,q),v(0,h,q-k),v(-k*1.5,h,q),t,M.cloth,UP)}
 for(const s of [-1,1])for(let i=0;i<30;i++){const x=(i/29-.5)*width*.98;m.face(v(x-.012,y,s*d),v(x+.012,y,s*d),v(x+.014,y-.002,s*(d+.07+.014*sin(i*3))),v(x-.008,y-.002,s*(d+.07)),0xc4ad86,M.cloth,UP)}
}
export function bed(m,x,z,width,c,canopy){
 if(drop(m,'bed:'+[width,c,canopy?1:0],v(x,0,z)))return
 m.local(at(v(x,0,z)),()=>{
  let side=width*.462
  for(let s of [-1,1])for(let t of [-1,1]){
    let p=v(side*s,0,t*1.021),h=canopy?2.192:t<0?1.07:.646
    m.local(at(p),()=>{
     m.loft([[0,.078],[.125,.06],[.391,.069],[.529,.05],[h-.11,.048],[h-.056,.063],[h,.038]],walnut,7,M.wood)
     m.oval(v(0,h+.038,0),.073,.101,.073,brass,7,4,M.metal)
    })
  }
  chamfer(m,v(0,.298,0),width,.19,2.07,.087,walnut)
  chamfer(m,v(0,.638,-1.021),width,.551,.115,.04,oak)
  for(let i=-3;i<4;i++)m.box(v(i*width/8,.657,-.954),.035,.47-.016*abs(i),.035,board,M.wood)
  chamfer(m,v(0,.457,0),width*.961,.219,2.012,.094,linens,0)
  m.oval(v(.017,.607,-.689),side*.91,.115,.287,0xffecc0,10,5)
  // Joined cross-sections drape over both sides of the mattress.
  let last
  for(let j=0;j<=14;j++){
    let z0=-.384+1.392*j/14
    let row=[[-1.06,.248],[-1.071,.525],[-.916,.586],[-.551,.608],[-.08,.624],[.556,.611],[.93,.582],[1.072,.543],[1.077,.293]].map(([u,h],i)=>v(u*side,h+.014*sin(j*2.3+i*2)-.03*cos(j*.94+i)*abs(u)**4,z0+.021*sin(i)))
    if(last)for(let i=1;i<row.length;i++)m.face(last[i-1],row[i-1],row[i],last[i],j===2||j===13||i===2||i===7?0xd6a15c:tint(c,j%2?.95:1.09),0)
    last=row
  }
  rolled(m,v(0,.677,.844),width*.88,.081,cream)
  if(canopy){
    for(let s of [-1,1]){
      m.box(v(side*s,2.172,0),.091,.11,2.139,walnut,M.wood)
      m.box(v(0,2.18,s*1.017),width+.08,.123,.115,walnut,M.wood)
      m.local(at(v(side*s,0,-.627),s*half),()=>curtain(m,0,2.145,0,.84,1.653,tint(c,.96),s,.644))
      m.local(at(v(side*s,0,0),s*half),()=>curtain(m,0,2.206,0,2.057,.224,c,0,0))
    }
    curtain(m,0,2.204,1.088,width+.094,.201,c,0,0)
    m.box(v(0,2.197,0),width,.034,2.114,c)
  }
 })
}
export function table(m,x,z,w,d,h,colour=board){
 if(drop(m,'table:'+[w,d,h,colour],v(x,0,z)))return
 let n=max(3,Math.round(w/.208))
 for(let i=0;i<n;i++)m.box(v(x+w*((i+.5)/n-.5),h-.047,z),w/n-.004,.094,d,tint(colour,.955+.099*sin(i*7.34)),M.wood)
 for(let a of [-1,1]){
   let u=x+a*w*.388
   m.box(v(u,h*.312,z),.058,.061,d*.839,oak,M.wood)
   for(let b of [-1,1]){
    let q=z+b*d*.387
    m.local(at(v(u,0,q)),()=>m.loft([[0,.067],[.086,.072],[.129,.048],[h*.57,.046],[h*.655,.073],[h*.77,.062],[h-.03,.08]],walnut,6,M.wood))
   }
   m.box(v(x,h-.14,z+a*d*.39),w*.893,.116,.083,oak,M.wood)
 }
}
export function openBook(m,p,angle=0){
 if(drop(m,'tome',p,angle))return
 m.local(at(p,angle),()=>{
  for(let s of [1,-1])m.local(at(v(),0,0,s*.146),()=>{
    chamfer(m,v(s*.136,.009,0),.279,.027,.376,.017,0x76291d)
    m.box(v(s*.133,.037,0),.261,.041,.352,cream,0)
    for(let j=0;j<11;j++)m.box(v(s*(.128+.006*sin(j*5)),.059,j*.024-.116),.162+.024*sin(j*3),.002,.005,j==1?0xa73122:0x745037,0)
    m.box(v(s*.22,.061,.005),.008,.002,.304,brass,0)
  })
  m.box(v(-.041,.057,.121),.018,.006,.239,0x982916,0)
 })
}
export function shelf(m,w,h,n,bottles,r){
 let count=0
 const loose=drop(m,'shelf:'+[w,h,n],v())
 if(!loose){
 for(let s of [-1,1]){
   m.box(v(s*(w*.5-.036),h*.5,0),.081,h,.385,oak,M.wood)
   m.box(v(s*(w*.5-.086),h*.5,.191),.069,h,.054,board,M.wood)
 }
 m.box(v(0,h*.5,-.167),w,h,.043,0x361e14,M.wood)
 chamfer(m,v(0,h+.048,0),w+.133,.131,.505,.055,walnut)
 }
 for(let j=0;j<n;j++){
   let y=.165+(h-.143)/n*j,step=(h-.143)/n
   if(!loose){m.box(v(0,y-.041,.023),w,.077,.432,board,M.wood);m.box(v(0,y-.019,.242),w,.024,.014,pine,M.wood)}
   if(bottles==='bare')continue
   for(let x=-w*.5+.189;x<w*.5-.17;){
     let space=.081+r()*.081
     if(bottles){
       if(r()<.71)bottle(m,v(x,y,.054),count++,(.656+r()*.463)*min(step/.388,1.1))
       else if(r()<.577)cup(m,v(x,y,.069),.85)
       x+=.197+r()*.069
     }else{
       let a=step*(.537+r()*.274),t=bindings[Math.floor(r()*bindings.length)],u=x+space*.5
       if(x+space>w*.5-.15)break
       if(r()>.961){x+=.097;continue}
       if(drop(m,'book:'+[Math.round(space*50)/50-.005,Math.round(a*25)/25,t],v(u,y,.037))){x+=space;continue}
       m.box(v(u,y+a*.5,.037),space-.005,a,.254,t,M.wood)
       m.box(v(u,y+a-.005,.037),space-.024,.016,.222,0xc3a16c)
       for(let edge of [.18,.82])m.face(v(x,y+a*edge,.167),v(x+space-.005,y+a*edge,.167),v(x+space-.005,y+a*edge+.014,.167),v(x,y+a*edge+.014,.167),brass,0,Z)
       x+=space
     }
   }
 }
}
const bricks=[0x8d4834,0x7a3b2c,0x9c573d,0x6c352a],stones=[0x857a74,0x75696a,0x958980,0x6a6064]
// One course after another of single faces, each with its own tone.
function laid(m,x0,x1,y0,y1,z,r,L,h,tones,skip){
 const n=max(1,Math.round((y1-y0)/h)),k=(y1-y0)/n
 for(let j=0;j<n;j++)for(let x=x0-(j%2)*L*.5;x<x1-.01;){
  const len=L*(.82+.36*r()),a=max(x0,x),b=min(x1,x+len-.012),y=y0+j*k;x+=len
  if(b-a<.02)continue
  const soot=skip?skip((a+b)/2,y+k/2):0
  m.face(v(a,y+.006,z),v(b,y+.006,z),v(b,y+k-.006,z),v(a,y+k-.006,z),tint(tones[(r()*tones.length)|0],(.82+.34*r())*(1-soot)),M.rock,Z)
 }
}
function flames(m,k=1){
 // Tongues of fire with a pale heart.
 for(const [c,q,o] of [[0xf0641e,1,0],[0xffa630,.78,.34],[0xffe79a,.5,.62]])for(let i=0;i<5;i++){
  const x=(i-2)*.15*k,h=(.34+.3*sin(i*1.9+1.2)**2+(i===2?.16:0))*q*k,b=.085*q*k,l=.05*sin(i*2.7)
  m.loft([[0,b*.7,b*.6,x,o*.3],[h*.3,b,b*.8,x+l*.4,o*.3],[h*.66,b*.55,b*.45,x+l,o*.3],[h,.004,.004,x+l*2.1,o*.3]],c,6,M.fire,false)
 }
}
// An open hearth you can sit beside: stone cheeks, one great oak beam, a brick back.
function ashFire(m,c,d,small,r){
 const W=small?.92:1.2,O=W-.27,T=small?1.36:1.52,D=.78
 m.local(at(v(0,0,-d+.11)),()=>{
  for(const s of [-1,1]){
   m.box(v(s*(W-.135),T/2,D/2),.27,T,D,0x5d5254,M.rock)
   m.local(at(v(s*(W-.135),0,D+.004)),()=>laid(m,-.135,.135,.08,T,0,r,.3,.19,stones))
   m.local(at(v(s*(O+.002)*1,0,D/2),-s*half),()=>laid(m,-D/2,D/2,.08,T,0,r,.3,.19,stones))
   m.local(at(v(s*(W+.004),0,D/2),s*half),()=>laid(m,-D/2,D/2,.08,T,0,r,.3,.19,stones))
  }
  // Soot darkens the brickwork towards the throat.
  m.box(v(0,T/2,.02),O*2,T,.03,0x1b1413,M.rock)
  laid(m,-O,O,.12,T,.042,r,.2,.072,bricks,(x,y)=>smoothSoot(x,y,T))
  chamfer(m,v(0,.06,D*.62),W*2+.24,.13,D*1.24+.2,.05,0x5b5153,M.rock)
  // The bressummer, with old burn marks, and a shelf over it.
  chamfer(m,v(0,T+.14,D-.13),W*2+.3,.31,.33,.05,oak)
  for(let i=0;i<5;i++)m.tri(v(-O+.3+i*.33,T,D+.038),v(-O+.36+i*.33,T,D+.038),v(-O+.33+i*.33,T+.08+.05*r(),D+.038),0x1f1310,M.wood,Z)
  m.box(v(0,T+.33,D-.14),W*2+.42,.06,.44,walnut,M.wood)
  // Plastered hood tapering to the ceiling.
  m.loft([[T+.36,(W+.02)*1.414,.42,0,.3],[T+1,(W*.72)*1.414,.38,0,.27],[4.2,(W*.6)*1.414,.36,0,.25]],0xcfa673,4,M.cloth,true,PI/4)
  for(const s of [-1,1]){candle(m,v(s*W*.86,T+.36,D-.12),.24);candle(m,v(s*W*.66,T+.36,D-.06),.15)}
  bottle(m,v(-W*.3,T+.36,D-.12),1,.9);cup(m,v(W*.22,T+.36,D-.1),.9);cup(m,v(W*.36,T+.36,D-.13),.8)
  // Crossed swords and a heater shield.
  const q=T+1.02,z=.72
  if(!small)for(const s of [-1,1]){m.beam(v(s*.42,q-.42,z),v(-s*.36,q+.4,z),.035,.014,0xaeb4bb,M.metal);m.beam(v(s*.42,q-.42,z),v(s*.52,q-.53,z),.045,.035,oak,M.wood);m.beam(v(s*.3,q-.4,z+.01),v(s*.48,q-.3,z+.01),.03,.03,brass,M.metal)}
  m.face(v(-.2,q+.2,z+.03),v(0,q+.2,z+.07),v(0,q-.3,z+.05),v(-.19,q-.03,z+.03),c,M.wood,Z);m.face(v(0,q+.2,z+.07),v(.2,q+.2,z+.03),v(.19,q-.03,z+.03),v(0,q-.3,z+.05),tint(c,.66),M.wood,Z)
  m.beam(v(-.21,q+.21,z+.05),v(.21,q+.21,z+.05),.03,.03,brass,M.metal)
  // Fire dogs, split logs, ash and a pot on its crane.
  m.oval(v(0,.13,.42),.46,.035,.24,0x4a403d,9,3,M.rock)
  for(const s of [-1,1]){m.rod(v(s*.3,.12,.24),v(s*.3,.17,.62),.018,.018,iron,5,M.metal);m.rod(v(s*.3,.12,.62),v(s*.3,.46,.62),.02,.016,iron,5,M.metal);m.oval(v(s*.3,.48,.62),.035,.035,.035,brass,6,4,M.metal)}
  for(const [a,b,h] of [[-.44,.4,.21],[.43,-.36,.24],[-.3,.36,.33]])m.rod(v(a,h,.32+h*.3),v(b,h+.03,.42),.062,.055,tint(walnut,.7+r()*.4),7,M.wood)
  m.rod(v(-O+.05,.1,.16),v(-O+.05,1.12,.16),.02,.02,iron,5,M.metal);m.rod(v(-O+.05,1.1,.16),v(-O+.52,1.1,.4),.016,.014,iron,5,M.metal)
  m.rod(v(-O+.5,1.1,.39),v(-O+.5,.9,.39),.007,.007,iron,4,M.metal)
  m.local(at(v(-O+.5,.68,.39)),()=>{m.loft([[0,.05],[.04,.12],[.12,.145],[.19,.115],[.21,.13]],0x26262b,9,M.metal);m.line([v(-.12,.19,0),v(-.08,.27,0),v(.08,.27,0),v(.12,.19,0)],.008,iron,M.metal,4)})
  // Brass pans hang from the beam.
  if(!small)for(const s of [-1,1]){m.rod(v(s*(W-.13),T-.12,D+.03),v(s*(W-.13),T-.42,D+.03),.011,.011,iron,4,M.metal);m.rod(v(s*(W-.13),T-.55,D+.015),v(s*(W-.13),T-.55,D+.05),.14,.15,s>0?0xb8693a:brass,11,M.metal)}
 })
}
const smoothSoot=(x,y,T)=>.78*max(0,1-abs(x)*1.1)*min(1,.25+y/T)
// Everything that turns bare walls into a room.
function lining(m,type,far,r){
 const {w,d,H,wall:skin,floor:ground,colour}=rooms[type],hall=type==='hall'||skin==='stone',inn=type==='tavern'||type==='quay'||ground==='flag',log=skin==='log',plank=skin==='board'
 const plaster=log?0x5a3c28:plank?0x8a7258:hall?type==='hall'?0x9d97a6:0xa89e94:type==='quay'?0xd9d3c2:type==='cottage'?0xe6c48f:0xd6aa70,wood=hall?0x4a3032:0x5e3a24,P=1.02
 // side: a wall seen from inside, gaps = door openings
 const wall=(l,open)=>{
  const spans=open?[[-l,-.76],[.76,l]]:[[-l,l]]
  for(const [a,b] of spans){
   if(log||plank){
    // Bare walls: round logs with moss in the seams, or upright boards.
    m.face(v(a,0,0),v(b,0,0),v(b,H-.2,0),v(a,H-.2,0),plaster,M.wood,Z)
    if(far)continue
    if(log)for(let y=.14;y<H-.25;y+=.26)m.rod(v(a,y,-.1),v(b,y,-.1),.138,.134,tint(0x8a6040,.78+.42*r()),6,M.wood,false)
    else{const n=Math.round((b-a)/.24),k=(b-a)/n;for(let i=0;i<n;i++)m.box(v(a+k*(i+.5),(H-.2)/2,.012),k-.012,H-.22,.03,tint(type.startsWith('sea')||type==='mere'?0xb7ab94:0x8a6444,.78+.4*r()),M.wood);for(const y of [.14,1.28,H-.42])m.box(v((a+b)/2,y,.045),b-a,.1,.05,wood,M.wood)}
    continue
   }
   m.face(v(a,P,0),v(b,P,0),v(b,H-.2,0),v(a,H-.2,0),plaster,hall?M.rock:M.cloth,Z)
   m.face(v(a,0,.01),v(b,0,.01),v(b,P,.01),v(a,P,.01),tint(wood,.8),M.wood,Z)
   if(far)continue
   // Panelled wainscot.
   const n=max(1,Math.round((b-a)/.46)),k=(b-a)/n
   m.box(v((a+b)/2,P,.035),b-a,.075,.09,tint(wood,1.3),M.wood);m.box(v((a+b)/2,.09,.03),b-a,.18,.06,wood,M.wood);m.box(v((a+b)/2,P-.11,.022),b-a,.09,.035,wood,M.wood)
   for(let i=0;i<=n;i++)m.box(v(a+k*i,.54,.024),.08,.86,.04,wood,M.wood)
   for(let i=0;i<n;i++){const x=a+k*(i+.5),q=k/2-.075;m.face(v(x-q,.24,.018),v(x+q,.24,.018),v(x+q,.85,.018),v(x-q,.85,.018),tint(wood,1.25+.2*r()),M.wood,Z)
    // Linenfold: soft upright pleats.
    for(let u=-2;u<=2;u++)m.face(v(x+u*q*.36-q*.13,.3,.022),v(x+u*q*.36+q*.13,.3,.022),v(x+u*q*.36+q*.13,.8,.022),v(x+u*q*.36-q*.13,.8,.022),tint(wood,u&1?1.05:1.55),M.wood,Z)}
   // Uprights and braces of the frame show through the plaster.
   if(!hall){const c=max(1,Math.round((b-a)/.92));for(let i=0;i<=c;i++)m.box(v(a+(b-a)*i/c,(P+H-.2)/2,.02),.125,H-.2-P,.05,tint(oak,.9+.2*r()),M.wood)
    m.box(v((a+b)/2,2.34,.018),b-a,.1,.045,oak,M.wood)}
   else laid(m,a,b,P+.05,H-.2,.012,r,.5,.26,[0x9d97a6,0x8d879a,0xaaa3ae,0x958fa0])
  }
  if(open)m.face(v(-.76,2.27,0),v(.76,2.27,0),v(.76,H-.2,0),v(-.76,H-.2,0),plaster,hall?M.rock:log||plank?M.wood:M.cloth,Z)
 }
 for(const s of [-1,1])m.local(at(v(s*(w-.085),0,0),-s*half),()=>wall(d-.05,false))
 m.local(at(v(0,0,d-.095),PI),()=>wall(w-.05,true));m.local(at(v(0,0,-d+.1)),()=>wall(w-.05,false))
 if(inn){
  // Worn flagstones.
  const z0=-d+.1
  for(let j=0;j<11;j++){const a=z0+j*(2*d-.2)/11,b=a+(2*d-.2)/11-.02;for(let x=-w+.1-(j%2)*.2;x<w-.12;){const l=.44+.34*r(),p=max(-w+.1,x),q=min(w-.1,x+l-.02);x+=l;if(q-p>.05)m.face(v(p,.004,b),v(q,.004,b),v(q,.004,a),v(p,.004,a),tint([0x7b6f66,0x8a7c70,0x6d6461,0x94867a][(r()*4)|0],.84+.28*r()),M.rock,UP)}}
  m.face(v(-w,-.004,d),v(w,-.004,d),v(w,-.004,-d),v(-w,-.004,-d),0x2f2825,M.rock,UP)
 }
 if(ground==='earth')for(let i=0;i<15;i++)for(let j=0;j<17;j++){const k=2*w/15,l=2*d/17,x=-w+k*i,z=-d+l*j;m.face(v(x,.006,z+l),v(x+k,.006,z+l),v(x+k,.006,z),v(x,.006,z),tint(r()<.24?0x8a7046:0x6f573e,.88+.22*r()),M.ground,UP)}
 // Joists, blackened by years of smoke.
 const n=far?0:Math.round(d*2/.46)
 for(let i=1;i<n;i++)m.box(v(0,H-.27,-d+2*d*i/n),w*2-.2,.13,.12,tint(0x3d261b,.85+.3*r()),M.wood)
}
function settle(m,x,z,a,c){
 // High-backed oak bench with panelled back and a cushion.
 m.local(at(v(x,0,z),a),()=>{
  m.box(v(0,.44,.02),1.16,.06,.42,board,M.wood);m.box(v(0,.23,.18),1.12,.36,.04,walnut,M.wood);m.box(v(0,.8,-.2),1.16,1.5,.045,walnut,M.wood)
  for(const s of [-1,1]){m.box(v(s*.6,.76,-.12),.05,1.52,.2,oak,M.wood);m.box(v(s*.6,.36,.08),.05,.72,.36,oak,M.wood);m.box(v(s*.6,.73,.08),.08,.045,.4,board,M.wood);m.box(v(s*.29,.98,-.17),.46,.7,.02,tint(board,.8),M.wood)}
  m.box(v(0,1.55,-.18),1.3,.07,.14,oak,M.wood);chamfer(m,v(0,.5,.03),1.06,.07,.36,.03,c,0)
 })
}
function larder(m,H,x,z0,z1,r){
 // Hams, onions, herbs and tankards on a rail under the beams.
 const y=H-.36;m.rod(v(x,y,z0),v(x,y,z1),.022,.022,iron,5,M.metal)
 const n=Math.round((z1-z0)/.3)
 for(let i=0;i<=n;i++){const z=lerp(z0,z1,i/n),k=i%4;m.rod(v(x,y,z),v(x,y-.14,z),.006,.006,0xb08a55,3,M.wood)
  m.local(at(v(x,y-.14,z),i*1.3),()=>{
   if(k===0)m.loft([[-.46,.03],[-.42,.1],[-.26,.125],[-.1,.06],[0,.025]],0x8c4636,8,M.cloth)
   else if(k===1)for(let j=0;j<8;j++)m.oval(v(.045*sin(j*2.4),-.05-j*.042,.045*cos(j*2.4)),.043,.04,.043,j%3?0xc98a48:0xa64f3c,5,3,M.cloth)
   else if(k===2)m.local(at(v(),0,PI),()=>bouquet(m,v(),.8,r,false))
   else {m.loft([[-.2,.055],[-.02,.05],[0,.055]],0xa6a9ad,8,M.metal);m.line([v(.05,-.04,0),v(.1,-.06,0),v(.1,-.14,0),v(.05,-.17,0)],.008,0xa6a9ad,M.metal,4)}
  })
 }
}
function tapestry(m,x,y,z,a,w,h,c){
 m.local(at(v(x,y,z),a),()=>{
  m.rod(v(-w/2-.1,0,.03),v(w/2+.1,0,.03),.022,.022,brass,6,M.metal)
  const n=10,p=(i,t,k=0)=>v((i/n-.5)*w,-.02-h*t,.03+.022*sin(i*2.1)+k)
  for(let i=0;i<n;i++)for(const [t0,t1,k] of [[0,.06,0xc39a55],[.06,.94,i===0||i===n-1?0xc39a55:c],[.94,1,0xc39a55]])m.face(p(i,t1),p(i+1,t1),p(i+1,t0),p(i,t0),tint(k,.9+.14*sin(i*2.1)),M.cloth,Z)
  // A white hart under an oak, in the manner of old hangings.
  const f=(q,k)=>{for(let i=1;i<q.length-1;i++)m.tri(v(q[0][0]*w,q[0][1]*h,.062),v(q[i][0]*w,q[i][1]*h,.062),v(q[i+1][0]*w,q[i+1][1]*h,.062),k,M.cloth,Z)}
  f([[-.36,-.86],[.36,-.86],[.3,-.76],[-.3,-.77]],0x4d6238);f([[.16,-.8],[.22,-.8],[.21,-.4],[.17,-.4]],0x6a4a2e)
  for(const [u,q] of [[.12,-.36],[.26,-.34],[.19,-.24]])m.rod(v(u*w,q*h,.06),v(u*w,q*h,.064),w*.12,w*.12,tint(0x5f7a3c,.8+u),9,M.cloth)
  f([[-.24,-.6],[-.02,-.61],[.02,-.52],[-.24,-.5]],0xe9dfc6);f([[-.24,-.52],[-.18,-.52],[-.24,-.38],[-.29,-.38]],0xe9dfc6);f([[-.29,-.4],[-.23,-.4],[-.24,-.33],[-.34,-.36]],0xe9dfc6)
  for(const u of [-.22,-.17,-.05,0])f([[u-.008,-.8],[u+.012,-.8],[u+.016,-.58],[u-.012,-.58]],0xe9dfc6);for(const s of [-.27,-.24])f([[s,-.34],[s+.012,-.34],[s-.02,-.2]],0xc39a55)
 })
}
export function chest(m,p,w=1){
 if(drop(m,'chest',p,0,Math.round(w*20)/20))return
 m.local(at(p,0,0,0,w),()=>{
  chamfer(m,v(0,.236,0),1,.43,.544,.049,walnut)
  for(let j=0;j<3;j++)m.box(v(0,.105+j*.127,.272),.941,.12,.014,tint(board,.869+j*.083),M.wood)
  m.local(at(v(-.499,.441,0),0,0,-half),()=>m.loft([[0,.186,.27],[.998,.186,.27]],board,10,M.wood))
  for(let s of [-1,1]){
   m.box(v(s*.363,.249,.286),.062,.481,.019,iron,M.metal)
   let arc=[]
   for(let j=0;j<=8;j++)arc.push(v(s*.363,.441+.193*sin(j*PI/8),.274*cos(j*PI/8)))
   for(let j=0;j<8;j++)m.beam(arc[j],arc[j+1],.059,.031,iron,M.metal)
   for(let i=0;i<3;i++)m.oval(v(s*.363,.139+.18*i,.299),.019,.019,.008,brass,6,3,M.metal)
  }
  m.box(v(0,.383,.296),.164,.163,.022,brass,M.metal)
  m.oval(v(0,.392,.312),.019,.037,.007,ink,6,3)
 })
}
export function bouquet(m,p,k,r,flowers=true){
 m.local(at(p,0,0,0,k),()=>{
  for(let i=0;i<10;i++){
    let a=i*2.41,e=v(.213*sin(a)*r(),.202+.329*r(),.225*cos(a)*r()),n=v(.083*cos(a),.039,-.083*sin(a))
    let t=mix(v(),e,.611)
    m.tri(v(-.012,0,0),v(.012,0,0),e,0x4a692b,M.leaves,UP)
    for(let s of [-1,1])m.face(mix(v(),t,.56),add(t,v(.039,0,.058)),add(t,scale(n,s*1.79)),mix(v(),t,.858),leaves[i%4],M.leaves,UP)
    if(flowers&&i%3){
     let c=[0xffcec7,0xbf8add,0xffbb3e,0xfffbee,0xe84b3a][i%5]
     for(let j=0;j<5;j++){
      let q=j*TAU/5
      m.tri(add(e,v(-.034*cos(q),.012,.031*sin(q))),add(e,v(.063*sin(q),.023,.066*cos(q))),add(e,v(.023*cos(q),0,-.035*sin(q))),c,M.petal,UP)
     }
     m.oval(e,.026,.017,.026,0xff9c19,4,3,0)
    }
  }
 })
}
function chandelier(m,H,r){
 const p=v(0,min(2.55,H-.526),.401)
 fixed(()=>m.local(at(p),()=>{
  m.rod(v(0,.374,0),v(0,H-p.y,0),.02,.02,iron,6,M.metal)
  let n=8
  for(let i=0;i<n;i++){
   let a=TAU*i/n,pt=v(.472*sin(a),0,.472*cos(a)),u=v(.472*sin(a+TAU/n),0,.472*cos(a+TAU/n))
   m.rod(pt,u,.029,.029,iron,6,M.metal)
   if(i%2===0)m.rod(pt,v(0,.468,0),.012,.012,iron,5,M.metal)
   candle(m,pt,.177+.144*r())
   m.oval(add(pt,v(0,-.05,0)),.037,.089,.037,brass,6,4,M.metal)
  }
 }))
}
export function bar(m,p){
 if(drop(m,'bar',p))return
 m.local(at(p),()=>{
  chamfer(m,v(0,.471,0),.651,.942,3.505,.067,walnut);chamfer(m,v(0,.978,0),.819,.115,3.633,.055,board)
  for(let j=-5;j<=5;j++)m.box(v(-.345,.461,j*.305),.046,.84,.291,tint(board,.786+.165*cos(j*1.328)),M.wood)
  for(let j of [-1,1])m.box(v(-.384,.472+j*.351,0),.065,.081,3.536,oak,M.wood)
 })
}
export function cask(m,p){
 // Lying on its side, tap towards the room.
 if(drop(m,'cask',p))return
 m.local(at(p),()=>{
  m.local(at(v(0,.33,-.31),0,half,0),()=>{m.loft([[0,.26],[.292,.314],[.654,.26]],board,11,M.wood);for(let y of [.04,.261,.563])ring(m,v(),y==.261?.319:.286,y==.261?.319:.286,y,y+.04,iron,11)})
  m.line([v(0,.21,.33),v(0,.212,.457),v(0,.152,.457)],.024,brass,M.metal,7)
 })
}
export function orrery(m,p){
 if(drop(m,'orrery',p))return
 m.local(at(p),()=>{
   m.loft([[0,.377],[.112,.33],[.154,.151],[.644,.116],[.719,.246],[.766,.332],[.83,.331]],walnut,9,M.wood)
   for(let y of [.14,.635,.776])ring(m,v(),y>.7?.34:.181,y>.7?.34:.181,y,y+.044,brass,9)
   m.rod(v(0,.802,0),v(0,1.323,0),.051,.022,brass,8,M.metal)
   m.oval(v(0,1.267,0),.163,.163,.163,0x65bccc,10,7,M.glow)
   for(let j=0;j<4;j++){
     let radius=.278+j*.046,points=[]
     for(let i=0;i<=24;i++)points.push(v(radius*sin(i*TAU/24),radius*cos(i*TAU/24),0))
     m.local(at(v(0,1.265,0),j*.717,j*.55),()=>{
      m.line(points,.016,j%2?gold:brass,M.metal,5)
      m.oval(points[(j*7+2)%24],.044,.044,.044,j%2?0xa55332:0xffc67b,6,4,M.metal)
     })
   }
 })
}
function wineHouse(m,d,w,r){
 table(m,-1.872,.111,.942,2.586,.828)
 for(let s of [-1,1]){
   table(m,-1.872+s*.743,.125,.306,1.967,.443,walnut)
   for(let j of [-1,1]){
    let p=v(-1.872+s*.297,.831,.077+j*.631)
    if(s===1&&j===1){
      cup(m,add(p,v(-.038,0,-.293)),1.021)
      m.box(add(p,v(-.166,.008,.133)),.012,.015,.201,0x998b79,M.metal)
      continue
    }
    if(!drop(m,'bowl',p))m.append(prop('bowl'),at(p))
    cup(m,add(p,v(-.026*s,0,.261)),1.025)
    m.box(add(p,v(-.144*s,.008,.013)),.012,.015,.201,0x998b79,M.metal)
   }
 }
 // A runner, sliced loaves and a jug between the place settings.
 m.box(v(-1.872,.831,.111),.233,.004,2.622,0x9a352d)
 for(let s of [-1,1])m.box(v(-1.872+s*.098,.834,.111),.012,.004,2.622,gold)
  jug(m,v(-1.876,.837,-.237),-.1,1.3)
 m.rod(v(-1.861,.837,.162),v(-1.861,.872,.162),.213,.199,pine,11,M.wood)
 for(let j=-1;j<2;j++){
  if(!drop(m,'loaf',v(-1.872+j*.039,.872,.18+j*.13),j*.3))m.oval(v(-1.872+j*.039,.915,.18+j*.083),.136,.059,.048,tint(0xe09c4f,.98+.071*j),8,4)
 }
 for(let z of [-.962,1.159])candle(m,v(-1.87,.84,z),.28)
 for(let s of [-1,1])shelfAt(m,3.192,-.012+s*1.124,-half,2.104,2.287,5,true,r)
 bar(m,v(2.206,0,.179))
 for(let j=0;j<5;j++){bottle(m,v(2.362,1.037,.313+j*.181),j,1.16+r()*.468);cup(m,v(2.104,1.038,-.287-j*.188))}
 candle(m,v(1.939,1.036,1.576),.326)
 jug(m,v(2.192,1.036,1.394),.046,1.4)
 candle(m,v(2.025,1.036,-1.37),.287)
 // Casks with hoops and brass taps sit on a low trestle.
 table(m,-2.191,-2.127,1.951,.622,.581)
 for(let i=0;i<3;i++){
   cask(m,v(-2.852+.652*i,.581,-2.124))
 }
}
function shelfAt(m,x,z,angle,w,h,n,drink,r){
 m.local(at(v(x,0,z),angle),()=>shelf(m,w,h,n,drink,r))
}
function library(m,d,w,r){
 for(let s of [-1,1])for(let i of [-1,1])shelfAt(m,s*(w-.361),i*1.011,-s*half,1.955,2.878,6,false,r)
 // A desk, pages, wax seal, inkpot and a feather quill.
 table(m,1.71,-.593,1.49,.917,.817,walnut)
 openBook(m,v(1.54,.819,-.399),.161)
 for(let i=0;i<3;i++)rolled(m,v(1.395,.879+(i===2?.091:0),-.827+.115*(i===2?.5:i)),.532,.058,cream)
 bottle(m,v(2.122,.82,-.531),1,.699)
 m.line([v(2.122,1.023,-.531),v(2.158,1.161,-.516),v(2.34,1.352,-.516)],.006,pine,M.wood)
 m.face(v(2.132,1.11,-.53),v(2.177,1.269,-.518),v(2.367,1.391,-.517),v(2.251,1.187,-.525),linens,0,Z)
 for(let i=0;i<2;i++)candle(m,v(1.96+i*.279,.818,-.89),.391-i*.164)
 table(m,1.764,.387,.531,.494,.465)
 chamfer(m,v(1.766,.516,.39),.548,.086,.471,.031,0x842b27,0)
 for(let j=-2;j<=2;j++)m.box(v(1.762+j*.118,.805,.618),.089,.741-.046*abs(j),.056,walnut,M.wood)
 m.box(v(1.765,1.111,.621),.628,.085,.082,oak,M.wood)
 // Astronomical instrument on its own turned pedestal.
 orrery(m,v(-1.571,0,-.667))
 chest(m,v(0,0,-1.872),.875)
 m.local(at(v(0,.693,-1.889)),()=>{
   m.loft([[0,.073],[.28,.176],[.581,.003]],0x7adfff,6,M.glow)
 })
}
function healingRoom(m,r,c){
 bed(m,-1.823,-.164,1.215,c,true)
 shelfAt(m,2.427,-.174,-half,3.656,2.163,5,true,r)
 table(m,1.977,-.131,1.067,2.577,.908)
 chest(m,v(-1.851,0,1.54),1.061)
 for(let j=0;j<4;j++)rolled(m,v(-1.831,.701+(j>=2?.13:0),1.477+.177*(j%2)),.649,.085,j%2?cream:linens)
 for(let i=0;i<4;i++)bottle(m,v(1.71,.909,-.113-i*.199),i,1.068)
 for(let i=0;i<3;i++)rolled(m,v(1.736,.968+(i===2?.088:0),.752+.115*(i===2?.5:i)),.329,.053,linens)
 m.rod(v(1.732,.909,.276),v(1.732,1.019,.276),.114,.192,0xbd8f57,11,M.metal)
 m.rod(v(1.732,1.019,.276),v(1.732,1.024,.276),.167,.165,0x71b5bb,11,M.metal)
 jug(m,v(1.871,.91,-1.161),-.3,1.6)
 bouquet(m,v(1.873,1.243,-1.156),.836,r)
 candle(m,v(1.569,.91,1.007),.281)
 // Bunches of herbs hung upside down to dry, tied to a rail.
 m.rod(v(1.991,2.311,-1.71),v(1.991,2.311,1.71),.032,.032,oak,6,M.wood)
 for(let i=0;i<7;i++){
   let z=-1.453+i*.487,y=2.14+r()*.141
   m.rod(v(1.991,2.305,z),v(1.991,y,z),.01,.01,pine,4,M.wood)
   m.local(at(v(1.991,y,z),i*.86,PI),()=>bouquet(m,v(),.91,r,false))
 }
}
function lodgeRoom(m,r,c){
 bed(m,-1.367,-.065,1.067,c,false)
 table(m,1.454,-.434,1.042,1.17,.796)
 jug(m,v(1.687,.797,-.783))
 bouquet(m,v(1.687,.987,-.783),1.139,r)
 candle(m,v(1.159,.798,-.771),.267)
 openBook(m,v(1.399,.803,-.211),.128)
 m.local(at(v(1.668,0,.857),-half),()=>chest(m,v(),.931))
 for(let i=0;i<3;i++){
   let y=.746+i*.52
   m.box(v(0,y,-1.36),1.179,.083,.316,board,M.wood)
   for(let j=-2;j<=2;j++)if((i+j)%2)bottle(m,v(j*.202,y+.042,-1.33),j+2,.97);else cup(m,v(j*.203,y+.042,-1.35),.9)
 }
}
export function furnished(type,far=false,panes=null){
 const {w,d,H,cloth}=rooms[type],m=new Mesh(),r=rng(98632)
 const lodge=type==='lodge'
 if(rooms[type].custom){withOpenings(!!panes,()=>m.local(at(v(0,.056,0)),()=>rooms[type].fill(m,r,rooms[type],far)));if(panes)punch(m,panes);return m.pack()}
 const low=panes?.filter(q=>!q.loft),upper=panes?.filter(q=>q.loft&&q.c.y<H+(rooms[type].U||0))
 m.local(at(v(0,lodge?.198:.056,0)),()=>{
  if(!lodge){
   lining(m,type,far,r)
   if(low)punch(m,low)
   // Mouldings, chair rails and ceiling boards receive the same hearth lighting as the props.
   for(let i=-6;i<=6;i++){const c=tint(walnut,.829+.307*r());if(rooms[type].U&&i<-4){for(const s of [-1,1]){const a=s>0?1.9:1.75;m.box(v(i*w/6.5,H-.148,s*(a+d-.026)/2),w/6.5-.004,.136,d-.026-a,c,M.wood)}continue}m.box(v(i*w/6.5,H-.148,0),w/6.5-.004,.136,d*2-.052,c,M.wood)}
   for(let s of [-1,1]){
    for(let t of [-1,1]){
     m.beam(v(s*(w-.184),H-.94,t*(d-.214)),v(s*(w-1.1),H-.24,t*(d-.214)),.169,.126,walnut,M.wood)
     m.box(v(s*(w-.179),H-.344,d*.64*t),.239,.331,.229,board,M.wood)
    }
    if(rooms[type].bare)continue
    // Curtains hang at the real windows of the back wall.
    const back=low?.filter(q=>q.n.z<-.9&&Math.sign(q.c.x)===s);if(panes&&!back.length)continue
    let x=back?.length?back.reduce((a,q)=>a+q.c.x,0)/back.length:s*(rooms[type].win??(type==='cottage'?1.592:1.746))
    m.rod(v(x-.703,2.24,-d+.28),v(x+.703,2.24,-d+.28),.029,.029,brass,6,M.metal)
    for(let t of [-1,1])curtain(m,x+t*.481,2.222,-d+.292,.396,1.453,cloth,t,.541)
    chamfer(m,v(x,.951,-d+.213),1.292,.087,.319,.034,walnut)
   }
   if(!far&&!rooms[type].bare&&type!=='hut')chandelier(m,H,r)
  }
  const own=rooms[type]
  if(own.U&&(!far||upper)){const up=new Mesh();up.matrix=m.matrix;upperRoom(up,own,r,cloth,!!upper);if(upper)punch(up,upper);const at0=m.matrix;m.matrix=null;m.append(up);m.matrix=at0}
  if(own.fill){
   if(own.hearth)ashFire(m,cloth,d,!!own.small,r)
   if(!far){if(!own.bare&&type!=='farm'&&type!=='hut')m.local(at(v(0,0,.35)),()=>rug(m,.012,1.2,2.1,cloth));own.fill(m,r,own)}
   return
  }
  const inn=type==='tavern'||type==='quay'
  if(!inn)m.local(at(v(0,0,lodge?0:.2)),()=>rug(m,.012,lodge?1.1:1.36,lodge?2:2.3,cloth))
  if((type==='tavern'||type==='quay')||type==='cottage')ashFire(m,cloth,d,type==='cottage',r)
  if(far){
   if((type==='tavern'||type==='quay')){
    table(m,-1.872,.111,.942,2.586,.828)
    chamfer(m,v(2.206,.485,.179),.729,.98,3.505,.067,walnut)
   }
   if(type==='cottage'||lodge)bed(m,lodge?-1.367:-1.823,-.116,lodge?1.067:1.215,cloth,!lodge)
   if(type==='hall'){
    chest(m,v(0,0,-1.872),.875)
    m.oval(v(0,.98,-1.88),.168,.289,.168,0x7abcff,6,3,M.glow)
    table(m,1.71,-.593,1.49,.917,.817,walnut)
   }
   return
  }
  if((type==='tavern'||type==='quay'))wineHouse(m,d,w,r)
  if(type==='cottage')healingRoom(m,r,cloth)
  if(type==='hall')library(m,d,w,r)
  if(inn){larder(m,H,-1.05,-1.2,1.5,r);larder(m,H,1.42,-.9,1.7,r);tapestry(m,-w+.13,3.02,.5,half,1.5,.95,cloth)}
  if(type==='cottage')tapestry(m,-w+.13,2.4,.95,half,.9,1,cloth)
  if(type==='hall')tapestry(m,0,3.3,-d+.16,0,1.35,1.5,cloth)
  if(lodge)lodgeRoom(m,r,cloth)
 })
 return m.pack()
}
