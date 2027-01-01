import {lerp,clamp,abs,hypot} from './core'
// The world moves in steps: 60 a second for the traveller and the animals, 30
// for people. What is drawn lies between the last two steps, so that nothing
// jerks when the picture and the steps do not fall together.
const PI2=Math.PI*2,way=(a,b,f)=>{let d=(b-a)%PI2;if(d>Math.PI)d-=PI2;if(d<-Math.PI)d+=PI2;return a+d*f}
const lines=['x','y','z','stride','gait','run','speed','walk','walkWeight','horseStep','motion','turning','surge','graze','lie','slope','turn'],turns=['yaw','walkYaw','horseYaw']
const past=new WeakMap()
const keep=o=>{let k=past.get(o);if(!k)past.set(o,k={});for(const q of lines)k[q]=o[q];for(const q of turns)k[q]=o[q];if(o.eye){k.ex=o.eye.x;k.ey=o.eye.y;k.ez=o.eye.z}}
// Before a step.
export function remember(w,people){keep(w.p);for(const b of w.beasts||[])keep(b);if(people)for(const a of w.folk)keep(a)}
const blend=(o,f,list,player)=>{
 const k=past.get(o);if(!k||k.x==null||f>=1||hypot(o.x-k.x,o.z-k.z)>.9||abs(o.y-k.y)>.9)return
 const now={};for(const q of lines)if(typeof o[q]==='number'&&typeof k[q]==='number'&&o[q]!==k[q]){now[q]=o[q];o[q]=lerp(k[q],o[q],f)}
 // The traveller looks where the hand points, without delay.
 for(const q of turns)if(!(player&&q==='yaw')&&typeof o[q]==='number'&&typeof k[q]==='number'&&o[q]!==k[q]){now[q]=o[q];o[q]=way(k[q],o[q],f)}
 if(o.eye&&k.ex!=null){now.eye=[o.eye.x,o.eye.y,o.eye.z];o.eye.set(lerp(k.ex,o.eye.x,f),lerp(k.ey,o.eye.y,f),lerp(k.ez,o.eye.z,f))}
 list.push(o,now)
}
// Puts everybody in between and returns what puts them back.
export function between(w,lead){
 const list=[],f=clamp(lead),g=clamp(((w.number%2)+f)/2);if(!w.p.broom)blend(w.p,f,list,true)
 for(const b of w.beasts||[])blend(b,f,list);for(const a of w.folk)if(!a.fall)blend(a,g,list)
 // What somebody carries goes with them.
 for(const a of w.folk)if(a.prey?.body?.carried){const q=past.get(a),c=a.prey.body.c;if(q?.x!=null){const i=list.indexOf(a),raw=i>=0?list[i+1]:null;if(raw){const d=[a.x-(raw.x??a.x),a.y-(raw.y??a.y),a.z-(raw.z??a.z)];list.push(a.prey.body,{shift:[c.x,c.y,c.z]});c.set(c.x+d[0],c.y+d[1],c.z+d[2])}}}
 const time=w.s.time;w.s.time-=(1-f)/60
 return ()=>{w.s.time=time;for(let i=0;i<list.length;i+=2){const o=list[i],n=list[i+1];for(const q in n)if(q==='shift')o.c.set(...n.shift);else if(q==='eye')o.eye.set(...n.eye);else o[q]=n[q]}}
}
