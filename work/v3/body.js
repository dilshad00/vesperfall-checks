import {Mesh,MAT as M} from './mesh'
import {v,add,sub,mix,scale,at,mul,xf,sin,cos,abs,max,min,sqrt,clamp,lerp,smooth,hypot,atan2,PI,TAU,rng,tint,blend,rgb} from './core'
import {refine,setFineness,melt,carve,ball,egg,bar,restPose,pair,mainBone,wrap,limbRays,tube,curve,press,normalAt,HIP,SHOULDER,CLOTH,UPPER,FORE} from './sculpt'
import {layer,garment,height,around as turnAt,rise,arm} from './tailor'
import {skeleton} from './decay'
import {outfit,sheetOf,sew} from './wear'
import {newLooks} from './townsfolk'
import {farLooks} from './settlerlooks'
import {crowd,invented,SMALL} from './crowd'
import {girth,shapeOf,widthAt} from './shapes'
import {closeHands,fit,skinPart,eyesAndBrows,hairPart,hairPaint,PLACE} from './artist'
export {UPPER,FORE,THIGH,CALF,SHOULDER} from './sculpt'
export {skinFor} from './sculpt'

// Measurements in metres. +Z faces forward, right hand on local -X.
const hide=0x5a3626,leather=0x7d472d,welt=0xb8834b,dark=0x2a1d1c,brass=0xd6a04c,gold=0xf2c65e,silver=0xb4c0cc,iron=0x5c6a7a,linen=0xe8d5b0
export const looks={
 wayfarer:{skin:0xe3a480,hair:0xeadcc0,eyes:0x5a8fb0,tunic:0xb8352a,vest:0x8c2c26,trouser:0x34374c,build:.944,seed:34,style:'swept',jaw:.94},
 forester:{skin:0xc9845c,hair:0x4d2c1e,eyes:0x5d6b3a,tunic:0x4b6a49,vest:0x6d482f,trouser:0x43403a,beard:'full',build:1.12,seed:22,style:'short',jaw:1.1,brow:1.2,nose:1.12},
 mason:{skin:0xcf8d66,hair:0x2b1f1e,eyes:0x5b3a22,tunic:0xd2b184,vest:0x7e4630,trouser:0x3c3b4c,build:1,seed:58,style:'tied',jaw:1,stubble:1},
 cook:{skin:0xf0b18c,hair:0x9a3f22,eyes:0x4f7d52,tunic:0xc0603f,vest:0x6f2f2b,trouser:0x7c2f2f,female:1,build:0.841,seed:9,style:'braid',freckles:1},
 una:{skin:0xefb58d,hair:0xd99a4a,eyes:0x5c86a8,tunic:0xb98a4c,vest:0x6d3a30,trouser:0x7a4530,female:1,build:0.822,seed:11,style:'loose'},
 healer:{skin:0xb67a58,hair:0x2a1d20,eyes:0x3f2a1e,tunic:0x2a7a70,vest:0x255552,trouser:0x1d5450,female:1,build:0.822,seed:44,style:'fringe',hood:0x2f8478},
 host:{skin:0x9a6446,hair:0x2c1a1a,eyes:0x3a2418,tunic:0xc2a873,vest:0x355a50,trouser:0x2a5048,female:1,build:0.85,seed:17,style:'bun'},
 courier:{skin:0xd3946f,hair:0x7a4128,eyes:0x5f7a86,tunic:0x7c4740,vest:0x4b3843,trouser:0x3b302e,beard:'short',build:1.077,seed:18,style:'curly',jaw:1.05},
 guard:{skin:0xb97a56,hair:0x2f211b,eyes:0x4b5a66,tunic:0x2f4a70,vest:0x3b5880,trouser:0x353a48,beard:'short',build:1.07,seed:25,style:'short',jaw:1.08,brow:1.15,helm:1},
 king:{skin:0xd99a74,hair:0xcfc6ba,eyes:0x49708e,tunic:0x8c2632,vest:0x5a2436,trouser:0x6b1f2b,beard:'full',build:1.03,seed:39,style:'long',age:1,brow:1.1,nose:1.08},
 sage:{skin:0xb67d60,hair:0xc9c4c4,eyes:0x7a6bb0,tunic:0x4a3a66,vest:0x35295a,trouser:0x2d2648,beard:'long',build:.97,seed:72,style:'fringe',age:1,hood:0x55427a,nose:1.15},
 fisher:{skin:0xc08258,hair:0xd8d4cc,eyes:0x4f7f9a,tunic:0x3f6275,vest:0x4a4238,trouser:0x4d4a42,beard:'full',build:1.08,seed:102,style:'short',age:1,nose:1.12,jaw:1.05},
 netter:{skin:0xe0a37e,hair:0x3a2a26,eyes:0x5c7a5a,tunic:0x5f8a96,vest:0x37505a,trouser:0x3d5a66,female:1,build:0.85,seed:111,style:'braid',apron:0xc9bd9d},
 harbour:{skin:0x8a5a3e,hair:0x241a18,eyes:0x4a3524,tunic:0x2c4f63,vest:0x7a5a2c,trouser:0x2f3a48,female:1,build:0.86,seed:123,style:'loose',fine:1},
 monger:{skin:0xd99a74,hair:0x8a4a26,eyes:0x5a7050,tunic:0xd8cdb4,vest:0x8c4334,trouser:0x4a4650,beard:'short',build:1.15,seed:131,style:'curly',jaw:1.08},
 docker:{skin:0x6f4632,hair:0x1c1514,eyes:0x3a261a,tunic:0xb98a4a,vest:0x4a3a30,trouser:0x3f4a55,build:1.1,seed:142,style:'short',jaw:1.05,stubble:1},
 lad:{skin:0xefb48e,hair:0xc2703a,eyes:0x4f8a7a,tunic:0x7f9a5a,vest:0x5a4632,trouser:0x5a5348,build:.9,seed:151,style:'curly',jaw:.92,freckles:1},
 brewer:{skin:0xe8ab84,hair:0xb8b0a8,eyes:0x5a6f8a,tunic:0x8a5a72,vest:0x3f3a56,trouser:0x4a3f60,female:1,build:0.888,seed:163,style:'bun',age:1,apron:0xe0d4b8},
 soldier:{skin:0xd09a78,hair:0x5a3a26,eyes:0x587089,tunic:0x7a2f2c,vest:0x5a4a48,trouser:0x3f3a3c,stubble:1,build:1.05,seed:91,style:'short',jaw:1.04,helm:1,plate:1},
 soldierkarth:{skin:0xc08a68,hair:0x1f1916,eyes:0x5a5f66,tunic:0x1f1d24,vest:0x5c1218,trouser:0x17161b,beard:'full',build:1.08,seed:97,style:'short',jaw:1.1,brow:1.15,helm:1,plate:1},
 bandit:{skin:0xb98362,hair:0x2a201c,eyes:0x6a6a44,tunic:0x4a4336,vest:0x3a2b22,trouser:0x35302b,beard:'short',build:1.04,seed:63,style:'fringe',hood:0x34382e,nose:1.1,jaw:1.06,rogue:1},
 merchant:{skin:0xc58a63,hair:0x3a2a22,eyes:0x4f6a4a,tunic:0x2f6b5c,vest:0x8a5a24,trouser:0x4a3a30,beard:'full',build:1.1,seed:83,style:'curly',fur:1},
 lady:{skin:0xf0c0a0,hair:0x5a2a1c,eyes:0x5a7a5c,tunic:0x7d2a4c,vest:0xb08a4a,trouser:0x6a2444,female:1,build:0.822,seed:37,style:'bun',fine:1},
 captive:{skin:0xd6a07c,hair:0x8a6a48,eyes:0x5f7f95,tunic:0x8d7d64,vest:0x6b5c48,trouser:0x57503f,build:.95,seed:29,style:'long',stubble:1},
 farmer:{skin:0xc98a5e,hair:0x6a4426,eyes:0x5a7050,tunic:0xa8884e,vest:0x5f4a30,trouser:0x4a4436,beard:'full',build:1.09,seed:211,style:'short',jaw:1.05,nose:1.06},
 goodwife:{skin:0xeab08a,hair:0x5e3520,eyes:0x5f7a52,tunic:0x7f9a78,vest:0x4f5f4a,trouser:0x55633f,female:1,build:.87,seed:223,style:'bun',apron:0xe6dcc4},
 herdboy:{skin:0xf0bb94,hair:0xd8a850,eyes:0x5f88a0,tunic:0xb8683c,vest:0x5b4a36,trouser:0x4c4a42,build:.86,seed:237,style:'curly',jaw:.9,freckles:1},
 hunter:{skin:0xb87c56,hair:0x3a2a20,eyes:0x6a7a4a,tunic:0x4c5a3a,vest:0x5a4028,trouser:0x3c382e,beard:'short',build:1.06,seed:251,style:'long',jaw:1.04,fur:1},
 miller:{skin:0xdca682,hair:0xb8b0a4,eyes:0x5f7488,tunic:0xe2dac6,vest:0x8a7a62,trouser:0x6a6050,beard:'short',build:1.14,seed:269,style:'tied',age:1,jaw:1.06},
 angler:{skin:0x7a4e36,hair:0x1f1716,eyes:0x3f2c1e,tunic:0x3f7480,vest:0x2f4f58,trouser:0x35525c,female:1,build:.86,seed:283,style:'braid'},
 smith:{skin:0xd9a07c,hair:0xb5562c,eyes:0x5f86a0,tunic:0x5a4438,vest:0x3a2e2a,trouser:0x33302f,beard:'long',build:1.13,seed:337,style:'tied',jaw:1.08,brow:1.1,fur:1},
 hostess:{skin:0xf2c0a0,hair:0xe0c080,eyes:0x4f86b0,tunic:0x7a2f34,vest:0x3f2a2a,trouser:0x4a3038,female:1,build:.93,seed:349,style:'braid',fur:1},
 goatherd:{skin:0xe0a882,hair:0xcaa46a,eyes:0x6a8aa0,tunic:0x5f6f7a,vest:0x6a5a48,trouser:0x4a4238,stubble:1,build:.98,seed:353,style:'curly',fur:1},
 weaver:{skin:0xefbc9c,hair:0xc8c4c0,eyes:0x6f8fa8,tunic:0x4a6a9a,vest:0x33425f,trouser:0x3a4058,female:1,build:.87,seed:359,style:'bun',age:1,fur:1},
 baker:{skin:0xf0b894,hair:0x7a4a2c,eyes:0x5a6f52,tunic:0xd8c8a4,vest:0x7a3a34,trouser:0x5f4438,female:1,build:.92,seed:311,style:'bun',apron:0xf0e8d6,freckles:1},
 scribe:{skin:0xd8a27e,hair:0x3a2c28,eyes:0x6a7a4c,tunic:0x33503f,vest:0x263a30,trouser:0x2a2f2c,beard:'short',build:.93,seed:323,style:'tied',nose:1.12},
 warden:{skin:0xc99672,hair:0x8f8a84,eyes:0x5a7288,tunic:0x5a2f34,vest:0x4a4a52,trouser:0x38383e,beard:'short',build:1.05,seed:297,style:'short',age:1,jaw:1.07,nose:1.08},
 joiner:{skin:0xd09468,hair:0x8a5a34,eyes:0x5a7a6a,tunic:0xc8b48a,vest:0x3f6a5c,trouser:0x4a3f36,beard:'short',build:1.03,seed:401,style:'tied',jaw:1.05,rolled:1},
 sawyer:{skin:0x8a5a3e,hair:0x241a18,eyes:0x3f2c20,tunic:0xa8553a,vest:0x4a3a2c,trouser:0x3a3c44,beard:'full',build:1.16,seed:419,style:'curly',jaw:1.1,nose:1.08,rolled:1},
 thatcher:{skin:0xe8b48e,hair:0xc98a3c,eyes:0x5f8a5c,tunic:0xd8a83c,vest:0x5a6a3a,trouser:0x5f5a34,female:1,build:.86,seed:431,style:'braid',freckles:1,rolled:1},
 settler:{skin:0x9a6848,hair:0x2a1c1a,eyes:0x4a3222,tunic:0x5a7f8a,vest:0x7a3f44,trouser:0x5a3440,female:1,build:.89,seed:443,style:'bun',apron:0xeadfc8,rolled:1},
 youth:{skin:0x94603f,hair:0x2c1e1a,eyes:0x4a3424,tunic:0x7f9a5a,vest:0x6a4a32,trouser:0x4a4450,build:.84,seed:457,style:'curly',jaw:.88},
 magistra:{skin:0xc98f6c,hair:0xd8d4dc,eyes:0x6f8fd0,tunic:0x3a4488,vest:0x272c58,trouser:0x2f3670,female:1,build:.88,seed:601,style:'bun',age:1,fine:1},
 pyrist:{skin:0xd99a72,hair:0x8a3a20,eyes:0x7a5a2c,tunic:0x9a3a28,vest:0x4a2420,trouser:0x3a2a2c,beard:'short',build:1.05,seed:607,style:'swept',locks:'parted',jaw:1.04},
 warder:{skin:0x7a5240,hair:0x1c1a22,eyes:0x7fd0d8,tunic:0x2f6a7a,vest:0x1f3f50,trouser:0x24404c,female:1,build:.9,seed:613,style:'long',hood:0x28586a},
 kid0:{skin:0xe8b48e,hair:0xc98a3c,eyes:0x5f8a5c,tunic:0xb8683c,vest:0x5b4a36,trouser:0x6a4444,female:1,build:.84,seed:501,style:'braid',jaw:.74,nose:.5,bulk:.86,freckles:1,face:{chin:-.34,eyes:.24,smile:.0046,cheek:.004}},
 kid1:{skin:0xd9a07c,hair:0x6a4426,eyes:0x5a7050,tunic:0x7f9a5a,vest:0x5b4a36,trouser:0x4c4a42,build:.9,seed:503,style:'curly',jaw:.74,nose:.5,bulk:.86,freckles:1,face:{chin:-.34,eyes:.24,smile:.0046,cheek:.004}},
 kid2:{skin:0x9a6848,hair:0x2a1c1a,eyes:0x4a3222,tunic:0xc9973a,vest:0x7a3f44,trouser:0x5a3440,female:1,build:.84,seed:509,style:'bun',jaw:.74,nose:.5,bulk:.86,freckles:1,face:{chin:-.34,eyes:.24,smile:.0046,cheek:.004}},
 kid3:{skin:0xefb58d,hair:0xd9a850,eyes:0x5c86a8,tunic:0x4a6a8a,vest:0x6a4a32,trouser:0x4a4440,build:.9,seed:521,style:'short',jaw:.74,nose:.5,bulk:.86,freckles:1,face:{chin:-.34,eyes:.24,smile:.0046,cheek:.004}},
 kid4:{skin:0xf0c0a0,hair:0x9a3f22,eyes:0x5a7a5c,tunic:0x5a8f7a,vest:0x6f5a30,trouser:0x4a5a52,female:1,build:.84,seed:523,style:'loose',jaw:.74,nose:.5,bulk:.86,freckles:1,face:{chin:-.34,eyes:.24,smile:.0046,cheek:.004}},
 kid5:{skin:0x8a5a3e,hair:0x241a18,eyes:0x3f2c20,tunic:0xa8553a,vest:0x4a3a2c,trouser:0x3a3c44,build:.9,seed:541,style:'curly',jaw:.74,nose:.5,bulk:.86,freckles:1,face:{chin:-.34,eyes:.24,smile:.0046,cheek:.004}},
 woodman:{skin:0xdba27c,hair:0xd8c09a,eyes:0x5c86a8,tunic:0x7a6a48,vest:0x4f3a2a,trouser:0x45403a,beard:'full',build:1.04,seed:631,style:'short',age:1,nose:1.1,jaw:1.04},
 wraith:{skin:0x5c93a4,hair:0x9fc4cc,eyes:0x9ff6ff,tunic:0x22384a,vest:0x1d2f3d,trouser:0x1b2b38,build:.99,seed:76,style:'long',age:1,hood:0x24394a,gaunt:1}
}
Object.assign(looks,newLooks,farLooks,crowd)
// People we have known for long, and the bodies they have.
for(const [shape,l] of Object.entries({stout:['miller','monger','baker','brewer','merchant','grocer'],heavy:['butcher'],strong:['smith','blacksmith','sawyer','docker','forester','guard','far2'],lean:['scribe','captive','courier','lad','youth','goatherd','bondsman','tailor','pauper','far3','far7'],aged:['sage','weaver','woodman','far4','far9']}))for(const r of l)looks[r].shape=shape
// Pip, Robin and Tib while they are small. Grown, they look as their trades do.
for(const [k,r] of Object.entries(SMALL))looks[k]={...looks[r],shape:'child',young:1,build:.77,nose:1,jaw:1,face:{smile:.003}}
for(let i=0;i<6;i++)Object.assign(looks['kid'+i],{shape:'child',young:1,build:.76,bulk:1,nose:1,jaw:1,face:{smile:.003}})
const isRobe=(s,role)=>s.female||['king','sage','wraith','mage','priest'].includes(role)
const wave=(x,y,z)=>sin(x*61+y*23)*sin(y*47+z*31)
// ---------------------------------------------------------------- shapes
// The nude figure, in rest-pose space. Clothes are this shape, thickened.
function figure(s){
 const f=fit(s),all=f.field,J=restPose(s.build).J
 // Distance outwards from a plane that lies along the hanging arm.
 const off=(x,y,q,side)=>-(x-q.S.x)*side*q.d.y+(y-q.S.y)*side*q.d.x
 // Planes through the shoulders separate the chest from the arms.
 const torso=(x,y,z)=>max(all(x,y,z),off(x,y,J[x<0?-1:1],x<0?-1:1)+.046)
 const limb=(x,y,z,i)=>max(all(x,y,z),-off(x,y,J[i?1:-1],i?1:-1)-.082)
 const shank=(x,y,z,i)=>max(all(x,y,z),-(i?1:-1)*x-.004)
 return {fit:f,torso,limb,shank,J,all}
}
// Height of the shirt's neck around the body: lower in front, high on the shoulders.
const neckY=(a,f)=>f?lerp(.466,.536,smooth(.3,1.25,abs(a))):lerp(.512,.538,smooth(.2,1.1,abs(a)))
const turnOf=t=>(t*2-1)*PI
// The yoke hangs from the neck. Its opening is cut lower in front.
const opening=(a,f)=>f?lerp(.62,1.07,smooth(.35,1.45,abs(a))):lerp(.98,1.1,smooth(.3,1.4,abs(a)))
const fromChest=(a,e)=>({o:v(0,HIP+.36,-.012),d:v(sin(a)*cos(e),sin(e),cos(a)*cos(e))})
// ---------------------------------------------------------------- weights
const torsoBone=p=>{const y=p.y-HIP;return y>.53?pair(1,2,smooth(.535,.625,y)):pair(0,1,smooth(-.06,.13,y))}
function armBone(p,q,side){
 const low=side<0,A=low?3:6,C=low?24:25
 const t=sub(p,q.S).dot(q.d)
 if(t<-.045)return pair(1,C,smooth(-.13,-.045,t))
 if(t<.075)return pair(C,A,smooth(-.045,.075,t))
 if(t<UPPER+.075)return pair(A,A+1,smooth(UPPER-.065,UPPER+.065,t))
 return pair(A+1,A+2,smooth(UPPER+FORE-.03,UPPER+FORE+.02,t))
}
function legBone(p,q,side){
 const L=side<0?9:12
 if(p.y>q.K.y+.16)return pair(L,0,smooth(HIP-.1,HIP+.07,p.y))
 if(p.y>q.F.y+.09)return pair(L+1,L,smooth(q.K.y-.07,q.K.y+.07,p.y))
 return pair(L+2,L+1,smooth(q.F.y-.01,q.F.y+.075,p.y))
}
const legAxis=(q,y)=>{const u=y>q.K.y?clamp((y-q.K.y)/(q.H.y-q.K.y)):(y-q.F.y)/(q.K.y-q.F.y),p=y>q.K.y?mix(q.K,q.H,u):mix(q.F,q.K,u);p.y=y;return p}
// ---------------------------------------------------------------- face
const looksHair={swept:'parted',short:'parted',tied:'buzz',curly:'parted',braid:'long',loose:'long',fringe:'long',bun:'buns',long:'long'}
function headMesh(m,s,role,detail,fig){
 const f=fig.fit,cell=[.036,.0105,0][detail],F=(x,y,z)=>f.field(x,y+PLACE.y,z+PLACE.z)
 const near=i=>(f.zone[i]===2||f.zone[i]===28||[1,24,25].includes(f.zone[i])&&f.P[i*3+1]>HIP+(s.female&&!s.young?.425:.44)&&abs(f.P[i*3])<(s.female&&!s.young?lerp(.088,.146,smooth(.425,.485,f.P[i*3+1]-HIP)):f.P[i*3+1]>HIP+.495?.16:.14))
 skinPart(m,s,f,near,cell)
 if(detail)eyesAndBrows(m,s,f,detail)
 if(!s.helm){
  const name=s.locks||looksHair[s.style]||'parted',hood=!!s.hood
  const curly=s.style==='curly'&&detail,tied=s.style==='tied'
  const P=hairPart(m,s,f,curly?'buzz':name,detail,{grow:hood?.0005:curly?.009:tied?.0045:.001,...(s.style==='long'||s.style==='loose'?{from:.02,drop:s.style==='long'?.9:.55}:{})})
  if(curly)curls(m,s,P,detail)
  if(tied)knot(m,s,detail)
  m.locks=P
  if(s.style==='braid')plait(m,s,detail,fig)
 }
 if(s.beard)hairPart(m,s,f,'beard',detail,{beard:true,grow:.001,...({full:{from:.018,drop:1.2,narrow:.2,push:.1},long:{from:.018,drop:.7,narrow:.1,push:.1},short:{from:.012,drop:-.35}}[s.beard]||{})})
 if(s.beard==='long'&&detail)longBeard(m,s,detail)
 if((s.female||role==='king')&&detail)for(const q of [-1,1])m.bone(2).oval(add(PLACE,v(q*.0815,.079,-.006)),.0045,.0095,.0045,gold,6,4,M.metal)
 return F
}
// Short curls set all over the scalp, longer on top.
function curls(m,s,P,detail){
 const rand=rng(s.seed||5),spots=[],gap=detail>1?.0175:.027,c=v(0,.13,-.012)
 for(let i=0;i<P.length;i+=3){
  const p=v(P[i],P[i+1],P[i+2]).sub(PLACE);if(p.y<.07||spots.some(q=>q.distanceTo(p)<gap))continue;spots.push(p)
 }
 for(const p of spots){
  const n=sub(p,c).normalize(),top=smooth(.12,.22,p.y),x=v().crossVectors(n,v(0,1,.3)).normalize(),y=v().crossVectors(x,n),turn=rand()*TAU,spin=rand()<.5?-1:1,r=lerp(.0085,.0135,top)*(.8+.4*rand()),q=hairPaint(s,.78+.42*rand())
  const N=detail>1?5:2,pts=[]
  for(let i=0;i<=N;i++){const u=i/N,a=turn+spin*u*4.6,w=r*(1-.35*u);pts.push(p.clone().addScaledVector(n,-.004+u*lerp(.009,.019,top)).addScaledVector(x,cos(a)*w).addScaledVector(y,sin(a)*w).add(v(0,-.005*u,0)).add(PLACE))}
  tube(m,pts,pts.map((_,i)=>lerp(.0078,.0036,i/N)*(detail>1?1:1.35)),q.c,{sides:4,k:q.k,ao:q.ao,b:2})
 }
}
// A long beard hangs in tapering locks that follow the jaw, then the chest.
function longBeard(m,s,detail){
 const rand=rng((s.seed||3)+5),rows=detail>1?3:2
 for(let j=0;j<rows;j++)for(let i=0,n=detail>1?8-j:4-j;i<n;i++){
  const u=n>1?i/(n-1)*2-1:0,q=hairPaint(s,.8+.3*rand()+.06*j),z=.082+.013*j-.03*u*u,l=.17-.055*abs(u)-.02*(rows-1-j)+.02*rand(),b=(rand()-.5)*.012
  const pts=curve([v(u*.047,.018+.012*u*u,z),v(u*.045,-.02,z+.014),v(u*.034+b,-.02-l*.55,z+.05),v(u*.016+b*1.5,-.02-l,z+.075)],detail>1?10:5)
  tube(m,pts.map(p=>add(PLACE,p)),pts.map((_,k)=>{const t=k/(pts.length-1);return (detail>1?.017-.002*rand():.021)*(.3+.7*smooth(0,.25,t))*(1-t)**.62+.0008}),q.c,{sides:detail>1?6:4,flat:.7,k:q.k,ao:q.ao,b:pair(2,23,.55)})
 }
}
// Hair combed back and bound behind the head.
function knot(m,s,detail){
 const rand=rng(s.seed||3),o=v(0,.158,-.128)
 for(let i=0;i<(detail>1?9:detail?5:2);i++){
  const u=(i+.5)/(detail>1?9:detail?5:2)*2-1,q=hairPaint(s,.8+.3*rand()),w=.02*(1-.3*abs(u))
  const pts=curve([v(u*.05,.205-.02*u*u,-.075),v(u*.016,.166,-.124),v(u*.021,.145,-.147),v(u*.026+.004*rand(),.1,-.148),v(u*.016,.052+.02*rand(),-.128)],detail?8:4)
  tube(m,pts.map(p=>add(PLACE,p)),pts.map((_,k)=>{const t=k/(pts.length-1);return .0105*(t<.35?.72:1)*(1-.75*smooth(.6,1,t))*(detail?1:2)}),q.c,{sides:5,k:q.k,ao:q.ao,b:p=>pair(2,1,smooth(.05,-.05,p.y-PLACE.y)*.4)})
 }
 if(detail)tube(m,[v(0,.172,-.112),v(0,.158,-.139)].map(p=>add(PLACE,p)),[.0165,.0165],leather,{sides:8,k:M.wood,b:2})
}
function plait(m,s,detail,fig){
 const path=curve([v(.05,.05,-.085),v(.095,.0,-.05),v(.112,-.06,.02),v(.104,-.14,.1),v(.092,-.24,.122),v(.086,-.32,.116)],22)
 // It lies on the clothes, not in them.
 for(const [i,p] of path.entries())if(i>6)for(let k=0;k<20&&fig.all(p.x+PLACE.x,p.y+PLACE.y,p.z+PLACE.z)<.044;k++)p.z+=.006
 for(let k=0;k<3;k++){
  const q=hairPaint(s,.82+.14*k)
  const pts=path.map((p,i)=>{const u=i*.86+k*TAU/3,w=.017*(1-.42*i/22);return add(p,v(sin(u)*w,0,sin(u*2)*w*.55))})
  tube(m,pts.map(p=>add(PLACE,p)),pts.map((_,i)=>.0168*(1-.4*i/22)),q.c,{sides:6,k:q.k,ao:q.ao,b:p=>pair(2,1,smooth(.05,-.04,p.y-PLACE.y))})
 }
 if(detail)tube(m,[path[20],path[22]].map(p=>add(PLACE,p)),[.017,.0165],linen,{sides:7,b:1})
}
function band(m,shape,y,h,out,color,{k=M.wood,cols=22,b=torsoBone,tiltZ=0}={}){
 const f=(x,yy,z)=>shape(x,yy,z)-out
 wrap(m,f,2,cols,(r,t)=>{const a=TAU*t;return {o:v(0,y+lerp(-h,h,r)+tiltZ*cos(a),0),d:v(sin(a),0,cos(a))}},(p,n,r)=>({c:tint(color,r===.5?1.08:.84),k,b:b(p)}),.34)
}
for(const r of ['guard','soldier'])looks[r+'_bare']={...looks[r],helm:0}
export const bodyDetails=new Map()
// For the painter's template: the body without strap and bag, which would hide what is under them.
export const draft={bare:false,raw:false}
// Set while another thread does the modelling, see workshop.js.
let smith=null;const nobody=new Mesh().pack();nobody.hands=[]
export const employ=ask=>smith=ask
function standIn(role,detail){for(const r of [role,role.split(/[~+]/)[0],role.split(/[~+]/)[0].replace('_bare',''),role.replace(/![0-9]/,''),role.replace(/[%^~!].*/,'')])for(const d of [detail,1,0,2]){const m=bodyDetails.get(r+d);if(m)return m}return nobody}
// Only a few sets of the traveller's clothes are kept ready.
const tidyWear=()=>{const l=[...bodyDetails.keys()].filter(k=>k.startsWith('wayfarer+'));for(const k of l.slice(0,max(0,l.length-14)))bodyDetails.delete(k)}
// Detail 2 is for conversations, 1 for the street, 0 for distance and shadows.
// Hold closes the right hand (1), the left (2) or both (3).
export function buildBody(role,detail=2,cut=null,hold=0){
 detail=detail===true?2:+detail
 const id=role+detail+(cut||'')+(hold?'h'+hold:'')
 if(bodyDetails.has(id))return bodyDetails.get(id)
 if(smith&&!bodyDetails.has(role+detail)){smith('body',role,detail,true);return standIn(role,detail)}
 if(hold){
  const from=buildBody(role,detail),m=new Mesh();m.v=from.v.slice();m.i=from.i;m.hands=from.hands
  closeHands(m,looks[role]||looks.mason,hold);bodyDetails.set(id,m);return m
 }
 if(cut){const m=sever(buildBody(role,detail),cut);bodyDetails.set(id,m);return m}
 setFineness(detail===1?.54:1)
 const s=looks[role]||looks.mason;role=role.replace(/[%^!]\d+/g,'');const b=s.build,f=!!s.female&&!s.young,fig=figure(s),{J}=fig,m=new Mesh()
 const me=role.startsWith('wayfarer'),W=s.wear||(me?{scarf:1,gloves:1,shirt:1,outer:'jerkin'}:null),vestOn=!W||W.outer!=='none',shirtOn=!W||!!W.shirt||W.outer==='plate'
 const heavy=heavyRole(role)||s.outer==='plate',robe=isRobe(s,role)||s.outer==='robe',work=role==='mason'||role==='forester'||role==='courier'||role==='merchant'||role==='bandit',hood=!!s.hood
 const place=PLACE,accent=heavy?brass:robe?0xdfb263:welt,rows=detail?1:0
 const around=(lo,hi)=>(r,t)=>{const a=TAU*t,y=HIP+lerp(lo,hi,r);return {o:v(0,y,-.004),d:v(sin(a),0,cos(a))}}
 const wide=.2*b,fit=outfit(role,s,robe,heavy),parts=[],piece=(n,dyed,make)=>{const a=m.count;make();parts.push([a,m.count,n,dyed])}
 // --- shirt or gown: torso and sleeves share one volume, so shoulders flow
 const loose=role==='sage'||role==='wraith'?1:0
 const shirt=(x,y,z)=>{
  let d=fig.all(x,y,z)-.0105
  for(let i=0;i<2;i++){
   const q=J[i?1:-1],t=(x-q.S.x)*q.d.x+(y-q.S.y)*q.d.y+(z-q.S.z)*q.d.z
   if(loose&&t>.05)d=min(d,fig.limb(x,y,z,i)-.0105-.075*smooth(.26,.6,t)**1.3)
   else if(t>.04&&t<.6)d-=.0055*(.5+.5*sin(t*92+x*25))*(smooth(.17,.3,t)*smooth(.42,.32,t)+.5*smooth(.13,.05,t))
  }
  const h=y-HIP
  return d-.0045*(.5+.5*sin(h*88+abs(x)*30))*smooth(.24,.16,h)*smooth(.02,.09,h)
 }
 const cloth=rgb(s.tunic),shade=(p,n,c)=>tint(c,.9+.13*wave(p.x*.5,p.y*.6,p.z*.5)-.1*smooth(-.1,-.9,n.y))
 const bare=role==='forester'||role==='cook'||role==='una'||role==='mason'||!!s.rolled,cuff=bare?UPPER+.03:UPPER+FORE-(loose?.045:.02)
 const L=layer(fig.fit,s,detail),neck=p=>(opening(turnAt(p),f)-rise(p))*.16,edge=(r,c,k=0)=>detail?{r,c,k,sides:detail>1?6:3}:null
 // A bodice ends below the shirt. A jerkin goes over the shoulders.
 const thick=heavy?.026:.0185,vestTop=p=>{const a=abs(turnAt(p));return f?lerp(.398,.345,smooth(.5,1.3,a)*smooth(2.5,1.9,a))-height(p):(lerp(heavy?.78:.44,heavy?1.02:1.07,smooth(.1,1.25,a))-rise(p))*.16}
 const body=(p,limb)=>{const c=-(arm(J,p).off+(heavy?.03:.05-.105*clamp(1.05-b,0,.2)));return limb?min(c,-.006):c}
 const vestKeep=(p,limb)=>min(body(p,limb),vestTop(p),height(p)-(robe?.085:-.05))
 if(!shirtOn)skinPart(m,s,fig.fit,i=>[0,1,3,4,6,7,24,25,29].includes(fig.fit.zone[i])&&fig.fit.P[i*3+1]>HIP+.07,[.042,.0125,.0055][detail])
 else garment(m,L,{keep:(p,limb)=>min(neck(p),limb?cuff-arm(J,p).t:height(p)-(robe||!vestOn?.085:-.03)),
  out:p=>{
   const {t}=arm(J,p),h=height(p),far=abs(p.x)>.17*b
   if(loose&&far&&t>.05)return .0105+.075*smooth(.26,.6,t)**1.3
   // Cloth gathers above the cuff, at the elbow and over the belt.
   return .0105+(far&&t>.04?.0055*(.5+.5*sin(t*92+p.x*25))*(smooth(.17,.3,t)*smooth(.42,.32,t)+.5*smooth(.13,.05,t)):.0045*(.5+.5*sin(h*88+abs(p.x)*30))*smooth(.24,.16,h)*smooth(.02,.09,h))
  },
  paint:(p,n)=>({c:shade(p,n,cloth)}),hem:edge(loose?.006:.0045,f||loose?accent:tint(cloth,.8)),under:vestOn?(p,limb)=>vestKeep(p,limb)-.012:null})
 for(const side of [-1,1]){
  const q=J[side]
  const skinArm=(x,y,z)=>fig.limb(x,y,z,side<0?0:1),lower=side<0?4:7,gloved=heavy||me&&!!W.gloves
  skinPart(m,s,fig.fit,i=>{const z=fig.fit.zone[i];return z===lower+1||z===lower&&(bare||v(fig.fit.P[i*3],fig.fit.P[i*3+1],fig.fit.P[i*3+2]).sub(q.S).dot(q.d)>UPPER+FORE-.12)},[.042,.0125,.0055][detail],gloved?rgb(0x5a3827):null)
  if(!s.young&&(!f&&!loose||hood&&f)&&(!me||W.gloves||heavy)){
   // Laced bracers, or steel vambraces for the watch.
   const g=(x,y,z)=>skinArm(x,y,z)-(heavy?.017:.0115)
   wrap(m,g,detail>1?6:2,detail>1?14:detail?11:6,limbRays(q.E.clone().addScaledVector(q.d,.085),q.W.clone().addScaledVector(q.d,-.022),0,1),(p,n,r)=>({c:tint(heavy?iron:hide,r<.12||r>.88?1.35:1),k:heavy?M.metal:M.wood,b:side<0?4:7}),.08)
   if(detail>1)for(const t of [.12,.19,.255]){const o=q.E.clone().addScaledVector(q.d,t);wrap(m,(x,y,z)=>g(x,y,z)-.0035,2,14,limbRays(o,o.clone().addScaledVector(q.d,.011),0,1),()=>({c:accent,k:M.metal,b:side<0?4:7}),.08)}
  }
 }
 // Sleeves of people who work with their hands are rolled up.
 if(bare&&detail)garment(m,L,{keep:(p,limb)=>{if(!limb)return -.02;const {t}=arm(J,p);return min(t-cuff+.034,cuff+.004-t)},out:.0185,paint:(p,n)=>({c:tint(shade(p,n,cloth),1.12)}),hem:edge(.0065,tint(cloth,1.05)),fine:detail>1?1:0})
 // --- bodice, jerkin or breastplate
 const vest=heavy?0x54687f:s.vest,V=(x,y,z)=>{
  let d=fig.torso(x,y,z)-(heavy?.026:.0185)
  if(heavy)d=melt(d,egg(x,y-HIP,z,[0,.37,.05],[.135*b,.15,.1]),.05)
  return d
 }
 const vestOut=p=>!vestOn?.0125:thick+(heavy?.024*smooth(.15,.02,hypot(p.x*.8,height(p)-.36))*smooth(0,.08,p.z):0)
 if(vestOn)piece(fit.sheet,fit.dyed&&'all',()=>garment(m,L,{keep:vestKeep,out:vestOut,
  paint:(p,n)=>{const a=turnAt(p),seam=!heavy&&(abs(abs(a)-.55)<.05||abs(a)<.045);return {c:tint(vest,seam?.62:.93+.12*wave(p.x,p.y,p.z)),k:heavy?M.metal:role==='forester'||me?M.wood:M.cloth}},
  hem:edge(heavy?.0065:.0048,heavy?brass:tint(vest,1.5),heavy?M.metal:0),under:p=>.019-abs(height(p)-.118)}))
 if(detail&&vestOn&&!heavy&&!loose&&role!=='king'&&role!=='cook'&&role!=='host'&&role!=='una'&&!s.apron){
  // Crossed lacing.
  for(let i=0;i<5;i++)for(const q of [-1,1]){
   const y=HIP+.17+i*(f?.04:.048),a=press(V,v(-.017*q,y,.3),v(0,0,1),.002),c=press(V,v(.017*q,y+.03,.3),v(0,0,1),.002)
   tube(m,[a,mix(a,c,.5).add(v(0,0,.002)),c],[.0024,.0026,.0024],accent,{sides:4,b:1})
  }
 }
 // Shirt collar: linen gathered into a narrow band with a soft frill above it.
 if(detail&&!hood&&!heavy&&(!me||shirtOn&&!W.scarf)){
  const g=rgb(f||role==='mason'?linen:tint(cloth,1.2))
  garment(m,L,{keep:p=>min(neck(p)+.004,.017-neck(p)),out:p=>.0145+(detail>1?.0016*sin(turnAt(p)*30):0),paint:p=>({c:tint(g,.92+.07*sin(turnAt(p)*30))}),hem:detail>1?edge(.0042,tint(g,.96)):null,fine:detail>1?1:0})
 }
 // --- belt
 const B=(x,y,z)=>V(x,y,z)-.001
 garment(m,L,{keep:(p,limb)=>limb?-.01:.021-abs(height(p)-.118),out:p=>vestOut(p)+.0065,paint:()=>({c:rgb(heavy?dark:hide),k:M.wood}),hem:detail>1?edge(.0035,tint(heavy?dark:hide,1.45),M.wood):null,fine:detail>1?1:0})
 if(detail){
  const c=press(B,v(0,HIP+.118,.3),v(0,0,1),.009)
  for(const [w,h,d,color] of [[.062,.047,.007,brass],[.041,.027,.0085,dark]])m.bone(1).box(c,w,h,d,color,color===brass?M.metal:M.wood)
  m.box(add(c,v(-.012,0,.004)),.034,.006,.006,brass,M.metal)
  if(!draft.bare){
  const bag=press(B,v(.125*b,HIP+.075,.3),v(.3,0,1).normalize(),.022)
  const u=detail>1?12:7;m.bone(0).oval(bag,.043,.05,.027,leather,u,detail>1?8:5,M.wood);m.oval(add(bag,v(0,.017,.005)),.044,.034,.028,hide,u,detail>1?7:4,M.wood)
  if(detail>1)m.oval(add(bag,v(0,-.002,.033)),.007,.007,.004,brass,7,4,M.metal)
  }
  if(!robe)tube(m,curve([press(B,v(-.02,HIP+.1,.3),v(0,0,1),.008),press(B,v(-.045,HIP+.05,.3),v(0,0,1),.012),press(fig.torso,v(-.05,HIP-.04,.3),v(0,0,1),.03)],5),[.011,.011,.011,.011,.01,.004],hide,{k:M.wood,b:0,flat:.25,sides:6})
 }
 // Without a jerkin the trousers reach up under the belt, and the shirt is tucked in.
 const legs=make=>me&&fit.dyed?piece('legs',true,make):make()
 if(!vestOn&&!robe)legs(()=>garment(m,L,{keep:(p,limb)=>limb?-.01:min(.128-height(p),height(p)+.14),out:.0165,paint:(p,n)=>({c:shade(p,n,s.trouser)}),fine:detail>1?1:0}))
 // --- legs
 if(robe)skirt(m,s,role,detail);else if(!me||s.outer==='plate')tunic(m,s,role,detail)
 for(const side of [-1,1]){
  const q=J[side],i=side<0?0:1,leg=side<0?9:12
  if(!robe)legs(()=>{
   const T=(x,y,z)=>lerp(lerp(fig.shank(x,y,z,i),melt(fig.shank(x,y,z,i),fig.torso(x,y,z)+.004,.05),smooth(HIP-.17,HIP-.07,y))-.012,fig.torso(x,y,z)-.0095,vestOn&&!heavy?smooth(HIP-.13,HIP-.02,y):0)-.005*(.5+.5*sin(y*75+z*30))*smooth(.62,.54,y)*smooth(.42,.5,y)
   // They reach up under the belt, so that nothing gapes between them and the jerkin.
   const high=vestOn&&!heavy?.1:.02;wrap(m,T,detail>1?26:detail?16:6,detail>1?22:detail?16:7,(r,t)=>{const a=TAU*t,y=lerp(HIP+high,.27,r);return {o:legAxis(q,min(y,HIP+.02)).setY(y),d:v(sin(a),0,cos(a))}},
    (p,n)=>({c:shade(p,n,s.trouser),b:legBone(p,q,side)}),high>.05?.19:.118)
  })
  // Boots: shaft, ankle and a shaped sole.
  const ft=restPose(b).bones[leg+2],inv=ft.clone().invert(),size=f?.9:1
  const foot=(x,y,z)=>{const p=v(x,y,z).applyMatrix4(inv);const e=[p.x/size,p.y,p.z/size]
   let d=bar(...e,[0,-.058,-.02],[side*.004,-.071,.108],.044,.036);d=melt(d,egg(...e,[0,-.028,.028],[.041,.045,.066]),.035)
   return melt(max(d,-(p.y+.106)),fig.shank(x,y,z,i)-.0165,.035)}
  const boot=robe?0x4d3022:hide,top=robe?.26:heavy?.47:.405
  wrap(m,foot,detail>1?14:detail?13:4,detail>1?20:detail?24:7,(r,t)=>{const a=TAU*t;return {o:legAxis(q,lerp(top,.115,r)),d:v(sin(a),0,cos(a))}},(p,n,r)=>({c:tint(boot,r<.07?1.4:.92+.14*wave(p.x,p.y,p.z)),k:M.wood,b:legBone(p,q,side)}),.12)
  const sole=xf(ft,v(0,-.062,.038))
  wrap(m,foot,detail>1?12:detail?14:4,detail>1?24:detail?32:7,(r,t)=>{const e=lerp(PI/2,-PI/2,r),a=TAU*t;return {o:sole.clone(),d:v(sin(a)*cos(e),sin(e),cos(a)*cos(e))}},(p,n)=>({c:tint(p.y<.022?dark:boot,1),k:M.wood,b:p.y>.1?legBone(p,q,side):leg+2}),.16)
  // A sole that stands out a little all round, and a heel.
  if(detail){const w=(x,y,z)=>foot(x,clamp(y,.02,.036),z)-.002;wrap(m,w,3,detail>1?26:36,(r,t)=>{const a=TAU*t;return {o:sole.clone().setY(lerp(.027,.003,r)),d:v(sin(a),0,cos(a))}},(p,n)=>({c:tint(boot,.62),k:M.wood,b:leg+2}),.18);m.bone(leg+2).box(xf(ft,v(0,-.1,-.045)).setY(.006),.05,.012,.042,tint(boot,.5),M.wood)}
  if(detail>1&&!robe)for(const y of [.33,.2]){
   const o=legAxis(q,y)
   wrap(m,(x,yy,z)=>foot(x,yy,z)-.0045,2,14,(r,t)=>({o:add(o,v(0,(r-.5)*.017,0)),d:v(sin(TAU*t),0,cos(TAU*t))}),()=>({c:heavy?iron:leather,k:heavy?M.metal:M.wood,b:leg+1}),.12)
  }
  if(heavy)m.bone(leg+1).oval(add(q.K,v(0,-.012,.05)),.058,.076,.038,iron,detail?12:6,detail?8:4,M.metal)
 }
 // --- role pieces
 if(role==='cook'||role==='host'||role==='una'||s.apron)piece(role==='una'?fit.sheet:s.female?sheetOf('goodwife'):'plain',role!=='una',()=>apron(m,s,role,detail,V,L,body))
 if(role==='mason')piece(-1,false,()=>tabard(m,V,detail))
 if(role==='forester'||role==='courier'||role==='king'||s.fur||W?.fur)piece(sheetOf(role==='king'?'king':'forester'),false,()=>mantle(m,s,role,detail,shirt,L))
 if(!draft.bare&&(work||heavy||me&&W.outer==='jerkin'))piece(fit.dyed?sheetOf('wayfarer'):fit.sheet,false,()=>strap(m,V,detail,L,body,vestOut))
 if(heavy)plates(m,s,J,detail)
 if(me&&W.scarf)piece(sheetOf('wayfarer'),!!W.dye?.cape,()=>scarf(m,shirtOn?shirt:(x,y,z)=>fig.all(x,y,z)-.006,detail,s.scarf));if(me&&W.scarf&&detail)piece(-1,false,()=>dagger(m))
 // --- head
 let F;piece(-1,false,()=>F=headMesh(m,s,role,detail,fig))
 if((heavy||me)&&s.helm)piece(role==='soldier'?fit.sheet:sheetOf('guard'),false,()=>helmet(m,detail,place))
 if(hood)cowl(m,s,role,detail,place,L)
 if(role==='king')crown(m,detail,place)
 if(role==='cook'||role==='una')piece(role==='una'?fit.sheet:-1,false,()=>kerchief(m,role,detail,place,F))
 if(me)tidyWear();setFineness(1);refine(m);if(!draft.raw)sew(m,b,fit,parts,buildOf,y=>y>HIP?widthAt(shapeOf(s),(y-HIP)/(J[1].S.y-HIP)):girth(s,(HIP-y)*5).side);m.pack();bodyDetails.set(id,m);return m
}
// The painted clothes, see wear.js.
const buildOf=role=>looks[role].build
// Models still to be built, so the title screen can prepare them one by one.
export const ready=(role,d)=>bodyDetails.has(role+d)
// Close detail when it has been prepared, otherwise the street model.
export const bodyAt=(role,d,hold=0)=>buildBody(role,d===2&&!ready(role,2)?1:d,null,hold)
export const waiting=()=>['wayfarer',...Object.keys(looks).filter(r=>!invented(r))].flatMap(q=>[[q,0],[q,1],[q,2]]).sort((a,b)=>a[1]-b[1]).filter(([q,d])=>!bodyDetails.has(q+d)&&!(d===2&&q.endsWith('_bare')))
function skirt(m,s,role,detail){
 const N=detail?40:14,steps=detail?3:1,rest=restPose(s.build).bones,ids=[],color=rgb(role==='king'?s.tunic:s.trouser),folds=detail?10:7
 const ringAt=(h,a)=>{const pleat=1+(.012+.02*h)*cos(a*folds)+.012*h*sin(a*3+1);const g=girth(s,h);return xf(rest[16+h],v(sin(a)*pleat*g.side,0,cos(a)*pleat*(cos(a)>0?g.front:g.side)))}
 const total=4*steps
 for(let i=0;i<=total;i++)for(let j=0;j<=N;j++){
  const u=i/steps,h=min(3,u|0),t=u-h,a=TAU*j/N,p=mix(ringAt(h,a),ringAt(h+1,a),t)
  const slope=sin(a*folds)*(.1+.42*u/4),n=v(sin(a)+slope*cos(a),.16,cos(a)-slope*sin(a)).normalize()
  const hem=u>3.72?.0:1,fold=.5+.5*cos(a*folds)
  const trim=false
  ids.push(m.vertex(p,n,trim?tint(role==='king'||role==='sage'?0xd9ab5c:color,role==='king'||role==='sage'?1:1.35):tint(color,.7+.36*fold),0,.75+.25*fold,pair(16+h,17+h,t)))
  if(i&&j){const q=ids.length-1,w=N+1;m.i.push(ids[q-w-1],ids[q-1],ids[q],ids[q-w-1],ids[q],ids[q-w])}
 }
 if(detail){
  const rich=role==='king'||role==='sage'||!!s.fine,edge=rich?0xdcae5e:tint(color,1.5)
  piping(m,Array.from({length:N+1},(_,j)=>ringAt(4,TAU*j/N)),.0075,edge,20)
  if(rich)piping(m,Array.from({length:N+1},(_,j)=>mix(ringAt(3,TAU*j/N),ringAt(4,TAU*j/N),.8).add(v(sin(TAU*j/N)*.004,0,cos(TAU*j/N)*.004))),.0042,edge,pair(19,20,.8))
 }
}
// The skirt of a man's tunic falls to mid-thigh and swings with the cloth rings.
function tunic(m,s,role,detail){
 const heavy=heavyRole(role),N=detail?36:12,rows=detail?5:2,rest=restPose(s.build).bones,color=rgb(heavy?s.tunic:s.vest),ids=[],edge=[]
 const spot=(h,a)=>{const i=min(3,h|0),t=h-i,k=(q)=>{const g=girth(s,q);return xf(rest[16+q],v(sin(a)*(.93+.035*h*cos(a*8))*g.side,0,cos(a)*(.9+.035*h*cos(a*8))*(cos(a)>0?g.front:g.side)))};return mix(k(i),k(i+1),t)}
 for(let i=0;i<=rows;i++)for(let j=0;j<=N;j++){
  // Split at the front so a stride does not tear it.
  const a=.05+(TAU-.1)*j/N,h=lerp(.12,1.82,i/rows),p=spot(h,a),sl=sin(a*8)*.3*h/2,n=v(sin(a)+sl*cos(a),.12,cos(a)-sl*sin(a)).normalize(),f=.5+.5*cos(a*8)
  if(i===rows)edge.push(p)
  const q=min(3,h|0);ids.push(m.vertex(p,n,tint(color,.72+.3*f),0,.78+.22*f,pair(16+q,17+q,h-q)))
  if(i&&j){const e=ids.length-1,w=N+1;m.i.push(ids[e-w-1],ids[e-1],ids[e],ids[e-w-1],ids[e],ids[e-w])}
 }
 if(detail)piping(m,edge,.006,heavy?brass:tint(color,1.5),pair(17,18,.82))
}
function piping(m,points,r,color,bone,k=M.cloth){tube(m,points,points.map(()=>r),color,{sides:5,b:bone,k,tip:false})}
function apron(m,s,role,detail,V,L,body){
 const c=s.apron||(role==='una'?0xd2b07c:linen),rest=restPose(s.build).bones,cols=detail?10:4,ids=[]
 for(let i=0;i<=(detail?9:4);i++)for(let j=0;j<=cols;j++){
  const u=i/(detail?9:4)*3.45,h=min(3,u|0),t=u-h,a=(j/cols*2-1)*(.86-.05*u)
  const lift=1.035+(.012+.02*u)*cos(a*(detail?10:7))+.012*u*sin(a*3+1)+.012*u,ripple=lift,G=girth(s,h),K=girth(s,h+1),p=mix(xf(rest[16+h],v(sin(a)*ripple*G.side,0,cos(a)*ripple*G.front)),xf(rest[17+h],v(sin(a)*ripple*K.side,0,cos(a)*ripple*K.front)),t)
  ids.push(m.vertex(p,v(sin(a)-.2*sin(a*11),.1,cos(a)).normalize(),tint(c,j===0||j===cols||i===(detail?9:4)?.82:.93+.1*cos(a*11)),0,1,pair(16+h,17+h,t)))
  if(i&&j){const q=ids.length-1,w=cols+1;m.i.push(ids[q-w-1],ids[q-1],ids[q],ids[q-w-1],ids[q],ids[q-w])}
 }
 // The bib and its straps lie on the bodice and cross at the back.
 const edge=detail?{r:.0032,c:tint(c,.82),sides:detail>1?4:3}:null
 garment(m,L,{keep:(p,limb)=>{
  const h=height(p),x=abs(p.x),front=p.z>-.012,bib=front?min(h-.118,.392-h,lerp(.088,.066,smooth(.12,.39,h))-x):-.03
  const line=front?lerp(.06,.118,smooth(.385,.52,h)):lerp(.02,.118,smooth(.14,.5,h)),band=min(.0125-abs(x-line),h-(front?.375:.12))
  return min(body(p,limb),max(bib,band))
 },out:p=>p.z>-.012&&abs(p.x)<.1&&height(p)<.4?.0245:lerp(.0245,.0215,smooth(.33,.41,height(p))),paint:()=>({c:rgb(c)}),hem:edge,fine:detail>1?2:1})
 if(detail){const o=press(V,v(0,HIP+.125,-.3),v(0,0,-1),.02);for(const q of [-1,1])tube(m,curve([o,add(o,v(q*.045,.018,-.012)),add(o,v(q*.06,-.03,-.01)),add(o,v(q*.012,-.004,-.004))],7),[.004,.012,.015,.013,.012,.011,.008,.004],c,{sides:5,flat:.35,b:0})}
}
function tabard(m,V,detail){
 // Leather work apron, split over the thighs.
 for(const side of [-1,1]){
  const ids=[],rows=detail?6:3,cols=detail?6:3
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
   const u=i/rows,x=side*(.008+.142*j/cols*(1+.12*u)),y=HIP+.105-u*.44,z=.128-.32*(x*x)/.045*.18+.022*u
   ids.push(m.vertex(v(x,y,z-.055*(j/cols)**2),v(x*2.6,.12,1).normalize(),tint(0x6b3a26,i===rows||j===0||j===cols?1.3:.94+.1*wave(x,y,1)),M.wood,1,pair(0,side<0?9:12,smooth(.05,.42,u)*.94)))
   if(i&&j){const q=ids.length-1,w=cols+1;m.i.push(ids[q-w-1],ids[q-1],ids[q],ids[q-w-1],ids[q],ids[q-w])}
  }
 }
}
const overShoulders=(lo,hi)=>(r,t)=>{const a=TAU*t,turn=abs(a>PI?a-TAU:a),e=lerp(min(hi,lerp(.66,1.03,smooth(.25,1.5,turn))),lo,r);return {o:v(0,HIP+.36,-.012),d:v(sin(a)*cos(e),sin(e),cos(a)*cos(e))}}
// A cape over the shoulders: how low it hangs, how far down the arm, and its neck.
const drape=(L,low,down,open)=>(p,limb)=>{const a=turnAt(p),n=(lerp(open*.72,open,smooth(.25,1.4,abs(a)))-rise(p))*.16;return min(n,limb?down-arm(L.J,p).t:height(p)-low+.05*cos(a))}
function mantle(m,s,role,detail,shirt,L){
 const king=role==='king',color=king?0xe9dcc2:role==='courier'?0x5d4436:0x6a5238,N=detail?46:14,rand=rng(912)
 const f=(x,y,z)=>shirt(x,y,z)-(king?.03:.022)
 garment(m,L,{keep:drape(L,king?.3:.335,king?.2:.13,king?1.12:1.02),out:king?.036:.029,paint:()=>({c:tint(color,.78+.3*rand()),ao:.9})})
 if(!detail)return
 // Fur: short overlapping tufts.
 const rows=6
 for(let j=0;j<rows;j++)for(let i=0;i<N;i++){
  if(detail<2&&(i+(j>>1))%2)continue
  const a=TAU*(i+.5*(j&1))/N,turn=abs(a>PI?a-TAU:a),e=lerp(lerp(.6,.92,smooth(.25,1.5,turn)),king?.0:.2,j/(rows-1)),o=v(0,HIP+.36,-.012),d=v(sin(a)*cos(e),sin(e),cos(a)*cos(e))
  let r=0;for(let k=0;k<24;k++){const q=f(o.x+d.x*r,o.y+d.y*r,o.z+d.z*r);if(q>-.0005||r>.36)break;r+=max(.001,-q*.9)}
  const p=o.clone().addScaledVector(d,min(r,.36)),n=normalAt(f,p),l=.036+.022*rand()
  const code=abs(p.x)>.12?pair(1,p.x<0?24:25,smooth(.12,.2,abs(p.x))*.85):1
  tube(m,[p,p.clone().addScaledVector(n,.013).add(v(0,-l*.5,0)),p.clone().addScaledVector(n,.007).add(scale(v(d.x,0,d.z),.022)).add(v((rand()-.5)*.012,-l,0))],(detail<2?[.0165,.0145,.0006]:[.0095,.0088,.0006]),king&&rand()<.07?0x2b2326:tint(color,.76+.42*rand()),{sides:4,flat:.55,b:code})
 }
 if(king)for(const q of [-1,1])m.bone(1).oval(press(f,v(q*.052,HIP+.45,.3),v(0,0,1),.006),.017,.017,.008,gold,10,5,M.metal)
}
function strap(m,V,detail,L,body,over){
 garment(m,L,{keep:(p,limb)=>min(body(p,limb)+.012,height(p)-.11,.021-abs((p.x+.13)*.8+(height(p)-.5)*.6)),out:p=>over(p)+.0065,paint:()=>({c:rgb(leather),k:M.wood}),hem:detail>1?{r:.0034,c:tint(leather,1.35),k:M.wood,sides:4}:null,fine:detail>1?2:detail})
 if(detail){const c=press(V,v(-.062,HIP+.395,.3),v(0,0,1),.013);m.local(at(c,0,0,.86),()=>{m.bone(1).box(v(),.052,.04,.007,brass,M.metal);m.box(v(0,0,.002),.03,.022,.007,leather,M.wood)})}
}
function plates(m,s,J,detail){
 // Layered pauldrons over a mail collar.
 band(m,(x,y,z)=>figure(s).torso(x,y,z),HIP+.545,.03,.02,0x77828f,{k:M.metal,cols:detail?20:8})
 for(const side of [-1,1]){
  const q=J[side],b=side<0?3:6,C=side<0?24:25
  for(let i=0;i<3;i++){
   const o=q.S.clone().addScaledVector(q.d,-.012+i*.036),r=.098-.007*i
   m.local(at(add(o,v(side*.004,.012-i*.004,0)),0,0,side*(.36+.1*i)),()=>{
    const ids=[],R=detail?6:3,N=detail?18:8
    for(let u=0;u<=R;u++)for(let k=0;k<=N;k++){
     const e=lerp(.04,1.5,u/R),a=TAU*k/N,x=sin(a)*sin(e),z=cos(a)*sin(e),y=cos(e)
     ids.push(m.vertex(v(x*r,y*r*.82,z*r*1.06),v(x,y*1.1,z).normalize(),tint(iron,1.02+.1*i),M.metal,1,i===0?pair(C,b,.35):b))
     if(u&&k){const g=ids.length-1,w=N+1;m.i.push(ids[g-w-1],ids[g-1],ids[g],ids[g-w-1],ids[g],ids[g-w])}
    }
    if(detail)piping(m,Array.from({length:N+1},(_,k)=>{const a=TAU*k/N;return v(sin(a)*r*.998,cos(1.5)*r*.82,cos(a)*r*1.058)}),.0042,brass,i===0?pair(C,b,.35):b,M.metal)
   })
  }
 }
 if(!detail)return
 const V=(x,y,z)=>figure(s).torso(x,y,z)-.05
 const crest=add(v(0,HIP+.36,.158),v())
 m.bone(1).oval(crest,.031,.036,.01,gold,16,6,M.metal);m.oval(add(crest,v(0,0,.006)),.019,.023,.008,0x1f5f78,12,5,M.metal)
}
function scarf(m,shirt,detail,dye=0xd2382a){
 const f=(x,y,z)=>shirt(x,y,z)-.018
 for(let k=0;k<3;k++){
  const g=(x,y,z)=>f(x,y,z)-.006*k
  wrap(m,g,detail?5:3,detail?28:10,(r,t)=>{const a=TAU*t,y=HIP+.512+k*.03+lerp(-.026,.028,r)-.016*cos(a+k);return {o:v(0,y,-.004),d:v(sin(a),0,cos(a))}},(p,n,r,t)=>{
   const bulge=.012*sin(PI*r)+.004*sin(TAU*t*5+k*2);p.addScaledVector(n,bulge);n.y+=.7*(r-.5);n.normalize()
   return {c:tint(dye,.74+.34*sin(PI*r)+.05*k),b:p.y>HIP+.56?pair(1,2,.35):1}
  },.19)
 }
 if(!detail)return
 const o=v(.07,HIP+.5,.142);m.bone(1).oval(o,.024,.028,.013,brass,12,6,M.metal);m.oval(add(o,v(0,0,.008)),.014,.017,.008,0x2f6c74,10,5,M.metal)
 return m
}
// Sheathed dagger on the hip.
function dagger(m){
 tube(m,curve([v(.155,HIP+.08,.07),v(.2,HIP-.08,.02),v(.225,HIP-.25,-.04)],6),[.021,.02,.019,.017,.015,.013,.007],hide,{k:M.wood,b:0,flat:.55,sides:7})
 tube(m,[v(.15,HIP+.09,.08),v(.13,HIP+.17,.11)],[.0105,.0125],dark,{k:M.wood,b:0,sides:7});m.bone(0).oval(v(.127,HIP+.181,.114),.017,.016,.017,brass,9,6,M.metal)
 tube(m,[v(.122,HIP+.088,.055),v(.18,HIP+.092,.1)],[.008,.008],gold,{k:M.metal,b:0,sides:6})
}
// Someone who came back from the dead owns nothing but what they were buried in
// (rags), and later plain clothes of undyed wool. Both are looks of their own.
const wool=[[0xb3a482,0x7a6a52,0x5b5142],[0xa8977a,0x6b5d4c,0x51483c],[0xbdb094,0x857052,0x635645]]
export function garbed(role,garb){
 const key=role+'~'+garb;if(!looks[key]){const s=looks[role]||looks.mason,c=wool[(s.seed||0)%3];looks[key]={...s,helm:0,plate:0,apron:0,fur:0,fine:0,hood:0,...(garb==='plain'?{tunic:c[0],vest:c[1],trouser:c[2]}:{hood:0})}}
 return key
}
// role%3 is another person in the same clothes, role^1 and role^2 the same one
// with grey and with white hair.
const mixed=(a,b,k)=>[16,8,0].reduce((q,s)=>q|Math.round((a>>s&255)*(1-k)+(b>>s&255)*k)<<s,0)
export function faceKey(a){
 if(a.raider)return 'soldierkarth'
 let key=a.role
 if(a.face&&looks[a.role]){key=a.role+'%'+a.face;if(!looks[key]){const s=looks[a.role],n=a.face,r=rng(n*811+17),o=crowd['far'+((s.female?40:10)+n*7%30)];r();looks[key]={...s,seed:3000+n*13,skin:o.skin,hair:o.hair,eyes:o.eyes,style:s.helm||s.hood?s.style:o.style,locks:o.locks,beard:s.female?undefined:r()<.55?['short','full','long'][n%3]:undefined,stubble:!s.female,age:0,jaw:o.jaw,nose:o.nose,face:o.face,shape:r()<.4?o.shape:s.shape,freckles:0}}}
 // Somebody who took over a place wears its clothes, with the face that always was his.
 if(a.self&&looks[a.self]&&looks[a.role]&&a.self!==a.role){let n=7;for(const c of a.self)n=(n*31+c.charCodeAt(0))%900000;key=a.role+'%'+(100000+n);if(!looks[key]){const s=looks[a.role],o=looks[a.self],cap=s.helm||s.hood;looks[key]={...s,seed:o.seed,skin:o.skin,hair:o.hair,eyes:o.eyes,style:cap?s.style:o.style,locks:o.locks,beard:o.beard,stubble:o.stubble,jaw:o.jaw,nose:o.nose,face:o.face,freckles:o.freckles,age:o.age,build:o.build,bulk:o.bulk,shape:o.shape}}}
 if(a.elder&&!looks[a.role]?.age&&!looks[key]?.young){const k=key+'^'+a.elder;if(!looks[k]&&looks[key]){const s=looks[key];looks[k]={...s,hair:mixed(s.hair,a.elder>1?0xd8d4cc:0x9a948c,a.elder>1?.86:.55),age:1,shape:a.elder>1?(['stout','heavy'].includes(s.shape)?'stout':'aged'):s.shape}}if(looks[k])key=k}
 // role!2 is the same person after days without food, up to !4.
 if(a.frail&&looks[key]&&!looks[key].young){const k=key+'!'+a.frail;if(!looks[k]){const s=looks[key],n=a.frail/4;looks[k]={...s,thin:n,skin:mixed(s.skin,0xa8967e,.46*n)}}key=k}
 return key
}
export const bareRole=a=>a.garb?garbed(faceKey(a),a.garb):a.bare?a.role+'_bare':faceKey(a)
function heavyRole(r){return /^(guard|soldier)/.test(r)&&!r.includes('~')}
// The body alone, in a plain linen shift. It shows through torn clothes.
export function naked(role,detail=1,cut=null,hold=0){
 detail=min(1,detail);role=role.split('~')[0].replace('_bare','');const id='skin:'+role+detail+(cut||'')+(hold?'h'+hold:'');if(bodyDetails.has(id))return bodyDetails.get(id)
 if(smith&&!bodyDetails.has('skin:'+role+detail)){smith('naked',role,detail,true);return bodyDetails.get('skin:'+role+(1-detail))||nobody}
 if(cut){const m=sever(naked(role,detail),cut);bodyDetails.set(id,m);return m}
 const o={...(looks[role]||looks.mason),helm:0,hood:0}
 if(hold){const from=naked(role,detail),m=new Mesh();m.v=from.v.slice();m.i=from.i;m.hands=from.hands;closeHands(m,o,hold);bodyDetails.set(id,m);return m}
 setFineness(detail===1?.54:1);const m=new Mesh(),fig=figure(o),{J}=fig,f=!!o.female,Z=fig.fit.zone,P=fig.fit.P,cell=[.042,.0125][detail]
 skinPart(m,o,fig.fit,i=>Z[i]>=3&&Z[i]<=14||(Z[i]===24||Z[i]===25||Z[i]===1)&&P[i*3+1]>HIP+.33,cell)
 garment(m,layer(fig.fit,o,detail),{keep:(p,limb)=>min((opening(turnAt(p),f)-rise(p))*.16-.004,limb?.07-arm(J,p).t:height(p)+.1),out:.0055,paint:(p,n)=>({c:tint(0xa8946c,.92+.1*wave(p.x,p.y,p.z))}),hem:detail?{r:.003,c:0x9c8f72,k:0,sides:3}:null})
 headMesh(m,o,role,detail,fig);setFineness(1);refine(m);m.pack();bodyDetails.set(id,m);return m
}
// ---- the dead. Flesh and cloth go their own ways: cloth tears, fades and sinks
// onto the bones, and is still there when all else is gone.
export const RAG=.62
// Cloth on the dead: holes after a day, rags after three, a few threads in the end.
export const wornOf=(rot,grow,h=0)=>.8*smooth(.1,1.02,rot)+.32*grow+1.7*smooth(100,230,h)
export const rustOf=h=>1.2*smooth(110,430,h)
export function drawDead(r,a,bones,c,rot,grow,{near=1,cut=null,tone=1,radius=4,bone=1.04,shadow=true,hours=0}={}){
 const role=bareRole(a),s=looks[a.role]||looks.mason
 if(rot<=.12&&!a.garb){r.draw(buildBody(role,near,cut),bones,c,radius,1,shadow,tone,false,a.dirt>.03?[rot,1,2,1,a.dirt]:rot);return}
 if(rot<1)r.draw(naked(role,near,cut),bones,c,radius,1,shadow,tone,false,rot)
 if(rot>.3)r.draw(skeleton(s.build,grow>.45),bones,c,radius,1,rot>.8&&shadow,bone)
 // After ten days no thread is left, after eighteen no armour.
 if(hours<232||hours<432&&/^(guard|soldier|king)/.test(role))r.draw(buildBody(role,near,cut),bones,c,radius,1,shadow&&hours<150,tone,false,[smooth(.5,1.05,rot),2,2+wornOf(rot,grow,hours),rustOf(hours),clamp(.2+rot*.8+.2*grow)])
}
// The living in what they wear now.
export function drawLiving(r,a,bones,c,detail,hold,radius,shadow,tone){
 const role=bareRole(a)
 if(a.garb!=='rags'){r.draw(bodyAt(role,detail,hold),bones,c,radius,1,shadow,tone,false,a.dirt>.03?[0,1,2,1,a.dirt]:0);return}
 r.draw(naked(role,detail,null,hold),bones,c,radius,1,false,tone,false,[0,1,2,1,a.dirt||0]);r.draw(buildBody(role,min(1,detail)),bones,c,radius,1,shadow,tone,false,[0,2,RAG,0,.45+.55*(a.dirt||0)])
}
function cowl(m,s,role,detail,place,L){
 // An open hood: outer shell, dark lining, and folds that settle on the shoulders.
 const c=rgb(s.hood),R=detail?14:6,N=detail?20:8,rim=[]
 for(const inside of [0,1]){
  const ids=[]
  for(let i=0;i<=R;i++)for(let j=0;j<=N;j++){
   const u=i/R,a=lerp(-2.32,2.32,j/N),deep=smooth(0,.55,u),wrapd=sin(u*PI*.5)
   const open=1-.88*u**2.3,r=(inside?.93:1)*lerp(.137,.128,u)
   const x=sin(a)*r*open*(1+.05*cos(a*2)),y=.142+cos(a)*(.139+.013*(1-u))*open*(inside?.95:1)+(cos(a)<0?-.045*(1-u):0)
   const z=.094-.036*abs(sin(a))-.232*wrapd-(inside?-.006:0)+.02*(1-u)*max(0,cos(a))
   const p=v(x,y,z),n=v(sin(a)*(1-.35*u),cos(a)*(1-.3*u),-.18-1.1*u**2).normalize();if(inside)n.negate()
   const code=y<.03?pair(2,1,smooth(.03,-.04,y)):2
   if(!i&&!inside)rim.push(add(place,p))
   ids.push(m.vertex(add(place,p),n,tint(c,inside?.52:.8+.2*cos(a*7+u*4)),0,inside?.6:1,code))
   if(i&&j){const q=ids.length-1,w=N+1;m.i.push(ids[q-w-1],ids[q-1],ids[q],ids[q-w-1],ids[q],ids[q-w])}
  }
 }
 if(detail)piping(m,rim,.0062,role==='wraith'?0x46606e:s.rogue?0x57503c:0xd2a455,p=>{const y=p.y-place.y;return y<.03?pair(2,1,smooth(.03,-.04,y)):2})
 // Two folds of the same cloth lie on the shoulders.
 for(let k=0;k<2;k++)garment(m,L,{keep:drape(L,k?.43:.33,k?.03:.135,1.13),out:p=>{const u=turnAt(p);return .033+.011*k+.004*sin(u*7+k*2)+.004*sin(height(p)*60+k)},
  paint:(p,n)=>({c:tint(c,.84+.2*n.y+.1*sin(turnAt(p)*7+k*2))}),hem:detail?{r:.0062,c:tint(c,k?1.1:1.25),sides:detail>1?5:3}:null})
}
function helmet(m,detail,place){
 const N=detail?26:10,R=detail?9:4,ids=[],rim=[]
 for(let i=0;i<=R;i++)for(let j=0;j<=N;j++){
  const e=lerp(-.12,PI/2,i/R),a=(j/N*2-1)*PI,q=abs(a)
  // The brow is cut high over the face; cheek guards and neck sweep lower.
  const drop=i===0?(q<.5?0:.052*smooth(.5,1.05,q)):0,ridge=.004*Math.exp(-((sin(a)*cos(e))**2)*260)
  const p=v(sin(a)*cos(e)*(.103+ridge),.172+sin(e)*(.124+ridge)-drop,-.008+cos(a)*cos(e)*(.123+ridge))
  ids.push(m.vertex(add(place,p),v(sin(a)*cos(e),sin(e),cos(a)*cos(e)),tint(iron,1.02+.16*(ridge>.002?1:0)),M.metal,1,2))
  if(!i)rim.push(add(place,p))
  if(i&&j){const g=ids.length-1,w=N+1;m.i.push(ids[g-w-1],ids[g-1],ids[g],ids[g-w-1],ids[g],ids[g-w])}
 }
 piping(m,rim,.0055,brass,2,M.metal)
 // Nasal and hinged cheek plates.
 tube(m,[v(0,.182,.118),v(0,.15,.121),v(0,.108,.128)].map(p=>add(place,p)),[.0125,.0095,.0105],silver,{k:M.metal,b:2,sides:6,flat:.4})
 for(const side of [-1,1]){
  const q=[[.098,.135,-.012],[.101,.09,.012],[.093,.05,.034]].map(([x,y,z])=>add(place,v(side*x,y,z)))
  tube(m,detail?curve(q,5):q,detail?[.03,.034,.034,.03,.022,.008]:[.03,.034,.01],iron,{k:M.metal,b:2,sides:8,flat:.22,up:v(0,0,1).cross(v(0,1,0))})
  if(detail)m.bone(2).oval(add(place,v(side*.106,.138,-.008)),.006,.0095,.0095,brass,9,5,M.metal)
 }
}
function crown(m,detail,place){
 const N=detail?40:16,ids=[]
 for(let i=0;i<=2;i++)for(let j=0;j<=N;j++){
  const a=TAU*j/N,peak=max(0,cos(a*8))**1.6,y=[.198,.226,.236+.042*peak][i],r=[1,1.03,1.07+.03*peak][i]
  ids.push(m.vertex(add(place,v(sin(a)*.102*r,y,-.01+cos(a)*.121*r)),v(sin(a),.12,cos(a)).normalize(),tint(i?gold:brass,i===2?1.12:1),M.metal,1,2))
  if(i&&j){const g=ids.length-1,w=N+1;m.i.push(ids[g-w-1],ids[g-1],ids[g],ids[g-w-1],ids[g],ids[g-w])}
 }
 if(detail)for(let i=0;i<8;i++){const a=TAU*i/8;m.local(at(add(place,v(sin(a)*.107,.217,-.01+cos(a)*.127)),a),()=>m.bone(2).oval(v(),.0085,.0105,.005,i%2?0x1c7f72:0xb01f30,9,5,M.metal));m.bone(2).oval(add(place,v(sin(a)*.113,.281,-.01+cos(a)*.134)),.005,.005,.005,gold,7,5,M.metal)}
}
function kerchief(m,role,detail,place,F){
 if(role==='una'){
  // Meadow flowers braided along the hairline.
  if(detail>1)for(let i=0;i<9;i++){const a=-1.15+i*.29,d=v(sin(a),0,cos(a)),p=add(place,press(F,v(d.x*.14,.217-.012*abs(a),d.z*.14),d,.026));for(let k=0;k<5;k++){const u=k*TAU/5,x=v(cos(a),0,-sin(a));m.bone(2).oval(add(p,add(scale(x,cos(u)*.0072),v(0,sin(u)*.0072,0))),.0058,.0058,.0028,[0xf4efe2,0xf0b8c0,0x9db7e8][i%3],6,4)}m.oval(add(p,scale(d,.003)),.0036,.0036,.0036,0xf2c04c,6,4)}
  return
 }
 // Folded linen, tied under the hair. It lies on the outermost locks.
 const N=detail?32:12,P=m.locks,level=a=>.158+.054*cos(a),R=new Float32Array(N).fill(.09)
 for(let i=0;i<P.length;i+=3){
  const x=P[i]-place.x,y=P[i+1]-place.y,z=P[i+2]-place.z+.012,a=(atan2(x,z)+TAU)%TAU,j=Math.round(a/TAU*N)%N
  if(abs(y-level(a))<.024)for(const q of [j,(j+1)%N,(j+N-1)%N])R[q]=max(R[q],hypot(x,z))
 }
 const S=R.map((r,i)=>lerp(r,(R[(i+1)%N]+R[(i+N-1)%N])/2,.5)+.0015)
 const ids=[],H=detail?4:2
 for(let i=0;i<=N;i++)for(let j=0;j<=H;j++){
  const a=TAU*i/N,u=j/H*2-1,d=v(sin(a),0,cos(a)),r=S[i%N]+.004*(1-u*u)-.004*(abs(u)>.9?1:0)
  ids.push(m.vertex(add(place,v(d.x*r,level(a)+u*.0135,d.z*r-.012)),v(d.x,u*.55,d.z).normalize(),tint(linen,.94+.07*sin(u*5+a*2)),0,1,2))
  if(i&&j){const q=ids.length-1,w=H+1;m.i.push(ids[q-w-1],ids[q],ids[q-1],ids[q-w-1],ids[q-w],ids[q])}
 }
}
// ---------------------------------------------------------------- wounds
// Remove the skin that spans a severed joint, and hold each side to one bone.
const cutBones={head:[2,21,22,23,26,27],'right arm':[4,5,28],'left arm':[7,8,29],'right leg':[10,11,30],'left leg':[13,14,31]}
function sever(source,cut){
 const m=new Mesh(),own=new Set(cutBones[cut]||[])
 m.v=source.v.slice()
 const group=new Uint8Array(m.v.length/12)
 for(let i=0;i<group.length;i++){
  const code=m.v[i*12+10],a=code%32,b=(code/32|0)%32,bone=mainBone(code)
  group[i]=own.has(bone)?1:0
  if(code>=32&&own.has(a)!==own.has(b))m.v[i*12+10]=bone
 }
 const keep=[]
 for(let i=0;i<source.i.length;i+=3){
  const a=source.i[i],b=source.i[i+1],c=source.i[i+2]
  if(group[a]===group[b]&&group[b]===group[c])keep.push(a,b,c)
 }
 m.i=source.i instanceof Uint32Array?new Uint32Array(keep):new Uint16Array(keep)
 return m
}
