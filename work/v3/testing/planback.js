// A house cut on the second thread is the same as one cut here: node testing/sim.mjs testing/planback.js
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {plan,cutPlan,sendPlan,planBack,lendPlans,planned,gather} from '../shards'
const w=new World(),keys=[...new Set(w.town.objects.filter(o=>o.key).map(o=>o.key))],pick=['cottage','tavern','lodge','farm','quay',keys.find(k=>k.startsWith('fixture/'))].filter(k=>keys.includes(k)).slice(0,4);assert.ok(pick.length>2,keys.join())
const want=k=>{const P=plan(k),ids=[...P.cells.keys()],g=gather(P,'near',ids);return {cells:ids.length,solid:P.solid.length,anchors:P.solid.filter(c=>c.anchor).length,total:+P.total.toFixed(3),v:g.v.length,sum:+g.v.reduce((a,b)=>a+b,0).toFixed(1),links:P.solid.reduce((n,c)=>n+c.links.size,0)}}
const back={};for(const k of pick){let got=null;lendPlans((key,job,give)=>{assert.ok(give.length);const clone=structuredClone(job,{transfer:give});const r=cutPlan(key,clone);got=structuredClone(r.out,{transfer:r.give})});assert.ok(!planned(k));assert.ok(sendPlan(k)&&got);planBack(k,got);assert.ok(planned(k));back[k]=want(k)}
lendPlans(null);const {World:Again}=await import('../world');void Again
// Cut once more here, from the same sources, under another name.
import {source} from '../shards'
for(const k of pick){const o=w.town.objects.find(o=>o.key===k),P=plan(k);source('twin/'+k,P.q);assert.deepEqual(want('twin/'+k),back[k],k)}
console.log('PASS the same pieces from the second thread:',pick.map(k=>k+' '+back[k].cells).join(', '))
