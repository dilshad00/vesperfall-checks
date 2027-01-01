import {strict as assert} from 'node:assert'
import {World} from '../world'
import {pose} from '../motion'
import {v,dist,xf,PI} from '../core'
import {chapters,prepareScene} from '../view'
import {travellerCamera} from '../wayfarer'
const summary={}
function audit(a,t,ground){
 let f=(t-a.start)/(a.duration||1)
 const u=pose(a,t,ground)
 let tag=a.action
 if(tag==='walk'||tag==='idle')tag+=' '+a.role
 let sample=summary[tag]??={worst:0,contact:0,samples:0,sum:0}
 assert.equal(u.bones.length,28)
 assert.ok(u.bones.every(m=>m.elements.every(Number.isFinite)),'Invalid transform at '+t+' for '+a.id)
 const err=Math.max(...u.errors)
 if(sample.worst<err){sample.worst=err;sample.at=f.toFixed(3);sample.who=a.id}
 if(f>.46&&f<.57)sample.contact=Math.max(sample.contact,err)
 sample.sum+=err;sample.samples++
}
for(let i=0;i<2;i++){
 let w=new World()
 w.p.mount=false;w.warp(.7,11.8);w.s.safe=true
 if(i)prepareScene(w,7)
 for(let j=0;j<(i?12:108)*60;j++){
  w.step(1/60,{},true)
  if(j%3!==0)continue
  for(let a of w.folk){
   if(!a.hp||a.role==='wolf'||a.role==='king')continue
   audit(a,w.s.time,(x,z)=>w.land.floor(x,z))
  }
 }
}
for(let tool=0;tool<=6;tool++)for(let pitch of [-.5,.12,.46,.85]){
 let w=new World()
 w.s.magic=w.s.chimed=true
 Object.assign(w.p,{mount:false,view:1,stroll:false,tool})
 w.warp(-74,4,PI/2,pitch)
 if(tool===6)w.startDig()
 else w.hit()
 for(let j=0;j<(tool===6?68:45);j++){
  w.step(1/60)
  let a=travellerCamera(w,1.78)?.subject
  if(a)audit({...a,id:'player'+tool,role:'wayfarer',hp:100},w.s.time,(x,z)=>w.land.floor(x,z))
 }
}
for(let [tag,o] of Object.entries(summary)){
 let l=n=>(n*100).toFixed(2)
 console.log(tag,o.who||'',o.at||'',l(o.sum/o.samples),l(o.worst),l(o.contact))
}

for(const tag of ['fell','take','haul','drop','hammer','hoist','stir','eat','mend','lay','collect','swing','weave','dig']){
 assert.ok(summary[tag]?.samples>5,'Missing action '+tag)
 assert.ok(summary[tag].worst<.002,'Excess reach in '+tag+': '+summary[tag].worst+' m')
}
console.log('Checked',Object.values(summary).reduce((n,a)=>n+a.samples,0),'poses, with 28 transforms each')
