import {strict as assert} from 'node:assert'
import {World} from '../world'
import {kindleTree} from '../flames'
import {hypot} from '../core'
const world=(x=-40,z=30)=>{const w=new World();w.p.mount=false;w.s.safe=true;w.warp(x,z,0,0);w.air.rain=0;w.air.kind='clear';return w}
const pick=w=>[...w.wilds.trees.values()].filter(o=>!o.felled&&hypot(o.x-w.p.x,o.z-w.p.z)<18&&hypot(o.x-w.p.x,o.z-w.p.z)>7)[0]
const step=(w,t,f)=>{for(let k=0;k<t*60;k++){w.air.rain=w.keepRain||0;w.step(1/60);if(f&&f())return true}return false}
{const w=world(),o=pick(w),n0=w.timber.bodies.length;assert.ok(o);assert.ok(kindleTree(w,o,'player'));let top=0,peak=0;const done=step(w,40,()=>{const a=performance.now();peak=Math.max(peak,w.treeFires.size);top=Math.max(top,performance.now()-a);return o.felled});assert.ok(done&&w.timber.bodies.length>n0,'did not fall');assert.ok(peak<=7);console.log('PASS burns and falls, '+peak+' alight at most')
 const s=new World(JSON.parse(w.snapshot()));assert.ok(s.s.stumps[o.id]);const alive=step(w,150,()=>!w.treeFires.size);assert.ok(alive,'the forest never stops burning');const gone=[...w.wilds.trees.values()].filter(t=>t.felled).length;assert.ok(gone<40,'lost '+gone);console.log('PASS goes out by itself, '+gone+' trees down, saved')}
{const w=world(),o=pick(w);kindleTree(w,o);step(w,3);w.keepRain=.9;step(w,1);assert.ok(!o.felled&&!w.treeFires.size);assert.ok(!kindleTree(w,o));console.log('PASS rain saves it')}
