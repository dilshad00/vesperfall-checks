import {v,sin,cos,min,max,hypot,Quaternion,TAU} from './core'
import {surge} from './dust'
import {spawn} from './things'
// What an explosion tears out of the ground, the same for Blast and for Sunfall: fine dust that
// runs over the country (dust.js), clods of earth that rain down for seconds, and real stones that
// fly in a high arc, strike whom they meet and stay where they fall. S as in dust.js: 1.25 is
// Sunfall, 1 a full Blast.
//   w.erupts=[{x,y,z,born,S,owner,done}]
const R=Math.random,span=(a,b)=>a+(b-a)*R(),MANY=90
export function erupt(w,x,y,z,S,owner,delay=0){
 surge(w,x,y,z,S,delay);(w.erupts??=[]).push({x,y,z,born:w.s.time,S,owner,done:0});if(w.erupts.length>6)w.erupts.shift()
}
export function stepErupt(w){
 const l=w.erupts;if(!l?.length)return;const t=w.s.time
 for(const q of l){
  const a=t-q.born,S=q.S,k=min(1,S)
  if(a>=.16&&!(q.done&1)){q.done|=1;if(!w.silent&&!w.land.wet?.(q.x,q.z,.1))for(let i=0,n=Math.round(26*k);i<n&&w.fxList.length<112;i++){const e=R()*TAU,u=span(2,10)*S;w.fxList.push({kind:'dirt',p:v(q.x+sin(e),q.y+.6,q.z+cos(e)),v:v(sin(e)*u,span(9,19)*min(1,.45+.55*S),cos(e)*u),age:0,life:span(2.2,3.8),s:span(.07,.24)*min(1,.5+.5*S)})}}
  // Real stones, torn out of the crater. They stay where they fall and may be used.
  if(a>=.2&&!(q.done&2)){q.done|=2;const n=Math.round(11*k);for(let i=0;i<n;i++){const e=(i+R())/n*TAU,m=span(.8,1.35)*min(1,.55+.45*S),u=span(3.5,10.5)*S,o=spawn(w,'fieldstone:'+m.toFixed(2)+','+(R()*40|0),v(q.x+sin(e)*1.6*S,q.y+.9+R(),q.z+cos(e)*1.6*S),new Quaternion(R()-.5,R()-.5,R()-.5,1).normalize());o.sleep=false;o.moved=true;o.owner=q.owner;o.vx=sin(e)*u;o.vy=span(9,17)*min(1,.4+.6*S);o.vz=cos(e)*u;o.wx=span(-7,7);o.wz=span(-7,7);(w.flung??=[]).push(o)}clear(w)}
 }
 w.erupts=l.filter(q=>t-q.born<1)
}
// Whoever blasts all day does not bury the country: past a number the oldest stones go, unseen.
function clear(w){
 const p=w.p,f=w.forward||v(0,0,1);w.flung=w.flung.filter(o=>!o.gone);let over=w.flung.length-MANY
 for(const o of [...w.flung]){if(over<=0)break;const x=o.c.x-p.x,z=o.c.z-p.z,d=hypot(x,z);if(o.sleep&&w.loose.held?.b!==o&&(d>40||d>3&&(x*f.x+z*f.z)/max(.1,d)<-.1)){w.loose.remove(o);over--}}
}
