import {min,max,hypot,floor,abs} from './core'
import {waterFull,waterAt,lows,LAKE,POND,streamCourse,beck} from './places'
import {river,shore} from './layout'
import {lakeNear} from './beyond'
// No water but the sea is endless. The river, the streams, every lake and pond has a true
// volume, taken from the shape of its bed. What a spell lifts out lowers it, what falls back
// raises it, and springs and rain fill it again. s.drought (0 to 1) is for the seasons: it
// holds everything down by that share of its depth, at 1 all the beds lie dry.
//   lows[key] (places.js): how far it has sunk.   key: river, beck, lake, pond, or a hill lake's id
const basins=new Map(),FILL={river:.012,beck:.012,pond:.004}
function basin(w,key,x,z){
 let b=basins.get(key);if(b&&b.land===w.land)return b
 const D=[];let cell=1;const at=(X,Z)=>{const q=waterFull(X,Z);if(q?.still!==key||(q.share??1)<.5)return;const d=q.y-w.land.ground(X,Z);if(d>0)D.push(d)}
 if(key==='river'){cell=2*.8;for(let X=-104;X<168;X+=2)for(let o=-4.4;o<=4.4;o+=.8)at(X,river(X)+o)}
 else if(key==='beck'){cell=.36;for(const c of [streamCourse,...beck])for(let i=1;i<c.length;i++){const a=c[i-1],e=c[i],l=hypot(e[0]-a[0],e[1]-a[1])||1,n=Math.ceil(l/.6),ux=(e[1]-a[1])/l,uz=(a[0]-e[0])/l;for(let k=0;k<n;k++)for(let o=-1.5;o<=1.5;o+=.6)at(a[0]+(e[0]-a[0])*k/n+ux*o,a[1]+(e[1]-a[1])*k/n+uz*o)}}
 else{const l=key==='lake'?{x:LAKE.x,z:LAKE.z,R:26}:key==='pond'?{x:POND.x,z:POND.z,R:POND.r+.5}:(q=>q&&{x:q.x,z:q.z,R:q.r*1.5})(lakeNear(x,z)?.q);if(!l)return null;const c=max(.25,l.R/45);cell=c*c;for(let X=l.x-l.R;X<=l.x+l.R;X+=c)for(let Z=l.z-l.R;Z<=l.z+l.R;Z+=c)at(X,Z)}
 D.sort((a,e)=>a-e);b={land:w.land,D,cell,deep:D.at(-1)||0};basins.set(key,b);return b
}
const areaAt=(b,low)=>{let a=0,e=b.D.length;while(a<e){const m=floor((a+e)/2);if(b.D[m]<=low)a=m+1;else e=m}return (b.D.length-a)*b.cell}
export const volumeOf=(w,key,x,z)=>{const b=basin(w,key,x,z);if(!b)return 0;let V=0;for(const d of b.D)V+=max(0,d-(lows[key]||0))*b.cell;return V}
// Takes V cubic metres out (or puts them back, V<0). Says how much there really was.
export function sip(w,x,z,V){
 const q=waterAt(x,z);if(!q?.still)return V;const key=q.still,b=basin(w,key,x,z);if(!b||!b.D.length)return 0
 const low=lows[key]||0,A=areaAt(b,low),few=max(b.cell*3,b.D.length*b.cell*.012)
 if(V>0&&(A<few||low>=b.deep-.02)){if(lows[key]!==b.deep+.3){lows[key]=b.deep+.3;w.pondsWas=-1;w.event('drained',key);if(!w.silent)w.say(key==='river'?'The river has run dry. Its bed lies bare.':'The last of the water is out. The bed lies bare.',2.6)}return 0}
 lows[key]=min(b.deep+.3,max(0,low+V/max(A,few)));return V
}
export function stepPonds(w,dt){
 if(w.s.zone)return;const s=w.s;if(!w.pondsOn){w.pondsOn=true;for(const k in lows)delete lows[k];Object.assign(lows,s.lows||{});w.pondsWas=-1}
 const rain=w.air?.rain||0,dry=min(1,max(0,s.drought||0));if(dry>0)for(const k of ['river','beck','lake','pond'])lows[k]??=0
 let any=false,sum=0;for(const k in lows){const b=basins.get(k)||(dry>0||k==='river'||k==='beck'||k==='lake'||k==='pond'?basin(w,k):null),floor0=dry*((b?.deep||3)+.3);let y=lows[k];if(y>floor0)y=max(floor0,y-dt*((FILL[k]||.0024)+.008*rain));else y=min(floor0,y+dt*.01);if(b)y=min(y,b.deep+.3);if(y<=0){delete lows[k];continue}lows[k]=y;any=true;sum+=y}
 if(any&&w.number%6===0&&w.flood?.awake)w.flood.join();s.lows=any?{...lows}:undefined;if(abs(sum-(w.pondsWas??0))<1e-6)return
 // The cells of the flood grid and the memory of the drops learn the new level.
 if(w.number%12===0||!any){w.pondsWas=sum;w.flood?.relevel?.();w.drops?.pools.clear()}
}
// Is this water nearly gone? For the sound of the river and the falls.
export const dryness=key=>{const b=basins.get(key);return lows[key]&&b?min(1,lows[key]/b.deep):0}
void shore
