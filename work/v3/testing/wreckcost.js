// What a falling house costs, in milliseconds a step. node testing/sim.mjs testing/wreckcost.js
import {World} from '../world'
import {explode} from '../blast'
import {rooms} from '../rooms'
import {plan} from '../shards'
import {v,xf} from '../core'
for(const id of ['farm','inn']){const w=new World(),o=w.town.objects.find(o=>o.id===id),R=rooms[o.type];w.p.mount=false;w.s.safe=true;w.folk=[];const e=xf(o.mat,v(3,0,R.d+11));w.warp(e.x,e.z);plan(o.key);const hit=(x,y,z)=>explode(w,xf(o.mat,v(x,y,z)),1.1,null)
 let all=[];const run=t=>{for(let i=0;i<t*60;i++){const a=performance.now();w.step(1/60);all.push(performance.now()-a)}}
 for(const p of [[R.w*.6,1.1,R.d+.3],[-R.w*.5,1.1,R.d+.3],[R.w*.9,1.2,-R.d*.3],[-R.w,1.2,-R.d*.3]]){const a=performance.now();hit(...p);const h=performance.now()-a;all=[];run(1.2);all.sort((x,y)=>x-y);console.log(id,'blow '+h.toFixed(0)+' ms','step median '+all[all.length>>1].toFixed(1),'worst '+all.slice(-4).map(x=>x.toFixed(0)),'awake '+w.loose.awake,'scrap '+w.loose.bodies.filter(b=>b.spec.scrap).length,'lost '+w.s.ruins['0'+id].lost.length)}
 all=[];run(5);all.sort((x,y)=>x-y);console.log(id,'after: median '+all[all.length>>1].toFixed(1),'worst '+all.slice(-3).map(x=>x.toFixed(0)),'awake '+w.loose.awake,w.s.ruins['0'+id].fallen?'FALLEN':'')}
