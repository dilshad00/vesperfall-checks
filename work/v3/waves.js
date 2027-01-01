import {sin,min,hypot,smooth} from './core'
import {waterFull} from './places'
// Waves on open water: the swell of the sea with breakers that roll up the beach, small
// waves on lakes and the river, higher in wind and storm, and the great ring that runs out
// when something explodes on the water. Only the sheets of standing water move here. The
// running water (flood.js) and the drops (drops.js) have a physics of their own and are not touched.
//   w.rings=[{x,z,born,size}]
// The same lines stand in the shaders: waterVS (waterpaint.js) and kind 30 in render.js.
export const RUN=5.5
export function ringWave(w,x,z,size){const q=waterFull(x,z);if(!q||q.y-w.land.ground(x,z)<.2)return false;(w.rings??=[]).push({x,z,born:w.s.time,size});if(w.rings.length>4)w.rings.shift();return true}
export const ringAt=(q,x,z,t)=>{const a=t-q.born,d=hypot(x-q.x,z-q.z)-a*RUN,e=d/(1.8+.35*a);return a<0?0:.62*q.size*Math.exp(-a*.32)*sin(d*1.25+1.57)*Math.exp(-e*e)*min(1,a*4)}
// How much higher or lower the surface stands at this moment.
export function waveAt(w,x,z){
 const q=waterFull(x,z);if(!q)return 0;const t=w.s.time,storm=w.air?.storm||0,deep=q.y-w.land.ground(x,z);let y=0
 if(q.sea){const k=smooth(0,3.2,deep);y=k*(1+1.3*storm)*(.21*sin(x*.31+z*.12-t*.92)+.14*sin(x*.17-z*.29+t*.71)+.045*sin(x*.83+z*.61-t*1.63))+breaker(deep,z,t,storm)}
 else y=.034*(1+2.6*storm)*smooth(.1,.9,deep)*(sin(x*.9+z*.5-t*1.5)+.6*sin(-x*.6+z*1.15-t*1.9))
 for(const r of w.rings||[])y+=ringAt(r,x,z,t)*smooth(.05,.6,deep);return y
}
export const breaker=(deep,z,t,storm)=>smooth(.2,1,deep)*(1-smooth(2.2,4.2,deep))*(.5+.5*sin(deep*2.6+t*1.05+.5*sin(z*.07)))**5*(.4+.3*storm)
export function stepWaves(w){if(w.rings?.length)w.rings=w.rings.filter(q=>w.s.time-q.born<9)}
