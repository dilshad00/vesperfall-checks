import {smooth,lerp,max,min,abs,sin,cos,hypot,floor,noise,hash,clamp,atan2} from './core'
import {river,shore,trail,gladePath} from './layout'
// The country without end. Inside the old borders every hill is placed by hand.
// Outside them everything follows from these formulas: the same place looks the
// same whenever somebody comes back, and nothing has to be kept in memory.
export const outside=(x,z)=>max(z-128,lerp(-112,-205,smooth(-40,-85,z))-x,lerp(-205,-122,smooth(-20,30,x))-z)
const RISE=75
export const wildness=(x,z)=>{const e=outside(x,z);return e<=0?0:smooth(0,RISE,e)}
const fold=(x,z)=>{let s=0,a=1,f=.0105,w=1;for(let i=0;i<4;i++){const n=1-abs(2*noise(x*f+31.7*i,z*f-17.3*i)-1);s+=a*n*n*w;w=clamp(n*1.4);a*=.5;f*=2.1}return s/1.6}
export const mountains=(x,z)=>smooth(.6,.8,noise(x*.0023-50.3,z*.0023+23.7))*smooth(20,150,abs(z-river(x)))*smooth(45,190,roadAt(x,z))
export const plains=(x,z)=>1-smooth(.36,.54,noise(x*.0037+90.1,z*.0037+3.3))
// Golden woods of great trees, like Mothlight.
export const amber=(x,z)=>smooth(.67,.75,noise(x*.0052+7.7,z*.0052+31.2))*(1-smooth(.05,.3,mountains(x,z)))
// What grows and lives somewhere.
export function region(x,z){
 if(mountains(x,z)>.3)return 'mountains'
 if(amber(x,z)>.3)return 'amber'
 if(plains(x,z)>.55)return 'plains'
 const n=noise(x*.0061-14,z*.0061+66);return n>.6?'autumn':n<.38?'birches':'pines'
}
function rough(x,z){
 const big=noise(x*.0033+11.2,z*.0033-4.9),mid=noise(x*.0117+3,z*.0117)+.42*noise(x*.029,z*.029+9)+.12*noise(x*.083,z*.083),flat=plains(x,z),m=mountains(x,z)
 let y=4+11*big+(mid-.76)*lerp(17,3,flat);if(m>0)y+=m*(12+62*fold(x,z))
 // The river has made itself a valley all the way.
 const d=abs(z-river(x));if(d<90)y=lerp(.3+.012*d,y,smooth(8,90,d))
 return max(1.1,y)
}
// ------------------------------------------------------------- lakes
const CELL=230,lakes=new Map()
function lakeOf(i,j){
 const k=i+','+j;let q=lakes.get(k);if(q!==undefined)return q
 q=null
 if(hash(i*7+3,j*13-5)<.5){const r=14+17*hash(i+91,j-17),x=(i+.5+.5*(hash(i,j+400)-.5))*CELL,z=(j+.5+.5*(hash(i-300,j)-.5))*CELL
  if(outside(x,z)>RISE+2.4*r&&mountains(x,z)<.05&&abs(z-river(x))>r*2.3+22&&roadAt(x,z,r*2+80)>r*1.7+9&&shore(z)-x>110){let low=99;for(let a=0;a<12;a++)low=min(low,rough(x+sin(a*.5236)*r*1.25,z+cos(a*.5236)*r*1.25));q={x,z,r,level:low-.35,id:k,p:hash(i,j)*6}}}
 if(lakes.size>400)lakes.clear();lakes.set(k,q);return q
}
const wobble=(q,a)=>1+.1*sin(3*a+q.p)+.06*sin(5*a+q.p*2)
export function lakeNear(x,z){let best=null,least=2.6;const i=floor(x/CELL),j=floor(z/CELL);for(let u=i-1;u<=i+1;u++)for(let w=j-1;w<=j+1;w++){const q=lakeOf(u,w);if(!q)continue;const dx=x-q.x,dz=z-q.z;if(abs(dx)>90||abs(dz)>90)continue;const d=hypot(dx,dz)/(q.r*wobble(q,atan2(dx,dz)));if(d<least){least=d;best=q}}return best?{q:best,d:least}:null}
export const lakesAround=(x,z,R)=>{const l=[],i=floor(x/CELL),j=floor(z/CELL);for(let u=i-1;u<=i+1;u++)for(let w=j-1;w<=j+1;w++){const q=lakeOf(u,w);if(q&&hypot(q.x-x,q.z-z)<R+q.r)l.push(q)}return l}
export const lakeEdge=(q,a)=>q.r*wobble(q,a)
// ------------------------------------------------------------- roads
// The old roads run on: one south from Amber Pass, one west out of Mothlight Wood.
export function roadAt(x,z){return min(z>96?abs(x-trail(z)):1e3,x<-100?abs(z-gladePath(x)):1e3)}
function onRoad(x,z){const a=z>96?abs(x-trail(z)):1e3,b=x<-100?abs(z-gladePath(x)):1e3;return a<b?{d:a,x:trail(z),z}:{d:b,x,z:gladePath(x)}}
export function wild(x,z){
 let y=rough(x,z);const l=lakeNear(x,z)
 if(l){const {q,d}=l;y=d<1?q.level+.1-.5*smooth(1,.86,d)-(1.2+q.r*.09)*smooth(.9,.25,d):lerp(q.level+.1+1.3*(d-1),y,smooth(1.2,2.5,d))}
 const r=onRoad(x,z);if(r.d<11){const h=rough(r.x,r.z);y=lerp(h,y,smooth(1.8,11,r.d))}
 const s=siteAt(x,z,15);if(s)y=lerp(s.y,y,smooth(s.R,s.R+15,hypot(x-s.x,z-s.z)))
 return y
}
// Snow lies on the high mountains.
export const snowLine=(x,z)=>outside(x,z)>0&&mountains(x,z)>.25?smooth(52,66,wild(x,z)+12*(noise(x*.05,z*.05)-.5)):0
// 1 where a tree may stand in any case, 0 never.
export function woods(x,z){
 const g=region(x,z),n=noise(x*.021+5,z*.021);if(roadAt(x,z)<3.6||siteAt(x,z,-1))return 0
 if(g==='mountains'){const y=wild(x,z);return y>44?0:.62*(1-smooth(26,44,y))}
 return g==='plains'?.05+.34*smooth(.66,.8,n):g==='amber'?.62:g==='birches'?.34+.5*n:.45+.5*n
}
// ------------------------------------------------------------- places to find
// One cell in two holds something: hamlets and farms along the two roads, and
// camps, ruins, stone circles, shrines and lone huts in the open country.
const SITE=300,sites=new Map(),wide={hamlet:27,farm:25,hut:9,camp:7,ruin:10,stones:9,shrine:6}
const first=['Ash','Thorn','Elder','Hollow','Raven','Wolf','Stone','Amber','Fern','Mill','Otter','Hart','Bram','Winter','Kestrel','Moss','Alder','Fox','Crow','Hazel'],last=['ford','wick','ham','stead','brook','mere','dale','thorpe','ley','cross','holt','bury']
const other={hut:'Lonely hut',camp:'Old camp',ruin:'Fallen tower',stones:'Stone circle',shrine:'Wayside shrine'}
const size={gable0:[2.7,2.7],gable1:[2.9,3.2],gable2:[2.6,3.3],wood0:[3,3.4],wood1:[3.3,3.9],wood2:[2.65,3],hut:[2.75,3.1],barn:[3.7,4.7],mill:[2.6,2.6]}
function siteOf(i,j){
 const k=i+','+j;let q=sites.get(k);if(q!==undefined)return q
 q=null;const h=n=>hash(i*17+n*101,j*29-n*57),cx=(i+.5)*SITE,cz=(j+.5)*SITE
 let x=cx+(h(1)-.5)*150,z=cz+(h(2)-.5)*150,way=null
 if(cz>150&&floor(trail(cz)/SITE)===i){way='south';z=cz;x=trail(z)}else if(cx<-250&&floor(gladePath(cx)/SITE)===j){way='west';x=cx;z=gladePath(x)}
 const u=h(3),kind=way?u<.62?'hamlet':u<.84?'farm':u<.93?'camp':null:u<.12?'hut':u<.24?'camp':u<.38?'ruin':u<.48?'stones':u<.56?'shrine':null,R=wide[kind]
 if(kind&&outside(x,z)>RISE+R+20&&mountains(x,z)<.2&&abs(z-river(x))>R+34&&shore(z)-x>90){
  const l=lakeNear(x,z);if(!l||hypot(x-l.q.x,z-l.q.z)>l.q.r*1.3+R+10){if(!way&&roadAt(x,z)<R+8)x+=R+14
   q={id:'site'+k,i,j,kind,x,z,R,way,y:rough(x,z),seed:h(4),name:way?first[floor(h(5)*20)]+last[floor(h(6)*12)]:other[kind],houses:[]}
   const put=(type,x,z,angle)=>q.houses.push({id:q.id+'h'+q.houses.length,x:Math.round(x*2)/2,z:Math.round(z*2)/2,angle,type,title:q.name}),along=t=>way==='south'?[trail(z+t),z+t]:[x+t,gladePath(x+t)]
   const beside=(type,t,s)=>{const [a,b]=along(t),d=size[type][1]+5.4;way==='south'?put(type,a+s*d,b,s>0?-Math.PI/2:Math.PI/2):put(type,a,b+s*d,s>0?Math.PI:0)}
   if(kind==='hamlet'){const n=2+floor(h(7)*2),kinds=['gable0','gable1','gable2','wood0','wood1','wood2','hut'];for(let a=0;a<n;a++)for(const s of [-1,1]){if(h(20+a*2+s)<.14&&q.houses.length>2)continue;beside(kinds[floor(h(30+a*2+s)*7)],(a-(n-1)/2)*13.5+s*1.4,s)}}
   if(kind==='farm'){const s=h(8)<.5?1:-1;beside(h(9)<.5?'gable2':'wood1',-7,s);beside('barn',7,s);if(h(10)<.6)beside('mill',-3,-s)}
   if(kind==='hut')put('hut',x,z,[0,Math.PI/2,Math.PI,-Math.PI/2][floor(h(11)*4)])
  }
 }
 if(sites.size>900)sites.clear();sites.set(k,q);return q
}
export const siteBy=(i,j)=>siteOf(i,j)
export function sitesAround(x,z,R){const l=[],i=floor(x/SITE),j=floor(z/SITE),n=Math.ceil(R/SITE);for(let u=i-n;u<=i+n;u++)for(let w=j-n;w<=j+n;w++){const q=siteOf(u,w);if(q&&hypot(q.x-x,q.z-z)<R+q.R)l.push(q)}return l}
export function siteAt(x,z,m=0){const i=floor(x/SITE),j=floor(z/SITE);for(let u=i-1;u<=i+1;u++)for(let w=j-1;w<=j+1;w++){const q=siteOf(u,w);if(q&&abs(x-q.x)<q.R+m&&abs(z-q.z)<q.R+m&&hypot(x-q.x,z-q.z)<q.R+m)return q}return null}
// Ground on which something stands: no plants there.
export function built(x,z,m=0){const q=siteAt(x,z,6);if(!q)return false;if(q.kind!=='hamlet'&&q.kind!=='farm'&&hypot(x-q.x,z-q.z)<(q.kind==='hut'?4:q.kind==='shrine'?1.6:q.kind==='stones'?1.4:3.4)+m)return true;return q.houses.some(h=>{const [a,b]=size[h.type],s=abs(sin(h.angle))>.5,f=[sin(h.angle),cos(h.angle)],dx=x-h.x,dz=z-h.z;return abs(dx)<(s?b:a)+.7+m&&abs(dz)<(s?a:b)+.7+m||(t=>t>0&&t<b+5&&abs(dx*f[1]-dz*f[0])<.9+m)(dx*f[0]+dz*f[1])})}
