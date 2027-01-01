import {clamp,lerp,smooth,hash,approach,rng,v,add,sin,cos,TAU,PI} from './core'
import {Mesh,MAT as M} from './mesh'

// One day lasts twenty minutes. The clock and weather are part of the save.
export const HOUR=50,DUSK=20.2,DAWN=5.7
export const hour=s=>s.clock??(s.night?22:9.5)
export function nightAmount(s){
 if(s.clock==null)return s.night?1:0
 const h=s.clock
 return h>12?smooth(19.1,21,h):1-smooth(4.7,6.6,h)
}
// Where the sun stands, and at night the moon: up in the east, over the sea, and
// down behind the western woods. It belongs to the hour and not to the place.
export function lightWay(s){
 const h=hour(s),dark=h>20.3||h<5.4,k=dark?((h+3.7)%24)/9.1:(h-5.4)/14.9,a=(80-160*k)*PI/180,e=.2+.5*sin(PI*k)
 return v(sin(a)*cos(e),sin(e),-cos(a)*cos(e))
}
export function setHour(s,h){
 if(h<hour(s))s.day=(s.day||0)+1
 s.clock=h;s.night=h>=DUSK||h<DAWN
}
export const clockText=s=>{const h=hour(s),q=Math.floor(h)%12||12;return q+(h>=12?' pm':' am')}
export const dayPart=s=>{const h=hour(s);return h<DAWN?'Night':h<9?'Morning':h<12?'Late morning':h<17?'Afternoon':h<DUSK?'Evening':'Night'}
// Light through the day. Noon is clean, mornings are pale, evenings are amber.
export function dayTone(s){
 const h=hour(s),m=smooth(5.4,7,h)*(1-smooth(7.6,10,h)),e=smooth(15.6,18.3,h)*(1-smooth(19.8,21,h))
 return [1+.05*m+.085*e,1-.005*m-.035*e,1+.01*m-.15*e]
}
const kinds={
 clear:{storm:0,rain:0,fog:0},cloud:{storm:.42,rain:0,fog:.12},
 rain:{storm:.68,rain:.62,fog:.3},storm:{storm:1,rain:1,fog:.38},fog:{storm:.3,rain:0,fog:1}
}
export const forecast={clear:'Clear skies',cloud:'Clouds gathering',rain:'Rain',storm:'A storm',fog:'Heavy fog'}
export function startDay(w){
 const s=w.s
 s.clock??=s.night?22:9.5;s.day??=0
 s.weather??={kind:'clear',until:s.time+170,count:0}
 const k=kinds[s.weather.kind]||kinds.clear
 w.air={...k,wet:k.rain?1:0,flash:0,next:s.time+5,boom:0}
}
export function stepDay(w,dt){
 const s=w.s,a=w.air,before=s.clock,t=s.time
 s.clock+=dt/HOUR*(s.cheats?.flow??1)
 if(s.clock>=24){s.clock-=24;s.day++}
 if(before<DUSK&&s.clock>=DUSK){s.night=true;w.say('Night falls over the vale.',2.6)}
 if(before<DAWN&&s.clock>=DAWN&&before>1){s.night=false;w.say('The first light touches the mountains.',2.6)}
 const q=s.weather
 if(t>=q.until){
  q.count++
  const r=rng((hash(q.count,s.day+71)*1e9)|0);r()
  const u=r(),old=q.kind
  // Rain comes out of cloud, and a storm breaks into rain.
  q.kind=old==='storm'?'rain':old==='cloud'?(u<.42?'rain':u<.66?'storm':'clear'):u<.5?'clear':u<.84?'cloud':'fog'
  if(q.kind===old)q.kind='cloud'
  q.until=t+(q.kind==='clear'?170+190*r():75+105*r())
  // Now and then a storm settles over the valley and does not move on for a while.
  if(q.kind==='storm'&&r()<.34){q.until=t+300+200*r();w.say?.('This storm has come to stay.',3)}
 }
 const to=s.zone===0||w.outdoors?kinds[q.kind]:kinds.clear
 for(const k of ['storm','rain','fog'])a[k]=approach(a[k],to[k],.21,dt)
 a.wet=approach(a.wet,a.rain>.12?1:0,a.rain>.12?.16:.022,dt)
 a.flash=Math.max(0,a.flash-dt*3.4)
 if(a.storm>.86&&t>a.next){
  a.flash=1;a.next=t+6+9*Math.random();a.boom=t+.35+1.7*Math.random()
 }
 if(a.boom&&t>=a.boom){a.boom=0;w.fx('thunder',null)}
}
let sheet
export function drawRain(r,air){
 if(air.rain<.03)return
 if(!sheet){
  const m=new Mesh(),q=rng(4471)
  for(let i=0;i<900;i++){
   // The drop's own place in a repeating block of air is kept in the normal.
   const n=v(q(),q(),q()),w=.0045+.0035*q(),l=.34+.3*q(),c=.62+.3*q(),j=m.count
   for(const [x,y] of [[-w,0],[w,0],[w,-l],[-w,-l]])m.vertex(v(x,y,0),n,[c*.82,c*.93,c],M.rain,1,0)
   m.i.push(j,j+1,j+2,j,j+2,j+3)
  }
  m.vapor=true;sheet=m.pack()
 }
 r.draw(sheet,undefined,null,30,1,false,air.rain)
}
