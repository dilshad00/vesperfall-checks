import {strict as assert} from 'node:assert'
import {World} from '../world'
import {piers,gateZ,torches,lit} from '../deep'
import {PI} from '../core'
const make=()=>{const w=new World();w.changeZone(1);w.s.safe=true;w.folk.find(a=>a.id==='shade').hp=0;return w}
const walk=(w,x,z,yaw,seconds,run=false)=>{
 w.warp(x,z,yaw,0)
 for(let i=0;i<seconds*60;i++)w.step(1/60,{z:1,run})
 return w.p
}
let w=make()
let p=walk(w,0,1,PI,9.5)
assert.ok(p.z<gateZ-1.1,'The nave and the gateway must be open, reached '+p.z)
console.log('PASS walk from the landing, along the nave and through the inner gate')
for(const q of piers){
 p=walk(w,q.x,q.z+2.2,PI,1.4,true)
 assert.ok(p.z>q.z+.6,'Pier at '+q.x+','+q.z+' is hollow')
}
for(const x of [-10.5,-3.4,3.4,10.5]){
 p=walk(w,x,gateZ+1.35,PI,1.2,true)
 assert.ok(p.z>gateZ+.6,'Gate wall is open at '+x)
}
console.log('PASS',piers.length,'piers and four sections of the gate wall stop a sprint')
const route=w.space.path({x:0,z:0},{x:0,z:gateZ-1.4})
assert.ok(route.length&&Math.abs(route.at(-1).z-gateZ+1.4)<.8,'Characters need a route through the gate')
w=new World(JSON.parse(w.snapshot()))
assert.equal(w.s.zone,1);assert.ok(w.town.boxes.some(b=>b.id==='gate'))
for(const t of torches){const c=lit([.3,.3,.35],t.x,t.y,t.z);assert.ok(c.every(Number.isFinite)&&c[0]>c[2])}
w.changeZone(0);assert.ok(!w.town.boxes.some(b=>b.id==='pier'))
console.log('PASS navigation, reload underground, torchlight and return to the vale')
