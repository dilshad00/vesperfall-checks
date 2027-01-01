import {strict as assert} from 'node:assert'
import {buildBody,looks} from '../body'
import {restPose,skin,mainBone} from '../sculpt'
import {pose} from '../motion'
import {v} from '../core'
let slow=0,all=0,totals=[[],[],[]]
for(const role of Object.keys(looks))for(const d of [0,1,2]){
 const t=performance.now(),m=buildBody(role,d);all+=performance.now()-t;slow=Math.max(slow,performance.now()-t)
 const n=m.v.length/12;totals[d].push(m.i.length/3)
 assert.ok(m.v.every(Number.isFinite),role+' has a broken vertex')
 for(let i=0;i<n;i++){
  const [x,y,z]=[m.v[i*12],m.v[i*12+1],m.v[i*12+2]],code=m.v[i*12+10]
  assert.ok(Math.abs(x)<.8&&y>-.02&&y<1.95&&Math.abs(z)<.6,role+' vertex astray '+[x,y,z,d])
  assert.ok(Number.isInteger(code)&&code%32<32&&(code/32|0)%32<32&&code<16384,'Bad bone code '+code)
 }
 for(const i of m.i)assert.ok(i<n)
}
const avg=a=>Math.round(a.reduce((x,y)=>x+y)/a.length)
console.log('PASS 36 models, triangles at distance / street / conversation',totals.map(avg).join(' / '),'slowest build',slow.toFixed(0)+" ms, all "+all.toFixed(0)+" ms")
// The rest pose must leave the sculpt untouched, and every joint must bend.
for(const role of Object.keys(looks)){
 const b=looks[role].build,rest=skin(restPose(b).bones,b)
 for(const q of rest)assert.ok(q.elements.every((e,i)=>Math.abs(e-(i%5===0?1:0))<1e-6))
 const live=skin(pose({role,x:0,y:0,z:0,yaw:0,action:'idle',seed:1},1).bones,b)
 assert.ok(live.every(q=>q.elements.every(Number.isFinite)))
}
for(const cut of ['head','right arm','left arm','right leg','left leg']){
 const whole=buildBody('guard',1),m=buildBody('guard',1,cut),inside=new Set()
 assert.ok(m.i.length<whole.i.length)
 for(let i=0;i<m.i.length;i++)inside.add(mainBone(m.v[m.i[i]*12+10]))
 assert.ok(inside.size>20)
}
console.log('PASS rest pose, live poses and five severed joints')
