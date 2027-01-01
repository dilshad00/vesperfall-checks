import {min,max,abs,hypot,dist,turn,planar,v} from './core'
import {trail} from './layout'
// The way to the throne. The castle has one gate and high walls, so nobody finds it by simply walking towards
// it: people from the vale come over the bridge and up the road, people from Frosthold down the mountain path.
const ROAD=[[.2,-17],[.2,-31],[trail(-45),-45],[trail(-58),-58]],PASS=[[-118,-121],[-108,-114],[-94,-104],[-80,-97],[-66,-92],[-52,-87],[-40,-81],[-30,-76],[-21,-70],[-12,-66.8],[-3,-65.8]],HALL=[[0,-70],[0,-80],[0,-90],[.05,-95.5]]
const within=a=>abs(a.x)<15.6&&a.z<-84&&a.z>-106
function routeFor(a){
 if(within(a))return a.z<-94?[]:[HALL[3]]
 if(abs(a.x)<5&&a.z<-64)return HALL.filter(q=>q[1]<a.z-.5)
 if(a.x<-5&&a.z<-60){let n=0,b=1e9;PASS.forEach((q,i)=>{const d=hypot(q[0]-a.x,q[1]-a.z);if(d<b){b=d;n=i}});return [...PASS.slice(n+(b<2?1:0)),...HALL]}
 return [...ROAD.filter(q=>q[1]<a.z-.5),...HALL]
}
const keep=(a,x)=>Object.defineProperty(a,'route2',{value:x,writable:true,configurable:true,enumerable:false})
// Walks to a place in the throne hall. True when there.
export function toHall(w,a,dt,walk,x,z,task,reach=.3,pace=1.5){
 const t=w.s.time;let q=a.route2;if(!q||t-q.seen>2){q={l:routeFor(a),seen:t,since:t};keep(a,q)}q.seen=t
 const p=q.l[0];if(p){if(walk(w,a,dt,v(p[0],0,p[1]),task,1.2,pace)){q.l.shift();q.since=t}else if(t-q.since>75){if(w.silent||dist(a,w.p)>30){a.x=p[0];a.z=p[1];a.y=w.land.floor(a.x,a.z);a.route=[]}q.l.shift();q.since=t}return false}
 return walk(w,a,dt,v(x,0,z),task,reach,pace)
}
// The king goes up to the throne from the front and turns round before it.
export function enthrone(w,a,dt,walk){
 const H=a.home,d=dist(a,H);if(d<.06)return false
 if(!(abs(a.x-H.x)<1.7&&a.z<-97.4&&a.z>-101.6)){if(!toHall(w,a,dt,walk,.05,-98.7,'Returning to the throne',.3,1.5))return true}
 const k=min(1,dt*1.1/max(.01,d));a.x+=(H.x-a.x)*k;a.z+=(H.z-a.z)*k;a.y=w.land.floor(a.x,a.z);a.speed=1.1;a.walked=true;a.stride=(a.stride||0)+dt*1.5;a.action='walk';a.task='Going up to the throne';a.yaw=turn(a.yaw,d>.4?planar(a,H):0,dt*6);return true
}
