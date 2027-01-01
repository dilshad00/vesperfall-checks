import {World} from '../world'
import {pose} from '../motion'
import {v,dist} from '../core'
let w=new World(),start=Date.now()
let tally={},hits={},worst={},finished=0
let record=w.event.bind(w)
w.event=(type,id)=>{tally[type]=(tally[type]||0)+1;record(type,id);if(type==='built'&&id==10)finished=w.s.time}
for(let i=0;i<60*240;i++){
 w.step(1/60,{},true)
 if(i%12===0)for(let a of w.folk.slice(0,4)){
  let q=pose(a,w.s.time,(x,z)=>w.land.floor(x,z))
  let e=Math.max(...q.errors),key=a.action
  if(!worst[key]||worst[key]<e)worst[key]=+e.toFixed(3)
  if(q.tip&&a.focus&&Math.abs((w.s.time-a.start)/a.duration-.53)<.04&&['fell','buck'].includes(key))hits[key]=+(q.tip.distanceTo(a.focus)).toFixed(3)
  if(!isFinite(e))throw Error('bones')
 }
 if(i%900===0)console.log('t',i/60,'house',w.s.lodge,'food',w.s.food,'stock',w.s.stock,'wood',w.timber.bodies.map(b=>[b.id,b.c.x.toFixed(1),b.c.z.toFixed(1),b.sleep]).slice(0,2),'actors',w.folk.slice(0,4).map(a=>a.id+' '+a.task+' '+a.x.toFixed(1)+' '+a.z.toFixed(1)).join(' / '))
 if(i===60*54){
  let s=JSON.parse(w.snapshot());let old=w.event;w=new World(s);record=w.event.bind(w);w.event=old
 }
}
console.log({tally,hits,worst,finished,cpu:Date.now()-start})
console.log('still',w.timber.bodies.slice(0,3).map(o=>[o.vel,o.c]))
