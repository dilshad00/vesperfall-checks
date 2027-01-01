// How the traveller moves, from step to step: node testing/sim.mjs testing/gaits.js
// Nothing may leap, planted feet stand still, and the steel is in the fist and above the ground.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {PI,v,xf,hypot,abs,angleDiff,smooth} from '../core'
import {bodySubject} from '../wayfarer'
import {animatedPose} from '../motion'
const place=m=>v(m.elements[12],m.elements[13],m.elements[14]),J={hip:0,neck:2,elbowR:4,handR:5,elbowL:7,handL:8,kneeR:10,footR:11,kneeL:13,footL:14}
const open=foe=>{const w=new World();w.p.mount=false;w.s.safe=true;w.warp(152,4,PI/2);w.p.view=1;w.s.law=1;w.s.crimeAt=1e9;w.folk=[];if(foe){const g=w.s.actors.find(a=>a.id==='edric');Object.assign(g,{x:w.p.x+4,z:w.p.z,zone:0,nextStrike:1e9});g.y=w.land.floor(g.x,g.z);w.foe=g}return w}
// Plays a list of [seconds, input or function] and looks at every sixtieth of a second.
function play(name,list,{foe=false,leap=.34,slip=.5,turn=1.1}={}){
 const w=open(foe),a={seed:6,role:'wayfarer',hp:100},ground=()=>w.p.y,out={leap:0,slip:[],turn:0,where:'',steel:0,low:9,drift:0};let was=null,yaw=null,t0=0
 for(const [T,i,act] of list){if(act)act(w);for(let k=0;k<Math.round(T*60);k++){
  w.halt=0;w.beasts=[];w.folk=w.foe?[w.foe]:[];if(w.foe){w.foe.hp=100;w.foe.poise=0;w.foe.fall=w.foe.tumble=null;w.foe.nextStrike=1e9}w.p.hp=w.p.stamina=100;w.step(1/60,i)
  const s=bodySubject(w);for(const q of ['fight','moment','started','unarmed'])a[q]=undefined;Object.assign(a,s);a.y=w.p.y;a.air=!!s.air;a.run=0;const q=animatedPose(a,w.s.time,ground),inv=q.root.clone().invert(),now={};assert.ok(q.bones.every(m=>m.elements.every(Number.isFinite)),name)
  for(const n in J)now[n]=xf(inv,place(q.bones[J[n]]));const steel=q.items.find(o=>o.mesh?.fine&&o.matrix)||null
  if(yaw!=null){const d=abs(angleDiff(yaw,a.yaw));if(d>out.turn&&!s.fight){out.turn=d}}
  if(was){for(const n in J){const d=now[n].distanceTo(was.now[n]);if(d>out.leap){out.leap=d;out.where=n+' at '+w.s.time.toFixed(2)+' '+(a.fight||a.action)+(a.roll?' roll '+a.roll.toFixed(2):'')}}
   // A foot that is down in both moments must not travel over the ground.
   for(const f of ['footR','footL']){const p=place(q.bones[J[f]]),o=was.world[f];if(!s.fight&&!a.roll&&!a.air&&p.y-w.p.y<.135&&o.y-was.y<.135)out.slip.push(hypot(p.x-o.x,p.z-o.z)*60)}}
  if(!s.unarmed&&w.p.tool===0&&w.p.armed!==false&&!w.p.drawing){assert.ok(steel,name+': no steel');const grip=xf(steel.matrix,v(0,.03,0)),tip=xf(steel.matrix,v(0,1.12,0));out.steel=Math.max(out.steel,grip.distanceTo(place(q.bones[5])));out.low=Math.min(out.low,tip.y-w.p.y)}
  was={now,world:{footR:place(q.bones[11]),footL:place(q.bones[14])},y:w.p.y};yaw=a.yaw}}
 const l=out.slip.sort((x,y)=>x-y),mid=l.length?l[l.length>>1]:0
 console.log(name.padEnd(10),'largest leap',(out.leap*100).toFixed(1),'cm ('+out.where+') · foot on the ground slides',mid.toFixed(2),'m/s · turns',(out.turn*60).toFixed(1),'rad/s · fist to hilt',(out.steel*100).toFixed(1),'cm · lowest point',out.low.toFixed(2))
 const bad=[];if(out.leap>leap)bad.push('leaps '+out.leap.toFixed(2)+' '+out.where);if(mid>slip)bad.push('slides '+mid.toFixed(2));if(out.turn*60>turn*17)bad.push('spins '+(out.turn*60).toFixed(1));if(out.steel>.12)bad.push('the hilt is '+out.steel.toFixed(2)+' m from the fist');if(out.low<-.12)bad.push('the point is in the ground '+out.low.toFixed(2));return bad.map(b=>name+' '+b)
}
const go={z:1},run={z:1,run:true},off={},bad=[]
bad.push(...play('walk',[[.5,off],[2,{z:.45}],[.8,off]]))
bad.push(...play('jog',[[.3,off],[1.6,go],[.8,off]]),...play('sprint',[[.3,off],[1.6,run],[.9,off]],{slip:.9}))
bad.push(...play('turns',[[1,go],[.7,{x:1}],[.7,{z:-1}],[.7,{x:-1}],[.6,go]],{slip:1.1}),...play('about',[[1,run],[1,{z:-1,run:true}]],{slip:1.6,leap:.36}))
bad.push(...play('pivot',[[.4,off],[1.4,off,w=>w.p.yaw+=2],[1.4,off,w=>w.p.yaw-=2.6]],{slip:.6}))
bad.push(...play('strafe',[[.5,off],[1.2,{x:.6}],[1.2,{x:-.6}],[1,{z:-.6}],[.8,{x:.4,z:.4}],[.5,off]],{foe:true,slip:.9}))
bad.push(...play('roll',[[.8,go],[1.3,go,w=>assert.ok(w.dodge({z:1})&&w.p.dodge.kind==='roll')]],{slip:.7}),...play('rollside',[[.6,go],[1.3,{x:1},w=>assert.ok(w.dodge({x:1})&&w.p.dodge.kind==='roll')]]))
bad.push(...play('hop',[[.4,off],[1.1,off,w=>assert.ok(w.dodge({})&&w.p.dodge.kind==='hop')]],{foe:true}),...play('dash',[[.4,off],[1.1,{x:1},w=>assert.ok(w.dodge({x:1})&&w.p.dodge.act==='dashR')],[1.1,{x:-1},w=>assert.ok(w.dodge({x:-1})&&w.p.dodge.act==='dashL')]],{foe:true,slip:1}))
bad.push(...play('blows',[[.6,go],[.5,go,w=>w.hit()],[.5,go,w=>w.hit()],[.6,go,w=>w.hit()],[1.4,off]],{leap:.5}),...play('jump',[[.6,go],[1.4,go,w=>w.jump()]],{slip:1.3}),...play('guard',[[.4,off],[.8,{guard:true}],[1,{guard:true,x:1}],[.6,off]]))
assert.deepEqual(bad,[]);console.log('PASS gaits');process.exit(0)
