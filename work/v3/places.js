import {v,sin,cos,abs,min,max,hypot,atan2,smooth,lerp,clamp,noise,PI,floor} from './core.js'
import {river,SEA,shore,eastRoad} from './layout.js'
import {snowLine,lakeNear,outside as outsideOf,roadAt,built,siteAt} from './beyond.js'
// The country between the villages: a lake that spills down to the river, a
// farm, a watch hill and a clearing in the wood. Everything that shapes land,
// water, paths or planting there is decided in this file.
export const LAKE={x:62,z:-58,rx:20,rz:14.5,level:2.6}
export const FARM={x:60,z:20,hx:25,hz:21,y:1.55}
export const HILL={x:98,z:46,top:14.8}
export const CLEARING={x:-50,z:-15,y:1.35}
// Frosthold stands far out on the high ground west of the castle, above the snow line.
export const HIGH={x:-128,z:-128,y:55.5,r:15}
export const HIGHFIRE={x:-128,z:-128}
export const LAIR={x:-150,z:-150,y:53.2}
// Its own mountain, a good ride from the castle.
export const highland=(x,z)=>x<-4&&x>-196&&z<-62&&z>-196
export const snowAt=(x,z)=>max(1-smooth(38,58,hypot(x-HIGH.x,z-HIGH.z)),snowLine(x,z))
export const LANDING={x:85,z:-56,y:3.05}
export const FIELDS=[{x0:58,x1:82,z0:4.5,z1:16.5}]
export const PASTURE={x0:57,x1:82,z0:20,z1:27.5}
export const GARDEN={x0:40,x1:48,z0:-.2,z1:3.6}
// Newhollow, in the forest west of Bellwick. Its houses go up one after another
// while the game is played; s.hollow remembers how far each one is.
export const HOLLOW={x:-52,z:24,y:1.25}
// The hospital stands on level ground cut into the hill between Newhollow and Bellwick (hospital.js).
export const HOSPITAL={x:-58,z:50,y:1.25}
const inWard=(x,z)=>x>-84&&x<-32&&z>24&&z<82?hypot(max(0,abs(x-HOSPITAL.x)-7.6),max(0,abs(z-HOSPITAL.z)-10.4)):99
// Alderwick, the great school (academy.js), on a terrace cut into the hill north of Goldleaf Lane.
export const ACADEMY={x:-78,z:94,y:6}
const inSchool=(x,z)=>x<-34&&x>-122&&z>52&&z<136?hypot(max(0,abs(x-ACADEMY.x)-28.5),max(0,abs(z-ACADEMY.z)-26)):99
// Nothing may grow here: the hospital with its herb beds, the way to its door, and the middle of the Hollow Stones.
export const cleared=(x,z)=>inSchool(x,z)<=0&&!(z>ACADEMY.z+1&&abs(x-ACADEMY.x)>15)||(abs(x-HOSPITAL.x)<6.6&&abs(z-HOSPITAL.z)<11.4||abs(x-HOSPITAL.x)<2.6&&z<HOSPITAL.z&&z>HOSPITAL.z-15)||hypot(x-RING.x,z-RING.z)<4.2
export const plots=[
 {id:'new0',x:-62.5,z:24,angle:PI/2,type:'wood0',title:'Hask’s house'},
 {id:'new1',x:-52,z:35,angle:PI,type:'wood1',title:'Dunstan and Maren’s house'},
 {id:'new2',x:-41.8,z:25.5,angle:-PI/2,type:'wood2',title:'The bee house'},
 {id:'new3',x:-62,z:14.2,angle:PI/2,type:'wood3',title:'Newhollow hall'}
]
// The Glass School stands on a levelled crag north-east of Bellwick.
export const SCHOOL={x:50,z:62,y:17.5}
export const PRACTICE={x:33,z:61,y:17.5}
export const POND={x:34,z:74,r:3.2,y:17.32}
export const RING={x:-86,z:-6,y:1.1}
export const ISLE={x:57.5,z:-60,y:3.15}
const crag=(x,z)=>hypot(max(0,abs(x-41)-18),max(0,abs(z-64)-14.5))
export const onCrag=(x,z)=>x>9&&x<74&&z>35&&z<93
const inRing=(x,z,r)=>hypot(x-RING.x,z-RING.z)<r
// Water frozen by magic carries weight until it thaws.
export const iceAt=(s,x,z)=>{for(const i of s.ice||[])if(i.till>s.time&&hypot(x-i.x,z-i.z)<i.r*.96)return i.y;return null}
const inHollow=(x,z,r)=>hypot(x-HOLLOW.x,z-HOLLOW.z)<r
// Paved ground of the school yard, and the pond in its kerb.
export const paved=(x,z)=>onCrag(x,z)&&(hypot(x-PRACTICE.x,z-PRACTICE.z)<6.2||hypot(x-POND.x,z-POND.z)<POND.r+.75)
export const onPlot=(x,z)=>inSchool(x,z)<=0&&schoolPaved(x,z)?true:outsideOf(x,z)>90?built(x,z):x>0?paved(x,z)||x<23&&onInn(x,z):x<-64&&x>-100&&onLane(x,z)||abs(x-HOSPITAL.x)<5.9&&z>40&&z<60&&abs(x-HOSPITAL.x)<5.9&&abs(z-HOSPITAL.z)<8.6||x<-34&&x>-70&&plots.some(p=>abs(x-p.x)<4.3&&abs(z-p.z)<4.3)
// The paving of Goldleaf Lane, the ways to its doors, the forge yard, the houses.
export const onLane=(x,z,m=0)=>z>LANE.z0-1-m&&z<LANE.z1+1.4+m&&abs(x-laneX(z))<2.85+m||LANE.houses.some(h=>h.type==='chapel'?abs(x-h.x)<3.2+m&&abs(z-h.z)<6.6+m:abs(x-h.x)<3.1+m&&abs(z-h.z)<3.1+m||abs(z-h.z)<.9+m&&(x-h.x)*(x-laneX(z))<0||h.type==='smithy'&&abs(x-h.x-.4)<3.6+m&&z<h.z&&z>h.z-9.4-m)
const onInn=(x,z)=>x>5.6&&x<14.2&&z>-3&&z<8.1||x>13.8&&x<20.3&&z>2.8&&z<10.2
// Two plots at the edge of Bellwick, levelled out of the slope.
// Homes scattered over the country, each on its own small shelf of level ground.
export const LONE=[
 {id:'orrs',x:-10.6,z:20,y:.9,angle:PI/2,type:'hut',title:'Orr’s house'},
 {id:'vales',x:11.4,z:20.6,y:.9,angle:-PI/2,type:'wood0',title:'Vale’s house'},
 {id:'ivas',x:23,z:-1.4,y:2.1,angle:-PI/2,type:'wood2b',title:'Iva’s house on the River Road'},
 {id:'seras',x:-25,z:12,y:3.1,angle:PI/2,type:'wood1b',title:'Sera’s house in Thornwood'},
 {id:'brams',x:-40,z:-7,y:1.3,angle:-PI/2,type:'wood0b',title:'Bram’s cabin'},
 {id:'corvins',x:12,z:32,y:3.9,angle:-PI/2,type:'hut',title:'Corvin’s house by Amber Pass'},
 {id:'wrens',x:-25,z:-15,y:2.2,angle:PI/2,type:'wood2c',title:'Wren’s house above the river'}
]
// Goldleaf Lane, a street in the golden part of Mothlight Wood (lane.js).
export const laneX=z=>-82+1.6*sin((z-10)*.12)
export const LANE={y:1.2,x:-82,z0:4,z1:41.5,houses:[
 {id:'smithy',x:-89.4,z:14,angle:PI/2,type:'smithy',title:'The smithy'},
 {id:'gold1',x:-88.8,z:24,angle:PI/2,type:'gable1',title:'Slate house on Goldleaf Lane'},
 {id:'gold2',x:-88.6,z:33.5,angle:PI/2,type:'gable0',title:'Thatched cottage on Goldleaf Lane'},
 {id:'gold3',x:-74.4,z:12,angle:-PI/2,type:'gable2',title:'Stone cottage on Goldleaf Lane'},
 {id:'gold4',x:-74.4,z:20.8,angle:-PI/2,type:'gable1',title:'Tall house on Goldleaf Lane'},
 {id:'gold5',x:-75.4,z:31.5,angle:-PI/2,type:'gable0',title:'Cottage by the lamp'},
 {id:'chapel',x:-83.2,z:48,angle:PI,type:'chapel',title:'Goldleaf Chapel'}]}
const inLane=(x,z,m=0)=>hypot(max(0,abs(x+82)-12.5-m),max(0,abs(z-28)-25-m))
// Level ground for the big inn at Bellwick, and the pit of its cellar: cells
// where no earth is drawn.
const INN=[[5.6,14.8,-2.9,8.3],[14,20.3,2.9,10.3]],innGround=(x,z)=>min(...INN.map(([a,b,c,d])=>hypot(max(0,a-x,x-b),max(0,c-z,z-d))))
export const PITS=[[14,19,4,9]]
const lone=(x,z,r)=>LONE.find(q=>abs(x-q.x)<r&&abs(z-q.z)<r&&hypot(x-q.x,z-q.z)<r)
export const homes=[
 ...LONE.map(({y,...q})=>q),...LANE.houses,
 {id:'hospital',x:HOSPITAL.x,z:HOSPITAL.z,angle:PI,type:'hospital',title:'Hospital of Saint Alder'},
 {id:'ahall',x:ACADEMY.x,z:ACADEMY.z+11,angle:PI,type:'ahall',title:'Alderwick · the Great Hall'},
 {id:'arcane',x:ACADEMY.x-17.5,z:ACADEMY.z-6,angle:PI/2,type:'arcane',title:'Alderwick · the Hall of Magic'},
 {id:'letters',x:ACADEMY.x+17.5,z:ACADEMY.z-6,angle:-PI/2,type:'letters',title:'Alderwick · the Hall of Letters'},
 {id:'farm',x:45,z:10,angle:PI/2,type:'farm',title:'Harrow Farm'},
 {id:'barn',x:47,z:23.5,angle:PI/2,type:'barn',title:'The barn'},
 {id:'mill',x:64,z:33,angle:PI,type:'mill',title:'Windmill'},
 {id:'hut',x:-50,z:-15,angle:0,type:'hut',title:'Hunter’s cabin'},
 {id:'mere',x:85.6,z:-56,angle:-PI/2,type:'mere',title:'House on the mere'},
 {id:'high0',x:-139.5,z:-128.5,angle:PI/2,type:'alp0',title:'The Wolf’s Head'},
 {id:'high1',x:-117,z:-136,angle:-PI/2,type:'alp1',title:'Weaver’s house'},
 {id:'high2',x:-129.5,z:-115,angle:PI,type:'alp2',title:'Goatherd’s house'},
 {id:'high3',x:-129,z:-142,angle:0,type:'alp3',title:'Frosthold forge'},
 {id:'watch',x:98,z:46,angle:0,type:'keep',title:'Watch Hill'}
]
// Distance from the middle of the lake, 1 at the shore.
export function lakeR(x,z){
 const dx=(x-LAKE.x)/LAKE.rx,dz=(z-LAKE.z)/LAKE.rz,r=hypot(dx,dz);if(r>2.6)return r
 const a=atan2(dx,dz);return r/(1+.085*sin(3*a+1)+.055*sin(5*a+.4)+.03*sin(8*a))
}
// The overflow of the lake: x, z and water level, from the lip to the river.
const course=[[61,-46.5,2.6],[59,-42.5,2.52],[59.5,-39.5,1.9],[63,-37,1.62],[66,-34.4,.86],[65.6,-31.2,.5],[63.8,-28.6,-.32],[64.5,-25.2,-.76]]
export function streamAt(x,z){
 if(x<49)return beckAt(x,z)
 if(x<54||x>71||z<-49||z>-22)return null
 let best=null,d0=99
 for(let i=1;i<course.length;i++){
  const a=course[i-1],b=course[i],ux=b[0]-a[0],uz=b[1]-a[1],l=hypot(ux,uz),t=clamp(((x-a[0])*ux+(z-a[1])*uz)/(l*l)),d=hypot(x-a[0]-ux*t,z-a[1]-uz*t)
  if(d<d0){d0=d;best={d,y:lerp(a[2],b[2],t),fx:ux/l,fz:uz/l,drop:(a[2]-b[2])/l}}
 }
 return best
}
export const streamCourse=course
// The Lion Beck. It rises beside the castle, falls over the crag into a pool,
// runs along a shelf, falls once more and ends in the lake. x, z, level, half width.
export const beck=[
 [[24.4,-78,33.5,1.5],[23.6,-74.6,33.42,1.05],[21.9,-70.4,33.32,1.05],[21.4,-65.7,33.2,1.15]],
 [[21.4,-60,14.2,3.1],[24.4,-58.8,14.12,1.6],[27,-58.1,14.02,1.3],[30.3,-58,13.9,1.25]],
 [[34.3,-58,3.05,2.4],[37.4,-58.3,2.86,1.5],[40.4,-58.6,2.72,1.6],[43.4,-58.6,2.62,2],[46.4,-58.6,2.6,2.4]]
]
// Where it falls: the lip, the way it leaves it, the pool below.
export const FALLS=[{x:21.4,z:-65.6,dx:0,dz:1,top:33.24,foot:14.2,out:3.7,w:1.05,size:1.35},{x:30.2,z:-58,dx:1,dz:0,top:13.94,foot:3.05,out:3,w:1.15,size:1}]
export function beckAt(x,z){
 if(x<17||x>49||z<-83||z>-53)return null
 let best=null
 beck.forEach((c,k)=>{for(let i=1;i<c.length;i++){
  const a=c[i-1],b=c[i],ux=b[0]-a[0],uz=b[1]-a[1],l=hypot(ux,uz),raw=((x-a[0])*ux+(z-a[1])*uz)/(l*l);if(raw>1&&i===c.length-1&&k<2)continue
  const t=clamp(raw),e=hypot(x-a[0]-ux*t,z-a[1]-uz*t)-lerp(a[3],b[3],t)
  if(!best||e<best.e)best={e,d:e+1.62,y:lerp(a[2],b[2],t),fx:ux/l,fz:uz/l,drop:.03+(a[2]-b[2])/l,k}
 }})
 return best
}
// Trodden ways. Each point is x, z and the height the way is cut to.
const ways=[
 [[84,-7.6,1.2],[84,-13,.7],[84,-19,.2]],
 [[84,-30,.2],[84.6,-39,1.5],[82.8,-47,2.95],[82.6,-56,3]],
 [[57,-3.4,1.1],[56,1,1.5],[53,8,1.55],[52.6,15,1.55],[53,24,1.55]],
 [[54,18.4,1.55],[70,18.4,1.55],[84,19,1.8],[93,21,3.2],[104,29,6.4],[110,42,9.8],[105,53,12.8],[98,54,14.5],[98,50,14.8]],
 [[54,18.4,1.55],[55,28.5,1.55],[64,29.2,1.55]],
 [[-50,4.4,1.25],[-51.4,-2,1.3],[-50,-9.4,1.35]],
 [[-52,4.3,1.3],[-52.5,11,1.27],[-52,20,1.25]],
 [[-52,21,1.25],[-58.4,24,1.25]],[[-62.5,28.4,1.25],[-68,27,1.2],[-75,25.6,1.2],[-81,25.4,1.2]],[[-52,24.5,1.25],[-56.5,28.6,1.25],[-62.5,28.4,1.25]],[[-52,27,1.25],[-52,30.6,1.25]],[[-82,40.5,1.2],[-77,45,1.2],[-76,54,1.5],[-77,61,3.4],[-78,68.5,6],[-78,92,6]],[[-78,88,6],[-88,88,6]],[[-78,88,6],[-68,88,6]],[[-56.5,28.6,1.25],[-58,33,1.25],[-58,41.4,1.25]],[[-50,24.5,1.25],[-45,25.5,1.25]],[[-52.4,14.2,1.25],[-57.6,14.2,1.25]],
 [[7.6,47.6,5.7],[11.5,49.6,9.6],[16.5,52.5,13.6],[24,53.6,17.3],[31,55.2,17.5],[36,59,17.5],[42,62,17.5]],[[33,61,17.5],[33.6,70,17.5]],
 [[-70,2.6,1.4],[-78,-1,1.2],[-83,-4.4,1.1]],
 [[-3,-65.8,32.6],[-12,-66.8,33.6],[-21,-70,35.4],[-30,-76,38.6],[-40,-81,41.6],[-52,-87,44],[-66,-92,45.5],[-80,-97,47.4],[-94,-104,50],[-108,-114,53],[-118,-121,55],[-124,-125,55.5]],
 [[-124,-125,55.5],[-128,-123,55.5],[-129.4,-119.4,55.5]],
 [[-128,-123,55.5],[-132.5,-128.4,55.5],[-134.6,-128.5,55.5]],
 [[-124,-125,55.5],[-123,-131,55.5],[-121,-135.7,55.5]],
 [[-132.5,-128.4,55.5],[-135,-135,55.4],[-141,-140,54.4],[-148,-143,53.2]],
 [[-132.5,-128.4,55.5],[-129,-134,55.5],[-129,-138,55.5]]
]
const boxes=ways.map(w=>[min(...w.map(p=>p[0]))-6,max(...w.map(p=>p[0]))+6,min(...w.map(p=>p[1]))-6,max(...w.map(p=>p[1]))+6])
export function wayAt(x,z){
 let d0=99,h=0
 for(let k=0;k<ways.length;k++){
  const q=boxes[k];if(x<q[0]||x>q[1]||z<q[2]||z>q[3])continue
  const w=ways[k]
  for(let i=1;i<w.length;i++){
   const a=w[i-1],b=w[i],ux=b[0]-a[0],uz=b[1]-a[1],l=ux*ux+uz*uz,t=clamp(((x-a[0])*ux+(z-a[1])*uz)/l),d=hypot(x-a[0]-ux*t,z-a[1]-uz*t)
   if(d<d0){d0=d;h=lerp(a[2],b[2],t)}
  }
 }
 return {d:d0,h}
}
const outside=(x,z,q,m=0)=>hypot(max(0,abs(x-q.x)-q.hx-m),max(0,abs(z-q.z)-q.hz-m))
const within=(x,z,q,m=0)=>x>q.x0-m&&x<q.x1+m&&z>q.z0-m&&z<q.z1+m
export const wheatAt=(x,z)=>FIELDS.some(q=>within(x,z,q))
export const inPasture=(x,z)=>within(x,z,PASTURE)
const far=(x,z)=>highland(x,z)?false:x<32&&!(x>-68&&x<-34&&z>-34&&z<8)&&!(x>-102&&x<-22&&z>-24&&z<54)&&!(x>-112&&x<-44&&z>=54&&z<126)&&!onCrag(x,z)&&!(x>-1&&x<=9&&z>40&&z<54)||x>126||z<-84||z>82&&!onCrag(x,z)
// Applied last, on top of the wild terrain.
// The hill below the castle. To the right of the road it breaks off in a crag, to
// the left a gorge is cut into it, and the path to Frosthold crosses that on arches.
export const VIADUCT=[[-7.6,-66.3,33.05],[-12,-66.8,33.6],[-21,-70,35.4],[-28.8,-75.2,38.2]]
const spanAt=(x,z)=>{let best=null;for(let i=1;i<VIADUCT.length;i++){const a=VIADUCT[i-1],b=VIADUCT[i],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)),d=hypot(x-a[0]-dx*t,z-a[1]-dz*t);if(!best||d<best.d)best={d,y:lerp(a[2],b[2],t),end:i===1&&t===0||i===VIADUCT.length-1&&t===1}}return best}
export function viaductAt(x,z){if(x>-7||x<-29.4||z<-78||z>-63)return null;const s=spanAt(x,z);return s.d<1.95&&!s.end?s.y:null}
const inGorge=(x,z)=>x>-28.4&&x<-8.4&&z>-79&&z<-44
function cragLand(x,z,y){
 if(x>-31&&x<-7&&z>-80&&z<-43){const way=x>-12?-66.8+(-12-x)*-.11:x>-21?-66.8+(x+12)*.356:-70+(x+21)*.667,k=smooth(-29.6,-26.4,x)*(1-smooth(-12.2,-8.8,x))*smooth(way-5.4,way-2.6,z),low=lerp(19,12.6,smooth(-72,-47,z))+2.6*(noise(x*.31,z*.31)-.4);y=lerp(y,min(y,low),k)}
 if(x>6&&x<40&&z>-68&&z<-43){const edge=-65.8+1.1*sin(x*.62)+.7*sin(x*1.7),k=smooth(6.6,10,x)*smooth(edge,edge+2.7,z),low=lerp(16.6,10.4,smooth(-63,-46,z))+2.8*(noise(x*.29+7,z*.29)-.4);y=lerp(y,min(y,low),k)}
 // The beck only ever cuts into the hill, it never builds it up.
 const s=beckAt(x,z);if(s&&s.e<4.8)y=min(y,s.e<0?s.y+.06-.62*smooth(0,s.k===1?-.8:-.9,s.e):lerp(s.y+.06+.3*s.e,y,smooth(1.4,4.8,s.e)))
 return y
}
// Where crags.js lays its rock over the hillside.
export const craggy=(x,z)=>x>5.5&&x<44&&z>-68.5&&z<-44||x>28&&x<44&&z>-94&&z<=-68.5||x>-31&&x<-6.5&&z>-79.5&&z<-45
export function shapeLand(x,z,y){
 if(x>-52&&x<34){const q=lone(x,z,10.5);if(q)y=lerp(q.y,y,smooth(4.9,10.5,hypot(x-q.x,z-q.z)))}
 if(x>2&&x<24&&z>-7&&z<14){const l=innGround(x,z),e=x>14.8?1.5:3;if(l<e)y=lerp(0,y,smooth(0,e,l))}
 {const l=inSchool(x,z);if(l<15)y=lerp(ACADEMY.y,y,smooth(0,15,l))}
 {const l=inWard(x,z);if(l<12)y=lerp(HOSPITAL.y,y,smooth(0,12,l))}
 if(far(x,z))return cragLand(x,z,y)
 const c=hypot(x-CLEARING.x,z-CLEARING.z);if(c<17)y=lerp(CLEARING.y,y,smooth(7,17,c))
 const e=hypot(x-RING.x,z-RING.z);if(e<16)y=lerp(RING.y,y,smooth(8,16,e))
 const n=hypot(x-HOLLOW.x,z-HOLLOW.z);if(n<29)y=lerp(HOLLOW.y,y,smooth(19,28.5,n))
 if(highland(x,z)){const h=hypot(x-HIGH.x,z-HIGH.z);y+=9*(1-smooth(26,68,h));if(h<32)y=lerp(HIGH.y,y,smooth(19,31,h));const l=hypot(x-LAIR.x,z-LAIR.z-3);if(l<17)y=lerp(LAIR.y,y,smooth(9,16,l))}
 if(x>30){
  // The river has worn itself a green valley here instead of a gorge.
  const rd=abs(z-river(x))
  if(rd<24){const south=z<river(x),soft=.55+.045*rd+.5*(noise(x*.13,z*.13)-.4)*smooth(4,10,rd),k=smooth(30,42,x)*(1-smooth(112,126,x));y=lerp(y,min(y,lerp(soft,y,smooth(south?7:6,south?22:15,rd))),k)}
  const keepRoad=smooth(2.2,6.5,abs(z-eastRoad(x)))
  const f=outside(x,z,FARM);if(f<14)y=lerp(y,FARM.y,(1-smooth(0,14,f))*keepRoad)
  const h=hypot(x-HILL.x,z-HILL.z);if(h<40)y=lerp(y,1.7+(HILL.top-1.7)*(1-smooth(6.5,28,h))**1.12+smooth(6.5,13,h)*(1-smooth(20,28,h))*1.7*(noise(x*.21,z*.21)-.5),1-smooth(25,38,h))
  const r=lakeR(x,z)
  if(r<2.5){
   // Reedy shallows, a gentle shelf, then a dark middle four metres down.
   const bank=LAKE.level+.12+1.5*smooth(1,2.1,r)+.5*smooth(1,1.5,r)*(noise(x*.19,z*.19)-.3)
   y=r<1?LAKE.level+.12-.55*smooth(1,.86,r)-3.7*smooth(.88,.3,r):lerp(bank,y,smooth(1.35,2.4,r))
   const i=hypot(x-ISLE.x,z-ISLE.z);if(i<4.6)y=max(y,lerp(ISLE.y,LAKE.level-2.6,smooth(1.9,4.6,i)))
  }
  const a=hypot(x-LANDING.x,z-LANDING.z);if(a<11)y=lerp(LANDING.y,y,smooth(4.6,10.5,a))
  const s=x>50?streamAt(x,z):null
  if(s&&s.d<7){const bank=s.y+.3+.22*max(0,s.d-1.5);y=lerp(s.d<1.75?lerp(s.y-.52,bank,smooth(.55,1.75,s.d)):bank,y,smooth(2.2,7,s.d))}
 }
 if(onCrag(x,z)){const f=crag(x,z);if(f<13)y=lerp(SCHOOL.y,y,smooth(0,13,f));const d=hypot(x-POND.x,z-POND.z);if(d<POND.r)y-=1.35*smooth(POND.r,POND.r-1.2,d)}
 if(x<-60&&z>-6&&z<62){const l=inLane(x,z);if(l<9)y=lerp(LANE.y,y,smooth(0,9,l))}
 y=cragLand(x,z,y)
 const w=wayAt(x,z);if(w.d<5.5&&!inGorge(x,z))y=lerp(w.h,y,smooth(1.1,5.5,w.d))
 return y
}
// Where no tree may stand.
// No boulders on ways, in fields or against walls.
const schoolPaved=(x,z)=>{const a=x-ACADEMY.x,b=z-ACADEMY.z;return abs(a)<2.6&&b>-25&&b<-13||abs(a)<9.2&&b>-14.2&&b<-.2||hypot(a-17.5,b+18.5)<5.1||abs(a+10.5)<1.5&&abs(b+19.4)<4.2}
export const swept=(x,z)=>inSchool(x,z)<1||inWard(x,z)<.5?true:outsideOf(x,z)>90&&siteAt(x,z,-1.5)?true:(beckAt(x,z)?.e??9)<.8||!far(x,z)&&(wayAt(x,z).d<2.6||x>30&&(outside(x,z,FARM)<=0||hypot(x-LANDING.x,z-LANDING.z)<8||hypot(x-HILL.x,z-HILL.z)<9||hypot(x-64,z-33)<8||z<-55.0&&z>-57&&x>75&&x<83)||hypot(x-CLEARING.x,z-CLEARING.z)<8.5||inHollow(x,z,18.5)||onCrag(x,z)&&crag(x,z)<1.5||inRing(x,z,8)||highland(x,z)&&(hypot(x-HIGH.x,z-HIGH.z)<20||hypot(x-LAIR.x,z-LAIR.z-1)<7))
export function openGround(x,z){
 if(outsideOf(x,z)>60){const l=lakeNear(x,z);if(l&&l.d<1.12)return true}
 {const s=beckAt(x,z);if(s&&s.e<1.5)return true}
 if(inWard(x,z)<.8||inSchool(x,z)<1.5||abs(x+77)<5.5&&z>50&&z<72||abs(x-HOSPITAL.x)<4&&z>34&&z<HOSPITAL.z)return true
 if(lone(x,z,5.6)||x>2&&x<24&&innGround(x,z)<1.3)return true
 if(inLane(x,z)<1&&(z>LANE.z0-3&&z<LANE.z1+3&&abs(x-laneX(z))<4.2||LANE.houses.some(h=>abs(x-h.x)<5.4&&abs(z-h.z)<(h.type==='chapel'?7.4:4.6)||h.type==='smithy'&&abs(x-h.x)<5&&z<h.z&&z>h.z-10.5)))return true
 if(far(x,z))return false
 if(hypot(x-CLEARING.x,z-CLEARING.z)<8.5||inHollow(x,z,18.5)||onCrag(x,z)&&crag(x,z)<1.5||inRing(x,z,8.5))return true
 if(highland(x,z)&&(hypot(x-HIGH.x,z-HIGH.z)<20||hypot(x-LAIR.x,z-LAIR.z-4)<8.5))return true
 if(x<30)return wayAt(x,z).d<2
 return outside(x,z,FARM,2)<=0||lakeR(x,z)<1.13||hypot(x-LANDING.x,z-LANDING.z)<8.5||hypot(x-HILL.x,z-HILL.z)<11||(streamAt(x,z)?.d??99)<2.4||wayAt(x,z).d<2.2||hypot(x-64,z-33)<9
}
// Water at a point: the level of its surface and the way it runs.
// Every water but the sea holds only so much (ponds.js). lows says how far each has sunk, in metres.
export const lows={}
// The water as it stands when all is full. still: its name in lows. share: the river sinks
// less and less towards its mouth, where the sea comes in.
export function waterFull(x,z){
 if(x>shore(z)-3)return {y:SEA,fx:0,fz:0,sea:true}
 if(onCrag(x,z)&&hypot(x-POND.x,z-POND.z)<POND.r)return {y:POND.y,fx:0,fz:0,lake:true,still:'pond'}
 // Where a stream has reached the lake or the river it is their water, and stands as high as theirs.
 if(x>40&&x<86&&lakeR(x,z)<1.02)return {y:LAKE.level,fx:0,fz:0,lake:true,still:'lake'}
 const s=streamAt(x,z);if(s&&s.d<1.62&&!(s.y<SEA+.45&&abs(z-river(x))<4.6))return {y:s.y,fx:s.fx*(.9+3.2*s.drop),fz:s.fz*(.9+3.2*s.drop),drop:s.drop,still:'beck'}
 if(outsideOf(x,z)>60){const l=lakeNear(x,z);if(l&&l.d<1.03)return {y:l.q.level,fx:0,fz:0,lake:true,still:l.q.id}}
 const d=z-river(x);if(abs(d)<4.6)return {y:SEA,fx:1.15*(1-(d/4.6)**2),fz:.17*cos(.222*x),still:'river',share:smooth(0,38,shore(z)-3-x)}
 return null
}
export function waterAt(x,z){const q=waterFull(x,z),low=q?.still&&lows[q.still];if(low){q.y-=low*(q.share??1);const k=max(0,1-low*(q.still==='beck'?4:.8));q.fx*=k;q.fz*=k}return q}
export const nearWater=(x,z,r=2)=>{for(let i=0;i<6;i++){const a=i*PI/3;if(waterAt(x+sin(a)*r,z+cos(a)*r))return true}return !!waterAt(x,z)}
// Extra colour for the soil: earth on the ways and round the yards, mud and
// pebbles by the water, ploughland under the corn.
export function soil(x,z,y){
 if(outsideOf(x,z)>0){const r=roadAt(x,z);if(r<3)return [1-smooth(.8,2,r+.5*noise(x*1.3,z*1.3)),0,0];const l=lakeNear(x,z);if(l&&l.d<1.3)return [0,0,1-smooth(1,1.18,l.d+.06*noise(x,z))];if(built(x,z,.8))return [.62,0,0]}
 if(x<-64&&x>-100&&z>0&&z<58&&onLane(x,z,.12))return [.75,0,0]
 {const s=beckAt(x,z);if(s&&s.e<1.1)return [0,0,1-smooth(-.3,1.1,s.e+.3*noise(x*1.4,z*1.4))]}
 if(far(x,z))return null
 const w=wayAt(x,z),out=[0,0,0];out[0]=1-smooth(.7,1.75,w.d+.4*noise(x*1.3,z*1.3))
 if(onCrag(x,z)&&hypot(x-PRACTICE.x,z-PRACTICE.z)<6.4)out[0]=max(out[0],.8)
 if(x>30){
  if(wheatAt(x,z)||within(x,z,GARDEN))out[1]=.92
  const r=lakeR(x,z),s=streamAt(x,z);out[2]=max(r<1.6?1-smooth(1.0,1.17,r+.08*noise(x,z)):0,s?1-smooth(1.2,2.5,s.d):0)
  for(const h of homes)if(h.x>30)out[0]=max(out[0],.8*(1-smooth(3.6,6.4,hypot(x-h.x,z-h.z)+1.4*noise(x*.7,z*.7))))
 }else if(highland(x,z)){for(const h of homes)if(h.z<-70)out[0]=max(out[0],.6*(1-smooth(3.6,5.6,hypot(x-h.x,z-h.z)+1.2*noise(x*.7,z*.7))));out[0]=max(out[0],1-smooth(2.2,4.4,hypot(x-HIGHFIRE.x,z-HIGHFIRE.z)))}
 else if(z>8){for(const h of plots)out[0]=max(out[0],.75*(1-smooth(3.8,5.8,hypot(x-h.x,z-h.z)+1.3*noise(x*.7,z*.7))));out[0]=max(out[0],1-smooth(1.6,3.8,hypot(x-HOLLOW.x,z-HOLLOW.z)+noise(x,z)))}
 else out[0]=max(out[0],.7*(1-smooth(3,6.2,hypot(x-CLEARING.x,z-CLEARING.z)+1.3*noise(x*.7,z*.7))))
 return out
}
export const placeName=(x,z)=>{
 if(outsideOf(x,z)>90){const q=siteAt(x,z,8);if(q)return q.name}
 if(inLane(x,z)<2)return 'Goldleaf Lane'
 if(hypot(x-CLEARING.x,z-CLEARING.z)<13)return 'Hunter’s Clearing'
 if(inSchool(x,z)<4)return 'Alderwick'
 if(inWard(x,z)<3)return 'Hospital of Saint Alder'
 if(inHollow(x,z,20))return 'Newhollow'
 if(inRing(x,z,13))return 'The Hollow Stones'
 if(onCrag(x,z)&&crag(x,z)<9)return 'The Glass School'
 if(highland(x,z)&&hypot(x-LAIR.x,z-LAIR.z)<15)return 'Hrim’s lair'
 if(highland(x,z)&&hypot(x-HIGH.x,z-HIGH.z)<26)return 'Frosthold'
 if((beckAt(x,z)?.e??99)<5)return 'Lion Falls'
 if(x<30)return null
 if(hypot(x-HILL.x,z-HILL.z)<20)return 'Watch Hill'
 if(lakeR(x,z)<1.45||hypot(x-LANDING.x,z-LANDING.z)<10)return 'Mirrormere'
 if(outside(x,z,FARM,3)<=0)return 'Harrow Farm'
 if((streamAt(x,z)?.d??99)<8)return 'Merebeck Falls'
 return null
}
