import {noise,sin,cos,min,max,clamp,smooth,approach} from './core'
// The wind over the Vale. It is never still and never even: it swells and drops, and now and then a
// gust runs through the woods. Weather makes it strong. Everything that moves in it asks here:
// trees and grass (render.js), falling leaves (leaffall.js) and the fog (mist.js).
//   w.air.wind 0 to about 1.6      w.air.windYaw where it blows to      w.air.blown how far it has run
export function stepWind(w,dt){
 const a=w.air,t=w.s.time;if(!a)return;if(w.s.zone){a.wind=.18;a.blown=(a.blown||0)+dt;return}
 const swell=noise(t*.085,3.7),squall=smooth(.6,.78,noise(t*.031+40,9.1)),base=.2+.62*(a.storm||0)+.3*(a.rain||0)-.14*(a.fog||0)
 const want=clamp(base*(.55+.9*swell)+squall*(.55+.35*(a.storm||0)),.06,1.6)
 a.wind=approach(a.wind??.3,want,1.1,dt);a.blown=((a.blown||0)+dt*(.75+1.55*a.wind))%6283.1853;a.windYaw=1.15+.55*sin(t*.011)
}
export const windOf=w=>{const a=w.air||{},y=a.windYaw??1.15;return [sin(y),cos(y),a.wind??.3,a.blown||0]}
void min;void max
