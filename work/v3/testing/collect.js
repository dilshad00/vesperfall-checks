// Boulders may not cost a hitch when one rides on: node testing/sim.mjs testing/collect.js
import {strict as assert} from 'node:assert'
import {World} from '../world'
const w=new World(),W=w.wilds,T={collect:[],foresee:[]};for(let k=0;k<400;k++)W.grow(0,60)
for(const n of ['collect','foresee']){const f=W[n].bind(W);W[n]=(...a)=>{const t=performance.now();f(...a);T[n].push(performance.now()-t)}}
for(let x=0;x>-300;x-=12/60)W.grow(x,60)
const top=(l,q)=>l.sort((a,b)=>a-b)[Math.floor((l.length-1)*q)]
// What is found while riding is the same as what is found when one looks at once.
const rode=W.boulders.map(o=>o.id).sort().join();w.land.stones=new Map();W.collect();assert.equal(rode,W.boulders.map(o=>o.id).sort().join())
console.log('PASS collect: riding 300 m,',T.collect.length,'times, median',top(T.collect,.5).toFixed(2),'most',top(T.collect,1).toFixed(1),'ms; looking ahead: median',top(T.foresee,.5).toFixed(2),'99 %',top(T.foresee,.99).toFixed(1),'most',top(T.foresee,1).toFixed(1),'ms')
assert.ok(top(T.collect,.9)<4&&top(T.foresee,.99)<6,'a hitch')
