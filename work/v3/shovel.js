import {v,sin,cos,clamp,hypot,sqrt,approach,min,max} from './core'
import {SPADE} from './equipment'
import {settleOn} from './dirt'
// The shovel as a tool of its own. Tap: a bite of earth, tossed aside. Hold: it
// stays on the blade until the button is let go, then flies where one looks.
// The block button lowers the blade; walking on, it shoves the earth ahead.
export const TOSS=.62
// Where the traveller would dig: [x, z], as far as arms and shaft reach.
export function reachOf(w){
 const p=w.p,f=w.forward,e=p.eye;let far=1.73
 if(!p.view&&f.y<-.2)for(let t=.6;t<4;t+=.05)if(e.y+f.y*t<w.land.floor(e.x+f.x*t,e.z+f.z*t)){far=clamp(hypot(f.x,f.z)*t,1.05,2.15);break}
 return [p.x+sin(p.yaw)*far,p.z+cos(p.yaw)*far]
}
// The point of the ground one looks at, if a throw of the shovel can reach it.
export function aimed(w){
 const e=w.p.eye,f=w.forward;if(f.y>-.12)return null
 for(let t=.5;t<5.2;t+=.06){const x=e.x+f.x*t,z=e.z+f.z*t,y=w.land.floor(x,z);if(e.y+f.y*t<y)return hypot(x-w.p.x,z-w.p.z)<3.9?v(x,y,z):null}
 return null
}
const blade=w=>{const p=w.p,f=w.forward;return v(p.x+sin(p.yaw)*1.05,p.y+1.02+f.y*.35,p.z+cos(p.yaw)*1.05)}
// Earth leaves the blade: aside in one sweep, or ahead along the view.
export function toss(w,V,ahead){
 if(!(V>0))return;const p=w.p,d=w.land.dirt,b=blade(w),f=w.forward,n=20
 if(!ahead){const X=p.x+cos(p.yaw)*1.75+sin(p.yaw)*1.8,Z=p.z-sin(p.yaw)*1.75+cos(p.yaw)*2;d.cast(b,v(X,w.land.floor(X,Z),Z),V,n,.28)}
 // Looking at the ground close by, the earth lands exactly there: into a pit, onto a heap.
 else if(ahead=aimed(w))d.cast(b,ahead,V,n,.26)
 else for(let i=0;i<n;i++){const s=4.6+1.3*Math.random(),r=()=>(Math.random()-.5)*.9;d.fling(b.x+r()*.16,b.y+r()*.12,b.z+r()*.16,f.x*s+r(),f.y*s+1.9+r()*.6,f.z*s+r(),V/n)}
 w.fx('swish',b);w.event('tossed',V)
}
export function startToss(w){const p=w.p;if(p.swing||!(p.load>0))return false;p.swing={born:w.s.time,length:TOSS,tool:SPADE,hit:true,toss:true};return true}
export function stepShovel(w,dt,input){
 const p=w.p,t=w.s.time,hold=!!input.cast,sw=p.swing,mine=p.tool===SPADE||sw?.tool===SPADE
 if(!mine){if(p.load>0){w.land.dirt.pour(p.x+sin(p.yaw)*.7,p.z+cos(p.yaw)*.7,p.load,.3);p.load=0}p.scrape=0;return}
 if(sw?.tool===SPADE){
  const f=(t-sw.born)/sw.length
  if(sw.toss){if(f>.42&&p.load>0){toss(w,p.load,true);p.load=0}}
  else if(f>.76&&p.load>0&&!sw.kept){if(hold)sw.kept=true;else{toss(w,p.load,false);p.load=0}}
 }else if(p.load>0&&!hold)startToss(w)
 // The lowered blade
 const push=!!input.guard&&!sw&&!p.air&&!p.mount&&!p.broom&&!p.swim&&!(p.load>0)&&w.land.deck(p.x,p.z)==null
 p.scrape=approach(p.scrape||0,push?1:0,9,dt)
 if(push&&p.scrape>.8){
  const q=p.blade0??={x:p.x,z:p.z},dx=p.x-q.x,dz=p.z-q.z,l=hypot(dx,dz)
  if(l>.09){
   const F=(dx*sin(p.yaw)+dz*cos(p.yaw))/l
   if(F>.5&&l<1){const x=p.x+sin(p.yaw)*1.05,z=p.z+cos(p.yaw)*1.05,d=w.land.dirt,V=d.plough(x,z,sin(p.yaw),cos(p.yaw),.46,d.delta(p.x,p.z)-.015,.05);if(V){settleOn(w,x,z,2);if(w.number%16===0)w.fx('dig',v(x,w.land.floor(x,z)+.05,z),3)}}
   q.x=p.x;q.z=p.z
  }
 }else p.blade0=null
}
