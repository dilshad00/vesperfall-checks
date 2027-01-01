// People in the wide country: there when one comes, gone when one leaves, the same ones on return.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {sitesAround} from '../beyond'
import {peopleOf} from '../settlers'
import {setHour} from '../days'
import {hypot} from '../core'
const all=[...sitesAround(-200,1200,2400)],go=(w,t,f)=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.step(1/60);f?.(k)}},of=(w,q)=>w.s.actors.filter(a=>a.town===q.id)
const w=new World();w.p.mount=false;w.s.safe=true;setHour(w.s,10);const n0=w.s.actors.length;let total=0
for(const q of all.filter(q=>['hamlet','farm','hut','camp'].includes(q.kind)&&peopleOf(q).length).filter((q,i)=>i%4===0).slice(0,5)){
 setHour(w.s,10);w.warp(q.x+2,q.z+q.R*.6);go(w,1);const l=of(w,q);assert.equal(l.length,peopleOf(q).length,q.kind+' people');total+=l.length;const was=new Map(l.map(a=>[a.id,[a.x,a.z]]));let far=0;go(w,40,()=>{for(const a of l)if(Math.hypot(a.x-q.x,a.z-q.z)>q.R+14)far++})
 for(const a of l){assert.ok(w.space.free(a.x,a.z,.1)||a.indoors||a.actionLocked,a.id+' stands in a wall');assert.ok(Number.isFinite(a.y))}
 const moved=l.filter(a=>hypot(a.x-was.get(a.id)[0],a.z-was.get(a.id)[1])>.5).length;console.log(' ',q.name,q.kind,l.map(a=>a.name+' '+(a.calling)+': '+a.task).join(' | '),'moved',moved);assert.ok(!far,'ran away');if(l.length>3)assert.ok(moved>=l.length*.4)
 // Night: into their beds.
 if(q.kind==='hamlet'&&!w.slept){w.slept=1;setHour(w.s,22.8);go(w,75);const h=l.filter(a=>a.house);assert.ok(h.filter(a=>a.abed).length>=h.length*.6,'asleep '+h.filter(a=>a.abed).length+' of '+h.length+': '+h.filter(a=>!a.abed).map(a=>a.task))
  const [a,b]=l;a.trust=3;a.memory.unshift('Test');b.hp=0;const names=l.map(a=>a.name);const back=new World(JSON.parse(w.snapshot()));assert.equal(of(back,q).length,l.length);go(back,1);assert.equal(of(back,q).length,l.length)
  w.warp(.7,11.8);go(w,1);assert.equal(w.s.actors.length,n0,'left behind');setHour(w.s,10);w.warp(q.x+2,q.z+q.R*.6);go(w,1);const m=of(w,q);assert.equal(m.length,l.length-1,'the dead stay dead');assert.equal(m.find(x=>x.id===a.id).trust,3);assert.ok(m.every(x=>names.includes(x.name)))}
}
assert.ok(total>8);console.log('PASS',total,'people met on the way')
