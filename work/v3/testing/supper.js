import {strict as assert} from 'node:assert'
import {World} from '../world'
import {dist} from '../core'
import {pose} from '../motion'
import {supper} from '../layout'

// Two full, unaccelerated service cycles, with unrelated work in between.
// Follow the actual stock and table reservation. No scripting of jobs.
const w=new World()
w.p.mount=false;w.warp(.7,11.8)
w.s.safe=true
const [guest,host]=['bram','sera'].map(id=>w.folk.find(o=>o.id===id))
const ground=(x,z)=>w.land.floor(x,z)
const changes=[]
let last=null,miss=0,meals=0,letters=false,carry=0
for(let j=0;j<60*176&&meals<2;j++){
 const bowls=w.s.food
 w.step(1/60,{},true)
 const state=w.s.innMeal??null
 assert.ok(w.s.food>=0&&w.s.food<=6)
 if(last!==state){
   // A host already at the worktop can start lifting in the order tick.
   if(last===null){
     assert.ok(state==='counter'||state==='lifting')
     assert.equal(w.s.food,bowls-1)
   }
   if(state==='set')assert.equal(host.dish,false)
   if(state!=='counter')changes.push(state)
   last=state
 }
 if(state==='carried'){
   assert.ok(host.dish)
   if(host.action==='service')carry++
 }
 if(guest.action==='eat'){
   assert.equal(guest.seat,4)
   assert.equal(state,'set')
   assert.ok(dist(guest,supper.seat)<.025)
 }
 if(guest.meals>meals){
   assert.equal(guest.meals,meals+1)
   assert.ok(guest.hunger<.05&&!state)
   meals=guest.meals
 }
 if(guest.leg>=2)letters=true
 if(j%3===0)for(const a of [guest,host]){
   const frame=pose(a,w.s.time,ground)
   miss=Math.max(miss,...frame.errors)
 }
}
assert.equal(meals,2)
assert.ok(letters&&carry>100)
const cycle=['lifting','carried','set',null]
assert.deepEqual(changes,[...cycle,...cycle])
assert.ok(miss<.002,'Hand reach error '+miss+' m')
assert.ok(guest.memory.some(s=>s.includes('supper')))
console.log('PASS',meals,'meals, deliveries between services, elapsed',w.s.time.toFixed(1),'s, maximum hand reach error',(miss*1000).toFixed(3),'mm')
