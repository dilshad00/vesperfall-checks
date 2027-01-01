import {Mesh,MAT as M} from './mesh'
import {v,UP,Z,at,xf,scale,add,sub,mix,mul,align,angleDiff,atan2,abs,clamp,smooth,sin,cos,PI,TAU,lerp,rng,tint,max,min} from './core'
import {joint} from './motion'

// Bay mountain horse. Local +Z is forward. Each leg has an upper limb,
// a second segment, a cannon and a hoof. The head nods separately from
// the neck. A single skinned mesh keeps the mounted camera affordable.
const bay=0x704130,deep=0x502b28,light=0x965337,black=0x261c22,white=0xd1b99b
const hide=0x46231b,edge=0xad7139,gold=0xd89c44,rug=0x22434a
let horse
function build(){
 const m=new Mesh(),random=rng(362531)
 const quarter=PI/2
 // Cross-sections from quarters to breast. Offset each ring vertically.
 m.local(at(v(),0,quarter),()=>m.loft([
   [-.955,.074,.151,0,-.002,deep],[-.89,.223,.283,0,-.036,deep],
   [-.727,.341,.37,0,-.027,bay],[-.52,.352,.39,0,-.019,bay],
   [-.308,.309,.376,0,.023,bay],[-.067,.331,.383,0,.033,light],
   [.169,.341,.383,0,.021,bay],[.411,.326,.388,0,-.017,bay],
   [.577,.287,.372,0,-.042,bay],[.714,.204,.302,0,-.076,deep],
   [.812,.113,.213,0,-.107,deep],[.847,.036,.071,0,-.135,deep]
 ],bay,16,M.cloth))
 for(const side of [-1,1]){
   m.oval(v(.186*side,.014,-.626),.199,.311,.284,bay,10,7)
   m.oval(v(.196*side,-.011,.489),.113,.229,.252,bay,9,6)
   m.line([v(.21*side,-.12,.631),v(.19*side,-.221,.476),v(.232*side,-.272,.338)],[.029,.026,.012],deep,M.cloth,5)
   // The wool pad follows the contour of the ribs, with a continuous hem.
   let left=[],right=[]
   for(let j=0;j<=10;j++){
     const u=j*.177,x=.364*side*sin(u),y=.394*cos(u)-.014
     left.push(v(x,y,-.457-.052*sin(u)))
     right.push(v(x,y,.263+.017*sin(u)))
   }
   m.strip(left,right,rug,M.cloth,v(side*.806,.576,0))
   m.line(left,.017,edge,M.cloth,5);m.line(right,.018,edge,M.cloth,5)
   m.rod(left[10],right[10],.018,.018,edge,6,M.cloth)
   m.line([v(.243*side,.26,.166),v(.353*side,.081,.17),v(.33*side,-.221,.18),v(.216*side,-.336,.195),v(.01*side,-.404,.19)],.037,hide,M.wood,6)
   m.local(at(v(.325*side,.132,-.384),0,-.113,-side*.133),()=>{
     m.loft([[-.175,.067,.109],[-.136,.109,.141],[.124,.098,.144],[.171,.075,.114]],0x76412b,9,M.wood)
     m.loft([[.016,.118,.152],[.072,.116,.154],[.168,.08,.141],[.182,.036,.093]],0x56291f,9,M.wood)
     m.line([v(.033*side,.169,0),v(.111*side,.063,0),v(.117*side,-.128,0)],.022,edge,M.wood,5)
     m.box(v(.121*side,-.045,0),.017,.067,.058,gold,M.metal)
   })
   for(let k=0;k<3;k++)m.oval(v(.368*side,.022,-.063+.087*k),.008,.013,.013,gold,5,3,M.metal)
 }
 m.oval(v(0,.365,-.092),.289,.07,.37,hide,14,6,M.wood)
 for(const fore of [-1,1]){
   let lip=[]
   for(let j=0;j<=12;j++){
     const u=(j-6)/6
     lip.push(v(.247*u,.402+.113*(1-u*u),-.06+fore*(.274-.057*u*u)))
   }
   m.line(lip,.041,hide,M.wood,6)
   m.line(lip.map(p=>add(p,v(0,.021,fore*.026))),.014,edge,M.wood,5)
 }
 m.bone(1)
 m.loft([[-.175,.247,.263,0,.019],[-.043,.273,.332,0,.019],[.195,.234,.309,0,.078],
   [.378,.189,.272,0,.171],[.551,.156,.229,0,.261],[.731,.134,.161,0,.332],[.819,.107,.094,0,.369]],bay,14,M.cloth)
 for(let i=0;i<18;i++){
   const t=i/17,y=.797-.638*t,z=.248-.472*t
   let side=i%6?1:-1
   const col=tint(black,.79+random()*.46)
   const a=v(0,y,z),b=v(side*.069,y+.019,z-.094)
   const d=v(side*(.133+.063*t),y-.152-random()*.09,z-.013)
   m.line([a,b,d],[.057,.061,.006],col,M.cloth,5)
   m.line([add(a,v(0,.013,-.048)),add(b,v(.024*side,.043,-.02)),add(d,v(.013*side,.013,0))],[.011,.008,.002],0x524038,M.cloth,4)
 }
 // Head, tapered muzzle and the warm grey blaze down the nose.
 m.bone(2)
 m.loft([[-.411,.087,.103,0,.302,deep],[-.366,.119,.135,0,.304,deep],
   [-.313,.121,.154,0,.292,bay],[-.224,.116,.179,0,.225,bay],
   [-.144,.135,.224,0,.141,bay],[-.041,.163,.219,0,.066,bay],
   [.079,.161,.166,0,.029,light],[.153,.132,.122,0,-.009,bay],[.192,.079,.075,0,-.027,bay]],bay,14,M.cloth)
 const blaze=[v(0,.145,.12),v(0,.066,.204),v(-.004,-.041,.292),v(-.013,-.143,.369),v(0,-.217,.41),v(-.007,-.31,.452)]
 m.line(blaze,[.039,.044,.023,.017,.015,.025],white,M.cloth,6)
 for(const s of [-1,1]){
   m.oval(v(.121*s,-.097,.044),.064,.142,.129,bay,9,5)
   m.oval(v(.149*s,.005,.119),.031,.035,.046,0x36201e,8,5)
   m.oval(v(.162*s,.01,.133),.021,.024,.029,0x1f1818,8,5,M.metal)
   m.oval(v(.18*s,.015,.151),.006,.005,.005,white,5,3)
   m.oval(v(.09*s,-.326,.386),.023,.046,.037,black,8,5)
   m.line([v(.093*s,.155,-.12),v(.182*s,.038,-.023),v(.182*s,-.135,.105),v(.133*s,-.303,.225)],.019,hide,M.wood,6)
   m.line([v(.104*s,.159,-.026),v(.154*s,.093,.073),v(.097*s,.087,.174),v(0,.096,.191)],.015,edge,M.wood,6)
   m.line([v(.12*s,-.284,.219),v(.126*s,-.248,.338),v(.072*s,-.236,.417),v(0,-.233,.436)],.019,hide,M.wood,6)
   m.oval(v(.138*s,-.296,.226),.019,.04,.045,gold,7,4,M.metal)
   m.oval(v(.184*s,-.104,.082),.016,.021,.021,gold,7,4,M.metal)
 }
 m.bone(3).oval(v(0,-.019,.069),.103,.067,.142,deep,10,6)
 for(let i=0;i<2;i++){
   m.bone(4+i)
   m.loft([[0,.032,.036],[.076,.047,.058],[.158,.031,.041],[.216,.003,.007]],deep,8)
   m.tri(v(-.036,.054,.044),v(.035,.054,.044),v(0,.181,.033),0x9f6451)
 }
 // The same rear and front limb profile is mirrored to either side.
 for(let i=0;i<4;i++){
   const h=6+i*4,rear=i<2
   m.bone(h)
   const r=rear?.16:.126
   m.loft([[-.11,r*.69,r*.79],[.04,r*1.12,r*1.33],[.203,r,r*1.16],[.363,r*.573,r*.759],[.453,r*.531,r*.711]],bay,10)
   m.oval(v(0,.403,0),r*.686,.124,r*.723,deep,8,5)
   m.bone(h+1)
   m.loft([[-.053,.07,.088],[.056,.086,.106],[.248,.061,.072],[.353,.043,.05],[.421,.051,.058]],deep,9)
   m.oval(v(0,.4,-.008),.062,.078,.073,deep,7,5)
   m.bone(h+2)
   m.loft([[-.03,.053,.057],[.082,.044,.045],[.269,.032,.037],[.345,.048,.05],[.385,.044,.04]],black,8)
   const sock=i===1||i===2?white:black
   m.oval(v(0,.368,0),.051,.065,.051,sock,7,4)
   m.bone(h+3)
   m.rod(v(0,.069,.009),v(0,.176,-.045),.051,.043,sock,8)
   m.loft([[.002,.074,.099,0,.016],[.032,.079,.094,0,.01],[.086,.06,.072,0,-.008],[.107,.04,.055,0,-.015]],0x332728,9,M.wood)
 }
 for(let i=0;i<4;i++){
   m.bone(22+i)
   const r=[.086,.113,.099,.073,.016]
   m.rod(v(0,-.028,0),v(0,.263,0),r[i],r[i+1],black,9)
   for(let k=0;k<7;k++){
     const a=TAU*k/7,x=sin(a),z=cos(a)
     m.rod(v(r[i]*x,-.015,r[i]*z),v(r[i+1]*x,.25+random()*.07,r[i+1]*z),.024,.006,tint(black,.86+random()*.64),4,M.cloth,false)
   }
 }
 return m.pack()
}
export function horseMesh(){return horse??=build()}

// Distance controls stride phase. A planted hoof moves back at the same
// speed as the shoulders travel forward, including a gradual change of gait.
export function horseStride(speed){
 return 1.93+1.46*smooth(1.2,6.84,speed)+1.23*smooth(6.84,10.41,speed)
}
export function mountPose(p,time,ground){
 const yaw=p.horseYaw??p.yaw
 const root=at(v(p.x,p.y,p.z),yaw),world=m=>mul(root,m)
 const air=p.air,weight=p.walkWeight||0
 const speed=Math.hypot(p.vx||0,p.vz||0)
 const stride=p.horseStep||0,phase=TAU*stride
 const trot=smooth(1.57,4.42,speed),canter=smooth(6.84,9.407,speed)
 const floor=(x,z)=>{const q=xf(root,v(x,0,z));return ground(q.x,q.z)-p.y}
 const fore=floor(0,.636),hind=floor(0,-.636)
 const lift=air?0:clamp((fore+hind)*.346,-.137,.167)
 const slope=air?-.051*clamp(p.vy,-5,5):clamp(atan2(hind-fore,1.272),-.451,.451)
 const stepRise=lerp(-cos(phase*2+.19),-cos(phase-.399),canter)
 const bob=weight*(.024+trot*.027+canter*.038)*stepRise
 const roll=weight*.039*sin(phase-.472)+clamp((p.bank||0)*.083,-.153,.153)
 const pitch=slope+weight*(.03*cos(phase*2)+.052*canter*sin(phase))
 const base=at(v(0,1.191+bob+.007*sin(time*3.8)+lift,0),0,pitch,roll)
 const sway=sin(phase-.367)*weight
 const neck=mul(base,at(v(0,.144,.512),.046*sway,.057+weight*(.063*stepRise+.117*canter)+.024*sin(time*2)))
 const glance=clamp(angleDiff(yaw,p.yaw),-.56,.56)
 const head=mul(neck,at(v(0,.731,.413),glance*.71+.073*sin(time*1.37)*(1-weight),-.098+.039*sin(time*1.634)+weight*.079*stepRise))
 let bones=[world(base),world(neck),world(head),world(mul(head,at(v(0,-.39,.219),0,.117+.043*sin(time*5.6))))]
 for(let i=0;i<2;i++){
   const ear=(i?1:-1)
   const twitch=.425*smooth(.956,.999,sin(time*2.66+i*2.51))
   bones.push(world(mul(head,at(v(ear*.087,.122,-.038),ear*(.188+twitch),.116-twitch,-ear*.186))))
 }
 const feet=[]
 const length=horseStride(speed)
 const stance=(1-trot)*.579+(trot-canter)*.348+canter*.241
 const span=length*stance*.5
 for(let i=0;i<4;i++){
   const side=i%2?1:-1,front=i<2?-1:1
   // Four-beat walk, diagonal two-beat trot, staggered gallop.
   const offset=lerp(lerp([0,.5,.75,.25][i],[0,.5,.5,0][i],trot),[0,.176,.423,.586][i],canter)
   let f=stride+offset;f-=Math.floor(f)
   if(p.horseBack)f=1-f
   const groundPhase=f<stance,u=clamp((f-stance)/(1-stance))
   const arc=sin(PI*u)
   const swing=lerp(-span,span,smooth(.034,.96,u))-.071*sin(TAU*u)
   const travel=groundPhase?span-f*length:swing
   let z=front*.552+side*.024+travel*weight
   let x=side*(.17+.019*front+.041*weight*arc)
   let up=(.143+.073*trot+.096*canter)*weight*arc
   if(air){
     up=(front>0?.483:.344)+sin(phase)*.04*side
     z=front>0?.466+side*.122:-.814+side*.093
   }
   const pad=air?0:floor(x,z)
   const toe=at(v(x,pad+.006+up,z),0,(air?.466:weight*arc*(.661-.84*u))*(front>0?1:.69))
   const hoof=xf(toe,v(0,.173,-.047))
   const anchor=xf(base,v(side*(front>0?.192:.199),front>0?.019:.048,front*.513))
   // The cannon leans in the direction of load. Hock and carpus then
   // connect to the upper leg through a two-bone construction.
   const tilt=front*.17-travel*.7+front*arc*weight*.521+(air?front*.739:0)
   const lower=add(hoof,v(0,.375*cos(tilt),.375*sin(tilt)))
   const elbow=joint(anchor,lower,.443,.402,v(side*.119,0,-front))
   bones.push(world(align(anchor,elbow,Z,.443)),world(align(elbow,lower,Z,.402)),
     world(align(lower,hoof,Z,.375)),world(toe))
   feet.push({p:xf(root,xf(toe,v())),stance:!air&&groundPhase,phase:f})
 }
 let tail=xf(base,v(0,.229,-.829))
 for(let j=0;j<4;j++){
   const wave=.37+j*.21
   const side=(.143*sin(time*2.7-j*.613)+.155*sway)*wave
   const drag=.126+.218*(1-j/3)+weight*(.178+.053*stepRise)+.238*canter
   let next=tail.clone().addScaledVector(v(side,-1,-drag).normalize(),.246)
   bones.push(world(align(tail,next,Z,.246)));tail=next
 }
 const seat=xf(bones[0],v(0,.489+canter*.033,-.076))
 const bits=[-1,1].map(s=>xf(bones[2],v(s*.14,-.296,.226)))
 return {bones,seat,bits,feet,yaw,phase,canter,trot,weight,pitch,roll,glance,speed}
}
const cord=new Mesh().rod(v(),UP,.009,.009,hide,5,M.wood,false).pack()
const stirrup=new Mesh()
stirrup.line([v(-.057,.031,.061),v(-.068,.14,.037),v(0,.204,.037),v(.068,.14,.037),v(.057,.031,.061),v(-.057,.031,.061)],.013,gold,M.metal,5)
stirrup.pack()
export function drawMount(r,rig,rider){
 r.draw(horseMesh(),rig.bones,rig.seat,2.871,.934,true,1.06)
 for(let i=0;i<2;i++){
   const side=i?1:-1
   const bit=rig.bits[i],hand=rider.hands[rider.items.length?1:i]
   let loop=mix(bit,hand,.468)
   loop.y-=.108;loop.x+=side*.083*cos(rig.yaw);loop.z-=side*.083*sin(rig.yaw)
   for(const [a,b] of [[bit,loop],[loop,hand]])r.draw(cord,align(a,b,Z,1),rig.seat,2,.893,false)
   const ankle=rider.feet[i],foot=at(add(ankle,v(0,-.103,0)),rig.yaw)
   r.draw(stirrup,foot,ankle,.269,1,false)
   const anchor=xf(rig.bones[0],v(side*.339,.247,-.002))
   const end=xf(foot,v(0,.193,.038))
   r.draw(cord,align(anchor,end,Z,1),ankle,.669,1,false)
 }
}
